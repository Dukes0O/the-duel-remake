# SOUND-STORY-HORN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 3 of nine recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026; the Director asked for these cards the same day).

**The sound.** A real horn's body under the code-made `story.riders.horn` (Alarm) and `story.bess.horn` (Turn, a tone
lower), so that the two are told apart by pitch and both sound like brass and air.

**The recording.** Freesound 131930, "Industrial Air Horn", by mcpable, CC0 1.0
(`freesound/131930-industrial-air-horn.ogg`). Every file is already in the laptop's sound library
(`C:/Users/kyleb/dev/audio-library/`) and recorded in `tools/audio/catalog.json`. **Nothing is downloaded.**

**The work.** One blast, cut to the horn's length in each cue and played a tone lower for the tanker. The Bowl uses the
same recording, so the story's cut is darker and longer. The recipe goes in `tools/audio/catalog.json` with a build
script beside the others in `tools/audio/`, the compressed file in `public/assets/audio/story/`, the cue in
`src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and the row's night is being built.
**Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its seat, and
it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the audio suites,
every suite that names the cue, the guards and the build.
