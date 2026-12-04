/**
 * Work showcase schema: the ids the block draws (owner, 4 Dec 2026).
 * The first id is the large card; repeats and blanks are dropped and
 * at most five cards are drawn.
 */
import { describe, expect, it } from "vitest";
import { parseContent } from "@/lib/parseContent";
import { showcaseIds, workShowcaseSchema, WORK_SHOWCASE_DEFAULTS, SHOWCASE_MAX } from "./schema";

describe("work showcase", () => {
  it("starts with a heading, the Work button and no cards", () => {
    expect(WORK_SHOWCASE_DEFAULTS).toMatchObject({ title: "Selected work", link_label: "All work", item_ids: [] });
  });

  it("keeps the owner's order, drops repeats and blanks, and stops at five", () => {
    expect(showcaseIds(["a", "", "b", "a", 3, "c", "d", "e", "f"])).toEqual(["a", "b", "c", "d", "e"]);
    expect(SHOWCASE_MAX).toBe(5);
  });

  it("reads malformed content without throwing", () => {
    expect(showcaseIds(parseContent(workShowcaseSchema, { item_ids: "nope" }).item_ids)).toEqual([]);
    expect(showcaseIds(null)).toEqual([]);
  });
});
