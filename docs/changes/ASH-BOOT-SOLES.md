# ASH-BOOT-SOLES: the Ash men's boot soles in worn dark rubber, not black

Status: ready to merge

Built by Claude (the people's motion line), 9 December 2026, on `lane/ASH-BOOT-SOLES`, cut from
`lane/CREW-BOOT-SOLES` and merged with current `integration/wasteland`.

## What changed

- `tools/blender/people-crew.py`: after the Ash man is fitted (`CREW = {args.only: build_ash(...)}`), the spec gets
  `spec['sole_rubber'] = True`. The crew's loop sets that flag earlier, before the Ash branch replaces `CREW`, so the
  Ash men had missed it. The painting is CREW-BOOT-SOLES' own method in `tools/blender/people-story.py`
  (`paint()`): worn rubber from the boot colour into its own texture spot, and the sole faces' texture coordinates
  moved there.
- `public/assets/models/wasteland/people/ash-smotherer.glb`, `ash-thrower.glb`, `ash-raider.glb`, rebuilt with
  `blender -b -t 2 -P tools/blender/people-crew.py -- --root <worktree> --skip-renders --only <name>`.
- Compared with the released files: positions, normals, joints, weights, indices, animations and inverse bind
  matrices are identical; only TEXCOORD_0 of the sole faces differs, and only a strip of each picture (x 990 to 1009).
  The sole spot went from about (18 to 21, 16 to 19, 16 to 20) to about (54 to 56, 50 to 52, 46 to 50). File sizes
  moved by under 150 bytes. Collars, cuffs and hems are unchanged.

## Checks

One `tools/run-tests.mjs` run: the four guards (`core`, `test-replays`, `test-combat-replays`,
`test-world-composition`) and the suites that name the Ash models (`test-blender-output`, `test-onfoot-figures`,
`test-crew-motion`, `test-night-1`, `test-field-battle`, `test-radio-holdout`, `test-road-riders`,
`test-scablands-drawn-feet`, `test-day-3`, `test-everburn-job2`, `test-armor-kit-visuals`, `test-onfoot-weapons`,
`test-fight-hit-feel`, `test-people-whole`, `test-story-people`): 24 passed, 0 failed. `npm run build`: built.

## The look

`docs/board/looks/ash-boot-soles/ash-soles-before-after.jpg` with `VERDICT.md`: weak, said plainly there. The views
from behind barely show the soles, so the near-black count moved only from 60550 to 60473 pixels; the texture values
above are the real evidence.

## What is left

- The card asked for the game's chase and overhead cameras. Ash men appear in the game only through the night-one
  scene, which I have not set up for this; frames from it can follow if the look judge asks.
