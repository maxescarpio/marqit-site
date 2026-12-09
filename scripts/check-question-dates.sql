-- Run before and after adding any daily_questions. Lists every question whose event date
-- (the first "Month D, YYYY" in resolution_criteria) is NOT the question_date. Expect zero rows.
-- Each slate must be about events that happen ON that day (Eastern time).
select question_date, slot, left(question_text, 80) as question,
       to_date((m)[1] || ' ' || (m)[2] || ' ' || (m)[3], 'FMMonth FMDD YYYY') as event_date
from (
  select *, regexp_match(resolution_criteria,
    '(January|February|March|April|May|June|July|August|September|October|November|December) ([0-9]{1,2}), ([0-9]{4})') as m
  from daily_questions
  where question_date >= current_date - 1
) t
where m is not null
  and to_date((m)[1] || ' ' || (m)[2] || ' ' || (m)[3], 'FMMonth FMDD YYYY') <> question_date
order by question_date, slot;
