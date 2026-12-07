import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY, MENU_BACK, MENU_CONFIRM} from '../../src/input-setup.js';

const entry = '/tools/menu-check.html?flags=controls-setup&memory-backups=1';
const ready = 'Boolean(window.__qaApp && document.querySelector("#controller-setup-menu"))';
const dialog = 'document.querySelector(".controller-setup")';
const instruction = 'document.querySelector("#controller-setup-instruction").textContent';
const recorded = 'document.querySelector("#controller-setup-recorded").textContent';
const active = 'document.querySelector("#controller-setup-active").textContent';
const actionSelect = 'document.querySelector("#controller-setup-action")';
const settings = 'JSON.parse(__qaPhysicalStorage.getItem(' + JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY) + '))';
const wheelId = 'Pretend T128P Wheel';
const joyId = 'Pretend T.16000M Joystick';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__pretendPads = (${createPretendPads.toString()})();
      window.__padPresentation = {};
      Object.defineProperty(navigator, 'getGamepads', {value: () =>
        window.__pretendPads.getGamepads().map(pad => pad && {...pad, ...window.__padPresentation[pad.index]})});
      window.__sendControl = async (method, kind, control, value) => {
        window.__pretendPads[method](kind, control, value);
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      };
      // A press the game sees in exactly one frame: down before the frame, up as soon as the game's own frame callback has
      // run (this callback is queued after the game's), then two more frames so the game sees it up. The page never waits
      // on the scenario between down and up, so a slow laptop cannot stretch the press.
      window.__pressOneFrame = async (kind, button) => {
        const frame = () => new Promise(done => requestAnimationFrame(done));
        window.__pretendPads.button(kind, button, true);
        await frame();
        window.__pretendPads.button(kind, button, false);
        await frame();
        await frame();
      };`,
  });
  await navigate(entry);
  await waitFor(ready, 'controller setup in the private game menu', 90_000);
  assert.equal(await evaluate(settings), null, 'the first run starts with no controller settings');
  const career = () => evaluate('__duelQaBackupStore.load("origin-primary-v1")');
  const before = await career();
  // The wheel's accelerator initially reports zero, then wakes at -1.
  await evaluate('window.__pretendPads.axis("wheel", 1, 0); window.__pretendPads.connect("wheel"); window.__pretendPads.connect("joystick")');
  await waitFor(`document.querySelector(".controller-setup-offer").textContent.includes("on the wheel") &&
    document.querySelector(".controller-setup-offer").textContent.includes("on the joystick")`, 'an offer for each controller');

  const setControl = (method, kind, control, value) =>
    evaluate('__sendControl(' + [method, kind, control, value].map(part => JSON.stringify(part)).join(',') + ')');
  const setButton = (kind, button, value) => setControl('button', kind, button, value);
  const setAxis = (kind, axis, value) => setControl('axis', kind, axis, value);
  async function press(kind, button) {
    await setButton(kind, button, true);
    await setButton(kind, button, false);
  }
  const deviceSettings = async id => (await evaluate(settings))?.devices[id];
  const at = name => waitFor(active + ' === ' + JSON.stringify('Setting up: ' + name), 'setting up ' + name);
  const tells = phrase => waitFor(instruction + '.includes(' + JSON.stringify(phrase) + ')', phrase);
  const setSteps = () => evaluate('Array.from(document.querySelectorAll("#controller-setup-steps [data-state=set]"), el => el.textContent)');
  const skips = () => evaluate('Array.from(document.querySelectorAll("#controller-setup-steps [data-state=skipped]"), el => el.textContent)');
  const highlighted = () => evaluate('document.querySelector("#controller-setup-steps [aria-current=step]")?.textContent');

  async function learnMenu(kind, id, [open, wrong, confirm, back], shot = kind) {
    await press(kind, open);
    await waitFor(dialog + '.open', 'controller opens setup on its own');
    await at('Confirm');
    assert.equal(await evaluate('document.querySelector("#controller-setup-device").selectedOptions[0].textContent'), id);
    assert.equal(await highlighted(), 'Confirm');
    await screenshot(shot + '-confirm');
    await press(kind, wrong);
    await waitFor(`${recorded}.includes("button ${wrong + 1}")`, 'wrong button shown for review on ' + kind);
    await press(kind, confirm);
    await waitFor(`${recorded}.includes("button ${confirm + 1}") && ${instruction}.includes("replace it")`, 'replacement shown on ' + kind);
    await at('Confirm');
    assert.equal(await deviceSettings(id), undefined, 'nothing saved before repeating the control');
    await screenshot(shot + '-replacement');
    await press(kind, confirm);
    await at('Back');
    assert.deepEqual(await setSteps(), ['Confirm']);
    assert.equal(await highlighted(), 'Back');
    assert.match(await evaluate('document.querySelector("#controller-setup-back-hint:not([hidden])")?.textContent'), /Back pauses/);
    await screenshot(shot + '-back');
    await press(kind, back);
    await waitFor(`${recorded}.includes("button ${back + 1}")`, 'Back recorded for ' + kind);
    await at('Back');
    await press(kind, back);
    assert.deepEqual(await deviceSettings(id), {
      [MENU_CONFIRM]: {kind: 'button', index: confirm},
      [MENU_BACK]: {kind: 'button', index: back},
    });
  }

  async function learnSigned(kind, name, axis, first = -1) {
    await at(name);
    await setAxis(kind, axis, first);
    await tells('Now');
    await at(name);
    await setAxis(kind, axis, -first);
    await tells('same control again');
    await setAxis(kind, axis, 0);
    await setAxis(kind, axis, first);
    await setAxis(kind, axis, 0);
  }

  async function learnTravel(kind, name, axis, rest, shot, id) {
    await at(name);
    await setAxis(kind, axis, -rest);
    await setAxis(kind, axis, rest);
    await tells('Do the full movement again');
    await at(name);
    assert.match(await evaluate(recorded), /a pedal or slider/);
    await screenshot(shot);
    await setAxis(kind, axis, -rest);
    await setAxis(kind, axis, rest);
    await waitFor(settings + '.devices[' + JSON.stringify(id) + ']['
      + JSON.stringify(kind === 'joystick' ? 'machine.bucket' : axis === 1 ? 'car.throttle' : 'car.brake') + '] != null', name + ' is saved');
  }

  async function chooseExtra(kind, confirm, back, id) {
    await tells('Confirm sets up more controls. Back finishes.');
    const options = await evaluate('Array.from(' + actionSelect + '.options, option => [option.value, option.label])');
    assert.ok(options.some(([value, label]) => value === 'car.weapon:ufo' && label === 'Fire weapon 1'));
    assert.ok(options.some(([value, label]) => value === 'car.boost' && label === 'Boost'));
    assert.ok(!options.some(([value]) => ['foot.homeEat1', 'car.deep-ping'].includes(value)));
    await press(kind, confirm);
    await tells('Back goes to the next');
    const wanted = options.findIndex(([value]) => value === id);
    assert.ok(wanted >= 0);
    // In extra setup a Back held for a second finishes it, and the game times the hold by its own frames. Each step down the
    // list is a press the game sees in one frame only, so a slow frame cannot turn a step into a finish.
    for (let step = 0; step < wanted; step++) await evaluate('__pressOneFrame(' + JSON.stringify(kind) + ',' + back + ')');
    assert.equal(await evaluate(actionSelect + '.value'), id);
    await press(kind, confirm);
  }

  const finishExtras = async (kind, back) => {
    const beforeHold = await evaluate(active);
    await setButton(kind, back, true);
    assert.equal(await evaluate(dialog + '.open'), true, 'a short press cannot finish extra setup');
    assert.equal(await evaluate(active), beforeHold, 'hold does not advance to another action');
    await waitFor('!' + dialog + '.open', 'holding Back for one second finishes', 3_000);
    await setButton(kind, back, false);
  };

  async function teachButtons(kind, rows) {
    for (const [name, button] of rows) {
      await at(name);
      await press(kind, button);
      await press(kind, button);
    }
  }

  const missing = 'document.querySelector("#controller-setup-missing").textContent';
  // Both devices are connected, but every setup action comes from its own device.
  await learnMenu('wheel', wheelId, [11, 3, 5, 9]);
  assert.equal(await evaluate('document.querySelector("#controller-setup-back-hint").hidden'), true);
  await at('Steer');
  await tells('Turn the wheel all the way left, then all the way right.');
  assert.equal(await highlighted(), 'Steer');
  assert.equal(await evaluate('document.querySelector("#controller-setup-actions").hidden'), true);
  await screenshot('wheel-steer');
  await learnSigned('wheel', 'Steer', 0);
  await at('Accelerate');
  await tells('Press the pedal all the way down, then let it go.');
  await setAxis('wheel', 1, -1);
  assert.equal((await deviceSettings(wheelId))['car.throttle'], undefined, 'the wake-up jump is not a press');
  await learnTravel('wheel', 'Accelerate', 1, -1, 'wheel-accelerate', wheelId);
  await at('Brake');
  await screenshot('wheel-brake');
  await press('wheel', 9);
  assert.deepEqual(await skips(), ['Brake']);
  assert.deepEqual(await setSteps(), ['Confirm', 'Back', 'Steer', 'Accelerate']);
  await screenshot('wheel-skipped-brake');
  await teachButtons('wheel', [
    ['Left paddle', 10], ['Right paddle', 11], ['Direction pad up', 13], ['Direction pad right', 14],
    ['Direction pad down', 15], ['Direction pad left', 16], ['Boost', 4], ['Use', 6], ['Jump', 2],
    ['Draw or put away', 7], ['Change camera', 8],
  ]);
  await teachButtons('wheel', [['Show controls', 12]]);
  assert.match(await evaluate(missing), /Car – Brake.*On foot – Walk back/);
  assert.equal((await deviceSettings(wheelId))['car.brake'], undefined);
  await chooseExtra('wheel', 5, 9, 'car.brake');
  await learnTravel('wheel', 'Brake', 2, 1, 'wheel-extra-brake', wheelId);
  await screenshot('wheel-more-controls');
  await finishExtras('wheel', 9);
  assert.deepEqual(await deviceSettings(wheelId), {
    [MENU_CONFIRM]: {kind: 'button', index: 5},
    [MENU_BACK]: {kind: 'button', index: 9},
    'car.steering': {kind: 'axis', index: 0, center: 0, positive: 1, negative: -1, deviceType: 'wheel'},
    'car.throttle': {kind: 'axis', index: 1, center: -1, positive: 1},
    'car.brake': {kind: 'axis', index: 2, center: 1, positive: -1},
    'car.shift-down': {kind: 'button', index: 10, paddle: 'left'},
    'car.shift-up': {kind: 'button', index: 11, paddle: 'right'},
    'menu.menu-up': {kind: 'button', index: 13}, 'menu.menu-right': {kind: 'button', index: 14},
    'menu.menu-down': {kind: 'button', index: 15}, 'menu.menu-left': {kind: 'button', index: 16},
    'car.boost': {kind: 'button', index: 4}, 'car.interact': {kind: 'button', index: 6},
    'foot.jump': {kind: 'button', index: 2}, 'foot.belt:draw': {kind: 'button', index: 7},
    'car.camera-cycle': {kind: 'button', index: 8},
    [CONTROLLER_HELP]: {kind: 'button', index: 12},
  });

  // A second device can start its own offer even though it is second in the browser's list.
  await learnMenu('joystick', joyId, [12, 3, 10, 6]);
  await at('Stick left and right');
  await screenshot('joystick-left-and-right');
  await learnSigned('joystick', 'Stick left and right', 0);
  await at('Stick forward and back');
  await screenshot('joystick-forward-and-back');
  await learnSigned('joystick', 'Stick forward and back', 1);
  await at('Twist');
  await screenshot('joystick-twist');
  await press('joystick', 6);
  await at('Slider');
  await screenshot('joystick-slider');
  await learnTravel('joystick', 'Slider', 3, -1, 'joystick-slider-recorded', joyId);
  await tells('Is the trigger already set as Confirm?');
  await press('joystick', 6);
  await teachButtons('joystick', [['Trigger', 0]]);
  assert.equal(await evaluate(recorded), 'Saved: the trigger.');
  await tells('Is the thumb button already set as Back?');
  await press('joystick', 10);
  await teachButtons('joystick', [
    ['Thumb switch up', 16], ['Thumb switch right', 17],
    ['Thumb switch down', 18], ['Thumb switch left', 19],
  ]);
  // Test the combined-set warning without the wheel's Back button covering for the joystick.
  await evaluate('__pretendPads.disconnect("wheel")');
  await at('Pause');
  await press('joystick', 6);
  await at('Show controls');
  await press('joystick', 6);
  await at('Show controls');
  await teachButtons('joystick', [['Show controls', 9]]);
  assert.deepEqual(await skips(), ['Twist', 'Pause']);
  assert.match(await evaluate(missing), /Machines – Twist.*On foot – Step left.*Helicopter – Turn left.*Helicopter – Pause/);
  const actionText = async id => evaluate(`(() => {
    const select = ${actionSelect};
    select.value = ${JSON.stringify(id)};
    select.dispatchEvent(new Event('change'));
    return document.querySelector('#controller-setup-current').textContent;
  })()`);
  assert.equal(await actionText('heli.pour'), 'Uses the trigger');
  assert.equal(await actionText('heli.yawLeft'), 'No control set. Suggested control is the twist.');
  assert.match(await evaluate('document.querySelector("#controller-setup-pause-warning:not([hidden])").textContent'),
    /No Pause control for play on foot, flight/);
  await screenshot('joystick-skipped-twist-and-pause');
  await chooseExtra('joystick', 10, 6, 'machine.arm');
  await learnSigned('joystick', 'Twist', 2);
  await finishExtras('joystick', 6);
  await evaluate('__pretendPads.connect("wheel")');
  assert.deepEqual(await deviceSettings(joyId), {
    [MENU_CONFIRM]: {kind: 'button', index: 10},
    [MENU_BACK]: {kind: 'button', index: 6},
    'machine.swing': {kind: 'axis', index: 0, center: 0, positive: 1, negative: -1},
    'machine.boom': {kind: 'axis', index: 1, center: 0, positive: 1, negative: -1},
    'machine.arm': {kind: 'axis', index: 2, center: 0, positive: 1, negative: -1},
    'machine.bucket': {kind: 'axis', index: 3, center: -1, positive: 1},
    'foot.fire': {kind: 'button', index: 0}, 'foot.aim': {kind: 'button', index: 6, thumbButton: true},
    'heli.heli-camera': {kind: 'button', index: 16, thumbSwitch: 'up'},
    'menu.menu-right': {kind: 'button', index: 17}, 'menu.menu-down': {kind: 'button', index: 18},
    'menu.menu-left': {kind: 'button', index: 19},
    [CONTROLLER_HELP]: {kind: 'button', index: 9},
  });

  // A configured wheel has no first-use offer. Any held button can reopen it.
  await setButton('wheel', 7, true);
  assert.equal(await evaluate(dialog + '.open'), false);
  await waitFor(dialog + '.open', 'a five-second hold opens the wheel setup again', 9_000);
  await setButton('wheel', 7, false);
  await press('wheel', 9);
  await waitFor('!' + dialog + '.open', 'Back closes the reopened setup');
  assert.deepEqual(await career(), before, 'setup leaves the memory-only career snapshot alone');

  await navigate(entry);
  await waitFor(ready, 'controller setup after reload', 90_000);
  await evaluate('window.__pretendPads.connect("wheel"); window.__pretendPads.connect("joystick")');
  await press('wheel', 4);
  assert.equal(await evaluate(dialog + '.open'), false, 'a saved device skips the first-use offer after reload');
  assert.equal(Object.keys((await evaluate(settings)).devices).length, 2);
  assert.equal((await deviceSettings(wheelId))['car.throttle'].center, -1);

  await evaluate('document.querySelector("#controller-setup-menu").click()');
  await waitFor(dialog + '.open', 'setup from the menu button');
  await press('wheel', 9);
  await evaluate('document.querySelector("#start-engine").click()');
  await waitFor('["countdown", "racing"].includes(__qaApp.duel.state.status)', 'a race the pause card can open from');
  await evaluate('document.querySelector("#pause-button").click()');
  await waitFor('!!document.querySelector("#controller-setup-pause") && __qaApp.duel.state.paused', 'setup entry on the pause card');
  await evaluate('document.querySelector("#controller-setup-pause").click()');
  await waitFor(dialog + '.open', 'setup opens from the pause card');
  await press('wheel', 9);
  await waitFor(`!${dialog}.open && __qaApp.duel.state.paused`, 'return to the paused race');

  await navigate(entry);
  await waitFor(ready, 'ready for a standard pad and an unlabelled stick', 90_000);
  await evaluate(`window.__padPresentation = {1: {id: "Pretend Gamepad", mapping: "standard"}, 3: {id: "Unknown USB input"}};
    window.__pretendPads.connect("wheel"); window.__pretendPads.connect("joystick");`);
  await learnMenu('wheel', 'Pretend Gamepad', [11, 3, 5, 9], 'standard-gamepad');
  await tells('All set. Confirm sets up more controls. Back finishes.');
  assert.deepEqual(await setSteps(), ['Confirm', 'Back']);
  await press('wheel', 9);

  await learnMenu('joystick', 'Unknown USB input', [12, 3, 10, 6], 'unknown-controller');
  await tells('Is this a steering wheel?');
  await screenshot('unknown-wheel-question');
  await press('joystick', 6);
  await tells('Is this a joystick?');
  await screenshot('unknown-joystick-question');
  await press('joystick', 10);
  await at('Stick left and right');
  assert.equal(await highlighted(), 'Stick left and right');
  assert.equal((await deviceSettings('Unknown USB input'))[MENU_CONFIRM].deviceType, 'joystick',
    'the answer is stored even before the stick movements are learned');

  await navigate(entry);
  await waitFor(ready + ' && !!document.querySelector(".qa-temporary-saves")', 'ready for the new standard pad', 90_000);
  await evaluate('document.querySelector(".qa-temporary-saves").hidden = true; window.__pretendPads.connect("standard")');
  await learnMenu('standard', 'Pretend Standard Pad', [11, 3, 0, 1], 'standard-default-pad');
  await tells('All set. Confirm sets up more controls. Back finishes.');
  await press('standard', 1);
  await waitFor('!' + dialog + '.open', 'standard pad finishes guided setup');
  const focused = selector => 'document.activeElement?.matches(' + JSON.stringify(selector + '[data-menu-focus]') + ')';
  const atFocus = selector => waitFor(focused(selector), 'pad highlights ' + selector);
  async function stepTo(selector, button) {
    for (let i = 0; i < 50 && !await evaluate(focused(selector)); i++) await press('standard', button);
    await atFocus(selector);
  }
  await atFocus('#start-engine');
  await screenshot('standard-menu');
  await stepTo('#garage-open', 4);
  await press('standard', 0);
  await atFocus('[data-garage-car][aria-pressed="true"]');
  await screenshot('standard-garage');
  await press('standard', 1);
  await waitFor('document.querySelector("#modal-layer").hidden', 'standard pad Back closes Garage');
  await stepTo('#start-engine', 5);
  await press('standard', 0);
  await waitFor('["countdown", "racing"].includes(__qaApp.duel.state.status)', 'standard pad starts a real race');
  await press('standard', 9);
  await atFocus('[data-action="resume"]');
  await screenshot('standard-pause');
  await press('standard', 1);
  await waitFor('!__qaApp.duel.state.paused', 'standard pad Back resumes a race');
}
