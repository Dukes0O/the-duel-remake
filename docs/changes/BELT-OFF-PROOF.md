# BELT-OFF-PROOF
Checked `1dc56dc8e420c9fc2e0de1d2334d4ebd7facfa69` on integration `790792be4`. Node 22 and memory saves.
Rerun passed `test-under-the-wall` (104 walks, 8 climbs), `test-open-doors`, `core` (804), `test-replays` (306), `test-combat-replays` (12) and `test-world-composition` (65).
Carried forward `test-open-roam`, `test-story-people`, `test-home-ground`, `test-open-market-day`, `test-open-roam-start`, `test-open-routines`, `test-world-job-mode`, `test-open-shared`, `test-open-state` and the `npm run build` pass at `6de459bdf`.
**Changed assertions.** Replaced the draft's first-meeting expectation for Parts, Dough, Outside and Family with the quoted scrap and goods changes and an unchanged shopkeeper memory after reload, per Claude. Named Ratchet traders remember the first trade after reload. Odessa and Moss record the first visit with the launcher selected, and both services complete.
Added three guard counts through the real world-job view, a drawn-weapon control, bribe and correct-answer cases for Sworn and non-Sworn guards, retreats without grid coverage, and uphill and downhill refusals. Existing assertions from integration are intact.
**Removed.** Answered branch question.

## For Claude to review
Claude confirmed that only named traders keep customer memory. The four unnamed shops trade at the quoted terms. The Works guard fixture exercises mixed allegiance because the authored guards belong to Sump.

## For Claude to run
No additional checks are assigned by the card.
