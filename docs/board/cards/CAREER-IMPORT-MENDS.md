# CAREER-IMPORT-MENDS

The short board entry controls current state, ownership, dependencies and locks.

Left over from CAREER-IMPORT-TOWNS, found at its merge on 8 December 2026. It touches saved careers, so it needs one
independent review, recorded in the change note.

1. **An import never drops a town.** Importing a career file that holds no town over a career with the same id that
   has one replaces the town with nothing today (the "before import" backup keeps it). A file without a town leaves the
   existing town as it is.
2. **A way back.** No screen restores the "before import" backup. The Players menu offers it, with the backup's date,
   and asks before it restores.
3. **Older copies.** Career files exported before CAREER-IMPORT-TOWNS from a career that had a town hold no town and are
   refused today. Accept them; with item 1 they no longer cost the town.
4. **A true message.** When an export leaves the town out, the menu shows its warning after the words "Export failed:"
   although the file was downloaded. Say what happened in plain words: the file was saved, without the town, and why.

**Checks:** the career import and export suites with a case for each item, the two career browser scenes, the four
guards and the build. Memory-only saves throughout.
