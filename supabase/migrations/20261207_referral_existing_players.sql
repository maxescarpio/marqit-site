-- Existing players who tap a friend's invite link credit the recruiter once (200 each), same cap and rules as new players.
create or replace function public.claim_existing_friend_referral(p_ref uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_pts int := 200;
begin
  if v_me is null or p_ref is null or p_ref = v_me then return jsonb_build_object('awarded', false); end if;
  if not exists(select 1 from profiles where id = p_ref and coalesce(banned,false) = false) then return jsonb_build_object('awarded', false); end if;
  if coalesce((select banned from profiles where id = v_me), false) then return jsonb_build_object('awarded', false); end if;
  if exists(select 1 from profiles where id = v_me and referred_by_user_id is not null) then return jsonb_build_object('awarded', false); end if;
  if exists(select 1 from referral_bonus where referred_id = v_me) then return jsonb_build_object('awarded', false); end if;
  if exists(select 1 from referral_bonus where referrer_id = v_me and referred_id = p_ref) then return jsonb_build_object('awarded', false); end if;
  if not exists(select 1 from predictions where user_id = v_me) then return jsonb_build_object('awarded', false, 'pending', true); end if;
  if (select count(*) from referral_bonus where referrer_id = p_ref) >= 200 then return jsonb_build_object('awarded', false); end if;
  update profiles set referred_by_user_id = p_ref where id = v_me and referred_by_user_id is null;
  insert into referral_bonus(referred_id, referrer_id) values (v_me, p_ref) on conflict do nothing;
  if not found then return jsonb_build_object('awarded', false); end if;
  update streaks set total_points = total_points + v_pts where user_id in (v_me, p_ref);
  return jsonb_build_object('awarded', true, 'points', v_pts);
end $$;
grant execute on function public.claim_existing_friend_referral(uuid) to authenticated;
