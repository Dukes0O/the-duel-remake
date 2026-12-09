# RELEASE-COVER-RULE-19

Status: ready to merge

## What changed

`tools/build-status.mjs` now answers "Release cover from nights" by rule 19, as far as the night records go (the
design is on the card):

- The nights counted start at the newest full night, whatever its result.
- A failure holds only until a later night of that chain ran the same thing and it passed. A browser scene left for
  time holds until a night runs it. A night that did not compare with the one before it is a plain no.
- A new line under the answer names what is left: the open failures, the scenes not run, and the lane command for
  changes since the last night. The page says it cannot see a lane run or what is behind a switch, and it never answers
  yes for what it cannot see.

Removed: the old rule that asked for a passed full night and a passed record for every night after it.

`tools/test-build-status.mjs` gains one block of cases. Two older check messages are reworded to match what they
check; their conditions are unchanged.

## Checks, on commit d88b379d5

- Four guards: `core`, `test-replays` (306 checks), `test-combat-replays` (12), `test-world-composition` (65): passed.
- The card's suite, `test-build-status`: passed.
- Older suites that name what changed: `test-full-check`, `test-test-runner`, `test-integrate-lane`: passed.
- All eight in one run: 8 passed, 0 failed. `npm run build`: passed.

Since the branch was cut, `integration/wasteland` has changed only board and plan pages, so this pass still counts.

Built once from the integration folder's records, read only: the page answers "no; the night of 2026-12-08 failed, so
it is not cured" and names the frame check, eight suites and scenes still open, 48 scenes not run and the lane run
since 2b40a9273. The four arena and Titan suites and four scenes that a later night ran and passed are gone from the
list.

## What is left

Nothing for this card. The status page changes on the next `node tools/build-status.mjs` after the merge.
