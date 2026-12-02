# NEW PLAN (Dec 1): Weekly Group Prize replaces the mail-in drawing

The held pack is now: `official-rules-weekly-group.html`, `LAWYER-BRIEF.md`, `STRIPE-NOTE.md`,
`SITE-CHANGES-READY.md` and `launch-hold/weekly_group_prize_LAUNCH.sql`.
Nothing is live and no dates are set. The mail-in drawing files below are superseded
(Marqit+ is not launching for 4-6 months, so no automatic entry and no free-entry route is needed).

# Free mail-in entry (AMOE): held back until the rules are approved

Nothing in this folder is deployed. `.assetsignore` keeps `launch-hold/` off the live site.

`free-entry.html` is the public page. The yellow `[...]` pieces are placeholders that need the real
prize, dates, mailing address, eligible states, drawing name and a link to the official rules.
Your lawyer writes the rules; the page only summarizes them.

## To go live (in this order)
1. Lawyer approves the official rules and the structure of the giveaway.
2. Fill every yellow placeholder in `free-entry.html`.
3. Run `supabase/launch/20261104_amoe_mail_in_entries_LAUNCH.sql` in the Supabase SQL editor.
4. Move the page to the site root: `git mv launch-hold/free-entry.html free-entry.html`, and remove `<meta name="robots" content="noindex">`.
5. Add a link to it (footer in `index.html`, next to Terms), and update the site lines that say
   "no cash prizes" (index.html about section, terms.html) and "playing earns no entries" (plus.js).
6. In the admin, open the Giveaway tab, create the drawing, and log each card as it arrives. The pool shown there is valid mail-in cards plus Marqit+ members subscribed at that moment, one entry each.
7. Before launch: update what Stripe was told (support thread of Nov 2). It says Marqit+ gives no entry; this structure enters members automatically.

## Official rules page (hidden)
`launch-hold/official-rules.html` is the draft rules as a page. Counsel edits the wording, then: fill the yellow `[placeholders]`, `git mv` it to the site root, remove the `noindex` meta tag, and link it from the footer and from `free-entry.html` ("official rules link" placeholder).

## Privacy Policy at go-live
Add to `privacy.html` when the drawing launches: mailed-in entries collect full name, date of birth, home address, email and signature, used only to run and verify the drawing and contact winners, kept [period] then destroyed; winners also provide identity/age confirmation and tax details (Form W-9 where required). Cards are not shared except as the law requires. Counsel to confirm wording.

## Contest framework (built Dec 2, 2026, OFF)
Database: contest_config (enabled=false), contest_flags, contest_rosters, contest_results (one row per week = one winner), contest_audit; functions contest_* (internal) and admin_contest_* (admin only). Admin > Contest tab. Cron snapshots rosters only when enabled and a start date is set. Still needed before go-live: CAPTCHA (Cloudflare Turnstile + Supabase Auth captcha setting; owner sign-in), state prompt at signup (only a few profiles have a state), counsel review of rules.
