/**
 * The published free guide that belongs to a Work piece, found by the
 * `work_slug` on the guide's hero (v1 rows keep it on the first row's
 * content, v3 rows on the first widget's data). See `lib/guides/guideLink.ts`.
 *
 * Returns null when there is none, when the slug is not a plain slug, or
 * when the query fails: the Work page then simply shows no guide card.
 */
import { supabase } from "@/integrations/supabase/client";
import { isPlainSlug, toGuideLink, workSlugOf, type GuideLink } from "@/lib/guides/guideLink";

export const fetchGuideForWork = async (workSlug: string): Promise<GuideLink | null> => {
  if (!isPlainSlug(workSlug)) return null;
  const { data, error } = await supabase
    .from("cms_pages")
    .select("slug, title, page_rows, created_at")
    .like("slug", "guides/%")
    .eq("status", "published")
    .or(
      `page_rows->0->content->>work_slug.eq.${workSlug},` +
        `page_rows->0->columns->0->cells->0->widgets->0->data->>work_slug.eq.${workSlug}`,
    )
    .order("created_at", { ascending: true })
    .limit(5);
  if (error || !Array.isArray(data)) return null;
  // Double-check in code: only a page whose hero really names this piece.
  for (const page of data as Array<{ slug?: unknown; title?: unknown; page_rows?: unknown }>) {
    if (workSlugOf(page.page_rows) !== workSlug) continue;
    const link = toGuideLink(page);
    if (link) return link;
  }
  return null;
};
