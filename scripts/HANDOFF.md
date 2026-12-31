# Marqit handoff (newest section first)

## New Year theme (built Dec 28)
- newyear.js: on by itself Dec 31 (countdown, fireworks) and Jan 1 (pop-up, confetti, tap fireworks, "My 2026" share card), off Jan 2, by the player's own clock. Previews: ?ny=eve, ?ny=midnight, ?ny=day. iPhone app not seen on a device.

## DEC 23 evening: live tracker
- live.js v=20261223a: tracks questions ending "on <day>" or "in the X Bowl" (they did not before), blocks, steals, three-pointers, team win/spread, Sunday night total points, college football. Tested with mocks only; live-game check scheduled 8:20 PM ET Dec 23. Hockey goal/point questions are not tracked.
- Owner's direction: better live scoring to bring people back during games. Idea offered, not yet built: "My picks live" section, rank moving live, tense-moment alerts.

## DEC 23 questions + photos (newest)
- Daily questions exist through Jan 12, 2027. Dec 23 to Jan 12 had photos on every question.
- Owner: NO more hockey questions. Vary players (not the same stars again and again); player lines for points, rebounds, assists.
- Recheck health before these go live: Jalen Johnson (ankle), Cade Cunningham (knee), Markkanen (hand), Boozer.
- DONE Dec 23: daily-email (v4) and streak-reminder (v37) send via Brevo first, Resend overflow max 25 per run (no cap if Brevo rejects the key). Results emails already Brevo first. Not yet seen sending. Still later: Gemini API prepaid credit looked used up.
- Photos for Jan 11-12 checked in a circle preview and as live files, not on a phone.

## DEC 22 evening: owner's play-flow spec (live, v3.js v3af)
- Guests: third pick sends by itself; crowd split shows; "Share with friends" (spoiler-free, no picks); "Get the iPhone app" card (hidden in app and on Android, App Store id6840437189). Signed-in players still tap Submit.
- The full-screen sign-up popup (welcome.js) is no longer loaded, because it covered the results. Sign-up buttons stay under the questions.
- Checked live on web signed out. Not checked: signed in, iPhone app.
- Still open from the spec: "tighten UI past generic template styling" - wait for the owner's edits.

## DEC 22 creator talks (keep noted)
- Owner is talking to creators now. First mockup made and sent in chat (creator name kept out of this public repo): full Play page, Marqit x their logo, "Created by" banner, one question. Photo only, not on the site.
- Before a real creator day: slate_hosts needs a logo and the live screen needs the logo header + "Created by" (today it is only a text label). Get their original logo file and OK to use it. Agree: date, one or three questions, no betting promo codes.
- FIXED Dec 22 evening: guest picks work. welcome.js (added Dec 17) popped the sign-up screen at "3 of 3 picked", over the Submit button; it now shows after Submit (welcome.js?v=20261222a). Live popup timing not seen (tested locally). One test guest (3 picks, device b9009b08-..., Dec 22) is from this check.
- Owner: Dec 24-28 lines are SET. Do not bring them up again (older notes below about resetting them are out of date).
- Daily questions exist through Jan 1.

## DEC 22 owner edits
- Live: streak bar removed; results "beat %" is a third tile (live.js); game popup max 400px; Scores shows 14 days (2 rows); profile plain (v3.css v3af).
- Checked live on web: Scores dates, game popup. Profile and results checked only in local previews with sample data. iPhone app not seen on a device.
- Seen: old scope row (All / NBA / NHL counts) still shows above the league tabs on Scores; not changed.
- Next: owner wants the fake Play screen demo (creator) after these edits.

## DEC 22 creator demo
- https://playmarqit.com/?demo=creator shows a sample "Marqit x Creator" header (placeholder logo) over today's questions (v3.js v3ae). Only on that link; no data written. Checked on web at 500px wide, not in the iPhone app (the app does not open that link).
- Real creator days still use the old text label; slate_hosts has no logo column yet.

## DEC 22 creator slates (newest)
- Owner DM'd small sports creators (message: they pick the 3 questions for one day, name goes live on the site and app, we send results). No replies yet.
- slate_hosts table (question_date PK, host_name, host_handle, host_url https only; public read). v3.js v3ad shows "Today's slate by <name> <handle>" above the questions only when a row exists for today (ET). Tested live then test row deleted. To add a host: insert into slate_hosts(question_date, host_name, host_handle, host_url) values ('YYYY-MM-DD','Name','@handle','https://...').
- Also live: streak bar on Play (v3ac), Share my score on results sheet (v3ab), Share my calls (v3aa). None checked in the iPhone app.
- Rules for creator questions: same as daily_questions rules (event ON that date ET, "defeat", day named, lines stated); run scripts/check-question-dates.sql after insert.

## DEC 22 later
- NEW "Share my calls" card (v3.js v3aa + v3.css): shows under the questions after 3 picks (guest or signed in). Shares the 3 calls as text + link (signed in: ?ref=<uid>~invite~calls; guest: ?ref=guest~calls = share_guest). Checked live signed-out at phone width, share text verified. NOT checked in the iPhone app. Not built yet: a "Share my score" on the results sheet after the day settles.
- Guest flow reviewed: 0 taps to see questions, 1 tap per pick, 3 picks + Submit, then the Save your picks sheet (Not now allowed). Guest picks vanish on reload (only kept after Submit) - possible fix.
- Retention already live: lock-reminder, streak-reminder, push-results, notify-results, push-winner, weekly-recap, welcome-nudge, daily-email edge functions.
- How-it-works post-signup card copy shortened (v3.js howPop). Guests only see the 3-step strip; no guest rules card yet.
- Growth research: GeoSports 53% share rate, ~98% word of mouth, guest hosts write one day's questions and retweet. Marqit: 91 users, 1 via share.
- Buddy limit removed (DB trigger no-op); live.js qrow fix; challenge-a-friend per card; game popup redesign (v3z4-z8) and site-wide no-sideways lock (v3z6).
- Open: lock_time is 7 PM ET next day for all questions (not per game start); Approve not tapped by owner yet; app path unchecked for all Dec 22 work.

## DEC 22 (earlier)
- Done: player popup (#mq-us) rebuilt (stats grid, X, Ask to be buddies); buddy-request popup on load (v3.js #mq-reqpop); category + state boards fetch 10 (fold 5 + dropdown via mqAutoFold); Scores tabs flat/underlined, 7-day strip, old scope row hard-hidden inline, logo initials only when no logo; game detail capped 300px; popups fit screen + sticky X; profile color + bottom padding.
- NOT verified signed in or in the iPhone app: player popup, buddy popup, Approve click (card now z-index 30 + 120px bottom margin), profile look, ticker badge initials (CSS :has hides letters when img present), 10-row boards.
- Gotchas: auto mode blocks scans of app.js (use Edit/Read). Old scope row needs inline display:none (refresh.css !important).

## DEC 21 late
- Scores tab (scores.js v=20261221j): neutral pill league + day tabs (white outline = selected, no green), only a "Standings" link, boxed game cards, team-color logo chips, small football next to the team with the ball in live NFL/NCAAF. Old top scope row hidden.
- Footer: stray line removed; legal text is 34px below the icons and 33px above the floating bar (v3.css v3t/v3u).
- Achievements: Showdown Winner and Golden Touch removed from ACHIEVEMENTS in app.js; added Hot Week (hot_week, one tier per 7 days with a correct call, added to award_achievement in Supabase) and Quick Draw (speed_demon, already in the function).
- Crown on the top player's avatar is now jeweled (inline SVG in app.js near line 147).
- STILL OPEN: Profile page redesign (owner dislikes how it looks; needs a reference site or a signed-in look); football field and possession ball not yet seen on a real live game (a check is scheduled for 8:50 PM ET); NBA shot chart unverified; Apple build 1.0.3 (9) in review.
- Gotcha: after a push the edge can serve the OLD file under the new ?v= for about a minute. Bump ?v= again if the page looks stale.
- Gotcha: auto mode blocks scanning app.js with scripts; use the Read tool for app.js.

## DEC 21 SEO
- App Store subtitle and keywords saved in App Store Connect (1.0.3 left in review). See APP-STORE.md; check they appear after release.
- Search Console already set up (sitemap OK). Added plain text to the About page. Owner wants posts to end with "Search Marqit."
- Offered, not yet approved: name each day's questions in /daily headlines (scripts/gen-daily.mjs).

## DEC 21 evening (newest)
- Invite/share simplified (invite.js, de33125). Admin restyled: site dark look, no gold, own icon (admin-icon-*.png, 947cddf). Question row: text 24px, photo top-aligned (v3q/v3r); vote row overlap-proof (v3s).
- iOS: CURRENT_PROJECT_VERSION bumped to 9, build 9 uploaded 2:41 PM. Max must pick build 9 in App Store Connect 1.0.3 (replace 7), Save, Add for Review, Submit.
- NEW scores.js (loaded in index.html, ?v=20261221c): Scores hub inside #page-schedule (tab renamed Scores). ESPN feeds, leagues NFL/NBA/NHL/NCAAF/NCAAM/EPL/MLS/MLB, day strip, filters (Live now, Close games, My teams via star, stored in localStorage mq_fav_teams), box score tabs (Game, Leaders, Team stats, Plays, NBA Shots), standings, 20s auto refresh while live. Live NFL/NCAAF cards draw a field (ball, first-down line, down and distance, red zone) from scoreboard situation. Field checked only with a mocked situation; NBA shot chart and real live data NOT yet seen. Check during tonight's NE at KC game.
- X assets (profile, banner, video) made in /home/claude/x, sent to Max to upload himself.


## DEC 21 afternoon (newest): v3o, live (fa27442)
- Leaderboard, signed in: Your record, this week, accuracy and my calls come BEFORE the rankings (CSS order on #page-leaderboard). Signed out still shows rankings first. Not checked signed in.
- Vote row (.ticket-foot) is one nowrap line. Footer copyright line (.sf-legal) is centered with no rule above it.
- Popups: first-visit welcome waits until the calls are on screen and nothing else is open (calm() in v3.js); the notification pre-prompt waits for it. Achievement badges open an info popup.
- Prize card wording changed only (rules unchanged: 30 players unlock $10). Its Invite button now shares the player's own referral link.
- back.js: Back to Marqit bar on privacy, terms, official-rules, about, ambassador, text-reminders (adds viewport-fit=cover).
- native.js fixTopGap skips when mq-inset-web. App contentInset is "never"; checked in the Xcode simulator. Real phone needs the new App Store build (1.0.3 build 8, re-add for review).
- NOT done yet: question-card layout ideas, ESPN-style live hub, invite redesign, admin app cleanup and new admin icon (owner will send screenshots).
- Shell note: a privacy plugin blocks Bash commands that print lines of app.js or app.min.js. Use Read, plain grep -n or -c, and the Edit tool.

## DEC 20 (newest): v3f, overrides in v3.css/v3.js, invite.js ?v=20261220a
- Done and live: calendar + achievements are rounded squares; strip always top layer (z 1000, sticky at safe-area top; in the app the status-bar filler `body::before` is back, because contentInset=always made the strip stick under the clock); one centered giveaway line (v3.js dedupes `.mq-disc`); desktop News column heading in Barlow; footer solid so no lighter band under the page; pick bar has no dark block; followers hidden everywhere by CSS (app.js untouched); crown refetched every minute (`get_crown_holder` was right, page only asked once); new menu, profile page (tiles, notification card moved up, switch + "Turn off notifications?" confirm), Play invite card; results email header is navy (notify-results v43, repo file matches).
- NOT checked signed in or in the app: profile, menu, invite card, calendar, notification confirm, strip while scrolling in the app. Ask Max for screenshots.

- Dec 20 night (v3g): in the app the strip is back to `top:0` with no status-bar filler (v3f's offset made a ~60pt empty band because the app shell already insets the page; `mq-inset-web` class re-adds it only if the page is not inset). Bottom bar no longer shrinks. One 14px gap between boxes on Play and Profile. Profile bottom padding 150px. Still unseen: the thin dark band under the strip in the app (unknown cause); ask Max for a new screenshot.

- Dec 20 9:30pm (v3h), from app screenshot: profile card was stretched to screen height so its bottom padding never showed (Profile Settings under bar) -> align-items:flex-start + height:auto. Bar sat ~77pt above the bottom = home-bar inset counted twice in the app -> `html.mq-in-app:not(.mq-inset-web)` bottom:10px. Header under strip slimmed (nav padding/min-height 52, solid bg).

- Dec 20 late: v3i adds solid edge strips (#mq-edge-t/b) and an opaque bottom bar; a red test label (id mq-stamp, in v3.js, app only) shows 'v3i top: cut:' so we can see what code the app runs. REMOVE it once the owner confirms the gaps are fixed. Owner still sees the gap above the scores and under Profile in the app: unconfirmed. admin.html now has its own email-code sign-in and no hint text/footer; phone layout stacks rows. First-visit web popup now says 'Pick YES or NO on 3 daily questions. Win prizes.' (key mq_prize_pop_v2; not shown in app).

## DEC 19 midday
- Slates for Dec 24-28 are INSERTED (3 per day, date check clean) with question_visuals rows (ESPN headshots, existing files for Tatum/Jokic/SGA, Vikings logo; Mariah and Jumanji have no photo).
- Lines still to reset before each day (no votes yet, editing is fine): Jumanji Sat gross 14.5, Vikings margin 3.5, Goff 249.5, Stafford 274.5, Dak 274.5, Lawrence 224.5, Tatum 26.5 (Cavs at Celtics 8 PM ET came from one source, confirm), SGA 31.5, Jokic 24.5. Mariah 20M Christmas Eve streams (past record days 21-24M).
- Recheck injuries: Dec 21 (Mahomes/Kelce search results were mixed), then each night via the 7:58 PM task. Angry Birds 3 confirmed Dec 23 US.
- History & lean rows are written by the 6:20 AM task (2-day window), not by hand.
- Still open: blank voter-avatar sheet (find which code opens it), profiles table privacy yes/no, promo text "Weekly group prize coming soon".

## DEC 19 afternoon (newest)
- Owner verified on iPhone: Profile, Leaderboard, player sheet (own row), notification toggle, Your buddies all work after the `profiles` column lockdown.
- v3e (live): in the app (`html.mq-in-app`) the shell already pads for the status bar, so v3.css no longer adds it again (was an empty ~60pt band above the scores strip on Leaderboard/Profile). NOT yet confirmed on the phone: ask for one Leaderboard screenshot.
- Add buddy: insert into `buddy_requests` as the signed-in user passes RLS (tested in SQL, rolled back). Not tapped on a real phone.
- Link-preview card (`og-image.png?v=5`): universal question "Would you pick up $10 off the floor?" with Yes/No (owner picked, Dec 19). No real names, no prize wording.
- Max's `favorite_category` is "news" (old value), so his player sheet hides the Favorite row by design.
- Still Max-only: new Apple push key + 3 APNS secrets, web Apple sign-in test, Xcode archive. App Store 1.0.3 is Waiting for Review; the earlier 5.3.4 (real-money gaming) rejection was of the TestFlight beta build, Max already replied there.

## DEC 18-19 (read this first)
Owner Max wants VERY short replies, one step at a time, no long write-ups, and he hates anything that looks "AI" or scammy. Look: "mix of GeoGuessr and Sleeper" (flat, plain rows, site fonts Big Shoulders Display + Barlow, 8px-radius buttons). Show design options before big changes; he picks by letter.

### Done and live (pushed to main)
- Notifications (push + daily email cron), App Store 1.0.3 build 7 submitted (watch Apple review; if rejected read the exact reason first).
- UI overhaul as OVERRIDES only (`v3.css`, `v3.js`; `v2.js` loads them with a 1-minute cache key; index.html loads `v2.js?v=20261218a`). Do NOT edit `app.js`/`app.min.js` for design.
  - Profile is a tab (same on web and app), flat page, centered avatar, crown + centered initial, stats 4-up (v3d), stray close button hidden. Page behind it hidden, scroll locked (`html.mq-profile-open`, `mq-lock`).
  - Login/sign-up is a full-screen panel on phone, never scrolls (Apple, Google, email).
  - Header: Marqit + clock only; cleaner hamburger menu; Invite friends row says "+200 each".
  - Scores strip (`#sched-today`) is sticky at the top always (safe-area aware). Never hide it.
  - Bottom bar: color-only tabs (option A, no bubble), shrinks on scroll down, grows on scroll up; hysteresis and tap hold so it stays clickable.
  - No empty black strips: ticker hides itself when empty; pick-dock only shows on Play tab and hides at page foot.
  - Record card: framed, rounded 26px, date cells are rounded squares (not circles). "Your stats" block and extra lines on the leaderboard removed.
  - Question chips (points + lock time) side by side, smaller. Invite-welcome banner is a quiet one-liner. "Make your first call" band and app-promo band hidden when signed out.
  - News ticker filtered client-side to sports + pop culture only (whitelist hosts/paths + blocks politics, war, courts, economy, betting). Source edge function `fetch-news-ticker` was NOT changed.
  - First-visit "Free daily giveaway $10" popup: web only, signed-out, once per browser (`mq_prize_pop_v1`). Not in the app on purpose (Apple guideline 5.3.4).
  - Tap any player (leaderboard row, buddy row, voter name) opens a sheet: rank, points, streak, playing since, favorite (Sports or Pop culture). "Add buddy" inserts into `buddy_requests` (from me, to them, status pending); signed-out shows "Log in to add buddy". No picks shown, no following.
- Last commits: v3b, header overlap fix, player sheet trim, cache fix, v3c, no betting headlines, tab color-only, v3d (profile stats).

### Not verified (needs Max signed in on a phone / the app)
Profile page after v3d (ask Max for a screenshot), crown and initial centering, invite row, notification card, player sheet from the voter list, sending a buddy request end to end, bottom bar tappable on a real phone, in-app (Capacitor) path.

### Open items
1. DONE Dec 19 (Max said go): `profiles` locked down with column-level SELECT grants (migrations `profiles_column_lockdown_a/b/c`). anon + authenticated can only read: id, username, state, school, created_at, avatar_emoji, avatar_color, hide_from_leaderboard, banned, favorite_category, has_app, buddy_user_id, rival_user_id, hide_name_on_calls. notify_* are readable only by the owner through RPCs `my_notify_flags()` and `my_profile_full()` (used in v3.js, plus.js, app.js). A NEW profiles column is NOT readable until granted. Signed-in path not tested on a real account (only simulated in SQL): ask Max to open Profile and the notification toggle. Not checked: admin.html reads of profiles (admin only).
2. Day-1 check done: daily-email cron ran 9:05 AM ET, function returned 200 (recipient count not verifiable, no log table). DONE Dec 19: news now stops at the source with a DB trigger on `news_ticker` (`news_ticker_sports_pop_only`, migration of the same name): new kind='news' rows are dropped unless lane is sports/pop/music and the headline+summary clears the same HEAVY word list as v3.js. The edge function `fetch-news-ticker` itself is unchanged (it still fetches general/business/tech and the trigger discards them; sending its 42KB source through the deploy tool was refused). Old news-lane rows were NOT deleted (comments/votes may point at them); the client still hides them. To undo: `drop trigger trg_news_ticker_sports_pop_only on public.news_ticker`.
3. Sat Dec 19 about 9:05 AM ET: verify first daily-email send (about 81 recipients).
4. Add daily questions before Dec 21 (exist through Sun Dec 20). Follow the daily-question rules in CLAUDE.md and run `scripts/check-question-dates.sql`.
5. App Store promo text still says "Weekly group prize coming soon": ask Max before changing.
6. Max-only: replace exposed Apple push key + APNS secrets; test web Apple sign-in; renew Apple sign-in secret within 6 months (key "Marqit Sign In"); Xcode Archive + Distribute. Never touch Apple keys or Supabase secrets.

### Tips learned
- Cloudflare serves max-age=14400 on js/css despite `_headers`; only versioned or keyed URLs bust cache. index.html is no-cache.
- The shell cannot reach playmarqit.com; check the live site with the browser tool (fetch `/v3.css?x=...` from the page).
- The privacy plugin blocks Bash that touches `app.js`, `index.html` or the contact email, and heredocs into HANDOFF.md. Use Read/Edit/Write instead; do not work around it.
- Hard rules: never show city/building photos; never hide the schedule strip; never change sweepstakes rules, prizes or money without asking; never enter passwords/2FA; ask before messages, publishing, accounts, spending. Do not touch /Users/max/Desktop/marqit-site. Run `python3 scripts/check-html.py` (must say OK) before every push; push straight to `main`, never a PR.

---
# Older notes (Dec 9 and earlier sections below)

Dec 18: link-preview image (og-image.png) is now generic (no dated question) and its tag is ?v=4 on every page and in gen-daily/gen-today; X caches previews, so old shared posts may still show the old card.

Dec 17 (live): faster Play load (card data fetched in parallel, one buddy query, no second redraw); flat countdown and $10 strips; color launch badges; app card hidden in the app and for `profiles.has_app` accounts. app.min.js and redesign.css are `?v=20261217a`. Not checked: signed-in load time, real iPhone.

Dec 17 FINAL points (agreed with Max, migration `final_points_system_dec17`, all daily, no weekly limits): right call 100; all 3 right +100; +25 per buddy who also finishes all 3 (max 5 buddies); invite +200 each for inviter and friend after the friend's 2nd full day, max 5 friends a day, no total cap. Rivals, golden stars, boosts and extra invite bonuses are removed. Winner: most right, then rarer right calls, then earliest submit. How to Play and the home page say this.
Invite card: `invite.js` draws the card under today's calls for signed-in players, plus a welcome line for invite-link visitors; styles at the end of redesign.css. Signed-in view not yet seen for real.
OPEN: (1) `app_flags.referral_credit` is still false, so invite signups are not linked and never pay; turning it on was blocked by auto mode, needs Max's yes. (2) app.js still has old signed-in rival/star/invite-ladder text (rival and star elements are hidden by CSS). (3) "Remind" button next to buddies who have not played: not verified.

ON HOLD (Max, Dec 17): launch nothing until he fully understands it and says go. When it launches, do all of these together: (1) daily prize goes to most points earned that day, all invites count, up to 5 a day; (2) turn on invite credit; (3) anti-fake-account checks: verify the winner before paying, invites from the inviter's own device do not count, flag odd accounts for review; (4) update How to Play and home page wording to match.

Dec 17 evening, AD + OUTREACH (no site changes): (1) Ad plan: film REAL people on a phone (not AI actors; Meta can label AI people "AI info" and the FTC bans testimonials from people who do not exist). Script v2 and a talent agreement are in one 2-page PDF, "Marqit 15 Second Ad Script" (page 1 screenplay format, page 2 Talent Appearance Agreement; blanks for date, place, hours, pay; Max's name printed, unsigned; a lawyer should read it). The old Dec 10 script line "Top group wins $100" is dropped: no prize wording in ads, and it did not match the daily points. Title "Pick Three" vs "Call Three" still open (lottery name). Suggested test: also film an opening that starts with "Make three calls a day" and compare. Phone shot uses a real screen recording added in post. Still open: Meta swimwear rules, pay amount, shoot date and place. (2) Casting DMs: Max's sister sends them from her Instagram as "Creative Director" at Marqit (give her that role for real; no compliments on content, no price in the first message). First-DM wording was approved in chat; later messages (details, release, ID check of 18+) come after a reply. (3) Muse Video 2 / Higgsfield (Meta, Dec 16) was looked at; Max decided against AI actors for the paid ad. (4) LinkedIn name lists for daily-game builders were sent in chat only (men, US or UK, no repeats); they are NOT stored here because this repo is public.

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
- Dec 16 (Wed): BUILT (check script clean, only the 3 known Dec 9 rows): Lakers beat Timberwolves (9:30 PM ET, Target Center; two sources agree, Edwards out); Doncic over 35.5 pts vs Wolves (~35.9 PPG); Tatum over 26.5 pts vs Wizards (7 PM ET, Celtics-Wizards confirmed by two sources, so lock = tip). Note: "Bulls-Spurs" is Dec 18, not Dec 16. Next: Dec 17 (sports_games has no rows for Dec 15-17; confirm schedule from 2 sources). Dec 10 check: only confirmed Dec 17 game is 49ers at Chargers TNF (8:15 PM ET, SoFi, 3 sources); NBA 76ers/Mavericks that day has conflicting home/away and time; no verified 2026 records or injuries for SF/LAC. Max chose: WAIT and build Dec 17 on Dec 15, then write its History & lean rows at the same time.

## Site state (live)
- Front page is the morning layout plus: clock in the top bar (`#top-clock`), a first-visit "Win $100 in 3 steps" pop-up (once per browser via localStorage `mq_steps_v1`, skipped for ad traffic), and today's CSS: Log in white outline, Sign up solid green, invite progress bar green, brighter "request a prediction" box (`#play-suggest .sg-box`).
- Lesson: Max hated my one-screen layout rebuild on phone. For design, show options first and let him pick; no big rebuilds. His three goals, in his order: timer (done), the $100 made obvious (he picked prize design A, "three short steps next to the big $100", which is only partly done via the pop-up), then the three questions visible right away without scrolling. Still open: $100 at the top of the page and questions above the fold. Do this with mockups he can pick from.
- Dec 9 (afternoon): "Share your results" box now matches the request box (#242830, grey border, green button); Log in is now green-outlined (border #4FA37C, text #8FD6B1) to pair with solid-green Sign up. Not yet checked on a phone: the pop-up and today's CSS.
- Dec 9 (later): footer regrouped (links, one row of badges at 34px, social icon squares). "Share your results" is now ONE panel (inner box removed). Max answered: share + invite should be "one big button" (phone: native share menu; computer: copy link + small "Copied" note) and the same single Invite button everywhere. BUILT (Dec 9, ~1:30 PM): every share/invite goes through `mqOpenShareSheet`, now one tap: phone opens its own share menu (with the picture when there is one); computer copies the message + link and shows a small "Copied. Paste it anywhere." note (`#mq-note`). The old crowded sheet only shows as a fallback (`opts.sheet`) if the phone has no share menu or copying is refused. Labels of the three invite buttons were left as they were. Not yet checked on a real phone. app.min.js version `20261209b`, redesign.css `20261209f`.

## App push notifications (started Dec 9)
- All pushes go through the `send-push` edge function (now v22, source in `supabase/functions/send-push/`). It sends to browsers (push_subscriptions, VAPID) AND the iPhone app (new table `push_tokens`, via Apple APNs). Callers: push-results, lock-reminder, streak-reminder, friend-activity-push, push-nudge.
- DONE: `push_tokens` table + RLS; send-push APNs delivery; lock-reminder + push-results now also pick players who only have the app; iOS `aps-environment` entitlement + AppDelegate token hooks (in repo, not in any App Store build yet); app.js sets `notify_push` true when the player taps Allow in the app.
- DONE Dec 10: Apple key exists (Key ID TFQ7GD27M6, Team 6WMS836DA6) and Supabase secrets APNS_KEY_ID, APNS_TEAM_ID, APNS_KEY_P8 are all set (Dec 9). Push Notifications is checked on the com.playmarqit.app App ID. STILL ON MAX: build a new version in Xcode and submit it; the current App Store build cannot receive push. Then test one real device via send-push.
- Emails vs push (all now have a push twin, deployed Dec 9): results (push-results), streak reminder, lock reminder, morning-brief (top question + lean, Marqit+ members only), weekly-recap (score + streak), welcome-nudge (one push for new players with no picks; nudge_sent_at set once either channel goes out). weekly-recap and welcome-nudge sources are now in the repo. push-nudge is still deployed-only (not in repo): check it also reads push_tokens.
- native.js still hides the in-app "Turn on push notifications" row (that button uses web push). Leave hidden; the app uses the phone's own Allow prompt.
- Untested: nothing can be sent until the Apple key exists. After setting secrets, test with one real device via a send-push call.

## Next steps (in order)
0. HISTORY & LEAN RULE (Dec 10): every new slate must also get researched rows in question_insights (source 'claude', status 'approved', 5 bullets ending "helps/hurts YES", lean_yes_pct, lean_basis), written from sports_context(question_id) + team_leaders + a web check. The hourly draft-insights job only covers today+2 days, cannot use ESPN data for player-only questions (no team name in the text), and its AI helper has a small daily cap, so those stay on the generic 'baseline' placeholder. ALSO: if a question's text is ever edited, rewrite its insight row too (Dec 10 slot 3 showed a Nuggets/Warriors lean under a LeBron question). Done (Dec 10): every question Dec 10-16 now has a researched row (Dec 11 slot 1 Fury-Joshua too). Baseline filler is HIDDEN from players by RLS on question_insights (policies exclude source 'baseline'), so a question with no researched row shows no History & lean panel instead of generic text; still check the live panel looks fine when a row is missing. Each new slate MUST get researched rows the day it is built (Dec 17 next).
- Apple push: APNS_KEY_ID TFQ7GD27M6, APNS_TEAM_ID 6WMS836DA6, APNS_KEY_P8 set by Max in Supabase. That key's text was exposed in a chat screenshot: create a new key, revoke this one, update the 3 secrets. Max's Mac project has the new AppDelegate.swift and App.entitlements. Still to do in Xcode: confirm Push Notifications capability, bump build, archive, submit.
1. Ask Max / get his OK, then build Dec 17 (and keep going a few days ahead, one slate at a time). Dec 15 and 16 are built. Claude in Chrome was not connected last session, so share box/footer/Log in were NOT visually re-checked signed-in or on a phone; do that when a browser is available.
2. $100 visibility and questions above the fold: show 2-3 simple options on the real site, he picks.
3. Look at the new colors on a phone and laptop.
4. Unverified: the earlier "latest call" and "picture bug" fixes (Max asked about them; the picture bug was never pinned down).
5. Older pending ideas, only if he brings them up: Meta $140 ad test, video ads from his own recordings.

## LinkedIn outreach (Dec 10, ~1:30 PM ET)
- Message format (Max approved): "Hi NAME. I'm currently building Marqit, a daily prediction game. I came across your background and [your work at / what you're building at] COMPANY. I'd love to chat"
- Do NOT message anyone who invited Max first: Pratik Sharma, Sebastian Momtazi, Aram Khachaturyan, Ellie Barnett-White, Jo Madden (plus the earlier do-not-message list).
- SENT Dec 10 (10): Utsav Jain, Spencer McLaughlin, Tyler Kreitz, Alexander Katson, Ty Small, Keith Stein, Gilles Gallant, Jon Chik, Alex Blynn, Sonny Giuliano.
- ALSO SENT Dec 10 (10 more): Shivali Nathta, Daniel Son, Michael Barner, Matt Bresler, Jamin Horn, Melissa Jacobs, Tyler Maher, Dylan Shane, Joanna Brenner, Jonathan Phillips.
- Max said do NOT message students: Jake Johnson (skip), also skipping Ben Busillo and Sky Carrizo.
- NEXT (about 10/day, Max approved the wording): the Dec 8 then Dec 7 connections (Alex Swidler, Tyler Everett, Jonathan Garris, Shahryar Fazal, Dylan Manfre, Daniel Sands, Danny Carpenter, Luca Rosano, Ian Powers, Isaac Schade, Vishal Kolar, then Dec 7 list). Still need a company check: Ryan Knight, Brendan Murphy, Justin Herzig, Sky Carrizo, Xavier Davis. Nicholas DiNapoli connected Dec 10 (not reviewed).
- Tip: set the Chrome window to 1470x900 so the Send button is visible; use the connections search box, then Message.
- Also today: iOS 1.0.2 (3) uploaded to App Store Connect, not yet attached or submitted; Dec 17 slate added (no player photos yet); Twilio closed and cleaned up.
- Dec 10 later: Dec 17 player photos added in question_visuals (LeBron 1966 vs Flagg 5041939; Brunson 3934672 vs Booker 3136193; Purdy 4361741 vs Herbert 4038941). NBA times confirmed by two sources. iOS 1.0.2 build 3 is processed in App Store Connect but shows "Missing Compliance" (encryption question); needs Max's yes, then attach to a 1.0.2 version; submit only on his go. LinkedIn batch 3 scheduled for Dec 11 10 AM ET. Company lookups: Ryan Knight = Broad Street Sports founder (student at Rowan), Brendan Murphy = student, Xavier Davis = Navy Federal (skip), Justin Herzig = no company shown.

## Play-screen redesign (Dec 10)
- Phone: big $100 box with lock timer, 3-step strip (step 3 opens invite), first question YES/NO visible above the pick-dock. Hidden on phone: Invite button, events strip, news ticker, chips/crowd/trend on unanswered cards. Commit f42b300. Desktop not re-checked.

## iOS 1.0.2 submitted (Dec 10, 2026)
- Export compliance answered ("None of the algorithms"), version 1.0.2 created, build 3 attached, "What's New" saved, auto-release on.
- Submitted for App Review at 4:2x PM. Status: Waiting for Review (up to 48 hrs; Apple emails when done).
- Optional later: set ITSAppUsesNonExemptEncryption=false in Info.plist so the question isn't asked per build. EU trader status is Max's account item.
- LinkedIn: 20 messages sent Dec 10 total. Batch 3 (10 more) runs Dec 11 10 AM ET.
- Dec 10 later: big $100 box and timer box removed on phone; each unanswered question card has a small "$100 weekly prize / Locks in" line (script in index.html adds it). Commit 6aac7fb. Guest note hidden on phone. Next: Leaderboard redesign (preview first, Max wants to approve before live).
- Dec 10: desktop Play top now matches phone (commit 3bd1a96). 3 steps wording: Answer 3 questions / Submit your predictions / Win $100 (short version on phone). The iPhone app loads playmarqit.com (capacitor server.url), so it gets the same page with no new build. Dock still says "0 of 3 picked" (in app.js; Max may want that word changed).

## Ad shoot (Dec 10) — plan for when we record
- Model release ready: `scripts/Marqit-Model-Release.pdf` (1 page, Grand Media Group design, Florida law). Each model signs BEFORE filming, fill in payment, keep copy of photo ID. Not lawyer-reviewed yet.
- 15-sec script, 3 girls (18+), pool, 10 AM-2 PM: G1 "Pick me!" / G2 "No, pick me!" / G3 "Pick 3." / G3 "Make 3 calls every day on Marqit." (phone shows 3 taps) / G3 "Points add up all week. Top group wins $100. It's that simple." / All "Play free!" + playmarqit.com. Put MARQIT + "free daily game" on screen from frame 1.
- Open decisions for Max: add the 100-player condition to the $100 line? "Pick 3" (lottery name) vs "Call 3"? Check ad platform swimwear rules before paid.
- Test motion-graphic ad (no people) was made at /home/claude/ad/marqit-ad.mp4 (12 s); rebuild graphics to 15 s once clips arrive.
- Apple email Dec 10 6:20 PM: TestFlight "Marqit 1.0.2 (3) is ready to test". That is only the build being available to testers; App Review result still pending (Waiting for Review).

## LinkedIn connection requests (Dec 10, evening)
- Sent 3 requests, no note: Kurt Hansen (Motor Sports Media Group), Vince McKee (KEE On Sports Media), Jeremy Karp (Interstate 70 Sports Media). Verified in Sent list.
- LinkedIn search says the monthly profile search limit is reached (only 3 results). Premium would lift it; 808 invites already pending. More requests need Max's call (Premium) or reusing the People You May Know / mutual-connection routes next month.

## Dec 11 LinkedIn
- Max said: NO new intro messages today. The scheduled 10 AM ET batch must NOT send; only check inbox.
- Connection requests sent (no note): Ti Windisch, Max Tane, Barry Golombek, Sam Wagman, Dhaval Rajyaguru, Stephen Meyer, PJ Walsh (7, verified in Sent). Brady Crotwell click did not register (not sent). Pending: Vaishali Vishwakarma invited Max (Admattic), not accepted.
- Replies waiting for Max's OK (nothing sent): Utsav Jain (tell me more), Matthew Wadleigh (wants all 3 questions same category), Sonny Giuliano ("Thursday works"), Keith Stein ("What would you like to chat about?"), Graham Hill (free after 1pm PST, gmail given), Joanna Brenner (asks if hiring newsletter editor), Vishal Kolar ("on link").

## Dec 11 app fixes
- Removed city building photos, restored #sched-today on phones, app accepts question-photos/ files. Commits f2549e9, 5ccf8be.
- NOT verified live or in-app (browser tools dropped). Check Fury/Joshua/Tatum circles, scores strip, no buildings.
- Open: license/credits for photos in app; Leaderboard option 1 not approved; bottom bar wording; Dec 17 slate on Dec 15; APNS secrets in Supabase.

## Dec 13
- Leaderboard: rankings first. Step 1 says "Pick 3". Level bar removed. Full question cards restored (phone/app/desktop).
- Prize system: planning only, nothing live (needs Max "go" + official rules).
- Dec 14 slot 2 now Mason Rudolph over/under 199.5 pass yards (photo mason-rudolph-2026-12-14.png).

## Dec 14 (prize system built, NOT officially announced)
- DECIDED by owner: new calls 9:00 AM ET, lock 7:00 PM ET, results + winner 8:00 AM ET, reminder push 5:30 PM ET.
- Prize: $10 at 30 players that day, $20 at 100, $50 at 2,000 (players = signed-in, all 3 calls finished). Guest picks never count. Winner = most correct, then rarer correct calls, then earliest finish. No $100 tier yet.
- Built: 9 AM gate + countdown (`mqSecsToDrop`, app.js, client-side only: someone technical could read the calls early; server-side gate is a follow-up), prize hunt card `#mq-players` (rpc `players_today`), How to play simplified (index + /how-to-play), footer redesign, Request/Share boxes normal color, date field unboxed.
- DB: `players_today(date)`, `daily_winners`, `contest_excluded_users`, `compute_daily_winner(date)` (migration `daily_winners_v2`). TODO: a 15-minute cron `daily-winner` calling compute_daily_winner(yesterday ET) (the command that scheduled it timed out waiting on an approval; check `select * from cron.job`), delete test row for 2026-12-12 in daily_winners if still there.
- NOT done: 8 AM winner push, official rules (draft for owner), terms.html and other pages still mention weekly $100 group prize, random "Drop bonus" window (daily_drops) still runs, owner must tap-confirm results in admin (suggestions written to result_proposals).
- Buddy/rival: removed from How to play text only. Game still has them. Recommendation pending owner OK: keep Follow only, retire Buddy bonus + Rivals.
- Fixed index.html profile popup markup (Achievements glitch + a broken line that was hiding the whole page once balanced). `scripts/check-html.py` now checks raw text and tag balance; run before every push.

## Dec 17 (photo sheet, 7 PM run)
- Sent Max the photo-picks link for Dec 18-19. Waiting for labels: A = Downey (Dec 18 Popcornmeter), B = Hemsworth (Dec 18 $185M opening). No DB writes. Other Dec 18-19 questions already have photos; C-G are optional swaps.

## Dec 21 (v3j-v3m, app strip still unresolved on owner's iPhone)
- v3j/k/l/m: app scores strip + bottom bar geometry. Strip top forced to 0 (app scroll port already below status bar), no big box-shadow, fixed dark cover over status area. Owner's 9:01 screenshot still showed a blank strip (cards not drawn) before v3m; unverified after. I cannot test on a real iPhone. Check menu "App version" = 20261221a first.
- Added: 3-step account delete (native.js), 2-step email unsubscribe, _headers no-cache for / and app scripts, navy email header image (assets/email-navy.png, notify-results v44), admin own OTP login, first-visit popup (web only).
- Red test label already removed.
- Dec 21: Resend free cap (100/day) hit. Results emails now go via Brevo (free 300/day) when BREVO_API_KEY secret is set, Resend fallback; login codes stay on Resend. playmarqit.com authenticated in Brevo (DNS via Cloudflare). notify-results v45. Test email arrived 10:07. TODO: owner confirms it shows in Brevo Transactional > Logs, then deletes the old Brevo key (it was pasted in chat) and makes a new one for the secret. Intro popup now also shows in the iPhone app. App strip/spacing issues dropped by owner.

## Dec 21 (late) - app spacing
- capacitor.config.json: ios.contentInset = "never" (web page owns all spacing). v3n puts #sched-today below the status bar in that mode (html.mq-in-app.mq-inset-web).
- Verified in Xcode iOS Simulator (iPhone 17e): strip under status bar, no blank bands, bottom bar fine, intro popup shows in app.
- Real iPhone/App Store still needs a new build: run `npx cap sync ios`, then Xcode > Product > Archive > upload.
- notify-results v48: Brevo first, Resend fallback; subject includes the date. Supabase MCP secret storage is paused: add secrets by hand in the dashboard. Old Brevo key deleted, "marqit2" active.

- DEC 22 demo v2 (live, commit 3e21775): /?demo=creator shows the real Marqit logo x "YOUR LOGO" Creator and "Created by - Creator" on each question. Tall demo photo sent to owner.

## Dec 22 evening (owner edits, live)
- Scores: one swipeable date row + calendar (scores.js), day heading, "Next games" button on empty days, full team names, old All/NBA/NHL filter row hidden.
- Question boxes: "N voted" never clips (footer row wraps, v3.css v3ag).
- Profile: cover banner, big picture with camera button, Edit/Share pills (v3.js + v3.css v3ah). Not verified signed in.
- iOS: NSCameraUsageDescription added to Info.plist; needs the next app build (without it "Take Photo" can crash the app).

Dec 22 late: Scores verified live (dates, day heading, next-games button, NBA cards). A stale scores.js had stuck in cache under one ?v; fixed with a new ?v and no-cache in _headers. Any new versioned script needs a no-cache line there too. Profile still not checked signed in; iPhone app not checked on a device.

## Dec 22 late night
- wordmark.js draws every visible "Marqit" as the logo (public pages). Menu, sign-in, game pop-up, Challenge button, profile made so nothing is cut off (v3.css "v3ai").
- Scores redesigned (scores.js): "Top" tab = every league for the day, one card per league, score column + status column.
- 10:45pm round 2: Scores has one line of leagues, slim date row, no heading or footnote, no news ticker; Profile has Picks, Badges, Settings tabs and fits one screen. Owner feedback pending.

## Dec 22, 11pm
- Live: laptop profile is a right-side panel; notifications + invite sit inside Profile > Settings; Scores = one column, "Live now" first (Top tab and top strip), field always shows the ball (centre badge when the feed has no yard line); heading font is Barlow (no Big Shoulders); Challenge a friend is a list row.
- Not checked: signed-in profile on the live site, real iPhone. app.js/shared.js may still name the old font (CSS overrides inline styles).

## Dec 22, 11:15pm (replaces the font/design notes above)
- Owner: keep the ORIGINAL fonts (Big Shoulders headings). Do not swap them again.
- Scores is flat (no pills or bubbles) and full width. Challenge a friend is a flat green-tint bar.
- App promos (get-app card, App Store badge) hidden in the app and for accounts with profiles.has_app.

## Dec 22, 11:30pm (latest)
- Scores: tabs and dates flat; games in rounded boxes; max width 1000px; live first.
- App never loads real team logos (native.js, store rules): scores.js shows team initials in team color.
- Challenge a friend: the original outline button, small. Profile banner: flat dark with Marqit logo. "Calls locked" copy sits at the top of Play (v3.js).

## Dec 23 (morning)
- Owner focus: result grid + sharing, and ONE fan base (Knicks). Two-week test from Wed Dec 30: all three questions about the Knicks on game days, only strangers (no friends/family). Pass: 20 strangers play, 5 come back 3 days.
- Live: ONE result card. Signed-in: the grid sits inside the existing results card and its "Share your results" button shares it (v3.js v3ac). Guests: grid card above the questions. Owner: improve what exists, don't add duplicates. Proposed, not approved: merge "Share your calls" with the invite card. Shared text never names questions or picks. Not yet seen with a real signed-in account or on the results sheet.
- Next: a tracked Knicks link that also counts guests (needs a small database change), find 10 Knicks fan pages and draft the note (owner approves before anything is sent).
- Load glitches fixed (card fade, photo re-wrap, news column/bar jump).

## Dec 23 (later) share redesign
- Owner: share UI must be small; NO instructions or explanations in players faces.
- Live: one slim 64px bar (mqShareCard / mqShare in v3.js v3ad) for result, calls and invite; points only behind the "How points work" link. Old results card (#share-section) is hidden.

## Dec 23 (noon)
- Bonuses now: all 3 right +200, buddy +50 (resolve_day patched; how-to-play + v3ae text swaps).
- Group codes are word+4 digits; old_code still joins.
- NOT done: harder tiers (owner asked; proposed Analyst 1,000 / Pro 10,000 / Expert 40,000 / Legend 150,000). Thresholds are in the main app file, blocked here by the privacy filter.
- Odds on schedules: asked, researched, awaiting owner decision. Do not add without his yes.

## Dec 23 (1pm)
- Gold is now green everywhere except the crown; crown holder sees a gold theme (v3ai). Crown named on Play.
- Guests get a "Track your score" pop-up after 3 picks. In-site back button (v3ag); never trap the first screen (Google spam rule).
- style.css is browser-cached up to 4h; put urgent CSS in v3.css.

## Dec 23 (later)
- Leaderboard: #mq-lbtop (v3ah) moves the calendar to the top with rankings beside it (phone: top 3 above).
- After CSS edits bump ?v= on the stylesheet links in index.html, or browsers keep the old look for hours.

## Dec 23, ~2pm
- Owner: do NOT change things he did not ask for. Calendar (#record-card) must never be moved, resized or recoloured (perfect day stays gold).
- Lock time + points chips: always side by side. No dead space in question boxes or around prize/share bar.
- Share bar is #mq-grid.mq-sh (full width; crown sits inside it when wide). Top-three box #mq-lbtop sits above the calendar.

## Dec 23, ~2:30pm (replaces the ~2pm notes on rankings/crown/share)
- Top-three rankings box removed (owner does not want it). Leaderboard: the calendar section moves above Rankings (v3ah), not resized.
- Crown line lives in the Today's prize title, never in or next to the share bar. Computer: prize and share box share one row.
- Football field is capped at 460px wide, possession tag always shown.

## Dec 23 2:15pm
- Never restyle the Play .wrap (desk.js puts the News column in it at 1100px+; a grid override made News cover the questions). Prize and share are stacked, not side by side. Always test desktop WITH the News column loaded.

## Dec 23 2:25pm
- Owner: nothing should take over the screen, even after a tap. Opened game is a small box (440px). Share button is small and white. Calendar is first on Leaderboard (#mq-caltop, 460px). Signed-in view not verified.

## DEC 24: partner day (Dec 25)
- Dec 25: Christmas theme (end of v3.js) switches itself off Dec 26 9 AM ET; preview with ?xmas=1. Safe to delete after.
- Dec 25 1 AM: owner wants NO "Calls locked"/"New calls" boxes and no blank space; while waiting for 9 AM only a green countdown next to the profile (#mq-nextclock in v3.js).
- Dec 25 1 AM: partner header now follows the date of the questions on screen (shows when that slate goes live at 9 AM), "Created by" banner on all 3 cards, blank space removed (v3.js, v3.css).
- Header + "Created by" banner (v3.js/v3.css) show when slate_hosts has a row with logo_url for that day. Preview: /?hostday=YYYY-MM-DD. Dec 25 row, 3 questions and photos are set; prize rule unchanged.
- Not yet seen on the iPhone app. Live tracker does not cover team sacks.
- Dec 26 partner header and the partner's 3 questions are set (photos *-2026-12-26.png).
- Dec 28 partner header is set (question-photos/partner-2026-12-28.png). Partner has not picked questions yet; current 3 stay until they do.

- Dec 27 partner day: Cowboy Feed (replaced DC Dynasty). Header set; questions: Lamb over 85.5 rec yds, Dak 2+ pass TD, Javonte Williams TD. Dec 28 Celts Country questions loaded: Tatum 4+ threes, Queta 10+ reb, White 16+ pts (photos live).

## Dec 29: share pop-up
- v3.js v3sp: after the 3 calls are sent, a pop-up shows the red/green boxes, Post on X (first), Instagram, Facebook. Phones share a 1080px picture for IG/FB; computers save it (IG) or copy + open Facebook. native.js exposes mqFileShare (v 20261229a). The old floating bar is gone; the slim bar stays. Guest sign-up pop-up now waits until this one closes. Not checked: a real signed-in submit, real iPhone app.
- Dec 29 (owner): shared text has NO address and no logo, Wordle style, so no link preview. Invite/challenge links still carry the link.
- Dec 29 later (owner: "less AI, fun, more platforms"): 10:22 owner said cream/confetti was too playful and lacked the name, so it is now a dark brand card with the Marqit logo, and X, Messages, WhatsApp, Instagram, Snapchat, Facebook, Threads, More (v3.js pop(), v3.css #mq-sharepop). One pop-up only, lives in v3.js; do not build another. Owner asked for bonus points for sharing: NOT built, needs his answer on how many and whether they count toward the daily prize. Not checked: real iPhone app.
- 10:25 owner: must be readable in seconds, routine. Pop-up is now only logo, 3 boxes, big Send (phone share menu; copies on computers without one), small X and Instagram links; closes itself after a tap. This replaces the platform button grid above. Keep it this simple.
- 10:30 owner: 'only shows Instagram, too AI'. Now a white bottom sheet: black logo + small boxes, then plain rows Messages, X, Instagram, Snapchat, WhatsApp, Facebook, More, Not now. This replaces the Send button version.
- Dec 29 9:44pm owner: do it exactly like Wordle and others, no guessing. Now: white card, logo, date, 3 squares, crowd %, ONE Share button (phone share menu; computer copies + 'Copied results to clipboard'). No app list, no picture. Replaces all earlier share pop-up versions. Do not redesign unless he asks.
- Dec 29 9:50pm owner: share bonus LIVE, +50 once per slate day, total points only (official rules already exclude bonus points from the prize). DB: share_bonuses table + claim_share_bonus() RPC; client in v3.js pop(). Also raised Dec 30 Toney line to 8.5 receptions (0 votes then).
- Dec 30 9:45am: share pop-up did not open for the owner (signed in). Now it opens by watching the 3 picked cards (once per slate per device), not a button click. The pop-up matters a lot to him.
- Dec 30 10am: owner wants more for sharing and a simpler point story. Share bonus is now +100 (same as a right pick). Inline share bar opens the same pop-up. Points wording simplified (v3.js list, how-to-play).

## Holiday looks (built Dec 30)
- holidays.js: each switches itself on for its own day in 2027: Feb 14 (Big Game + Valentine), Mar 17, Mar 18 (tournament), Mar 28 (egg hunt), Apr 1, May 9, May 31, Jun 20. Owner said no to MLK, Groundhog, Mardi Gras, Jul 4.
- Previews: ?hd=biggame|stpatrick|madness|easter|aprilfools|mothers|memorial|fathers. No league logos or "Super Bowl"/"March Madness" wording. iPhone app not seen on a device.
- Sharing for the daily prize: owner wants it; proposed "sharing breaks ties" (rules change), waiting for his yes and hashtag choice.
- Dec 30 1pm: owner disliked the banner/emoji looks. Wants every holiday built like the Christmas theme (end of v3.js): drawn SVG flyer, light string, card topper, logo accessory, greeting character, soft particles, pick burst, share line. Feb 14 (Valentine's only) is rebuilt that way; the other eight still need it once he approves Feb 14.
- Dec 30 1:30pm: all eight holiday looks now drawn in the Christmas style (holidays.js, theme(k) + start()). Sent him a preview grid; waiting on edits.
- Dec 30 2pm, owner's correction: each holiday must be its OWN idea; only the character pop-up bottom right is shared. Rebuilt holidays.js with SCENES per holiday (balloons+wax seals, rainbow+pot, hardwood+hoop, meadow+hatching, googly eyes+fake scare, vines, flag+candle, grill). Waiting on his edits.
- Dec 30, owner: all eight approved for now. Each goes live at 9:00 (AM Eastern) on its day and runs to 9:00 the next morning.

## DEC 31 partner day: Outback To Endzone (O2E)
- Live: Hill over 39.5 rush yds, Higgins over 66.5 rec yds, Bengals defeat Ravens. Header set (partner-2026-12-31.png). History & lean written.
- All photos done. Old 3 questions moved to 1999-12-31 and voided (early votes kept there, do not count).
- Dec 31: push sent to the 3 early voters. New Year look toned down (no hat/hello/card glow). Crown holder now gets a gold card, gold cards and a daily gold shower (v3.js/v3.css; preview ?gold=1).
- Dec 31 later: New Year eve is a one-line countdown; bottom-right friend and confetti react to picks; no looping animation (owner saw lag, not yet rechecked on his phone). Invite card overflow on phones fixed.
- Dec 31 (owner yes): share before lock breaks daily-prize ties for slates from 2027-01-01 (compute_daily_winner, get_crown_holder, rules/terms/how-to-play/home copy, share pop-up). Order: correct, rarity, shared, first finished.
- Owner: no hand-added points for the early voters; the early-votes box was tried and removed at his request.
- Owner: keep the Jan 5/7/9 hockey questions for now.
- Dec 31 (owner yes): resolve_day now counts today for the streaks of the 3 early voters (no points, no picks copied). Nothing extra to do when scoring.
- Dec 31: New Year friend stays bottom right with an X (newyear.js v=20261231e). Owner is moving to a new chat; he has MARQIT_HANDOFF_Dec31.md.
