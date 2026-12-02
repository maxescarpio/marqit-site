-- Clears the Supabase "function_search_path_mutable" warning.
-- Both functions only use built-in functions, so pinning the search path changes nothing for players.
alter function public.mq_teams_open() set search_path = public, pg_temp;
alter function public.profiles_clean_school() set search_path = public, pg_temp;
