# CAREER-IMPORT-TOWNS

Found while building SAVE-COPY-FILES. `createBudgetCareerExport` leaves out `townRecords`, so a career export with a
town is refused on import, and the Players menu import (`importBudgetCareer`) ignores `townRecords`, so loading a
laptop copy by hand would not bring back the towns. The recovery screen's **Load this copy** does bring them back.

Done when an export from the Players menu holds the towns and an import of it, or of a laptop copy, restores them.


## Claude answers (8 December 2026): how the towns travel with a career file

- **Export.** The Players menu export uses the same builder as the laptop copy, which adds the towns the career names.
  A town is read as the game would open it: an unfinished load is settled first, and a damaged record gives way to the
  last good copy. The read waits while a career load is writing, and stops if the career changed meanwhile.
- **A town that cannot be read.** The laptop copy is not made, and tries again later. The Players menu still downloads
  the career without the town and says that the game cannot load that file by itself, because after a failed save it
  may be the only way to get the progress out.
- **Import.** `importBudgetCareer` handles the towns itself, so the Players menu and the recovery screen's **Load this
  copy** share one way:
  1. The towns the career names now, and any saved under one of the file's ids, are put in the "before import" backup,
     beside the career, each as the game would open it.
  2. The file's towns are written. The town store keeps what each one replaced until the career names this load (the
     `restoreId` the older restore already uses).
  3. The career is written. If it fails, the old career stays and each town goes back to what it was.
  4. A tab closed in between is settled at the town's next opening, export or load, from whichever career is there.
- **A file with no town** replaces the career as before: the career then names no town. The town the browser held is
  not deleted, and it is in the backup.
- Town code is loaded only when a career or a file has a town. No save shape changes.
