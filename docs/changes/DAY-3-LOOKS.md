# DAY-3-LOOKS

Status: ready to merge

The four things on Day 3's looks that FIRST-CUT-PLAY's hand drives found, mended. The design is settled in writing on
the card (`docs/board/cards/DAY-3-LOOKS.md`, "Settled, 9 December 2026"); its three picks stand, with Claude's answers
recorded on the card ("Claude answers, 9 December 2026"). The before-and-after sheet, taken in the game with its screens up, is
`docs/board/looks/day-3-looks/round-1.jpg`, with its notes beside it. Day 3 stays behind `story-day-3`; nothing is
switched on for players. No save, pay or money code changed: the job's rules, its ledger marks and the gas Bess brings
home are the same.

## What changed

- **The girder sack is lobbed** (`src/world/girder-men-look.js`). On Day 3 the man on the chord now lobs the sack 3 m
  over his hand into the open sky above the truss, and it drops onto Bess's tank about 2 s after it leaves his hand
  (it was a flat throw of about a second, across the truss's dark top bracing, where the soot-dark sack was lost from
  the car). It bursts in a puff half as large again as the lamp fight's, paler, and lasting 1.1 s instead of half a
  second. The drawing only: the rules still cover her holes from the moment the sack is counted, and only the crust
  drawn over a hole waits for the burst, a little longer now. Night 1's throw and puff are unchanged.
  `tools/scenarios/look-girder-men.mjs` guesses the new flight when it counts the sack.
- **The ships stand on Day 3** (`src/arena/modes/world-job.js`, `src/world/scablands-ground.js`,
  `src/world/scablands-scene.js`, `src/world/ships-scene.js`, `src/world/ships-solids.js`, `src/world/jobs/day-3.js`).
  With `story-day-3` on and `deck-town` off, the three hulls of the Ships in the Sand stand during Day 3's job, drawn
  and solid (the hulls' own solids, in the job's own solid grid, so they go with the job). No other job or outing has
  them, and the Deck Folk's town stays behind `deck-town`. The ships' collision data now loads at the page's start when
  either switch is on. Day 3's ships way turns 20 m north of the gas run's long road's turn, which lies inside the Good
  Hope's hull, and passes 15 m from every hull; every road of Day 3 is 14 m or more clear. Imre's radio call is seen
  from behind the car with a narrower view, so the ships stand above the radio's panel instead of behind it.
- **The tow at dawn** (`src/world/day-3-tow-look.js`, new; `src/render3d.js`, `src/world/jobs/day-3.js`,
  `src/world/scablands-scene.js`). The tow step is marked as a cut to dawn: its light is whole from its first frame
  (no 4 s fade from the ford's starry night, and no sky blend), and a day that ends with Bess towed keeps The Long
  Cold's dawn light through the kiln and the dawn page. The town's tow rig (`trucks-1.glb`, the work vehicle of Tin
  Town's jobs) drives ahead of her with a tow bar from its hook to her front, placed from her drawn rig each frame. The
  player watches from beside her road outside the gate, 9 m to its side and turned up it, where before Bess drove
  straight at the camera.
- **Bess in the forge yard** (`src/world/jobs/day-3.js`). The forge talk stands Bess still by the town gate, 17 m north
  and 3 m east of the talk's place, side on, clear of the people and the buildings; the talk's camera finds her as it
  turns to Auntie Solder and to Moss. The well road starts her at the well as before.

## Checks

On this branch with `origin/integration/wasteland` at f54fd23c1 merged in (no conflicts), in one run of 134 suites:
132 passed and 2 failed, the two failing the same way on integration's own head.

- `tools/test-day-3-looks.mjs`, new, five cases: the girder sack lobbed 3 m over the thrower's hand, up in the open sky
  above the truss for at least 1.5 s and landing on Bess's tank, with Day 3's larger, paler, longer burst and Night 1's
  throw and puff unchanged; every Day 3 road at least 14 m clear of the hulls and the ships' middles in the picture of
  Imre's call at 16:9; without Deck Town the hulls only; the tow at dawn with the player 8 m or more from Bess's road,
  clear of the land's solids and facing up her road; Bess in the forge yard clear of people and buildings.
- `tools/test-day-3.mjs` and `tools/test-day-3-mesa.mjs`.
- The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`).
- Every older suite that names a file this card changed (128 of them), among them `test-ships-scene`,
  `test-scablands-scene`, `test-scablands-solid`, `test-scablands-ground`, `test-scablands-things`, `test-walk-solids`,
  `test-camera-clearance`, `test-render-warmup-passes`, `test-scene-presentation`, `test-world-job-mode`, `test-run-gas`,
  `test-night-1`, `test-night-1-easy`, `test-night-2`, `test-night-5`, `test-old-smoke`, `test-field-battle` and the
  night suite `test-everburn-easy` (62 minutes here; it passed).
- `tools/test-full-check.mjs` failed at its real temporary Git copy, which starts `pwsh`; this container has no
  PowerShell (`spawnSync pwsh ENOENT`), and it fails the same way on integration. It is for the laptop.
- `tools/test-walk-solids.mjs` failed on Night 2's cart rows (`NIGHT_2_WALK_ATTACHMENTS`), the known failure the
  integration merge at f54fd23c1 names; its output here is line for line the same as on f54fd23c1 itself.
- `npm run build` passes (the usual chunk size warnings).
- The browser scenario `look-girder-men`, with `guess` moved to the new flight, could not run here: in this container's
  headless Chromium (software drawing) its first long evaluation timed out after 60 s, and it times out the same way on
  integration's own head. It goes to the laptop's visible window. The sheet's frames were taken in the game in this
  container through the page's own debug hooks with every screen up, before and after, on a Vite server on a private
  port.

## What is left

- A hand drive by a person: the girder crossing from the car (waiting at a bank and moving), the ships way with Imre's
  call, and the tow at dawn. Moss's riders' warning sits at the top of the sack's lob when it is up, and the rear-view
  mirror just above it; a person should judge whether the sack still reads.
- The gas run's long road (Night 2's gas run) turns on a point inside the Good Hope's hull. With `deck-town` off no
  ships stand there, so nothing changes in play today; with `deck-town` on the conflict was already there, and that
  road needs the same 20 m turn before Deck Town ships.
- With `story-day-3` on, the page loads the ships' collision outlines (about 0.9 MB of code) at its start, as Deck
  Town does. When Day 3 ships to players this could load on Day 3's start instead.
