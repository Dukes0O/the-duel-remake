# FIGHT-NIGHT-2

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in Night 2's own files.
**Order:** after `LAMP-TRY` and `WALK-SOLIDS-NIGHT-2`. It opens `FIGHT-NIGHT-2-LOOK`, `FIGHT-EVERBURN-TOWN`, `FIGHT-WALL`, `FIGHT-HOME-RAIDS`, `HARM-PEOPLE-RULE` and `WEAPON-BOP-GUN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/fight-night-2` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Read Kyle's answer on LAMP-TRY first (under "Claude answers" in this card once he has tried it). The rule of
`src/world/jobs/foot-fight-rule.js` (`docs/ON_FOOT.md`, "The fight") is used for every man on foot in Night 2.

- Night 2's men are new rows in the table. The scout's own rules stay (`scoutTurned` and `scoutDowned` in
  `src/arena/modes/world-job.js` near 1806 and 2438).
- A man hit by the flamer goes down, and the rule sends an event that FIGHT-NIGHT-2-LOOK draws as a thump and a
  poof of ash.
- The player can be hurt, as at the lamp.
- Night 2's tests that check for no damage are rewritten on purpose, each one listed. The proof that Easy can be
  won about six times in ten is run again.

What is in the player's hand in Night 2 does not change here. BELT-CORE does that.

**Checks:** `test-night-2`, `test-night-2-polish`, `test-night-2-scenario`, `test-world-job-mode`, `test-night-1-easy`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** play Night 2's scout and chase by hand and lose at least once on Medium.
