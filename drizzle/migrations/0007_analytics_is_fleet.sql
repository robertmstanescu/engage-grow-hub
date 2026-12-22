CREATE OR REPLACE FUNCTION public.analytics_is_fleet(p_ip_hash text, p_user_agent text, p_visitor_id text DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN p_ip_hash IS NULL OR char_length(p_ip_hash) NOT BETWEEN 1 AND 128 THEN false
    ELSE (
      SELECT count(DISTINCT v) > 5 FROM (
        SELECT s.visitor_id AS v FROM (
          SELECT l.visitor_id
          FROM public.unified_analytics_logs l
          WHERE l.ip_hash = p_ip_hash
            AND l.user_agent = left(coalesce(p_user_agent, ''), 500)
            AND l.created_at >= now() - interval '1 day'
          LIMIT 200
        ) s
        WHERE s.visitor_id IS NOT NULL
        UNION ALL
        SELECT left(p_visitor_id, 128) WHERE p_visitor_id IS NOT NULL AND p_visitor_id <> ''
      ) ids
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.analytics_is_fleet(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.analytics_is_fleet(text, text, text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_is_fleet(text, text, text) TO service_role;