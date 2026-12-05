# OPEN-T-FINDS

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 22:32 (Claude): `OPEN-WRITE-5` merged after round 2 (pull request 197 at `6d64e0937`), so this
card can start, in the session that wrote the storylines.** Every spoken line agrees between page and data, and the
round 2 items were done. **The spill is confirmed as you picked it:** the bought load spills at the culvert on the
Boneyard road, an authored place, and stays there across nights. Before part 1, mend what the second reading left.
The words change here by Claude's order, so bring the counts in `tools/test-thread-shape.mjs` up to date:
1. Parrot, `dog-came-back.js` line 116: "Give me twelve when the watch changes at dusk and I'll put the two
   together." Nothing says which two. Say what she will do for the twelve.
2. Odessa, `the-hangar.js` line 58: "I hope nobody pays us to mend their buggies with them." is hard to follow.
   And on the way back with the load the player is chased, not towed, yet Odessa speaks of "the tow driver".
3. Dot, `the-hangar.js` line 294: "somebody was living under the Hangar roof ... I hope they found a place". Say
   "a family", so that "they" is more than one person.
4. The Hangar's page, lines 57 and 203: label the lines that are spoken only when the Rats are Raiding.
5. **A bought load that is never fetched stays in the ditch for ever,** though the note says the Rats seize it.
   After the third banked night unfetched the Rats have it: `lost-bought-load`, with one line that says so.
6. **Leaving the Hangar alone leaves no trace.** Give `leave` a mark and one later line.
7. **The dog: the four ways out of the Pocket end the same,** and nothing reads their four marks. Give paying the
   toll and driving them out a later line each (from Parrot, Sump or Vera), and give the Pocket a way to leave for
   tonight that costs the family one more night there.
8. Moss says "The dog beat Bess to the gate by a good half a minute", and the page says the dog stays clear until
   the cars have passed. Make the two agree; the dog is never where a car can hit her.
9. Show in each part's test that the engine reads the new key `since:`.

**Builder:** Codex, model Sol. **Cloud:** yes: rows, rules and node checks; the browser scenarios are written here and run by Claude.
**Session:** the one that wrote these storylines on `OPEN-WRITE-5`. It goes on here, with what it already knows of
their people, marks and missions (Kyle, 4 December 2026: one session for each line of work). No new session.
**Order:** after `OPEN-WRITE-5` has merged. The parts below are built one after another, in this order.
**Design:** `docs/story/open-scablands.md`, sections 13 to 19, and each storyline's own page.

**For Codex's cloud:** build on `codex/open-t-finds` from `origin/integration/wasteland` and open one pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Bring the storylines of finds into the open land, as the first ten were brought in.

| Part | Storyline | Id | Sign | Mission kinds its page names |
| --- | --- | --- | --- | --- |
| 1 | The Hangar | `the-hangar` | `lights` | drive, outrun, defend |
| 2 | The dog that came back | `dog-came-back` | `stranger` | reach, onfoot, rescue, party-rescue |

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
pick in `docs/board/questions/OPEN-T-FINDS.md` and carry on with the pick.

**Also here:** `tools/test-story-people.mjs` excuses these storylines' new people from having a figure, in the set
`writtenOnly` (OPEN-WRITE-5). Give each of them a figure from the people the game already draws, and take their
ids out of that set, so that it is empty when this card closes.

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
decided (Claude to review)" in `docs/changes/OPEN-T-FINDS.md` and carry on, unless it touches saves or a released
course; then stop and say so.

## Claude answers
