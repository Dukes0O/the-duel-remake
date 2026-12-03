import { CAMERA_CYCLE_KEY } from './camera-views.js';

const cameras = Object.freeze({ [CAMERA_CYCLE_KEY]: 'camera-cycle' });
function carBinding(mode, keyboard = [], gamepad = null) {
  return Object.freeze({mode, keyboard: Object.freeze(keyboard), gamepad: gamepad && Object.freeze(gamepad)});
}

// These keys reach the borrowed excavator only while it is being driven.
// Its existing machine adapter still takes a key-shaped command record.
const homeDigger = Object.freeze({
  diggerArmIn: carBinding('held', ['KeyI']),
  diggerArmOut: carBinding('held', ['KeyK']),
  diggerBucketCurl: carBinding('held', ['KeyJ']),
  diggerBucketDump: carBinding('held', ['KeyL']),
  diggerEmptyBucket: carBinding('held', ['KeyE']),
  diggerChangeJob: carBinding('held', ['KeyG']),
});

const carActions = Object.freeze({
  // Keep the dispatch order when several controller buttons are pressed together.
  pause: carBinding('edge', ['Escape', 'KeyP'], {button: 9}),
  help: carBinding('edge', ['KeyH'], {button: 8}),
  'camera-cycle': carBinding('edge', [CAMERA_CYCLE_KEY], {button: 3}),
  'shift-up': carBinding('edge', ['KeyE'], {button: 5}),
  'shift-down': carBinding('edge', ['KeyQ'], {button: 4}),
  'weapon:ufo': carBinding('edge', ['Digit1'], {button: 12}),
  'weapon:bomb': carBinding('edge', ['Digit2'], {button: 15}),
  'weapon:crossbow': carBinding('edge', ['Digit3'], {button: 13}),
  'weapon:star': carBinding('edge', ['Digit4'], {button: 14}),
  'deep-ping': carBinding('edge', ['KeyR'], {button: 1}), // Sonar in the dive and recover on the Night 1 bridge.
  'deep-surface': carBinding('edge', ['KeyU']),
  'town-bell': carBinding('edge', ['KeyB']),
  mute: carBinding('edge', ['KeyM']),
  restart: carBinding('edge'), // The pause/menu command can restart without a key or a controller button.
  throttle: carBinding('held', ['ArrowUp', 'KeyW'], {button: 7, analog: true}),
  brake: carBinding('held', ['ArrowDown', 'KeyS'], {button: 6, analog: true}),
  steerLeft: carBinding('held', ['ArrowLeft'], {axis: 0, direction: -1, deadZone: .12}),
  steerRight: carBinding('held', ['ArrowRight'], {axis: 0, direction: 1, deadZone: .12}),
  boost: carBinding('held', ['Space'], {button: 0}),
  interact: carBinding('held', ['KeyF'], {button: 2}), // Leave the car, lift a part in the dive, or work a Bowl weapon.
  ...homeDigger,
});

// Use the same lookups as the other contexts during their migration.
function carContext(actions) {
  const keyboard = {}, gamepad = [], held = {};
  for (const [name, binding] of Object.entries(actions)) {
    if (binding.mode === 'held') {
      held[name] = binding.keyboard;
      continue;
    }
    for (const code of binding.keyboard) keyboard[code] = name;
    if (binding.gamepad) gamepad.push(Object.freeze([binding.gamepad.button, name]));
  }
  return Object.freeze({
    actions, keyboard: Object.freeze(keyboard), gamepad: Object.freeze(gamepad), held: Object.freeze(held),
  });
}

// Foot and photo controls are reserved here before those modes are built.
// They cannot accidentally fire a car weapon or move the car when activated.
export const INPUT_CONTEXTS = Object.freeze({
  car: carContext(carActions),
  menu: Object.freeze({ keyboard: Object.freeze({ Escape: 'menu-back', KeyM: 'mute', ...cameras }),
    gamepad: Object.freeze([[1, 'menu-back'], [0, 'menu-confirm'], [3, 'camera-cycle']]), held: Object.freeze({}) }),
  foot: Object.freeze({ keyboard: Object.freeze({ Escape: 'pause', KeyP: 'pause', KeyF: 'enter-car', KeyH: 'help',
    Space: 'jump', KeyC: 'foot-camera-cycle', Digit1: 'gear:1', Digit2: 'gear:2', Digit3: 'gear:3' }),
    gamepad: Object.freeze([[9, 'pause'], [8, 'help'], [2, 'enter-car'], [0, 'jump'], [7, 'fire'], [6, 'aim'],
      [12, 'gear:1'], [15, 'gear:2'], [13, 'gear:3']]),
    // On foot the arrows and WASD work like the car: up and down walk, left
    // and right turn (Kyle, 12 October 2026: the fighter could not turn).
    // Q and E strafe. The mouse still looks around.
    held: Object.freeze({ forward: Object.freeze(['KeyW', 'ArrowUp']), back: Object.freeze(['KeyS', 'ArrowDown']),
      turnLeft: Object.freeze(['KeyA', 'ArrowLeft']), turnRight: Object.freeze(['KeyD', 'ArrowRight']),
      left: Object.freeze(['KeyQ']), right: Object.freeze(['KeyE']),
      sprint: Object.freeze(['ShiftLeft', 'ShiftRight']),
      interact: Object.freeze(['KeyF']),
      // HOME-GROUND-1: on his own ground B builds (held), R turns the piece, G changes it and V looks down from above;
      // X is the burst of speed. The ground reads them only while its switch is on.
      homeBuild: Object.freeze(['KeyB']), homeTurn: Object.freeze(['KeyR']), homePiece: Object.freeze(['KeyG']),
      homeEat1: Object.freeze(['Digit4']), homeEat2: Object.freeze(['Digit5']), homeEat3: Object.freeze(['Digit6']),
      homeProtein: Object.freeze(['KeyT']),
      homeView: Object.freeze(['KeyV']), homeBurst: Object.freeze(['KeyX']) }) }),
  // Kestrel One (docs/HELICOPTER.md section 4). W/S collective, arrows
  // cyclic, A/D pedals; H hook, P autopilot, C camera, Esc pause. The race
  // keys never reach the car while this context is active. H2 Fire: R
  // answers the radio (gamepad: the right shoulder, since Y is the camera),
  // and holding H pours while the bucket is fitted.
  heli: Object.freeze({ keyboard: Object.freeze({ Escape: 'pause', KeyH: 'heli-hook', KeyP: 'heli-autopilot',
    KeyC: 'heli-camera', KeyM: 'mute', Enter: 'heli-cruise', KeyR: 'heli-radio',
    KeyN: 'heli-map' /* MAP-VIEW: the pilot's map */ }),
    gamepad: Object.freeze([[9, 'pause'], [2, 'heli-hook'], [3, 'heli-camera'], [1, 'heli-autopilot'], [0, 'heli-cruise'], [5, 'heli-radio']]),
    held: Object.freeze({ liftUp: Object.freeze(['KeyW']), liftDown: Object.freeze(['KeyS']),
      pitchForward: Object.freeze(['ArrowUp']), pitchBack: Object.freeze(['ArrowDown']),
      rollLeft: Object.freeze(['ArrowLeft']), rollRight: Object.freeze(['ArrowRight']),
      yawLeft: Object.freeze(['KeyA']), yawRight: Object.freeze(['KeyD']), pour: Object.freeze(['KeyH']) }) }),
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
  firetruck: carContext(Object.freeze({
    ...carActions,
    help: carBinding('edge', [], carActions.help.gamepad),
    spray: carBinding('held', carActions.help.keyboard),
  })),
});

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

export function keyboardAction(context, code) {
  return INPUT_CONTEXTS[context]?.keyboard[code] ?? null;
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
export function actionAmount(context, name, {keys, pad, pressed} = {}) {
  const binding = INPUT_CONTEXTS[context]?.actions?.[name];
  if (!binding?.keyboard) return 0;
  if (keys && binding.keyboard.some(code => !!keys[code])) return 1;
  const gamepad = binding.gamepad;
  if (!gamepad) return 0;
  if (gamepad.axis != null) {
    const value = pad?.axes?.[gamepad.axis] || 0;
    return Math.max(0, Math.min(1, (value * gamepad.direction - gamepad.deadZone) / (1 - gamepad.deadZone)));
  }
  const button = pad?.buttons?.[gamepad.button];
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

const stick = value => Math.abs(value || 0) >= .18 ? value : 0;

export function footGamepadInput(pad, pressed, dt = 1 / 120) {
  const moveX = stick(pad.axes[0]), moveY = stick(pad.axes[1]);
  const lookX = stick(pad.axes[2]), lookY = stick(pad.axes[3]);
  return {
    forward: moveY < 0, back: moveY > 0,
    left: moveX < 0, right: moveX > 0,
    sprint: !!pressed[10], jump: !!pressed[0], interact: !!pressed[2],
    // Fighter look values are mouse-pixel equivalents consumed at 120 Hz.
    lookX: lookX * 850 * dt, lookY: lookY * 850 * dt,
    fire: (pad.buttons[7]?.value || 0) > .2,
    aim: (pad.buttons[6]?.value || 0) > .2,
  };
}

export function footControlInput(keys, pad, pointer = {}) {
  return {
    forward: heldInput('foot', 'forward', keys) || !!pad.forward,
    back: heldInput('foot', 'back', keys) || !!pad.back,
    left: heldInput('foot', 'left', keys) || !!pad.left,
    right: heldInput('foot', 'right', keys) || !!pad.right,
    turnLeft: heldInput('foot', 'turnLeft', keys),
    turnRight: heldInput('foot', 'turnRight', keys),
    sprint: heldInput('foot', 'sprint', keys) || !!pad.sprint,
    jump: !!keys.Space || !!pad.jump,
    interact: heldInput('foot', 'interact', keys) || !!pad.interact,
    homeBuild: heldInput('foot', 'homeBuild', keys), homeTurn: heldInput('foot', 'homeTurn', keys),
    homePiece: heldInput('foot', 'homePiece', keys), homeView: heldInput('foot', 'homeView', keys),
    homeBurst: heldInput('foot', 'homeBurst', keys),
    homeEat1: heldInput('foot', 'homeEat1', keys), homeEat2: heldInput('foot', 'homeEat2', keys),
    homeEat3: heldInput('foot', 'homeEat3', keys),
    homeProtein: heldInput('foot', 'homeProtein', keys),
    lookX: (pointer.lookX || 0) + (pad.lookX || 0),
    lookY: (pointer.lookY || 0) + (pad.lookY || 0),
    fire: !!pointer.fire || !!pad.fire,
    aim: !!pointer.aim || !!pad.aim,
  };
}

export function preventCarKeyDefault(code, targetIsButton = false) {
  return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    && !(code === 'Space' && targetIsButton);
}

// Kestrel One's controls from the keyboard, and from a gamepad: left stick
// cyclic, right stick up and down collective, right stick left and right
// pedals (docs/HELICOPTER.md section 4). Each axis is -1..1.
export function heliControls(keys = {}, pad = null) {
  const axis = (plus, minus) => (heldInput('heli', plus, keys) ? 1 : 0) - (heldInput('heli', minus, keys) ? 1 : 0);
  const controls = {lift: axis('liftUp', 'liftDown'), pitch: axis('pitchForward', 'pitchBack'),
    roll: axis('rollRight', 'rollLeft'), yaw: axis('yawRight', 'yawLeft')};
  if (pad?.axes) {
    const choose = (key, value) => { if (Math.abs(value) > Math.abs(controls[key])) controls[key] = value; };
    choose('roll', stick(pad.axes[0]));
    choose('pitch', -stick(pad.axes[1]));
    choose('yaw', stick(pad.axes[2]));
    choose('lift', -stick(pad.axes[3]));
  }
  // Pouring water only while H (or the hook button) is held; absent otherwise.
  if (heldInput('heli', 'pour', keys) || pad?.buttons?.[2]?.pressed === true) controls.pour = true;
  return controls;
}
