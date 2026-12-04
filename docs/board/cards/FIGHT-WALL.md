# FIGHT-WALL

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in Ratchet's own files.
**Order:** after `FIGHT-NIGHT-2`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/fight-wall` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

First measure and write in the change note which step and which rule run the fight at Ratchet's wall today, and who
can lose health in it. Then put its people on the fight table of `src/world/jobs/foot-fight-rule.js`, with the same
behaviour as at Night 1's lamp. The guards' noticing rules do not change.

**Checks:** `test-under-the-wall`, `test-home-ground`, `test-world-job-mode`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** play the wall fight by hand.
