import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import * as scenario from './scenarios/story-night-2.mjs';

const {advanceNight2Dialogue, pageSource} = scenario;

// Use the scenario's actual page expressions. The game may already have
// accepted a click while the menu or WebGL render still shows the old frame.
const scene = {id: 'gate'};
const rendered = {hidden: false, dataset: {}, text: '', querySelectorAll: () => []};
const world = {job: {steps: [scene], stepIndex: 0, stepState: {}}};
const stage = {status: 'menu'};
const button = {textContent: 'Create temporary player ready for Night 2', hidden: false, disabled: false};
let panel = [], ticks = 0, advanceModelAt = Infinity, advanceFrameAt = Infinity, revision = 0;
const words = ['First line.', 'Repeat this line.', 'Repeat this line.', 'Last line.'];
const clicked = [];
const setState = (phase, index) => {
  world.job.stepState.screen = phase === 'thoughts' ? {phase, thoughts: words.slice(0, index + 1)} : {phase, line: {words: words[index]}};
};
const showFrame = (phase, index) => {
  rendered.dataset = {phase, scene: 'gate', turn: String(++revision)};
  rendered.text = words[index];
};
let phase = 'lines', index = 0, waitingPolls = 0;
const continueButton = {click() {
  assert.equal(rendered.text, words[index], 'the scenario clicks the presented line');
  assert.equal(world.talkAction, null, 'one click can be pending');
  clicked.push(index);
  world.talkAction = {type: 'advance'};
  advanceModelAt = ticks + 2;
  advanceFrameAt = ticks + 5;
}};
rendered.querySelector = selector => {
  if (selector === '.story-words') return {textContent: rendered.text};
  if (selector === '.story-thoughts') return {lastElementChild: {textContent: rendered.text}};
  if (selector === '.story-talk-controls button:first-child') return continueButton;
  throw new Error('Unexpected selector ' + selector);
};
globalThis.window = {__qaApp: {duel: {state: stage}}, __render: {}};
globalThis.document = {
  querySelectorAll: selector => selector === 'details button' ? panel : [],
  querySelector: selector => selector === '.story-talk:not([hidden])' ? rendered : null,
};
const context = {
  evaluate: async source => new Function('return (' + source + ')')(),
  async waitFor(source) {
    for (let tries = 0; tries < 100; tries++) {
      if (await this.evaluate(source)) return;
      waitingPolls++;
      await turn();
      ticks++;
      if (ticks === 4) panel = [button];
      if (ticks === advanceModelAt) {
        world.talkAction = null;
        if (++index < words.length) setState(phase, index);
      }
      if (ticks === advanceFrameAt && index < words.length) showFrame(phase, index);
    }
    throw new Error('Fixture timed out for ' + source);
  },
};
assert.equal(await context.evaluate(pageSource('ready')), false);
await context.waitFor(pageSource('ready'));
assert.equal(ticks, 4, 'the ready predicate waits for the late-mounted button');
button.disabled = true;
assert.equal(await context.evaluate(pageSource('ready')), false);
button.disabled = false;
stage.arena = {worldJob: world};
for (phase of ['lines', 'thoughts']) {
  index = 0;
  advanceModelAt = advanceFrameAt = Infinity;
  clicked.length = 0;
  world.talkAction = null;
  setState(phase, index);
  showFrame(phase, index);
  assert.equal(await context.evaluate(pageSource('renderedTurn', 'hearth', phase)), false);
  await advanceNight2Dialogue(context, 'gate', phase, words.length);
  assert.deepEqual(clicked, [0, 1, 2, 3]);
}
assert(waitingPolls >= 34, 'the real scenario waited through delayed model and delayed repaint');
const chase = {id: 'chase'};
world.job.steps = [chase, {id: 'escaped'}];
world.job.stepIndex = 0;
const chaseCalls = [];
window.__qaApp.advance = (seconds, step) => {
  assert.ok(seconds > 0 && seconds <= 3, 'each page call advances a few seconds at most');
  assert.equal(step, .1);
  chaseCalls.push(performance.now());
  if (chaseCalls.length === 3) world.job.stepIndex++;
};
await scenario.advanceNight2Chase(context);
assert.equal(chaseCalls.length, 3, 'chase advancement stops as soon as Dace escapes');
for (let i = 1; i < chaseCalls.length; i++) {
  assert(chaseCalls[i] - chaseCalls[i - 1] >= 15, 'browser calls leave time for other browser work');
}
await scenario.advanceNight2Chase(context);
assert.equal(chaseCalls.length, 3, 'an already finished chase does not advance the next scene');
delete globalThis.window;
delete globalThis.document;
console.log(`PASS Night 2 scenario planner: late mount, delayed and stale frames, repeated lines and thoughts, ${waitingPolls} asynchronous waits.`);
