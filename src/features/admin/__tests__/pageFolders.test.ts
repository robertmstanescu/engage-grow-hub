import { describe, expect, it } from "vitest";
import { groupPages, movePage, readFolders, removeFolder } from "../pageFolders";

const page = (id: string, slug: string, title = id) => ({ id, slug, title });
const pages = [
  page("a", "about-us", "About us"),
  page("s1", "services/pay-transparency", "Pay Transparency"),
  page("s0", "services", "Services"),
  page("p", "prices", "Prices"),
  page("x", "privacy-policy", "Privacy Policy"),
];

describe("page folders", () => {
  it("files child pages under their parent automatically, parent first", () => {
    const { groups, loose } = groupPages(pages, { folders: [], assign: {} });
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: "auto:services", name: "Services", auto: true });
    expect(groups[0].pages.map((p) => p.id)).toEqual(["s0", "s1"]);
    expect(loose.map((p) => p.id)).toEqual(["a", "p", "x"]);
  });

  it("puts pages in your own folders first, and keeps empty folders", () => {
    const data = { folders: [{ id: "f1", name: "Legal" }, { id: "f2", name: "Empty" }], assign: { x: "f1", s1: "f1" } };
    const { groups, loose } = groupPages(pages, data);
    expect(groups.map((g) => g.name)).toEqual(["Legal", "Empty", "Services"]);
    expect(groups[0].pages.map((p) => p.id)).toEqual(["s1", "x"]);
    expect(groups[1].pages).toEqual([]);
    expect(loose.map((p) => p.id)).toEqual(["a", "p"]);
  });

  it("moves pages and removes folders without losing pages", () => {
    let data = { folders: [{ id: "f1", name: "Legal" }], assign: {} as Record<string, string> };
    data = movePage(data, "x", "f1");
    expect(data.assign).toEqual({ x: "f1" });
    data = removeFolder(data, "f1");
    expect(data).toEqual({ folders: [], assign: {} });
    expect(groupPages(pages, data).loose.map((p) => p.id)).toContain("x");
  });

  it("reads malformed data as empty and drops links to missing folders", () => {
    expect(readFolders(null)).toEqual({ folders: [], assign: {} });
    expect(readFolders({ folders: [{ id: "f1", name: "A" }, { id: 3 }], assign: { a: "f1", b: "gone" } })).toEqual({ folders: [{ id: "f1", name: "A" }], assign: { a: "f1" } });
  });
});
