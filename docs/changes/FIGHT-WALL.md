# FIGHT-WALL

Runaway’s west-gap stand and other open-land `defend` missions use the shared foot fight. Searchers show the wind-up, take two brand hits or one burst from the hand flamer, and retreat to their own entries. A knockout shows “You are knocked out.” and leads to Runaway being taken.
Night 2 lends the Wash flamer after exit, states both facts when the fight is undecided and the camp was taken, and continues the chase without a pursuer when no spawn can reach the player.
**Balance** — `node tools/fight-wall-balance.mjs`, 100 seeds for each difficulty and group size. Four and six both scored 97/100 on Easy, Medium and Hard at `85f2b18de`, then 93/100 on each at `3486b056e`. The starting searcher numbers met the targets.
**Checked** — `0d00ed0ced6eb2a4f0d71c0248f71f170a4cf508`. 70 initial native passes at `3486b056e`, all 14 targeted rechecks, the river timing rerun, and both older encounter proofs passed. All four guards and `npm run build` passed. Checks use memory saves.
**Removed** — `missionAsh`, its fixed 25-point damage and throw cue, the inert loan-memory assertion, and the answered question. **Cues owed** — None.

## For Claude to review

**Changed assertions** — Runaway checks shared health after a spent swing, one wounded searcher per hot swing, and two hits to drive a man out. Night 2 checks the stowed Wash loan, both dawn facts, the tow and defeat marks, and a chase that continues with no pursuer. The laptop Night 2 scenario checks the seated crew and stowed loan.

## For Claude to run

Run `open-runaway` and the revised `story-night-2` browser scenario on the laptop. Play Runaway’s stand at the west gap by hand on Medium.
