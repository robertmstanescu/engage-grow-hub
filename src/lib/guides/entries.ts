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
        { title: "One office, one time zone", text: "Run it once, and keep the fixed slot and the written questions. The rhythm matters more than the room." },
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

  /* ── Employee Experience ───────────────────────────────────────── */
  {
    work: "onboarding-buddy-programme",
    pillar: "ex",
    metaTitle: "How to Set Up a Buddy Programme for New Hires",
    metaDescription:
      "A step-by-step guide to a buddy programme that runs itself: who makes a good buddy, automatic matches in your HR system, weekly prompts and a checklist.",
    answer: `${BY} on setting up a new-hire buddy programme that runs on automatic matches and weekly prompts, with a buddy checklist to copy. For heads of people and founders at companies of 10 to 2,000 people.`,
    accent: "Every new face gets a friendly one.",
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
        { title: "Share the ownership", text: "Give each part of onboarding one owner (IT, the manager, the people team) and keep one person in charge of the overall framework. That settles the too-many-voices problem." },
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

  /* ── Pay Transparency ──────────────────────────────────────────── */
  {
    work: "pay-readiness-check",
    pillar: "pay",
    metaTitle: "How to Put Pay Ranges in Job Ads (EU Pay Transparency)",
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

  /* ── People Operations ─────────────────────────────────────────── */
  {
    work: "self-service-tier",
    pillar: "ops",
    metaTitle: "How to Set Up HR Self-Service for Routine Questions",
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
        "At South Pole, Robert designed and ran Tier 0 of a tiered query system in Jira for Legal, IT and Risk, and People and Culture, so routine answers reached people before a ticket reached a person. The three teams felt the load drop. [Read the case study](/work/self-service-tier/).",
      ],
    },
    faq: [
      { q: "What is Tier 0 in HR?", a: "The self-service layer: answers people find for themselves before a question becomes a ticket for a person." },
      { q: "Which questions belong in HR self-service?", a: "Routine ones with one right answer: leave, payslips, expenses, equipment and where to find a policy. Personal and sensitive questions go straight to a person." },
      { q: "How do you keep an HR knowledge base up to date?", a: "Give every page an owner and a review date, and each month turn the most common new ticket into a new answer." },
    ],
  },

  /* ── Fractional HRBP ───────────────────────────────────────────── */
  {
    work: "manager-conversation-guide",
    pillar: "hrbp",
    metaTitle: "Stay Interview Questions: What to Ask Before People Leave",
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
        { title: "Listen for the reason", text: "Workload, growth, pay, your own management or life outside work. Each one needs a different answer, so ask one more question before you reply." },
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

  /* ── Manager Enablement ────────────────────────────────────────── */
  {
    work: "manager-training-compensation-changes",
    pillar: "mgr",
    metaTitle: "How to Explain a Compensation or Bonus Change to Employees",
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
];
