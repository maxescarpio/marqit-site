-- Signup attribution.
--
-- Why: the database creates a profile the moment an account exists (handle_new_user), so the
-- browser's own profile insert always loses the race and the referral columns were never written.
-- Result: 64 shared cards, 0 signups credited, and the 200-point invite bonus never paid anyone.
--
-- This adds:
--   * profiles.landing_channel      where the visitor first came from (x, instagram, tiktok, share, ...)
--   * claim_signup_attribution()    called by attribution.js right after sign-in, for brand-new accounts only
--   * app_flags 'referral_credit'   OFF by default. While off, only the channel is recorded.
--                                   Turn it on to also record who referred the player, which makes the
--                                   existing claim_referral_bonus() start paying its 200 points.
alter table public.profiles add column if not exists landing_channel text;

insert into public.app_flags (key, enabled) values ('referral_credit', false) on conflict (key) do nothing;

create or replace function public.claim_signup_attribution(
  p_referrer uuid, p_card_type text, p_trigger text, p_channel text
) returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_me uuid := auth.uid();
  v_created timestamptz;
  v_cur_ref uuid;
  v_cur_channel text;
  v_referral boolean := false;
begin
  if v_me is null then return jsonb_build_object('ok', false); end if;

  select created_at, referred_by_user_id, landing_channel
    into v_created, v_cur_ref, v_cur_channel
    from profiles where id = v_me;
  if not found or v_created < now() - interval '1 day' then
    return jsonb_build_object('ok', false, 'reason', 'not_new');
  end if;

  if v_cur_channel is null and p_channel is not null and p_channel ~ '^[a-z0-9_.:-]{1,40}$' then
    update profiles set landing_channel = p_channel where id = v_me and landing_channel is null;
  end if;

  if p_referrer is not null
     and v_cur_ref is null
     and p_referrer <> v_me
     and coalesce((select enabled from app_flags where key = 'referral_credit'), false)
     and exists (select 1 from profiles where id = p_referrer and coalesce(banned, false) = false) then
    update profiles
       set referred_by_user_id = p_referrer,
           referred_by_card_type = case when p_card_type ~ '^[a-z_]{1,32}$' then p_card_type end,
           referred_by_trigger = case when p_trigger ~ '^[a-z_]{1,32}$' then p_trigger end
     where id = v_me and referred_by_user_id is null;
    v_referral := true;
  end if;

  return jsonb_build_object('ok', true, 'referral', v_referral);
end $$;

revoke all on function public.claim_signup_attribution(uuid, text, text, text) from public, anon;
grant execute on function public.claim_signup_attribution(uuid, text, text, text) to authenticated;
