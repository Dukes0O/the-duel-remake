# SOUND-STORY-PEOPLE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 9 of ten recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026). It is the only one that needed a download.

**The sound.** `story.queue` (Bed: a small crowd waiting at the gate on Day 4 and talking low, more voices the longer
the Word on the road) and `story.walkers.arrive` (World: the Walkers come up to the gate on Night 2, many feet, slow,
no engines).

**The recording.** One file, downloaded on 10 December 2026 on Kyle's yes ("Yes, download it", through the Director, who
ruled that his yes covers one recording): Freesound 455773, "footsteps medium crowd ext gravel park good detail.flac",
by kyles, CC0 1.0 (read on its own page before the download). It is in the laptop's library, outside git
(`freesound/455773-footsteps-medium-crowd-ext-gravel-park-good-detail-flac.ogg`, 170 s, 4.3 MB), with its source,
author, licence and checksum in `tools/audio/catalog.json`. It was chosen because one recording holds both a crowd and
many feet on gravel. **Nothing else is downloaded** unless the Director brings a second yes from Kyle.

**What the numbers say about it** (nobody has listened): about -27 LUFS throughout, steadiest between 20 s and 60 s; two
louder events near 110 s and 160 s, to be left out; most of its energy lies between 300 Hz and 3 kHz, where voices are,
so it is a talking crowd as well as feet.

**The work.** The queue is a loop of about 12 s from the steady stretch, with everything above about 1.8 kHz taken off
so that no word can be made out; the feet are 6 s with the low voices taken off instead (the gravel is above 3 kHz),
fading as the Walkers stop. If the feet cannot be parted from the voices by numbers, say so in the change note: that is
the case for a second recording, and it is Kyle's to approve. Only the processed files the game loads are shipped, in
`public/assets/audio/story/`, with their cues in `src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and Night 2 or Day 4 is being
built. **Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its
seat, and it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the
audio suites, every suite that names the cue, the guards and the build.
