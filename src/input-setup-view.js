import {availablePauseBinding, backPauseBinding, configuredBinding, configuredControllerKind, standardButtonBinding, suggestedBinding} from './input-contexts.js';
import {controllerLayout, layoutJob, unassignedLayoutJobs} from './controller-layout.js';
import {
  controllerActionAmount, controllerSlot, createControlCapture, createSetupOffer, CONTROLLER_HELP, MENU_BACK, MENU_CONFIRM,
  migrateMachineInput, readControllerSettings, reservedHelpConflict, sameControl, saveControllerBinding, setupComplete, wheelRotation,
} from './input-setup.js';

const actionGroups = [
  ['Any activity', 'controller', {help: 'Show controls'}],
  ['Menus', 'menu', {
    'menu-confirm': 'Confirm', 'menu-back': 'Back', 'menu-up': 'Move up', 'menu-down': 'Move down',
    'menu-left': 'Move left', 'menu-right': 'Move right', 'menu-next': 'Next choice',
    'menu-previous': 'Previous choice', mute: 'Mute', 'camera-cycle': 'Change camera',
  }],
  ['Car', 'car', {
    steering: 'Steer', throttle: 'Accelerate', brake: 'Brake', boost: 'Boost',
    steerLeft: 'Steer left', steerRight: 'Steer right', 'camera-cycle': 'Change camera',
    'weapon:ufo': 'Fire weapon 1', 'weapon:bomb': 'Fire weapon 2', 'weapon:crossbow': 'Fire weapon 3',
    'weapon:star': 'Fire weapon 4', 'shift-up': 'Shift up', 'shift-down': 'Shift down', interact: 'Use',
    'tow-hook': 'Tow hook',
    pause: 'Pause', help: 'Show controls', restart: 'Restart', mute: 'Mute',
  }],
  ['On foot', 'foot', {
    forward: 'Walk forward', back: 'Walk back', left: 'Step left', right: 'Step right',
    turnLeft: 'Turn left', turnRight: 'Turn right', lookX: 'Look left and right', lookY: 'Look up and down',
    sprint: 'Sprint', jump: 'Jump', use: 'Use', 'enter-car': 'Get in the car', fire: 'Fire weapon', aim: 'Aim',
    'belt:draw': 'Draw or put away', 'belt:previous': 'Previous item', 'belt:next': 'Next item',
    'gear:1': 'Choose gear 1', 'gear:2': 'Choose gear 2', 'gear:3': 'Choose gear 3',
    'foot-camera-cycle': 'Change camera', pause: 'Pause', help: 'Show controls',
  }],
  ['Helicopter', 'heli', {
    liftUp: 'Climb', liftDown: 'Descend', liftPosition: 'Lift slider', pitchForward: 'Tilt forward', pitchBack: 'Tilt back',
    rollLeft: 'Tilt left', rollRight: 'Tilt right', yawLeft: 'Turn left', yawRight: 'Turn right',
    'heli-hook': 'Use hook', 'heli-autopilot': 'Toggle autopilot', 'heli-camera': 'Change camera',
    'heli-cruise': 'Toggle cruise', 'heli-radio': 'Answer radio', 'heli-map': 'Show map',
    pour: 'Pour water', reelIn: 'Reel in', reelOut: 'Reel out', pause: 'Pause', mute: 'Mute',
  }],
  ['Skiing', 'ski', {
    turnLeft: 'Turn or spin left', turnRight: 'Turn or spin right',
    skate: 'Skate or flip forward', skid: 'Skid or flip back', brake: 'Skid',
    tuck: 'Tuck', pop: 'Pop', 'heli-camera': 'Change camera', pause: 'Pause', mute: 'Mute',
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
    work: 'Dig, feed, tip, or work', unload: 'Empty the bucket or load the truck', slow: 'Pave slowly',
    drillFast: 'Feed the drill harder', drillReverse: 'Reverse the drill bit',
    slopeUp: 'Raise bore slope', slopeDown: 'Lower bore slope', chuteLeft: 'Swing chute left', chuteRight: 'Swing chute right',
    'machine-mode-toggle': 'Change machine mode', 'machine-switch': 'Change machine', 'camera-cycle': 'Change camera',
    'machine-send': 'Send the apprentice', 'machine-lever': 'Take or hand back the borer lever',
    'machine-home-job': 'Choose the Home Ground bucket job', interact: 'Step out of a borrowed rig', pause: 'Pause or leave The Dig',
  }],
  // PAD-ARCADE-AND-PAUSE: a go at an arcade cabinet in Tin Town.
  ['Arcade cabinet', 'arcade', {
    up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', fire: 'Fire or start',
    use: 'Second button', back: 'Leave before or after a go',
  }],
  ['Fire truck', 'firetruck', {
    throttle: 'Accelerate', brake: 'Brake', boost: 'Boost', steerLeft: 'Steer left', steerRight: 'Steer right',
    'camera-cycle': 'Change camera', spray: 'Spray water', 'shift-up': 'Shift up', 'shift-down': 'Shift down',
    interact: 'Use', pause: 'Pause', help: 'Show controls', restart: 'Restart', mute: 'Mute',
    'weapon:ufo': 'Fire weapon 1', 'weapon:bomb': 'Fire weapon 2', 'weapon:crossbow': 'Fire weapon 3',
    'weapon:star': 'Fire weapon 4',
  }],
];
const actions = actionGroups.flatMap(([group, context, labels]) =>
  Object.entries(labels).map(([name, label]) => ({id: context + '.' + name, label, group})));
const actionById = new Map(actions.map(action => [action.id, action]));
const menuSteps = [{id: MENU_CONFIRM, control: 'confirm control'}, {id: MENU_BACK, control: 'back control'}];
const stepById = new Map(Object.values(controllerLayout).flat().map(step => [step.id, step]));
const customCapture = {
  'heli.liftPosition': {travel: 'slider', prompt: 'Move the slider from minimum lift to maximum, then back.'},
  'foot.lookX': controllerLayout.joystick[0],
  'foot.lookY': {signed: true,
    prompt: 'Move the stick all the way forward, then all the way back.', opposite: 'Now move the stick all the way back.'},
};
const activityNames = {menu: 'Menus', car: 'Car', foot: 'On foot', heli: 'Helicopter'};
const pauseActivities = {car: 'driving', foot: 'play on foot', heli: 'flight', firetruck: 'driving the fire truck'};

function stepLabel(step) {
  return step.label ?? actionById.get(step.id).label;
}

function actionLabel(id) {
  const [context] = id.split('.');
  const action = actionById.get(id);
  return (activityNames[context] ?? action.group) + ' – ' + action.label;
}

const EXTRA_BACK_HOLD_MS = 1000;

function describeControl(binding) {
  if (!binding) return 'No control set';
  if (binding.kind === 'button') return 'button ' + (binding.index + 1);
  return binding.negative == null ? 'a pedal or slider' : 'a control that moves both ways';
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function practiceCourseLabel({id, name}, completed) {
  return completed.has(id) ? name + ' (Done)' : name;
}

export function mountControllerSetup(root, {controlCourses, startCourse, coursesAvailable = () => true, without = []} = {}) {
  // `without` names jobs a switch has not turned on, so the lists leave them out.
  const listed = actions.filter(action => !without.includes(action.id));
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
    <div id="controller-setup-guide">
    <label>Controller <select id="controller-setup-device"></select></label>
    <ol id="controller-setup-steps" aria-label="Setup steps" hidden></ol>
    <div role="status" aria-live="polite">
      <p id="controller-setup-active" hidden></p>
      <p id="controller-setup-instruction"></p>
      <p id="controller-setup-recorded"></p>
      <p id="controller-setup-missing" hidden></p>
      <p id="controller-setup-pause-warning" hidden></p>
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
    </div>
    <button type="button" id="controller-setup-close">Done</button>`;
  root.append(prompt, dialog);
  const title = dialog.querySelector('h2');
  const guide = dialog.querySelector('#controller-setup-guide');
  const courseButtons = [];
  const coursesDone = new Set();
  const courseList = controlCourses && doc.createElement('section');
  if (courseList) {
    const list = courseList;
    list.className = 'controller-setup-courses';
    list.setAttribute('aria-label', 'Practice courses');
    const heading = doc.createElement('h3');
    heading.id = 'controller-setup-courses-title';
    heading.textContent = 'Practice courses';
    const description = doc.createElement('p');
    description.textContent = 'Each course takes a few minutes. Pick one to practice at your own pace.';
    list.append(heading, description);
    for (const [id, course] of Object.entries(controlCourses)) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'secondary-button';
      button.textContent = course.name;
      button.addEventListener('click', () => launchCourse(id));
      list.append(button);
      courseButtons.push({button, id, name: course.name});
    }
    dialog.querySelector('#controller-setup-close').before(list);
  }

  function launchCourse(id, pad = null) {
    if (startCourse?.(id, pad)) dialog.close();
  }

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
  const missing = dialog.querySelector('#controller-setup-missing');
  const pauseWarning = dialog.querySelector('#controller-setup-pause-warning');
  const launch = doc.createElement('button');
  launch.type = 'button';
  launch.id = 'controller-setup-menu';
  launch.className = 'garage-wallet';
  launch.textContent = 'Controller setup';
  root.querySelector('.utility-controls')?.prepend(launch);

  for (const [group] of actionGroups) {
    const options = doc.createElement('optgroup');
    options.label = group;
    for (const action of listed.filter(action => action.group === group)) {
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
  let reuseStep = null;
  let reportedPauseGaps = null;
  let helpUpgrade = false;
  let courseUp = false, courseDown = false;
  const declinedHelp = new Set();

  const bindings = pad => stored.devices.get(pad?.id);
  const findSelected = () => pads.find(pad => controllerSlot(pad) === selected);
  const needsSetup = pad => {
    const actions = bindings(pad);
    const kind = configuredControllerKind(pad, actions);
    return !setupComplete(actions, kind === 'wheel' || kind === 'joystick');
  };
  const shouldOfferSetup = pad => !declinedHelp.has(pad.id) && needsSetup(pad);
  const guideSteps = () => [...menuSteps, ...(controllerLayout[kind] ?? [])];
  const stepFor = id => controllerLayout[kind]?.find(step => step.id === id) ?? stepById.get(id) ?? customCapture[id];

  function currentBinding(pad, id, assigned = bindings(pad)) {
    const [context, name] = id.split('.');
    return configuredBinding(context, name, assigned) ?? suggestedBinding(context, name, pad, assigned);
  }

  function pauseGaps() {
    return Object.entries(pauseActivities).filter(([context]) =>
      !pads.some(device => availablePauseBinding(context, device, bindings(device)))).map(([, label]) => label);
  }

  function showFinish(pad) {
    const missingJobs = unassignedLayoutJobs(guideSteps(), id => {
      if (currentBinding(pad, id)) return true;
      const [context, name] = id.split('.');
      return name === 'pause' && availablePauseBinding(context, pad, bindings(pad));
    }).filter(id => !without.includes(id));
    const withoutPause = pauseGaps();
    reportedPauseGaps = withoutPause.join(', ');
    const finished = missingJobs.length || withoutPause.length ? 'Setup finished.' : 'All set.';
    show(pad, 'more', finished + (courseList && !courseList.hidden ?
      ' Press down to choose a practice course. Confirm sets up more controls. Back finishes.' :
      ' Confirm sets up more controls. Back finishes.'));
    missing.hidden = !missingJobs.length;
    setText(missing, missingJobs.length ? 'No control set for ' + missingJobs.map(actionLabel).join(', ') + '.' : '');
    pauseWarning.hidden = !withoutPause.length;
    setText(pauseWarning, withoutPause.length ? 'No Pause control for ' + reportedPauseGaps + '.' : '');
  }

  function dismissSetup() {
    if (page === 'courses') { dialog.close(); return; }
    const pad = findSelected();
    if (helpUpgrade && pad && !bindings(pad)?.[CONTROLLER_HELP]) {
      declinedHelp.add(pad.id);
      dialog.close();
      return;
    }
    const missingPause = pauseGaps().join(', ');
    if (pad && page !== 'more' && missingPause && missingPause !== reportedPauseGaps) showFinish(pad);
    else dialog.close();
  }

  function showAction() {
    const id = actionSelect.value;
    const pad = findSelected();
    const assigned = bindings(pad);
    const [context, name] = id.split('.');
    const learned = assigned?.[id];
    const suggestion = layoutJob(kind, id)?.step.control ?? controllerLayout[kind]?.find(step => step.id === id)?.control;
    const inherited = configuredBinding(context, name, assigned);
    const shared = pad && (inherited ?? suggestedBinding(context, name, pad, assigned));
    const back = pad && name === 'pause' && backPauseBinding(context, pad, assigned);
    let text = 'No control set';
    if (learned) text = describeControl(learned);
    else if (shared) text = 'Uses ' + (suggestion ? 'the ' + suggestion : describeControl(shared));
    else if (back) text = 'Uses Back';
    else if (suggestion) text += '. Suggested control is the ' + suggestion + '.';
    setText(mapped, text);
    backHint.hidden = actionSelect.value !== MENU_BACK;
  }

  function showSteps(pad, current) {
    stepList.hidden = !pad;
    if (!pad) return;
    stepList.replaceChildren(...guideSteps().map(step => {
      const {id} = step;
      const row = doc.createElement('li');
      row.textContent = stepLabel(step);
      if (currentBinding(pad, id)) row.dataset.state = 'set';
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
    missing.hidden = pauseWarning.hidden = true;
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
    const currentStep = page === 'capture' && captureSource === 'guide' ? action.id : null;
    showSteps(pad, currentStep ?? (page === 'reuse' ? reuseStep.id : null));
  }

  const canSkip = id => id !== CONTROLLER_HELP && stepFor(id);

  function begin(id, pad, source) {
    const step = stepFor(id);
    action = actionById.get(id);
    captureSource = source;
    const travel = kind === 'gamepad' && id !== 'heli.liftPosition' ? null : step?.travel;
    const menu = id.startsWith('menu.');
    capture = createControlCapture(pad, {signed: step?.signed, travel, menu, buttonsOnly: id === CONTROLLER_HELP,
      restingAxes: menu ? menuRestingAxes : restingAxes});
    const guided = source === 'guide' && step;
    const firstPrompt = (guided || travel || step?.signed || id === CONTROLLER_HELP) && step?.prompt
      || 'Press or move what you want for ' + action.label.toLowerCase() + '.';
    show(pad, 'capture', firstPrompt + (guided && canSkip(id) ? ' Press Back to skip.' : ''),
      'Setting up: ' + (guided ? stepLabel(step) : action.label));
  }

  function readMenu(pad) {
    return [MENU_CONFIRM, MENU_BACK].map(id => controllerActionAmount(pad, bindings(pad)?.[id]) >= .5);
  }

  function nextGuided(pad) {
    capture = null;
    const pending = guideSteps().find(({id}) => !currentBinding(pad, id) && !skipped.has(id));
    if (pending?.reuse) {
      reuseStep = pending;
      show(pad, 'reuse', 'Is the ' + pending.control + ' already set as ' + actionById.get(pending.reuse).label +
        '? Confirm reuses it. Back lets you set a different control.', 'Setting up: ' + stepLabel(pending));
    } else if (pending) begin(pending.id, pad, 'guide');
    else if (kind === 'controller') show(pad, 'ask-wheel', 'Is this a steering wheel? Confirm means Yes. Back means No.');
    else showFinish(pad);
  }

  function showExtra(pad) {
    capture = null;
    const item = listed[extraIndex];
    actionSelect.value = item.id;
    show(pad, 'extra', 'Confirm sets it. Back goes to the next. Hold Back for one second to finish.',
      item.group + ' · ' + item.label);
  }

  function nextExtra(pad) {
    extraIndex = (extraIndex + 1) % listed.length;
    showExtra(pad);
  }

  function selectDevice(pad, helpOnly = false) {
    helpUpgrade = helpOnly;
    selected = pad ? controllerSlot(pad) : null;
    device.value = selected ?? '';
    device.disabled = pads.length < 2;
    capture = null;
    skipped = new Set();
    extraIndex = 0;
    backSince = null;
    reportedPauseGaps = null;
    if (!pad) {
      show(null, 'waiting', 'Connect a controller and press a button on it.');
      return;
    }
    kind = configuredControllerKind(pad, bindings(pad));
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
    courseUp = courseDown = false;
    if (helpOnly) {
      for (const {id} of guideSteps()) if (id !== CONTROLLER_HELP && !currentBinding(pad, id)) skipped.add(id);
    }
    nextGuided(pad);
  }

  function open(pad = pads[0], helpOnly = false) {
    if (dialog.open) return;
    stored = migrateMachineInput();
    guide.hidden = false;
    dialog.setAttribute('aria-labelledby', title.id);
    if (courseList) courseList.hidden = !coursesAvailable();
    dialog.showModal();
    title.focus();
    selectDevice(pad, helpOnly);
  }

  function showCourses({id, device: courseDevice, complete}) {
    if (!courseList || !coursesAvailable()) return false;
    if (complete) coursesDone.add(id);
    for (const row of courseButtons) row.button.textContent = practiceCourseLabel(row, coursesDone);
    const slot = courseDevice && controllerSlot(courseDevice);
    const pad = pads.find(pad => controllerSlot(pad) === slot) ?? findSelected() ?? pads[0];
    selected = pad ? controllerSlot(pad) : null;
    capture = null;
    page = 'courses';
    menuDown = pad ? readMenu(pad) : [false, false];
    courseUp = courseDown = false;
    guide.hidden = true;
    courseList.hidden = false;
    dialog.setAttribute('aria-labelledby', 'controller-setup-courses-title');
    if (!dialog.open) dialog.showModal();
    (courseButtons.find(course => course.id === id) ?? courseButtons[0]).button.focus();
    return true;
  }

  function finishBinding(pad, binding, reused = false) {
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
    if (captureSource === 'guide' && stepFor(action.id) && !reused) {
      const step = stepFor(action.id);
      const menuJob = action.id.startsWith('menu.') || Object.keys(step.jobs ?? {}).some(id => id.startsWith('menu.'));
      const assigned = bindings(pad);
      const taken = guideSteps().find(other =>
        other.id !== action.id && (other.id !== MENU_CONFIRM || menuJob || action.id === 'heli.pause') &&
        sameControl(binding, assigned?.[other.id]));
      if (taken) {
        begin(action.id, pad, captureSource);
        setText(recorded, 'That control already does ' + stepLabel(taken).toLowerCase() + '. Choose a different one.');
        return;
      }
    }
    if (action.id === MENU_CONFIRM && bindings(pad)?.[MENU_CONFIRM]?.deviceType) {
      binding.deviceType = bindings(pad)[MENU_CONFIRM].deviceType;
    }
    const physicalStep = controllerLayout[kind]?.find(step => step.id === action.id);
    const previousBinding = bindings(pad)?.[action.id];
    for (const label of ['paddle', 'thumbSwitch', 'thumbButton']) {
      const direction = physicalStep?.[label];
      if (!direction || label !== 'thumbSwitch' && binding.kind !== 'button') continue;
      if (captureSource === 'guide' || previousBinding?.[label] === direction && sameControl(binding, previousBinding))
        binding[label] = direction;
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
    const physical = guideSteps().find(step => captureSource === 'guide' ? step.id === action.id :
      sameControl(binding, bindings(pad)?.[step.id]));
    const control = physical?.control;
    const saved = 'Saved: ' + (control ? 'the ' + control :
      binding.kind === 'button' ? kind + ' ' + describeControl(binding) : describeControl(binding)) + '.';
    stored = readControllerSettings();
    menuDown = readMenu(pad);
    capture = null;
    if (captureSource === 'guide') nextGuided(pad);
    else if (captureSource === 'extra') nextExtra(pad);
    else showFinish(pad);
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
    const step = stepFor(action.id);
    if (capture.phase === 'travel') return;
    if (capture.phase === 'travel-verify') {
      setText(recorded, 'Recorded ' + describeControl(capture.candidate) + '.');
      setText(instruction, 'Do the full movement again to keep it.' + (captureSource === 'guide' ? ' Press Back to skip.' : ''));
      return;
    }
    setText(recorded, 'Recorded ' + (step?.signed ? 'a control that moves both ways' : describeControl(capture.candidate)) + '.');
    const next = capture.phase === 'opposite' ? step.opposite
      : 'Let it return to rest, then use the same control again to keep it. Use another control to replace it.';
    setText(instruction, next + (captureSource === 'guide' && canSkip(action.id) ? ' Press Back to skip.' : ''));
  }

  function navigateCourses(pad, confirmPressed, backPressed) {
    if (!courseList || courseList.hidden || !['more', 'courses'].includes(page)) return false;
    const assigned = bindings(pad);
    const pressed = name => controllerActionAmount(pad, assigned?.['menu.' + name] ??
      standardButtonBinding('menu', name, pad, assigned)) >= .5;
    const up = pressed('menu-up'), down = pressed('menu-down');
    const move = Number(down && !courseDown) - Number(up && !courseUp);
    courseUp = up;
    courseDown = down;
    const index = courseButtons.findIndex(({button}) => button === doc.activeElement);
    if (page === 'courses' && backPressed) { dialog.close(); return true; }
    if (index < 0) {
      if (move > 0 || page === 'courses' && move < 0) courseButtons[0].button.focus();
      return page === 'courses' || move > 0;
    }
    if (page === 'more' && (backPressed || index === 0 && move < 0)) title.focus();
    else if (confirmPressed) launchCourse(courseButtons[index].id, pad);
    else if (move) courseButtons[Math.max(0, Math.min(index + move, courseButtons.length - 1))].button.focus();
    return true;
  }

  function updateDialog(pad, now) {
    const [confirm, back] = readMenu(pad);
    const [lastConfirm, lastBack] = menuDown;
    menuDown = [confirm, back];
    const confirmPressed = confirm && !lastConfirm;
    const backPressed = back && !lastBack;
    if (navigateCourses(pad, confirmPressed, backPressed)) return;
    const extraMode = page === 'extra' || page === 'capture' && captureSource === 'extra';
    if (extraMode) {
      if (backPressed) backSince = now;
      // A button seen going up in this frame is a press that ended. The gap since the frame that saw it go down may be a
      // slow frame (a busy laptop), so it says nothing about how long the player held it. Only a button still down at
      // the end of the second counts as a hold.
      if (backSince != null && back && now - backSince >= EXTRA_BACK_HOLD_MS) {
        backSince = null;
        dismissSetup();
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
      if (captureSource === 'guide' && canSkip(action.id) && backPressed) {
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
      const confirmBinding = bindings(pad)[MENU_CONFIRM];
      if (!saveControllerBinding(pad.id, MENU_CONFIRM, {...confirmBinding, deviceType: kind})) {
        kind = 'controller';
        setText(recorded, 'Could not save this device type. Try again.');
        return;
      }
      stored = readControllerSettings();
      nextGuided(pad);
    } else if (page === 'reuse') {
      const {id, reuse} = reuseStep;
      begin(id, pad, 'guide');
      if (confirmPressed && !back) {
        const {deviceType, ...binding} = bindings(pad)[reuse];
        finishBinding(pad, binding, true);
      }
    } else if (page === 'more') {
      if (backPressed) dialog.close();
      else showExtra(pad);
    } else if (page === 'extra' && confirmPressed && !back) {
      begin(listed[extraIndex].id, pad, 'extra');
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
  dialog.querySelector('#controller-setup-close').addEventListener('click', dismissSetup);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismissSetup();
  });
  dialog.addEventListener('keydown', event => event.stopPropagation());

  return {
    get open() { return dialog.open; },
    get selectedDevice() { return findSelected(); },
    show: open,
    showCourses,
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
      const offered = offer(atMenu ? pads : [], now, shouldOfferSetup);
      const unconfigured = atMenu && !wasOpen ? pads.filter(shouldOfferSetup) : [];
      prompt.hidden = !unconfigured.length;
      if (unconfigured.length) setText(prompt,
        unconfigured.map(pad => 'Press any button on the ' + configuredControllerKind(pad, bindings(pad)) + ' to set it up.').join(' '));
      if (!wasOpen) {
        if (offered) {
          open(offered, shouldOfferSetup(offered) && setupComplete(bindings(offered)));
          prompt.hidden = true;
        }
        return;
      }
      const pad = findSelected();
      if (pad) updateDialog(pad, now);
      else if (selected != null || pads.length) selectDevice(pads[0]);
    },
    dispose() { launch.remove(); prompt.remove(); dialog.remove(); },
  };
}
