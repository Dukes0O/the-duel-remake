import assert from 'node:assert/strict';
import test from 'node:test';
import {App} from '../src/app.js';
import {groundFromCourse} from '../src/heli/heli-ground.js';
import {isCourseUnlocked} from '../src/course-access.js';
import {HELI_DESTINATIONS, HOME_COURSE} from '../src/heli/heli-jobs.js';
import {createHeliSession} from '../src/heli/heli-session.js';
import {createHeli} from '../src/heli/heli-save.js';
import {createHeliUi, lessonsMarkup} from '../src/heli/heli-ui.js';
import {footRocketCapacity} from '../src/onfoot-weapons.js';
import {stepFlightPractice} from '../src/control-course-flight.js';
import {CONTROL_COURSES} from '../src/control-courses.js';
import {controlCourseMenuScope, controlCourseModal, controlCourseScreen, runControlCourseAction} from '../src/control-course-view.js';
import {controlsHelp, helpBindingName, promptControlOptions} from '../src/controls-help.js';
import {practiceCourseLabel} from '../src/input-setup-view.js';
import {createMenuNavigation} from '../src/menu-navigation.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {connectedControllers, CONTROLLER_HELP, MENU_BACK, MENU_CONFIRM} from '../src/input-setup.js';
import {hazardsFor} from '../src/arsenal/hazards.js';
import {createPretendPads} from './pretend-pads.mjs';

const saves = new Map();
let saveWrites = 0;
globalThis.localStorage = {
  getItem: key => saves.get(key) ?? null,
  setItem(key, value) { saveWrites++; saves.set(key, value); },
  removeItem(key) { saveWrites++; saves.delete(key); },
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
  front: 'Digit3', rear: 'Digit2', shield: 'Digit4', ufo: 'Digit1', confirm: 'Enter', back: 'Escape',
};
const wheelButtons = {
  boost: 3, interact: 4, up: 5, down: 6, camera: 7, pause: 8, help: 9, front: 15, rear: 14, shield: 16, ufo: 13, confirm: 0, back: 1,
};

function makeApp(wheel, {missing, paired = false, standard = false} = {}) {
  const app = new App();
  app.duel.featureFlags = flags(true);
  const menu = mountCourseMenu(app);
  const setKey = (code, pressed) => {
    const event = new Event(pressed ? 'keydown' : 'keyup', {cancelable: true});
    Object.assign(event, {code, repeat: false});
    menu.keys.dispatchEvent(event);
    if (!event.defaultPrevented) window.dispatchEvent(event);
  };
  if (!wheel && !standard) return {app, setKey, set: (name, pressed) => setKey(keyboardCodes[name], pressed),
    menu, tick: () => { app.advance(dt); menu.paint(); }, steer: amount => {setKey('ArrowRight', amount > .08); setKey('ArrowLeft', amount < -.08);}};
  const pads = createPretendPads();
  pads.connect(standard ? 'standard' : 'wheel');
  if (paired) pads.connect('joystick');
  const device = () => connectedControllers(pads)[0];
  const button = index => ({kind: 'button', index});
  const axis = index => ({kind: 'axis', index, center: 0, positive: 1, negative: -1});
  const pedal = index => ({kind: 'axis', index, center: 1, positive: -1});
  const learned = {
    [MENU_CONFIRM]: button(0), [MENU_BACK]: button(1), [CONTROLLER_HELP]: button(wheelButtons.help),
    'car.steering': {kind: 'axis', index: 0, center: 0, positive: 1, signed: true, travelDegrees: 360, lockDegrees: 360},
    'car.throttle': pedal(1), 'car.brake': pedal(2), 'car.boost': button(wheelButtons.boost),
    'car.shift-up': {...button(wheelButtons.up), paddle: 'right'},
    'car.shift-down': {...button(wheelButtons.down), paddle: 'left'},
    'car.pause': button(wheelButtons.pause), 'car.interact': button(wheelButtons.interact),
    'car.camera-cycle': button(wheelButtons.camera), 'menu.menu-right': button(wheelButtons.rear),
    'menu.menu-down': button(wheelButtons.front), 'menu.menu-left': button(wheelButtons.shield),
    'menu.menu-up': button(wheelButtons.ufo), 'foot.jump': button(10), 'foot.belt:draw': button(11),
  };
  delete learned[missing];
  const stick = {
    'machine.swing': axis(0), 'machine.boom': axis(1), 'machine.arm': axis(2), 'machine.bucket': axis(3),
    'foot.fire': button(0), 'foot.aim': {...button(1), thumbButton: true}, 'heli.heli-camera': {...button(16), thumbSwitch: 'up'}, 'heli.pause': button(2),
    [MENU_CONFIRM]: button(0), [MENU_BACK]: button(1), [CONTROLLER_HELP]: button(7),
  };
  app.controllerSetup = {
    bindingsFor: id => standard ? {[CONTROLLER_HELP]: button(16)} : id.includes('Joystick') ? stick : learned,
    isConfigured: () => true, dispose() {},
  };
  app._controllerFrame = connectedControllers(pads);
  return {
    app, menu, device: device(), setKey,
    set(name, pressed) {
      if (name === 'throttle' || name === 'brake') pads.axis('wheel', name === 'throttle' ? 1 : 2, pressed ? -1 : 1);
      else pads.button('wheel', wheelButtons[name], pressed);
    },
    tick() {
      app._controllerFrame = connectedControllers(pads);
      app._readMenuNavigation(app._controllerFrame, app.duel.state.stageTimeSec * 1000);
      app.advance(dt);
      menu.paint();
    },
    steer: amount => pads.axis('wheel', 0, amount),
    stick: (index, amount) => pads.axis('joystick', index, amount),
  };
}

// The headless fixture presents the same button markup and menu scope as the
// screen router. The game's navigator owns Confirm and Back in both input sets.
function mountCourseMenu(app) {
  const keys = new EventTarget();
  keys.matches = () => false;
  const doc = {defaultView: keys, activeElement: null};
  const owner = new AbortController();
  let scope = null, markup = '', nodes = [];
  const done = new Set();
  const result = {keys, done, actions: [], returned: null};
  const layer = {
    ownerDocument: doc,
    contains: element => nodes.includes(element),
    querySelector: selector => nodes.find(element => selector.includes(`"${element.action}"`)),
    querySelectorAll: () => nodes,
  };
  function click(action) {
    result.actions.push(action);
    if (action === 'resume') app.resume();
    else if (action === 'restart') app.requestNavigation('restart');
    else runControlCourseAction(app, action, {
      renderMenu: state => { assert.equal(state, app.duel.state); assert.equal(state.status, 'menu'); },
      showCourses: info => {
        result.returned = info;
        if (info.complete) done.add(info.id);
      },
    });
    paint();
  }
  function paint() {
    const screen = controlCourseScreen(app);
    const next = controlCourseModal(screen) ||
      (screen?.skip && !app.controlsHelpOpen ? '<button data-action="control-course-skip">Continue</button>' : '');
    if (next !== markup) {
      markup = next;
      doc.activeElement = null;
      nodes = [...markup.matchAll(/<button[^>]+data-action="([^"]+)"/g)].map(([,action]) => ({
        action, matches: () => false, closest: () => null, checkVisibility: () => true,
        setAttribute() {}, removeAttribute() {}, scrollIntoView() {},
        focus() { doc.activeElement = this; },
        click() { click(action); },
      }));
    }
    scope = markup ? controlCourseMenuScope(screen, layer, {
      back: () => app.togglePause(),
      closeYard: () => click('control-course-yard-close'),
    }) : null;
    app.menuNavigation.sync();
  }
  app.menuNavigation = createMenuNavigation(layer, () => scope, {signal: owner.signal});
  return Object.assign(result, {paint, button: action => nodes.find(node => node.action === action),
    dispose: () => owner.abort()});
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

function assertSentences(id, prompts, wheel) {
  const controls = wheel ? {
    throttle: /press the accelerator/i, brake: /press the brake pedal/i, right: /turn the wheel to the right/i,
    shiftUp: /pull the right paddle/i, shiftDown: /pull the left paddle/i, boost: /press wheel button 4/,
    camera: /press wheel button 8/i, pause: /press wheel button 9/i, help: /press wheel button 10/i,
    interact: /hold wheel button 5/, release: /let go of wheel button 5/i, confirm: /press wheel button 1/,
    back: /press wheel button 2/i, front: /press wheel button 16/i, rear: /press wheel button 15/i,
    shield: /press wheel button 17/i,
  } : {
    throttle: /press the up arrow key or W/i, brake: /press the down arrow key or S/i, right: /press the right arrow key/i,
    shiftUp: /press E/i, shiftDown: /press Q/i, boost: /press the space bar/,
    camera: /press C/i, pause: /press Esc or P/i, help: /press the slash key or H/i,
    interact: /hold F/, release: /let go of F/i, confirm: /press Enter/, back: /press Esc/i,
    front: /press 3/i, rear: /press 2/i, shield: /press 4/i,
  };
  const expected = {
    race: {
      accelerate: [controls.throttle, /to speed up/], brake: [controls.brake, /until it stops/],
      'first-bend': [controls.throttle, controls.right, /first bend/],
      'second-bend': [controls.throttle, controls.right, /sharper right turn/],
      'shift-up': [/^A low gear pulls hard from a stop\. A high gear lets the car go fast\./, controls.shiftUp],
      'shift-down': [controls.shiftDown, /back down a gear/], boost: [controls.throttle, controls.boost, /short burst/],
      camera: [controls.camera, /where you see the car from/],
      pause: [controls.pause, /same control again to return/],
      help: [/^The controls card lists every control\./, controls.help, /same control again to close it/],
    },
    scrapdome: {
      ramp: [controls.throttle, /slope that launches the car/], 'air-turn': [controls.right, controls.throttle, /to turn the car right while it is in the air/],
      'leave-car': [controls.brake, controls.interact, /step out/],
      'enter-car': [controls.release, controls.interact, /get back in/],
      'open-yard': [controls.pause, controls.confirm, /where you prepare your car/],
      'close-yard': [controls.back, /return to the car/],
    },
    weapons: {
      wreck: [/^Your car is parked for this course\./, /shoots short arrows/, controls.front, /third place/],
      'rear-weapon': [/oil slick in the second place/, controls.rear, /spill slippery oil/],
      'star-shield': [/Each weapon has its own control/, /without switching weapons/, controls.shield,
        /fourth place/, /protect the car from damage for a short time/],
      'moving-target': [controls.front, /hit the moving car/],
    },
  };
  for (const [step, patterns] of Object.entries(expected[id])) {
    for (const pattern of patterns) assert.match(prompts.get(step), pattern, `${id}: ${step}`);
  }
}

for (const wheel of [false, true]) {
  const setName = wheel ? 'wheel' : 'keyboard';
  test(`all three courses accept completed ${setName} actions`, () => {
    const input = makeApp(wheel);
    const {app, menu, set, tick, steer} = input;
    const begin = id => {
      const duel = app.duel, state = structuredClone(duel.state);
      const profile = structuredClone(app.profile), saved = [...saves], writes = saveWrites;
      const camera = app.cameraMode;
      assert(app.startControlCourse(id, input.device));
      const course = app.controlCourse;
      const steps = [], prompts = new Map();
      menu.paint();
      function readPrompt() {
        if (!course.stepId || prompts.has(course.stepId)) return;
        const screen = controlCourseScreen(app);
        assert.equal(screen.skip, false, course.stepId);
        assert.match(screen.text, /^[A-Z].*\.$/);
        prompts.set(course.stepId, screen.text);
        assert.deepEqual(app.profile, profile, `profile during ${id}`);
        assert.deepEqual([...saves], saved, `save during ${id}`);
        assert.equal(saveWrites, writes, `save writes during ${id}`);
      }
      readPrompt();
      const off = course.onChange((_state, event) => {
        if (event.controlCourseStep) {
          steps.push(event.controlCourseStep);
          readPrompt();
        }
      });
      return {course, prompts, finish() {
        assert(course.complete);
        assert.deepEqual(steps, CONTROL_COURSES[id].steps);
        assert.deepEqual([...prompts.keys()], steps);
        assertSentences(id, prompts, wheel);
        off();
        const stop = duel.onChange((restored, event) => {
          if (!event.menu) return;
          assert.equal(restored, duel.state);
          assert.equal(restored.status, 'menu');
          assert.equal(app.duel, duel);
          assert.equal(app.cameraMode, camera);
          menuEvent = true;
        });
        let menuEvent = false;
        tap(input, 'confirm');
        stop();
        assert(menuEvent, 'subscribers see the real menu state restored');
        assert.equal(menu.returned.id, id);
        assert.equal(menu.returned.complete, true);
        assert.equal(practiceCourseLabel({id, name: CONTROL_COURSES[id].name}, menu.done), CONTROL_COURSES[id].name + ' (Done)');
        assert.deepEqual(duel.state, state);
        assert.deepEqual(app.profile, profile, `profile after ${id}`);
        assert.deepEqual([...saves], saved, `save after ${id}`);
        assert.equal(saveWrites, writes, `save writes after ${id}`);
      }};
    };
    try {
      const race = begin('race');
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
      assert.equal(race.course.stepId, 'pause');
      assert.match(controlCourseScreen(app).text, /The game is paused.*again to return to the car/);
      assert.equal(race.course.state.paused, true);
      const clock = race.course.state.stageTimeSec;
      tick();
      assert.equal(race.course.state.stageTimeSec, clock);
      tap(input, 'pause');
      assert.equal(race.course.stepId, 'help');
      tap(input, 'help');
      assert(app.controlsHelpOpen);
      assert.equal(race.course.stepId, 'help');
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
      assert.match(controlCourseModal(controlCourseScreen(app)), /data-action="control-course-yard-open"/);
      tap(input, 'confirm');
      assert.equal(menu.actions.at(-1), 'control-course-yard-open');
      assert(scrap.course.yardOpen);
      tap(input, 'back');
      assert.equal(menu.actions.at(-1), 'control-course-yard-close');
      assert.equal(scrap.course.yardOpen, false);
      scrap.finish();

      const weapons = begin('weapons');
      const weaponState = weapons.course.state;
      const startingS = weaponState.s;
      set('throttle', true);
      steer(.8);
      for (let i = 0; i < 120; i++) tick();
      set('throttle', false);
      steer(0);
      assert.equal(weaponState.s, startingS, 'the weapons car is parked');
      tap(input, 'rear');
      assert(hazardsFor(weapons.course).some(hazard => hazard.kind === 'oil'), 'slot two fires early through the normal loadout');
      tap(input, 'shield');
      assert(weaponState.combat.shield > 0, 'slot four really activates the shield even during the wreck step');
      tap(input, 'ufo');
      assert.notEqual(weaponState.s, startingS, 'slot one really uses the UFO in the parked course');
      assert.equal(weapons.course.stepId, 'wreck', 'other slots cannot substitute for a front hit');
      set('front', true);
      tick();
      assert.equal(weapons.course.stepId, 'wreck', 'a shot cannot advance before it hits');
      set('front', false);
      finishStep(input, 'wreck');
      tap(input, 'rear');
      assert.equal(weapons.course.stepId, 'star-shield');
      assert(hazardsFor(weapons.course).some(hazard => hazard.kind === 'oil'));
      tap(input, 'shield');
      assert(weaponState.combat.shield > 0);
      assert.equal(weapons.course.stepId, 'moving-target');
      const targetStart = weapons.course.state.rival.s;
      for (let i = 0; i < 30; i++) tick();
      assert.notEqual(weapons.course.state.rival.s, targetStart);
      assert.equal(weapons.course.stepId, 'moving-target');
      tap(input, 'front');
      assert(weapons.course.state.combat.projectiles.length > 0, 'the moving-target checkpoint starts with a loaded crossbow');
      finishStep(input, 'moving-target');
      assert.equal(weapons.course.state.combat.hits, 2);
      weapons.finish();
    } finally { menu.dispose(); app.dispose(); }
  });
}

test('a wheel without a camera binding shows its own message and waits for Confirm', () => {
  const input = makeApp(true, {missing: 'car.camera-cycle'});
  const {app, menu} = input;
  try {
    assert(app.startControlCourse('race', input.device));
    const course = app.controlCourse;
    while (course.stepId !== 'camera') course.advanceStep(course.stepId);
    menu.paint();
    assert.deepEqual(controlCourseScreen(app).text,
      'This wheel has no control for changing the camera yet. You can set one up in Controller setup. Press wheel button 1 to pass this step.');
    tap(input, 'camera');
    assert.equal(course.stepId, 'camera');
    tap(input, 'confirm');
    assert.equal(menu.actions.at(-1), 'control-course-skip');
    assert.equal(course.stepId, 'pause');
  } finally { menu.dispose(); app.dispose(); }
});

test('skipping a missing prerequisite still leaves a reachable next step', () => {
  const input = makeApp(true, {missing: 'car.throttle'});
  const {app, menu} = input;
  try {
    assert(app.startControlCourse('race', input.device));
    menu.paint();
    tap(input, 'confirm');
    assert.equal(app.controlCourse.stepId, 'brake');
    assert.equal(controlCourseScreen(app).skip, false);
    input.set('brake', true);
    finishStep(input, 'brake');
  } finally { menu.dispose(); app.dispose(); }
});

test('the sentence form works for mouse controls and preserves the short rows', () => {
  assert.equal(helpBindingName('foot', ['fire'], {form: 'sentence'}), 'click the left mouse button');
  assert.equal(helpBindingName('foot', ['aim'], {form: 'sentence', gesture: 'hold'}), 'hold the right mouse button');
  assert.equal(helpBindingName('foot', ['fire']), 'Left click');
});

test('a real ramp jump on carried speed alone cannot finish the ramp step', () => {
  const input = makeApp(false);
  const {app, menu, tick} = input;
  try {
    assert(app.startControlCourse('scrapdome'));
    const course = app.controlCourse;
    course.resetCar(course.stageStart, 80);
    let peak = 0;
    for (let i = 0; i < 540; i++) {
      tick();
      peak = Math.max(peak, course.state.airHeight);
    }
    assert(peak >= .2, 'the native ramp launched the car');
    assert.equal(course.stepId, 'ramp', 'a launch without accelerator input is not credited');
  } finally { menu.dispose(); app.dispose(); }
});

test('an actual hit with a different weapon cannot pass either crossbow step', () => {
  const input = makeApp(false);
  const {app, menu, tick} = input;
  try {
    assert(app.startControlCourse('weapons'));
    const course = app.controlCourse;
    for (const step of ['wreck', 'moving-target']) {
      while (course.stepId !== step) course.advanceStep(course.stepId);
      for (let i = 0; i < 60; i++) tick();
      course.state.weaponLoadout[1] = 'bomb';
      const hits = course.state.combat.hits;
      tap(input, 'rear');
      const shot = course.state.combat.projectiles.find(projectile => projectile.kind === 'bomb');
      assert(shot);
      const target = course.course.groundAt(course.state.rival.s, course.state.rival.lateral);
      Object.assign(shot, {x: target.x, z: target.z, y: target.y + 1, vx: 0, vy: -1, vz: 0, age: 2});
      course.state.combat.projectiles = [shot];
      for (let i = 0; i < 10; i++) tick();
      assert(course.state.combat.hits > hits, 'the normal collision path credited a bomb hit');
      assert.equal(course.stepId, step);
      course.state.combat.cooldowns.bomb = 0;
    }
  } finally { menu.dispose(); app.dispose(); }
});

test('standard gamepad names describe stick motion and stick presses inside a sentence', () => {
  const {app, menu, device} = makeApp(false, {standard: true});
  const sentence = (context, action, bindings = {}) =>
    helpBindingName(context, [action], {device, controllers: [{pad: device, bindings}], form: 'sentence'});
  try {
    assert.equal(sentence('car', 'steerRight'), 'push the left stick to the right');
    assert.equal(sentence('foot', 'sprint'), 'press the left stick in');
    assert.equal(sentence('car', 'pause', {'car.pause': {kind: 'button', index: 8}}), 'press the Back button');
    assert.equal(sentence('car', 'shift-down'), 'press LB');
    assert(app.startControlCourse('race', device));
    const course = app.controlCourse;
    course.advanceStep('accelerate');
    app.controllerSetup.bindingsFor = () => ({'car.camera-cycle': {kind: 'button', index: 6}});
    assert.match(controlCourseScreen(app).text, /^This gamepad has no control for braking yet\./);
    assert.doesNotMatch(controlCourseScreen(app).text, /brake pedal/);
  } finally { menu.dispose(); app.dispose(); }
});

test('a wheel rebind names its assigned button instead of a paddle', () => {
  const {app, menu, device} = makeApp(true);
  const rightPaddle = app.controllerSetup.bindingsFor(device.id)['car.shift-up'];
  const label = binding => helpBindingName('car', ['shift-up'], {device, form: 'sentence',
    controllers: [{pad: device, bindings: {'car.shift-up': binding}}]});
  try {
    assert.equal(label(rightPaddle), 'pull the right paddle');
    assert.equal(label({kind: 'button', index: 8}), 'press wheel button 9');
  } finally { menu.dispose(); app.dispose(); }
});

const expectedPrompts = {
  'keyboard': {
    'foot-walk': 'Press W or the up arrow key to walk forward.',
    'look-up': 'Click the picture once so the mouse can turn the view. Move the mouse up to look up.',
    'foot-aim': 'Hold the right mouse button to aim at the target car ahead until the launcher finds it.',
    'foot-enter': 'Stand beside the parked car and hold F to climb in.',
    'heli-liftoff': 'Hold W to lift off and climb to about three metres above the pad. Let go when you reach that height and hold steady for five seconds.',
    'heli-hover': 'To hover is to stay in the same place in the air. Hold W to climb, then stay inside the circle and between two and five metres above the pad for ten seconds.',
    'heli-tilt': 'If the helicopter is on the ground, hold W to lift off. Then press the up arrow key to tip the helicopter forward in the air.',
    'heli-yaw': 'If the helicopter is on the ground, hold W to lift off. Then press D to turn the nose to the right.',
    'heli-carry': 'Hold W to lift off, then press the up arrow key to fly over the crate. Press H to hook it. Fly to the marked circle and hold S until the crate rests inside it. Press H again to let it go.',
    'heli-view': 'Press C to change where you see the helicopter from.',
  },
  'wheel and joystick': {
    'foot-walk': 'Press the accelerator gently to walk forward.',
    'look-up': 'Push the joystick forward to look up.',
    'foot-aim': 'Hold the thumb button to aim at the target car ahead until the launcher finds it.',
    'foot-enter': 'Stand beside the parked car and hold wheel button 5 to climb in.',
    'heli-liftoff': 'Move the slider forward from the middle to lift off and climb to about three metres above the pad. Move the slider back to the middle to hold your height.',
    'heli-hover': 'To hover is to stay in the same place in the air. Move the slider forward from the middle to climb, then stay inside the circle and between two and five metres above the pad for ten seconds.',
    'heli-tilt': 'If the helicopter is on the ground, move the slider forward from the middle to lift off. Then push the joystick forward to tip the helicopter forward in the air.',
    'heli-yaw': 'If the helicopter is on the ground, move the slider forward from the middle to lift off. Then twist the joystick to the right to turn the nose to the right.',
    'heli-carry': 'Move the slider forward from the middle to lift off, then push the joystick forward to fly over the crate. Squeeze the trigger to hook it. Fly to the marked circle and move the slider back from the middle until the crate rests inside it. Squeeze the trigger again to let it go.',
    'heli-view': 'Press up on the thumb switch to change where you see the helicopter from.',
  },
  'gamepad': {
    'foot-walk': 'Push the left stick up gently to walk forward.',
    'look-up': 'Push the right stick up to look up.',
    'foot-aim': 'Hold LT to aim at the target car ahead until the launcher finds it.',
    'foot-enter': 'Stand beside the parked car and hold X to climb in.',
    'heli-liftoff': 'Push the right stick up to lift off and climb to about three metres above the pad. Let go when you reach that height and hold steady for five seconds.',
    'heli-hover': 'To hover is to stay in the same place in the air. Push the right stick up to climb, then stay inside the circle and between two and five metres above the pad for ten seconds.',
    'heli-tilt': 'If the helicopter is on the ground, push the right stick up to lift off. Then push the left stick up to tip the helicopter forward in the air.',
    'heli-yaw': 'If the helicopter is on the ground, push the right stick up to lift off. Then push the right stick to the right to turn the nose to the right.',
    'heli-carry': 'Push the right stick up to lift off, then push the left stick up to fly over the crate. Press X to hook it. Fly to the marked circle and push the right stick down until the crate rests inside it. Press X again to let it go.',
    'heli-view': 'Press Y to change where you see the helicopter from.',
  },
};

for (const set of Object.keys(expectedPrompts)) {
  test(`every course step reads a full prompt on ${set}`, () => {
    const {app, menu, device} = makeApp(set === 'wheel and joystick',
      {paired: set === 'wheel and joystick', standard: set === 'gamepad'});
    try {
      for (const [id, {steps}] of Object.entries(CONTROL_COURSES)) {
        assert(app.startControlCourse(id, device));
        const course = app.controlCourse;
        for (const step of steps) {
          if (step === 'enter-car') course.state.onFoot = true;
          if (step === 'close-yard') course.yardOpen = true;
          const prompt = controlCourseScreen(app);
          assert.equal(prompt.skip, false, `${set} ${id} ${step}: ${prompt.text}`);
          assert.match(prompt.text, /^[A-Z].*\.$/, step);
          assert.doesNotMatch(prompt.text, /undefined|Press  |Press Left stick|press Left stick|Press Back to/);
          if (set === 'gamepad') assert.doesNotMatch(prompt.text, /arrow key|mouse button|wheel button|joystick/);
          if (set === 'wheel and joystick') assert.doesNotMatch(prompt.text, /arrow key|mouse button|the space bar/);
          if (expectedPrompts[set][step]) assert.equal(prompt.text, expectedPrompts[set][step], step);
          if (step === 'belt-draw') assert(course.footBeltAction('draw'));
          assert(course.advanceStep(step));
        }
        assert.equal(course.complete, true);
        assert(app.endControlCourse());
      }
    } finally { menu.dispose(); app.dispose(); }
  });
}

test('the on-foot course uses the native belt, fighter inputs, rockets and car entry', () => {
  const input = makeApp(false);
  const {app, menu, setKey, tick} = input;
  const original = app.duel, profile = structuredClone(app.profile), writes = saveWrites;
  try {
    assert(app.startControlCourse('foot'));
    const course = app.controlCourse;
    setKey('KeyW', true);
    finishStep(input, 'foot-walk');
    setKey('ShiftLeft', true);
    finishStep(input, 'foot-sprint');
    setKey('KeyW', false);
    setKey('ShiftLeft', false);
    setKey('KeyD', true);
    finishStep(input, 'foot-turn');
    setKey('KeyD', false);
    finishStep(input, 'look-up', () => { app._footPointer.lookY = -10; });
    finishStep(input, 'look-down', () => { app._footPointer.lookY = 10; });
    setKey('KeyE', true);
    finishStep(input, 'sidestep');
    setKey('KeyE', false);
    setKey('Space', true);
    finishStep(input, 'foot-jump');
    setKey('Space', false);
    setKey('KeyW', true);
    setKey('KeyF', true);
    finishStep(input, 'use-crate');
    assert.equal(course.state.combat.pickups.length, 0);
    assert(course.state.footWeapons.ammo > 1);
    setKey('KeyW', false);
    setKey('KeyF', false);
    setKey('KeyZ', true);
    setKey('KeyZ', false);
    finishStep(input, 'belt-draw');
    assert.equal(course.state.footWeapons.selected, 'rpg');
    app._footPointer.aim = true;
    finishStep(input, 'foot-aim');
    app._footPointer.fire = true;
    finishStep(input, 'foot-fire');
    assert.equal(course.state.combat.hits, 1);
    app._footPointer.fire = app._footPointer.aim = false;
    setKey('KeyZ', true);
    setKey('KeyZ', false);
    finishStep(input, 'belt-stow');
    assert.equal(course.state.footWeapons.selected, null);
    setKey('KeyF', true);
    finishStep(input, 'foot-enter');
    assert.equal(course.state.onFoot, false);
    assert(course.complete);
    assert(app.endControlCourse());
    assert.equal(app.duel, original);
    assert.deepEqual(app.profile, profile);
    assert.equal(saveWrites, writes);
  } finally { menu.dispose(); app.dispose(); }
});

test('the joystick looks up and down the way the course line says', () => {
  const input = makeApp(true, {paired: true});
  const {app, menu, device} = input;
  try {
    assert(app.startControlCourse('foot', device));
    const course = app.controlCourse;
    for (const step of ['foot-walk', 'foot-sprint', 'foot-turn']) assert(course.advanceStep(step));
    // Controller setup asks for "all the way back" first and stores it as the negative end; forward is the positive end.
    for (const [step, word, end] of [['look-up', 'forward', 1], ['look-down', 'back', -1]]) {
      assert.match(controlCourseScreen(app).text, new RegExp('push the joystick ' + word + ' to look', 'i'), step);
      input.stick(1, end);
      finishStep(input, step);
      input.stick(1, 0);
    }
  } finally { menu.dispose(); app.dispose(); }
});

test('a course restarted with a mouse click keeps the controller it was started on', () => {
  const {app, menu, device} = makeApp(true);
  try {
    assert(app.startControlCourse('race', device));
    // A click anywhere gives the keyboard's names until the controller is used again; the course still knows its own set.
    app.activePromptDevice = null;
    assert.equal(app.restart(), true);
    assert.equal(app.controlCourse.practiceDevice, device);
    assert.equal(app.activePromptDevice, device);
  } finally { menu.dispose(); app.dispose(); }
});

test('unknown controllers get an action-based missing-control message', () => {
  const {app, menu} = makeApp(false);
  const pad = {id: 'Unknown USB device', mapping: '', index: 3, connected: true, axes: [], buttons: []};
  try {
    app._controllerFrame = [pad];
    assert(app.startControlCourse('race', pad));
    assert.equal(controlCourseScreen(app).text,
      'This controller has no control for accelerating yet. You can set one up in Controller setup. Choose Continue to pass this step.');
  } finally { menu.dispose(); app.dispose(); }
});

test('the flight course plays all four native lessons and practises real water, autopilot and camera actions', () => {
  const input = makeApp(false);
  const {app, menu, setKey, tick} = input;
  const original = app.duel, profile = structuredClone(app.profile), writes = saveWrites;
  const lessons = [];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  try {
    assert(app.startControlCourse('heli'));
    const course = app.controlCourse, flight = app.heliSession;
    assert.equal(course.flight, flight);
    setKey('KeyW', true);
    for (let i = 0; i < 42; i++) tick();
    setKey('KeyW', false);
    assert(flight.view().heli.y > flight.view().zone.y, 'the live keyboard input lifts the helicopter');
    let climbed = false;
    for (let i = 0; i < 18000 && course.stepId !== 'heli-view'; i++) {
      const {heli, lesson, zone, load} = flight.view();
      const step = course.stepId;
      let target = {x: zone.x, z: zone.z, y: zone.y + 3.2};
      let yaw = 0, pour = false, tilt = 0;
      if (step === 'heli-landing') {
        climbed ||= heli.y - zone.y > 2.8;
        if (climbed) target.y = zone.y - 2;
      }
      if (step === 'heli-tilt' && heli.y - zone.y > 1) tilt = .4;
      if (step === 'heli-yaw') yaw = .8;
      if (step === 'heli-carry') {
        if (!load.hooked) {
          target = {x: load.x, z: load.z, y: load.y + 15.3};
          if (flight.hookGuide()?.ready) flight.hookKey();
        } else {
          const distance = Math.hypot(heli.x - lesson.target.x, heli.z - lesson.target.z);
          target = {...lesson.target, y: lesson.target.y + (distance < 3 ? 14 : 28)};
          if (load.onGround && distance < 3 && Math.hypot(load.x - lesson.target.x, load.z - lesson.target.z) < 3)
            flight.hookKey();
        }
      }
      if (step === 'heli-pour') { target = heli; pour = true; }
      if (step === 'heli-autopilot') {
        setKey('KeyP', true);
        setKey('KeyP', false);
        continue;
      }

      // Small flight inputs settle at the instructor's actual pad and crate
      // ring. Every pass still comes from the session's normal lesson rules.
      const forward = [Math.sin(heli.heading), Math.cos(heli.heading)];
      const ax = (clamp((target.x - heli.x) * .38, -12, 12) - heli.vx) * .23;
      const az = (clamp((target.z - heli.z) * .38, -12, 12) - heli.vz) * .23;
      const events = stepFlightPractice(course, {
        lift: clamp((target.y - heli.y) * .34 - heli.vy * .18, -.85, 1),
        pitch: clamp(forward[0] * ax + forward[1] * az, -.65, .65) + tilt,
        roll: clamp(-forward[1] * ax + forward[0] * az, -.65, .65), yaw, pour,
      });
      for (const event of events) if (event.type === 'lessonPassed') lessons.push(event.lesson);
      app._heliEvents(events);
    }
    assert.deepEqual(lessons, ['liftoff', 'hover', 'landing', 'carry']);
    assert.equal(course.stepId, 'heli-view');
    assert(flight.view().bucket.water < 100);
    assert(flight.autopilotOn);
    tap(input, 'camera');
    assert.equal(app.heliCamera, 1);
    assert(course.complete);
    assert.deepEqual(app.profile, profile);
    assert.equal(saveWrites, writes);
    assert(app.endControlCourse());
    assert.equal(app.duel, original);
    assert.equal(app.heliSession, null);
    assert.deepEqual(app.profile, profile);
    assert.equal(saveWrites, writes);
  } finally { menu.dispose(); app.dispose(); }
});

test('an early rocket damages the aim target and the fire step starts with a fresh target and loaded launcher', () => {
  const input = makeApp(false), {app, menu, setKey, tick} = input;
  try {
    assert(app.startControlCourse('foot'));
    const course = app.controlCourse, {state} = course;
    while (course.stepId !== 'belt-draw') assert(course.advanceStep(course.stepId));
    setKey('KeyZ', true);
    setKey('KeyZ', false);
    finishStep(input, 'belt-draw');
    const damaged = state.rival, fullArmor = damaged.armor;
    app._footPointer.fire = true;
    tick();
    app._footPointer.fire = false;
    const earlyRocket = state.combat.projectiles.find(p => p.kind === 'rpg');
    assert(earlyRocket);
    assert.equal(earlyRocket.targetIndex, null);
    for (let i = 0; i < 240 && state.combat.hits === 0; i++) tick();
    assert.equal(state.combat.hits, 1);
    assert(damaged.armor < fullArmor && !damaged.wrecked);
    assert.equal(state.footWeapons.ammo, 0);
    assert.equal(course.stepId, 'foot-aim');

    app._footPointer.aim = true;
    finishStep(input, 'foot-aim');
    assert.equal(course.stepId, 'foot-fire');
    assert.notEqual(state.rival, damaged);
    assert.equal(state.rival.armor, fullArmor);
    assert(!state.rival.wrecked && !state.rival.combatWrecking);
    assert.equal(state.footWeapons.ammo, footRocketCapacity(state));
    assert.equal(state.combat.projectiles.length, 0);
    for (let i = 0; i < 120; i++) tick();
    assert.equal(course.stepId, 'foot-fire', 'the hit from aiming earns no credit in the fire step');
    app._footPointer.fire = true;
    finishStep(input, 'foot-fire');
    assert.equal(state.combat.hits, 2);
  } finally { menu.dispose(); app.dispose(); }
});

test('aim and fire ask for the bound draw control after putting the launcher away', () => {
  const input = makeApp(false), {app, menu, setKey, tick} = input;
  const belt = () => { setKey('KeyZ', true); setKey('KeyZ', false); tick(); };
  try {
    assert(app.startControlCourse('foot'));
    const course = app.controlCourse;
    while (course.stepId !== 'belt-draw') assert(course.advanceStep(course.stepId));
    belt();
    finishStep(input, 'belt-draw');
    for (const step of ['foot-aim', 'foot-fire']) {
      belt();
      assert.equal(course.state.footWeapons.selected, null);
      assert.equal(controlCourseScreen(app).text, 'Press Z to take out the rocket launcher.');
      app._footPointer.aim = true;
      for (let i = 0; i < 180; i++) tick();
      assert.equal(course.stepId, step);
      belt();
      assert.equal(course.state.footWeapons.selected, 'rpg');
      if (step === 'foot-fire') {
        assert.match(controlCourseScreen(app).text, /click the left mouse button to fire a rocket/);
        for (let i = 0; i < 40; i++) tick();
      }
      finishStep(input, step, () => { if (step === 'foot-fire') app._footPointer.fire = true; });
    }
  } finally { menu.dispose(); app.dispose(); }
});

test('a left turn earns no credit for the right-turn exercise', () => {
  const input = makeApp(false), {app, menu, setKey, tick} = input;
  try {
    assert(app.startControlCourse('foot'));
    const course = app.controlCourse;
    assert(course.advanceStep('foot-walk'));
    assert(course.advanceStep('foot-sprint'));
    const yaw = course.state.fighter.yaw;
    setKey('KeyA', true);
    for (let i = 0; i < 24; i++) tick();
    setKey('KeyA', false);
    assert(course.state.fighter.yaw - yaw > .11);
    assert.equal(course.stepId, 'foot-turn');
    assert.equal(course.footProgress, 0);
    setKey('KeyD', true);
    finishStep(input, 'foot-turn');
    assert.equal(course.stepId, 'look-up');
  } finally { menu.dispose(); app.dispose(); }
});

test('aim and fire draw the actual belt cycle instruction for another item', () => {
  for (const paired of [false, true]) {
    const {app, menu, device} = makeApp(paired, {paired});
    try {
      if (paired) app.controllerSetup.bindingsFor(device.id)['foot.belt:next'] = {kind: 'button', index: 6};
      assert(app.startControlCourse('foot', device));
      const course = app.controlCourse;
      while (course.stepId !== 'foot-aim') assert(course.advanceStep(course.stepId));
      for (const step of ['foot-aim', 'foot-fire']) {
        course.state.footWeapons.belt.choice = 'wrench';
        course.state.footWeapons.selected = 'wrench';
        menu.paint();
        const lead = paired ? 'Press wheel button 7' : 'Press ]';
        assert.equal(controlCourseScreen(app).text, lead + ' until you take out the rocket launcher.');
        assert(course.advanceStep(step));
      }
    } finally { menu.dispose(); app.dispose(); }
  }
});

test('a rebound helicopter camera names its button instead of the joystick thumb switch', () => {
  const {app, menu, device} = makeApp(true, {paired: true});
  try {
    assert(app.startControlCourse('heli', device));
    const course = app.controlCourse;
    while (course.stepId !== 'heli-view') assert(course.advanceStep(course.stepId));
    assert.equal(controlCourseScreen(app).text, expectedPrompts['wheel and joystick']['heli-view']);
    const camera = () => controlsHelp(app.duel, promptControlOptions(app)).rows.find(([, what]) => what === 'Change camera')[0];
    assert.equal(camera(), 'Thumb switch up');
    const stick = app._controllerFrame.find(pad => pad.id.includes('Joystick'));
    app.controllerSetup.bindingsFor(stick.id)['heli.heli-camera'] = {kind: 'button', index: 4};
    assert.equal(controlCourseScreen(app).text, 'Press joystick button 5 to change where you see the helicopter from.');
    assert.equal(camera(), 'Joystick button 5');
  } finally { menu.dispose(); app.dispose(); }
});

test('the practice lesson panel gives key-free goals and release guidance', () => {
  const {app, menu, device} = makeApp(true, {paired: true});
  try {
    assert(app.startControlCourse('heli', device));
    const course = app.controlCourse;
    while (course.stepId !== 'heli-carry') assert(course.advanceStep(course.stepId));
    const view = app.heliView();
    const ready = {...view, lesson: {...view.lesson, guidance: {ready: true}}};
    const keys = {hook: 'Joystick button 1'};
    const practice = lessonsMarkup(ready, [], {keys});
    assert.match(practice, /Hook the crate, carry it to the yellow circle/);
    assert.match(practice, /On the mark\. Release the hook\./);
    assert.doesNotMatch(practice, /\(H\)|Joystick button 1|Stop the lesson/);
    const released = lessonsMarkup({...ready, controlPractice: false}, []);
    assert.match(released, /Hook the crate \(H\).*let go \(H\)/);
    assert.match(released, /Press H to let go\./);
    assert.match(released, /Stop the lesson/);
  } finally { menu.dispose(); app.dispose(); }
});

test('the practice helicopter cannot open the pilot map, set a destination or cruise', () => {
  const input = makeApp(false), {app, menu, setKey, tick} = input;
  app.duel.featureFlags = createFeatureFlags({storage: null, qa: true,
    overrides: {'control-courses': true, 'controls-setup': true, 'pilot-map': true}});
  try {
    assert(app.startControlCourse('heli'));
    const course = app.controlCourse, flight = course.flight;
    assert.equal(app._switches().enabled('pilot-map'), true);
    const destination = Object.keys(HELI_DESTINATIONS).find(id => id !== HOME_COURSE);
    assert(destination, 'use a real released destination');
    assert.equal(app.heliMapAvailable(), false);
    setKey('KeyN', true);
    setKey('KeyN', false);
    assert.equal(app.heliMapOpen, false);
    assert.equal(app.setHeliMap(true), false);
    assert.equal(app.heliMapPick(destination), false);
    assert.equal(app.heliSetDestination(destination), false);
    assert.equal(flight.setDestination(destination), false);
    assert.equal(flight.acceptCruise(), false);
    setKey('Enter', true);
    setKey('Enter', false);
    assert.equal(flight.view().destination, null);
    assert.equal(flight.view().cruiseOffered, false);
    while (course.stepId !== 'heli-autopilot') assert(course.advanceStep(course.stepId));
    setKey('KeyP', true);
    setKey('KeyP', false);
    for (let i = 0; i < 120; i++) tick();
    assert(flight.autopilotOn);
    assert.equal(flight.view().courseId, HOME_COURSE);
    assert.equal(flight.view().destination, null);
  } finally { menu.dispose(); app.dispose(); }
});

// The actual helicopter UI paints into these in-memory nodes.
function practiceHeliHud(app) {
  const nodes = new Map();
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      innerHTML: '', textContent: '', dataset: {}, style: {}, setAttribute() {},
      querySelector: name => name.startsWith('.heli-') && !name.includes(' ') ? node(name) : null,
      addEventListener() {}, removeEventListener() {}, remove() {},
    });
    return nodes.get(selector);
  }
  const host = {ownerDocument: {createElement: () => node('section')}, append() {}};
  return {ui: createHeliUi({host, app}), node};
}

test('the practice HUD draws an actual airborne engine-out warning with live bindings', () => {
  const {app, menu, device, setKey} = makeApp(true, {paired: true});
  const {ui, node} = practiceHeliHud(app);
  try {
    assert(app.startControlCourse('heli'));
    const course = app.controlCourse;
    const world = {course: course.course, ground: groundFromCourse(course.course)};
    const flight = createHeliSession({enabled: true, controlPractice: true, mode: 'assisted',
      profile: {credits: 0, heli: {...createHeli(), fuelKg: .8}}, loadCourse: () => world});
    course.flight = app.heliSession = flight;
    flight.start();
    let exhausted = false;
    for (let i = 0; i < 1200 && !exhausted; i++) {
      const events = stepFlightPractice(course, {lift: 1});
      exhausted = events.some(event => event.type === 'engineOut');
      app._heliEvents(events);
    }
    assert(exhausted && !flight.view().heli.onGround, 'the practice rules ran out of fuel in the air');
    ui.update(1);
    assert.match(node('.heli-radio').innerHTML, /Engine out! Lower the collective and glide\. Pull up on W just before the ground\./);
    app.heliClimbKey = 'KeyI';
    app.activePromptDevice = device;
    setKey('KeyI', true);
    assert.equal(app.activePromptDevice, null, 'using the rebound key selects keyboard prompts');
    setKey('KeyI', false);
    ui.update(1.05);
    assert.match(node('.heli-radio').innerHTML, /Engine out! Lower the lift and glide\. Hold I just before the ground\./);
    app.heliClimbKey = undefined;
    app.activePromptDevice = device;
    ui.update(1.1);
    assert.match(node('.heli-radio').innerHTML, /Move the slider forward just before the ground\./);
    const stick = app._controllerFrame.find(pad => pad.id.includes('Joystick'));
    const bindingFor = app.controllerSetup.bindingsFor;
    const rebind = {...bindingFor(stick.id), 'heli.liftUp': {kind: 'button', index: 4}};
    app.controllerSetup.bindingsFor = id => id === stick.id ? rebind : bindingFor(id);
    app.activePromptDevice = stick;
    ui.update(1.15);
    assert.match(node('.heli-radio').innerHTML, /Hold joystick button 5 just before the ground\./);
    const pad = {id: 'Proof gamepad', index: 7, mapping: 'standard', connected: true};
    app._controllerFrame = [pad];
    app.activePromptDevice = pad;
    ui.update(1.17);
    assert.match(node('.heli-radio').innerHTML, /Push the right stick up just before the ground\./);
    app._controllerFrame = [];
    ui.update(1.2);
    assert.match(node('.heli-radio').innerHTML, /Pull up on W just before the ground\./);
  } finally { ui.dispose(); menu.dispose(); app.dispose(); }
});

test('crash, pause, restart and return to the course list stay free and leave career saves alone', () => {
  const input = makeApp(false), {app, menu, tick} = input;
  const {ui, node} = practiceHeliHud(app);
  const original = app.duel;
  app.profile = {...app.profile, credits: 1234};
  const profile = structuredClone(app.profile), saved = [...saves], writes = saveWrites;
  const checkCareer = () => {
    assert.deepEqual(app.profile, profile);
    assert.deepEqual([...saves], saved);
    assert.equal(saveWrites, writes);
  };
  const checkHud = () => {
    ui.update();
    assert.doesNotMatch(node('.heli-top').innerHTML, /CREDITS/i);
    assert.doesNotMatch(node('.heli-controls').innerHTML, /data-heli-(?:fuel|map|destination)/);
    assert.doesNotMatch(node('.heli-notices').innerHTML, /credits|first tank is free|forgiven/i);
  };
  try {
    assert(app.startControlCourse('heli'));
    const first = app.controlCourse, flight = app.heliSession;
    checkHud();
    checkCareer();
    for (let i = 0; i < 240; i++) tick();
    assert(flight.view().heli.fuelKg < 400, 'the idling helicopter has room for fuel');
    assert.equal(app.heliBuyFuel().ok, false);
    checkHud();
    let crash;
    for (let i = 0; i < 600 && !crash; i++) {
      const tilt = i < 75 ? 0 : .85;
      const events = stepFlightPractice(first, {lift: i < 130 ? .85 : -1, pitch: tilt, roll: tilt});
      crash = events.find(e => e.type === 'crashed');
      app._heliEvents(events);
    }
    assert(crash, 'the real flight rules crash the practice helicopter');
    ui.update();
    assert.match(node('.heli-radio').innerHTML, /Back to the pad\. Try that step again\./);
    assert.doesNotMatch(node('.heli-radio').innerHTML, /fix her up/i);
    assert.equal(flight.phase, 'crashed');
    assert(!app.heliLog.some(event => event.type === 'charged' || event.type === 'fuelBought'));
    assert.match(node('.heli-top').innerHTML, /ALTITUDE/);
    checkHud();
    checkCareer();
    tap(input, 'pause');
    assert(first.state.paused);
    for (let i = 0; i < 120; i++) tick();
    assert.equal(flight.phase, 'crashed');
    checkCareer();
    assert(menu.button('restart'), 'the paused course offers a restart');
    menu.button('restart').click();
    assert.notEqual(app.controlCourse, first);
    assert.equal(app.controlCourse.stepId, 'heli-liftoff');
    assert.equal(app.heliSession.phase, 'flying');
    checkHud();
    checkCareer();
    tap(input, 'pause');
    menu.button('control-course-setup').click();
    assert.deepEqual(menu.returned, {id: 'heli', device: null, complete: false});
    assert.equal(app.heliSession, null);
    assert.equal(app.duel, original);
    checkCareer();
  } finally { ui.dispose(); menu.dispose(); app.dispose(); }
});

test('a practice landing at an owned course cannot start a career race', () => {
  const {app, menu} = makeApp(false);
  const {ui, node} = practiceHeliHud(app);
  try {
    app.profile = {...app.profile, courses: {version: 1, unlocked: [HOME_COURSE]}};
    assert(isCourseUnlocked(app.profile, HOME_COURSE));
    const profile = structuredClone(app.profile), writes = saveWrites;
    assert(app.startControlCourse('heli'));
    const practice = app.controlCourse;
    assert(app.heliSession.stopLesson());
    const view = ui.update();
    assert(view.heli.onGround && !view.lesson);
    assert.equal(node('.heli-arrival-host').innerHTML, '');
    assert.equal(app.heliLanded('race'), false);
    assert.equal(app.controlCourse, practice);
    assert.deepEqual(app.profile, profile);
    assert.equal(saveWrites, writes);
  } finally { ui.dispose(); menu.dispose(); app.dispose(); }
});

test('a released helicopter session keeps the instructor lesson order and refuses practice checkpoints', () => {
  const {app, menu} = makeApp(false);
  try {
    assert(app.startControlCourse('heli'));
    const course = app.duel.course, ground = groundFromCourse(course);
    const session = createHeliSession({enabled: true, profile: {credits: 1234}, loadCourse: () => ({course, ground})});
    session.start();
    assert.equal(session.view().controlPractice, undefined);
    const before = session.fingerprint();
    assert.equal(session.practiceAtHome('carry'), false);
    assert.deepEqual(session.startLesson('carry'), {ok: false, reason: 'That lesson is not open yet.'});
    assert.equal(session.fingerprint(), before);
    assert(session.startLesson('liftoff').ok);
  } finally { menu.dispose(); app.dispose(); }
});


test('a session can configure Climb without taking another flight shortcut or saving settings', () => {
  const previous = window.location.search;
  const writes = saveWrites;
  try {
    window.location.search = '?heli-climb=KeyI';
    const accepted = new App();
    try { assert.equal(accepted.heliClimbKey, 'KeyI'); }
    finally { accepted.dispose(); }
    window.location.search = '?heli-climb=KeyH';
    const reserved = new App();
    try { assert.equal(reserved.heliClimbKey, undefined, 'H is still reserved for hook and pour'); }
    finally { reserved.dispose(); }
    assert.equal(saveWrites, writes);
  } finally { window.location.search = previous; }
});
