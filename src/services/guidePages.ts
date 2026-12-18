/**
 * Guide pages service: the free guides are `cms_pages` rows whose slug
 * starts with `guides/` (served at `/guides/<slug>/`). The admin's
 * Guides screen reads and writes them here; the page builder and the
 * public site read the same rows, so nothing is copied anywhere.
 *
 * Draft and publish follow every other page (US11): on a live guide an
 * edit waits in `draft_page_rows` (and the page title in the hero) until
 * Publish; on a draft guide it is saved straight to both columns.
 *
 * All functions return raw Supabase responses; wrap them in
 * `runDbAction` for toasts and loading state.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { searchFieldsPublish, type SearchFieldsRecord } from "@/services/searchDrafts";

type CmsPageRow = Database["public"]["Tables"]["cms_pages"]["Row"];
type CmsPageUpdate = Database["public"]["Tables"]["cms_pages"]["Update"];
type CmsPageInsert = Database["public"]["Tables"]["cms_pages"]["Insert"];

/** The slug prefix every guide carries. */
export const GUIDE_PREFIX = "guides/";

export type GuidePageRecord = CmsPageRow;

const json = (rows: unknown): NonNullable<Json> => rows as NonNullable<Json>;

/** Every guide page (not the /guides/ hub), newest first. */
export const fetchGuidePages = () =>
  supabase.from("cms_pages").select("*").like("slug", `${GUIDE_PREFIX}%`).order("created_at", { ascending: false });

/** The /guides/ hub page, if it exists. */
export const fetchGuidesHub = () =>
  supabase.from("cms_pages").select("id, slug, title, status").eq("slug", "guides").maybeSingle();

/** True when no other page uses this slug. */
export const guideSlugFree = async (fullSlug: string, exceptId?: string): Promise<boolean> => {
  const { data } = await supabase.from("cms_pages").select("id").eq("slug", fullSlug);
  return !(data ?? []).some((r) => r.id !== exceptId);
};

/** A new guide, saved as a draft (never live until Publish). */
export const createGuidePage = (title: string, fullSlug: string, rows: unknown[]) => {
  const insert: CmsPageInsert = {
    title,
    slug: fullSlug,
    template_type: "blank",
    page_rows: json(rows),
    draft_page_rows: json(rows),
    status: "draft",
  };
  return supabase.from("cms_pages").insert(insert).select("*").single();
};

/**
 * Save the form's rows. Live guide: only the draft changes (the title
 * column moves on Publish). Draft guide: both columns and the title.
 */
export const saveGuideRows = (page: Pick<CmsPageRow, "id" | "status">, rows: unknown[], title: string) => {
  const update: CmsPageUpdate =
    page.status === "published"
      ? { draft_page_rows: json(rows) }
      : { page_rows: json(rows), draft_page_rows: json(rows), title };
  return supabase.from("cms_pages").update(update).eq("id", page.id).select("*").single();
};

/** Publish: the draft rows, title and search fields go live together. */
export const publishGuidePage = (page: CmsPageRow, rows: unknown[], title: string) => {
  const update = {
    page_rows: json(rows),
    draft_page_rows: json(rows),
    title,
    status: "published",
    publish_at: null,
    expiry_at: null,
    ...searchFieldsPublish(page as unknown as SearchFieldsRecord, {}, ["meta_title", "meta_description", "ai_summary"]),
  } as CmsPageUpdate;
  return supabase.from("cms_pages").update(update).eq("id", page.id).select("*").single();
};

/** Take a guide off the site (it stays in the admin as a draft). */
export const unpublishGuidePage = (id: string) =>
  supabase.from("cms_pages").update({ status: "draft" }).eq("id", id).select("*").single();

/** Move a guide to a new address under /guides/. */
export const moveGuidePage = (id: string, fullSlug: string) =>
  supabase.from("cms_pages").update({ slug: fullSlug }).eq("id", id).select("*").single();
