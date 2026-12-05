import assert from 'node:assert/strict';
import {INPUT_CONTEXTS, keyboardAction} from '../src/input-contexts.js';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY, findMovedAxis, MENU_BACK,
  migrateMachineInput, readControllerSettings, saveControllerBinding} from '../src/input-setup.js';
import {digMachineControls, digMachineIds} from '../src/machines/controls-view.js';
import {closeDigSandbox, createDigSandbox, digSandboxMachineState, stepDigSandbox} from '../src/machines/dig-sandbox.js';
import {digStepControls, machineControllerEdges, machineDrive, machineHomeActions, machineJoints, readMachineInput} from '../src/machines/input.js';

const axis = (index, center = 0, positive = 1, negative = -1) =>
  ({kind: 'axis', index, center, positive, ...(negative === null ? {} : {negative})});
const button = index => ({kind: 'button', index});
const pad = (id, index, axes = [], down = [], mapping = '') => ({
  id, index, mapping, connected: true, axes, buttons: Array.from({length: 21}, (_, i) =>
    ({pressed: down.includes(i), value: Number(down.includes(i))})),
});
const wheelBindings = {
  'car.steering': axis(0), 'car.throttle': axis(2, -1, 1, null), 'car.brake': axis(3, 1, -1, null),
  'car.boost': button(6), 'car.interact': button(7), 'car.shift-down': button(8), 'car.shift-up': button(9),
  'car.camera-cycle': button(10), 'foot.jump': button(17), 'foot.belt:draw': button(18), 'menu.menu-up': button(11), 'menu.menu-right': button(12),
  'menu.menu-down': button(13), 'menu.menu-left': button(14), [MENU_BACK]: button(15), [CONTROLLER_HELP]: button(16),
};
const stickBindings = {
  'machine.swing': axis(2), 'machine.boom': axis(1, 0, -1, 1), 'machine.arm': axis(0),
  'machine.bucket': axis(3, -1, 1, null), 'foot.fire': button(0), 'foot.aim': button(1),
  'heli.heli-camera': button(16), 'menu.menu-right': button(17), 'menu.menu-down': button(18),
  'menu.menu-left': button(19), 'heli.pause': button(2), [CONTROLLER_HELP]: button(5),
};
const wheel = (axes, down) => ({pad: pad('Pretend T128 Wheel', 1, axes, down), bindings: wheelBindings});
const stick = (axes, down) => ({pad: pad('Pretend T.16000M Joystick', 3, axes, down), bindings: stickBindings});
const standard = (axes, down) => ({pad: pad('Standard pad', 0, axes, down, 'standard'), bindings: {}});
const sample = (keys, ...controllers) => readMachineInput(keys, controllers);
const routed = (id, mode, keys, ...controllers) => digStepControls(id, mode, sample(keys, ...controllers));

assert.ok(INPUT_CONTEXTS.machine.actions);
assert.equal(keyboardAction('machine', 'Tab'), 'machine-mode-toggle');
assert.equal(keyboardAction('machine', 'KeyB'), 'home-machine-mode');
assert.equal(keyboardAction('machine', 'Slash', false, true), 'help');
assert.equal(keyboardAction('car', 'Tab'), null, 'machine mode key is isolated from cars');
assert.deepEqual(machineJoints(sample({KeyA: true, KeyW: true, KeyI: true, KeyJ: true})),
  {swing: -1, boom: 1, arm: -1, bucket: -1});
assert.deepEqual(machineDrive(sample({KeyW: true, KeyD: true})), {forward: 1, steer: 1});
assert.deepEqual(machineJoints(sample({}, stick([-1, -1, -1, -1]))),
  {swing: -1, boom: 1, arm: -1, bucket: -1}, 'learned non-adjacent axes and lever polarity');
assert.deepEqual(machineJoints(sample({}, standard([-1, -1, -1, -1]))),
  {swing: -1, boom: 1, arm: -1, bucket: -1}, 'standard pad has all four joints');
assert.deepEqual(machineDrive(sample({}, wheel([1, 0, 1, 1]), stick([0, 1, -1, 0]))),
  {forward: 1, steer: 1}, 'the wheel drives when paired');
assert.deepEqual(machineDrive(sample({}, stick([0, -1, 1, 0]))), {forward: 1, steer: 1}, 'the stick can drive alone');
assert.deepEqual(machineDrive(sample({KeyS: true}, standard([0, -1, 0, 0]))),
  {forward: -1, steer: 0}, 'the keyboard takes over a held analog control');

for (const id of digMachineIds(true)) {
  for (const input of [sample({KeyW: true}), sample({}, standard([0, -1, 0, 0])),
    sample({}, wheel([0, 0, 1, 1]), stick([0, 0, 0, 0]))]) {
    const yard = {...createDigSandbox({town: true, playerId: 'machine-input-' + id}), activeMachine: id, mode: 'drive'};
    const before = digSandboxMachineState(yard);
    const after = digSandboxMachineState(stepDigSandbox(yard, digStepControls(id, 'drive', input), .25));
    assert(Math.hypot(after.x - before.x, after.z - before.z) > 0, id + ' moves through the yard adapter');
  }
  for (const controllers of [[], [standard([0, 0, 0, 0])], [wheel([0, 0, 0, 1]), stick([0, 0, 0, 0])]]) {
    const options = controllers.length ? {device: controllers[0].pad, controllers} : {};
    const card = digMachineControls(id, options);
    assert.match(card, /own driving and working controls/);
    assert.match(card, /Choose another machine/);
    assert.doesNotMatch(card, /unassigned control/, id);
    if (controllers.length) assert.doesNotMatch(card, /<dt>(?:W|Space|Tab|Q|Esc)<\/dt>/);
  }
}
closeDigSandbox();

for (const [id, mode, wanted] of [
  ['excavator', 'work', {action: 'dig'}], ['dumpTruck', 'work', {action: 'tip'}],
  ['trencher', 'work', {action: 'trench'}], ['dozer', 'drive', {controls: {working: true}}],
  ['roller', 'drive', {controls: {working: true}}], ['paver', 'drive', {controls: {working: true, forward: .5}}],
  ['loader', 'work', {controls: {scoop: true, tip: true}}], ['mixer', 'work', {controls: {pour: true, chute: -1}}],
  ['drill', 'work', {controls: {mastDown: true, feed: 1}}],
]) {
  const keyboard = {Space: true, KeyW: true, ShiftLeft: true, KeyE: true, KeyA: true};
  const gamepad = standard([0, -1, -1, 0], [4, 5, 6, 7]);
  const wheelRig = wheel([0, 0, 1, 1], [6, 7, 8]);
  const joystick = stick([0, -1, -1, 0]);
  for (const result of [routed(id, mode, keyboard), routed(id, mode, {}, gamepad), routed(id, mode, {}, wheelRig, joystick)]) {
    if (wanted.action) assert.equal(result.action, wanted.action, id);
    for (const [key, value] of Object.entries(wanted.controls ?? {})) assert.equal(result.controls[key], value, id + ' ' + key);
  }
}
assert.equal(routed('drill', 'work', {}, standard([], [2, 7])).controls.feed, -1);
assert.equal(routed('drill', 'work', {}, wheel([0, 0, -1, -1])).controls.feed, -1);
assert.equal(routed('borer', 'work', {}, stick([-1, -1, 0, 0])).controls.slope, 1);
assert.equal(routed('borer', 'work', {}, standard([0, -1, 0, 1])).controls.slope, -1);
assert.equal(routed('borer', 'work', {}, stick([0, 0, 0, 0])).controls.padLever, true, 'centering the analog lever releases thrust');

const pressed = [wheel([0, 0, -1, 1], [9, 10, 12, 15, 16]), stick([0, 0, 0, 0])];
const first = machineControllerEdges(pressed, new Map());
assert.deepEqual(new Set(first.pressed.map(({name}) => name)),
  new Set(['pause', 'help', 'machine-mode-toggle', 'machine-switch', 'camera-cycle']));
assert.equal(machineControllerEdges(pressed, first.current).pressed.length, 0);
const captured = machineControllerEdges(pressed, new Map(), true);
assert.equal(captured.pressed.length, 0, 'setup owns input while open');
assert.equal(machineControllerEdges(pressed, captured.current).pressed.length, 0, 'held setup buttons cannot leak');
assert.equal(digStepControls('excavator', 'work', sample(), true).action, 'load');
const wheelJob = machineHomeActions(sample({}, wheel([0, 0, -1, 1], [18])));
assert(wheelJob.job && !wheelJob.interact, 'choose a bucket job without stepping out');
assert.equal(machineHomeActions(sample({}, wheel([0, 0, -1, 1], [14]))).job, false);
assert.equal(machineHomeActions(sample({}, stick([0, 0, 0, 0], [16]))).job, false, 'the camera button leaves the bucket job alone');
assert.equal(machineHomeActions(sample({}, stick([0, 0, 0, 0], [19]))).job, true);
const slopeOnly = [wheel([0, 0, -1, 1], [11, 13])];
assert.equal(machineControllerEdges(slopeOnly, new Map()).pressed.length, 0, 'slope controls cannot send or hand over the bore');
assert.deepEqual(machineControllerEdges([wheel([0, 0, -1, 1], [17, 18])], new Map()).pressed.map(row => row.name),
  ['machine-send', 'machine-lever']);
const rebound = standard([0, 0, 0, 0], [12]);
rebound.bindings = {'machine.work': button(12)};
assert.equal(routed('dozer', 'drive', {}, rebound).controls.working, true);
assert.match(digMachineControls('dozer', {device: rebound.pad, controllers: [rebound]}), /D-pad ↑/);
assert.equal(findMovedAxis([0, 0, 0, 0], [0, .02, -.1, .72]), 3);

const legacy = {deviceId: 'Old stick', axes: {swing: 2, boom: 1, arm: 0, bucket: 3}};
const values = new Map([['duel_machine_input_v1', JSON.stringify(legacy)], ['the-duel-players-v1', 'fixture']]);
const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)};
const settings = migrateMachineInput(storage);
assert.equal(settings.machineDeviceId, legacy.deviceId);
assert.equal(values.has('duel_machine_input_v1'), false);
assert.equal(values.has(CONTROLLER_INPUT_STORAGE_KEY), true);
const oldController = {pad: pad(legacy.deviceId, 0, [-.5, -.6, .4, 0]), bindings: settings.devices.get(legacy.deviceId)};
assert.deepEqual(digStepControls('borer', 'work', readMachineInput({}, [oldController], settings.machineDeviceId)).controls,
  {forward: .6, keyboardLever: false, padLever: true, steer: .4, slope: .5});
const selectedWheel = wheel([.4, -.6, 1, 1]);
const setupInput = readMachineInput({}, [selectedWheel], settings.machineDeviceId, selectedWheel.pad.id);
assert.equal(digStepControls('borer', 'drive', setupInput).controls.forward, 1,
  'a device chosen in setup uses learned pedals ahead of legacy raw axes');
assert.equal(saveControllerBinding(legacy.deviceId, 'machine.work', button(12), storage), true);
assert.equal(values.get('the-duel-players-v1'), 'fixture');
assert.equal(readControllerSettings(storage).devices.get(legacy.deviceId)['machine.work'].index, 12);

console.log('Machine input: ten yard machines, three input sets, binding names, controller edges and legacy calibration passed.');
