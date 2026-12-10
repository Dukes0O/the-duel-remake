// HOLD THE WALL's page: one go, played with the keys, drawn and heard (docs/board/cards/ARCADE-CABINET-1.md and
// docs/ARCADE.md). The rules are rules.js, the pictures and beeps screen.js; the kit reads the keys, talks to the
// cabinet and draws the field crisp at the window's own resolution (arcade/kit/crisp.js). The page tells the cabinet the score as it changes and, a few seconds after the last cart
// is lost, the final score.
import {startGamePage} from '../../kit/page.js';
import {createCrispScreen} from '../../kit/crisp.js';
import {COLOURS} from '../../kit/letters.js';
import {FIELD, STEP_SECONDS, newGo, stepGo} from './rules.js';
import {SOUNDS, cueFor, drawGo} from './screen.js';

// Left and right, or A and D, move the cart; Space, F or Enter fires, and holding it keeps firing. The joystick will
// come through the same keys (docs/ARCADE.md, "Keys").
const KEYS = Object.freeze({left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  fire: ['Space', 'KeyF', 'Enter', 'NumpadEnter']});
// How long GAME OVER shows before the cabinet hears the final score.
const OVER_SECONDS = 3;
const any = (keys, codes) => codes.some(code => keys.has(code));

let screen = null;
startGamePage({
  fill: true, stepSeconds: STEP_SECONDS, sounds: SOUNDS,
  begin: page => ({go: newGo(page.address.seed), endSeconds: 0}),
  step(state, {held, pressed}, seconds, page) {
    const go = state.go;
    if (!go.over) {
      const input = {move: (any(held, KEYS.right) ? 1 : 0) - (any(held, KEYS.left) ? 1 : 0),
        fire: any(held, KEYS.fire) || any(pressed, KEYS.fire)};
      for (const event of stepGo(go, input, seconds)) page.play(cueFor(event));
      page.link.score(go.score);
      return state;
    }
    state.endSeconds += seconds;
    if (state.endSeconds >= OVER_SECONDS) page.link.over(go.score);
    // Opened alone in a tab, fire plays another go once this one is over.
    if (page.link.ended && any(pressed, KEYS.fire) && page.link.again())
      return {go: newGo((go.seed + 1) >>> 0), endSeconds: 0};
    return state;
  },
  draw(_, state, clock, page) {
    screen ??= createCrispScreen(page, {width: FIELD.width, height: FIELD.height, background: COLOURS.night});
    screen.begin();
    drawGo(screen.ctx, state.go, {initials: page.address.initials, high: page.address.high, seconds: clock, over: state.go.over});
  },
});
