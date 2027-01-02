/**
 * Edge Function: sitemap
 * ──────────────────────────────────────────────────────────────────────────
 * The sitemap search engines read, written fresh from the database, so a
 * scheduled page is listed without a site publish (owner, 2 Jan 2027: "Let's
 * make it automatic"). `public/robots.txt` names this address. The site's own
 * /sitemap.xml stays as the copy made at each publish.
 *
 * It reads with the PUBLIC key, never the service role: the access rules then
 * hide every draft and scheduled page, even if a filter here were wrong.
 * If the database can't answer, it says 503 and not an empty list, so a search
 * engine keeps the last good sitemap and comes back.
 */
// @ts-types="../_shared/sitemap.d.mts"
import { canonicalOrigin, sitemapEntries, sitemapXml } from "../_shared/sitemap.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const PUBLIC_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

async function rows(query: string) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
    headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${PUBLIC_KEY}` },
  });
  if (!res.ok) throw new Error(`${query.split("?")[0]} answered ${res.status}`);
  return res.json();
}

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const [site, cmsPages, blogPosts, workItems] = await Promise.all([
      rows("site_content?section_key=in.(brand_settings,main_page_seo)&select=section_key,content,updated_at"),
      rows("cms_pages?status=eq.published&select=slug,updated_at&order=slug.asc"),
      rows("blog_posts?status=eq.published&select=slug,published_at,revised_at&order=published_at.desc"),
      rows("work_items?status=eq.published&select=slug,updated_at&order=sort_order.asc"),
    ]);
    const section = (key: string) => site.find((row: { section_key: string }) => row.section_key === key);
    const origin = canonicalOrigin(section("brand_settings")?.content);
    if (!origin) throw new Error("the site's own address is not set in the brand settings");

    const entries = sitemapEntries({
      homeUpdatedAt: section("main_page_seo")?.updated_at,
      cmsPages,
      blogPosts,
      workItems,
    });
    return new Response(req.method === "HEAD" ? null : sitemapXml(origin, entries), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("sitemap:", error instanceof Error ? error.message : error);
    return new Response("The sitemap is not available right now.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "600" },
    });
  }
});
