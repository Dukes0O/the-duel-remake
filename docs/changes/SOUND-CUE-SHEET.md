# SOUND-CUE-SHEET: sound with a clear role

Status: part 1 of seven, the arcade kit, is ready to merge, and so are the fire's file and cue and the two recordings'
catalog rows below. The card stays open for the parts after it.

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

## What is left

Parts 2 to 7 of the sheet's section 5, each when the Director says its place is free. Nobody has listened to the kit:
that is Kyle's standing choice, and no game plays a seated cue until part 2.
