# Review: SHOW-NIGHT-CHALLENGE-BOUT (saves and pay)

Reviewed 10 December 2026 by Claude (tools-and-saves line), commit `4180c6092`, independent read plus the card's own test.

**Verdict: FAULT. Merge blocked until it is fixed.**

## The fault

`src/bowl/bowl-challenge.js`, `settleChallengeBout`, the block `if (!savedLedger(next)) { beginLedger(next, {night: 1, seed: 1989, embers: 0, gas: 0}) ... }`.

A bout settled on a profile that has no story ledger writes a new story ledger (night 1, seed 1989, with the bout's own marks and tell).

Steps: a new profile, or any player who has not started the story, with `titan-bowl`, `story-choices`, `save-points` and `show-night-challenge` on. Start a bout from the menu (`startChallengeBout('cinder', {from: 'menu'})`), finish it, win or lose. Nothing in the call needs a ledger. The settle creates one (confirmed with a probe on `createProfile()`).

What goes wrong afterwards:
- The player plays Night 2 having skipped Night 1, which the game allows. `settleNight2` (`src/story/night-2-save.js`) finds a saved ledger, `replayTelling` returns null, and `recordLedgerChoice(profile, 2, ...)` refuses with "That night has already changed." (`ledger-save.js`). Night 2 cannot be kept. On an untouched save the same write succeeds.
- The player plays Night 1 instead: `settleNight1` (`night-1-save.js`) sees a saved ledger and offers a replay comparison for a night never played, instead of writing the first telling. The story is also tied to seed 1989, not the chapter's own seed (`open-world.js` uses the saved ledger).

Expected (the card): "Nothing new in the save, and an older save loads unchanged." A bout must never create the story ledger.

Fix, either one: refuse to start and settle a bout when `savedLedger(profile)` is null (the controller says so on the card), or pay and record without beginning a ledger (marks and tell in a place that is not the story ledger). Add a test: a story-less profile, one bout, then a Night 1 settle and a Night 2 settle both still write their first tellings.

Smaller point, same place: with no open record `challengeBankedNight` is always 0, so on such a profile each challenger pays once ever, never again. Under-payment, not double payment. Say which is intended.

## Not blocking

- A refused settle (for example because the banked night changed) leaves the result card saying "Go again will try the save again", but Go again keeps failing (`bowl-screens.js`, controller around line 168). Wording or a clear message.
- A Side by Side bout's score is always 0, so a player with no Side by Side best gets a saved best of 0.

## Checked and found fine

- Paying twice: the mark `challenge/<id>/night-<n>/won` is written in the same profile as the purse; pay only if absent. A second win the same night paid 0 and changed nothing. Double settle is stopped by `run.settled?.saved` and result identity; Go again retries only an unsaved settle; refresh loses the run but the mark still guards the purse; a bout left mid-way writes nothing.
- Amounts: 50 first win per challenger, 15 after; whole numbers, capped by the wallet's 1,000,000,000; scores must be whole and non-negative (1.5 refused).
- Save writing: one `_saveProfile` through the durable registry; purse and mark always written together, so a crash cannot leave one without the other; a save written by this code reads safely in the old code; a broken wallet resets to 0 plus the purse, as `settleBowlNight` and `payBowlTowBonus` already do.
- Ordinary Show Night: with the switch off `startBowlNight` refuses any challenge; every new branch checks `night.challenge` first, so ordinary pay and results are unchanged.
- Records, credits and cars: scores only rise; no car is touched.
- `node tools/test-bowl-challenge.mjs` passes (92 s).
