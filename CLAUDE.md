# Working in this repo

Read `ARCHITECTURE.md` first. It describes the row pipeline, the widget
registry, how to add a row type or a field, and the gate.

Rules that are easy to get wrong:

- Run `npm run check` before calling anything done. It is typecheck +
  lint + unit tests + build, and it is what CI runs.
- Lint warnings are capped (`--max-warnings` in package.json). Do not
  raise the cap; lower it when you remove warnings.
- A new row type is one folder under `src/features/widgets/<type>/`
  plus one import in `src/widgets/index.tsx`. `rowRegistry.test.ts`
  fails if the renderer, editor, schema or `ROW_TYPES` entry is missing.
- Reuse the shared editor fields in
  `src/features/admin/site-editor/FieldComponents.tsx` and
  `CoverImageField.tsx` instead of copying label + input blocks.
- Public rendering is guarded by screenshots (`npm run test:visual`).
  Refresh the baseline only after an intentional design change, and say
  so in the PR. Glass makes software-rendered frames slow: a row shot
  has 30s to settle. If it times out, find what keeps moving; never
  loosen the comparison tolerance. The suite renders LIVE content, so an
  owner's edit moves a shot; `settle()` waits for the Google Fonts sheet
  and loads the faces first (it loads async, and a handwritten row once
  flipped between 194px and 236px tall).
- Type sizes come from the `--fs-*` tokens in `src/index.css`, sized
  by viewport width only. Never put `vh` in a font-size clamp, never
  shrink copy with JavaScript to make a row fit a screen, and never
  size prose with a `text-xs`/`text-sm` utility. Paragraph spacing is
  the single `--para-space` token; line length is `.measure`.
- The admin has ONE navigation list: `src/features/admin/navigation.ts`
  (ten destinations, sub-tabs via `?tab=`, and `LEGACY_REDIRECTS` for
  old URLs). Do not add sidebar entries elsewhere. Guides got their own
  destination (owner, 18 Dec 2026): `admin/guides/GuidesManager.tsx` is a
  fill-in form per guide that reads and writes the guide's page rows
  through `guideForm.ts` (only the parts whose fields changed are
  rewritten, v1 and v3 rows alike); guides are not listed under Pages.
  Pages can be filed in folders (`admin/pageFolders.ts`, stored in the
  admin-only `site_content` key `admin_page_folders`; a page under another
  page's address files itself there). Folders never change an address. Every page opens in
  the canvas builder; there is no second list-based row editor. List
  rows get their actions from `ui/ActionMenu.tsx`.
- A row's Style tab opens with a Look (Plain/Card/Band/Cover, derived by
  `editors/rowLooks.ts`, never stored) and the everyday controls; everything
  else lives under "Show all". Text colour is `layout.textTone`
  (Auto/Light/Dark/Accent, applied in RowSection); per-part colour
  pickers stay but every `ColorField` inside a row editor collects into
  the "Custom colours" group automatically (`site-editor/customColours`).
  Do not add colour pickers beside copy fields, and do not store a Look.
- Rows float on the page mesh. Decorative edge shapes, the per-row ink
  outline and the dark footer band were retired with the redesign:
  `site/retiredDesign.test.ts` fails if `shapeTop`, `SectionShape`,
  `outlineWidth` or `.footer-dark` come back. Rows saved with those
  settings ignore them. The only curve a row draws is Style ▸ Corners.
- The world map's countries are the owner's list, kept in
  `widgets/world_map/ownerList.ts`. Never add or remove a country
  without his word; a market that is in neither worked list (Romania, Ireland)
  is shaded and names itself on hover; it counts as a main market but
  not among the 36 worked places. The
  map zooms by narrowing its `viewBox` (`world_map/zoom.ts`); a plain
  wheel must keep scrolling the page. Map colours are
  his of 11 Nov 2026 (`--map-worked` #3D348B, `--map-hr` #002B67,
  `--map-main` #1A8164); Ireland and Romania are markets only, and a
  market names itself "Main market" on hover. The three
  counters (comms, HR, main markets) wear the same legend colours, and
  the map box does not brighten on hover (only clickable glass does). The map
  fits the window height (`.tmc-map-box`), its hover label sits at the
  pointer, and hover only switches on once the colours finish drawing
  (`is-ready`). Its title lines are HTML from the title box and render
  through `titleLinesHtml` + `sanitizeHtml`, like every row title. The map art
  is generated (`scripts/world-map/build-map-data.mjs`, amCharts
  Mercator, no Antarctica); the "Map: amCharts" credit by the legend is
  the licence's condition and must stay. Small labels and eyebrows on
  light are pure black (`--gold-text`, `--hero-label`) and the named
  "gold" title accent is Revolver; a boxed card for a service is liquid glass tinted with that
  service's lighter partner colour (`.tint-card`, `--card-tint`,
  `PILLAR_CARD_TINTS`); the six accent and tint pairs in
  `lib/constants/pillarColors.ts` are his, from the secondary palette. Everything that is not a
  photo is liquid glass (`--lg-*` tokens and `.lg-light`/`.lg-dark`/`.lg-tag`
  at the end of `src/index.css`): cards, pills, chips, the menu and dark bands.
  No coloured edge stripes (top or left borders) on cards and no underline
  stroke under title words: he calls them a tell. Text inside a service
  card is pure black; small Pay Transparency text is Peru Tan
  (`PILLAR_TEXT_COLORS`). Blog categories are the six services plus General. His choices of 10 Nov 2026.
- The tray shows eight block families (`builder/blockFamilies.ts`); a
  new row type must be added to exactly one family (the test fails
  otherwise) and the section library (`builder/sectionLibrary.ts`) is
  where pre-designed rows live, in code, not in the snippets table. A
  block's Content tab shows at most eight primary fields
  (`fieldDiet.test.tsx`): put the rest in `<MoreFields>` and mark list
  editors with `<SectionBox group>`.
- Builder ergonomics: every row change goes through the shell's
  `useRowHistory` (undo/redo, ⌘Z / ⇧⌘Z) and adapters offer a quiet
  `onAutosave` (draft only, no toast). Text on the canvas is edited
  in place through `EditableText` → `CanvasEditable` (double-click);
  `writeRowsAtPath` resolves v3 widgets by id and index-based list
  paths. Labels name the outcome (`glossary.test.ts` lists retired
  jargon); never reintroduce "Eyebrow", "Meta Title", "Publish All".
- Titles are ONE box (`site-editor/TitleEditor.tsx`, wrapped by
  `editors/TitleLinesEditor.tsx`): one line per row, formatting only on
  selection, stored unchanged as `title_lines: string[]`. Never add a
  per-line editor. The body editor shows eight controls and a More menu.
  Media is a grid of square tiles with alt text asked for on upload.
- Square boxes: the admin sets `--radius` to 6px, so `rounded-lg`/`-md`
  are the shell's corners. `rounded-full` and `rounded-xl+` are for
  swatches, dots, toggles and avatars only (`squareCorners.test.ts`).
- A post page follows the BlogPost artboard: a 920px header, the cover,
  then the article in a centred 720px column (`.article-column`).
  `ArticleRow` is deliberately not a RowSection: no card or background
  of its own. The author appears ONCE, in the line under the excerpt
  (picture, name, date, reading time); there is no author block under
  the article and no sidebar. The name, photo and LinkedIn all come from
  the admin's Profile screen (site content `author_profile`, publicly
  readable; `profiles` is not), resolved by `site/authorProfile.ts` with
  the post's own `author_name`/`author_image` columns as the fallback
  for anything written before that move, and the company page in
  `social_links` as the fallback for LinkedIn. The blog form does NOT
  ask for an author; never add those fields back to it.
  `scripts/prerender-seo.mjs` resolves the same way for the BlogPosting
  schema, and prints the post's "Explore <service>" link after the
  article (`scripts/lib/relatedService.mjs`, kept in step with
  `serviceForCategory` by a test) so crawlers see the next step too; a
  card whose whole box is its link gets a linked heading there. A post that was never arranged in the builder ends with two
  default rows (`article/postRows.ts`, `defaultPostExtras`): the dark
  call-to-action band (`cta_band` with `band_style: "room"`, its words
  read from the site's `contact` content) and three more posts
  (`from_the_blog`, which leaves out the post being read). They are
  ordinary rows; a post with saved rows shows exactly what was saved,
  plus one thing: a post in a service category gets the next step
  (`withNextStep`, a boxed row before its call-to-action band) holding
  that service page's bold "Try this" paragraph, read live from the
  page (`useServiceTryThis`), and an "Explore <service>" link. General
  posts get none. Never copy the paragraph into a post.
  Dates on cards and posts go through `lib/shortDate.ts`.
  `blog_posts` has two BEFORE UPDATE triggers that stamp `updated_at =
  now()`, and `updated_at` is the BlogPosting `dateModified`. A copy-only
  fix the owner wants kept off the date (excerpts, 25 Nov 2026) disables
  `blog_posts_set_updated_at` and `update_blog_posts_updated_at` inside the
  same transaction and enables them again before commit.
- Recent posts are a row, not a page fixture: the `from_the_blog` row
  type (`src/features/widgets/from_the_blog/`) is placed on a page like
  any other block and edited there (heading, categories, how many,
  button text). Never hard-code a posts section into a page component.
  Every link to the blog index is the pill in
  `site/AllPostsButton.tsx` ("All blogs & insights"). With nothing to
  show the row paints nothing publicly but a note in the builder: a row
  that renders nothing is unclickable, so its settings could never be
  opened.
- A blog post IS its article. The `article` row type
  (`src/features/widgets/article/`) renders the post's `content` from
  `ArticleContext`; `ensureArticleRow` keeps exactly one in a post's rows
  (public page and builder). Never copy post HTML into a text row; rows
  are extras placed around the article.
- Admin colours come from tokens only (`hsl(var(--foreground))`,
  `--muted-foreground`, `--admin-accent`, `--admin-ok/warn/bad`);
  `adminTokens.test.ts` fails on any raw `hsl(…)` literal in
  `src/features/admin` or `src/pages/Admin*`. Editing surfaces
  (`RichTextEditor`, `TitleEditor`) render on `.admin-canvas` so the
  page's colours show in both themes. `RichTextEditor`'s toolbar is
  `sticky top-0`, so nothing in its box may clip: an `overflow-hidden`
  ancestor becomes the sticky scroll container and the bar rides off
  the top with the article. Round the bottom corners on the content,
  not the wrapper. The save bar is `AdminStickyBar` (small, centred,
  fixed).
- SEO checks (Insights): "Page checks" (`admin/seo/PageChecks.tsx`) lists
  each page with a score; "Fix" shows every check with why and what to
  do and the box to fix it. Rules and words live in `seoHeadings.ts`
  (`seoChecks`: each check has label, detail, why, fix). The search title
  check measures the FULL title Google shows (`buildPageTitle` adds
  " | The Magic Coffin"), so the typed part may be 41 characters at most.
- Counting page openings (`hooks/useAnalyticsBeacon.ts`,
  `services/pageCount.ts`) happens before any choice, so it may hold only
  the page address without its query and the label of our own link
  (`utm_source`, from the short `SOURCE_LABELS` list, kept in the site and
  in `track-visitor/pageCount.ts`). It is sent once the page has been in
  front of the reader for one second, only on the production hosts, and
  never for a device flagged "Exclude this device". `track-visitor` saves
  page, label, person or machine (a crawler by its name from `KNOWN_BOTS`,
  never its own text) and time, whatever a page sends: no ID, no address code, no browser name, no referrer, nothing about the device.
  `pageCount.edge.test.ts` runs the real function and fails if more gets
  through. Anything more needs the visitor's yes first. Insights counts
  openings, never people; do not bring back "unique visitors".
  The flood limit lives apart in `analytics_allow_view`
  (`docs/analytics/2027-01_page-count_database.sql`), forgets addresses
  every day and must exist before the function is deployed.
- The booking calendar loads from Google only after a click on "Show the
  calendar" (`ContactRow`). Never load it on scroll or on page load.
- Every hero carries a "plain answer" (`content.answer`, edited on the
  hero block and under Insights → SEO checks, Home included): one or two
  plain sentences that say what the page is, for whom and how the work
  happens. The hero does NOT render it; the page passes it to `Footer`
  (`pageAnswer`), which shows it as small print under "In plain words"
  beside the Connect column. Visible text, never hidden; it doubles as
  the search description and Service schema description when those are
  empty. Blog posts pass nothing (owner's choice); the /blog/ index
  passes `blog_page.answer` (owner, 6 Dec 2026). A hero can also print
  it as an "In short" strip under the headline (`content.answer_strip`).
  The owner switched it off on the six service pages and Prices on
  25 Nov 2026 (shorter site), because the footer already prints the
  answer; leave it off unless he asks.
- The public bundle must stay free of admin code: widget editors are
  `lazy()`, dnd-kit lives only in `*Live.tsx` / `CellDropTargets.tsx`
  loaded inside a builder, icons load per name through
  `features/icons/Icon.tsx` (never import the `icons` map on a public
  path), and `vite.config.ts` groups vendor chunks by exact package
  names (a loose `/^react/` match created a chunk cycle once).
- Every picture upload goes through `services/imageShrink.ts`
  (`shrinkImage`: max 2400px long edge, WebP 0.82, in the browser) before
  it reaches Storage: Media, editor pictures, cover/picker fields, hero
  backgrounds and branding (logo/emblem). SVG, GIF, video and small
  files pass through. Never add an upload path that skips it: a
  32767x6407 logo reached Storage that way and Supabase's transform
  answered 400 ("source image resolution is too large to process") for
  every sized URL, so the logo was broken on phones while the raw file
  still loaded; `Navbar`'s logo falls back to the untransformed file. Serve with
  `transformImageUrl` (Supabase render/image) at the slot's width, and
  pass `aspectRatio` whenever the box is known: Supabase keeps the
  SOURCE's pixel height when only a width is asked for (a 3457×2296
  photo at width=960 came back 960×2296), which showed as zoomed-in
  blog covers. Without a ratio the helper asks for `resize=contain`.
- Settings → Search engines is a guided setup: numbered steps, a button
  that opens the exact outside page, ticks the owner sets (remembered
  in `localStorage`) and ticks that set themselves (a key that reads
  correctly, `admin/serviceAccountKey.ts`). Keep the steps in words a
  non-developer can follow; never ask for anything but the key file.
- Search engines: `Settings → Search engines` connects Google Search
  Console (service-account JSON), Bing Webmaster (API key) and shows
  IndexNow. Keys live only in `integration_settings` (RLS, no policies;
  service role only) through the `search-console`, `bing-webmaster` and
  `indexnow` functions, all behind `_shared/adminGuard.ts`. Publishing
  a page or post pings IndexNow (`notifyIndexNow`). Never read that
  table from the client.
- Supabase changes (schema, RLS, edge functions) go through Lovable.
- Redirect records are admin-only. Public missing-page and missing-post
  handling uses `services/redirects.ts`'s exact-path lookup, never a
  public table query; it returns only the destination and status.
- Security: public CMS sections are allowlisted, reusable blocks require
  a live published reference, and icon catalogues/listings are admin-only.
  Metered picture and SEO helpers verify admin sessions.
- `bun.lock` is the lockfile. Use `bun add` / `bun remove` for
  dependency changes so CI's `--frozen-lockfile` install passes.
- `npm run build` rewrites `public/sitemap.xml`, `public/llms.txt` and
  `supabase/functions/mcp/index.ts`; do not commit those side effects
  unless the change is intentional.
- One shared line can sit under every "Book a free call" (built 4 Dec
  2026; the owner cleared the words the same day as fluff, so it prints
  nothing, live or prerendered, while `button_note` is empty): `site/BookingNote.tsx` (data in `site/bookingNoteText.ts`) reads `button_note` from the site's
  `contact` content and prints it under a hero button whose label books
  the call (`isBookingLabel`) and under the booking block's button, at
  `--fs-small`, black on light. Change the words there, once. A service
  page's FAQ block carries `last_checked` (YYYY-MM-DD, under "Last
  checked" in its editor); `FaqRow` prints "Last checked by <author
  profile name>, 4 December 2026." under the questions (`longDate` in
  `lib/shortDate.ts`), and the prerender prints the same line. The
  prerender also prints the booking note and each work teaser's cards
  (`workTeaserCards`, chosen as `WorkTeaserRow` chooses them, each
  linking to its case study), so no section reaches a crawler empty.
  Home's Selected work is a `work_showcase` row (owner, 4 Dec 2026):
  `item_ids` in order, the first drawn large on the left and the next
  four in a 2x2 grid beside it at the same height (`.work-showcase` in
  `src/index.css`), stacked below 1024px. Its cards are `ShowcaseCard`:
  the picture is the card, with only the honesty chip and the title over
  a dark fade (no summary, no number; his choice; the small cards' fade
  covers the whole card so white text stays AA). The prerender prints
  all five with title, summary and link
  (`workShowcaseCards`). Service pages keep `work_teaser`.
  Home keeps one rhythm (owner, 4 Dec 2026): every row after the hero
  has `spaceTop` and `spaceBottom` "tight", so section gaps match; the
  hero's "In short" strip has the same fluid room above as below
  (`.answer-strip-wrap`).
- The site sends no visitor email: contact is the Google Calendar booking
  block (`ContactRow`: a calendar shown on request, no inner scroll, plus a
  booking-page button), downloads are direct links, and there are no
  newsletter/sign-up boxes, contacts or campaigns. Never add an email
  form back. Admin login emails (auth-email-hook + process-email-queue)
  stay.
- Content is never trusted on its way to the page. A link that comes
  from a CMS field goes through `services/safeHref.ts`, custom CSS
  through `services/safeCss.ts`, stored HTML through `sanitizeHtml`, and
  a widget row reads its content with `lib/parseContent.ts` (it cannot
  throw on null or malformed data). `services/publicLinks.test.ts` fails
  on a raw content link, an unguarded `<style>` or a new-tab link without
  `noopener`/`noreferrer`. Only `calendar.google.com` may be embedded.
- Redesign data lives in `src/lib/redesign/`: `restyle.ts` changes
  layout and variants only and proves the text is unchanged;
  `gapContent.ts` holds new copy for sections the design added. Both are
  run by `scripts/redesign/build-restyle.ts` into SQL for DRAFT columns,
  which Lovable runs. Never write restyle data to a live column.
- Work (`/work`, `/work/:slug`) follows the Work and CaseStudy artboards:
  one glass card per piece (`site/WorkCard.tsx`, four styles), a type
  chip that is the honesty label (`site/work/WorkTypeChip.tsx`; names in
  `work/workLabels.ts`, never a second list), and a case study whose
  body is the item's rows inside `.case-body` (760px column,
  `RowsRenderer forceAlign="left"`, "On this page" sticky from 1024px
  and a closed `<details>` below). Only published items and APPROVED
  proof points reach the page. The Work link is navbar data: never
  hard-code it into the navigation.
- Cards in a line share their rows: the grid carries `.align-cards` and
  each card `.align-card` with `--slots` (CSS subgrid, `src/index.css`),
  so prices, text and buttons sit level whatever the title length. This is
  a rule for EVERY card grid (tiers, boxed cards, process steps, blog
  cards): a new card grid opts in too, so bodies start on the same line. Every
  part must render (an empty one as `.align-empty`). On a tier card
  "What's inside" is a closed `<details>` and the note prints under the
  card, outside it. Q&A answers start closed (`start_open` turns that
  round) but stay in the HTML (`forceMount`). The booking calendar sits
  beside the copy (the block can say "Under the text"); on a phone the
  copy is centred. Headings are Funnel Display and the
  handwritten notes are Literata too (`var(--font-hand)`, owner,
  14 Dec 2026; Playwrite Cuba is retired and no longer loaded), always at
  `--fs-hand` (the hero's note under the buttons too: owner, 4 Dec 2026,
  one line on a laptop); every quote
  (quote bands, testimonials, Work pull lines, any `blockquote`) is
  Literata (`--font-quote`, `.font-quote`, `QUOTE_FACE`, roman 400 to
  600 only); saved text and brand settings that still name Bricolage
  Grotesque, Architects Daughter or Playwrite CU are read as the
  current faces (`lib/typefaces.ts`). Never set a face inline in a
  component: use `var(--font-hand)` or `var(--font-quote)`.
- Phones (owner, 14 Dec 2026): `viewport-fit=cover`; `.page-mesh-layer`
  has no background colour of its own (Safari 26 copies a fixed edge
  element's colour into its bars) and is 100lvh tall; public pages put
  the mesh lilac `#EADFEC` on the body so Safari's status-bar and
  toolbar strips match the page (Safari never shows moving content
  there at the top of a page). The WINDOW scrolls on every public page:
  `.snap-container` is only a wrapper (no height, no overflow), because
  an inner scroll box kept the page from passing under Safari's bars.
  Never give a page its own scroll box again.
- Long reference text goes in the text block's fold, never a second
  row: `fold_label`, `folded_body` and `body_after` render a closed
  `<details>` (`.text-fold`) on the live page; the prerendered noscript
  HTML carries the folded text flat, so search and AI still read it. The Pay Transparency country list and the
  About story (paragraphs 3 to 5) use it; the About words are Robert's own
  and every one is kept.
- A page with no hero is a document page (Privacy): `CmsPage` lifts the
  first text block's small heading, title and date line above one glass
  card (`site/documentHeader.ts`, render-time only) and prints the body
  inside it on an 820px column.
- Free guides (owner, 5 Dec 2026): one how-to guide per Work piece,
  stored as CMS pages with slug `guides/<slug>` and served at
  `/guides/<slug>/` (`cmsPagePath`, `ROOT_SECTIONS`); the hub is the
  `guides` page. Since 18 Dec 2026 the DATABASE is the only home of
  guide copy (owner: "It shouldn't be code"): edit guides in Admin,
  Guides; never add guide copy or a Work-to-guide map to the code again.
  `lib/guides/guides.ts` only lays out a new guide's empty rows. A guide
  belongs to a Work piece when its hero's `work_slug` names it (picked in
  the form): the Work page finds it with `services/guideForWork.ts`
  (published guides only), shows a "Free guide" card and closes on the
  guide's booking question; the prerender pairs them the same way. The
  card line under a guide's title is the hero's `card`. Guides are never
  blog posts.
- Blog & guides (owner, 6 Dec 2026): the "Blog & guides" menu link opens
  a landing page (CMS page `blog-and-guides`, /p/blog-and-guides/) that
  explains both, with Blog and Free guides under it. All three open with
  the plain index header (`site/IndexHeader.tsx`: label, ONE plain title,
  lede, left-aligned, no accent line, no button; owner: "Align to the
  left, simple to see"). /blog/ reads its words from `blog_page`
  (`site/blog/blogHero.ts`); a CMS page gets it when its first row is a
  hero with `look: "index"` (`site/indexHeaderRow.ts`, render-time only).
  Brand lines go at the start of the lede and the brand name in the
  search description, never as a second title line. The toolbar and
  shelves sit in the same `row-container` as the header. Shelves never
  show a scrollbar; the arrows and the peeking card signal more.
  With no topic picked, /blog/ opens on a sliding band of the three newest
  posts (owner, 6 Dec 2026), the same `site/featured/FeaturedBand.tsx` that
  draws the /work "top three"; each page only draws its slides' insides.
  The guides library does the same with the three newest guides
  (`newestGuides`: created_at, newest first; ties A to Z).
- A navbar link may carry `items` (label + href): it then opens a small
  menu like Services ("Blog & guides": Blog, Free guides). Edit it in
  Admin, Navigation ("Menu under this link").
- A LIVE blog post's words can be scheduled (owner, 5 Dec 2026): the
  editor's "Schedule this update" stores title, summary, article, search
  fields and AI summary in `blog_post_updates` instead of saving them;
  pg_cron runs `apply_due_blog_post_updates()` hourly (at :05), which copies
  them onto the post so the triggers move `updated_at` (dateModified) on
  that day. `publish_at` stays for NEW posts only. The same run sets
  `revised_at`, the date of a real update: the post page then prints
  "Published <date> · Updated <date>", and dateModified and the sitemap
  lastmod follow `revised_at || published_at`, never `updated_at` (a cover
  or search-field save stamps that; owner, 6 Dec 2026). Readers see the change at
  once; the prerendered copy follows at the next site build.
