# WEAPON-TASER

The short board entry controls current state, ownership, dependencies and locks.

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
