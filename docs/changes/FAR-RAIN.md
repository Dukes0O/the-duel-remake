# FAR-RAIN, round 2: rain that reads

Status: ready to merge

Built by Claude, 9 December 2026, as a cloud session on `cloud/FAR-RAIN`, cut from `integration/wasteland` at
`7a9c84bb0`. Round 2 starts from Claude's round 1 verdict (`docs/board/looks/far-rain/round-1-review.md`), because
`cloud/FAR-RAIN-2` was never pushed. Behind the `far-rain` switch (dev); no released course, replay, save or pay changes.

The look sheet is `docs/board/looks/far-rain/round-2.jpg`, with my verdict beside it in `round-2-review.md`.

## The design, settled before the code

Each of round 1's five faults, and the answer:

1. **The first drop cannot be seen.** Make it 25 to 35 px across at 1080 lines, right of and above the middle: on the
   windscreen a 10 mm drop (about 30 px), on the lens 0.015 screen heights (about 32 px) with a firmer edge than later
   drops and six seconds before it dries.
2. **Beads read as dirt.** A bead may only add light, except a small cut at its lower rim. Drawn as
   `colour + behind × alpha`, so it can never come out darker than what is behind it: the sky bent into its upper part,
   one glint, a darker lower rim. Windscreen beads 2.6 to 5.2 mm in radius (8 to 15 px); the size at which a bead runs,
   the trail beads and the running speed scaled up to match, so that beads still sit until they join.
3. **No falling rain shows.** Found while building: round 1's streaks were never drawn. Every streak's quad faced away
   from the camera and was culled. Now both sides are drawn. Streaks are light grey (2.3 times the fog colour) at 0.3
   opacity, at least 1 px wide, with far ones kept at 55 per cent rather than fading out; half of them fall in a small
   box (9 by 7 by 9 m) close to the eye, and both boxes sit a little ahead of it. Fewer streaks than round 1 meant to
   draw: 6,000 on High (was 7,000), 2,000 on Performance (was 2,400).
4. **The near ground stays dry.** Found while building: the Scablands' road ribbons are transparent and drawn at order
   1, after the wet ground (order -10), so the road painted over it. The wet ground now draws at 1.5: after things laid
   on the ground (roads, firelight at 1), before mist, smoke and flames (2 and up); the falling rain draws at 2. The
   wet ground is also laid on the ground as the place draws it (the Scablands' `userData.drawnGroundHeightAt`, which
   stands above the land's own height in a hollow), 9 cm above it, and keeps 60 per cent of its colour (was 50).
5. **Puddles read as frost.** Broad shapes only (the 0.7 m noise is gone; 5.5 m and 2.5 m remain), a clear edge, the
   rings only within 14 m, and a mirror that shows the grey sky with its clouds and a dark line of the things round
   about (12 per cent of the way to straight up, 42 per cent of the fog colour).

On Performance the beads are drawn straight to the screen, already toned, so their light is reckoned against a plain
grey at half the sky's brightness: a fair middle between the sky and the ground, and no tint from the reckoning.

## What changed

- `src/render/rain-look.js`: the look table, as above, with its reasoning rewritten to match.
- `src/render/rain-view.js`: the bead shader (adds light, cuts a little at the lower rim; its Performance form), the
  streaks (two boxes, drawn both sides, order 2), the wet ground (order 1.5, laid on the drawn ground, the puddles'
  broad shapes, clouds and dark line, rings only near), and its cost note.
- `src/render/rain-glass.js`: each bead carries its own edge softness, and a hand-placed lens drop its own lifetime;
  the drawing record per bead is three numbers wide (stretch, sag, softness).
- `tools/scenarios/far-rain.mjs`: makes the round 2 sheet: three rows of five pictures, with a close-up of the first drop.
- `tools/test-far-rain.mjs`: two new checks. The wet ground lies on the ground as drawn (it fails on round 1's code);
  and the first drop is 25 to 35 px across at 1080 lines from either seat, in the middle third of the view, with most
  windscreen beads 8 to 16 px. No existing assertion changed.

## Checks

Run once on this branch, with memory-only storage, on Linux in the cloud:

- The four guards: `core` (804 passed), `test-replays` (306 checks), `test-combat-replays`, `test-world-composition`
  (65 checks): all passed.
- `test-far-rain` (6 checks, 2 new) and `test-feature-flags` (153 checks): passed.
- `test-browser-scenarios`, `test-browser-harness`, `test-repo-hygiene`, `test-board`, `test-review-evidence`: all
  passed (13 suites in one run, `test-boarding` picked up by the `test-board` filter).
- `npm run build`: passed (its usual warning about chunks over 500 kB).
- The `far-rain` browser scenario, with `FAR_RAIN_SHEET=1`, in Chromium with software graphics (no Chrome on this
  machine; `DUEL_CHROME_PATH` pointed at a wrapper that adds `--no-sandbox`): passed, 16 pictures, no browser errors.
  Draw calls and triangles at full rain match round 1's (chase camera, High: 361 draws, 741,679 triangles, 2,000 fewer
  than round 1 for the 1,000 fewer streaks). Frame times from software graphics mean nothing, so none are given.

## Removed

Nothing.

## What is left (cards, not holds)

- **Claude's look and frame check on the laptop** (rule 23: it does not hold the merge). Frame time at full rain on
  both qualities, parked and at speed: the streaks now draw, so round 1's frame times had none of their cost. By count
  they cover about 4 per cent of the screen on High parked, 6 per cent at 100 km/h, and a third of that on Performance.
- **The puddles' dark line on open land.** It stands for the containers round the yard; away from the yard it mirrors
  a line of things that may not be there. If it looks wrong there, the next round lowers it or makes it follow the land.
- **Sparks drawn before the wet ground.** A few transparent things at order 0 (the brazier's sparks, some glass) are
  drawn before the wet ground at 1.5, so the wet ground darkens them a little where they sit in front of it. Not seen in
  the pictures; noted in case Claude sees it in a drive.
- **The car body stays dry.** Wet paint and drops on the bodywork were not part of this card.
