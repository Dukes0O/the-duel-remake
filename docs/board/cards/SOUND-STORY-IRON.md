# SOUND-STORY-IRON

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** the Sound line (Claude, laptop session). The line sets the cut, the seat and the level from the cue sheet;
a Sonnet helper at medium effort may run the recipe.

Number 4 of nine recorded sounds for Five Cold Nights, in building order (`docs/audio/cue-sheet.md` section 4,
SOUND-CUE-SHEET, 10 December 2026; the Director asked for these cards the same day).

**The sound.** `story.gate.latch` (World, mute today), `world.tintown.gate` (Alarm: the west gate opened from inside)
and `story.furnace.doors` (Turn).

**The recording.** Freesound 682775, "Metal gate closing.WAV", by thomasanthony321, CC0 1.0
(`freesound/682775-metal-gate-closing-wav.ogg`); Freesound 406557, "hit - metallic - metal gate.wav", by Anthousai, CC0
1.0 (`freesound/406557-hit-metallic-metal-gate-wav.ogg`); Freesound 399247, "metallic - metal pipe - gate made of metal
pipes - single hit 01.wav", by Anthousai, CC0 1.0
(`freesound/399247-metallic-metal-pipe-gate-made-of-metal-pipes-single-hit-01-w.ogg`); Freesound 453961, "door lock
slide chain rattle.flac", by kyles, CC0 1.0 (`freesound/453961-door-lock-slide-chain-rattle-flac.ogg`). Every file is
already in the laptop's sound library (`C:/Users/kyleb/dev/audio-library/`) and recorded in `tools/audio/catalog.json`.
**Nothing is downloaded.**

**The work.** The latch is the lock's slide alone; the west gate is a gate hit with the chain after it; the furnace's
doors are the closing gate slowed, with the code-made boom kept under it. The recipe goes in `tools/audio/catalog.json`
with a build script beside the others in `tools/audio/`, the compressed file in `public/assets/audio/story/`, the cue in
`src/sound-bank.js` and the credit in `public/assets/audio/CREDITS.md`.

**It starts** when the cue sheet's mixer rules have merged (part 4 of its section 5) and the row's night is being built.
**Done means** the cue's length, peak and loudness are in the change note, the cue sits within 1.5 dB of its seat, and
it passes the sheet's four number checks in a busy moment of its night. Nobody listens first. Checks: the audio suites,
every suite that names the cue, the guards and the build.
