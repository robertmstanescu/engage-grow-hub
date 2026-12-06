/**
 * The /blog/ header words (owner, 6 Dec 2026).
 *
 * Robert chose the plain Blog header as the hero for every index page:
 * label, one title, one lede, left-aligned (`site/IndexHeader.tsx`).
 * The words come from the `blog_page` site content fields the admin
 * already edits (`header_label`, `header_title`, `header_subtitle`), so
 * the prerender, which reads the same fields, prints the same H1 and
 * intro. Empty fields, or the retired placeholder words, fall back to
 * the defaults below.
 */
export const BLOG_HERO_DEFAULTS = {
  label: "Blog",
  title: "Articles on people, culture and comms at work.",
  intro:
    "Each article takes one new law, court ruling or study and explains what it means for your people. Every article names its sources and ends with what to do next.",
} as const;

type BlogPageFields = {
  header_label?: string;
  header_title?: string;
  header_subtitle?: string;
};

/** Picks the stored value unless it is empty or a retired placeholder. */
const pick = (value: string | undefined, fallback: string, retired: string[] = []): string => {
  const v = (value ?? "").trim();
  return v && !retired.includes(v) ? v : fallback;
};

/** The three words of the /blog/ header, ready for <IndexHeader/>. */
export const blogHeaderWords = (page: BlogPageFields) => ({
  label: pick(page.header_label, BLOG_HERO_DEFAULTS.label, ["The blog"]),
  title: pick(page.header_title, BLOG_HERO_DEFAULTS.title, ["Blog", "Insights & Articles"]),
  lede: pick(page.header_subtitle, BLOG_HERO_DEFAULTS.intro, ["Articles, updates and ideas."]),
});
