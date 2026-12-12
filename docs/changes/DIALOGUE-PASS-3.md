# DIALOGUE-PASS-3: the third whole-sentence pass, first round

Status: ready to merge, as the first round of the card. The card stays open for the sets whose files are not yet on
integration (below). Built by Claude (laptop session, the Lines line) on 11 December 2026, on `lane/DIALOGUE-PASS-3`,
from `origin/integration/wasteland` at `d05fb6302` (batch 63, which merged OPEN-T-ROAD-SECOND-DRIVE).

Kyle's standard of 19 November 2026: every line a player reads or hears is a full conversational sentence with a clear
job. No line was added or removed, no id changed, and nothing about a cost, a choice or where it leads changed. Every
story switch concerned is `dev` or already released as part of Home Ground, so the checks are those of rule 23.

## The road storylines were already at the standard

Long Haul (with Tally, Sump's rider and the radio calls), the Rolling Roadblock and the Ash Wagon were read line by
line: the spoken lines, the player's choices and thoughts, the marks and notes the player sees, and the places files that
carry their map text (`long-haul-places.js`, `rolling-roadblock-places.js`, `ash-wagon-places.js`). They read as whole
sentences already, because the road mends of `OPEN-T-ROAD` (`1c337fc9d`) and OPEN-T-ROAD-SECOND-DRIVE went through them.
The short strings the scan flags in these files are storyline titles, design notes and hidden notes, which no player reads.
One line used a figurative "quiet" for a road, which Kyle's writing rules rule out, so it was mended.

## Every changed line, for the look judge

- Rell, `src/story/threads/content/ash-wagon.js` and `docs/story/threads/ash-wagon.md`:
  old "Then you can start from the unloading yard and find the wagon's quiet road back. Keep your lamps below the ridge."
  new "Then you can start from the unloading yard and find the road the wagon takes back, where nobody watches. Keep your lamps below the ridge."
- Moss's note on the mission board's first row, `src/story/mission-board.js`:
  old "No race today. Have a look around, and bring yourself home in one piece."
  new "There is no race today, so have a look around and bring yourself home in one piece."
- The mission board's time label for the Iron Mule row, `src/story/mission-board.js`:
  old "Several sittings. Some repairs take two days."
  new "Several sittings, and some repairs take two days."

## Changed assertions (rule 18)

None. No suite or page held any of these three lines word for word.

## Checks

On `5bed71ba0`, which has current integration (`d05fb6302`) as its base: the four guards (`core`, `test-replays`,
`test-combat-replays`, `test-world-composition`) and every suite that names a changed file or the road storylines
(`test-mission-board`, `test-open-ash-wagon`, `test-open-long-haul`, `test-open-rolling-roadblock`, `test-thread-shape`,
`test-talk-reads-whole`, `test-open-shared`, `test-story-chapters`, `test-story-talk-input`, `test-screen-places`,
`test-feature-flags`, `test-preview-launcher`): 16 suites passed, 0 failed, 0 not run, in 234 seconds. `npm run build`
passed. No browser scene was played.

## Not reached: files not yet on integration

Each waits for the card that holds its files to merge. Their cards are in review or building as of 11 December 2026.

- Show Night and the Bowl (`src/bowl/bowl-lines.js`): the SHOW-NIGHT-CHALLENGE cards are in review.
- The arcade cabinets' text: the RAIDER-RUN, ARCADE-GAMES-LOOK and ARCADE-* cards are in review.
- The radio's trade talk: RADIO-WANTS is in review.
- The Far Side (`src/world/far-side/far-lines.js`) and the shared screen text in `src/world/world-hud.js`: FAR-REGION is
  still building, and DAY-4-SCREENS (merged) is not the only card in that file.

Still outside the card: the helicopter's radio (waits for Kyle and Gratian), lines in the released game (the race
courses' pace notes, the Water Road's notes, the Everburn's lines and chase calls, Rook's "Salt riders" call), and
recorded lines.
