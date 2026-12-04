import {controllerActionAmount, controllerKind, sameControl, wheelRotation} from './input-setup.js';
import { CAMERA_CYCLE_KEY } from './camera-views.js';

function inputBinding(mode, keyboard = [], gamepad = null, mouse = null) {
  return Object.freeze({
    mode, keyboard: Object.freeze(keyboard),
    gamepad: gamepad && Object.freeze(gamepad), mouse: mouse && Object.freeze(mouse),
  });
}

// These keys reach the borrowed excavator only while it is being driven.
// Its existing machine adapter still takes a key-shaped command record.
const homeDigger = Object.freeze({
  diggerArmIn: inputBinding('held', ['KeyI']),
  diggerArmOut: inputBinding('held', ['KeyK']),
  diggerBucketCurl: inputBinding('held', ['KeyJ']),
  diggerBucketDump: inputBinding('held', ['KeyL']),
  diggerEmptyBucket: inputBinding('held', ['KeyE']),
  diggerChangeJob: inputBinding('held', ['KeyG']),
});

const carActions = Object.freeze({
  // Keep the dispatch order when several controller buttons are pressed together.
  pause: inputBinding('edge', ['Escape', 'KeyP'], {button: 9}),
  help: inputBinding('edge', ['KeyH'], {button: 8}),
  'camera-cycle': inputBinding('edge', [CAMERA_CYCLE_KEY], {button: 3}),
  'shift-up': inputBinding('edge', ['KeyE'], {button: 5}),
  'shift-down': inputBinding('edge', ['KeyQ'], {button: 4}),
  'weapon:ufo': inputBinding('edge', ['Digit1'], {button: 12}),
  'weapon:bomb': inputBinding('edge', ['Digit2'], {button: 15}),
  'weapon:crossbow': inputBinding('edge', ['Digit3'], {button: 13}),
  'weapon:star': inputBinding('edge', ['Digit4'], {button: 14}),
  'deep-ping': inputBinding('edge', ['KeyR'], {button: 1}), // Sonar in the dive and recover on the Night 1 bridge.
  'deep-surface': inputBinding('edge', ['KeyU']),
  'town-bell': inputBinding('edge', ['KeyB']),
  mute: inputBinding('edge', ['KeyM']),
  restart: inputBinding('edge'), // The pause/menu command can restart without a key or a controller button.
  throttle: inputBinding('held', ['ArrowUp', 'KeyW'], {button: 7, analog: true}),
  brake: inputBinding('held', ['ArrowDown', 'KeyS'], {button: 6, analog: true}),
  steerLeft: inputBinding('held', ['ArrowLeft'], {axis: 0, direction: -1, deadZone: .12}),
  steerRight: inputBinding('held', ['ArrowRight'], {axis: 0, direction: 1, deadZone: .12}),
  boost: inputBinding('held', ['Space'], {button: 0}),
  interact: inputBinding('held', ['KeyF'], {button: 2}), // Leave the car, lift a part in the dive, or work a Bowl weapon.
  ...homeDigger,
});

export const MENU_NAVIGATION = Object.freeze({
  'menu-back': inputBinding('edge', ['Escape'], {button: 1}),
  'menu-confirm': inputBinding('edge', ['Enter', 'NumpadEnter', 'Space'], {button: 0}),
  'menu-up': inputBinding('edge', ['ArrowUp'], {button: 12}),
  'menu-down': inputBinding('edge', ['ArrowDown'], {button: 13}),
  'menu-left': inputBinding('edge', ['ArrowLeft'], {button: 14}),
  'menu-right': inputBinding('edge', ['ArrowRight'], {button: 15}),
  'menu-next': inputBinding('edge', ['Tab'], {button: 5}),
  'menu-previous': inputBinding('edge', ['Shift+Tab'], {button: 4}),
});

const menuActions = Object.freeze({
  ...MENU_NAVIGATION,
  'camera-cycle': inputBinding('edge', [CAMERA_CYCLE_KEY], {button: 3}),
  mute: inputBinding('edge', ['KeyM']),
});

const lessonActions = Object.freeze({
  'menu-back': MENU_NAVIGATION['menu-back'],
  'menu-confirm': inputBinding('edge', ['Enter', 'NumpadEnter']),
  'lesson-run:watch': inputBinding('edge', ['Digit1', 'Numpad1']),
  'lesson-run:follow': inputBinding('edge', ['Digit2', 'Numpad2']),
  'lesson-run:your-turn': inputBinding('edge', ['Digit3', 'Numpad3']),
  'lesson-run:beat': inputBinding('edge', ['Digit4', 'Numpad4']),
});

const footUse = inputBinding('held', ['KeyF'], {button: 2});
const rawStickAxis = (axis, direction) => ({axis, direction, deadZone: .18, raw: true});
const footActions = Object.freeze({
  pause: inputBinding('edge', ['Escape', 'KeyP'], {button: 9}),
  help: inputBinding('edge', ['KeyH'], {button: 8}),
  'foot-camera-cycle': inputBinding('edge', [CAMERA_CYCLE_KEY]),
  'gear:1': inputBinding('edge', ['Digit1'], {button: 12}),
  'gear:2': inputBinding('edge', ['Digit2'], {button: 15}),
  'gear:3': inputBinding('edge', ['Digit3'], {button: 13}),
  'belt:draw': inputBinding('edge', ['KeyZ'], {button: 3}),
  'belt:previous': inputBinding('edge', ['BracketLeft'], {button: 4}),
  'belt:next': inputBinding('edge', ['BracketRight'], {button: 5}),
  // Left and right arrows and A/D turn. Q/E and the left stick sidestep.
  forward: inputBinding('held', ['KeyW', 'ArrowUp'], rawStickAxis(1, -1)),
  back: inputBinding('held', ['KeyS', 'ArrowDown'], rawStickAxis(1, 1)),
  left: inputBinding('held', ['KeyQ'], rawStickAxis(0, -1)),
  right: inputBinding('held', ['KeyE'], rawStickAxis(0, 1)),
  turnLeft: inputBinding('held', ['KeyA', 'ArrowLeft']),
  turnRight: inputBinding('held', ['KeyD', 'ArrowRight']),
  sprint: inputBinding('held', ['ShiftLeft', 'ShiftRight'], {button: 10}),
  jump: inputBinding('held', ['Space'], {button: 0}),
  use: footUse,
  'enter-car': footUse, // The simulation decides what the same hold does here.
  fire: inputBinding('held', [], {button: 7, threshold: .2}, {button: 0}),
  aim: inputBinding('held', [], {button: 6, threshold: .2}, {button: 2}),
  lookX: inputBinding('delta', [], {axis: 2}, {delta: 'movementX'}),
  lookY: inputBinding('delta', [], {axis: 3}, {delta: 'movementY'}),
  // These controls are read by Home Ground only while its switch is on.
  homeBuild: inputBinding('held', ['KeyB']),
  homeTurn: inputBinding('held', ['KeyR']),
  homePiece: inputBinding('held', ['KeyG']),
  homeView: inputBinding('held', ['KeyV']),
  homeBurst: inputBinding('held', ['KeyX']),
  homeEat1: inputBinding('held', ['Digit4']),
  homeEat2: inputBinding('held', ['Digit5']),
  homeEat3: inputBinding('held', ['Digit6']),
  homeProtein: inputBinding('held', ['KeyT']),
});

const footLookActions = ['lookX', 'lookY'];
const footMouseButtons = Object.fromEntries(Object.entries(footActions)
  .filter(([, {mouse}]) => mouse?.button != null)
  .map(([name, {mouse}]) => [mouse.button, name]));

// Kestrel One's cyclic, collective and pedals share the 18% stick dead zone
// with the fighter. H and the controller's X button can hook or hold water.
const heliHook = inputBinding('edge', ['KeyH'], {button: 2});
const heliActions = Object.freeze({
  pause: inputBinding('edge', ['Escape'], {button: 9}),
  'heli-hook': heliHook,
  'heli-camera': inputBinding('edge', [CAMERA_CYCLE_KEY], {button: 3}),
  'heli-autopilot': inputBinding('edge', ['KeyP'], {button: 1}),
  'heli-cruise': inputBinding('edge', ['Enter'], {button: 0}),
  'heli-radio': inputBinding('edge', ['KeyR'], {button: 5}),
  'heli-map': inputBinding('edge', ['KeyN']),
  mute: inputBinding('edge', ['KeyM']),
  liftPosition: inputBinding('held'), // Calibrated slider, from minimum to maximum collective.
  liftUp: inputBinding('held', ['KeyW'], rawStickAxis(3, -1)),
  liftDown: inputBinding('held', ['KeyS'], rawStickAxis(3, 1)),
  pitchForward: inputBinding('held', ['ArrowUp'], rawStickAxis(1, -1)),
  pitchBack: inputBinding('held', ['ArrowDown'], rawStickAxis(1, 1)),
  rollLeft: inputBinding('held', ['ArrowLeft'], rawStickAxis(0, -1)),
  rollRight: inputBinding('held', ['ArrowRight'], rawStickAxis(0, 1)),
  yawLeft: inputBinding('held', ['KeyA'], rawStickAxis(2, -1)),
  yawRight: inputBinding('held', ['KeyD'], rawStickAxis(2, 1)),
  pour: inputBinding('held', heliHook.keyboard, heliHook.gamepad),
  reelIn: inputBinding('held', ['BracketLeft']),
  reelOut: inputBinding('held', ['BracketRight']),
});

// Use the same lookups as the other contexts during their migration.
function actionContext(actions) {
  const keyboard = {}, gamepad = [], held = {};
  for (const [name, binding] of Object.entries(actions)) {
    if (binding.mode === 'held') {
      held[name] = binding.keyboard;
      continue;
    }
    if (binding.mode !== 'edge') continue;
    for (const code of binding.keyboard) keyboard[code] = name;
    if (binding.gamepad) gamepad.push(Object.freeze([binding.gamepad.button, name]));
  }
  return Object.freeze({
    actions, keyboard: Object.freeze(keyboard), gamepad: Object.freeze(gamepad), held: Object.freeze(held),
  });
}

// The active context keeps these controls from reaching another mode.
export const INPUT_CONTEXTS = Object.freeze({
  car: actionContext(carActions),
  menu: actionContext(menuActions),
  foot: actionContext(footActions),
  heli: actionContext(heliActions),
  lesson: actionContext(lessonActions),
  // The controller setup view uses these bindings to build the Photo mode group.
  photo: Object.freeze({ keyboard: Object.freeze({ Escape: 'photo-exit', Space: 'photo-capture',
    ArrowUp: 'photo-forward', ArrowDown: 'photo-back', ArrowLeft: 'photo-left', ArrowRight: 'photo-right' }),
    gamepad: Object.freeze([[1, 'photo-exit'], [0, 'photo-capture']]), held: Object.freeze({}) }),
  machine: Object.freeze({ keyboard: Object.freeze({ Escape: 'pause', Tab: 'machine-mode-toggle', KeyQ: 'machine-switch' }),
    gamepad: Object.freeze([[9, 'pause'], [0, 'machine-mode-toggle']]),
    held: Object.freeze({ driveForward: Object.freeze(['KeyW']), driveBack: Object.freeze(['KeyS']),
      driveLeft: Object.freeze(['KeyA']), driveRight: Object.freeze(['KeyD']),
      swingLeft: Object.freeze(['KeyA']), swingRight: Object.freeze(['KeyD']),
      boomUp: Object.freeze(['KeyW']), boomDown: Object.freeze(['KeyS']),
      armIn: Object.freeze(['KeyI']), armOut: Object.freeze(['KeyK']),
      bucketCurl: Object.freeze(['KeyJ']), bucketDump: Object.freeze(['KeyL']) }) }),
  // TOWN-FIRE-JOB: the fire truck is driven as a car, but H is the water, as it is in the helicopter (Claude, 5 November: one
  // key for water everywhere is easier for a child to remember). Holding H sprays; help stays on the gamepad's Back button.
  firetruck: actionContext(Object.freeze({
    ...carActions,
    help: inputBinding('edge', [], carActions.help.gamepad),
    spray: inputBinding('held', carActions.help.keyboard),
  })),
});

// Preview keeps one help control across all activities. The legacy contexts
// retain H for water and the hook until the controls switch is released.
export const CONTROLLER_HELP = 'controller.help';
const helpAction = carActions.help;
const previewWaterKey = ['KeyY'];
const previewFlight = {
  ...heliActions,
  'heli-hook': inputBinding('edge', previewWaterKey, heliHook.gamepad),
  pour: inputBinding('held', previewWaterKey, heliActions.pour.gamepad),
  help: helpAction,
};
const previewFireTruck = {
  ...INPUT_CONTEXTS.firetruck.actions,
  help: helpAction,
  spray: inputBinding('held', previewWaterKey),
};
const skiActions = {
  turnLeft: inputBinding('held', ['KeyA', 'ArrowLeft'], rawStickAxis(0, -1)),
  turnRight: inputBinding('held', ['KeyD', 'ArrowRight'], rawStickAxis(0, 1)),
  skate: inputBinding('held', ['KeyW', 'ArrowUp'], rawStickAxis(1, -1)),
  skid: inputBinding('held', ['KeyS', 'ArrowDown'], rawStickAxis(1, 1)),
  brake: inputBinding('held', [], {button: 6}),
  tuck: inputBinding('held', ['ShiftLeft', 'ShiftRight'], {button: 7}),
  pop: inputBinding('held', ['Space'], {button: 0}),
  'heli-camera': heliActions['heli-camera'],
  pause: heliActions.pause,
  mute: heliActions.mute,
  help: helpAction,
};

export function inputActions(context, controlsSetup = false) {
  if (context === 'ski') return skiActions;
  if (controlsSetup && context === 'heli') return previewFlight;
  if (controlsSetup && context === 'firetruck') return previewFireTruck;
  return INPUT_CONTEXTS[context]?.actions;
}

export function controlsHelpButton(pad, bindings) {
  const assigned = bindings?.[CONTROLLER_HELP];
  if (assigned?.kind === 'button') return assigned.index;
  return pad.mapping === 'standard' && controllerKind(pad, bindings?.['car.steering']) === 'gamepad'
    ? helpAction.gamepad.button : null;
}

const MACHINE_AXES = Object.freeze(['swing', 'boom', 'arm', 'bucket']);
const deadzone = value => Math.abs(value || 0) < .12 ? 0 : Math.max(-1, Math.min(1, value));

export function machineControlInput(keys = {}, pad = null, mode = 'drive', mapping = null) {
  const held = (name) => heldInput('machine', name, keys);
  const controls = mode === 'work'
    ? { swing: Number(held('swingRight')) - Number(held('swingLeft')),
      boom: Number(held('boomUp')) - Number(held('boomDown')),
      arm: Number(held('armOut')) - Number(held('armIn')),
      bucket: Number(held('bucketDump')) - Number(held('bucketCurl')) }
    : { forward: Number(held('driveForward')) - Number(held('driveBack')),
      steer: Number(held('driveRight')) - Number(held('driveLeft')) };
  if (pad?.axes && mapping?.axes && mode === 'work') {
    for (const name of MACHINE_AXES) {
      const axis = mapping.axes[name];
      if (Number.isInteger(axis) && axis >= 0 && axis < pad.axes.length) controls[name] = deadzone(pad.axes[axis]);
    }
  } else if (pad?.axes && mapping?.drive && mode === 'drive') {
    const { steer, forward } = mapping.drive;
    if (Number.isInteger(steer) && steer < pad.axes.length) controls.steer = deadzone(pad.axes[steer]);
    if (Number.isInteger(forward) && forward < pad.axes.length) controls.forward = -deadzone(pad.axes[forward]);
  }
  return controls;
}

export function keyboardAction(context, code, shiftKey = false, controlsSetup = false) {
  if (controlsSetup) {
    if (helpAction.keyboard.includes(code) && context !== 'menu') return 'help';
    if (context === 'heli') {
      if (previewFlight['heli-hook'].keyboard.includes(code)) return 'heli-hook';
      if (heliHook.keyboard.includes(code)) return null;
    }
  }
  const key = context === 'menu' && code === 'Tab' && shiftKey ? 'Shift+Tab' : code;
  return INPUT_CONTEXTS[context]?.keyboard[key] ?? null;
}

export function heldInput(context, name, keys) {
  return INPUT_CONTEXTS[context]?.held[name]?.some(code => !!keys[code]) ?? false;
}

export function gamepadEdgeActions(context, pressed, previous) {
  const map = INPUT_CONTEXTS[context]?.gamepad;
  if (!map) return [];
  return map.filter(([index]) => pressed[index] && !previous[index]).map(([, action]) => action);
}

// Actions expose an unsigned amount. Read each device on its own when the
// driving adapter needs to give a held key priority over an analog control.
export function actionAmount(context, name, {keys, pad, pressed, pointer, controlsSetup} = {}) {
  const binding = inputActions(context, controlsSetup)?.[name];
  if (!binding || binding.mode === 'delta') return 0;
  if (keys && binding.keyboard.some(code => !!keys[code])) return 1;
  if (binding.mouse?.button != null && pointer?.[name]) return 1;
  const gamepad = binding.gamepad;
  if (!gamepad) return 0;
  if (gamepad.axis != null) {
    const amount = (pad?.axes?.[gamepad.axis] || 0) * gamepad.direction;
    if (gamepad.raw) return amount >= gamepad.deadZone ? Math.min(1, amount) : 0;
    return Math.max(0, Math.min(1, (amount - gamepad.deadZone) / (1 - gamepad.deadZone)));
  }
  const button = pad?.buttons?.[gamepad.button];
  if (gamepad.threshold != null) return Number((button?.value || 0) > gamepad.threshold);
  if (gamepad.analog) return Math.max(0, Math.min(1, button?.value || 0));
  return Number(!!(pressed?.[gamepad.button] ?? button?.pressed));
}

export function keyboardSteeringDirection(keys, context = 'car') {
  const keyboard = {keys};
  return actionAmount(context, 'steerRight', keyboard) - actionAmount(context, 'steerLeft', keyboard);
}

export function readHomeDiggerActions(context, keyboard) {
  return Object.fromEntries(Object.keys(homeDigger).map(name => [name, actionAmount(context, name, keyboard)]));
}

export function legacyHomeDiggerKeys(actions) {
  return Object.fromEntries(Object.entries(homeDigger).map(([name, binding]) => [binding.keyboard[0], !!actions[name]]));
}

export function carGamepadDrive(pad, pressed, context = 'car') {
  const gamepad = {pad, pressed};
  const amount = name => actionAmount(context, name, gamepad);
  return {
    throttle: amount('throttle'),
    brake: amount('brake'),
    steer: amount('steerRight') - amount('steerLeft'),
    boost: amount('boost') > 0,
    interact: amount('interact') > 0,
  };
}

const WHEEL_PEDAL_REST = .03;

// Only a wheel turns through a physical steering angle. Sticks keep their normal range.
export function calibratedCarDrive(pad, bindings, context, drive) {
  const binding = name => bindings?.[context + '.' + name] ?? bindings?.['car.' + name];
  const steering = binding('steering');
  if (steering?.kind === 'axis') {
    if (controllerKind(pad, steering) === 'wheel') {
      const {travel, lock} = wheelRotation(steering);
      drive.steer = Math.max(-1, Math.min(1, controllerActionAmount(pad, steering, 0) * travel / lock));
    } else {
      drive.steer = controllerActionAmount(pad, steering, INPUT_CONTEXTS.car.actions.steerRight.gamepad.deadZone);
    }
  }
  for (const pedal of ['throttle', 'brake']) {
    if (binding(pedal)) drive[pedal] = Math.max(0, controllerActionAmount(pad, binding(pedal), WHEEL_PEDAL_REST));
  }
  return drive;
}

export function calibratedLiftBinding(bindings) {
  // First-use setup already learns this slider for the machine. Ignore the
  // signed bucket axis from older machine-only joystick profiles.
  const slider = bindings?.['heli.liftPosition'] ?? bindings?.['machine.bucket'];
  return slider?.kind === 'axis' && slider.negative == null ? slider : undefined;
}

// The setup guide learns physical controls once. A binding learned for an
// individual action takes priority over the suggested use of that control.
const sharedControls = {
  menu: {'menu-previous': ['car.shift-down', 1], 'menu-next': ['car.shift-up', 1]},
  foot: {
    forward: ['car.throttle', 1], sprint: ['car.throttle', 1],
    back: ['car.brake', 1], left: ['machine.arm', -1], right: ['machine.arm', 1],
    lookX: ['machine.swing', 1], lookY: ['machine.boom', -1],
    'belt:previous': ['car.shift-down', 1], 'belt:next': ['car.shift-up', 1],
    'enter-car': ['foot.use', 1],
  },
  heli: {
    pitchForward: ['machine.boom', 1], pitchBack: ['machine.boom', -1],
    rollLeft: ['machine.swing', -1], rollRight: ['machine.swing', 1],
    yawLeft: ['machine.arm', -1], yawRight: ['machine.arm', 1],
    pour: ['heli.heli-hook', 1],
  },
};

export function configuredBinding(context, name, bindings) {
  return bindings?.[context + '.' + name] ?? (context === 'firetruck' ? bindings?.['car.' + name] : undefined);
}

export function suggestedBinding(context, name, bindings) {
  return name === 'liftPosition' && context === 'heli' ? bindings?.['machine.bucket'] :
    bindings?.[sharedControls[context]?.[name]?.[0]];
}

export function configuredAmount(context, name, pad, bindings) {
  const direct = configuredBinding(context, name, bindings);
  if (direct) {
    const amount = controllerActionAmount(pad, direct);
    return INPUT_CONTEXTS[context]?.actions?.[name]?.mode === 'delta' ? amount : Math.max(0, amount);
  }
  const shared = sharedControls[context]?.[name] && suggestedBinding(context, name, bindings);
  if (shared) {
    const [id, direction] = sharedControls[context][name];
    const zone = id === 'car.throttle' || id === 'car.brake' ? WHEEL_PEDAL_REST : .12;
    const amount = direction * controllerActionAmount(pad, shared, zone);
    if (name === 'sprint') return Number(amount >= .9);
    // The lower half of the fighter's analog pace range is walking.
    if (context === 'foot' && (name === 'forward' || name === 'back')) return Math.max(0, amount) / 2;
    return INPUT_CONTEXTS[context].actions[name].mode === 'delta' ? amount : Math.max(0, amount);
  }
  if (pad.mapping !== 'standard') return 0;
  const action = INPUT_CONTEXTS[context]?.actions?.[name];
  if (action?.gamepad?.button != null && bindings) {
    const fallback = {kind: 'button', index: action.gamepad.button};
    const reused = Object.entries(bindings).some(([id, binding]) =>
      (id.startsWith(context + '.') || context === 'firetruck' && id.startsWith('car.')) &&
      sameControl(binding, fallback));
    if (reused) return 0;
  }
  if (action?.mode === 'delta') {
    const value = pad.axes?.[action.gamepad.axis] || 0;
    return Math.abs(value) >= .18 ? value : 0;
  }
  return actionAmount(context, name, {pad});
}

export function configuredEdges(context, pad, previous, bindings) {
  return Object.entries(INPUT_CONTEXTS[context]?.actions ?? {})
    .filter(([name, action]) =>
      action.mode === 'edge' && configuredAmount(context, name, pad, bindings) >= .5 &&
      (!previous || configuredAmount(context, name, previous, bindings) < .5))
    .map(([name]) => name);
}

export function footPointerAction(button) {
  return footMouseButtons[button] ?? null;
}

export function accumulateFootPointerLook(pointer, event) {
  for (const name of footLookActions) {
    const delta = event[footActions[name].mouse.delta];
    if (Number.isFinite(delta)) pointer[name] += delta;
  }
}

function footDeviceInput(amount, dt) {
  return {
    forward: amount('forward'), back: amount('back'),
    left: amount('left'), right: amount('right'),
    sprint: amount('sprint') >= .5, jump: amount('jump') >= .5,
    interact: amount('use') >= .5 || amount('enter-car') >= .5,
    // Fighter look values are mouse-pixel equivalents consumed at 120 Hz.
    lookX: amount('lookX') * 850 * dt, lookY: amount('lookY') * 850 * dt,
    fire: amount('fire') >= .5, aim: amount('aim') >= .5,
  };
}

export function footGamepadInput(pad, pressed, dt = 1 / 120) {
  const device = {pad, pressed};
  return footDeviceInput(name => {
    const action = footActions[name];
    if (action.mode !== 'delta') return actionAmount('foot', name, device);
    const value = pad.axes?.[action.gamepad.axis] || 0;
    return Math.abs(value) >= .18 ? value : 0;
  }, dt);
}

export function configuredFootInput(pad, bindings, dt) {
  const amount = name => configuredAmount('foot', name, pad, bindings);
  return {
    ...footDeviceInput(amount, dt),
    turnLeft: amount('turnLeft') >= .5, turnRight: amount('turnRight') >= .5,
  };
}

export function footControlInput(keys, pad = {}, pointer = {}) {
  const device = {keys, pointer};
  const held = name => actionAmount('foot', name, device) > 0;
  // Keep the keyboard's digital commands. The fighter reads a stick's
  // fractional amount for pace and direction.
  const move = name => held(name) || pad[name] || false;
  return {
    forward: move('forward'), back: move('back'),
    left: move('left'), right: move('right'),
    turnLeft: held('turnLeft') || !!pad.turnLeft, turnRight: held('turnRight') || !!pad.turnRight,
    sprint: held('sprint') || !!pad.sprint,
    jump: held('jump') || !!pad.jump,
    interact: held('use') || held('enter-car') || !!pad.interact,
    homeBuild: held('homeBuild'), homeTurn: held('homeTurn'),
    homePiece: held('homePiece'), homeView: held('homeView'),
    homeBurst: held('homeBurst'), homeEat1: held('homeEat1'),
    homeEat2: held('homeEat2'), homeEat3: held('homeEat3'),
    homeProtein: held('homeProtein'),
    lookX: (pointer.lookX || 0) + (pad.lookX || 0),
    lookY: (pointer.lookY || 0) + (pad.lookY || 0),
    fire: held('fire') || !!pad.fire,
    aim: held('aim') || !!pad.aim,
  };
}

export function preventCarKeyDefault(code, targetIsButton = false) {
  return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    && !(code === 'Space' && targetIsButton);
}

// Each flight axis is signed. When keys and stick disagree, keep the
// stronger input and give an exactly equal input to the keyboard.
export function configuredFlightInput(pad, bindings, hasSlider) {
  // An absolute slider replaces this device's default climb-rate axis. A
  // separately learned climb or descent control can still override it.
  const amount = name => hasSlider && (name === 'liftUp' || name === 'liftDown') &&
    !configuredBinding('heli', name, bindings) ? 0 : configuredAmount('heli', name, pad, bindings);
  return {
    lift: amount('liftUp') - amount('liftDown'),
    pitch: amount('pitchForward') - amount('pitchBack'),
    roll: amount('rollRight') - amount('rollLeft'),
    yaw: amount('yawRight') - amount('yawLeft'),
    reel: amount('reelOut') - amount('reelIn'),
    pour: amount('pour') >= .5,
  };
}

export function heliControls(keys = {}, pad = null, liftPosition, flight, controlsSetup = false) {
  const keyboard = {keys, controlsSetup}, controller = {pad};
  const axis = (name, plus, minus) => {
    const read = device => actionAmount('heli', plus, device) - actionAmount('heli', minus, device);
    const key = read(keyboard), stick = flight?.[name] ?? read(controller);
    return Math.abs(stick) > Math.abs(key) ? stick : key;
  };
  const controls = {
    lift: axis('lift', 'liftUp', 'liftDown'),
    pitch: axis('pitch', 'pitchForward', 'pitchBack'),
    roll: axis('roll', 'rollRight', 'rollLeft'),
    yaw: axis('yaw', 'yawRight', 'yawLeft'),
  };
  if (Number.isFinite(liftPosition)) {
    const up = actionAmount('heli', 'liftUp', keyboard), down = actionAmount('heli', 'liftDown', keyboard);
    if (up || down) controls.lift = up - down;
    else if (!controls.lift) controls.liftPosition = liftPosition;
  }
  if (actionAmount('heli', 'pour', keyboard) > 0 || (flight?.pour ?? actionAmount('heli', 'pour', {pad}) > 0)) controls.pour = true;
  const reel = axis('reel', 'reelOut', 'reelIn');
  if (reel) controls.reel = reel;
  return controls;
}
