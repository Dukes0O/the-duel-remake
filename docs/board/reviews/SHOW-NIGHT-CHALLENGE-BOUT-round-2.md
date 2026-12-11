# Review round 2: SHOW-NIGHT-CHALLENGE-BOUT (the mend, `52057a3a4`)

Reviewed 11 December 2026 by Claude (tools-and-saves line). Round 1 (`SHOW-NIGHT-CHALLENGE-BOUT.md`) found that a bout began the story ledger.

**Verdict: the first fault is mended, but the mend opens a pay fault. Merge blocked until it is fixed.**

## Mended

- A bout on a profile with no ledger begins none: `settleChallengeBout` no longer calls `beginLedger`; it writes the mark and tell only when a ledger exists.
- The new test fails on the old settle: with `bowl-challenge.js` put back to `4180c6092` and the mend's test file, it stops at "Night 1 writes its first telling after a bout (true)". On the mend, `node tools/test-bowl-challenge.mjs` passes.
- Night 1 and Night 2 write their first tellings after a bout, won or lost; the input profile is unchanged; the story stays null.

## Fault: a player with no ledger can farm the first-win purse without limit

`src/bowl/bowl-challenge.js`, `settleChallengeBout`: the once-only guard is the ledger mark (`alreadyMarked`), and the "first" or "later" purse comes from `challengeWins(profile, id)`, which counts ledger marks (`bowl-challengers.js`, `profile.story.ledger.marks`). With no ledger both are always empty, so every win pays the first purse.

Reproduced on the mend (`createProfile()`, no story): five wins in a row against Cinder with the same `bankedNight: 0` paid 50, 50, 50, 50, 50 (scrap 250, `alreadyPaid` false each time, ledger still null). The only limit is the wallet's 1,000,000,000. With a ledger the same bout pays once per challenger per night.

Codex's remark is right that without a ledger there is no daily cap and no practice history (`challengeFor` gives practice 0). It is not harmless: scrap is the Wasteland wallet, and a story-less player (every new player, and anyone who goes to the Bowl first) can win one bout, go again, and repeat for unlimited scrap.

Fix, either: (a) remember paid bouts in the Bowl's own save record (an additive field, for example `bowl.challengesPaid` keyed `<id>/night-<n>`, read by `challengeWins` and by the once-only test when there is no ledger), written in the same profile as the purse; or (b) pay only when a ledger exists and say on the result card that the purse waits for the story. Either way add a test: five wins on a story-less profile pay once, the story ledger stays null, and Night 1 and Night 2 still write their first tellings. Practice history can use the same field.

Also still true from round 1 (not blocking): a refused settle leaves "Go again will try the save again" on the card; a Side by Side bout's saved best is 0.
