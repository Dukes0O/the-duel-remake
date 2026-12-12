Status: ready to merge

- Design: first commit `37fff0203`; remaining choices are in `docs/board/questions/DAY-3-UNFAIR-LOSSES.md`.
- Built: Day 3 rider cars and wrecks above the player's roof or boot are pushed sideways onto solid ground. Their attacks and health remain. Creeping below 8 km/h with throttle for six seconds offers the existing R recovery; armour stays unchanged.
- Built: Moss warns once per road when a leaking tank meets a ready or firing flamer. The warning is urgent; a simultaneous first burst cannot flash the tank until the next tick. Later flashes retain their existing damage. Moss explains plugging once per road.
- Scope: existing `story-day-3` development switch; no save, money, pay or storage function changed. The two new latches last only for the current road. Existing leak, flash, plug and recovery sound cues remain.
- Checks: all four Day 3 suites, the new headless checks, four guards and `npm run build` passed on the implementation in this commit, based on integration `aea02ecc5`. No runtime code changed during the lane run.
- Lane results: 107 suite selections covered. There were 104 direct suite passes. The two audio suites passed using the installed Python decoder through `FFMPEG_PATH`; `test-full-check` passed 87/88 in the sandbox, then its blocked PowerShell fixture passed alone outside it with temporary files confined to this lane. No assertions were skipped or loosened.
- The runner's usual night-only suites remain for the night check. The build passed with import/chunk-size warnings.
- Assertions changed: none. New checks prove roof/boot clearance within two seconds, wreck retention, creeping recovery with armour kept, early/urgent warnings including simultaneous firing and cooldown, retained flash damage, and one repair explanation per road. No fingerprints changed.
- New player line: "Moss: The tank is leaking, so keep the flamer away from Bess. Ram the riders instead, or draw them away before you burn them."
- New player line: "Moss: I need to stop for a minute to plug the holes in her tank. Keep the riders off us while I work."
- Removed: Day 3's use of "She needs a minute. Hold on." and its distance-only stuck detection. Other gas jobs retain their dialogue and rules.
- Claude after merge: run `story-day-3` and `look-girder-men`, capture the look, and hand-play Day 3 on Easy and Medium. Browser checks cannot run in this sandbox. Independent code review remains at the merge.
