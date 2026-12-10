// The gas run's results words (docs/board/cards/RUN-GAS.md): where the Ash Men stand, and how the field battle ended.
import {EMBER_FEUD_WORDS, emberFeudWord} from './ember-save.js';

// RUN-GAS: how things stand with the Ash Men, one sentence for each word of the feud (docs/board/cards/RUN-GAS.md).
export const EMBER_FEUD_SENTENCES = Object.freeze([
  'The Ash Men are watching the Boneyard road.', 'The Ash Men are raiding the Boneyard road.',
  'The Ash Men are hunting Big Bess.', 'The Ash Men have gathered a war party.',
]);
export const emberFeudSentence = feud => EMBER_FEUD_SENTENCES[emberFeudWordIndex(feud)];
const emberFeudWordIndex = feud => EMBER_FEUD_WORDS.indexOf(emberFeudWord(feud));

// The one sentence the result screen says for each ending of the battle.
export const EMBER_BATTLE_RESULTS = Object.freeze({
  won: 'The furnace has stopped for good on the Boneyard road, and Big Bess is in Tin Town.',
  arrived: 'Big Bess is in Tin Town, but the furnace is still rolling and will be back on the next Boneyard run.',
});
