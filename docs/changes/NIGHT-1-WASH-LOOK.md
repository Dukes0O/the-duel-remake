# NIGHT-1-WASH-LOOK: the Wash's soft sand is seen before the car is in it

Claude, cloud session, 8 December 2026. Behind `story-choices`; drawing only. The fuller note, with the decisions made
and their reasons, is at the top of `docs/board/cards/NIGHT-1-WASH-LOOK.md`. Sheet:
`docs/board/looks/night-1/round-4.jpg`.

- **Changed.** `src/world/night-1-wash.js` (new) draws the rule's soft sand as pale, rippled sand with a ragged dark
  border, wheel ruts ending in churned holes, and a half-buried wreck (no solid). `src/world/scablands-scene.js` shows
  it only while Night 1 runs. `tools/test-night-1.mjs` checks that the drawn sand covers every point the rule calls
  soft and reaches no more than 3 m past it. `tools/scenarios/night-1-look.mjs` photographs it from the road 150 m and
  100 m from its middle on both settings and counts the pixels it changes (about 7,900 and 51,500). The sheet maker
  gains round 4.
- **Checks**, on the branch merged with `integration/wasteland` b3172d4de: the four guards, `test-night-1`,
  `test-night-1-easy`, `test-browser-scenarios`, every older suite naming `scablands-scene.js`, and `npm run build`.
  `test-full-check` fails one Windows-only test here (no PowerShell). The whole `night-1-look` scenario runs on the
  laptop only; its new Wash views passed here in a copy.
- **Changed assertions.** None.
- **Removed.** Nothing.
