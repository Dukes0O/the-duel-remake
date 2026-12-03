# CTRL-PROMPTS-REST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: each area's words are in that area's own files.
**Order:** after `CTRL-PROMPTS-CORE` and `CTRL-RELEASE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2d. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/ctrl-prompts-rest` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

After Christmas. The formatter of CTRL-PROMPTS-CORE is used in every remaining area until the list in
`tools/test-prompt-names.mjs` is empty: the Bowl (`src/bowl/bowl-hud.js:14-21`), the machines
(`src/machines/controls-view.js:4-15`), the Deep, the skis, the story and world screens, and Home Ground
(`src/arena/modes/home-ground.js:274`). Do one area in each pull request, after the open cards of that area have
merged, and bring that area's tests of exact words up to date in the same pull request.

**Checks:** `test-prompt-names`, `test-controls-help`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** read the prompts of each area once.
