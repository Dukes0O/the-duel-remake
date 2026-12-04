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
