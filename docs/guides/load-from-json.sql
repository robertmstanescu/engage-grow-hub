-- Load the free guides from docs/guides/guides.json through pg_net, for when
-- guides.sql is too large for the builder's query tool. Same effect as
-- guides.sql: every page upserted, live and draft columns, published.
--
-- Step 1: ask for the file (returns a request id).
--   SELECT net.http_get('https://raw.githubusercontent.com/robertmstanescu/engage-grow-hub/main/docs/guides/guides.json') AS id;
-- Step 2: a few seconds later, run the block below with that id in place of :id.
WITH src AS (
  SELECT content::jsonb AS pages
  FROM net._http_response
  WHERE id = :id AND status_code = 200
), p AS (
  SELECT x->>'slug' AS slug, x->>'title' AS title, x->>'metaTitle' AS mt,
         x->>'metaDescription' AS md, x->>'aiSummary' AS ai, x->>'ogImage' AS og,
         x->'rows' AS rows
  FROM src, jsonb_array_elements(src.pages) AS x
)
INSERT INTO public.cms_pages (slug, title, template_type, status, page_rows, draft_page_rows, meta_title, draft_meta_title, meta_description, draft_meta_description, ai_summary, draft_ai_summary, og_image, draft_og_image)
SELECT slug, title, 'blank', 'published', rows, rows, mt, mt, md, md, ai, ai, og, og FROM p
ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, status = 'published', page_rows = EXCLUDED.page_rows, draft_page_rows = EXCLUDED.draft_page_rows, meta_title = EXCLUDED.meta_title, draft_meta_title = EXCLUDED.draft_meta_title, meta_description = EXCLUDED.meta_description, draft_meta_description = EXCLUDED.draft_meta_description, ai_summary = EXCLUDED.ai_summary, draft_ai_summary = EXCLUDED.draft_ai_summary, og_image = EXCLUDED.og_image, draft_og_image = EXCLUDED.draft_og_image, updated_at = now();
