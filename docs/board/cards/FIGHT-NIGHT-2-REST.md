# FIGHT-NIGHT-2-REST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their node tests.
**Order:** after `FIGHT-NIGHT-2`. Left by its independent review of 4 December 2026. Behind `story-choices` (rule 23).

**For Codex's cloud:** build on `codex/fight-night-2-rest` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

**What is there now.** Night 2's scout, the chase's pursuer and the Wash's crews fight by the shared rule
(`src/world/jobs/night-2-fight.js`, `src/world/jobs/foot-fight-rule.js`).

**To build.** Each with a node test seen failing first.

1. **The player can fight in every fight.** `lentWeapon` is set only on the scout's step. Show in a test whether the
   player holds a weapon in the chase and at the Wash when the night is started at each of those steps, and when it
   is reloaded there. If not, lend it at each fight's start, by the same call.
2. **The pursuer starts on open ground.** It is placed at `(westGap.x - 5, westGap.z + 8)` with no check. Place it
   with the walking grid, at the nearest free cell to that point from which a path to the player exists, and test it.
3. **A chase lost by a knock-out is a chase lost.** Today a player knocked out in the chase before Dace gets away
   wakes to "Dace still had the embers when we found you." and nothing is recorded, while the stolen embers stay out
   of the stock. Claude's ruling: a knocked-out chaser cannot have caught him. Record `escaped` with its effects, as
   the scout's ending records `scout-escaped`, and make the line "Dace was gone with the embers by the time we found
   you." If recording `escaped` changes what the next step or the ledger reads in a way this card does not expect,
   write it as a question with your pick and carry on.
4. **A knock-out at the Wash while the riders' fight is undecided** records the Wash as not won, and the waking line
   says so in one whole sentence. Today it records nothing. Say in the change note what each of the three Wash
   endings writes.
5. **Remove what nothing reaches:** the step `scout-stopped` and the route through `scoutTurned` and `scoutGate`, if a
   search and the tests show that nothing reaches them (then the branch for `scout-stopped` in
   `settleNight2Knockout` goes too). The warmth heal is written twice: keep one.

**Not in this card.** How the men look, move and sound (`FIGHT-NIGHT-2-LOOK`, on the laptop). The blow numbers.

**Files and locks.** `src/world/jobs/night-2-fight.js`, `src/world/jobs/night-2.js` and their tests. Locks `night-2`
and `brand-rule`, as `FIGHT-NIGHT-2` held. `FIGHT-NIGHT-2-LOOK` draws these men and holds other locks: do not change
how anything is drawn.

**Checks.** `tools/test-night-2.mjs` and `tools/test-night-1.mjs` by name with the extension (never the suite filters
`night-1`, `everburn` or `everburn-easy`), every suite that names `night-2-fight` or `foot-fight-rule`, the four
guards once and `npm run build`.

**For Claude to run.** The browser scenario `story-night-2`, and a loss by hand in the chase on Medium.

## Claude answers
