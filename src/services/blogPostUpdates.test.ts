import { describe, expect, it } from "vitest";
import { describeChanges, diffChanges, SCHEDULABLE_FIELDS } from "./blogPostUpdates";

describe("scheduled blog updates", () => {
  const live = { title: "Old", excerpt: "Short", content: "<p>A</p>", meta_title: null, meta_description: "D", ai_summary: "" };

  it("carries only the fields that changed", () => {
    expect(diffChanges(live, { ...live, content: "<p>B</p>" })).toEqual({ content: "<p>B</p>" });
  });

  it("treats empty and missing optional fields as the same", () => {
    expect(diffChanges(live, { ...live, meta_title: "  ", ai_summary: null })).toEqual({});
  });

  it("stores a cleared optional field as null", () => {
    expect(diffChanges(live, { ...live, excerpt: "" })).toEqual({ excerpt: null });
  });

  it("names the changes in plain words", () => {
    expect(describeChanges({ content: "x", meta_description: "y" })).toBe("article, search description");
  });

  it("matches the fields the SQL function applies", () => {
    expect([...SCHEDULABLE_FIELDS]).toEqual(["title", "excerpt", "content", "meta_title", "meta_description", "ai_summary"]);
  });
});
