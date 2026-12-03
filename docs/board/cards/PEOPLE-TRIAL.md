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

## Claude answers

**3 December 2026, from PEOPLE-ARM-STRETCH (merged):** Clinker carries a measured web. When either upper arm turns 60
degrees, an edge from the forearm to the chest stretches from 8.1 mm to 450.8 mm on the left (55.8 times) and from
7.3 mm to 433.9 mm on the right (59.2 times). `tools/test-people-bodies.mjs` lists him under `arm`; whichever way of
building a person this trial picks has to take him off that list.

**3 December 2026, from the first PEOPLE-STAND strips** (`docs/board/looks/people/`):
- **Clinker turning:** at three-quarter view he shows two coats side by side, the dark front coat and a pale cream
  panel beside it; at full side the pale coat is the whole figure. His front and side photographs are standing as
  separate flat panels. This is the pale strip Kyle saw. It is coat colour from the side photograph, not backdrop, so
  `test-people-bodies` (which cleared Clinker's backdrop at 1.8 cm²) cannot catch it; the trial judges it from the strip.
- **Cinder raising her arm (reload):** the raised arm reads as a large lumpy mass at the shoulder rather than an arm,
  and the trunk leans with it. The seam check finds no stretched edge, so the fault is in the shape and the movement,
  not a tear: the strip is the measure.
- **The player's hands:** the pot hangs from a blue sleeve while the other hand floats beside it as a small closed
  fist; the shock charge shows the same fist. Kyle said these do not look like hands; judge each item from its row.

