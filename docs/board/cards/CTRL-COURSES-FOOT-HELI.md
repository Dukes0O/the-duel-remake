# CTRL-COURSES-FOOT-HELI

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it has to be played and read on the laptop.
**Order:** after `CTRL-COURSES-DRIVE`. It opens `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2i. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Two more courses, built as CTRL-COURSES-DRIVE built its three.

| Course | Each thing is done once |
|---|---|
| On foot | Walk. Sprint. Turn and look up and down. Sidestep. Jump. Use a thing with F. Fire at a target. Aim. Get into the car |
| The helicopter | The four flying lessons that exist become this course: lift, tilt, turn the nose, hook a load, pour, autopilot, camera |

On the wheel and joystick the pedals are the legs and the stick aims, as `docs/CONTROLS.md` lays out. When
BELT-CORE has merged, drawing and putting away join the course on foot.

**Checks:** `test-control-courses`, `test-heli-lesson-core`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** take each course once on each set.
