/**
 * The full page text as plain, safe HTML for the server copy of each page
 * (US02, US06). Crawlers and AI fetchers that never run the app read this
 * from the prerendered file's <noscript><main>.
 *
 * Pure functions, shared by scripts/prerender-seo.mjs (bare node at
 * postbuild) and its unit test (src/lib/seo/readableHtml.test.ts).
 *
 * What it keeps: headings, paragraphs, lists, Q&A, cards, prices, quotes,
 * captions and links whose target is a site path or an https address.
 * What it drops: every attribute but a safe href, inline styling, images,
 * scripts, colours, layout and ids. Everything it prints is escaped.
 */

import { withTrailingSlash } from "./sitePath.mjs";

/** Escape text for an HTML text node or a double-quoted attribute. */
export const escapeHtml = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

/** Turn the entities a rich-text editor writes back into characters. */
export function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED[code.toLowerCase()] ?? m;
  });
}

/** A link target a crawler may follow: a site path, an https address or mail. */
export function safeHref(href) {
  const h = decodeEntities(String(href ?? "")).trim();
  if (!h) return "";
  if (h.startsWith("/") && !h.startsWith("//")) return withTrailingSlash(h);
  if (/^https:\/\/[^\s"'<>]+$/i.test(h)) return h;
  if (/^mailto:[^\s"'<>]+$/i.test(h)) return h;
  return "";
}

const squash = (s) => s.replace(/\s+/g, " ");

const BLOCK = { h1: "h2", h2: "h2", h3: "h3", h4: "h3", h5: "h3", h6: "h3", p: "p", div: "p", blockquote: "p", figcaption: "p", li: "li", dt: "p", dd: "p", td: "p", th: "p", section: "p", article: "p" };

/**
 * Rich text to safe HTML: h2/h3, p, ul/li and links only. Every other tag
 * is dropped but its text is kept; script and style bodies go entirely.
 * `level` shifts headings down so a body's h2 sits under the row's h2.
 */
export function htmlToBlocks(input, { level = 0 } = {}) {
  const src = String(input ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|template|noscript|svg|iframe)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const out = [];
  let block = ""; // the open block tag, or ""
  let text = ""; // escaped content of the open block
  let inList = false;
  let link = null; // { href, text } while inside a kept <a>

  const flush = () => {
    const body = squash(text).trim();
    if (block && body) {
      if (block === "li") {
        if (!inList) out.push("<ul>");
        inList = true;
        out.push(`<li>${body}</li>`);
      } else {
        if (inList) out.push("</ul>");
        inList = false;
        out.push(`<${block}>${body}</${block}>`);
      }
    }
    block = "";
    text = "";
  };
  const open = (tag) => {
    flush();
    let t = tag;
    if (level && (t === "h2" || t === "h3")) t = "h3";
    block = t;
  };
  const write = (escaped) => {
    if (!escaped.trim() && !text) return;
    if (!block) block = "p";
    text += escaped;
  };

  const re = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)|(<)/g;
  let m;
  while ((m = re.exec(src))) {
    const [, closing, rawTag, attrs, chunk, stray] = m;
    if (chunk !== undefined || stray !== undefined) {
      const raw = decodeEntities(chunk ?? stray);
      if (link) link.text += raw;
      else write(escapeHtml(squash(raw)));
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (tag === "a") {
      if (!closing) {
        const hm = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs || "");
        const href = safeHref(hm ? hm[1] ?? hm[2] ?? hm[3] : "");
        link = { href, text: "" };
      } else if (link) {
        const label = squash(link.text).trim();
        if (label) write(link.href ? `<a href="${escapeHtml(link.href)}">${escapeHtml(label)}</a>` : escapeHtml(label));
        link = null;
      }
      continue;
    }
    if (tag === "br") {
      write(" ");
      continue;
    }
    if (tag === "ul" || tag === "ol") {
      flush();
      if (closing && inList) {
        out.push("</ul>");
        inList = false;
      }
      continue;
    }
    const mapped = BLOCK[tag];
    if (!mapped) {
      // Inline formatting: keep a word gap where the tag sat between words.
      continue;
    }
    if (closing) flush();
    else open(mapped);
  }
  if (link) write(escapeHtml(squash(link.text)));
  flush();
  if (inList) out.push("</ul>");
  return out.join("\n");
}

/** Plain one-line text from a value that may hold HTML. */
export function plainText(v) {
  return squash(decodeEntities(String(v ?? "").replace(/<[^>]+>/g, " "))).trim();
}

/* ── Rows ─────────────────────────────────────────────────────────── */

/** v1 row = widget · v2 row.columns[].widgets[] · v3 row.columns[].cells[].widgets[]. */
export function flattenWidgets(rows) {
  const out = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object") continue;
    if (row.type) out.push({ type: row.type, data: row.data || row.content || {} });
    for (const column of row.columns || []) {
      for (const widget of column?.widgets || []) out.push({ type: widget?.type, data: widget?.data || widget?.content || {} });
      for (const cell of column?.cells || []) {
        for (const widget of cell?.widgets || []) out.push({ type: widget?.type, data: widget?.data || widget?.content || {} });
      }
    }
  }
  return out;
}

/** Keys whose value is a heading for the widget or the item. */
const HEADING_KEYS = ["title_lines", "title", "heading", "title_line1", "question", "name"];
/** Small text printed above a heading. */
const KICKER_KEYS = ["eyebrow", "tag", "stamp", "pillar_number", "group_label"];
/** Visible copy, in reading order. */
const TEXT_KEYS = [
  "title_line2",
  "title_accent",
  "subtitle",
  "tagline",
  "lede",
  "intro",
  "role",
  "time",
  "meta",
  "price",
  "price_note",
  "value",
  "label",
  "body",
  "folded_body",
  "body_after",
  "text",
  "content",
  "description",
  "answer",
  "quote",
  "caption",
  "floating_caption",
  "visual_badge_title",
  "visual_badge_label",
  "visual_badge_text",
  "note",
  "booking_note",
  "legend_note",
  "startHere",
];
/** Lists of items. `fields` (an old contact form) and colours are left out on purpose. */
const LIST_KEYS = ["items", "cards", "steps", "services", "tiers", "plans", "categories", "deliverables", "credentials", "points", "stats", "worked", "hr", "main", "faqs", "rows", "features", "includes"];
/** Label + target pairs that render as links. */
const LINK_PAIRS = [
  ["cta_label", "cta_url"],
  ["button_text", "button_url"],
  ["link_label", "link_url"],
  ["link_text", "link_url"],
  ["secondary_cta_label", "secondary_cta_url"],
];

const isRich = (s) => /<\s*(p|h[1-6]|ul|ol|li|div|br|blockquote|a)\b/i.test(s);

/** One text value as blocks: rich text keeps its structure, plain text is a paragraph. */
function textBlock(value) {
  if (typeof value !== "string") {
    if (typeof value === "number") return `<p>${value}</p>`;
    return "";
  }
  if (isRich(value)) return htmlToBlocks(value, { level: 1 });
  const t = plainText(value);
  return t ? `<p>${escapeHtml(t)}</p>` : "";
}

function headingOf(data) {
  for (const key of HEADING_KEYS) {
    const v = data[key];
    if (Array.isArray(v)) {
      const t = v.map(plainText).filter(Boolean).join(" ");
      if (t) return { key, text: t };
    } else if (typeof v === "string" && plainText(v)) {
      return { key, text: plainText(v) };
    }
  }
  return null;
}

function linksOf(data) {
  const out = [];
  for (const [labelKey, urlKey] of LINK_PAIRS) {
    const label = plainText(data[labelKey]);
    const href = safeHref(data[urlKey]);
    if (label && href) out.push(`<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`);
  }
  return out.length ? `<p>${out.join(" · ")}</p>` : "";
}

const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-12-04" → "4 December 2026" (mirrors `longDate` in src/lib/shortDate.ts); "" otherwise. */
export function longDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === "string" ? value.trim() : "");
  if (!m) return "";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return "";
  return `${d} ${LONG_MONTHS[mo - 1]} ${y}`;
}

/** The FAQ's "Last checked" line, worded as the live page words it (FaqRow). */
function lastCheckedHtml(data, checker) {
  const on = longDate(data.last_checked);
  if (!on) return "";
  const by = plainText(checker || "");
  return `<p>${escapeHtml(`Last checked${by ? ` by ${by}` : ""}, ${on}.`)}</p>`;
}

/**
 * One object (a widget's data or one item of a list) as blocks.
 * depth 0 → h2, deeper → h3. Recurses into lists up to three levels.
 * `opts.checker` names who a "Last checked" line credits.
 */
function objectHtml(data, depth = 0, opts = {}) {
  if (!data || typeof data !== "object") return "";
  if (depth > 3) return "";
  const parts = [];
  const tag = depth === 0 ? "h2" : "h3";
  const kicker = KICKER_KEYS.map((k) => plainText(data[k])).filter(Boolean);
  const head = headingOf(data);
  if (kicker.length) parts.push(`<p>${escapeHtml(kicker.join(" · "))}</p>`);
  // A card whose whole box is the link (link_url with no label of its own,
  // like the Services hub cards) links its heading, so a text reader and
  // the prerender still see a real <a href>.
  const boxHref = !plainText(data.link_label) && !plainText(data.link_text) ? safeHref(data.link_url) : "";
  if (head) {
    const text = escapeHtml(head.text);
    parts.push(`<${tag}>${boxHref ? `<a href="${escapeHtml(boxHref)}">${text}</a>` : text}</${tag}>`);
  }
  // A name that is not the heading (a quote's speaker) still prints.
  if (head && head.key !== "name" && plainText(data.name)) parts.push(`<p>${escapeHtml(plainText(data.name))}</p>`);
  for (const key of TEXT_KEYS) parts.push(textBlock(data[key]));
  for (const key of LIST_KEYS) {
    const list = data[key];
    if (!Array.isArray(list) || !list.length) continue;
    if (list.every((x) => typeof x === "string")) {
      const lis = list.map(plainText).filter(Boolean).map((t) => `<li>${escapeHtml(t)}</li>`);
      if (lis.length) parts.push(`<ul>\n${lis.join("\n")}\n</ul>`);
    } else {
      for (const item of list) {
        if (typeof item === "string") parts.push(textBlock(item));
        else parts.push(objectHtml(item, depth + 1));
      }
    }
  }
  if (depth === 0) parts.push(lastCheckedHtml(data, opts.checker));
  parts.push(linksOf(data));
  return parts.filter(Boolean).join("\n");
}

/** Row types that carry no copy of their own. */
const SKIP_TYPES = new Set(["spacer", "divider", "embed", "video", "article"]);

/** The work items a work_teaser shows, chosen as WorkTeaserRow chooses them. */
export function workTeaserCards(data, workItems) {
  const items = Array.isArray(workItems) ? workItems : [];
  const limit = Number(data?.limit) > 0 ? Number(data.limit) : 3;
  if (data?.mode === "picked") {
    const picked = Array.isArray(data.items) ? data.items : [];
    return picked
      .map((entry) => {
        const found = items.find((i) => i && i.id === entry?.work_item_id);
        if (!found) return null;
        const o = entry.overrides || {};
        return { ...found, title: o.title || found.title, summary: o.summary || found.summary };
      })
      .filter(Boolean)
      .slice(0, limit);
  }
  let pool = items;
  if (data?.pillar) pool = pool.filter((i) => i.pillar === data.pillar);
  const types = Array.isArray(data?.types) ? data.types : [];
  if (types.length) pool = pool.filter((i) => types.includes(i.type));
  if (!data?.pillar) {
    const featured = pool.filter((i) => i.featured_home);
    if (featured.length) pool = featured;
  }
  return pool.slice(0, limit);
}

/**
 * The work items a work_showcase shows, as WorkShowcaseRow shows them:
 * its ids in order (first = the large card), unique, at most five, only
 * items the prerender knows (published).
 */
export function workShowcaseCards(data, workItems) {
  const items = Array.isArray(workItems) ? workItems : [];
  const ids = Array.isArray(data?.item_ids) ? data.item_ids : [];
  const seen = new Set();
  for (const id of ids) {
    if (typeof id === "string" && id && !seen.has(id)) seen.add(id);
    if (seen.size >= 5) break;
  }
  return [...seen].map((id) => items.find((i) => i && i.id === id)).filter(Boolean);
}

/** True for a button that books the free call (mirrors isBookingLabel). */
const isBookingLabel = (label) => /\bbook a (free )?call\b/i.test(typeof label === "string" ? label : "");

/**
 * A widget's data as the live page shows it: a work teaser carries the
 * cards it resolves to (each linking to its case study), the booking
 * block and a hero whose button books the call carry the shared booking
 * note, and the recent-posts button goes to the blog index.
 */
function shownData(w, opts) {
  const data = w.data || {};
  if (w.type === "from_the_blog" && !data.link_url) return { ...data, link_url: "/blog/" };
  if (w.type === "work_teaser") {
    const cards = workTeaserCards(data, opts.workItems).map((i) => ({
      title: i.title,
      description: i.summary,
      link_url: `/work/${String(i.slug || "").replace(/^\/+|\/+$/g, "")}/`,
    }));
    return { ...data, items: cards };
  }
  if (w.type === "work_showcase") {
    const cards = workShowcaseCards(data, opts.workItems).map((i) => ({
      title: i.title,
      description: i.summary,
      link_url: `/work/${String(i.slug || "").replace(/^\/+|\/+$/g, "")}/`,
    }));
    return { ...data, items: cards };
  }
  if (w.type === "guide_library") {
    // The live row lists every published guide; crawlers get the same links.
    const cards = (Array.isArray(opts.guides) ? opts.guides : []).map((g) => ({
      title: g.title,
      description: g.struggle,
      link_url: g.path,
    }));
    return { ...data, items: cards };
  }
  const note = plainText(opts.bookingNote || "");
  if (note && (w.type === "contact" || (w.type === "hero" && isBookingLabel(data.cta_label)))) {
    return { ...data, booking_note: note };
  }
  return data;
}

/** Every widget of a page, in reading order, as safe HTML. */
export function rowsToHtml(rows, opts = {}) {
  return flattenWidgets(rows)
    .filter((w) => w && w.type && !SKIP_TYPES.has(w.type))
    .map((w) => objectHtml(shownData(w, opts), 0, opts))
    .filter(Boolean)
    .join("\n");
}

/** The first heading the rows print, for the page's h1. */
export function rowsHeading(rows) {
  for (const w of flattenWidgets(rows)) {
    const h = w?.data && typeof w.data === "object" ? headingOf(w.data) : null;
    if (h && h.key !== "question" && h.key !== "name") return h.text;
  }
  return "";
}

/**
 * A linked list of pages for an index route: [{ href, title, summary }].
 * Each entry is a link with its one-line summary.
 */
export function linkListHtml(entries) {
  const lis = [];
  for (const e of entries || []) {
    const href = safeHref(e?.href);
    const title = plainText(e?.title);
    if (!href || !title) continue;
    const summary = plainText(e?.summary);
    lis.push(`<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a>${summary ? `: ${escapeHtml(summary)}` : ""}</li>`);
  }
  return lis.length ? `<ul>\n${lis.join("\n")}\n</ul>` : "";
}

/**
 * The whole server copy: an h1 and the blocks under it.
 * `parts` are HTML strings already made safe by the functions above.
 */
export function readableMain(heading, parts) {
  const body = (parts || []).filter((p) => typeof p === "string" && p.trim());
  const h1 = plainText(heading);
  if (!h1 && !body.length) return "";
  // Drop a leading h2 that repeats the h1.
  if (h1 && body.length) body[0] = body[0].replace(new RegExp(`^<h2>${escapeRegExp(escapeHtml(h1))}</h2>\\n?`), "");
  return [h1 ? `<h1>${escapeHtml(h1)}</h1>` : "", ...body].filter(Boolean).join("\n");
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
