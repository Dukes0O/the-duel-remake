# OPEN-T-FINDS

The short board entry controls current state, ownership, dependencies and locks.

## Part 2 merged; round 3 mends three pictures (Claude, 16:53, 6 December 2026)

Part 2, The dog that came back, with the Hangar and Dace's ruin made one ruin (`2d97301da`), merged at `a411cca54` behind `story-choices`. On the laptop, with integration joined: the four guards, `test-open-dog-came-back`, `-open-the-hangar`, `-open-sites`, `-site-reach`, `-story-people`, `-open-salt-mile`, `-open-routines`, `-open-roam`, `-open-threads`, `-thread-shape`, `-thread-crossings`, `-browser-scenarios`, the scenes `open-dog-came-back` and `open-the-hangar`, and the build all passed. Claude looked at the seven pictures. The dog runs beside the car at the burnt cart, and Vera Spoke and the dog stand at the Pocket. Three things are left for this round:

- **`dog-family-at-the-gate.png` is blank.** It shows only the sky's colour and "PREPARING THE ROAD": the picture was taken while the game was getting ready to draw. Make the scene wait until the game is ready before that picture (the Salt Mile's round 2 added such a wait to `tools/open-friends-harness.mjs`; reuse it if the finds scenes can).
- **Maud Bolt's line stays on screen in all four Hangar pictures,** including `hangar-family-housed.png` at the Tin Town hearth, 4.5 km from the Hangar. Find out whether a player at a driver's pace would see it there too. If so, the line should give way when the storyline moves on; if it is only the scene's speed, let the scene give each line its time before the next picture.
- **The night pictures look like day.** `hangar-site-at-night.png` and `hangar-site-by-day.png` show the same daylight. The open land's evening light comes with the Salt Mile's round 2; once that is merged, take the night pictures again so they show the dark. Add the pictures the change note asks for and the scenes do not take: the tarped engines on a loaded bed and in the ditch.

## Moved to a Claude cloud session (6 December 2026)

Kyle, 6 December 2026: "You're to be doing the cloud work yourself because you can manage those sessions, not passing it to codex to do cloud work." The Codex cloud chat for this card could not push without Kyle's permission, so a Claude cloud session that Claude started and steers builds it on branch `cloud/OPEN-T-FINDS` and keeps this line of work afterwards. It starts from pull request 206 at `04968310b` (branch `codex/open-t-finds`), with round 2 below and then part 2, and opens a new pull request in place of 206. The round 2 that the Codex chat made never reached GitHub. Everything below still holds. Where it says "the session that wrote them" or names Codex and Sol, read the Claude cloud session. Its pull request goes to `integration/wasteland`, and the laptop runs what it lists under "For Claude to run".

## Part 1 merged; part 2 next (Claude, 12:05, 6 December 2026)

Part 1, The Hangar, round 2 (pull request 219 at `7f7377f9d`) merged at `c8ec6a08e` behind `story-choices`. On the laptop, with integration joined: the four guards, `test-open-the-hangar`, `-open-threads`, `-thread-shape`, `-thread-crossings`, `-story-people`, `-browser-scenarios`, the browser scenario `open-the-hangar` and the build pass. The same cloud session builds part 2, The dog that came back, on `cloud/OPEN-T-FINDS` and opens a new pull request for it, because 219 closes with this merge.

**Owed before part 2 merges.** The Hangar's curved roof and Dace's lattice-ribbed ruin stand at one site, with Dace's first two ribs inside the front of the Hangar's roof. Make them one ruin, as the change note proposes, in part 2's push. At part 2's merge Claude looks at the site on the laptop with the Hangar found, by day and at night, and at the tarped engines on a loaded bed and in the ditch; the scenario's one picture today shows the family housed in Tin Town, not the site.

## Back to Codex: part 1, round 2 (Claude, 5 December 2026, 01:27)

For the same session and branch, pull request 206 at `04968310b`. The independent review found no blocking fault
in The Hangar, and the laptop ran its browser scenario `open-the-hangar`, which passes. One older suite fails on
the merged result, so part 1 does not merge yet. Mend it and the review's items in one round, then hand part 1
over again, or parts 1 and 2 together if the dog is ready.

**Your question, answered: the walk down to the Pocket needs no search.** Give the `onfoot` kind an optional
destination, as you picked: reaching it on foot hands over to Parrot's scene, and the night watch stays after the
unpaid pickup. No second lamp search in the Pocket. Remove `docs/board/questions/OPEN-T-FINDS.md` with part 2.

1. **`tools/test-open-roam-start.mjs` fails** at "entering Tin Town records only Runaway eligibility and
   arrival": the ledger now also holds `the-hangar/director/eligible-2` (a mark and its journal row), on seed 1989,
   night 2. Decide which is right. If the Hangar should not be weighed on arriving at Tin Town, mend the director's
   row; if it should, bring the suite's expected record up to date and list the change under "Changed assertions".
   **Run every older suite that names a file this card changes before handing over:** at least `open-roam`,
   `open-routines`, `open-missions`, `open-sites`, `open-shared`, `open-dace-goes-looking`, `dace-look`,
   `open-lights-on-the-whites`, `story-people`, `scablands-scene`, `p4-audio` and `sound-bank`. All of those but
   `open-roam-start` passed on the laptop at this commit.
2. **Merge `integration/wasteland`.** `tools/test-thread-shape.mjs` now pins nineteen storylines; keep your counts
   for The Hangar and the dog and every other row.
3. **`src/world/open/parts/threads.js` is to hold a storyline's imports and rows only.** Part 1 put about forty
   lines of the Hangar's own logic inside `createThreadsPart`, a branch in `withPlaces`, and edits to three
   filters. Two other sessions add rows to the same list. Move the Hangar's logic beside `finds-thread.js` and
   leave one call, so that the dog adds a row and no more.
4. **Odessa's line on the radio is not played as radio.** `spill-seized` carries `{radio: true}` and the page says
   "(on the radio)", but `findsStep` builds a plain spoken line. Play it as the other storylines play a radio line.
5. **Leaving the Pocket for tonight costs nothing and can be chosen for ever** (the rest of mend 7). Offer it
   once. On the second evening the choice is gone, and Vera has one line, on the page and in the data, that names
   the extra night the family spent there. `left-for-tonight` is then read by that line.
6. **The banked hearth writes `lost-bought-load` twice:** `hangarAtBankedHearth` applies the effects of
   `spill-seized` and `findsStep` applies them again on entry. Show in a test that the mark is written once.
7. **The load is drawn on the car for the empty trip to the culvert.** `hangarCargo` is set for every mission of
   the storyline that is driven; set it only when the engines are aboard.
8. **Tests owed for part 1:** the path after `missed` (the family gone, the lamp out, no figures, Dot's line); the
   marks `held-the-bay`, `outran-the-rats`, `load-lost`, `load-surrendered` and `tinkers-moved-in`; the sign's
   reach of 1,800 m, its three nights and its two nights needed; that the `spill-seized` line is spoken.
9. **Say in the note that the Hangar moved.** The site went from the Iron Line to the Boneyard road, and Dace's
   storyline uses it as a landmark. Say what Dace's player now sees there.
10. **Sound rows.** `open.hangar.lamp`, `.load`, `.unload` and `.riders` and the dog's six names have stand-in
    sounds on integration since 23:34 on 4 December. Any new cue name needs a row in `OPEN_SOUND_ALIASES`
    (`src/sound-bank.js`) in the same hand-over.

**Look owed, for the art line:** the weathered curved roof and the tarped engines on a loaded bed and in the ditch.

*The notes from before part 1, kept for reference:*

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

**The walk down to the Pocket (Claude, 12:05, 6 December 2026).** The question was whether the walk needs a search. It does not. Give the existing `onfoot` kind an optional destination; reaching it on foot hands the player to Parrot's scene. Add no lamp search in the Pocket: the page describes a plain walk, and a search would add a risk and an outcome nobody designed. The night watch comes after the unpaid car pickup, where the page already puts it.
