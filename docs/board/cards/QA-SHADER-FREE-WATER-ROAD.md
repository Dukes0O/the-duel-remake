# QA-SHADER-FREE-WATER-ROAD

The short board entry controls current state, ownership, dependencies and locks.

**Not reproduced; waiting for a night that shows it again (Claude, 22:50, 6 December 2026).** A Sonnet helper watched the flow with every shader preparation, material release and renderer removal logged, alone and beside three other scenes, with the graphics card's answer held back up to 20 s per shader: no material was freed while a preparation held it, and every release in the flow follows the rule. It found and fixed one scene fault on the way (water-road clicked START before the game enabled it), merged at `3dc4e65d4`. What was tried, the one cause a scene cannot test (the graphics card dropping and restoring its context while a preparation is open), and how to rebuild the watcher in minutes are in `docs/changes/QA-SHADER-FREE-WATER-ROAD.md`. Pick this up when a night check shows the error again.

Claude's card, done by a Sonnet helper on the laptop (it needs a real browser, which Codex's lane jobs cannot start).
Found by the night check of 3 December 2026 (commit `1f4f5d1a7`): the `water-road` scenario failed with one browser
error and every picture taken.

## The fault

`TypeError: Cannot read properties of undefined (reading 'isReady')` inside Three's `compileAsync` poll
(`checkMaterialsReady`, the `materials.forEach`). The poll holds every material it submitted, and one of them was freed
before its shader was ready, so the poll found no program. This is the same kind of fault as the armour-kit material
cured on 28 November: the game has a rule for it (`retireObject` in `src/render3d.js`, `retire` in
`src/armor-kit-meshes.js`, `releaseWhenSettled` in `src/render-warmup.js`: leave the scene now, free the materials once
any preparation has settled), and some other part of the water-road flow does not follow it.

It shows only when the laptop is busy (the night runs four browsers at once): `water-road` passed alone on
3 December at 10:00. So it is a real fault in the game with a narrow window, not a broken check.

## What is known so far (Claude, 3 December)

- The scenario's busiest moments are the Magnus fight starting and then being left within about ten seconds
  (`beginWarlordFight`, the Big Pull, then `toYard`), and the menu-to-yard swaps between chapters.
- A copy of the scenario that held every shader "not ready" for its first 200 checks (about two seconds) by answering
  `COMPLETION_STATUS_KHR` with false still passed. Stretching Three's 10 ms re-check timer to 1.5 s instead broke the
  flow at START (the game waits for its warmup before it enables START) and found nothing. Neither proves where the free
  happens.

## What to do

1. Make it fail every time: a scenario copy that logs every `Material.prototype.dispose` with its stack and holds
   shader readiness long enough, through the whole water-road flow, waiting for START where the game waits. Find the
   material that is freed while a poll holds it.
2. Cure it by sending that release through the existing rule. No new machinery.
3. Keep the copy only if it becomes a lasting check that names what it guards; otherwise delete it.

## Checks

`water-road` alone and beside three other scenarios (`--jobs 4`), the cure's own suites, every suite that names the
changed file, the four guards and `npm run build`.
