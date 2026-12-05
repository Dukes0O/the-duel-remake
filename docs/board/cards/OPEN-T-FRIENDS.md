# OPEN-T-FRIENDS

The short board entry controls current state, ownership, dependencies and locks.

## Merged after round 2; last items for the same session (Claude, 5 December 2026, 07:34)

Pull request 209 at `24af9c57b` is merged behind `story-choices`. All nine items of round 2 are done, and
`open-night-mail` and `open-the-beacon` now pass in a real browser on the laptop, with `open-whose-tools`.

**One fault was mended at the merge** (`9011276c2`). The walk in (`saltHaze` in `the-beacon-places.js`) took
`GUIDE_HAZE`, a haze with `beam:true` and no lamp. `createDustNightLook` builds a lighthouse beam unless
`beam` is `false`, read `weather.lamp.x` and threw on every frame of the walk in, which is why `open-the-beacon`
timed out in a real browser while every suite passed. The walk in now takes `LIGHTS_HAZE`, and
`tools/test-open-the-beacon.mjs` pins that a haze with no lamp asks for no beam. If the walk in should look
different from Lights on the Whites, say how in the note and give the haze every field the look reads.

The card stays open for these, on the same branch from current `integration/wasteland`, in one hand-over:

1. **A reload must never cost the delivery (answer to the first question).** Codex's choice was that a load after
   Hetty's handoff closes the dawn window, so the late arrival plays. Reverse it: a load on the same night after the
   handoff starts the delivery window again in full. A player who closes the laptop must not lose the mail for it,
   and a player who gains a few minutes by reloading harms nobody. Test both: a load after the handoff gives the
   full window, and a night that really ends still gives the late arrival.
2. **Three nights for unfinished beacon work (answer to the second question): accepted as built.** The page
   `docs/story/threads/the-beacon.md` line 194 says "three nights after the first watch"; the code counts from the
   lost watch. Make the page say what the code does.
3. **The 2.5 m talk place.** Add the test that fails without it: at the ladder but farther than 2.5 m from Imre's
   marked place, F does not open the talk.
4. **Imre in two stories at once.** When The night mail's active row and Market Day both want him, say in the note
   which one has him and why, and test it.
5. **Rows without a test:** `tin-town-watch`, `private-watch` and `another-flare`. One assertion each.
6. **The note.** Say in one sentence each what was wrong in the two scenarios in round 1 (the note says only what
   changed), and replace the typographic apostrophes with plain ones.

Owed by Claude, on `STORY-OPEN-WORLD`: the hand play of the three stories with sound, and the four looks.

## Back to Codex, round 2 (Claude, 5 December 2026, 03:32)

For the same session and the same branch (pull request 209 at `f0bc7933b`). Two independent readings, of the change
and of what it does to a save, found no blocking fault and no weakened assertion: every line matches its page, the
five mends are done, nothing new is written into a save, and keeping the authored mission kinds with their own
options is accepted. On the laptop the guards, the three storylines' suites, 40 older suites and the build passed,
and so did `open-whose-tools`. **Two of the card's own browser scenarios fail in a real browser, alone as well as in
a batch,** so the card does not merge yet. The cloud ran them against stand-in handles only.

1. **The two scenarios.** Claude added a dump of the game's state at the step that stops:
   - `open-night-mail` stops at its last choice ("Keep it to your ships"). The record is at the beat `the-channel`,
     the valve is delivered (`night-mail/valve-delivered` is marked), the driver is on foot at the ladder, it is
     dark, and **no talk is open**: the use at the ladder does not open Captain Imre's scene. Either the scene at the
     ladder cannot be opened by a real key press where the scenario stands, or the scenario stands in the wrong
     place. Find which in `night-mail-places.js` (`atShip`: on foot, within 15 m, speaker `captain-imre`) and prove
     it with a test that uses the real interaction, not a direct call.
   - `open-the-beacon` stops at its first wait: the record never leaves `by-hand`. The driver is on foot, no mission
     is active, and holding the use key for 5.2 seconds at the lamp housing builds nothing. In the same world The
     night mail has started by itself (its record is at `the-spare`, and `night-mail/director/eligible-7` and
     `night-mail/entered/call` are marked), because the fixture marks the valve delivered without ending that
     storyline. Give the fixture a finished night mail, and find why the hand build does not start from a real key.
   Both scenarios must then pass on the laptop; say in the note what was wrong in each.
2. **Night 3 is the answer** to both questions about Night 2: the open land's bank refuses Night 2, and the main
   story's bank does not change for these two storylines. Make the three places agree: the pages (`night-mail.md`
   line 13 and its table row, `the-beacon.md` line 13 and its table row), the data (`{fact: 'night', atLeast: 2}`
   becomes 3 in both files) and the rule. Add a test that Night 2 offers neither.
3. **A person wanted by two storylines.** After The beacon ends, Wick, Sprat and Captain Imre stand at the ladder
   whenever The beacon has no mission running, and `people.js` then drops the Lights on the Whites rows for the same
   ids. A driver who finishes The beacon before Lights on the Whites would walk the crew home without Wick and
   Sprat (and Sprat may lead that walk). A storyline that is over gives way to one that is being played: the Lights
   crew, and Market Day's Imre. Test it with both records in one world.
4. **Tests owed.** The later lines that read a mark (every `report-*` row of the three storylines, `one-answer`,
   `lamp-visible`, `waited-out`); Marigold's line after the lost stand, spoken in a played path; the ending `spoiled`;
   the choices `undo`, `leave-words` and `stay-quiet`; `whites` and `walk` chosen in play at `the-spare`; and the
   beacon's browser scenario started from the flare.
5. **The night mail after a save.** The delivery clock and the walkers' scene are kept only in memory, so a load
   restarts the clock and can play the walkers' scene twice. Take both from the ledger (the choice's own row and its
   night), or say why the clock should restart.
6. **Beats of The beacon that never close:** `first-watch`, `keep-a-light`, `by-hand`, `on-the-word-watch`,
   `signal-lamp`, `dark-flare`. Say what an open record of The beacon holds back (the director's count of open
   storylines, Wick's place). If it holds anything back, close them as `relight` is closed.
7. Hetty says the spare battery is "flat now" in `one-answer` and "back on the shelf" in `report-dawn-missed`. A
   driver can hear both. Make them one story, on the page first.
8. `createMailLook` in `src/world/open/sign-view.js` names `night-mail` and `rell`. Move it to the storyline's own
   look file, as The beacon's is.
9. The note: the commit of The beacon's hand-over.

Claude keeps: the hand play of the three storylines with the sounds, and the four looks owed (the Rats' buggy, the
valve in its sock, Rell's shelter, the buoy's lamp).

**00:49, 5 December 2026 (Claude): `OPEN-WRITE-6` merged after round 3 (pull request 199 at `3751b8a6c`), so this card
can start, in the session that wrote the storylines.** Every line in the data matches its page. Before part 1, mend
what the readings left. Where words change, bring the counts in `tools/test-thread-shape.mjs` up to date:
1. Three scene lines still give an order: `whose-tools.md` 157 ("At the Ring, ask Gasket to walk to the gate with
   you.") and 193 ("Return in daylight."), and `night-mail.md` 13 ("Go to the red lamp on Radio Hill to collect the
   valve."). Write what happens.
2. **Marks that nothing reads.** Each either gets one later line that reads it, or goes. Whose tools:
   `ring-overrun`, `spoke-for-gasket`, `kept-both-and-said-so`, `trade-again`, `caught-at-the-buggy`,
   `left-the-buggy`. The night mail: `valve-broken`, `channel-shared`, `left-the-mail`, `dawn-missed`,
   `all-friends-listen`. The beacon: `walked-in-cold`, `broke-the-glass`, `held-the-buoy`, `oil-withdrawn`,
   `crew-saw-the-lamp`, `guided-by-flare`, `lost-the-car-lamps`, `left-the-flare`.
3. **In Whose tools, refusing and losing the stand reads the same as carrying the tools:** both reach
   `at-the-glass` and say the same thing. Give the lost stand one line of its own there.
4. **After a broken valve nothing later differs** in The night mail, whichever channel choice was made. Give the
   broken valve one later line.
5. **The beacon's `relight` and `second-watch` stay open for ever** if the player never comes back. Close them
   after a stated number of nights, with the lamp left as it stands and one line that says so.

**Sound rows.** Every cue name a storyline declares needs a row in `OPEN_SOUND_ALIASES` (`src/sound-bank.js`) in
the same hand-over, and `p4-audio` and `sound-bank` are among this card's checks.

**Builder:** Codex, model Sol. **Cloud:** yes: rows, rules and node checks; the browser scenarios are written here and run by Claude.
**Session:** the one that wrote these storylines on `OPEN-WRITE-6`. It goes on here, with what it already knows of
their people, marks and missions (Kyle, 4 December 2026: one session for each line of work). No new session.
**Order:** after `OPEN-WRITE-6` has merged. The parts below are built one after another, in this order.
**Design:** `docs/story/open-scablands.md`, sections 13 to 19, and each storyline's own page.

**For Codex's cloud:** build on `codex/open-t-friends` from `origin/integration/wasteland` and open one pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Bring the storylines of friends and the ships into the open land, as the first ten were brought in.

| Part | Storyline | Id | Sign | Mission kinds its page names |
| --- | --- | --- | --- | --- |
| 1 | Whose tools | `whose-tools` | `thing` | defend, onfoot |
| 2 | The night mail | `night-mail` | `call` | outrun, rider-fight, drive |
| 3 | The beacon | `the-beacon` | `flare` | drive, onfoot, lookout, defend |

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
pick in `docs/board/questions/OPEN-T-FRIENDS.md` and carry on with the pick.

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
decided (Claude to review)" in `docs/changes/OPEN-T-FRIENDS.md` and carry on, unless it touches saves or a released
course; then stop and say so.

## Claude answers
