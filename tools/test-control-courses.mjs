import assert from 'node:assert/strict';
import test from 'node:test';
import {App} from '../src/app.js';
import {CONTROL_COURSES, controlCoursePrompt} from '../src/control-courses.js';
import {promptControlOptions} from '../src/controls-help.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {connectedControllers, CONTROLLER_HELP, MENU_BACK, MENU_CONFIRM} from '../src/input-setup.js';
import {hazardsFor} from '../src/arsenal/hazards.js';
import {createPretendPads} from './pretend-pads.mjs';

const saves = new Map();
globalThis.localStorage = {
  getItem: key => saves.get(key) ?? null,
  setItem: (key, value) => saves.set(key, value),
  removeItem: key => saves.delete(key),
};
globalThis.window = new EventTarget();
globalThis.window.location = {search: ''};
globalThis.Element = class {};
globalThis.cancelAnimationFrame = () => {};

const flags = enabled => createFeatureFlags({storage: null, qa: true,
  overrides: {'control-courses': enabled, 'controls-setup': true, 'arsenal': false}});
const dt = 1 / 120;
const keyboardCodes = {
  throttle: 'KeyW', brake: 'KeyS', right: 'ArrowRight', left: 'ArrowLeft', boost: 'Space', interact: 'KeyF',
  up: 'KeyE', down: 'KeyQ', camera: 'KeyC', pause: 'Escape', help: 'Slash',
  front: 'Digit3', rear: 'Digit2', select: 'Digit4',
};
const wheelButtons = {
  boost: 3, interact: 4, up: 5, down: 6, camera: 7, pause: 8, help: 9, front: 15, rear: 14, select: 16,
};

function makeApp(wheel) {
  const app = new App();
  app.duel.featureFlags = flags(true);
  const setKey = (code, pressed) => {
    const event = new Event(pressed ? 'keydown' : 'keyup', {cancelable: true});
    Object.assign(event, {code, repeat: false});
    window.dispatchEvent(event);
  };
  if (!wheel) return {app, set: (name, pressed) => setKey(keyboardCodes[name], pressed),
    tick: () => app.advance(dt), steer: amount => {setKey('ArrowRight', amount > .08); setKey('ArrowLeft', amount < -.08);}};
  const pads = createPretendPads();
  pads.connect('wheel');
  const device = () => connectedControllers(pads)[0];
  const button = index => ({kind: 'button', index});
  const pedal = index => ({kind: 'axis', index, center: 1, positive: -1});
  const learned = {
    [MENU_CONFIRM]: button(0), [MENU_BACK]: button(1), [CONTROLLER_HELP]: button(wheelButtons.help),
    'car.steering': {kind: 'axis', index: 0, center: 0, positive: 1, signed: true, travelDegrees: 360, lockDegrees: 360},
    'car.throttle': pedal(1), 'car.brake': pedal(2), 'car.boost': button(wheelButtons.boost),
    'car.shift-up': button(wheelButtons.up), 'car.shift-down': button(wheelButtons.down),
    'car.pause': button(wheelButtons.pause), 'car.interact': button(wheelButtons.interact),
    'car.camera-cycle': button(wheelButtons.camera), 'menu.menu-right': button(wheelButtons.rear),
    'menu.menu-down': button(wheelButtons.front), 'menu.menu-left': button(wheelButtons.select),
  };
  app.controllerSetup = {bindingsFor: () => learned, isConfigured: () => true, dispose() {}};
  app._controllerFrame = [device()];
  return {
    app, device: device(),
    set(name, pressed) {
      if (name === 'throttle' || name === 'brake') pads.axis('wheel', name === 'throttle' ? 1 : 2, pressed ? -1 : 1);
      else pads.button('wheel', wheelButtons[name], pressed);
    },
    tick() { app._controllerFrame = [device()]; app.advance(dt); },
    steer: amount => pads.axis('wheel', 0, amount),
  };
}

function finishStep(input, step, hold = () => {}, ticks = 3600) {
  const course = input.app.controlCourse;
  assert.equal(course.stepId, step);
  for (let i = 0; i < ticks && course.stepId === step; i++) {
    hold(course.state);
    input.tick();
  }
  assert.notEqual(course.stepId, step, `practice completes ${step} from the normal input path`);
}

function tap(input, name) {
  input.set(name, true);
  input.tick();
  input.set(name, false);
  input.tick();
}

test('practice is gated, returns to the original Duel, and never writes a career result', () => {
  const {app} = makeApp(false);
  const original = app.duel;
  const state = structuredClone(original.state);
  const saved = [...saves];
  const profile = structuredClone(app.profile);
  try {
    app.duel.featureFlags = flags(false);
    assert.equal(app.startControlCourse('race'), false);
    app.duel.featureFlags = flags(true);
    assert.equal(app.startControlCourse('missing'), false);
    assert.equal(app.startControlCourse('race'), true);
    assert.equal(app.startControlCourse('weapons'), false);
    assert.notEqual(app.duel, original);
    assert.equal(app.restart(), true);
    app.advance(10);
    assert.equal(app.returnToMenu(), true);
    assert.equal(app.duel, original);
    assert.deepEqual(app.duel.state, state);
    assert.deepEqual(app.profile, profile);
    assert.deepEqual([...saves], saved);
  } finally { app.dispose(); }
});

for (const wheel of [false, true]) {
  const setName = wheel ? 'wheel' : 'keyboard';
  test(`all three courses accept completed ${setName} actions`, () => {
    const input = makeApp(wheel);
    const {app, set, tick, steer} = input;
    const begin = id => {
      assert(app.startControlCourse(id, input.device));
      const course = app.controlCourse;
      const steps = [];
      const off = course.onChange((_state, event) => {
        if (event.controlCourseStep) steps.push(event.controlCourseStep);
      });
      return {course, finish() {
        assert(course.complete);
        assert.deepEqual(steps, CONTROL_COURSES[id].steps);
        off();
        assert(app.endControlCourse());
      }};
    };
    try {
      const race = begin('race');
      assert.match(controlCoursePrompt(race.course, promptControlOptions(app)), wheel ? /Accelerator/ : /W/);
      for (let i = 0; i < 240; i++) tick();
      assert.equal(race.course.stepId, 'accelerate', 'waiting is not acceleration');
      set('throttle', true);
      finishStep(input, 'accelerate');
      set('throttle', false);
      set('brake', true);
      finishStep(input, 'brake');
      set('brake', false);
      set('throttle', true);
      for (let i = 0; i < 960; i++) tick();
      assert.equal(race.course.stepId, 'first-bend', 'throttle without steering cannot pass a bend');
      for (const step of ['first-bend', 'second-bend']) {
        finishStep(input, step, ({headingError, lateral}) =>
          steer(Math.max(-.7, Math.min(.7, (headingError + .115 * lateral) * 1.1))));
      }
      set('throttle', false);
      steer(0);
      tap(input, 'down');
      assert.equal(race.course.stepId, 'shift-up', 'first gear cannot shift down to pass the exercise');
      tap(input, 'up');
      assert.equal(race.course.stepId, 'shift-down');
      tap(input, 'down');
      tap(input, 'boost');
      assert.equal(race.course.stepId, 'boost', 'the car must move before boost can take effect');
      set('throttle', true);
      set('boost', true);
      finishStep(input, 'boost');
      set('boost', false);
      set('throttle', false);
      tap(input, 'camera');
      assert.equal(race.course.stepId, 'pause');
      tap(input, 'help');
      assert.equal(race.course.stepId, 'pause', 'Help does not count as opening Pause');
      tap(input, 'help');
      tap(input, 'pause');
      assert.equal(race.course.stepId, 'help');
      assert.equal(race.course.state.paused, true);
      const clock = race.course.state.stageTimeSec;
      tick();
      assert.equal(race.course.state.stageTimeSec, clock);
      tap(input, 'pause');
      tap(input, 'help');
      assert(app.controlsHelpOpen);
      tap(input, 'help');
      race.finish();

      const scrap = begin('scrapdome');
      set('throttle', true);
      finishStep(input, 'ramp');
      assert(scrap.course.state.airHeight >= .2);
      for (let i = 0; i < 150; i++) tick();
      assert.equal(scrap.course.stepId, 'air-turn', 'coasting through the air does not count as steering');
      assert.equal(scrap.course.state.score, 0, 'a practice jump awards no points');
      finishStep(input, 'air-turn', state => steer(state.airborne ? .8 : 0));
      set('throttle', false);
      steer(0);
      set('interact', true);
      finishStep(input, 'leave-car');
      for (let i = 0; i < 120; i++) tick();
      assert.equal(scrap.course.stepId, 'enter-car', 'the same held press cannot get back in');
      set('interact', false);
      tick();
      set('interact', true);
      finishStep(input, 'enter-car');
      set('interact', false);
      assert.equal(scrap.course.openYard(), false, 'the yard opens from the pause menu');
      tap(input, 'pause');
      assert(scrap.course.openYard(), 'the menu command opens the yard');
      assert(scrap.course.yardOpen);
      assert(app.closeControlCourseYard(), 'the menu Back command closes the yard');
      assert.equal(scrap.course.yardOpen, false);
      scrap.finish();

      const weapons = begin('weapons');
      tap(input, 'rear');
      assert.equal(weapons.course.stepId, 'wreck', 'the rear control cannot substitute for a front hit');
      set('front', true);
      tick();
      assert.equal(weapons.course.stepId, 'wreck', 'a shot cannot advance before it hits');
      set('front', false);
      finishStep(input, 'wreck');
      tap(input, 'rear');
      assert.equal(weapons.course.selectedWeapon, 'oil');
      assert(hazardsFor(weapons.course).some(hazard => hazard.kind === 'oil'));
      tap(input, 'select');
      assert.equal(weapons.course.selectedWeapon, 'crossbow');
      const targetStart = weapons.course.state.rival.s;
      for (let i = 0; i < 30; i++) tick();
      assert.notEqual(weapons.course.state.rival.s, targetStart);
      assert.equal(weapons.course.stepId, 'moving-target');
      tap(input, 'front');
      assert(weapons.course.state.combat.projectiles.length > 0, 'the moving-target checkpoint starts with a loaded crossbow');
      finishStep(input, 'moving-target');
      assert.equal(weapons.course.state.combat.hits, 2);
      weapons.finish();
    } finally { app.dispose(); }
  });
}
