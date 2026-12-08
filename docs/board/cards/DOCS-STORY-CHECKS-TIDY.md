# DOCS-STORY-CHECKS-TIDY

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings S3 and T3 (a head note now; the cuts are made by `RETIRED-EVERBURN-REMOVE` and `TOWN-SCREEN-REMOVE`), L1, the G1 comment,
C1's doc lines, C2 and C8, with the `docs/README.md` index lines. Never the root `README.md` or
`docs/VERIFICATION.md`.

**Checks:** `test-board`, `test-repo-hygiene`, and any suite that reads a changed doc.
