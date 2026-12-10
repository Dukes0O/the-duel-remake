// RAIDER RUN's page: one go for one or two players, played with the keys, drawn and heard
// (docs/board/cards/ARCADE-RAIDER-RUN.md and docs/ARCADE.md). The rules are rules.js; the picture is scene.js, in 3D at
// the window's own resolution with The Duel's own models, with hud.js's words over it; the beeps are sounds.js. The kit
// reads the keys, steps the go and talks to the cabinet, and waits for the models before the go opens. The page tells
// the cabinet the scores as they change and, a few seconds after the last car is wrecked, the final scores; it hands
// the cabinet the stars, upgrades and medals to keep whenever they change, and takes the kept record back before the go
// opens (docs/ARCADE.md, "Keeping progress").
import {startGamePage} from '../../kit/page.js';
import {STEP_SECONDS, applyProgress, enableTwoPlayer, newGo, secondScore, stepGo} from './rules.js';
import {SOUNDS, cueFor} from './sounds.js';
import {createScene} from './scene.js';
import {createHud} from './hud.js';
import {KEYS, any, inputsFor, joystickKeys} from './input.js';

const scene = createScene(window, document), hud = createHud(document);
// The events of the steps since the last frame, for the picture's blasts.
let events = [];

// Two-player results stay long enough for both drivers to read them.
const OVER_SECONDS = 3;
let previousPad = new Set();

// In a cabinet the go waits at its start until the cabinet has sent the record kept for these initials (it always
// sends one after `ready`, null for new initials), and keeps nothing until then: a go started without its record and
// then kept would wipe the stars and upgrades already kept. If none comes within HOLD_SECONDS, the go plays and keeps
// nothing.
const HOLD_SECONDS = 3;
let current = null, listening = false;
function begin(page, seed, progress = null) {
  current = {go: newGo(seed, progress), endSeconds: 0, heard: !page.link.inCabinet, held: 0, menu: {players: 1, seconds: 12}};
  previousPad = new Set();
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
    if (!page.link.inCabinet) {
      const pad = Array.from(page.win.navigator?.getGamepads?.() ?? []).find(item => item?.connected);
      const keys = joystickKeys(pad);
      held = new Set([...held, ...keys]); pressed = new Set(pressed);
      for (const code of keys) if (!previousPad.has(code)) pressed.add(code);
      previousPad = keys;
    }
    if (state.menu) {
      const menu = state.menu;
      menu.seconds -= seconds;
      if (any(pressed, [...KEYS[0].up, ...KEYS[0].down, ...KEYS[0].left, ...KEYS[0].right])) {
        menu.players = menu.players === 1 ? 2 : 1; page.play('arcade.move');
      }
      const padFire = any(pressed, KEYS[1].special);
      if (padFire) menu.players = 2;
      if (menu.seconds <= 0 || any(pressed, KEYS[0].special) || padFire) {
        if (menu.players === 2) enableTwoPlayer(go);
        state.menu = null; page.play(menu.players === 2 ? 'arcade.join' : 'arcade.go');
      }
      return state;
    }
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
    if (state.endSeconds >= (go.joined ? 8 : OVER_SECONDS)) page.link.over(go.scores[0], secondScore(go));
    // Opened alone in a tab, Space plays another go once this one is over, keeping its stars and upgrades.
    if (page.link.ended && any(pressed, KEYS[0].special) && page.link.again()) return begin(page, (go.seed + 1) >>> 0, go.progress);
    return state;
  },
  draw(ctx, state, clock, page) {
    scene.frame(state.go, events, clock, performance.now());
    events = [];
    const {width, height, ratio} = scene.stats();
    hud.size(width, height, ratio);
    hud.draw(state.go, {initials: page.address.initials, high: page.address.high, menu: state.menu}, clock);
  },
});
