# ARCADE-SOUNDS-RAIDER-RUN

The short board entry controls current state, ownership, dependencies and locks.

The sound engineer found on 12 December 2026 that none of the cue sheet's Raider Run or Junk Giant sounds (sections 2.3
and 2.4 of `docs/audio/cue-sheet.md`) is built: both games still play the first beeps they were written with. Kyle's
direction of 9 December is that the arcade improves the games we have, their feel included, and sound is most of feel.

Build all of section 2.3 for Raider Run, with the additions the sound engineer wrote into section 2.6 (ea83bdf36):

- a step higher per crate level, so a player hears which level he has reached rather than the same note three times;
- the lost level sounded after the hit that cost it, not on top of it;
- one note when a card set is used;
- a warning before a go left alone ends, instead of the game-over sound arriving with no notice.

The files are `sounds.js` and a few lines in Raider Run's `main.js` (the level step, the music, low armour).

**Where to start, from the arcade lead on 12 December 2026, who built the rules these cues follow.**

1. *A step per crate level.* `rules.js:802` already puts the kind and the level on the `powerUp` event (`powerFull` at
   the top level). Only `cueFor` in `sounds.js` needs to read `event.level`; the rules do not change for this part.
2. *The lost level after the hit.* `powerLost` is pushed at `rules.js:612`. Check its order against the hit's own event
   in the same step, so the loss is heard after the hit rather than on top of it.
3. *The warning before an idle go ends.* There is no event for this yet. `rules.js:860-864` counts `idleSeconds` and
   ends the go at 120 with `gameOver`. Add an event, around 110 seconds, which means a change in `rules.js` under the
   `arcade-raider-run` lock, so `test-arcade-raider-run.mjs` and the replay guards must run with it.
4. *How it is checked.* Nobody can listen. The check is the frame-by-frame reading the arcade lead did on 12 December:
   each cue starts on the same step as the event that causes it. Say so in the change note; do not write that a sound
   was heard.

The arcade lead will review the change against those lines when it hands back.

**Wait for the arcade lead's crate-rate and garage work to merge before starting.** Those changes are in Raider Run's
rules, HUD and scene today, and two lines must not build in one game at once.

Junk Giant's section 2.4 comes after this card, on its own card, and the sound engineer found nothing new to add there.

Checks: the arcade suites, `test-story-sound` and the sound suites, the four guards, the build. A hand play with the
sound on, since a cue sheet cannot tell you whether a sound arrives at the right moment.
