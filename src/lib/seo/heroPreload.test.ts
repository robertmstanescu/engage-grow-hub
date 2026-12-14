import { describe, expect, it } from "vitest";
import { blogCoverPreload, heroImagePreload, heroPreloadHtml } from "../../../scripts/lib/heroPreload.mjs";
import { transformImageUrl } from "@/services/mediaOptimization";

const image = "https://example.supabase.co/storage/v1/object/public/editor-images/hero/photo.jpg";

const heroRow = (content: Record<string, unknown>) => ({
  id: "hero-row",
  columns: [{ cells: [{ widgets: [{ id: "hero", type: "hero", data: content }] }] }],
});

describe("heroImagePreload", () => {
  it("uses the exact half-bleed image URL and responsive candidates rendered by the live hero", () => {
    const preload = heroImagePreload([heroRow({ visual_layout: "half_bleed", visual_image_url: image })]);
    expect(preload).toEqual({
      href: "https://example.supabase.co/storage/v1/render/image/public/editor-images/hero/photo.jpg?width=1200&quality=75&format=webp&height=3600&resize=contain",
      srcSet: expect.stringContaining("width=640&quality=75&format=webp&height=1920&resize=contain 640w"),
      sizes: "(min-width: 1024px) 45vw, 100vw",
    });
    expect(preload.srcSet).toContain("width=2400&quality=75&format=webp&height=7200&resize=contain 2400w");
  });

  it("preloads an image background with the same desktop fallback as the live hero", () => {
    const preload = heroImagePreload([{ type: "hero", content: { bg_type: "image", bg_url: image } }]);
    expect(preload.href).toContain("/render/image/public/");
    expect(preload.href).toContain("width=1600");
    expect(preload.sizes).toBe("(max-width: 640px) 100vw, (max-width: 1280px) 100vw, 2400px");
  });

  it("does not spend mobile bandwidth on a foreground card hidden below the desktop breakpoint", () => {
    expect(heroImagePreload([heroRow({ visual_image_url: image })])).toBeNull();
    expect(heroImagePreload([heroRow({ bg_type: "video", bg_url: image })])).toBeNull();
    expect(heroImagePreload([])).toBeNull();
  });
});

describe("heroPreloadHtml", () => {
  it("emits an early high-priority responsive image preload with safely escaped attributes", () => {
    const html = heroPreloadHtml({
      href: `${image}?a=1&b=2`,
      srcSet: `${image}?a=1&b=2 640w`,
      sizes: "100vw",
    });
    expect(html).toContain('rel="preload"');
    expect(html).toContain('as="image"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('imagesizes="100vw"');
    expect(html).toContain("a=1&amp;b=2");
    expect(html).not.toContain("a=1&b=2");
  });

  it("prints nothing when the page has no eligible hero image", () => {
    expect(heroPreloadHtml(null)).toBe("");
  });
});

describe("blogCoverPreload", () => {
  it("matches the live article cover transform exactly so the browser reuses it", () => {
    expect(blogCoverPreload(image)).toEqual({
      href: transformImageUrl(image, { width: 1280, quality: 75 }),
      media: "(min-width: 1024px)",
    });
  });

  it("keeps local WebP covers unchanged and emits only one image candidate", () => {
    const preload = blogCoverPreload("/blog-covers/11-sweden-pay-gap.webp");
    expect(preload).toEqual({ href: "/blog-covers/11-sweden-pay-gap.webp", media: "(min-width: 1024px)" });
    expect(heroPreloadHtml(preload)).toBe('<link rel="preload" as="image" href="/blog-covers/11-sweden-pay-gap.webp" media="(min-width: 1024px)" fetchpriority="high" />');
  });

  it("does not preload a missing or malformed cover", () => {
    for (const cover of [null, undefined, "", "  ", {}]) {
      expect(blogCoverPreload(cover)).toBeNull();
    }
  });
});
