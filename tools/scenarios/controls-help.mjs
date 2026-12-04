import assert from 'node:assert/strict';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';
import {createPretendPads} from '../pretend-pads.mjs';

const entry = '/tools/menu-check.html?flags=controls-setup,helicopter,wasteland-town&memory-backups=1';
const button = index => ({kind: 'button', index});
const wheelHelp = 12, joystickHelp = 9;
const axis = (index, center, positive, negative) => ({kind: 'axis', index, center, positive, negative});
const settings = {devices: {
  'Pretend T128P Wheel': {'menu.menu-confirm': button(7), 'menu.menu-back': button(6),
    'car.steering': axis(0, 0, 1, -1),
    'car.throttle': axis(1, 1, -1), 'car.brake': axis(2, 1, -1), 'car.boost': button(3),
    'car.camera-cycle': button(4), 'car.shift-down': button(10), 'car.shift-up': button(11),
    'foot.jump': button(2), 'foot.use': button(5), 'foot.belt:draw': button(8),
    'firetruck.spray': button(3), 'menu.menu-down': button(15)},
  'Pretend T.16000M Joystick': {'menu.menu-confirm': button(0), 'menu.menu-back': button(1),
    'heli.heli-hook': button(0), 'foot.fire': button(0), 'foot.aim': button(1),
    'foot.pause': button(2), 'heli.pause': button(2), 'heli.heli-camera': button(16),
    'menu.menu-down': button(18), 'heli.heli-autopilot': button(1), 'heli.heli-radio': button(5), 'heli.heli-cruise': button(6),
    'machine.swing': axis(0, 0, 1, -1), 'machine.boom': axis(1, 0, 1, -1),
    'machine.arm': axis(2, 0, 1, -1), 'machine.bucket': axis(3, -1, 1)},
}};
const visible = '!document.querySelector("#controls-help").hidden';
const heading = 'document.querySelector("#controls-help h3")?.textContent';
const rows = 'Array.from(document.querySelectorAll("#controls-help dl div"), row => Array.from(row.children, el => el.textContent))';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await command('Page.addScriptToEvaluateOnNewDocument', {source: `
    window.__pretendPads = (${createPretendPads.toString()})();
    Object.defineProperty(navigator, 'getGamepads', {value: window.__pretendPads.getGamepads});
  `});
  await navigate(entry);
  await waitFor('window.__qaApp && window.__duelQaBackupStore && window.name.startsWith("__duel_qa_tab_v2:")',
    'game with temporary storage and in-memory backups', 90_000);
  await evaluate(`__qaPhysicalStorage.setItem(${JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(settings))})`);
  await navigate(entry);
  await waitFor('window.__qaApp?.visualReady && document.querySelector("#start-engine:not(:disabled)") && document.querySelector(".qa-temporary-saves")',
    'game ready with the reserved buttons', 120_000);
  await evaluate(`(() => {
    const app = window.__qaApp;
    document.querySelector('.qa-temporary-saves').hidden = true;
    app.audio.setMuted(true);
    app.addPlayer('Controls QA');
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    app._saveProfile();
    __pretendPads.connect('wheel');
    __pretendPads.connect('joystick');
  })()`);
  await waitFor('document.querySelector("#controller-setup-menu:not([hidden])")', 'controller setup button');
  const setup = 'document.querySelector(".controller-setup")';
  const active = 'document.querySelector("#controller-setup-active").textContent';
  const saved = `JSON.parse(__qaPhysicalStorage.getItem(${JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY)})).devices`;
  const assignment = (id, action) => `${saved}[${JSON.stringify(id)}][${JSON.stringify(action)}]`;
  const offered = `${setup}.open && ${active} === "Setting up: Show controls"`;
  await pressController('wheel', wheelHelp);
  await waitFor(offered, 'wheel offers the missing Help step');
  const beforeDecline = await evaluate(saved);
  await evaluate('document.querySelector("#controller-setup-close").click()');
  await waitFor(`!${setup}.open`, 'Done declines the wheel upgrade');
  await pressController('wheel', wheelHelp);
  assert.equal(await evaluate(setup + '.open'), false, 'Done suppresses the offer for this sitting');
  await pressController('joystick', joystickHelp);
  await waitFor(offered, 'the joystick is offered its own missing Help step');
  await pressKeyboard('Escape');
  await waitFor(`!${setup}.open`, 'Escape declines the joystick upgrade');
  await pressController('joystick', joystickHelp);
  assert.equal(await evaluate(setup + '.open'), false, 'Escape suppresses the offer for this sitting');
  assert.deepEqual(await evaluate(saved), beforeDecline, 'declining writes no settings');

  await evaluate('document.querySelector("#controller-setup-menu").click()');
  await waitFor(`${setup}.open && Array.from(document.querySelectorAll("#controller-setup-steps li")).some(step => step.textContent === "Show controls" && step.dataset.state !== "set")`,
    'manual setup still lists Help as missing');
  await navigate(entry);
  // Right after a page load the game is not made yet, and a bare name that does not exist stops the wait with an error.
  await waitFor('window.__qaApp?.visualReady && document.querySelector("#controller-setup-menu") && document.querySelector(".qa-temporary-saves")', 'game reopens', 120_000);
  await evaluate(`document.querySelector('.qa-temporary-saves').hidden = true;
    __qaApp.audio.setMuted(true); __pretendPads.connect('wheel'); __pretendPads.connect('joystick');`);
  await pressController('wheel', wheelHelp);
  await waitFor(offered, 'wheel offers Help again after reload');
  await pressController('wheel', 7);
  await pressController('wheel', 7);
  await waitFor('document.querySelector("#controller-setup-recorded").textContent.includes("already does confirm")',
    'Confirm cannot be reused for help');
  await pressController('wheel', wheelHelp);
  await pressController('wheel', wheelHelp);
  await waitFor(`${assignment('Pretend T128P Wheel', CONTROLLER_HELP)}?.index === ${wheelHelp}`, 'saved wheel help');
  await screenshot('wheel-help-learned');
  await evaluate(`(() => {
    const action = document.querySelector('#controller-setup-action');
    action.value = 'foot.fire';
    action.dispatchEvent(new Event('change'));
    document.querySelector('#controller-setup-learn').click();
  })()`);
  await waitFor(`${active} === "Setting up: Fire weapon"`, 'teach wheel Fire by hand');
  await pressController('wheel', 9);
  await pressController('wheel', 9);
  await waitFor('document.querySelector("#controller-setup-recorded").textContent === "Saved: wheel button 10."',
    'the saved confirmation names the wheel control');
  await evaluate(`(() => {
    const action = document.querySelector('#controller-setup-action');
    action.value = 'car.boost';
    action.dispatchEvent(new Event('change'));
    document.querySelector('#controller-setup-learn').click();
  })()`);
  await waitFor(`${active} === "Setting up: Boost"`, 'reassignment attempt opens');
  await pressController('wheel', wheelHelp);
  await pressController('wheel', wheelHelp);
  await waitFor('document.querySelector("#controller-setup-recorded").textContent.includes("already does show controls")',
    'the reserved help button cannot be reassigned to Boost');
  assert.equal(await evaluate(assignment('Pretend T128P Wheel', 'car.boost') + '.index'), 3);
  await evaluate('document.querySelector("#controller-setup-close").click()');
  await waitFor(`!${setup}.open`, 'close the unsuccessful reassignment');
  await pressController('joystick', joystickHelp);
  await waitFor(`${active} === "Setting up: Show controls"`, 'joystick asks for the reserved help button');
  await pressController('joystick', joystickHelp);
  await pressController('joystick', joystickHelp);
  await waitFor(`${assignment('Pretend T.16000M Joystick', CONTROLLER_HELP)}?.index === ${joystickHelp}`, 'saved joystick help');
  await screenshot('joystick-help-learned');
  await pressController('joystick', 1);
  await waitFor(`!${setup}.open`, 'setup closes after learning help');
  await evaluate(`(() => {
    const app = window.__qaApp;
    if (!app.startCampaign({mode: 'wasteland', startStage: 0, seed: 1989})) throw Error('Could not start driving.');
    const state = app.duel.state;
    Object.assign(state, {status:'racing', countdown:0, s:500, prevS:500, speedMph:0,
      lateral:0, prevLateral:0, traffic:[], opponents:[]});
    if (state.combat) { state.combat.aiTimer = Infinity; state.combat.pickupTimer = Infinity; }
  })()`);
  await waitFor('__qaApp.visualReady && document.querySelector("#controls-help")', 'race ready', 90_000);
  assert.equal(await evaluate(visible), false, 'the card is hidden before a press');
  assert.equal(await evaluate('document.querySelector(".speed-footer").textContent.includes("HELP")'), false);
  assert.equal(await evaluate('document.querySelector("#camera-toggle").title'), 'Change camera');

  async function key(code, pressed) {
    const codes = {'/': ['Slash', '/', 191], Escape: ['Escape', 'Escape', 27],
      ArrowUp: ['ArrowUp', 'ArrowUp', 38], ArrowDown: ['ArrowDown', 'ArrowDown', 40]};
    const [physical, label, virtual] = codes[code] ?? ['Key' + code, code.toLowerCase(), code.charCodeAt(0)];
    await command('Input.dispatchKeyEvent', {
      type: pressed ? 'keyDown' : 'keyUp', code: physical, key: label, windowsVirtualKeyCode: virtual,
    });
  }
  async function pressKeyboard(code) {
    await key(code, true);
    await key(code, false);
  }
  async function pressController(device, index) {
    for (const pressed of [true, false]) await evaluate(`(() => {
      __pretendPads.button(${JSON.stringify(device)}, ${index}, ${pressed});
      return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    })()`);
  }
  async function checkHelp(title, expected, press, evidence) {
    await press();
    await waitFor(`${visible} && ${heading} === ${JSON.stringify(title)}`, title + ' help is visible');
    const listed = Object.fromEntries((await evaluate(rows)).map(([label, action]) => [action, label]));
    for (const [action, label] of Object.entries(expected)) assert.equal(listed[action], label, action);
    if (evidence) await screenshot(evidence);
    await press();
    await waitFor('!(' + visible + ')', title + ' help closes with the same control');
  }

  await checkHelp('CONTROLS', {'Show or hide this card': '/ or H'}, () => pressKeyboard('/'), 'car-keyboard');
  await pressKeyboard('/');
  await waitFor('(' + visible + ') && __qaApp.duel.state.paused', 'the card pauses the race');
  const clock = '__qaApp.duel.state.stageTimeSec';
  const pausedAt = await evaluate(clock);
  await evaluate('__qaApp.advance(1)');
  assert.equal(await evaluate(clock), pausedAt, 'the race clock stays still under the card');
  const panel = 'document.querySelector("#controls-help")';
  await evaluate(panel + '.style.maxHeight = "90px"');
  await pressKeyboard('ArrowDown');
  assert.ok(await evaluate(panel + '.scrollTop > 0'), 'Down scrolls the card');
  await pressKeyboard('ArrowUp');
  assert.equal(await evaluate(panel + '.scrollTop'), 0, 'Up scrolls back');
  await pressController('wheel', 15);
  assert.ok(await evaluate(panel + '.scrollTop > 0'), 'the wheel direction pad scrolls the card');
  await evaluate(panel + '.scrollTop = 0');
  await pressController('joystick', 18);
  assert.ok(await evaluate(panel + '.scrollTop > 0'), 'the joystick thumb switch scrolls the card');
  await evaluate(panel + '.style.removeProperty("max-height")');
  await pressKeyboard('Escape');
  await waitFor('!(' + visible + ') && !__qaApp.duel.state.paused && !document.querySelector("[data-action=resume]")',
    'Esc closes help and resumes without opening Pause');
  await checkHelp('CONTROLS', {'Show or hide this card': 'Wheel button 13 / Joystick button 10'},
    () => pressController('wheel', wheelHelp), 'car-wheel');
  await key('F', true);
  await waitFor('__qaApp.duel.state.onFoot', 'hold F to step out');
  await key('F', false);
  await checkHelp('ON FOOT', {'Sprint': 'Shift', 'Show or hide this card': '/ or H'}, () => pressKeyboard('H'), 'foot-keyboard');
  await checkHelp('ON FOOT', {'Jump': 'Wheel button 3', 'Show or hide this card': 'Wheel button 13 / Joystick button 10'},
    () => pressController('joystick', joystickHelp), 'foot-joystick');

  await evaluate(`(() => {
    const app = __qaApp;
    app.returnToMenu();
    if (!app.visitHeli()) throw Error('Could not start the helicopter.');
  })()`);
  await waitFor('__qaApp.duel.state.status === "heli" && __qaApp.visualReady && document.querySelector(".heli-status")',
    'helicopter in flight view', 120_000);
  assert.equal(await evaluate('document.querySelectorAll(".heli-status kbd").length'), 0);
  await checkHelp('KESTREL ONE', {'Hook or release a load': 'H', 'Hold to pour': 'H', 'Show or hide this card': '/'},
    () => pressKeyboard('/'), 'helicopter-keyboard');
  await checkHelp('KESTREL ONE', {'Hook or release a load': 'Joystick button 1', 'Show or hide this card': 'Wheel button 13 / Joystick button 10'},
    () => pressController('joystick', joystickHelp), 'helicopter-joystick');

  await evaluate(`(() => {
    const app = __qaApp;
    app.returnToMenu();
    if (!app.visitWasteland()) throw Error('Could not enter the yard.');
    app.advance(8);
  })()`);
  await waitFor('document.querySelector("[data-action=yard-the-town]")', 'Wasteland yard', 60_000);
  await evaluate('document.querySelector("[data-action=yard-the-town]").click()');
  await waitFor('document.querySelector(".town-onboard form")', 'town naming form');
  await evaluate(`document.querySelector('#town-name').value = 'Fire QA';
    document.querySelector('.town-onboard form button').click()`);
  await waitFor('document.querySelector(".town-screen")', 'town opened');
  await evaluate(`(() => {
    const host = document.querySelector('.town-entry'), town = host.__town;
    for (const [buildingId, x, z] of [['soup-kitchen', 1, -6], ['hand-well', -4, -6], ['chicken-run', -1, -6]]) {
      const placed = host.__townCommand({type:'placeBuilding', buildingId, x, z})[0];
      if (!placed?.ok) throw Error(buildingId + ': ' + placed?.message);
    }
    for (const building of town.buildings) building.state = 'finished';
    town.story = {facts:{pitsDug:true, wellBuilt:true, salvageDelivered:true, soupBuilt:true, latrineBuilt:true, winterPassed:true},
      completed:{'town.act1.twelve':true, 'town.act1.water':true, 'town.act1.salvage':true,
      'town.act1.soup':true, 'town.act1.smell':true, 'town.act1.winter':true}};
    host.__townCommand({type:'setSpeed', speed:1});
  })()`);
  await waitFor('document.querySelector(".town-mission-card [data-town-mission-go]")', 'fire call button');
  await evaluate('document.querySelector(".town-mission-card [data-town-mission-go]").click()');
  await waitFor('__qaApp.activeInputContext() === "firetruck" && __qaApp.visualReady && __qaApp.duel.state.status === "racing"',
    'real fire truck ready', 120_000);
  await pressKeyboard('B');
  await checkHelp('FIRE TRUCK', {'Hold to spray water': 'H', 'Show or hide this card': '/'},
    () => pressKeyboard('/'), 'fire-truck');
  const jobPrompt = await evaluate('document.querySelector(".world-hud-line").textContent');
  assert.match(jobPrompt, /hold H to spray/i);
  await pressController('wheel', 3);
  await waitFor('/hold Wheel button 4 to spray/i.test(document.querySelector(".world-hud-line").textContent)',
    'douse names the wheel button');
  await evaluate('__pretendPads.connect("standard")');
  await pressController('standard', 1);
  await waitFor('document.querySelector(".world-hud-line").textContent.includes("hold B to spray")',
    'douse names the standard pad spray button');
  await evaluate('__pretendPads.disconnect("standard")');
  await checkHelp('FIRE TRUCK', {'Hold to spray water': 'Wheel button 4', 'Show or hide this card': 'Wheel button 13 / Joystick button 10'},
    () => pressController('wheel', wheelHelp));
  await pressController('wheel', wheelHelp);
  await waitFor(visible, 'the wheel opens the card');
  await pressController('wheel', 6);
  await waitFor('!(' + visible + ') && !__qaApp.duel.state.paused', 'controller Back closes help and resumes');

  await navigate('/tools/menu-check.html?memory-backups=1');
  await waitFor('window.__qaApp?.visualReady && window.__duelQaBackupStore', 'memory-only game with setup off', 90_000);
  await evaluate(`(() => {
    const app = __qaApp;
    if (app._switches().enabled('controls-setup')) throw Error('Controls setup must be off');
    if (!app.startCampaign({mode: 'timetrial', startStage: 0, seed: 1989})) throw Error('Could not start photo run');
    app.duel.state.status = 'racing';
    app.setInputContext('photo');
    __pretendPads.connect('standard');
  })()`);
  await waitFor('__qaApp.visualReady', 'photo run ready', 90_000);
  await pressController('standard', 8);
  assert.equal(await evaluate(visible), false, 'legacy button 8 does nothing in photo mode');
  assert.equal(await evaluate('__qaApp.activeInputContext()'), 'photo');
}
