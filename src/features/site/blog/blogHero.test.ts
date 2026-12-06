import { describe, expect, it } from "vitest";
import { BLOG_HERO_DEFAULTS, blogHeaderWords } from "./blogHero";

describe("blogHeaderWords", () => {
  it("uses the stored words", () => {
    expect(blogHeaderWords({ header_label: "Blog", header_title: "My title", header_subtitle: "My lede" })).toEqual({
      label: "Blog",
      title: "My title",
      lede: "My lede",
    });
  });

  it("swaps the retired placeholders for the defaults", () => {
    expect(blogHeaderWords({ header_label: "The blog", header_title: "Insights & Articles", header_subtitle: "Articles, updates and ideas." })).toEqual({
      label: BLOG_HERO_DEFAULTS.label,
      title: BLOG_HERO_DEFAULTS.title,
      lede: BLOG_HERO_DEFAULTS.intro,
    });
  });
});
