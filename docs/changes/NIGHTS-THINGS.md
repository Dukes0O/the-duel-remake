# NIGHTS-THINGS

Built by Claude on the night of 5 December 2026, on branch `c/nights-things`. Every row of the card but the men on the
girders. Everything stays behind the `story-night-5`, `story-day-4` and `story-choices` switches (all `dev`); the
released game does not change. All drawing is in code; no model file was made.

## 1. The furnace stopped, doors open (Night 5)

- **File:** `src/world/furnace-open-look.js`, `createFurnaceOpenLook()`. It rides in Old Smoke's furnace rig, in the
  rig's own metres: a riveted iron collar standing out from the rear face, two heavy doors swung back past square, a
  firebox lined with brick and a coal bed with a dark crust and glowing cracks, tongues of fire licking out over the
  lip, sparks, dark smoke up the rear face, a warm pool of light on the road, and the furnace's step: a footplate across
  the rear and two grating treads down to the road. The lower tread is Old Smoke's seat (his hip measures 0.13 m over
  it).
- **The call a chapter uses:** the step's data, as Night 5 already writes it: `furnaceOpen: true` opens the doors and
  lets the step down; `furnaceQuenched: true` puts the fire out (pale steam, no light). The scene passes it on in one
  call, `furnaceOpen.update({doors, fire: 'roaring' | 'out', step})`. With the doors open, the photo model's barred
  rear vents and their old flames are not drawn, so only the open firebox glows.
- **Look scenario:** `tools/scenarios/look-furnace-open.mjs` (the his-fire frame of `night-5-last.js`): `furnace-open`
  and, from the same frame, `furnace-shut`; then `furnace-put-out` and the nearer `furnace-open-near`.

## 2. The watchtower (Day 4, Night 5)

- **File:** `src/world/watchtower-look.js`, `createWatchtower()`. Four riveted I-section girders splayed on old
  concrete pads, each foot pinned between two lugs, angle-iron girts and cross braces with gusset plates, steel
  bearers, a ladder; on top a plank deck, a breastwork of odd boards with a gap at the ladder, and a corrugated tin
  roof. It replaces the box frame of `day-4-tower-look.js` (`createDay4TowerFrame` is removed).
- **The call:** `tower.update({lift, pinned, timber, fire, scorched})`, then `tower.animate(seconds)`.
  - On the forge crane (`forge-look.js`, Day 4's `day4CraneStep`): the bare frame (`timber: false`) lies with its top
    toward the crane and turns up on the pins of its two far feet as `lift` goes from 0 to 1; the trolley runs out to
    stay over the ring at its top, and the other two feet's pins slide home once it stands.
  - At its three places (`day-4-look.js`): a tower made stands; it burns while the raid's result names it
    (`stepState.result.towerBurned`, `fire: 'burning'`, with its own light, smoke and sparks); once the ledger marks it
    `<id>/burned` it stands black (`fire: 'out'`: charred stubs, the roof sheet hanging off the side, soot on the
    upper girders). Before this card a burned tower vanished.
  - Raised again: `fire: 'none', scorched: true`, new paler wood on the sooted girders. `day-4-look.js` shows it when
    the ledger carries `<id>/raised-again`. No chapter rebuilds a burned tower yet; the chapter that does should set
    that mark.
- **Look scenario:** `tools/scenarios/look-watchtower.mjs` at the west fence: `tower-standing` and `tower-none` (the
  same frame without it), `tower-burning` at night, `tower-black`, `tower-raised-again`, and on the crane
  `tower-crane-lying`, `tower-crane-rising`, `tower-crane-pinned`.

## Shared

- `tools/nights-things-stand.mjs` is the look stand the card's scenarios share: a memory-only player with a Night 5
  ledger starts the Long Cold, and the stand swaps the chapter's first step for one still step holding the camera,
  light and people of the picture. Nothing in the game reads it.
- `tools/run-browser-scenarios.mjs` has a row for each look scenario, so each runs when its files change.

## Checks

To be filled in as each check runs.

## What is left

- The men on the girders (waiting for `PEOPLE-REBUILD-ASH-MEN`).
- The rest of the card, in order: the plate on Bess, the two more lamps, the store robbed, Dot's chimney, the two
  ending pictures, and the frame time.
