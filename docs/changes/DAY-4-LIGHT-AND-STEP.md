# DAY-4-LIGHT-AND-STEP

Status: ready to merge

Two things on Day 4's screens (`docs/board/cards/DAY-4-LIGHT-AND-STEP.md`). Day 4 stays behind `story-day-4`; nothing is saved.

## What changed

- **The rule scene's light.** The renderer's evening (`src/world-job-camera.js`, `stepEveningAmount`, read in
  `src/render3d.js` beside the town's and the open land's evening) now takes a step's own `evening`, 0 day to 1 dusk. Day 4
  marks the kiln's count, the kiln, Imre's broken-promise line, the rule, its reply and the raid's call with `evening: 1`
  (`src/world/jobs/day-4.js`, `DUSK`), so they are lit as dusk, as the raid after them has been since its first moment (the
  raid step reads 1 already through `townEveningAmount`). Before, the stage said `dusk` but nothing read it, so the whole
  evening up to the raid was in full day. The day's other steps (the gate, the outings, the pie at dawn) are unchanged, and
  Day 3 and the other stories are unchanged (no step of theirs carries `evening`).
- **The step number.** The heading over a world job was `NAME · STEP n` for every job that was not Night 1 or Night 2, so
  Day 4's results read "WORD GETS ROUND · STEP 36". It is the job's name now, for every job (`worldJobHeading` in
  `src/screen-arena.js`, used by `src/screen-hud.js`). This is the only place a step count was built into a heading.

## The look

`docs/board/looks/day-4-light/round-1.jpg` with `round-1-review.md`: the rule scene and the raid's first moment, before and
after, taken in the game. In the game's lights the rule's sun goes from 2.1 to 0.71 and its sky from 1.6 to 0.9; the
raid's first moment is 0.65 and 0.87, so the two are one light. The look judge's verdict is the director's to add.

## Checks

- `tools/test-day-4.mjs`: a new case, the six evening steps are lit as the raid is (1), and the day's other steps are at 0.
- `tools/test-day-3-screens.mjs`: a new case in the story screens' suite, no heading of Day 3 or Day 4 shows a step number at
  any of their steps, and the HUD source builds none from a step count.
- `tools/test-night-1.mjs` pinned the old text of the heading line in `src/screen-hud.js`; it now pins the new one
  (`worldJobHeading(arena)`) and the function's result, so Night 1's corner is still its name alone.
- Lane tier since the card's base with `test-day-4`, `test-day-3-screens` and `test-world-composition` added: 112 suites, 109
  passed (111 once `test-night-1` is re-run, which passes). The failures were `test-full-check` (needs `pwsh`, missing in the
  cloud container), `test-salt-flats` (reads a Windows art folder, `C:\Users\...\kenney-car-kit`, that is not here; it fails the same
  way on integration) and `test-night-1` (the pinned text above, mended). Left to the night: `test-convoy-tanker-art`,
  `test-field-battle`, `test-opponents`. The four guards and `npm run build` pass with current `integration/wasteland` merged in.

## Left for the laptop

A hand drive of the dusk: the light eases in over about 3 s after the outing, and the kiln count is the first step lit
as dusk. The `story-day-4` browser scenario.
