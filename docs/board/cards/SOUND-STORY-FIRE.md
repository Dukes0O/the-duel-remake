# SOUND-STORY-FIRE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 1 of ten recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026; the Director asked for these cards the same day).

**The sound.** `story.fire.hearth`, in the Bed seat: heard within about 25 m of a lit fire, louder as the player nears,
and gone the moment the fire is put out (section 3.3).

**The recording.** Freesound 868895, "Fireplace_Outside_Fire_3", by SMKoski02, CC0 1.0
(`freesound/868895-fireplace-outside-fire-3.ogg`). Every file is already in the laptop's sound library
(`C:/Users/kyleb/dev/audio-library/`) and recorded in `tools/audio/catalog.json`. **Nothing is downloaded.**

**The work.** Cut a stretch of 6 to 8 s whose loudness is steady (measured, and not the stretch the helicopter's fire
already uses), join its ends so that it loops without a click, and set it at the Bed seat. The recipe goes in
`tools/audio/catalog.json` with a build script beside the others in `tools/audio/`, the compressed file in
`public/assets/audio/story/`, the cue in `src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and the row's night is being built.
**Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its seat, and
it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the audio suites,
every suite that names the cue, the guards and the build.

**Built so far (10 December 2026, on `lane/SOUND-CUE-SHEET`, on the Director's word that the library's recordings may be
worked on before the mixer).** `tools/audio/build-story.mjs` makes `public/assets/audio/story/fire-hearth.ogg`: 7.0 s
from 16.2 s of the recording, its steadiest stretch, with none of its three loud pops; 66 KB; -30.2 LUFS; true peak -3.5
dB; the loop's join passes the seam check; the same bytes on every build. The cue `story.fire.hearth` is in the sound
bank at volume 0.77, which is the Bed seat at the fire itself (-40 LUFS at the master, 16 dB under the gate bell). The
credit and the catalog row are in.

**Still to do.** Nothing plays the cue yet, so no player hears it: the lines that start it near a lit fire, lower it
with distance and stop it when the fire is put out belong to the story's files and come with part 5 of the cue sheet's
section 5, a night at a time. The busy-moment check waits for that too.
