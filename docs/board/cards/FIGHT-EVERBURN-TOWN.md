# FIGHT-EVERBURN-TOWN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: EVERBURN-REMAKE is Claude's open work in the same files.
**Order:** after `FIGHT-NIGHT-2`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

`stepBrandAsh` and `BRAND_RULE` in `src/world/jobs/brand-rule.js`, with `applyBrandRequest` and `moveJobRaiders` in
`src/arena/modes/world-job.js`, run Light the Town today with nobody losing health. Put its Ash Men on the fight
table of `src/world/jobs/foot-fight-rule.js`: solid, walking, striking, able to be struck, and a player who can be
hurt. What a brand earns does not change. The tests that check for no damage are rewritten on purpose, each one
listed, and the Easy proof is run again. Ask in `docs/board/questions/FIGHT-EVERBURN-TOWN.md` if EVERBURN-REMAKE
has moved this job.

**Checks:** `test-everburn-job2`, `test-everburn-easy`, `test-forge-hold-camera`, `test-world-job-mode`, `test-open-routines`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** play Light the Town by hand.
