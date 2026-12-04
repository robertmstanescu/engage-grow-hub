/**
 * Work teaser schema: the layout choice (owner, 4 Dec 2026). Rows saved
 * before the choice existed keep the equal grid; "feature" is the Home
 * layout (one large card, four small beside it).
 */
import { describe, expect, it } from "vitest";
import { parseContent } from "@/lib/parseContent";
import { workTeaserSchema, WORK_TEASER_DEFAULTS } from "./schema";

describe("work teaser layout", () => {
  it("defaults to the equal grid for rows saved before the choice", () => {
    expect(WORK_TEASER_DEFAULTS.layout).toBe("grid");
    expect(parseContent(workTeaserSchema, { mode: "picked", limit: 3 }).layout).toBe("grid");
  });

  it("keeps the feature layout and a count of five", () => {
    const c = parseContent(workTeaserSchema, { layout: "feature", limit: 5 });
    expect(c.layout).toBe("feature");
    expect(c.limit).toBe(5);
  });
});
