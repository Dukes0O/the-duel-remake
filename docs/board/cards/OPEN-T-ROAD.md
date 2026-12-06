# OPEN-T-ROAD

The short board entry controls current state, ownership, dependencies and locks.

## Moved to Claude, in a laptop lane (6 December 2026)

Kyle, 6 December 2026: "You're to be doing the cloud work yourself because you can manage those sessions, not passing it to codex to do cloud work." The Codex cloud chat for this card could not push without Kyle's permission. A Claude cloud session could not be started while Kyle was on Remote Control. Kyle, 6 December 2026, when the app refused to start a cloud session while he was on Remote Control: "Just open a lane now and keep going." So one Claude session in a laptop lane builds the three Open Scablands cards in turn (OPEN-T-FINDS, then OPEN-T-SALT-MILE, then OPEN-T-ROAD), each on its own branch and pull request; this card's branch is `c/open-t-road`, from `integration/wasteland`. Everything below still holds. Where it says "the session that wrote them" or names Codex and Sol, read the Claude session.

**Sound rows (23:32, 4 December 2026).** Every cue name a storyline or a mission declares needs a row in
`OPEN_SOUND_ALIASES` (`src/sound-bank.js`) in the same hand-over, and `p4-audio` and `sound-bank` are among this
line's checks. Three merges of 4 December left 32 names without a row and `test-p4-audio` failed on integration
until Claude gave each a stand-in sound. The stand-ins for the haul, the roadblock and the wagon are yours to better.

**4 December 2026, 22:32 (Claude): `OPEN-WRITE-4` merged after round 2 (pull request 198 at `fe3aad67f`), so this
card can start, in the session that wrote the three storylines.** Every spoken line agrees between page and data,
and the round 2 items were done. Before part 1, mend what the second reading left. The words change here by
Claude's order, so bring the counts in `tools/test-thread-shape.mjs` up to date and say so in the change note:
1. `docs/story/threads/ash-wagon.md` line 149: "The player can come home with their car by the ordinary recovery."
   One player is not "their". Write it as what happens.
2. Scene text still written as an order to the builder: `long-haul.md` lines 118, 134, 183, 193 and 201;
   `rolling-roadblock.md` lines 57 and 121; `ash-wagon.md` line 169; and the hidden cell "Pick them up after the
   run." (`rolling-roadblock.md` line 66 and its data). Write each as what the player sees and does, and move what
   only the builder needs to part 9.
3. `ash-wagon.md` line 159 has Wim counting what is missing: she is six and says what she sees. Line 236 counts
   the hearth stock in embers: the tenth is firewood and lamp fat.
4. **The rolling roadblock: a try that failed costs the same as not trying.** Leaving the road, losing the gap and
   being caught on the burn all end at `road-shut-at-dusk`. Give a failed try its own mark and one later line that
   a player who walked away never hears.
5. **The ash wagon: two choices end the same.** Going home and losing the defence both write `answer-lost` and
   `double-tenth`, though the hidden text says Rell remembers who left her. Give going home its own mark and a
   later line from Rell. The back road learned (`learned`) writes `tenth-left` like the three failures: give it its
   own mark, since the player has gained something.
6. Rell says "They're due tomorrow at dusk", and the storyline can start on any night from 13. Let it start only
   on the night before a collection (Night 13, 23, 33 and so on), so that the line is always true.
7. Show in a test that the wait `{nights: 1, since: 'answer'}` works when the `answer` beat was never entered.

**Builder:** Codex, model Sol. **Cloud:** yes: rows, rules and node checks; the browser scenarios are written here and run by Claude.
**Session:** the one that wrote these storylines on `OPEN-WRITE-4`. It goes on here, with what it already knows of
their people, marks and missions (Kyle, 4 December 2026: one session for each line of work). No new session.
**Order:** after `OPEN-WRITE-4` has merged. The parts below are built one after another, in this order.
**Design:** `docs/story/open-scablands.md`, sections 13 to 19, and each storyline's own page.

**For Codex's cloud:** build on `codex/open-t-road` from `origin/integration/wasteland` and open one pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Bring the storylines of the road into the open land, as the first ten were brought in.

| Part | Storyline | Id | Sign | Mission kinds its page names |
| --- | --- | --- | --- | --- |
| 1 | The long haul | `long-haul` | `notice` | escort, defend, rider-fight |
| 2 | The rolling roadblock | `rolling-roadblock` | `wreckage` | lookout, squeeze, outrun |
| 3 | The ash wagon | `ash-wagon` | `tracks` | rider-fight, squeeze, defend, lookout, reach |

**How the parts are handed over.** When a part passes its checks, push, write its paragraph in the change note,
and set the card to review naming the part. Then start the next part on the same branch without waiting. Claude
merges each part as it passes, and writes anything to mend at the top of this card for this same session. After
a part has merged, merge `origin/integration/wasteland` into the branch before the next hand-over.

## What is there already

- Each storyline is written in full in `src/story/threads/content/<id>.js`, and every line a player reads is
  exactly as its page has it: `docs/story/threads/<id>.md`. Nothing loads them yet.
- Ten storylines are in the land already. Read how one of them was brought in before starting:
  `src/world/open/content/mall-road-toll-places.js`, `tools/test-open-mall-road-toll.mjs` and
  `tools/scenarios/open-mall-road-toll.mjs`. A storyline's mission runs through `src/world/open/parts/missions.js`,
  and each kind of mission is a row in `src/world/open/content/mission-kinds.js`.

## What to build, for each part

1. **Load the storyline** in the threads part's list, behind `story-choices`, so that the director can begin it.
2. **Its sign,** through `src/story/threads/signs.js` and the open land's sign view.
3. **Its places, people and talk** as rows: places with `land.at` or `land.between`, people in the people tables,
   lines in the talk tables. Reuse figures and art the game already has. A place or a thing that needs a look of
   its own is built from those pieces for now and named under **Look owed** in the change note, with one sentence
   on what it should look like.
4. **Its missions,** of the kinds its page names. Every one of those kinds exists; build no new kind here. If a page
   asks for something no kind can do, write the question with your pick and carry on.
5. **No beat left without a way out:** `node tools/thread-crossings.mjs --check` reports nothing for the storyline.

Do not change a storyline's words. If a line or a beat cannot be played as written, write the question with your
pick in `docs/board/questions/OPEN-T-ROAD.md` and carry on with the pick.

## Files and locks

For each part, new: `src/world/open/content/<id>-places.js` (or rows in the existing tables),
`tools/test-open-<id>.mjs`, `tools/scenarios/open-<id>.mjs` with its row in `SCENARIO_AREAS`
(`tools/run-browser-scenarios.mjs`). Changed: `src/world/open/parts/threads.js`, and rows at the end of the sites,
people and talk tables. Two other lines add rows to the same files: keep everything of a storyline in its own
file under `content/`, add to `threads.js` only its imports and its rows, and add and never reorder. No lock.

## Checks, for each part

1. `tools/test-open-<id>.mjs`, with no graphics, each test seen failing first: the sign is seen where and when the
   page says; every beat can be reached; every mission ends in each outcome it names; ignoring the sign does what
   the page says; marks, words and favours are written as the page says; with `story-choices` off nothing of it
   loads.
2. `node tools/thread-crossings.mjs --check`, `tools/test-open-missions.mjs`, `tools/test-open-threads.mjs`,
   `tools/test-open-shared.mjs`, `tools/test-thread-shape.mjs` (the words are not changed), and every older suite
   that names a file the part changes.
3. Rule 23 (behind an off switch): the four guards once and `npm run build`.

**For Claude to run.** For each part, the browser scenario `open-<id>` (one scripted way through, which waits for
the buttons and the yard before it starts and starts the car clear of bridges and decks), and a hand play before
it is shown.

## Rules for every open Scablands card

Everything is behind `story-choices`, and nothing the released game does with that switch off may change. A rule
is a plain function that returns new data and reads no graphics. Every draw is a named draw from the save's seed.
Content is rows in tables. Every word a player reads is a whole plain sentence with no em dash. Checks use
memory-only saves. Stay inside the files named here; if another file is needed, write the choice under "Codex
decided (Claude to review)" in `docs/changes/OPEN-T-ROAD.md` and carry on, unless it touches saves or a released
course; then stop and say so.

## Claude answers
