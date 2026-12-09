# P4-AUDIO-PIN-TODAY

Status: ready to merge

**What changed.** `tools/test-p4-audio.mjs` held the bank and catalog from before Phase 4 as two hashes, so every new
sound joined one of about 25 exclusion lists. Each released sound (no switch, or a switch that is on) and its credit
rows are now recorded one by one in `tools/audio/released-sounds.json`: 547 sounds and 492 rows, including all 125
sounds and 60 rows the two old hashes held. A new sound needs no change; changing a released one replaces its line, with
the reason. The playbook line now says so. No game file changed.

**Changed assertion (rule 18).** The two old hashes are replaced by the per-sound record. Nothing is loosened: 422
released sounds that no hash held before are now held.

**Review.** One independent reviewer: first verdict FAIL, because the floor counted credit names (414), not rows (492),
so a row could leave the record unnoticed. Fixed, and an extra credit row on a recorded sound now fails too.

**Checks.** 35 suites passed on the first commit: `core`, `test-replays`, `test-combat-replays`,
`test-world-composition`, every suite naming the sounds (`audio`, `sound`, `lab-radio`, `fight-voices`), `test-board`
and the repository rules. After the review fix: `test-p4-audio`, `test-board`, `test-boarding`, the two repository
suites (5 of 5) and `npm run build` pass. Checked from base `be605d13d`; the newer work on `integration/wasteland`
changes no file this card changes.

**Left.** A sound whose switch is turned on later is not in the record until someone adds its line. A new entry that
would take over a released ambience or engine band is still caught by `test-arsenal-wave1-audio`'s export hash.
Found and not fixed: `raider.down` names the retired switch `wasteland2` in `src/sound-bank.js`, so no player hears a
raider go down; this wants a small card.

**Removed.** The exclusion lists, the two old hashes and three imports they alone used.
