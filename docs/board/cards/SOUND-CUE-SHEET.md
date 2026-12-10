# SOUND-CUE-SHEET

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, laptop session, model Fable, effort high. A contractor: it ends when the card closes.

Kyle, 10 December 2026: "Sound fx, music, etc. all need to play a clear role and make sense to when they're played, how
loud, etc." Start with the arcade's two games (Raider Run and Junk Giant) and Five Cold Nights.

1. **The cue sheet first**, `docs/audio/cue-sheet.md`: for every sound and piece of music in those three places, the
   event that plays it, what it tells the player, how loud it sits against the rest (its bus and level), what it
   quietens while it plays, what must never play over it, and how often it may repeat. Mark each cue keep, change, new
   or remove, with the reason. Read `docs/AUDIO_ITERATION.md`, `docs/AUDIO_EXPANSION.md`, `src/sound-bank.js` and
   `arcade/kit/beeps.js` first.
2. **Then build the sounds made in code**, measured as you go: render each cue offline and record its loudness, peak
   and length, and render a busy moment of each game to show what plays together and that nothing important is buried.
   Nobody listens before it ships (Kyle's standing choice), so the numbers and the sheet carry the judgement.
3. **List the recorded sounds** that need the laptop's sound library (`C:/Users/kyleb/dev/audio-library/`), as cards
   for the Director, with the source and licence each would use. No download without the Director asking Kyle.

The games are locked by other builders now (`arcade-raider-run`, `arcade-junk-giant`, `story-night-5`, `story-day-4`):
the sheet touches no game file, and each place's sounds are built only once the Director says its lock is free. Checks:
the suites that name the files changed, the audio suites, the guards and the build, through `node tools/laptop-turn.mjs`.
