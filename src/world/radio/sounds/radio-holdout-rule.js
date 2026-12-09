// RADIO-HOLDOUT-RULE: the hold-out's sounds, each an alias of a sound the game already has, in the form of the bank's
// own alias tables: id: [source, volume, bus]. The ids are HOLDOUT_CUES in src/world/open/content/holdouts.js;
// tools/test-radio-holdout.mjs checks that the two lists agree and that every source is in the sound bank.
export const RADIO_HOLDOUT_RULE_SOUNDS = Object.freeze({
  'open.holdout.horn': ['bowl.rhino.horn', .6, 'vehicle'],
  'open.holdout.wave.broken': ['rider.breaks-off', .45, 'vehicle'],
  'open.holdout.pickup': ['bowl.weapon.pick', .6, 'impacts'],
  'open.holdout.third': ['home.power.pair', .3, 'interface'],
  'open.holdout.won': ['rider.won', .4, 'interface'],
  'open.holdout.lost': ['rider.surrounded', .4, 'interface'],
});
