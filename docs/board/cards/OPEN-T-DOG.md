# OPEN-T-DOG

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rows, rules and node checks; the browser scenario is written here and run by Claude.
**Order:** after `OPEN-WRITE-5`, which writes the page and the data file.
**Design:** `docs/story/open-scablands.md`, sections 13 to 19, and the storyline's own page.

**For Codex's cloud:** build on `codex/open-t-dog` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Bring The dog that came back into the open land, as the first ten storylines were brought in.

## What is there already

- The storyline is written in full in `src/story/threads/content/dog-came-back.js`, and every line a player reads is
  exactly as its page has it: `docs/story/threads/dog-came-back.md`. Nothing loads it yet.
- Ten storylines are in the land already. Read how one of them was brought in before starting:
  `src/world/open/content/mall-road-toll-places.js`, `tools/test-open-mall-road-toll.mjs` and
  `tools/scenarios/open-mall-road-toll.mjs`. A storyline's mission runs through `src/world/open/parts/missions.js`,
  and each kind of mission is a row in `src/world/open/content/mission-kinds.js`.

## What to build

1. **Load the storyline** in the threads part's list, behind `story-choices`, so that the director can begin it.
2. **Its sign** (`stranger`), through `src/story/threads/signs.js` and the open land's sign view.
3. **Its places, people and talk** as rows: places with `land.at` or `land.between`, people in the people tables,
   lines in the talk tables. Reuse figures and art the game already has. A place or a thing that needs a look of
   its own is built from those pieces for now and named under **Look owed** in the change note, with one sentence
   on what it should look like.
4. **Its missions**, of the kinds the page names (reach, onfoot, rescue, party-rescue). Every one of those kinds exists; build no new kind here. If the page asks for
   something no kind can do, write the question with your pick and carry on.
5. **No beat left without a way out:** `node tools/thread-crossings.mjs --check` reports nothing for this storyline.

Do not change the storyline's words. If a line or a beat cannot be played as written, write the question with
your pick in `docs/board/questions/OPEN-T-DOG.md` and carry on with the pick.

**Also here:** `tools/test-story-people.mjs` excuses this storyline's new people from having a figure, in the set
`writtenOnly` (OPEN-WRITE-5). Give each of them a figure from the people the game already draws, and take
their ids out of that set.

## Files and locks

New: `src/world/open/content/dog-came-back-places.js` (or rows in the existing tables), `tools/test-open-dog-came-back.mjs`,
`tools/scenarios/open-dog-came-back.mjs` with its row in `SCENARIO_AREAS` (`tools/run-browser-scenarios.mjs`). Changed:
`src/world/open/parts/threads.js`, and rows at the end of the sites, people and talk tables. Eight other
storyline cards change the same files tonight: keep everything of this storyline in its own file under
`content/`, add to `threads.js` only its imports and its rows, add and never reorder, and merge
`origin/integration/wasteland` before the last run of the checks. No lock.

## Checks

1. `tools/test-open-dog-came-back.mjs`, with no graphics, each test seen failing first: the sign is seen where and when
   the page says; every beat can be reached; every mission ends in each outcome it names; ignoring the sign does
   what the page says; marks, words and favours are written as the page says; with `story-choices` off nothing of
   it loads.
2. `node tools/thread-crossings.mjs --check`, `tools/test-open-missions.mjs`, `tools/test-open-threads.mjs`,
   `tools/test-open-shared.mjs`, `tools/test-thread-shape.mjs` (the words are not changed), and every older suite
   that names a file this card changes.
3. Rule 23 (behind an off switch): the four guards once and `npm run build`.

**For Claude to run.** The browser scenario `open-dog-came-back` (one scripted way through, which waits for the buttons
and the yard before it starts and starts the car clear of bridges and decks), and a hand play before it is shown.

## Rules for every open Scablands card

Everything is behind `story-choices`, and nothing the released game does with that switch off may change. A rule
is a plain function that returns new data and reads no graphics. Every draw is a named draw from the save's seed.
Content is rows in tables. Every word a player reads is a whole plain sentence with no em dash. Checks use
memory-only saves. Stay inside the files named here; if another file is needed, write the choice under "Codex
decided (Claude to review)" in `docs/changes/OPEN-T-DOG.md` and carry on, unless it touches saves or a released
course; then stop and say so.

## Claude answers
