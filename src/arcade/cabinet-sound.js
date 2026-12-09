// The cabinet's own sounds (docs/board/cards/ARCADE-CABINET-1.md, "What a player hears"): the price dropping into
// the slot and a new row on the board. Beeps made in code with the kit's sound maker (arcade/kit/beeps.js); each game
// plays its own in its own page. Nothing plays while the game is muted or paused.
import {createBeeps, notes, tone} from '../../arcade/kit/beeps.js';

export const CABINET_CUES = Object.freeze({
  'arcade.scrap-in': [tone(880, 880, .05), tone(1320, 1320, .09)],
  'arcade.high-score': notes([523, 659, 784, 1047, 784, 1047], .1),
});

export function createCabinetSound(win, audible = () => true) {
  const beeps = createBeeps(win, audible);
  return {play: cue => beeps.play(cue, CABINET_CUES), dispose: () => beeps.dispose()};
}
