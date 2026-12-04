# WALK-SOLIDS-TIN-TOWN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in the town's own tables and the walking list.
**Order:** after `WALK-SOLIDS-NIGHT-2`. It opens `WALK-SOLIDS-HOME-GROUND`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-tin-town` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for Tin Town, the Mall road and every room a person can enter.

- A thing drawn by code, such as the "Closed tonight" sign, is built by the tool and measured.
- Furniture becomes solid, so each room's doorway and floor space pass the doorway proof and the reach check.
- The town's hand-written tables for walkers in `src/world/scablands-solids.js` (`setTown`, `setCamp` and the rest)
  are deleted as each is replaced. The cars' share stays.
- The coverage tests that work at 1.1 m (`tools/test-scablands-solid.mjs:440` and `790`,
  `tools/test-scablands-scene.mjs:181`) move to the walker's band of 0.2 m to 2.0 m.

**Checks:** `test-walk-solids`, `test-scablands-solid`, `test-scablands-scene`, `test-open-doors`, `test-open-market-day`, `test-story-people`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Tin Town, the Mall and each room.
