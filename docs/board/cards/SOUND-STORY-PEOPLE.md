# SOUND-STORY-PEOPLE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 9 of ten recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026). It is the only one that needs a download. Kyle, 10 December 2026, through the
Director: "Yes, download it."

**The sound.** `story.queue` (Bed: a small crowd waiting at the gate on Day 4 and talking low, more voices the longer
the Word on the road) and `story.walkers.arrive` (World: the Walkers come up to the gate on Night 2, many feet, slow,
no engines).

**The recording.** Not in the laptop's library: its crowds are stadium cheers. One recording for each sound, and no
more: for the queue Freesound 160494, "small crowd outdoors", by Bansemer (or 486186, "R08-02-Outdoor Crowd", by
craigsmith, if the first is not CC0 or is mostly clear speech); for the feet Freesound 352870, "Footsteps Dirt Gravel",
by PotatokingXII (or 201890, "Footsteps on gravel and sand (2 people)", by Gutek, on the same test). Each is listed as
CC0. **Read the licence on the recording's own page before the download.** If it is not CC0 1.0, stop and tell the
Director. Nothing else is downloaded.

**The work.** The download goes in `C:/Users/kyleb/dev/audio-library/freesound/`, outside git, with its source, author,
licence and checksum recorded in `tools/audio/catalog.json` as the others are, and the credit in
`public/assets/audio/CREDITS.md`. The queue is a loop of about 12 s with no word a player can make out; the feet are
6 s that fade as the Walkers stop. Only the processed files the game loads are shipped, in
`public/assets/audio/story/`, with their cues in `src/sound-bank.js`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and Night 2 or Day 4 is being
built. **Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its
seat, and it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the
audio suites, every suite that names the cue, the guards and the build.
