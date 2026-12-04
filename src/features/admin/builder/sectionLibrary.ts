/**
 * Section library — pre-designed rows so nobody starts from an empty
 * one. Each section is a v3 row built from a widget's registry
 * defaults plus real copy and a Look (see editors/rowLooks.ts). They
 * live in code, not in the snippets table, so they version with the
 * product and never depend on a database write; an editor's own saved
 * rows still appear under "My snippets".
 *
 * After the redesign rows float on the page mesh, so no section sets a
 * background slab: cards are glass, the founder block is the portrait
 * layout and the call to action is the dark "room" band.
 *
 * Inserting one goes through the same path as a snippet
 * (`insertPrebuiltRow`), which clones every id, so a section can be
 * dropped twice on one page without collisions.
 */
import type { PageRowV3, PageWidget, RowLayout } from "@/types/rows";
import { buildEmptyV3Row, generateRowId } from "@/lib/constants/rowDefaults";
import { getWidget } from "@/lib/WidgetRegistry";
import { OWNER_MAP_COPY, OWNER_MAP_LIST } from "@/features/widgets/world_map/ownerList";

export interface LibrarySection {
  key: string;
  name: string;
  /** Family label shown beside the name. */
  family: string;
  build: () => PageRowV3;
}

type RowExtras = { strip_title: string; bg_color?: string; layout?: Record<string, unknown> };

/** One-widget row: the widget's registry defaults merged with `data`. */
const rowWith = (type: string, data: Record<string, unknown>, extras: RowExtras): PageRowV3 => {
  const base = (getWidget(type)?.defaultData ?? {}) as Record<string, unknown>;
  const row = buildEmptyV3Row(1);
  const widget: PageWidget = { id: generateRowId(), type: type as PageWidget["type"], data: { ...base, ...data } };
  const cell = row.columns[0]?.cells?.[0];
  if (cell) cell.widgets = [widget];
  row.strip_title = extras.strip_title;
  if (extras.bg_color !== undefined) row.bg_color = extras.bg_color;
  row.layout = { ...row.layout, ...(extras.layout || {}) } as RowLayout;
  return row;
};

const p = (s: string) => `<p>${s}</p>`;

export const SECTION_LIBRARY: LibrarySection[] = [
  {
    key: "hero-statement", name: "Hero, statement", family: "Text",
    build: () => rowWith("hero", {
      eyebrow: "What we do",
      title_lines: ["Say the thing", "everyone is thinking."],
      body: "One sentence on who this is for and what changes when they work with you.",
      cta_label: "Book a free call", cta_url: "#contact",
    }, { strip_title: "Hero" }),
  },
  {
    key: "intro", name: "Intro paragraph", family: "Text",
    build: () => rowWith("text", {
      eyebrow: "Why this matters",
      title_lines: ["Every organisation has a story it tells itself."],
      body: p("Two or three sentences that set up the page. Keep it about the reader, not about you."),
    }, { strip_title: "Intro" }),
  },
  {
    key: "feature-trio", name: "Feature trio", family: "Cards",
    build: () => rowWith("boxed", {
      eyebrow: "What you get",
      title_lines: ["Three things, plainly."],
      cards: [
        { title: "The problem", body: p("Name the pain in one sentence."), variant: "glass" },
        { title: "Who this is for", body: p("The person, the size of team, the moment."), variant: "glass" },
        { title: "What changes", body: p("The result, with a number if you have one."), variant: "glass" },
      ],
    }, { strip_title: "Feature trio" }),
  },
  {
    key: "from-the-blog", name: "From the blog", family: "Cards",
    build: () => rowWith("from_the_blog", { eyebrow: "Latest thinking", title: "From the blog" }, { strip_title: "From the blog" }),
  },
  {
    key: "work-teaser", name: "Work teaser", family: "Cards",
    build: () => rowWith("work_teaser", { eyebrow: "Work", title: "Selected work" }, { strip_title: "Work teaser" }),
  },
  {
    key: "work-showcase", name: "Work showcase", family: "Cards",
    build: () => rowWith("work_showcase", { title: "Selected work" }, { strip_title: "Selected work" }),
  },
  {
    key: "vows", name: "Vows", family: "Cards",
    build: () => rowWith("boxed", {
      eyebrow: "Our vows",
      title_lines: ["Before we shake hands,", "here is what we vow."],
      marker_style: "roman",
      cards: [
        { title: "First vow", body: p("What you promise, in plain words."), variant: "glass" },
        { title: "Second vow", body: p("What you promise, in plain words."), variant: "glass" },
        { title: "Third vow", body: p("What you promise, in plain words."), variant: "glass" },
      ],
      note: "A handwritten closing line.",
      note_handwritten: true,
    }, { strip_title: "Vows" }),
  },
  {
    key: "world-map", name: "World map", family: "Numbers",
    build: () => rowWith("world_map", {
      ...OWNER_MAP_COPY,
      title_lines: [...OWNER_MAP_COPY.title_lines],
      // The owner's list of 12 Oct 2026; edit freely in the block.
      worked: [...OWNER_MAP_LIST.worked],
      hr: [...OWNER_MAP_LIST.hr],
      main: [...OWNER_MAP_LIST.main],
    }, { strip_title: "World map" }),
  },
  {
    key: "proof-strip", name: "Proof strip", family: "Numbers",
    build: () => rowWith("proof_band", {
      eyebrow: "Proof, not promises",
      title_lines: ["Numbers instead of adjectives."],
      items: [
        { value: "36", label: "countries" },
        { value: "500", label: "people supported" },
        { value: "3", label: "redundancy rounds" },
      ],
    }, { strip_title: "Proof strip" }),
  },
  {
    key: "how-it-works", name: "How it works", family: "Steps",
    build: () => rowWith("process_steps", {
      eyebrow: "How we work",
      title_lines: ["Listen. Name it. Fix it."],
      steps: [
        { title: "Listen", description: p("A week of conversations before any advice.") },
        { title: "Name it", description: p("The problem in one page, agreed with you.") },
        { title: "Fix it", description: p("A plan with dates, and hands on the work.") },
      ],
    }, { strip_title: "How it works" }),
  },
  {
    key: "picture-text", name: "Picture beside text", family: "Media + Text",
    build: () => rowWith("image_text", {
      eyebrow: "What we do",
      title_lines: ["Clarity & order."],
      description: p("Every organisation is convinced its problem is unique. It may be. But it is more likely that it is something someone else has been through."),
      image_position: "right",
    }, { strip_title: "Picture beside text" }),
  },
  {
    key: "founder", name: "Founder profile", family: "Media + Text",
    build: () => rowWith("profile", {
      eyebrow: "Who you'll work with",
      title_lines: ["This is who I am"],
      name: "Your name", role: "Founder",
      layout_style: "portrait",
      body: p("Two short paragraphs. Where you've been, what you've seen, why you do this."),
    }, { strip_title: "Founder profile" }),
  },
  {
    key: "testimonials", name: "What clients say", family: "Cards",
    build: () => rowWith("testimonial", {
      items: [
        { quote: "They named the problem in a week. We'd been circling it for a year.", name: "A client", role: "COO" },
        { quote: "The first plan we've actually followed.", name: "Another client", role: "Head of People" },
      ],
    }, { strip_title: "Testimonials" }),
  },
  {
    key: "faq", name: "Questions people ask", family: "Questions",
    build: () => rowWith("faq", {
      eyebrow: "FAQ",
      title_lines: ["Questions people ask before they call."],
      items: [
        { question: "What do you actually do?", answer: p("Answer in two sentences.") },
        { question: "Do you work outside the UK?", answer: p("Yes. Say where.") },
        { question: "How fast can we start?", answer: p("Give a real number of weeks.") },
      ],
    }, { strip_title: "FAQ" }),
  },
  {
    key: "quote", name: "One quote", family: "Banner",
    build: () => rowWith("quote_band", {
      quote: p("The sentence you'd put on a wall."),
      name: "Who said it", role: "Their role",
    }, { strip_title: "Quote" }),
  },
  {
    key: "cta", name: "Call to action", family: "Banner",
    build: () => rowWith("cta_band", {
      eyebrow: "What to do about it",
      title_lines: ["Not sure where to start?", "Lift the lid."],
      button_text: "Book a free call", button_url: "/#contact",
      band_style: "room",
    }, { strip_title: "Call to action" }),
  },
  {
    // The site sends no visitor email: contact is the booking calendar.
    key: "contact", name: "Book a call", family: "Form",
    build: () => rowWith("contact", {
      title_lines: ["Tell us what's haunting you."],
      body: p("Pick a time that suits you. Thirty minutes, no preparation needed."),
    }, { strip_title: "Contact" }),
  },
];
