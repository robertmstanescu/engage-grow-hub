/** The live sitemap: what it lists, and what it does when the database can't answer. */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cmsPagePath as sitePath } from "@/lib/cmsPagePath";
import { cmsPagePath, sitemapEntries, sitemapXml } from "../../../supabase/functions/_shared/sitemap.mjs";

const site = [
  { section_key: "brand_settings", content: { identity: { canonicalOrigin: "https://example.test/" } }, updated_at: "2026-09-07T10:00:00Z" },
  { section_key: "main_page_seo", content: {}, updated_at: "2026-12-21T10:00:00Z" },
];
const tables: Record<string, unknown[]> = {
  site_content: site,
  cms_pages: [
    { slug: "guides/hr-cover", updated_at: "2027-01-05T08:00:10Z" },
    { slug: "about-us", updated_at: "2026-12-14T10:00:00Z" },
  ],
  blog_posts: [
    { slug: "newest", published_at: "2026-12-10T08:00:00Z", revised_at: null },
    { slug: "revised", published_at: "2026-10-17T08:00:00Z", revised_at: "2027-01-01T08:30:00Z" },
  ],
  work_items: [{ slug: "town-halls", updated_at: "2026-11-25T10:00:00Z" }],
};

describe("sitemap entries", () => {
  const source = { homeUpdatedAt: "2026-12-21T10:00:00Z", cmsPages: tables.cms_pages, blogPosts: tables.blog_posts, workItems: tables.work_items } as Parameters<typeof sitemapEntries>[0];
  const byPath = (entries = sitemapEntries(source)) => new Map(entries.map((e) => [e.path, e]));

  it("lists every public page once", () => {
    expect(sitemapEntries(source).map((e) => e.path)).toEqual([
      "/", "/blog/", "/guides/hr-cover/", "/p/about-us/", "/blog/newest/", "/blog/revised/", "/work/", "/work/town-halls/",
    ]);
  });
  it("dates a post by its last real update, and the blog index by the newest of those", () => {
    expect(byPath().get("/blog/revised/")?.lastmod).toBe("2027-01-01T08:30:00Z");
    expect(byPath().get("/blog/newest/")?.lastmod).toBe("2026-12-10T08:00:00Z");
    expect(byPath().get("/blog/")?.lastmod).toBe("2027-01-01T08:30:00Z");
  });
  it("leaves the Work index out while no piece is published", () => {
    expect(byPath(sitemapEntries({ ...source, workItems: [] })).has("/work/")).toBe(false);
  });
  it.each(["services", "services/pay-transparency", "guides", "guides/hr-cover", "about-us", "servicesque"])(
    "gives %s the same address as the site", (slug) => expect(cmsPagePath(slug)).toBe(sitePath(slug)),
  );
  it("escapes an address and leaves out a missing date", () => {
    const xml = sitemapXml("https://example.test", [{ path: "/a&b/", changefreq: "monthly", priority: "0.6" }]);
    expect(xml).toContain("<loc>https://example.test/a&amp;b/</loc>");
    expect(xml).not.toContain("lastmod");
  });
});

describe("sitemap function", () => {
  let handler: (req: Request) => Promise<Response>;
  const database = vi.fn();

  beforeEach(async () => {
    vi.resetModules();
    database.mockReset().mockImplementation(async (url: string) => {
      const table = new URL(url).pathname.split("/").pop() as string;
      return new Response(JSON.stringify(tables[table]), { status: 200 });
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", database);
    vi.stubGlobal("Deno", {
      env: { get: (key: string) => ({ SUPABASE_URL: "https://db.test", SUPABASE_ANON_KEY: "public-key", SUPABASE_SERVICE_ROLE_KEY: "service-key" })[key] },
      serve: (fn: typeof handler) => { handler = fn; },
    });
    // A variable, so the app's typecheck doesn't follow the import into Deno code.
    const edgeFunction = "../../../supabase/functions/sitemap/index.ts";
    await import(/* @vite-ignore */ edgeFunction);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const get = (method = "GET") => handler(new Request("https://db.test/functions/v1/sitemap", { method }));

  it("answers with valid XML on the site's own address", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const doc = new DOMParser().parseFromString(await res.text(), "application/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    const locs = [...doc.getElementsByTagName("loc")].map((el) => el.textContent);
    expect(locs).toHaveLength(8);
    expect(locs).toContain("https://example.test/guides/hr-cover/");
  });
  it("asks for published rows only, with the public key", async () => {
    await get();
    for (const [url, init] of database.mock.calls) {
      if (!url.includes("site_content")) expect(url).toContain("status=eq.published");
      expect(JSON.stringify(init)).toContain("public-key");
      expect(JSON.stringify(init)).not.toContain("service-key");
    }
  });
  it("says 503 and never an empty list when one table can't be read", async () => {
    database.mockImplementationOnce(async () => new Response("down", { status: 500 }));
    const res = await get();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("urlset");
  });
  it("refuses anything but reading", async () => {
    expect((await get("POST")).status).toBe(405);
    expect(database).not.toHaveBeenCalled();
  });
});

it("robots.txt names the live sitemap and the published copy", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  expect(robots).toMatch(/^Sitemap: https:\/\/[a-z]+\.supabase\.co\/functions\/v1\/sitemap$/m);
  expect(robots).toMatch(/^Sitemap: https:\/\/themagiccoffin\.com\/sitemap\.xml$/m);
});
