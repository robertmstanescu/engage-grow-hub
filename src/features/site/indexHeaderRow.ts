/**
 * A CMS page can open with the plain index header instead of the full
 * hero (owner, 6 Dec 2026): its first row is a `hero` whose content has
 * `look: "index"`. The page then draws <IndexHeader/> from that row's
 * label, title and body, exactly like /blog/, and renders the other rows
 * as usual. Render-time only: the stored row is untouched, so the
 * prerender, the footer's plain answer and the builder still read it.
 */
import type { PageRow } from "@/types/rows";

export interface IndexHeaderWords {
  label: string;
  title: string;
  lede: string;
}

/** Strips tags and decodes the few entities the editors write. */
const plain = (html: unknown): string =>
  String(html ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>\s*<p>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

/** Reads a row's content whatever shape it was saved in (V1 or V3 hero). */
const heroContent = (row: unknown): Record<string, unknown> | null => {
  if (!row || typeof row !== "object") return null;
  const r = row as { type?: string; content?: unknown };
  if (r.type !== "hero") return null;
  return r.content && typeof r.content === "object" ? (r.content as Record<string, unknown>) : null;
};

/**
 * Splits the index header off the top of a page's rows.
 * Returns `header: null` (and the rows unchanged) for any other page.
 */
export const splitIndexHeader = (rows: PageRow[]): { header: IndexHeaderWords | null; rows: PageRow[] } => {
  const c = heroContent(rows[0]);
  if (!c || c.look !== "index") return { header: null, rows };
  const lines = Array.isArray(c.title_lines) ? c.title_lines : [c.title_line1, c.title_line2];
  const title = lines.map(plain).filter(Boolean).join(" ");
  if (!title) return { header: null, rows };
  return {
    header: { label: plain(c.label), title, lede: plain(c.body) },
    rows: rows.slice(1),
  };
};
