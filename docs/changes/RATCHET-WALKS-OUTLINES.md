# RATCHET-WALKS-OUTLINES

Status: ready to merge

Built by Claude in a cloud session, 9 December 2026, on `cloud/RATCHET-WALKS-OUTLINES`, cut from
`origin/integration/wasteland` at 904728e5c with `cloud/RATCHET-WALKS-LEFT` merged in (this card needs it), merged with
`origin/integration/wasteland` at cfb88a249 (WALL-ASKS-LOOK's chair, crate and wire), and merged again at f54fd23c1
(batch 3, RATCHET-WALKS-LEFT among it) before the last checks. The walking outlines cut from that merge come out the
same. The design is settled on the card under "Claude answers (9 December 2026)", with the director's added item (the
pen's wire, Dunk's chair and the lamp's crate) above it. The card holds the `walk-solids` lock. Behind `under-the-wall`,
like the rest of Ratchet.

## What changed

- **The check walks what the game walks** (`tools/test-open-routines.mjs`). The same forty people walk a second time, at
  the same steps, on a grid with the game's walking outlines installed (`installRatchetWalking`), as a new player finds
  the town: kept panels shut except the doors the town's people hold open (below), the gate chain shut from dusk to dawn
  as the game shuts it, and Dunk's chair where the part of day stands it. Its arrivals are a third recorded count for
  each change, with the same search and lookup budgets as the other two. The box-solid run and its counts are unchanged.
  The whole check takes 131 s here.
- **The gate's gap** (`src/world/open/content/wall-town-way-in.js`, `wall-town-people-rule.js`). The gap between the
  middles of the latch post and the hut post was 1 m, which left 0.81 m between the posts' steel bands; trader 1 is 0.87
  m across the shoulders and stood outside all day. `TOWN_GATE_GAP` is 1.2 m, so a metre is clear. The latch post is
  drawn 0.2 m further from the hut, and the car's open chain leaves the same gap. A walker crossing the chain's line
  lines up on the gap's middle first (`gapAim`).
- **The way round the Nest** (`GATE_WAY` in `wall-town-people-rule.js`). The Nest's clutter between the gate side and
  the back passage leaves one clear lane, and the corners now follow it: down its west side at x 10.4 to z 9.5, east at
  z 7.75, south by the bank at x 18, and across to the back passage at x 16.4. Every straight line between corners, and
  from a metre short of each corner to the next in either direction, is clear for a walker 0.47 m to each side on the
  game's outlines. On the old corners Lug, the guards and the traders met the clutter, or stepped down into the drain
  pit. The back passage now counts as part of the way, so a walker in it no longer turns for his place inside it.
- **Kept doors held open for the town's people** (`townDoorHeld` in `wall-town-people-rule.js`,
  `src/world/open/parts/people.js`, `src/world/ratchet-walking.js`, `src/world/open/looks/wall-town-look.js`,
  `src/world/open/site-view.js`). A kept door that a player can open without a key (not the iron or padlocked ones)
  opens for a town person whose way goes through it, while he is within 3.5 m of it, and shuts behind him. The people
  part keeps the list of held doors each step (`doorsHeld`, in its runtime state only, never saved); the walking
  outlines leave those doors' panels out and the drawing shows them open. The player's own record of opened doors
  (`kept.openings`) is never changed. Spanner and Sump could neither leave the counting house at dusk nor come back by
  day.
- **Posts** (`src/world/open/content/wall-town-people.js`). Sump's porch post at dusk and dark moves to the stair side
  of the House of Doors' first door, (131.5, 65): in front of the middle door, the first door's open leaf stood between
  him and the stair. The relief guard's day post moves 1.5 m south of the lamp pole by the gate, to (-8, 31.5). The back
  guard keeps the back door from beside its north post, (26, -14.6): in the middle of the passage at (26, -16) he stood
  on the only way between the gate side and the town, and walkers going each way met beside him and stood there (Lug, on
  the box solids too). Dunk keeps the armoury door from a metre east of its middle and sleeps there in the dark (round 2
  moves him to (55, 38.7) and sits him in his chair: see "Round 2"); the armoury guard's place (`guard-armoury` in
  `content/wall-town.js`) moves with him. At (54, 39) his chair, once solid, stood on the door's way in, 2 m short of
  the door: the player walking in from the door's outside point stopped against it, and the search pair, sent round it,
  met the door's open leaf and stood there. The chair now stands 0.29 m clear of a walker on that line. In round 1 its
  place in the dark was against the wall west of the door; round 2 removes that. The lamp stays where WALL-ASKS-LOOK put
  it, now across the doorway from him. The point where a player lifts Jinx's kite off the armoury roof stays at (54,
  39): it is not Dunk's post.
- **Chain on the stair to his porch.** Pushed back by a guard, he stood where the stair's side band flipped him between
  two aims. The band is narrower on the stair's first leg (`stairAim`).
- **The director's three things** (`walk-solids`).
  - *Dunk's chair* is cut into the walking outlines at its place, from the drawing's own placement (`dunkChairPlace`,
    used by the drawing too; round 1 cut a second place against the armoury wall for the dark, which round 2 removes).
    Whoever sits in it is solid himself, so the chair gives way to anyone within 1.1 m of its middle, and Dunk, or the
    guard who keeps his post, can sit down and get up. A car can reach it through the Stores gate, so the car meets it
    as a box sent with the lamp's (`townDunkPostRequest`); people on foot meet the outlines instead.
  - *The lamp's crate* (Dunk's lamp, the only lamp crate WALL-ASKS-LOOK drew) is a walking outline with the stand and
    the cage. The car met none of them; it now meets the lamp on its crate on its stand as one box (`DUNK_LAMP`), sent
    with the chair's box (`townDunkPostRequest`). The town draws every box in `town.solids`, so the lamp's box is not
    one of them: put there first, it was drawn as a tall post over the lamp, and the pictures showed it.
  - *The pen's wire.* Its stakes are walking outlines of the Nest; the strands run 2.6 m and more above the ground, over
    the wrecks, beyond any walker. Every stake stands inside a pen wreck's or tyre plug's car solid (measured, all ten),
    so a car on the ground already met them; under the wall those solids now reach the stakes' tops (3.15 m), so a car
    in the air meets the wire too.
  - The outlines are cut again (`node tools/world-outlines.mjs ratchet --write`, `tools/ratchet-outlines.mjs` now cuts
    Dunk's chair): the gate's latch post moves, and the crate adds 21 boxes, the stakes 19 and the chair 2 at each
    place.
- **Checks that name what moved.** `ratchet-reach-check`'s list of named posts a player cannot stand on gains Dunk's
  post, the relief guard's turn at it and the armoury guard's place, all under the chair (at (55, 38.7) since round 2):
  each is still talked to or used from beside it, which the check measures. `look-wall-town-people` (the WALL-ASKS-LOOK
  pictures) frames and stands beside Dunk at his moved post.

## Measured

`test-open-routines` at the hand-back. Ratchet on the box solids did not move. On the game's outlines, "before" is
RATCHET-WALKS-LEFT's measure, taken with the chain open all day; the check now shuts it from dusk as the game does.

| Change | On the box solids | On the game's outlines, before | After |
| --- | --- | --- | --- |
| day to dusk | 40 | 31 | 38 |
| dusk to day | 39 | 31 | 35 |
| dark to dawn | 38 | 29 | 33 |
| dusk to dark | 40 | 40 | 40 |
| dawn to day | 40 | 40 | 40 |

The new count is recorded in `test-open-routines` with its reason in the comment (rule 18: a new assertion that only
demands what arrives now). The box-solid counts and Tin Town's stay as they were.

Tried and not kept: planning town walkers' routes for the square's corner (route clearance 1.2 times the walker's
radius) brought one to three more people in, but stopped a mother at (45.6, -57.4) who arrives without it; at 1.42
times, more stopped in the bar.

## Pictures

`docs/board/looks/ratchet-walks-outlines/round-1.jpg`, with the builder's verdict beside it in `round-1-review.md`: the
gate's gap from outside the chain, the relief guard's and the back guard's moved posts, Spanner in the counting house's
door held open for him at dusk, Sump on the ledge stairs and at his moved porch post, and Dunk at his moved post by day
and asleep there in the dark (round 1's tile, which round 2 replaces). They are the `look-ratchet-walks` scenario's own
pictures (14 views, 0 warnings, 0 errors), taken at 91a9ee138 in a memory-only open roam under the wall; the scenario
now also reports the doors the town holds open. RATCHET-WALKS-LEFT's seven views are retaken in the same run and look as
they did. Earlier takes found the gate's camera inside the rock and the lamp's car box drawn as a post over the lamp;
both are fixed, and the review says how. The world signatures do not move (`test-world-composition`, below), so no
signature is regenerated.

## Checks

In this cloud session, with memory-only storage. The last run is at 20374e389, this card's work with
`origin/integration/wasteland` at f54fd23c1 merged in.

- **Lane tier** (`node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --jobs 3 --keep-going`): 87
  passed, 2 failed, in 581 s. The runner picked 89 suites that read what this card changed, the guards among them.
  Before the last merge, at 91a9ee138, the same tier picked 101 suites (RATCHET-WALKS-LEFT's files counted then) and
  gave 99 passed with the same two failures.
  - The four guards passed: `src/test.js` (core, 74 s), `test-replays` (119 s), `test-combat-replays` (4 s) and
    `test-world-composition` (65 checks across 32 events, 46 s). The world signatures do not move.
  - The card's own suite, `test-open-routines`, passed (130 s), with the counts under "Measured".
  - `test-under-the-wall` passed (67 s: 108 production walks, 8 hatch climbs, 15 rooms, 16 closed buildings, off-state
    exact). It runs `ratchet-reach-check` and `ratchet-state-check`, which passed inside it.
  - Older suites that name what moved passed, among them `test-story-people`, `test-people-whole`,
    `test-rats-nest-look`, `test-burned-camp-pen`, `test-crew-motion`, `test-site-ground`, `test-site-reach`,
    `test-open-roam`, `test-open-sites`, `test-open-state`, `test-scablands-scene`, `test-home-ground`,
    `test-wall-room-camera`, `test-wall-room-cutaway`, `test-wall-room-dress`, `test-browser-scenarios`, `test-board`
    and `test-repo-hygiene`.
  - `test-full-check` failed: its copy step needs `pwsh`, which this container does not have (`spawnSync pwsh ENOENT`).
    It fails the same way on clean `origin/integration/wasteland` at cfb88a249.
  - `test-walk-solids` failed at line 234 (Night 2's camp cart attachments, `deepStrictEqual`). It fails the same way on
    clean `origin/integration/wasteland` at cfb88a249 and at f54fd23c1, whose merge note names it; this card does not
    touch Night 2.
  - Left to the night by the runner: `test-arena-shove`, `test-convoy-tanker-art`, `test-first-person-cloth` and
    `test-first-person-polish`.
- **`walk-low-headroom-check`**, run on its own because `test-walk-solids` stops before it: passed.
- **`npm run build`**: passed (built in 2.7 s).
- **`look-ratchet-walks`** (browser scenario): passed, 14 pictures, 0 warnings, 0 errors, at 91a9ee138 (the look
  sheet's) and again at 20374e389. Against the first take, no picture changes in more than 1.5 per cent of its pixels,
  where a person stands a step apart.
- **`look-wall-town-people`** (browser scenario, WALL-ASKS-LOOK's pictures, which frame Dunk's post): passed, 35
  pictures, 0 warnings, 0 errors, at 91a9ee138 and again at 20374e389. Dunk is seated within 0.1 m of (55, 39) by day
  and hands the chair over; its `dunk-seated` and `dunk-chair` pictures show the doorway clear between his chair and the
  lamp, and no box drawn over the lamp. After the merge the jacket views change with WALL-DRESS-LOOK's new jacket cloth,
  and the street views with the sky's clouds; the town is the same.

Round 2, at d8791ea9f (this card's branch, with `origin/integration/wasteland` as merged above; integration has since
gained 109 commits, which merge into this branch with no conflicts (`git merge-tree`), but the checks below were not run
on that merge, so the merge's own guards stay to do):

- **Lane tier**: the pose change reaches the shared people drawing and the open world job, so the lane picked 543 suites
  this time. The runner was stopped by this session's 40-minute limit at suite 434, with 3 failures; the other 110 were
  then run by hand, three at a time, with one failure. In all, 540 passed and 4 failed, none of them from this change:
  `test-full-check` (no `pwsh` here), `test-salt-flats` and `test-salt-flats-art` (they read `C:\Users\...` art library
  paths that this container does not have) and `test-walk-solids` (the known Night 2 cart rows, as before).
- The four guards passed (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`), and so did
  `test-open-routines` with its arrivals unchanged, `test-under-the-wall` with the new Dunk check inside it,
  `test-people-motion` and `test-people-whole` (the pose is the one the drawing already had), `test-story-people`,
  `test-rats-nest-look`, `test-board` and `test-repo-hygiene`.
- `npm run build` passed. `walk-low-headroom-check`, run on its own as before, passed.
- `look-ratchet-walks` passed (16 views, 0 warnings, 0 errors) and `look-wall-town-people` passed (35 pictures, 0
  warnings, 0 errors) with Dunk at his new post.

## Round 2: Dunk asleep in his chair

The director passed round 1 and asked for one more thing. In round 1's dark tile Dunk lay face down on the ground beside
the lantern while his chair stood empty by the wall, and he read as knocked out. He now sleeps slumped in his chair at
his post, with the chair and Dunk together and clear of the armoury door's leaf. The design is on the card under "Claude
answers round 2".

- **The pose** (`src/world/story-people-view.js`, `src/world/open/wall-town-people-rule.js`,
  `src/world/open/content/wall-town-people.js`, `src/arena/modes/world-job.js`). Every sleeper in the open land is drawn
  lying on a side. The drawing already had a pose for someone asleep in a seat of his own, Old Smoke on his stool at the
  shared fire: legs seated, body slumped, head dropped, arms loose. Dunk's dark post now names that seat (`seat:
  'stool'`; his chair holds the stool inside its seat by day), `townSleepSeat` reads it, and the open town's loop sets
  it on the drawn person each step. The drawing lets a seat win over the open land's side-lying pose.
- **The chair does not move.** `dunkChairPlace` has one place, the walking outlines lose `dunk-chair/dark` (24,784 boxes
  now, 2 fewer), and the car's box for the chair is sent once with the lamp's, not moved at dusk and dawn. The walking
  grid no longer needs the part of day, so round 1's change to `test-under-the-wall`'s search is taken out.
- **Clear of the leaf.** The open leaf is a drawn plane at x 55.05, z 39.55 to 41.05; it does not move in the game, and
  swung shut it would sweep 1.5 m about (55.05, 41.05). Dunk asleep reaches 0.45 m in front of his post's middle, so at
  (55, 39) his knees were 0.10 m from the leaf's free edge. His post, the armoury guard's place and every check that
  names them (`test-under-the-wall`, `ratchet-reach-check`, the two look scenarios) move 0.3 m south to (55, 38.7): his
  knees are 0.40 m and the chair's front edge 0.64 m from the free edge. Only z changes, so the way in along x 54 is as
  clear as before.
- **A new check** in `test-under-the-wall`: at every part of day Dunk keeps one post and sleeps in a seat while nobody
  else does; the chair is drawn, cut and boxed round one middle; the outline lies inside the car's box; the car's box is
  sent once and never again at dusk or dawn; and the chair's front edge stays half a metre short of the leaf.
- **Pictures.** `docs/board/looks/ratchet-walks-outlines/round-2.jpg`, with `round-2-review.md`: Dunk by day, at dusk
  and in the dark from one stand and one camera, and a closer view of the dark. The scenario reports what is drawn:
  `sit` by day and at dusk, `sleep` with `seat stool` in the dark. The first run of the scenario found a leftover call
  to the removed placing function in the town's drawing, which the node suites do not reach; it is fixed and the
  scenario passes (16 views, 0 warnings, 0 errors).

## What is left

- **RATCHET-WALKS-BODY** (new card, on the board): the people still stopped on the game's outlines, with their causes. A
  town person steps as a square of his radius while his route is planned for a round body, so lines the route calls
  clear catch corners: the bar's bench end, the buggy line, the outside traders' pitches, a stall pole. The Flat Tyre's
  first row of seats and one stall place are narrower than a route cell, so Spanner and Tappet have no route out of
  their seats at dawn and by day. The lamp guard at dawn and Sump by day are still walking at 120 s, on the box solids
  too. When the cast first takes Dunk up, his solid chair places him 0.76 m beside it, and he walks into it within half
  a second; the card names that too.
- The town's other dressing (crates, stalls, tables) is still driven through by a car, as before this card; only the
  lamp and Dunk's chair are new car solids.
- A hand walk through the gate's gap and the back passage stays on `CLAUDE-HAND-DRIVES` if Kyle wants one.
