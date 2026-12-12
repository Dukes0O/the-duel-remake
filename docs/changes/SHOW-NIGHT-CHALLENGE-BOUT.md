Status: ready to merge

Part 3: `settleChallengeBout` in `src/bowl/bowl-challenge.js` records story-less paid wins in additive `bowl.challengesPaid` keys (`<challenger>/night-<n>`) in the same profile as the purse. Repeat wins in that banked night pay nothing, including after loading. `challengeWins` in `src/bowl/bowl-challengers.js` reads those keys for purse and practice history only without a ledger; existing-ledger marks remain authoritative. This save addition is explicitly authorized by the Director's Part 3 brief and replaces the card's no-new-field requirement. The ledger is never begun by a bout.
Part 3 regression: five Cinder wins on `createProfile()`, with JSON save/loading between goes, pay 50, 0, 0, 0, 0; the ledger stays null; Night 1 and skipped-Night-1 Night 2 independently write first tellings with seed 73. Added checks cover practice history, another challenger's purse and preserving payment records through both story settlements. Before the fix the regression failed on win 2 (50 instead of 0). No existing assertion changed. No new player line or sound.
Part 3 checks on the fix tree committed with this note: PASS `test-bowl-challenge`, `test-bowl-hud`, `test-bowl-night`, `test-bowl-rivals`, `test-bowl-save`, `test-bowl-show`, `test-bowl-turns`, `test-feature-flags`, `test-night-1`, `test-night-2`, `test-show-board`, `test-story-ledger`, `core`, `test-replays`, `test-combat-replays`, `test-world-composition`; extra PASS `test-night-2-polish`, `test-night-2-rest`, `test-night-2-scenario`. PASS `npm run build` (chunk-size and plugin-timing warnings only), and `git diff --check`. The broad Night filter also selected unrequested `test-night-1-easy`; stopped its identified child at the 20-minute cap with no assertion failure reported. Runner total: 19 passed, 1 stopped (reported as failed), 0 not run, 1209.34s including shutdown. This extra Easy measurement remains for the night; it is not a required Part 3 suite. Separate shared-laptop turns were taken and released for tests and build. Review at merge: `src/bowl/bowl-challenge.js` (`settleChallengeBout`: payment guard and atomic wallet/payment-record candidate); `src/bowl/bowl-challengers.js` (`challengeWins`: no-ledger fallback). Independent pay/save confirmation remains Claude's at merge, per review `e810a5103`. Design commit: `d52a9d029`; fix builds on `52057a3a4`. This lane never merges or pushes; current integration reconciliation remains the Integrator's work.

Part 1 record and exact player text (unchanged by Parts 2 and 3):

Built: eleven challengers, one event on its own Show Night floor, ordinary scoring and featured tricks, loan-truck paint, Big Mo's opening/result cards, Go again, and menu/yard returns behind `show-night-challenge` (`dev`) plus `titan-bowl`, `story-choices` and `save-points`.
Pay/save review at merge: `src/bowl/bowl-challenge.js` (`challengeBankedNight`, `settleChallengeBout`); `src/bowl/bowl-controller.js` (`startChallengeBout`, `_launchBowlNight`, `_settleChallengeBout`, `_settleShowNight`, `recordSecret`, `goAgainChallengeBout`); `src/bowl/bowl-night.js` (`finishEvent`, which supplies the completed result); `src/bowl/bowl-challengers.js` (`CHALLENGE_PURSE`, `challengeWins`, `challengeFor`, including the 50/15 purse and practice numbers). The candidate profile holds the event best, discoveries, wallet and mark/tell together; run identity and existing marks prevent repeat pay. Early exits write nothing. Part 3 adds only the authorized Bowl payment record described above.
Differences: narrow public delegates in `src/app.js`; export the unchanged Best Trick rounds in `bowl-jump-events.js`; choices and reasons are in `docs/board/questions/SHOW-NIGHT-CHALLENGE-BOUT.md`. WAGON owns the return to the open land; this card uses the existing yard return. CANNON replaces the temporary rematch wording later.
Changed assertion: `tools/test-feature-flags.mjs`'s feature-catalog assertion now expects 90 base switches instead of 89 and explicitly requires `show-night-challenge === 'dev'`. Exactly one switch was added; the count stays exact and the state check is stronger. Claude reviews this assertion change at merge. New balance assertions retain six to eight wins out of ten; initial calibration failures were fixed by tuning only the new challengers. No replay or world signature was recorded again.
Removed: nothing.
Sound: opening and rematch use `bowl.night.open`; captions use `bowl.mo`; finished events use `bowl.event.won` / `bowl.event.lost`; a paid purse uses `bowl.purse`. The event runners keep their existing race, stunt and countdown cues.

Checks on the implementation tree committed with this note: the card suite, all nine named older suites, all four guards and `npm run build` passed. The lane pick was split into turns under 20 minutes with at most four workers: 117 complete suites passed (including the two extra named card suites), and `test-radio-home --no-measure` passed its 197 rule checks. Its full raid measurement is deferred below. The old feature-count assertion failed first, then its corrected suite passed separately. No passing game check was repeated after that assertion-only fix.
Check environment: eight wider audio checks initially failed because FFmpeg was absent from this process's PATH; all eight passed using the existing `FFMPEG_PATH` override and the laptop's installed imageio-ffmpeg binary. No tool was installed and no machine setting changed. The full-check harness's temporary-junction subtest was blocked from spawning PowerShell; its isolated outside-sandbox retry passed, using temporary fixtures inside this lane. All its other subtests passed in the original run.
Left to the night by the lane runner's rule for long suites not named by this card: `test-arena-shove`, `test-circuit-layouts`, `test-convoy-tanker-art`, `test-grand-prix-existing`.
Director follow-up: `test-radio-home`'s four 100-raid measurements were still running when this lane's turn reached its 20-minute cap, so only that check and its owned children were stopped. No assertion failure was reported. Its existing `--no-measure` check then passed. Put the full measurement on the night and card its missing long-suite classification; do not repeat the passing Bowl checks. `test-test-runner` finished just before the cap and passed.
Claude: run `bowl-challenge`, `bowl-night-pay`, `bowl-rivals`, `bowl-turns`; take the opening card, Dace's Side by Side truck and result card pictures; independently review the pay/ledger functions above at merge. Browser checks cannot run in this sandbox.
Integration: the lane does not merge or push. Part 2's base is the integration merge `aa92605aa`; the two newer board-only commits remain for Claude at merge.

| Check | Result |
| --- | --- |
| test-bowl-challenge | PASS; Easy wins Cinder 6/10, Lug 6/10, Slack 6/10, Dace 6/10, Finch 7/10, Mr Penny 6/10 |
| test-bowl-night | PASS; 667 checks |
| test-bowl-rivals | PASS; 383 checks |
| test-bowl-turns | PASS; 422 checks |
| test-bowl-save | PASS; 189 checks |
| test-bowl-show | PASS; 98 checks |
| test-bowl-hud | PASS |
| test-show-board | PASS; 30 checks |
| test-story-ledger | PASS |
| test-feature-flags | PASS; 154 checks after the catalog assertion update |
| core | PASS; 804 checks |
| test-replays | PASS; 306 checks |
| test-combat-replays | PASS; 12 checks |
| test-world-composition | PASS; 65 checks |
| Wider lane tier | PASS: 117 complete suites in all, plus the 197 radio-home rules; full radio-home raid measurement stopped at the turn cap and deferred to the night |
| npm run build | PASS; 1308 modules; existing chunk-size/dynamic-import warnings only |
| bowl-challenge, bowl-night-pay, bowl-rivals, bowl-turns browser scenes | Claude runs these; not run in this sandbox |
| Independent pay/ledger review and changed assertion review | Claude arranges these at merge |

Player lines below include the exact authored templates and all challenger substitutions. Braces name variable values. Existing event names, controls, truck-loan lines, race/jump results and Freestyle commentary templates are reused.

New fixed lines and templates:

- Here's how a friendly rivalry works. The winner gets my purse, and the loser gets a rematch whenever they want one.
- Slack is sitting on three cushions so he can see over the wheel, so try not to laugh.
- Start the bout
- Go again
- Back to the Scablands
- Back to the menu
- Your bout is waiting to be saved. Go again will try the save again.
- You already won my purse for this challenger tonight.
- Your scrap wallet is full.
- Big Mo's purse: {amount} scrap.
- {event}: {score}

New challenger lines (each bullet is shown in the named bout or its ledger):

Cinder (Freestyle):

- A bout with Cinder
- Tonight is a friendly rivalry. It's Cinder in the Hot Pot!
- That's the bout! You take the win, and Cinder is ready for a rematch.
- Cinder takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Cinder at the Bowl in Freestyle.
- Cinder beat you at the Bowl in Freestyle, and offered you a rematch.

Lug (Side by Side):

- A bout with Lug
- Tonight is a friendly rivalry. It's Lug in the Salt Rat!
- That's the bout! You take the win, and Lug is ready for a rematch.
- Lug takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Lug at the Bowl in Side by Side.
- Lug beat you at the Bowl in Side by Side, and offered you a rematch.

Old Bess (Side by Side):

- A bout with Old Bess
- Tonight is a friendly rivalry. It's Old Bess in her show truck!
- That's the bout! You take the win, and Old Bess is ready for a rematch.
- Old Bess takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Old Bess at the Bowl in Side by Side.
- Old Bess beat you at the Bowl in Side by Side, and offered you a rematch.

Rust Rhino (Freestyle):

- A bout with Rust Rhino
- Tonight is a friendly rivalry. It's Rust Rhino in its show truck!
- That's the bout! You take the win, and Rust Rhino is ready for a rematch.
- Rust Rhino takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Rust Rhino at the Bowl in Freestyle.
- Rust Rhino beat you at the Bowl in Freestyle, and offered you a rematch.

Tin Lizard (Freestyle):

- A bout with Tin Lizard
- Tonight is a friendly rivalry. It's Tin Lizard in its show truck!
- That's the bout! You take the win, and Tin Lizard is ready for a rematch.
- Tin Lizard takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Tin Lizard at the Bowl in Freestyle.
- Tin Lizard beat you at the Bowl in Freestyle, and offered you a rematch.

Big Kettle (Best Trick):

- A bout with Big Kettle
- Tonight is a friendly rivalry. It's Big Kettle in its show truck!
- That's the bout! You take the win, and Big Kettle is ready for a rematch.
- Big Kettle takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Big Kettle at the Bowl in Best Trick.
- Big Kettle beat you at the Bowl in Best Trick, and offered you a rematch.

Dragon Wagon (Freestyle):

- A bout with Dragon Wagon
- Tonight is a friendly rivalry. It's Dragon Wagon in its show truck!
- That's the bout! You take the win, and Dragon Wagon is ready for a rematch.
- Dragon Wagon takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Dragon Wagon at the Bowl in Freestyle.
- Dragon Wagon beat you at the Bowl in Freestyle, and offered you a rematch.

Slack (Freestyle):

- A bout with Slack
- Tonight is a friendly rivalry. It's Slack in the Egg Run!
- That's the bout! You take the win, and Slack is ready for a rematch.
- Slack takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Slack at the Bowl in Freestyle.
- Slack beat you at the Bowl in Freestyle, and offered you a rematch.

Dace (Side by Side):

- A bout with Dace
- Tonight is a friendly rivalry. It's Dace in Patch Job!
- That's the bout! You take the win, and Dace is ready for a rematch.
- Dace takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Dace at the Bowl in Side by Side.
- Dace beat you at the Bowl in Side by Side, and offered you a rematch.

Finch (Freestyle):

- A bout with Finch
- Tonight is a friendly rivalry. It's Finch in the Lookout!
- That's the bout! You take the win, and Finch is ready for a rematch.
- Finch takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Finch at the Bowl in Freestyle.
- Finch beat you at the Bowl in Freestyle, and offered you a rematch.

Mr Penny (Side by Side):

- A bout with Mr Penny
- Tonight is a friendly rivalry. It's Mr Penny in Work Completed!
- That's the bout! You take the win, and Mr Penny is ready for a rematch.
- Mr Penny takes it! Chin up, because you can have a rematch whenever you want one.
- You beat Mr Penny at the Bowl in Side by Side.
- Mr Penny beat you at the Bowl in Side by Side, and offered you a rematch.
