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
