# DAY-4-RIDERS-CALL-PLATE

Status: ready to merge

The look judge scored the riders' call 3 out of 5 (`docs/board/looks/day-4-arrival-gate/round-2-verdict.md`): pale gold on the pale
sky, about 2.1 to 1, weaker on salt. Day 4 stays behind `story-day-4`; nothing is saved differently.

## What changed

- The call stands on a dark plate: near-black (`#191914`, 95 percent opaque) with the small orange left edge Night 1's bridge line
  uses, letters in the same pale gold, one line, 26 px at most. Letters on the plate are about 13 to 1.
- The hud marks the caption `rider-call` when its text is one of `DAY_4_RIDER_CALLS` (`src/world/world-hud.js`), and
  `src/world/world-hud.css` styles that class. No other caption changes.

## Checks

`tools/test-day-4.mjs` is 35 tests: the new one reads the plate and the letters out of the style sheet and holds 4.5 to 1 and a nearly
opaque plate. Pictures: `docs/board/looks/day-4-riders-call-plate/round-1.jpg` over the dusk ridge and over the white salt (the brightest
ground on the road), before and after. The lane tier, the four guards and the build are listed below.

Lane tier since the card's base with `test-day-4` and `test-review-evidence` added: 60 suites, 59 passed; the one failure is
`test-full-check` (needs `pwsh`, missing in the cloud container). The four guards (`core`, `test-replays`, `test-combat-replays`,
`test-world-composition`) and `npm run build` pass with current `integration/wasteland` merged in. Left to the night:
`test-convoy-tanker-art` (picked by the style sheet).
