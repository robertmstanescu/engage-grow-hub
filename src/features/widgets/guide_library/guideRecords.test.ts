import { describe, expect, it } from "vitest";
import { newestGuides, sortGuides, toGuideCard } from "./guideRecords";

describe("toGuideCard", () => {
  it("builds a card from a published guide page", () => {
    const card = toGuideCard({
      slug: "guides/how-to-run-a-town-hall",
      title: "How to run a town hall people turn up for",
      hero: { work_slug: "town-halls", pillar: "ic", card: "Six steps and a run sheet to copy." },
    });
    expect(card).toMatchObject({
      path: "/guides/how-to-run-a-town-hall/",
      pillar: "ic",
      cover: "/work/town-halls/cover.webp",
      card: "Six steps and a run sheet to copy.",
    });
  });

  it("reads a standalone guide's card line and cover from its hero", () => {
    const card = toGuideCard({
      slug: "guides/year-end-email-to-staff",
      title: "How to write a year-end email to your staff",
      hero: { pillar: "ic", card: "Five steps and an email shape to copy.", visual_image_url: "/guides/year-end-email-to-staff/cover.webp" },
    });
    expect(card).toMatchObject({
      pillar: "ic",
      card: "Five steps and an email shape to copy.",
      cover: "/guides/year-end-email-to-staff/cover.webp",
    });
  });

  it("uses the cover the Guides form chose over the Work piece's", () => {
    const card = toGuideCard({
      slug: "guides/how-to-run-a-town-hall",
      title: "How to run a town hall people turn up for",
      hero: { work_slug: "town-halls", pillar: "ic", card: "New card line.", visual_image_url: "/media/new-cover.webp" },
    });
    expect(card).toMatchObject({ card: "New card line.", cover: "/media/new-cover.webp" });
  });

  it("reads the hero from a page the builder saved in the v3 shape", () => {
    const card = toGuideCard({ slug: "guides/x", title: "X", hero: null, hero_v3: { pillar: "ex", card: "Line." } });
    expect(card).toMatchObject({ pillar: "ex", card: "Line." });
  });

  it("skips pages that are not guides", () => {
    expect(toGuideCard({ slug: "guides", title: "Guides" })).toBeNull();
    expect(toGuideCard({ slug: "about-us", title: "About" })).toBeNull();
    expect(toGuideCard({ slug: undefined })).toBeNull();
  });

  it("copes with a missing hero", () => {
    expect(toGuideCard({ slug: "guides/x", title: "X", hero: null })).toMatchObject({ pillar: "", cover: "", card: "" });
  });
});

describe("newestGuides", () => {
  const g = (slug: string, created: string) => ({
    slug, path: `/${slug}/`, title: slug, card: "", pillar: "", cover: "", created,
  });
  it("puts the newest first, and A to Z when dates tie", () => {
    const list = [g("d", "2026-12-05T23:00:00Z"), g("b", "2026-12-05T23:00:00Z"), g("c", "2026-12-07T08:00:00Z"), g("a", "2026-12-05T23:00:00.001Z")];
    expect(newestGuides(list, 3).map((x) => x.slug)).toEqual(["c", "a", "b"]);
  });
});

describe("sortGuides", () => {
  const g = (title: string, created: string) => ({
    slug: title, path: `/${title}/`, title, card: "", pillar: "ic", cover: "", created,
  });
  const list = [g("B guide", "2026-12-05T00:00:00Z"), g("A guide", "2026-12-01T00:00:00Z"), g("C guide", "2026-12-16T00:00:00Z")];
  it("puts the newest first by default", () => {
    expect(sortGuides(list, "newest").map((x) => x.title)).toEqual(["C guide", "B guide", "A guide"]);
  });
  it("sorts A to Z by title", () => {
    expect(sortGuides(list, "az").map((x) => x.title)).toEqual(["A guide", "B guide", "C guide"]);
  });
});
