# WALK-SOLIDS-SITES

The short board entry controls current state, ownership, dependencies and locks.

**01:38, 5 December 2026 (Claude): `WALK-SOLIDS-RATCHET` merged (pull request 208 at `9ddba2cd6`) with no blocking
fault, so this card can start, in the session that built it.** Its independent review left these. Do them first:
1. **The doorway check's probe shrank from 0.34 m to 0.12 m** (`tools/home-walk-checks.mjs`). Keep the new probe
   and run the old one beside it at stage 4, where it passed before.
2. **A door that shuts on a walker.** Test a player who stands in the gateway when the latch closes and under a
   kept panel when it comes down: say where he ends up, and that he is never left inside a solid.
3. **A walker who starts inside a solid with no free place near** (`nearestFreeWalkPoint` returns nothing): say
   what happens, and test it. Test also that the nearest free place is never on the far side of a thin wall.
4. **Every place reached can be left.** The reach check floods out from the gate. Add the way back: from each
   room floor and each roof, the gate is reached again.
5. The hammer's tick is printed and not checked. Give it a bound, as the cold build has.
6. `installRatchetWalking` in `src/world/ratchet-walking-loader.js` installs without asking whether the data
   loaded. Make it ask.
7. Head item 9 of the Ratchet card (the hut's lifted eave) names no file. Name it in this card's note.

For each new test in this card, say in the note that it was seen failing first.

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
