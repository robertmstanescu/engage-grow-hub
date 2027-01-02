# Architecture rules

- Calendar frame heights follow the embed's container width, not the window; leave room for Google's appointment list and footer because cross-origin content cannot be auto-measured by the app.

- Embedded calendars use the shared ContactRow's full-width below-copy arrangement; introduction and stamp sit left, reach topics right on desktop and stacked on phones, regardless of legacy placement, so every page and future block stays consistent.

- Do not put `content-visibility: auto` on page rows: tested 22 Dec 2026, it saved only ~40-170 ms of throttled layout work, and smooth jumps to a section (the booking block) landed about 1,000px off because unrendered rows change height mid-scroll.

- Prerendered article image preloads must match BlogPost's cover src, never its social-preview image; restrict them to desktop so below-fold phone covers do not compete with initial content.

- Keep redirect records administrator-only and resolve public links through an exact-path lookup returning only destination and status; visitors must not receive the management list or its metadata.
- Issue and sign analytics visitor ids, view identifiers and engagement capabilities on the server; keep view receipts in memory, so no caller can choose whose records are updated.
- Public queries name their columns, and a new visitor-readable column needs its own grant: visitors hold column grants so private notes and drafts cannot be read directly.
- Public site content uses an explicit section allowlist; public global blocks must be referenced by live published content, while icon catalogues and storage listings remain administrator-only to avoid exposing unpublished material.
- Metered picture descriptions and search suggestions require a verified administrator session before processing input; diagnostic authentication-email logs omit recipients to protect personal data.
- The administrator-status function checks only the current account (or trusted service requests), so callers cannot enumerate other accounts.
- Scheduled blog updates retain their migration contract in the service's client type while database-generated definitions lag; never hand-edit generated integration files to repair this mismatch.
- Count visits in the database (one per person per 24 hours; `analytics_record_view`) and keep identifiers only after analytics consent in `lib/consent.ts`, so reports never depend on device storage and every page shares one consent answer.
- Row spacing comes from the single rhythm in `src/index.css` (`--row-half`), never per row or from saved row settings, so gaps stay even on every page.
