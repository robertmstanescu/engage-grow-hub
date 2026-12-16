/**
 * The free guides, one per Work piece (owner, 5 Dec 2026).
 *
 * Voice: The Magic Coffin's, in Robert's plain words (my-writing-style,
 * the-magic-coffin-voice). British spelling, no Oxford comma, no em
 * dashes, 0 to 9 as words. Guides are selling copy too, so they carry no
 * negation words outside an FAQ question in the reader's own voice
 * (`guides.test.ts` checks).
 *
 * Every number comes from the Work entry it points to; anything general
 * is written as advice, never as a claim about clients. Pay transparency
 * guides stay general and name the Directive (EU) 2023/970, checked on
 * 5 Dec 2026.
 *
 * Each guide answers a how-to search, while its Work page stays the case
 * study, so the two never compete for one search.
 */
import type { GuideEntry } from "./guides";

const BY = "A free guide by Robert Stănescu of The Magic Coffin";

export const GUIDES: GuideEntry[] = [
  /* ── Internal Communications ───────────────────────────────────── */
  {
    work: "town-halls",
    pillar: "ic",
    metaTitle: "How to Run a Town Hall People Turn Up For",
    metaDescription:
      "A step-by-step guide to monthly town halls across time zones: a fixed slot, one story, written questions and an attendance count that shows what works.",
    answer: `${BY} on running a monthly town hall for a company or a business line across time zones, with a run sheet to copy. For founders, heads of people and comms leads at companies of 10 to 2,000 people.`,
    accent: "Make it worth leaving Slack for.",
    intro:
      "Give the town hall a fixed monthly slot, run it once for each time zone, build one story from your leaders' updates, take questions in writing and count who turns up. That rhythm held live attendance around 60% for a business line at South Pole spread over three time zones.",
    when: {
      title: "When news reaches people late",
      paras: [
        "Use this when people hear about decisions second-hand, when your all-hands happens whenever someone finds an hour, or when one region always gets the recording instead of the room.",
        "It suits a company of up to a few hundred people, or one business line inside a bigger company. Above that size, run it per business line and keep a quarterly session for everyone.",
      ],
    },
    steps: {
      title: "Six steps to a town hall people plan around",
      items: [
        { title: "Fix the slot", text: "Pick one day and time each month and keep it. Leaders can plan their updates and teams can plan their diaries around it." },
        { title: "Follow the sun", text: "Run the same session once for each region, in working hours. Three short runs reach more people than one session at midnight for half the company." },
        { title: "Collect updates a week ahead", text: "Ask each leader for their update by a set date. Shape the updates into one story with one deck, and give each speaker a time limit." },
        { title: "Lead with the numbers", text: "Open on how the business is doing, then move to what it plans next. People listen to the plans once they trust the picture." },
        { title: "Take questions in writing", text: "Open a form a few days before and keep it open during the session. Quieter people get a way in, and leaders get the hard questions in writing." },
        { title: "Count who came", text: "Measure live attendees against headcount for each region, every month. A falling number shows you which region or topic to fix next." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "One office, one time zone", text: "Run it once, and keep the fixed slot and the written questions. The regular slot is what keeps people coming." },
        { title: "A fully remote team", text: "Record it for people on leave and post a short written summary in your main channel the same day." },
        { title: "A hard month", text: "Keep the slot. Say what you can share, when the rest follows and where people can ask in the meantime. For the announcement itself, plan it like our [hard announcement kit](/work/hard-announcement-kit/)." },
        { title: "A business line inside a bigger company", text: "Run your own monthly session and point people to the quarterly company-wide one for the big picture." },
      ],
    },
    template: {
      title: "A one-hour town hall run sheet",
      intro: "Copy this into your calendar invite and adjust the times to your company.",
      fold: "Show the run sheet",
      lines: [
        "Seven days before: ask each leader for a three-line update.",
        "Five days before: open the question form and share the link.",
        "Two days before: build one deck and send speakers their time slots.",
        "0 to 5 minutes: welcome and today's agenda.",
        "5 to 15 minutes: how the business is doing, with the numbers.",
        "15 to 35 minutes: updates from leaders, five minutes each.",
        "35 to 55 minutes: questions from the form, then live ones.",
        "55 to 60 minutes: what happens next and where the recording will be.",
        "The next day: count attendees against headcount for each region.",
      ],
    },
    proof: {
      title: "Monthly town halls across three time zones",
      paras: [
        "At South Pole, Robert took on the Certificates business line's town halls on top of his own role and ran them every month for APAC, EMEA and the Americas. Live attendance held around 60% of headcount per time zone. [Read the case study](/work/town-halls/).",
      ],
    },
    faq: [
      { q: "How long should a town hall be?", a: "An hour or less, with at least a third of it kept for questions. A shorter session works too, as long as the questions keep their slot." },
      { q: "Should town halls be recorded?", a: "Record it for people on leave or outside working hours, and keep a live run for each region so most people can ask their questions in person." },
      { q: "How often should you hold a town hall?", a: "Monthly suits a business line or a company of a few hundred people. The fixed slot matters more than the frequency, because people plan around it." },
    ],
  },

  {
    work: "internal-newsroom",
    pillar: "ic",
    metaTitle: "How to Run Internal News People Read",
    metaDescription:
      "A step-by-step guide to internal company news: one home, a weekly pace, a story list, the right format for each story and page views that show what to write next.",
    answer: `${BY} on running internal company news that people read, with a story list to copy. For founders, heads of people and comms leads at companies of 10 to 2,000 people.`,
    accent: "Give the news one home.",
    intro:
      "Publish about one story a week in one place, keep a running list of story ideas, pick the format each story needs and check the reads every month. At South Pole, a newsroom built this way passed 300,000 page views a year for a company of 800 to 1,300 people.",
    when: {
      title: "When company news lives in inboxes",
      paras: [
        "Use this when news travels by email, team chat and whoever was in the room, when smaller offices hear last, or when people learn more from the company's LinkedIn page than from inside.",
        "It works from about 50 people. In a smaller company, one weekly message in your main channel does the same job.",
      ],
    },
    steps: {
      title: "Six steps to internal news people read",
      items: [
        { title: "Pick one home", text: "Choose one place where all company news lives, such as your intranet or one channel. Every other channel links back to it." },
        { title: "Set a pace", text: "Publish about once a week. Four stories a month, around 50 a year, teaches people to check back." },
        { title: "Keep a story list", text: "Collect ideas from teams, leaders and your town halls in one list. Each month, pick the stories that affect the most people." },
        { title: "Choose the format", text: "Write an article, record a short audio piece or film a video. Choose by what the story needs and how people will take it in." },
        { title: "Publish by audience", text: "Send each story to the people it is for. Most intranets can target by office, team or country." },
        { title: "Check the reads", text: "Look at page views every month. See which stories people finish, and plan the next month around them." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "Post one short update a week in your main channel, from the founder or a team lead. Keep the story list." },
        { title: "Many countries", text: "Give local offices a regular slot, so people in smaller offices see their own stories too." },
        { title: "Busy leaders", text: "Interview them for 15 minutes and write the story yourself. Send it back to them for a quick check." },
        { title: "A new intranet", text: "Plan the news as part of the move. Our guide to an [intranet migration](/guides/intranet-migration-plan/) shows the order." },
      ],
    },
    template: {
      title: "A story list to copy",
      intro: "Keep one row per idea in a shared sheet, with these columns.",
      fold: "Show the columns",
      lines: [
        "Story idea, in one sentence.",
        "Who it affects: everyone, a team, an office or a country.",
        "Who told you about it, and who can speak to it.",
        "Format: article, audio or video.",
        "Publish date, and the person who signs it off.",
        "Page views after one month.",
        "Next step: a follow-up story, a town hall slot or close it.",
      ],
    },
    proof: {
      title: "50 stories a year, read 300,000 times",
      paras: [
        "At South Pole, Robert ran an internal newsroom on the LumApps intranet for people in 36 countries: about four stories a month, as articles, audio and video. It passed 300,000 page views a year. [Read the case study](/work/internal-newsroom/).",
      ],
    },
    faq: [
      { q: "How often should internal news go out?", a: "About once a week. A steady pace teaches people to check back, and four stories a month is enough for most companies." },
      { q: "Which format works best for internal news?", a: "Pick it per story. A process change suits an article, a leader's view suits audio and a team's work suits a short video." },
      { q: "How do you know if people read internal news?", a: "Check page views every month, and ask in your engagement survey where people get their company news." },
    ],
  },
  {
    work: "intranet-rebuild",
    pillar: "ic",
    metaTitle: "How to Plan an Intranet Migration",
    metaDescription:
      "A step-by-step guide to moving your intranet: audit what exists, draw the structure, build landing pages by audience, migrate, train people and launch it well.",
    answer: `${BY} on planning an intranet migration, from the content audit to the launch campaign, with an audit sheet to copy. For heads of people, comms leads and IT leads at companies of 10 to 2,000 people.`,
    accent: "Build the structure before you move a page.",
    intro:
      "Audit every page first, draw the structure around how people look for things, build a landing page for each audience, move the content with its owners, then train people and run a launch campaign. Robert helped rebuild South Pole's intranet on LumApps in this order.",
    when: {
      title: "When people search, give up and ask a colleague",
      paras: [
        "Use this when your intranet grew page by page, when the same few people answer the same questions every week, or when you are moving to a new platform.",
        "Start the audit well before the new platform goes live. The structure takes longer than the move itself.",
      ],
    },
    steps: {
      title: "Six steps to an intranet people can use",
      items: [
        { title: "Audit what exists", text: "List every page with its owner and its traffic. Mark each one to move, merge or retire." },
        { title: "Draw the structure", text: "Group the content by how people look for it, such as my pay or my team. Give each topic one clear home in the menu." },
        { title: "Build landing pages", text: "Make one front page for each audience, such as new joiners, managers or one country. People see what applies to them first." },
        { title: "Move the content", text: "Migrate page by page with each section's owner. Rewrite as you go and retire pages with little traffic." },
        { title: "Connect your people data", text: "Feed the org chart from your HR system, so it stays current. At South Pole it ran from HiBob through Google. [How that chain works](/work/org-chart-automation/)." },
        { title: "Train and launch", text: "Show people the new structure in short sessions and run a launch campaign. Point every old link and channel to the new home." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 100 people", text: "A shared drive with clear folders and one index page can do the job. The audit and the structure still come first." },
        { title: "Same platform, new structure", text: "Skip the move and use the audit and structure steps to tidy what you have." },
        { title: "Many countries", text: "Add one landing page per country for local policies, and keep company-wide pages in one place." },
        { title: "Company news on top", text: "Decide where news lives from day one. Our guide to [internal news people read](/guides/internal-news-people-read/) covers the rhythm." },
      ],
    },
    template: {
      title: "An intranet audit sheet",
      intro: "One row per page. Fill it in with each section's owner.",
      fold: "Show the columns",
      lines: [
        "Page title and link.",
        "Owner: the person who keeps it current.",
        "Views in the last six months.",
        "Audience: everyone, managers, a team or a country.",
        "Decision: move, merge or retire.",
        "New home in the structure.",
        "Date moved, and checked by the owner.",
      ],
    },
    proof: {
      title: "A full intranet move on LumApps",
      paras: [
        "At South Pole, a company of 800 to 1,300 people in 36 countries, Robert worked on the migration, the structure, the navigation, landing pages and audience segments, trained people and ran the adoption campaign. [Read the case study](/work/intranet-rebuild/).",
      ],
    },
    faq: [
      { q: "How long does an intranet migration take?", a: "It depends on the number of pages and owners. Give the audit and the structure the most time, because they take longer than moving the pages." },
      { q: "Who should own the intranet?", a: "One team owns the structure, usually comms or people. Each section has its own owner who keeps its pages current." },
      { q: "What should you do with old intranet pages?", a: "Move the pages people use, merge the ones that repeat each other and retire the rest, with a redirect where you can." },
    ],
  },
  {
    work: "recognition-campaign",
    pillar: "ic",
    metaTitle: "Company Anniversary Ideas for Employees",
    metaDescription:
      "A step-by-step guide to a company anniversary that puts employees first: award categories, posts that name people, a party in every office and the CEO live.",
    answer: `${BY} on planning a company anniversary around your employees, with a planning checklist to copy. For founders, heads of people and comms leads at companies of 10 to 2,000 people.`,
    accent: "Make the birthday about the people who built it.",
    intro:
      "Choose award categories, name real employees in posts on the company page, split the budget so every office celebrates, and bring the CEO in live to each office. For South Pole's 18th anniversary, Robert ran three LinkedIn recognition campaigns and celebrations across several offices.",
    when: {
      title: "When a milestone is coming up",
      paras: [
        "Use this for a company anniversary, a funding round or a big project milestone, when you want staff to see themselves in the story.",
        "Start about two months ahead. Posts need consent from the people in them, and offices need time to plan.",
      ],
    },
    steps: {
      title: "Six steps to an anniversary about your people",
      items: [
        { title: "Pick the categories", text: "Choose three to five award categories that match your values. Ask teams to nominate colleagues." },
        { title: "Ask for consent", text: "Check that each person is happy to appear by name and face before you design anything." },
        { title: "Design the posts", text: "Make one carousel or post per campaign, with each person's name, role and what they did. Keep the words short." },
        { title: "Publish on the company page", text: "Post on your company's LinkedIn page and ask leaders to share. People share posts about themselves and their colleagues." },
        { title: "Celebrate in every office", text: "Split the budget across offices and work with a local contact in each. Personalised merchandise gives people something to keep." },
        { title: "Bring in the CEO", text: "Book short calls across time zones so the CEO joins each office live. Give out the awards on the day." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "A fully remote team", text: "Send a small gift to each home and hold one video call per time zone, with the awards." },
        { title: "Under 30 people", text: "One post that names everyone and one shared meal can be enough. The naming matters most." },
        { title: "A tight budget", text: "Spend on the recognition first. A named post and a short note from the CEO cost little and mean a lot." },
        { title: "After the party", text: "Keep the habit going with everyday thanks, like the [kudos tool Robert built later](/work/recognition-platform/)." },
      ],
    },
    template: {
      title: "An anniversary planning checklist",
      intro: "Start eight weeks before the date.",
      fold: "Show the checklist",
      lines: [
        "Eight weeks before: pick award categories and open nominations.",
        "Six weeks before: choose the people and ask each one for consent.",
        "Five weeks before: set the budget per office and name a local contact.",
        "Four weeks before: design the posts and order merchandise.",
        "Two weeks before: book the CEO's calls across time zones.",
        "On the day: publish the first post, celebrate in each office and give out the awards.",
        "The week after: publish the other posts and thank the office contacts.",
      ],
    },
    proof: {
      title: "An 18th birthday led by the people",
      paras: [
        "For South Pole's 18th anniversary, Robert conceived three employee recognition campaigns on the company's LinkedIn page, designed the carousel graphics and ran celebrations across several offices, with the CEO joining live. [See the campaign](/work/recognition-campaign/).",
      ],
    },
    faq: [
      { q: "How do you celebrate a company anniversary with employees?", a: "Put named employees at the front: awards, posts that tell their story and a celebration in each office." },
      { q: "Should we post about employees on the company LinkedIn page?", a: "Yes, with each person's consent first. People share posts about themselves, which carries the story further." },
      { q: "How do you include remote staff in an anniversary?", a: "Send gifts to their homes and hold one call per time zone, with the CEO joining live." },
    ],
  },
  {
    work: "policy-explainers",
    pillar: "ic",
    metaTitle: "How to Write a Policy Explainer Video",
    metaDescription:
      "A step-by-step guide to policy explainer videos: find the three things people need, write a two-minute script in plain words, get sign-off, then film and share.",
    answer: `${BY} on turning a company policy into a two-minute explainer video, with a script template to copy. For heads of people, HR teams and comms leads at companies of 10 to 2,000 people.`,
    accent: "Two minutes beats twelve pages.",
    intro:
      "Pull three things out of the policy: what it is, how to use it and where to ask. Write a two-minute script around them, get the policy owner's sign-off, then film and edit. At South Pole, video became the standard way to explain a policy after Robert's series.",
    when: {
      title: "When people skip the policy and ask HR",
      paras: [
        "Use this when a new policy launches, when the same questions reach HR every week, or when a policy runs to several pages that few people finish.",
        "It suits policies people use: leave, expenses, hybrid work, volunteering and benefits. For legal policies, keep the full text and add the video as a short guide.",
      ],
    },
    steps: {
      title: "Five steps to a policy video people finish",
      items: [
        { title: "Find the three things", text: "Read the policy for what it is, how to use it and where to ask. The rest stays in the written policy." },
        { title: "Open on the benefit", text: "Start with what the person gets, in one line. For example: you get two extra days off a year." },
        { title: "Write short lines", text: "One idea per sentence, plain words, the reader's question first. Two minutes is about 250 to 300 spoken words." },
        { title: "Get sign-off", text: "Send the script to the policy owner before you film. Changing a script is quicker than filming again." },
        { title: "Film, edit and share", text: "A phone and a quiet room are enough. Add captions, post the video next to the written policy and link it in your HR system." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Short on time", text: "Record your screen with a voice-over, or turn the script into five slides with captions." },
        { title: "Many languages", text: "Add captions in each working language. A short script makes translation quick." },
        { title: "A sensitive policy", text: "Use the video to show how to ask for help, and keep the details in the written policy. Name a person to contact." },
        { title: "A policy change", text: "Open with what changes and from when, then follow the same three parts." },
      ],
    },
    template: {
      title: "A two-minute script template",
      intro: "This uses a fictional policy, Recharge Days. Swap in your own.",
      fold: "Show the script",
      lines: [
        "0:00 Hook: You get two extra days off a year. Here's how to use them.",
        "0:15 What it is: two paid days, any time, booked like holiday.",
        "0:45 How to book: request them in the HR system and tell your manager a week ahead.",
        "1:30 Where to ask: questions go to the People team channel. The link is below.",
        "1:50 Close: repeat the one thing to remember.",
      ],
    },
    proof: {
      title: "Policies people watched to the end",
      paras: [
        "At South Pole, Robert scripted, produced and edited a series of policy explainers, including volunteering leave and time off. After the series, video became the company's standard format for policy news. [See the recreated sample](/work/policy-explainers/).",
      ],
    },
    faq: [
      { q: "How long should a policy explainer video be?", a: "Around two minutes: what it is, how to use it and where to ask." },
      { q: "Can a video replace the written policy?", a: "The written policy stays as the full record. The video sits next to it as the quick guide most people use." },
      { q: "Who should appear in a policy video?", a: "The policy owner or someone people know from HR. A familiar face tells people where to take their questions." },
    ],
  },
  {
    work: "hard-announcement-kit",
    pillar: "ic",
    metaTitle: "How to Write a Message House",
    metaDescription:
      "A step-by-step guide to a message house for hard announcements: one core message, three points with facts, a manager cascade, an FAQ and an hour-by-hour plan.",
    answer: `${BY} on writing a message house and a timing plan for a hard announcement, with a one-page template to copy. For founders, CEOs and heads of people at companies of 10 to 2,000 people.`,
    accent: "Decide who hears it first.",
    intro:
      "Write one core message, three supporting points and the facts behind each, on one page. Then brief managers the day before, tell the people affected first through their own manager and publish an FAQ the moment the all-hands ends.",
    when: {
      title: "When leaders have hard news to share",
      paras: [
        "Use this for news that changes people's jobs: a change to teams, an office move, a new reporting line or a big change to pay or benefits.",
        "Plan it before anyone speaks. The order people hear the news in shapes how much they trust the next update.",
      ],
    },
    steps: {
      title: "Five steps from message house to Monday",
      items: [
        { title: "Write the core message", text: "One or two sentences: what is happening, why and what it means for people. Every leader says this first." },
        { title: "Add three points", text: "Under the core message, write three supporting points. Under each point, list the facts that back it up." },
        { title: "Brief managers", text: "Give managers the message house, a short script and the likely questions the day before. Tell them who answers what." },
        { title: "Plan the hours", text: "Leadership agrees two days before and managers hear it the day before. The people affected hear it from their manager first, and everyone else an hour later." },
        { title: "Publish the FAQ", text: "Have answers to the first hour's questions ready. Put the FAQ live as the all-hands ends, and run a short pulse survey two weeks later." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "The founder can tell everyone in one call, after speaking to the people affected one by one. Keep the message house and the FAQ." },
        { title: "Several countries", text: "Check the local rules on consultation with your lawyer before you set the dates. Brief managers in each time zone." },
        { title: "Leaders disagree", text: "Settle the core message before any briefing. A message house works when every leader says the same thing." },
        { title: "Mostly an HR moment", text: "When the news is about one person or a small team, use [The Vigil](/work/sample-vigil/) for the 72 hours around it." },
      ],
    },
    template: {
      title: "A one-page message house",
      intro: "Fill in each line before anyone briefs a manager.",
      fold: "Show the template",
      lines: [
        "Core message: what is happening, why and what it means for people, in two sentences.",
        "Point 1, with two or three facts.",
        "Point 2, with two or three facts.",
        "Point 3, with two or three facts.",
        "Who is affected, and who tells them.",
        "What happens next, with dates.",
        "Where people can ask questions, and who answers.",
        "What we can share later, and when.",
      ],
    },
    proof: {
      title: "A hard announcement kit, hour by hour",
      paras: [
        "Our hard announcement kit plans this for a fictional 200-person scale-up: the message house, the manager cascade, the FAQ and a timing plan from two days before to a pulse check two weeks on. It is an illustrative example. [See the kit](/work/hard-announcement-kit/).",
      ],
    },
    faq: [
      { q: "What is a message house?", a: "A one-page plan with the core message at the top, three supporting points under it and the facts behind each point." },
      { q: "Who should hear a hard announcement first?", a: "Leadership two days before, managers the day before, then the people affected from their own manager, an hour before everyone else." },
      { q: "Should we send an email or hold a call?", a: "Both. A live call lets people ask questions, and an email with the FAQ gives them the facts to read again later." },
    ],
  },
  {
    work: "sample-autopsy",
    pillar: "ic",
    metaTitle: "Internal Communications Audit Checklist",
    metaDescription:
      "A step-by-step internal communications audit: interview people at every level, map every channel, rank the moments that drain trust and plan the next 90 days.",
    answer: `${BY} on running a quick internal communications audit yourself, with a channel audit sheet to copy. For founders, heads of people and comms leads at companies of 10 to 2,000 people.`,
    accent: "Find where the message gets lost.",
    intro:
      "Interview people across three to five levels, list every channel with its owner and purpose, rank the moments that drain trust by how many people they touch, then plan fixes for 30, 60 and 90 days. A small team can run a first version in a week.",
    when: {
      title: "When messages land flat",
      paras: [
        "Use this when people know less about the company than its LinkedIn page does, when two channels say different things, or when leaders repeat themselves and still go unheard.",
        "Run it once a year, or before you change your intranet, your all-hands or your leadership team.",
      ],
    },
    steps: {
      title: "Five steps to a one-week audit",
      items: [
        { title: "Interview across levels", text: "Talk to about 10 people, from new joiners to the leadership team. Ask where they heard the last big piece of news, and when." },
        { title: "List every channel", text: "Write down each channel, its owner, its purpose and how often it posts. Mark where two channels say different things." },
        { title: "Find the vampire moments", text: "Look for the moments that drain trust, such as news that reaches people second-hand. Rank them by how many people they touch." },
        { title: "Pick three fixes", text: "Choose the three moments that touch the most people. One quick fix each is enough for the first month." },
        { title: "Plan 30, 60 and 90 days", text: "Fix the quick things in month one, build the structure in month two and set the habits that keep it working by month three." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 30 people", text: "Swap the interviews for one team conversation with three questions. The channel list still helps." },
        { title: "A remote team", text: "Add a short survey: where do you get company news, how often, and what do you miss?" },
        { title: "After a hard moment", text: "Wait two to four weeks, then ask how people heard the news and what helped. Our [message house guide](/guides/how-to-write-a-message-house/) helps with the next one." },
        { title: "Short on time", text: "Book [The Autopsy](/services/internal-communications/): two to three weeks, from €1,350 + VAT, with a 15 to 25 page report." },
      ],
    },
    template: {
      title: "A channel audit sheet",
      intro: "One row per channel. Fill it in during the week.",
      fold: "Show the columns",
      lines: [
        "Channel: email, chat, intranet, town hall, newsletter or manager meeting.",
        "Owner: the person who decides what goes out.",
        "Purpose, in one sentence.",
        "How often it posts, and who reads it.",
        "Where it repeats or contradicts another channel.",
        "Decision: keep, merge or close.",
      ],
    },
    proof: {
      title: "A sample Autopsy",
      paras: [
        "The Autopsy is our internal communications audit: interviews across three to five levels, a channel audit, the top vampire moments and a 30/60/90 roadmap. The sample is an illustrative excerpt. [See the sample](/work/sample-autopsy/).",
      ],
    },
    faq: [
      { q: "How long does an internal communications audit take?", a: "A first version takes a week. A full audit with a report takes two to three weeks, around 15 to 20 hours of your team's time." },
      { q: "What is a vampire moment?", a: "A moment in the working week that drains trust or energy, such as news that reaches people second-hand." },
      { q: "Who should run the audit?", a: "Someone people will speak to openly. That can be a person outside the leadership team, or an outside adviser." },
    ],
  },

  {
    /* Standalone guide (owner, 16 Dec 2026): Robert's LinkedIn post of the
       same day, in his own words where the copy rules allow, plus
       FitzPatrick and Valskov (2014). No Work piece, so it points to the
       Internal Communications service page. */
    own: {
      guide: "year-end-email-to-staff",
      title: "How to write a year-end email to your staff",
      struggle: "Struggling to write your year-end email?",
      card: "Write a year-end email your people read to the end and act on in January. Five steps and an email shape to copy.",
      cover: "/guides/year-end-email-to-staff/cover.webp",
      coverAlt: "A founder reads over a colleague's shoulder as he types, beside a Christmas tree",
      ogImage: "/guides/year-end-email-to-staff/og.jpg",
    },
    pillar: "ic",
    metaTitle: "How to Write a Year-End Email to Staff",
    metaDescription:
      "Five things founders and CEOs put in a year-end email to staff: credit the crew, admit what went bad, say what changes in Q1, cut it in half and be you.",
    answer: `${BY} on writing a founder or CEO year-end email to staff that people read to the end and act on in January, with an email shape to copy. For founders, CEOs and heads of people at companies of 10 to 2,000 people.`,
    accent: "Make it worth opening.",
    intro:
      "Founder and CEO emails are about to pour in. When a year-end note only lists revenue highlights and vague thanks, people close it as fast as they opened it. So start from the best simple question in internal comms, \"What do we want people to do?\", and check you have these five things in.",
    when: {
      title: "When the holidays are a week away",
      paras: [
        "Use this before you (or whoever you ask to) write your year-end wishes.",
        "The question comes from Liam FitzPatrick and Klavs Valskov's 2014 manual, which most aspiring communicators have to study (I had to too). Answer it in one line before you write anything else, because every other line in the email has to serve it.",
      ],
    },
    steps: {
      title: "Five things to have in before you send it",
      items: [
        { title: "Credit the crew that went the extra mile", text: "A company has real people in real executing teams. Name two or three of the ones that made things a little bit better, and say what each one did. Check with their manager first." },
        { title: "Admit something that went bad", text: "Your employees know it went bad, so take off your rose-tinted glasses and say what went to SH*T! Use two sentences, one for what went wrong and one for what you changed. It reinforces trust, because it closes what FitzPatrick and Valskov call the \"say/do conflict\"." },
        { title: "Tell them what changes in Q1", text: "Lessons are part of life, which means a new iteration is 'bout to land. Name one shift in workload, tooling or priorities and the date it starts, so staff know what to focus on. If the details are still open, say when they will hear more." },
        { title: "Write it once, then cut it in half", text: "Copywriting 101 (wish I listened to that!). Short and sweet is always best, because short emails get read. Unless your email is a Substack, then it must be longer than that. Cut the wind-up, the adjectives and any sentence that repeats the one before it." },
        { title: "Be you", text: "Your staff heard you all year round in all-hands, AMA sessions and in the office (and if they missed you, what have you been up to?!). So write it the way you spoke to them, and sign it with your own name instead of \"the leadership team\". They're a part of it, but you're the captain steering the wheel, so be accountable!" },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "A small start-up", text: "Thank people by name and keep it to four short paragraphs. Everyone knows everyone, so a list of teams sounds like a phone book." },
        { title: "A hard year", text: "Open with what went bad and what you changed, then thank the crew who carried it. The thanks land better once the hard part is said." },
        { title: "Several countries", text: "Send it before the first office closes for the holidays, in plain words for people reading in their second language." },
        { title: "Bad news still to come", text: "Announce it on its own with a [message house](/guides/how-to-write-a-message-house/), and keep the year-end email for the year." },
      ],
    },
    template: {
      title: "The year-end email shape",
      intro: "Four short paragraphs and your name. Fill each line, then cut it in half.",
      fold: "Show the email shape",
      lines: [
        "A subject line that says what is inside, for example \"2026: what worked, what went bad and what changes in January\".",
        "Paragraph 1. One line on the year, then the crew that went the extra mile and what each of them did.",
        "Paragraph 2. What went bad, and what you changed.",
        "Paragraph 3. The one shift coming in Q1, when it starts and what it means for them.",
        "Paragraph 4. Your thanks and wishes, in your own words.",
        "Your first name, sent from your own address.",
        "Before you send, read it out loud and check it answers \"What do we want people to do?\"",
      ],
    },
    proof: {
      eyebrow: "Want a hand?",
      title: "Still staring at a blank doc?",
      paras: [
        "Gimme and Lulu a shout, or tell me which of these five you struggle with most! Our [Internal Communications](/services/internal-communications/) service helps founders and CEOs write the messages their people read to the end.",
      ],
    },
    faq: [
      { q: "How long should a CEO's year-end email be?", a: "Short enough to read on a phone in about a minute. Write it once, then cut it in half." },
      { q: "Should a year-end email mention what went wrong?", a: "Yes. Name one thing that went bad and what you changed. Your staff already know, and saying it reinforces trust." },
      { q: "Who should sign the year-end message?", a: "The founder or CEO, by name. You're the captain steering the wheel, so the email is yours to own." },
      { q: "When should I send a year-end email?", a: "In the last week before the holidays, before the first office closes, so everyone reads it at work." },
    ],
    checked: "2026-12-16",
  },

  /* ── Employee Experience ───────────────────────────────────────── */
  {
    work: "onboarding-buddy-programme",
    pillar: "ex",
    metaTitle: "How to Set Up a New-Hire Buddy Programme",
    metaDescription:
      "A step-by-step guide to a buddy programme that runs itself: who makes a good buddy, automatic matches in your HR system, weekly prompts and a checklist.",
    answer: `${BY} on setting up a new-hire buddy programme that runs on automatic matches and weekly prompts, with a buddy checklist to copy. For heads of people and founders at companies of 10 to 2,000 people.`,
    accent: "Every new joiner gets a buddy from day one.",
    intro:
      "Pick buddies from outside the new hire's team, match them automatically when the offer is signed, send both people a short prompt each week of the first month and give each part of onboarding one owner. Around 300 new hires at South Pole went through a programme built this way.",
    when: {
      title: "When a good welcome depends on someone remembering",
      paras: [
        "Use this when buddies are assigned by hand, when some new hires meet their buddy on day one and others hear about the programme in week three, or when every team runs its own version.",
        "It works from your first few hires a month. At 10 people a buddy can be anyone with six months in the company; at a few hundred, the automation in step four keeps it fair for everyone.",
      ],
    },
    steps: {
      title: "Six steps to a buddy programme that runs itself",
      items: [
        { title: "Write the job", text: "One page on what a buddy does: lunch or a call in week one, a weekly check-in through the first month and answers to the questions people feel silly asking their manager." },
        { title: "Choose buddies well", text: "Pick people from outside the new hire's own team, with at least six months in the company and the time to help. Ask managers to put names forward." },
        { title: "Give it a name", text: "A fresh name tells people the programme is new, even when the idea is old. Set a target for how many new hires meet their buddy in week one." },
        { title: "Automate the match", text: "Start the flow when the offer is signed. Your HR system can assign the buddy, tell both people and schedule the prompts. At South Pole this ran as a workflow in HiBob." },
        { title: "Send prompts both ways", text: "A short message each week of month one: what to cover, what to ask and who to point to. The buddy and the new hire follow the same plan." },
        { title: "Share the ownership", text: "Give each part of onboarding one owner (IT, the manager, the people team) and keep one person in charge of the overall framework. That way, everyone has a say and the design still holds together." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 30 people", text: "Use a shared spreadsheet and calendar reminders. The buddy's job description and the weekly prompts matter more than the tool." },
        { title: "A fully remote team", text: "Swap lunch for a 30-minute video call and add one shared task in week two, so the pair has a reason to talk." },
        { title: "Fast hiring", text: "Keep a pool of trained buddies and give each one a single new hire at a time." },
        { title: "A new manager", text: "Pair them with an experienced manager from another team, and give them a plan for their [first 90 days](/work/first-90-days/)." },
      ],
    },
    template: {
      title: "The buddy's first-month checklist",
      intro: "Send this to every buddy on the day the match is made.",
      fold: "Show the checklist",
      lines: [
        "Before day one: send a short hello and say when you will meet.",
        "Day one: lunch or a 30-minute call about the company, the team and the unwritten rules.",
        "Week one: show them where things live: tools, channels and the intranet.",
        "Week two: introduce them to three people outside their team.",
        "Week three: ask what has surprised them so far, and pass any process gaps to the people team.",
        "Week four: a last planned check-in, and agree how to stay in touch.",
        "Afterwards: tell the people team what worked, so the next pair starts better.",
      ],
    },
    proof: {
      title: "A Buddy Programme for around 300 hires",
      paras: [
        "As a trainee at South Pole, Robert redesigned global onboarding: learning journeys by role in HowNow and a renamed Buddy Programme with automated workflows in HiBob. Around 300 new hires went through it, and it met its adoption targets. [Read the case study](/work/onboarding-buddy-programme/).",
      ],
    },
    faq: [
      { q: "What does a buddy do for a new hire?", a: "A buddy answers everyday questions, makes introductions and checks in every week through the first month. The manager keeps the work and the goals." },
      { q: "How do you automate a buddy programme?", a: "Start a workflow in your HR system when the offer is signed: it picks the buddy, tells both people and sends the weekly prompts." },
      { q: "How long should a buddy programme last?", a: "Four weeks covers the busiest part of onboarding, with the closest contact in week one. Pairs who get on will keep talking after that by themselves." },
    ],
  },

  {
    work: "enps-programme",
    pillar: "ex",
    metaTitle: "How to Run an eNPS Survey People Answer",
    metaDescription:
      "A step-by-step guide to eNPS surveys: set the questions and timing, run each cycle, share a clear readout with leaders and let each team own its own action.",
    answer: `${BY} on running an eNPS survey that people keep answering, with a readout outline to copy. For heads of people and founders at companies of 10 to 2,000 people.`,
    accent: "People answer again when they see change.",
    intro:
      "Keep the survey short, run it on a fixed rhythm, send reminders through the channels people read, share one clear readout with leaders and let each team own its own action. At South Pole, participation stayed above 70% through every 2025 cycle with this approach.",
    when: {
      title: "When fewer people answer each round",
      paras: [
        "Use this when survey participation drops, when results arrive and then disappear, or when people ask what happened to the last survey.",
        "It works from about 30 people. In a smaller team, answers become easy to trace back to one person, so a one-to-one question works better.",
      ],
    },
    steps: {
      title: "Six steps to an eNPS survey people trust",
      items: [
        { title: "Keep it short", text: "Ask the eNPS question (how likely are you to recommend us as a place to work, from 0 to 10) plus two or three open questions. Five minutes is plenty." },
        { title: "Fix the rhythm", text: "Run it two to four times a year, at the same points each year. People learn when to expect it." },
        { title: "Remind through the right channels", text: "Send reminders where people read: your main chat channel, the intranet and a line from each manager." },
        { title: "Protect anonymity", text: "Show results only for groups of five or more people. Say this in the invite, so people answer honestly." },
        { title: "Build one readout", text: "Turn the results into a short deck for leaders: the score, the trend, the top three themes and quotes in people's own words." },
        { title: "Let each team own its action", text: "Agree with leaders that each team picks one action from its own results. Tell people what changed before the next survey opens." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 100 people", text: "Run it twice a year and share the readout with everyone at a town hall." },
        { title: "Many countries", text: "Translate the open questions and read the comments in each language. Show results by region where groups are large enough." },
        { title: "A hard year", text: "Keep the rhythm. A drop in the score is useful information, and people notice when the survey goes quiet." },
        { title: "A people analytics team", text: "Let them run the official analysis, and keep the readout and the team actions with the people team." },
      ],
    },
    template: {
      title: "A one-page eNPS readout outline",
      intro: "Use these headings for the leadership readout.",
      fold: "Show the outline",
      lines: [
        "Participation: how many people answered, against the last round.",
        "The score: promoters minus detractors, and the trend.",
        "Three themes from the comments, with one quote each.",
        "What changed since the last survey.",
        "One action per team, with an owner and a date.",
        "When the next survey opens, and how people will hear about the actions.",
      ],
    },
    proof: {
      title: "Above 70% participation in 36 countries",
      paras: [
        "At South Pole, Robert designed and ran the eNPS surveys and built the readouts for leadership. His manager presented them, and each team owned its own action. Participation stayed above 70% through every 2025 cycle. [Read the case study](/work/enps-programme/).",
      ],
    },
    faq: [
      { q: "What is a good eNPS participation rate?", a: "Above 70% is strong. Participation tells you how much people trust that their answers lead to change." },
      { q: "How often should you run an eNPS survey?", a: "Two to four times a year, on a fixed rhythm. Leave enough time between rounds for teams to act." },
      { q: "Who should own the actions from an eNPS survey?", a: "Each team, with leaders agreeing the approach. Actions close to the people who raised them are the ones people notice." },
    ],
  },
  {
    work: "recognition-platform",
    pillar: "ex",
    metaTitle: "Peer Recognition With the Tools You Have",
    metaDescription:
      "A step-by-step guide to a peer recognition tool built in your own workspace: a kudos form, a chat post, a note to the manager and each thanks tied to a value.",
    answer: `${BY} on starting peer recognition with tools your company already pays for, with a kudos form to copy. For heads of people and founders at companies of 10 to 2,000 people.`,
    accent: "Make the thanks last until review season.",
    intro:
      "Build a short kudos form, post each kudos in a shared chat channel, email a copy to the person's manager and tag every kudos with a company value. In 2025, Robert built a tool like this at South Pole in Google Apps Script, with Google Chat and Google Workspace.",
    when: {
      title: "When thanks disappear into a chat",
      paras: [
        "Use this when people thank each other in passing, when good work is forgotten by review season, or when a recognition platform is too expensive for your budget right now.",
        "It works at any size. Google Workspace and Microsoft 365 both have the parts you need: a form, a chat tool, email and a sheet.",
      ],
    },
    steps: {
      title: "Five steps to a kudos tool in a week",
      items: [
        { title: "Connect your people data", text: "Link a sheet with everyone's name, email and manager. The form can then fill in the manager for you." },
        { title: "Make the form", text: "Three questions: who, what they did and which company value it showed. Short forms get used." },
        { title: "Post it in chat", text: "Send each kudos to a shared channel with a reply thread, so colleagues can add their own thanks." },
        { title: "Tell the manager", text: "Email the person's manager a copy. The thanks then reaches the next review." },
        { title: "Tag it to a value", text: "Keep every kudos in a sheet with its value. At review time, people and managers have written examples to point to." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Microsoft 365", text: "Use Microsoft Forms, Power Automate and a Teams channel for the same flow." },
        { title: "Under 30 people", text: "Start with the form and the channel. Add the manager email once you have managers." },
        { title: "A bigger moment", text: "For an anniversary or a milestone, add a public campaign. Our guide to a [company anniversary](/guides/company-anniversary-ideas-for-employees/) shows how." },
        { title: "Help with the code", text: "An AI assistant can draft the script for you. Robert used Gemini to speed up the build." },
      ],
    },
    template: {
      title: "A kudos form to copy",
      intro: "Keep it to these fields.",
      fold: "Show the form",
      lines: [
        "Your name (filled in automatically).",
        "Who are you thanking?",
        "What did they do? One or two sentences.",
        "Which company value did it show? Pick one.",
        "Share it in the kudos channel? Yes or keep it private.",
      ],
    },
    proof: {
      title: "A kudos tool built in Google Workspace",
      paras: [
        "In 2025, at South Pole, Robert built a peer recognition tool from scratch in Google Apps Script: a kudos form, a Google Chat post with replies, an email to the manager and each kudos mapped to a company value. It went live company-wide. [Read the case study](/work/recognition-platform/).",
      ],
    },
    faq: [
      { q: "Can you build a recognition tool in Google Workspace?", a: "Yes. A form, a sheet, Google Chat and a short Apps Script can post each kudos and email the manager." },
      { q: "Why send kudos to the manager?", a: "So the thanks reaches the review. Managers see written examples of good work through the year." },
      { q: "Should kudos be public?", a: "Give people the choice. Most kudos work well in a shared channel, and some people prefer a private note." },
    ],
  },
  {
    work: "work-for-the-world",
    pillar: "ex",
    metaTitle: "How to Write a Purpose-Led Careers Page",
    metaDescription:
      "A step-by-step guide to a careers page for purpose-led companies: one clear idea, real people, plain words about the work and short videos that show it.",
    answer: `${BY} on writing a careers page that tells candidates what the work is for, with a page outline to copy. For founders, heads of people and talent leads at companies of 10 to 2,000 people.`,
    accent: "Tell candidates what the work is for.",
    intro:
      "Find one idea that says why the work matters, build the page around it, write about the work in plain words, show real people and add short videos. Robert came up with Work for the World, South Pole's employer brand campaign, and wrote its careers page.",
    when: {
      title: "When your careers page sounds like everyone else's",
      paras: [
        "Use this when candidates ask what the company does, when the careers page lists perks before purpose, or when the people you hire leave because the work was different from the ad.",
        "It suits purpose-led companies most, because the purpose is the reason people apply.",
      ],
    },
    steps: {
      title: "Five steps to a careers page with a point",
      items: [
        { title: "Find the one idea", text: "Write one short line that says what the work is for. Test it with five employees: would they say it to a friend?" },
        { title: "Write about the work", text: "Describe what people do on a normal week, who they work with and what changes because of it. Plain words beat big claims." },
        { title: "Show real people", text: "Use your own employees, with their consent: names, roles and one sentence each on why they stay." },
        { title: "Add short videos", text: "Film a few people talking about their work. Keep each video under two minutes, with captions." },
        { title: "Be clear on the basics", text: "Say where people work, how hiring works and what you pay, where you can. Candidates decide faster with facts." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 30 people", text: "One page with the idea, the founders' story and the open roles is enough. Let the founders speak to camera." },
        { title: "Hiring in the EU", text: "Pay ranges in job ads are becoming law. Our guide to [pay ranges in job ads](/guides/pay-ranges-in-job-ads/) covers it." },
        { title: "Several brands or countries", text: "Keep the one idea and give each country a short section with local people." },
      ],
    },
    template: {
      title: "A careers page outline",
      intro: "Build the page in this order.",
      fold: "Show the outline",
      lines: [
        "The one idea, in one line.",
        "What the work changes, in two or three sentences.",
        "A normal week in three roles.",
        "Three people, with a photo and one sentence each.",
        "One or two short videos.",
        "How we hire: the steps and how long they take.",
        "Open roles, with pay ranges where you can.",
      ],
    },
    proof: {
      title: "Work for the World",
      paras: [
        "Robert came up with the Work for the World employer brand campaign for South Pole, led the design, wrote the careers page content and edited every campaign video. The page was still live in August 2026. [See the campaign](/work/work-for-the-world/).",
      ],
    },
    faq: [
      { q: "What should a careers page include?", a: "What the work is for, what people do each week, real employees, how hiring works and the open roles, with pay where you can." },
      { q: "Should a careers page show salaries?", a: "Where you can, yes. Pay ranges help candidates decide, and in the EU they are becoming a legal requirement." },
      { q: "How long should careers page videos be?", a: "Under two minutes each, with captions. One person talking about their own work is enough." },
    ],
  },

  /* ── Pay Transparency ──────────────────────────────────────────── */
  {
    work: "pay-readiness-check",
    pillar: "pay",
    metaTitle: "Pay Ranges in Job Ads: EU Directive Guide",
    metaDescription:
      "How to set and publish pay ranges in job ads under the EU Pay Transparency Directive: gender-neutral criteria, pay history questions and a job ad checklist.",
    answer: `${BY} on publishing pay ranges in job ads and recruiting in line with Article 5 of the EU Pay Transparency Directive, with a job ad checklist. General information for start-ups and scale-ups that hire in the EU; check your own country's law with a lawyer.`,
    accent: "Show the money before they ask.",
    intro:
      "Set each role's range from written, gender-neutral criteria, then give candidates the range in the job ad or before the first interview. Stop asking what people earn now, and keep job titles and ads gender-neutral. Article 5 of the EU Pay Transparency Directive asks for all four.",
    when: {
      title: "When your ads still say \"competitive salary\"",
      paras: [
        "Use this if you hire in the EU and your ads still say \"competitive salary\", if your interview script asks for current pay, or if two people hired for the same role last year started on very different numbers.",
        "EU countries had to bring Directive (EU) 2023/970 into national law by 7 June 2026, and they are doing it at different speeds and with different details. Some ask for the range in the ad itself. Our [Pay Transparency](/services/pay-transparency/) page keeps a dated list.",
      ],
    },
    steps: {
      title: "Six steps to pay ranges you can publish",
      items: [
        { title: "List roles and levels", text: "Group your roles by level. A range belongs to a level of a role, so \"Engineer, level 3\" gets one range and every ad for it uses the same one." },
        { title: "Write the criteria", text: "Write down what sets pay: skills, effort, responsibility and working conditions. These are the gender-neutral criteria the Directive names." },
        { title: "Set the ranges", text: "Use your current pay, market data and your budget to set a minimum and a maximum per level. Check where today's people sit against the new ranges before you publish." },
        { title: "Choose where the range appears", text: "The Directive allows the job ad or the time before the interview. The ad is the simplest place, because it covers the countries that require it there." },
        { title: "Rewrite the interview script", text: "Remove the question about current or past pay. Share your range first, then ask what the candidate expects." },
        { title: "Check titles and wording", text: "Use gender-neutral job titles and ad wording, and brief hiring managers on what they may ask." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Hiring in several countries", text: "Use the strictest country's rule as your default, so one ad template works everywhere." },
        { title: "A start-up with five roles", text: "A simple table of levels and ranges in a shared document is enough to start. Write the criteria first; the ranges follow from them." },
        { title: "Commission or bonus roles", text: "Show the base range and explain variable pay in one plain sentence." },
        { title: "Hiring through a recruiter", text: "Give the agency the range and the criteria in writing, and ask them to use your wording in every ad." },
      ],
    },
    template: {
      title: "A job ad pay checklist",
      intro: "Run every ad through this before it goes live.",
      fold: "Show the checklist",
      lines: [
        "The ad names the pay range for the role's level, or the candidate gets it before the first interview.",
        "The range matches the level in your pay table.",
        "Any variable pay is explained in one sentence.",
        "The job title is gender-neutral.",
        "The wording describes the work and the skills in plain terms.",
        "The interview script asks about expectations and leaves out current and past pay.",
        "Hiring managers know the range and the criteria behind it.",
        "Someone owns questions about pay levels and answers them on time.",
      ],
    },
    proof: {
      title: "A readiness check on a fictional scale-up",
      paras: [
        "Our sample readiness check runs these questions on Kvarnby Software, a fictional 120-person scale-up in Stockholm, and ends with a red, amber and green summary. It is an illustrative example. [See the sample](/work/pay-readiness-check/).",
        "This guide is general information about Directive (EU) 2023/970, checked on 5 December 2026. Check your own country's law with a lawyer before you change your process.",
      ],
    },
    faq: [
      { q: "Do job ads have to include a salary range in the EU?", a: "The Directive lets employers give the range in the ad or before the interview. Some countries go further and require it in the ad, so check your own country's law." },
      { q: "Can employers still ask about salary history?", a: "Under Article 5 of the Directive, employers may ask about pay expectations. Questions about current or past pay are banned once your country's law takes effect." },
      { q: "When does the EU Pay Transparency Directive apply?", a: "EU countries had to bring it into national law by 7 June 2026. They are moving at different speeds, so the date that counts is the one in your own country's law." },
    ],
  },

  {
    work: "pay-range-explainer",
    pillar: "pay",
    metaTitle: "How Managers Answer Pay Questions",
    metaDescription:
      "A step-by-step guide for managers on pay questions: know the levels and bands, explain how pay moves, say who answers what and reply within the time the law sets.",
    answer: `${BY} on preparing managers to answer pay questions, with five answers to copy. General information for start-ups and scale-ups preparing for the EU Pay Transparency Directive; check your own country's law with a lawyer.`,
    accent: "Know the answer before they ask.",
    intro:
      "Give managers a one-page explainer of your levels and bands, a short FAQ and a clear route for the questions HR answers. Under the EU Pay Transparency Directive, employees can ask for their own pay level and the average pay for their category of work, split by sex.",
    when: {
      title: "When pay questions land on unprepared managers",
      paras: [
        "Use this when you publish pay ranges, when you set up levels and bands for the first time, or when your country brings the Directive into law.",
        "Article 6 asks employers to make the criteria for pay and pay progression easy to find. Article 7 gives employees the right to ask about pay levels, with an answer within two months.",
      ],
    },
    steps: {
      title: "Five steps to managers who can talk about pay",
      items: [
        { title: "Write the explainer", text: "One page for staff: what a level is, the band for each level, how pay moves and how to ask." },
        { title: "Brief managers first", text: "Give managers the explainer and the FAQ a week before staff see them. Run a short session for questions." },
        { title: "Explain the person's position", text: "Show the person their level, their band and where they sit in it, with the reasons in writing." },
        { title: "Explain how pay moves", text: "Say how pay grows inside a band at review time, and what it takes to reach the next level." },
        { title: "Route the rest", text: "Send requests for average pay levels to HR, who answer in writing within two months." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 employees", text: "Some duties in the Directive depend on company size. Check which apply to you with a lawyer." },
        { title: "Bands still in progress", text: "Start with a [readiness check](/work/pay-readiness-check/) before you brief anyone." },
        { title: "A pay change on the way", text: "Prepare managers with a playbook. Our guide to [explaining a compensation change](/guides/explain-a-compensation-change/) shows how." },
      ],
    },
    template: {
      title: "Five answers for managers",
      intro: "Adapt these to your own levels and bands.",
      fold: "Show the answers",
      lines: [
        "Why am I paid this? Your level sets your band. Your place in the band reflects your skills and time in the role.",
        "How do I get a raise? Inside your band at review time, and to the next level by promotion.",
        "What do others at my level earn? You can ask HR for the average pay for your level, by sex. They answer in writing within two months.",
        "Is my pay fair? The criteria are written down and the same for everyone. Here is where to read them.",
        "Who decides? Your manager proposes, the people team checks the band and the leader approves.",
      ],
    },
    proof: {
      title: "A pay-range explainer, recreated",
      paras: [
        "Our sample explainer shows levels and bands with dummy data, plus the manager FAQ that goes with it. [See the sample](/work/pay-range-explainer/).",
        "This guide is general information about Directive (EU) 2023/970, checked on 5 December 2026. Check your own country's law with a lawyer before you change your process.",
      ],
    },
    faq: [
      { q: "Can employees ask what colleagues earn?", a: "Under the Directive, they can ask for the average pay of people doing the same work or work of equal value, split by sex. Individual salaries stay private." },
      { q: "How long does an employer have to answer a pay question?", a: "Within a reasonable time, and at most two months, under Article 7 of the Directive." },
      { q: "Should managers or HR answer pay questions?", a: "Managers explain the person's level and band. HR answers formal requests for average pay levels in writing." },
    ],
  },

  /* ── People Operations ─────────────────────────────────────────── */
  {
    work: "self-service-tier",
    pillar: "ops",
    metaTitle: "HR Self-Service for Routine Questions",
    metaDescription:
      "A step-by-step guide to a Tier 0 for HR, IT and legal questions: map what people ask, write answers they find first and route the rest to the right team.",
    answer: `${BY} on building a self-service layer (Tier 0) for routine employee questions to HR, IT and legal teams, with an answer page template. For people and operations leads at companies of 10 to 2,000 people.`,
    accent: "Answer it once, for everyone.",
    intro:
      "List the questions people ask most, write a short answer for each, put the answers where people look first and route everything else to the right team as a ticket. Turn every new ticket into a better answer. That is Tier 0, and it ran company-wide at South Pole across 36 countries.",
    when: {
      title: "When the same few people answer the same questions",
      paras: [
        "Use this when questions about payslips, leave, laptops and contracts land in direct messages to the same few people, and routine questions wait in line behind hard ones.",
        "Start with one team, usually the people team, and add IT and legal once the pattern works. At South Pole, Tier 0 covered three teams at once: Legal, IT and Risk, and People and Culture.",
      ],
    },
    steps: {
      title: "Five steps to a working Tier 0",
      items: [
        { title: "Map the questions", text: "Pull a month of messages and tickets, group them by topic and count which ones repeat. Start with the 20 that come up most." },
        { title: "Write the answers", text: "One page per question: the answer in two or three sentences, the steps, a link to the form and who to ask about anything unusual." },
        { title: "Put the answers first", text: "Show the answers before anyone opens a ticket: on the intranet, in a help portal or as suggested articles in your ticket form. At South Pole this ran in Jira." },
        { title: "Route the rest", text: "Questions beyond Tier 0 go to the right team as a ticket with the topic filled in, so they land on the right desk first time." },
        { title: "Keep it current", text: "Each month, turn the most common new ticket into a new answer, and check that every answer still matches the policy." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "A shared document of answers pinned in your main chat channel covers it. Add a form once questions start to slip through." },
        { title: "Several countries", text: "Write one answer with a short section per country where the rules differ, so people find their own rule on one page." },
        { title: "Sensitive questions", text: "Keep a direct, private route for health, conflict and pay, and say so clearly on the help page." },
        { title: "Several teams", text: "Give people one front door for every team, and let the routing sort the tickets behind it." },
      ],
    },
    template: {
      title: "An answer page template",
      intro: "Use the same shape for every answer, so people learn where to look.",
      fold: "Show the template",
      lines: [
        "The question, in the words people use: \"How do I book parental leave?\"",
        "The answer, in two or three sentences.",
        "The steps, numbered.",
        "The form or tool, linked.",
        "Who to contact about anything unusual, and how fast they reply.",
        "The page owner and the date it was last checked.",
      ],
    },
    proof: {
      title: "Tier 0 across 36 countries",
      paras: [
        "At South Pole, Robert designed and ran Tier 0 of a tiered query system in Jira for Legal, IT and Risk, and People and Culture, so routine answers reached people before a ticket reached a person. The three teams said the load dropped. [Read the case study](/work/self-service-tier/).",
      ],
    },
    faq: [
      { q: "What is Tier 0 in HR?", a: "The self-service layer: answers people find for themselves before a question becomes a ticket for a person." },
      { q: "Which questions belong in HR self-service?", a: "Routine ones with one right answer: leave, payslips, expenses, equipment and where to find a policy. Personal and sensitive questions go straight to a person." },
      { q: "How do you keep an HR knowledge base up to date?", a: "Give every page an owner and a review date, and each month turn the most common new ticket into a new answer." },
    ],
  },

  {
    work: "mandatory-training",
    pillar: "ops",
    metaTitle: "Mandatory Training Across Countries",
    metaDescription:
      "A step-by-step guide to compliance training in many countries: recurring modules, audiences by role and country, reminders, and completion and accuracy tracked.",
    answer: `${BY} on running recurring mandatory training across countries, with a yearly plan to copy. For heads of people, people operations and compliance leads at companies of 10 to 2,000 people.`,
    accent: "Set it up once, then let it repeat.",
    intro:
      "Build each module once in your learning system, assign it by role and country, set it to repeat every year, remind people before the deadline and track two numbers: completion and accuracy. Robert ran training like this at South Pole across 36 countries in HowNow.",
    when: {
      title: "When compliance training depends on reminders by hand",
      paras: [
        "Use this when training on phishing, data protection or harassment goes out late, when records are spread across emails, or when an auditor asks who finished what.",
        "It works from about 50 people. Smaller teams can run the same plan from a shared sheet and calendar reminders.",
      ],
    },
    steps: {
      title: "Five steps to training that runs every year",
      items: [
        { title: "List what is required", text: "Write down each topic the law or your clients ask for, such as phishing, data protection, GDPR or KYC, and how often." },
        { title: "Build or buy each module", text: "Write the topics that are specific to you. Buy or license the general ones from a course library." },
        { title: "Assign by audience", text: "Send each module to the people it applies to, by role and country, on a repeating schedule." },
        { title: "Remind before the deadline", text: "Send automatic reminders two weeks and two days before the due date, and copy managers on the last one." },
        { title: "Track two numbers", text: "Completion shows who finished. Accuracy shows who understood. Report both to leaders each cycle." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "Use licensed courses and a shared sheet to track completion. Keep the yearly calendar." },
        { title: "Many countries", text: "Check which topics each country requires, and add local modules on top of the company-wide ones." },
        { title: "Inclusion training", text: "Give leaders and employees separate tracks. Our guide to [inclusion training](/guides/inclusion-training-for-leaders-and-employees/) explains why." },
      ],
    },
    template: {
      title: "A yearly mandatory training plan",
      intro: "One row per module, reviewed every year.",
      fold: "Show the plan",
      lines: [
        "Topic, and the rule or client request behind it.",
        "Built, outsourced or licensed.",
        "Audience: everyone, a role or a country.",
        "How often it repeats, and the due date.",
        "Reminders: two weeks and two days before.",
        "Completion rate and accuracy rate, per cycle.",
        "Owner, and the date of the next review.",
      ],
    },
    proof: {
      title: "Recurring training in 36 countries",
      paras: [
        "At South Pole, Robert built and switched on recurring modules in HowNow on phishing, data protection, KYC and GDPR, plus inclusion training, and tracked completion and accuracy in every country. [Read the case study](/work/mandatory-training/).",
      ],
    },
    faq: [
      { q: "Should you build or buy compliance training?", a: "Use a mix. Buy general topics like phishing, and write the parts that are specific to your company." },
      { q: "What should you track for mandatory training?", a: "Completion and accuracy: who finished it and who understood it." },
      { q: "How often should mandatory training repeat?", a: "Most topics repeat every year. Check what your law, your clients and your insurers ask for." },
    ],
  },
  {
    work: "org-chart-automation",
    pillar: "ops",
    metaTitle: "How to Keep Your Org Chart Up to Date",
    metaDescription:
      "A step-by-step guide to an org chart that updates itself: one source in your HR system, a sync to your directory and an intranet chart that reads from it.",
    answer: `${BY} on keeping your org chart up to date by connecting your HR system to your intranet, with a test checklist to copy. For people operations, HR and IT leads at companies of 10 to 2,000 people.`,
    accent: "Change it once, in one place.",
    intro:
      "Make your HR system the one place where reporting lines change, sync it to your company directory, and let your intranet build the org chart from that directory. Then test joiners, leavers and manager changes. At South Pole, Robert set this up from HiBob through Google to LumApps.",
    when: {
      title: "When the org chart is wrong by Monday",
      paras: [
        "Use this when someone updates the org chart by hand, when new joiners are missing for weeks, or when people stop trusting it and ask around instead.",
        "It suits any company with an HR system and an intranet or directory. The bigger the company, the more time it saves.",
      ],
    },
    steps: {
      title: "Four steps to an org chart that keeps itself current",
      items: [
        { title: "Pick one source", text: "Choose your HR system as the only place where reporting lines change. Tell managers and HR to make changes there." },
        { title: "Sync to your directory", text: "Send people data from the HR system to your Google or Microsoft directory. Most HR systems have a ready connection." },
        { title: "Read it in the intranet", text: "Let the intranet build the org chart from the directory. It then shows the same lines as HR." },
        { title: "Test the edges", text: "Follow a joiner, a leaver and a manager change all the way through, and check how long each takes to appear." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "Many HR systems draw an org chart themselves. Share that view and skip the sync." },
        { title: "Contractors and interns", text: "Decide whether they appear, and add them to the HR system with a clear type." },
        { title: "A new intranet", text: "Build the sync into the move. Our guide to an [intranet migration](/guides/intranet-migration-plan/) shows where it fits." },
      ],
    },
    template: {
      title: "A test checklist for the sync",
      intro: "Run these checks before launch and after any change to the connection.",
      fold: "Show the checklist",
      lines: [
        "A new joiner appears with the right manager.",
        "A leaver disappears on their last day.",
        "A manager change moves the whole team.",
        "A job title change shows on the chart.",
        "A person on leave still appears in their team.",
        "Note how long each change takes to appear.",
      ],
    },
    proof: {
      title: "HiBob to Google to LumApps",
      paras: [
        "At South Pole, Robert set up a chain from HiBob to Google and from Google to LumApps, so the intranet org chart updates when HR changes a record. It ran company-wide as part of the intranet rebuild. [Read the case study](/work/org-chart-automation/).",
      ],
    },
    faq: [
      { q: "Can HiBob feed a LumApps org chart?", a: "Yes, through Google: HiBob syncs to the Google directory, and LumApps reads the org chart from Google." },
      { q: "Who should own the org chart?", a: "HR owns the data in the HR system. IT owns the connection. Managers report changes to HR." },
      { q: "How often does an automatic org chart update?", a: "It depends on the sync schedule, often daily. Test it so you know how long a change takes." },
    ],
  },
  {
    work: "sample-hibob-workflow",
    pillar: "ops",
    metaTitle: "How to Get Promotions Paid on Time",
    metaDescription:
      "A step-by-step guide to a promotion workflow in your HR system: one request form, approvals, a budget check, a dated pay change and the payroll export on time.",
    answer: `${BY} on a promotion workflow that gets the pay rise into the right payroll run, with a step list to copy. For people operations, HR and finance leads at companies of 10 to 2,000 people.`,
    accent: "Promoted in March, paid in March.",
    intro:
      "Give every promotion one request form, a clear approval path, a budget check, a pay change recorded with the right start date and a payroll export before the cut-off. Each step gets an owner and a date. Robert checked HiBob against payroll every month for years, so this workflow covers the steps where pay rises usually slip.",
    when: {
      title: "When pay rises land months late",
      paras: [
        "Use this when promotions arrive in payroll after three emails and a reminder, when back pay keeps appearing, or when the employee hears about the rise before the paperwork is done.",
        "It suits any company with an HR system and a monthly payroll. HiBob, Personio and similar systems all support it.",
      ],
    },
    steps: {
      title: "Six steps from promotion to payslip",
      items: [
        { title: "Request", text: "The manager fills in one form: new title, new pay and start date." },
        { title: "Approve", text: "The people partner and the department leader approve it in the HR system." },
        { title: "Check the budget", text: "Finance confirms the money is in the budget, inside the same workflow." },
        { title: "Change the record", text: "HR records the new title and pay with the right start date." },
        { title: "Pay it", text: "The change goes into the payroll export before the cut-off. Put the cut-off date in the workflow." },
        { title: "Tell the person", text: "The employee gets the letter on the day the change starts." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "A shared form and a monthly check against payroll can do the same job. Keep the owner for each step." },
        { title: "Promotion rounds", text: "Run the same workflow for a whole round, with one cut-off for everyone." },
        { title: "Questions about pay", text: "Prepare managers for the conversation. Our guide to [answering pay questions](/guides/how-managers-answer-pay-questions/) helps." },
      ],
    },
    template: {
      title: "A promotion workflow, step by step",
      intro: "Copy this into your HR system's workflow builder.",
      fold: "Show the steps",
      lines: [
        "Manager: request form with title, pay and start date.",
        "People partner: approve within three working days.",
        "Department leader: approve within three working days.",
        "Finance: confirm the budget.",
        "HR: record the change with its start date.",
        "Payroll: export before the monthly cut-off.",
        "HR: send the letter on the start date.",
      ],
    },
    proof: {
      title: "A HiBob workflow, recreated",
      paras: [
        "Our sample HiBob workflow takes a promotion from the manager's request to the right pay in the right payroll run. It is recreated with dummy data. [See the sample](/work/sample-hibob-workflow/).",
      ],
    },
    faq: [
      { q: "How do you make sure a promotion is paid on time?", a: "Give every step an owner and a date, record the change with its start date and export it before the payroll cut-off." },
      { q: "Who should approve a promotion?", a: "Usually the people partner and the department leader, with finance confirming the budget." },
      { q: "When should the employee hear about a promotion?", a: "From their manager first. The letter follows on the day the change starts." },
    ],
  },

  /* ── Fractional HRBP ───────────────────────────────────────────── */
  {
    work: "manager-conversation-guide",
    pillar: "hrbp",
    metaTitle: "Stay Interview Questions Managers Can Ask",
    metaDescription:
      "Stay interview questions for managers: how to open the talk, five questions to ask, what to listen for and how to follow up so good people choose to stay.",
    answer: `${BY} on stay interviews: the planned one-to-one where a manager asks a good team member what keeps them, with a note template. General guidance for managers and founders; check pay and contract questions with HR.`,
    accent: "Ask while the door is still open.",
    intro:
      "A stay interview is a planned one-to-one where a manager asks a good team member what keeps them, what might pull them away and what to change. Hold one with each person once or twice a year, listen for the real reason, offer only what you can deliver and follow up within two weeks.",
    when: {
      title: "When the best time to ask is before the letter",
      paras: [
        "Use this for your strongest people while they are still happy. Use it urgently when someone good goes quiet: camera off more often, fewer arguments in meetings.",
        "The [conversation before a resignation](/work/manager-conversation-guide/) is the urgent version. A stay interview is the calm one you run first.",
      ],
    },
    steps: {
      title: "Five steps to a stay interview",
      items: [
        { title: "Book it plainly", text: "Call it what it is: \"I'd like 30 minutes to hear how work is going for you and what would make it better.\" Keep it apart from performance reviews." },
        { title: "Ask five questions", text: "What do you look forward to at work? What would you change tomorrow? What would make you stay another year? What might tempt you away? What could I do differently?" },
        { title: "Listen for the reason", text: "The reason is usually workload, growth, pay, your own management or life outside work. Each one needs a different answer, so ask one more question before you reply." },
        { title: "Offer what you can deliver", text: "Promise only what you control. Check pay, role and contract questions with HR before you say anything about them." },
        { title: "Write it down and follow up", text: "A short note, one agreed next step and a check-in within two weeks. The follow-up is the part people remember." },
      ],
    },
    adapt: {
      title: "Make it fit your team",
      items: [
        { title: "Remote teams", text: "Hold it on video and send the note in writing straight after, so both of you agree on what was said." },
        { title: "A new manager", text: "Run the first round once they have met everyone, as part of their [first 90 days](/work/first-90-days/)." },
        { title: "Someone who has decided to go", text: "Thank them, ask what would have changed the decision and use that answer in your next round with the rest of the team." },
        { title: "A whole team", text: "When the same answer comes up three times, it is a team problem. Take it to your next team meeting." },
      ],
    },
    template: {
      title: "A stay interview note",
      intro: "Fill this in straight after the conversation and share it with the person.",
      fold: "Show the note template",
      lines: [
        "Date and who was there.",
        "What keeps them here, in their words.",
        "What they would change.",
        "The reason underneath: workload, growth, pay, management or life outside work.",
        "What you offered, and what you are checking with HR.",
        "One next step, with an owner and a date.",
        "The check-in date, within two weeks.",
      ],
    },
    proof: {
      title: "A conversation guide for managers",
      paras: [
        "Our sample guide covers the urgent version: what to ask when a good person seems ready to leave, what to listen for and what to write down. It is an illustrative example. [See the sample](/work/manager-conversation-guide/).",
        "This guide is general information. Check anything about pay, contracts or notice with HR or a lawyer.",
      ],
    },
    faq: [
      { q: "What is a stay interview?", a: "A planned one-to-one where a manager asks a team member what keeps them, what might pull them away and what would make work better." },
      { q: "How often should you do stay interviews?", a: "Once or twice a year for each person, plus a short one whenever someone's behaviour changes." },
      { q: "Who should run a stay interview?", a: "The person's own manager, with HR's help on pay and role questions. When the issue is the manager, their manager's manager can run it." },
    ],
  },

  {
    work: "sample-vigil",
    pillar: "hrbp",
    metaTitle: "Supporting Your Team After a Restructure",
    metaDescription:
      "A step-by-step guide to the days after a restructure: brief managers, follow up with the people affected, talk to the team that stays and check in two weeks later.",
    answer: `${BY} on supporting the team that stays after a restructure, with a first-week plan to copy. For founders, heads of people and managers at companies of 10 to 2,000 people.`,
    accent: "Look after the people who stay.",
    intro:
      "Brief managers before the news, follow up with the people affected, then meet the team that stays: say what changes, who owns what and where to ask. Check in again after two weeks. Our sample Vigil plans these 72 hours for a fictional 200-person scale-up.",
    when: {
      title: "When a team has just lost colleagues",
      paras: [
        "Use this after a restructure, a team merger or a round of exits, when the people who stay are worried, quiet or doing two jobs.",
        "Start before the announcement. The plan for the team that stays belongs in the same plan as the news.",
      ],
    },
    steps: {
      title: "Five steps for the first two weeks",
      items: [
        { title: "Prepare managers", text: "Give managers the facts, a short script and the likely questions before the news. They will hear the hard questions first." },
        { title: "Follow up with the people affected", text: "Check that each person has what they need: the next steps, the dates and a person to ask. The team watches how they are treated." },
        { title: "Meet the team that stays", text: "Within a day, say what changes, what stays the same and why. Leave time for questions." },
        { title: "Redraw the work", text: "Agree who owns which tasks now, and what the team will stop or slow down. People need permission to drop work." },
        { title: "Check in after two weeks", text: "Hold one-to-ones or a short pulse survey. Ask how people feel and what is still unclear." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "Under 50 people", text: "The founder can meet the whole team in one room. Keep the one-to-ones after two weeks." },
        { title: "Several countries", text: "Check local rules on consultation with a lawyer before you set the dates." },
        { title: "Planning the announcement", text: "Write the message first. Our guide to a [message house](/guides/how-to-write-a-message-house/) covers the order people hear it in." },
        { title: "A small people team", text: "Bring in a fractional HR business partner for the hard days. [The Vigil](/services/fractional-hrbp/) is from €700 + VAT a day." },
      ],
    },
    template: {
      title: "A first-week plan",
      intro: "Adapt the days to your own dates.",
      fold: "Show the plan",
      lines: [
        "Day before: brief managers with facts, script and questions.",
        "Day one: the people affected hear first, then the whole team.",
        "Day one: meet the team that stays and answer questions.",
        "Day two: managers hold short one-to-ones with each person.",
        "Day three: agree who owns which tasks, and what pauses.",
        "End of week one: a short note on what happens next.",
        "Week two: one-to-ones or a pulse survey.",
      ],
    },
    proof: {
      title: "A sample Vigil, 72 hours around a hard moment",
      paras: [
        "Our sample Vigil follows a fictional 200-person scale-up through 72 hours, from the plan with the founders to a handover note. It is an illustrative example. [See the sample](/work/sample-vigil/).",
        "This guide is general information. Check anything about contracts, consultation or notice with HR or a lawyer.",
      ],
    },
    faq: [
      { q: "How do you support employees after a restructure?", a: "Tell them what changes and why, agree who owns which tasks and check in again after two weeks." },
      { q: "Who should talk to the team that stays?", a: "Their own manager, briefed first, with a leader joining to explain why the change happened." },
      { q: "How soon should you talk to the team that stays?", a: "On the same day as the news, or the day after. Waiting leaves room for rumours." },
    ],
  },

  /* ── Manager Enablement ────────────────────────────────────────── */
  {
    work: "manager-training-compensation-changes",
    pillar: "mgr",
    metaTitle: "How to Explain a Bonus or Pay Change",
    metaDescription:
      "A step-by-step guide to communicating a pay, bonus or benefits change: plain-language playbooks for managers and staff, a live briefing and a question log.",
    answer: `${BY} on communicating a compensation, bonus or benefits change through managers, with a manager playbook outline. For heads of people, total rewards and comms teams at companies of 10 to 2,000 people.`,
    accent: "One story, told by every manager.",
    intro:
      "Translate the policy into plain words, write one playbook for managers and one for employees, give managers theirs before a live briefing, publish both in one place and repeat the briefing so each region joins in working hours. That is how over 250 managers in 36 countries prepared to explain one incentive change at South Pole.",
    when: {
      title: "When the policy is written for specialists",
      paras: [
        "Use this when a pay plan, bonus scheme or benefits package changes and the people explaining it are managers who see it the same week as their teams.",
        "The policy usually comes from the people who design pay. It is precise and long, and managers need it in the shape of a conversation.",
      ],
    },
    steps: {
      title: "Six steps from policy to conversation",
      items: [
        { title: "Translate the policy", text: "Pull out four things: what changes, for whom, from when and where to ask. Write each in one or two plain sentences and check them with the pay team." },
        { title: "Write two playbooks", text: "One for managers, to lead the conversation: the change, the likely questions with answers and where to send the rest. One for employees, to read the change for themselves." },
        { title: "Brief managers first", text: "Send managers their playbook before the briefing, so they arrive with questions. At South Pole, managers had theirs ahead of the sessions." },
        { title: "Publish in one place", text: "Put both playbooks on the intranet side by side, so managers and their teams read from the same page." },
        { title: "Repeat the briefing", text: "Run the live session once for each pair of regions, in working hours. At South Pole, four sessions covered over 250 managers." },
        { title: "Keep a question log", text: "Collect every question that reaches the pay team in the first two weeks, answer it once and add it to both playbooks." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "A small company", text: "One page for everyone and a 30-minute team call can replace the two playbooks. Brief the managers first all the same." },
        { title: "A change people will dislike", text: "Say what changes and why in the first two lines, then what the company does to soften it. Plan the timing like our [hard announcement kit](/work/hard-announcement-kit/)." },
        { title: "Pay transparency rules", text: "Explain the criteria behind pay as well as the change, so people see how their own pay is set. Our [Pay Transparency](/services/pay-transparency/) work starts here." },
        { title: "Several languages", text: "Translate the employee playbook, and add a short local question session after the main briefing." },
      ],
    },
    template: {
      title: "A manager playbook outline",
      intro: "Use these headings for the managers' guide and keep it to two or three pages.",
      fold: "Show the outline",
      lines: [
        "The change, in two sentences.",
        "Who it affects, and from when.",
        "Why the company made the change.",
        "What it means for a typical person in your team, with a worked example in dummy numbers.",
        "The ten questions people are likely to ask, with answers.",
        "What to pass to the pay team, and how.",
        "Where the employee guide lives.",
        "Dates: the briefing, the team conversations and the first payslip under the new plan.",
      ],
    },
    proof: {
      title: "Over 250 managers, one message",
      paras: [
        "In 2025, Robert partnered with South Pole's Total Rewards team on a change to the sales team's short-term incentive. He wrote separate playbooks for managers and employees, published them on the LumApps intranet, built the training deck and scheduled four sessions for over 250 managers in 36 countries. [Read the case study](/work/manager-training-compensation-changes/).",
      ],
    },
    faq: [
      { q: "Who should explain a pay change to employees?", a: "Their own manager, with a playbook and a briefing first, and the pay team behind them for anything specific." },
      { q: "Should employees get their own guide?", a: "Yes. A guide written for them lets people read the change in their own time and check it against what their manager said." },
      { q: "How do you train managers across time zones?", a: "Repeat the live session so each region joins in working hours. Four sessions, two for APAC and EMEA and two for EMEA and the Americas, covered over 250 managers in 36 countries." },
    ],
  },
  {
    work: "first-90-days",
    pillar: "mgr",
    metaTitle: "One-to-One Meeting Template for Managers",
    metaDescription:
      "A one-to-one meeting template for first-time managers: five questions for the first meeting, a weekly agenda and the habits that build trust in the first 90 days.",
    answer: `${BY} on running one-to-one meetings as a new manager, with a first-meeting and weekly template to copy. For new managers and the people who coach them at companies of 10 to 2,000 people.`,
    accent: "Listen first, then set the rhythm.",
    intro:
      "Hold a one-to-one with each person in your first two weeks and ask everyone the same five questions. Then meet each person weekly for 30 minutes, with their topics first. Write down what you agree. This sits at the heart of a new manager's first 90 days.",
    when: {
      title: "When someone manages people for the first time",
      paras: [
        "Use this when a strong individual contributor becomes a manager, when one-to-ones keep getting cancelled, or when they turn into status updates.",
        "It works for teams of two to 12 people. With a bigger team, meet every two weeks instead.",
      ],
    },
    steps: {
      title: "Five steps to one-to-ones that help",
      items: [
        { title: "Start with listening", text: "In weeks one and two, meet everyone and ask the same five questions. Write a page on what you heard." },
        { title: "Fix the slot", text: "From week three, meet each person weekly for 30 minutes at the same time. Move it if you must, and keep it." },
        { title: "Let them lead", text: "Their topics come first. Your updates come last, or go in writing." },
        { title: "Write it down", text: "Keep a shared document per person with what you agreed and who does what." },
        { title: "Add feedback and growth", text: "From week seven, ask for feedback on yourself and agree one development goal per person." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "A remote team", text: "Keep cameras on for one-to-ones and send the shared document link in the invite." },
        { title: "Managing former peers", text: "Say it out loud in the first meeting: the relationship changes, and you want to keep the trust." },
        { title: "A hard conversation", text: "When someone seems ready to leave, use our guide to [stay interview questions](/guides/stay-interview-questions/)." },
        { title: "Support for managers", text: "[The Grimoire](/services/manager-enablement/) turns this into a kit with your tools and tone, from €1,650 + VAT." },
      ],
    },
    template: {
      title: "One-to-one templates",
      intro: "The first five lines are for the first meeting. The rest is the weekly agenda.",
      fold: "Show the templates",
      lines: [
        "What do you enjoy most in your work?",
        "What gets in your way?",
        "How do you like to get feedback?",
        "What should I know about how you work best?",
        "What would you like to learn this year?",
        "Weekly: your topics first, 15 minutes.",
        "Weekly: blockers and decisions, 10 minutes.",
        "Weekly: what we agreed, and who does what, 5 minutes.",
      ],
    },
    proof: {
      title: "A new manager's first 90 days",
      paras: [
        "Our sample plan takes a first-time manager through three stages: listen in weeks one and two, set the rhythm in weeks three to six and grow the team in weeks seven to 12. It is an illustrative example. [See the plan](/work/first-90-days/).",
      ],
    },
    faq: [
      { q: "How often should a manager hold one-to-ones?", a: "Weekly for 30 minutes is a good start. With a large team, every two weeks works." },
      { q: "What should a new manager ask in the first one-to-one?", a: "What people enjoy, what gets in their way, how they like feedback, how they work best and what they want to learn." },
      { q: "Who sets the agenda for a one-to-one?", a: "The team member's topics come first. The manager adds theirs at the end." },
    ],
  },
  {
    work: "support-onboarding-curriculum",
    pillar: "mgr",
    metaTitle: "How to Train New Customer Support Agents",
    metaDescription:
      "A step-by-step guide to support agent onboarding: a two-week curriculum, quality audits, coaching one to one from the data and fixing processes that slow agents.",
    answer: `${BY} on training new customer support agents in two weeks, then coaching from quality audits, with a curriculum outline to copy. For support leads and team managers at companies of 10 to 2,000 people.`,
    accent: "Train on practice cases, then coach from the data.",
    intro:
      "Teach new agents two skills in their first two weeks: how to investigate a case and how to treat a customer with care. Then audit their work, find the gaps in the data and coach each person one to one. Robert ran this at Klarna for about 30 agents.",
    when: {
      title: "When new agents learn on live customers",
      paras: [
        "Use this when new agents shadow whoever is free, when quality varies by who trained them, or when coaching happens only when someone has time.",
        "It suits support teams that hire in groups. For one hire at a time, keep the same curriculum and pair them with a senior agent.",
      ],
    },
    steps: {
      title: "Five steps from first day to confident agent",
      items: [
        { title: "Write a two-week curriculum", text: "Week one: the product, the tools and how to investigate a case. Week two: customer care, practice cases and supervised live work." },
        { title: "Audit the work", text: "Score a sample of each agent's cases every week against a short quality checklist." },
        { title: "Find the gaps", text: "Use your reporting tools to see which skills are missing, for whom and in which case types." },
        { title: "Coach one to one", text: "Meet each agent to talk about their own audits. Work on one skill at a time." },
        { title: "Fix the process", text: "When many agents get stuck on the same step, change the step. At Klarna, a change to the write-off routine let agents settle more standard cases themselves." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "A small team", text: "Let the team lead audit five cases per agent each week, in a shared sheet." },
        { title: "Several languages", text: "Run the curriculum in each language and audit in the language of the case." },
        { title: "Training team leads", text: "The same build, measure and coach habit helps new managers. See our [one-to-one template](/guides/one-to-one-meeting-template/)." },
      ],
    },
    template: {
      title: "A two-week curriculum outline",
      intro: "Adapt the days to your product.",
      fold: "Show the outline",
      lines: [
        "Days 1 and 2: the product, the customer and the tools.",
        "Days 3 and 4: how to investigate a case, step by step.",
        "Day 5: practice cases and a short quiz.",
        "Days 6 and 7: customer care: tone, empathy and hard calls.",
        "Days 8 and 9: live cases with a senior agent listening in.",
        "Day 10: first quality audit and a one-to-one.",
        "After week two: weekly audits and coaching.",
      ],
    },
    proof: {
      title: "A two-week curriculum at Klarna",
      paras: [
        "At Klarna, Robert designed a two-week onboarding curriculum for new support cohorts on investigation skills and customer empathy, and coached about 30 agents one to one from quality audits in Freshdesk Quality, QlikSense and Splunk. [Read the case study](/work/support-onboarding-curriculum/).",
      ],
    },
    faq: [
      { q: "How long should onboarding for support agents be?", a: "Two weeks of structured training works well, followed by weekly coaching from quality audits." },
      { q: "What should you audit in support cases?", a: "How well the agent investigated the case, how they treated the customer and whether the outcome was right." },
      { q: "Who should coach new support agents?", a: "A quality or training specialist, or the team lead, using the agent's own audits." },
    ],
  },
  {
    work: "inclusion-training-leaders-and-employees",
    pillar: "mgr",
    metaTitle: "Inclusion Training for Leaders and Staff",
    metaDescription:
      "A step-by-step guide to inclusion training in two tracks: start with leaders, open it to everyone, build or buy each module, make it mandatory and review it yearly.",
    answer: `${BY} on setting up inclusion training with separate tracks for leaders and employees, with a module plan to copy. For heads of people and founders at companies of 10 to 2,000 people.`,
    accent: "Leaders set the tone, so they go first.",
    intro:
      "Start with leaders, then open the training to everyone in two tracks, because leaders and employees carry different responsibilities. Cover inclusive language, bias and harassment, make it mandatory with a yearly campaign and review it every year. At South Pole, completion stayed above 90% every year.",
    when: {
      title: "When inclusion training feels like a box to tick",
      paras: [
        "Use this after an incident, when one course is meant to fit everyone, or when people finish the training and teams treat each other the same as before.",
        "It works from about 50 people. In a smaller company, one session for everyone, with a short extra for founders, is enough to start.",
      ],
    },
    steps: {
      title: "Six steps to inclusion training that lands",
      items: [
        { title: "Start with leaders", text: "Train managers and leaders first. They shape how their teams treat each other." },
        { title: "Split into two tracks", text: "When you open it to everyone, give leaders and employees separate tracks. A leader's duties differ from a new joiner's." },
        { title: "Cover the core topics", text: "Inclusive language, bias and harassment for everyone. Leaders also learn to trust and empower their people." },
        { title: "Build or buy each module", text: "Write what is specific to your company, outsource some and license general modules from a course library." },
        { title: "Make it mandatory", text: "Assign each track in your learning system with a yearly campaign, and track completion." },
        { title: "Review it every year", text: "Update the content each year with what you learned from the last round." },
      ],
    },
    adapt: {
      title: "Make it fit your company",
      items: [
        { title: "After an incident", text: "Start with the topic that came up, and say plainly why the training is happening." },
        { title: "Many countries", text: "Check local harassment training rules, and add local examples to each module." },
        { title: "Running it every year", text: "Put it in the same calendar as your other compliance topics. Our guide to [mandatory training](/guides/mandatory-training-across-countries/) shows how." },
      ],
    },
    template: {
      title: "A two-track module plan",
      intro: "One row per module.",
      fold: "Show the plan",
      lines: [
        "Inclusive language: everyone.",
        "Bias, including racial bias: everyone.",
        "Sexual harassment: what it is and how to report it: everyone.",
        "Handling a report as a manager: leaders.",
        "Believing in and empowering your people: leaders.",
        "For each module: built, outsourced or licensed, and the owner.",
        "Yearly: campaign dates, completion target and review date.",
      ],
    },
    proof: {
      title: "Two tracks, above 90% completion",
      paras: [
        "From 2023 to 2025, Robert set up inclusion training at South Pole: first for leaders, then for all staff, about 1,200 people, in two tracks. The leaders' track reached up to 500 managers. It ran in HowNow, with completion above 90% every year. [Read the case study](/work/inclusion-training-leaders-and-employees/).",
      ],
    },
    faq: [
      { q: "Should leaders get different inclusion training from employees?", a: "Yes, when their responsibilities differ. Everyone covers the same core topics, and leaders add how to handle reports and support their people." },
      { q: "How often should inclusion training be refreshed?", a: "Every year is a good rhythm, with the content reviewed before each round." },
      { q: "How do you get high completion on inclusion training?", a: "Make it mandatory and run a campaign around it each year. Completion at South Pole stayed above 90%." },
    ],
  },
];
