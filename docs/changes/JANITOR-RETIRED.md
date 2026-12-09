# JANITOR-RETIRED

Status: ready to merge

**What changed.** The audit findings the card names. C9: the tables from six finished change notes moved into the
current docs (the new `docs/HELICOPTER.md` 6.1, `DRIVING_LESSONS.md`, `LAB.md`, `THE_DEEP.md` 5.1) and the notes and
their exception list went. C11: nine timings moved into the runner's comment and the October test audit went. C12:
four dead scene names went. T5: five town files the game never reached and their three suites went. V10: two Lab
models, their recipes and their Blender rows went. G2: 96 earlier-round look pictures went (about 35 MB); each
line's final sheet, the sheets a doc or card cites and five pictures a tool reads stay. No game behaviour changes.

**Changed assertions (rule 18).** `test-town-heli` lost the two checks of the deleted Helipad lock and
`test-town-panels` its Book-view and teaching sections, which tested deleted files. `test-town-vane` now checks the
Book texts where they live. `test-repo-hygiene-rules` now counts `docs/changes/LAB-TUNE.md` as an offender, because
the exception list is gone. `test-drive-lesson-lines` reads the radio table from `DRIVING_LESSONS.md`.

**Checks.** 74 of 74 suites pass: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, the
repository rules, `test-board`, the browser, runner, town, Lab and Blender output suites and every older suite naming
a changed file. `npm run build` passes. Checked from base `7bc030cb3`; the newer work on `integration/wasteland`
changes no file this card changes.

**Left.** Dated records (old logs, audits and review notes) still name deleted files. If another card removes sections
3.3 or 12.3 of `DRIVING_LESSONS.md`, take its cut and keep section 14.11, which holds the moved radio table.

**Removed.** Six change notes, `docs/board/checks/test-audit.md`, five town files, three town suites, two models, two
recipes and 96 look pictures.
