-- Visitors read published work pieces, never the text still waiting to be
-- published (draft_meta_title, draft_meta_description, draft_ai_summary,
-- draft_case_rows). A new visitor-readable column needs its own grant here.
REVOKE SELECT ON public.work_items FROM anon;
GRANT SELECT (
  id, slug, type, pillar, title, summary, metric, metric_label, proof_point_id,
  card_style, pull_line, honesty_label, role_title, year, tags, cover_image,
  cover_image_alt, gallery, link_out, has_case_study, case_rows, case_proof_ids,
  featured_home, sort_order, status, published_at, publish_at, expiry_at,
  meta_title, meta_description, og_image, ai_summary, created_at, updated_at
) ON public.work_items TO anon;
-- Column rights cannot tell an admin from another signed-in account; admins
-- keep reading through "Admins can read all work items".
DROP POLICY IF EXISTS "Authenticated can read published work items" ON public.work_items;