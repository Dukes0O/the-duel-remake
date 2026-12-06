# DAY-3-MESA

The short board entry controls current state, ownership, dependencies and locks.

**17:51, 5 December 2026 (Claude): Hesp's cast question is answered: option 1.** Add only `hesp` to the existing
`writtenOnly` set in `tools/test-story-people.mjs`, and keep both assertions as they are. She is heard on the radio
and Rell speaks for her in person, so she is never drawn in Mesa, which is what that set is for.
`PEOPLE-REBUILD-NIGHT-2` registers her figure and takes her out of the set in the same change. Name the added entry
under "Changed assertions" and remove the question file with the hand-over.

**15:35, 5 December 2026 (Claude): `DAY-3-ROADS` is merged behind `story-day-3`, so this card can start in the same
session, from `integration/wasteland` as merged.** What its review left, to do in this card's first hand-over:

1. **The ford and the dark last kilometre are never dark.** `src/render3d.js` sets the night share back to nothing
   whenever `worldJob.chapter` is a new object, and `advanceDay3` makes a new object on every step. Reset on a new
   job and not on a new object, and take the ford's picture ten seconds into the crossing so the dark is seen.
2. **The hearth burns the same whether or not Bess ran.** Remove `ordinaryHeat` from `bankHearth`: on a day with the
   outing already spent, the night burns what any other night burns, the Walkers' extra ember included. "One ember
   burned and none baked" on the roads card meant the ordinary night's burn.
3. **The close runs what the open land's bank runs.** `settleDay3` skips `runBankedRoutines` and the held routines
   that `bankOpenHearth` passes (`src/story/ledger-save.js`), so a job that an apprentice is running delivers
   nothing on the night Day 3 closes. Run them, with a test that an apprentice's run is paid once at Day 3's close.
4. **Two lines.** With no ember in the store Auntie Solder says: "There are no embers in the store, so the hearth
   has nothing to burn tonight unless Bess comes home with gas. So please don't dawdle out there." And Moss's "Your
   car can't go any farther. Ride home on Bess's running board." is said on the road when the car is wrecked, before
   the ride, and not at the kiln afterwards.
5. **The lines the scenes speak that section 12 does not hold** are accepted as written (the day Bess stays in, the
   kiln's counts, the tow at dawn, Rell's "You can have it once", the two answers at the ford's end, Moss's four
   captions on the road). Add each to section 12 under its scene, word for word, with the two corrections of item 4.
6. **Section 17** gains the mark `day-3-player-car-wrecked`. The wreck costs the car for the night's alarm and no gas
   beyond what Bess had lost by then: that is accepted as built.
7. **`advanceDay3` sets `tollPaid` only when `chooseDay3` took the ember,** so a toll offered by a later scene with
   an empty store cannot clear the bridge for nothing.
8. **The Story Wall's page** shows a sentence for each mark Day 3 writes (`paid-ash-toll`, `fought-the-bridge`,
   `ships-watch`, `ships-watch-day`, `day-3-player-car-wrecked`); check `src/story/ledger-ui.js` and add what is
   missing.
9. **Tests the review found missing:** a failed save at the kiln leaves the career as it was; a second settle banks
   nothing more; a wrecked close and a towed close through the App; a day with the outing spent through the App; a
   restart after a wreck.

Owed by Claude: each of the three roads by hand on Medium with sound.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the cut and the tunnel are seen in a real browser.
**Session:** the session that built `DAY-3-ROADS`, starting from that merge. It goes on to `DAY-4`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 12 ("Under the mesa: dig, or fight it out"),
section 8 (the price, the apprentice, the apprentice in trouble), section 17. The machine's rules:
[MACHINES](../../MACHINES.md), section 6.

The fourth way on Day 3: no run today. The player takes the boring machine to the mesa beside the Girder Bridge and
cuts a way under the Ash Men's ground. From the evening it is finished, every run passes under the bridge.

## This card does not wait for the Dig

Kyle, 5 December 2026: "is day 3's use of the boring machine require the dig to be performed? ... if they are actually
independent, then remove the artificial gate". The road under the mesa and the Dig in the Scrapdome yard are
independent, and the story asks for nothing from the Dig:

- nothing the player did in the Dig is read, and the switch `the-dig` is not read;
- `DIG-YARD-TOY` and `MACHINE-BORER-APPRENTICE` are not needed by this card and are not changed by it;
- Odessa brings Mabel to the mesa on a trailer, and the scene itself teaches the cut.

What this card takes from the Dig is the machine's code. Mabel runs only inside the Dig's yard today, and her tunnels
last for one visit. This card makes her run at one place in the story and keeps the one tunnel she cuts there.

## What it builds

1. **The fourth way offered** in Day 3's map, with Odessa's answer to "Could we go under them?".
2. **The site:** the foot of the mesa north of the Girder Bridge. Mabel on her trailer, a cutting with a face that
   her face rule accepts, and one surveyed line of 120 metres to daylight on the far side. The line is fixed. The
   player does not choose where to bore.
3. **The cut, at the machine's controls, about four minutes:** the first forty metres, by the rules of
   `src/machines/borer.js` as they are (the survey, the lever that stays where it is left, the stall and how it is
   freed, the spoil). Easy never leaves the player stuck. The three figures the machine already keeps (how far off
   level, stalls in each hundred metres, pace against what the rock allowed) are what the apprentice learns.
4. **Who finishes it,** by the ledger: Dace if he owes the player or kept the watch; one of the Walkers (Hesp) if
   they are Friendly and Dace is not the player's; nobody, and then the cut takes Day 4's outing as well.
5. **Dusk:** no gas, Auntie Solder's count, one ember burned and none baked. The scene banks night 3.
6. **The tunnel as a road.** It opens the evening after, if nothing stops the work. From then every run's crossing
   passes under the bridge: no toll and no riders on that stretch. The tunnel is drawn
   (`src/world/tunnel-look.js`, `src/world/ground-tunnels.js`) and driven with headlights, dark, with a dot of light
   at the far end. Bess and the player's car both pass through it.
7. **What can stop the work.** If Night 2's scout escaped, or the feud is at Raiding or worse, a named throw decides
   whether the Ash Men find the cut. Then, the next day, in the middle of whatever the player chose to do, the radio
   call from the apprentice, and the three answers of section 8 with their prices: go now, send friends, or tell the
   apprentice to cut a way out. If it goes badly nobody dies: the apprentice and the machine are taken to the Ash
   Men's camp, and the ledger says the Ash Men know the tunnel.
8. **The ledger,** by the names of section 17: the tunnel begun, the tunnel open, who the apprentice is and how
   cleanly the player cut, and whether the Ash Men know of it.

## Settled here

- **The tunnel is kept as a thing made in the ledger,** with its three figures. Its place and line are fixed data in
  the chapter's files, so the save holds a fact and not a shape of ground. If the saved ledger needs a field it does
  not have today, this card takes the `save-shape` lock, runs the save checker and gets one independent review, and
  the change note says so.
- **The apprentice's work between days is the ledger's count of days,** not the Dig's delegated orders. Nothing runs
  while the game is closed.
- **Getting the apprentice and the machine back** from the Ash Men's camp is a later story's work. This card writes
  the fact and one line from Auntie Solder, and nothing reads it yet. Say so in the change note.
- The files are the chapter's own: `src/world/jobs/day-3-mesa.js` and its rule file, each under 450 lines. The Dig's
  files change only where a function must be exported for the story to call it.

## Checks

New `tools/test-day-3-mesa.mjs`: the way offered, the cut's forty metres from the controls, each of the three
finishers by the ledger, the dusk count, the tunnel open on the right evening, a run that passes under the bridge
with no toll and no riders there, the throw that finds the cut, each answer to the radio call, and the same seed
giving the same result twice. New browser scenario `tools/scenarios/story-day-3-mesa.mjs` with memory-only storage:
Mabel at the face, the head turning, the spoil, the tunnel driven with headlights, daylight at the far end.

Also `test-day-3`, `test-machine-borer`, `test-tunnels`, `test-the-dig` (the yard's Dig is unchanged),
`test-run-gas`, `test-story-chapters`, `test-story-ledger`, `test-open-state`, `test-p4-audio`, `test-sound-bank`,
the four guards and `npm run build`. The browser scenarios `machine-borer` and `story-day-3` still pass.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser. Then by hand with sound: the cut on Easy and on Medium, a run through the finished
tunnel in Bess's company, and the radio call answered each of the three ways.
