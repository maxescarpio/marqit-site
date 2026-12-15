# Marqit: full handoff for a new Claude chat (written Tue Dec 15, 2026)

Read this whole file first. It replaces earlier handoff files (HANDOFF.md, HANDOFF-dec14-night.md) where they disagree.

## 1. Who Max is and how he works
- Owner of Marqit (daily prediction game, https://playmarqit.com). Lives in America/Santo_Domingo (UTC-4). Eastern time (ET) in winter is UTC-5.
- He wants SHORT replies. Often "less than N words", and once "never talk to me in over 30 words". Plain language. No long write-ups.
- He hates back-and-forth. Do the work yourself with the connected tools and only come back with what you truly need from him.
- He gets irritated by sloppy design. Never leave a standalone box floating with big empty space around it ("never, never make that mistake again"). Check width and spacing in a screenshot before reporting.
- He does not want dotted/dashed lines anywhere on the site. All lines are solid.
- He likes to approve things by number ("2, 1, 3") when offered options, and by sending screenshots.

## 2. Standing rules (CLAUDE.md in the repo, all still in force)
Repo: `/home/claude/marqit-site`. Supabase project id: `ivapcztkasjfetntkzxy`. Cloudflare auto-deploys `main` (a deploy takes about 1 to 3 minutes).
- Never ask Max to open, click or merge a pull request. Commit and push straight to `main` (fetch first; if main moved, rebase onto `origin/main`, then push).
- Before EVERY push run `python3 scripts/check-html.py`. It must say OK. Never push if it fails.
- After pushing, check the live site and report briefly.
- Only stop and ask first if a change cannot be undone or could reasonably go two ways (anything that changes sweepstakes rules, prizes or money).
- After ANY edit to `app.js`: run `sh scripts/minify.sh`, then bump the `?v=` on the `app.min.js` script tag in `index.html`. Current: `app.min.js?v=20261215a`. `redesign.css` is currently `?v=20261214n`.
- Use clean URLs without `.html` (/how-to-play, /privacy, /terms, /ambassador, /official-rules) in canonicals, sitemap and links. Internal tool pages stay noindex (/post, /video, /howto, admin, widget). `launch-hold/` pages are not live; do not publish without Max's say-so.
- Commit trailers to use: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01NcBwKyvgBPvCSVDW5EnHXH`.
- iPhone app rule: the app loads the live site. Check BOTH the web view and the app path (`mq-in-app`, `native.js`, `okUrl` in `app.js`) before saying a fix is done. NEVER show city or building photos (`.mq-hero` in `shared.js` stays disabled and hidden). NEVER hide the scores/schedule strip (`#sched-today`) on phones or in the app. Only the news ticker and clock may be hidden. Files in `question-photos/` are accepted in the app; never rely on the Wikipedia fallback in `native.js` for people we already have a photo for.
- Read `scripts/HANDOFF.md` at the start of each chat and update it before the chat ends.

### Daily question rules
- A slate is the three questions for ONE day. Every question must be about an event that happens ON its `question_date` (Eastern time). Never borrow from the day before or after. If a day has no big games, pick other events that day.
- Check the real schedule first (sports_games table or the web). Note: the sports_games table did not yet have Dec 19+ games on Dec 15.
- After ANY insert or edit run the date check (`scripts/check-question-dates.sql`; expect zero rows).
- Never change a question that already has votes without asking Max.
- Wording: a win/lose question says "defeat", never "beat" (for example "Will the Lakers defeat the Timberwolves on Wednesday?"). Add the day ("on Wednesday") for team-game questions. Use full team names ("Washington Wizards"). Player over/under questions state the line ("more than 24.5 points").
- Max prefers questions with leans near 50/50. He complained twice that questions were "heavy leans". Skip heavy favorites (example: Seahawks vs Eagles, Seattle about 10-point favorite, was skipped).
- Lock time: 7:00 PM ET lock = `lock_time` 00:00 UTC the next day (shown as "8:00 PM" in Max's admin). If the event starts earlier than 7 PM ET, lock at event start.
- Each question needs a row in `question_insights` with EXACTLY 5 bullets (check constraint), `status='approved'`, `source='claude'`, `lean_yes_pct`, `lean_basis`. IMPORTANT: a trigger (`daily_questions_seed_insight`) auto-creates an insight row when a question is inserted, so write insights with `insert ... on conflict (question_id) do update`.
- Another trigger (`daily_questions_assign_slot`) assigns the slot on insert.

### Question photos (question_visuals) look, approved by Max on Dec 11
- Every photo shows in a small round frame; the site zooms it 1.6x from the top center. Only x 75-325, y 0-250 of a 400x400 image shows.
- Always make photos with `scripts/make-circle-photo.py <source> <out> <face_cx> <face_cy> <scale> [crop box x0 y0 x1 y1]`. Whole face visible (forehead to chin), face centered at (200,125), face about 190px tall. No borders or captions from screenshots. Never a raw tight crop, never a raw screenshot.
- One photo for a question about one person or one team. A "vs" photo only for questions about two people.
- Name files with the date (e.g. `george-kittle-2026-12-17.png`) in `question-photos/`. Push, wait for the deploy (check the URL returns 200), THEN insert/update the row in `question_visuals` (columns: question_id, subject_name, subject_image_url, vs_name, vs_image_url). Look at the live circle when the day goes live.
- I preview by cropping x75-325,y0-250 with a circular mask and viewing it.
- Photo sourcing: the assistant must NOT download or fetch photos of public figures from the web itself. Workflow that works: run image search to show Max options, he picks and screenshots or sends the image, and I cut it. Movie posters, characters and brand art are not allowed (so no photos for the Avengers: Doomsday questions; Max also rejected original ticket/popcorn icons and wants NO picture on Doomsday questions).
- A photo with a tinted/mirrored visor (face hidden) fails the "whole face visible" rule; ask for another.
- Max never answered whether to switch from ESPN headshots to free (Wikimedia) photos for licensing reasons.

## 3. Product decisions (Max said "go")
- Daily prize. New calls go live 9:00 AM ET, lock 7:00 PM ET (or earlier at event start), results and winner announced 8:00 AM ET next day, reminder push 5:30 PM ET.
- Prize unlocks by SIGNED-IN players who finish all 3 calls: $10 at 30 players, $20 at 100, $50 at 2,000. Winner = most correct; tiebreak rarer correct calls, then earliest finish. Guests do not count. 18+. Gift card.
- Buddy and Rival features are KEPT (Max said no to retiring them). Buddy bonus +25 per matching call.
- Weekly $100 group prize was replaced by the daily prize (Terms updated). Drop bonus REMOVED. Speed Demon achievement removed.
- Official rules (`/official-rules`) are LIVE: no start date, no email (contact Marqit support through the app), Arizona excluded, no placeholders. Linked from footer, Terms and sitemap.
- App Store Connect approved (app build approved per Max).
- `contest_config` has enabled=false and prize_cents 10000 (old weekly giveaway; left off).

## 4. Tech facts
- Static site on Cloudflare (`wrangler.jsonc`). `app.js` renders the game; `index.html` loads `app.min.js`. `redesign.css` loads last (`html body ...` with `!important`). iPhone app = Capacitor loading the live site.
- Supabase tables: `daily_questions` (id, question_date, category, question_text, lock_time, resolved, correct_answer, created_at, resolution_criteria, is_boosted, voided, void_reason, slot, why_today), `question_insights`, `question_visuals`, `predictions`, `guest_predictions`, `daily_winners` (question_date, user_id, correct, rarity, finished_at, players, prize_usd, created_at), `results_push_sent`, `push_subscriptions`, `push_tokens`, `profiles(notify_push)`, `sports_games` (league, game_id, game_date, start_time, away/home names and records), `contest_config`.
- pg_cron (UTC): `daily-winner` every 15 min (computes yesterday ET winner), `winner-push` at `0 13 * * *` (= 8:00 AM EST; change to `0 12 * * *` when DST starts in March), `check-results` 08:00 UTC. Drop cron was unscheduled.
- Edge functions: `push-results` (fires on resolve via trigger); `push-winner` (service-role auth only; winner gets "You won $X"; other players with picks get "Yesterday's $X prize is won"; no-op when prize_usd = 0; supports `dry_run`).
- Prize card (in `app.js`, `mqPaintPlayersBar`): slim row (prize | bar | count) plus an explanation caption. Locked strip is a full-width normal card below the three calls. Footer v3 (`.sf2`): app card + 3 link columns + social + faded launch badges + legal line.
- Browser tools (`mcp__remote-devices__Claude_Browser__*`): page needs about 20-25 seconds to fade in; navigate to `/?v=N` to bust cache. The shell cannot reach playmarqit.com or a.espncdn.com (proxy 403); use the browser tool's JavaScript `fetch` to check live URLs. Screenshots from the browser tool are saved under /tmp/claude-tool-results and are readable from the shell.
- Supabase `execute_sql` shows rows only for the last statement when multiple statements run.
- The `cc-plugin-privacy` Bash refusals are false positives (they hit heredocs or long scripts). Retry with simpler commands, or use the Write/Edit tools. Do NOT circumvent them.
- If the Supabase MCP server returns 503 or disconnects, do not hammer it. Retry later via ToolSearch with "Supabase execute_sql" after a wait (it did come back).
- Security: an Apple APNs .p8 key (Key ID TFQ7GD27M6, Team ID 6WMS836DA6) was once exposed in a screenshot. Never repeat or store key contents. If the old key is deleted, Supabase secrets `APNS_KEY_ID` / `APNS_KEY_P8` need updating. Never forge `auth.uid()` or impersonate Max to run his admin-only functions.

## 5. Work completed (recent)
- 8:00 AM winner push (`push-winner` + cron) and `daily-winner` cron live. A test Dec 12 winner row was deleted.
- Terms, How-to-play and Official rules published. Buddy/Rival text restored.
- Dashed lines removed everywhere (solid). Footer v3. Prize card v4 and locked strip live (desktop verified).
- Tue Dec 15: removed the old "$100 weekly" text: hidden `#goal-banner` text now says daily prize ($10); the step-3 tooltip says "Win $10 daily"; Terms says "the daily prize"; in-app prompts no longer mention the weekly prize; player-count text now just says "N players are playing Marqit". Live and verified (only a CSS comment still contains "$100"). The banner is hidden everywhere by CSS so nothing visible changed in the app.
- Question wording rule "defeat, never beat" written to CLAUDE.md.

## 6. Question slates (Supabase `daily_questions`)
Leans are Marqit estimates in `question_insights`.

### Tue Dec 15
1. Will Victor Wembanyama score more than 32.5 points against the Cleveland Cavaliers? (lean 55; line moved from 33.5 at Max's request; void if he does not play; game 8 PM ET at Cleveland; photo victor-wembanyama-2026-12-08.png, single). His injury status could not be confirmed officially.
2. Nikola Jokic more than 8.5 assists vs Trail Blazers.
3. Donovan Mitchell more than 25.5 vs Spurs.

### Wed Dec 16
Tatum question now says "against the Washington Wizards". Lakers question says "defeat the Minnesota Timberwolves on Wednesday". The Luka question still says "Timberwolves" without "Minnesota"; I asked Max if he wants "Minnesota Timberwolves" and he has not answered.

### Thu Dec 17 (no votes yet)
1. Will Tyrese Maxey score more than 24.5 points against the Dallas Mavericks? (lean 48; photo `tyrese-maxey.png` is undated, check how it looks)
2. Will Brock Purdy throw more than 2.5 touchdown passes against the Los Angeles Chargers? (lean 40; photo brock-purdy-2026-11-22.png)
3. Will George Kittle score a touchdown against the Los Angeles Chargers? (lean 42; photo george-kittle-2026-12-17.png)
(Knicks-Suns and 49ers-Chargers winner questions were removed at Max's request.)

### Fri Dec 18 (all locks 00:00 UTC Dec 19)
1. Will Avengers: Doomsday earn more than $185 million on opening day? Domestic opening day including Thursday previews. Lean 50. (Max first gave $170M; I raised it to $185M because $170M was a heavy lean. Box Office Pro forecasts a $370-400M weekend; Brand New Day record $169.8M opening day.) No photo.
2. Will Indiana defeat BYU in the first round of the College Football Playoff? 8:00 PM ET, LaVell Edwards Stadium, Provo. Lean 46. Photo josh-hoover-2026-12-18.png.
3. Will Avengers: Doomsday have a Rotten Tomatoes Popcornmeter of 90% or higher on Friday night? Reading at 11:59 PM ET. Lean 50. No photo. (Earlier versions, "A or higher CinemaScore" lean 68 and "A+ CinemaScore" lean 35, were rejected as heavy leans.)

### Sat Dec 19 (all locks 00:00 UTC Dec 20)
1. Will Caleb Williams throw for more than 249.5 passing yards against the Buffalo Bills? Lean 50. NOTE: the line is mine (no book had posted it); his season average is about 252.8. Max can change it. Photo caleb-williams-2026-12-19.png.
2. Will Texas Tech and Miami combine for more than 64.5 points on Saturday? 7:30 PM ET kickoff, CFP first round at Miami. Lean 50. Photo darian-mensah-2026-12-19.png.
3. Will the Chicago Bears defeat the Buffalo Bills on Saturday? 8:20 PM ET. Lean 42. Photo josh-allen-2026-12-19.png.
Max said no hockey and wanted a night game in slot 1. (Lakers-Nuggets 9 PM ET was drafted then swapped for Williams at his request.)

### Sun Dec 20
1. Will Avengers: Doomsday earn more than $385 million in its domestic opening weekend? Lean 50. Locks 16:00 UTC (11 AM ET) so studio Sunday estimates do not leak, which gives players only about 2 hours; I offered to change the event. No photo.
2. Will the Detroit Lions defeat the Minnesota Vikings on Sunday Night Football? 8:20 PM ET. Lean 42. Lock 00:00 UTC Dec 21. Photo lions-2026-12-20.png, labeled "Detroit Lions" because Max did not say whether the player is Gibbs or Amon-Ra St. Brown.
3. Will Kirk Cousins throw for more than 249.5 passing yards against the Detroit Lions? Cousins is on the Vikings (traded in November; about 255 yards a game with them). Lean 47. The line is mine. Lock 00:00 UTC Dec 21. Photo kirk-cousins-2026-12-20.png. (My first draft wrongly put him on the Raiders; Max corrected me.)
Max wanted two Sunday Night Football questions and one pop culture question for Sunday.

Date checks were clean (zero rows) after the Dec 18, 19 and 20 inserts. Re-run after any later edit.

## 7. Still to do (Max's order: "move on from questions" once slates are done)
1. Verify live: Wembanyama question and photo (Dec 15 after 9 AM ET); Maxey, Purdy and Kittle circles on Dec 17; Friday to Sunday circles on their days.
2. Check the new prize card, locked strip and footer on a phone and in the iPhone app path (`mq-in-app`). Only desktop and an early emulation have been checked.
3. Make the 9 AM unlock server-side (it is client-side only now).
4. Confirm pushes actually reach iPhones.
5. Decide on free (Wikimedia) photos instead of ESPN headshots (Max has not answered).
6. Old weekly-prize controls still exist in `admin.html` and an off-by-default giveaway card in the app (`contest_config.enabled=false`). Left in place on purpose.
7. Luka question wording ("Timberwolves" vs "Minnesota Timberwolves").
8. Bottom bar wording; `push-nudge` function source should be added to the repo.
9. History and lean checks for the Dec 16 and 17 slates.
10. Change the `winner-push` cron to `0 12 * * *` when DST starts in March.
11. Update the lines for Williams (249.5) and Cousins (249.5) if books post different numbers, but never change a question that already has votes without asking Max.
12. Update `scripts/HANDOFF.md` to point at this file.

## 8. Reply style for the next chat
Keep it to a few lines. Say what is done and what needs Max. Offer numbered options when he must choose. Do not hand steps back to him unless he needs his own sign-in.
