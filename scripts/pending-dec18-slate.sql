-- Friday Dec 18 slate (owner approved Dec 15). Run in Supabase when the connection is back.
-- Replaces any Dec 18 rows that have no votes. Then run scripts/check-question-dates.sql (expect zero rows).
-- Photos: still to do (Indiana = Josh Hoover; Doomsday questions have none yet).
begin;

delete from question_insights where question_id in (select id from daily_questions where question_date='2026-12-18' and not exists (select 1 from predictions p where p.question_id=daily_questions.id) and not exists (select 1 from guest_predictions g where g.question_id=daily_questions.id));
delete from question_visuals where question_id in (select id from daily_questions where question_date='2026-12-18' and not exists (select 1 from predictions p where p.question_id=daily_questions.id) and not exists (select 1 from guest_predictions g where g.question_id=daily_questions.id));
delete from daily_questions where question_date='2026-12-18' and not exists (select 1 from predictions p where p.question_id=daily_questions.id) and not exists (select 1 from guest_predictions g where g.question_id=daily_questions.id);

insert into daily_questions (question_date, category, question_text, lock_time, slot, resolution_criteria) values
('2026-12-18','pop_culture','Will Avengers: Doomsday earn more than $185 million on opening day?','2026-12-19 00:00:00+00',1,
 'Resolves YES if Avengers: Doomsday''s domestic (US and Canada) opening day gross, including Thursday night previews, is more than $185 million for Friday, December 18, 2026, per the studio''s or Box Office Mojo''s reported figure (studio estimates count if no actuals are out by Sunday). Resolves NO if it is $185 million or less. Voided if the film does not open in US theaters that day.'),
('2026-12-18','sports','Will Indiana defeat BYU in the first round of the College Football Playoff?','2026-12-19 00:00:00+00',2,
 'Resolves YES if the Indiana Hoosiers defeat the BYU Cougars on Friday, December 18, 2026 (8:00 PM ET kickoff, LaVell Edwards Stadium, Provo, ESPN) per the official NCAA final score (overtime counts). Resolves NO if BYU wins. Voided if the game is postponed, canceled or not played that day.'),
('2026-12-18','pop_culture','Will Avengers: Doomsday have a Rotten Tomatoes Popcornmeter of 90% or higher on Friday night?','2026-12-19 00:00:00+00',3,
 'Resolves YES if Avengers: Doomsday shows a Rotten Tomatoes Popcornmeter (audience score) of 90% or higher on its Rotten Tomatoes page at 11:59 PM Eastern on Friday, December 18, 2026. Resolves NO if it is 89% or lower or has no Popcornmeter by then. Voided if the film does not open in US theaters that day.');

insert into question_insights (question_id, bullets, status, source, lean_yes_pct, lean_basis, reviewed_at)
select id, jsonb_build_array(
 'Spider-Man: Brand New Day set the record at $169.8 million on opening day, including $72 million in previews. $185 million would top it by about $15 million.',
 'One forum tracker forecasts about $120 million in Thursday previews and $205 million on opening day. This helps YES.',
 'US advance ticket sales passed $100 million before opening. This helps YES.',
 'Box Office Pro''s $370 million low end is about $175 million on day one at Brand New Day''s split. This helps NO.',
 'Dune: Part Three opens the same day and takes some screens and audience. This helps NO slightly.'),
 'approved','claude',50,'Marqit estimate: Box Office Pro forecasts a $370 to $400 million weekend, which at Brand New Day''s split puts opening day near $175 to $190 million.', now()
from daily_questions where question_date='2026-12-18' and slot=1;

insert into question_insights (question_id, bullets, status, source, lean_yes_pct, lean_basis, reviewed_at)
select id, jsonb_build_array(
 'Indiana at BYU is close to a coin flip, with BYU a 1.5-point favorite at home.',
 'Indiana is 11-2 and won the Big Ten, and its defense allows 14.4 points a game. This helps YES.',
 'Quarterback Josh Hoover has dealt with a shoulder injury and was benched at times, and threw for only 115 yards in the Big Ten title game. This helps NO.',
 'Starting linemen Joe Brunner and Bray Lynch are out, and BYU''s defense gets steady pressure. This helps NO.',
 'BYU has had almost a month to heal and has a dual-threat quarterback in Bear Bachmeier, the type that has troubled Indiana''s defense. This helps NO.'),
 'approved','claude',46,'Marqit estimate: the line is near even, and Indiana is short-handed on offense.', now()
from daily_questions where question_date='2026-12-18' and slot=2;

insert into question_insights (question_id, bullets, status, source, lean_yes_pct, lean_basis, reviewed_at)
select id, jsonb_build_array(
 'Avengers: Endgame finished with a 90% Popcornmeter, right on this line.',
 'Big openings bring casual viewers, and big openings can pull the audience score down. This helps NO.',
 'Fans lined up in record numbers, with advance sales past $100 million. Eager fans score high early. This helps YES.',
 'Early reactions were mixed on the story. One round-up called it the messiest Avengers film that still lands the team-up thrills. This helps NO.',
 'The score moves through the night as more verified ratings come in, so the 11:59 PM reading is the one that counts.'),
 'approved','claude',50,'Marqit estimate: fan-heavy opening crowds score high, but mixed story reactions make 90% a toss-up.', now()
from daily_questions where question_date='2026-12-18' and slot=3;

commit;
