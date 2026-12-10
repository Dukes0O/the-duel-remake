# CREW-BOOT-SOLES: the crew's boot soles in worn dark rubber, not black

Status: ready to merge

Built by Claude (the people's motion line), 9 December 2026, on `lane/CREW-BOOT-SOLES`, cut from
`lane/NIGHT-2-OUTLINES-RECUT` and merged with `integration/wasteland` at b302171fb. No switch: the nine crew bodies'
files are replaced.

## What changed

- **The cause.** A crew leg's shell ends at the ground, and its bottom cap is the sole. No photograph sees it, so it
  took the small dark patch in the corner of the picture that every collar, cuff and hem also uses (the picture's mean
  colour at 22 per cent: about 18, 15, 12). With the run lifting each heel behind the body (PEOPLE-MOTION-CREW), that
  patch showed under every step.
- **The fix, in the recipe.** `paint` in `tools/blender/people-story.py` now, for a person whose spec says
  `sole_rubber`, takes the boots' photographed colour from the lowest 12 cm of each leg (about 68 to 88 red, 56 to 76
  green, 49 to 65 blue), paints a second 14 pixel patch beside the dark one at 62 per cent of it (never under 34, and a
  little warmer), and gives the cap faces that lie on the ground the new patch's picture coordinates. Collars, cuffs
  and hems keep the dark patch. `tools/blender/people-crew.py` sets `sole_rubber` for the crew only (including Vesper,
  who has her own photographs); the Ash men and the story people are untouched.
- **The files.** The crew batch was rebuilt with `-t 2`, Dune alone with `-t 4`, and the nine files replaced in
  `public/assets/models/wasteland/crew/`. Compared with the released files, for both the near and far model of every
  body: position, normal, joints, weights and indices are byte-identical, and so are every animation's times and
  values and the inverse bind matrices. Only the picture coordinates of the vertices within 2 cm of the ground
  differ (14 to 48 a mesh), and the picture differs only at x 990 to 1009, the margin strip with the new patch; the
  old dark patch keeps its colour (checked for all nine). Files are 0 to 136 bytes larger.
- **Soles now** read about 44 to 57 red, 35 to 47 green, 32 to 38 blue (before: 16 to 22, 13 to 18, 11 to 14).

## Checks

Run from PowerShell on this branch (with `integration/wasteland` merged in):

- the four guards (`core` 804 checks, `test-replays`, `test-combat-replays`, `test-world-composition`) and the suites
  that name the changed files or the crew files: `test-crew-fighters`, `test-crew-motion`, `test-people-bodies`,
  `test-people-whole`, `test-vesper-art`, `test-runtime-art-sources`, `test-rook-p2-candidate`, `test-rook-p2-review`,
  `test-everburn-job1`, `test-first-person-polish`, `test-review-evidence`, `test-feature-flags`,
  `test-preview-launcher`: one run of `tools/run-tests.mjs`, 17 passed, 0 failed;
- `node tools/test-blender-output.mjs`: 463 checks, 0 failed;
- the files compared with the released ones, as `docs/ART_LINE.md` asks for the crew batch (see above).

`npm run build` was not run: no source file changed, only recipe scripts and model files.

## The look

`docs/board/looks/crew-boot-soles/soles-before-after.jpg`, verdict beside it in `VERDICT.md`: Rook, Nell and Dune
running, before and after, from 22 cm above the ground behind them. The soles read as dark brown rubber and nothing
else changed. The sheet is a flat texture view in Blender, not the game's lights; the game's overhead walking camera
and a seated figure were not photographed.

## What is left

- **The Ash men's soles** (Smotherer, Thrower, Raider) have the same black cap. They are built by the same script
  (`--only ash-...`) into `public/assets/models/wasteland/people/` and were left out of this card, which names the
  crew. Setting `sole_rubber` for them and rebuilding is the same small change.
- **A look in the game** at the overhead walking camera and a seated figure.

## Round 2: the game's overhead walking camera (9 December 2026)

Asked for by the look judge. `docs/board/looks/crew-boot-soles/soles-overhead-run.jpg`: Rook running on foot under the
game's overhead walking camera (5 m up, 6 m behind) with the game's lights, before (top) and after (bottom), at three
moments when a heel is high (frames 4, 7 and 14 of a run pictured every 1/20 s), with each lifted boot enlarged four
times beneath. Before, the sole cap is a hard black patch; after, it is worn dark brown and reads as rubber.
Near-black pixels (all three colour channels under 30 of 255) in the 160 by 170 picture around Rook, summed over
15 pictures: 1966 before, 1772 after, about 10 percent fewer. Most of what stays near-black there is Rook's shadow on
the road, so the sole's change is the small part of the count and the pictures are the better evidence.
The temporary scene was not committed.
