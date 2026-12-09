# BOWL-SHOW-3-ROUND-2

Status: ready to merge

Round 2 of the look judge's list for Show Night round 3 (insane mode), drawn in code. Branch `lane/BOWL-SHOW-3-ROUND-2`, cut from
`lane/RAIDER-DOWN-SOUND`, with batch 8 (`396b917d9`) merged in. Everything stays behind `bowl-insane`; the rules, the clock and the
saves are not touched, so replays and signatures do not change.

## What changed

- **Fireworks** (`bowl-fireworks.js`): the opener is a big gold willow in the middle of the open sky at two seconds. Stars are thin
  streaks that run white-hot, through their colour, to dim red; willow trails droop and linger; each burst has a white-hot centre and
  thin grey smoke lit by the next burst; a real light throws the burst's colour over crowd and floor (only in an insane night).
  Every burst sits above the stand roofs, shells go up on both sides, and two or three are always going until the card's buttons.
- **Missile** (`bowl-missile-view.js`): a larger round with a bright motor flame, a gout of smoke at the tube, and one continuous
  smoke trail that spreads and thins over two seconds (`bowl-ribbon.js`).
- **Fireball:** ragged lumps rolling up into black smoke, short-streak sparks, a ring of dirt, smoke rising off the hit truck.
- **Sight ring:** open on a rival in range, closing as the lock comes, a whole red ring once locked.
- **Replay:** the event banner is hidden during a replay; "Any key or click skips" is large.
- **Crowd:** a car dragged into the stands clears a gap only a little bigger than the car, with a ragged edge (people stand their
  ground different distances), not a truck-sized hole. The cable is a little thicker.
- Scenes `bowl-insane-look` and `bowl-fireworks` hide the test panel and the "TEST DRIVER ACTIVE" badge, take the new pictures, and
  time the burst pictures by what is drawn.
- New suite `tools/test-bowl-ribbon.mjs`; `tools/test-bowl-fireworks.mjs` rewritten for the new show.

## Hand drive

See the run log entry of 9 December 2026. The tow's delivery up the ramp was not reached by hand; the sound was not heard.

## Checks

The four guards, `test-bowl-ribbon`, `test-bowl-fireworks`, `test-bowl-missile`, `test-bowl-replay`, `test-bowl-weapons-view`, `test-bowl-tow`,
`test-bowl-rivals`, `test-screen-places`, `test-prompt-names`, `test-repo-hygiene`, `test-review-evidence`, `test-show-board` and
`test-feature-flags` pass with `origin/integration/wasteland` (`396b917d9`) merged in; the scenes `bowl-insane-look` and `bowl-fireworks` pass;
`vite build` built. No review: nothing here touches a save, money or pay.

## Left (cards)

- Terraces: steps with seat edges, wear, litter; people turned to read from above; small white headlight beams (the vehicle lighting
  is shared with the whole game, so it needs its own card).
- A car in the crowd tipped on its side or roof across two or three rows, dented, with dust. The chase camera sees it only as a speck.
- The cable seen from the chase camera lies behind the truck and the towed car is out of the picture; it needs a camera decision.
- The frame time with eight trucks and the burst together was not measured.
