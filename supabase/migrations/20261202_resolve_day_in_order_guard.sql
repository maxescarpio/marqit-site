-- resolve_day assumes days are scored oldest first. On 2026-12-01 four days
-- (Nov 27-30) were scored newest first, which reset several players' streaks.
-- This patches the live function so it refuses to score a day while an earlier
-- day from the last 7 days that has questions is still unscored.
-- (Older gaps, e.g. 2026-09-16 and 2026-09-18, are ignored on purpose.)
--
-- Written as a patch over the deployed definition so the owner check and
-- everything else in the function stay exactly as they are.
do $migration$
declare
  def text;
  guard text := $g$
  if exists (
    select 1 from public.daily_questions dq
    where dq.question_date < target_date
      and dq.question_date >= target_date - 7
      and not exists (select 1 from public.day_resolutions r where r.target_date = dq.question_date)
  ) then
    raise exception 'Score the earlier days first. A day before % still has no scoring run, and scoring out of order breaks streaks.', target_date;
  end if;

$g$;
  marker text := E'  if not exists (select 1 from public.daily_questions where question_date = target_date) then';
begin
  select pg_get_functiondef('public.resolve_day(date)'::regprocedure) into def;
  if position('Score the earlier days first' in def) > 0 then
    return; -- already patched
  end if;
  if position(marker in def) = 0 then
    raise exception 'resolve_day changed shape; patch not applied';
  end if;
  def := replace(def, marker, guard || marker);
  execute def;
end
$migration$;
