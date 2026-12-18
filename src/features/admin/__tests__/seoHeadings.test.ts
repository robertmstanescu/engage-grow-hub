import { describe, expect, it } from "vitest";
import { extractHeadings } from "../seoHeadings";

const v1 = (type: string, lines: string[]) => ({ id: type, type, content: { title_lines: lines } });
const v3 = (type: string, lines: string[]) => ({ id: "r-" + type, schema_version: 3, columns: [{ id: "c", cells: [{ id: "ce", widgets: [{ id: "w-" + type, type, data: { title_lines: lines } }] }] }] });

describe("SEO heading audit", () => {
  it("reads v1 rows: hero is the H1, the rest are H2s", () => {
    const { h1s, h2s } = extractHeadings([v1("hero", ["<p>Your organisation</p>", "<p>has vampires.</p>"]), v1("boxed", ["Here's the fix."]), v1("faq", ["Questions"])]);
    expect(h1s).toEqual(["Your organisation has vampires."]);
    expect(h2s).toEqual(["Here's the fix.", "Questions"]);
  });

  it("reads v3 rows the same way (type and data on the widget)", () => {
    const { h1s, h2s } = extractHeadings([v3("hero", ["<p><span style=\"color:#000\">They already quit.</span></p>"]), v3("process_steps", ["How it works"]), v3("boxed", [])]);
    expect(h1s).toEqual(["They already quit."]);
    expect(h2s).toEqual(["How it works"]);
  });

  it("promotes the first titled row when there is no hero", () => {
    const { h1s, h2s } = extractHeadings([v3("text", ["Privacy Policy"]), v3("text", ["What we collect"])]);
    expect(h1s).toEqual(["Privacy Policy"]);
    expect(h2s).toEqual(["What we collect"]);
  });

  it("is empty for pages with no titled rows", () => {
    expect(extractHeadings([v3("image", [])])).toEqual({ h1s: [], h2s: [] });
    expect(extractHeadings(null)).toEqual({ h1s: [], h2s: [] });
  });
});

import { fullSearchTitle, seoChecks, titleRoom, typedTitle, wordCount } from "../seoHeadings";

describe("SEO checks", () => {
  it("names what is wrong in words with the thresholds", () => {
    const c = seoChecks({ title: "Services", metaTitle: "Our Services | The Magic Coffin", metaDescription: "Too short", h1s: ["Four ways in."], answer: "Only a few words here", rows: [] });
    const by = Object.fromEntries(c.map((x) => [x.key, x]));
    expect(by.title.ok).toBe(false); expect(by.title.label).toBe("Search title short");
    expect(by.description.label).toBe("Description short");
    expect(by.h1.ok).toBe(true);
    expect(by.answer.label).toBe("Plain answer short");
    // Every open check says why it matters and what to do.
    for (const x of c.filter((y) => !y.ok)) { expect(x.why.length).toBeGreaterThan(10); expect(x.fix.length).toBeGreaterThan(10); }
    expect(by.alt.ok).toBe(true);
  });
  it("passes a well-formed page and skips answer/alt for posts", () => {
    const answer = Array.from({ length: 30 }, (_, i) => "word" + i).join(" ");
    const c = seoChecks({ title: "x", metaTitle: "Fractional HR Business Partner Consulting | The Magic Coffin", metaDescription: "a".repeat(130), h1s: ["One"], answer, rows: [] });
    expect(c.every((x) => x.ok)).toBe(true);
    expect(wordCount(answer)).toBe(30);
    const post = seoChecks({ title: "Post", metaTitle: "", metaDescription: "", h1s: ["Post"], answer: "", isPost: true });
    expect(post.map((x) => x.key)).toEqual(["title", "description", "h1"]);
  });
});

describe("search title check counts the brand that is added for you", () => {
  it("knows the room left before ' | The Magic Coffin'", () => {
    expect(titleRoom()).toBe(41);
    expect(typedTitle("How to run a town hall | The Magic Coffin")).toBe("How to run a town hall");
    expect(fullSearchTitle("How to run a town hall people turn up for", "x")).toBe("How to run a town hall people turn up for | The Magic Coffin");
  });
  it("passes a 41-character guide title and flags one that Google would cut", () => {
    const base = { title: "x", metaDescription: "a".repeat(130), h1s: ["One"], answer: "", isPost: true };
    expect(seoChecks({ ...base, metaTitle: "How to run a town hall people turn up for" })[0].ok).toBe(true);
    const long = seoChecks({ ...base, metaTitle: "How to run a town hall that people across every time zone turn up for" })[0];
    expect(long.label).toBe("Search title too long");
    expect(long.detail).toContain("\u2026");
  });
  it("checks the AI summary only when the page has one", () => {
    const base = { title: "x", metaTitle: "", metaDescription: "", h1s: [], answer: "", isPost: true };
    expect(seoChecks(base).some((c) => c.key === "ai")).toBe(false);
    expect(seoChecks({ ...base, aiSummary: "" }).find((c) => c.key === "ai")?.label).toBe("No AI summary");
  });
});
