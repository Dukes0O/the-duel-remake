# WALK-SOLIDS-SITES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: the work stays in the sites' own files and the walking list.
**Order:** after `WALK-SOLIDS-RATCHET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 1. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/walk-solids-sites` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The same recipe for every remaining place a person walks: the camps, the outposts
(`tools/test-town-outposts-scene.mjs:141`), the ships and the dam. The ships' and the dam's outlines already come
from tools, and they now come from the one tool. When this card is done no hand-written table for walkers is left
anywhere, and its **Removed** line says so.

**Checks:** `test-walk-solids`, `test-ships-scene`, `test-iron-line-scene`, `test-scablands-solid`, `test-everburn-easy`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk two sites of each kind.
