# NIGHTS-THINGS

The short board entry controls current state, ownership, dependencies and locks.

**02:15, 6 December 2026 (Claude, the people's session): the men on the girders, settled before the code.** The
row is built in the people's session, which hands it to the check-in session for its merge check. It is seen on the
Girder Bridge in Night 1 (the East Road, behind `story-everburn`, which is not yet released) and in Day 3 (behind
`story-day-3`).

1. **Who stands up there.** Ash Men with the thrower's body (`ASH_BODIES.thrower`: short, heavy, sacks on a strap
   across the chest), in both coat shades, on the lighter level only, because they are seen from a car. Never
   Clinker: he is one man and stands on the road. Day 3's two stand-ins (`bridge-thrower-0` and `-1`, drawn as
   `clinker` 5 m above the kerbs in `src/world/jobs/day-3.js`) are replaced.
2. **Where.** On the top chords of the truss (`girderBridgeGeometry`: 5.4 m above the planks, 0.55 m wide, 7.8 m out
   from the road's middle), facing in over the road. Night 1: one man above each of the three stretches where the
   ash falls (`bridgeAshPlan`'s gaps), on alternate sides. Day 3: four men along the stretch where ash falls on Bess
   (410 to 715 m along her path), two on each side.
3. **The throw.** The thrower's own throw: the arm goes back and comes over, and the sack leaves his hand out over
   the road. Night 1: the man above the next stretch throws as its warning second starts, so the ash the player sees
   coming down leaves his sack; the falling ash and the dusting on the planks stay as `NIGHT-1-BRIDGE-LOOK` drew them.
   Day 3: at each `day3Sack` the man nearest ahead of Bess throws, and the knotted sack (the gate lamp's, from
   `src/world/brand-ash-view.js`) falls in a short arc onto her tank and bursts in the lamp fight's puff of ash.
4. **The shadow.** Under a falling sack, on whatever is below it (Bess's tank or the planks), a soft dark round that
   grows smaller and darker as the sack comes down: wide and faint when it leaves the hand, small and dark as it
   lands, so the driver sees where it will land. Drawn in code from the height of the surface under it, with a soft
   edge and never a hard disc. The sun's shadow of the sack falls as well; the drawn one is the one that reads from
   the driver's seat. At night (Night 1) the dusting on the planks already shows where the ash lands.
5. **Ash on a hole in Bess's tank.** While ash is falling on her (`ashFalling`) and she has holes, ash lies over the
   first open hole as a grey crust with a ragged edge, and that hole's spray stops. When the ash stops (the two
   seconds in nine, or both banks burned) the crust lies a second longer and crumbles away.
6. **One file and one call.** The men, their sacks and the shadow are drawn by `src/world/girder-men-look.js`,
   which takes its state as data (the men's places, who is throwing and how far the sack has fallen) and is called
   once a frame by the scene. The crust is drawn where the holes are drawn (`src/world/gas-load-view.js`). The
   drawing never changes a job.

**Checks for this row:** a look scenario `look-girder-men` with memory-only saves: Night 1's bridge at a warning
second with its man throwing, and the same frame without the men; Day 3's bridge with a sack halfway down and its
shadow on Bess, and the crust on a hole; then `night-1-look`, `story-day-3`, the suites that name each changed file,
the four guards and `npm run build`, and the frame time on Performance on the bridge with the men drawn.

**02:12, 6 December 2026 (Claude): every row but the men on the girders merged (`33c3cfafa` as `410e14d4a`, Claude's night
helper).** Odessa's riveted plate on Bess, the smothered state of Tin Town's five lamps, the ember carried off over
the wall in tongs, the watchtower that stands, burns and is raised again, Old Smoke's furnace with its doors open
from the moment Night 5 opens them, and Dot's Diner with its oven on the Boneyard road in Day 4 and the Long Cold,
its chimney cold or smoking by the ledger. Both ending pictures are fixed: Old Smoke sleeps on the stool, Auntie
Solder stands alone by the hearth, and the hearth burns in every ending but the cold town's. On the laptop, on the
merged result: the guards, six more suites, `story-night-5`, `look-bess-plate` and `look-dot-chimney`, and the
build; the builder ran 37 suites and eight scenes on its branch. Frame time with the five lamps lit and the furnace
open: 60 frames a second on Performance. Left on this card: the men on the girders (for the people's session, after
`PEOPLE-REBUILD-ASH-MEN`), and the story line still has to set `platesLost` and `<id>/raised-again` in a chapter.
The dark square behind the west fence lamp went to `TOWN-LAMP-GLOW-SQUARE`.

**23:05, 5 December 2026 (Claude): built by Claude tonight (Kyle, 5 December: "You've got the cards for tonight that
codex hasn't yet claimed").** Every row but the men on the girders: the plate on Bess, the two more lamps, the store
robbed, the tower that stands, burns and is raised again, the furnace with its doors open, and Dot's chimney; and the
two ending pictures below. The men on the girders wait for the Ash Men's bodies (`PEOPLE-REBUILD-ASH-MEN`) and stay
on this card for the people's session.

**23:10, 5 December 2026 (Claude): two faults in Night 5's ending pictures, from the merge of NIGHT-5-LAST (`fe941bd9b`).** Both are in
`tools/scenarios/story-night-5.mjs`'s frames `ending-shared-fire` and `ending-alone`.

1. **Shared fire.** Auntie Solder says "Old Smoke is asleep on my stool", but no stool is drawn: Old Smoke crouches on
   the bare ground at the left of the frame. Seat him asleep on a low stool by the hearth, head down, in the hearth's
   light.
2. **Alone.** The frame shows Auntie Solder on an empty plain with a stretch of fence; the town and its lit hearth are
   out of view. Turn the camera so the lit hearth and the town's huts stand behind her, with nobody else at the fire.

Send the two frames again with the next hand-over.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: each thing is judged in pictures on the laptop.
**Session:** the people's session, after `PEOPLE-REBUILD-LATER-NIGHTS`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 16 ("Places and things").

The things Day 3, Day 4 and Night 5 show that the game cannot draw today. Draw in code first (Kyle, 11 November
2026): a model file is made only where code-drawn work has been tried and does not read, and the change note says so.

## The list

| What | Where it is seen | What is there today | What this card makes |
| --- | --- | --- | --- |
| The men on the girders, and sacks with shadows | Day 3, the Girder Bridge | The bridge and Night 1's ash banks | Figures up on the girders (the Ash Men's bodies), a sack that falls with a shadow under it so the driver can see where it lands, and ash settling on a hole in Bess's tank |
| Plate on Bess's tank | Day 4 and every later run | Big Bess | Riveted plate over the tank's sides, seen at a glance from the player's car, and gone when it is knocked off |
| The two more lamps | Day 4's raid, Night 5 | Three of Tin Town's five lamps | The mast's and the west fence's, the same lamp, each with its circle of light and its smothered state |
| The store, robbed | Day 4's raid, Night 5 | The hearth and its store | An ember lifted out with tongs and carried: a small warm light that moves away over the wall |
| A tower that stands, burns and is rebuilt | Day 4, Night 5 | The forge crane; Home Ground's tower and flatbed | The frame of four girders standing up on the crane and pinned, at each of its three places; the tower burning; the tower black and then raised again |
| The furnace on wheels, stopped | Night 5 | The furnace of `src/world/jobs/old-smoke.js`, with its doors shut | Its doors open on the largest fire in the Wasteland, the light it throws on the road, and its step, where Old Smoke sits |
| Dot's Diner, cold and lit | Day 4, and one of the far fires | Check what stands on the Boneyard road | A chimney that is cold or smoking, by the ledger |

Not here: the far fires seen from the gate tower are drawn by `NIGHT-5-GATE`, and the gate bell is drawn already.
Painted plates wait for the verdict of `STORY-PLATE-NIGHT-2`.

## Rules for this card

- Each thing has one file under `src/world/` that draws it, and takes its state as data, so a chapter shows it with
  one call. Agree the call with the chapters' sessions through the card's change note, not by editing their files.
- Gritty, never toy-like. Each thing is judged in the scene and the light where the player sees it: the bridge by
  day, the lamps and the store by night, the furnace at midnight.
- Hand the things over one at a time as each is done, the men on the girders first, because Day 3 is built first.
- The frame time on Performance in Tin Town at night with five lamps lit and the furnace's fire open is measured and
  given in the change note.

## Checks

A look scenario for each thing under `tools/scenarios/` with memory-only storage, each with a picture with the thing
and one without, `test-browser-scenarios`, the suites that name each changed file, the four guards and
`npm run build`.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

Each look scenario in a real browser, and each thing seen in its chapter once the chapter is merged. Pictures of
the furnace with its doors open and of the tower going up go to Kyle.
