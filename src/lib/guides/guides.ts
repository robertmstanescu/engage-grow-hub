/**
 * Free guides: the empty page every new guide starts from, and the names
 * of the services the Guides screens sort by.
 *
 * Since 18 Dec 2026 (owner: "It shouldn't be code") the guides live only
 * in the database: each one is a `cms_pages` row with the slug
 * `guides/<slug>`, edited in Admin, Guides (`admin/guides/guideForm.ts`).
 * Nothing here holds guide copy. `buildGuideRows` lays out the eight
 * parts (hero, when, steps, adapt, template, proof, questions, booking
 * block) for a NEW guide; the form fills them in.
 *
 * A guide's hero carries `work_slug` (the Work piece it comes from, or
 * nothing for a stand-alone guide), `pillar` and `card` (the line under
 * its title on a guide card). The Work page finds its guide by that
 * `work_slug` (`lib/guides/guideLink.ts`), so linking the two is a choice
 * in the form, never a code change.
 */
import { PILLAR_COLORS, PILLAR_KEY_TO_SLUG } from "@/lib/constants/pillarColors";
import type { Pillar } from "@/lib/work/portfolio";
import { struggleContactRow } from "./workGuides";

/** The date a new guide shows as last checked, until the form sets its own. */
export const GUIDES_CHECKED = "2026-12-05";

export interface GuideItem {
  title: string;
  text: string;
}

/** What a guide's page is built from. The form starts from an empty one. */
export interface GuideEntry {
  /** The guide's slug inside `guides/` (no prefix, no slashes). */
  guide: string;
  title: string;
  /** The booking block's first title line ("Struggling with ...?"). */
  struggle: string;
  /** The line under the title on a guide card. */
  card: string;
  cover: string;
  coverAlt: string;
  /** The Work piece this guide comes from, if any. */
  work?: string;
  pillar: Pillar;
  answer: string;
  accent?: string;
  intro: string;
  when: { title: string; paras: string[] };
  steps: { title: string; items: GuideItem[] };
  adapt: { title: string; items: GuideItem[] };
  template: { title: string; intro: string; fold: string; lines: string[] };
  proof: { title: string; paras: string[]; eyebrow?: string };
  faq: { q: string; a: string }[];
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

/** One guide's page rows, in reading order. */
export const buildGuideRows = (g: GuideEntry): V1Row[] => {
  const id = (part: string) => `guide-${g.guide}-${part}`;
  const accent = PILLAR_COLORS[pillarSlug(g.pillar)] || "";
  const title = [`<p>${esc(g.title)}</p>`];
  if (g.accent) title.push(`<p><span style="color: ${accent}">${esc(g.accent)}</span></p>`);
  return [
    row(id("hero"), "hero", "Hero", {
      label: "Free guide",
      label_dot: true,
      color_label: accent,
      title_lines: title,
      title_size: "compact",
      body: `<p>${inline(g.intro)}</p>`,
      answer: g.answer,
      answer_strip: false,
      cta_label: "Book a free call",
      cta_url: "#contact",
      visual_layout: "half_bleed",
      visual_image_url: g.cover,
      visual_image_alt: g.coverAlt,
      /* Read by the Work page and the prerender to link the Work piece to
         this guide, and by the guide library to sort and caption its card. */
      ...(g.work ? { work_slug: g.work } : {}),
      card: g.card,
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
    struggleContactRow(id("contact"), g.struggle),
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
