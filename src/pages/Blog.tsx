import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { shortDate } from "@/lib/shortDate";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { buildImageSrcSet, transformImageUrl } from "@/services/mediaOptimization";
import Navbar from "@/features/site/Navbar";
import Footer from "@/features/site/Footer";
import { useTagColors } from "@/hooks/useTagColors";
import { useSiteContent } from "@/hooks/useSiteContent";
import usePageMeta from "@/hooks/usePageMeta";
import type { PageRow } from "@/types/rows";
import { RowsRenderer } from "@/features/site/rows/PageRows";
import Shelf from "@/features/site/shelf/Shelf";
import { blogHeaderWords } from "@/features/site/blog/blogHero";
import IndexHeader from "@/features/site/IndexHeader";
import FeaturedBand from "@/features/site/featured/FeaturedBand";
import { PILLAR_NAMES } from "@/features/site/work/workLabels";

/** Blog categories are the six services plus General (CLAUDE.md). */
const SERVICE_ORDER = Object.values(PILLAR_NAMES);

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string | null;
  published_at: string | null;
  content: string;
  category: string;
  cover_image: string | null;
  cover_image_alt: string | null;
  tags: string[] | null;
}

const POSTS_PER_PAGE = 7; // one wide lead card + six grid cards

const formatDate = shortDate;

const CategoryPill = ({ category }: { category: string }) => {
  const { getCategoryColors } = useTagColors();
  const catColors = getCategoryColors(category);
  return (
    <span
      className="lg-tag font-body text-[11px] font-bold tracking-[0.05em] uppercase px-2.5 py-1.5 rounded-full min-w-0 truncate"
      style={{ backgroundColor: catColors.bgColor, color: catColors.textColor }}
    >
      {category}
    </span>
  );
};

const CardCover = ({ post, heightClass }: { post: BlogPost; heightClass: string }) => {
  if (!post.cover_image) return null;
  return (
    <img
      src={transformImageUrl(post.cover_image, { width: 960, quality: 70, aspectRatio: 16 / 9 })}
      srcSet={buildImageSrcSet(post.cover_image, [480, 960, 1440], 70, 16 / 9)}
      sizes="(min-width: 1024px) 720px, 100vw"
      alt={post.cover_image_alt || `${post.title} cover image`}
      className={`w-full object-cover block ${heightClass}`}
      loading="lazy"
      decoding="async"
    />
  );
};

const LeadCard = ({ post }: { post: BlogPost }) => (
  <article className="group min-w-0">
    <Link
      to={`/blog/${post.slug}/`}
      className="glass rounded-3xl overflow-hidden grid lg:grid-cols-12 transition-all duration-300 hover:-translate-y-0.5 hover:glow-accent"
    >
      <div className="lg:col-span-7">
        <CardCover post={post} heightClass="h-64 md:h-80 lg:h-[440px] lg:min-h-full" />
      </div>
      <div className="lg:col-span-5 p-6 md:p-10 flex flex-col gap-4 justify-center min-w-0 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-2.5">
          <CategoryPill category={post.category} />
          {post.published_at && (
            <span className="font-body text-[13px]" style={{ color: "hsl(var(--muted-foreground))" }}>
              {formatDate(post.published_at)}
            </span>
          )}
        </div>
        <h2
          className="font-display font-extrabold leading-[1.08] group-hover:opacity-80 [overflow-wrap:anywhere]"
          style={{ color: "hsl(var(--heading))", fontSize: "var(--fs-lead-card-title)" }}
        >
          {post.title}
        </h2>
        {post.excerpt && (
          <p className="font-body text-[17px] leading-[1.7]" style={{ color: "hsl(var(--muted-foreground))" }}>
            {post.excerpt}
          </p>
        )}
        <span className="font-body font-semibold text-base" style={{ color: "hsl(var(--primary))" }}>
          Read the article <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  </article>
);

/** How many of the newest posts the sliding band at the top shows. */
const LATEST_IN_BAND = 3;

/**
 * One slide of the band at the top of /blog/ (owner, 6 Dec 2026: slide
 * "the same as we have for work and have also the latest 3"). It wears
 * the /work band's classes, so the two pages look and move the same.
 */
const PostSlide = ({ post, index }: { post: BlogPost; index: number }) => (
  <>
    {post.cover_image ? (
      <img
        src={transformImageUrl(post.cover_image, { width: 1200, aspectRatio: 16 / 9, quality: 75 })}
        alt={post.cover_image_alt || ""}
        // Every slide loads up front (low priority after the first), so a
        // picture is ready before the strip glides it into view.
        loading="eager"
        {...({ fetchpriority: index === 0 ? "high" : "low" } as Record<string, unknown>)}
        decoding="async"
        className="work-featured-cover"
      />
    ) : (
      <span aria-hidden className="work-featured-cover work-featured-cover-empty" />
    )}
    <div className="work-featured-text">
      <span className="work-card-meta">
        <CategoryPill category={post.category} />
        {post.published_at && (
          <span className="font-body text-[13px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            {formatDate(post.published_at)}
          </span>
        )}
      </span>
      <h2 className="work-featured-title">{post.title}</h2>
      {post.excerpt && <p className="work-featured-summary">{post.excerpt}</p>}
      <Link to={`/blog/${post.slug}/`} className="btn-ink work-featured-link">
        Read the article <span aria-hidden>→</span>
      </Link>
    </div>
  </>
);

const GridCard = ({ post, asItem = false }: { post: BlogPost; asItem?: boolean }) => {
  // Inside a shelf the card is the list item itself, so the subgrid chain
  // (track > card > link) stays unbroken.
  const Tag = asItem ? "li" : "article";
  return (
  // Four shared rows (picture, date line, title, excerpt) so every card in a
  // line starts its title and its excerpt at the same height.
  <Tag className="group h-full min-w-0 align-card" style={{ ["--slots" as string]: 4 }}>
    <Link
      to={`/blog/${post.slug}/`}
      className="align-card-inner glass rounded-3xl overflow-hidden flex flex-col h-full min-w-0 transition-all duration-300 hover:-translate-y-0.5 hover:glow-accent [overflow-wrap:anywhere]"
    >
      {post.cover_image ? <CardCover post={post} heightClass="h-[200px]" /> : <span className="align-empty" aria-hidden />}
      {/* Chip and date share one line (owner, 5 Dec 2026): a wrapped date
          made this row taller in one card and pushed the chips off level. */}
      <div className="px-6 pt-6 pb-3 flex flex-nowrap items-center gap-2 min-w-0 self-start">
        <CategoryPill category={post.category} />
        {post.published_at && (
          <span className="font-body text-[13px] whitespace-nowrap shrink-0" style={{ color: "hsl(var(--muted-foreground))" }}>
            {formatDate(post.published_at)}
          </span>
        )}
      </div>
      <h3
        className="px-6 pb-3 font-display font-bold leading-[1.22] group-hover:opacity-80 [overflow-wrap:anywhere]"
        style={{ color: "hsl(var(--heading))", fontSize: "var(--fs-grid-card-title)" }}
      >
        {post.title}
      </h3>
      {/* The clamp sits on the inner span: on an element with bottom
          padding, a clamped fourth line shows through the padding and
          the text runs into the card's edge. */}
      <p className="px-6 pb-6 font-body text-[15px] leading-[1.6] flex-grow" style={{ color: "hsl(var(--muted-foreground))" }}>
        <span className="line-clamp-3">{post.excerpt || ""}</span>
      </p>
    </Link>
  </Tag>
  );
};

const Blog = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const { getCategoryColors } = useTagColors();

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const selectedCategory = searchParams.get("category") || "all";
  const selectedTag = searchParams.get("tag") || "";

  const setPage = (p: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(p));
    setSearchParams(params, { replace: true });
  };

  const setTag = (tag: string) => {
    const params = new URLSearchParams(searchParams);
    if (tag) params.set("tag", tag); else params.delete("tag");
    params.set("page", "1");
    setSearchParams(params, { replace: true });
  };

  const setCategory = (cat: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("category", cat);
    params.set("page", "1");
    setSearchParams(params, { replace: true });
  };

  const pageData = useSiteContent<{
    rows_above: PageRow[];
    rows_below: PageRow[];
    header_label?: string;
    header_title: string;
    header_subtitle: string;
    /** The plain answer printed under "In plain words" in the footer (owner, 6 Dec 2026). */
    answer?: string;
    meta_title: string;
    meta_description: string;
  }>("blog_page", {
    rows_above: [],
    rows_below: [],
    header_title: "Blog",
    header_subtitle: "Articles, updates and ideas.",
    meta_title: "",
    meta_description: "",
  });

  usePageMeta({
    title: pageData.meta_title || pageData.header_title || "Blog",
    description: pageData.meta_description || pageData.header_subtitle || undefined,
    breadcrumbs: [{ name: "Home", path: "/" }, { name: "Blog" }],
  });

  const header = blogHeaderWords(pageData);

  useEffect(() => {
    const fetchPosts = async () => {
      const { data } = await supabase
        .from("blog_posts")
        .select("slug, title, excerpt, published_at, content, category, cover_image, cover_image_alt, tags")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (data) setPosts(data as BlogPost[]);
      setLoading(false);
    };
    fetchPosts();
  }, []);

  // Services first, in the site's order, then General, then anything else.
  const categories = useMemo(() => {
    const set = new Set(posts.map((p) => p.category).filter(Boolean));
    const known = [...SERVICE_ORDER, "General"].filter((c) => set.has(c));
    const rest = Array.from(set).filter((c) => !known.includes(c)).sort();
    return [...known, ...rest];
  }, [posts]);
  const countFor = (cat: string) => posts.filter((p) => p.category === cat).length;
  // No category or tag picked: the newest post leads, then one row per category.
  const browsing = selectedCategory === "all" && !selectedTag;

  const filteredPosts = useMemo(() => {
    let list = posts;
    if (selectedCategory !== "all") list = list.filter((p) => p.category === selectedCategory);
    if (selectedTag) list = list.filter((p) => (p.tags || []).some((t) => t.toLowerCase() === selectedTag.toLowerCase()));
    return list;
  }, [posts, selectedCategory, selectedTag]);

  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE) || 1;
  const currentPage = Math.min(page, totalPages);
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE
  );
  const leadPost = currentPage === 1 ? paginatedPosts[0] : undefined;
  const gridPosts = currentPage === 1 ? paginatedPosts.slice(1) : paginatedPosts;

  return (
    <div className="min-h-screen page-shell">
      <Navbar />
      {pageData.rows_above && pageData.rows_above.length > 0 && (
        <RowsRenderer rows={pageData.rows_above} promoteHeading={false} />
      )}

      {/* The plain index header (owner, 6 Dec 2026: "This is the hero I
          want. Align to the left, simple to see"). /guides/ and the
          "Blog & guides" page draw the same component. */}
      <IndexHeader label={header.label} title={header.title} lede={header.lede} />

      {/* The newest three slide above the filter bar, as on /work (owner,
          6 Dec 2026: "put the bar under the carousel"). */}
      {browsing && posts.length > 0 && (
        <div className="max-w-[1280px] mx-auto row-container">
          <FeaturedBand
            label="Latest posts"
            ariaLabel="Latest posts"
            dotsLabel="Choose a post"
            slides={posts.slice(0, LATEST_IN_BAND).map((post, i) => ({
              key: post.slug,
              title: post.title,
              content: <PostSlide post={post} index={i} />,
            }))}
          />
        </div>
      )}

      {posts.length > 0 && (
        <section aria-label="Filter articles" className="max-w-[1280px] mx-auto row-container">
          {/* The same toolbar, container and gutter as the guides library
              (owner, 6 Dec 2026: the alignment must match exactly). */}
          <div className="work-filter mc-card-glass">
            <label className="work-select">
              <span className="work-select-name">Topic</span>
              {selectedCategory !== "all" && (
                <span aria-hidden className="work-dot" style={{ background: getCategoryColors(selectedCategory).bgColor }} />
              )}
              <select value={selectedCategory} onChange={(e) => setCategory(e.target.value)}>
                <option value="all">All topics ({posts.length})</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({countFor(cat)})
                  </option>
                ))}
              </select>
              <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className="work-select-chevron">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </label>
            <p aria-live="polite" className="work-count">
              Showing {filteredPosts.length} {filteredPosts.length === 1 ? "article" : "articles"}
              {selectedTag && <> tagged <strong>{selectedTag}</strong></>}
              {(selectedCategory !== "all" || selectedTag) && (
                <>
                  {" · "}
                  <button
                    type="button"
                    className="work-clear"
                    onClick={() => {
                      const params = new URLSearchParams(searchParams);
                      params.delete("category");
                      params.delete("tag");
                      params.set("page", "1");
                      setSearchParams(params, { replace: true });
                    }}
                  >
                    Show all
                  </button>
                </>
              )}
            </p>
          </div>
        </section>
      )}

      <section className="pt-10 pb-20">
        <div className="max-w-[1280px] mx-auto row-container">
          {loading ? (
            <p
              className="font-body text-sm text-center py-12"
              style={{ color: "hsl(var(--muted-foreground))" }}
            >
              Loading articles…
            </p>
          ) : paginatedPosts.length === 0 ? (
            <p
              className="font-body text-sm text-center py-12"
              style={{ color: "hsl(var(--muted-foreground))" }}
            >
              No articles published yet.
            </p>
          ) : browsing ? (
            <div className="space-y-8">
              <div className="work-shelves pt-8">
                {categories.map((cat) => {
                  const shelf = posts.filter((p) => p.category === cat);
                  return (
                    <Shelf
                      key={cat}
                      id={cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                      name={cat}
                      color={getCategoryColors(cat).bgColor}
                      count={shelf.length}
                      onSeeAll={() => {
                        setCategory(cat);
                        document.querySelector(".work-filter")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                    >
                      {shelf.map((post) => (
                        <GridCard key={post.slug} post={post} asItem />
                      ))}
                    </Shelf>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {leadPost && <LeadCard post={leadPost} />}
              {gridPosts.length > 0 && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 align-cards">
                  {gridPosts.map((post) => (
                    <GridCard key={post.slug} post={post} />
                  ))}
                </div>
              )}
            </div>
          )}

          {!browsing && totalPages > 1 && (
            <nav className="flex items-center justify-center gap-2 mt-12" aria-label="Blog pagination">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="lg-light p-2 rounded-full disabled:opacity-40 disabled:cursor-not-allowed transition-opacity hover:opacity-80"
                style={{ color: "hsl(var(--foreground))" }}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`${p === currentPage ? "lg-dark" : "lg-light"} w-9 h-9 rounded-full font-body text-sm transition-opacity`}
                  style={{
                    ...(p === currentPage ? { backgroundColor: "hsl(var(--primary))" } : null),
                    color: p === currentPage ? "hsl(var(--primary-foreground))" : "hsl(var(--foreground))",
                    opacity: p === currentPage ? 1 : 0.7,
                  }}
                  aria-current={p === currentPage ? "page" : undefined}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="lg-light p-2 rounded-full disabled:opacity-40 disabled:cursor-not-allowed transition-opacity hover:opacity-80"
                style={{ color: "hsl(var(--foreground))" }}
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </div>
      </section>

      {pageData.rows_below && pageData.rows_below.length > 0 && (
        <RowsRenderer rows={pageData.rows_below} promoteHeading={false} />
      )}
      <Footer breadcrumbTrail={[{ name: "Home", path: "/" }, { name: "Blog" }]} pageAnswer={pageData.answer} />
    </div>
  );
};

export default Blog;
