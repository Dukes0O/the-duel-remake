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

// These commands are pinned before the helicopter's bindings move to actions.
function pressKey(code, down = true, repeat = false) {
  const event = new Event(down ? 'keydown' : 'keyup', {cancelable: true});
  Object.assign(event, {code, repeat});
  window.dispatchEvent(event);
}

memory = new Map();
const heliApp = new App();
heliApp.audio.unlock = () => {};
heliApp.audio.setPaused = () => {};
try {
  let controls;
  const edges = [];
  heliApp.duel.state.status = 'heli';
  heliApp.heliSession = {
    phase: 'flying',
    step(input) { controls = input; return []; },
    hookKey() { edges.push('hook'); },
    pressAutopilot() { edges.push('autopilot'); },
    acceptCruise() { edges.push('cruise'); },
    pressRadio() { edges.push('radio'); },
    takeEvents() { return []; },
  };
  const checkHeli = (label, expected) => {
    controls = null;
    heliApp.advance(dt, dt);
    assert.deepEqual(controls, expected, label);
  };
  const neutral = {lift: 0, pitch: 0, roll: 0, yaw: 0};
  checkHeli('heli: idle', neutral);
  for (const code of ['KeyW', 'ArrowUp', 'ArrowLeft', 'KeyD', 'KeyH']) pressKey(code);
  checkHeli('heli: rising, pitching and turning while H is held', {lift: 1, pitch: 1, roll: -1, yaw: 1, pour: true});
  pressKey('KeyH', true, true);
  pressKey('KeyH', false);
  for (const code of ['KeyW', 'ArrowUp', 'ArrowLeft', 'KeyD']) pressKey(code, false);
  for (const code of ['KeyS', 'ArrowDown', 'ArrowRight', 'KeyA']) pressKey(code);
  checkHeli('heli: opposite axes and pour released', {lift: -1, pitch: -1, roll: 1, yaw: -1});
  for (const code of ['KeyW', 'ArrowUp', 'ArrowLeft', 'KeyD']) pressKey(code);
  checkHeli('heli: opposite keys cancel', neutral);
  for (const code of ['KeyP', 'Enter', 'KeyR', 'KeyC']) pressKey(code);
  assert.deepEqual(edges, ['hook', 'autopilot', 'cruise', 'radio']);
  assert.equal(heliApp.heliCamera, 1);
  pressKey('Escape');
  checkHeli('heli: Esc pauses the flight', null);
  pressKey('Escape', false);
  pressKey('Escape');
  checkHeli('heli: Esc resumes the flight', neutral);
  console.log('heli: flight axes, held water and key edges match.');
} finally {
  heliApp.heliSession = null;
  heliApp.dispose();
}

// The truck pin stops at the driving and water commands, before the job runs.
memory = new Map();
const truckApp = new App();
truckApp.audio.unlock = () => {};
truckApp.audio.setPaused = () => {};
try {
  truckApp.startCampaign({car: 'falcone_f42', startStage: 0, mode: 'timetrial', difficulty: 'casual', seed: 1989});
  const state = truckApp.duel.state;
  const worldJob = {vehicle: {id: 'fire-truck', bell: {rings: 0}}};
  Object.assign(state, {status: 'racing', arena: {mode: 'world-job', worldJob}});
  assert.equal(truckApp.activeInputContext(), 'firetruck');
  const calls = [];
  const setInput = truckApp.duel.setInput.bind(truckApp.duel);
  truckApp.duel.setInput = input => { calls.push(input); setInput(input); };
  const checkTruck = (expected, sprays) => {
    calls.length = 0;
    truckApp._applyInput(dt);
    assert.deepEqual(calls, [expected]);
    assert.equal(state.input.spray, sprays);
  };
  const neutral = {throttle: 0, brake: 0, steer: 0, boost: false, interact: false};
  checkTruck(neutral, false);
  for (const code of ['KeyH', 'KeyW', 'ArrowRight']) pressKey(code);
  checkTruck({...neutral, throttle: 0.006944444444444445, steer: 0.55625}, true);
  for (const code of ['KeyH', 'KeyW', 'ArrowRight']) pressKey(code, false);
  pressKey('KeyS');
  checkTruck({...neutral, brake: 1}, false);
  pressKey('KeyB');
  pressKey('KeyB', true, true);
  assert.equal(worldJob.vehicle.bell.rings, 1);
  console.log('fire truck: driving, held water and bell match.');
} finally {
  truckApp.dispose();
}
