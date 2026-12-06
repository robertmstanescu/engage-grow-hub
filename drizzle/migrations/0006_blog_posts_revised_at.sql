alter table public.blog_posts add column if not exists revised_at timestamptz;

GRANT SELECT (revised_at) ON public.blog_posts TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.apply_due_blog_post_updates()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      ai_summary       = case when u.changes ? 'ai_summary' then u.changes->>'ai_summary' else p.ai_summary end,
      revised_at       = now()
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
$function$
