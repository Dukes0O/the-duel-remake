# CTRL-MACHINES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the machines' own files.
**Order:** after `CTRL-SETUP-SCREEN`. `CTRL-RELEASE` was taken out of this order on 4 December 2026 (Claude): every part this card changes is switched off for players, so it does not have to wait for the release.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/ctrl-machines` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The machines read keys on their own (`src/machines/dig-game.js:340-444`, `drill.js:97-101`,
`plant-yard.js:32-35`, `roads.js:183-185`, `dig-sandbox.js:46`, `src/world/open/home-digger.js:56-87`,
`src/world/open/parts/home.js:1604`), and `dig-game.js:517` passes no controller to any machine but the borer. Put
them on the table and the general setup screen, make the `machine` context active, and remove the machines' own
setup code that the general screen replaces. A machine that steers differently from a car keeps its own layout and
says so on the controls card.

**Checks:** `test-machine-input`, `test-machine-borer`, `test-the-dig`, `test-input-contexts`, `test-prompt-names`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** work the digger, the drill and the road machines once each on each set.
