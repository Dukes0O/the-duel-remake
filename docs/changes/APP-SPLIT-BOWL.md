# APP-SPLIT-BOWL

Show Night, Turn Show, school and discovery retries moved to the controller. `src/app.js` went from 3,763 to 3,560 lines.
11 focused Bowl suites passed on `0c3a642c7`. Five Bowl integration and save suites passed after the save move on `ab33d9387`.
Cloud lane on `ab33d9387`: 26/28 passed, including the race and combat replay fingerprints. The Escape hook and world-signature guard were the two failures.
The Escape fix `f0df612c7` passed lifecycle and handoff rechecks and `npm run build`.
The world guard reported the same Pacific Canyon mismatch on `b70e14eff` and `ab33d9387`. All 32 scene signatures matched between commits in a read-only comparison.
130 exported page expressions across the four Bowl browser scenarios parsed.
**For Claude to run** Independent code review, `test-drive-through`, `test-world-composition`, and browser scenarios `bowl-night-pay`, `bowl-rex-fight`, `bowl-rivals`, `bowl-turns`.
The lane picker also selected laptop-only `test-course-kit`, `test-earned-cars-ui`, `test-medals` and `test-full-check`. `test-convoy-tanker-art` goes to the night.
Run the merged-result build. The shared `app.js` change calls for a full night.
**Changed assertions** None. No new sound event.
**Codex decided** `App._prepareBowlRace(car)` keeps the launch bookkeeping together. The host routes cue calls through the existing App hook and keeps durable writes in App.
**Bowl host** `duel`, `player`, `players`, `profile`, `audio`, `runId`, `cpuDifficulty`, `difficulty`, `_switches`, `returnToMenu`, `_saveProfile`, `readDurablePlayers`, `_refreshPlayer`, `_refreshPlayers`, `selectPlayer`, `visitWasteland`, `wastelandUnlocked`, `isYardHomeActive`, `_resetKeyboardInput`, `_showNightCue`, `_prepareBowlRace`.
**Removed** The 23 Bowl method bodies and five state fields from App, plus the six save helpers and two pending maps in the second extraction.
