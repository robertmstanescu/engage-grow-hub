/**
 * Free guides: types, the page rows each guide becomes, and the Guides
 * index page.
 *
 * Source of truth for the copy is `entries.ts`; this file turns an entry
 * into `cms_pages` rows (v1 shape, normalised to v3 by the renderer like
 * every other stored page). `scripts/guides/build-sql.ts` writes the SQL
 * that loads them. Only that script and the tests import this file, so
 * none of the guide copy reaches the public bundle.
 *
 * Search intent (owner, 5 Dec 2026): a Work page is the proof ("how
 * Robert ran Town Halls at South Pole"); its guide answers the how-to
 * search around the same problem ("how to run a town hall people turn up
 * for"), so the two pages never compete. The guide links to the Work
 * page as the worked example and the Work page links back.
 */
import { PILLAR_COLORS, PILLAR_KEY_TO_SLUG } from "@/lib/constants/pillarColors";
import { GUIDE_ANSWERS } from "./answers";
import type { Pillar } from "@/lib/work/portfolio";
import { WORK_GUIDES, guidePath, guideSlug, struggleContactRow, type WorkGuideLink } from "./workGuides";

/** The date every guide was last checked, printed under its questions. */
export const GUIDES_CHECKED = "2026-12-05";

export interface GuideItem {
  title: string;
  text: string;
}

/**
 * A guide with no Work piece behind it (owner, 16 Dec 2026: "Not all of
 * the guides need to be linked to a work thing"). It carries its own link
 * record and cover, since there is no Work folder to borrow them from.
 */
export interface StandaloneGuideLink extends WorkGuideLink {
  /** Cover in public/ (served path), also the card picture. */
  cover: string;
  coverAlt: string;
  /** 1200x630 share image (served path). */
  ogImage: string;
}

export interface GuideEntry {
  /** The Work piece this guide belongs to (a key of WORK_GUIDES). Leave
   *  out for a standalone guide and give `own` instead. */
  work?: string;
  /** A standalone guide's own link record (only when `work` is absent). */
  own?: StandaloneGuideLink;
  pillar: Pillar;
  /** Search title, about 50 to 60 characters before the brand is added. */
  metaTitle: string;
  /** Search description, about 140 to 160 characters. */
  metaDescription: string;
  /** The plain answer: what the guide is and who it is for (footer, AI summary). */
  answer: string;
  /** Optional second headline line, shown in the service colour. */
  accent?: string;
  /** Answer-first opening under the headline, 40 to 60 words. */
  intro: string;
  when: { title: string; paras: string[] };
  steps: { title: string; items: GuideItem[] };
  adapt: { title: string; items: GuideItem[] };
  /** A template or checklist the reader can copy, folded closed on the page. */
  template: { title: string; intro: string; fold: string; lines: string[] };
  /** The worked example: one or two sentences that link to the Work page.
   *  A standalone guide points to its service page instead, under its own
   *  small heading (`eyebrow`). */
  proof: { title: string; paras: string[]; eyebrow?: string };
  faq: { q: string; a: string }[];
  /** The date this guide was last checked (YYYY-MM-DD); defaults to GUIDES_CHECKED. */
  checked?: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text with `[label](/path)` links, the same markup the Work entries use. */
export const inline = (s: string) =>
  esc(s).replace(/\[([^\]]+)\]\((\/[a-z0-9\-/#]*)\)/g, (_m, label: string, href: string) => `<a href="${href}">${label}</a>`);
const paras = (list: string[]) => list.map((p) => `<p>${inline(p)}</p>`).join("");
const list = (items: GuideItem[]) =>
  `<ul>${items.map((i) => `<li><strong>${esc(i.title)}.</strong> ${inline(i.text)}</li>`).join("")}</ul>`;

type V1Row = {
  id: string;
  type: string;
  strip_title: string;
  bg_color: string;
  layout: Record<string, unknown>;
  content: Record<string, unknown>;
};

const row = (id: string, type: string, strip: string, content: Record<string, unknown>): V1Row => ({
  id,
  type,
  strip_title: strip,
  bg_color: "",
  /* Guides read top to bottom like an article: every row left-aligned
     (the page's automatic alternation would push every other row right),
     with the tight section rhythm Home uses, so the page has no dead gaps. */
  layout: { alignment: "left", spaceTop: "tight", spaceBottom: "tight" },
  content,
});

/** The service a pillar key belongs to, as its URL slug. */
export const pillarSlug = (p: Pillar): string => PILLAR_KEY_TO_SLUG[p];

/** The link record for a guide, from the one shared map. */
export const linkFor = (g: GuideEntry): WorkGuideLink => {
  if (g.work && g.own) throw new Error(`Guide "${g.own.guide}" names a Work piece and its own link; pick one`);
  if (g.own) return g.own;
  const link = g.work ? WORK_GUIDES[g.work] : undefined;
  if (!link) throw new Error(`No WORK_GUIDES entry for work piece "${g.work}"`);
  return link;
};

/** The cover a guide shares with its Work piece (static files in public/work/<slug>/),
 *  or a standalone guide's own. */
export const guideCover = (g: GuideEntry) => g.own?.cover ?? `/work/${g.work}/cover.webp`;
export const guideOgImage = (g: GuideEntry) => g.own?.ogImage ?? `/work/${g.work}/og.jpg`;
/** The cover's alt text: a standalone guide's own, else the Work piece's (passed in). */
export const guideCoverAlt = (g: GuideEntry, workAlt: string) => g.own?.coverAlt ?? workAlt;

/** One guide's page rows, in reading order. */
export const buildGuideRows = (g: GuideEntry, coverAlt: string): V1Row[] => {
  const link = linkFor(g);
  const id = (part: string) => `guide-${link.guide}-${part}`;
  const accent = PILLAR_COLORS[pillarSlug(g.pillar)] || "";
  const title = [`<p>${esc(link.title)}</p>`];
  if (g.accent) title.push(`<p><span style="color: ${accent}">${esc(g.accent)}</span></p>`);
  return [
    row(id("hero"), "hero", "Hero", {
      label: "Free guide",
      label_dot: true,
      color_label: accent,
      title_lines: title,
      title_size: "compact",
      body: `<p>${inline(g.intro)}</p>`,
      answer: GUIDE_ANSWERS[link.guide] ?? g.answer,
      answer_strip: false,
      cta_label: "Book a free call",
      cta_url: "#contact",
      visual_layout: "half_bleed",
      visual_image_url: guideCover(g),
      visual_image_alt: guideCoverAlt(g, coverAlt),
      /* Read by the prerender to link the Work page back to this guide,
         and by the guide library to sort its card under a service. A
         standalone guide has no Work piece, so its card line travels on
         the hero for the library to print. */
      ...(g.work ? { work_slug: g.work } : { card: link.card }),
      pillar: g.pillar,
    }),
    row(id("when"), "text", "When to use it", {
      eyebrow: "When to use it",
      title_lines: [esc(g.when.title)],
      body: paras(g.when.paras),
    }),
    row(id("steps"), "process_steps", "Step by step", {
      eyebrow: "Step by step",
      title_lines: [esc(g.steps.title)],
      steps: g.steps.items.map((s) => ({ title: s.title, description: `<p>${inline(s.text)}</p>` })),
    }),
    row(id("adapt"), "text", "Adapt it", {
      eyebrow: "Adapt it",
      title_lines: [esc(g.adapt.title)],
      body: list(g.adapt.items),
    }),
    row(id("template"), "text", "Template", {
      eyebrow: "Copy this",
      title_lines: [esc(g.template.title)],
      body: `<p>${inline(g.template.intro)}</p>`,
      fold_label: g.template.fold,
      folded_body: `<ol class="checklist">${g.template.lines.map((l) => `<li>${inline(l)}</li>`).join("")}</ol>`,
    }),
    row(id("proof"), "text", "See it done", {
      eyebrow: g.proof.eyebrow ?? "See it done",
      title_lines: [esc(g.proof.title)],
      body: paras(g.proof.paras),
    }),
    row(id("faq"), "faq", "Questions", {
      eyebrow: "Questions people ask",
      title_lines: ["Quick answers"],
      items: g.faq.map((f) => ({ question: f.q, answer: `<p>${inline(f.a)}</p>` })),
      last_checked: g.checked ?? GUIDES_CHECKED,
    }),
    struggleContactRow(id("contact"), link.struggle),
  ];
};

/** The order services appear on the Guides page: the three lead services first. */
export const GUIDE_PILLAR_ORDER: Pillar[] = ["ic", "ex", "pay", "ops", "hrbp", "mgr"];

export const PILLAR_TITLES: Record<Pillar, string> = {
  ic: "Internal Communications",
  ex: "Employee Experience",
  pay: "Pay Transparency",
  ops: "People Operations",
  hrbp: "Fractional HRBP",
  mgr: "Manager Enablement",
};

/** The Guides index: a short hero, one card grid per service, then the booking block. */
export const buildGuidesIndexRows = (guides: GuideEntry[]): V1Row[] => {
  const out: V1Row[] = [
    /* `look: "index"` draws the plain Blog header (owner, 6 Dec 2026):
       one plain title, the brand line opens the lede, no button. */
    row("guides-hero", "hero", "Hero", {
      look: "index",
      label: "Free guides",
      title_lines: ["<p>Free guides to people, culture and comms work.</p>"],
      body: `<p>${esc(GUIDES_INDEX_INTRO)}</p>`,
      answer: GUIDES_INDEX_ANSWER,
      answer_strip: false,
    }),
  ];
  // One block lists every published guide with a service filter and a
  // row per service (owner, 5 Dec 2026), the same shape as /work and
  // /blog/; it reads the guides live, so a new guide needs no edit here.
  out.push(row("guides-library", "guide_library", "Guides", {}));
  out.push({
    ...struggleContactRow("guides-contact", "Want a hand putting a guide to work?"),
  });
  return out;
};

export const GUIDES_INDEX_TITLE = "Guides";
export const GUIDES_INDEX_META_TITLE = "Free HR and Internal Comms Guides";
export const GUIDES_INDEX_META_DESCRIPTION =
  "Free step-by-step guides from The Magic Coffin for start-ups and scale-ups: town halls, onboarding buddies, eNPS, pay ranges and manager training.";
export const GUIDES_INDEX_INTRO =
  "Take the method, keep the shovel. Each guide turns one piece of our work into steps you can run yourself: what to do, how to adapt it to your company and a template to copy. Each one links to the real example it comes from.";
export const GUIDES_INDEX_ANSWER =
  "Free HR and internal communications guides by Robert Stănescu of The Magic Coffin, for start-ups and scale-ups of 10 to 2,000 people. Each guide gives step-by-step instructions and templates for employee experience, pay transparency, people operations and manager training.";

export { guidePath, guideSlug };
