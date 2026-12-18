import { describe, expect, it } from "vitest";
import { newestGuides, sortGuides, toGuideCard } from "./guideRecords";

describe("toGuideCard", () => {
  it("builds a card from a published guide page", () => {
    const card = toGuideCard({
      slug: "guides/how-to-run-a-town-hall",
      title: "How to run a town hall people turn up for",
      hero: { work_slug: "town-halls", pillar: "ic" },
    });
    expect(card).toMatchObject({
      path: "/guides/how-to-run-a-town-hall/",
      pillar: "ic",
      cover: "/work/town-halls/cover.webp",
    });
    expect(card?.struggle).toMatch(/^Struggling .+\?$/);
    expect(card?.card).toMatch(/steps/);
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
      struggle: "",
    });
  });

  it("prefers the hero's own card line and cover over the Work map (the Guides form writes them)", () => {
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
    expect(toGuideCard({ slug: "guides/x", title: "X", hero: null })).toMatchObject({ pillar: "", cover: "", struggle: "", card: "" });
  });
});

describe("newestGuides", () => {
  const g = (slug: string, created: string, order: number) => ({
    slug, path: `/${slug}/`, title: slug, struggle: "", card: "", pillar: "", cover: "", created, order,
  });
  it("puts the newest first, and the latest added first when dates tie", () => {
    const list = [g("a", "2026-12-05T23:00:00Z", 0), g("b", "2026-12-05T23:00:00Z", 5), g("c", "2026-12-07T08:00:00Z", 1), g("d", "2026-12-05T23:00:00Z", 3)];
    expect(newestGuides(list, 3).map((x) => x.slug)).toEqual(["c", "b", "d"]);
  });
});

describe("sortGuides", () => {
  const g = (title: string, created: string) => ({
    slug: title, path: `/${title}/`, title, struggle: "", card: "", pillar: "ic", cover: "", created, order: 0,
  });
  const list = [g("B guide", "2026-12-05T00:00:00Z"), g("A guide", "2026-12-01T00:00:00Z"), g("C guide", "2026-12-16T00:00:00Z")];
  it("puts the newest first by default", () => {
    expect(sortGuides(list, "newest").map((x) => x.title)).toEqual(["C guide", "B guide", "A guide"]);
  });
  it("sorts A to Z by title", () => {
    expect(sortGuides(list, "az").map((x) => x.title)).toEqual(["A guide", "B guide", "C guide"]);
  });
});
