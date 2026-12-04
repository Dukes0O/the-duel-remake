import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {App} from '../src/app.js';

const {stepHz, commandFields, drives} = JSON.parse(readFileSync(new URL('./fixtures/key-drive-pin.json', import.meta.url), 'utf8'));
const dt = 1 / stepHz;
// Null leaves a field out of a partial call (for example, the shift edge).
const decode = row => Object.fromEntries(row.flatMap((value, index) =>
  value === null ? [] : [[commandFields[index], value]]));
let memory;
globalThis.localStorage = {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
};
globalThis.window = new EventTarget();
window.location = {search: ''};
globalThis.Element = class {};
globalThis.cancelAnimationFrame = () => {};
Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {getGamepads: () => []}});

for (const {id, difficulty, durationTicks, keys, commands} of drives) {
  memory = new Map();
  const app = new App();
  app.audio.unlock = () => {};
  app.audio.setPaused = () => {};
  try {
    app.startCampaign({car: 'falcone_f42', startStage: 0, mode: 'timetrial', difficulty, cpuDifficulty: 'easy', seed: 1989});
    const setInput = app.duel.setInput.bind(app.duel);
    let calls;
    app.duel.setInput = input => {
      calls.push(input);
      setInput(input);
    };

    // Both the key tape and the expected command rows use simulation ticks.
    // A command row stays the same until the next recorded row. Each row lists
    // every call, including the one-off shift calls before the driving tick.
    let keyIndex = 0;
    let commandIndex = 0;
    let expected = commands[0][1].map(decode);
    let reversed = false;
    let boosted = false;
    for (let tick = 0; tick < durationTicks; tick++) {
      calls = [];
      while (keys[keyIndex]?.[0] === tick) {
        const [, code, down] = keys[keyIndex++];
        const event = new Event(down ? 'keydown' : 'keyup', {cancelable: true});
        Object.assign(event, {code, repeat: false});
        window.dispatchEvent(event);
      }
      app.advance(dt, dt);
      if (commands[commandIndex + 1]?.[0] === tick) expected = commands[++commandIndex][1].map(decode);
      assert.deepEqual(calls, expected, `${id}: Duel.setInput at tick ${tick}`);
      reversed ||= app.duel.state.speedMph < 0;
      boosted ||= app.duel.state.boosting;
    }
    assert.equal(keyIndex, keys.length, `${id}: played every key event`);
    assert.equal(commandIndex + 1, commands.length, `${id}: checked every recorded row`);
    const state = app.duel.state;
    if (id === 'pacific-canyon-lap') assert.equal(state.completedLaps, 1);
    if (id === 'boost-and-gears') assert.ok(boosted && state.gear > 0);
    if (id === 'reverse-and-recover') assert.ok(reversed && state.speedMph > 0);
    console.log(`${id}: ${durationTicks} keyboard ticks match.`);
  } finally {
    app.dispose();
  }
}

// These rows were captured before the foot bindings moved into the action table.
const footTapeUrl = new URL('./fixtures/key-foot-pin.json', import.meta.url);
const {durationTicks, events, fighterFields, commands: footCommands} =
  JSON.parse(readFileSync(footTapeUrl, 'utf8'));
memory = new Map();
const footApp = new App();
footApp.audio.unlock = () => {};
footApp.audio.setPaused = () => {};
const canvas = new Element();
canvas.closest = selector => selector === '#view3d canvas' ? canvas : null;
globalThis.document = new EventTarget();
document.pointerLockElement = canvas;
document.querySelector = () => null;
try {
  const duel = footApp.duel;
  duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', seed: 1989, discoveredGate: true, startStage: 0});
  const state = duel.state;
  Object.assign(state, {status: 'racing', countdown: 0, s: 500, prevS: 500,
    lateral: 0, prevLateral: 0, traffic: [], opponents: []});
  state.combat.aiTimer = state.combat.pickupTimer = Infinity;
  duel.setInput({interact: true});
  for (let tick = 0; tick < 48; tick++) duel.step(dt);
  assert.equal(state.onFoot, true);
  duel.setInput({interact: false});
  duel.step(dt);

  const fighterCalls = [], carCalls = [], gear = [];
  const setFighterInput = duel.setFighterInput.bind(duel);
  const setInput = duel.setInput.bind(duel);
  const selectFootGear = duel.selectFootGear.bind(duel);
  duel.setFighterInput = input => { fighterCalls.push(input); return setFighterInput(input); };
  duel.setInput = input => { carCalls.push(input); return setInput(input); };
  duel.selectFootGear = slot => { gear.push(slot); return selectFootGear(slot); };

  let eventIndex = 0;
  let commandIndex = 0;
  for (let tick = 0; tick < durationTicks; tick++) {
    fighterCalls.length = carCalls.length = 0;
    while (events[eventIndex]?.[0] === tick) {
      const [, type, ...values] = events[eventIndex++];
      const event = new Event(type, {cancelable: true});
      if (type === 'keydown' || type === 'keyup') {
        Object.assign(event, {code: values[0], repeat: values[1] ?? false});
      } else {
        Object.defineProperty(event, 'target', {value: canvas});
        Object.assign(event, {button: values[0], movementX: values[1], movementY: values[2]});
      }
      window.dispatchEvent(event);
    }
    footApp.advance(dt, dt);
    if (footCommands[commandIndex + 1]?.[0] === tick) commandIndex++;
    const expected = Object.fromEntries(fighterFields.map((key, i) => [key, footCommands[commandIndex][1][i]]));
    assert.deepEqual(fighterCalls, [expected], `foot: Duel.setFighterInput at tick ${tick}`);
    assert.deepEqual(carCalls, [{throttle: 0, brake: 0, steer: 0, boost: false, interact: expected.interact}],
      `foot: only the use action reaches Duel.setInput at tick ${tick}`);
  }
  assert.equal(commandIndex + 1, footCommands.length, 'foot: checked every recorded row');
  assert.equal(eventIndex, events.length, 'foot: played every key and mouse event');
  assert.deepEqual(gear, [2, 3, 1], 'foot: gear selection lines up with the number keys and ignores repeats');
  console.log(`foot: ${durationTicks} keyboard and mouse ticks match.`);
} finally {
  footApp.dispose();
  delete globalThis.document;
}
