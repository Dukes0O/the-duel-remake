import assert from 'node:assert/strict';
import test from 'node:test';
import {createPretendPads} from './pretend-pads.mjs';
import {App} from '../src/app.js';
import {createHeliState, HELI_STEP, stepHeli} from '../src/heli/heli-flight.js';
import {
  connectedControllers, CONTROLLER_INPUT_STORAGE_KEY, controllerActionAmount, createControlCapture, createSetupOffer,
  loadMachineInput, MENU_BACK, MENU_CONFIRM, migrateMachineInput, readControllerSettings, saveControllerBinding, setupComplete,
} from '../src/input-setup.js';

function memoryStorage(entries = []) {
  const rows = new Map(entries);
  return {
    getItem: key => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, value),
    removeItem: key => rows.delete(key),
  };
}

test('each unconfigured device can open setup and replace a wrong raw button before keeping it', () => {
  const storage = memoryStorage();
  const devices = createPretendPads();
  const offer = createSetupOffer();
  const current = () => connectedControllers(devices);
  devices.connect('wheel');
  devices.connect('joystick');
  assert.equal(current().length, 2);
  const needsSetup = pad => !setupComplete(readControllerSettings(storage).devices.get(pad.id));
  for (const [kind, index] of [['joystick', 1], ['wheel', 0]]) {
    const pad = () => current()[index];
    assert.equal(offer(current(), 0, needsSetup), null);
    devices.button(kind, 9, true);
    assert.equal(offer(current(), 20, needsSetup)?.id, pad().id, 'any button starts that device, including the second one');

    let capture = createControlCapture(pad());
    assert.equal(capture.update(pad()), null);
    assert.equal(capture.candidate, null, 'opening press is not learned');
    devices.button(kind, 9, false);
    capture.update(pad());

    function tryButton(number) {
      devices.button(kind, number, true);
      const result = capture.update(pad());
      devices.button(kind, number, false);
      assert.equal(capture.update(pad()), null);
      return result;
    }
    assert.equal(tryButton(1), null);
    assert.equal(capture.candidate.index, 1);
    assert.equal(tryButton(6), null);
    assert.equal(capture.candidate.index, 6);
    assert.equal(readControllerSettings(storage).devices.has(pad().id), false);
    devices.button(kind, 6, true);
    assert.equal(saveControllerBinding(pad().id, MENU_CONFIRM, capture.update(pad()), storage), true);
    capture = createControlCapture(pad());
    assert.equal(capture.update(pad()), null, 'held Confirm does not turn into Back');
    devices.button(kind, 6, false);
    capture.update(pad());
    assert.equal(tryButton(4), null);
    const back = tryButton(4);
    assert.equal(saveControllerBinding(pad().id, MENU_BACK, back, storage), true);
    assert.equal(saveControllerBinding(pad().id, MENU_BACK, {kind: 'button', index: 6}, storage), false);
    assert.deepEqual(readControllerSettings(storage).devices.get(pad().id), {
      [MENU_CONFIRM]: {kind: 'button', index: 6}, [MENU_BACK]: back,
    });

    offer(current(), 40, needsSetup);
    devices.button(kind, 2, true);
    assert.equal(offer(current(), 100, needsSetup), null, 'configured controller waits for a hold');
    assert.equal(offer(current(), 5099, needsSetup), null);
    assert.equal(offer(current(), 5100, needsSetup)?.id, pad().id);
    assert.equal(offer(current(), 5500, needsSetup), null, 'hold opens only once');
    devices.button(kind, 2, false);
  }
  assert.equal(readControllerSettings(storage).devices.size, 2);
  devices.disconnect('wheel');
  assert.deepEqual(current().map(pad => pad.index), [3]);
});

test('signed calibration learns each end and orientation; a pedal learns its resting end', () => {
  const devices = createPretendPads();
  devices.connect('wheel');
  const wheel = () => connectedControllers(devices)[0];
  const signed = createControlCapture(wheel(), {signed: true});
  const steer = value => { devices.axis('wheel', 0, value); return signed.update(wheel()); };
  assert.equal(steer(.1), null);
  assert.equal(signed.candidate, null, 'small motion is ignored');
  assert.equal(steer(.45), null);
  assert.equal(signed.phase, 'opposite');
  steer(.9);
  steer(-.4);
  assert.equal(signed.phase, 'verify');
  steer(-.75);
  steer(0);
  const binding = steer(.5);
  assert.deepEqual(binding, {kind: 'axis', index: 0, center: 0, negative: .9, positive: -.75});
  devices.axis('wheel', 0, -.75);
  assert.equal(controllerActionAmount(wheel(), binding), 1);
  devices.axis('wheel', 0, .9);
  assert.equal(controllerActionAmount(wheel(), binding), -1);

  const pedal = createControlCapture(wheel());
  const accelerate = value => { devices.axis('wheel', 1, value); return pedal.update(wheel()); };
  accelerate(.5);
  accelerate(-1);
  accelerate(1);
  const acceleration = accelerate(0);
  assert.deepEqual(acceleration, {kind: 'axis', index: 1, center: 1, positive: -1});
  assert.ok(controllerActionAmount(wheel(), acceleration) > .4 && controllerActionAmount(wheel(), acceleration) < .5);
});

test('pedal calibration ignores a wake-up jump and learns both pedal directions from full travel', () => {
  for (const resting of [-1, 1]) {
    const pad = {axes: [-1, 0], buttons: []};
    const capture = createControlCapture(pad, {travel: 'pedal', restingAxes: [0, 0]});
    let now = 0;
    const move = value => {
      pad.axes[1] = value;
      now += 200;
      return capture.update(pad, now);
    };
    pad.axes[0] = 0;
    assert.equal(move(0), null, 'letting the wheel return to center does not select it');
    assert.equal(capture.candidate, null);
    assert.equal(move(resting), null, 'the first jump exposes the resting end');
    assert.equal(move(resting), null, 'waiting at rest does not learn a press');
    assert.equal(move(0), null);
    assert.equal(move(-resting), null);
    assert.equal(move(-resting), null, 'holding the pedal down does not save it');
    assert.equal(move(0), null);
    assert.equal(move(resting), null);
    assert.equal(move(resting), null, 'the first full movement still has to be verified');
    assert.equal(capture.phase, 'travel-verify');
    assert.equal(move(-resting), null);
    assert.equal(move(resting), null);
    const binding = move(resting);
    assert.deepEqual(binding, {kind: 'axis', index: 1, center: resting, positive: -resting});
    assert.equal(controllerActionAmount(pad, binding), 0);
    pad.axes[1] = -resting;
    assert.equal(controllerActionAmount(pad, binding), 1);
  }
});

test('standard drive and edge actions can come from different connected pads', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  app.setInputContext('car');
  const standard = (id, index, axes, held) => ({
    id, index, axes, connected: true, mapping: 'standard',
    buttons: Array.from({length: 16}, (_, button) => ({value: held[button] ?? 0, pressed: Boolean(held[button])})),
  });
  const actions = [];
  app._inputAction = action => actions.push(action);
  app.audio.unlock = () => {};
  const left = standard('two-stick A', 0, [.75], {3: 1});
  const right = standard('two-stick B', 3, [0], {3: 1, 7: .6, 12: 1});
  app._controllerFrame = [left, right];
  const input = app._readGamepad();
  assert.equal(input.throttle, .6, 'pedal amount can come from the second standard pad');
  assert.ok(input.steer > .7, 'steering still comes from the first pad');
  assert.deepEqual(actions, ['camera-cycle', 'weapon:ufo'], 'the same edge on both pads dispatches once');
  app._readGamepad();
  assert.equal(actions.length, 2, 'holding either pad does not repeat an edge');
  app._controllerFrame = [right];
  assert.equal(app._readGamepad().steer, 0, 'unplugging the first pad clears its controls');
});

test('carry over the old settings outside career storage and retire the old key only after verifying the write', () => {
  const key = 'duel_machine_input_v1';
  const legacy = {deviceId: 'Pretend T.16000M Joystick', axes: {swing: 2, boom: 1}};
  const storage = memoryStorage([[key, JSON.stringify(legacy)], ['the-duel-players-v1', 'unchanged']]);
  const failedStorage = {...storage, setItem() { throw new Error('write blocked'); }};
  migrateMachineInput(failedStorage);
  assert.deepEqual(loadMachineInput(storage), legacy);
  assert.equal(storage.getItem(CONTROLLER_INPUT_STORAGE_KEY), null);

  const {devices} = migrateMachineInput(storage);
  assert.deepEqual(devices.get(legacy.deviceId)['machine.swing'],
    {kind: 'axis', index: 2, center: 0, negative: -1, positive: 1});
  assert.equal(storage.getItem(key), null);
  assert.deepEqual(loadMachineInput(storage), legacy);
  assert.equal(storage.getItem('the-duel-players-v1'), 'unchanged');
  assert.doesNotMatch(CONTROLLER_INPUT_STORAGE_KEY, /^(the-duel-|duel_)/);
  assert.deepEqual(migrateMachineInput(storage).devices, devices);
});

test('the learned wheel bypasses key ramps, both pedals are proportional, and the slider sets collective', t => {
  // The headless app has no animation frame to cancel when it closes.
  const previousCancel = globalThis.cancelAnimationFrame;
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    if (previousCancel) globalThis.cancelAnimationFrame = previousCancel;
    else delete globalThis.cancelAnimationFrame;
  });
  const dt = 1 / 120;
  const devices = createPretendPads();
  devices.connect('wheel');
  devices.connect('joystick');
  const [wheel, joystick] = connectedControllers(devices);
  const storage = memoryStorage();
  const steering = {kind: 'axis', index: 0, center: .1, negative: 1, positive: -.9};
  const save = (pad, name, binding) => assert.ok(saveControllerBinding(pad.id, name, binding, storage));
  save(wheel, 'car.steering', steering);
  save(wheel, 'car.throttle', {kind: 'axis', index: 1, center: 1, positive: -1});
  save(wheel, 'car.brake', {kind: 'axis', index: 2, center: 1, positive: -1});
  save(joystick, 'machine.bucket', {kind: 'axis', index: 3, center: -1, positive: 1});
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  app.controllerSetup = {bindingsFor: id => readControllerSettings(storage).devices.get(id), dispose() {}};
  app.duel.startCampaign({mode: 'timetrial', car: 'falcone_f42', difficulty: 'casual', startStage: 0, seed: 1989});
  const state = app.duel.state;
  Object.assign(state, {status: 'racing', countdown: 0, speedMph: 65});
  function sample() {
    app._controllerFrame = connectedControllers(devices);
    app._applyInput(dt);
    return state.input;
  }
  function close(actual, expected) { assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' vs ' + expected); }
  try {
    devices.axis('wheel', 0, .1);
    assert.equal(sample().steer, 0);
    devices.axis('wheel', 0, .109);
    close(sample().steer, -.025); // A 4.5-degree left turn is already visible.
    devices.axis('wheel', 0, -.1);
    devices.axis('wheel', 1, 0);
    devices.axis('wheel', 2, .5);
    close(sample().steer, .5); // A 90-degree right turn is half of the default lock.
    close(state.input.throttle, .5);
    close(state.input.brake, .25);
    devices.axis('wheel', 0, 1);
    assert.equal(sample().steer, -1);
    devices.axis('wheel', 0, -.3);
    close(sample().steer, 1);

    // Trace a step at road speed through the real input adapter and physics.
    const trace = [];
    for (let tick = 1; tick <= 30; tick++) {
      sample();
      app.duel.step(dt);
      if ([1, 5, 12, 15, 30].includes(tick)) trace.push([tick, state.input.steer, +state.steerVisual.toFixed(4)]);
    }
    assert.ok(trace.every(([, command]) => Math.abs(command - 1) < 1e-9));
    assert.ok(trace[0][2] > 0 && trace[0][2] < .5 && trace[2][2] > .9 && trace.at(-1)[2] > .99);
    console.log('65 mph wheel step at 120 Hz [tick, command, filtered steering]', JSON.stringify(trace));

    save(wheel, 'car.steering', {...steering, travelDegrees: 540, lockDegrees: 540});
    close(sample().steer, .4);
    devices.axis('wheel', 1, 1);
    devices.axis('wheel', 2, -1);
    devices.axis('wheel', 0, .1);
    for (let i = 0; i < 8 * 120 && state.speedMph >= 0; i++) {
      sample();
      app.duel.step(dt);
    }
    assert.ok(state.gear < 0 && state.speedMph < 0, 'holding the brake stops the car, then selects reverse');
    devices.disconnect('wheel');
    assert.equal(sample().brake, 0);

    app.duel.state.status = 'heli';
    const heli = createHeliState({mode: 'real'});
    let controls;
    app.heliSession = {phase: 'flying', step(value) {
      controls = value;
      return stepHeli(heli, value, {}, HELI_STEP);
    }};
    const fly = () => {
      app._controllerFrame = connectedControllers(devices);
      app._simulate(dt);
    };
    for (const mode of ['real', 'assisted']) {
      heli.mode = mode;
      for (const position of [.75, .3, .3, 0, 1]) {
        devices.axis('joystick', 3, 2 * position - 1);
        fly();
        close(controls.liftPosition, position);
        close(heli.collective, position);
      }
    }
    app.keys = {KeyS: true};
    fly();
    assert.equal(controls.lift, -1);
    assert.equal(controls.liftPosition, undefined, 'the descent key keeps its rate mode');
    app.keys = {};
    devices.disconnect('joystick');
    fly();
    assert.equal(controls.liftPosition, undefined, 'unplugging the slider releases its absolute lift');
  } finally {
    app.heliSession = null;
    app.dispose();
  }
});

test('menu binding uses the setup rest for a pedal and refuses a held unmeasured axis', () => {
  const pad = {axes: [1, -1], buttons: []};
  const capture = createControlCapture(pad, {menu: true, restingAxes: [1]});
  const update = (first, second) => capture.update({...pad, axes: [first, second]});
  assert.equal(update(1, 0), null);
  assert.equal(update(1, 1), null);
  assert.equal(capture.candidate, null, 'a second axis was already held and had no rest measurement');
  assert.equal(update(-1, -1), null);
  assert.equal(update(1, -1), null);
  const binding = update(-1, -1);
  assert.deepEqual(binding, {kind: 'axis', index: 0, center: 1, positive: -1});
  assert.equal(controllerActionAmount(pad, binding), 0, 'the wheel can drive with its pedal at rest');
  assert.equal(controllerActionAmount({...pad, axes: [-1, -1]}, binding), 1);
});

test('menu directions repeat on schedule and simultaneous menu presses share a frame', () => {
  const app = new App();
  const devices = createPretendPads();
  devices.connect('wheel');
  const bindings = {
    [MENU_CONFIRM]: {kind: 'button', index: 0},
    [MENU_BACK]: {kind: 'button', index: 1},
    'menu.menu-up': {kind: 'button', index: 2},
    'menu.menu-down': {kind: 'button', index: 3},
    'menu.menu-next': {kind: 'button', index: 4},
    'menu.menu-previous': {kind: 'button', index: 5},
    'menu.menu-right': {kind: 'axis', index: 1, center: 1, positive: -1},
  };
  const frames = [];
  app.audio.unlock = () => {};
  app.controllerSetup = {isConfigured: () => true, bindingsFor: () => bindings};
  app.menuNavigation = {active: true, sync() {}, handleControllerFrame: actions => frames.push(actions)};
  const frame = (now, ...held) => {
    for (let i = 0; i <= 5; i++) devices.button('wheel', i, held.includes(i));
    app._readMenuNavigation(connectedControllers(devices), now);
  };

  frame(0, 2, 3);
  frame(399, 2, 3);
  assert.deepEqual(frames, [['menu-up', 'menu-down']]);
  frame(400, 2, 3);
  frame(519, 2, 3);
  assert.equal(frames.length, 2);
  frame(520, 2, 3);
  assert.deepEqual(frames, Array.from({length: 3}, () => ['menu-up', 'menu-down']));

  frame(530);
  frame(540, 0, 1, 3, 4, 5);
  assert.deepEqual(frames.at(-1), ['menu-back', 'menu-confirm', 'menu-next', 'menu-previous']);
  frame(1000, 0, 1, 4, 5);
  assert.equal(frames.length, 4, 'activation and choice stepping do not repeat');

  frame(1010);
  app.menuNavigation.active = false;
  frame(1020);
  assert.equal(app._menuInputCaptured, false, 'a pedal at its resting endpoint does not block driving');

  const paused = [];
  app._inputAction = action => paused.push([app.activeInputContext(), action]);
  for (const [index, context] of ['car', 'foot', 'heli'].entries()) {
    app.setInputContext(context);
    frame(1030 + index * 30, 1);
    frame(1040 + index * 30, 1);
    frame(1050 + index * 30);
  }
  assert.deepEqual(paused, [['car', 'pause'], ['foot', 'pause'], ['heli', 'pause']]);
});

test('the wheel and stick share calibrated controls and honor a direct binding in each context', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  const devices = createPretendPads();
  devices.connect('wheel');
  devices.connect('joystick');
  const button = index => ({kind: 'button', index});
  const stick = (index, positive = 1) => ({kind: 'axis', index, center: 0, positive, negative: -positive});
  const wheel = {
    'car.throttle': {kind: 'axis', index: 1, center: 1, positive: -1},
    'car.brake': {kind: 'axis', index: 2, center: 1, positive: -1},
    'car.shift-up': button(10), 'foot.belt:draw': button(3),
    'foot.jump': button(5), 'foot.use': button(6),
  };
  const joystick = {
    'machine.swing': stick(0), 'machine.boom': stick(1, -1), 'machine.arm': stick(2),
    'machine.bucket': {kind: 'axis', index: 3, center: -1, positive: 1},
    'foot.aim': button(1), 'foot.fire': button(0),
    'heli.heli-hook': button(0), 'heli.heli-camera': button(16),
  };
  app.controllerSetup = {bindingsFor: id => id.includes('Wheel') ? wheel : joystick};
  const actions = [];
  app._inputAction = action => actions.push(action);
  app.audio.unlock = () => {};
  app.duel.state.status = 'racing';
  function sample() {
    app._controllerFrame = connectedControllers(devices);
    return app._readGamepad();
  }

  app.setInputContext('foot');
  devices.axis('wheel', 1, 0);
  devices.axis('wheel', 2, .5);
  devices.axis('joystick', 0, .8);
  devices.axis('joystick', 1, .6);
  devices.axis('joystick', 2, -.6);
  for (const index of [3, 5, 6, 10]) devices.button('wheel', index, true);
  devices.button('joystick', 0, true);
  devices.button('joystick', 1, true);
  const walking = sample();
  assert.deepEqual(actions, ['belt:draw', 'belt:next']);
  assert.equal(walking.forward, .25);
  assert.equal(walking.back, .125);
  assert.ok(walking.left > 0 && walking.lookX > 0 && walking.lookY > 0);
  assert.ok(walking.jump && walking.interact && walking.aim && walking.fire && !walking.sprint);

  devices.axis('wheel', 1, -1);
  assert.equal(sample().sprint, true);
  assert.equal(actions.length, 2, 'held belt controls do not repeat');
  wheel['foot.belt:next'] = button(4);
  devices.button('wheel', 4, true);
  sample();
  assert.equal(actions.at(-1), 'belt:next', 'a chosen belt control overrides the car paddle');
  devices.disconnect('wheel');
  assert.equal(sample().forward, 0);
  assert.equal(sample().interact, false);

  app.setInputContext('heli');
  const prior = actions.length;
  devices.axis('joystick', 1, -.6);
  devices.axis('joystick', 3, .4);
  devices.button('joystick', 16, true);
  const flight = sample();
  assert.equal(actions.length, prior + 1);
  assert.equal(actions.at(-1), 'heli-camera', 'a trigger held while changing context does not hook');
  assert.ok(flight.flight.pitch > 0 && flight.flight.roll > 0 && flight.flight.yaw < 0);
  assert.equal(flight.flight.pour, true);
  assert.ok(Math.abs(flight.liftPosition - .7) < 1e-9);
  devices.button('joystick', 0, false);
  assert.equal(sample().flight.pour, false);
  devices.button('joystick', 0, true);
  sample();
  assert.equal(actions.at(-1), 'heli-hook', 'a new trigger press hooks');
});

test('a newly assigned standard pad button does not also send its previous action', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  app.setInputContext('car');
  app.duel.state.status = 'racing';
  app.controllerSetup = {bindingsFor: () => ({'car.camera-cycle': {kind: 'button', index: 5}})};
  const devices = createPretendPads();
  devices.connect('standard');
  devices.button('standard', 5, true);
  devices.button('standard', 12, true);
  app._controllerFrame = connectedControllers(devices);
  app.audio.unlock = () => {};
  const actions = [];
  app._inputAction = action => actions.push(action);
  app._readGamepad();
  app._readGamepad();
  assert.deepEqual(actions, ['camera-cycle', 'weapon:ufo']);
});
