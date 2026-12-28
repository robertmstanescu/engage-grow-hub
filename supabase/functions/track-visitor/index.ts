/**
 * Edge Function: track-visitor
 * ──────────────────────────────────────────────────────────────────────────
 * Counts how often a page is opened, and saves nothing about the person.
 *
 * The page sends its address and, when one of OUR OWN links brought the
 * reader, that link's label (`?utm_source=linkedin`). One row is saved:
 * page, label, person or which machine, time. Nothing else, whatever a page
 * sends: pages opened before this change keep sending an ID, a referrer
 * and device details for a while, and all of that is dropped here.
 * `src/services/__tests__/pageCount.edge.test.ts` runs this file and
 * fails if anything more reaches the row.
 *
 * Machine or not is read from the User-Agent header that comes with every
 * request. Only the answer is kept, with the crawler's name when it is on
 * our own list ("GPTBot"), never the header itself.
 *
 * Floods: `analytics_allow_view` in the database counts requests per
 * address and day in a separate place, under a random key that is thrown
 * away each day. That code never reaches the row and never counts people.
 * No limit means no row, so run its SQL before deploying this function.
 *
 * Errors are swallowed and a 200 returned: counting must never get in the
 * way of reading.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// The service client as createClient(url, key) returns it (untyped schema).
// deno-lint-ignore no-explicit-any
type AdminClient = ReturnType<typeof createClient<any, "public", any>>;
import { addressCode, sourceLabel } from "./pageCount.ts";

// ── CORS — every browser-originating call needs this preflight. ──────────
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/**
 * Master bot list — combines AI crawlers, search engine spiders, SEO
 * scrapers, headless automation runtimes, and generic HTTP clients.
 *
 * The first match names the machine in Insights. Patterns are
 * case-insensitive. When adding a new entry, prefer the most
 * specific token possible so we don't false-positive real browsers.
 */
const KNOWN_BOTS: { pattern: RegExp; name: string }[] = [
  // ── AI training & answer-engine crawlers ──────────────────────────────
  { pattern: /GPTBot/i,             name: "GPTBot (OpenAI)" },
  { pattern: /ChatGPT-User/i,       name: "ChatGPT-User (OpenAI)" },
  { pattern: /OAI-SearchBot/i,      name: "OAI-SearchBot (OpenAI)" },
  { pattern: /anthropic-ai/i,       name: "anthropic-ai (Anthropic)" },
  { pattern: /Claude-Web/i,         name: "Claude-Web (Anthropic)" },
  { pattern: /ClaudeBot/i,          name: "ClaudeBot (Anthropic)" },
  { pattern: /Google-Extended/i,    name: "Google-Extended (Google)" },
  { pattern: /PerplexityBot/i,      name: "PerplexityBot (Perplexity)" },
  { pattern: /xAI/i,                name: "xAI-Crawler (xAI)" },
  { pattern: /Grok/i,               name: "Grok (xAI)" },
  { pattern: /Applebot-Extended/i,  name: "Applebot-Extended (Apple)" },
  { pattern: /Meta-ExternalAgent/i, name: "Meta-ExternalAgent (Meta)" },
  { pattern: /FacebookBot/i,        name: "FacebookBot (Meta)" },
  { pattern: /CCBot/i,              name: "CCBot (Common Crawl)" },
  { pattern: /Bytespider/i,         name: "Bytespider (ByteDance)" },
  { pattern: /YouBot/i,             name: "YouBot (You.com)" },
  { pattern: /DuckAssistBot/i,      name: "DuckAssistBot (DuckDuckGo)" },

  // ── Classic search engines ────────────────────────────────────────────
  { pattern: /Googlebot/i,          name: "Googlebot (Google)" },
  { pattern: /bingbot/i,            name: "Bingbot (Microsoft)" },
  { pattern: /Baiduspider/i,        name: "Baiduspider (Baidu)" },
  { pattern: /YandexBot/i,          name: "YandexBot (Yandex)" },
  { pattern: /Applebot/i,           name: "Applebot (Apple)" },
  { pattern: /DuckDuckBot/i,        name: "DuckDuckBot (DuckDuckGo)" },

  // ── SEO / marketing scrapers ──────────────────────────────────────────
  { pattern: /AhrefsBot/i,          name: "AhrefsBot (Ahrefs)" },
  { pattern: /SemrushBot/i,         name: "SemrushBot (Semrush)" },
  { pattern: /MJ12bot/i,            name: "MJ12bot (Majestic)" },
  { pattern: /DotBot/i,             name: "DotBot (Moz)" },
  { pattern: /rogerbot/i,           name: "rogerbot (Moz)" },
  { pattern: /SiteAuditBot/i,       name: "SiteAuditBot" },
  { pattern: /Screaming\s?Frog/i,   name: "Screaming Frog SEO Spider" },

  // ── Social media link previews ────────────────────────────────────────
  { pattern: /Discordbot/i,         name: "Discordbot" },
  { pattern: /Twitterbot/i,         name: "Twitterbot" },
  { pattern: /Slackbot/i,           name: "Slackbot" },
  { pattern: /facebookexternalhit/i, name: "facebookexternalhit (Meta)" },
  { pattern: /LinkedInBot/i,        name: "LinkedInBot" },
  { pattern: /Pinterestbot/i,       name: "Pinterestbot" },
  { pattern: /WhatsApp/i,           name: "WhatsApp" },
  { pattern: /TelegramBot/i,        name: "TelegramBot" },

  // ── Performance audits: emulated devices Lighthouse / PageSpeed use ───
  { pattern: /Chrome-Lighthouse/i,  name: "Lighthouse (PageSpeed)" },
  { pattern: /Nexus 5X Build\/MMB29P/i, name: "Lighthouse (PageSpeed)" },
  { pattern: /Moto G \(4\)/i,        name: "Lighthouse (PageSpeed)" },

  // ── Headless browsers / automation runtimes ───────────────────────────
  // These tokens leak through even if the script tries to look human.
  { pattern: /HeadlessChrome/i,     name: "HeadlessChrome" },
  { pattern: /Puppeteer/i,          name: "Puppeteer" },
  { pattern: /Playwright/i,         name: "Playwright" },
  { pattern: /Selenium/i,           name: "Selenium" },
  { pattern: /PhantomJS/i,          name: "PhantomJS" },
  { pattern: /Cypress/i,            name: "Cypress" },

  // ── Generic HTTP clients (anything not pretending to be a browser) ────
  { pattern: /^curl\//i,            name: "curl" },
  { pattern: /^Wget\//i,            name: "wget" },
  { pattern: /python-requests/i,    name: "python-requests" },
  { pattern: /python-urllib/i,      name: "python-urllib" },
  { pattern: /\burllib\b/i,         name: "urllib" },
  { pattern: /\bGo-http-client\b/i, name: "Go-http-client" },
  { pattern: /\bnode-fetch\b/i,     name: "node-fetch" },
  { pattern: /\baxios\b/i,          name: "axios" },
  { pattern: /\bokhttp\b/i,         name: "okhttp" },
  { pattern: /\blibwww-perl\b/i,    name: "libwww-perl" },
  { pattern: /\bJava\//i,           name: "Java HTTP client" },
  { pattern: /\bRuby\b/i,           name: "Ruby HTTP client" },

  // ── Generic last-ditch tokens (catches things like AmazonBot, MegaIndex) ──
  { pattern: /\bcrawler\b/i,        name: "Generic crawler" },
  { pattern: /\bspider\b/i,         name: "Generic spider" },
  { pattern: /\bscraper\b/i,        name: "Generic scraper" },
  { pattern: /\bbot\b/i,            name: "Generic bot" },
];

/**
 * The machine's name from the list above, or null for a person's browser.
 * An empty User-Agent is a machine too: real browsers always send one.
 */
const machineName = (userAgent: string): string | null =>
  userAgent.trim() === "" ? "Machine" : KNOWN_BOTS.find(({ pattern }) => pattern.test(userAgent))?.name ?? null;

/**
 * The caller's address, for the flood limit only. Cloudflare sets
 * `cf-connecting-ip` and adds the real address at the END of
 * `x-forwarded-for`; anything before it can be made up by the caller.
 */
const callerAddress = (headers: Headers): string =>
  headers.get("cf-connecting-ip")?.trim() ||
  headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
  "";

/**
 * Normalize a page path so `/services/foo` and `/services/foo/` (same
 * page, different URL) collapse to one row instead of fragmenting
 * analytics. Mirrors `ensureTrailingSlash` in `src/hooks/usePageMeta.ts`
 * — ALWAYS trailing-slash, no query or hash — which is this site's one
 * established canonical-URL convention: every `<link rel="canonical">`
 * is built that way, and both `public/sitemap.xml` and `public/llms.txt`
 * list every page with a trailing slash. (`src/lib/redirectPaths.ts`'s
 * `normalizePath` looks similar but does the OPPOSITE — strips the
 * trailing slash — because it serves a different job: matching a raw
 * `location.pathname` for the redirects table, not building an SEO
 * canonical URL. Don't reuse that one here.) Duplicated here (rather
 * than imported) because edge functions can't reach into `src/`.
 */
function normalizePath(path: string): string {
  let out = path.split("?")[0].split("#")[0].trim();
  if (!out.startsWith("/")) out = `/${out}`;
  if (!out.endsWith("/")) out = `${out}/`;
  return out;
}

/**
 * Top-level path segments that are their own dedicated route, NOT a
 * candidate for the CmsPage bare-slug alias below. Mirrors SYSTEM_ROUTES
 * in src/pages/CmsPage.tsx (minus "services", handled separately since
 * it's a flat-slug special case rather than a route prefix).
 */
const SYSTEM_ROUTES = new Set(["blog", "admin", "unsubscribe", "api", "auth", "login", "signup", "p"]);

/**
 * Resolve CmsPage's bare-slug route alias to its ONE canonical location,
 * mirroring `cmsPagePath()` in src/pages/CmsPage.tsx / scripts/prerender-seo.mjs:
 * CmsPage is mounted at THREE route patterns for the same content
 * (`/services/:slug`, `/p/:slug`, and a bare `/:slug` catch-all), so
 * `/about-us/` and `/p/about-us/` are the same page under different
 * URLs, same problem as the trailing-slash one above.
 *
 * Only a single-segment path is a candidate — the bare route can only
 * ever match ONE path segment (`:slug` isn't a splat), so anything with
 * more segments already went through a more specific route
 * (/blog/:slug, /services/:slug, /p/:slug) and is already canonical.
 *
 * We verify the slug is a REAL `cms_pages` row before rewriting —
 * otherwise a mistyped/dead bare URL (which still renders CmsPage's own
 * not-found state, not a real page) would get mislabeled as a page in
 * the analytics "Pages" table instead of staying bucketed as "other".
 */
async function canonicalizeCmsAlias(
  path: string,
  supabaseAdmin: AdminClient,
): Promise<string> {
  const segments = path.split("/").filter(Boolean);
  if (segments.length !== 1) return path;
  const [slug] = segments;
  if (SYSTEM_ROUTES.has(slug) || slug === "services") return path;
  const { data } = await supabaseAdmin.from("cms_pages").select("id").eq("slug", slug).maybeSingle();
  return data ? `/p/${slug}/` : path;
}

/**
 * Categorise a request path the same way the client does. Centralising
 * here means the bucket counts on the dashboard always agree no matter
 * which logger wrote the row.
 */
function classifyPathCategory(path: string): "blog" | "page" | "manifest" | "other" {
  if (path.startsWith("/blog/")) return "blog";
  if (path.startsWith("/p/")) return "page";
  // `path` has already gone through `normalizePath` (always trailing-slash)
  // by the time this runs, hence the trailing slash here too. In practice
  // this branch is unreachable from the client beacon — /llms.txt and
  // /llms-full.txt are static files served outside the React app, so
  // useAnalyticsBeacon() never fires for them (llms-txt/index.ts logs
  // those bot hits directly, with its own hardcoded "manifest" category).
  // Kept for defensive parity with classifyPathCategory in src/services/analytics.ts.
  if (path === "/llms.txt/" || path === "/llms-full.txt/") return "manifest";
  return "other";
}

/** Our own environments: never stored. The browser names the page's site in `Origin`. */
const isPreviewHost = (host: string): boolean =>
  /(^|\.)lovable\.(dev|app)$|(^|\.)lovableproject\.com$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/i.test(host);
const hostOf = (url: string): string => {
  try { return new URL(url).host; } catch { return ""; }
};

/** Every answer looks the same: whether the view was counted. */
const answer = (tracked: boolean, status = 200): Response =>
  new Response(JSON.stringify({ tracked }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return answer(false, 405);
  if (isPreviewHost(hostOf(req.headers.get("origin") || ""))) return answer(false);

  try {
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    // Reading time from a page opened before the change: no longer kept.
    if (body?.kind === "engagement") return answer(false);

    const url = Deno.env.get("SUPABASE_URL");
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !secret) throw new Error("Analytics is not configured");
    const supabaseAdmin = createClient(url, secret);

    const { data: allowed, error: limitError } = await supabaseAdmin.rpc("analytics_allow_view", {
      p_address_code: await addressCode(callerAddress(req.headers), secret),
    });
    if (limitError) throw limitError;
    if (allowed !== true) return answer(false);

    const sentPath = typeof body?.pagePath === "string" ? body.pagePath.slice(0, 500) : "/";
    const path = await canonicalizeCmsAlias(normalizePath(sentPath), supabaseAdmin);
    const label = sourceLabel(body?.source);
    const machine = machineName(req.headers.get("user-agent") || "");

    const { error } = await supabaseAdmin.from("unified_analytics_logs").insert({
      path,
      category: classifyPathCategory(path),
      is_bot: machine !== null,
      entity_name: machine ?? "Human",
      source: "client",
      attribution: label ? { utm_source: label } : null,
    });
    if (error) throw error;
    return answer(true);
  } catch (e) {
    console.error("track-visitor failed:", e);
    return answer(false);
  }
});
