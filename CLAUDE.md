# Notes for Claude (standing instructions from the owner)

## Shipping changes
- Never ask the owner to open, click or merge a pull request. They do not want to merge anything themselves, ever.
- When a change is ready, commit it and push straight to `main` (fetch first; if `main` moved, rebase onto it, then push). Cloudflare deploys `main` automatically.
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

## Question photos (question_visuals) — the owner approved this look on Dec 11
- Every photo shows in a small round frame, and the site zooms it 1.6x from the top center. Only the top-middle of the image shows (x 75-325, y 0-250 of a 400x400 image).
- Always make photos with `scripts/make-circle-photo.py`: whole face visible (forehead to chin), face centered at (200,125), face about 190px tall, no borders or captions from screenshots. Never use a raw tight face crop (it gets cut off) and never a raw screenshot.
- A "vs" photo is only for questions about two people. A question about one person or one team gets one photo (for example, Celtics game = Tatum only).
- Name files with the date (e.g. `tyson-fury-2026-12-11.png`), push, wait for deploy, then update the row in question_visuals. Look at the result in the live circle before reporting.

## Handoff
Read scripts/HANDOFF.md at the start of every new chat: it has the current plan, slates and what is next. Update it before the chat ends.
