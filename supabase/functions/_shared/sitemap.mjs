/**
 * THE SITEMAP'S ONE LIST OF PAGES
 * ────────────────────────────────────────────────────────────────────────
 * Two places print a sitemap, and both use this file, so they can't differ:
 *   - the `sitemap` edge function, which reads the database on each request,
 *     so a scheduled page is listed minutes after it opens;
 *   - `scripts/prerender-seo.mjs`, which writes /sitemap.xml at a publish.
 *
 * Plain JavaScript without imports, because Deno (the function), Node (the
 * postbuild script) and Vitest all load it.
 */

/** Sections served from the site root. Mirrors src/lib/cmsPagePath.ts (a test compares them). */
const ROOT_SECTIONS = ["services", "guides"];

const trailing = (p) => (p.endsWith("/") ? p : `${p}/`);

/** Public address of a CMS page: services and guides at the root, the rest under /p/. */
export function cmsPagePath(slug) {
  const atRoot = ROOT_SECTIONS.some((s) => slug === s || slug.startsWith(`${s}/`));
  return atRoot ? `/${trailing(slug)}` : `/p/${trailing(slug)}`;
}

/** The newest of some dates, compared as moments and not as text; undefined when there are none. */
const newest = (dates) =>
  dates.filter(Boolean).reduce((a, b) => (!a || new Date(b) > new Date(a) ? b : a), undefined);

/** A post's date: its last real update, else its publication day (owner, 6 Dec 2026). */
const postDate = (post) => post.revised_at || post.published_at;

/**
 * Every public page, in the order the sitemap prints them.
 * All rows must already be published ones.
 */
export function sitemapEntries({ homeUpdatedAt, cmsPages, blogPosts, workItems }) {
  const withSlug = (rows) => (rows || []).filter((row) => row && row.slug);
  const posts = withSlug(blogPosts);
  const pieces = withSlug(workItems);
  return [
    { path: "/", lastmod: homeUpdatedAt, changefreq: "weekly", priority: "1.0" },
    // The blog index is its list of posts, so a new post is what changes it.
    { path: "/blog/", lastmod: newest(posts.map(postDate)), changefreq: "weekly", priority: "0.8" },
    ...withSlug(cmsPages).map((page) => ({
      path: cmsPagePath(page.slug),
      lastmod: page.updated_at,
      changefreq: "monthly",
      priority: "0.7",
    })),
    ...posts.map((post) => ({
      path: `/blog/${trailing(post.slug)}`,
      lastmod: postDate(post),
      changefreq: "monthly",
      priority: "0.6",
    })),
    // No Work index without a published piece.
    ...(pieces.length
      ? [{ path: "/work/", lastmod: newest(pieces.map((p) => p.updated_at)), changefreq: "weekly", priority: "0.8" }]
      : []),
    ...pieces.map((piece) => ({
      path: `/work/${trailing(piece.slug)}`,
      lastmod: piece.updated_at,
      changefreq: "monthly",
      priority: "0.6",
    })),
  ];
}

const escapeXml = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** The site's own address from the brand settings, without a slash at the end; "" when unset. */
export function canonicalOrigin(brandSettings) {
  return String(brandSettings?.identity?.canonicalOrigin || "").trim().replace(/\/+$/, "");
}

/** The entries as a sitemap file. */
export function sitemapXml(origin, entries) {
  const urls = entries.map(({ path, lastmod, changefreq, priority }) => {
    const lines = [`    <loc>${escapeXml(`${origin}${path}`)}</loc>`];
    if (lastmod) lines.push(`    <lastmod>${new Date(lastmod).toISOString().split("T")[0]}</lastmod>`);
    lines.push(`    <changefreq>${changefreq}</changefreq>`, `    <priority>${priority}</priority>`);
    return `  <url>\n${lines.join("\n")}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
