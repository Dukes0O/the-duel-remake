import {finishControlInstructions, missingControlName} from '../control-text.js';
import {actionAmount, availablePauseBinding, configuredAmount, configuredBinding, configuredControllerKind,
  inputActions, suggestedBinding} from '../input-contexts.js';
import {controllerActionAmount, controllerSlot} from '../input-setup.js';
import {controlsHelpButton} from '../input-contexts.js';

const actions = Object.entries(inputActions('machine'));
const held = actions.filter(([, action]) => action.mode === 'held').map(([name]) => name);
const edge = actions.filter(([, action]) => action.mode === 'edge').map(([name]) => name);
const axisDirections = {
  swingLeft: ['swing', -1], swingRight: ['swing', 1],
  boomUp: ['boom', 1], boomDown: ['boom', -1],
  armIn: ['arm', -1], armOut: ['arm', 1],
  bucketCurl: ['bucket', -1], bucketDump: ['bucket', 1],
};
const driveDirections = ['driveForward', 'driveBack', 'driveLeft', 'driveRight'];

export function machineWheelDrives(controllers) {
  return controllers.some(({pad, bindings}) => configuredControllerKind(pad, bindings) === 'wheel' &&
    (bindings?.['car.steering'] || driveDirections.some(name => configuredBinding('machine', name, bindings))));
}

export function machineUsesBinding(pad, bindings, name, wheelPresent) {
  return !wheelPresent || !driveDirections.includes(name) || configuredControllerKind(pad, bindings) !== 'joystick' ||
    !!configuredBinding('machine', name, bindings);
}

export const machineJointBinding = (name, bindings) => bindings?.['machine.' + axisDirections[name]?.[0]];

function axisAmount(pad, binding, name) {
  // A calibrated slider has its two ends at 0 and 1. Halfway is neutral
  // for excavator work. Old signed axes already have a neutral centre.
  if (name === 'bucket' && binding.kind === 'axis' && binding.negative == null)
    return 2 * controllerActionAmount(pad, binding, 0) - 1;
  return controllerActionAmount(pad, binding);
}

function controllerAmount(pad, bindings, name, legacyDevice) {
  if (name === 'help') {
    const button = pad.buttons?.[controlsHelpButton(pad, bindings)];
    return Number(!!button?.pressed || (button?.value ?? 0) >= .5);
  }
  if (name === 'pause') return controllerActionAmount(pad, availablePauseBinding('machine', pad, bindings));
  const direct = configuredBinding('machine', name, bindings);
  if (!direct) {
    const [axis, direction] = axisDirections[name] ?? [];
    const learned = machineJointBinding(name, bindings);
    if (learned) return Math.max(0, direction * axisAmount(pad, learned, axis));
    if (legacyDevice) {
      const legacyAxis = {
        driveForward: ['boom', -1, 1], driveBack: ['boom', 1, 1],
        driveLeft: ['swing', -1, 0], driveRight: ['swing', 1, 0],
        slopeUp: ['arm', -1, 3], slopeDown: ['arm', 1, 3],
      }[name];
      if (legacyAxis) {
        const [key, sign, index] = legacyAxis;
        const raw = pad.axes?.[bindings?.['machine.' + key]?.index ?? index] || 0;
        return Math.abs(raw) < .12 ? 0 : Math.max(0, sign * raw);
      }
    }
  }
  return configuredAmount('machine', name, pad, bindings);
}

export function machineKeyboardLabel(names) {
  return [...new Set([names].flat().flatMap(name => inputActions('machine')[name]?.keyboard.map(code =>
    code.replace(/^(Key|Arrow)/, '').replace(/^(Shift)(?:Left|Right)$/, '$1')) ?? []))].join(' / ');
}

const homeNames = {mode: 'home-machine-mode', work: 'work', unload: 'unload', lower: 'boomDown',
  fast: 'drillFast', reverse: 'drillReverse', interact: 'interact'};
const homeDefaults = Object.fromEntries(Object.entries(homeNames).map(([key, name]) => [key, machineKeyboardLabel(name)]));

export function homeMachineLabels(label, controller = false) {
  if (!controller) return homeDefaults;
  return {...Object.fromEntries(Object.entries(homeNames).map(([key, name]) => [key, label(name)])),
    mode: label('machine-mode-toggle')};
}

const homeMachineTasks = {mode: 'Change work mode', work: 'Work the machine', unload: 'Unload', lower: 'Lower the boom',
  fast: 'Feed the drill faster', reverse: 'Reverse the drill', interact: 'Use the machine'};

export function homeMachineWords(text, labels) {
  return finishControlInstructions((text ?? '').replace(/\{(mode|work|unload|lower|fast|reverse|interact)\}/g,
    (_, key) => (labels ?? homeDefaults)[key] || missingControlName(homeMachineTasks[key])));
}

export function machineButtons(pad, bindings) {
  return new Set(edge.filter(name => controllerAmount(pad, bindings, name, false) >= .5));
}

// Both the Dig frame and borrowed rigs read this plain input snapshot. A
// held key takes precedence over the analog controls for the same motion.
export function readMachineInput(keys = {}, controllers = [], legacyDeviceId = null, setupDeviceId = null) {
  const keyboard = Object.fromEntries(held.map(name => [name, actionAmount('machine', name, {keys})]));
  const analog = {};
  let device = null, hasDrivePad = false;
  const wheelPresent = machineWheelDrives(controllers);
  for (const {pad, bindings} of controllers) {
    const ownDevice = (setupDeviceId ?? legacyDeviceId) === pad.id;
    hasDrivePad ||= ownDevice || pad.mapping === 'standard' || driveDirections.some(name =>
      configuredBinding('machine', name, bindings) || suggestedBinding('machine', name, pad, bindings));
    for (const name of held) {
      if (!machineUsesBinding(pad, bindings, name, wheelPresent)) continue;
      // A choice made in shared setup uses the learned layout before raw axes.
      const rawFallback = ownDevice && (!setupDeviceId || !suggestedBinding('machine', name, pad, bindings));
      const value = controllerAmount(pad, bindings, name, rawFallback);
      if (value > (analog[name] ?? 0)) {
        analog[name] = value;
        device = pad;
      }
    }
  }
  return {keyboard, analog, device, hasDrivePad};
}

const button = ({keyboard, analog}, name) => !!keyboard[name] || (analog[name] ?? 0) >= .5;
function signed({keyboard, analog}, positive, negative, positiveAlias, negativeAlias) {
  const p = keyboard[positive] || keyboard[positiveAlias];
  const n = keyboard[negative] || keyboard[negativeAlias];
  return p || n ? Number(!!p) - Number(!!n) : (analog[positive] ?? 0) - (analog[negative] ?? 0);
}

export function machineDrive(input, arrows = false) {
  return {forward: signed(input, 'driveForward', 'driveBack', arrows && 'arrowForward', arrows && 'arrowBack'),
    steer: signed(input, 'driveRight', 'driveLeft', arrows && 'arrowRight', arrows && 'arrowLeft')};
}

export function machineJoints(input, arrows = false) {
  return {swing: signed(input, 'swingRight', 'swingLeft', arrows && 'arrowRight', arrows && 'arrowLeft'),
    boom: signed(input, 'boomUp', 'boomDown', arrows && 'arrowForward', arrows && 'arrowBack'),
    arm: signed(input, 'armOut', 'armIn'), bucket: signed(input, 'bucketDump', 'bucketCurl')};
}

export function machineDrillControls(input, mode, arrows = false) {
  if (mode !== 'work') return {...machineDrive(input, true), mastDown: false, feed: 0};
  const reverse = button(input, 'drillReverse') || (arrows && input.keyboard.arrowBack);
  const fast = button(input, 'drillFast') || (arrows && input.keyboard.arrowForward);
  return {mastDown: true, feed: reverse ? -1 : button(input, 'work') ? fast ? 1 : .5 : 0};
}

export function borrowedMachine(state, switches) {
  const world = state.arena?.worldJob;
  return !state.onFoot && world?.definition?.id === 'open-roam' && switches?.enabled('home-ground') === true &&
    ['excavator', 'drill'].includes(world.vehicle?.id) ? world.vehicle.id : null;
}

export function machineHomeActions(input) {
  return {drive: machineDrive(input, true), joints: machineJoints(input, true),
    drill: machineDrillControls(input, 'work', true), work: button(input, 'work'), unload: button(input, 'unload'),
    interact: button(input, 'interact'), job: button(input, 'machine-home-job')};
}

export function digStepControls(id, mode, input, loadPressed = false) {
  const work = mode === 'work', working = button(input, 'work');
  const drive = machineDrive(input, ['drill', 'loader', 'mixer'].includes(id));
  switch (id) {
    case 'excavator':
      return {controls: work ? machineJoints(input) : drive, action: loadPressed ? 'load' : work && working ? 'dig' : null};
    case 'dumpTruck':
      return {controls: work ? machineJoints(input) : drive, action: work && working ? 'tip' : null};
    case 'trencher':
      return {controls: drive, action: work && working ? 'trench' : null};
    case 'drill':
      return {controls: machineDrillControls(input, mode)};
    case 'loader':
      return {controls: {...drive, scoop: working, tip: button(input, 'unload')}};
    case 'mixer':
      return {controls: work ? {chute: signed(input, 'chuteRight', 'chuteLeft'), pour: working} : drive};
    case 'dozer':
    case 'roller':
    case 'paver':
      return {controls: {...drive, forward: id === 'paver' && button(input, 'slow') ? drive.forward * .5 : drive.forward, working}};
    case 'borer':
      return {controls: {...drive, keyboardLever: !!(input.keyboard.driveForward || input.keyboard.driveBack),
        padLever: work && input.hasDrivePad,
        slope: signed(input, 'slopeUp', 'slopeDown')}};
  }
}

// Physical edges are tracked even while a menu has captured the controls.
export function machineControllerEdges(controllers, previous, blocked = false) {
  const current = new Map(), pressed = [];
  for (const {pad, bindings} of controllers) {
    const slot = controllerSlot(pad), down = machineButtons(pad, bindings);
    current.set(slot, down);
    if (controllerAmount(pad, bindings, 'unload', false) >= .5) down.add('unload');
    if (!blocked) for (const name of down) if (!previous.get(slot)?.has(name)) pressed.push({name, pad});
  }
  return {current, pressed};
}

const driveRows = [
  ['Forward and reverse', 'driveForward', 'driveBack'],
  ['Steer left and right', 'driveLeft', 'driveRight'],
];
const joints = [
  ['Swing', 'swingLeft', 'swingRight'], ['Raise and lower the boom', 'boomUp', 'boomDown'],
  ['Move the arm', 'armIn', 'armOut'], ['Curl and dump the bucket', 'bucketCurl', 'bucketDump'],
];
const workRows = {
  excavator: [...joints, ['Dig with the bucket', 'work'], ['Empty the bucket or load the truck', 'unload']],
  dumpTruck: [['Tip the load', 'work']],
  trencher: [['Lower the chain and cut while driving', 'work']],
  drill: [['Feed the drill', 'work'], ['Feed harder while drilling', 'drillFast'], ['Reverse the bit', 'drillReverse']],
  dozer: [['Gather dirt while driving. Release to spread it', 'work']],
  roller: [['Compact the fill while driving', 'work']],
  paver: [['Pave while driving', 'work'], ['Drive slowly for a smooth surface', 'slow']],
  loader: [['Scoop into the bucket', 'work'], ['Lift and tip the bucket', 'unload']],
  mixer: [['Swing the chute', 'chuteLeft', 'chuteRight'], ['Fill or pour concrete', 'work']],
  borer: [['Push or pull the thrust lever in work mode', 'driveForward', 'driveBack'],
    ['Raise and lower the bore slope', 'slopeUp', 'slopeDown'],
    ['Send the apprentice', 'machine-send'], ['Take or hand back the lever', 'machine-lever']],
};

export function machineHelpGroups(id, {home = false, device = null} = {}) {
  const usesArrows = !device && (home || ['drill', 'loader', 'mixer'].includes(id));
  const directions = usesArrows ? driveRows.map(([label, ...names], index) =>
    [label, ...names, ...(index === 0 ? ['arrowForward', 'arrowBack'] : ['arrowLeft', 'arrowRight'])]) : driveRows;
  const mode = home && !device ? 'home-machine-mode' : 'machine-mode-toggle';
  const modeLabel = id === 'drill' ? 'Raise or lower the mast' : 'Change between driving and working';
  return [
    ...directions,
    ...(!['dozer', 'roller', 'paver', 'loader'].includes(id) ? [[modeLabel, mode]] : []),
    ...(workRows[id] ?? []),
    ...(home ? [
      ...(id === 'excavator' ? [['Choose the bucket job', 'machine-home-job']] : []),
      ['Hold to step out', 'interact'],
    ] : [['Choose another machine', 'machine-switch']]),
    ['Change the camera', 'camera-cycle'],
    ...(!device ? [['Mute', 'mute']] : []),
  ];
}
