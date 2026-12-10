# SOUND-STORY-FURNACE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 9 of nine recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026; the Director asked for these cards the same day).

**The sound.** `story.furnace.roll` (Bed: the furnace is near, and how near), `story.furnace.cinders` (Alarm less 6 dB:
fire on the road) and `story.furnace.dead` (Turn: the fight is won).

**The recording.** Freesound 381856, "Fireblast full.wav", by cribbler, CC0 1.0
(`freesound/381856-fireblast-full-wav.ogg`); Freesound 260555, "Basic Fire Whoosh 2", by LookIMadeAThing, CC0 1.0
(`freesound/260555-basic-fire-whoosh-2.ogg`); Freesound 479296, "R19-39-Steam Hiss.wav", by craigsmith, CC0 1.0
(`freesound/479296-r19-39-steam-hiss-wav.ogg`). Every file is already in the laptop's sound library
(`C:/Users/kyleb/dev/audio-library/`) and recorded in `tools/audio/catalog.json`. **Nothing is downloaded.**

**The work.** The roll is the fireblast's steady middle as a loop over a low code-made rumble; the cinders are the
whoosh; the furnace going dead is the steam hiss, long and falling. The recipe goes in `tools/audio/catalog.json` with a
build script beside the others in `tools/audio/`, the compressed file in `public/assets/audio/story/`, the cue in
`src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and the row's night is being built.
**Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its seat, and
it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the audio suites,
every suite that names the cue, the guards and the build.
