import {suggestedBinding} from './input-contexts.js';
import {
  controllerActionAmount, controllerSlot, createControlCapture, createSetupOffer, CONTROLLER_HELP, MENU_BACK, MENU_CONFIRM,
  controllerKind, migrateMachineInput, readControllerSettings, reservedHelpConflict, sameControl, saveControllerBinding, setupComplete, wheelRotation,
} from './input-setup.js';

const actionGroups = [
  ['Menus', 'menu', {
    'menu-confirm': 'Confirm', 'menu-back': 'Back', 'menu-up': 'Move up', 'menu-down': 'Move down',
    'menu-left': 'Move left', 'menu-right': 'Move right', 'menu-next': 'Next choice',
    'menu-previous': 'Previous choice', mute: 'Mute', 'camera-cycle': 'Change camera',
  }],
  ['Any activity', 'controller', {help: 'Show controls'}],
  ['Car', 'car', {
    steering: 'Steer', throttle: 'Accelerate', brake: 'Brake', boost: 'Boost',
    steerLeft: 'Steer left', steerRight: 'Steer right', 'camera-cycle': 'Change camera',
    'weapon:ufo': 'Fire weapon 1', 'weapon:bomb': 'Fire weapon 2', 'weapon:crossbow': 'Fire weapon 3',
    'weapon:star': 'Fire weapon 4', 'shift-up': 'Shift up', 'shift-down': 'Shift down', interact: 'Use',
    pause: 'Pause', restart: 'Restart', mute: 'Mute',
  }],
  ['On foot', 'foot', {
    forward: 'Walk forward', back: 'Walk back', left: 'Step left', right: 'Step right',
    turnLeft: 'Turn left', turnRight: 'Turn right', lookX: 'Look left and right', lookY: 'Look up and down',
    sprint: 'Sprint', jump: 'Jump', use: 'Use', 'enter-car': 'Get in the car', fire: 'Fire weapon', aim: 'Aim',
    'belt:draw': 'Draw or put away', 'belt:previous': 'Previous item', 'belt:next': 'Next item',
    'gear:1': 'Choose gear 1', 'gear:2': 'Choose gear 2', 'gear:3': 'Choose gear 3',
    'foot-camera-cycle': 'Change camera', pause: 'Pause',
  }],
  ['Helicopter', 'heli', {
    liftUp: 'Climb', liftDown: 'Descend', liftPosition: 'Lift slider', pitchForward: 'Tilt forward', pitchBack: 'Tilt back',
    rollLeft: 'Tilt left', rollRight: 'Tilt right', yawLeft: 'Turn left', yawRight: 'Turn right',
    'heli-hook': 'Use hook', 'heli-autopilot': 'Toggle autopilot', 'heli-camera': 'Change camera',
    'heli-cruise': 'Toggle cruise', 'heli-radio': 'Answer radio', 'heli-map': 'Show map',
    pour: 'Pour water', reelIn: 'Reel in', reelOut: 'Reel out', pause: 'Pause', mute: 'Mute',
  }],
  ['Photo mode', 'photo', {
    'photo-exit': 'Exit photo mode', 'photo-capture': 'Take photo', 'photo-forward': 'Move forward',
    'photo-back': 'Move back', 'photo-left': 'Move left', 'photo-right': 'Move right',
  }],
  ['Machines', 'machine', {
    swing: 'Stick left and right', boom: 'Stick forward and back', arm: 'Twist', bucket: 'Slider',
    driveForward: 'Drive forward', driveBack: 'Drive back', driveLeft: 'Drive left', driveRight: 'Drive right',
    swingLeft: 'Swing left', swingRight: 'Swing right', boomUp: 'Raise boom', boomDown: 'Lower boom',
    armIn: 'Pull arm in', armOut: 'Push arm out', bucketCurl: 'Curl bucket', bucketDump: 'Empty bucket',
    'machine-mode-toggle': 'Change machine mode', 'machine-switch': 'Change machine', pause: 'Pause',
  }],
  ['Fire truck', 'firetruck', {
    throttle: 'Accelerate', brake: 'Brake', boost: 'Boost', steerLeft: 'Steer left', steerRight: 'Steer right',
    'camera-cycle': 'Change camera', spray: 'Spray water', 'shift-up': 'Shift up', 'shift-down': 'Shift down',
    interact: 'Use', pause: 'Pause', restart: 'Restart', mute: 'Mute',
    'weapon:ufo': 'Fire weapon 1', 'weapon:bomb': 'Fire weapon 2', 'weapon:crossbow': 'Fire weapon 3',
    'weapon:star': 'Fire weapon 4',
  }],
];
const actions = actionGroups.flatMap(([group, context, labels]) =>
  Object.entries(labels).map(([name, label]) => ({id: context + '.' + name, label, group})));
const actionById = new Map(actions.map(action => [action.id, action]));
const menuSteps = [{id: MENU_CONFIRM}, {id: MENU_BACK}];
const pedalPrompt = 'Press the pedal all the way down, then let it go.';
const helpStep = {
  id: CONTROLLER_HELP,
  prompt: 'Press an unused button to open the controls card. This button is reserved for help.',
};
const deviceSteps = {
  wheel: [
    {id: 'car.steering', signed: true, prompt: 'Turn the wheel all the way left, then all the way right.',
      opposite: 'Now turn the wheel all the way right.'},
    {id: 'car.throttle', travel: 'pedal', prompt: pedalPrompt},
    {id: 'car.brake', travel: 'pedal', prompt: pedalPrompt},
    helpStep,
  ],
  joystick: [
    {id: 'machine.swing', signed: true, prompt: 'Move the stick all the way left, then all the way right.',
      opposite: 'Now move the stick all the way right.'},
    {id: 'machine.boom', signed: true, prompt: 'Move the stick all the way back, then all the way forward.',
      opposite: 'Now move the stick all the way forward.'},
    {id: 'machine.arm', signed: true, prompt: 'Twist the stick all the way left, then all the way right.',
      opposite: 'Now twist the stick all the way right.'},
    {id: 'machine.bucket', travel: 'slider', prompt: 'Move the slider from one end to the other, then back.'},
    helpStep,
  ],
  gamepad: [],
};
const stepById = new Map(Object.values(deviceSteps).flat().map(step => [step.id, step]));
stepById.set('heli.liftPosition', {travel: 'slider', prompt: 'Move the slider from minimum lift to maximum, then back.'});
stepById.set('foot.lookX', {signed: true, prompt: deviceSteps.joystick[0].prompt, opposite: deviceSteps.joystick[0].opposite});
stepById.set('foot.lookY', {signed: true,
  prompt: 'Move the stick all the way forward, then all the way back.', opposite: 'Now move the stick all the way back.'});

const wheelSuggestions = {
  'menu.menu-up': 'direction pad up', 'menu.menu-down': 'direction pad down',
  'menu.menu-left': 'direction pad left', 'menu.menu-right': 'direction pad right',
  'menu.menu-previous': 'left paddle', 'menu.menu-next': 'right paddle',
  'car.shift-down': 'left paddle', 'car.shift-up': 'right paddle',
  'car.boost': 'wheel button', 'car.interact': 'wheel button', 'car.camera-cycle': 'wheel button',
  'car.weapon:ufo': 'wheel button', 'car.weapon:bomb': 'wheel button',
  'car.weapon:crossbow': 'wheel button', 'car.weapon:star': 'wheel button',
  'foot.forward': 'accelerator', 'foot.back': 'brake pedal', 'foot.sprint': 'accelerator',
  'foot.jump': 'wheel button', 'foot.use': 'wheel button', 'foot.enter-car': 'wheel button',
  'foot.belt:draw': 'wheel button', 'foot.belt:previous': 'left paddle', 'foot.belt:next': 'right paddle',
};
const joystickSuggestions = {
  'menu.menu-confirm': 'trigger', 'menu.menu-back': 'thumb button',
  'menu.menu-up': 'thumb switch up', 'menu.menu-down': 'thumb switch down',
  'menu.menu-left': 'thumb switch left', 'menu.menu-right': 'thumb switch right',
  'foot.lookX': 'stick left and right', 'foot.lookY': 'stick forward and back',
  'foot.left': 'twist left', 'foot.right': 'twist right', 'foot.fire': 'trigger', 'foot.aim': 'thumb button',
  'heli.pitchForward': 'stick forward', 'heli.pitchBack': 'stick back',
  'heli.rollLeft': 'stick left', 'heli.rollRight': 'stick right',
  'heli.yawLeft': 'twist left', 'heli.yawRight': 'twist right', 'heli.liftPosition': 'slider',
  'heli.heli-hook': 'trigger', 'heli.pour': 'trigger', 'heli.heli-autopilot': 'thumb button',
  'heli.heli-camera': 'thumb switch',
};
const EXTRA_BACK_HOLD_MS = 1000;

function describeControl(binding) {
  if (!binding) return 'No control set';
  if (binding.kind === 'button') return 'button ' + (binding.index + 1);
  return binding.negative == null ? 'a pedal or slider' : 'a control that moves both ways';
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function mountControllerSetup(root) {
  let stored = migrateMachineInput();
  const doc = root.ownerDocument;
  const prompt = doc.createElement('aside');
  prompt.className = 'controller-setup-offer';
  prompt.setAttribute('role', 'status');
  prompt.hidden = true;
  const dialog = doc.createElement('dialog');
  dialog.className = 'controller-setup';
  dialog.setAttribute('aria-labelledby', 'controller-setup-title');
  dialog.innerHTML = `<h2 id="controller-setup-title" tabindex="-1">Set up your controller</h2>
    <label>Controller <select id="controller-setup-device"></select></label>
    <ol id="controller-setup-steps" aria-label="Setup steps" hidden></ol>
    <div role="status" aria-live="polite">
      <p id="controller-setup-active" hidden></p>
      <p id="controller-setup-instruction"></p>
      <p id="controller-setup-recorded"></p>
      <p id="controller-setup-back-hint" hidden>Back pauses during play if you have not assigned Pause or given Back another job in that activity.</p>
    </div>
    <div id="controller-setup-actions" hidden>
      <label>Action <select id="controller-setup-action"></select></label>
      <p id="controller-setup-current"></p>
      <button type="button" id="controller-setup-learn">Learn this control</button>
    </div>
    <fieldset id="controller-wheel-rotation" hidden>
      <legend>Wheel rotation from full left to full right</legend>
      <label>Wheel travel in driver settings (degrees)
        <input id="controller-wheel-travel" type="number" min="1" max="2160" step="1"></label>
      <label>Rotation for full steering (degrees)
        <input id="controller-wheel-lock" type="number" min="1" max="2160" step="1"></label>
    </fieldset>
    <button type="button" id="controller-setup-close">Done</button>`;
  root.append(prompt, dialog);
  const title = dialog.querySelector('h2');
  const device = dialog.querySelector('#controller-setup-device');
  const stepList = dialog.querySelector('#controller-setup-steps');
  const active = dialog.querySelector('#controller-setup-active');
  const actionSelect = dialog.querySelector('#controller-setup-action');
  const actionPanel = dialog.querySelector('#controller-setup-actions');
  const mapped = dialog.querySelector('#controller-setup-current');
  const rotation = dialog.querySelector('#controller-wheel-rotation');
  const travelDegrees = dialog.querySelector('#controller-wheel-travel');
  const lockDegrees = dialog.querySelector('#controller-wheel-lock');
  const instruction = dialog.querySelector('#controller-setup-instruction');
  const recorded = dialog.querySelector('#controller-setup-recorded');
  const backHint = dialog.querySelector('#controller-setup-back-hint');
  const launch = doc.createElement('button');
  launch.type = 'button';
  launch.id = 'controller-setup-menu';
  launch.className = 'garage-wallet';
  launch.textContent = 'Controller setup';
  root.querySelector('.utility-controls')?.prepend(launch);

  for (const [group] of actionGroups) {
    const options = doc.createElement('optgroup');
    options.label = group;
    for (const action of actions.filter(action => action.group === group)) {
      options.append(new Option(action.label, action.id));
    }
    actionSelect.append(options);
  }
  actionSelect.value = 'car.steering';
  const offer = createSetupOffer();
  let pads = [];
  let selected = null;
  let deviceList = '[]';
  let kind = null;
  let page = 'waiting';
  let action = null;
  let capture = null;
  let captureSource = null;
  let restingAxes = [];
  let menuRestingAxes = [];
  const idleAxes = new Map();
  let skipped = new Set();
  let extraIndex = 0;
  let menuDown = [false, false];
  let backSince = null;

  const bindings = pad => stored.devices.get(pad?.id);
  const findSelected = () => pads.find(pad => controllerSlot(pad) === selected);
  const needsSetup = pad => !setupComplete(bindings(pad));
  const guideSteps = () => [...menuSteps, ...(deviceSteps[kind] ?? [])];

  function showAction() {
    const id = actionSelect.value;
    const assigned = bindings(findSelected());
    const [context, name] = id.split('.');
    const learned = assigned?.[id];
    const suggestion = (kind === 'wheel' ? wheelSuggestions : kind === 'joystick' ? joystickSuggestions : null)?.[id];
    const shared = suggestedBinding(context, name, assigned);
    const current = learned ? describeControl(learned) : shared ? 'Uses ' + (suggestion ?? describeControl(shared)) : 'No control set';
    setText(mapped, !learned && !shared && suggestion ? current + '. Suggested control is ' + suggestion + '.' : current);
    backHint.hidden = actionSelect.value !== MENU_BACK;
  }

  function showSteps(pad, current) {
    stepList.hidden = !pad;
    if (!pad) return;
    stepList.replaceChildren(...guideSteps().map(({id}) => {
      const row = doc.createElement('li');
      row.textContent = actionById.get(id).label;
      if (bindings(pad)?.[id]) row.dataset.state = 'set';
      else if (skipped.has(id)) row.dataset.state = 'skipped';
      if (id === current) row.setAttribute('aria-current', 'step');
      return row;
    }));
  }

  function show(pad, nextPage, message, current = null) {
    page = nextPage;
    active.hidden = !current;
    setText(active, current ?? '');
    setText(instruction, message);
    setText(recorded, '');
    actionPanel.hidden = !['more', 'extra'].includes(page);
    if (!actionPanel.hidden) showAction();
    else backHint.hidden = page !== 'capture' || action.id !== MENU_BACK;
    const wheel = bindings(pad)?.['car.steering'];
    rotation.hidden = page !== 'more' || kind !== 'wheel' || wheel?.kind !== 'axis';
    if (!rotation.hidden) {
      const {travel, lock} = wheelRotation(wheel);
      travelDegrees.value = travel;
      lockDegrees.max = travel;
      lockDegrees.value = lock;
    }
    showSteps(pad, page === 'capture' && captureSource === 'guide' ? action.id : null);
  }

  const skippable = id => id !== CONTROLLER_HELP && stepById.has(id);

  function begin(id, pad, source) {
    const step = stepById.get(id);
    action = actionById.get(id);
    captureSource = source;
    const travel = kind === 'gamepad' && id !== 'heli.liftPosition' ? null : step?.travel;
    const menu = id.startsWith('menu.');
    capture = createControlCapture(pad, {signed: step?.signed, travel, menu, buttonsOnly: id === CONTROLLER_HELP,
      restingAxes: menu ? menuRestingAxes : restingAxes});
    const firstPrompt = (id === CONTROLLER_HELP || travel || step?.signed) && step.prompt
      || 'Press or move what you want for ' + action.label.toLowerCase() + '.';
    show(pad, 'capture', firstPrompt + (source === 'guide' && skippable(id) ? ' Press Back to skip.' : ''),
      'Setting up: ' + action.label);
  }

  function readMenu(pad) {
    return [MENU_CONFIRM, MENU_BACK].map(id => controllerActionAmount(pad, bindings(pad)?.[id]) >= .5);
  }

  function nextGuided(pad) {
    capture = null;
    const pending = guideSteps().find(({id}) => !bindings(pad)?.[id] && !skipped.has(id));
    if (pending) begin(pending.id, pad, 'guide');
    else if (kind === 'controller') show(pad, 'ask-wheel', 'Is this a steering wheel? Confirm means Yes. Back means No.');
    else show(pad, 'more', 'All set. Confirm sets up more controls. Back finishes.');
  }

  function showExtra(pad) {
    capture = null;
    const item = actions[extraIndex];
    actionSelect.value = item.id;
    show(pad, 'extra', 'Confirm sets it. Back goes to the next. Hold Back for one second to finish.',
      item.group + ' · ' + item.label);
  }

  function nextExtra(pad) {
    extraIndex = (extraIndex + 1) % actions.length;
    showExtra(pad);
  }

  function selectDevice(pad) {
    selected = pad ? controllerSlot(pad) : null;
    device.value = selected ?? '';
    device.disabled = pads.length < 2;
    capture = null;
    skipped = new Set();
    extraIndex = 0;
    backSince = null;
    if (!pad) {
      show(null, 'waiting', 'Connect a controller and press a button on it.');
      return;
    }
    kind = controllerKind(pad, bindings(pad)?.['car.steering']);
    restingAxes = Array.from(pad.axes);
    menuRestingAxes = [];
    for (const [id, binding] of Object.entries(bindings(pad) ?? {})) {
      if (binding.kind !== 'axis') continue;
      if (stepById.has(id)) menuRestingAxes[binding.index] = binding.center;
      else menuRestingAxes[binding.index] ??= binding.center;
    }
    for (const [index, value] of (idleAxes.get(selected) ?? []).entries()) {
      menuRestingAxes[index] ??= value;
    }
    menuDown = readMenu(pad);
    nextGuided(pad);
  }

  function open(pad = pads[0]) {
    if (dialog.open) return;
    stored = migrateMachineInput();
    dialog.showModal();
    title.focus();
    selectDevice(pad);
  }

  function finishBinding(pad, binding) {
    const otherMenuAction = action.id === MENU_CONFIRM ? MENU_BACK : action.id === MENU_BACK ? MENU_CONFIRM : null;
    if (otherMenuAction && sameControl(binding, bindings(pad)?.[otherMenuAction])) {
      begin(action.id, pad, captureSource);
      setText(recorded, 'That control already does ' + actionById.get(otherMenuAction).label.toLowerCase() + '. Choose a different one.');
      return;
    }
    const reserved = reservedHelpConflict(bindings(pad), action.id, binding);
    if (reserved) {
      begin(action.id, pad, captureSource);
      const usedBy = actionById.get(reserved)?.label ?? 'another action';
      setText(recorded, 'That button already does ' + usedBy.toLowerCase() + '. Choose a different button.');
      return;
    }
    if (action.id === 'car.steering') {
      binding.deviceType = kind;
      const previous = bindings(pad)?.[action.id];
      if (previous?.travelDegrees) binding.travelDegrees = previous.travelDegrees;
      if (previous?.lockDegrees) binding.lockDegrees = previous.lockDegrees;
    }
    if (!saveControllerBinding(pad.id, action.id, binding)) {
      begin(action.id, pad, captureSource);
      setText(recorded, 'Could not save this control. Try again.');
      return;
    }
    if (binding.kind === 'axis') {
      restingAxes[binding.index] = binding.center;
      menuRestingAxes[binding.index] = binding.center;
    }
    const saved = action.label + ' saved as ' + describeControl(binding) + '.';
    stored = readControllerSettings();
    menuDown = readMenu(pad);
    capture = null;
    if (captureSource === 'guide') nextGuided(pad);
    else if (captureSource === 'extra') nextExtra(pad);
    else show(pad, 'more', 'Confirm sets up more controls. Back finishes.');
    setText(recorded, saved);
  }

  function updateCapture(pad, now) {
    const oldControl = capture.candidate;
    const oldPhase = capture.phase;
    const binding = capture.update(pad, now);
    if (binding) {
      finishBinding(pad, binding);
      return;
    }
    if (!capture.candidate || oldPhase === capture.phase && oldControl === capture.candidate) return;
    const step = stepById.get(action.id);
    if (capture.phase === 'travel') return;
    if (capture.phase === 'travel-verify') {
      setText(recorded, 'Recorded ' + describeControl(capture.candidate) + '.');
      setText(instruction, 'Do the full movement again to keep it.' + (captureSource === 'guide' ? ' Press Back to skip.' : ''));
      return;
    }
    setText(recorded, 'Recorded ' + (step?.signed ? 'a control that moves both ways' : describeControl(capture.candidate)) + '.');
    const next = capture.phase === 'opposite' ? step.opposite
      : 'Let it return to rest, then use the same control again to keep it. Use another control to replace it.';
    setText(instruction, next + (captureSource === 'guide' && skippable(action.id) ? ' Press Back to skip.' : ''));
  }

  function updateDialog(pad, now) {
    const [confirm, back] = readMenu(pad);
    const [lastConfirm, lastBack] = menuDown;
    menuDown = [confirm, back];
    const confirmPressed = confirm && !lastConfirm;
    const backPressed = back && !lastBack;
    const extraMode = page === 'extra' || page === 'capture' && captureSource === 'extra';
    if (extraMode) {
      if (backPressed) backSince = now;
      if (backSince != null && now - backSince >= EXTRA_BACK_HOLD_MS) {
        dialog.close();
        return;
      }
      if (lastBack && !back) {
        const shortBack = backSince != null;
        backSince = null;
        if (shortBack && (page === 'extra' || action.id !== MENU_BACK)) {
          nextExtra(pad);
          return;
        }
      }
    }
    if (capture) {
      if (captureSource === 'guide' && skippable(action.id) && backPressed) {
        skipped.add(action.id);
        nextGuided(pad);
        return;
      }
      if (extraMode && back && action.id !== MENU_BACK) return;
      updateCapture(pad, now);
      return;
    }
    if (!confirmPressed && !backPressed) return;

    if (page === 'ask-wheel' || page === 'ask-joystick') {
      if (page === 'ask-wheel' && backPressed) {
        show(pad, 'ask-joystick', 'Is this a joystick? Confirm means Yes. Back means No.');
        return;
      }
      kind = backPressed ? 'gamepad' : page === 'ask-wheel' ? 'wheel' : 'joystick';
      const steering = bindings(pad)?.['car.steering'];
      if (steering) {
        if (!saveControllerBinding(pad.id, 'car.steering', {...steering, deviceType: kind})) {
          setText(recorded, 'Could not save this device type. Try again.');
          return;
        }
        stored = readControllerSettings();
      }
      nextGuided(pad);
    } else if (page === 'more') {
      if (backPressed) dialog.close();
      else showExtra(pad);
    } else if (page === 'extra' && confirmPressed && !back) {
      begin(actions[extraIndex].id, pad, 'extra');
    }
  }

  function saveRotation() {
    const pad = findSelected();
    const wheel = bindings(pad)?.['car.steering'];
    if (!wheel || !travelDegrees.reportValidity()) return;
    if (this === travelDegrees && lockDegrees.valueAsNumber > travelDegrees.valueAsNumber) {
      lockDegrees.value = travelDegrees.value;
    }
    lockDegrees.max = travelDegrees.value;
    if (!lockDegrees.reportValidity()) return;
    const setting = {...wheel, travelDegrees: travelDegrees.valueAsNumber, lockDegrees: lockDegrees.valueAsNumber};
    if (saveControllerBinding(pad.id, 'car.steering', setting)) {
      stored = readControllerSettings();
      setText(recorded, 'Wheel rotation saved.');
    } else setText(recorded, 'Could not save wheel rotation. Try again.');
  }

  travelDegrees.addEventListener('change', saveRotation);
  lockDegrees.addEventListener('change', saveRotation);
  launch.addEventListener('click', () => open());
  device.addEventListener('change', () => selectDevice(pads.find(pad => controllerSlot(pad) === device.value)));
  actionSelect.addEventListener('change', showAction);
  dialog.querySelector('#controller-setup-learn').addEventListener('click', () => {
    const pad = findSelected();
    if (pad) begin(actionSelect.value, pad, 'mouse');
  });
  dialog.querySelector('#controller-setup-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => event.stopPropagation());

  return {
    get open() { return dialog.open; },
    isConfigured(id) { return setupComplete(stored.devices.get(id)); },
    bindingsFor(id) { return stored.devices.get(id); },
    attachPause(container) {
      if (!container) return;
      const pause = doc.createElement('button');
      pause.type = 'button';
      pause.id = 'controller-setup-pause';
      pause.className = 'secondary-button';
      pause.textContent = 'Controller setup';
      pause.addEventListener('click', () => open());
      container.append(pause);
    },
    update(connected, atMenu, now) {
      pads = connected;
      const slots = pads.map(controllerSlot);
      for (const slot of idleAxes.keys()) if (!slots.includes(slot)) idleAxes.delete(slot);
      for (const pad of pads) {
        const slot = controllerSlot(pad);
        if (atMenu && !dialog.open && !idleAxes.has(slot) && !pad.buttons.some(button => button.pressed || button.value >= .5)) {
          idleAxes.set(slot, Array.from(pad.axes));
        }
      }
      const identity = JSON.stringify(slots);
      if (identity !== deviceList) {
        deviceList = identity;
        device.replaceChildren(...pads.map(pad => new Option(pad.id || 'Controller ' + (pad.index + 1), controllerSlot(pad))));
        device.value = selected ?? '';
        device.disabled = pads.length < 2;
      }
      launch.hidden = !atMenu || doc.querySelector('#stage')?.classList.contains('in-race');
      if (!atMenu && dialog.open) dialog.close();
      const wasOpen = dialog.open;
      const offered = offer(atMenu ? pads : [], now, needsSetup);
      const unconfigured = atMenu && !wasOpen ? pads.filter(needsSetup) : [];
      prompt.hidden = !unconfigured.length;
      if (unconfigured.length) setText(prompt,
        unconfigured.map(pad => 'Press any button on the ' + controllerKind(pad, bindings(pad)?.['car.steering']) + ' to set it up.').join(' '));
      if (!wasOpen) {
        if (offered) { open(offered); prompt.hidden = true; }
        return;
      }
      const pad = findSelected();
      if (pad) updateDialog(pad, now);
      else if (selected != null || pads.length) selectDevice(pads[0]);
    },
    dispose() { launch.remove(); prompt.remove(); dialog.remove(); },
  };
}
