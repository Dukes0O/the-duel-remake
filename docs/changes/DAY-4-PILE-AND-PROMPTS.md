# DAY-4-PILE-AND-PROMPTS

Status: ready to merge

The play-tester's Day 4 drives (10 December 2026) found two small faults: the truck at the Boneyard pile faces the wrecked bomber, and
three on-foot combat prompts are left in the layout during the crane and kiln frames. Day 4 stays behind `story-day-4`; nothing is
saved differently, and no pay or save code is touched.

## What changed

- **A turning bay at the pile.** The Boneyard road used to end 40 m short of the wrecks and the truck arrived heading straight at the
  east wreck's nose (42 m on), so a plain W after loading ran it into the fuselage (the headless drive ended at 3 km/h, 58 m on, nosed
  into it). The road now stops 75 m short of its old end, runs on 24 m, swings 38 m across to the east, the open side, and comes back
  20 m, so the truck reaches the pile heading up the road, towards home. The pile moved to the end of that turn (about 48 m east of where
  it was); every point of the bay is 45 m or more from the nearest wreck and the pile is 69 m. The wrecks are not moved and stay solid.
  The way home leaves the pile for the road's last point but one (`step.home`), not back round the turn. The constants are `PILE_BAY` in
  `src/world/jobs/day-4-outing.js`.
- **The three prompts are put away while the crane is worked.** The combat hud is hidden whole during a stationary step (the crane,
  the kiln count), but the on-foot action line, aiming mark and "your car" pill kept whatever shown state they last had, so a layout
  read found them present (action text left over, the mark not hidden). `src/combat-hud.js` now sets all of them hidden when a
  stationary step runs, and the first frame on foot sets each again from the state. The `story-day-4` scenario's crane and kiln frames
  check the three nodes carry `hidden`, as well as that none shows.

## Checks run

- `tools/test-day-4.mjs`: 37 tests, all pass. The new test holds the bay: two bay rows and the pile close the road, the last leg points
  within 35 degrees of the way home, the legs are as long as `PILE_BAY` says, the bay's mouth, far end and pile are 40 m or more from
  every wreck, the bomber is still where it was, and the way home skips the bay. Three older tests that read the way home as the
  reversed road now read `step.home` (the haul marker still shows the gate before the yard, the next road point toward home, and
  holds the gate line until the tail is clear); none was loosened.
- Real drives through the real `App` (headless, pure pursuit at 40 km/h, Medium): out to the bay and the pile, four girders loaded,
  home to the forge ring and on into the crane: both before and after. Before: stopped at (4292, 3016) heading south; W for 8 s ends at
  3 km/h, nosed into the east wreck. After: stopped in the bay heading east; W for 8 s runs 70 m at 58 km/h with nothing in the way.
- In the game page (Chromium, `story-day-4`, memory-only saves): the three prompts' `hidden` state in the crane frame, the raised
  crane and the first kiln frame; before, the action line and the mark are not hidden there; after, all three are. The look sheet is
  `docs/board/looks/day-4-pile-and-prompts/round-1.jpg`.
- The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-walk-solids`, `test-combat-hud`, `test-review-evidence` and `npm run build` pass, with integration (73deddeca) merged. The lane tier since that tip: 59 of 60 pass; the one failure is `test-full-check`, which needs `pwsh` and the laptop (it fails the same way on every cloud run).
- Not run here: the `story-day-4` browser scenario itself (it times out in the cloud container) and a hand drive; both are left for the
  laptop.
