# RATCHET-WALKS-OUTLINES

The short board entry controls current state, ownership, dependencies and locks.

Left by RATCHET-WALKS-LEFT (handed back 9 December 2026), from Claude's answer on that card. Line Ground and walks,
built in the cloud. Behind `under-the-wall` (`dev`).

`test-open-routines` walks Ratchet's forty people on the town's box solids. The game walks them on the walking outlines
cut from the drawn town (`src/world/ratchet-walk-outlines.js`, installed by `installRatchetWalking`), with each kept
building's panels closed unless a player opened them. On the game's outlines more people stop short than the check
shows. Measured by RATCHET-WALKS-LEFT with the same forty people for 120 s, after that card:

| Change | Arrived on the box solids | Arrived on the game's outlines |
| --- | --- | --- |
| day to dusk | 40 | 31 |
| dusk to day | 39 | 31 |
| dark to dawn | 38 | 29 |
| dusk to dark | 40 | 40 |
| dawn to day | 40 | 40 |

1. **The check walks what the game walks.** `test-open-routines` loads the game's own walking outlines and kept doors
   for Ratchet, closed as a new player finds them, so its counts are the game's. The box-solid counts stay recorded
   until the new ones replace them, and no recorded count goes down.
2. **Each blocker is cleared by its cause**, found by RATCHET-WALKS-LEFT on the game's outlines:
   - the clutter band between the gate side and the back passage (x 13 to 15.5, z -7 to 5, metres from the Nest's
     middle), where Lug and the lamp guard stall or drop into the drain pit;
   - the closed panels of the kept buildings: the counting house holds Spanner and Sump in, and a House of Doors wall
     stops Sump short of his post. A walker uses a kept door the way a player can, or his post moves; a player's kept
     record is never changed to let him through;
   - the lamp pole by the gate (about (-9.1, 32.35)), where the relief guard stands against it;
   - the bar and the buggy line, where Tappet and some workers stop;
   - the gate chain, where the outside traders stop short of their posts outside it.

**Done** when every walk of day to dusk, dusk to day and dark to dawn arrives on the game's outlines within the check's
120 s, or the card names who cannot and why. Never loosen an arrival count.

**Checks:** `test-open-routines` with the game's outlines and the reason for each raised count in its comment,
`test-under-the-wall`, `test-story-people`, `test-walk-solids` (it fails on integration on the Night 2 walk
attachments, a separate card), the `look-wall-town-people` and `look-ratchet-walks` scenes, the four guards if a
solid or a drawing moves, and the build. A look at the town at day to dusk.

**Added by Claude, director, 9 December 2026, from the WALL-ASKS-LOOK merge.** The pen's wire, Dunk's chair and the
lamp's crate are drawn but not solid. Make them solid on the walk outlines, and on the car's where a car can reach them.
This needs the `walk-solids` lock.

## Claude answers (9 December 2026)

Settled before the code, and measured on the game's outlines with the check's forty people for 120 s.

1. **The check.** `test-open-routines` walks the same forty people a second time, at the same steps, on a grid with
   the game's own walking outlines installed (`installRatchetWalking`), as a new player finds the town: kept panels
   shut except the doors the town's people hold open for themselves (below), the gate chain shut from dusk to dawn
   as the game shuts it, and Dunk's chair where the part of day stands it. Its counts are a third recorded number
   for each change. The box-solid counts stay as they were, and none goes down.
2. **Each blocker, by its cause.**
   - *The gate chain.* The gap between the middles of the latch post and the hut post was 1 m, which left 0.81 m
     between the posts' steel bands, and trader 1 is 0.87 m across the shoulders. The gap is 1.2 m
     (`TOWN_GATE_GAP`), so a metre stays clear, and a walker crossing the chain's line first lines up on the gap's
     middle (`gapAim`). The car's open chain follows the same gap.
   - *The clutter band.* The Nest's clutter between the gate side and the back passage leaves one clear lane, and
     the gate side's corners (`GATE_WAY`) now follow it: down the west side at x 10.4, east at z 7.75, south by the
     bank at x 18, and across to the back passage at x 16.4. Every straight line between corners, and from a metre
     short of each corner to the next in either direction, is clear for a walker 0.47 m to each side. The back
     passage counts as part of the way.
   - *The kept buildings' panels.* A kept door that a player can open without a key opens for a town person whose
     way goes through it, while he is within 3.5 m of it, and shuts behind him (`townDoorHeld`). The people part
     keeps the list (`doorsHeld`, never saved); the walking outlines leave those panels out and the drawing shows
     them open. The player's own record of opened doors is never changed. Sump's porch post moves to the stair side
     of the House of Doors' first door, out of the reach of its open leaf.
   - *The lamp pole by the gate.* The relief guard's day post moves 1.5 m south of the pole, to (-8, 31.5).
   - *The bar and the buggy line.* Measured, not cleared: see "Left" below. Both come from how a person steps and
     plans a route, which every walker in the game shares, so they get a card of their own.
   - *Found on the way.* The back guard stood in the middle of the back passage at (26, -16), on the only way
     between the gate side and the town, and walkers going each way met in the gap beside him and stood there; he
     now keeps the door from beside its north post, at (26, -14.6). Chain, pushed back by a guard on the stair to
     his porch, flipped between two aims; the stair's side band is narrower on its first leg.
3. **The director's three things.**
   - *Dunk's chair* is cut into the walking outlines at both of its places, its post and the armoury wall
     (`dunk-chair`, `dunk-chair/dark`), and the walking grid stands the one the part of day uses. Whoever sits in it
     is solid himself, so the chair gives way to anyone within 1.1 m of its middle, letting Dunk (or the guard who
     keeps his post) sit down and get up. A car can reach it through the Stores gate, so the car meets it as a box
     that moves with it at dark and back at dawn, the way the gate chain's solid moves (`townDunkPostRequest`).
     Solid, the chair at his post (54, 39) stood on the armoury door's way in, 2 m short of the door, and the player
     and the search pair met it; Dunk keeps the door from a metre east of its middle, (55, 39), instead.
   - *The lamp's crate* is the one on Dunk's lamp stand by the armoury door, the only lamp crate WALL-ASKS-LOOK drew.
     Its slats are walking outlines with the stand and cage. A car met none of the three before; it now meets the
     lamp on its crate on its stand as one box (`ratchet/dunk-lamp`), sent with the chair's.
   - *The pen's wire.* Its stakes are walking outlines of the Nest. The strands run 2.6 m and more above the ground,
     over the wrecks, out of any walker's reach. Every stake stands inside a pen wreck's or tyre plug's car solid, so
     a car on the ground already meets them; those solids now reach the stakes' tops (3.15 m) under the wall, so a
     car in the air meets the wire too.

**Measured** with `test-open-routines` at the hand-back (the box solids' counts did not move):

| Change | On the box solids | On the game's outlines, before | After |
| --- | --- | --- | --- |
| day to dusk | 40 | 31 | 38 |
| dusk to day | 39 | 31 | 35 |
| dark to dawn | 38 | 29 | 33 |
| dusk to dark | 40 | 40 | 40 |
| dawn to day | 40 | 40 | 40 |

The "before" counts are RATCHET-WALKS-LEFT's, taken with the chain open all day; the check now shuts it from dusk.

**Left: RATCHET-WALKS-BODY.** The people still stopped on the game's outlines are named there with their causes: a
town person steps as a square while his route is planned for a round body, so lines the route calls clear catch
corners (the bar's bench end, the buggy line, the outside traders' pitches, a stall pole); the Flat Tyre's first row
of seats and one stall place are narrower than a route cell; and two long walks (the lamp guard at dawn, Sump by day)
are still under way at 120 s on the box solids too.

## Round 2 (director, 9 December 2026): Dunk asleep in his chair

Round 1 passed (the gate's gap, the guards' posts, Spanner, Sump's stairs and porch, and the new solids). One fault is
left on this card. In the "Dark: Dunk asleep at his post" tile Dunk lies face down on the ground beside the lantern
while his chair stands empty by the wall, and he reads as knocked out, not asleep. Ask: he sleeps slumped in his chair,
head dropped and arms loose, with the chair and Dunk together at his post and both clear of the armoury door's leaf as
it swings; the chair's solid outline moves with it; a sheet with the dusk and dark tiles from the same place.

### Claude answers round 2 (9 December 2026)

1. **Why he lay down.** Every sleeper in the open land is drawn lying on a side, and Dunk's dark row is a sleep post at
   his post, so he lay there. His chair moved to the armoury wall at dark to leave him the ground.
2. **The pose already exists.** The drawing has a pose for someone who sleeps in a seat of his own: Old Smoke at the
   shared fire sleeps on the people drawing's stool with his legs seated, his body slumped, his head dropped and his
   arms swung loose (`seat: 'stool'`). Dunk's chair holds that stool inside its seat by day. A sleep post can now name
   a seat (`seat: 'stool'` on Dunk's dark post), `townSleepSeat` reads it, and the open-land loop in `world-job.js` sets
   it on the drawn person at each step, so Dunk is drawn in the pose. The drawing no longer makes the open land's
   side-lying pose win over a seat (`story-people-view.js`).
3. **The chair stays where he is.** It stands at his post by day and in the dark, so `dunkChairPlace` has one place,
   the walking outlines lose `dunk-chair/dark` and are cut again, and the car's box for the chair is sent once, with
   the lamp's, instead of moving at dusk and dawn. The outline and the car's box are both taken from that one place,
   and the chair is drawn there, so they cannot part; the change note measures it.
4. **Clear of the leaf.** The open leaf of the armoury's iron door is a drawn plane at x 55.05 from z 39.55 to 41.05,
   hinged by the doorway's east jamb, its free edge and handle at z 39.55. It does not move in the game; swung shut it
   would sweep the quarter circle of 1.5 m about (55.05, 41.05), whose nearest point to Dunk is its free edge. Measured
   on the drawn body, Dunk asleep in the chair reaches 0.45 m in front of the middle of his post and 0.46 m to each
   side, so at (55, 39) his knees were 0.10 m from the free edge. His post moves 0.3 m south, to (55, 38.7), which puts
   his knees 0.40 m and the chair's front edge 0.64 m from it. The way in along x 54 is as clear as before: only z
   changes.
5. **The sheet.** The dusk and dark tiles are taken from one stand and one camera, so that the same view shows Dunk
   awake and asleep in the chair.
