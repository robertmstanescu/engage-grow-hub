/**
 * "Schedule this update" for a LIVE blog post (owner, 5 Dec 2026).
 *
 * The normal Save changes a live post at once. This section saves the
 * edited words as a scheduled update instead: readers keep the current
 * version until the chosen time, then the post shows the edit and its
 * "updated" date moves to that day. pg_cron applies due updates once an
 * hour, at five past (`apply_due_blog_post_updates`).
 *
 * Only the words travel (title, summary, article, search fields, AI
 * summary); see SCHEDULABLE_FIELDS.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import AdminSection from "./ui/AdminSection";
import AdminField, { adminInputClass } from "./ui/AdminField";
import { SpinnerButton } from "@/components/ui/spinner-button";
import { runDbAction } from "@/services/db-helpers";
import {
  cancelBlogPostUpdate,
  describeChanges,
  diffChanges,
  fetchPendingUpdates,
  scheduleBlogPostUpdate,
  type BlogPostUpdate,
  type SchedulableField,
} from "@/services/blogPostUpdates";

type Fields = Partial<Record<SchedulableField, string | null>>;

interface Props {
  postId: string;
  /** The post as it is live now. */
  live: Fields;
  /** The editor's current form. */
  edited: Fields;
  /** Called after scheduling, so the editor can drop the unsaved edits. */
  onScheduled?: () => void;
}

/** Tomorrow at 09:00 local time, as a datetime-local value. */
const defaultWhen = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
};

const longWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const ScheduleUpdateSection = ({ postId, live, edited, onScheduled }: Props) => {
  const [when, setWhen] = useState(defaultWhen);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<BlogPostUpdate[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await fetchPendingUpdates(postId);
    setPending((data ?? []) as unknown as BlogPostUpdate[]);
  }, [postId]);

  useEffect(() => {
    load();
  }, [load]);

  const changes = diffChanges(live, edited);
  const changed = describeChanges(changes);

  const schedule = async () => {
    if (!changed) {
      toast.error("Edit the post first. Nothing has changed yet.");
      return;
    }
    const at = new Date(when);
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) {
      toast.error("Choose a future date and time.");
      return;
    }
    const ok = await runDbAction({
      action: () => scheduleBlogPostUpdate(postId, at.toISOString(), changes, note),
      setLoading: setSaving,
      successMessage: `Update scheduled for ${longWhen(at.toISOString())}`,
    });
    if (ok !== null) {
      setNote("");
      await load();
      onScheduled?.();
    }
  };

  const cancel = async (id: string) => {
    const ok = await runDbAction({ action: () => cancelBlogPostUpdate(id), successMessage: "Scheduled update cancelled" });
    if (ok !== null) await load();
  };

  return (
    <AdminSection
      title="Schedule this update"
      description="Readers keep the current version until the date you pick. Within the hour after it, the post shows your edits and its updated date moves to that day."
      defaultCollapsed={pending.length === 0}
    >
      {pending.length > 0 && (
        <ul className="space-y-2">
          {pending.map((u) => (
            <li key={u.id} className="flex items-start justify-between gap-3 rounded-md border border-border px-3 py-2">
              <span className="font-body text-xs text-foreground">
                <strong className="font-medium">{longWhen(u.publish_at)}</strong>
                {": "}
                {describeChanges(u.changes) || "no changes"}
                {u.note && <span className="block text-muted-foreground">{u.note}</span>}
              </span>
              <button type="button" className="admin-link" onClick={() => cancel(u.id)}>
                Cancel
              </button>
            </li>
          ))}
        </ul>
      )}

      <AdminField
        label="Goes live on"
        htmlFor="schedule-update-when"
        hint={changed ? `Will change: ${changed}.` : "Edit the post above, then pick a date. Cover, tags and category still save the usual way."}
      >
        <input
          id="schedule-update-when"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className={adminInputClass}
        />
      </AdminField>

      <AdminField label="Note for yourself (optional)" htmlFor="schedule-update-note">
        <input
          id="schedule-update-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="For example: new 2026 survey figures"
          className={adminInputClass}
        />
      </AdminField>

      <SpinnerButton
        isLoading={saving}
        loadingLabel="Scheduling…"
        onClick={schedule}
        disabled={!changed}
        className="admin-btn primary"
      >
        Schedule this update
      </SpinnerButton>
    </AdminSection>
  );
};

export default ScheduleUpdateSection;
