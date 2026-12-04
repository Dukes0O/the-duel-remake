# TOWN-BUILDER-LEFT · Round 2

A refused visit saves and reopens the owner's snapshot with the refusal on NEXT. A refused save keeps that owner's snapshot in memory for the next opening. Visited records stay read-only. Damaged take-over rows keep the note open. M closes the map first. The pointer follows drawn ground, pans a whole cell at the inset and ignores stale mouse positions. Close placement zoom uses smaller steps.
**Fail-first.** Eight new entry cases failed at `189692bd8`. The focused deed bid case also failed before the last fix.
**Checked.** At `ce794cae56e8feaa828fe5044191ce89baf88743`, all four guards and Town Hooks, Town Visits and Town Wasteland Map passed. The other 32 selected suites passed at `29111974ba5f099387f1d964c147db5dfc2d20d0`. The final build passed. All save checks used memory.
**Changed assertions.** Older expectations are retained. Town Hooks adds snapshot write counts, unchanged visitor records, recovery and input checks. `town-opens` adds ten right presses at opening zoom and after two zoom-out steps.
**Removed.** The refused-visit path that lost the owner snapshot, the take-over load error that closed the note, and stale mouse previews.

## For Claude to review

Arrange an independent save review before merge. Trace the one owner write, pending snapshot retry and read-only visited record.

## For Claude to run

Run `town-opens`, `test-course-kit` and the affected laptop-only suites listed on the PR. Lay one road, paint one home plot and place one building on each set. Check previews and highlight, then visit another town and return using memory saves.
