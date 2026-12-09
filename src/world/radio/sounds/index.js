// The radio's sound aliases (the director's plan, 9 December 2026). Each radio card writes its aliases in a file of
// its own here, exporting one frozen table named after the card, {id: [source, volume, bus]}, and adds one line below.
// A source must be a sound the game already has, and each card's test checks that. No radio card edits
// src/sound-bank.js: RADIO-SOUNDS-WIRE imports this file into the bank once, and until then nothing plays these.
export {RADIO_HOLDOUT_RULE_SOUNDS} from './radio-holdout-rule.js';
