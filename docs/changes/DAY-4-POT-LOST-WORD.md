Status: ready to merge
Built: Moss reports each lost lump and its cause immediately; Auntie repeats it at Tin Town's gate before the kiln. Existing story-day-4 dev switch; no other Day 4 rule changed. Design committed first as 731595304; no card departures.
Checks on this commit's code: PASS core (804), test-replays (306), test-combat-replays (12), test-world-composition (65), test-day-4 (40), test-day-3, test-day-3-looks, test-day-3-mesa, test-day-3-screens, test-job-solids, test-story-chapters, test-story-sound (266), test-p4-audio (retry outside sandbox for installed ffmpeg), test-world-job-mode, test-feature-flags, test-board, test-boarding, test-repo-hygiene, test-repo-hygiene-rules (242 on unchanged retry after Windows EBUSY), npm run build, git diff --check.
Assertions: none changed or removed; two new tests cover causes, final-frame loss, silence without loss, gate speech and the unchanged kiln continuation. Fingerprints unchanged. No save/money/pay functions changed: src/world/jobs/day-4.js advanceDay4 adds only transient potLoss/potLossSaid; settleDay4Ships, ledger and save format unchanged.
Claude: run story-day-4; hand-drive a fast rough ships trip, a partial-pot arrival and a successful delivery; photograph Moss's caption and Auntie's gate reminder. Browser scenes/pictures cannot run in this sandbox. Independent code review at merge. Follow-up card: hygiene-rules' transient Windows temp-folder lock; failed fixture duel-repo-hygiene-oChWSF is outside this lane's cleanup boundary.
Lines: Moss says the first six (with the prefix shown); Auntie repeats them without that prefix, using the last two for speed. Existing cue: night.one.grey.
- Moss: A lump in the pot has gone out because the bumps knocked the heat out of it.
- Moss: A lump in the pot has gone out because we drove too fast over rough ground.
- Moss: A lump in the pot has gone out because the cold took the last of its heat.
- Moss: The pot has gone out because the bumps knocked the heat out of it.
- Moss: The pot has gone out because we drove too fast over rough ground.
- Moss: The pot has gone out because the cold took the last of its heat.
- Auntie: A lump in the pot has gone out because you drove too fast over rough ground.
- Auntie: The pot has gone out because you drove too fast over rough ground.
Removed: the silent loss/return path only; no rules, tests or assets removed.
