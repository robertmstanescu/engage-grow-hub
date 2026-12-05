/**
 * WorkShowcaseAdmin — the showcase block's editor.
 *
 * Three fields: heading, button text, and the cards (up to five, in
 * order; the first is the large one). Items are ticked from the list of
 * work items and moved with the arrows. Labels name the outcome.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Field, SectionBox } from "@/features/admin/site-editor/FieldComponents";
import { SHOWCASE_MAX, showcaseIds, type WorkShowcaseContent } from "./schema";

interface Props {
  content: Record<string, unknown>;
  onChange: (field: string, value: unknown) => void;
}

interface ItemOption { id: string; title: string; status: string; honesty_label: string | null }

const WorkShowcaseAdmin = ({ content, onChange }: Props) => {
  const c = content as Partial<WorkShowcaseContent>;
  const ids = showcaseIds(c.item_ids);
  const [options, setOptions] = useState<ItemOption[]>([]);

  useEffect(() => {
    supabase
      .from("work_items")
      .select("id, title, status, honesty_label")
      .order("sort_order", { ascending: true })
      .then(({ data }) => setOptions((data as ItemOption[]) ?? []));
  }, []);

  const setIds = (next: string[]) => onChange("item_ids", next);
  const toggle = (id: string) => {
    if (ids.includes(id)) setIds(ids.filter((x) => x !== id));
    else if (ids.length < SHOWCASE_MAX) setIds([...ids, id]);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= ids.length) return;
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setIds(next);
  };
  const titleOf = (id: string) => options.find((o) => o.id === id)?.title || "(work item not found)";

  return (
    <div className="space-y-4">
      <Field label="Heading" value={typeof c.title === "string" ? c.title : "Selected work"} onChange={(v) => onChange("title", v)} />
      <Field label="Line under the heading" value={typeof c.subtitle === "string" ? c.subtitle : ""} onChange={(v) => onChange("subtitle", v)} hint="A short handwritten line. Empty hides it." />
      <Field label="Button text" value={typeof c.link_label === "string" ? c.link_label : "All work"} onChange={(v) => onChange("link_label", v)} hint="The button leads to the Work page. Empty hides it." />
      <SectionBox group label={`Cards, large first (${ids.length} of ${SHOWCASE_MAX})`}>
        {ids.length > 0 && (
          <ol className="space-y-1 mb-3">
            {ids.map((id, i) => (
              <li key={id} className="flex items-center gap-2 text-xs">
                <span className="w-16 opacity-70">{i === 0 ? "Large" : `Small ${i}`}</span>
                <span className="flex-1 truncate font-medium">{titleOf(id)}</span>
                <button type="button" className="px-1 opacity-70 hover:opacity-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Move up">↑</button>
                <button type="button" className="px-1 opacity-70 hover:opacity-100 disabled:opacity-30" disabled={i === ids.length - 1} onClick={() => move(i, i + 1)} aria-label="Move down">↓</button>
              </li>
            ))}
          </ol>
        )}
        {options.length === 0 && <p className="text-xs opacity-70">No work items yet. Add them under Work in the admin.</p>}
        <div className="space-y-1 max-h-72 overflow-y-auto">
          {options.map((opt) => {
            const picked = ids.includes(opt.id);
            return (
              <label key={opt.id} className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={picked}
                  disabled={!picked && ids.length >= SHOWCASE_MAX}
                  onChange={() => toggle(opt.id)}
                  className="accent-current mt-0.5"
                />
                <span>
                  {opt.title || "(untitled)"}
                  {opt.status !== "published" && <span className="opacity-60"> ({opt.status}, hidden)</span>}
                  {opt.honesty_label && <span className="block opacity-60">{opt.honesty_label}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </SectionBox>
    </div>
  );
};

export default WorkShowcaseAdmin;
