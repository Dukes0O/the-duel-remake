# WALK-SOLIDS-HOME-GROUND

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in Home Ground's own rule and the walking list.
**Order:** after `WALK-SOLIDS-TIN-TOWN`. It opens `WALK-SOLIDS-RATCHET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-home-ground` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for the player's own ground. `homeSolids` (`src/world/open/home-rule.js:1148`) gives way to solids
cut from what is drawn at the present stage of each wall, the tank and the well, with no separate rule for stages.
The digger's and the builder's own reach are checked with the reach check. Hens stay passable and scatter.

**Checks:** `test-walk-solids`, `test-home-ground`, `test-home-hens`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk Home Ground at two stages of building.
