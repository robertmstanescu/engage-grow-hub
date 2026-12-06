/**
 * One free guide per Work piece (owner, 5 Dec 2026): the Work page is the
 * proof, the guide answers the how-to search around the same problem, and
 * the two link to each other.
 *
 * This small map is the ONE place that pairs a Work slug with its guide,
 * the guide's title and the "Struggling with …?" question that titles the
 * booking block on both pages. It ships in the public bundle (WorkCase
 * reads it), so it holds no guide copy: that lives in `entries.ts`, which
 * only the SQL builder and the tests import.
 *
 * Each guide is a CMS page with the slug `guides/<guide>`, served at
 * `/guides/<guide>/` (see `lib/cmsPagePath.ts`). Its hero carries
 * `work_slug`, so the prerender can link the Work page to it from the
 * database alone.
 */
export interface WorkGuideLink {
  /** The guide's slug inside the `guides/` section (no prefix, no slashes). */
  guide: string;
  /** The guide's page title, used for links and cards. */
  title: string;
  /** The booking block's first title line, on the Work page and the guide. */
  struggle: string;
  /** The line under the title on a guide card (owner, 6 Dec 2026: the
   *  struggle question alone gave no reason to click). What the guide
   *  helped achieve or lets you do, then what is inside to copy. */
  card: string;
}

/** The booking block's second title line (the site's own CTA line). */
export const STRUGGLE_ACCENT = "Lift the lid first.";

/** The booking block's body on Work and guide pages. */
export const STRUGGLE_BODY =
  "Book a free 30-minute call and bring this problem with you. You'll leave knowing what to fix first.";

export const WORK_GUIDES: Record<string, WorkGuideLink> = {
  "town-halls": {
    guide: "how-to-run-a-town-hall",
    title: "How to run a town hall people turn up for",
    struggle: "Struggling to get people to your town halls?",
    card: "The routine that kept about 60% of people at live town halls across three time zones. Six steps and a run sheet to copy.",
  },
  "internal-newsroom": {
    guide: "internal-news-people-read",
    title: "How to run internal news people read",
    struggle: "Struggling to get people to read company news?",
    card: "How one story a week grew company news to 300,000 reads a year. Six steps and a story list to copy.",
  },
  "intranet-rebuild": {
    guide: "intranet-migration-plan",
    title: "How to plan an intranet migration",
    struggle: "Struggling to find anything on your intranet?",
    card: "Plan an intranet move from the first page audit to launch day. Six steps and an audit sheet to copy.",
  },
  "recognition-campaign": {
    guide: "company-anniversary-ideas-for-employees",
    title: "How to celebrate a company anniversary with your people",
    struggle: "Struggling to make a milestone about your people?",
    card: "Plan a company anniversary that names your people, office by office. Six steps and a planning checklist to copy.",
  },
  "policy-explainers": {
    guide: "policy-explainer-video-script",
    title: "How to write a two-minute policy explainer video",
    struggle: "Struggling to get people to read your policies?",
    card: "Turn a policy people skip into a two-minute video they watch to the end. Five steps and a script template to copy.",
  },
  "hard-announcement-kit": {
    guide: "how-to-write-a-message-house",
    title: "How to write a message house for hard news",
    struggle: "Struggling to plan a hard announcement?",
    card: "Plan a hard announcement hour by hour, so people hear it from their own manager first. Five steps and a one-page message house.",
  },
  "sample-autopsy": {
    guide: "internal-communications-audit-checklist",
    title: "How to audit your internal communications in a week",
    struggle: "Struggling to see where your messages get lost?",
    card: "Find where trust drains out of your internal comms, in about a week. Five steps and a channel audit sheet to copy.",
  },
  "onboarding-buddy-programme": {
    guide: "how-to-set-up-a-buddy-programme",
    title: "How to set up a buddy programme for new hires",
    struggle: "Struggling to give every new hire a good first month?",
    card: "The buddy programme that around 300 new hires went through, set up to run itself. Six steps and a first-month checklist.",
  },
  "enps-programme": {
    guide: "how-to-run-an-enps-survey",
    title: "How to run an eNPS survey people keep answering",
    struggle: "Struggling to get people to answer your engagement survey?",
    card: "The approach that kept eNPS answers above 70% in every 2025 cycle, in 36 countries. Six steps and a readout outline to copy.",
  },
  "recognition-platform": {
    guide: "peer-recognition-with-the-tools-you-have",
    title: "How to start peer recognition with the tools you have",
    struggle: "Struggling to make thanks last until review season?",
    card: "Build a kudos tool in the workspace you already use, with each thanks tied to a value. Five steps and a form to copy.",
  },
  "work-for-the-world": {
    guide: "how-to-write-a-careers-page",
    title: "How to write a careers page that says what the work is for",
    struggle: "Struggling to attract people who care about the work?",
    card: "Write a careers page that shows why the work matters, with real people in it. Five steps and a page outline to copy.",
  },
  "self-service-tier": {
    guide: "hr-self-service-for-routine-questions",
    title: "How to set up HR self-service for routine questions",
    struggle: "Struggling with the same employee questions every week?",
    card: "Set up the Tier 0 that answered HR, IT and legal questions across 36 countries. Five steps and an answer page template.",
  },
  "mandatory-training": {
    guide: "mandatory-training-across-countries",
    title: "How to run mandatory training across countries",
    struggle: "Struggling to keep compliance training on track?",
    card: "Run yearly compliance training across many countries and track who passed. Five steps and a yearly plan to copy.",
  },
  "org-chart-automation": {
    guide: "keep-your-org-chart-up-to-date",
    title: "How to keep your org chart up to date automatically",
    struggle: "Struggling with an org chart that's always out of date?",
    card: "Make your org chart update itself when someone joins, leaves or changes manager. Four steps and a test checklist.",
  },
  "sample-hibob-workflow": {
    guide: "get-promotions-paid-on-time",
    title: "How to get promotions paid on time",
    struggle: "Struggling with pay rises that land months late?",
    card: "Get every promotion from request to payroll on time, with the right start date. Six steps and a workflow to copy.",
  },
  "sample-vigil": {
    guide: "support-the-team-after-a-restructure",
    title: "How to support the team that stays after a restructure",
    struggle: "Struggling to steady a team after a restructure?",
    card: "Plan the first days after a restructure, for the people affected and the team that stays. Five steps and a first-week plan.",
  },
  "manager-conversation-guide": {
    guide: "stay-interview-questions",
    title: "Stay interviews: what to ask before good people leave",
    struggle: "Struggling to keep good people?",
    card: "Ask good people what keeps them, while they still want to stay. Five steps and a stay interview note to copy.",
  },
  "pay-readiness-check": {
    guide: "pay-ranges-in-job-ads",
    title: "How to put pay ranges in job ads",
    struggle: "Struggling to get ready for pay transparency?",
    card: "Get your job ads ready for the EU rules on pay ranges and pay history. Six steps and a job ad checklist to copy.",
  },
  "pay-range-explainer": {
    guide: "how-managers-answer-pay-questions",
    title: "How managers can answer \"why am I paid this?\"",
    struggle: "Struggling to explain pay to your people?",
    card: "Get managers ready for the pay questions the EU directive lets people ask. Five steps and five answers managers can use.",
  },
  "first-90-days": {
    guide: "one-to-one-meeting-template",
    title: "A one-to-one meeting template for new managers",
    struggle: "Struggling to help new managers find their feet?",
    card: "Your first one-to-ones as a new manager, with five questions to ask everyone. Five steps and templates to copy.",
  },
  "support-onboarding-curriculum": {
    guide: "train-new-customer-support-agents",
    title: "How to train new customer support agents in two weeks",
    struggle: "Struggling to get new support agents up to speed?",
    card: "Teach new support agents the two skills they need in their first two weeks. Five steps and a curriculum outline.",
  },
  "manager-training-compensation-changes": {
    guide: "explain-a-compensation-change",
    title: "How to explain a compensation change to your team",
    struggle: "Struggling to explain a pay or bonus change?",
    card: "How over 250 managers in 36 countries got ready to explain one pay change. Six steps and a playbook outline to copy.",
  },
  "inclusion-training-leaders-and-employees": {
    guide: "inclusion-training-for-leaders-and-employees",
    title: "How to set up inclusion training for leaders and employees",
    struggle: "Struggling to make inclusion training land?",
    card: "Inclusion training in two tracks that kept completion above 90% every year. Six steps and a module plan to copy.",
  },
};

/** The guide's CMS slug (`guides/<guide>`). */
export const guideSlug = (g: WorkGuideLink) => `guides/${g.guide}`;
/** The guide's public path (`/guides/<guide>/`). */
export const guidePath = (g: WorkGuideLink) => `/guides/${g.guide}/`;

/**
 * The booking block that closes a Work page and its guide: the site's
 * Contact row (calendar and button), titled with the problem the page is
 * about. `strip_title: "Contact"` gives it the `#contact` anchor, so the
 * menu's Contact link and every "#contact" button land on it.
 */
export const struggleContactRow = (id: string, struggle: string) => ({
  id,
  type: "contact",
  strip_title: "Contact",
  bg_color: "",
  layout: { spaceTop: "full", spaceBottom: "full", alignment: "left" },
  content: {
    title_lines: [`<p>${escapeText(struggle)}</p>`, `<p><span class="mc-accent">${escapeText(STRUGGLE_ACCENT)}</span></p>`],
    body: `<p>${escapeText(STRUGGLE_BODY)}</p>`,
    stamp: "Lid off",
    booking_button_text: "Book a free call",
    show_calendar: true,
  },
});

function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
