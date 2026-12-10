import {CONTROLLER_HELP, controllerActionAmount, controllerKind, MENU_BACK, MENU_CONFIRM, sameControl, wheelRotation} from './input-setup.js';
import {layoutJob} from './controller-layout.js';
import { CAMERA_CYCLE_KEY } from './camera-views.js';

function inputBinding(mode, keyboard = [], gamepad = null, mouse = null) {
  return Object.freeze({
    mode, keyboard: Object.freeze(keyboard),
    gamepad: gamepad && Object.freeze(gamepad), mouse: mouse && Object.freeze(mouse),
  });
}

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
  'deep-ping': inputBinding('edge', ['KeyR'], {button: 1}), // Sonar in the dive, recover on the Night 1 bridge and on Day 3's roads.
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
  'tow-hook': inputBinding('held', ['KeyG'], {button: 10}), // BOWL-TOW: read only in an insane Show Night.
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

const machineActions = Object.freeze({
  pause: inputBinding('edge', ['Escape'], {button: 1}),
  help: inputBinding('edge', ['Slash', 'KeyH'], {button: 8}),
  'machine-mode-toggle': inputBinding('edge', ['Tab'], {button: 0}),
  'home-machine-mode': inputBinding('edge', ['KeyB']),
  'home-machine-pause': inputBinding('edge', ['KeyP']),
  'machine-switch': inputBinding('edge', ['KeyQ'], {button: 3}),
  'camera-cycle': inputBinding('edge', [CAMERA_CYCLE_KEY], {button: 11}),
  'machine-send': inputBinding('edge', ['KeyF'], {button: 12}),
  'machine-lever': inputBinding('edge', ['KeyV'], {button: 13}),
  'machine-home-job': inputBinding('held', ['KeyG'], {button: 14}),
  mute: inputBinding('edge', ['KeyM']),
  driveForward: inputBinding('held', ['KeyW'], rawStickAxis(1, -1)),
  driveBack: inputBinding('held', ['KeyS'], rawStickAxis(1, 1)),
  driveLeft: inputBinding('held', ['KeyA'], rawStickAxis(0, -1)),
  driveRight: inputBinding('held', ['KeyD'], rawStickAxis(0, 1)),
  arrowForward: inputBinding('held', ['ArrowUp']),
  arrowBack: inputBinding('held', ['ArrowDown']),
  arrowLeft: inputBinding('held', ['ArrowLeft']),
  arrowRight: inputBinding('held', ['ArrowRight']),
  swing: inputBinding('delta'),
  boom: inputBinding('delta'),
  arm: inputBinding('delta'),
  bucket: inputBinding('delta'),
  swingLeft: inputBinding('held', ['KeyA'], rawStickAxis(0, -1)),
  swingRight: inputBinding('held', ['KeyD'], rawStickAxis(0, 1)),
  boomUp: inputBinding('held', ['KeyW'], rawStickAxis(1, -1)),
  boomDown: inputBinding('held', ['KeyS'], rawStickAxis(1, 1)),
  armIn: inputBinding('held', ['KeyI'], rawStickAxis(2, -1)),
  armOut: inputBinding('held', ['KeyK'], rawStickAxis(2, 1)),
  bucketCurl: inputBinding('held', ['KeyJ'], rawStickAxis(3, -1)),
  bucketDump: inputBinding('held', ['KeyL'], rawStickAxis(3, 1)),
  work: inputBinding('held', ['Space'], {button: 7, threshold: .2}),
  unload: inputBinding('held', ['KeyE'], {button: 5}),
  slow: inputBinding('held', ['ShiftLeft', 'ShiftRight'], {button: 4}),
  drillFast: inputBinding('held', ['KeyW'], {button: 6, threshold: .2}),
  drillReverse: inputBinding('held', ['KeyS'], {button: 2}),
  slopeUp: inputBinding('held', ['ArrowUp'], rawStickAxis(3, -1)),
  slopeDown: inputBinding('held', ['ArrowDown'], rawStickAxis(3, 1)),
  chuteLeft: inputBinding('held', ['KeyA', 'ArrowLeft'], rawStickAxis(2, -1)),
  chuteRight: inputBinding('held', ['KeyD', 'ArrowRight'], rawStickAxis(2, 1)),
  interact: inputBinding('held', ['KeyF'], {button: 10}),
});

// PAD-ARCADE-AND-PAUSE: a go at an arcade cabinet. Each control is named after the key the cabinet passes to its game
// (docs/ARCADE.md, "Keys"): the arrows, Space, F and Escape. The cabinet decides which of them reach the game.
const arcadeActions = Object.freeze({
  up: inputBinding('held', ['ArrowUp'], rawStickAxis(1, -1)),
  down: inputBinding('held', ['ArrowDown'], rawStickAxis(1, 1)),
  left: inputBinding('held', ['ArrowLeft'], rawStickAxis(0, -1)),
  right: inputBinding('held', ['ArrowRight'], rawStickAxis(0, 1)),
  fire: inputBinding('held', ['Space'], {button: 0}),
  use: inputBinding('held', ['KeyF'], {button: 2}),
  back: inputBinding('held', ['Escape'], {button: 1}),
});
// Each arcade control also takes the matching control of another set, so the direction pad moves, and a wheel set up
// for the menus plays with its direction pad and its confirm and back buttons.
const ARCADE_SHARED = Object.freeze({
  up: ['menu', 'menu-up'], down: ['menu', 'menu-down'], left: ['menu', 'menu-left'], right: ['menu', 'menu-right'],
  fire: ['menu', 'menu-confirm'], back: ['menu', 'menu-back'], use: ['foot', 'use'],
});
export const ARCADE_CONTROLS = Object.freeze(Object.keys(arcadeActions));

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
  machine: actionContext(machineActions),
  // TOWN-FIRE-JOB: the fire truck is driven as a car, but H is the water, as it is in the helicopter (Claude, 5 November: one
  // key for water everywhere is easier for a child to remember). Holding H sprays; help stays on the gamepad's Back button.
  firetruck: actionContext(Object.freeze({
    ...carActions,
    help: inputBinding('edge', [], carActions.help.gamepad),
    spray: inputBinding('held', carActions.help.keyboard),
  })),
  // PAD-ARCADE-AND-PAUSE: a go at an arcade cabinet.
  arcade: actionContext(arcadeActions),
});

// Slash is reserved for Help. H remains an alias where it has no other job.
const previewHelp = (keys) => inputBinding('edge', keys, carActions.help.gamepad);
const sharedHelp = previewHelp(['Slash', 'KeyH']);
const reservedHelp = previewHelp(['Slash']);
const previewActions = {
  car: {...carActions, help: sharedHelp},
  foot: {...footActions, help: sharedHelp},
  heli: {...heliActions, help: reservedHelp},
  firetruck: {
    ...INPUT_CONTEXTS.firetruck.actions,
    help: reservedHelp,
    // On a standard pad the water cannon is B, under the right thumb, because the left thumb steers. B's other job
    // in a car (sonar in the dive, the Night 1 bridge) has no part in the truck, so it gives the button up here.
    'deep-ping': inputBinding('edge', carActions['deep-ping'].keyboard),
    spray: inputBinding('held', carActions.help.keyboard, carActions['deep-ping'].gamepad),
  },
};
const skiActions = Object.freeze({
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
  help: sharedHelp,
});
const releasedSkiActions = Object.freeze({...skiActions, help: heliActions['heli-hook']});

export function inputActions(context, controlsSetup = false) {
  if (context === 'ski') return controlsSetup ? skiActions : releasedSkiActions;
  if (controlsSetup && previewActions[context]) return previewActions[context];
  return INPUT_CONTEXTS[context]?.actions;
}

export function controlsHelpButton(pad, bindings) {
  const assigned = bindings?.[CONTROLLER_HELP];
  if (assigned?.kind === 'button') return assigned.index;
  return pad.mapping === 'standard' && configuredControllerKind(pad, bindings) === 'gamepad'
    ? sharedHelp.gamepad.button : null;
}

export function keyboardAction(context, code, shiftKey = false, controlsSetup = false) {
  if (controlsSetup && inputActions(context, true)?.help?.keyboard.includes(code)) return 'help';
  if (controlsSetup && code === 'Slash') return null;
  const key = context === 'menu' && code === 'Tab' && shiftKey ? 'Shift+Tab' : code;
  return INPUT_CONTEXTS[context === 'ski' ? 'heli' : context]?.keyboard[key] ?? null;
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

export function carGamepadDrive(pad, pressed, context = 'car') {
  const gamepad = {pad, pressed};
  const amount = name => actionAmount(context, name, gamepad);
  return {
    throttle: amount('throttle'),
    brake: amount('brake'),
    steer: amount('steerRight') - amount('steerLeft'),
    boost: amount('boost') > 0,
    interact: amount('interact') > 0,
    ...(amount('tow-hook') > 0 ? {tow: true} : {}),
  };
}

const WHEEL_PEDAL_REST = .03;

// Only a wheel turns through a physical steering angle. Sticks keep their normal range.
export function calibratedCarDrive(pad, bindings, context, drive) {
  const binding = name => bindings?.[context + '.' + name] ?? bindings?.['car.' + name];
  const steering = binding('steering');
  if (steering?.kind === 'axis') {
    if (configuredControllerKind(pad, bindings) === 'wheel') {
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

export function configuredControllerKind(pad, bindings) {
  return controllerKind(pad, bindings?.['car.steering'], bindings?.[MENU_CONFIRM]);
}

export function calibratedLiftBinding(pad, bindings) {
  // Ignore the signed bucket axis from older machine-only profiles.
  const slider = bindings?.['heli.liftPosition'] ?? suggestedBinding('heli', 'liftPosition', pad, bindings);
  return slider?.kind === 'axis' && slider.negative == null ? slider : undefined;
}

export function configuredBinding(context, name, bindings) {
  const inherited = context === 'firetruck' ? 'car' :
    context === 'ski' && ['heli-camera', 'pause', 'mute'].includes(name) ? 'heli' : null;
  return bindings?.[context + '.' + name] ?? (inherited ? bindings?.[inherited + '.' + name] : undefined);
}

function suggestedControl(context, name, pad, bindings) {
  if (!bindings) return undefined;
  const kind = configuredControllerKind(pad, bindings);
  const job = layoutJob(kind, context + '.' + name) ??
    (context === 'firetruck' ? layoutJob(kind, 'car.' + name) : undefined);
  // Honor separately taught controls from older wheel and stick setups.
  const legacySource = kind === 'wheel' && context === 'foot' && name === 'enter-car' ? 'foot.use' :
    kind === 'joystick' && context === 'heli' && name === 'pour' ? 'heli.heli-hook' : null;
  const legacyBinding = legacySource ? bindings[legacySource] : undefined;
  const binding = legacyBinding ?? bindings[job?.step.id];
  if (binding) return {binding, direction: job?.direction ?? 1, source: job?.step.id};
  return undefined;
}

export function suggestedBinding(context, name, pad, bindings) {
  return suggestedControl(context, name, pad, bindings)?.binding;
}

function usesControl(context, bindings, control) {
  return Object.entries(bindings ?? {}).some(([id, binding]) => {
    return (id.startsWith(context + '.') || context === 'firetruck' && id.startsWith('car.')) &&
      sameControl(binding, control);
  });
}

export function standardButtonBinding(context, name, pad, bindings) {
  const button = inputActions(context, true)?.[name]?.gamepad?.button;
  if (pad.mapping !== 'standard' || button == null) return undefined;
  const binding = {kind: 'button', index: button};
  const inherited = context === 'ski' && ['heli-camera', 'pause', 'mute'].some(action =>
    sameControl(configuredBinding(context, action, bindings), binding));
  return inherited || usesControl(context, bindings, binding) ||
    sameControl(bindings?.[CONTROLLER_HELP], binding) ? undefined : binding;
}

export function backPauseBinding(context, pad, bindings) {
  const back = bindings?.[MENU_BACK];
  if (pad.mapping === 'standard' || !back || configuredBinding(context, 'pause', bindings) ||
      suggestedBinding(context, 'pause', pad, bindings) || usesControl(context, bindings, back)) return undefined;
  const conflicts = Object.keys(inputActions(context) ?? {}).some(name =>
    sameControl(back, suggestedBinding(context, name, pad, bindings)));
  return conflicts ? undefined : back;
}

export function availablePauseBinding(context, pad, bindings) {
  return configuredBinding(context, 'pause', bindings) ?? suggestedBinding(context, 'pause', pad, bindings) ??
    standardButtonBinding(context, 'pause', pad, bindings) ?? backPauseBinding(context, pad, bindings);
}

export function configuredAmount(context, name, pad, bindings) {
  const direct = configuredBinding(context, name, bindings);
  if (direct) {
    const amount = controllerActionAmount(pad, direct);
    return INPUT_CONTEXTS[context]?.actions?.[name]?.mode === 'delta' ? amount : Math.max(0, amount);
  }
  const shared = suggestedControl(context, name, pad, bindings);
  if (shared) {
    const zone = shared.source === 'car.throttle' || shared.source === 'car.brake' ? WHEEL_PEDAL_REST : .12;
    const amount = shared.direction * controllerActionAmount(pad, shared.binding, zone);
    if (name === 'sprint') return Number(amount >= .9);
    // The lower half of the fighter's analog pace range is walking.
    if (context === 'foot' && (name === 'forward' || name === 'back')) return Math.max(0, amount) / 2;
    return inputActions(context, true)?.[name]?.mode === 'delta' ? amount : Math.max(0, amount);
  }
  if (pad.mapping !== 'standard') return 0;
  const action = inputActions(context, true)?.[name];
  if (action?.gamepad?.button != null && !standardButtonBinding(context, name, pad, bindings)) return 0;
  if (action?.mode === 'delta') {
    const value = pad.axes?.[action.gamepad?.axis] || 0;
    return Math.abs(value) >= .18 ? value : 0;
  }
  return actionAmount(context, name, {pad, controlsSetup: true});
}

// PAD-ARCADE-AND-PAUSE: what the controllers hold at a cabinet's go, each control true or false. With the controls
// setup on, each controller is read through its own setup (a taught joystick plays with its stick, trigger and thumb
// button). With it off, only pads the browser reports as standard are read, by their standard buttons: a wheel or a
// joystick read that way would hold a direction at rest (a wheel's pedals rest at the end of their travel). `context`
// is the activity under the cabinet, whose pause control stays the whole game's.
export function arcadeControls(pads, {controlsSetup = false, bindingsFor = () => undefined, context = 'foot'} = {}) {
  const held = Object.fromEntries(ARCADE_CONTROLS.map(name => [name, false]));
  for (const pad of pads ?? []) {
    if (!pad || !controlsSetup && pad.mapping !== 'standard') continue;
    const bindings = controlsSetup ? bindingsFor(pad.id) : undefined;
    const amount = (context, name) => controlsSetup ? configuredAmount(context, name, pad, bindings) :
      actionAmount(context, name, {pad});
    // A set-up wheel has no pause button of its own, so its Back button pauses the whole game: back does not take it.
    const pauseIsBack = controlsSetup && !!backPauseBinding(context, pad, bindings);
    for (const name of ARCADE_CONTROLS) {
      const shared = name === 'back' && pauseIsBack ? 0 : amount(...ARCADE_SHARED[name]);
      if (amount('arcade', name) >= .5 || shared >= .5) held[name] = true;
    }
  }
  return held;
}

export function configuredEdges(context, pad, previous, bindings) {
  return Object.entries(inputActions(context, true) ?? {})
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

export function heliControls(keys = {}, pad = null, liftPosition, flight) {
  const keyboard = {keys}, controller = {pad};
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
