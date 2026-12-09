# FIRST-CUT-PLAY

Claude plays Day 3, Day 4 and Night 5 by hand, one chapter a round, mends the small faults the play finds and puts
the larger ones on cards. No chapter is switched on for players by this card. No save, pay or money change.

## Round 1: Day 3

### How it was played

`tools/hand-drive.mjs` in a visible Chrome on a private port, sound on, memory-only saves, with only Day 3's switches
on (`hidden-road`, `story-choices`, `story-day-3`, `crew-gear`, `warlord-cards`). Eight plays from the forge to the
results page: the bridge fought on Easy and on Medium, the ships way, the South Ford, under the mesa, the toll paid,
and the toll refused on Easy and on Medium. The riders never damaged the car on either difficulty, so the wrecked
ending was reached by setting the wreck by script; that one ending was seen, not played. The way "Turn back for the
long road" joins the ships way, which was played, and was not played again on its own.

The pictures are on one sheet, `docs/board/looks/first-cut-play/round-1.jpg`, with its note beside it.

### What a player meets

- **Fun:** the bridge raid and burning the ash banks ("get within 9 m and hold 4" matches the flamethrower's key),
  Mabel's cut under the mesa, Dace's lantern line through the dark ford, Imre's radio call and its warning of riders,
  and the endings that remember the choice ("Clinker remembers the ember you gave him at the bridge").
- **Bored:** the well road and the road home are each about two minutes behind Bess with nothing in them
  (DAY-3-PACE).
- **Stuck:** in the ford, Bess could be left stuck in the last metres with no way to free her (mended); at the bridge,
  parked rider cars can box the car in while her gas drains (DAY-3-BRIDGE-FIGHT).
- **Unclear on screen:** the forge's map opens over the choices and letters the ways A to D while the choices number
  them 5 to 8; the cut's caption names no keys; the results page has no backing; the map called each road's end
  "ROAD WELL/18" (mended) (DAY-3-SCREENS).
- **Unfair:** the wrecked ending is almost out of reach, because the riders aim only at Bess; and a fight lost at the
  first bank ends the day in the tow within a minute (DAY-3-BRIDGE-FIGHT).
- **Faults seen:** Clinker stood inside the car at the toll; his last word after a fought crossing came from nobody,
  630 m past the bridge; the kiln count faced away from the kiln; the rides home held a raised rocket launcher (all
  mended); the girder sack still cannot be followed, the ships are not drawn on the ships way, and the tow at dawn
  starts in the night (DAY-3-LOOKS).

### Mended

| What | Where | Seen again |
| --- | --- | --- |
| Bess stuck in the ford's last 12 m is let off when the car waits at the far bank, instead of draining dry | `src/world/jobs/day-3-rule.js`; new case in `tools/test-day-3.mjs` (failed before the mend, passes after) | rule test |
| Each of Bess's roads names its end on the map and road arrow ("Across the bridge") | `src/world/jobs/day-3.js` | sheet tile 16 |
| The car stops 14 m before Clinker at the toll talk | `src/world/jobs/day-3.js` | tile 3 |
| Clinker stands at the bridge's far end for the fought crossing's last word, the girders behind him | `src/world/jobs/day-3.js` (the deck's end measured at 667 m along the road) | tile 4 |
| The kiln count is staged and framed as Day 4's: Cinder at the kiln, the player beside her | `src/world/jobs/day-3.js` | tile 10 |
| The tow and the running-board ride are watched with empty hands, as the kiln count is | `src/render3d.js` | tile 12 |

`tools/hand-drive.mjs` also changed: it captures the whole window (a clipped capture returned old frames on a screen
scaled to 150%), and before a key it waits 350 ms for the pause screen to clear, as it already did before a mouse
press.

### Cards

DAY-3-BRIDGE-FIGHT (Codex Sol), DAY-3-SCREENS (Codex Sol), DAY-3-LOOKS (Codex Astra, with the decision that the ships
are drawn whenever `story-day-3` is on), DAY-3-PACE (Claude, design).

### Verdict

Day 3 plays from start to end on every way, but it is not ready for Kyle and Gratian until DAY-3-BRIDGE-FIGHT is
done: a refused toll can end with the car boxed in and the day lost through no choice of the player's.

### Checks

Run once on the branch with `integration/wasteland` merged in (8 December, 19:57 to 20:11), output kept in the lane's
ignored `.evidence`:

- 35 suites in one run: the four guards (`src/test.js` 804 passed, `test-replays`, `test-combat-replays`,
  `test-world-composition`), `test-day-3`, `test-day-3-mesa`, `test-day-4`, `test-barricades-walking`, the 22 suites
  that name `src/render3d.js`, `test-board`, `test-repo-hygiene` and `test-review-evidence`. 34 passed. The hygiene
  suite failed on the sheet's name, `day-3.jpg`, which the placement rule reads as a raw capture; the sheet was renamed
  `round-1.jpg` and the suite passed on its rerun.
- Browser scenarios `story-day-3` and `story-day-4` passed. `story-day-3-mesa` failed: the mesa way's dusk talk threw
  "hearth is not defined", because this round's kiln change had removed the hearth helper that the talk still uses. No
  node suite reaches that step change. The helper was put back, and `story-day-3-mesa` passed on its rerun (21:22).
- `npm run build` passed.
