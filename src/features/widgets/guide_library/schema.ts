/**
 * Guide library — content schema.
 *
 * The free guides, filtered by service and shown one scrollable row per
 * service (owner, 5 Dec 2026), like /work and /blog/. The row stores only
 * an optional heading; the guides come from `cms_pages` at render time.
 *
 * `zod/mini` because this schema ships in the PUBLIC bundle.
 */
import * as z from "zod/mini";

const str = (fallback = "") => z._default(z.string(), fallback);

export const guideLibrarySchema = z.looseObject({
  /** Small label above the heading. */
  eyebrow: str(),
  /** Optional heading above the filter; empty shows none. */
  title: str(),
  color_eyebrow: str(),
  color_title: str(),
});

export type GuideLibraryContent = z.infer<typeof guideLibrarySchema>;
export const GUIDE_LIBRARY_DEFAULTS: GuideLibraryContent = guideLibrarySchema.parse({});
