# FIGHT-WALL

Night 2’s browser chase advances in three-second batches with a 25 ms wait. Brand and flamer retreats share `night.lamp.strike`. Crowded searchers wait when the walking solver reaches its search limit.
**Balance:** 100 seeds per group in the real west-gap arena, with stance, reaction delay and aim error. At `85f2b18de`, Easy/Medium/Hard were 100/100/100 for both groups. Final four: 100/93/91. Final six: 98/88/88.
**Difficulty:** The old stand dealt 25 damage every 1.5 s in range on all levels. Base damage drops from 20 to 16 after four-searcher Medium measured 85 wins. Easy/Medium/Hard searchers now deal 17.6/20.8/21.6 per hit and recover in 1.05/0.72/0.55 s.
**Checked:** Runtime at `65b81a411fecccdadbb269d26da2a62a7114702d`. Balance ranges at `b252976c1fdf368502c3d9fa1397d0cb39ba68e1`. 44 earlier suites, 26 targeted rechecks, both scoped older proofs, all four guards and the build passed. Saves used memory storage.
**Removed:** Obsolete `missionAsh` handling in the balance script. **Cues owed:** None.

## For Claude to review

**Changed assertions:** The strike checks pin the new damage by level and show that each recovery differs. New checks cover crowded movement, matching retreat cues, the six win ranges, missed swings, and the pause between browser calls.

## For Claude to run

Run `story-night-2` alongside two other night-check browsers and rerun `open-runaway` on the laptop. Hand-play the west-gap stand on Medium under `FIGHT-HIT-PLAY`.
