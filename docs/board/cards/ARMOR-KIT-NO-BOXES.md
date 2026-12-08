# ARMOR-KIT-NO-BOXES

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding V2. The released fights show a box armour kit while a kit model loads and for good when one fails.
The art line says a missing model is reported, not drawn as a box. Show nothing while loading, report a
failure, rewrite the tests that hold the boxes, then delete the box builder.

**Checks:** the four guards, the `armor-kit-visuals` scene, every suite naming the kit, and the build. This
touches the released game: a look at a fight with every kit loaded.
