export const CONTROLLER_INPUT_STORAGE_KEY = 'controller-input-v1';
const LEGACY_MACHINE_INPUT_KEY = 'duel_machine_input_v1';
export const MACHINE_INPUT_STORAGE_KEY = CONTROLLER_INPUT_STORAGE_KEY;
const MACHINE_AXES = ['swing', 'boom', 'arm', 'bucket'];
export const MENU_CONFIRM = 'menu.menu-confirm';
export const MENU_BACK = 'menu.menu-back';
const AXIS_MOVEMENT = .35;
const REOPEN_DELAY_MS = 5000;
const mappingListeners = new Set();
const buttonDown = button => button?.pressed === true || button?.value >= .5;

function browserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function onMachineInputChange(listener) {
  mappingListeners.add(listener);
  return () => mappingListeners.delete(listener);
}

function validIndex(index) {
  return Number.isSafeInteger(index) && index >= 0;
}

function validAxis(value) {
  return Number.isFinite(value) && value >= -1 && value <= 1;
}

function validBinding(binding) {
  if (!validIndex(binding?.index)) return false;
  if (binding.kind === 'button') return true;
  if (binding.kind !== 'axis' || !validAxis(binding.center) || !validAxis(binding.positive)) return false;
  const positive = binding.positive - binding.center;
  if (!positive) return false;
  return binding.negative == null ||
    validAxis(binding.negative) && (binding.negative - binding.center) * positive < 0;
}

function readJson(storage, key) {
  try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
}

export function readControllerSettings(storage = browserStorage()) {
  const saved = readJson(storage, CONTROLLER_INPUT_STORAGE_KEY);
  const devices = new Map();
  for (const [id, actions] of Object.entries(saved?.devices ?? {})) {
    devices.set(id, Object.fromEntries(Object.entries(actions ?? {}).filter(([, value]) => validBinding(value))));
  }
  return {devices, machineDeviceId: typeof saved?.machineDeviceId === 'string' ? saved.machineDeviceId : null};
}

function readLegacyMachineInput(storage) {
  const saved = readJson(storage, LEGACY_MACHINE_INPUT_KEY);
  const axes = Object.fromEntries(MACHINE_AXES.filter(name => validIndex(saved?.axes?.[name]))
    .map(name => [name, saved.axes[name]]));
  return Object.keys(axes).length ? {deviceId: String(saved.deviceId || ''), axes} : null;
}

function machineBindings(axes) {
  return MACHINE_AXES.filter(name => validIndex(axes?.[name])).map(name =>
    ['machine.' + name, {kind: 'axis', index: axes[name], center: 0, negative: -1, positive: 1}]);
}

function writeSettings(storage, settings) {
  const serialized = JSON.stringify({...settings, devices: Object.fromEntries(settings.devices)});
  try {
    storage.setItem(CONTROLLER_INPUT_STORAGE_KEY, serialized);
    return storage.getItem(CONTROLLER_INPUT_STORAGE_KEY) === serialized;
  } catch { return false; }
}

export function migrateMachineInput(storage = browserStorage()) {
  const settings = readControllerSettings(storage);
  const legacy = readLegacyMachineInput(storage);
  if (!legacy) return settings;
  const settingsForDevice = settings.devices.get(legacy.deviceId);
  settings.devices.set(legacy.deviceId, {...Object.fromEntries(machineBindings(legacy.axes)), ...settingsForDevice});
  settings.machineDeviceId ??= legacy.deviceId;
  // The legacy key may have been routed into the career storage facade.
  // Keep it until its replacement has been written and verified.
  if (writeSettings(storage, settings)) {
    try { storage.removeItem?.(LEGACY_MACHINE_INPUT_KEY); } catch {}
  }
  return settings;
}

export function loadMachineInput(storage = browserStorage()) {
  const settings = readControllerSettings(storage);
  const actions = settings.devices.get(settings.machineDeviceId);
  const axes = Object.fromEntries(MACHINE_AXES.filter(name => actions?.['machine.' + name]?.kind === 'axis')
    .map(name => [name, actions['machine.' + name].index]));
  return Object.keys(axes).length ? {deviceId: settings.machineDeviceId, axes} : readLegacyMachineInput(storage);
}

export function saveMachineInput(mapping, storage = browserStorage()) {
  const bindings = machineBindings(mapping?.axes);
  if (typeof mapping?.deviceId !== 'string' || !bindings.length) return false;
  const settings = migrateMachineInput(storage);
  const actions = {...settings.devices.get(mapping.deviceId)};
  for (const name of MACHINE_AXES) delete actions['machine.' + name];
  settings.devices.set(mapping.deviceId, {...actions, ...Object.fromEntries(bindings)});
  settings.machineDeviceId = mapping.deviceId;
  if (!writeSettings(storage, settings)) return false;
  for (const listener of mappingListeners) listener();
  return true;
}

export function controllerActionAmount(pad, binding) {
  if (binding?.kind === 'button') {
    const button = pad?.buttons?.[binding.index];
    return buttonDown(button) ? Math.max(.5, button.value || 1) : button?.value || 0;
  }
  if (binding?.kind !== 'axis') return 0;
  const value = pad?.axes?.[binding.index];
  if (!validAxis(value)) return 0;
  const delta = value - binding.center;
  const positive = binding.positive - binding.center;
  const range = delta * positive < 0 && binding.negative != null ? binding.negative - binding.center : positive;
  const proportion = delta / range;
  return proportion <= .12 ? 0 : Math.sign(range / positive) * Math.min(1, (proportion - .12) / .88);
}

export function findMovedAxis(before, after, threshold = AXIS_MOVEMENT) {
  let best = -1, amount = threshold;
  for (let i = 0; i < Math.min(before?.length || 0, after?.length || 0); i++) {
    const delta = Math.abs((after[i] || 0) - (before[i] || 0));
    if (delta > amount) { best = i; amount = delta; }
  }
  return best;
}

export function connectedControllers(navigator = globalThis.navigator) {
  try { return Array.from(navigator?.getGamepads?.() ?? []).filter(pad => pad?.connected); }
  catch { return []; } // Some embedded browsers disable the Gamepad API.
}

export function controllerSlot(pad) {
  return JSON.stringify([pad.index, pad.id]);
}

export function setupComplete(actions) {
  return Boolean(actions?.[MENU_CONFIRM] && actions?.[MENU_BACK]);
}

export function sameControl(first, second) {
  if (!first || !second || first.kind !== second.kind || first.index !== second.index) return false;
  if (first.kind === 'button' || first.negative != null || second.negative != null) return true;
  return (first.positive - first.center) * (second.positive - second.center) > 0;
}

export function saveControllerBinding(id, action, binding, storage = browserStorage()) {
  if (typeof id !== 'string' || !validBinding(binding)) return false;
  const settings = readControllerSettings(storage);
  const actions = {...settings.devices.get(id), [action]: binding};
  const paired = action === MENU_CONFIRM ? MENU_BACK : action === MENU_BACK ? MENU_CONFIRM : null;
  if (paired && sameControl(binding, actions[paired])) return false;
  settings.devices.set(id, actions);
  return writeSettings(storage, settings);
}

function pressedButtons(pad) {
  return Array.from(pad.buttons, buttonDown);
}

// This detector uses physical input before a controller has any names.
export function createSetupOffer() {
  let previous = new Map();
  return (pads, time, needsSetup) => {
    const current = new Map();
    let open = null;
    for (const pad of pads) {
      const slot = controllerSlot(pad);
      const pressed = pressedButtons(pad);
      const first = pressed.indexOf(true);
      const button = first !== -1 && !pressed.includes(true, first + 1) ? first : -1;
      const last = previous.get(slot);
      const since = last?.button === button ? last.since : time;
      const held = button !== -1 && time - since >= REOPEN_DELAY_MS;
      const firstUse = needsSetup(pad) && pressed.some((down, index) => down && !last?.pressed[index]);
      const triggered = last?.button === button && last.triggered;
      if (open === null && (firstUse || held && !triggered)) open = pad;
      current.set(slot, {pressed, button, since, triggered: triggered || open === pad});
    }
    previous = current;
    return open;
  };
}

export function createControlCapture(initial, {signed = false, restingAxes = Array.from(initial.axes)} = {}) {
  let previousButtons = pressedButtons(initial);
  let previousAxes = Array.from(initial.axes);
  let candidate = null;
  let first = 0;
  let phase = 'choose';
  function start(choice) {
    candidate = choice;
    first = choice.positive;
    phase = signed ? 'opposite' : 'verify';
  }
  function direction(value, center) {
    return Math.abs(value - center) > AXIS_MOVEMENT ? Math.sign(value - center) : 0;
  }
  function update(pad) {
    const buttons = pressedButtons(pad);
    const axes = Array.from(pad.axes);
    const button = signed ? -1 : buttons.findIndex((down, index) => down && !previousButtons[index]);
    const axisCrossed = axes.map((value, index) => {
      const center = restingAxes[index];
      const current = direction(value, center);
      return current && current !== direction(previousAxes[index], center) ? value : center;
    });
    const axis = findMovedAxis(restingAxes, axisCrossed);
    const move = button >= 0 ? {kind: 'button', index: button} :
      axis < 0 ? null : {kind: 'axis', index: axis, center: restingAxes[axis], positive: axes[axis]};
    previousButtons = buttons;
    previousAxes = axes;
    if (candidate?.kind === 'axis') {
      const {index, center} = candidate;
      const value = axes[index];
      if ((value - center) * (first - center) > 0 && Math.abs(value - center) > Math.abs(first - center)) first = value;
      if (signed && candidate.negative != null) {
        candidate.negative = first;
        if ((value - center) * (candidate.positive - center) > 0 &&
            Math.abs(value - center) > Math.abs(candidate.positive - center)) candidate.positive = value;
      } else {
        candidate.positive = first;
      }
    }
    if (!move) return null;
    if (!candidate || move.kind !== candidate.kind || move.index !== candidate.index) {
      start(move);
      return null;
    }
    if (phase === 'opposite' && !sameControl(move, candidate)) {
      candidate.negative = first;
      candidate.positive = move.positive;
      phase = 'verify';
    } else if (phase === 'verify') {
      if (signed || sameControl(move, candidate)) return {...candidate};
      start(move);
    }
    return null;
  }
  return {update, get candidate() { return candidate; }, get phase() { return phase; }};
}
