# BELT-TELLS

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it edits the shared on-foot files.
**Order:** after `BELT-CORE`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. This card finishes what the review of `BELT-CORE` found on 3 December 2026. All of it is behind `belt`.

`BELT-CORE` merged: hands start empty, one belt holds the launcher, the wrench, the crew member's gear, the hammer
and the story's tool, and only the thing in the hand can be used. The review found no change with the switch off.
With the switch on it found five places where the player is not told something, or where a press may be lost.

## Build

1. **The screen says which tool a step needs.** A story step that needs a tool in the hand does nothing while the
   tool is on the belt, and says nothing. This happens at Night 1's hearth (the ember pot,
   `src/world/jobs/night-1-rule.js`, `stepNight1Hearth`), at Dot's oven (the tongs, `usingOven` in
   `src/arena/modes/world-job.js`) and wherever a brand lights or relights (`src/world/jobs/brand-rule.js`). When the
   player stands where the step would act and the needed tool is on the belt and not in the hand, the line that
   `footActionPresentation` gives (`src/combat-hud.js`) says "DRAW THE EMBER POT", "DRAW THE TONGS" or "DRAW THE
   BRAND". The same at Home Ground: within reach of something that can be built, with the hammer on the belt,
   "DRAW THE HAMMER TO BUILD".
2. **The hammer's line shows only where it is true.** "HOLD FIRE AT HOME GROUND TO BUILD" shows today wherever the
   hammer is held. Show "HOLD FIRE TO BUILD" within reach of something that can be built at Home Ground, and no line
   elsewhere.
3. **A spent brand.** With the belt, a click with a spent brand in the hand swings and makes the swish
   (`brandCombatView`, `usingHeldFootItem(state, 'swing')`). That is kept: a spent brand can be swung and hurts
   nobody. Prove with a test, outside Night 1 as well (Light the Town and a defence that hands out a brand), that a
   spent brand takes no health and knocks nobody down.
4. **The watchtower.** The early return for the tower in `stepHeldFootItem` (`src/onfoot-weapons.js`) skips the
   record of whether fire is held and the last health seen. Prove with a test that the first click at the top fires
   one rocket, and that a wrench repair begun after climbing down is not broken off by a hit that never happened.
   Cure whichever fails.
5. **The last weapon used.** Settled by Claude: only the launcher and the crew member's gear count as a weapon used
   in an arena fight. The wrench and the hammer are tools, so a player who repairs the fort in Ambush Alley and
   leaves the car again comes out with the weapon fired last. `docs/ON_FOOT.md` says so since the merge; add the
   assertion for the wrench to `tools/test-arena-ambush-alley.mjs`.

**Checks:** `test-onfoot-weapons`, `test-night-1`, `test-night-2`, `test-home-ground`, `test-arena-ambush-alley`, `test-everburn-job2`, `test-open-roam`, `test-combat-hud`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** Night 1 with `belt` on: put the ember pot away at the hearth and read the line; the same with the tongs at Dot's oven.
