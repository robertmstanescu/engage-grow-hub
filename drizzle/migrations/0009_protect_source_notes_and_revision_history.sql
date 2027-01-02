-- Visitors read published statistics, never their private source notes.
REVOKE SELECT ON public.proof_points FROM anon;
GRANT SELECT (id, value, label, approved, pillars, sort_order) ON public.proof_points TO anon;
-- Column rights cannot tell an admin from another signed-in account; admins
-- keep reading through "Admins can read all proof points".
DROP POLICY IF EXISTS "Authenticated can read approved proof points" ON public.proof_points;

-- Version history is written only by the database's own save triggers, which
-- set the author and time themselves.
DROP POLICY IF EXISTS "Admins can insert revisions" ON public.page_revisions;
REVOKE INSERT, UPDATE ON public.page_revisions FROM anon, authenticated;