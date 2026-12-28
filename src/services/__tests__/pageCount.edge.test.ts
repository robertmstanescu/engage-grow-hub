/**
 * What the counting functions may store, checked on the REAL edge code.
 * The handlers run with a pretend database, so the test sees exactly the
 * row that would be saved. The rule: no ID, no address code, no browser
 * name and nothing about the device, whatever a page sends.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
import { describe, expect, it } from "vitest";

const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const ADDRESS = "203.0.113.7";
const VISITOR = "11111111-2222-4333-8444-555555555555";

type Row = Record<string, unknown>;

/** Load one edge function with a database that only records what it is told. */
function edge(name: string, { allow = true, limitFails = false } = {}) {
  let handler: (req: Request) => Promise<Response> = async () => new Response(null, { status: 500 });
  const rows: Row[] = [];
  const updates: Row[] = [];
  const calls: Array<{ fn: string; args: Row }> = [];
  const logs: unknown[][] = [];

  // Every filter returns the same object, so any chain of calls works.
  const chain = (): Record<string, unknown> => {
    const link: Record<string, unknown> = {
      maybeSingle: async () => ({ data: null, error: null }),
      then: (done: (v: unknown) => unknown) => Promise.resolve({ data: [], count: 0, error: null }).then(done),
    };
    for (const step of ["select", "eq", "in", "is", "not", "gte", "lte", "order", "limit"]) link[step] = () => link;
    return link;
  };
  const createClient = () => ({
    from: () => ({
      ...chain(),
      insert: async (row: Row) => { rows.push(row); return { error: null }; },
      update: (row: Row) => { updates.push(row); return chain(); },
    }),
    rpc: async (fn: string, args: Row) => {
      calls.push({ fn, args });
      return limitFails ? { data: null, error: { message: "no such function" } } : { data: allow, error: null };
    },
  });

  const cache = new Map<string, Record<string, unknown>>();
  const load = (path: string): Record<string, unknown> => {
    const cached = cache.get(path);
    if (cached) return cached;
    const exports: Record<string, unknown> = {};
    cache.set(path, exports);
    const source = transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } }).outputText;
    const require = (id: string): unknown => {
      if (id.startsWith(".")) return load(resolve(dirname(path), id));
      if (id.includes("supabase-js")) return { createClient };
      if (id.includes("node-html-markdown")) return { NodeHtmlMarkdown: class { translate(html: string) { return html; } } };
      throw new Error(`Unexpected test dependency: ${id}`);
    };
    runInNewContext(source, {
      exports, require, Response, Request, URL, TextEncoder, crypto: webcrypto,
      Deno: {
        env: { get: (key: string) => ({ SUPABASE_URL: "https://example.test", SUPABASE_SERVICE_ROLE_KEY: "test-service" })[key] },
        serve: (fn: typeof handler) => { handler = fn; },
      },
      console: { log: (...a: unknown[]) => logs.push(a), error: (...a: unknown[]) => logs.push(a) },
    }, { filename: path });
    return exports;
  };
  load(resolve("supabase/functions", name, "index.ts"));
  return { call: (req: Request) => handler(req), rows, updates, calls, logs };
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://example.test/track-visitor", {
    method: "POST",
    headers: { "user-agent": CHROME, "x-forwarded-for": ADDRESS, ...headers },
    body: JSON.stringify(body),
  });

/** The message that pages opened before the change keep sending. */
const OLD_MESSAGE = {
  pagePath: "/blog/a-post", host: "themagiccoffin.com", browser: "Chrome", device: "Desktop",
  referrer: "https://www.linkedin.com/feed/", searchEngine: "Google", visitorId: VISITOR,
  attribution: { utm_source: "linkedin", gclid: "advert-code", fbclid: "advert-code", referrer: "https://www.linkedin.com/feed/" },
  signals: { webdriver: false, language: "sv-SE", screen: [1440, 900], timezone: "Europe/Stockholm" },
};

describe("track-visitor without a yes", () => {
  it("drops the ID and everything about the person from an old message", async () => {
    const fn = edge("track-visitor");
    const response = await fn.call(post(OLD_MESSAGE));
    expect(response.status).toBe(200);
    expect(fn.rows).toEqual([{
      path: "/blog/a-post/", category: "blog", is_bot: false, entity_name: "Human", source: "client", attribution: null,
    }]);
    const saved = JSON.stringify(fn.rows);
    for (const secret of [VISITOR, ADDRESS, "Chrome", "advert-code", "Stockholm", "sv-SE", "1440", "linkedin"]) expect(saved).not.toContain(secret);
  });

  it("does not believe a yes: nothing on the site asks for one yet", async () => {
    const fn = edge("track-visitor");
    await fn.call(post({ ...OLD_MESSAGE, consent: true, consentStatus: "accepted" }));
    expect(JSON.stringify(fn.rows)).not.toContain(VISITOR);
  });

  it("saves the page and the label of our own link", async () => {
    const fn = edge("track-visitor");
    await fn.call(post({ pagePath: "/p/hr-cover/?utm_source=linkedin&email=a@b.se#top", source: "LinkedIn" }));
    expect(fn.rows).toHaveLength(1);
    expect(fn.rows[0]).toMatchObject({ path: "/p/hr-cover/", attribution: { utm_source: "linkedin" } });
  });

  it.each(["anna@example.test", "linkedin-anna", "constructor", 7, { utm_source: "linkedin" }])("ignores a label outside the list: %s", async (source) => {
    const fn = edge("track-visitor");
    await fn.call(post({ pagePath: "/", source }));
    expect(fn.rows[0].attribution).toBeNull();
  });

  it.each([
    ["Mozilla/5.0 (X11) HeadlessChrome/143.0", "HeadlessChrome"],
    ["Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)", "GPTBot (OpenAI)"],
    ["secret-crawler of Anna", "Generic crawler"],
    ["", "Machine"],
  ])("names the machine from our own list only: '%s'", async (agent, name) => {
    const fn = edge("track-visitor");
    await fn.call(post({ pagePath: "/" }, { "user-agent": agent }));
    expect(fn.rows[0]).toMatchObject({ is_bot: true, entity_name: name });
    expect(JSON.stringify(fn.rows)).not.toMatch(/Mozilla|openai\.com|Anna/);
  });

  it("ignores reading time sent by pages opened before the change", async () => {
    const fn = edge("track-visitor");
    const response = await fn.call(post({ kind: "engagement", viewId: VISITOR, engagementToken: "x", seconds: 40, scrollDepth: 90 }));
    expect(response.status).toBe(200);
    expect([...fn.rows, ...fn.updates, ...fn.calls]).toEqual([]);
  });

  it("never stores a visit to our own preview", async () => {
    const fn = edge("track-visitor");
    await fn.call(post({ pagePath: "/" }, { origin: "https://id-preview--x.lovable.app" }));
    expect(fn.rows).toEqual([]);
  });

  it("hides the address from the flood limit and from the answer", async () => {
    const fn = edge("track-visitor");
    const response = await fn.call(post({ pagePath: "/" }));
    expect(fn.calls.map((c) => c.fn)).toEqual(["analytics_allow_view"]);
    expect(JSON.stringify(fn.calls)).not.toContain(ADDRESS);
    expect(await response.json()).toEqual({ tracked: true });
  });

  it("does not let a caller escape the limit with an invented address", async () => {
    const codeFor = async (headers: Record<string, string>) => {
      const fn = edge("track-visitor");
      await fn.call(post({ pagePath: "/" }, headers));
      return fn.calls[0].args.p_address_code;
    };
    const real = await codeFor({});
    expect(await codeFor({ "x-forwarded-for": `1.1.1.1, ${ADDRESS}` })).toBe(real);
    expect(await codeFor({ "x-forwarded-for": "2.2.2.2", "cf-connecting-ip": ADDRESS })).toBe(real);
    expect(await codeFor({ "x-real-ip": "3.3.3.3" })).toBe(real);
    expect(await codeFor({ "x-forwarded-for": "198.51.100.9" })).not.toBe(real);
  });

  it("stops at the flood limit, and also when the limit cannot be checked", async () => {
    for (const options of [{ allow: false }, { limitFails: true }]) {
      const fn = edge("track-visitor", options);
      const response = await fn.call(post({ pagePath: "/" }));
      expect(response.status).toBe(200);
      expect(fn.rows).toEqual([]);
    }
  });
});

describe("llms-txt", () => {
  it("logs which crawler read the file, without its address or full browser name", async () => {
    const fn = edge("llms-txt");
    await fn.call(new Request("https://example.test/llms-txt", { headers: { "user-agent": "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)", "x-forwarded-for": ADDRESS } }));
    await new Promise((done) => setTimeout(done, 0));
    expect(fn.rows).toEqual([{ is_bot: true, entity_name: "GPTBot (OpenAI)", path: "/llms.txt", category: "manifest", source: "server" }]);
  });
});
