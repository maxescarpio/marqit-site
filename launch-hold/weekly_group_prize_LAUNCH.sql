-- Weekly Group Prize standings. READ-ONLY, ADDITIVE: one function, no tables, nothing stored.
-- NOT RUN YET. Run in the Supabase SQL editor only when the lawyer approves the rules.
-- Rules it mirrors: Mon-Sun ET week; groups of 2-4 members; Weekly Score = sum of member points
-- (100 per correct call, same as get_group_matchups); tie-break = earliest average pick time of day (ET).
-- Open items: bonus points (2X day, beat-the-crowd, drop bonus) are NOT included yet; roster snapshot
-- at Monday 12:00 a.m. is NOT built (uses current members); 18+ confirmation per member is NOT stored yet.
create or replace function public.get_weekly_group_prize_standings(p_week_start date default null)
 returns table(rank int, group_id uuid, name text, captain uuid, members bigint,
               weekly_score bigint, avg_pick_minute_of_day numeric, week_start date)
 language sql stable security definer set search_path to 'public'
as $function$
  with wk as (
    select coalesce(p_week_start, date_trunc('week', (now() at time zone 'America/New_York')::date)::date) as ws),
  sz as (
    select gm.group_id, count(*) as n
    from group_members gm join profiles pf on pf.id = gm.user_id and pf.banned = false
    group by gm.group_id),
  calls as (
    select gm.group_id,
           (q.correct_answer is not null and p.choice = q.correct_answer) as ok,
           extract(epoch from ((p.created_at at time zone 'America/New_York')::time)) / 60 as mins
    from group_members gm
    join profiles pf on pf.id = gm.user_id and pf.banned = false
    join predictions p on p.user_id = gm.user_id
    join daily_questions q on q.id = p.question_id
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
  where sz.n between 2 and 4
  group by g.id, g.name, g.created_by, sz.n
  order by 1;
$function$;
