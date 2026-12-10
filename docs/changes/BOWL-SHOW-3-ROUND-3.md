# BOWL-SHOW-3-ROUND-3

Status: ready to merge

Round 3 of the look judge's list for Show Night round 3 (insane mode), drawn in code, on `lane/BOWL-SHOW-3-ROUND-3` cut from
`lane/BOWL-SHOW-3-ROUND-2`. Everything stays behind `bowl-insane`; the rules, the clock and the saves are not touched.

## What changed

- **Launch flame and smoke** (`bowl-missile-view.js`): the round is larger, its motor flame is longer and wider and surges at the
  tube for a third of a second, the muzzle flash is bigger and lasts longer, and a gout of smoke leaves the tube.
- **Missile in flight** (`bowl-missile-view.js`, `bowl-ribbon.js`): a thicker, more opaque smoke trail, laid every .4 m. The scene
  stands the rival to one side so the round crosses the picture and is seen from the side, not end-on from behind.
- **Fireball**: each lump is a ragged, noise-cut shape with a white-hot core that swells, orange tongues, and a dull red edge as it
  cools; fire adds its light to the picture. A dark smoke ball of five lumps rolls up out of the fire and goes on for 2.4 s. Smoke
  rising off a hit truck is denser, larger and longer.
- **Fireworks colour** (`bowl-fireworks.js`): the colours are green, gold, red, blue and white, turned into the linear values the picture
  is drawn from so they stay saturated. Stars go from white-hot to their colour in the first 7% of their life, are thicker and
  brighter, and there are more of them (240 in the opener's willow); smoke is thinner.
- **Crowd flash** (`bowl-stadium.js`): the crowd is drawn with its own shader, so each burst's colour and place are shared
  with it and a seat takes the flash by its distance from the burst. A stronger light still washes the floor and roofs.
- **Car in the crowd:** the gap round a dragged car is smaller again (`THING_SIZE` .45), still ragged at its edge.
- Scenes: `bowl-insane-look` aims the sight at a rival 7 m to one side and takes the launch, flight, fireball and smoke pictures
  from drawn state.

## Checks

The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`), `test-bowl-ribbon`, `test-bowl-fireworks`, `test-bowl-missile`, `test-bowl-replay`, `test-bowl-weapons-view`, `test-bowl-tow`, `test-bowl-insane`, `test-bowl-rivals`, `test-screen-places`, `test-prompt-names`, `test-repo-hygiene`, `test-review-evidence`, the scenes
`bowl-insane-look` and `bowl-fireworks`, and `vite build`; results in the report that came with this branch. No review: nothing here
touches a save, money or pay.

## Left (cards)

Terraces, headlights, a tipped car, the cable with the towed car in view, frame time with eight trucks and a burst, the hand-drive gaps.
