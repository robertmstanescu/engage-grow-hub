/**
 * Scheduled updates for live blog posts (`blog_post_updates`).
 *
 * A live post changes the moment it is saved. When the owner wants an
 * edit to go live on a later day (and the post's "updated" date to move
 * on that day, not today), the editor stores the new words here instead,
 * with a time. pg_cron (`apply_due_blog_post_updates`, every 5 minutes)
 * copies them onto the post when they fall due; the post's own triggers
 * then stamp `updated_at`, which is the BlogPosting `dateModified`.
 *
 * Only the fields in SCHEDULABLE_FIELDS travel; everything else on the
 * post (cover, tags, category, slug) is saved the usual way.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

// Keep the committed migration's contract available while generated types
// reflect the database before that migration has been applied.
type ScheduledUpdateRow = {
  id: string;
  post_id: string;
  publish_at: string;
  changes: Json;
  note: string | null;
  status: string;
  applied_at: string | null;
  error: string | null;
  created_at: string;
  created_by: string | null;
};
type ScheduledUpdateInsert = Pick<ScheduledUpdateRow, "post_id" | "publish_at" | "changes"> &
  Partial<Omit<ScheduledUpdateRow, "post_id" | "publish_at" | "changes">>;
type ScheduledUpdatesDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      blog_post_updates: {
        Row: ScheduledUpdateRow;
        Insert: ScheduledUpdateInsert;
        Update: Partial<ScheduledUpdateRow>;
        Relationships: [];
      };
    };
  };
};
const updatesClient = supabase as SupabaseClient<ScheduledUpdatesDatabase>;

/** The post fields a scheduled update may change (mirrors the SQL function). */
export const SCHEDULABLE_FIELDS = [
  "title",
  "excerpt",
  "content",
  "meta_title",
  "meta_description",
  "ai_summary",
] as const;

export type SchedulableField = (typeof SCHEDULABLE_FIELDS)[number];
export type UpdateChanges = Partial<Record<SchedulableField, string | null>>;

export interface BlogPostUpdate {
  id: string;
  post_id: string;
  publish_at: string;
  changes: UpdateChanges;
  note: string | null;
  status: "pending" | "applied" | "cancelled" | "failed";
  applied_at: string | null;
  error: string | null;
  created_at: string;
}

type Fields = Partial<Record<SchedulableField, string | null | undefined>>;

/** Trim to null, the same way the editor's normal save stores empty fields. */
const norm = (field: SchedulableField, v: string | null | undefined): string | null => {
  if (field === "title" || field === "content") return v ?? "";
  const t = (v ?? "").trim();
  return t ? t : null;
};

/**
 * The fields that differ between the live post and the edited form.
 * Returns an empty object when nothing schedulable changed, so the caller
 * can refuse an empty update.
 */
export const diffChanges = (live: Fields, edited: Fields): UpdateChanges => {
  const out: UpdateChanges = {};
  for (const f of SCHEDULABLE_FIELDS) {
    const a = norm(f, live[f]);
    const b = norm(f, edited[f]);
    if (a !== b) out[f] = b;
  }
  return out;
};

/** Plain-English names for the changed fields, for the list in the editor. */
export const FIELD_LABELS: Record<SchedulableField, string> = {
  title: "title",
  excerpt: "summary",
  content: "article",
  meta_title: "search title",
  meta_description: "search description",
  ai_summary: "AI summary",
};

export const describeChanges = (changes: UpdateChanges): string =>
  SCHEDULABLE_FIELDS.filter((f) => f in changes)
    .map((f) => FIELD_LABELS[f])
    .join(", ");

export const fetchPendingUpdates = (postId: string) =>
  updatesClient
    .from("blog_post_updates")
    .select("*")
    .eq("post_id", postId)
    .eq("status", "pending")
    .order("publish_at", { ascending: true });

/** Every pending update, for the posts list ("Update on 9 Dec"). */
export const fetchAllPendingUpdates = () =>
  updatesClient
    .from("blog_post_updates")
    .select("id, post_id, publish_at")
    .eq("status", "pending")
    .order("publish_at", { ascending: true });

export const scheduleBlogPostUpdate = (
  postId: string,
  publishAt: string,
  changes: UpdateChanges,
  note?: string,
) =>
  updatesClient.from("blog_post_updates").insert({
    post_id: postId,
    publish_at: publishAt,
    changes: changes as Json,
    note: note?.trim() || null,
  });

export const cancelBlogPostUpdate = (id: string) =>
  updatesClient.from("blog_post_updates").update({ status: "cancelled" }).eq("id", id);
