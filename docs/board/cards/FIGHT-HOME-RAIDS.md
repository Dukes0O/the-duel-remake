# FIGHT-HOME-RAIDS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in Home Ground's own files.
**Order:** after `FIGHT-NIGHT-2`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/fight-home-raids` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

The raiders of `src/arena/modes/home-ground.js` already have health, and the burst of `FOOT_BURST` (line 134) is
their own. Make them rows of the fight table in `src/world/jobs/foot-fight-rule.js`, so that one rule moves, strikes
and fells every opponent on foot. The powers of the ground (garlic, night carrots) keep their effect. A raid's
outcome and what it costs do not change.

**Checks:** `test-home-ground`, `test-home-hens`, `test-world-job-mode`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** defend Home Ground against one raid by hand.
