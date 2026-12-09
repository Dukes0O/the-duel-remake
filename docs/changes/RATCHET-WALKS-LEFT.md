# RATCHET-WALKS-LEFT

Status: ready to merge

Built by Claude in a cloud session for Codex, 9 December 2026, on `cloud/RATCHET-WALKS-LEFT`, cut from
`origin/integration/wasteland` at 7bc030cb3 and merged with f43331503 before the checks. The design is settled on the
card under "Claude answers", with what changed while building under "Found while building". The one question the
card did not settle, the game's own walking, is answered on the card under "Claude answers, 9 December 2026". Behind
`under-the-wall`, like the rest of Ratchet.

## What changed

- **Chain's steps.** `src/world/open/wall-town-ground.js` cuts a flight of steps into the gate yard's south bank,
  from the yard floor at (-15, 34.6) up west to the east edge of Chain's porch at (-27, 34.6), 1.6 m wide like the hut's
  other ramps (`CHAIN_STEPS` in `src/world/open/content/wall-town.js`). The town drawing already draws a ramp of kind
  `steps` with treads, so the steps are drawn as they are walked. The walking outlines are cut again
  (`src/world/ratchet-walk-outlines.js`, `node tools/world-outlines.mjs ratchet --write`).
- **Ways between levels** (`src/world/open/wall-town-people-rule.js`). A walker bound for another level makes for the
  way's near end by the ordinary rule, then follows its corners: Chain's steps, starting from a corner on the yard floor
  beside their foot, and the stairs from the Stores yard to the ledge and the House of Doors, whose corners all lie
  inside the boards. Before, Chain and the relief guard never reached the hut, and Sump stood outside the Stores yard.
- **The plank road.** The children on the plank road follow it over the roofs instead of crossing the gaps between
  homes, and their track runs out and back the same way. At dusk the Rattlings sit on the roofs above their doorsteps
  (`src/world/open/content/wall-town-people.js`), a metre to the street side of the planks, where the game's walking
  outlines let a walker stand on all five roofs. No child needs a ladder; no new movement.
- **The corners round the Nest.** The turn at the back passage's west mouth moves a metre clear of the rock toe, with
  a corner between the toe and the lean-to; before, walkers between the town and the gate side stepped back and forth
  there for the rest of the walk. A walker follows the corners only as far as the point nearest his place, inside the
  Nest too while he is on them (Sump no longer walks across the drain pit), and one far beyond either end makes for that
  end first.
- **Nearer posts.** The outside traders wait for morning just outside the gate chain instead of 100 m out on the road.
  Lug keeps the east end of the gate yard by day, two metres clear of the walkers' line, and at dusk takes the bar seat
  by the Flat Tyre's street door; worker 5, whose seat that was, takes Lug's old one.
- **Doors.** A wall's end stops a walker as a square corner as far out as his shoulder reaches, so a walker half a
  metre off a doorway's middle counted as in line with it and still caught the jamb: the back guard and worker 4 did so
  at the Flat Tyre's street door, backed off until they were in line again and caught it again. A walker now heads
  through a doorway only when his straight line to the point 3 m beyond it keeps his shoulders half a metre inside both
  jambs (`doorway` in `wall-town-people-rule.js`). A walker just in through a doorway carries on clear of the wall
  before turning, as one coming out already did. Lining every walker up on the middle of every door was tried first
  and jammed the Flat Tyre's crowd (day to dusk fell to 31 arrivals).
- **The rubble at the foot of Chain's steps.** In the game two rubble stones of the Rats' Nest lay at the steps' foot
  on the walking outlines, and Chain stood against them. Under the wall the Nest drawing
  (`src/world/open/looks/rats-nest-look.js`) leaves out the rubble at the foot of the steps; every other stone keeps
  its place, and the Nest drawn without the wall is unchanged. The outlines are cut again.
- **The route a walker keeps.** `followRoutine` (`src/world/open/routine-rule.js`) drops a walked route once the aim
  has moved on within the repath distance, as a town walker's corners do; keeping it sent Chain back to the route's end
  each time he left it, and he stood on that ring. Tin Town's arrival counts are unchanged.

## Measured

`test-open-routines`' own driver (all forty people, 0.05 s steps, 0.4 m arrival test, 120 s), on clean integration at
7bc030cb3 and on this branch:

| Change | Before | After | Still walking at 120 s after |
| --- | --- | --- | --- |
| dark to dawn | 34 | 38 | Sump (down from the ledge, about 135 s), the lamp guard (off his round) |
| dawn to day | 40 | 40 | |
| day to dusk | 36 | 40 | |
| dusk to dark | 39 | 40 | |
| dusk to day | 32 | 39 | Sump (down from the ledge, about 135 s) |

A player sees only day to dusk and dusk to dark: a night in Ratchet ends at the hearth. Both now bring all forty
people to their places. Lug is the slowest, at 112 s at day to dusk.

The crowds at doors, as each walker's arrival time. The mothers reach the wash-house at 44, 53 and 65 s, before and
after alike. The nineteen people who sit in the Flat Tyre:

| Change | Before: arrived, median, slowest | After: arrived, median, slowest |
| --- | --- | --- |
| day to dusk (walking in) | 18, 37 s, 87 s | 19, 38 s, 112 s (Lug) |
| dusk to day (walking out) | 17, 43 s, 77 s (Lug and the back guard never arrive) | 19, 53 s, 113 s (Lug) |
| dark to dawn (walking home) | 18, 40 s, 77 s | 19, 43 s, 115 s (Lug) |

The slower median at dusk to day is the back guard and worker 4 waiting their turn at the street door instead of
stalling in it: the back guard arrives at 102 s, and nobody steps back and forth in the doorway.

**In the game's own walking.** The game walks its people on outlines cut from the drawn town, with the kept buildings'
panels closed unless a player opened them, and `test-open-routines` does not load those. Measured with the same forty
people on the game's outlines for 120 s: day to dusk 28 before and 31 after, dusk to day 29 and 31, dark to dawn 29
and 29, dusk to dark and dawn to day 40 after. At day to dusk nobody who arrived before stops arriving, and Chain and
the Rattlings now arrive. What stops the rest there is older than this card: a band of clutter between the gate side
and the back passage (x 13 to 15.5) where Lug and the lamp guard stall or drop into the drain pit; the kept buildings'
closed panels (the counting house holds Spanner and Sump in, and a House of Doors wall stops Sump short of his post);
the relief guard against the lamp pole by the gate; Tappet and some workers between the bar and the buggy line; the
outside traders, who stop at the gate chain. Claude's answer on the card: hand back now, with both measures
recorded, and clear those on a new card, `RATCHET-WALKS-OUTLINES`.

`test-open-routines` records the raised counts (38, 40, 40, 40 and 39) with the reason in its comment: a changed
assertion under rule 18 that only raises what the test demands.

## Pictures

`docs/board/looks/ratchet-walks-left/round-1.jpg`, with the builder's verdict in `round-1-review.md`, from the new
picture-only scenario `look-ratchet-walks` (`tools/scenarios/look-ratchet-walks.mjs`, listed in
`tools/run-browser-scenarios.mjs`; sheet by `tools/art/ratchet-walks-sheet.py`) at 2b75c980e. Seven views at day and
dusk, each with the walker's position read from the game: Chain at the gate by day, on his steps 21.5 s into dusk and
at his porch 8 s later; Lug at his day post; the Rattlings on the roofs at dusk; Sump on the ledge stairs 25.5 s into
dusk, with the counting house's kept door opened for the picture; the Flat Tyre's street door 40 s into dusk, eleven
drinkers inside and one in the door. Accepted as the builder's look. No world signature moved.

## Checks

Run on this branch at 2b75c980e (`origin/integration/wasteland` at f43331503 merged in) with memory-only storage,
`node tools/run-tests.mjs --jobs 1 --keep-going`, 51 suites: the four guards, the card's own, and every older suite that
names a file this card changed (`wall-town-people-rule.js`, `wall-town-people.js`, `wall-town-ground.js`,
`wall-town.js`, `routine-rule.js`, `rats-nest-look.js`, `ratchet-walk-outlines.js`).

- **Guards:** `core` (src/test.js) passed; `test-replays` passed; `test-combat-replays` passed; `test-world-composition`
  passed (65 checks across 32 events).
- **The card's own:** `test-open-routines` passed with the raised counts (38, 40, 40, 40 and 39); `test-under-the-wall`
  passed; `test-story-people` passed; the `look-wall-town-people` scene passed (30 pictures) and the new
  `look-ratchet-walks` scene passed (7 pictures), both at 2b75c980e.
- **Passed:** test-barricades-walking, test-browser-scenarios, test-burned-camp-pen, test-burned-camp-rescue,
  test-career-backup, test-crew-motion, test-field-battle, test-home-ground, test-home-hens-look, test-manifest-await,
  test-night-2, test-night-2-polish, test-night-2-rest, test-night-2-scenario, test-night-walking, test-npc-yielding,
  test-open-ash-wagon, test-open-dog-came-back, test-open-long-haul, test-open-mall-road-toll, test-open-missions,
  test-open-night-mail, test-open-pen-drain-bank, test-open-roam, test-open-roam-start, test-open-rolling-roadblock,
  test-open-salt-mile, test-open-sites, test-open-somebody-elses-flag, test-open-state, test-open-the-beacon,
  test-people-whole, test-rats-nest-look, test-river-crossings-walking, test-save-points, test-site-ground,
  test-site-reach, test-storage-budget, test-town-vehicles, test-walker-looks, test-wall-room-camera,
  test-wall-room-cutaway, test-wall-room-dress.
- **`test-walk-solids`** fails, and fails the same way on clean integration: the Night 2 walk attachments (`walker-1`
  and the other carts) differ from `NIGHT_2_WALK_ATTACHMENTS`, and the suite stops there before its Ratchet checks.
  A scratch copy with only that one assertion left out (not committed) passes all 40 of its tests, the cut Ratchet
  outlines among them. Claude is carding the Night 2 failure.
- **`test-blender-output`** names a file this card changed and fails here and on clean integration alike: it runs the
  laptop's Blender, which this cloud session does not have. Left out of the 51; the laptop's run covers it.
- `npm run build` passed. `node tools/test-board.mjs` passed (649 checks). `node tools/test-repo-hygiene.mjs` passed.

## What is left

- `RATCHET-WALKS-OUTLINES` (new, on the board): the game's walking outlines and kept doors loaded into
  `test-open-routines`, so the check measures what the game walks, and the walks that still stop there cleared by
  their causes: the clutter band between the gate side and the back passage, the kept buildings' closed panels holding
  Spanner and Sump, the lamp pole by the gate, the bar and buggy line, the outside traders at the gate chain.
- Sump's walk down from the ledge to his shack at dawn takes about 135 s, and the lamp guard coming off his round at
  dawn slides along the Tappet office's east wall for 20 s before the route search takes him round. Neither change is
  one a player sees; a small card if they matter.
- Jinx still drops 3.6 m from the plank road to Nan's bus at dusk instead of walking down: the den has no way down a
  walker can take, and a ladder a walker climbs is a new movement that needs Claude's word first.
- `test-walk-solids` fails on integration as well, on the Night 2 walk attachments; its Ratchet check never runs there.
- A hand walk of the gate yard and Chain's steps at dusk, on `CLAUDE-HAND-DRIVES` if Kyle wants one.
