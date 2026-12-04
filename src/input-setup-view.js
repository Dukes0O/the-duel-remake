import {INPUT_CONTEXTS} from './input-contexts.js';
import {
  controllerActionAmount, controllerSlot, createControlCapture, createSetupOffer, MENU_BACK, MENU_CONFIRM,
  migrateMachineInput, readControllerSettings, sameControl, saveControllerBinding, setupComplete,
} from './input-setup.js';

const actionLabels = {
  'menu.menu-confirm': 'Confirm',
  'menu.menu-back': 'Back',
  'car.steering': 'Steering',
  'car.throttle': 'Accelerate',
  'car.steerLeft': 'Steer left',
  'car.steerRight': 'Steer right',
  'foot.sprint': 'Sprint',
};
const machineJoints = ['swing', 'boom', 'arm', 'bucket'];
const groups = {
  menu: 'Menus', car: 'Car', foot: 'On foot', heli: 'Helicopter',
  photo: 'Photo mode', machine: 'Machines', firetruck: 'Fire truck',
};
const actions = Object.entries(groups).map(([context, label]) => {
  const table = INPUT_CONTEXTS[context];
  const names = new Set([
    ...(context === 'car' ? ['steering'] : []),
    ...Object.values(table.keyboard), ...table.gamepad.map(([, name]) => name), ...Object.keys(table.held),
    ...Object.keys(table.actions ?? {}),
    ...(context === 'machine' ? machineJoints : []),
  ]);
  return {label, rows: [...names].map(name => {
    const id = context + '.' + name;
    return {
      id,
      label: actionLabels[id] ?? name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-:]/g, ' ').replace(/^./, c => c.toUpperCase()),
      signed: id === 'car.steering' || context === 'machine' && machineJoints.includes(name),
    };
  })};
});
const actionById = new Map(actions.flatMap(group => group.rows.map(action => [action.id, action])));

function deviceName(pad) {
  if (/wheel|t128/i.test(pad.id)) return 'wheel';
  if (/joystick|t[. ]?16000/i.test(pad.id)) return 'joystick';
  return 'controller';
}

function describeControl(binding) {
  if (!binding) return 'No control set';
  const number = binding.index + 1;
  if (binding.kind === 'button') return 'Button ' + number;
  const direction = binding.positive > binding.center ? 'increasing' : 'decreasing';
  return binding.negative == null ? 'Axis ' + number + ', ' + direction : 'Axis ' + number + ', both directions';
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
    <div id="controller-setup-actions" hidden>
      <label>Action <select id="controller-setup-action"></select></label>
      <p id="controller-setup-current"></p>
      <button type="button" id="controller-setup-learn">Learn this control</button>
    </div>
    <div role="status" aria-live="polite">
      <p id="controller-setup-instruction"></p>
      <p id="controller-setup-recorded"></p>
    </div>
    <button type="button" id="controller-setup-close">Done</button>`;
  root.append(prompt, dialog);
  const title = dialog.querySelector('h2');
  const device = dialog.querySelector('#controller-setup-device');
  const actionSelect = dialog.querySelector('#controller-setup-action');
  const actionPanel = dialog.querySelector('#controller-setup-actions');
  const mapped = dialog.querySelector('#controller-setup-current');
  const instruction = dialog.querySelector('#controller-setup-instruction');
  const recorded = dialog.querySelector('#controller-setup-recorded');
  const launch = doc.createElement('button');
  launch.type = 'button';
  launch.id = 'controller-setup-menu';
  launch.className = 'garage-wallet';
  launch.textContent = 'Controller setup';
  root.querySelector('.utility-controls')?.prepend(launch);

  for (const group of actions) {
    const options = doc.createElement('optgroup');
    options.label = group.label;
    for (const action of group.rows) options.append(new Option(action.label, action.id));
    actionSelect.append(options);
  }
  actionSelect.value = 'car.steering';
  const offer = createSetupOffer();
  let pads = [];
  let selected = null;
  let deviceList = '[]';
  let action = null;
  let capture = null;
  let restingAxes = [];
  let menuAmounts = [0, 0];

  const bindings = pad => stored.devices.get(pad?.id);
  const findSelected = () => pads.find(pad => controllerSlot(pad) === selected);
  const needsSetup = pad => !setupComplete(bindings(pad));

  function showAction() {
    setText(mapped, describeControl(bindings(findSelected())?.[actionSelect.value]));
  }

  function begin(id, pad) {
    action = actionById.get(id);
    capture = createControlCapture(pad, {signed: action.signed, restingAxes});
    actionPanel.hidden = true;
    setText(recorded, '');
    setText(instruction, action.signed
      ? 'Move ' + action.label.toLowerCase() + ' fully left or back.'
      : 'Press or move what you want for ' + action.label.toLowerCase() + '.');
  }

  function watchMenu(pad) {
    return [MENU_CONFIRM, MENU_BACK].map(id => Math.abs(controllerActionAmount(pad, bindings(pad)?.[id])));
  }

  function selectDevice(pad) {
    selected = pad ? controllerSlot(pad) : null;
    device.value = selected ?? '';
    device.disabled = pads.length < 2;
    capture = null;
    setText(recorded, '');
    if (!pad) {
      actionPanel.hidden = true;
      setText(instruction, 'Connect a controller and press a button on it.');
      return;
    }
    restingAxes = Array.from(pad.axes);
    menuAmounts = watchMenu(pad);
    if (!bindings(pad)?.[MENU_CONFIRM]) begin(MENU_CONFIRM, pad);
    else if (!bindings(pad)?.[MENU_BACK]) begin(MENU_BACK, pad);
    else {
      actionPanel.hidden = false;
      setText(instruction, 'Choose a control to set up.');
      showAction();
    }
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
      begin(action.id, pad);
      setText(recorded, 'That control already does ' + actionLabels[otherMenuAction].toLowerCase() + '. Choose a different one.');
      return;
    }
    if (!saveControllerBinding(pad.id, action.id, binding)) {
      begin(action.id, pad);
      setText(recorded, 'Could not save this control. Try again.');
      return;
    }
    const saved = action.label + ' saved as ' + describeControl(binding).toLowerCase() + '.';
    stored = readControllerSettings();
    if (action.id === MENU_CONFIRM && !bindings(pad)?.[MENU_BACK]) begin(MENU_BACK, pad);
    else {
      capture = null;
      menuAmounts = watchMenu(pad);
      actionPanel.hidden = false;
      setText(instruction, 'Choose a control to set up.');
      showAction();
    }
    setText(recorded, saved);
  }

  function updateCapture(pad) {
    const oldControl = capture.candidate;
    const oldPhase = capture.phase;
    const binding = capture.update(pad);
    if (binding) {
      finishBinding(pad, binding);
      return;
    }
    if (!capture.candidate || oldPhase === capture.phase && oldControl === capture.candidate) return;
    setText(recorded, 'Recorded ' + describeControl(capture.candidate).toLowerCase() + '.');
    setText(instruction, capture.phase === 'opposite'
      ? 'Now move the same control fully right or forward.'
      : 'Let it return to rest, then use the same control again to keep it. Use another control to replace it.');
  }

  launch.addEventListener('click', () => open());
  device.addEventListener('change', () => selectDevice(pads.find(pad => controllerSlot(pad) === device.value)));
  actionSelect.addEventListener('change', showAction);
  dialog.querySelector('#controller-setup-learn').addEventListener('click', () => {
    const pad = findSelected();
    if (pad) begin(actionSelect.value, pad);
  });
  dialog.querySelector('#controller-setup-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => event.stopPropagation());

  return {
    get open() { return dialog.open; },
    isConfigured(id) { return setupComplete(stored.devices.get(id)); },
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
      const identity = JSON.stringify(pads.map(controllerSlot));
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
        unconfigured.map(pad => 'Press any button on the ' + deviceName(pad) + ' to set it up.').join(' '));
      if (!wasOpen) {
        if (offered) { open(offered); prompt.hidden = true; }
        return;
      }
      const pad = findSelected();
      if (!pad) { selectDevice(pads[0]); return; }
      if (capture) { updateCapture(pad); return; }
      const [confirm, back] = watchMenu(pad);
      const [lastConfirm, lastBack] = menuAmounts;
      menuAmounts = [confirm, back];
      if (back >= .5 && lastBack < .5) dialog.close();
      else if (confirm >= .5 && lastConfirm < .5) begin(actionSelect.value, pad);
    },
    dispose() { launch.remove(); prompt.remove(); dialog.remove(); },
  };
}
