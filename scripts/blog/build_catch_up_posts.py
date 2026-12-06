"""Turn the 18 catch-up drafts into blog_posts rows (JSON) for loading.

- Reads header fields (H1, search title, description, excerpt, category) and the body
  between the first '---' and '## Notes for Robert'.
- Drops [ROBERT: ...] boxes (Robert asked to publish; the boxes were optional).
- Applies a few named text fixes (unconfirmed first-person lines, a typo, cross-links).
- Converts Markdown to HTML; external links open in a new tab with noopener noreferrer.
Fails loudly if any expected field or replacement is missing.
"""
import json, re, sys
from pathlib import Path
import markdown

SRC = Path("/mnt/project-files/07_the-magic-coffin/04_website/catch-up-posts")
SITE = "https://themagiccoffin.com"

# number -> (file key, slug, published_at (Stockholm local) or None for scheduled, tags, cover alt, legal note?)
POSTS = {
 1: ("oracle-last-day-email", "layoff-by-email-today-is-your-last-working-day", "2026-09-16 09:10", ["Layoffs", "Change Communication", "Internal Communications", "EU Employment Law"], "Clay miniature of an office desk with a laptop showing a short email and a half-packed cardboard box, illustrating a same-day layoff email.", True),
 2: ("dutch-flex-work-law", "dutch-flex-work-law-temp-workers-pay-from-31-december-2026", "2026-09-23 08:40", ["Netherlands", "Agency Workers", "People Operations", "HR Compliance"], "Clay miniature of two identical payslips on a desk, one with an orange TEMP tag clipped on, a tulip and a bicycle beside them.", True),
 3: ("california-ai-firing-rules", "california-sb-947-and-sb-951-ai-firing-and-layoff-rules", "2026-10-02 09:20", ["California", "AI at Work", "Manager Enablement", "HR Compliance"], "Clay miniature of a robot hand holding a pink slip while a human hand is about to stamp it, illustrating human review of AI firing decisions.", True),
 4: ("gartner-wellness-workload", "under-35-percent-of-employees-report-good-wellness", "2026-10-09 10:05", ["Employee Wellbeing", "Workload", "Employee Experience", "Gartner Research"], "Clay miniature of a worker almost buried under sticky notes and browser windows, a rolled-up yoga mat ignored on the floor.", False),
 5: ("portugal-parental-leave", "portugal-parental-leave-2027-full-pay-and-shorter-days", "2026-10-17 10:30", ["Portugal", "Parental Leave", "Employee Experience", "HR Compliance"], "Clay miniature of a desk in front of blue azulejo tiles, a wall clock showing an early finish and a child's backpack on the chair.", True),
 6: ("china-ai-jobs-notice", "china-ai-jobs-plan-notice-before-ai-replaces-a-job", "2026-10-24 09:45", ["China", "AI at Work", "Change Communication", "Internal Communications"], "Clay miniature of a robot and a worker sharing one desk under a lantern, a calendar with a notice period circled in red.", True),
 7: ("booking-return-to-office", "booking-com-return-to-office-what-the-court-ruling-says", "2026-10-29 08:50", ["Return to Office", "Netherlands", "Works Council", "Internal Communications"], "Clay miniature of a desk by a window onto Amsterdam canal houses, a week planner with two office days ticked in green.", True),
 8: ("texas-ai-enforcer", "texas-ai-law-traiga-a-new-attorney-general-and-layoffs", "2026-11-05 09:15", ["Texas", "AI at Work", "People Operations", "HR Compliance"], "Clay miniature of a laptop running a hiring screen with a sheriff's star pinned to it, a cactus and a cowboy hat beside it.", True),
 9: ("boards-ai-trust", "only-6-percent-of-boards-talk-about-trust-when-they-discuss-ai", "2026-11-11 10:20", ["AI at Work", "Boards", "Employee Trust", "Internal Communications"], "Clay miniature of a long boardroom table full of board members, one empty chair with a red heart on the seat.", False),
 10: ("change-fatigue", "change-fatigue-gartners-top-workforce-risk-for-2027", "2026-11-18 09:35", ["Change Fatigue", "Employee Engagement", "Employee Experience", "Gartner Research"], "Clay miniature of a worker juggling coloured balls in front of a whiteboard crowded with arrows and project bubbles.", False),
 11: ("sweden-pay-gap", "sweden-gender-pay-gap-2025-4-4-percent-unexplained", "2026-11-24 08:55", ["Sweden", "Gender Pay Gap", "Pay Transparency", "EU Pay Transparency Directive"], "Clay miniature of a balance scale with two piles of coins almost level, a painted Dala horse beside it.", True),
 12: ("ai-layoffs-wording", "ai-layoffs-28-percent-of-us-job-cuts-in-november-blamed-on-ai", "2026-12-04 09:25", ["AI Layoffs", "Change Communication", "Internal Communications", "United States"], "Clay miniature of a robot typing a letter on a typewriter while a worried person reads over its shoulder.", True),
 13: ("nyc-algorithm-no-defence", "nyc-ai-enforcement-the-algorithm-did-it-is-no-defence", "2026-10-03 10:40", ["New York City", "AI at Work", "People Operations", "HR Compliance"], "Clay miniature of a desk covered in flowchart tiles ending at a small judge's gavel, the New York skyline through the window.", True),
 14: ("workday-hiring-filter", "mobley-v-workday-who-owns-an-ai-hiring-filters-choices", "2026-11-13 09:50", ["AI Hiring", "Recruitment", "Fractional HRBP", "HR Compliance"], "Clay miniature of a funnel full of CVs with a purple dial a hand is turning, a few CVs dropping out the bottom.", True),
 15: ("salary-history-discrimination-nl", "setting-pay-from-previous-salary-ruled-discrimination-netherlands", "2026-11-29 10:15", ["Netherlands", "Salary History", "Pay Transparency", "Equal Pay"], "Clay miniature of two pay envelopes of different sizes beside two identical name badges, windmills through the window.", True),
 16: ("hong-kong-ai-survey", "hong-kong-workers-and-ai-70-percent-weekly-use-a-third-insecure", "2026-11-28 09:30", ["Hong Kong", "AI at Work", "Job Security", "Internal Communications"], "Clay miniature of a worker at night chatting to an AI on a glowing screen, a question mark above her head and the Hong Kong skyline behind.", False),
 17: ("burnout-manager-response", "burnout-half-of-managers-told-did-nothing", "2026-12-02 09:05", ["Employee Burnout", "Manager Enablement", "One-to-One Meetings", "Employee Experience"], "Clay miniature of a manager writing in a notepad across from an employee, a candle burnt almost to the bottom between them.", False),
 18: ("spain-election", "spain-election-what-pp-and-vox-could-change-at-work", None, ["Spain", "Labour Reform", "Pay Transparency", "Fractional HRBP"], "Clay miniature of a ballot box shaped like a payslip on the steps of a parliament building guarded by two stone lions.", True),
}
SCHEDULED_18 = "2026-12-10 09:00"

# Exact-text fixes: (post, old, new). Each must match once.
FIXES = [
 (13, 'I gotta say, that sounds obvious written down, and it is still how a lot of HR teams talk about their tools: "the system did it" is a sentence I have heard in good faith more than once, from people who meant it as an explanation rather than an excuse.',
      'That sounds obvious written down, and "the system did it" still gets said, usually as an explanation rather than an excuse.'),
 (15, 'I gotta say, I have seen this one done with the best of intentions, a hiring manager desperate to close a good candidate and HR finding the number that made it happen.',
      'It is usually done with the best of intentions: a hiring manager desperate to close a good candidate and HR finding the number that makes it happen.'),
 (16, 'one-to-one,, and', 'one-to-one, and'),
 (1, 'I wrote about Volkswagen last week,', 'I wrote about [Volkswagen](/blog/volkswagen-to-cut-50-000-jobs-its-own-workers-ranked-something-else-worse/) last week,'),
 (12, 'On 30 September, Governor Newsom signed SB 951,', 'On 30 September, Governor Newsom signed [SB 951](/blog/california-sb-947-and-sb-951-ai-firing-and-layoff-rules/),'),
 (13, "On 30 September, California's governor signed SB 947,", "On 30 September, California's governor signed [SB 947](/blog/california-sb-947-and-sb-951-ai-firing-and-layoff-rules/),"),
 (17, 'Gartner found in October that fewer than 35% of employees report good overall wellness,', 'Gartner found in October that [fewer than 35% of employees report good overall wellness](/blog/under-35-percent-of-employees-report-good-wellness/),'),
]

DISCLAIMER = ('<hr><p style="text-align: center;"><em>None of the above is legal advice. The rules in this piece differ by country, '
              'and sometimes by city, so get qualified local employment advice alongside the people and comms work.</em></p>')

def field(head, name):
    m = re.search(r"^- \*\*" + re.escape(name) + r"[^*]*:\*\* (.+)$", head, re.M)
    if not m:
        raise SystemExit(f"missing field {name}")
    return m.group(1).strip()

def strip_quotes(s):
    return s[1:-1] if len(s) > 1 and s[0] == s[-1] == '"' and s.count('"') == 2 else s

def build(n):
    key, slug, date, tags, alt, legal = POSTS[n]
    path = next(SRC.glob(f"2026-12-06_post-{n:02d}_{key}_draft.md"))
    text = path.read_text()
    head, body = text.split("\n---\n", 1)
    body = body.split("\n## Notes for Robert", 1)[0]
    # Plain-English pass (Robert, 6 Dec 2026): plain/NN.md replaces the body above Sources.
    plain = SRC / "plain" / f"{n:02d}.md"
    if plain.exists():
        sources = body.split("\n## Sources", 1)[1]
        body = plain.read_text().rstrip() + "\n\n## Sources" + sources
    for pn, old, new in ([] if plain.exists() else FIXES):
        if pn == n:
            if body.count(old) != 1:
                raise SystemExit(f"post {n}: fix not found once: {old[:50]}")
            body = body.replace(old, new)
    # Drop optional boxes: whole-line boxes vanish, inline ones lose the bracket.
    body = re.sub(r"^\[ROBERT:[^\]]*\]\s*$\n?", "", body, flags=re.M)
    body = re.sub(r" ?\[ROBERT:[^\]]*\]", "", body)
    if "[ROBERT" in body or "gotta" in body.lower() and n in (13, 15):
        raise SystemExit(f"post {n}: leftover box or line")
    if "—" in body or "–" in body:
        raise SystemExit(f"post {n}: dash found")
    html = markdown.markdown(body.strip(), extensions=["tables"])
    html = re.sub(r'<a href="(https?://[^"]+)">', r'<a target="_blank" rel="noopener noreferrer" href="\1">', html)
    if legal:
        html += DISCLAIMER
    first_para = re.sub(r"<[^>]+>", "", re.search(r"<p>(.*?)</p>", html, re.S).group(1))
    h1 = strip_quotes(field(head, "H1"))
    row = {
        "n": n, "slug": slug, "title": h1,
        "meta_title": field(head, "Search title"),
        "meta_description": field(head, "Search description"),
        "excerpt": field(head, "Excerpt"),
        "category": field(head, "Category"),
        "content": html, "tags": tags,
        "cover_image": f"{SITE}/blog-covers/{n:02d}-{key}.webp",
        "cover_image_alt": alt,
        "ai_summary": first_para + " The Magic Coffin's article explains what it means for employers and what to do next.",
        "published_at": date, "publish_at": SCHEDULED_18 if n == 18 else None,
    }
    if row["category"] not in {"Internal Communications", "Employee Experience", "Pay Transparency", "People Operations", "Manager Enablement", "Fractional HRBP", "General"}:
        raise SystemExit(f"post {n}: bad category {row['category']}")
    return row

sys.path.insert(0, str(Path(__file__).parent))
from catch_up_titles import T
EXCERPTS = {1: 'Oracle began a new layoff round with an email that said the day it arrived was the last working day. A same-day email saves one week and costs trust for years. Here is what to plan before your own hard news.', 2: 'The Netherlands has set the dates for its flex-work law. From 31 December, agency workers get the same pay and conditions as your own staff. Zero-hours contracts end in 2028. Here is what to check now.', 6: "China's State Council wants a buffer period and advance notice for workers whose jobs AI replaces. It also wants limits on hiring algorithms. It is policy direction and not yet law, so here is what to prepare.", 10: 'Gartner named constant transformation as a workforce risk for 2027. Leaders run changes one project at a time, but staff feel them all at once. Count the load before you add more.', 14: 'Workday has asked a California court to split an age-bias claim joined by more than 15,000 applicants. It argues that every employer sets up its screening differently. Win or lose, that makes you the one who explains.', 16: "Hong Kong's workers use AI more than the world average and feel twice as insecure about their jobs. PwC's survey of 1,045 people shows how a clear AI message can close that gap."}
ALTS = {1: 'Clay desk with a laptop showing a short email and a half-packed box', 2: 'Two clay payslips on a desk, one with a TEMP tag, a tulip and a bike', 3: 'Clay robot hand holding a pink slip as a human hand lifts a stamp', 4: 'Clay worker buried in sticky notes, a yoga mat ignored on the floor', 5: "Clay desk by blue azulejo tiles, a clock and a child's backpack", 6: 'Clay robot and worker at one desk, a notice period circled on a calendar', 7: 'Clay week planner with two office days ticked, Amsterdam canal houses outside', 8: "Clay laptop running a hiring screen with a sheriff's star pinned on it", 9: 'Clay boardroom full of members and one empty chair with a red heart', 10: 'Clay worker juggling in front of a whiteboard crowded with projects', 11: 'Clay balance scale with two coin piles almost level, a Dala horse beside it', 12: 'Clay robot typing a letter while a worried person reads over its shoulder', 13: "Clay flowchart tiles ending at a judge's gavel, New York skyline outside", 14: 'Clay funnel of CVs with a dial a hand is turning, CVs dropping out', 15: 'Two clay pay envelopes of different sizes beside two identical badges', 16: 'Clay worker at night with an AI chat on screen, Hong Kong skyline behind', 17: 'Clay manager taking notes across from an employee, a candle burnt low', 18: 'Clay ballot box shaped like a payslip on parliament steps with stone lions'}
rows = [build(n) for n in sorted(POSTS)]
for r in rows:
    r["excerpt"] = EXCERPTS.get(r["n"], r["excerpt"])
    r["cover_image_alt"] = ALTS[r["n"]]
    assert len(r["cover_image_alt"]) <= 100, r["n"]
for r in rows:
    r["meta_title"] = T[r["n"]]
    assert len(r["meta_title"]) <= 41, r["n"]
Path(sys.argv[1]).write_text(json.dumps(rows, ensure_ascii=False, indent=1))
for r in rows:
    print(r["n"], r["category"], len(r["meta_title"]), len(r["meta_description"]), len(r["content"]), r["title"][:70])
