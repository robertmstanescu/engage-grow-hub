/**
 * The published guides as cards: read from `cms_pages` (slug
 * `guides/<slug>`). Everything on a card comes from the guide's hero, as
 * written in Admin, Guides: `pillar`, `card` (the line under the title)
 * and the cover picture (owner, 18 Dec 2026: guides live in the
 * database, never in code). Kept apart from the row so it can be tested
 * without a browser.
 */

export type GuideCardData = {
  slug: string;
  path: string;
  title: string;
  /** The line under the title: result, then what is inside to copy. */
  card: string;
  /** Pillar key (ic, ex, pay, ops, hrbp, mgr); "" when unknown. */
  pillar: string;
  cover: string;
  /** When the page was created (ISO), "" when unknown; newest lead the band. */
  created: string;
};

/** `hero` is the first row's v1 content; `hero_v3` its first widget's data
 *  when the page builder saved the guide in the v3 shape. */
type RawGuide = { slug?: unknown; title?: unknown; hero?: unknown; hero_v3?: unknown; created_at?: unknown };

/** One stored page to a card, or null when it is not a usable guide. */
export const toGuideCard = (raw: RawGuide): GuideCardData | null => {
  const slug = typeof raw.slug === "string" ? raw.slug : "";
  if (!slug.startsWith("guides/") || slug.length <= "guides/".length) return null;
  const source = raw.hero && typeof raw.hero === "object" ? raw.hero : raw.hero_v3 && typeof raw.hero_v3 === "object" ? raw.hero_v3 : {};
  const hero = source as Record<string, unknown>;
  const work = typeof hero.work_slug === "string" ? hero.work_slug : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) return null;
  return {
    slug,
    path: `/${slug}/`,
    title,
    card: typeof hero.card === "string" ? hero.card : "",
    pillar: typeof hero.pillar === "string" ? hero.pillar : "",
    /* The hero's picture is the card's picture, so a new cover chosen in
       the Guides form shows on the card too. */
    cover: (typeof hero.visual_image_url === "string" && hero.visual_image_url) || (work ? `/work/${work}/cover.webp` : ""),
    created: typeof raw.created_at === "string" ? raw.created_at : "",
  };
};

/**
 * The newest guides first (owner, 6 Dec 2026: the guides page opens on the
 * three most recent, like /work and /blog/). Each guide's `created_at` is
 * unique (the first 23 were spaced a millisecond apart in the order they
 * were written); equal dates, if any, fall back to A to Z.
 */
const when = (iso: string) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
};

export const newestGuides = (guides: GuideCardData[], count: number): GuideCardData[] =>
  [...guides]
    .sort((a, b) => when(b.created) - when(a.created) || a.title.localeCompare(b.title, "en"))
    .slice(0, count);

/** How the guide library orders its cards: newest first, or A to Z by title. */
export type GuideOrder = "newest" | "az";

/** Every guide in the chosen order (the shelves and the grid both use it). */
export const sortGuides = (guides: GuideCardData[], order: GuideOrder): GuideCardData[] =>
  order === "az"
    ? [...guides].sort((a, b) => a.title.localeCompare(b.title, "en"))
    : newestGuides(guides, guides.length);
