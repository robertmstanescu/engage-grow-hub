import { describe, expect, it } from "vitest";
import { toGuideCard } from "./guideRecords";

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

  it("skips pages that are not guides", () => {
    expect(toGuideCard({ slug: "guides", title: "Guides" })).toBeNull();
    expect(toGuideCard({ slug: "about-us", title: "About" })).toBeNull();
    expect(toGuideCard({ slug: undefined })).toBeNull();
  });

  it("copes with a missing hero", () => {
    expect(toGuideCard({ slug: "guides/x", title: "X", hero: null })).toMatchObject({ pillar: "", cover: "", struggle: "", card: "" });
  });
});
