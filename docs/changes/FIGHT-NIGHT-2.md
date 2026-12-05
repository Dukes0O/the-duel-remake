# FIGHT-NIGHT-2

The scout, chase and Wash crews use the shared foot fight. A flamer hit emits `footEnemyDown` with its position for FIGHT-NIGHT-2-LOOK. A knockout ends play and brings the fighter to Auntie Solder at dawn, with the story outcome recorded.
Checks used memory-only saves. `c4e557e23` passed all five card suites and 98 older suites. `8bd3ea6a5` passed the affected suites, all four guards (world composition on Node 22), and `npm run build`.
The Easy chase was caught 6/10 times. From the watch post to boarding the car at home took 16.20 s, leaving 18.55 s before the scout escaped. Night 1’s lamp held 28/40 times on Easy and 22/40 on Medium.
**Removed** — The scout’s flamer-triggered sprint and the Night 1-specific copy of the carried-step timer.

## For Claude to review

**Changed assertions** — In `test-night-2`, flame must turn and down the scout, clear the reach cue, and reach `scout-downed` in both playthroughs. An Easy chase loss may end carried with zero health and Dace still holding the embers. The browser scenario waits for `scoutBurned` and advances `scout-downed`.
**Codex decided** — One Ash Man intercepts the chase near the west opening. Review that placement and the carried-dawn outcomes, including a Wash victory already decided at knockout.

## For Claude to run

Play the scout and chase by hand and lose at least once on Medium. Run `node tools/run-browser-scenarios.mjs --scenarios story-night-2` on the laptop.
