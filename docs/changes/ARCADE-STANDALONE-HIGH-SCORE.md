# ARCADE-STANDALONE-HIGH-SCORE: a game page alone in a tab keeps its best go as the high score

Status: ready to merge. A small round of its own, at the Director's request, so Codex's Raider Run line
(RAIDER-RUN-POWER-UPS, then RAIDER-RUN-LOADOUT, then RAIDER-RUN-TWO-PLAYER) starts on top of it. It has no card on the
board; the Director can add one or take this note as the record.

Built by Claude (cloud), 10 December 2026, on `cloud/ARCADE-STANDALONE-HIGH-SCORE`, from `origin/integration/wasteland`
492800054.

## What was wrong

The play-test owed note (`docs/changes/PLAY-TEST-OWED.md` on `lane/PLAY-TEST-OWED`) found Raider Run's high score
reading 0 on a fresh go after goes of 1200 and 900, in the page opened alone in a tab. That is how every game page
behaved: alone in a tab, the address carries no `high`, so `readAddress` gives 0, and nothing raised it when a go ended
and the page played another (`link.again()`). In the cabinet it was never wrong, because the cabinet opens a fresh page
for each go with the board's top score in the address.

## The fix

In the kit, not in any game: `startGamePage` (`arcade/kit/page.js`) wraps `link.over`, so a go's final score (and a
second player's, in a two-player game) raises `page.address.high` once, when the go ends. Every game reads its high
score from `page.address.high` (Raider Run, Junk Giant and Hold the Wall all do), so all three keep their best go in a
tab with no change to their own files. No Raider Run file is touched. In the cabinet the raise is harmless: the go's
score is already on the board, and the page is closed after `over`. `docs/ARCADE.md` says so in the address paragraph.

## Checks

`test-arcade-cabinet` 387 (two new: alone in a tab a page plays another go, and its high score runs 0, 1200, 1200, 1500
over goes of 1200, 900 and a two-player go of 300 and 1500); `test-arcade-games` 604 for three games,
`test-arcade-raider-run` 190, `test-arcade-junk-giant` 174, `test-arcade-hold-the-wall` 125; the four guards (`core`
804, `test-replays` 306, `test-combat-replays` 12, `test-world-composition` 65); `test-repo-hygiene` and `npm run build`.
No save, pay or money is touched.

## Left

A hand check on the laptop: open `arcade/games/raider-run/index.html` alone in a tab, play two goes, and see the second
go's high score show the first go's score. That goes with the next Raider Run play-test, not before this merges.
