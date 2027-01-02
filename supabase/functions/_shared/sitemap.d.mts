export interface SitemapEntry {
  path: string;
  lastmod?: string | null;
  changefreq: string;
  priority: string;
}
export interface SitemapSource {
  homeUpdatedAt?: string | null;
  cmsPages: { slug: string; updated_at?: string | null }[];
  blogPosts: { slug: string; published_at?: string | null; revised_at?: string | null }[];
  workItems: { slug: string; updated_at?: string | null }[];
}
export declare function cmsPagePath(slug: string): string;
export declare function canonicalOrigin(brandSettings: unknown): string;
export declare function sitemapEntries(source: SitemapSource): SitemapEntry[];
export declare function sitemapXml(origin: string, entries: SitemapEntry[]): string;
