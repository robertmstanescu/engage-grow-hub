-- Page counting without saved IDs: the database part.
-- Lovable's agent runs this BEFORE the new `track-visitor` is deployed:
-- that function saves nothing while `analytics_allow_view` is missing.
-- It changes no saved row. Run twice, it ends in the same place.
--
-- 1. The flood limit. An address code lives in its own table, made with a
--    random key that changes every day (UTC). Both are deleted when the
--    day ends, so nothing here is older than 24 hours. It is never used
--    to count people and never copied to `unified_analytics_logs`.

create table if not exists public.analytics_daily_key (
  day date primary key,
  secret text not null
);

create table if not exists public.analytics_address_hits (
  day date not null,
  code text not null,
  hits integer not null default 1,
  primary key (day, code)
);

-- No policies on purpose: only the function below reads or writes these.
alter table public.analytics_daily_key enable row level security;
alter table public.analytics_address_hits enable row level security;
revoke all on public.analytics_daily_key from public, anon, authenticated;
revoke all on public.analytics_address_hits from public, anon, authenticated;

create or replace function public.analytics_forget_addresses()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.analytics_address_hits where day < (now() at time zone 'utc')::date;
  delete from public.analytics_daily_key where day < (now() at time zone 'utc')::date;
$$;

-- True while this address is under the day's limit. 1,000 page openings is
-- generous on purpose: a whole office can share one address, and the
-- busiest address so far reached 38 in a day.
create or replace function public.analytics_allow_view(p_address_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'utc')::date;
  todays_secret text;
  total integer;
begin
  if p_address_code is null or char_length(p_address_code) not between 1 and 128 then
    return false;
  end if;

  perform public.analytics_forget_addresses();

  insert into public.analytics_daily_key (day, secret)
    values (today, gen_random_uuid()::text || gen_random_uuid()::text)
    on conflict (day) do nothing;
  select secret into todays_secret from public.analytics_daily_key where day = today;

  insert into public.analytics_address_hits as h (day, code)
    values (today, encode(sha256(convert_to(todays_secret || p_address_code, 'UTF8')), 'hex'))
    on conflict (day, code) do update set hits = h.hits + 1
    returning h.hits into total;

  return total <= 1000;
end;
$$;

revoke all on function public.analytics_forget_addresses() from public, anon, authenticated;
revoke all on function public.analytics_allow_view(text) from public, anon, authenticated;
grant execute on function public.analytics_allow_view(text) to service_role;

-- A day without visitors must forget too, so a job runs at midnight UTC.
select cron.schedule(
  'forget-visitor-addresses-daily',
  '0 0 * * *',
  $$select public.analytics_forget_addresses()$$
);

-- 2. Insights, "Page detail": the label of our own link comes first, and
--    openings without a device or country are left out of those two lists.
--    Same name, same columns, same admin check as before.

create or replace function public.analytics_page_breakdown(
  p_path text,
  p_since timestamptz,
  p_until timestamptz,
  p_dimension text default 'referrer'
)
returns table(label text, visits bigint)
language sql
stable security definer
set search_path to 'public'
as $$
  select t.label, count(*)::bigint
  from (
    select case p_dimension
      when 'device' then l.device
      when 'browser' then l.browser
      when 'country' then l.country
      else case
        when coalesce(l.attribution->>'utm_source', '') <> '' then l.attribution->>'utm_source'
        when coalesce(l.search_engine, '') <> '' then l.search_engine
        when coalesce(l.referrer, '') = '' then 'Direct or unknown'
        else regexp_replace(regexp_replace(l.referrer, '^https?://', ''), '/.*$', '')
      end
    end as label
    from public.unified_analytics_logs l
    where public.is_admin(auth.uid())
      and l.is_bot = false
      and l.path = p_path
      and l.created_at >= p_since and l.created_at <= p_until
  ) t
  where t.label is not null
  group by 1
  order by 2 desc
  limit 25;
$$;
