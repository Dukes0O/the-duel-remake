# PEOPLE-CARRY-VALVE-LAMP: the brass valve is carried in both hands

Status: ready to merge

Built by Claude (the people's motion line), 9 December 2026, on `lane/PEOPLE-CARRY-VALVE-LAMP`, merged with current
`integration/wasteland`.

## What changed

- `src/world/valve-carried.js` (new): while the player is on foot, in a world job, on a `dry-pump/` mission whose
  rule has a pickup and whose state says the valve is being carried, a brass valve (31 x 13 x 25 cm) is drawn in the
  player's hands, placed by `placeHeld` like the crates and the burning brand. The mall's counter valve already hid
  while carried.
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
- One `tools/run-tests.mjs` run: the four guards and the suites naming the changed files; 24 of 25 passed. The one
  failure, `test-walk-solids`, fails the same way without my changes (clean integration, fixed by 027e3b154). After
  merging that fix it passes (40 of 40). `npm run build`: built. Browser scene `open-dry-pump`: passed.

## The look

`docs/board/looks/people-carry-valve-lamp/valve-walk.jpg` with `VERDICT.md`: Rook walking with the valve, from the
overhead camera, from behind and from the front. Both hands stay on the valve's sides. In none of the frames does the
lifted foot's leg run out about a body's length from the hip.

## Builders' legs

The leg-reach probe (`tools/test-people-motion.mjs`, `legReach`) found the builders' legs at most 1.010 times their
standing reach, under the 1.03 limit, so there is no card to write for it.

## What is left

- Nothing for this card. The valve is a plain box, not a modelled valve; a modelled one would be a later card.
