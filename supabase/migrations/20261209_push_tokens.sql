-- Device tokens for the Marqit iOS/Android app (Apple/Google push), one row per player per platform.
-- The app saves its token here after the player allows notifications (app.js mqRegisterPushToken).
-- The send-push edge function reads this table with the service role and delivers to Apple's push service.
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  token text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, platform)
);

create index if not exists push_tokens_token_idx on public.push_tokens (token);

alter table public.push_tokens enable row level security;

create policy "push_tokens own select" on public.push_tokens
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push_tokens own insert" on public.push_tokens
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push_tokens own update" on public.push_tokens
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push_tokens own delete" on public.push_tokens
  for delete to authenticated using (user_id = (select auth.uid()));

comment on table public.push_tokens is 'Native app (iOS/Android) push device tokens, one per player per platform. Read by edge functions via the service role to send app notifications.';
