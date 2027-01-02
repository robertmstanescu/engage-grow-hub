/** Visitors see published work, never the text waiting to be published. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WORK_SELECT } from "../../scripts/lib/workSeo.mjs";
import { WORK_PAGE_SELECT } from "@/services/workItems";

const sql = readFileSync("drizzle/migrations/0010_hide_work_item_drafts_from_visitors.sql", "utf8");
const granted = /GRANT SELECT \(([^)]+)\) ON public\.work_items TO anon/.exec(sql)![1].split(",").map((c) => c.trim());
const columns = (select: string) => select.split(",").map((c) => c.trim());

describe("what visitors may read from work items", () => {
  it("covers every column the public pages ask for, and no draft", () => {
    for (const column of [...columns(WORK_PAGE_SELECT), ...columns(WORK_SELECT)]) expect(granted).toContain(column);
    expect(granted.filter((column) => column.startsWith("draft_"))).toEqual([]);
  });
});
