# NIGHTS-GROUNDWORK

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 5 December 2026: "let's continue with story building. The ability to earn and buy weapons is a small component
of the game. we need the game nights built."

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: Night 2's browser scenario has to pass in a real browser.
**Session:** a new session, the first card of the line "Five Cold Nights, the days". The same session goes on to
`DAY-3-ROADS`, `DAY-3-MESA` and `DAY-4`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 17.

Nights 1 and 2 are named one by one in every place that starts, admits, settles or shows a chapter. Three more
chapters are coming, built by two sessions at once. This card makes a chapter one row in one table, so that Day 3,
Day 4 and Night 5 are each added by a row and their own files. It changes nothing a player can see or hear.

## What it builds

1. **One table of chapters,** `src/story/chapters.js`. A row holds: the chapter's id, the night of the ledger it
   belongs to, its switch, its title, the function that builds its job, its opening, where its first scene stands, how
   it is settled and played again, its note on the mission board, and its cards on the results screen.
2. **Nights 1 and 2 moved onto the table, with no change in play.** These places read the table and no longer name
   the two nights: `startNight1`, `startNight2`, `settleNight`, `chooseNight2Replay`, `night2Continue` and
   `restartNight2` in `src/story/story-controller.js`; the admission by job id in `src/app.js` (about line 2054); the
   two cases in `src/screen-router.js`; "Next up" and the Five Cold Nights panel in `src/screen-yard-home.js`;
   `MISSION_NOTES` in `src/story/mission-board.js`; the result cards in `src/screen-arena.js`; and the checks on the
   job's id in `src/arena/modes/world-job.js` (about lines 525 to 542).
3. **A rule for the chapters to come, written at the top of the table:** a new chapter adds no branch on its own id
   in `world-job.js`. What it needs from the running job goes in as a step kind in the `runners` of
   `src/world/jobs/job-engine.js`. The branches on `worldJob.night1` and `worldJob.night2` that exist today stay as
   they are. This card does not rewrite them.
4. **The chapter of a night.** One function answers, for a ledger and the switches, which chapter belongs to the
   ledger's night and whether it is finished. With it:
   - the yard's "Next up" and the map's marker name that chapter's first scene;
   - `bankOpenHearth` (`src/story/ledger-save.js`) does not bank a night whose chapter is on and not finished, and the
     evening talk at the hearth (`src/world/open/parts/routines.js`, about line 58) sends the player to the chapter
     with one line from Auntie Solder. Write that line in full, conversational prose;
   - with no chapter on for the night, the open land banks exactly as it does today.
5. **The people the later chapters keep a word for,** added to `src/story/people.js`: Miss Quill, Bo, Clinker's boy,
   Captain Imre, Old Smoke, and the line of families. Use the ids of `src/world/cast.js` where a person is already
   there. Do not edit `cast.js` in this card: the people's line holds it.

## Rules for this card

- **Nothing saved changes shape.** If moving a night onto the table would change one byte of what a night writes to a
  save, stop and say so in the change note. That would need the save checker and an independent review.
- No new switch and no new cue. The three chapters add their own switches, and `NIGHTS-RAID` adds the cues.
- Nights 1 and 2 play, sound, save and replay exactly as before. Their suites pass without an edit to any assertion.

## Checks

`test-night-1.mjs`, `test-night-2.mjs`, `test-night-2-polish`, `test-night-2-rest`, `test-night-2-scenario`,
`test-story-ledger`, `test-story-replay-pick`, `test-story-save`, `test-story-ui`, `test-mission-board`,
`test-open-state`, `test-world-job-mode`, `test-p4-audio`, the four guards and `npm run build`.
Never run `test-night-1-easy.mjs`, `test-everburn-easy.mjs` or `test-run-gas-medium.mjs` in this card's checks.

New, `tools/test-story-chapters.mjs`, seen failing first:
- the table holds Night 1 and Night 2, and each place listed in item 2 reads it (a search of those files finds no
  `story-night-1` or `story-night-2` named outside the table and the chapters' own files);
- a third row registered by the test alone gets a start, an admission, a button, a mission note and a settlement
  with no edit to any source file;
- on a night whose chapter is on and not finished the open land does not bank, and on any other night it banks as
  before.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

`story-night-2`, `look-night-1-lamp` and `look-night-2-fight` in a real browser.

## Removed when this card is done

Every place that names Night 1 and Night 2 one by one, listed in item 2.
