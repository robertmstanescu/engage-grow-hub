-- Visitor counting: one visit per person per 24 hours.
--
-- A visit starts at a person's first page and lasts 24 hours. Each page is
-- one read per visit. Before "Accept all" nothing identifies the person:
-- the 24 hours are held by a code made from the address and browser with a
-- random key that changes daily and is deleted (analytics_daily_salts), so
-- the address itself is never stored. Accepted visitors are recognised by
-- their visitor cookie, which is also how "returning" is known.

ALTER TABLE public.unified_analytics_logs
  ADD COLUMN IF NOT EXISTS visit_id uuid,
  ADD COLUMN IF NOT EXISTS visit_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS visit_key text,
  ADD COLUMN IF NOT EXISTS consent text,
  ADD COLUMN IF NOT EXISTS is_returning boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS language text;

CREATE INDEX IF NOT EXISTS unified_analytics_logs_visit_key_idx
  ON public.unified_analytics_logs (visit_key, created_at DESC) WHERE visit_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS unified_analytics_logs_visit_id_idx
  ON public.unified_analytics_logs (visit_id) WHERE visit_id IS NOT NULL;

COMMENT ON FUNCTION public.analytics_is_fleet(text, text, text) IS
  'DEPRECATED: replaced by analytics_record_view (visits are now counted per 24 hours)';

-- Daily random keys. Server only: row level security on, no policies.
CREATE TABLE IF NOT EXISTS public.analytics_daily_salts (
  day date PRIMARY KEY,
  salt text NOT NULL
);
GRANT ALL ON public.analytics_daily_salts TO service_role;
ALTER TABLE public.analytics_daily_salts ENABLE ROW LEVEL SECURITY;

-- Find or create the visit and the page read, in one locked step. Returns
-- only the view id (for the engagement receipt), never visitor records.
CREATE OR REPLACE FUNCTION public.analytics_record_view(p jsonb, p_now timestamptz DEFAULT now())
RETURNS TABLE (view_id uuid, recorded boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
#variable_conflict use_column
DECLARE
  v_ip text := coalesce(p->>'ip', '');
  v_ua text := left(coalesce(p->>'user_agent', ''), 500);
  v_path text := left(coalesce(nullif(p->>'path', ''), '/'), 500);
  v_category text := coalesce(nullif(p->>'category', ''), 'other');
  v_consent text := CASE WHEN p->>'consent' IN ('accepted', 'necessary') THEN p->>'consent' ELSE 'none' END;
  -- A visitor id is only ever kept for someone who accepted.
  v_visitor text := CASE WHEN p->>'consent' = 'accepted' THEN nullif(left(p->>'visitor_id', 64), '') END;
  v_is_bot boolean := coalesce((p->>'is_bot')::boolean, false);
  v_referrer text := nullif(left(p->>'referrer', 500), '');
  v_search text := nullif(left(p->>'search_engine', 50), '');
  v_attr jsonb := CASE WHEN jsonb_typeof(p->'attribution') = 'object' AND p->'attribution' <> '{}'::jsonb THEN p->'attribution' END;
  v_today date := (p_now AT TIME ZONE 'UTC')::date;
  v_key text;
  v_prev_key text;
  v_visit uuid;
  v_started timestamptz;
  v_returning boolean := false;
  v_row_id uuid;
  v_view uuid;
  v_has_source boolean := false;
  v_src_referrer text;
  v_src_search text;
  v_src_attr jsonb;
BEGIN
  INSERT INTO public.analytics_daily_salts (day, salt)
    VALUES (v_today, gen_random_uuid()::text || gen_random_uuid()::text)
    ON CONFLICT (day) DO NOTHING;

  IF v_ip = '' THEN
    v_key := gen_random_uuid()::text;
  ELSE
    SELECT encode(sha256(convert_to(s.salt || '|' || v_ip || '|' || v_ua, 'UTF8')), 'hex')
      INTO v_key FROM public.analytics_daily_salts s WHERE s.day = v_today;
    SELECT encode(sha256(convert_to(s.salt || '|' || v_ip || '|' || v_ua, 'UTF8')), 'hex')
      INTO v_prev_key FROM public.analytics_daily_salts s WHERE s.day = v_today - 1;
  END IF;

  -- Two beacons from the same person must not open two visits.
  PERFORM pg_advisory_xact_lock(hashtext(v_ip || '|' || v_ua));

  -- Cost protection on a public endpoint: at most 30 new rows a minute.
  IF (SELECT count(*) FROM public.unified_analytics_logs l
        WHERE l.visit_key = v_key AND l.created_at > p_now - interval '1 minute') >= 30 THEN
    RETURN QUERY SELECT NULL::uuid, false;
    RETURN;
  END IF;

  -- Known crawlers: every hit is stored as a machine, outside any visit.
  IF v_is_bot THEN
    v_view := gen_random_uuid();
    INSERT INTO public.unified_analytics_logs
      (is_bot, entity_name, view_id, engaged, path, category, referrer, search_engine,
       browser, device, country, country_source, user_agent, source, visit_key, created_at)
    VALUES
      (true, coalesce(nullif(p->>'bot_name', ''), 'Generic bot'), v_view, false, v_path, v_category,
       v_referrer, v_search, p->>'browser', p->>'device', p->>'country', p->>'country_source',
       v_ua, 'client', v_key, p_now);
    RETURN QUERY SELECT v_view, true;
    RETURN;
  END IF;

  -- The open visit (started less than 24 hours ago): by cookie first, then
  -- by today's or yesterday's code.
  IF v_visitor IS NOT NULL THEN
    SELECT l.visit_id, l.visit_started_at INTO v_visit, v_started
      FROM public.unified_analytics_logs l
      WHERE l.visitor_id = v_visitor AND l.visit_id IS NOT NULL
        AND l.visit_started_at > p_now - interval '24 hours'
      ORDER BY l.visit_started_at DESC LIMIT 1;
  END IF;
  IF v_visit IS NULL THEN
    SELECT l.visit_id, l.visit_started_at INTO v_visit, v_started
      FROM public.unified_analytics_logs l
      WHERE l.visit_key IN (v_key, v_prev_key) AND l.visit_id IS NOT NULL
        AND l.visit_started_at > p_now - interval '24 hours'
        AND (v_visitor IS NULL OR l.visitor_id IS NULL OR l.visitor_id = v_visitor)
      ORDER BY l.visit_started_at DESC LIMIT 1;
  END IF;
  IF v_visit IS NULL THEN
    v_visit := gen_random_uuid();
    v_started := p_now;
  END IF;

  IF v_visitor IS NOT NULL THEN
    v_returning := EXISTS (
      SELECT 1 FROM public.unified_analytics_logs l
      WHERE l.visitor_id = v_visitor AND l.visit_id IS DISTINCT FROM v_visit
        AND l.visit_started_at < v_started
    );
  END IF;

  -- One source per visit: the first page that had one.
  SELECT l.referrer, l.search_engine, l.attribution, true
    INTO v_src_referrer, v_src_search, v_src_attr, v_has_source
    FROM public.unified_analytics_logs l
    WHERE l.visit_id = v_visit AND (l.referrer IS NOT NULL OR l.attribution IS NOT NULL)
    ORDER BY l.created_at LIMIT 1;
  IF v_has_source IS NOT TRUE THEN
    v_src_referrer := v_referrer;
    v_src_search := v_search;
    v_src_attr := v_attr;
    IF v_referrer IS NOT NULL OR v_attr IS NOT NULL THEN
      UPDATE public.unified_analytics_logs l
        SET referrer = v_referrer, search_engine = v_search, attribution = v_attr
        WHERE l.visit_id = v_visit;
    END IF;
  END IF;

  -- An answer to the cookie banner covers the whole visit, including the
  -- pages read before it.
  IF v_consent <> 'none' THEN
    UPDATE public.unified_analytics_logs l
      SET consent = v_consent,
          visitor_id = coalesce(v_visitor, l.visitor_id),
          is_returning = CASE WHEN v_visitor IS NULL THEN l.is_returning ELSE v_returning END
      WHERE l.visit_id = v_visit;
  END IF;

  -- The same page again in this visit is the same read.
  SELECT l.id, l.view_id INTO v_row_id, v_view
    FROM public.unified_analytics_logs l
    WHERE l.visit_id = v_visit AND l.path = v_path
    ORDER BY l.created_at LIMIT 1;
  IF v_row_id IS NOT NULL THEN
    IF v_view IS NULL THEN
      v_view := gen_random_uuid();
      UPDATE public.unified_analytics_logs l SET view_id = v_view WHERE l.id = v_row_id;
    END IF;
    RETURN QUERY SELECT v_view, true;
    RETURN;
  END IF;

  v_view := gen_random_uuid();
  -- A new read starts as "No engagement"; the engagement beacon confirms a
  -- person. No address and no browser string are kept.
  INSERT INTO public.unified_analytics_logs
    (is_bot, entity_name, view_id, engaged, path, category, referrer, search_engine, attribution,
     browser, device, country, country_source, language, visitor_id, user_agent, source,
     visit_id, visit_started_at, visit_key, consent, is_returning, created_at)
  VALUES
    (true, 'No engagement', v_view, false, v_path, v_category, v_src_referrer, v_src_search, v_src_attr,
     p->>'browser', p->>'device', p->>'country', p->>'country_source', p->>'language', v_visitor, '', 'client',
     v_visit, v_started, v_key, v_consent, v_returning, p_now);

  -- Sixty different pages in a day is a crawler, however it looks.
  IF (SELECT count(*) FROM public.unified_analytics_logs l WHERE l.visit_id = v_visit) >= 60 THEN
    UPDATE public.unified_analytics_logs l
      SET is_bot = true, entity_name = 'Scanner (many pages)' WHERE l.visit_id = v_visit;
  END IF;

  RETURN QUERY SELECT v_view, true;
END;
$$;
REVOKE ALL ON FUNCTION public.analytics_record_view(jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_record_view(jsonb, timestamptz) TO service_role;

-- Daily housekeeping: drop old keys and codes, and records older than the
-- 14 months the privacy page promises.
CREATE OR REPLACE FUNCTION public.analytics_housekeeping(p_now timestamptz DEFAULT now())
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.analytics_daily_salts WHERE day < (p_now AT TIME ZONE 'UTC')::date - 1;
  UPDATE public.unified_analytics_logs SET visit_key = NULL
    WHERE visit_key IS NOT NULL AND created_at < p_now - interval '48 hours';
  DELETE FROM public.unified_analytics_logs WHERE created_at < p_now - interval '14 months';
  DELETE FROM public.unified_analytics_logs_archive_20260909 WHERE created_at < p_now - interval '14 months';
END;
$$;
REVOKE ALL ON FUNCTION public.analytics_housekeeping(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_housekeeping(timestamptz) TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('analytics-housekeeping-daily', '20 0 * * *', 'select public.analytics_housekeeping()');
  END IF;
END;
$$;

-- The existing reports count people and visits the new way. A person is the
-- accepted visitor id, otherwise the visit; older rows fall back as before.
CREATE OR REPLACE FUNCTION public.analytics_page_stats(p_since timestamptz, p_until timestamptz, p_traffic text DEFAULT 'human', p_country text DEFAULT NULL, p_category text DEFAULT NULL)
RETURNS TABLE(path text, views bigint, unique_visitors bigint, avg_duration numeric, avg_scroll numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT l.path,
         count(*)::bigint AS views,
         count(DISTINCT coalesce(l.visitor_id, l.visit_id::text, l.ip_hash))::bigint AS unique_visitors,
         round(avg(l.duration_seconds)::numeric, 1) AS avg_duration,
         round(avg(l.scroll_depth)::numeric, 1) AS avg_scroll
  FROM public.unified_analytics_logs l
  WHERE public.is_admin(auth.uid())
    AND l.created_at >= p_since AND l.created_at <= p_until
    AND (p_traffic = 'all' OR (p_traffic = 'human' AND l.is_bot = false) OR (p_traffic = 'bot' AND l.is_bot = true))
    AND (p_country IS NULL OR l.country = p_country)
    AND (p_category IS NULL OR l.category = p_category)
  GROUP BY l.path
  ORDER BY views DESC;
$function$;

CREATE OR REPLACE FUNCTION public.analytics_visitor_depth(p_since timestamptz, p_until timestamptz)
RETURNS TABLE(total_visitors bigint, multi_page_visitors bigint, avg_pages_per_visitor numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH per_visit AS (
    SELECT coalesce(l.visit_id::text, l.visitor_id, l.ip_hash) AS vid,
           count(DISTINCT l.path) AS pages
    FROM public.unified_analytics_logs l
    WHERE public.is_admin(auth.uid())
      AND l.is_bot = false
      AND l.created_at >= p_since AND l.created_at <= p_until
      AND coalesce(l.visit_id::text, l.visitor_id, l.ip_hash) IS NOT NULL
    GROUP BY 1
  )
  SELECT count(*)::bigint,
         count(*) FILTER (WHERE pages > 1)::bigint,
         round(coalesce(avg(pages), 0)::numeric, 2)
  FROM per_visit;
$function$;

CREATE OR REPLACE FUNCTION public.analytics_page_transitions(p_since timestamptz, p_until timestamptz, p_limit integer DEFAULT 12)
RETURNS TABLE(from_path text, to_path text, transitions bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH ordered AS (
    SELECT l.path,
           lead(l.path) OVER (PARTITION BY coalesce(l.visit_id::text, l.visitor_id, l.ip_hash) ORDER BY l.created_at) AS next_path
    FROM public.unified_analytics_logs l
    WHERE public.is_admin(auth.uid())
      AND l.is_bot = false
      AND l.created_at >= p_since AND l.created_at <= p_until
      AND coalesce(l.visit_id::text, l.visitor_id, l.ip_hash) IS NOT NULL
  )
  SELECT path, next_path, count(*)::bigint
  FROM ordered
  WHERE next_path IS NOT NULL AND next_path <> path
  GROUP BY 1, 2
  ORDER BY 3 DESC
  LIMIT p_limit;
$function$;

CREATE OR REPLACE FUNCTION public.analytics_page_trend(p_path text, p_since timestamptz, p_until timestamptz)
RETURNS TABLE(day date, views bigint, unique_visitors bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (l.created_at AT TIME ZONE 'UTC')::date AS day,
         count(*)::bigint,
         count(DISTINCT coalesce(l.visitor_id, l.visit_id::text, l.ip_hash))::bigint
  FROM public.unified_analytics_logs l
  WHERE public.is_admin(auth.uid())
    AND l.is_bot = false
    AND l.path = p_path
    AND l.created_at >= p_since AND l.created_at <= p_until
  GROUP BY 1
  ORDER BY 1;
$function$;

CREATE OR REPLACE FUNCTION public.analytics_page_breakdown(p_path text, p_since timestamptz, p_until timestamptz, p_dimension text DEFAULT 'referrer')
RETURNS TABLE(label text, visits bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT
    CASE p_dimension
      WHEN 'device' THEN coalesce(l.device, 'Unknown')
      WHEN 'browser' THEN coalesce(l.browser, 'Unknown')
      WHEN 'country' THEN coalesce(l.country, 'Unknown')
      ELSE CASE
        WHEN coalesce(l.attribution->>'utm_source', '') <> '' THEN l.attribution->>'utm_source'
        WHEN l.search_engine IS NOT NULL AND l.search_engine <> '' THEN l.search_engine
        WHEN l.referrer IS NULL OR l.referrer = '' OR l.referrer ~* '^https?://(www\.)?themagiccoffin\.com' THEN 'Direct / none'
        ELSE regexp_replace(regexp_replace(l.referrer, '^https?://', ''), '/.*$', '')
      END
    END AS label,
    count(*)::bigint
  FROM public.unified_analytics_logs l
  WHERE public.is_admin(auth.uid())
    AND l.is_bot = false
    AND l.path = p_path
    AND l.created_at >= p_since AND l.created_at <= p_until
  GROUP BY 1
  ORDER BY 2 DESC
  LIMIT 25;
$function$;
