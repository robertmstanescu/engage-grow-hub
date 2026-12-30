# Plan: accurate visitor numbers, returning people, a clearer cookie banner

## What I found (records since 9 September)

| Today | Effect |
| --- | --- |
| 413 page reads by people; about 70 repeat the same page within 24 hours | Inflated numbers |
| A random ID is saved on every visitor's device, even if they refuse | Privacy risk |
| "Where they came from" ignores campaign tags | Your tagged links cannot show there |
| 36 reads name your own site as the source | Fake referrals |
| 298 reads have no source | Mostly "Direct" |
| Countries, devices and browsers count reads, not people | Mismatched totals |
| Visitor addresses are scrambled with a fixed key kept in the site code | They could be worked back |
| The banner names Google Analytics, Meta and LinkedIn, all switched off | Asks for more than you use |
| The privacy page promises deletion after 14 months; nothing deletes | Broken promise |

## Counting rules

- **Visit:** one person counts once per 24 hours from their first page.
- **Page read:** each page counts once per visit. A reload only updates time spent and scroll depth.
- **Returning:** someone who accepted and comes back more than 24 hours later.
- **People:** those who accepted are recognised across days. Others count again each day.

Example: Anna arrives from LinkedIn, reads three articles and reloads one: 1 LinkedIn visit, 3 page reads. If she accepted and returns on Friday: 2 visits, 1 returning person.

## Changes

### 1. Nothing identifying is saved before "Accept all"
- **Change:** stop the random ID and delete old ones from returning browsers. Count the 24 hours with a scrambled code whose key changes daily and is destroyed.
- **Why:** follows your "legal by EU standards first" choice.
- **Benefit:** refusing visitors are still counted, much more privately.
- Accepting halfway through a visit keeps it as one visit.

### 2. Better sources
- **Change:** read campaign tags on arrival, without waiting for "Accept"; keep one source for the whole visit; ignore your own site; show tags in Insights.
- **Why:** tags are currently lost or hidden.
- **Benefit:** you see which post or message brought people.
- Example to share: `themagiccoffin.com/?utm_source=linkedin&utm_medium=social&utm_campaign=january-guide`

### 3. Wide bottom cookie banner
- **Title:** Your visit, your choice
- **Text:** "We count visits without identifying you. If you accept, we also remember this browser to see when people come back, and measure what gets clicked. This helps us improve the site. You can change your mind any time under Cookie settings at the bottom of any page." Plus a privacy policy link.
- **Buttons:** "Only necessary" and "Accept all", same size and colour; a quieter "Cookie settings" with one on/off switch, off by default.
- Shown to every visitor, in every country. Everyone is asked once again. Refusal is remembered 6 months, acceptance 12.
- On phones the buttons stack; the page stays readable.
- **Why:** Sweden's privacy authority criticised banners that push "Accept" or do not clearly say consent can be withdrawn ([5](https://cms.law/en/swe/legal-updates/key-takeaways-from-the-swedish-authority-for-privacy-protection-s-latest-decisions-on-cookie-banners)).
- **Benefit:** harder to miss, and still fair. More answers are likely, not guaranteed.

### 4. Insights screen (in Admin)
- **Top cards:** Visits, Returning people, Page reads, Time on page. Returning people replaces "Conversion Index", which counts leads from forms you no longer have. The crawler card stays.
- **New:** Campaigns; New vs returning; Cookie answers (accepted, only necessary, no answer); Languages.
- **Changed:** sources, countries, devices and browsers count visits. "What they read" shows page reads and people.
- **Benefit:** the numbers agree, and you can judge the banner and each shared link.

### 5. Languages
- The language your visitor's browser asks for, such as Swedish or English.
- **Benefit:** shows whether other-language content is worth testing.
- Starts from launch; older visits show "Not recorded".

### 6. Clean up history
- Merge repeat reads within 24 hours, keeping the longest time and deepest scroll.
- Remove old browser IDs and scrambled addresses, including from the older stored archive (5,139 rows).
- Keep a locked backup for 30 days, then delete it.
- **Benefit:** past visits follow the same rule. Returning people starts fresh from launch.

### 7. Privacy page and deletion
- Rewrite only the lines about data collected, cookies and retention: no ID before acceptance, language and country counted, addresses not kept, the hosting cookie, Google's calendar cookies, no advertising trackers.
- Delete visit records older than 14 months automatically.
- **Benefit:** the page matches what the site does.

Google Analytics, Meta Pixel and LinkedIn Insight stay off.

## Honest limits

- **EU rules:** I said earlier that anonymous counting before acceptance is fine. It is less certain. European regulators read the device-access rule broadly, possibly covering some cookie-free counting ([1](https://www.edpb.europa.eu/system/files/documents/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf)). A proposed exemption for audience counting was not yet law ([2](https://usehardal.com/blog/digital-omnibus-cookie-consent-analytics)). This plan reads as little as possible. Please have someone who knows Swedish privacy law confirm it.
- Safari keeps this kind of cookie for at most 7 days ([1](https://webkit.org/blog/8613/intelligent-tracking-prevention-2-1/)), so later returns on iPhone look new.
- Colleagues on one office network with identical browsers may count as one. Switching from Wi-Fi to mobile data may count as two.
- Country is approximate, and VPNs distort it.
- LinkedIn often hides the source, so tag your links.
- With your small traffic, returning and language figures will be small.
- The **Analytics panel in Lovable** is separate and will not match Insights. It keeps counting page visits for everyone; with this banner it records clicks only after "Accept all", so its click numbers will drop.

## Not included unless you ask

- **Calendar cookie:** Google's calendar set a Google security cookie in my test before any choice. It could load only after a "Show available times" button, at the cost of one extra click.
- **Booking clicks by source:** would show which channel leads to your booking page.
- **Strictest option:** record nothing before "Accept all". Safest legally, but you would see far fewer visitors.

## Order of work

1. New counting, keeping the current live site working.
2. Banner and Insights screen.
3. Test: nothing saved before acceptance; the 24-hour boundary; mid-visit acceptance; returning; campaign tags; desktop and phone; page speed unaffected.
4. You publish; the privacy page text goes live at the same moment.
5. History cleanup, then a check of Insights against the records.

## Technical details

- The counting service is shared by preview and live, so it must accept old requests and ignore IDs sent without consent.
- Visit key: hash of a random daily salt, IP and user agent. Salts are server-only and purged after 48 hours; today's and yesterday's give a rolling 24 hours.
- One atomic, server-only database function finds or creates the visit and page read. New fields: visit, temporary key, consent state, returning flag, language. Full user agent and IP hash are no longer kept for people (also in the llms.txt logger).
- Browser, device and language come from request headers; country from the hosting network lookup. Screen size and time zone are no longer read.
- Consent: Lovable's standard consent module with Google Consent Mode defaults, so Lovable's analytics follows the choice.
- Visitor cookie: consent only, 12 months, renewed each visit, deleted on withdrawal.
- Remove `mh_visitor_id` and `tmc_attribution` storage.
- Page statistics, transitions, depth and source reports count by visit.
- One test per counting and consent rule; record the decision in `AGENTS.md`.
