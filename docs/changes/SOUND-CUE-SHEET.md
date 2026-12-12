# SOUND-CUE-SHEET: sound with a clear role

Status: three pieces are ready to merge: part 1, the arcade kit; the fire's file and cue and the two recordings' catalog
rows; and the story's mixer rules with the cues no scene names. The card stays open for the parts after them.

Built by Claude (laptop session, the Sound line, Fable at high effort), 10 December 2026, on `lane/SOUND-CUE-SHEET`,
with `origin/integration/wasteland` merged in (last at f80b301df, which brought board and document changes
only). The sheet is `docs/audio/cue-sheet.md`; its section 5 lists the parts.

## Part 1: the arcade kit (`arcade/kit/beeps.js`, `arcade/kit/page.js`)

- **What a game can now write.** `sound(seat, parts, {gap, db, every})` gives a cue one of six seats (alarm, turn,
  reward, own, world, bed). The kit sets its level from the seat, fades the oldest voice when the seat is full, drops a
  play that comes inside the cue's own gap, and lowers music and lesser sounds while an alarm or a turn plays. Parts
  may sound together, a hiss lasts as long as it is asked to and can be dark or bright, every part starts softly, a
  play can be raised in pitch or lowered in level, a cue can repeat while something is true, and a tune of several
  lines loops in time and waits while the game is paused. After a gap with no frames (a hidden window) the tune and
  a held cue carry on from now and do not catch up.
- **No game sounds different yet.** Every sound table in the arcade is written the old way, and the kit plays those
  exactly as before: all 64 cues of Hold the Wall, Junk Giant, Raider Run and the cabinet rendered through the old kit
  and the new one are the same, sample for sample (largest difference 0). Each game changes when its own `sounds.js`
  does, in parts 2 and 3.
- **The numbers** (`node tools/test-arcade-sound-kit.mjs`, 47 checks, the kit's own code played offline). Each seat
  peaks within 1.5 dB of its level. Music drops 12 dB under an alarm and is back within 0.3 s of its end. With music,
  a rotor, a gun, world ticks, a climbing chain of stars, a jingle and two hits on the car all at once: peak -7.8 dB,
  -23.8 LUFS, and the hit stands 12.4 dB above everything else as it starts.
- **A fault fixed in the measuring tool** (`tools/audio/offline-web-audio.mjs`): the kit's own level was ignored when
  a go's first sound came later than its first instant, so Raider Run's scripted go was read 19.2 dB too loud. The
  sheet's figures for it are corrected (a go measures -33.6 LUFS, not -14.5; five raiders destroyed at once peak at
  -3.6 dB, not over full scale). Each cue alone, Junk Giant's go and every "how far above the rest" figure were right.
- **The board.** Ten recorded-sound cards for Five Cold Nights, in building order (`SOUND-STORY-FIRE` first). Nine use
  CC0 recordings already in the laptop's library. `SOUND-STORY-PEOPLE` needed the only downloads (below).

## Checks

All on this branch, 10 December 2026, each heavy one on its own laptop turn.

- **The lane tier** (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`): 25 of 26 suites passed,
  among them the four guards (`src/test.js`, `test-replays`, `test-combat-replays`, `test-world-composition`),
  `test-arcade-cabinet` (385 checks), `test-arcade-games` (604) and `test-arcade-sound-kit`.
- **One failure that this branch did not cause:** `tools/test-deep-look.mjs`, "no unapproved src/deep imports", names
  `src/world/jobs/job-bodies.js` and `tools/test-job-solids.mjs`. Both came with SOLID-BY-DEFAULT (1a7144ba2), and
  neither differs here from integration. It is for the Director to card.
- **`npm run build`:** built.
- **The browser scene `arcade-games`:** passed without a visible window (all three games start, play, pause and end;
  6 pictures, no warnings). A run with a visible window timed out before Junk Giant started, because another window
  had the keyboard while the play-tester's drive was up; Hold the Wall had passed in that run. It was not run again
  with a visible window, so as not to take the keyboard from that drive.
- After the two last fixes to the kit (the gap with no frames, and giving way when a held sound starts) the suites
  that read the kit were run again: `test-arcade-sound-kit` (47), `test-arcade-games` (604), `test-arcade-cabinet`
  (385), and the build was made with them in place. After the last merge of integration: `test-board` (601),
  `test-repo-hygiene`, `test-arcade-sound-kit`, `test-arcade-games`.

## After the hand-over of part 1 (same day, handed over second)

- **`SOUND-STORY-PEOPLE`: the two downloads,** on Kyle's word through the Director ("Yes, download it", then "Yes,
  both"). Freesound 486186, "R08-02-Outdoor Crowd", by craigsmith (0.3 MB), for the queue, and 455773, "footsteps
  medium crowd ext gravel park good detail", by kyles (4.3 MB), for the feet. Both CC0 1.0, each read on its own page
  first. Both are in the laptop's library outside git, with their rows in `tools/audio/catalog.json`. Nothing is built
  from them yet, and nothing else was downloaded.
- **`SOUND-STORY-FIRE`: the file and the cue.** `tools/audio/build-story.mjs` (new) makes
  `public/assets/audio/story/fire-hearth.ogg` from the library's fire recording: a 7.0 s loop, 66 KB, -30.2 LUFS, true
  peak -3.5 dB, the join passes the seam check, the same bytes on every build. `story.fire.hearth` is in
  `src/sound-bank.js` behind `story-choices`, at the Bed seat. **Nothing plays it yet:** the lines that start and stop
  it at a fire come with the story's part 5. `tools/audio/build-heli.mjs` now exports its loop-joining function, and
  is otherwise unchanged.

Checks for these, on this branch: the lane tier again for the sound-bank change, 163 of 164 suites passed with the four
guards; the one failure was the same `test-deep-look` fault as above, which integration has since fixed. After the
last merge of integration (32c543a0a): `test-deep-look` (5409), `test-sound-bank`, `test-audio` (887),
`test-p4-audio`, `test-audio-sourcing` (56), `test-arcade-cabinet` (385), `test-arcade-games` (604),
`test-arcade-sound-kit` (47), `test-board` (602) and `test-repo-hygiene` pass. No build and no browser scene was run
again after part 1's: nothing a page loads has changed except one new sound file that no code plays yet.

## The story's sound: mixer rules and the cues no scene names (10 December 2026, third hand-over)

The Director's word, 10 December 2026: with Raider Run and Junk Giant both locked, take the story's sound next. The
mixer rules and the missing story cues, in `src/sound-bank.js`, `src/audio.js` and `src/sound-mixer.js`, behind the
switches the game has, touching no story scene file, hooked where events fire.

**What a player with `story-choices` on now hears**

- **The start of a night or a day.** The town's bell tolls once for each night as the job opens (one on Night 1, two
  on Night 2, five on Night 5). Day 3 and Day 4 open on two strokes of the forge's iron.
- **The end.** Three rising bell notes when the job was finished, one low bell when it was lost. A townsperson run
  down keeps the sound it has, and the low bell stays out of that moment.
- **Midnight on Night 5:** one low bell.
- **The five endings,** each its own phrase from the bell and the horn (cue sheet, section 3.3), as the ending's
  picture opens. The night's result adds nothing after an ending.
- **Old Smoke's furnace.** Its fight asked for five borrowed sounds (the general warning tick, a mute latch, a
  landing thump, a hit tick, a flame start). It now plays five of its own: the stoke (an alarm), the door opening, the
  door slamming, a hit and the cinders landing. A low roll follows the furnace while it moves, on any job, and its
  death is one long sound where it stands.
- **The fires.** The recorded fire is heard within 25 m of the hearth in a town raid and of the braziers along the
  Night 1 road, the nearest two at once, and it stops the moment the hearth is smothered or put out.
- **The race music stops** for a story job and its result.
- **Alarms and turns lower the air and the music** while they sound (the music to a quarter; the air to about a
  third under an alarm, a half under a turn).

**How.** `src/story-sound.js` (new) reads what the story's state already shows each frame and on each event: which
job is up, which step, how the night ended, where the furnace is, which fires the current step says are lit. It asks
no scene to change. `src/audio.js` gains four lines that call it, and one that asks the mixer whether a cue's
shortest gap has passed. `src/sound-mixer.js` gains that gap. `src/sound-bank.js` gains 21 cues, each naming its seat,
and the two new kinds of giving way.

**With `story-choices` off nothing changes:** every new cue is behind that switch, the file plays nothing without it,
and the furnace keeps its borrowed sounds. `test-p4-audio` holds every released sound to its recorded fingerprint and
passes. It caught one slip while this was built: a new field added to every cue changed all the fingerprints, and
the field was taken out again.

**One older check was edited, and the Integrator should look at it.** `test-arsenal-wave1-audio` pins the bank's
other tables with one fingerprint, the giving-way table among them. Two new kinds in that table changed the
fingerprint. The check now leaves the two new kinds out before it fingerprints, as it already does for new car
voices and new beds, and the old fingerprint passes unchanged: the two earlier kinds are held exactly as before.
`test-story-sound` holds the exact values of all four.

**Measured** (`node tools/test-story-sound.mjs`, 265 checks): each of the 20 code-made cues is within 1 dB of its
seat at the game's master (turns -25.3 to -25.8 LUFS for -26, the stoke -24.1 for -24, rewards -29.7 for -30, the
door's slam -37.0 for -38), each alone peaks under -3 dB, and the furnace's roll measures the bed seat (-40) and
loops with no join. The rest of the checks drive the file with made-up states: each night's start, each result, each
ending, the furnace moving, pausing, stopping and dying, and each fire lit, smothered, relit and put out.

**Checks.** What ran before the hand-over, on laptop turns: the four guards, and every suite that names
the sound files (`src/audio.js`, the bank, the mixer, the story's sound file), 90 suites in all. 86 passed on the
first run. Four failed and pass now: the fingerprint above, and `test-snowmen`, `test-yeti` and
`test-summit-avalanche`, which make the game's sound object without its constructor (the story's sound file is now
made on first use, as the borer's is). `test-audio` gained eight checks that play the new cues through the game's
real cue path: the five tolls are really made, the air and the music give way, a second stoke inside its gap is not
played, and with the switch off the furnace asks for its borrowed sound. `npm run build` built. The strict
comparison with the switches off (`audio-baseline`, in a browser) passed: the largest difference before the limiter
was 0.00000024 against a limit of 0.000002, in all five of its cases.

The lane tier for this change ran on the night of 10 December (laptop booking 35, 22:00 to 22:38, three suites at
a time): 118 suites, with the seven long ones the lane leaves to the night included. All 118 passed, none failed and
none were left unrun. They were counted from the point where this branch parts from integration (af67bd770), with
integration merged in up to f1d292f32 (the last merge before the run began). Earlier counts of 799 and 161 were
taken against a copy of integration that was behind, so they counted other lines' merges as this branch's changes.

**Not done here, on purpose**

- **Nobody has heard these**, and no scene was played with them: the checks are numbers and made-up states. The
  first play of a night with the sound on is the next check, and it belongs with each night's hand drive.
- **The busy-moment check against the engine** (cue sheet, section 3.2: an alarm must stand 6 dB above the engine at
  full throttle) needs a recorded drive in a browser. It is not run.
- **Noise played as written** changes released sounds, so it waits for its own part with each sound measured before
  and after. No new cue here depends on it.
- **Fires this file cannot read stay unheard:** the hearth in the talk scenes and on Night 1, the kiln and the forge.
  Each needs its night's own state, and comes with that night's card.
- **The dusk of Day 3 and Day 4** has no bell: no state marks it. Three and four tolls are in the bank for it.
- **Levels of the cues the scenes already play**, and the story's own copies of the horn and the harm warnings, are
  section 5's part 5, a night at a time.

## What is left

Parts 2 to 7 of the sheet's section 5, each when the Director says its place is free. Nobody has listened to the kit:
that is Kyle's standing choice, and no game plays a seated cue until part 2.

## Five Cold Nights: the levels and the missing sounds (12 December 2026, fourth hand-over)

**What a player hears.** In a story job, sounds now have the loudness their job calls for: a warning is the loudest, a
reward sits under it, the player's own actions under that. A lump taken, a lump baked, the pot cooling, a toll paid,
the raid's bell, a raider dropping inside the wall, the scout stopped, the gate latching behind the car and the Ash Men
seeing you each have a sound of their own. One soft bell follows the main decision of Night 2, Day 3, Day 4 and Night 5.
The west gate and the latch, which were weak or mute, are heard. All of it is behind `story-choices`.

**How.** Shared sounds are not touched: the bank holds story copies, and `src/story-sound.js` plays them while a story
job is up. The job rules that change name a new cue where one sound had two meanings (`night-1-rule.js`, `night-1.js`,
`night-2.js`, `night-5.js`, `night-5-last.js`, `town-raid-rule.js`, `world-job.js`). No scene file changed.

**Checks.** `test-story-sound` 607 checks (every story copy measured within 1.5 dB of its seat, peaks under -3 dB, and
every cue a rule names is in the bank), `test-audio`, `test-p4-audio` (every released sound as recorded),
`test-sound-bank`, `test-arsenal-wave1-audio`, `test-night-1`, `test-night-2`, `test-night-5`, `test-night-5-last`,
`test-day-3`, `test-day-4`, `test-town-raid` and `test-repo-hygiene` passed.

The lane tier ran on 12 December (10:05 to 10:25): 184 of 185 suites passed. `test-river-crossings-walking` failed
(the Girder Bridge walk), and it fails the same way with integration's own `src/` in place of this branch's, so it is
not this change's. The strict comparison with the switches off (`audio-baseline`) passed. The long suites the lane
leaves to the night were not run here, apart from `test-night-2`.

**Not done here, on purpose.** Nobody has heard these and no night was played with them. `story.danger`, the recorded
sounds, the events that have no sound yet, the brand's swish, the borer and a cue with no place are listed in the cue
sheet, section 3.2.
