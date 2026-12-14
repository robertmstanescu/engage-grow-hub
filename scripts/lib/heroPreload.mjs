/**
 * Build-time preload for the hero image that the live React hero renders.
 * Plain JavaScript: the postbuild prerender runs under Node, not Vite.
 * Keep the URL transforms and `sizes` in step with HeroSection.tsx and
 * mediaOptimization.ts so the preload is reused, never downloaded twice.
 */

const WIDTHS = [640, 960, 1280, 1600, 1920, 2400];
const PUBLIC_OBJECT = "/storage/v1/object/public/";

const transformImage = (url, width) => {
  if (!url || !String(url).includes(PUBLIC_OBJECT)) return String(url || "");
  const transformed = String(url).replace(PUBLIC_OBJECT, "/storage/v1/render/image/public/");
  const params = new URLSearchParams({
    width: String(width),
    quality: "75",
    format: "webp",
    // Matches the browser helper when no aspect ratio is supplied.
    height: String(width * 3),
    resize: "contain",
  });
  return `${transformed}?${params}`;
};

const srcSet = (url) => WIDTHS.map((width) => `${transformImage(url, width)} ${width}w`).join(", ");

/** Match BlogPost's single cover src, not its social image. Desktop only:
 * the cover sits below the headline on phones and must not delay that text. */
export function blogCoverPreload(coverImage) {
  if (typeof coverImage !== "string" || !coverImage.trim()) return null;
  return { href: transformImage(coverImage, 1280), media: "(min-width: 1024px)" };
}

function flattenWidgets(rows) {
  const out = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object") continue;
    if (row.type) out.push({ type: row.type, data: row.data || row.content || {} });
    for (const column of row.columns || []) {
      for (const widget of column.widgets || []) {
        out.push({ type: widget.type, data: widget.data || widget.content || {} });
      }
      for (const cell of column.cells || []) {
        for (const widget of cell.widgets || []) {
          out.push({ type: widget.type, data: widget.data || widget.content || {} });
        }
      }
    }
  }
  return out;
}

/**
 * Only preload images that are above the fold at every viewport. A regular
 * foreground hero card is hidden below lg, so preloading it would waste
 * mobile bandwidth; half-bleed photos and image backgrounds always show.
 */
export function heroImagePreload(rows) {
  const hero = flattenWidgets(rows).find((widget) => widget.type === "hero")?.data;
  if (!hero || typeof hero !== "object") return null;

  if (hero.bg_type === "image" && typeof hero.bg_url === "string" && hero.bg_url) {
    return {
      href: transformImage(hero.bg_url, 1600),
      srcSet: srcSet(hero.bg_url),
      sizes: "(max-width: 640px) 100vw, (max-width: 1280px) 100vw, 2400px",
    };
  }

  if (
    hero.visual_layout === "half_bleed" &&
    typeof hero.visual_image_url === "string" &&
    hero.visual_image_url
  ) {
    return {
      href: transformImage(hero.visual_image_url, 1200),
      srcSet: srcSet(hero.visual_image_url),
      sizes: "(min-width: 1024px) 45vw, 100vw",
    };
  }

  return null;
}

const escapeAttribute = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function heroPreloadHtml(image) {
  if (!image?.href) return "";
  const srcSet = image.srcSet ? ` imagesrcset="${escapeAttribute(image.srcSet)}"` : "";
  const sizes = image.sizes ? ` imagesizes="${escapeAttribute(image.sizes)}"` : "";
  const media = image.media ? ` media="${escapeAttribute(image.media)}"` : "";
  return `<link rel="preload" as="image" href="${escapeAttribute(image.href)}"${srcSet}${sizes}${media} fetchpriority="high" />`;
}
