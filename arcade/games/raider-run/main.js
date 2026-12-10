// RAIDER RUN's page: one go for one or two players, played with the keys, drawn and heard
// (docs/board/cards/ARCADE-RAIDER-RUN.md and docs/ARCADE.md). The rules are rules.js; the picture is scene.js, in 3D at
// the window's own resolution with The Duel's own models, with hud.js's words over it; the beeps are sounds.js. The kit
// reads the keys, steps the go and talks to the cabinet, and waits for the models before the go opens. The page tells
// the cabinet the scores as they change and, a few seconds after the last car is wrecked, the final scores; it hands
// the cabinet the stars, upgrades and medals to keep whenever they change, and takes the kept record back before the go
// opens (docs/ARCADE.md, "Keeping progress").
import {startGamePage} from '../../kit/page.js';
import {STEP_SECONDS, applyProgress, newGo, secondScore, stepGo} from './rules.js';
import {SOUNDS, cueFor} from './sounds.js';
import {createScene} from './scene.js';
import {createHud} from './hud.js';

const scene = createScene(window, document), hud = createHud(document);
// The events of the steps since the last frame, for the picture's blasts.
let events = [];

// Player 1 steers with the arrows or W, A, S, D and sets off the special weapon with Space; in the garage the arrows
// choose and Space buys (or rides out, on the first row). Player 2 steers with I, J, K, L and sets off the special with
// U, and joins with any of them: on 25 December the joystick comes through the same keys (docs/ARCADE.md, "Keys").
const KEYS = Object.freeze([
  {left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    special: ['Space', 'Enter', 'NumpadEnter', 'KeyF']},
  {left: ['KeyJ'], right: ['KeyL'], up: ['KeyI'], down: ['KeyK'], special: ['KeyU']},
]);
// How long GAME OVER shows before the cabinet hears the final scores.
const OVER_SECONDS = 3;
const any = (keys, codes) => codes.some(code => keys.has(code));

function inputsFor(go, held, pressed) {
  return KEYS.map((set, index) => {
    const input = {dx: (any(held, set.right) ? 1 : 0) - (any(held, set.left) ? 1 : 0), dy: (any(held, set.down) ? 1 : 0) - (any(held, set.up) ? 1 : 0),
      special: any(pressed, set.special)};
    if (go.phase === 'garage') {
      const fire = any(pressed, set.special);
      const cursor = index === 0 ? go.garage.cursor : go.garage.cursors[1];
      Object.assign(input, {special: false, up: any(pressed, set.up), down: any(pressed, set.down), left: any(pressed, set.left),
        right: any(pressed, set.right), buy: fire && cursor !== 0, ride: index === 0 && fire && cursor === 0});
    }
    if (index === 1) input.join = Object.values(set).some(codes => any(pressed, codes));
    return input;
  });
}

// In a cabinet the go waits at its start until the cabinet has sent the record kept for these initials (it always
// sends one after `ready`, null for new initials), and keeps nothing until then: a go started without its record and
// then kept would wipe the stars and upgrades already kept. If none comes within HOLD_SECONDS, the go plays and keeps
// nothing.
const HOLD_SECONDS = 3;
let current = null, listening = false;
function begin(page, seed, progress = null) {
  current = {go: newGo(seed, progress), endSeconds: 0, heard: !page.link.inCabinet, held: 0};
  events = [];
  scene.reset();
  if (!listening) {
    listening = true;
    // The cabinet's kept record for these initials, if it sends one before the go opens.
    page.link.on('progress', record => { if (applyProgress(current.go, record)) current.heard = true; });
  }
  return current;
}

startGamePage({
  fill: true, prepare: () => scene.prepare(), stepSeconds: STEP_SECONDS, sounds: SOUNDS,
  begin: page => begin(page, page.address.seed),
  step(state, {held, pressed}, seconds, page) {
    const go = state.go;
    if (!state.heard && go.phase === 'wait' && state.held < HOLD_SECONDS) { state.held += seconds; return state; }
    if (!go.over) {
      const before = go.garage?.cursors.join(',');
      for (const event of stepGo(go, inputsFor(go, held, pressed), seconds)) {
        page.play(cueFor(event));
        if (event.type === 'keep' && state.heard) page.link.keep?.(event.progress);
        events.push(event);
      }
      if (go.garage && before != null && go.garage.cursors.join(',') !== before) page.play('arcade.move');
      page.link.score(go.scores[0], secondScore(go));
      return state;
    }
    state.endSeconds += seconds;
    if (state.endSeconds >= OVER_SECONDS) page.link.over(go.scores[0], secondScore(go));
    // Opened alone in a tab, Space plays another go once this one is over, keeping its stars and upgrades.
    if (page.link.ended && any(pressed, KEYS[0].special) && page.link.again()) return begin(page, (go.seed + 1) >>> 0, go.progress);
    return state;
  },
  draw(ctx, state, clock, page) {
    scene.frame(state.go, events, clock, performance.now());
    events = [];
    const {width, height, ratio} = scene.stats();
    hud.size(width, height, ratio);
    hud.draw(state.go, {initials: page.address.initials, high: page.address.high}, clock);
  },
});
