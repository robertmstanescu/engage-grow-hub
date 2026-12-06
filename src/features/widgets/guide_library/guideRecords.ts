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
  /** When the page was created (ISO), "" when unknown; newest lead the band. */
  created: string;
  /** Position in WORK_GUIDES (later = added later); breaks ties in `created`. */
  order: number;
};

type RawGuide = { slug?: unknown; title?: unknown; hero?: unknown; created_at?: unknown };

const WORK_ORDER = Object.keys(WORK_GUIDES);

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
    created: typeof raw.created_at === "string" ? raw.created_at : "",
    order: work ? WORK_ORDER.indexOf(work) : -1,
  };
};

/**
 * The newest guides first (owner, 6 Dec 2026: the guides page opens on the
 * three most recent, like /work and /blog/). The first 23 were all loaded
 * in one go, so equal dates fall back to the order they were added in.
 */
export const newestGuides = (guides: GuideCardData[], count: number): GuideCardData[] =>
  [...guides]
    .sort((a, b) => (a.created === b.created ? b.order - a.order : a.created < b.created ? 1 : -1))
    .slice(0, count);
