/**
 * The published guides as cards: read from `cms_pages` (slug
 * `guides/<slug>`), with the hero's `work_slug` and `pillar` and the
 * struggle line from `WORK_GUIDES`. Kept apart from the row so it can be
 * tested without a browser.
 */
import { WORK_GUIDES } from "@/lib/guides/workGuides";

export type GuideCardData = {
  slug: string;
  path: string;
  title: string;
  struggle: string;
  /** The line under the title: result, then what is inside to copy. */
  card: string;
  /** Pillar key (ic, ex, pay, ops, hrbp, mgr); "" when unknown. */
  pillar: string;
  cover: string;
};

type RawGuide = { slug?: unknown; title?: unknown; hero?: unknown };

/** One stored page to a card, or null when it is not a usable guide. */
export const toGuideCard = (raw: RawGuide): GuideCardData | null => {
  const slug = typeof raw.slug === "string" ? raw.slug : "";
  if (!slug.startsWith("guides/") || slug.length <= "guides/".length) return null;
  const hero = (raw.hero && typeof raw.hero === "object" ? raw.hero : {}) as Record<string, unknown>;
  const work = typeof hero.work_slug === "string" ? hero.work_slug : "";
  const link = work ? WORK_GUIDES[work] : undefined;
  const title = typeof raw.title === "string" && raw.title ? raw.title : link?.title || "";
  if (!title) return null;
  return {
    slug,
    path: `/${slug}/`,
    title,
    struggle: link?.struggle || "",
    card: link?.card || link?.struggle || "",
    pillar: typeof hero.pillar === "string" ? hero.pillar : "",
    cover: work ? `/work/${work}/cover.webp` : "",
  };
};
