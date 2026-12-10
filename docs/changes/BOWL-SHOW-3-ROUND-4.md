# BOWL-SHOW-3-ROUND-4

Status: ready to merge

Round 4 of the look judge's list for Show Night round 3 (insane mode), drawn in code, on `lane/BOWL-SHOW-3-ROUND-4` cut from `lane/BOWL-SHOW-3-ROUND-3`.
Everything stays behind `bowl-insane`; the rules, the clock and the saves are not touched.

## What changed

- **Fireworks colour** (`bowl-fireworks.js`): a fault in round 3 is mended: odd-numbered shells took the second, paler shade as their main colour, so gold was
  straw and blue was cyan. Each shell now uses its main colour (green, gold, red, blue, white). A star is white-hot for the first 5% of its life, holds its
  colour, and ends as a deep shade of it, never white. Stars are no longer brightened past their colour (that made gold pale). The side shells burst nearer the
  middle (32 m across at most, not 48) so no burst is cut by the picture's edge. The crowd flash is a little gentler.
- **Missile in flight** (`bowl-missile-view.js`): a lighter body with a red nose and a bright tail, a thin hot flame, a small tail glow, a trail that starts thin and
  widens as it fades (the ribbon from .06 m to 1.15 m) with small puffs along it.
- **Launch:** a small muzzle flash and a long flame, not a large glow over the cab.
- **Fireball:** normal blending, so the ragged lump is sooty dark red at its edge, deep orange through most of it and yellow-white only at the core; the bright burst
  flash is smaller and shorter.
- **Smoke ball:** grey-black, thicker and larger, so it hides the stand behind it; the hit truck's smoke is puffs of every size and drift, with a ragged edge.
- **Crowd** (`bowl-stadium.js`): how far people run from a dragged car follows the size of its gap.
- Scenes: enlarged crops, a car moved along the stands to show its own gap, and the fireworks frame time written to `.evidence`.

## Checks

The four guards, `test-bowl-ribbon`, `test-bowl-fireworks`, `test-bowl-missile`, `test-bowl-replay`, `test-bowl-weapons-view`, `test-bowl-tow`, `test-bowl-insane`,
`test-screen-places`, `test-prompt-names`, `test-repo-hygiene`, `test-review-evidence`, `test-show-board`, `test-feature-flags`, the scenes `bowl-insane-look`
and `bowl-fireworks`, and `vite build` pass. `test-bowl-rivals` was not run again: nothing here touches the rules, and it passed on round 3. I changed my own
round 2 check in `test-bowl-fireworks` (a star ends as a deep shade of its colour, not a dim red). No review: nothing here touches a save, money or pay.

## Left (cards)

Terraces and headlights, a tipped car, the cable with the towed car in view, frame time with eight trucks and a burst (measured here with two trucks in a headless
browser: mean 17.6 ms), and the hand-drive gaps.
