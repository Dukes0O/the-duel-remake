# WALK-SOLIDS-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: the method is proved by then and the work stays in Night 2's own files and the walking list.
**Order:** can start now. Kyle tried the lamp on 4 December 2026 and said nothing against the walking. It opens `WALK-SOLIDS-TIN-TOWN` and `FIGHT-NIGHT-2`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-night-2` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The recipe that LAMP-WALK-SOLIDS and LAMP-REACH proved in Night 1 (`docs/ON_FOOT.md`), applied to Night 2.

- The tool cuts the walking list from `src/world/night-2-look.js`. `night2CampSolids`
  (`src/world/jobs/night-2.js:288-298`) is deleted for walkers. Each lean-to is one block 8 m by 6 m today; made
  from the drawing, its posts are solid and a person walks under the roof.
- The reach check runs for Night 2's job, with F's clear line and people who step aside.
  `tools/test-night-2.mjs:101-105` stops moving the fighter by teleport: he walks.
- Every fixed path is walked. A path or an F spot that newly meets a solid thing is moved, and each move is listed.

No test is loosened. A test that walks a straight line through something newly solid shows either a blocked route
or a path to move.

**Checks:** `test-walk-solids`, `test-night-2`, `test-night-2-polish`, `test-night-2-scenario`, `test-onfoot`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Night 2 in the real game and bump into each drawn thing.
