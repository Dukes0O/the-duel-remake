# WALK-SOLIDS-RATCHET

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in Ratchet's own ground and the walking list.
**Order:** after `WALK-SOLIDS-HOME-GROUND`. It opens `WALK-SOLIDS-SITES`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-ratchet` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for Ratchet. Ladders and climbs keep working (`wallTownClimb` in
`src/world/open/wall-town-ground.js:272`). The reach check lists every post it cannot reach. Do not move the posts
that WALL-PEOPLE-POSTS is deciding: list them in the change note for that card.

**Checks:** `test-walk-solids`, `test-under-the-wall`, `test-home-ground`, `test-town-store`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Ratchet by day and on the creep.
