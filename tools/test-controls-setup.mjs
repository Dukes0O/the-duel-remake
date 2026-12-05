import assert from 'node:assert/strict';
import test from 'node:test';
import {createPretendPads} from './pretend-pads.mjs';
import {App} from '../src/app.js';
import {helpBindingName} from '../src/controls-help.js';
import {availablePauseBinding, configuredAmount, configuredFlightInput, configuredFootInput, heliControls} from '../src/input-contexts.js';
import {controllerLayout, unassignedLayoutJobs} from '../src/controller-layout.js';
import {createHeliState, HELI_STEP, stepHeli} from '../src/heli/heli-flight.js';
import {
  connectedControllers, CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY, controllerActionAmount, createControlCapture, createSetupOffer,
  MENU_BACK, MENU_CONFIRM, migrateMachineInput, readControllerSettings, saveControllerBinding, setupComplete,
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

test('previously configured hardware needs its kept button for the Preview guide', () => {
  const button = index => ({kind: 'button', index});
  const actions = {[MENU_CONFIRM]: button(0), [MENU_BACK]: button(1)};
  assert.equal(setupComplete(actions), true, 'Confirm and Back still suffice for a standard pad');
  assert.equal(setupComplete(actions, true), false);
  assert.equal(setupComplete({...actions, [CONTROLLER_HELP]: button(2)}, true), true);
});

test('each wheel or joystick reserves one button for the controls card across every action', () => {
  const storage = memoryStorage();
  const button = index => ({kind: 'button', index});
  const wheel = 'Wheel', joystick = 'Joystick';
  assert.equal(saveControllerBinding(wheel, MENU_CONFIRM, button(0), storage), true);
  assert.equal(saveControllerBinding(wheel, CONTROLLER_HELP, button(0), storage), false);
  assert.equal(saveControllerBinding(wheel, CONTROLLER_HELP, {kind: 'axis', index: 1, center: 0, positive: 1}, storage), false);
  assert.equal(saveControllerBinding(wheel, CONTROLLER_HELP, button(1), storage), true);
  assert.equal(saveControllerBinding(wheel, 'foot.use', button(1), storage), false);
  assert.equal(saveControllerBinding(wheel, MENU_BACK, button(1), storage), false);
  assert.equal(saveControllerBinding(joystick, CONTROLLER_HELP, button(1), storage), true);
  assert.equal(saveControllerBinding(wheel, CONTROLLER_HELP, button(2), storage), true);
  assert.equal(saveControllerBinding(wheel, 'foot.use', button(1), storage), true);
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

test('only a wheel uses wheel rotation; calibrated sticks match the standard stick', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  app.setInputContext('car');
  const steering = {kind: 'axis', index: 0, negative: -1, center: 0, positive: 1};
  const pad = {id: 'Unlabelled USB input', index: 1, axes: [0], buttons: [], mapping: ''};
  let binding;
  app.controllerSetup = {bindingsFor: () => ({'car.steering': binding}), isConfigured: () => true};
  app._controllerFrame = [pad];
  for (const position of [-1, -.4, -.02, .02, .4, 1]) {
    pad.axes[0] = position;
    pad.mapping = 'standard';
    binding = undefined;
    const normal = app._readGamepad().steer;
    for (const [deviceType, mapping] of [['joystick', ''], ['gamepad', 'standard'], [undefined, '']]) {
      pad.mapping = mapping;
      binding = {...steering, deviceType, travelDegrees: 900, lockDegrees: 360};
      assert.equal(app._readGamepad().steer, normal, 'stick keeps its center dead zone and normal gain');
    }
    binding = {...steering, deviceType: 'wheel'};
    assert.equal(app._readGamepad().steer, Math.max(-1, Math.min(1, 2.5 * position)));
  }
});

test('menu capture keeps lift, and a missing slider never restores the raw climb axis', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  app.setInputContext('heli');
  const pad = {id: 'Pretend slider pad', index: 0, axes: [.6, .5, 0, -1, .8], buttons: [], mapping: 'standard'};
  const slider = {kind: 'axis', index: 4, center: 0, positive: 1};
  app.controllerSetup = {bindingsFor: () => ({'heli.liftPosition': slider}), isConfigured: () => true};
  app._controllerFrame = [pad];
  const sample = () => {
    const input = app._readGamepad(1 / 120);
    return heliControls({}, input.pad, input.liftPosition);
  };
  assert.equal(sample().liftPosition, .8);
  app._menuInputCaptured = true;
  pad.axes[4] = .7;
  const menu = sample();
  assert.equal(menu.liftPosition, .7);
  assert.equal(menu.roll, 0, 'directions still belong to the menu');
  app._menuInputCaptured = false;
  pad.axes.length = 4;
  for (let i = 1; i < 30; i++) assert.equal(sample().liftPosition, .7);
  for (let i = 0; i < 2; i++) {
    const neutral = sample();
    assert.equal(neutral.lift, 0, 'a held raw climb axis cannot leak through');
    assert.equal(neutral.liftPosition, undefined, 'a quarter second without a reading releases the slider');
  }
  pad.axes[4] = .2;
  assert.equal(sample().liftPosition, .2, 'first good reading restores the slider');
});

test('carry over the old settings outside career storage and retire the old key only after verifying the write', () => {
  const key = 'duel_machine_input_v1';
  const legacy = {deviceId: 'Pretend T.16000M Joystick', axes: {swing: 2, boom: 1, arm: 0, bucket: 3}};
  const storage = memoryStorage([[key, JSON.stringify(legacy)], ['the-duel-players-v1', 'unchanged']]);
  const failedStorage = {...storage, setItem() { throw new Error('write blocked'); }};
  migrateMachineInput(failedStorage);
  assert.deepEqual(JSON.parse(storage.getItem(key)), legacy);
  assert.equal(storage.getItem(CONTROLLER_INPUT_STORAGE_KEY), null);

  const {devices} = migrateMachineInput(storage);
  assert.deepEqual(devices.get(legacy.deviceId)['machine.swing'],
    {kind: 'axis', index: 2, center: 0, negative: -1, positive: 1});
  assert.equal(storage.getItem(key), null);
  const restored = readControllerSettings(storage);
  assert.equal(restored.machineDeviceId, legacy.deviceId);
  assert.equal(restored.devices.get(legacy.deviceId)['machine.boom'].index, legacy.axes.boom);
  assert.deepEqual(restored.devices.get(legacy.deviceId)['machine.arm'],
    {kind: 'axis', index: 0, center: 0, negative: -1, positive: 1});
  assert.deepEqual(restored.devices.get(legacy.deviceId)['machine.bucket'],
    {kind: 'axis', index: 3, center: 0, negative: -1, positive: 1});
  assert.equal(storage.getItem('the-duel-players-v1'), 'unchanged');
  assert.doesNotMatch(CONTROLLER_INPUT_STORAGE_KEY, /^(the-duel-|duel_)/);
  assert.deepEqual(migrateMachineInput(storage).devices, devices);
});

test('the learned wheel bypasses key ramps, both pedals are proportional, and the slider obeys the flight mode', t => {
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
    close(state.input.throttle, (.5 - .03) / .97);
    close(state.input.brake, (.25 - .03) / .97);
    devices.axis('wheel', 1, .95);
    devices.axis('wheel', 2, .95);
    assert.equal(sample().throttle, 0);
    assert.equal(state.input.brake, 0, 'resting a little off either end gives no input');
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
    const reverseTick = useKeys => {
      app.duel.startCampaign({mode: 'timetrial', car: 'falcone_f42', difficulty: 'casual', startStage: 0, seed: 1989});
      const stopped = app.duel.state;
      Object.assign(stopped, {status: 'racing', countdown: 0, speedMph: 0});
      app.keys = useKeys ? {ArrowDown: true} : {};
      devices.axis('wheel', 2, useKeys ? 1 : -1);
      for (let tick = 1; tick <= 120; tick++) {
        sample();
        app.duel.step(dt);
        if (stopped.gear < 0 && stopped.speedMph < 0) return tick;
      }
      assert.fail('braking from a stop must reverse within a second');
    };
    assert.equal(reverseTick(false), reverseTick(true), 'pedal and key reverse on the same simulation tick');
    app.keys = {};
    devices.disconnect('wheel');
    app._controllerFrame = connectedControllers(devices);
    assert.equal(app._readGamepad().brake, 0);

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
    devices.axis('joystick', 3, 1);
    fly();
    assert.equal(controls.liftPosition, 1);
    assert.ok(heli.collective > 0 && heli.collective < .1, 'Real lift starts moving toward the slider');
    for (let i = 1; i < 18; i++) fly();
    close(heli.collective, 1);
    devices.axis('joystick', 3, -.4);
    for (let i = 0; i < 18; i++) fly();
    close(heli.collective, .3);

    for (const mode of ['real', 'assisted']) {
      heli.mode = mode;
      for (const [key, direction, slider] of [['KeyW', 1, -1], ['KeyS', -1, 1]]) {
        devices.axis('joystick', 3, slider);
        app.keys = {[key]: true};
        fly();
        assert.equal(controls.lift, direction);
        assert.equal(controls.liftPosition, undefined, 'held lift key takes priority');
        const previous = heli.collective;
        app.keys = {};
        fly();
        assert.equal(controls.liftPosition, (slider + 1) / 2);
        assert.ok(Math.abs(heli.collective - previous) <= dt / .15 + 1e-9, 'release returns smoothly');
      }
    }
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

  // The button that closes a machine is still held when the menu underneath takes over.
  app.setInputContext('machine');
  frame(1200, 1);
  app.setInputContext(null);
  app.menuNavigation.active = true;
  const framesBefore = frames.length;
  frame(1210, 1);
  frame(1220, 1);
  assert.equal(frames.length, framesBefore, 'Back held while a machine closes is not a new press on the menu underneath');
  frame(1230);
  frame(1240, 1);
  assert.deepEqual(frames.slice(framesBefore), [['menu-back']], 'the next press of Back acts');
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
  assert.ok(Math.abs(walking.forward - (.5 - .03) / .97 / 2) < 1e-9);
  assert.ok(Math.abs(walking.back - (.25 - .03) / .97 / 2) < 1e-9);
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

test('a standard pad with an older digger profile keeps its normal walking and flight sticks', () => {
  const devices = createPretendPads();
  devices.connect('standard');
  const [pad] = connectedControllers(devices);
  pad.axes = [.75, -.4, -.65, .8];
  const old = memoryStorage([['duel_machine_input_v1',
    JSON.stringify({deviceId: pad.id, axes: {swing: 0, boom: 1, arm: 2, bucket: 3}})]]);
  const bindings = migrateMachineInput(old).devices.get(pad.id);
  assert.deepEqual(configuredFootInput(pad, bindings, 1 / 120), configuredFootInput(pad, null, 1 / 120));
  assert.deepEqual(configuredFlightInput(pad, bindings, false), configuredFlightInput(pad, null, false));
  assert.ok(configuredFootInput(pad, bindings, 1 / 120).forward > 0);
  assert.ok(configuredFlightInput(pad, bindings, false).pitch > 0);
});

test('a dedicated joystick Pause can be used in flight and on foot while Back still aims and flies autopilot', () => {
  const app = new App();
  app.duel.featureFlags = {enabled: name => name === 'controls-setup'};
  const devices = createPretendPads();
  devices.connect('joystick');
  const button = index => ({kind: 'button', index});
  const bindings = {
    [MENU_CONFIRM]: button(0), [MENU_BACK]: button(1), 'foot.aim': button(1), 'heli.pause': button(7),
  };
  app.controllerSetup = {bindingsFor: () => bindings};
  app.duel.state.status = 'racing';
  app.audio.unlock = () => {};
  const actions = [];
  app._inputAction = action => actions.push(action);
  const sample = () => {
    app._controllerFrame = connectedControllers(devices);
    return app._readGamepad();
  };
  for (const context of ['foot', 'heli']) {
    app.setInputContext(context);
    devices.button('joystick', 1, true);
    sample();
    devices.button('joystick', 1, false);
    sample();
    devices.button('joystick', 7, true);
    sample();
    sample();
    devices.button('joystick', 7, false);
    sample();
  }
  assert.deepEqual(actions, ['pause', 'heli-autopilot', 'pause']);
  const [pad] = connectedControllers(devices);
  delete bindings['heli.pause'];
  assert.equal(availablePauseBinding('foot', pad, bindings), undefined);
  assert.equal(availablePauseBinding('heli', pad, bindings), undefined);
});

test('the finish list includes the actions of a skipped control without removing any separate assignment', () => {
  const devices = createPretendPads();
  devices.connect('wheel');
  const [pad] = connectedControllers(devices);
  const bindings = {'car.weapon:crossbow': {kind: 'button', index: 10}};
  const skipped = controllerLayout.wheel.find(step => step.id === 'menu.menu-down');
  assert.deepEqual(unassignedLayoutJobs([skipped], id => Boolean(bindings[id])), ['menu.menu-down', 'machine.slopeDown']);
  assert.equal(configuredAmount('car', 'weapon:crossbow', pad, {}), 0);
  delete bindings['car.weapon:crossbow'];
  assert.deepEqual(unassignedLayoutJobs([skipped], id => Boolean(bindings[id])), ['menu.menu-down', 'car.weapon:crossbow', 'machine.slopeDown']);
});

test('wheel directions and joystick thumb switch apply in their respective contexts', () => {
  const devices = createPretendPads();
  devices.connect('wheel');
  devices.connect('joystick');
  for (const [direction, weapon, index] of [
    ['up', 'ufo', 13], ['right', 'bomb', 14], ['down', 'crossbow', 15], ['left', 'star', 16],
  ]) {
    devices.hat('wheel', direction, true);
    const [wheel] = connectedControllers(devices);
    const learned = {['menu.menu-' + direction]: {kind: 'button', index}};
    assert.equal(configuredAmount('car', 'weapon:' + weapon, wheel, learned), 1);
    devices.hat('wheel', direction, false);
  }
  devices.hat('joystick', 'up', true);
  const [, joystick] = connectedControllers(devices);
  assert.equal(configuredAmount('menu', 'menu-up', joystick, {'heli.heli-camera': {kind: 'button', index: 16}}), 1);
});

test('flight can move Climb to another keyboard key', () => {
  assert.equal(heliControls({KeyI: true}, null, undefined, undefined, 'KeyI').lift, 1);
  assert.equal(heliControls({KeyW: true}, null, undefined, undefined, 'KeyI').lift, 0);
});

test('old shared aim and Back round-trip without acquiring a physical name', () => {
  const pad = {id: 'Proof joystick', mapping: '', index: 0};
  const button = index => ({kind: 'button', index});
  const original = {[MENU_BACK]: button(7), 'foot.aim': button(7)};
  const storage = memoryStorage([[CONTROLLER_INPUT_STORAGE_KEY, JSON.stringify({devices: {[pad.id]: original}, machineDeviceId: null})]]);
  const read = () => readControllerSettings(storage).devices.get(pad.id);
  assert.deepEqual(read(), original);
  assert.ok(saveControllerBinding(pad.id, 'foot.aim', read()['foot.aim'], storage));
  assert.deepEqual(JSON.parse(storage.getItem(CONTROLLER_INPUT_STORAGE_KEY)).devices[pad.id], original);
  const name = bindings => helpBindingName('foot', ['aim'], {device: pad, controllers: [{pad, bindings}]});
  assert.equal(name(read()), 'Joystick button 8');
  assert.equal(name({...read(), 'foot.aim': {...button(1), thumbButton: true}}), 'Thumb button');
});
