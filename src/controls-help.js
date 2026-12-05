import {formatControlText, keyboardControlName, unassignedControlText} from './control-text.js';
export {unassignedControlText} from './control-text.js';
import {borrowedMachine, machineHelpGroups, machineJointBinding, machineUsesBinding, machineWheelDrives} from './machines/input.js';
import {controllerLayout, layoutJob} from './controller-layout.js';
import {canLeaveCar} from './onfoot-transition.js';
import {backPauseBinding, configuredBinding, configuredControllerKind, controlsHelpButton, inputActions, INPUT_CONTEXTS, standardButtonBinding, suggestedBinding} from './input-contexts.js';
import {connectedControllers, controllerSlot} from './input-setup.js';
import {drivingFireTruck} from './arena/modes/world-job.js';
const footKeys = name => INPUT_CONTEXTS.foot.actions[name].keyboard.map(code =>
  ({BracketLeft: '[', BracketRight: ']'})[code] ?? code.replace(/^Key/, '')).join(' / ');

// The controls a player can look up on demand (the H key). Presentation only:
// it reads the same tuning and availability rules the game itself uses, so the
// numbers cannot drift from what the keys really do. Returns {title, rows}.
export function controlsHelp(duel, options) {
  if (duel?.featureFlags?.enabled?.('controls-setup')) return previewHelp(duel, options);
  const state = duel?.state;
  if (state?.onFoot) {
    return {title: 'ON FOOT', rows: [
      ['W / UP', 'Walk forward'], ['S / DOWN', 'Walk back'],
      ['A D / LEFT RIGHT', 'Turn'], ['Q / E', 'Step left / right'],
      ['MOUSE', 'Look'], ['L / R CLICK', 'Fire / aim'],
      ['SHIFT', 'Sprint'], ['SPACE', 'Jump'], ['1  2  3', 'Choose your gear'],
      ...(state.footWeapons?.belt ? [
        [footKeys('belt:draw'), 'Draw / put away'],
        [footKeys('belt:previous') + ' / ' + footKeys('belt:next'), 'Previous / next belt item'],
      ] : []),
      ...(state.arena?.worldJob?.open?.parts.home?.on ? [
        ...(state.footWeapons?.belt ? [[footKeys('homeBuild'), 'Draw the hammer. Hold fire to build.']] : []),
        ['4  5  6', 'Eat from your lunch tin.'],
      ] : []),
      ['F', 'Climb aboard the stopped tanker'],
      ['HOLD ' + keyboardControlName('foot', 'enter-car'), 'Get back in your car'],
      ['C', 'Change camera'], ['ESC / P', 'Pause'], ['H', 'Hide this help']]};
  }
  // MAP-VIEW: Kestrel One's keys, with the pilot's map when it is on (the helicopter view carries `secrets` only then).
  if (state?.status === 'heli') {
    const climb = keyboardControlName('heli', 'liftUp', options?.heliClimbKey);
    const heliRows = [[climb + ' / S', 'Collective, up and down'], ['ARROWS', 'Cyclic, tilt and bank'], ['A / D', 'Pedals, turn'],
      ['H', 'Hook (hold to pour the bucket)'], ['P', 'Autopilot'], ['ENTER', 'Cruise to the destination'], ['R', 'Answer the radio'], ['C', 'Change camera']];
    if (duel?.featureFlags?.enabled?.('pilot-map') === true) heliRows.push(['N', "The pilot's map: click a place to fly there"]);
    heliRows.push(['ESC', 'Pause'], ['M', 'Mute']);
    return {title: 'KESTREL ONE', rows: heliRows};
  }
  const rows = [['W / UP', 'Throttle'], ['S / DOWN', 'Brake, hold to reverse'],
    ['LEFT / RIGHT', 'Steer'], ['SPACE', 'Boost'], ['Q / E', 'Shift (manual gearbox)']];
  if (state?.mode === 'wasteland' && state.combat) rows.push(['1  2  3  4', 'Weapons']);
  // DEEP-SIRENA-VIEW / DEEP-EXPLORER: dive controls, including Surface on U.
  if (state?.deepJourney?.phase === 'underwater') rows.push(['U', 'Surface (return to the ramp)'], ['R', 'Sonar ping'], ['F', 'Lift bag (stop beside a part)']);
  rows.push(['C', 'Change camera']);
  if (duel && canLeaveCar(duel)) rows.push(['HOLD ' + keyboardControlName('car', 'interact'),
    'Step out or bail out']);
  rows.push(['ESC / P', 'Pause'], ['M', 'Mute'], ['H', 'Hide this help']);
  return {title: 'CONTROLS', rows};
}

// The released ski card and strip share the action table and keep their original keyboard wording.
export function skiControlsHelp(options = {}) {
  const groups = [
    [['turnLeft', 'turnRight'], 'Turn (in the air: spin)', 'turn'],
    [['skid'], 'Skid to slow down (in the air: flip back)', 'skid'],
    [['tuck'], 'Tuck (no hard turns)', 'tuck'],
    [['skate'], 'Skate on the flat (in the air: flip forward)', 'skate'],
    [['pop'], 'Pop', 'pop'], [['heli-camera'], 'Change camera', 'camera'],
    [['pause'], 'Pause', null], [['mute'], 'Mute', null], [['help'], 'Show or hide this help', 'help'],
  ];
  return groups.flatMap(([actions, what, word]) => {
    if (options.device) {
      const names = word === 'skid' ? [...actions, 'brake'] : actions;
      const label = word === 'help' ? standardButtons[inputActions('ski').help.gamepad.button] :
        helpBindingName('ski', names, options);
      return label ? [[label, what, word]] : [];
    }
    const name = action => helpBindingName('ski', [action], {form: 'arrow-words', controlsSetup: false}).toUpperCase();
    const keys = actions.map(action => name(action).split(' / '));
    const [primary, secondary] = keys[0];
    const label = actions.length === 2 ? `${primary} ${keys[1][0]} / ${secondary} ${keys[1][1]}` : name(actions[0]);
    return [[label, what, word]];
  });
}

const arrows = {ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→'};
const standardButtons = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start',
  'Left stick press', 'Right stick press', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →'];
const deviceNames = {wheel: 'Wheel', joystick: 'Joystick', gamepad: 'Gamepad', controller: 'Controller'};
const keyboardName = code => arrows[code] ?? ({
  Escape: 'Esc', Slash: '/', ShiftLeft: 'Shift', ShiftRight: 'Shift', BracketLeft: '[', BracketRight: ']',
})[code] ?? code.replace(/^(Key|Digit)/, '');

function controllerName(context, name, pad, bindings, motion) {
  const kind = configuredControllerKind(pad, bindings);
  const device = deviceNames[kind];
  if (name === 'help') {
    const button = controlsHelpButton(pad, bindings);
    return button === null ? null : kind === 'gamepad' ? standardButtons[button] ?? 'Button ' + (button + 1)
      : device + ' button ' + (button + 1);
  }
  if (name === 'pause' && backPauseBinding(context, pad, bindings)) return 'Back';
  const direct = configuredBinding(context, name, bindings);
  const binding = direct ??
    (context === 'machine' ? machineJointBinding(name, bindings) : undefined) ??
    ((kind === 'wheel' || kind === 'joystick') ? suggestedBinding(context, name, pad, bindings) : null);
  if (context === 'ski' && binding && !direct) {
    const job = layoutJob(kind, 'ski.' + name)?.step;
    if (job?.id === 'car.steering' && binding.kind === 'axis') return 'Wheel';
    if (job?.id === 'car.throttle' && binding.kind === 'axis') return 'Accelerator';
    if (job?.id === 'car.brake' && binding.kind === 'axis') return 'Brake pedal';
    if ((job?.id === 'machine.swing' || job?.id === 'machine.boom') && binding.kind === 'axis') {
      const direction = {turnLeft: 'left', turnRight: 'right', skate: 'forward', skid: 'back'};
      return 'Stick ' + direction[name];
    }
    if (job?.id === 'foot.fire' && binding.kind === 'button') return 'Trigger';
    if (job?.id === 'foot.aim' && binding.thumbButton === true && binding.kind === 'button') return 'Thumb button';
  }
  if (kind === 'joystick' && direct?.thumbSwitch && name === 'heli-camera') {
    return 'Thumb switch ' + direct.thumbSwitch;
  }
  if (context === 'foot' && kind === 'joystick' && name === 'aim' && direct?.kind === 'button' &&
      direct.thumbButton === true) return 'Thumb button';
  if (context === 'machine' && !direct) {
    const job = layoutJob(kind, context + '.' + name)?.step;
    const direction = {
      driveLeft: 'left', driveRight: 'right', driveForward: 'forward', driveBack: 'back',
      swingLeft: 'left', swingRight: 'right', boomUp: 'forward', boomDown: 'back',
      chuteLeft: 'left', chuteRight: 'right', drillFast: 'forward', drillReverse: 'back',
      armIn: 'left', armOut: 'right', slopeUp: 'left', slopeDown: 'right',
      bucketCurl: 'back', bucketDump: 'forward',
    }[name];
    const physical = {'car.steering': 'Wheel', 'machine.swing': 'Stick', 'machine.boom': 'Stick',
      'machine.arm': 'Twist', 'machine.bucket': 'Slider'}[job?.id];
    if (job && bindings?.[job.id]) return (physical && direction ? physical + ' ' + direction : null) ??
      job.label ?? job.control[0].toUpperCase() + job.control.slice(1);
  }
  const steering = (context === 'car' || context === 'firetruck') && /^steer/.test(name) &&
    configuredBinding(context, 'steering', bindings);
  if (motion && !direct && steering?.kind === 'axis')
    return (kind === 'wheel' ? 'Wheel' : device + ' axis ' + (steering.index + 1)) + ' ' + motion;
  if (!motion && steering && kind === 'wheel') return 'Wheel';
  if (binding?.kind === 'button') {
    if ((context === 'machine' || context === 'ski') && kind === 'gamepad' && standardButtons[binding.index]) return standardButtons[binding.index];
    return device + ' button ' + (binding.index + 1);
  }
  if (binding?.kind === 'axis') {
    if (kind === 'wheel') {
      if (['throttle', 'forward', 'sprint'].includes(name)) return name === 'sprint' ? 'Accelerator fully down' : 'Accelerator';
      if (name === 'brake' || name === 'back') return 'Brake pedal';
    }
    if (name === 'liftPosition') return 'Slider';
    return device + ' axis ' + (binding.index + 1);
  }
  if (pad.mapping !== 'standard') return null;
  const fallback = inputActions(context, true)?.[name]?.gamepad;
  if (fallback?.button != null) {
    if (fallback.button === controlsHelpButton(pad, bindings) || !standardButtonBinding(context, name, pad, bindings)) return null;
    return standardButtons[fallback.button];
  }
  if (fallback?.axis != null) {
    const stick = fallback.axis < 2 ? 'Left stick' : 'Right stick';
    if (context === 'machine') {
      const directions = fallback.axis % 2 === 0 ? ['left', 'right'] : ['up', 'down'];
      return stick + ' ' + directions[Number(fallback.direction > 0)];
    }
    if (context === 'ski' && fallback.axis === 1) return stick + (fallback.direction < 0 ? ' up' : ' down');
    return motion ? stick + ' ' + motion : stick;
  }
  return null;
}

const arrowWords = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
const keyInSentence = code => arrowWords[code] ? `the ${arrowWords[code]} arrow key` : ({
  NumpadEnter: 'the number pad Enter key', Slash: 'the slash key', Space: 'the space bar',
})[code] ?? keyboardName(code);
const controlGesture = (verb, label, gesture) => {
  if (gesture === 'release') return 'let go of ' + label;
  return (gesture ?? verb) + ' ' + label;
};

function controllerInSentence(context, name, pad, bindings, gesture, motion) {
  let label = controllerName(context, name, pad, bindings);
  if (!label) return null;
  if (label === 'Wheel') {
    const override = configuredBinding(context, name, bindings);
    if (override?.kind === 'button') return controlGesture('press', 'wheel button ' + (override.index + 1), gesture);
    return 'turn the wheel to the ' + (name.endsWith('Right') ? 'right' : 'left');
  }
  const kind = configuredControllerKind(pad, bindings);
  const binding = configuredBinding(context, name, bindings);
  if (kind === 'gamepad' && binding?.kind === 'button') label = standardButtons[binding.index] ?? label;
  const layoutStep = controllerLayout[kind]?.find(step => step.id === context + '.' + name);
  if (kind === 'wheel' && layoutStep?.paddle && binding?.paddle === layoutStep.paddle && binding.kind === 'button')
    return controlGesture('pull', 'the ' + layoutStep.paddle + ' paddle', gesture);
  if (layoutStep?.thumbSwitch && binding?.thumbSwitch === layoutStep.thumbSwitch)
    return gesture === 'release' ? 'let go of the thumb switch' :
      `${gesture ?? 'press'} ${layoutStep.thumbSwitch} on the thumb switch`;
  if (kind === 'joystick' && !binding) {
    const job = layoutJob(kind, context + '.' + name)?.step.id;
    if (job === 'machine.arm') return 'twist the joystick to the ' + (motion ?? (name.endsWith('Left') ? 'left' : 'right'));
    if (job === 'machine.swing') return 'push the joystick to the ' + (motion ?? (name.endsWith('Left') ? 'left' : 'right'));
    if (job === 'machine.boom') return 'push the joystick ' + (context === 'foot' ? motion === 'up' ? 'forward' : 'back' :
      name.endsWith('Back') ? 'back' : 'forward');
    if (job === 'foot.fire') return controlGesture('squeeze', 'the trigger', gesture);
    if (job === 'foot.aim' && bindings?.['foot.aim']?.thumbButton === true) return controlGesture('press', 'the thumb button', gesture);
  }
  if (kind === 'gamepad' && (label === 'Left stick' || label === 'Right stick')) {
    const axis = inputActions(context, true)?.[name]?.gamepad;
    const direction = motion ?? (axis?.axis % 2 === 0 ? (axis?.direction < 0 ? 'left' : 'right') :
      (axis?.direction < 0 ? 'up' : 'down'));
    return 'push the ' + label.toLowerCase() + (['left', 'right'].includes(direction) ? ' to the ' : ' ') + direction;
  }
  if (kind === 'gamepad' && /^(Left|Right) stick press$/.test(label))
    return gesture === 'release' ? 'let go of the ' + label.toLowerCase().replace(' press', '') :
      (gesture ?? 'press') + ' the ' + label.toLowerCase().replace(' press', '') + ' in';
  if (label === 'Thumb button') return controlGesture('press', 'the thumb button', gesture);
  if (context === 'ski' && label === 'RT') return controlGesture('press', 'the right trigger', gesture);
  if (context === 'ski' && label === 'LT') return controlGesture('press', 'the left trigger', gesture);
  if (kind === 'gamepad' && ['Back', 'Start'].includes(label))
    return controlGesture('press', 'the ' + label + ' button', gesture);
  if (label === 'Accelerator fully down')
    return controlGesture('press', 'the accelerator', gesture) + (gesture === 'release' ? '' : ' all the way down');
  if (['Accelerator', 'Brake pedal', 'Slider'].includes(label))
    return controlGesture(label === 'Slider' ? 'move' : 'press', 'the ' + label.toLowerCase(), gesture);
  const direction = {'D-pad ↑': 'up', 'D-pad ↓': 'down', 'D-pad ←': 'left', 'D-pad →': 'right'}[label];
  if (direction) return gesture === 'release' ? 'let go of the direction pad' :
    `${gesture ?? 'press'} ${direction} on the direction pad`;
  const deviceLabel = label.replace(/^(Wheel|Joystick|Gamepad|Controller|Button) /, word => word.toLowerCase());
  return controlGesture(label.includes(' axis ') ? 'move' : 'press', deviceLabel, gesture);
}

function controllerNameInProse(label) {
  if (!label) return label;
  if (label === 'Accelerator' || label === 'Brake pedal') return 'the ' + label.toLowerCase();
  return label.replace(/^(Wheel|Joystick|Gamepad|Controller|Button) (?=button |axis |\d)/, word => word.toLowerCase());
}

export function controlInstruction(task, label, sentence) {
  return label ? sentence(label) : unassignedControlText(task);
}

const proseControlNames = cacheControlWords(options => {
  const names = new Map();
  return (context, action) => {
    const key = context + '.' + action;
    if (!names.has(key)) names.set(key, helpBindingName(context, [action], {...options, form: 'prose'}));
    return names.get(key);
  };
});

export function renderControlText(text, options = {}, onFoot = true) {
  if (!options.device) return formatControlText(text);
  return formatControlText(text, (context, action, keyboard) => {
    const mode = context === 'play' ? (onFoot ? 'foot' : 'car') : context;
    const name = context === 'play' && onFoot ? 'use' : action;
    return proseControlNames(options)(mode, name) || `the keyboard’s ${keyboard}`;
  });
}

export function helpBindingName(context, names, {device, controllers = [], form, gesture, motion, keyCode, heliClimbKey, controlsSetup = true} = {}) {
  const sentence = form === 'sentence';
  const prose = form === 'prose';
  const wheelPresent = context === 'machine' && machineWheelDrives(controllers);
  const labels = names.flatMap(name => {
    if (device) return controllers.filter(({pad, bindings}) => context !== 'machine' || machineUsesBinding(pad, bindings, name, wheelPresent))
      .flatMap(({pad, bindings}) =>
      (sentence ? controllerInSentence(context, name, pad, bindings, gesture, motion) :
        prose ? controllerNameInProse(controllerName(context, name, pad, bindings, motion)) :
          controllerName(context, name, pad, bindings, motion)) ?? []);
    const binding = inputActions(context, controlsSetup)?.[name];
    if (!binding) return [];
    // Some move diagrams show one of the action's keyboard alternatives.
    const keys = heliClimbKey && context === 'heli' && name === 'liftUp' ? [heliClimbKey]
      : binding.keyboard.includes(keyCode) ? [keyCode] : binding.keyboard;
    const mouseButton = ({0: 'the left mouse button', 2: 'the right mouse button'})[binding.mouse?.button];
    if (sentence) {
      const keyboard = [...new Set(keys.map(keyInSentence))].join(' or ');
      return [
        ...(keyboard ? [controlGesture('press', keyboard, gesture)] : []),
        ...(mouseButton ? [controlGesture('click', mouseButton, gesture)] : []),
        ...(binding.mouse?.delta ? [controlGesture('move', 'the mouse' + (motion ? ' ' + motion : ''), gesture)] : []),
      ];
    }
    const mouse = binding.mouse?.delta ? 'Mouse' :
      (prose ? mouseButton : ({0: 'Left click', 2: 'Right click'})[binding.mouse?.button]);
    return [...keys.map(code => form === 'arrow-words' && arrowWords[code] ? code.slice(5) : keyboardName(code)),
      ...(mouse ? [mouse] : [])];
  });
  return [...new Set(labels)].join(sentence || !device && names.includes('help') ? ' or ' : ' / ');
}

export function controlsHelpOptions(app, device = app?.controlsHelpDevice) {
  const selected = device && controllerSlot(device);
  const bindingsFor = pad => app.controllerSetup?.bindingsFor?.(pad.id);
  const kind = pad => configuredControllerKind(pad, bindingsFor(pad));
  const pads = device ? (app._controllerFrame ?? connectedControllers()) : [];
  const controllers = pads.filter(pad => controllerSlot(pad) === selected ||
    ['wheel', 'joystick'].includes(kind(device)) && ['wheel', 'joystick'].includes(kind(pad)))
    .map(pad => ({pad, bindings: bindingsFor(pad)}));
  return {device, controllers, skiing: app?.heliSession?.phase === 'skiing', heliClimbKey: app?.heliClimbKey};
}

// The frame supplies fresh pad snapshots. The active slot and saved binding maps
// identify the inputs that can change a control label.
export function cacheControlWords(build) {
  let previous, previousVariant, value;
  const sameDevice = (pad, old) => !pad || !old ? pad === old :
    pad.mapping === old.mapping && controllerSlot(pad) === controllerSlot(old);
  return (options, variant) => {
    const controllers = options.controllers ?? [];
    const prior = previous?.controllers ?? [];
    if (previous && variant === previousVariant && options.heliClimbKey === previous.heliClimbKey && sameDevice(options.device, previous.device) &&
        controllers.length === prior.length && controllers.every(({pad, bindings}, index) =>
          bindings === prior[index].bindings && sameDevice(pad, prior[index].pad))) return value;
    value = build(options, variant);
    previous = options;
    previousVariant = variant;
    return value;
  };
}

// Prompts follow play input. Help itself still describes the set that opened it.
export function promptControlOptions(app) {
  const device = app?.activePromptDevice;
  const keyboard = app?.heliClimbKey ? {heliClimbKey: app.heliClimbKey} : {};
  if (!device) return keyboard;
  const pads = app._controllerFrame ?? connectedControllers();
  const connected = pads.find(pad => controllerSlot(pad) === controllerSlot(device));
  return connected ? controlsHelpOptions(app, connected) : keyboard;
}

function previewHelp(duel, options = {}) {
  const {state} = duel;
  const show = name => duel.featureFlags.enabled(name) === true;
  const home = state.arena?.worldJob?.open?.parts.home;
  let title, context, groups;
  if (options.skiing) {
    title = 'SKIING';
    context = 'ski';
    groups = [
      ['Turn or spin', 'turnLeft', 'turnRight'], ['Skate or flip forward', 'skate'],
      ['Skid or flip back', 'skid', 'brake'], ['Tuck', 'tuck'], ['Pop', 'pop'], ['Change camera', 'heli-camera'],
    ];
  } else if (state.status === 'heli') {
    title = 'KESTREL ONE';
    context = 'heli';
    groups = [
      ['Raise or lower collective', 'liftUp', 'liftDown', 'liftPosition'],
      ['Tilt forward or back', 'pitchForward', 'pitchBack'], ['Bank left or right', 'rollLeft', 'rollRight'],
      ['Turn the nose', 'yawLeft', 'yawRight'], ['Hook or release a load', 'heli-hook'],
      ['Hold to pour', 'pour'], ['Reel in or out', 'reelIn', 'reelOut'],
      ['Autopilot', 'heli-autopilot'], ['Cruise to the destination', 'heli-cruise'],
      ['Answer the radio', 'heli-radio'], ['Change camera', 'heli-camera'],
      ...(show('pilot-map') ? [["Open the pilot's map", 'heli-map']] : []), ['Mute', 'mute'],
    ];
  } else if (state.onFoot) {
    title = 'ON FOOT';
    context = 'foot';
    groups = [
      ['Walk forward', 'forward'], ['Walk back', 'back'], ['Turn', 'turnLeft', 'turnRight'],
      ['Step sideways', 'left', 'right'], ['Look', 'lookX', 'lookY'],
      ['Sprint', 'sprint'], ['Jump', 'jump'], ['Fire or use your held item', 'fire'], ['Aim', 'aim'],
      ['Use, talk or climb', 'use'], ['Hold to get back in the car', 'enter-car'],
      ['Choose the launcher', 'gear:1'], ['Choose the wrench', 'gear:2'], ['Choose crew gear', 'gear:3'],
      ...(state.footWeapons?.belt ? [
        ['Draw or put away', 'belt:draw'], ['Previous or next belt item', 'belt:previous', 'belt:next'],
      ] : []),
      ...(home?.on ? [
        ['Burst', 'homeBurst'], ['Build or draw the hammer', 'homeBuild'], ['Turn the piece', 'homeTurn'],
        ['Change the piece', 'homePiece'], ['Look from above', 'homeView'],
        ['Eat from the lunch tin', 'homeEat1', 'homeEat2', 'homeEat3'], ['Add an egg', 'homeProtein'],
      ] : []),
      ['Change camera', 'foot-camera-cycle'],
    ];
  } else if (borrowedMachine(state, duel.featureFlags)) {
    const id = borrowedMachine(state, duel.featureFlags);
    title = id === 'drill' ? 'DRILL RIG' : 'EXCAVATOR';
    context = 'machine';
    groups = machineHelpGroups(id, {...options, home: true});
  } else {
    const fireTruck = drivingFireTruck(state);
    title = fireTruck ? 'FIRE TRUCK' : 'CONTROLS';
    context = fireTruck ? 'firetruck' : 'car';
    groups = [
      ['Throttle', 'throttle'], ['Brake, hold to reverse', 'brake'],
      ['Steer left or right', 'steerLeft', 'steerRight'],
      ...(!fireTruck ? [['Boost', 'boost']] : []), ['Shift in manual', 'shift-down', 'shift-up'],
      ['Change camera', 'camera-cycle'],
      ...(!fireTruck && state.mode === 'wasteland' && state.combat ? [
        ['Fire weapon 1', 'weapon:ufo'], ['Fire weapon 2', 'weapon:bomb'],
        ['Fire weapon 3', 'weapon:crossbow'], ['Fire weapon 4', 'weapon:star'],
      ] : []),
      ...(state.deepJourney?.phase === 'underwater' ? [
        ['Surface', 'deep-surface'], ['Sonar ping', 'deep-ping'], ['Lift bag', 'interact'],
      ] : []),
      ...(!fireTruck && canLeaveCar(duel, {ignorePause: true}) ? [['Hold to step out or bail out', 'interact']] : []),
      ...(fireTruck ? [['Hold to spray water', 'spray'], ['Ring the bell', 'town-bell']] : []),
      ['Mute', 'mute'],
    ];
  }
  groups.unshift(['Show or hide this card', 'help']);
  groups.push(context === 'machine' ? ['Pause', 'pause', 'home-machine-pause'] : ['Pause', 'pause']);
  return {title, rows: groups.map(([label, ...names]) => {
    const keys = helpBindingName(context, names, options);
    return [keys, !keys && context === 'heli' && names[0] === 'pour' ? 'Pour water' : label];
  })};
}

function escape(text) {
  return text.replace(/[&<>]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[char]);
}

export function controlsHelpMarkup(duel, options) {
  const {title, rows} = controlsHelp(duel, options);
  return `<h3>${title}</h3><dl>${rows.map(([keys, what]) =>
    keys ? `<div><dt>${escape(keys)}</dt><dd>${escape(what)}</dd></div>` :
      `<div><dt>${escape(what)}</dt><dd>${escape(unassignedControlText(what))}</dd></div>`).join('')}</dl>`;
}
