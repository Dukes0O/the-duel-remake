// RADIO-HOLDOUT-HOME: the two sounds the Home Ground hold-out adds to the rule's, each an alias of a sound the game
// already has, in the bank's alias form: id: [source, volume, bus]. The tin can's clang plays when the car runs a rider
// over with the tin can (src/arena/modes/world-job.js), and the fireworks' bang when a rocket bursts in colour
// (src/combat-projectiles.js). tools/test-radio-holdout-home.mjs checks that every source is in the sound bank.
export const RADIO_HOLDOUT_HOME_SOUNDS = Object.freeze({
  'radio.holdout.tincan': ['home.collection.crash', .7, 'impacts'],
  'radio.holdout.fireworks': ['raider.fireworks', .8, 'impacts'],
});
