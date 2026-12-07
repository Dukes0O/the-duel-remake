# HOME-SNEAKS, round 2

The lookout explains once per home why an unlit tower cannot use its crossbow at night. It uses the existing caption and no new sound.
Dropped food returns to its pots when the raid ends or is left, including knockout and a quit. F still puts collected food in the store. Food carried away stays lost.
Home record v24 gains an optional boolean, `towerDarkTold`. Missing means false. The version and verified backup upgrade stay as they are. Sack references stay in the outing.
New tests failed first for the missing line and lost food, including the App quit save. All five cases then passed with memory-only saves.
The browser scenario first stalled at 10 and 20 raid seconds during graphics preparation. It now waits for graphics readiness between chunks, with the same time limit and pose checks.
Checks cover this commit's code from base `088e3687d`: new suite, 199 older suites, four guards, build and `open-home-sneaks` passed. Browser runner: 24 checks passed. Board: 685 checks passed.
Changed assertions: none. Replay fingerprints and world signatures: unchanged. Removed: no feature or suite.

For Claude to run:
- Review the optional v24 flag and pot refund at save settlement independently before merging.
- Try an unlit tower through dusk into dark, then another raid after reload; the line should appear once.
- Fell a laden sneak, quit before F, reopen and inspect the pots; compare with a sneak who escaped.
- Remove this note at merge, then rerun placement. Placement rejects the required filename because no active HOME-SNEAKS-2 card exists. The board is untouched as requested.
