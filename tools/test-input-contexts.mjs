import assert from 'node:assert/strict';
import { INPUT_CONTEXTS, keyboardAction, heldInput, gamepadEdgeActions,
  actionAmount, carGamepadDrive, footPointerAction, preventCarKeyDefault } from '../src/input-contexts.js';
import { App } from '../src/app.js';
import { prepareHomeDrillControls } from '../src/arena/modes/home-ground.js';

globalThis.cancelAnimationFrame ??= () => {};

// TOWN-FIRE-JOB: the fire truck's own context, the car's keys with H holding the water.
// PAD-ARCADE-AND-PAUSE: the arcade's controls, for a go at a cabinet.
assert.deepEqual(Object.keys(INPUT_CONTEXTS), ['car', 'menu', 'foot', 'heli', 'lesson', 'photo', 'machine', 'firetruck', 'arcade']);
assert.equal(keyboardAction('firetruck', 'KeyH'), null, 'spray only has a held binding');
assert.equal(heldInput('firetruck', 'spray', { KeyH: true }), true);
assert.equal(heldInput('car', 'spray', { KeyH: true }), false, 'H never sprays in any other car');
assert.equal(actionAmount('firetruck', 'spray', {keys: {KeyH: true}}), 1);
assert.equal(keyboardAction('firetruck', 'KeyB'), 'town-bell');
for (const name of ['throttle', 'brake', 'boost', 'interact'])
  assert.deepEqual(INPUT_CONTEXTS.firetruck.held[name], INPUT_CONTEXTS.car.held[name], `the fire truck drives as a car: ${name}`);
assert.equal(keyboardAction('car', 'KeyC'), 'camera-cycle');
assert.equal(keyboardAction('menu', 'KeyC'), 'camera-cycle');
for (const code of ['KeyD', 'KeyV', 'KeyX']) assert.equal(keyboardAction('car', code), null, `${code} is not a camera key`);
// TOWN-VEHICLES: B, once a camera key, now rings the fire truck's bell; it is still not a camera key.
assert.equal(keyboardAction('car', 'KeyB'), 'town-bell', 'KeyB rings the bell and is not a camera key');
// 12 October 2026 (Kyle: "they do not turn left and right"): on foot A, D and the
// left and right arrows turn the fighter; Q and E step sideways.
assert.equal(keyboardAction('foot', 'KeyD'), null, 'D turns on foot and cannot change car camera');
assert.equal(heldInput('foot', 'turnRight', { KeyD: true }), true);
for (const [name, code] of [['forward', 'ArrowUp'], ['back', 'ArrowDown'], ['turnLeft', 'ArrowLeft'],
  ['turnRight', 'ArrowRight'], ['forward', 'KeyW'], ['back', 'KeyS'], ['turnLeft', 'KeyA'],
  ['left', 'KeyQ'], ['right', 'KeyE']])
  assert.equal(heldInput('foot', name, { [code]: true }), true, `${code} moves the fighter ${name}`);
assert.equal(heldInput('foot', 'left', { ArrowLeft: true }), false, 'the left arrow turns, it does not strafe');
assert.equal(keyboardAction('foot', 'KeyQ'), null, 'Q sidesteps while held, not on press alone');
assert.equal(keyboardAction('foot', 'KeyE'), null, 'E sidesteps while held, not on press alone');
assert.equal(keyboardAction('car', 'Digit1'), 'weapon:ufo');
assert.equal(keyboardAction('foot', 'Digit1'), 'gear:1');
assert.equal(keyboardAction('photo', 'Digit1'), null, 'photo mode cannot fire a car weapon');
assert.equal(keyboardAction('menu', 'Escape'), 'menu-back');
assert.equal(keyboardAction('menu', 'Enter'), 'menu-confirm');
assert.equal(keyboardAction('menu', 'Tab'), 'menu-next');
assert.equal(keyboardAction('menu', 'Tab', true), 'menu-previous');
for (const [direction, button] of [['Up', 12], ['Down', 13], ['Left', 14], ['Right', 15]]) {
  const action = 'menu-' + direction.toLowerCase();
  assert.equal(keyboardAction('menu', 'Arrow' + direction), action);
  assert.deepEqual(gamepadEdgeActions('menu', {[button]: true}, []), [action]);
  assert.deepEqual(gamepadEdgeActions('menu', {[button]: true}, {[button]: true}), []);
}
assert.deepEqual(gamepadEdgeActions('menu', {4: true, 5: true}, []), ['menu-next', 'menu-previous']);
assert.equal(keyboardAction('photo', 'Space'), 'photo-capture');
assert.equal(keyboardAction('lesson', 'Escape'), 'menu-back');
assert.equal(keyboardAction('lesson', 'Enter'), 'menu-confirm');
for (const [index, run] of ['watch', 'follow', 'your-turn', 'beat'].entries()) {
  assert.equal(keyboardAction('lesson', 'Digit' + (index + 1)), 'lesson-run:' + run);
  assert.equal(keyboardAction('lesson', 'Numpad' + (index + 1)), 'lesson-run:' + run);
}
assert.equal(keyboardAction('heli', 'KeyH'), 'heli-hook');
assert.equal(actionAmount('heli', 'pour', {keys: {KeyH: true}}), 1);
assert.equal(actionAmount('heli', 'reelIn', {keys: {BracketLeft: true}}), 1);
assert.equal(actionAmount('heli', 'reelOut', {keys: {BracketRight: true}}), 1);
assert.equal(actionAmount('car', 'reelIn', {keys: {BracketLeft: true}}), 0);
assert.equal(heldInput('car', 'throttle', { KeyW: true }), true);
assert.equal(heldInput('car', 'throttle', { KeyD: true }), false);
assert.equal(heldInput('car', 'boost', { Space: true }), true);

const pressed = Array(16).fill(false), previous = Array(16).fill(false);
for (const index of [9, 2, 3, 1, 0, 5]) pressed[index] = true;
assert.deepEqual(gamepadEdgeActions('heli', pressed, previous), [
  'pause', 'heli-hook', 'heli-camera', 'heli-autopilot', 'heli-cruise', 'heli-radio',
], 'helicopter controller edges keep the same order and right shoulder radio');
pressed.fill(false);
for (const index of [9, 3, 5, 4, 12, 15, 13, 14]) pressed[index] = true;
assert.deepEqual(gamepadEdgeActions('car', pressed, previous), [
  'pause', 'camera-cycle', 'shift-up', 'shift-down',
  'weapon:ufo', 'weapon:bomb', 'weapon:crossbow', 'weapon:star',
], 'simultaneous controller edges retain the existing car action order');
assert.deepEqual(gamepadEdgeActions('car', pressed, pressed), [], 'held buttons cannot retrigger');
assert.deepEqual(gamepadEdgeActions('foot', pressed, previous), [
  'pause', 'gear:1', 'gear:2', 'gear:3', 'belt:draw', 'belt:previous', 'belt:next',
], 'foot gear and belt buttons cannot fire car weapons');
assert.deepEqual(gamepadEdgeActions('menu', pressed, previous),
  ['menu-up', 'menu-down', 'menu-left', 'menu-right', 'menu-next', 'menu-previous', 'camera-cycle']);

const buttons = Array.from({ length: 16 }, () => ({ value: 0 }));
buttons[7].value = .63;
buttons[6].value = .18;
assert.deepEqual(carGamepadDrive({ axes: [.12], buttons }, pressed),
  { throttle: .63, brake: .18, steer: 0, boost: false, interact: false });
const xPressed = [...pressed];
xPressed[2] = true;
assert.equal(carGamepadDrive({ axes: [0], buttons }, xPressed).interact, true,
  'the X button asks to leave the car');
assert.ok(Math.abs(carGamepadDrive({ axes: [.56], buttons }, pressed).steer - .5) < 1e-12);
// Named inputs have the same range on keys and on a standard pad.
const amount = (name, devices) => actionAmount('car', name, devices);
assert.equal(amount('throttle', {keys: {KeyW: true}}), 1);
assert.equal(amount('throttle', {keys: {ArrowUp: true, KeyW: true}}), 1);
assert.equal(amount('throttle', {pad: {buttons}}), .63);
assert.equal(amount('brake', {pad: {buttons}}), .18);
assert.equal(amount('throttle', {keys: {KeyW: true}, pad: {buttons}}), 1);
assert.equal(amount('steerLeft', {keys: {ArrowLeft: true}}), 1);
assert.equal(amount('steerLeft', {pad: {axes: [-.1]}}), 0);
assert.ok(Math.abs(amount('steerLeft', {pad: {axes: [-.56]}}) - .5) < 1e-12);
assert.equal(amount('steerRight', {pad: {axes: [-.56]}}), 0);
assert.equal(amount('steerRight', {pad: {axes: [1]}}), 1);
assert.equal(amount('camera-cycle', {keys: {KeyC: true}}), 1);
assert.equal(amount('camera-cycle', {pressed}), 1);
assert.equal(amount('interact', {pressed: xPressed}), 1);
assert.equal(amount('restart', {keys: {KeyR: true}, pressed}), 0);

const footAmount = (name, devices) => actionAmount('foot', name, devices);
assert.equal(footAmount('forward', {keys: {KeyW: true}}), 1);
assert.equal(footAmount('forward', {pad: {axes: [0, -.17]}}), 0);
assert.equal(footAmount('forward', {pad: {axes: [0, -.18]}}), .18);
assert.equal(footAmount('forward', {pad: {axes: [0, -.5]}}), .5);
assert.equal(footAmount('left', {pad: {axes: [-.7, 0]}}), .7);
assert.equal(footAmount('jump', {keys: {Space: true}}), 1);
assert.equal(footAmount('jump', {pressed: [true]}), 1);
assert.equal(footAmount('use', {keys: {KeyF: true}}), 1);
assert.equal(footAmount('enter-car', {pressed: xPressed}), 1);
assert.equal(footAmount('fire', {pad: {buttons}}), 1);
assert.equal(footAmount('aim', {pad: {buttons}}), 0);
buttons[6].value = .2;
assert.equal(footAmount('aim', {pad: {buttons}}), 0, 'a trigger at the threshold does not aim');
buttons[6].value = .201;
assert.equal(footAmount('aim', {pad: {buttons}}), 1);
assert.equal(footPointerAction(0), 'fire');
assert.equal(footPointerAction(2), 'aim');
assert.equal(footPointerAction(1), null);
assert.equal(footAmount('fire', {pointer: {fire: true}}), 1);
assert.equal(footAmount('aim', {pointer: {aim: true}}), 1);
assert.equal(keyboardAction('foot', 'Space'), null, 'the fighter handles the jump press from held input');
assert.equal(keyboardAction('foot', 'KeyF'), null, 'car entry and use need a hold');
const heldButtons = Array(16).fill(false);
for (const index of [0, 2, 6, 7, 10]) heldButtons[index] = true;
assert.deepEqual(gamepadEdgeActions('foot', heldButtons, previous), [],
  'jump, use, fire, aim and sprint are sampled during the fixed tick');

assert.equal(preventCarKeyDefault('Space', true), false, 'focused buttons keep their Space click');
assert.equal(preventCarKeyDefault('Space', false), true);
assert.equal(preventCarKeyDefault('ArrowRight'), true);
assert.equal(preventCarKeyDefault('KeyD'), false);

const app = new App();
assert.equal(app.activeInputContext(), 'menu');
app.keys = { ArrowUp: true, ArrowLeft: true };
app._readGamepad = () => ({ throttle: 1, brake: 0, steer: 1, boost: true });
app._applyInput(1 / 60);
assert.equal(app.duel.state.input.throttle, 0, 'menu keys and gamepad cannot drive the car');
assert.equal(app.duel.state.input.steer, 0, 'menu arrows cannot steer the car');
app.keys = { ArrowUp: true };
app.setInputContext('foot');
assert.equal(app.activeInputContext(), 'foot');
assert.deepEqual(app.keys, {}, 'a mode change releases held car keys');
let autopilotCalls = 0;
app.autopilot = true;
app._driveAutopilot = () => { autopilotCalls++; };
app._applyInput(1 / 60);
assert.equal(autopilotCalls, 0, 'foot context cannot drive the car, even in demo mode');
app.setInputContext(null);
assert.equal(app.activeInputContext(), 'menu');
assert.throws(() => app.setInputContext('unknown'), /Unknown input context/);
// The pause screen can still ask to restart even though the action has no binding.
app.duel.state.status = 'racing';
let navigation;
app.requestNavigation = action => { navigation = action; };
app._inputAction('restart');
assert.equal(navigation, 'restart');

// The borrowed excavator enters the machine context and sends named motions to Home Ground.
const world = {definition: {id: 'open-roam'}, vehicle: {id: 'excavator'}};
app.duel.state.arena = {worldJob: world};
app.duel.featureFlags = {enabled: name => name === 'home-ground'};
app.autopilot = false;
app.keys = {KeyI: true, KeyJ: true, KeyE: true, KeyG: true};
app._applyInput(1 / 120);
assert.equal(prepareHomeDrillControls(app.duel, world, app.duel.state.input), true);
assert.equal(app.activeInputContext(), 'machine');
assert.deepEqual(world.homeMachineInput.joints, {swing: 0, boom: 0, arm: -1, bucket: -1});
assert.equal(world.homeMachineInput.unload, true);
assert.equal(world.homeMachineInput.job, true);
app.keys = {KeyK: true, KeyL: true};
app._applyInput(1 / 120);
prepareHomeDrillControls(app.duel, world, app.duel.state.input);
assert.deepEqual(world.homeMachineInput.joints, {swing: 0, boom: 0, arm: 1, bucket: 1});
assert.equal(world.homeMachineInput.unload, false);
assert.equal(world.homeMachineInput.job, false);
// Before CTRL-MACHINES the car aliases became the borrowed rig's W/S/A/D.
for (const [keys, boom, swing, feed] of [
  [{ArrowUp: true, ArrowLeft: true, Space: true}, 1, -1, 1],
  [{ArrowDown: true, ArrowRight: true}, -1, 1, -1],
]) {
  world.vehicle.id = 'excavator';
  app.keys = keys;
  app._applyInput(1 / 120);
  assert.equal(world.homeMachineInput.joints.boom, boom, 'the arrow key works the borrowed boom');
  assert.equal(world.homeMachineInput.joints.swing, swing, 'the arrow key swings the borrowed arm');
  assert.deepEqual(world.homeMachineInput.drive, {forward: boom, steer: swing}, 'the arrows still drive');
  world.vehicle.id = 'drill';
  app._applyInput(1 / 120);
  assert.equal(world.homeMachineInput.drill.feed, feed, 'the arrow key sets the borrowed drill feed');
}
const pause = app.togglePause;
let rigPauses = 0;
app.togglePause = () => { rigPauses++; };
for (const id of ['excavator', 'drill']) {
  world.vehicle.id = id;
  app._inputAction(keyboardAction(app.activeInputContext(), 'KeyP'));
}
assert.equal(rigPauses, 2, 'P pauses each borrowed rig through the machine table');
app.togglePause = pause;
world.vehicle.id = 'excavator';

// Exercise actual App sampling and the world adapter with a wheel and stick
// on both borrowed rigs. The same controls also drive the Dig yard.
const pedals = {id: 'Pretend T128 Wheel', index: 1, connected: true, mapping: '', axes: [.7, 1, 1],
  buttons: Array.from({length: 8}, (_, index) => ({value: index === 6 ? 1 : 0, pressed: index === 6}))};
const joystick = {id: 'Pretend T.16000M Joystick', index: 3, connected: true, mapping: '', axes: [0, -1, -.8, 0],
  buttons: Array.from({length: 8}, () => ({value: 0, pressed: false}))};
const axis = (index, center, negative, positive) => ({kind: 'axis', index, center, negative, positive});
const pedalBindings = {'car.steering': axis(0, 0, -1, 1), 'car.throttle': axis(1, -1, null, 1),
  'car.brake': axis(2, 1, null, -1), 'car.boost': {kind: 'button', index: 6}};
const joystickBindings = {'machine.boom': axis(1, 0, 1, -1), 'machine.arm': axis(2, 0, -1, 1)};
app.controllerSetup = {bindingsFor: id => id === pedals.id ? pedalBindings : joystickBindings,
  open: false, dispose() {}};
app._controllerFrame = [pedals, joystick];
app.keys = {};
app._applyInput(1 / 120);
assert.equal(world.homeMachineInput.drive.forward, 1);
assert(world.homeMachineInput.drive.steer > 0);
assert(world.homeMachineInput.joints.arm < 0);
assert.equal(world.homeMachineInput.work, true);
assert.match(world.homeMachineInput.labels.work, /Boost button/);
world.vehicle.id = 'drill';
app._applyInput(1 / 120);
assert.equal(world.homeMachineInput.drill.feed, 1);
pedals.axes[2] = -1;
app._applyInput(1 / 120);
assert.equal(world.homeMachineInput.drill.feed, -1);
app._controllerSetupCaptured = true;
app._applyInput(1 / 120);
assert.equal(world.homeMachineInput.drill.feed, 0, 'setup owns the controls while it is open');
app._controllerSetupCaptured = false;
world.job = {steps: [{kind: 'talk'}], stepIndex: 0};
app.keys = {ArrowUp: true, Space: true, KeyF: true};
app.duel.state.footTransition = {};
app.duel.state.input.interact = true;
app._applyInput(1 / 120);
assert.equal(world.homeMachineInput, null, 'an open talk does not sample held controls for the seated rig');
assert.equal(app.duel.state.input.interact, false, 'the rig does not read use during a talk');
app.duel.state.arena = null;
app.dispose();

console.log('Input contexts: car, menu, foot, helicopter and fire-truck mappings, controller edges, pedals and focused-button Space passed.');
