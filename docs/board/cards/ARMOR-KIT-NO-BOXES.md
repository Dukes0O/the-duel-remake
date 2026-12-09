# ARMOR-KIT-NO-BOXES

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding V2. The released fights show a box armour kit while a kit model loads and for good when one fails.
The art line says a missing model is reported, not drawn as a box. Show nothing while loading, report a
failure, rewrite the tests that hold the boxes, then delete the box builder.

**Checks:** the four guards, the `armor-kit-visuals` scene, every suite naming the kit, and the build. This
touches the released game: a look at a fight with every kit loaded.

## Design answers (8 December 2026, settled before the code)

1. While a kit loads, and after a load fails, the car is drawn bare: no stand-in shapes and no flying plate. Armour,
   damage and pay do not change.
2. A failed load is reported once for each file with `console.warn`, the way the game reports its other missing
   models. `test-armor-kit-assets` already fails when a car has no kit file.
3. The grey and orange balls that stood in for smoke and fire before the effect sheets were ready are part of the box
   kit and go too. `src/combat-effects.js` draws smoke below 30% armour and fire below 10% from the shared sheets.
4. Browser scenes that found the player's car through a box part find it through the fitted kit, which now carries its
   actor number (0 is the player).

