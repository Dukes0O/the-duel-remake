# OPEN-T-SALT-MILE

The short board entry controls current state, ownership, dependencies and locks.

## Moved to Claude, in a laptop lane (6 December 2026)

Kyle, 6 December 2026: "You're to be doing the cloud work yourself because you can manage those sessions, not passing it to codex to do cloud work." The Codex cloud chat for this card could not push without Kyle's permission. A Claude cloud session could not be started while Kyle was on Remote Control. Kyle, 6 December 2026, when the app refused to start a cloud session while he was on Remote Control: "Just open a lane now and keep going." So one Claude session in a laptop lane builds the three Open Scablands cards in turn (OPEN-T-FINDS, then OPEN-T-SALT-MILE, then OPEN-T-ROAD), each on its own branch and pull request; this card's branch is `c/open-t-salt-mile`, from `integration/wasteland`. Everything below still holds. Where it says "the session that wrote them" or names Codex and Sol, read the Claude session.

**4 December 2026, 22:34 (Claude): `OPEN-MISSION-RACE` merged after round 2 (pull request 196 at `a1552d96d`), so
this card can start, in the session that built the race.** The independent review found the rule sound and the
arena's speed cap harmless to every other job. Before the Salt Mile's own work, mend these in
`src/world/open/content/race-mission.js`, each with a test seen failing first:
1. **The rival's draw is not a named draw.** `makeRng(world.open.landSeed)` gives every race in one land the same
   pace and the same mistake. Name the draw by the mission's id, as the other kinds do.
2. **The gap line.** It prints "1 lengths" and "0 lengths ahead.", and it is not a sentence ("Lug 3 lengths
   ahead."). Write "Lug is 3 lengths ahead.", "Lug is 1 length behind." and "You are level with Lug."
3. **A race that never ends.** A player who circles slowly in front of a rival that is holding still keeps both
   the 20 seconds and the 150 m from counting. End the race as `left` after 20 seconds with no gain along the
   route.
4. Two tests the review asked for: past the finish plane but outside the gate is a plain `lost`; and the 100-seed
   measure run once more with `closeLengths: 2`, with the shares of `lost-close` in the change note.
`open.race.count` and `open.race.go` are registered since 23:32 with stand-in sounds (a radio click and
a horn). This session may give the count and the start sounds of their own.

**Sound rows (23:32, 4 December 2026).** Every cue name a storyline or a mission declares needs a row in
`OPEN_SOUND_ALIASES` (`src/sound-bank.js`) in the same hand-over, and `p4-audio` and `sound-bank` are among this
line's checks. Three merges of 4 December left 32 names without a row and `test-p4-audio` failed on integration
until Claude gave each a stand-in sound.

**4 December 2026, 22:32 (Claude): `OPEN-WRITE-5` merged (pull request 197), with The Salt Mile written in full.**
Its race row sets `closeLengths: 2`: a close loss with Parrot's deal taken is `threw-it`, and otherwise a fair
loss. The second reading found nothing to mend in its lines.

**Builder:** Codex, model Sol. **Cloud:** yes: rows, rules and node checks; the browser scenario is written here and run by Claude.
**Session:** the one that built the race on `OPEN-MISSION-RACE`. It goes on here, since it knows the rule (Kyle,
4 December 2026: one session for each line of work). No new session.
**Order:** after `OPEN-WRITE-5`, which writes the page and the data file, and `OPEN-MISSION-RACE`, which builds the race.
**Design:** `docs/story/open-scablands.md`, sections 13 to 19, and the storyline's own page.

**For Codex's cloud:** build on `codex/open-t-salt-mile` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Bring The Salt Mile into the open land, as the first ten storylines were brought in.

## What is there already

- The storyline is written in full in `src/story/threads/content/salt-mile.js`, and every line a player reads is
  exactly as its page has it: `docs/story/threads/salt-mile.md`. Nothing loads it yet.
- Ten storylines are in the land already. Read how one of them was brought in before starting:
  `src/world/open/content/mall-road-toll-places.js`, `tools/test-open-mall-road-toll.mjs` and
  `tools/scenarios/open-mall-road-toll.mjs`. A storyline's mission runs through `src/world/open/parts/missions.js`,
  and each kind of mission is a row in `src/world/open/content/mission-kinds.js`.

## What to build

1. **Load the storyline** in the threads part's list, behind `story-choices`, so that the director can begin it.
2. **Its sign** (`words`), through `src/story/threads/signs.js` and the open land's sign view.
3. **Its places, people and talk** as rows: places with `land.at` or `land.between`, people in the people tables,
   lines in the talk tables. Reuse figures and art the game already has. A place or a thing that needs a look of
   its own is built from those pieces for now and named under **Look owed** in the change note, with one sentence
   on what it should look like.
4. **Its missions**, of the kinds the page names (race). Every one of those kinds exists once `OPEN-MISSION-RACE` has merged; build no new kind here. If the page asks for
   something no kind can do, write the question with your pick and carry on.
5. **No beat left without a way out:** `node tools/thread-crossings.mjs --check` reports nothing for this storyline.

Do not change the storyline's words. If a line or a beat cannot be played as written, write the question with
your pick in `docs/board/questions/OPEN-T-SALT-MILE.md` and carry on with the pick.

## Files and locks

New: `src/world/open/content/salt-mile-places.js` (or rows in the existing tables), `tools/test-open-salt-mile.mjs`,
`tools/scenarios/open-salt-mile.mjs` with its row in `SCENARIO_AREAS` (`tools/run-browser-scenarios.mjs`). Changed:
`src/world/open/parts/threads.js`, and rows at the end of the sites, people and talk tables. Eight other
storyline cards change the same files tonight: keep everything of this storyline in its own file under
`content/`, add to `threads.js` only its imports and its rows, add and never reorder, and merge
`origin/integration/wasteland` before the last run of the checks. No lock.

## Checks

1. `tools/test-open-salt-mile.mjs`, with no graphics, each test seen failing first: the sign is seen where and when
   the page says; every beat can be reached; every mission ends in each outcome it names; ignoring the sign does
   what the page says; marks, words and favours are written as the page says; with `story-choices` off nothing of
   it loads.
2. `node tools/thread-crossings.mjs --check`, `tools/test-open-missions.mjs`, `tools/test-open-threads.mjs`,
   `tools/test-open-shared.mjs`, `tools/test-thread-shape.mjs` (the words are not changed), and every older suite
   that names a file this card changes.
3. Rule 23 (behind an off switch): the four guards once and `npm run build`.

**For Claude to run.** The browser scenario `open-salt-mile` (one scripted way through, which waits for the buttons
and the yard before it starts and starts the car clear of bridges and decks), and a hand play before it is shown.

## Rules for every open Scablands card

Everything is behind `story-choices`, and nothing the released game does with that switch off may change. A rule
is a plain function that returns new data and reads no graphics. Every draw is a named draw from the save's seed.
Content is rows in tables. Every word a player reads is a whole plain sentence with no em dash. Checks use
memory-only saves. Stay inside the files named here; if another file is needed, write the choice under "Codex
decided (Claude to review)" in `docs/changes/OPEN-T-SALT-MILE.md` and carry on, unless it touches saves or a released
course; then stop and say so.

## Claude answers
