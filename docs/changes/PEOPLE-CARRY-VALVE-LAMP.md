# PEOPLE-CARRY-VALVE-LAMP: the brass valve is carried in both hands

Status: ready to merge

Built by Claude (the people's motion line), 9 December 2026, on `lane/PEOPLE-CARRY-VALVE-LAMP`, merged with current
`integration/wasteland`.

## What changed

- `src/world/brass-valve.js` (new, round 2): the valve drawn in code, 31 cm flange to flange: a round pipe, two
  flanges with eight bolt heads each, a globe body, a neck, a stem and a four-spoke handwheel, in dull darkened brass
  with green-brown tarnish painted into the recesses by vertex colour. Round 1 had a flat yellow box, which the look
  judge rejected.
- `src/world/tin-town-walk-outlines.js`: recut; the `dry-pump/valve` walking cell is a little taller.
- `src/world/open/looks/dry-pump-look.js`: the shoe shop counter now shows the same brass valve (standing on its
  flanges on the counter top) instead of the box.
- `src/world/valve-carried.js` (new): while the player is on foot, in a world job, on a `dry-pump/` mission whose
  rule has a pickup and whose state says the valve is being carried, that same valve is drawn in the player's hands,
  placed by `placeHeld` like the crates and the burning brand. The mall's counter valve already hid while carried.
- `src/hold-pose.js`: a `valve` hold (held at chest height, 50 cm out, both palms on its sides, elbows out).
- `src/carry-hold.js`: `holdOf` returns `valve` before the brand check.
- `src/world/scablands-scene.js`: the carried valve is created, updated each frame and disposed beside the brand.
- `tools/test-crew-motion.mjs`: the valve is judged for both missions (`dry-pump/mall/shoe-shop` and
  `dry-pump/second-trip`) at every walk speed through `judgeCarry`: each hand within 3 cm of its grip, touching the
  valve, and the valve never passing through the body.

## The lamp

The director settled it: the lamp the card meant is Night 1's burning brand, which already has its hold. No other lamp
is added, and the card closes with the valve.

## Checks

- `test-crew-motion`: 365 checks, 0 failures. With the hold disabled it fails (hands 17.7 to 18.6 cm from the grip and
  holding nothing), so the test does catch it. A first try at body height passed through the thighs at 4.5 m/s; the
  hold sits at 1.22 m, 50 cm out, and has no failures.
- Hand-to-grip measure for the card's item 4, largest over all figures (cm, touch / wander): one crate 1.0 and 1.5 /
  0.5 and 0.4; tin panels 0.9 and 2.7 / 0.7 and 2.1; valve 0.5 and 1.0 / 1.8 and 1.8. All under the 3 cm limit, so
  the measure does not agree with the picture and the crate and panel holds are unchanged.
- Round 2: one `tools/run-tests.mjs` run of the four guards, `test-open-dry-pump`, `test-walk-solids`,
  `test-crew-motion`, `test-site-reach`, `test-tin-town*` and `test-onfoot-figures`: all passed except
  `test-walk-solids`, which found the valve's new drawing no longer matched its walking cell. I recut Tin Town's
  walking outlines (`node tools/world-outlines.mjs tin-town --write`); only the `dry-pump/valve` cell changed (its top
  went from 1 to 2 quarter metres). `test-walk-solids` then passed (40 of 40), and `test-open-dry-pump` and
  `test-crew-motion` (365 checks, 0 failures) pass. `npm run build`: built. Browser scene `open-dry-pump`: passed.
- Round 1: the four guards and the suites naming the changed files, 24 of 25; the one failure, `test-walk-solids`,
  failed the same way on clean integration (fixed there by 027e3b154) and passed after merging it.

## The look

`docs/board/looks/people-carry-valve-lamp/valve-walk.jpg` with `VERDICT.md`: Rook walking with the valve from the front,
a close view of it in the hands, the valve on the counter, and the overhead walking camera. Both hands stay on the
valve's flanges. Round 1's sheet showed no leg running out about a body's length from the hip.

## Builders' legs

The leg-reach probe (`tools/test-people-motion.mjs`, `legReach`) found the builders' legs at most 1.010 times their
standing reach, under the 1.03 limit, so there is no card to write for it.

## What is left

- Nothing for this card.
