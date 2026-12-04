# CTRL-TOWN-BUILDER

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work stays in the town builder's own files, and the builder is off for players.
**Order:** after `MENU-DIRECTIONS`. `CTRL-RELEASE` was taken out of this order on 4 December 2026 (Claude): every part this card changes is switched off for players, so it does not have to wait for the release.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, "These can follow". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/ctrl-town-builder` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Last of the controls cards. The town builder reads keys and the mouse on its own (`src/town/town-entry.js:186-189`,
`src/town/ui/town-input.js:31-32`, `src/town/ui/town-route-tool.js:151`). A pointer moved by directions, with confirm
and back, works every tool the mouse works, and each thing that is dragged can also be stepped. The mouse keeps
working.

**Checks:** `test-town-store`, `test-input-contexts`, `test-prompt-names`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** lay one road and place one building on each set.
