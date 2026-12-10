# Review: SHOW-NIGHT-CHALLENGE-BOUT (pay and ledger)

**Verdict: pass.** No fault found in the pay or the ledger write. Two small notes, neither blocks the merge.

Reviewed: `origin/codex/SHOW-NIGHT-CHALLENGE-BOUT` at 4180c6092, by reading `src/bowl/bowl-challenge.js`, `bowl-challengers.js`,
the controller's `startChallengeBout`, `_settleChallengeBout`, `goAgainChallengeBout`, `recordSecret`, `bowl-night.js`'s
`finishEvent`, and the Big Mo card in `bowl-screens.js`; and by running `node tools/test-bowl-challenge.mjs` (passed, Easy
wins 6 to 7 of 10 for every challenger). No browser. Scope: pay, ledger, wallet, failed save only.

## What I checked

- **50 first, 15 after.** `due = challengeWins(profile, id) ? 15 : 50`, counted from the profile before this go, so this
  night's own mark never counts. Test: 50, then 15 on a later banked night.
- **Nothing twice in a banked night.** The mark `challenge/<who>/night-<n>/won` is checked before anything is paid or
  written; a second win that night changes nothing (the test shows the profile identical). Pay and the mark are in one
  branch, so one cannot happen without the other.
- **Nothing for a loss.** A loss writes only its `/lost` mark and sentence, once, and never touches scrap. A loss does
  not block a later win the same night.
- **Nothing for leaving early.** Settlement runs only from the completed result (`complete: true`, same event, same
  banked night) emitted by `finishEvent`; a bout left before then emits nothing. Secrets found in a bout are held until
  the settling write. The test shows storage unchanged after leaving early.
- **Ledger written once.** One `mark` plus one `tell` through the open land's own effect, in the same profile write as
  the score and purse; a repeated or stale delivery is refused (run id, state, player, same result object, `settled.saved`).
- **Full wallet.** The purse is cut to the 1,000,000,000 limit used by the arena, warlord and Bowl pay (test: 20 paid at
  999,999,980). The card says "Your scrap wallet is full" when nothing was paid and it was not a repeat.
- **Failed save.** The in-memory profile is not changed when the write fails (`_saveBowlProgress` returns before it
  changes anything), no purse sound, the run stays unsettled, Go again retries and pays once (test: fail, retry, exactly
  +50, discovered trick kept, a later go the same night pays nothing, the other player's record untouched).
- Unknown versions refuse without changing the profile; settlement is pure (the test compares the input before and after).

## Notes (not faults)

1. A win with a completely full wallet still writes the night's mark, so that night's purse is spent with 0 paid. The cap
   is a billion, so it cannot happen in play.
2. After a failed save the result card already shows "Big Mo's purse: N scrap" beside "waiting to be saved", before the
   purse is in the save. Go again does pay it. Wording only.
3. With no open record the banked night is 0 for every go, so each challenger pays its 50 once and then 15 never comes
   until the open land has a day. That is what the card says to do; worth knowing when the wagon card lands.
