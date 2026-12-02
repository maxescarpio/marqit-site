-- Weekly Group Prize: roster lock. ADDITIVE. NOT RUN. Run only when the prize is turned on.
-- 18+ is already stored: profiles.age_confirmed (true for all current players, required at signup).
-- 1) A table that freezes who is in each group for a week (rosters lock Monday 12:00 a.m. ET).
create table if not exists public.weekly_group_rosters (
  week_start date not null,
  group_id   uuid not null references public.groups(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  locked_at  timestamptz not null default now(),
  primary key (week_start, group_id, user_id)
);
alter table public.weekly_group_rosters enable row level security; -- no policies: read only through the functions below

-- 2) Freeze rosters for a week: groups of 2-4 eligible members (18+, not banned). Safe to run twice.
create or replace function public.lock_weekly_group_rosters(p_week_start date default null)
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare ws date := coalesce(p_week_start, date_trunc('week', (now() at time zone 'America/New_York')::date)::date); n int;
begin
  insert into weekly_group_rosters(week_start, group_id, user_id)
  select ws, gm.group_id, gm.user_id
  from group_members gm
  join profiles pf on pf.id = gm.user_id and pf.banned = false and pf.age_confirmed = true
  where gm.group_id in (
    select g2.group_id from group_members g2
    join profiles p2 on p2.id = g2.user_id and p2.banned = false and p2.age_confirmed = true
    group by g2.group_id having count(*) between 2 and 4)
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $function$;
revoke all on function public.lock_weekly_group_rosters(date) from public, anon, authenticated;

-- 3) Schedule it (needs pg_cron): Monday 05:00 UTC = 12:00 a.m. ET (midnight EST; 1:00 a.m. EDT). Run lock_weekly_group_rosters() once by hand for the first week.
-- select cron.schedule('weekly-group-roster-lock', '0 5 * * 1', $$select public.lock_weekly_group_rosters()$$);

-- 4) Standings that count ONLY the frozen roster. Replaces get_weekly_group_prize_standings once this file is run.
create or replace function public.get_weekly_group_prize_standings(p_week_start date default null)
 returns table(rank int, group_id uuid, name text, captain uuid, members bigint,
               weekly_score bigint, avg_pick_minute_of_day numeric, week_start date)
 language sql stable security definer set search_path to 'public'
as $function$
  with wk as (
    select coalesce(p_week_start, date_trunc('week', (now() at time zone 'America/New_York')::date)::date) as ws),
  ro as (
    select r.group_id, r.user_id from weekly_group_rosters r join wk on r.week_start = wk.ws),
  sz as (select group_id, count(*) as n from ro group by group_id),
  calls as (
    select ro.group_id,
           (q.correct_answer is not null and p.choice = q.correct_answer) as ok,
           extract(epoch from ((p.created_at at time zone 'America/New_York')::time)) / 60 as mins
    from ro
    join predictions p on p.user_id = ro.user_id
    join daily_questions q on q.id = p.question_id and coalesce(q.voided, false) = false
    cross join wk
    where q.question_date >= wk.ws and q.question_date < wk.ws + 7)
  select (row_number() over (order by (count(*) filter (where c.ok)) * 100 desc,
                                      avg(c.mins) asc, g.id))::int,
         g.id, g.name, g.created_by, sz.n,
         (count(*) filter (where c.ok)) * 100,
         round(avg(c.mins)::numeric, 1),
         (select ws from wk)
  from calls c
  join groups g on g.id = c.group_id
  join sz on sz.group_id = g.id
  group by g.id, g.name, g.created_by, sz.n
  order by 1;
$function$;
-- Notes: scoring is 100 per correct call (bonus points not counted); voided questions are skipped.
-- Tie after score and average pick time is broken by group id here; the rules say random, so draw it by hand if it happens.
