# TOWN-VISIT-SAVES

The owner town saves before a visit. A refused pre-visit save leaves it open. A refused return save reopens the owner snapshot with the error on NEXT and keeps it for retry. Backup is blocked inside a visit, and opening a town requires a selected player.
**Checks.** Six mounted fail-first cases failed at `c0999619e`. All 31 Cloud suites and the production build passed at `69c4e0df7e73ba636e5972751f057e287a87d49e`. Town Hooks passed all 27 entry cases. Saves and visited-record byte checks used memory.
**Changed assertions.** The refused-load case now expects the single owner write before load. The old refused recovery write case is replaced by the refusal-before-visit and return-recovery checks.
**Removed.** The extra owner save after a refused visit load and the empty-player pending slot.

## For Claude to review

Arrange the independent save review before merge. The open owner town is written before Visit, on the daily tick, wallet changes, Workshop order and collection, backup, and when leaving for the yard, a drive, a flight or a job.
RETURN/Escape from a visit writes the visitor's own snapshot. A later successful save clears that player's pending snapshot. New-town and takeover writes target the new or newly assigned owner record. Job and helicopter completion write the player's flown or driven town, and the drive retry writes that owner again. Writable load and backup can recover the owner or takeover record. Town-file and career restores write the records named in the import.

## For Claude to run

Run `town-opens`, `test-course-kit`, `test-earned-cars-ui`, `test-full-check` and `test-medals`. Visit and return between two players' towns by hand, with memory saves.
