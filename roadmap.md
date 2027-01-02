# Roadmap

- [ ] Fix the seven selected security findings (2 Jan 2027)
  - [x] Visitor ids signed by the server; invitations only to approved addresses (deployed)
  - [x] Private source notes hidden from visitors; version history written only by saves
  - [ ] Owner publishes, then remove visitors' read access to `work_items` draft columns (`draft_meta_title`, `draft_meta_description`, `draft_ai_summary`, `draft_case_rows`): revoke anon SELECT, grant the other columns, drop the authenticated published-read policy. Waits on publishing: the live case study page still reads every column

- [x] Fit the top section on a laptop screen, one even gap between rows, softer menu dropdown (30 Dec 2026, not published)

- [ ] Accurate visitor numbers, returning people and a clearer cookie banner (plan approved 30 Dec 2026)
  - [x] New counting: one visit per person per 24 hours, nothing identifying before "Accept all" (counting service deployed)
  - [x] Wide bottom cookie banner (code only)
  - [x] Insights: visits, returning people, page reads, campaigns, cookie answers, languages (code only)
  - [x] Counting and consent rule tests
  - [ ] Browser checks not yet run: banner and Insights at desktop and phone widths, nothing stored before acceptance, footer not covered, page speed; ARCHITECTURE.md still describes the old fleet rule and time-zone country
  - [ ] Owner publishes; update the privacy page text at the same moment
  - [ ] After publishing: clean past records (merge repeats within 24h, drop old IDs and address codes incl. the 2026-09-09 archive, 30-day locked backup), then check Insights against the records

- [x] Improve CLS from the 15–22 December visitor readings
  - [x] Measure page-level readings and reproduce the guides library jump
  - [x] Reserve loading space so booking content does not briefly appear above the library
  - [x] Verify slow-loading desktop and phone layouts and run the project gate
  - Controlled initial-load checks removed the booking-section jump at 1280px and 390px. All 714 unit tests, lint, production build and platform typechecks passed. Real-visitor CLS improvement awaits publication and new readings.

- [x] Arrange every calendar introduction and its Lid off stamp beside the reach-out topics, keeping page-specific wording
  - [x] Verify desktop and phone layouts on Home, a service page and a guide
  - [x] Run the full project gate

- [x] Apply the wide, below-text calendar layout everywhere, including new blocks
  - [x] Update shared rendering and verify home, service and guide calendars
  - [x] Run the full project gate

- [x] Give the booking calendar enough height and compare two below-text arrangements
  - [x] Verify the full calendar on desktop and phone and run the project gate
  - [x] Owner chose full-width calendar below left-aligned copy
  - [x] Apply the selected homepage layout without changing its words

- [x] Improve LCP from the 7–14 Dec visitor readings without changing the design
  - [x] Measure current page-level p75 and verify the earlier homepage preload
  - [x] Start desktop article cover downloads in prerendered HTML, using the live cover URL
  - [x] Run the project gate and compare article loading in desktop and phone Chromium
  - Desktop-only hint verified: one reused cover request; phone does not preload. Controlled desktop LCP 5.07s → 4.44s in the final pair (lab only); real-visitor impact awaits publication and more readings.

- [x] Improve real-visitor LCP (2–9 Dec 2026 baseline)
  - [x] Measure p75 and good-rate per metric and page from published-app Web Vitals
  - [x] Identify the homepage LCP element and its loading delay
  - [x] Apply a targeted optimisation without changing content or design
  - [x] Run focused checks plus `npm run check`, then verify the homepage in-browser

- [x] Fix only the eleven selected security findings; verify public pages and administrator tools, then update their scan status.

- [x] Fix the selected redirect-record exposure only; verify public link resolution and administrator management.

- [ ] Redesign themagiccoffin.com per `docs/redesign/00-HANDOVER.md` — plan approved first, then build in per-page bundles (see `.lovable/plan.md`)
  - [x] Phase 1: Wiring faults
  - [x] Phase 2: Foundations (tokens, six pillars, box variants, chrome)
  - [ ] Phase 3: Portfolio groundwork (work_items/proof_points tables, admin Work destination, WorkCard, work_teaser) so a portfolio page is added easily
  - [ ] Phase 4+: Page bundles, one at a time (Home, Services index, service pages, About, Blog index, Blog post, Privacy), each with empty text diff
  - [ ] World map row
  - [ ] Visual suite + baselines
  - [ ] Phase 7: quality check + break test before publishing
- [ ] Open: publish draft page `pay-transparency-check`? (asked, unanswered)
- [ ] Open: make missing-alt-text a warning instead of a hard publish block? (offered, unanswered)
- [ ] Open: move scheduled publishing to every 15 min? (offered, unanswered)

- [ ] Redesign every page to match the mockups exactly, keeping the current copy (in progress: homepage first, then services, about, service pages)
