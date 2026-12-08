# PEOPLE-STUDIES-RETIRE

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Findings P5, P6, P7 and P9. Move the few checks that still test a shipped file into that file's suite, point
the `rigged-fighter` scene and `test-rigged-fighter` at a current crew body, then delete the studies, their
suites, their ASSET_PIPELINE sections and the source-sheet tools and picture scenes with their catalog rows.
`test-fighter.glb` itself goes later, with `story-walkers` (`PEOPLE-REBUILD-TRAVELLERS`). Check first that
nothing the `crew-fighters` and `first-person-gear` scenes import is among the deleted files.

**Checks:** the four guards, every suite that named a deleted file, `test-crew-fighters`, the `rigged-fighter`
and `crew-fighters` scenes, the build, and one independent review, because checks change.
