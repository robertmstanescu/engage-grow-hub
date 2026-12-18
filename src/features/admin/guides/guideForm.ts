/**
 * The Guides editor's form, and how it maps onto a guide's page rows.
 *
 * A free guide is a CMS page (`guides/<slug>`) with eight rows in a fixed
 * order (hero, when, steps, adapt, template, proof, questions, booking),
 * first built by `lib/guides/guides.ts`. The admin's Guides screen
 * (owner, 18 Dec 2026: "a templated thing that I just fill in") edits
 * those rows as plain fields:
 *
 *   readGuideForm(rows)                 rows  -> fields
 *   applyGuideForm(rows, prev, next)    fields -> rows, touching ONLY the
 *                                       parts whose fields changed
 *
 * Text fields are plain words. A link is written `[label](/path)` and
 * bold `**words**`, the same markup the guide sources use. Anything the
 * page builder added on top (layout, colours, extra rows) stays as it
 * is, because a part is only rewritten when one of its own fields moves.
 *
 * Rows may be stored v1 (content on the row, how the guides were loaded)
 * or v3 (data on the row's widget, how the builder saves); both are read
 * and written in place, in their own shape.
 */
import { PILLAR_COLORS } from "@/lib/constants/pillarColors";
import { buildGuideRows, GUIDES_CHECKED, pillarSlug, type GuideEntry } from "@/lib/guides/guides";
import { WORK_GUIDES } from "@/lib/guides/workGuides";
import { isPageRowV2 } from "@/types/rows";
import type { Pillar } from "@/lib/work/portfolio";

/* ── Types ───────────────────────────────────────────────────────── */

export interface GuideItemForm { title: string; text: string }
export interface GuideFaqForm { q: string; a: string }

/** Everything a guide asks for, in page order. */
export interface GuideForm {
  /* Top of the page (hero) */
  title: string;
  accent: string;
  pillar: Pillar | "";
  work: string;
  cover: string;
  coverAlt: string;
  intro: string;
  /* When to use it */
  whenTitle: string;
  whenText: string;
  /* Step by step */
  stepsTitle: string;
  steps: GuideItemForm[];
  /* Adapt it */
  adaptTitle: string;
  adapt: GuideItemForm[];
  /* Copy this (folded template) */
  templateTitle: string;
  templateIntro: string;
  templateFold: string;
  /** One template line per text line. */
  templateLines: string;
  /* See it done */
  proofEyebrow: string;
  proofTitle: string;
  proofText: string;
  /* Questions */
  faq: GuideFaqForm[];
  checked: string;
  /* Booking block, card and footer */
  struggle: string;
  card: string;
  answer: string;
}

export type GuideField = keyof GuideForm;
export const GUIDE_FIELDS = [
  "title", "accent", "pillar", "work", "cover", "coverAlt", "intro",
  "whenTitle", "whenText", "stepsTitle", "steps", "adaptTitle", "adapt",
  "templateTitle", "templateIntro", "templateFold", "templateLines",
  "proofEyebrow", "proofTitle", "proofText", "faq", "checked",
  "struggle", "card", "answer",
] as const satisfies readonly GuideField[];

/** The page's parts, in order. Each row id ends with `-<part>`. */
export const GUIDE_PARTS = ["hero", "when", "steps", "adapt", "template", "proof", "faq", "contact"] as const;
export type GuidePart = (typeof GUIDE_PARTS)[number];

/** Which part each field lives in. */
const FIELD_PART: Record<GuideField, GuidePart> = {
  title: "hero", accent: "hero", pillar: "hero", work: "hero", cover: "hero", coverAlt: "hero", intro: "hero", card: "hero", answer: "hero",
  whenTitle: "when", whenText: "when",
  stepsTitle: "steps", steps: "steps",
  adaptTitle: "adapt", adapt: "adapt",
  templateTitle: "template", templateIntro: "template", templateFold: "template", templateLines: "template",
  proofEyebrow: "proof", proofTitle: "proof", proofText: "proof",
  faq: "faq", checked: "faq",
  struggle: "contact",
};

type Row = Record<string, unknown> & { id?: string; type?: string };
type Data = Record<string, unknown>;

/* ── Text <-> HTML ───────────────────────────────────────────────── */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&");

/** Links the form accepts: site paths, anchors, https and mail. */
const SAFE_HREF = /^(\/[^\s"()]*|#[^\s"()]*|https:\/\/[^\s"()]+|mailto:[^\s"()]+)$/;

/** One line of plain text with `[label](/path)` links and `**bold**` to HTML. */
export const textToInlineHtml = (text: string): string =>
  esc(text.replace(/\s*\n\s*/g, " ").trim())
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label: string, href: string) => {
      const raw = decode(href);
      return SAFE_HREF.test(raw) ? `<a href="${esc(raw)}">${label}</a>` : m;
    });

/** HTML back to the form's plain text (links and bold kept as markup). */
export const inlineHtmlToText = (html: string): string =>
  decode(
    String(html ?? "")
      .replace(/<a\s[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => `[${label.replace(/<[^>]*>/g, "")}](${href})`)
      .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, "**$2**")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]*>/g, ""),
  ).trim();

/** `<p>` blocks to text, one blank line between paragraphs. */
export const htmlToParas = (html: unknown): string => {
  const s = typeof html === "string" ? html : "";
  const parts = s.split(/<\/p>/i).map((p) => inlineHtmlToText(p)).filter(Boolean);
  return parts.join("\n\n");
};

/** Text with blank lines between paragraphs to `<p>` blocks. */
export const parasToHtml = (text: string): string =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${textToInlineHtml(p)}</p>`)
    .join("");

/** True when HTML holds formatting the plain form cannot show (italic, colour, headings…). */
export const hasExtraFormatting = (html: unknown): boolean => {
  if (typeof html !== "string") return false;
  const left = html
    .replace(/<a\s+href="[^"]*">|<\/a>/gi, "")
    .replace(/<\/?(p|strong|b|ul|li)>/gi, "")
    .replace(/<ol(\s+class="checklist")?>|<\/ol>/gi, "")
    .replace(/<br\s*\/?>/gi, "");
  return /<[a-z/]/i.test(left);
};

/* ── Row access (v1 and v3) ──────────────────────────────────────── */

const firstWidget = (row: Row): { type?: string; data?: Data } | undefined => {
  if (!isPageRowV2(row)) return undefined;
  for (const col of (row as { columns: Array<{ cells?: Array<{ widgets?: unknown[] }>; widgets?: unknown[] }> }).columns) {
    const ws = col.cells ? col.cells.flatMap((c) => c.widgets ?? []) : col.widgets ?? [];
    if (ws.length) return ws[0] as { type?: string; data?: Data };
  }
  return undefined;
};

export const rowType = (row: Row): string => (isPageRowV2(row) ? firstWidget(row)?.type ?? "" : String(row.type ?? ""));
export const rowData = (row: Row | undefined): Data => {
  if (!row) return {};
  if (isPageRowV2(row)) return firstWidget(row)?.data ?? {};
  return (row.content as Data) ?? {};
};

/** A copy of `row` with `patch` merged into its data, in the row's own shape. */
const patchRow = (row: Row, patch: Data): Row => {
  if (!isPageRowV2(row)) return { ...row, content: { ...((row.content as Data) ?? {}), ...patch } };
  let done = false;
  const touch = (ws: Array<{ data?: Data }>) =>
    ws.map((w) => {
      if (done) return w;
      done = true;
      return { ...w, data: { ...(w.data ?? {}), ...patch } };
    });
  const r = row as unknown as { columns: Array<{ cells?: Array<{ widgets: Array<{ data?: Data }> }>; widgets?: Array<{ data?: Data }> }> };
  return {
    ...row,
    columns: r.columns.map((col) =>
      col.cells
        ? { ...col, cells: col.cells.map((cell) => ({ ...cell, widgets: touch(cell.widgets ?? []) })) }
        : col.widgets
          ? { ...col, widgets: touch(col.widgets) }
          : col,
    ),
  } as Row;
};

/** Where each part sits in `rows` (-1 when missing). Id suffix first, then type order. */
export const findParts = (rows: Row[]): Record<GuidePart, number> => {
  const at = Object.fromEntries(GUIDE_PARTS.map((p) => [p, -1])) as Record<GuidePart, number>;
  rows.forEach((r, i) => {
    const id = String(r.id ?? "");
    const part = GUIDE_PARTS.find((p) => id.endsWith(`-${p}`));
    if (part && at[part] === -1) at[part] = i;
  });
  // Fallback for rows whose ids were changed: by type, in page order.
  const unclaimed = (i: number) => !Object.values(at).includes(i);
  const byType = (type: string, n = 0) => rows.map((r, i) => (rowType(r) === type && unclaimed(i) ? i : -1)).filter((i) => i >= 0)[n] ?? -1;
  if (at.hero === -1) at.hero = byType("hero");
  if (at.steps === -1) at.steps = byType("process_steps");
  if (at.faq === -1) at.faq = byType("faq");
  if (at.contact === -1) at.contact = byType("contact");
  for (const part of ["when", "adapt", "template", "proof"] as const) if (at[part] === -1) at[part] = byType("text");
  return at;
};

/* ── Reading ─────────────────────────────────────────────────────── */

const str = (v: unknown) => (typeof v === "string" ? v : "");
const lines = (v: unknown): string[] => (Array.isArray(v) ? v.map((l) => (typeof l === "string" ? l : str((l as { text?: unknown })?.text))) : []);
const titleText = (data: Data, n = 0) => inlineHtmlToText(lines(data.title_lines)[n] ?? "");

/** A guide's rows as form fields. */
export const readGuideForm = (rowsIn: unknown): GuideForm => {
  const rows = (Array.isArray(rowsIn) ? rowsIn : []) as Row[];
  const at = findParts(rows);
  const d = (p: GuidePart) => rowData(rows[at[p]]);
  const hero = d("hero");
  const work = str(hero.work_slug);
  const adaptHtml = str(d("adapt").body);
  const adapt = [...adaptHtml.matchAll(/<li>([\s\S]*?)<\/li>/gi)].map(([, li]) => {
    const m = li.match(/^\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*)$/i);
    return m ? { title: inlineHtmlToText(m[1]).replace(/\.$/, ""), text: inlineHtmlToText(m[2]) } : { title: "", text: inlineHtmlToText(li) };
  });
  const tpl = d("template");
  const templateLines = [...str(tpl.folded_body).matchAll(/<li>([\s\S]*?)<\/li>/gi)].map(([, li]) => inlineHtmlToText(li));
  const steps = Array.isArray(d("steps").steps) ? (d("steps").steps as Data[]) : [];
  const faqItems = Array.isArray(d("faq").items) ? (d("faq").items as Data[]) : [];
  return {
    title: titleText(hero, 0),
    accent: titleText(hero, 1),
    pillar: (str(hero.pillar) as Pillar) || "",
    work,
    cover: str(hero.visual_image_url),
    coverAlt: str(hero.visual_image_alt),
    intro: htmlToParas(hero.body),
    whenTitle: titleText(d("when")),
    whenText: htmlToParas(d("when").body),
    stepsTitle: titleText(d("steps")),
    steps: steps.map((s) => ({ title: str(s.title), text: htmlToParas(s.description) })),
    adaptTitle: titleText(d("adapt")),
    adapt,
    templateTitle: titleText(tpl),
    templateIntro: htmlToParas(tpl.body),
    templateFold: str(tpl.fold_label),
    templateLines: templateLines.join("\n"),
    proofEyebrow: str(d("proof").eyebrow),
    proofTitle: titleText(d("proof")),
    proofText: htmlToParas(d("proof").body),
    faq: faqItems.map((f) => ({ q: str(f.question), a: htmlToParas(f.answer) })),
    checked: str(d("faq").last_checked),
    struggle: titleText(d("contact")),
    card: str(hero.card) || (work ? WORK_GUIDES[work]?.card ?? "" : ""),
    answer: str(hero.answer),
  };
};

/** The raw HTML behind each field, for the "extra formatting" note. */
export const fieldHtml = (rowsIn: unknown): Partial<Record<GuideField, string>> => {
  const rows = (Array.isArray(rowsIn) ? rowsIn : []) as Row[];
  const at = findParts(rows);
  const d = (p: GuidePart) => rowData(rows[at[p]]);
  const steps = Array.isArray(d("steps").steps) ? (d("steps").steps as Data[]) : [];
  const faq = Array.isArray(d("faq").items) ? (d("faq").items as Data[]) : [];
  return {
    intro: str(d("hero").body),
    whenText: str(d("when").body),
    steps: steps.map((s) => str(s.description)).join(""),
    adapt: str(d("adapt").body),
    templateIntro: str(d("template").body),
    templateLines: str(d("template").folded_body),
    proofText: str(d("proof").body),
    faq: faq.map((f) => str(f.answer)).join(""),
  };
};

/* ── Writing ─────────────────────────────────────────────────────── */

const accentColour = (pillar: string) => (pillar ? PILLAR_COLORS[pillarSlug(pillar as Pillar)] || "" : "");

/** The new data for one part, from the form, merged over what the row holds. */
const partPatch = (part: GuidePart, f: GuideForm, data: Data, changed: Set<GuideField>): Data => {
  const has = (...keys: GuideField[]) => keys.some((k) => changed.has(k));
  const out: Data = {};
  switch (part) {
    case "hero": {
      if (has("title", "accent", "pillar")) {
        const colour = accentColour(f.pillar);
        const t = [`<p>${esc(f.title.trim())}</p>`];
        if (f.accent.trim()) t.push(`<p><span style="color: ${colour}">${esc(f.accent.trim())}</span></p>`);
        out.title_lines = t;
      }
      if (has("pillar")) {
        out.pillar = f.pillar;
        out.color_label = accentColour(f.pillar);
      }
      if (has("work")) out.work_slug = f.work || undefined;
      if (has("cover")) out.visual_image_url = f.cover;
      if (has("coverAlt")) out.visual_image_alt = f.coverAlt;
      if (has("intro")) out.body = parasToHtml(f.intro);
      if (has("card")) out.card = f.card.trim();
      if (has("answer")) out.answer = f.answer.trim();
      return out;
    }
    case "when":
      if (has("whenTitle")) out.title_lines = [esc(f.whenTitle.trim())];
      if (has("whenText")) out.body = parasToHtml(f.whenText);
      return out;
    case "steps": {
      if (has("stepsTitle")) out.title_lines = [esc(f.stepsTitle.trim())];
      if (has("steps")) {
        const old = Array.isArray(data.steps) ? (data.steps as Data[]) : [];
        out.steps = f.steps.map((s, i) => ({ ...(old[i] ?? {}), title: s.title.trim(), description: parasToHtml(s.text) }));
      }
      return out;
    }
    case "adapt":
      if (has("adaptTitle")) out.title_lines = [esc(f.adaptTitle.trim())];
      if (has("adapt")) out.body = `<ul>${f.adapt.map((i) => `<li><strong>${esc(i.title.trim().replace(/\.$/, ""))}.</strong> ${textToInlineHtml(i.text)}</li>`).join("")}</ul>`;
      return out;
    case "template":
      if (has("templateTitle")) out.title_lines = [esc(f.templateTitle.trim())];
      if (has("templateIntro")) out.body = parasToHtml(f.templateIntro);
      if (has("templateFold")) out.fold_label = f.templateFold.trim();
      if (has("templateLines")) {
        const items = f.templateLines.split("\n").map((l) => l.trim()).filter(Boolean);
        out.folded_body = `<ol class="checklist">${items.map((l) => `<li>${textToInlineHtml(l)}</li>`).join("")}</ol>`;
      }
      return out;
    case "proof":
      if (has("proofEyebrow")) out.eyebrow = f.proofEyebrow.trim();
      if (has("proofTitle")) out.title_lines = [esc(f.proofTitle.trim())];
      if (has("proofText")) out.body = parasToHtml(f.proofText);
      return out;
    case "faq": {
      if (has("faq")) {
        const old = Array.isArray(data.items) ? (data.items as Data[]) : [];
        out.items = f.faq.map((q, i) => ({ ...(old[i] ?? {}), question: q.q.trim(), answer: parasToHtml(q.a) }));
      }
      if (has("checked")) out.last_checked = f.checked;
      return out;
    }
    case "contact": {
      if (has("struggle")) {
        const rest = lines(data.title_lines).slice(1);
        out.title_lines = [`<p>${esc(f.struggle.trim())}</p>`, ...rest];
      }
      return out;
    }
  }
};

/** Drop `undefined` keys a patch uses to clear a value (`work_slug`). */
const clean = (d: Data): Data => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined));

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The fields that differ between two forms. */
export const changedFields = (prev: GuideForm, next: GuideForm): GuideField[] =>
  GUIDE_FIELDS.filter((k) => !sameValue(prev[k], next[k]));

/**
 * Write `next` into `rows`. Only the parts whose fields differ from
 * `prev` are touched (pass `"all"` to rewrite every part). A missing
 * part is added from the guide template in its place in the order.
 */
export const applyGuideForm = (rowsIn: unknown, prev: GuideForm | "all", next: GuideForm, slug = "guide"): Row[] => {
  const rows = [...((Array.isArray(rowsIn) ? rowsIn : []) as Row[])];
  const changed = new Set<GuideField>(prev === "all" ? GUIDE_FIELDS : changedFields(prev, next));
  if (changed.size === 0) return rows;
  const parts = new Set([...changed].map((k) => FIELD_PART[k]));
  for (const part of GUIDE_PARTS) {
    if (!parts.has(part)) continue;
    let at = findParts(rows);
    if (at[part] === -1) {
      // Add the template's row for this part, before the next part that exists.
      const blank = templateRows(slug).find((r) => String(r.id).endsWith(`-${part}`)) as Row;
      const after = GUIDE_PARTS.slice(GUIDE_PARTS.indexOf(part) + 1).map((p) => at[p]).filter((i) => i >= 0);
      const pos = after.length ? Math.min(...after) : rows.length;
      rows.splice(pos, 0, blank);
      at = findParts(rows);
    }
    const i = at[part];
    const patch = partPatch(part, next, rowData(rows[i]), changed);
    const merged = patchRow(rows[i], patch);
    // A cleared value (work_slug) leaves the data instead of staying as undefined.
    rows[i] = isPageRowV2(merged) ? merged : { ...merged, content: clean(merged.content as Data) };
    if (isPageRowV2(merged)) {
      const w = firstWidget(merged);
      if (w?.data) Object.keys(w.data).forEach((k) => w.data![k] === undefined && delete w.data![k]);
    }
  }
  return rows;
};

/* ── A new guide ─────────────────────────────────────────────────── */

/** An empty form with the template's fixed words filled in. */
export const blankGuideForm = (today = new Date().toISOString().slice(0, 10)): GuideForm => ({
  title: "", accent: "", pillar: "ic", work: "", cover: "", coverAlt: "", intro: "",
  whenTitle: "", whenText: "",
  stepsTitle: "", steps: [{ title: "", text: "" }, { title: "", text: "" }, { title: "", text: "" }],
  adaptTitle: "Make it fit your company", adapt: [{ title: "", text: "" }],
  templateTitle: "", templateIntro: "", templateFold: "Show the template", templateLines: "",
  proofEyebrow: "See it done", proofTitle: "", proofText: "",
  faq: [{ q: "", a: "" }, { q: "", a: "" }, { q: "", a: "" }],
  checked: today,
  struggle: "", card: "", answer: "",
});

/** The eight empty rows every guide starts from (the same shape the guide builder writes). */
export const templateRows = (slug: string): Row[] => {
  const empty: GuideEntry = {
    own: { guide: slug, title: "", struggle: "", card: "", cover: "", coverAlt: "", ogImage: "" },
    pillar: "ic", metaTitle: "", metaDescription: "", answer: "", intro: "",
    when: { title: "", paras: [] }, steps: { title: "", items: [] }, adapt: { title: "", items: [] },
    template: { title: "", intro: "", fold: "", lines: [] }, proof: { title: "", paras: [] }, faq: [],
  };
  return buildGuideRows(empty, "") as unknown as Row[];
};

/** A new guide's rows, filled from the form. */
export const newGuideRows = (slug: string, form: GuideForm): Row[] => applyGuideForm(templateRows(slug), "all", form, slug);

/* ── Before publishing ───────────────────────────────────────────── */

/** What still needs words before a guide goes live, in page order. */
export const missingBeforePublish = (f: GuideForm): string[] => {
  const out: string[] = [];
  const empty = (s: string) => !s.trim();
  if (empty(f.title)) out.push("Headline");
  if (empty(f.pillar)) out.push("Service");
  if (empty(f.cover)) out.push("Cover picture");
  if (f.cover && empty(f.coverAlt)) out.push("Cover description");
  if (empty(f.intro)) out.push("Opening answer");
  if (empty(f.whenTitle) || empty(f.whenText)) out.push("When to use it");
  if (empty(f.stepsTitle) || f.steps.length === 0 || f.steps.some((s) => empty(s.title) || empty(s.text))) out.push("Steps");
  if (f.adapt.some((s) => empty(s.title) || empty(s.text))) out.push("Adapt it");
  if (empty(f.templateTitle) || empty(f.templateLines)) out.push("Template");
  if (empty(f.proofTitle) || empty(f.proofText)) out.push("See it done");
  if (f.faq.length === 0 || f.faq.some((q) => empty(q.q) || empty(q.a))) out.push("Questions");
  if (empty(f.struggle)) out.push("Booking question");
  if (empty(f.card)) out.push("Card line");
  if (empty(f.answer)) out.push("Plain answer");
  return out;
};

/** Words in a text, for the counters. */
export const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export { GUIDES_CHECKED };
