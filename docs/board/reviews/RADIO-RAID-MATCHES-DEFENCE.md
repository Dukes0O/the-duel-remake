# Review: RADIO-RAID-MATCHES-DEFENCE (`cloud/RADIO-RAID-MATCHES-DEFENCE` at `1a5f046d7`)

Reviewed 11 December 2026 by Claude (tools-and-saves line), independent of the builder. Checked out detached at the tip; nothing run against a real save.

**Verdict: SAFE TO MERGE, with one small wording fault to follow up (it does not touch a number, a save or the raid itself).**

## (a) The raid matches the defence the town built: yes

- The table `HOME_RAID_DEFENCE` is read once, in `startHomeRaid`, from `homeDefencePoints(home)`. It applies only to a real raid (`!test`) with a word above Watching, so the lesson raid, the switch off and Watching stay as built (checked by the new test for easy, medium and hard).
- Later waves get the riders through `homeRaidRows(..., raid.defence?.later)`; with no added riders the rows are identical (new test).
- Points: a keeper counts only when his post has something to hold (`post.empty` is zero), Hetty is worth none, the fence counts by its share of braced panels, each braced tower one. A bare ground is zero, so its raid is the raid as built.
- I measured the player's figures myself on 100 seeds (steady player, Easy, War party): **67** with every keeper (band 55 to 75) and **64** bare (band 55 to 70), the same as the note. Keepers alone with the fence braced: **23** (floor 20), the same as the note. The unit suite passes without its measurement section: `test-radio-home --no-measure` 250 checks.
- I did not rerun the eight other sizes (20 seeds each, "keepers do no worse than bare"); the note's figures show keepers at or above bare on all eight.

## (b) The 33 to 20 change is the only weakened number: yes, plus one small loosened check

- Numbers in `tools/test-radio-home.mjs`: `alone-braced` low 33 to 20 (the given rule 18 change). The steady player with every keeper goes from a recorded 1 to 100 to a real 55 to 75, tighter; the bare player stays 55 to 70; "keepers alone win some" stays 1 to 100.
- The bare setting's arguments changed from `hetty no-second` to `bare`; `tools/holdout-home-keepers-measure.mjs` builds the same ground (Hetty only, no second tower), and my bare run gave 64, inside 55 to 70, so nothing is hidden there.
- One check is looser in kind, not in a number: the writing-rule test for the keepers' lines now also exempts a line containing "They've" or "They're" (for Hetty's new line "They've seen our towers. They're bringing more."). It is narrow and the line is about the Rats, who are plural, so it is fine; it is named here because it is a loosened check.

## (c) Saves and goodwill: untouched

`raid.defence` sits on the raid, which is outing state; the diff touches no profile or home-record field, no save code, no pay, no goodwill. The only saved thing near it, the raid counters (`raids.won`, `lost`, `sittings`), is unchanged in shape. A bigger party can change who wins a raid, which is the card's intent, and the counters count it as before.

## Fault to follow up (small, wording only)

`raidBiggerBy` (used by Hetty's call) counts the added riders of every later wave even when the raid has only one wave. At Easy and Raiding the raid is one wave (`W.waves.Raiding` 2 minus 1 for Easy), so a ground at 2 points (one keeper with a post, Slack at the gate) adds only a later-wave bike that never appears. I ran it: `hetty + finch + slack`, Easy, Raiding, 2 points: riders 3 before and 3 after, yet `raidBiggerBy` is 1 and Hetty says "They've seen our towers. They're bringing more." The call is wrong in that corner. Also, `raidBiggerBy` does not look at the lesson raid (`test`), though the lesson raid is always one bike. Fix: count `later` riders only when `raidWaveCount(word, difficulty) > 1`, and add a test for Easy at Raiding with 2 points.
