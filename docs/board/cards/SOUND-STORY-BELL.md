# SOUND-STORY-BELL

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 2 of nine recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026; the Director asked for these cards the same day).

**The sound.** The town's bell as struck iron, under `town.gate.bell` (Turn), the raid bell `story.raid.bell` (Alarm)
and the bell phrases of section 3.3 (`story.night.begins`, `story.night.held`, `story.night.lost`, `story.midnight`,
`story.ledger.bell` and the endings).

**The recording.** Freesound 270588, "Anvil Hit 2", by michorvath, CC0 1.0 (`freesound/270588-anvil-hit-2.ogg`);
Freesound 350616, "2016.07.22 Bell Single 01.wav", by RP1312, CC0 1.0
(`freesound/350616-2016-07-22-bell-single-01-wav.ogg`). Every file is already in the laptop's sound library
(`C:/Users/kyleb/dev/audio-library/`) and recorded in `tools/audio/catalog.json`. **Nothing is downloaded.**

**The work.** One strike with its ring, laid under the code-made bell so that the pitch the player already knows is
kept. The phrases play the one strike at the pitches the sheet names. The recipe goes in `tools/audio/catalog.json` with
a build script beside the others in `tools/audio/`, the compressed file in `public/assets/audio/story/`, the cue in
`src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and the row's night is being built.
**Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its seat, and
it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the audio suites,
every suite that names the cue, the guards and the build.
