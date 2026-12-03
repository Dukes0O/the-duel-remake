# LAMP-WALK-SOLIDS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it is the first of its kind and shares Night 1's files with the other lamp cards.
**Order:** can start now. It opens `LAMP-REACH` and `LAMP-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: walking through solid things is "a foundational fault". Today one list holds what is drawn
and a second, hand-written list holds what is solid. The second list is cut in whole metres and sized for cars
(`WHEEL_HEIGHT = .9` in `src/world/scablands-solids.js:28`), so anything a builder forgets, and anything 0.9 m tall
or lower, can be walked through.

## Build

1. **One outline tool.** Join `tools/ships-outlines.mjs` and `tools/iron-line-outlines.mjs` into one tool that can
   also build a look module in Node (`src/world/night-1-look.js` in this card) and cut boxes from its meshes. The
   pieces are a quarter of a metre. Everything between 0.2 m and 2.0 m above the ground is solid to a walker.
2. **A marked exception.** A mesh a person may pass through carries `userData.walkThrough` with the reason as text:
   flame, smoke, light, cloth, grass, a mark on the ground. The tool skips those meshes, and the test lists each one
   with its reason. Nothing else is skipped.
3. **A walking grid beside the cars' grid** in `src/world/scablands-solids.js`. `nearbyObstacles` in `src/onfoot.js`
   reads it for the fighter, and the grid's movers read it for people on foot. The cars' list, `WHEEL_HEIGHT` and
   the world signatures do not change.
4. **An exact test**, after the pattern of `tools/test-ships-scene.mjs:58`: `tools/test-walk-solids.mjs` fails when
   the committed walking list differs from what the tool cuts from the drawing.
5. **Night 1's hand-written solids for walkers are deleted** (`src/world/jobs/night-1.js:263-269`). The cars' share
   of them stays.
6. **No getting stuck.** A walker who is inside a solid thing at the start of a step is put down at the nearest
   free place beside it.
7. **Proof 1 of three.** A test walks the fighter, with his real width, at a walk and at a sprint, through every
   doorway and gap that Night 1 sends him through. He does not catch on a frame.

## Do not

Convert any other place (those are the WALK-SOLIDS cards), change how a car collides, or regenerate a world
signature. NIGHT-1-RISK-TUNE changes the road steps of the same night: merge current `integration/wasteland` first.

## Design home

Start `docs/ON_FOOT.md` and add it to `docs/README.md`. Its first section is "Solid unless marked otherwise": the
rule, the height band, the piece size, how a builder marks an exception, and how to run the tool.

**Checks:** `test-walk-solids`, `test-night-1`, `test-night-1-easy`, `test-onfoot`, `test-scablands-solid`, `test-scablands-scene`, `test-ships-scene`, `test-iron-line-scene`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Night 1 in the real game and bump into each drawn thing (LAMP-PLAY).
