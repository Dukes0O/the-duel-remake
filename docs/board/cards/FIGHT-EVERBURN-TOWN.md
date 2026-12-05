# FIGHT-EVERBURN-TOWN

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (Claude, 5 December 2026, 00:53)

For the same lane and the same session, at `b55a301a9`. The independent review found no blocking fault and no
weakened assertion: the town's Ash Men fight by the shared rule with no second copy, and Night 1, Night 2 and the
open land's stand are unchanged in effect. One thing stops the merge, and the review's small things come back in
the same round.

1. **Merge `integration/wasteland` and resolve `src/world/brand-ash-view.js`.** `FIGHT-NIGHT-2-LOOK` merged at
   23:34 on 4 December and rewrote the same passages: the stains moved into `createFightStains`, the pose is
   `footFightPose` for every kind, and a man hit by the hand flamer is left out of the roster while his ash shows
   (`flameAsh`). Your side gives each man his own sack (`createLampEffects(capacity)`) and poses the town's men.
   Keep both: the look's stains, pose and flamer ash for Night 1, Night 2 and the town, and one sack for each man.
   Then run again your own suites, `test-night-1.mjs` and `test-night-2.mjs` by name, `night-2-rest`,
   `fight-hit-feel`, `p4-audio`, and the browser scenarios `look-night-2-fight`, `look-night-1-lamp` and
   `story-night-2`.
2. **List the changed assertions one by one in the note,** as the card asked: the throw block and the retreat
   block of `tools/test-everburn-job2.mjs`, the list of who moves with no lamp alight, the stood-still exemption of
   `tools/test-everburn-easy.mjs`, and the removed lines of `tools/test-world-job-mode.mjs`.
3. **Say what changed for a player, which the note left out:** with no lamp alight and the player on foot, the
   smotherer now walks to the player.
4. **Medium and Hard were not measured.** Play Light the Town on ten seeds at each of the three levels with the
   scripted fighter and write the share won at each. Easy stays at six in ten or better.
5. **A swing at empty air does not play in the town** (`brandSwingReady` returns false with no man within 1.75 m),
   while Night 1 always swings. Make the town swing as Night 1 does.
6. **The hand flamer's reach has no test on the new path:** the 6 m edge and the height over the ground, in
   `brandCombatView`.
7. The alley test calls `brandAshAim` without the options the arena passes (`{grade, exact: false}`). Pass them.
8. `BRAND_RULE.ashRadius` and `ashDrawingRadius` are read by nothing. Remove them.
9. `brand.tools` says "Burn him back with the flamer." The flamer now drops a man. Say what it does, in a full
   sentence, and keep the half about the brand.

`FIGHT-WALL` still waits for this card.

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
