# SOUND-STORY-PEOPLE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 9 of ten recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026). It is the only one that needed downloads.

**The sound.** `story.queue` (Bed: a small crowd waiting at the gate on Day 4 and talking low, more voices the longer
the Word on the road) and `story.walkers.arrive` (World: the Walkers come up to the gate on Night 2, many feet, slow,
no engines).

**The recordings.** Two files, downloaded on 10 December 2026 on Kyle's word through the Director ("Yes, download it",
then "Yes, both": one waiting crowd and one of many feet, and nothing else). Each licence was read on the recording's
own page before the download, and both are CC0 1.0. They are in the laptop's library, outside git, with source, author,
licence and checksum in `tools/audio/catalog.json`.

- **The crowd, for `story.queue`:** Freesound 486186, "R08-02-Outdoor Crowd.wav", by craigsmith
(`freesound/486186-r08-02-outdoor-crowd-wav.ogg`, 31 s, 0.3 MB). Its author describes men, women and children outdoors
"talking indistinctly", from old film sound, so it may carry some noise. Peak -9.7 dB; nearly all of its energy lies
between 300 Hz and 3 kHz.

- **The feet, for `story.walkers.arrive`:** Freesound 455773, "footsteps medium crowd ext gravel park good detail.flac",
by kyles (`freesound/455773-footsteps-medium-crowd-ext-gravel-park-good-detail-flac.ogg`, 170 s, 4.3 MB). About -27 LUFS
throughout, steadiest between 20 s and 60 s; two louder events near 110 s and 160 s, to be left out. It holds voices as
well as feet (most of its energy is between 300 Hz and 3 kHz).

**The work.** Nobody has listened to either. The queue is a loop of about 12 s of the crowd, with everything above about
1.8 kHz taken off so that no word can be made out, at the Bed seat. The feet are 6 s from the steady stretch with the
voices' band lowered (the gravel is above 3 kHz), fading as the Walkers stop. Only the processed files the game loads
are shipped, in `public/assets/audio/story/` by `tools/audio/build-story.mjs`, with their cues in `src/sound-bank.js`
and the credits in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and Night 2 or Day 4 is being
built. **Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its
seat, and it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the
audio suites, every suite that names the cue, the guards and the build.
