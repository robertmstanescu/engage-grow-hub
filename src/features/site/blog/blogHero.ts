/**
 * The /blog/ hero, built as the same `hero` row the guides page uses
 * (owner, 6 Dec 2026: both heroes must look the same).
 *
 * The words come from the `blog_page` site content fields the admin
 * already edits (`header_label`, `header_title`, `header_accent`,
 * `header_subtitle`), so nothing new needs an editor and the prerender,
 * which reads the same fields, keeps printing the same H1 and intro.
 * Empty fields fall back to the defaults below.
 */
import type { PageRow } from "@/types/rows";

export const BLOG_HERO_DEFAULTS = {
  label: "Blog",
  title: "Articles on people, culture and comms at work.",
  accent: "Dug up, dated and sourced.",
  intro:
    "Each article takes one new law, court ruling or study and explains what it means for your people. Every article names its sources and ends with what to do next.",
} as const;

type BlogPageFields = {
  header_label?: string;
  header_title?: string;
  header_accent?: string;
  header_subtitle?: string;
};

/** Escapes text for the hero's HTML title and body fields. */
const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Picks the stored value unless it is empty or the retired placeholder. */
const pick = (value: string | undefined, fallback: string, retired: string[] = []): string => {
  const v = (value ?? "").trim();
  return v && !retired.includes(v) ? v : fallback;
};

export const buildBlogHeroRow = (page: BlogPageFields): PageRow => {
  // The old header's built-in words are treated as empty, so a page that
  // never had its own words gets the new defaults.
  const label = pick(page.header_label, BLOG_HERO_DEFAULTS.label, ["The blog"]);
  const title = pick(page.header_title, BLOG_HERO_DEFAULTS.title, ["Blog", "Insights & Articles"]);
  const accent = pick(page.header_accent, BLOG_HERO_DEFAULTS.accent);
  const intro = pick(page.header_subtitle, BLOG_HERO_DEFAULTS.intro, ["Articles, updates and ideas."]);
  return {
    id: "blog-hero",
    type: "hero",
    strip_title: "Hero",
    bg_color: "",
    layout: { alignment: "left", spaceTop: "tight", spaceBottom: "tight" },
    content: {
      label,
      label_dot: true,
      title_lines: [`<p>${esc(title)}</p>`, `<p><span class="mc-accent">${esc(accent)}</span></p>`],
      title_size: "compact",
      body: `<p>${esc(intro)}</p>`,
      answer_strip: false,
      cta_label: "Book a free call",
      cta_url: "#contact",
    },
  } as unknown as PageRow;
};
