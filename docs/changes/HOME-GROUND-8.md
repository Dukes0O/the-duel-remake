# HOME-GROUND-8

- Added the news-board raid plan, eligible party, vehicle/tin choices, loud gate fight, Finch's night drain, cargo, two-bike chase and safe return; behind `home-ground`.
- Version 13 preserves versions 1–12 after the verified backup; keeps completed/quiet/loud wins, stolen eggs and the next two added-raider turns.
- Checks on `d02133926` plus the code patch in this commit: all 134 lane suites green after targeted PowerShell/FFmpeg sandbox reruns; four extra suites, combat balance and build passed. Home Ground: 2,269 checks.
- Fingerprints unchanged: 306 racing, 12 combat and 65 world-composition checks; no baseline regenerated. Extra suites: Blender output, feature flags, Wasteland beta and easter egg.
- Save reviewer: 27 historical fixtures + 1 forged, 1,145 checks, 36 damaged-data probes, 19 recovery checks; storage 3.76 MB / 4 MB. No remaining save/runtime blocker.
- Review fixes: loaded cargo needs its vehicle home, held cargo shares capacity, return clears flight/knock state, held crates retain drain height, and raid yard solids are installed.
- Easy controlled encounters: loud 56/100 (Rook/Wren), night 76/100 (Finch); seeds 1–100, land 42, terrain/yard solids, no food/player shots, 100 armour. Recipe: `test-home-ground.mjs`.
- Sample limits: supplied positions, compressed 20-second return, no player collision. These are rule results, not measured player win rates; Claude's hand drive and fairness verdict remain due.
- Cues named: `home.raidout.plan`, `.go`, `.seen`, `.crate`, `.chase`, `.home`; firing uses `home.crossbow`. Sound registration remains OPEN-SOUND's.
- Changed assertions: none; added behaviour, migration, return and controlled-balance checks. Existing rescue/Nest scenarios retain their jobs; searched `tools/` for their IDs and the backup path.
- Browser/frame: Claude's hand drive due; no frame check for this hidden feature. Durable details moved to `docs/HOME_GROUND.md` section 16.
- Left to the night by the runner: convoy-tanker-art, everburn-easy, field-battle, first-person-polish and old-smoke. No failed check remains.
- **Removed:** nothing; this adds the outgoing raid and retains the existing home raid, rescue party and their checks.
