-- Admin-only player counts for the Growth tab in admin.html.
-- Read-only. Returns counts only (registered, active today, active by day and by week). Applied to the live project on 2026-12-01.
create or replace function public.admin_growth_stats()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  admin_id uuid := public.get_admin_user_id();
  today_et date := (now() at time zone 'America/New_York')::date;
  r jsonb;
begin
  if auth.uid() is null or admin_id is null or auth.uid() <> admin_id then
    raise exception 'Not authorized';
  end if;

  select jsonb_build_object(
    'registered', (select count(*) from profiles where coalesce(banned,false) = false),
    'new_7d', (select count(*) from profiles where coalesce(banned,false) = false and created_at > now() - interval '7 days'),
    'dau_today', (select count(distinct p.user_id) from predictions p join profiles pr on pr.id = p.user_id
                  where coalesce(pr.banned,false) = false and (p.created_at at time zone 'America/New_York')::date = today_et),
    'wau_7d', (select count(distinct p.user_id) from predictions p join profiles pr on pr.id = p.user_id
               where coalesce(pr.banned,false) = false and p.created_at > now() - interval '7 days'),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('d', d::text, 'n', n) order by d)
              from (select gs::date as d,
                           (select count(distinct p.user_id) from predictions p join profiles pr on pr.id = p.user_id
                            where coalesce(pr.banned,false) = false and (p.created_at at time zone 'America/New_York')::date = gs::date) as n
                    from generate_series(today_et - 13, today_et, interval '1 day') gs) x), '[]'::jsonb),
    'weekly', coalesce((select jsonb_agg(jsonb_build_object('week_start', w::text, 'n', n) order by w)
              from (select (date_trunc('week', today_et::timestamp) - (k * interval '7 days'))::date as w,
                           (select count(distinct p.user_id) from predictions p join profiles pr on pr.id = p.user_id
                            where coalesce(pr.banned,false) = false
                              and (p.created_at at time zone 'America/New_York')::date >= (date_trunc('week', today_et::timestamp) - (k * interval '7 days'))::date
                              and (p.created_at at time zone 'America/New_York')::date <  (date_trunc('week', today_et::timestamp) - (k * interval '7 days'))::date + 7) as n
                    from generate_series(0, 5) k) y), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

revoke all on function public.admin_growth_stats() from public, anon;
grant execute on function public.admin_growth_stats() to authenticated;
