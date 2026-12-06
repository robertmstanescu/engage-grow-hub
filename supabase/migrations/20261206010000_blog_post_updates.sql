-- Scheduled updates for LIVE blog posts (owner, 5 Dec 2026).
--
-- A live post's text normally changes the moment it is saved. A row here
-- holds a later version of the post's words and the time it should go
-- live; until then readers keep seeing the current version. Once an hour
-- (at five past) pg_cron applies the updates that are due: the post's fields are
-- replaced, the BEFORE UPDATE triggers stamp updated_at (the BlogPosting
-- dateModified) to that moment, and the row is marked applied.
--
-- Only these fields can be scheduled: title, excerpt, content, meta_title,
-- meta_description, ai_summary. A key missing from `changes` keeps the
-- post's current value. A post that is no longer published is skipped and
-- the update is marked failed, so a scheduled edit never revives a post.

create table if not exists public.blog_post_updates (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  publish_at timestamptz not null,
  changes jsonb not null check (jsonb_typeof(changes) = 'object'),
  note text,
  status text not null default 'pending'
    check (status in ('pending', 'applied', 'cancelled', 'failed')),
  applied_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create index if not exists blog_post_updates_due_idx
  on public.blog_post_updates (status, publish_at);
create index if not exists blog_post_updates_post_idx
  on public.blog_post_updates (post_id);

alter table public.blog_post_updates enable row level security;

-- Table access for signed-in users (RLS below limits it to admins) and the
-- service role; anonymous visitors get none.
revoke all on public.blog_post_updates from anon;
grant select, insert, update, delete on public.blog_post_updates to authenticated;
grant all on public.blog_post_updates to service_role;

create policy "Admins manage scheduled blog updates"
  on public.blog_post_updates
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create or replace function public.apply_due_blog_post_updates()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  u record;
  applied integer := 0;
begin
  for u in
    select * from public.blog_post_updates
    where status = 'pending' and publish_at <= now()
    order by publish_at
    for update skip locked
  loop
    update public.blog_posts p set
      title            = coalesce(u.changes->>'title', p.title),
      excerpt          = case when u.changes ? 'excerpt' then u.changes->>'excerpt' else p.excerpt end,
      content          = coalesce(u.changes->>'content', p.content),
      meta_title       = case when u.changes ? 'meta_title' then u.changes->>'meta_title' else p.meta_title end,
      meta_description = case when u.changes ? 'meta_description' then u.changes->>'meta_description' else p.meta_description end,
      ai_summary       = case when u.changes ? 'ai_summary' then u.changes->>'ai_summary' else p.ai_summary end
    where p.id = u.post_id and p.status = 'published';

    if found then
      update public.blog_post_updates
        set status = 'applied', applied_at = now(), error = null
        where id = u.id;
      applied := applied + 1;
    else
      update public.blog_post_updates
        set status = 'failed', error = 'The post is no longer published.'
        where id = u.id;
    end if;
  end loop;
  return applied;
end;
$$;

revoke all on function public.apply_due_blog_post_updates() from public, anon, authenticated;

-- Hourly is enough: updates go out at most one a day, and a sub-hourly
-- job needs a separate review in the builder.
select cron.schedule(
  'apply-blog-post-updates-hourly',
  '5 * * * *',
  $$select public.apply_due_blog_post_updates()$$
);
