import { describe, expect, it } from "vitest";
import type { PageRow } from "@/types/rows";
import { splitIndexHeader } from "./indexHeaderRow";

const hero = (content: Record<string, unknown>) =>
  ({ id: "h", type: "hero", content, layout: {} }) as unknown as PageRow;
const text = { id: "t", type: "text", content: {}, layout: {} } as unknown as PageRow;

describe("splitIndexHeader", () => {
  it("lifts an index-look hero into plain words and drops it from the rows", () => {
    const out = splitIndexHeader([
      hero({ look: "index", label: "Free guides", title_lines: ["<p>Free guides &amp; more.</p>"], body: "<p>One <strong>plain</strong> line.</p>" }),
      text,
    ]);
    expect(out.header).toEqual({ label: "Free guides", title: "Free guides & more.", lede: "One plain line." });
    expect(out.rows).toEqual([text]);
  });

  it("leaves every other page alone", () => {
    const rows = [hero({ label: "Hi", title_lines: ["<p>Title</p>"] }), text];
    expect(splitIndexHeader(rows)).toEqual({ header: null, rows });
    expect(splitIndexHeader([text])).toEqual({ header: null, rows: [text] });
  });
});
