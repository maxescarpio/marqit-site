-- Referral ladder: invites keep paying after a group is full.
-- ADDITIVE. Points are personal only (tiers and badges). They never count toward the weekly prize,
-- which is 100 points per correct call and nothing else.
--   * Invite cap raised from 25 to 200 so the ladder can keep going.
--   * Milestone bonuses at 3, 10, 25, 50 and 100 friends.
--   * +100 to the recruiter when a recruited friend reaches a 7-day streak.
--   * Weekly top recruiters (Mon-Sun, ET) and a preview for the invite landing banner.

create table if not exists public.referral_milestones (
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  milestone int not null,
  points int not null,
  awarded_at timestamptz not null default now(),
  primary key (referrer_id, milestone)
);
alter table public.referral_milestones enable row level security;

create table if not exists public.referral_streak_bonus (
  referred_id uuid primary key references public.profiles(id) on delete cascade,
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  points int not null default 100,
  awarded_at timestamptz not null default now()
);
alter table public.referral_streak_bonus enable row level security;

-- Same as before, only the cap moves from 25 to 200 invites.
create or replace function public.claim_referral_bonus()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_ref uuid; v_pts int := 200;
begin
  if v_me is null then return jsonb_build_object('awarded', false); end if;
  select referred_by_user_id into v_ref from profiles where id = v_me;
  if v_ref is null or v_ref = v_me then return jsonb_build_object('awarded', false); end if;
  if exists(select 1 from referral_bonus where referred_id = v_me) then return jsonb_build_object('awarded', false); end if;
  if not exists(select 1 from predictions where user_id = v_me) then return jsonb_build_object('awarded', false); end if;
  if coalesce((select banned from profiles where id = v_ref), false) then return jsonb_build_object('awarded', false); end if;
  if (select count(*) from referral_bonus where referrer_id = v_ref) >= 200 then return jsonb_build_object('awarded', false); end if;
  insert into referral_bonus(referred_id, referrer_id) values (v_me, v_ref) on conflict do nothing;
  if not found then return jsonb_build_object('awarded', false); end if;
  update streaks set total_points = total_points + v_pts where user_id in (v_me, v_ref);
  return jsonb_build_object('awarded', true, 'points', v_pts);
end $$;
grant execute on function public.claim_referral_bonus() to authenticated;

-- Run by the recruiter (safe to call as often as you like): pays any milestone reached
-- and any 7-day-streak bonus not yet paid. Returns what was just paid.
create or replace function public.claim_referral_rewards()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_n int; m int; mp int; v_new_m int := 0; v_new_s int := 0; r record;
begin
  if v_me is null then return jsonb_build_object('milestone_points', 0, 'streak_points', 0); end if;
  if coalesce((select banned from profiles where id = v_me), false) then
    return jsonb_build_object('milestone_points', 0, 'streak_points', 0);
  end if;
  select count(*) into v_n from referral_bonus where referrer_id = v_me;
  for m, mp in select * from (values (3, 300), (10, 1000), (25, 2500), (50, 5000), (100, 10000)) as t(m, mp) loop
    if v_n >= m then
      insert into referral_milestones(referrer_id, milestone, points) values (v_me, m, mp) on conflict do nothing;
      if found then v_new_m := v_new_m + mp; end if;
    end if;
  end loop;
  for r in
    select rb.referred_id from referral_bonus rb
    join streaks s on s.user_id = rb.referred_id
    join profiles p on p.id = rb.referred_id
    where rb.referrer_id = v_me and coalesce(p.banned, false) = false
      and greatest(coalesce(s.current_streak, 0), coalesce(s.longest_streak, 0)) >= 7
      and not exists (select 1 from referral_streak_bonus b where b.referred_id = rb.referred_id)
  loop
    insert into referral_streak_bonus(referred_id, referrer_id, points) values (r.referred_id, v_me, 100) on conflict do nothing;
    if found then v_new_s := v_new_s + 100; end if;
  end loop;
  if v_new_m + v_new_s > 0 then
    update streaks set total_points = total_points + v_new_m + v_new_s where user_id = v_me;
  end if;
  return jsonb_build_object('milestone_points', v_new_m, 'streak_points', v_new_s);
end $$;
grant execute on function public.claim_referral_rewards() to authenticated;

-- My ladder: friends joined, everything earned from invites, and the next step.
create or replace function public.get_my_referral_ladder()
returns table(friends bigint, points_earned bigint, next_milestone int, next_points int, streak_friends bigint)
language sql stable security definer set search_path = public as $$
  with f as (select count(*) as n from referral_bonus where referrer_id = auth.uid()),
  ms as (select coalesce(sum(points), 0) as p from referral_milestones where referrer_id = auth.uid()),
  sb as (select count(*) as n, coalesce(sum(points), 0) as p from referral_streak_bonus where referrer_id = auth.uid()),
  nx as (select m, mp from (values (3, 300), (10, 1000), (25, 2500), (50, 5000), (100, 10000)) as t(m, mp)
         where m > (select n from f) order by m limit 1)
  select f.n, f.n * 200 + ms.p + sb.p, (select m from nx), (select mp from nx), sb.n
  from f, ms, sb;
$$;
grant execute on function public.get_my_referral_ladder() to authenticated;

-- Top recruiters this week (Mon-Sun, Eastern). Names and counts only.
create or replace function public.get_top_recruiters(p_limit int default 3)
returns table(username text, friends bigint)
language sql stable security definer set search_path = public as $$
  select p.username, count(*) as friends
  from referral_bonus rb
  join profiles p on p.id = rb.referrer_id and coalesce(p.banned, false) = false
  where rb.awarded_at >= (date_trunc('week', (now() at time zone 'America/New_York')) at time zone 'America/New_York')
  group by p.username
  order by count(*) desc, min(rb.awarded_at) asc
  limit greatest(1, least(coalesce(p_limit, 3), 10));
$$;
grant execute on function public.get_top_recruiters(int) to anon, authenticated;

-- For the "a friend invited you" banner on the landing page. Returns only a username and a group name.
create or replace function public.get_invite_preview(p_ref text default null, p_group text default null)
returns table(inviter text, group_name text)
language plpgsql stable security definer set search_path = public as $$
declare v_inviter text; v_group text; v_creator text;
begin
  if p_ref is not null and p_ref ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select username into v_inviter from profiles where id = p_ref::uuid and coalesce(banned, false) = false;
  end if;
  if p_group is not null and p_group ~ '^[A-Za-z0-9_-]{1,32}$' then
    select g.name, pr.username into v_group, v_creator
      from groups g left join profiles pr on pr.id = g.created_by and coalesce(pr.banned, false) = false
      where g.invite_code = p_group limit 1;
    if v_inviter is null then v_inviter := v_creator; end if;
  end if;
  return query select v_inviter, v_group;
end $$;
grant execute on function public.get_invite_preview(text, text) to anon, authenticated;

-- Update applied later the same day (migration referral_ladder_more_milestones): milestones are now 3, 5, 10, 15, 25, 50, 100
-- (300, 500, 1000, 1500, 2500, 5000, 10000). claim_referral_rewards() and get_my_referral_ladder() use that list.
