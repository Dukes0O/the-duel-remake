# TOWN-SWITCH-SPLIT

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding T2. The ended town screen's switch still decides about 20 places in current work. Claude settles each
part's switch in writing first.

**Checks:** the lane tier for the changed files (some are released), `test-feature-flags`, the scenes for each
part, and the build.
