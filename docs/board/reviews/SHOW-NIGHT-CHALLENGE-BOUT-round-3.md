# Review round 3: SHOW-NIGHT-CHALLENGE-BOUT (the pay record, `995394200`)

Reviewed 11 December 2026 by Ansel (tools and saves line), independent of the builder. Round 2 (`SHOW-NIGHT-CHALLENGE-BOUT-round-2.md`) blocked the merge: with no story ledger every win paid the first purse (five wins on `createProfile()` paid 250).

**Verdict: passes. Safe to merge on pay and save.**

## What was checked

- **Once-only payment with no ledger.** A won bout with no ledger now writes `bowl.challengesPaid` (key `<id>/night-<n>`) in the same candidate profile as the purse, and `settleChallengeBout` skips the purse when the key is there. The test runs five wins on `createProfile()` through `normalizeProfile(JSON.parse(JSON.stringify(...)))` each time: purses 50, 0, 0, 0, 0, scrap +50 in all, ledger still null, `challengesPaid` equals `['cinder/night-0']`. A second challenger (`lug`) still pays 50.
- **The field survives other Bowl writes.** `bowlOf` in `src/bowl/bowl-save.js` spreads the saved record (`...saved`), so `recordBowlScore`, `settleBowlNight` and the tow bonus keep `challengesPaid`, as they keep `towBonusNights`, the existing record of the same kind. Nothing outside the Bowl rebuilds `profile.bowl`.
- **Payment and guard are one write.** The key is added in the same object as the wallet change, also at the wallet cap, so no state has a purse without its key or the reverse. A refused settle writes nothing.
- **A malformed field is refused, not trusted.** A `challengesPaid` that is not an array makes the settle refuse with the usual "cannot be changed by this version" words. `challengeWins` reads it only when it is an array of strings that match `<id>/night-<n>`, and counts distinct keys.
- **Nights 1 and 2** still write their first tellings after five menu wins; the ledger is begun only by the story; `challengesPaid` is kept through that settle (the test compares it).
- Runs: `test-bowl-challenge` passes (rules, settlement, practice, balance, app delivery; about 3 minutes), `test-bowl-save` 189 checks, `test-feature-flags` 154. `test-bowl-night` ran clean. I did not put the old settle back to see the new test fail on it.

## Not blocking (for a later card if wanted)

- A purse paid before the story is not counted as practice once a ledger exists (`challengeWins` reads marks then), and the same challenger on a night the ledger has not marked can pay its first purse once more. It is one more payment per challenger per night, not a farm.
- Round 1 notes still stand: a refused settle leaves "Go again will try the save again" on the card, and a Side by Side bout's saved best is 0.
- The four bowl browser scenes were not run by this review.
