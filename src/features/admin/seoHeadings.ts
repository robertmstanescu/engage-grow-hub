import type { PageRow } from "@/types/rows";
import { findMissingAltViolations } from "@/services/contentAccessibility";
import { findWidgetsByType } from "@/lib/rowWidgets";
import { normalizeRowsToV3 } from "@/lib/migrations/rowMigrations";
import { isHeroRow } from "@/features/site/pageMesh";
import { buildPageTitle, TITLE_MAX } from "../../../scripts/lib/seoTitle.mjs";

/**
 * seoHeadings — the headings a page's rows produce, as the site renders
 * them: one H1 (the hero's title, or the first titled row when there is
 * no hero), H2s for every other titled row.
 *
 * Rows are read through `normalizeRowsToV3`, so v1 (`row.content`), v2
 * and v3 (type and data on the WIDGET) all count. The old audit read
 * `row.content` only and reported every v3 page as "missing H1".
 */

export const stripHtml = (input: unknown): string => {
  if (typeof input !== "string") return "";
  return input.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
};

export const titleLinesToStrings = (data: unknown): string[] => {
  if (!data || typeof data !== "object") return [];
  const lines = (data as { title_lines?: unknown }).title_lines;
  if (!Array.isArray(lines)) return [];
  const out: string[] = [];
  for (const line of lines) {
    const raw = typeof line === "string" ? line : (line as { text?: string })?.text ?? "";
    const text = stripHtml(raw);
    if (text) out.push(text);
  }
  return out;
};

/** The title of a row = the title of its first titled widget, joined the way the site joins lines. */
const rowTitle = (row: ReturnType<typeof normalizeRowsToV3>[number]): string => {
  for (const col of row.columns ?? []) {
    for (const cell of col.cells ?? []) {
      for (const w of cell.widgets ?? []) {
        const lines = titleLinesToStrings((w as { data?: unknown }).data);
        if (lines.length) return lines.join(" ");
      }
    }
  }
  return "";
};

export const extractHeadings = (rows: unknown): { h1s: string[]; h2s: string[] } => {
  const acc = { h1s: [] as string[], h2s: [] as string[] };
  if (!Array.isArray(rows)) return acc;
  const v3 = normalizeRowsToV3(rows);
  const heroIdx = v3.findIndex((r) => isHeroRow(r));
  v3.forEach((row, i) => {
    const title = rowTitle(row);
    if (!title) return;
    if (i === heroIdx) acc.h1s.push(title);
    else acc.h2s.push(title);
  });
  if (heroIdx === -1 && acc.h1s.length === 0 && acc.h2s.length > 0) acc.h1s.push(acc.h2s.shift() as string);
  return acc;
};


/** The hero's plain answer in a row set, or "". */
export const heroAnswerOf = (rows: unknown): string => {
  if (!Array.isArray(rows)) return "";
  const hero = findWidgetsByType(normalizeRowsToV3(rows) as never, "hero")[0];
  return ((hero?.data as { answer?: string } | undefined)?.answer || "").trim();
};

export const wordCount = (s: string): number => (s.trim() ? s.trim().split(/\s+/).length : 0);

/** The brand every search title ends with (added for you, never typed). */
export const SEO_BRAND = "The Magic Coffin";

/**
 * One check, in words a non-developer can act on:
 *   label  what was found ("Search title short")
 *   detail the measurement ("31 characters")
 *   why    why it matters, one sentence
 *   fix    what to do, one sentence
 */
export interface SeoCheck { key: string; ok: boolean; label: string; detail: string; why: string; fix: string }

/** The title Google shows: the search title (or page title), then " | brand", 60 characters at most. */
export const fullSearchTitle = (metaTitle: string, pageTitle: string, brand = SEO_BRAND): string =>
  buildPageTitle({ searchTitle: metaTitle, pageTitle, brand });

/** How many characters the typed search title may have before the brand. */
export const titleRoom = (brand = SEO_BRAND): number => TITLE_MAX - ` | ${brand}`.length;

/** The typed search title without a brand ending someone typed by hand. */
export const typedTitle = (metaTitle: string, brand = SEO_BRAND): string =>
  metaTitle.replace(new RegExp(`\\s*[|·–—-]\\s*${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "").trim();

/**
 * The checklist for one page, in words. Thresholds follow what search
 * results show: a full title (brand included) of 50 to 60 characters, a
 * description of 120 to 155, one H1, a plain answer of 25 to 45 words,
 * an AI summary of 40 to 60 words and alt text on every picture.
 */
export const seoChecks = (page: {
  title: string; metaTitle: string; metaDescription: string; h1s: string[]; answer: string;
  rows?: unknown; isPost?: boolean; aiSummary?: string; brand?: string;
}): SeoCheck[] => {
  const brand = page.brand ?? SEO_BRAND;
  const typed = typedTitle((page.metaTitle || "").trim(), brand);
  const room = titleRoom(brand);
  const full = fullSearchTitle(page.metaTitle || "", page.title || "", brand);
  const desc = (page.metaDescription || "").trim();
  const checks: SeoCheck[] = [];
  const titleWhy = "It is the blue link people click in Google. Too short wastes the space; too long gets cut with \u2026";
  checks.push(
    typed.length === 0
      ? { key: "title", ok: false, label: "No search title", detail: `Google shows "${full}".`, why: titleWhy, fix: `Write the words people search for, up to ${room} characters. " | ${brand}" is added for you.` }
      : typed.length > room
        ? { key: "title", ok: false, label: "Search title too long", detail: `${typed.length} characters; Google shows "${full}".`, why: titleWhy, fix: `Cut it to ${room} characters or fewer. The brand is added after it.` }
        : full.length < 50
          ? { key: "title", ok: false, label: "Search title short", detail: `${typed.length} characters; room for ${room}.`, why: titleWhy, fix: `Add a few words people would search for (who it is for, or the result), up to ${room} characters.` }
          : { key: "title", ok: true, label: "Search title", detail: `${typed.length} of ${room} characters.`, why: titleWhy, fix: "" },
  );
  const descWhy = "The grey text under the link in Google. It decides whether people click.";
  checks.push(
    desc.length === 0 ? { key: "description", ok: false, label: "No search description", detail: "Google picks a random sentence instead.", why: descWhy, fix: "Write one or two sentences, 120 to 155 characters: what the page gives the reader." }
      : desc.length < 120 ? { key: "description", ok: false, label: "Description short", detail: `${desc.length} characters; aim for 120 to 155.`, why: descWhy, fix: "Add who it is for or what they get, until it reaches 120 characters." }
      : desc.length > 155 ? { key: "description", ok: false, label: "Description long", detail: `${desc.length} characters; Google cuts at about 155.`, why: descWhy, fix: "Cut it to 155 characters or fewer, keeping the main point at the start." }
      : { key: "description", ok: true, label: "Search description", detail: `${desc.length} characters.`, why: descWhy, fix: "" },
  );
  const h1Why = "The headline tells Google and AI what the page is about. A page needs exactly one.";
  checks.push(
    page.h1s.length === 1 ? { key: "h1", ok: true, label: "One headline", detail: `"${page.h1s[0].slice(0, 80)}"`, why: h1Why, fix: "" }
      : page.h1s.length === 0 ? { key: "h1", ok: false, label: "No headline", detail: "Nothing on the page is marked as the main headline.", why: h1Why, fix: page.isPost ? "Give the post a title." : "Add a hero block with a title at the top of the page, in the page builder." }
      : { key: "h1", ok: false, label: `${page.h1s.length} headlines`, detail: "More than one block claims to be the main headline.", why: h1Why, fix: "Keep one hero block at the top; the other titles become section headings." },
  );
  if (!page.isPost) {
    const w = wordCount(page.answer);
    const answerWhy = "Shown as small print in the footer under 'In plain words'. Search engines and AI answers quote it.";
    checks.push(
      w === 0 ? { key: "answer", ok: false, label: "No plain answer", detail: "The footer has nothing to say about this page.", why: answerWhy, fix: "Write one or two plain sentences, 25 to 45 words: what this is, for whom and how you work." }
        : w < 25 ? { key: "answer", ok: false, label: "Plain answer short", detail: `${w} words; aim for 25 to 45.`, why: answerWhy, fix: "Add who it is for or how the work happens." }
        : w > 45 ? { key: "answer", ok: false, label: "Plain answer long", detail: `${w} words; aim for 25 to 45.`, why: answerWhy, fix: "Cut it to 45 words. Keep what it is and who it is for." }
        : { key: "answer", ok: true, label: "Plain answer", detail: `${w} words.`, why: answerWhy, fix: "" },
    );
    if (Array.isArray(page.rows)) {
      const missing = findMissingAltViolations(page.rows as PageRow[]).length;
      const altWhy = "Screen readers and Google read the description of each picture.";
      checks.push(missing === 0 ? { key: "alt", ok: true, label: "Pictures described", detail: "Every picture has a description.", why: altWhy, fix: "" }
        : { key: "alt", ok: false, label: `${missing} picture${missing === 1 ? "" : "s"} without a description`, detail: "Some pictures have no alt text.", why: altWhy, fix: "Open the page, click each picture and fill in its description." });
    }
  }
  if (typeof page.aiSummary === "string") {
    const w = wordCount(page.aiSummary);
    const aiWhy = "AI search tools (ChatGPT, Perplexity, Claude) lift this as their answer and cite the page.";
    checks.push(
      w === 0 ? { key: "ai", ok: false, label: "No AI summary", detail: "Nothing for AI tools to quote.", why: aiWhy, fix: "Press Generate, then read it and fix any wrong facts. 40 to 60 words." }
        : w < 40 || w > 60 ? { key: "ai", ok: false, label: w < 40 ? "AI summary short" : "AI summary long", detail: `${w} words; aim for 40 to 60.`, why: aiWhy, fix: w < 40 ? "Add the result or who it is for." : "Cut it to 60 words." }
        : { key: "ai", ok: true, label: "AI summary", detail: `${w} words.`, why: aiWhy, fix: "" },
    );
  }
  return checks;
};
