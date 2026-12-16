/**
 * The free guides: every Work piece has exactly one guide link, every
 * written guide follows the owner's copy rules, and the rows each guide
 * becomes carry what the live page and the prerender rely on.
 */
import fs from "node:fs";
import { GUIDE_ANSWERS } from "./answers";
import path from "node:path";
import { WORK_PORTFOLIO } from "@/lib/work/entries";
import { GUIDES } from "./entries";
import { buildGuideRows, buildGuidesIndexRows, linkFor, pillarSlug, type GuideEntry } from "./guides";
import { WORK_GUIDES, guidePath, struggleContactRow } from "./workGuides";

const SERVICE_SLUGS = [
  "internal-communications",
  "employee-experience",
  "pay-transparency",
  "people-operations",
  "fractional-hrbp",
  "manager-enablement",
];

/** Every visible string of a guide, FAQ questions apart (a reader's question may say "not"). */
const copyOf = (g: GuideEntry): string[] => [
  g.metaTitle,
  g.metaDescription,
  g.answer,
  g.accent ?? "",
  g.intro,
  g.when.title,
  ...g.when.paras,
  g.steps.title,
  ...g.steps.items.flatMap((i) => [i.title, i.text]),
  g.adapt.title,
  ...g.adapt.items.flatMap((i) => [i.title, i.text]),
  g.template.title,
  g.template.intro,
  g.template.fold,
  ...g.template.lines,
  g.proof.title,
  ...g.proof.paras,
  ...g.faq.map((f) => f.a),
];
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const NEGATION = /\b(not|no|never|nobody|nothing|none|without)\b|n't\b/i;

describe("work guide links", () => {
  it("pair every Work piece with one guide", () => {
    const workSlugs = WORK_PORTFOLIO.map((e) => e.slug).sort();
    expect(Object.keys(WORK_GUIDES).sort()).toEqual(workSlugs);
  });

  it("use unique guide slugs and titles", () => {
    const links = Object.values(WORK_GUIDES);
    expect(new Set(links.map((l) => l.guide)).size).toBe(links.length);
    expect(new Set(links.map((l) => l.title)).size).toBe(links.length);
    for (const l of links) expect(l.guide).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("ask the page's problem as a question", () => {
    for (const l of Object.values(WORK_GUIDES)) {
      expect(l.struggle).toMatch(/^Struggling .+\?$/);
      expect(l.struggle).not.toMatch(NEGATION);
    }
  });

  it("give each card a reason to click: a result, then the step count and what to copy", () => {
    const words = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
    for (const g of GUIDES) {
      const card = linkFor(g).card;
      const n = card.split(/\s+/).length;
      expect(n, g.work).toBeGreaterThanOrEqual(15);
      expect(n, g.work).toBeLessThanOrEqual(26);
      expect(card, g.work ?? g.own?.guide).toContain(`${words[g.steps.items.length]} steps`);
      expect(card).not.toMatch(/[—–?]/);
    }
  });

  it("close on a booking block that the #contact links land on", () => {
    const r = struggleContactRow("x", "Struggling with <this>?");
    expect(r.type).toBe("contact");
    expect(r.strip_title).toBe("Contact");
    expect(r.content.title_lines[0]).toBe("<p>Struggling with &lt;this&gt;?</p>");
  });
});

describe("guide entries", () => {
  it("write one guide per Work piece, at most", () => {
    const works = GUIDES.flatMap((g) => (g.work ? [g.work] : []));
    expect(new Set(works).size).toBe(works.length);
    for (const w of works) expect(WORK_GUIDES[w]).toBeDefined();
  });

  it("name a Work piece or carry their own link, never both", () => {
    for (const g of GUIDES) expect(Boolean(g.work) !== Boolean(g.own), g.work ?? g.own?.guide).toBe(true);
  });

  it("use guide slugs and titles that no other guide uses", () => {
    const links = GUIDES.map(linkFor);
    expect(new Set(links.map((l) => l.guide)).size).toBe(links.length);
    expect(new Set(links.map((l) => l.title)).size).toBe(links.length);
  });

  it("give a standalone guide its own cover and share picture in public/", () => {
    for (const g of GUIDES.filter((x) => x.own)) {
      const own = g.own!;
      expect(own.guide).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(own.struggle).toMatch(/^Struggling .+\?$/);
      expect(own.struggle).not.toMatch(NEGATION);
      expect(own.coverAlt.length).toBeGreaterThan(20);
      for (const file of [own.cover, own.ogImage]) {
        expect(fs.existsSync(path.join(process.cwd(), "public", file)), file).toBe(true);
      }
    }
  });

  it("sit in the same service as their Work piece", () => {
    for (const g of GUIDES.filter((x) => x.work)) {
      const work = WORK_PORTFOLIO.find((e) => e.slug === g.work);
      expect(work?.pillar, g.work).toBe(g.pillar);
    }
  });

  it.each(GUIDES.map((g) => [g.work, g] as const))("%s follows the copy rules", (_slug, g) => {
    for (const line of copyOf(g)) {
      expect(line, line).not.toMatch(/[—–]/);
      expect(line, line).not.toMatch(NEGATION);
      expect(line, line).not.toMatch(/\b(actually|genuinely|delve|leverage|seamless|journey|landscape|crucial|robust)\b/i);
      expect(line, line).not.toMatch(/Robert-Marian/);
    }
    // 41 + " | The Magic Coffin" = 60, so buildPageTitle never cuts it.
    expect(g.metaTitle.length).toBeLessThanOrEqual(41);
    expect(g.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(g.metaDescription.length).toBeLessThanOrEqual(165);
    expect(words(g.intro)).toBeGreaterThanOrEqual(35);
    expect(words(g.intro)).toBeLessThanOrEqual(65);
    expect(g.answer).toContain("Robert Stănescu");
    expect(g.steps.items.length).toBeGreaterThanOrEqual(4);
    expect(g.adapt.items.length).toBeGreaterThanOrEqual(3);
    expect(g.template.lines.length).toBeGreaterThanOrEqual(5);
    expect(g.faq.length).toBeGreaterThanOrEqual(3);
  });

  it("link only to pages that exist", () => {
    const work = new Set(WORK_PORTFOLIO.map((e) => e.slug));
    const guides = new Set(GUIDES.map((g) => linkFor(g).guide));
    for (const g of GUIDES) {
      for (const line of copyOf(g)) {
        for (const [, href] of line.matchAll(/\]\((\/[^)]*)\)/g)) {
          const w = href.match(/^\/work\/([a-z0-9-]+)\/$/);
          const s = href.match(/^\/services\/([a-z0-9-]+)\/$/);
          const gd = href.match(/^\/guides\/([a-z0-9-]+)\/$/);
          const ok = (w && work.has(w[1])) || (s && SERVICE_SLUGS.includes(s[1])) || (gd && guides.has(gd[1]));
          expect(ok, `${g.work}: ${href}`).toBeTruthy();
        }
      }
    }
  });

  it("point to their own Work page as the worked example, or a standalone guide to its service", () => {
    for (const g of GUIDES) {
      const proof = g.proof.paras.join(" ");
      if (g.work) expect(proof).toContain(`(/work/${g.work}/)`);
      else expect(proof).toContain(`(/services/${pillarSlug(g.pillar)}/)`);
    }
  });

  it("keep pay transparency guides general", () => {
    for (const g of GUIDES.filter((x) => x.pillar === "pay")) {
      expect(g.proof.paras.join(" ")).toMatch(/general information/);
      expect(g.proof.paras.join(" ")).toMatch(/lawyer/);
    }
  });
});

describe("guide rows", () => {
  const g = GUIDES[0];
  const rows = buildGuideRows(g, "alt");

  it("open on a hero that names the Work piece for the prerender", () => {
    expect(rows[0].type).toBe("hero");
    expect(rows[0].content.work_slug).toBe(g.work);
    // Answer-first plain answer (batch 4, 16 Dec 2026); every guide has one.
    expect(rows[0].content.answer).toBe(GUIDE_ANSWERS[linkFor(g).guide]);
    expect(rows[0].content.cta_url).toBe("#contact");
  });

  it("end on the booking block with the guide's own question", () => {
    const last = rows[rows.length - 1];
    expect(last.type).toBe("contact");
    expect((last.content.title_lines as string[])[0]).toContain(linkFor(g).struggle.replace(/'/g, "'"));
  });

  it("carry a dated FAQ and the folded template", () => {
    const faq = rows.find((r) => r.type === "faq");
    expect(faq?.content.last_checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const template = rows.find((r) => r.strip_title === "Template");
    expect(String(template?.content.folded_body)).toMatch(/^<ol class="checklist">/);
  });

  it("build the index as hero, guide library and contact", () => {
    const index = buildGuidesIndexRows(GUIDES);
    expect(index.map((r) => r.type)).toEqual(["hero", "guide_library", "contact"]);
  });

  it("give every guide hero its service, so the library can sort it", () => {
    for (const g of GUIDES) {
      const hero = buildGuideRows(g, "alt")[0];
      expect(hero.content.pillar).toBe(g.pillar);
      if (g.work) expect(hero.content.work_slug).toBe(g.work);
      else {
        // A standalone guide's card line and cover travel on its hero.
        expect(hero.content.work_slug).toBeUndefined();
        expect(hero.content.card).toBe(g.own!.card);
        expect(hero.content.visual_image_url).toBe(g.own!.cover);
        expect(hero.content.visual_image_alt).toBe(g.own!.coverAlt);
      }
    }
  });
});
