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

## Design answers (8 December 2026, settled before the code)

1. **Two files the finding marks for removal are still used by today's arm recipe, so they stay, cut down.**
   `tools/blender/people-arm-contact.mjs` imports `measureContactFrame` from `tools/first-person-contact.mjs`:
   keep that function with its helpers and its one test. `tools/blender/people-arms.py` loads
   `first-person-gear.py` and uses its hand shapes, armature and poses: only the two Rook proof modes and the old
   hand build leave that file. The RPG and wrench it exports must come out byte for byte as before.
2. **The one check of a shipped file that exists nowhere else** is the recorded bytes of the eight hand models
   (`test-first-person-polish`, line 88). It moves to `test-first-person-gear`. Sockets, clips, budgets and grips
   are already checked there.
3. **The fighter checks and the `rigged-fighter` scene use `crew/rook.glb`.** The budget check counts the near
   figure only. The two checks that hold a September contact sheet's stored bytes go, with their fixtures; that
   round's review note stays as the record.
4. **Catalog rows.** The rows of the deleted source-sheet tools record packs that were looked at in September.
   None of them credits a shipped file (the shipped body parts are credited in
   `public/assets/models/CREDITS.md`), and Kyle answered the two marked "awaiting-kyle" on 30 September by keeping
   the women crew as they were (commit `b4c5aea85`). Six rows go with their tools. The row
   `quaternius-base-standard-crew-w` stays, now marked as the source of `tools/blender/people-story.py`, because it
   is the only checksum record of the Quaternius body that today's people recipes read.
5. **The scene's moving figure runs.** Forward on the keys is faster than a walk, and `crew/rook.glb` has a run, so
   the `rigged-fighter` scene asks for the run at the start of its stride where it asked for a walk.
