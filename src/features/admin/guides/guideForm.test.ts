import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/guides/entries";
import { buildGuideRows, linkFor } from "@/lib/guides/guides";
import {
  applyGuideForm, blankGuideForm, hasExtraFormatting, htmlToParas, missingBeforePublish,
  newGuideRows, parasToHtml, readGuideForm, rowData, textToInlineHtml,
} from "./guideForm";

/** A v1 row set turned into v3 rows (data on one widget), as the builder saves. */
const toV3 = (rows: Array<Record<string, unknown>>) =>
  rows.map((r) => ({
    id: r.id,
    schema_version: 3,
    strip_title: r.strip_title,
    layout: r.layout,
    columns: [{ id: `${r.id}-c`, cells: [{ id: `${r.id}-cell`, widgets: [{ id: `${r.id}-w`, type: r.type, data: r.content }] }] }],
  }));

describe("guide form text", () => {
  it("turns links and bold into HTML and back", () => {
    const text = "Plan it like our [hard announcement kit](/work/hard-announcement-kit/) and **count** who came.";
    const html = textToInlineHtml(text);
    expect(html).toBe('Plan it like our <a href="/work/hard-announcement-kit/">hard announcement kit</a> and <strong>count</strong> who came.');
    expect(htmlToParas(`<p>${html}</p>`)).toBe(text);
  });

  it("keeps paragraphs apart with an empty line", () => {
    expect(parasToHtml("One.\n\nTwo & three.")).toBe("<p>One.</p><p>Two &amp; three.</p>");
    expect(htmlToParas("<p>One.</p><p>Two &amp; three.</p>")).toBe("One.\n\nTwo & three.");
  });

  it("refuses links that are not site paths, https or mail", () => {
    expect(textToInlineHtml("[x](javascript:alert(1))")).not.toContain("<a ");
    expect(textToInlineHtml("[x](https://example.com/a)")).toContain('href="https://example.com/a"');
  });

  it("spots formatting the form cannot show", () => {
    expect(hasExtraFormatting("<p>Plain <strong>bold</strong> <a href=\"/x\">link</a></p>")).toBe(false);
    expect(hasExtraFormatting("<p><em>italic</em></p>")).toBe(true);
    expect(hasExtraFormatting('<p><span style="color:red">red</span></p>')).toBe(true);
  });
});

describe("guide form <-> page rows", () => {
  it.each(GUIDES.map((g) => [linkFor(g).guide, g] as const))("%s: reading then writing every field changes nothing", (_slug, g) => {
    const rows = buildGuideRows(g, "Alt text") as unknown as Array<Record<string, unknown>>;
    const form = readGuideForm(rows);
    expect(form.title).toBe(linkFor(g).title);
    expect(form.steps).toHaveLength(g.steps.items.length);
    expect(form.faq).toHaveLength(g.faq.length);
    const back = applyGuideForm(rows, "all", form, linkFor(g).guide);
    // The form always stores the card line on the hero; nothing else moves.
    const expected = rows.map((r) => (r.type === "hero" ? { ...r, content: { ...(r.content as object), card: linkFor(g).card } } : r));
    expect(back).toEqual(expected);
  });

  it("touches only the part whose field changed", () => {
    const rows = buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>;
    const prev = readGuideForm(rows);
    const next = { ...prev, whenTitle: "A new heading" };
    const out = applyGuideForm(rows, prev, next);
    out.forEach((r, i) => {
      if (String(r.id).endsWith("-when")) expect((rowData(r).title_lines as string[])[0]).toBe("A new heading");
      else expect(r).toBe(rows[i]);
    });
  });

  it("edits a v3 row in its own shape", () => {
    const rows = toV3(buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>);
    const prev = readGuideForm(rows);
    expect(prev.title).toBe(linkFor(GUIDES[0]).title);
    const out = applyGuideForm(rows, prev, { ...prev, faq: [...prev.faq, { q: "New?", a: "Yes." }] });
    const faq = out.find((r) => String(r.id).endsWith("-faq")) as Record<string, unknown>;
    expect(faq.schema_version).toBe(3);
    expect((rowData(faq).items as unknown[]).length).toBe(prev.faq.length + 1);
    expect(readGuideForm(out).faq.at(-1)).toEqual({ q: "New?", a: "Yes." });
  });

  it("changes the accent colour with the service", () => {
    const rows = buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>;
    const prev = readGuideForm(rows);
    const out = applyGuideForm(rows, prev, { ...prev, pillar: "pay" });
    const hero = rowData(out[0]);
    expect(hero.pillar).toBe("pay");
    expect((hero.title_lines as string[])[1]).toContain(String(hero.color_label));
  });

  it("clears the Work link when set to none", () => {
    const rows = buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>;
    const prev = readGuideForm(rows);
    const out = applyGuideForm(rows, prev, { ...prev, work: "" });
    expect("work_slug" in rowData(out[0])).toBe(false);
  });

  it("adds a missing part back in its place", () => {
    const rows = (buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>).filter((r) => !String(r.id).endsWith("-adapt"));
    const prev = readGuideForm(rows);
    const out = applyGuideForm(rows, prev, { ...prev, adaptTitle: "Back again", adapt: [{ title: "Small team", text: "Do less." }] }, "x");
    expect(out.map((r) => String(r.id).split("-").pop())).toEqual(["hero", "when", "steps", "adapt", "template", "proof", "faq", "contact"]);
  });
});

describe("a new guide", () => {
  it("starts with all eight parts and lists what is still empty", () => {
    const form = { ...blankGuideForm("2026-12-18"), title: "How to test a guide" };
    const rows = newGuideRows("how-to-test-a-guide", form);
    expect(rows).toHaveLength(8);
    expect(rows[0].id).toBe("guide-how-to-test-a-guide-hero");
    expect(readGuideForm(rows).title).toBe("How to test a guide");
    const missing = missingBeforePublish(readGuideForm(rows));
    expect(missing).toContain("Steps");
    expect(missing).not.toContain("Headline");
  });

  it("has nothing missing for a finished guide", () => {
    const rows = buildGuideRows(GUIDES[0], "Alt") as unknown as Array<Record<string, unknown>>;
    expect(missingBeforePublish(readGuideForm(rows))).toEqual([]);
  });
});
