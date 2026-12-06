# NIGHT-5-GATE — raid stall handoff

- Before the fix, Medium Watching and Hunting both stopped at one extinguished lamp. The measured walk test found 44 empty paths to the gate, pump and mast lamps.
- Raid throwers can now stop beside a solid lamp, and the search covers the whole town. Exact destinations remain in use for the store, gate and exits.
- Checked source `76c207f52`. All 135 measured routes from 15 landings passed. The longest stationary interval was 0.30 seconds. Both Medium raids progressed past the forge lamp.
- Chrome ran a full live minute with the player left at the hearth. The second lamp went out at 30.56 seconds. The existing close-ups and the Watching and Hunting hand-drive entry also passed with memory-only storage.
- The 48 selected suites (including four guards), both raid tests and the production build passed. Night 1 Easy used the lamp route. Old Smoke and Field Battle stay in the night tier. Replay and world fingerprints passed with their existing pins.
- Existing assertions were kept. Evidence is in `.evidence/2026-12-05/NIGHT-5-GATE/raid-stall/`. **Removed** — None.
- The next handoff still owes the ember refund when a thief is turned before the wall. The gate story awaits this review.

## For Claude to review

Check the walking matrix and the second-lamp screenshot against the failed hand play.

## For Claude to run

Run `node tools/run-browser-scenarios.mjs --scenarios look-town-raid --jobs 1`. In the private memory-only hand drive, use `raid watching`, `raid hunting`, `raid dark` and `raid hunting-dark` to judge the four-minute raid and how long each raider stands in the fire.
