# Notes for Claude (standing instructions from the owner)

## Shipping changes
- Never ask the owner to open, click or merge a pull request. They do not want to merge anything themselves, ever.
- When a change is ready, commit it and push straight to `main` (fetch first; if `main` moved, rebase onto it, then push). Cloudflare deploys `main` automatically.
- Before EVERY push run `python3 scripts/check-html.py`. It must say OK. It catches raw code showing as visible text (the "Achievements" glitch, Dec 14). Never push if it fails.
- Then check the live site (https://playmarqit.com) and report what you saw. Keep the report short.
- Only stop and ask first if a change can't be undone or could reasonably go two ways (for example anything that changes the sweepstakes rules, prizes, or money).

## How the owner likes to work
- Short replies. No long write-ups.
- Do the work yourself with the tools connected; don't hand steps back to the owner unless they truly need their own sign-in (for example Google Search Console login or a DNS record).

## Site basics
- Static site on Cloudflare (`wrangler.jsonc`), `app.js` renders the game in the browser.
- `index.html` loads `app.min.js`, a minified copy of `app.js`. After ANY edit to `app.js`, rebuild it with `scripts/minify.sh` and bump the `?v=` on its script tag, or the change won't reach players.
- Use clean URLs without `.html` (`/how-to-play`, `/privacy`, `/terms`, `/ambassador`) in canonicals, sitemap and links.
- Internal tool pages stay noindex (`/post`, `/video`, `/howto`, `admin`, `widget`, etc.).
- `launch-hold/` holds sweepstakes pages that are not live yet. Do not publish them without the owner's say-so.

## Daily questions (daily_questions in Supabase)
- A slate is the three questions for ONE day. Every question must be about an event that happens ON its question_date (Eastern time), never the day before or after.
- Before adding or editing questions, check that day's real schedule (sports_games table or the web). If a day has no big games, pick other events that day; do not borrow from tomorrow.
- After any insert or edit, run scripts/check-question-dates.sql and fix every row it returns.
- Never change a question that already has votes without asking the owner first.
- Wording: a win/lose question says "defeat", never "beat" (e.g. "Will the Lakers defeat the Timberwolves on Wednesday?"). Do NOT add the weekday ("on Wednesday"); only event names like "on Sunday Night Football" stay. No city names for pro teams ("the Bulls", not "the Chicago Bulls"). Player over/under questions state the line ("more than 24.5 points").
- Keep questions SHORT (owner rule, Jan 1): short team names ("Texas", "Wake Forest", "the Jazz"), no nicknames added on top, "touchdowns" not "touchdown passes". Example: "Will Texas defeat Wake Forest by more than 2.5 points in the Rose Bowl?" The exact details stay in resolution_criteria.

## Question photos (question_visuals) — the owner approved this look on Dec 11
- Every photo shows in a small round frame, and the site zooms it 1.6x from the top center. Only the top-middle of the image shows (x 75-325, y 0-250 of a 400x400 image).
- Always make photos with `scripts/make-circle-photo.py`: whole face visible (forehead to chin), face centered at (200,125), face about 190px tall, no borders or captions from screenshots. Never use a raw tight face crop (it gets cut off) and never a raw screenshot.
- A "vs" photo is only for questions about two people. A question about one person or one team gets one photo (for example, Celtics game = Tatum only).
- Name files with the date (e.g. `tyson-fury-2026-12-11.png`), push, wait for deploy, then update the row in question_visuals. Look at the result in the live circle before reporting.

## iPhone app must match the website (owner rule, Dec 11 — can never happen again)
- The iPhone app loads the live site, so check BOTH the web view and the app path (`mq-in-app`, `native.js`, `okUrl` in `app.js`) before reporting.
- NEVER show city or building photos anywhere (`.mq-hero` in `shared.js` stays disabled and hidden in CSS).
- NEVER hide the scores/schedule strip (`#sched-today`, "Today's events") on phones or in the app. Only the news ticker and clock may be hidden.
- Files in `question-photos/` are accepted in the app; never rely on the Wikipedia fallback in `native.js` for people we already have a photo for.
- Do not tell the owner a fix is done until the app path was checked. Do not ask him questions about these; just fix them.

## Partner creator days (owner rule, Dec 29: no hiccups)
- Have EVERYTHING changed and checked the day before, before 9 AM go-live: question text and resolution criteria, one photo per question, History & lean, partner header/logo.
- Swapping or rewording a question does NOT refresh its History & lean (`question_insights`). Reset that row and read the new text for all three questions before saying the day is ready.
- Check the app path too, and tell the owner right away which photos are still missing.

## Questions always in view (owner rule, Jan 1)
- The three questions must be visible when the page opens. Holiday banners, recap cards and decorations stay small (one slim row above the questions); anything bigger goes below them.
- Check this on a laptop and a phone, web and app, before shipping any look.

## Handoff
Read scripts/HANDOFF.md at the start of every new chat: it has the current plan, slates and what is next. Update it before the chat ends.
