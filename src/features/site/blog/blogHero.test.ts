import { describe, expect, it } from "vitest";
import { BLOG_HERO_DEFAULTS, buildBlogHeroRow } from "./blogHero";

const content = (row: unknown) => (row as { content: Record<string, unknown> }).content;

describe("buildBlogHeroRow", () => {
  it("builds the same hero shape as the guides page", () => {
    const row = buildBlogHeroRow({}) as unknown as { type: string; content: Record<string, unknown> };
    expect(row.type).toBe("hero");
    expect(row.content.label_dot).toBe(true);
    expect(row.content.title_size).toBe("compact");
    expect(row.content.title_lines).toHaveLength(2);
  });

  it("treats the old built-in header words as empty", () => {
    const c = content(buildBlogHeroRow({ header_label: "The blog", header_title: "Insights & Articles", header_subtitle: "Articles, updates and ideas." }));
    expect(c.label).toBe(BLOG_HERO_DEFAULTS.label);
    expect((c.title_lines as string[])[0]).toContain(BLOG_HERO_DEFAULTS.title);
    expect(c.body).toContain(BLOG_HERO_DEFAULTS.intro);
  });

  it("uses the admin's own words and escapes them", () => {
    const c = content(buildBlogHeroRow({ header_title: "Pay & <people>", header_accent: "Fresh" }));
    expect((c.title_lines as string[])[0]).toBe("<p>Pay &amp; &lt;people&gt;</p>");
    expect((c.title_lines as string[])[1]).toContain("Fresh");
  });
});
