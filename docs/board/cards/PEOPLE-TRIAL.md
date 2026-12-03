# PEOPLE-TRIAL

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `PEOPLE-STAND` and `PEOPLE-CHECKS`. It opens `PEOPLE-TRIAL-VERDICT`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Claude builds Cinder, Clinker and the first-person arms that carry the pot, each in two ways:

- **A.** Carved from photographs as today (`tools/blender/hull_model.py`, `photo_model.py`), with the arms held out
  from the body in the source pose, so that an arm has its own points and can move alone.
- **B.** A jointed free base body with a permissive licence, named in the change note, dressed and faced from
  photographs.

One model job runs at a time, and the room checks come first (memory, the page file and the disk). Each result goes
through the camera stand of PEOPLE-STAND and the two checks of PEOPLE-CHECKS. The cost of one new character is
measured for each way: Claude's time, the job's time and the size of the file.

Kyle gets the motion strips side by side with two picks from Claude, one for people seen close and one for his own
arms, each with its reason and its cost. The winning recipe is written into `docs/ART_LINE.md` in the same commit
as the pick.
