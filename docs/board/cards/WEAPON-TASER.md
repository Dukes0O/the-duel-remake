# WEAPON-TASER

The short board entry controls current state, ownership, dependencies and locks.

**12:30, 5 December 2026 (Claude): merged behind `belt`, and the card stays open for one short round in the same
session.** The stun takes no health and never drops a man, the charge is counted on the game's clock and shown as
four cells in the hand, and the four things left from the bop gun's review are done and tested. The independent
review found no blocking fault. On the laptop: the guards, 29 more suites, `look-taser`, `look-bop-gun`,
`look-night-1-lamp`, `look-night-2-fight`, `open-runaway` and `story-night-2` in a real browser, and the build.
`look-bop-gun` failed at first, and the taser was not the cause: since `WALK-SOLIDS-SITES` round 2 a body placed
inside a wall is sent back to where it last stood, and that scenario placed the player inside the pump house wall for
its second and third shots at the scout. Claude moved the stance to open ground (1.85 m from the scout) at the merge;
the scenario's expected numbers are unchanged. Start from `integration/wasteland` as merged, and do these before the
switch is ever turned on:
1. **The stun is tested on Night 1's lamp men only.** Test it on one man of each other kind the belt reaches: Night
   2's scout and a man at the Wash, a searcher in the open land, a town enemy among the walking people, a raider
   (`moveJobRaiders`), a rival crew's fighter, the road guard, and the escort (`wearEscort`). Each test shows that a
   stunned man neither strikes nor throws until the stun ends, and that he loses no health.
2. **A changed call with no test.** `src/arena/modes/world-job.js` (about line 2890) now passes `openStep.events` to
   `reportPeopleBrand`. That changes what `people-harm` records in the open land. Test it where it is called.
3. **Say it in the note:** a sack already in the air when its thrower is stunned still lands. The test asserts it on
   purpose, and the note should say so.
4. **The bop's fallback damage** in `stepWorldJob` (about lines 2354 to 2373) uses a man looked up before the step.
   Show by test that a man removed or replaced during the step cannot take the hit, or look him up after the step.
5. **One bop, one 14.** Show by test that the shared fight rule and the fallback can never both take 14 for the same
   weight.

Owed by Claude on `FIGHT-HIT-PLAY`: stun a man by hand, wait for the four cells, stun another.

**10:34, 5 December 2026 (Claude): `WEAPON-BOP-GUN` merged after round 3 behind `belt`, so this card is next for the
same laptop session.** No hand weapon ends a man at full health with one hit (Kyle, 5 December 2026), and that holds
for the taser too: give it a figure in the fight table, never a drop. The independent review of round 3 left these
small things. Do them first, in this card's first hand-over:
1. **The stagger has no reader for two kinds of man.** A town enemy among the walking people and a man with no
   fight kind get `bopStaggerUntil` written and nobody reads it, so they can strike inside the half second. Make
   their movers read it, or say in the note why they never strike.
2. **A bop that lands while no fight rule runs** plays `bop.hit` and takes nothing: `world.bopHit` is read only
   where a brand step, Night 2's fight or a stand's defence runs. Name every step that has a man with a fight kind
   and none of the three, and either apply the 14 there or show there is none. Test one.
3. **Flame hides a brand's bystander check.** A `footEnemyHit` event on every frame of flame makes
   `reportPeopleBrand` (`src/world/jobs/people-harm-runtime.js`, about line 122) skip its check for a friend struck
   by the brand on that frame. Key the skip on the cause, and test a swing that reaches a friend while another man
   burns.
4. A raider knocked down by a bop gets the fight's impact and the raider's own call-out at once. Keep one.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: its look is judged on the laptop.
**Order:** after `WEAPON-BOP-GUN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 7. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

One entry on the belt. At arm's length it stuns a man for a few seconds, during which he cannot strike or throw. It
has a charge that refills slowly and is shown in the hand. The spark is drawn in code and has its cue. It is not
loud, so it draws less notice than a rocket.

**Checks:** `test-onfoot-weapons`, `test-arsenal-core`, `test-night-1-easy`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** stun a man, wait for the charge and stun another.
