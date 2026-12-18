import { describe, expect, it } from "vitest";
import { buildGuideRows, type GuideEntry } from "./guides";
import { struggleContactRow } from "./workGuides";
import { toGuideLink, workSlugOf, isPlainSlug } from "./guideLink";

/** The smallest guide the template can lay out. */
const entry = (over: Partial<GuideEntry> = {}): GuideEntry => ({
  guide: "how-to-test", title: "How to test a guide", struggle: "Struggling to test guides?",
  card: "Five steps and a checklist to copy.", cover: "/media/c.webp", coverAlt: "A cover",
  pillar: "ic", answer: "", intro: "Intro.",
  when: { title: "", paras: [] }, steps: { title: "", items: [] }, adapt: { title: "", items: [] },
  template: { title: "", intro: "", fold: "", lines: [] }, proof: { title: "", paras: [] }, faq: [],
  ...over,
});

describe("guide template rows", () => {
  it("lays out the eight parts in reading order", () => {
    const rows = buildGuideRows(entry());
    expect(rows.map((r) => r.id)).toEqual(
      ["hero", "when", "steps", "adapt", "template", "proof", "faq", "contact"].map((p) => `guide-how-to-test-${p}`),
    );
  });

  it("puts the Work piece, service and card line on the hero", () => {
    const hero = buildGuideRows(entry({ work: "town-halls" }))[0].content;
    expect(hero).toMatchObject({ work_slug: "town-halls", pillar: "ic", card: "Five steps and a checklist to copy." });
    expect("work_slug" in buildGuideRows(entry())[0].content).toBe(false);
  });

  it("closes on the booking block titled with the guide's question", () => {
    const contact = buildGuideRows(entry()).at(-1)!;
    expect(contact.type).toBe("contact");
    expect(contact.strip_title).toBe("Contact");
    expect((contact.content.title_lines as string[])[0]).toBe("<p>Struggling to test guides?</p>");
  });
});

describe("guide link (Work page to guide)", () => {
  const rows = buildGuideRows(entry({ work: "town-halls", struggle: "Struggling with A & B?" }));

  it("reads the Work slug from a v1 or v3 hero", () => {
    expect(workSlugOf(rows)).toBe("town-halls");
    const v3 = rows.map((r) => ({
      id: r.id, schema_version: 3, strip_title: r.strip_title, layout: r.layout,
      columns: [{ id: "c", cells: [{ id: "x", widgets: [{ id: "w", type: r.type, data: r.content }] }] }],
    }));
    expect(workSlugOf(v3)).toBe("town-halls");
    expect(workSlugOf(null)).toBe("");
  });

  it("gives the Work page the guide's path, title and plain question", () => {
    expect(toGuideLink({ slug: "guides/how-to-test", title: "How to test a guide", page_rows: rows })).toEqual({
      slug: "guides/how-to-test", path: "/guides/how-to-test/", title: "How to test a guide", struggle: "Struggling with A & B?",
    });
  });

  it("refuses pages that are not guides or have no title", () => {
    expect(toGuideLink({ slug: "guides", title: "Guides" })).toBeNull();
    expect(toGuideLink({ slug: "guides/x", title: "" })).toBeNull();
    expect(toGuideLink(null)).toBeNull();
  });

  it("only puts plain slugs into a query", () => {
    expect(isPlainSlug("town-halls")).toBe(true);
    expect(isPlainSlug("a,b.eq.c")).toBe(false);
    expect(isPlainSlug("")).toBe(false);
  });

  it("keeps the booking row shape the site's #contact links rely on", () => {
    expect(struggleContactRow("x", "Q?").strip_title).toBe("Contact");
  });
});
