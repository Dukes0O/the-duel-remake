# BOWL-INSANE-MODE

Status: ready to merge

Round 3 of Show Night starts here: one switch, INSANE MODE, on the Show Night screen, and the one question every later
round 3 part asks. Branch `lane/BOWL-INSANE-MODE`.

## What changed

- A new dev switch, `bowl-insane`. With it off, Show Night shows no new button and plays as before.
- INSANE MODE on the Show Night screen, beside the list of nights, off until the player turns it on, remembered for each
  player in `profile.bowl`. A save without the field reads as off.
- `insaneNight(state)` in `src/bowl/bowl-insane.js`. A night, a Turn Show go and Trick School carry the choice in
  `state.bowlNight.insane`, so a race replays from its seed and inputs. A Turn Show takes the choice of the player who
  sets it up, and its setup screen says so.
- Records stay apart: insane best scores go into `bowl.insaneScores` and never into `bowl.bestScores`. Nights won,
  trophies and purses are the same in both.
- The shared Show Night board ranks insane scores in a second list headed INSANE MODE, with an orange bolt. A board
  with no insane score is written as before.

## Checks

- The four guards (`core`, `test-replays`, `test-combat-replays`, `test-world-composition`): passed.
- The lane tier for this branch against `origin/integration/wasteland`: 109 suites, 109 passed, 0 failed.
- Every `test-bowl-` suite, the two screen suites, and the save suites (`test-show-board`, `test-feature-flags`,
  `test-preview-launcher`, `test-course-kit`, `test-review-evidence`, `test-repo-hygiene`, `test-career-`): 37 suites,
  37 passed, 0 failed.
- `npm run build`: built.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

One assertion in `tools/test-feature-flags.mjs` changed, as a new switch requires: the count of switches went from 84 to
85 plus the courses, `bowl-insane` joined the list of dev switches, and the message names it. No check got weaker.
`tools/test-bowl-turns.mjs` gained the facts for the new line that announces an insane best score.

## Independent review (save and pay)

A reviewer that had not seen the builder's reasoning read the change. First verdict: **fail**, on two faults:

1. An apostrophe stopped `tools/test-feature-flags.mjs` from parsing.
2. The ON colour of the INSANE MODE button lost to the chosen-button style.

Both were fixed in `0a987b654`. The reviewer found no fault in how saves are read and written.

## For the release

- The shared board file stays version 1. Going back to an older game would drop the `insane` lists at that game's next
  write; the scores stay in each player's save and are sent again by the newer game.
- Restart the live server with the release: an older server that is still running refuses a message that holds only
  insane scores.

## Removed

Nothing.

## What is left

- Not played by hand. The switch stays off for players until Claude has driven every round 3 part and Kyle has tried it.
