-- IndexNow for changes that no admin click makes (11 Dec 2026).
--
-- Publishing in the admin already pings IndexNow from the browser
-- (`notifyIndexNow`), but only from the live host. These go live without
-- a click there, so Bing never heard about them (none pinged 6 to 11 Dec):
--   * a new blog post, page or Work piece whose `publish_at` arrives
--     (run_scheduled_publishing, every 5 minutes);
--   * a scheduled update to a live blog post (apply_due_blog_post_updates,
--     hourly at :05), which sets `revised_at`;
--   * a page or Work piece published from the Lovable preview host.
-- This job runs hourly at :10, finds what went live since its last run and
-- sends those addresses to IndexNow, plus the list page each one sits on.
-- A page pinged twice (also by the browser) is harmless.
--
-- The key is public by design: it is served at /<key>.txt (public/ in the
-- repo), which is how IndexNow checks that we own the host.

create or replace function public.ping_indexnow_scheduled()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  site constant text := 'https://themagiccoffin.com';
  index_key constant text := '9f4c1e7a2b8d4e6f9a0c3b5d7e1f2a4b';
  since timestamptz;
  run_at timestamptz := now();
  paths text[];
begin
  -- Watermark of the last run, so no change falls between two runs.
  select value::timestamptz into since
    from public.internal_settings where key = 'indexnow_last_run';
  since := coalesce(since, run_at - interval '1 hour');

  select coalesce(array_agg(distinct p), '{}') into paths from (
    -- Blog: went live, or a scheduled update was applied.
    select '/blog/' || slug || '/' as p from public.blog_posts
      where status = 'published'
        and (published_at > since and published_at <= run_at
             or revised_at > since and revised_at <= run_at)
    union all
    select '/blog/' from public.blog_posts
      where status = 'published' and published_at > since and published_at <= run_at
    -- CMS pages and Work pieces: any live one saved or published since
    -- the last run (scheduled publishing stamps updated_at too). Same paths
    -- as cmsPagePath(): services and guides at the root, the rest under /p/.
    union all
    select case
             when slug in ('services', 'guides') or slug like 'services/%' or slug like 'guides/%'
               then '/' || slug || '/'
             else '/p/' || slug || '/'
           end
      from public.cms_pages
      where status = 'published' and updated_at > since and updated_at <= run_at
    union all
    select '/work/' || slug || '/' from public.work_items
      where status = 'published' and updated_at > since and updated_at <= run_at
    union all
    select '/work/' from public.work_items
      where status = 'published' and published_at > since and published_at <= run_at
  ) s;

  if array_length(paths, 1) > 0 then
    perform net.http_post(
      url := 'https://api.indexnow.org/indexnow',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object(
        'host', 'themagiccoffin.com',
        'key', index_key,
        'keyLocation', site || '/' || index_key || '.txt',
        'urlList', (select jsonb_agg(site || x) from unnest(paths) x)
      )
    );
  end if;

  insert into public.internal_settings (key, value, updated_at)
    values ('indexnow_last_run', run_at::text, run_at)
    on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at;

  return coalesce(array_length(paths, 1), 0);
end;
$$;

revoke all on function public.ping_indexnow_scheduled() from public, anon, authenticated;

select cron.schedule(
  'indexnow-scheduled-hourly',
  '10 * * * *',
  $$select public.ping_indexnow_scheduled()$$
);
