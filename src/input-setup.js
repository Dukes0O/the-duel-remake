export const CONTROLLER_INPUT_STORAGE_KEY = 'controller-input-v1';
const LEGACY_MACHINE_INPUT_KEY = 'duel_machine_input_v1';
export const MACHINE_INPUT_STORAGE_KEY = CONTROLLER_INPUT_STORAGE_KEY;
const MACHINE_AXES = ['swing', 'boom', 'arm', 'bucket'];
export const MENU_CONFIRM = 'menu.menu-confirm';
export const MENU_BACK = 'menu.menu-back';
export const CONTROLLER_HELP = 'controller.help';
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
    devices.set(id, Object.fromEntries(Object.entries(actions ?? {}).filter(([action, value]) =>
      validBinding(value) && (action !== CONTROLLER_HELP || value.kind === 'button'))));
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

// Old calibrations have no recorded type. Use the same hardware names as first-use setup.
export function controllerKind(pad, steering, confirm) {
  const recorded = confirm?.deviceType ?? steering?.deviceType;
  if (['wheel', 'joystick', 'gamepad'].includes(recorded)) return recorded;
  if (pad.mapping === 'standard') return 'gamepad';
  if (/wheel|t128/i.test(pad.id)) return 'wheel';
  if (/joystick|t[. ]?16000/i.test(pad.id)) return 'joystick';
  return 'controller';
}

// Browsers report calibrated travel but no physical angle. The wheel setup
// records its driver range separately from the angle used for full steering.
export function wheelRotation(binding) {
  const degrees = (value, fallback) => Number.isFinite(value) && value >= 1 && value <= 2160 ? value : fallback;
  const travel = degrees(binding?.travelDegrees, 900);
  return {travel, lock: Math.min(travel, degrees(binding?.lockDegrees, 360))};
}

export function controllerActionAmount(pad, binding, deadZone = .12) {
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
  return proportion <= deadZone ? 0 : Math.sign(range / positive) * Math.min(1, (proportion - deadZone) / (1 - deadZone));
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

export function setupComplete(actions, requireHelp = false) {
  return Boolean(actions?.[MENU_CONFIRM] && actions?.[MENU_BACK] &&
    (!requireHelp || actions[CONTROLLER_HELP]?.kind === 'button'));
}

export function sameControl(first, second) {
  if (!first || !second || first.kind !== second.kind || first.index !== second.index) return false;
  if (first.kind === 'button' || first.negative != null || second.negative != null) return true;
  return (first.positive - first.center) * (second.positive - second.center) > 0;
}

export function reservedHelpConflict(actions, action, binding) {
  if (action === CONTROLLER_HELP)
    return Object.keys(actions ?? {}).find(id => id !== action && sameControl(binding, actions[id]));
  return sameControl(binding, actions?.[CONTROLLER_HELP]) ? CONTROLLER_HELP : undefined;
}

export function saveControllerBinding(id, action, binding, storage = browserStorage()) {
  if (typeof id !== 'string' || !validBinding(binding) || action === CONTROLLER_HELP && binding.kind !== 'button') return false;
  const settings = readControllerSettings(storage);
  const actions = {...settings.devices.get(id), [action]: binding};
  const paired = action === MENU_CONFIRM ? MENU_BACK : action === MENU_BACK ? MENU_CONFIRM : null;
  if (reservedHelpConflict(actions, action, binding) || paired && sameControl(binding, actions[paired])) return false;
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

const TRAVEL_REST_TOLERANCE = .07;
const TRAVEL_SETTLE_MS = 180;

function axisDirection(value, center) {
  return Math.abs(value - center) > AXIS_MOVEMENT ? Math.sign(value - center) : 0;
}

function newlyMovedAxis(restingAxes, previousAxes, axes) {
  return findMovedAxis(restingAxes, axes.map((value, index) => {
    const center = restingAxes[index];
    if (!validAxis(center)) return undefined;
    const direction = axisDirection(value, center);
    return direction && direction !== axisDirection(previousAxes[index], center) ? value : center;
  }));
}

function createTravelCapture(initial, restingAxes, slider) {
  const initialAxes = [...restingAxes];
  let previousAxes = Array.from(initial.axes);
  let sweep = null;
  let candidate = null;
  let confirmed = null;
  let settledSince = null;

  function update(pad, now = performance.now()) {
    const index = newlyMovedAxis(initialAxes, previousAxes, Array.from(pad.axes));
    previousAxes = Array.from(pad.axes);
    if (index !== -1 && sweep?.index !== index) {
      const center = initialAxes[index];
      const value = pad.axes[index];
      const wakeRest = Math.abs(center) <= TRAVEL_REST_TOLERANCE && Math.abs(value) >= .9 ? value : null;
      sweep = {
        index, center, wakeRest, firstDirection: Math.sign(value - center), leftWakeRest: false,
        low: Math.min(wakeRest ?? center, value), high: Math.max(wakeRest ?? center, value),
      };
      candidate = {kind: 'axis', index};
      settledSince = null;
    }
    if (!sweep) return null;
    const {center, wakeRest} = sweep;
    const value = pad.axes[sweep.index];
    if (!validAxis(value)) return null;
    sweep.low = Math.min(sweep.low, value);
    sweep.high = Math.max(sweep.high, value);
    const {low, high} = sweep;
    const close = (first, second) => Math.abs(first - second) <= TRAVEL_REST_TOLERANCE;
    if (wakeRest != null && Math.abs(value - wakeRest) > AXIS_MOVEMENT) sweep.leftWakeRest = true;

    // A gamepad can wake up at the pedal's resting end. It has to travel
    // away from that end and return before that position counts as rest.
    const firstEnd = sweep.firstDirection < 0 ? low : high;
    const backAtRest = close(value, center) || sweep.leftWakeRest && close(value, wakeRest)
      || slider && Math.abs(center) < .9 && close(value, firstEnd) && high - low >= .9;
    const resting = close(value, low) ? low : close(value, high) ? high : null;
    if (resting == null || !backAtRest || high - low <= AXIS_MOVEMENT) {
      settledSince = null;
      return null;
    }
    settledSince ??= now;
    if (now - settledSince < TRAVEL_SETTLE_MS) return null;

    const binding = {kind: 'axis', index: sweep.index, center: resting, positive: resting === low ? high : low};
    // Stay ready for another full movement while the same control is at rest.
    if (confirmed && close(binding.center, confirmed.center) && sameControl(binding, confirmed)) {
      if (Math.abs(confirmed.positive - binding.center) > Math.abs(binding.positive - binding.center)) {
        binding.positive = confirmed.positive;
      }
      return binding;
    }
    confirmed = binding;
    candidate = binding;
    settledSince = null;
    initialAxes[sweep.index] = resting;
    sweep = null;
    return null;
  }

  return {update, get candidate() { return candidate; }, get phase() { return confirmed ? 'travel-verify' : 'travel'; }};
}

export function createControlCapture(initial, {signed = false, travel = null, restingAxes, menu = false, buttonsOnly = false} = {}) {
  const centers = Array.from(initial.axes, (value, index) => {
    if (validAxis(restingAxes?.[index])) return restingAxes[index];
    // Without a measured rest, do not take a held pedal or stick as neutral.
    if (menu && Math.abs(value) > AXIS_MOVEMENT) return undefined;
    return value;
  });
  if (travel) return createTravelCapture(initial, centers, travel === 'slider');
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
  function update(pad) {
    const buttons = pressedButtons(pad);
    const axes = Array.from(pad.axes);
    const button = signed ? -1 : buttons.findIndex((down, index) => down && !previousButtons[index]);
    const axis = buttonsOnly ? -1 : newlyMovedAxis(centers, previousAxes, axes);
    const move = button >= 0 ? {kind: 'button', index: button} :
      axis < 0 ? null : {kind: 'axis', index: axis, center: centers[axis], positive: axes[axis]};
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
