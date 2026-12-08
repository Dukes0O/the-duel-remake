# TOWN-PARTS-REHOME

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding T1. About 30 files the open land and Home Ground import live in `src/town/`, the ended town screen's
folder, and `town-home-ground.js` shares Home Ground's name. Move them; no change in play; every save reader
stays where the save code finds it.

**Checks:** the lane tier once for the moved files, the Home Ground and open land scenes, and the build.
