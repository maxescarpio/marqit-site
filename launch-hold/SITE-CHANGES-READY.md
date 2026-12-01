# Go-live checklist for the Weekly Group Prize (nothing here is applied yet)

Order, when the lawyer approves and the owner picks a start date:

1. Fill the yellow `[...]` items in `official-rules-weekly-group.html`, `git mv` it to `/official-rules.html`, remove its `noindex`, link it in the footer next to Terms.
2. Run `supabase/launch/20261201_weekly_group_prize_LAUNCH.sql` in the Supabase SQL editor.
3. Replace these lines (all currently say no prizes and mention Marqit+):
   - `index.html` ~667 FAQ "Is money involved?": "Playing is free. No wagering and no purchase necessary. Each week the top group of 2-4 players wins a $100 gift card. See the official rules."
   - `index.html` ~885 and ~932: "Free to play. No wagering. Weekly $100 group prize." / "Three calls a day, the same three for everyone. Free to play, no wagering."
   - `how-to-play.html` ~149: same FAQ text as above.
   - `terms.html` ~59: "Points and in-app tokens have no cash value. A weekly prize is available to eligible groups under the Official Rules."
   - `privacy.html`: add winner info collected (name, email, age and identity confirmation, tax form if required) and how long it is kept.
4. Remove Marqit+ from the product: hide the Marqit+ tab and pitch (`plus.js`, "Marqit+" labels in `app.js`, FAQ lines, waitlist button). Rebuild with `scripts/minify.sh` and bump the `?v=` tags. The database objects can stay.
5. Add a "Weekly prize" view in the Groups tab using `get_weekly_group_prize_standings()` and a note that groups of 4 have the best odds.
6. App Store Connect: update description and screenshots in v1.0.1. Leave Content Rights for the lawyer.
7. Send the Stripe note (`STRIPE-NOTE.md`) after the lawyer approves.

Open product items before launch: add bonus points to the weekly score if bonuses should count, snapshot rosters at Monday 12 a.m., store the 18+ confirmation, group-size 2-4 notice in the app.
