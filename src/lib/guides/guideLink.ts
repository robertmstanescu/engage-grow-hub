/**
 * The link between a Work piece and its free guide, read from the
 * guide's own page (owner, 18 Dec 2026: guides live in the database, and
 * pairing a guide with a Work piece should need no code change).
 *
 * A guide is a published `cms_pages` row with the slug `guides/<slug>`
 * whose hero names the Work piece in `work_slug`. Picking the piece in
 * Admin, Guides writes that field, and from then on:
 *  - the Work page shows a "Free guide" card linking to the guide, and
 *  - its booking block takes the guide's "Struggling with ...?" line.
 * The prerender (`scripts/prerender-seo.mjs`) pairs them the same way.
 *
 * Pure helpers only, so they are tested without a browser; the query
 * lives in `services/guideForWork.ts`.
 */
import { normalizeRowsToV3 } from "@/lib/migrations/rowMigrations";

export type GuideLink = {
  /** CMS slug, `guides/<slug>`. */
  slug: string;
  /** Public path, `/guides/<slug>/`. */
  path: string;
  title: string;
  /** The booking block's first title line on the guide; "" when missing. */
  struggle: string;
};

/** A Work slug is safe to put in a query filter only when it is a plain slug. */
export const isPlainSlug = (s: string): boolean => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

type Widget = { type?: unknown; data?: unknown };

/** Every widget on a page, in order, whatever shape (v1 or v3) it was saved in. */
const widgetsOf = (rows: unknown): Widget[] => {
  if (!Array.isArray(rows)) return [];
  try {
    const v3 = normalizeRowsToV3(rows.filter((r) => r && typeof r === "object") as Parameters<typeof normalizeRowsToV3>[0]);
    const out: Widget[] = [];
    for (const row of v3 ?? []) for (const col of row?.columns ?? []) for (const cell of col?.cells ?? []) for (const w of cell?.widgets ?? []) out.push(w as Widget);
    return out;
  } catch {
    return [];
  }
};

const dataOf = (w: Widget | undefined): Record<string, unknown> =>
  w && w.data && typeof w.data === "object" ? (w.data as Record<string, unknown>) : {};

/** The Work slug a guide's rows name in their hero, or "". */
export const workSlugOf = (rows: unknown): string => {
  const hero = widgetsOf(rows).find((w) => w.type === "hero");
  const slug = dataOf(hero).work_slug;
  return typeof slug === "string" ? slug : "";
};

/** One stored guide page to the link a Work page shows, or null when unusable. */
export const toGuideLink = (raw: { slug?: unknown; title?: unknown; page_rows?: unknown } | null | undefined): GuideLink | null => {
  if (!raw) return null;
  const slug = typeof raw.slug === "string" ? raw.slug : "";
  if (!slug.startsWith("guides/") || slug.length <= "guides/".length) return null;
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) return null;
  const contact = widgetsOf(raw.page_rows).find((w) => w.type === "contact");
  const lines = dataOf(contact).title_lines;
  const first = Array.isArray(lines) && typeof lines[0] === "string" ? stripHtml(lines[0]) : "";
  return { slug, path: `/${slug}/`, title, struggle: first };
};
