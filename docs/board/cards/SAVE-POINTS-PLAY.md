# SAVE-POINTS-PLAY

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `SAVE-POINTS-RETURN`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 8, "Proved when". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

By hand in the real game, with storage held in memory: drive to the far end of the map, save, quit, and come back
once each way. Pictures of the notice and of the two choices go to Kyle. The switch goes on after his try.

Found at the merge of SAVE-POINTS-PLACES (3 December 2026), to judge in the same play:

- a write that is refused tells the player nothing and is tried again each second. After dark (`DARK_START`) every
  write is refused, so a player who reaches a stop late gets no save and no word. Decide whether the stop owes him a
  line, such as "Too dark to save here";
- each outing starts on foot at the hearth, and the walk to the car passes within 15 m of Tin Town's East Road
  entrance, so the first "Saved at" of every outing comes within seconds of starting. Judge whether that notice is
  wanted there;
- `canSaveOpenArrival` does not look at a car that has just been knocked or at raiders still alive at a stop. Arrive
  at a stop with raiders chasing, save, quit and come back, and judge whether the return is fair;
- listen to the cue with the notice.

Found at the merge of SAVE-POINTS-RETURN (3 December 2026), to walk in the same play:

- "Carry on from" puts the player beside the saved stop after a check for room that looks only at solid things and
  camp grids. Not yet seen by hand: a start at Home Ground, at Ratchet's gate and at an outpost. Save at one stop of
  each kind, come back, and see that the player and the car stand clear of every fence and on the right side of it;
- a refused choice (the saved career cannot be read, or the car cannot be taken) returns to the yard with no word.
  Decide whether the yard owes the player a line;
- a player whose career has changed in the sitting but is not yet written can start an outing, and every save point
  write after that may be refused with no word (the same missing line as the refusal after dark, above);
- "Restart from last save" from the wreck result after a town job does not hand the borrowed vehicle back first
  (`cleanupWorldJobLoan`). Wreck a borrowed vehicle on a town job, restart from the last save, and check which car
  the player holds;
- with the switch on, Leave no longer saves. Read the pause card's line "Leaving discards progress since your last
  save." as a player would and judge whether it is plain enough before Kyle tries it.
