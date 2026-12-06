# NIGHTS-THINGS

The short board entry controls current state, ownership, dependencies and locks.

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
