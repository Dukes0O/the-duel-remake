// JUNK GIANT's page: one go for one or two players, played with the keys, drawn and heard
// (docs/board/cards/ARCADE-JUNK-GIANT.md and docs/ARCADE.md). The rules are rules.js; the picture is scene.js, in 3D at
// the window's own resolution with The Duel's own models, with hud.js's words over it; the beeps are sounds.js. The kit
// reads the keys, steps the go and talks to the cabinet, and waits for the first day's models before the go opens. The page tells the cabinet the scores as they
// change and, a few seconds after the last monster is gone, the final scores. A monster that is out asks the cabinet
// for another go with its punch key, and the cabinet takes the scrap and answers.
import {startGamePage} from '../../kit/page.js';
import {STEP_SECONDS, answerContinue, askContinue, canContinue, newGo, stepGo} from './rules.js';
import {SOUNDS, cueFor} from './sounds.js';
import {createScene} from './scene.js';
import {createHud} from './hud.js';

const scene = createScene(window, document), hud = createHud(document);
// The events of the steps since the last frame, for the picture's breaking glass, dust and sparks.
let events = [];

// Player 1 moves and climbs with the arrows or W, A, S, D, punches with Space and jumps with F. Player 2 moves with
// I, J, K, L, punches with U and jumps with O: on 25 December the joystick comes through the same keys as a second set
// (docs/ARCADE.md, "Keys").
const KEYS = Object.freeze([
  {left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    punch: ['Space', 'Enter', 'NumpadEnter'], jump: ['KeyF']},
  {left: ['KeyJ'], right: ['KeyL'], up: ['KeyI'], down: ['KeyK'], punch: ['KeyU'], jump: ['KeyO']},
]);
// How long GAME OVER shows before the cabinet hears the final scores, and how long the page waits for the cabinet to
// answer a continue before it counts as refused.
const OVER_SECONDS = 3, ANSWER_SECONDS = 1.5;
const any = (keys, codes) => codes.some(code => keys.has(code));

function inputFor(set, held, pressed) {
  return {move: (any(held, set.right) ? 1 : 0) - (any(held, set.left) ? 1 : 0), climb: (any(held, set.up) ? 1 : 0) - (any(held, set.down) ? 1 : 0),
    punch: any(held, set.punch) || any(pressed, set.punch), jump: any(held, set.jump) || any(pressed, set.jump)};
}

// The first go is made while the page loads, so the scene can draw its first day before the go opens.
let opening = null;
function begin(page, seed) {
  const go = opening?.seed === seed ? opening : newGo(seed);
  opening = null;
  const state = {go, endSeconds: 0, asked: [null, null]};
  events = [];
  if (!state.listening) {
    state.listening = true;
    page.link.on('continued', (player, ok) => {
      if (state.asked[player] == null) return;
      state.asked[player] = null;
      answerContinue(state.go, player, ok, []);
    });
  }
  return state;
}

startGamePage({
  fill: true, prepare: page => scene.prepare(opening = newGo(page.address.seed)), stepSeconds: STEP_SECONDS, sounds: SOUNDS,
  begin: page => begin(page, page.address.seed),
  step(state, {held, pressed}, seconds, page) {
    const go = state.go, scores = () => [go.monsters[0].score, go.monsters[1].state === 'unjoined' ? null : go.monsters[1].score];
    if (!go.over) {
      const inputs = KEYS.map(set => inputFor(set, held, pressed));
      for (const player of [0, 1]) {
        // A fresh press of the punch key asks for another go; holding it down through the end does not.
        if (canContinue(go, player) && any(pressed, KEYS[player].punch) && askContinue(go, player)) {
          state.asked[player] = ANSWER_SECONDS;
          // Alone in a tab there is no cabinet and no scrap: the page answers itself.
          if (page.link.inCabinet) page.link.askContinue(player);
          else { state.asked[player] = null; answerContinue(go, player, true, []); }
        }
        if (state.asked[player] != null) {
          state.asked[player] -= seconds;
          if (state.asked[player] <= 0) { state.asked[player] = null; answerContinue(go, player, false, []); }
        }
      }
      for (const event of stepGo(go, inputs, seconds)) { page.play(cueFor(event)); events.push(event); }
      page.link.score(...scores());
      return state;
    }
    state.endSeconds += seconds;
    if (state.endSeconds >= OVER_SECONDS) page.link.over(...scores());
    // Opened alone in a tab, a punch plays another go once this one is over.
    if (page.link.ended && (any(pressed, KEYS[0].punch) || any(pressed, KEYS[1].punch)) && page.link.again())
      return begin(page, (go.seed + 1) >>> 0);
    return state;
  },
  draw(ctx, state, clock, page) {
    // The shaders for what comes later compile as the first picture is drawn (scene.js, warmLater).
    scene.warmLater();
    scene.frame(state.go, events, clock, performance.now());
    events = [];
    const {width, height, ratio} = scene.stats();
    hud.size(width, height, ratio);
    hud.draw(state.go, {initials: page.address.initials, high: page.address.high}, clock);
  },
});
