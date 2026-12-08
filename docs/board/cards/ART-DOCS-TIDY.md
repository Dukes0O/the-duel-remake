# ART-DOCS-TIDY

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings P4 (and P8's paragraph on Ratchet's figure factory), V1, V3, V5, V6, V7, V8 (the file's first
comment only), the V9 line in ART_LINE, and V11. Rewrite each place so it teaches the current way in section 1
of the audit. For V3, Claude settles how a new car's body is built and writes it down. Docs and comments only.

**Checks:** `test-board`, `test-repo-hygiene`, and any suite whose comment changed.
