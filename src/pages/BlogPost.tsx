import { useParams, Link, useSearchParams } from "react-router-dom";
import { safeHref } from "@/services/safeHref";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { sanitizeHtml } from "@/services/sanitize";
import Navbar from "@/features/site/Navbar";
import Footer from "@/features/site/Footer";
import { useTagColors } from "@/hooks/useTagColors";
import ResourceWidget from "@/features/site/ResourceWidget";
import usePageMeta from "@/hooks/usePageMeta";
import { resolveAuthor, type AuthorProfile } from "@/features/site/authorProfile";
import { useSiteContent } from "@/hooks/useSiteContent";
import { transformImageUrl } from "@/services/mediaOptimization";
import { useRedirectLookup } from "@/hooks/useRedirectLookup";
import { readLivePreviewState, subscribeLivePreview } from "@/services/livePreview";
// US 17.x — blog posts can now be composed with the same widget builder
// as the main page and CMS pages. When `page_rows` is non-empty, the
// post body is rendered through RowsRenderer (the public-site widget
// pipeline). When it's empty, we fall back to the legacy HTML body so
// existing posts keep working unchanged.
import { RowsRenderer } from "@/features/site/rows/PageRows";
import { ArticleContext } from "@/features/widgets/article/articleContext";
import { articleRowIndex, postRowsFor, type ClosingWords } from "@/features/widgets/article/postRows";
import { useServiceTryThis } from "@/features/widgets/article/useServiceTryThis";
import type { PageRow } from "@/types/rows";
import { shortDate } from "@/lib/shortDate";

interface BlogArticle {
  slug: string; title: string; excerpt: string | null; published_at: string | null; content: string; category: string;
  cover_image: string | null; cover_image_alt: string | null;
  author_name: string | null; author_image: string | null; author_image_alt: string | null;
  updated_at?: string | null;
  /** Day a real content update went live; null when never revised. */
  revised_at?: string | null;
  meta_title: string | null; meta_description: string | null;
  og_image: string | null; og_image_alt: string | null; tags: string[] | null;
  lead_magnet_asset_id: string | null; lead_magnet_cover_id: string | null;
  page_rows: PageRow[] | null;
  draft_page_rows: PageRow[] | null;
}

const calculateReadTime = (content: string) => `${Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200))} min read`;
const formatDate = shortDate;

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const socialLinks = useSiteContent<Record<string, string>>("social_links", {});
  /* The whole author — name, photo and personal links — comes from the
     Profile screen in the admin, with the post's own stored author as
     the fallback and the company page as the fallback for LinkedIn. */
  const authorProfile = useSiteContent<AuthorProfile>("author_profile", {});
  const authorLinkedin = ((authorProfile.linkedin || "").trim() || (socialLinks.linkedin || "").trim());
  const author = resolveAuthor(authorProfile, article);
  const [loading, setLoading] = useState(true);
  /* The closing words of the call-to-action band are the site's own
     contact words, so they are written in one place. */
  const closingWords = useSiteContent<ClosingWords>("contact", {});
  /* The next step under a service post is that service page's own
     "Try this" paragraph, read from the page (written in one place). */
  const tryThis = useServiceTryThis(article?.category);
  const { getCategoryColors } = useTagColors();
  // BlogPost has its own bespoke "not found" branch below — it does NOT
  // render <NotFound/>, so it needs its own redirect check (NotFound.tsx's
  // check doesn't cover this route).
  const checkingRedirect = useRedirectLookup();
  const isPreview = searchParams.get("preview") === "draft";
  const previewKey = searchParams.get("previewKey") || slug || "";

  const pageTitle = article?.meta_title || article?.title || undefined;
  const pageDesc = article ? (article.meta_description || article.content.replace(/<[^>]*>/g, " ").slice(0, 160)) : undefined;
  const pageImage = article?.og_image || article?.cover_image || undefined;

  usePageMeta({
    title: pageTitle,
    description: pageDesc,
    ogImage: pageImage,
    ogType: "article",
    breadcrumbs: article
      ? [{ name: "Home", path: "/" }, { name: "Blog", path: "/blog/" }, { name: article.title }]
      : undefined,
  });

  // Inject Article JSON-LD for rich results (headline, datePublished, author, image).
  useEffect(() => {
    if (!article || typeof document === "undefined") return;
    const id = "mc-jsonld-article";
    document.getElementById(id)?.remove();
    const origin = window.location.origin;
    const linkedin = authorLinkedin;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article.title,
      ...(article.published_at ? { datePublished: article.published_at } : {}),
      /* dateModified follows real updates only (revised_at), never a cover
         or search-field save that stamps updated_at (owner, 6 Dec 2026). */
      ...((article.revised_at || article.published_at) ? { dateModified: article.revised_at || article.published_at } : {}),
      ...(author.name ? { author: { "@type": "Person", name: author.name, url: `${origin}/p/about-us/`, ...(linkedin ? { sameAs: [linkedin] } : {}) } } : {}),
      publisher: { "@type": "Organization", name: "The Magic Coffin", url: origin },
      ...(pageImage ? { image: pageImage } : {}),
      ...(pageDesc ? { description: pageDesc } : {}),
      mainEntityOfPage: `${window.location.origin}/blog/${article.slug}/`,
    };
    const s = document.createElement("script");
    s.id = id;
    s.type = "application/ld+json";
    s.text = JSON.stringify(jsonLd);
    document.head.appendChild(s);
    return () => { document.getElementById(id)?.remove(); };
  }, [article, pageImage, pageDesc, authorLinkedin, author.name]);

  useEffect(() => {
    const fetchArticle = async () => {
      if (!slug) { setLoading(false); return; }

      const syncPreview = (state = readLivePreviewState()) => {
        if (!isPreview) return;
        const draft = state.blogPosts[previewKey] || state.blogPosts[slug];
        if (draft) setArticle(draft as BlogArticle);
      };

      syncPreview();

      // `draft_page_rows` is admin-only at the column level, so anonymous
      // readers never request it.
      const baseColumns =
        "slug, title, excerpt, published_at, content, category, cover_image, cover_image_alt, author_name, author_image, author_image_alt, meta_title, meta_description, og_image, og_image_alt, tags, lead_magnet_asset_id, lead_magnet_cover_id, page_rows, updated_at, revised_at";
      let query = supabase
        .from("blog_posts")
        .select(isPreview ? `${baseColumns}, draft_page_rows` : baseColumns)
        .eq("slug", slug);


      if (!isPreview) query = query.eq("status", "published");

      const { data } = await query.maybeSingle();
      setArticle((current) => current || (data as unknown as BlogArticle | null));
      setLoading(false);

      return isPreview ? subscribeLivePreview(syncPreview) : undefined;
    };

    let cleanup: (() => void) | undefined;
    fetchArticle().then((fn) => { if (fn) cleanup = fn; });
    return () => cleanup?.();
  }, [slug, isPreview, previewKey]);

  if (loading) {
    return (
      <div className="min-h-screen page-shell">
        <Navbar />
        {/* Reserve the article's room so the footer does not jump when the text arrives (layout shift). */}
        <div className="pt-36 pb-20 text-center px-8" style={{ minHeight: "85vh" }}><p className="font-body text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>Loading...</p></div>
        <Footer />
      </div>
    );
  }

  if (!article) {
    if (checkingRedirect) return null;
    return (
      <div className="min-h-screen page-shell">
        <Navbar />
        <div className="pt-36 pb-20 text-center px-8">
          <h1 className="font-display text-2xl font-bold mb-4" style={{ color: "hsl(var(--foreground))" }}>Article not found</h1>
          <Link to="/blog/" className="font-body text-sm underline" style={{ color: "hsl(var(--accent))" }}>← Back to all blogs &amp; insights</Link>
        </div>
        <Footer />
      </div>
    );
  }

  /* Rows: what the owner saved, or the article with its default extras
     (call-to-action band and three more posts). The download block, when
     a post has one, sits straight after the article. */
  const rows = postRowsFor(((isPreview && article.draft_page_rows) || article.page_rows) as PageRow[] | null, article.content, closingWords, article.category, tryThis);
  const articleAt = articleRowIndex(rows);
  const cut = articleAt >= 0 ? articleAt + 1 : rows.length;
  const authorHref = authorLinkedin ? safeHref(authorLinkedin) : "";

  return (
    <div className="min-h-screen page-shell">
      <Navbar />
      <article>
        {/* BlogPost artboard: a 920px header (breadcrumb and category,
            title, excerpt, one author line), then the cover as a
            contained, rounded picture. */}
        <header className="post-header relative z-10">
          <div className="max-w-[920px] mx-auto flex flex-col gap-[22px]">
            <div className="flex flex-wrap items-center gap-3 font-body text-sm" style={{ color: "hsl(var(--body))" }}>
              <Link to="/blog/" className="transition-opacity hover:opacity-70" style={{ color: "inherit" }}>
                Blog
              </Link>
              <span aria-hidden="true">/</span>
              {article.category && (
                <span
                  className="lg-tag font-body text-[11px] font-bold tracking-[0.14em] uppercase px-3 py-1.5 rounded-full"
                  style={{ backgroundColor: getCategoryColors(article.category).bgColor, color: getCategoryColors(article.category).textColor }}
                >
                  {article.category}
                </span>
              )}
            </div>
            <h1
              className="font-display font-extrabold m-0"
              style={{ color: "hsl(var(--heading))", fontSize: "var(--fs-post-title)", lineHeight: 1.0, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}
            >
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="font-body leading-[1.6] max-w-[720px] m-0" style={{ color: "hsl(var(--body))", fontSize: "var(--fs-post-lede)" }}>
                {article.excerpt}
              </p>
            )}

            {/* The author is shown ONCE, here (artboard): picture, name,
                date and reading time on one line. The name leads to the
                author's LinkedIn when the Profile screen has one. */}
            <div className="flex flex-wrap items-center gap-3.5 font-body text-sm" style={{ color: "hsl(var(--body))" }} data-author-block>
              {author.name && author.photo && (
                <img
                  src={transformImageUrl(author.photo, { width: 72, aspectRatio: 1 })}
                  alt={author.photoAlt}
                  width={36}
                  height={36}
                  decoding="async"
                  className="w-9 h-9 rounded-full object-cover bg-white"
                  style={{ border: "1px solid hsl(var(--border))" }}
                />
              )}
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {author.name && (
                  <>
                    {authorHref ? (
                      <a href={authorHref} target="_blank" rel="noreferrer me" className="font-bold hover:underline" style={{ color: "hsl(var(--foreground))" }}>{author.name}</a>
                    ) : (
                      <strong style={{ color: "hsl(var(--foreground))" }}>{author.name}</strong>
                    )}
                    {" · "}
                  </>
                )}
                {article.published_at ? `${article.revised_at ? "Published " : ""}${formatDate(article.published_at)} · ` : ""}
                {article.revised_at ? `Updated ${formatDate(article.revised_at)} · ` : ""}
                {calculateReadTime(article.content)}
              </span>
            </div>
          </div>
        </header>

        {article.cover_image && (
          <div className="post-cover">
            <img
              src={transformImageUrl(article.cover_image, { width: 1280, quality: 75 })}
              alt={article.cover_image_alt || `${article.title} — cover image`}
              className="block w-full max-w-[1280px] mx-auto rounded-[28px] object-cover h-64 md:h-[420px] lg:h-[520px]"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        )}

        {/* The article is the post. Rows are extras around it: the words
            always come from `content`, never from a copy. */}
        <ArticleContext.Provider value={{ html: sanitizeHtml(article.content), slug: article.slug }}>
          <div data-article-rows>
            <RowsRenderer rows={rows.slice(0, cut)} promoteHeading={false} />
            {article.lead_magnet_asset_id && (
              <div className="post-download">
                <ResourceWidget
                  resourceAssetId={article.lead_magnet_asset_id}
                  coverAssetId={article.lead_magnet_cover_id}
                />
              </div>
            )}
            {cut < rows.length && <RowsRenderer rows={rows.slice(cut)} promoteHeading={false} />}
          </div>
        </ArticleContext.Provider>
      </article>
      <Footer breadcrumbTrail={[{ name: "Home", path: "/" }, { name: "Blog", path: "/blog/" }, { name: article.title }]} />
    </div>
  );
};

export default BlogPost;
