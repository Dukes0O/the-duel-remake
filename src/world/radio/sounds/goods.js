// RADIO-GOODS: the trade loads' own sounds, each an alias of a sound the game already has: [source, volume, bus], as the
// open land's aliases are written in src/sound-bank.js. Nothing here is heard until RADIO-SOUNDS-WIRE joins the radio's
// sounds to the bank (the RADIO-SOUNDS-WIRE card, closed in batch 22: src/sound-bank.js joins them); tools/test-radio-trade.mjs checks every source is a sound
// the game has.
export const GOODS_SOUNDS = Object.freeze({
  // A crate of eggs cracking in a hard landing: the Bowl's crushed glass, quietly.
  'radio.trade.crack': ['bowl.crush.glass', 1.6, 'impacts'],
  // Egg on the windscreen in a big jump: the muddy hollow's splash, short and wet.
  'radio.trade.splat': ['world.muddy-hollow-splash', 1.3, 'vehicle'],
  // A drum of fuel going up: the combat blast.
  'radio.trade.drum.burst': ['combat.blast', 1.8, 'impacts'],
});
