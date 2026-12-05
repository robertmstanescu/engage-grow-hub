/**
 * Sections whose CMS pages live at the site root instead of under /p/:
 * the services (`services`, `services/<name>`) and the free guides
 * (`guides`, `guides/<name>`). Mirrors `cmsPagePath()` in
 * scripts/prerender-seo.mjs and the routes in App.tsx.
 */
export const ROOT_SECTIONS = ["services", "guides"] as const;

/** True for a slug that is a root section or a page inside one. */
export const isRootSectionSlug = (slug: string): boolean =>
  ROOT_SECTIONS.some((s) => slug === s || slug.startsWith(`${s}/`));

/** True for one free guide (not the /guides/ index itself). */
export const isGuideSlug = (slug: string | undefined): boolean => Boolean(slug && slug.startsWith("guides/") && slug.length > "guides/".length);

/** Public URL path for a CMS page slug: services and guides at the root, the rest under /p/. */
export const cmsPagePath = (slug: string): string => (isRootSectionSlug(slug) ? `/${slug}/` : `/p/${slug}/`);
