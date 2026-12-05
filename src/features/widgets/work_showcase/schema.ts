/**
 * Work showcase — content schema.
 *
 * One large work card and up to four smaller ones beside it (Home,
 * owner 4 Dec 2026). The row stores only the heading, the button text
 * and which work items to show, in order: the first is the large card.
 * Titles, summaries and pictures come from `work_items` at render time,
 * so fixing an item fixes every page that shows it.
 *
 * `zod/mini` because this schema ships in the PUBLIC bundle.
 */
import * as z from "zod/mini";

const str = (fallback = "") => z._default(z.string(), fallback);

/** The most cards the block draws: one large and four small. */
export const SHOWCASE_MAX = 5;

export const workShowcaseSchema = z.looseObject({
  /** The heading. */
  title: str("Selected work"),
  /** A short handwritten line under the heading (owner, 5 Dec 2026); empty hides it. */
  subtitle: str(""),
  /** Text on the button that leads to /work; empty hides it. */
  link_label: str("All work"),
  /** Work item ids in order; the first is the large card. */
  item_ids: z._default(z.array(z.string()), [] as string[]),
});

export type WorkShowcaseContent = z.infer<typeof workShowcaseSchema>;
export const WORK_SHOWCASE_DEFAULTS: WorkShowcaseContent = workShowcaseSchema.parse({});

/**
 * The ids the block draws: non-empty strings, first occurrence only,
 * at most SHOWCASE_MAX. Shared by the block and the editor.
 */
export const showcaseIds = (ids: unknown): string[] => {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (typeof id === "string" && id && !seen.has(id)) seen.add(id);
    if (seen.size >= SHOWCASE_MAX) break;
  }
  return [...seen];
};
