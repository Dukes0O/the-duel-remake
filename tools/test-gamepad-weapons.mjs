import assert from 'node:assert/strict';
import { App } from '../src/app.js';
import {createFeatureFlags} from '../src/feature-flags.js';

// Exercise the real App adapter without a browser or any player's saves.
const saved = new Map();
globalThis.localStorage = {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, String(value)),
};
globalThis.window = new EventTarget();
window.location = { search: '' };
globalThis.Element = class {};
globalThis.cancelAnimationFrame = () => {};

const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
const pad = { connected: true, axes: [0], buttons };
let connected = true;
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { getGamepads: () => connected ? [pad] : [] },
});

const app = new App();
app.audio.unlock = () => {};
app.audio.setPaused = () => {};
app.startCampaign({ mode: 'wasteland', startStage: 0, seed: 1989 });
app.duel.state.status = 'racing';
app.duel.state.paused = false;
// The revised UFO charges at the first checkpoint of each lap.
app.duel.state.s = app.duel.state.prevS = app.duel._lapGates[0] + 100;
app.duel.state.nextLapGate = 1;
const fired = [];
app.duel.onChange((_, event) => {
  if (event.weaponFired) fired.push(event.weaponFired);
});
let checks = 0;
const equal = (actual, expected, label) => {
  assert.deepEqual(actual, expected, label);
  checks++;
};
const setButton = (index, pressed) => {
  buttons[index].pressed = pressed;
  buttons[index].value = pressed ? 1 : 0;
};

// Standard gamepads report D-pad Up/Down/Left/Right as buttons 12/13/14/15.
// Map the four weapons clockwise from Up in the keyboard's 1-4 order.
const dpad = [[12, 'ufo'], [15, 'bomb'], [13, 'crossbow'], [14, 'star']];
for (const [button, weapon] of dpad) {
  app.duel.state.combat.cooldowns[weapon] = 0;
  const before = fired.length;
  setButton(button, true);
  equal(app._readGamepad(), { throttle: 0, brake: 0, steer: 0, boost: false, interact: false },
    `${weapon}: D-pad does not alter driving inputs`);
  equal(fired.slice(before), [weapon], `${weapon}: D-pad fires once on press`);
  for (let poll = 0; poll < 4; poll++) {
    app.duel.state.combat.cooldowns[weapon] = 0;
    app._readGamepad();
  }
  equal(fired.length, before + 1, `${weapon}: holding D-pad does not repeat fire`);
  setButton(button, false);
  app._readGamepad();
  app.duel.state.combat.cooldowns[weapon] = 0;
  setButton(button, true);
  app._readGamepad();
  if (weapon === 'ufo') {
    equal(fired.slice(before), [weapon], 'ufo: a second press cannot exceed the per-lap limit');
    setButton(button, false);app._readGamepad();
    app.duel.state.completedLaps = 1;
    app.duel.state.s = app.duel.state.prevS = app.duel.course.length + app.duel._lapGates[0] + 100;
    app.duel.state.nextLapGate = 1;
    setButton(button, true);app._readGamepad();
    equal(fired.slice(before), [weapon, weapon], 'ufo: a new lap grants a new jump');
  } else equal(fired.slice(before), [weapon, weapon], `${weapon}: a second press can fire again`);
  setButton(button, false);
  app._readGamepad();
}

const baseline = fired.length;
app.duel.state.combat.cooldowns.bomb = 0;
app.duel.state.paused = true;
setButton(15, true);
app._readGamepad();
equal(fired.length, baseline, 'D-pad cannot fire while paused');
app.duel.state.paused = false;
app._readGamepad();
equal(fired.length, baseline, 'unpausing a held D-pad does not fire late');
setButton(15, false);
app._readGamepad();

app.startCampaign({ mode: 'duel', startStage: 0, seed: 1989 });
app.duel.state.status = 'racing';
setButton(12, true);
app._readGamepad();
equal(fired.length, baseline, 'D-pad cannot fire weapons outside Wasteland');
setButton(12, false);
app._readGamepad();

connected = false;
setButton(14, true);
app._readGamepad();
equal(fired.length, baseline, 'a disconnected pad cannot fire');
// In foot context the same controller sends the fighter named held actions
// and uses D-pad presses to change gear without reaching the car's weapons.
connected = true;
setButton(14, false);
app.duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', seed: 1989,
  startStage: 0, discoveredGate: true});
const state = app.duel.state;
Object.assign(state, {status: 'racing', countdown: 0, s: 500, prevS: 500,
  lateral: 0, prevLateral: 0, traffic: [], opponents: []});
state.combat.aiTimer = state.combat.pickupTimer = Infinity;
const step = 1 / 120;
app.duel.setInput({interact: true});
for (let tick = 0; tick < 48; tick++) app.duel.step(step);
equal(state.onFoot, true, 'the fighter normally steps out of the car');

pad.axes = [-.5, .25, .7, -.4];
for (const button of [0, 2, 6, 7, 10, 15]) setButton(button, true);
app._applyInput(step);
equal(state.footWeapons.selected, 'wrench', 'D-pad Right picks foot gear');
equal(fired.length, baseline, 'the foot D-pad and fire trigger do not fire car weapons');
const {left, back, turnLeft, jump, aim, fire, sprint, lookX, lookY} = state.fighterInput;
equal({left, back, turnLeft, jump, aim, fire, sprint},
  {left: .5, back: .25, turnLeft: false, jump: true, aim: true, fire: true, sprint: true},
  'left stick sidesteps and walks, and the buttons are sampled while held');
equal(lookX > 0 && lookY < 0, true, 'right stick looks both ways');
equal(state.input.interact, true, 'held X reaches the existing use and car-entry rules');

connected = false;
app._applyInput(step);
equal(state.input.interact, false, 'disconnect releases use and car entry');
equal(state.fighterInput.jump || state.fighterInput.fire || state.fighterInput.aim, false,
  'disconnect releases jump, fire and aim');
connected = true;
for (const button of [0, 2, 6, 7, 10, 15]) setButton(button, false);
pad.axes = [0, 0, 0, 0];
app.duel.featureFlags = createFeatureFlags({storage: null, qa: true, search: '?flags=belt'});
app.duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', seed: 1989, startStage: 0, discoveredGate: true});
const beltState = app.duel.state;
Object.assign(beltState, {status: 'racing', countdown: 0, s: 500, prevS: 500,
  lateral: 0, prevLateral: 0, traffic: [], opponents: []});
beltState.combat.aiTimer = beltState.combat.pickupTimer = Infinity;
app.duel.setInput({interact: true});
for (let tick = 0; tick < 48; tick++) app.duel.step(step);
app._applyInput(step);
equal(beltState.footWeapons.selected, null, 'an ordinary gamepad entry starts with empty hands');
const tap = button => {
  setButton(button, true);
  app._applyInput(step);
  app._applyInput(step);
  setButton(button, false);
  app._applyInput(step);
};
tap(3);
equal(beltState.footWeapons.selected, 'rpg', 'Y draws once even if held');
tap(5);
equal(beltState.footWeapons.selected, 'wrench', 'the right shoulder draws the next item');
tap(4);
equal(beltState.footWeapons.selected, 'rpg', 'the left shoulder draws the previous item');
tap(15);
equal(beltState.footWeapons.selected, 'wrench', 'D-pad Right still draws slot two');
tap(3);
equal(beltState.footWeapons.selected, null, 'a second Y press puts the item away');
equal(fired.length, baseline, 'belt buttons fire no car weapons');
app.dispose();
console.log(`Gamepad weapons: ${checks} memory-only D-pad, press-edge, pause, mode and disconnect checks passed.`);
