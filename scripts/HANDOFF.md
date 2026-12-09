# Marqit handoff (written Wed 2026-12-09, ~12:50 PM ET)

Read CLAUDE.md first (standing rules), then this. Owner: Max. He wants short, plain replies ("like I'm 5"), no lawyer talk about giveaways, and never a PR (commit + push straight to `main`). Cloudflare deploys in ~60-80s; check https://playmarqit.com with `?r=N` cache-bust and report in a line or two.

## Setup facts
- Repo `/home/claude/marqit-site`: static site, `app.js` renders the game. After ANY `app.js` edit run `scripts/minify.sh` and bump `app.min.js?v=` in `index.html` (currently `20261208f`). `redesign.css` loads last and `!important` beats inline styles; its version is `20261209e`.
- If Bash is refused by the privacy plugin on commands that touch `app.js`, use Read/Edit instead. Do not work around it.
- Supabase project `ivapcztkasjfetntkzxy`. Tables: `daily_questions` (question_date, category 'sports'|'pop_culture', slot 1-3, lock_time, resolution_criteria, resolved, voided), `question_visuals` (question_id, subject_name, subject_image_url, vs_name, vs_image_url), `predictions`, `guest_predictions`, `sports_games`, `team_leaders` (key like 'NBA:18').
- Photos: ESPN headshots `https://a.espncdn.com/i/headshots/<nba|nfl>/players/full/<id>.png` or `https://playmarqit.com/question-photos/<name>-<date>.png`. IDs used: Brunson 3934672, Towns 3136195, Sengun 4871144, LeBron 1966, Watt 3045282, Lawrence 4360310, Parker Washington 4432620.
- Question format: lock_time = 00:00 UTC the next day (7 PM ET on question_date). resolution_criteria starts "Resolves YES if ... on <Weekday>, <Month D>, 2026 (<time> ET, venue) per the official box score / final score ... Voided if the game is postponed, canceled or not played that day, or if <player> does not play."
- Browser testing: owner's Chrome tab 997463901. `javascript_tool` needs `action: "javascript_exec"`, `text`, `tabId`; replace `?`, `=`, `&` in output (they get blocked).
- Meta ads policy: no prize or sweepstakes wording in ads. `launch-hold/` stays unpublished. Don't change sweepstakes rules, prizes or money without asking.

## Daily-question rules (Max was angry about a miss)
A slate is three questions for ONE day, and every question must be about an event ON that question_date (Eastern). Check the real schedule first (sports_games or the web). After any insert or edit run `scripts/check-question-dates.sql`; it must return nothing. Never edit a question that has votes without asking. The Dec 9 slate is wrong (Brunson vs Hornets, GTA VI awards are really Dec 10 events, 7 votes each). Max said leave it, so the check script still lists those 3 rows.

## Current slates
- Dec 10 (Thu): Patriots beat Vikings (TNF); Vikings+Patriots total over 43.5 (line not verified against a sportsbook); LeBron over 17.5 pts vs Pistons (line from season avg 17.4).
- Dec 11 (Fri): Fury vs Joshua lasts more than 9.5 rounds; Celtics beat Spurs in NBA Cup final; Wembanyama over 32 pts in the final.
- Dec 14 (Mon): Steelers beat Jaguars (MNF, 8:15 PM ET); Parker Washington scores a TD (voided if he doesn't play, he may be injured); Karl-Anthony Towns over 19.5 pts vs Rockets (8:30 PM ET; line is a guess from conflicting averages, 21.5 would be harder).
- Dec 15 (Tue): BUILT (check script clean): Spurs beat Cavs (8 PM ET, NBC); Jokic over 8.5 assists vs Blazers (11 PM ET, NBC; assists chosen since APG ~9.0 on every source, points avg conflicted 21-25); Mitchell over 25.5 pts vs Spurs (line ~ his 25.3 PPG, a guess). NHL skipped: sources disagree on start times (Daily Faceoff says 9 PM ET, not 8).
- Dec 16 (Wed): BUILT (check script clean, only the 3 known Dec 9 rows): Lakers beat Timberwolves (9:30 PM ET, Target Center; two sources agree, Edwards out); Doncic over 35.5 pts vs Wolves (~35.9 PPG); Tatum over 26.5 pts vs Wizards (7 PM ET, Celtics-Wizards confirmed by two sources, so lock = tip). Note: "Bulls-Spurs" is Dec 18, not Dec 16. Next: Dec 17 (sports_games has no rows for Dec 15-17; confirm schedule from 2 sources).

## Site state (live)
- Front page is the morning layout plus: clock in the top bar (`#top-clock`), a first-visit "Win $100 in 3 steps" pop-up (once per browser via localStorage `mq_steps_v1`, skipped for ad traffic), and today's CSS: Log in white outline, Sign up solid green, invite progress bar green, brighter "request a prediction" box (`#play-suggest .sg-box`).
- Lesson: Max hated my one-screen layout rebuild on phone. For design, show options first and let him pick; no big rebuilds. His three goals, in his order: timer (done), the $100 made obvious (he picked prize design A, "three short steps next to the big $100", which is only partly done via the pop-up), then the three questions visible right away without scrolling. Still open: $100 at the top of the page and questions above the fold. Do this with mockups he can pick from.
- Dec 9 (afternoon): "Share your results" box now matches the request box (#242830, grey border, green button); Log in is now green-outlined (border #4FA37C, text #8FD6B1) to pair with solid-green Sign up. Not yet checked on a phone: the pop-up and today's CSS.
- Dec 9 (later): footer regrouped (links, one row of badges at 34px, social icon squares). "Share your results" is now ONE panel (inner box removed). Max answered: share + invite should be "one big button" (phone: native share menu; computer: copy link + small "Copied" note) and the same single Invite button everywhere. BUILT (Dec 9, ~1:30 PM): every share/invite goes through `mqOpenShareSheet`, now one tap: phone opens its own share menu (with the picture when there is one); computer copies the message + link and shows a small "Copied. Paste it anywhere." note (`#mq-note`). The old crowded sheet only shows as a fallback (`opts.sheet`) if the phone has no share menu or copying is refused. Labels of the three invite buttons were left as they were. Not yet checked on a real phone. app.min.js version `20261209b`, redesign.css `20261209f`.

## App push notifications (started Dec 9)
- All pushes go through the `send-push` edge function (now v22, source in `supabase/functions/send-push/`). It sends to browsers (push_subscriptions, VAPID) AND the iPhone app (new table `push_tokens`, via Apple APNs). Callers: push-results, lock-reminder, streak-reminder, friend-activity-push, push-nudge.
- DONE: `push_tokens` table + RLS; send-push APNs delivery; lock-reminder + push-results now also pick players who only have the app; iOS `aps-environment` entitlement + AppDelegate token hooks (in repo, not in any App Store build yet); app.js sets `notify_push` true when the player taps Allow in the app.
- BLOCKED ON MAX: (1) Apple push key: in Apple Developer create an APNs Auth Key (.p8) and send Key ID + Team ID, then set Supabase secrets APNS_KEY_P8, APNS_KEY_ID, APNS_TEAM_ID (APNS_BUNDLE_ID defaults to com.playmarqit.app). Without them, app tokens are skipped. (2) Enable Push Notifications on the com.playmarqit.app App ID, then build a new version in Xcode and submit it. Existing App Store build cannot receive push.
- Emails vs push (all now have a push twin, deployed Dec 9): results (push-results), streak reminder, lock reminder, morning-brief (top question + lean, Marqit+ members only), weekly-recap (score + streak), welcome-nudge (one push for new players with no picks; nudge_sent_at set once either channel goes out). weekly-recap and welcome-nudge sources are now in the repo. push-nudge is still deployed-only (not in repo): check it also reads push_tokens.
- native.js still hides the in-app "Turn on push notifications" row (that button uses web push). Leave hidden; the app uses the phone's own Allow prompt.
- Untested: nothing can be sent until the Apple key exists. After setting secrets, test with one real device via a send-push call.

## Next steps (in order)
1. Ask Max / get his OK, then build Dec 17 (and keep going a few days ahead, one slate at a time). Dec 15 and 16 are built. Claude in Chrome was not connected last session, so share box/footer/Log in were NOT visually re-checked signed-in or on a phone; do that when a browser is available.
2. $100 visibility and questions above the fold: show 2-3 simple options on the real site, he picks.
3. Look at the new colors on a phone and laptop.
4. Unverified: the earlier "latest call" and "picture bug" fixes (Max asked about them; the picture bug was never pinned down).
5. Older pending ideas, only if he brings them up: Meta $140 ad test, video ads from his own recordings.
