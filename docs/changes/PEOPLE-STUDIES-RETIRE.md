# PEOPLE-STUDIES-RETIRE

Status: ready to merge

**What changed.** Findings P5, P6, P7 and P9. The September Rook and first-person studies, their suites, fixtures,
look folders, ASSET_PIPELINE sections, source-sheet tools, two picture scenes and six catalog rows are gone.
`test-rigged-fighter` and the `rigged-fighter` scene now load `crew/rook.glb`. Two files the audit marked for removal
are still used by today's arm recipe and stay, cut down: `first-person-gear.py` and `first-person-contact.mjs`.
One catalog row stays, the only checksum record of the Quaternius source today's people recipes read. Built on
`JANITOR-RETIRED`: merge that first. No game file changed.

**Changed assertions (rule 18).** The record of the eight game hand files moved into `test-first-person-gear`. The
fighter checks count only the near figure's triangles, because `crew/rook.glb` holds a far figure too. Two checks of a
September sheet's stored bytes went with the sheet. `test-review-evidence` gained a check that a sheet run with no
family is refused. `test-tanker-valve-source` and `test-p4-kits` pin the reviewed catalogue rows by one fingerprint each; both are recomputed for the
rows left. Checked row by row against the branch before: the six removed rows are the only rows gone, and the
only row edited is the kept Quaternius base body, which now names the recipes that read it.

**Review.** One independent reviewer: first verdict not clear, because the `rigged-fighter` scene still asked for a
walk, which Rook's body draws as a run, so the scene would have stopped. Fixed; the reviewer then found it clear.

**Checks.** 45 of 47 suites passed in the first run: `core`, `test-replays`, `test-combat-replays`,
`test-world-composition`, the repository rules, `test-board`, the browser, runner, crew, people, first-person, Blender
output, night 2 and art suites and every older suite naming a changed file. The two catalogue fingerprints above were
the only failures; with them recomputed, `test-tanker-valve-source`, `test-p4-kits`, `test-art-sourcing` and
`test-audio-sourcing` pass. Scenes `rigged-fighter` and `crew-fighters` pass, and `npm run build` passes. The rebuilt
`rpg` and `wrench` files are not byte for byte repeatable (two builds with the old script also differ in a few hundred
bytes); the old and new script give the same file structure, and all eight arm recipes still build. Checked from base
`7bc030cb3`; the newer work on `integration/wasteland` changes no file this card changes.

**Left.** Four dated review notes still name deleted tools. `test-fighter.glb` and its recipe go with
`story-walkers` (`PEOPLE-REBUILD-TRAVELLERS`). The source, licence and checksum rows of the six removed catalog
entries, for packs that may still sit in the art library, are in Git before this card.

**Removed.** 44 files: twenty look pictures and notes, the study tools and recipes, seven source-sheet tools, two
fixtures and two scenes, and six catalog rows.
