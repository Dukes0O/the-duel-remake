# RELEASE-COVER-RULE-19

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding C1, the code part (`tools/build-status.mjs`, `releaseCover`). Claude decides which way; Codex may
build it.

**Checks:** the status page's own suite and a status page built in the integration folder.
