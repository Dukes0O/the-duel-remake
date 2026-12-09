# BOWL-SHOW-3-LOOK

Status: ready to merge

Round 3 of Show Night drawn properly, in code. Branch `lane/BOWL-SHOW-3-LOOK`, cut from `lane/BOWL-FIREWORKS`.

## What changed

- **The crowd ramp** in the floor's own clay, with ruts where the driver's wheels have been. Nothing points at it.
- **The cable** goes tight over the top of the wall.
- **The missile:** a roof tube that fits the show truck, a finned round, a two second smoke trail, a flash, fireball,
  black smoke, sparks and a ring of dirt, and a lock ring with ticks.
- **The sight** has dark edges, cross hairs that stop short of the middle, and the range on a dark plate.
- The tyres that lined the stand wall are gone from the head of the ramp, where they stood across the way up.
- A new scene, `tools/scenarios/bowl-insane-look.mjs`, takes the pictures of the whole of round 3.
- The ordinary Bowl has no ramp and no missile, so its world signature is unchanged.

## Checks

- The four guards, `test-bowl-weapons-view`, `test-bowl-course`, `test-bowl-tow`, `test-bowl-missile`,
  `test-repo-hygiene`, `test-course-kit` and `test-review-evidence`: 12 suites, 12 passed, 0 failed.
- The two browser scenes behind the look sheets, `bowl-insane-look` and `bowl-fireworks`: 2 of 2 passed.
- `npm run build`: built.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

## Look sheet

Look sheet: `docs/board/looks/bowl-show-3/round-1.jpg`, with the builder's verdict in `round-1-review.md` beside it.
Ten moments from the game's own scenes: the ramp, the tow, the sight, the missile, the burst and the replay. Verdict:
ready for Kyle's try, with three small faults left for a later round (the camera looks almost straight down the ramp, the
cable reads as a straight pole, and the replay's top bar clips the banner). Sent to Kyle with a pick.

## Independent review (code)

One reviewer that had not seen the builder's reasoning read the missile, replay, fireworks, look and sound cards
together. First verdict: **fail**. Its six faults were in the missile and the replay; it found none in this card's code.

## Removed

The plain stand-in shapes of BOWL-TOW and BOWL-MISSILE.

## What is left

- The sounds: BOWL-SOUND, the next branch.
- Not played by hand.
