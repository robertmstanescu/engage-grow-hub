/**
 * Edge Function: track-visitor
 * ──────────────────────────────────────────────────────────────────────────
 * One beacon per page view. The function identifies crawlers from the
 * request's User-Agent, reads browser, device and language from the request
 * headers, and hands everything to `analytics_record_view`, which finds or
 * creates the visit (one per person per 24 hours) and the page read.
 *
 * Visitor ids are issued and signed here (`visitorToken.ts`); an id the
 * caller made up is ignored.
 *
 * No address, browser string or visitor id is stored for someone who has
 * not pressed "Accept all". The address is only used inside the database
 * call to make a daily code that is deleted within days.
 *
 * Errors are swallowed and a 200 returned: analytics must never block a
 * page. Older copies of the site may still send other fields; they are
 * ignored.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// The service client as createClient(url, key) returns it (untyped schema).
// deno-lint-ignore no-explicit-any
type AdminClient = ReturnType<typeof createClient<any, "public", any>>;
import { countryFromTimezone } from "./tzCountry.ts";
import { browserOf, campaignTags, countryOf, deviceOf, isOwnSite, languageOf } from "./requestDetails.ts";
import { issueEngagementToken, verifyEngagementToken } from "./engagementToken.ts";
import { issueVisitorToken, readVisitorToken } from "./visitorToken.ts";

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
 * ORDER MATTERS for the friendly name only (first match wins). Patterns
 * are case-insensitive. When adding a new entry, prefer the most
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
 * Identify a User-Agent against our master bot list.
 *
 * Special-case: an empty / whitespace-only User-Agent is itself a strong
 * bot signal. Real browsers send something. Empty UA is almost always a
 * scripted client (custom HTTP, half-broken integration, network probe).
 *
 * @param userAgent - Raw `User-Agent` header value
 * @returns Friendly bot name, or `null` for non-bot UAs.
 */
function identifyBot(userAgent: string): string | null {
  // Empty UA → always a bot. We give it a dedicated name so dashboards
  // can see how much "stealth scraper" volume we get separately from the
  // chatty named ones.
  if (!userAgent || userAgent.trim() === "") return "Empty UA Bot";

  for (const { pattern, name } of KNOWN_BOTS) {
    if (pattern.test(userAgent)) return name;
  }
  return null;
}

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

/**
 * Coerce an arbitrary string to a max length while preserving UTF-8.
 */
function truncate(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.length > max ? value.slice(0, max) : value;
}

/** Our own environments: never stored, whether they arrive as the page host or as a referrer. */
const isPreviewHost = (host: string): boolean =>
  /(^|\.)lovable\.(dev|app)$|(^|\.)lovableproject\.com$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/i.test(host);
const hostOf = (url: string): string => {
  try { return new URL(url).host; } catch { return ""; }
};

/** Signals the browser sent about itself; a scripted browser fails one. */
const automationFromSignals = (signals: unknown): string | null => {
  if (!signals || typeof signals !== "object") return null;
  const s = signals as { webdriver?: boolean; language?: string; screen?: [number, number] };
  if (s.webdriver === true) return "Automation (webdriver)";
  if (typeof s.language === "string" && s.language === "") return "Automation (no language)";
  if (Array.isArray(s.screen) && (s.screen[0] === 0 || s.screen[1] === 0)) return "Automation (no screen)";
  return null;
};

/**
 * A human is someone who stayed. A view starts as "No engagement" and is
 * confirmed human by the engagement beacon (≥1 s in the foreground, or a
 * scroll / click / key). Views that never engage remain in the machine
 * bucket, which is where scanners that look like Chrome end up.
 */
const ENGAGED_MIN_SECONDS = 1;
const PENDING_LABEL = "No engagement";

async function recordEngagement(body: Record<string, unknown>, supabaseAdmin: AdminClient): Promise<void> {
  const viewId = truncate(body?.viewId, 64);
  if (!viewId) return;
  const seconds = Math.max(0, Math.min(86_400, Number(body?.seconds) || 0));
  const scrollDepth = Math.max(0, Math.min(100, Math.round(Number(body?.scrollDepth) || 0)));
  const interacted = body?.interacted === true;
  const engaged = seconds >= ENGAGED_MIN_SECONDS || interacted;
  const { data } = await supabaseAdmin
    .from("unified_analytics_logs")
    .select("id, duration_seconds, scroll_depth, engaged, entity_name")
    .eq("view_id", viewId)
    .maybeSingle();
  if (!data) return;
  const row = data as { id: string; duration_seconds: number | null; scroll_depth: number | null; engaged: boolean; entity_name: string | null };
  const patch: Record<string, unknown> = {
    duration_seconds: Math.max(row.duration_seconds ?? 0, seconds),
    scroll_depth: Math.max(row.scroll_depth ?? 0, scrollDepth),
    engaged: row.engaged || engaged,
  };
  if (engaged && row.entity_name === PENDING_LABEL) {
    patch.is_bot = false;
    patch.entity_name = "Human";
  }
  await supabaseAdmin.from("unified_analytics_logs").update(patch).eq("id", row.id);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // ── Parse client body. We accept partial bodies so a malformed beacon
  //    still produces a useful row instead of being dropped. ───────────
  let pagePath = "/";
  let referrer = "";
  let searchEngine: string | null = null;
  // null: send no id. Any string: the visitor accepted and can hold a token.
  let visitorToken: string | null = null;
  let consent = "none";
  let attribution: Record<string, string> | null = null;
  let pageHost = "";
  let pageCountry: unknown = null;
  let signals: unknown = null;

  try {
    const body = await req.json();
    // Second beacon of a view: how long it stayed and how far it read.
    if (body?.kind === "engagement") {
      try {
        const url = Deno.env.get("SUPABASE_URL");
        const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        if (!url || !secret || !await verifyEngagementToken(body.viewId, body.engagementToken, secret)) {
          return new Response(JSON.stringify({ tracked: false }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const supabaseAdmin = createClient(url, secret);
        await recordEngagement(body, supabaseAdmin);
      } catch (e) {
        console.error("track-visitor engagement failed:", e);
      }
      return new Response(JSON.stringify({ tracked: true, kind: "engagement" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    pagePath = normalizePath(truncate(body?.pagePath, 500) || "/");
    pageHost = truncate(body?.host, 200);
    signals = body?.signals ?? null;
    referrer = truncate(body?.referrer, 500);
    searchEngine = body?.searchEngine ? truncate(body.searchEngine, 50) : null;
    consent = body?.consent === "accepted" || body?.consent === "necessary" ? body.consent : "none";
    // Older copies of the site send an unsigned `visitorId`; it is ignored.
    visitorToken = consent === "accepted" && typeof body?.visitorToken === "string" ? truncate(body.visitorToken, 120) : null;
    attribution = campaignTags(body?.attribution);
    pageCountry = body?.country;
  } catch {
    // Empty body is fine — fall back to defaults.
  }

  // ── Identify caller from HEADERS (never trust the body for this). ─────
  // Our own environments never make it into the table.
  if ((pageHost && isPreviewHost(pageHost)) || (referrer && isPreviewHost(hostOf(referrer)))) {
    return new Response(JSON.stringify({ tracked: false, reason: "preview" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  if (referrer && isOwnSite(referrer)) {
    referrer = "";
    searchEngine = null;
  }
  const userAgent = req.headers.get("user-agent") || "";
  const detectedBotName = identifyBot(userAgent) ?? automationFromSignals(signals);
  const isBot = !!detectedBotName;
  let { country, source: countrySource } = countryOf(
    req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country"),
    pageCountry,
  );
  // Copies of the site published before 30 Dec 2026 send a time zone instead.
  const oldTimezone = (signals as { timezone?: unknown } | null)?.timezone;
  if (!country && typeof oldTimezone === "string") {
    country = countryFromTimezone(oldTimezone.slice(0, 64));
    countrySource = country ? "timezone" : null;
  }
  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "";

  let viewId: string | null = null;
  let engagementToken: string | null = null;
  let issuedVisitorToken: string | null = null;
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !secret) throw new Error("Analytics is not configured");
    const supabaseAdmin = createClient(url, secret);
    // Collapse CmsPage's bare-slug route alias (see canonicalizeCmsAlias
    // above) before this path gets categorised and stored.
    pagePath = await canonicalizeCmsAlias(pagePath, supabaseAdmin);

    let visitorId: string | null = null;
    if (visitorToken !== null && !isBot) {
      visitorId = await readVisitorToken(visitorToken, secret);
      if (visitorId) {
        issuedVisitorToken = visitorToken;
      } else {
        ({ id: visitorId, token: issuedVisitorToken } = await issueVisitorToken(secret));
      }
    }

    const { data, error } = await supabaseAdmin.rpc("analytics_record_view", {
      p: {
        ip: ipAddress,
        user_agent: userAgent.slice(0, 500),
        path: pagePath,
        category: classifyPathCategory(pagePath),
        consent,
        visitor_id: visitorId,
        is_bot: isBot,
        bot_name: detectedBotName,
        referrer: referrer || null,
        search_engine: searchEngine,
        attribution,
        browser: browserOf(userAgent),
        device: deviceOf(userAgent),
        language: languageOf(req.headers.get("accept-language")),
        country,
        country_source: countrySource,
      },
    });
    if (error) throw error;
    const recorded = (data as Array<{ view_id: string | null; recorded: boolean }> | null)?.[0];
    if (recorded?.recorded && recorded.view_id) {
      viewId = recorded.view_id;
      engagementToken = await issueEngagementToken(viewId, secret);
    }
  } catch (insertError) {
    console.error("track-visitor insert failed:", insertError);
    // Still 200 — analytics must not affect the visitor's experience.
  }

  return new Response(
    JSON.stringify({ tracked: viewId !== null, isBot, entityName: detectedBotName ?? PENDING_LABEL, viewId, engagementToken, visitorToken: issuedVisitorToken }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
