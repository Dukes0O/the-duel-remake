import assert from 'node:assert/strict';
import {createPretendPads} from '../pretend-pads.mjs';
import {CONTROLLER_HELP, CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';
import {giveHens, newHome} from '../../src/world/open/home-rule.js';

const flags = 'controls-setup,helicopter,heli-real-mode,pilot-map,the-deep,titan-bowl,hidden-road,story-choices,crew-gear,warlord-cards,home-ground';
const entry = '/tools/menu-check.html?flags=' + flags + '&harness=story-night-2&memory-backups=1';
const wheel = 'Pretend T128P Wheel';
const buttons = {confirm: 7, back: 6, previous: 10, next: 11, up: 13, right: 14, down: 15, left: 16};
const bindings = {
  ...Object.fromEntries(Object.entries(buttons).map(([name, index]) => ['menu.menu-' + name, {kind: 'button', index}])),
  [CONTROLLER_HELP]: {kind: 'button', index: 12},
};
const storage = JSON.stringify({devices: {[wheel]: bindings}});
const memory = `!!window.__qaApp && !!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value && window.name.startsWith('__duel_qa_tab_v2:')`;
const ready = `${memory} && document.querySelector('#start-engine:not(:disabled)')`;
const app = 'window.__qaApp';

export async function run({command, navigate, waitFor, evaluate, screenshot}) {
  await command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await command('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
      'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  });
  await navigate(entry);
  await waitFor(memory, 'private memory-only storage');
  await evaluate(`window.__qaPhysicalStorage.setItem(${JSON.stringify(CONTROLLER_INPUT_STORAGE_KEY)}, ${JSON.stringify(storage)})`);
  await navigate(entry);
  await waitFor(ready, 'menu ready with pretend wheel settings', 90_000);
  await evaluate(`window.__pretendPads.connect('wheel'); document.querySelector('.qa-temporary-saves').hidden = true;`);

  const focused = selector => `document.activeElement?.matches(${JSON.stringify(selector)}) && document.activeElement.hasAttribute('data-menu-focus')`;
  const focus = selector => waitFor(focused(selector), 'highlight on ' + selector);
  const press = async name => {
    for (const down of [true, false]) await evaluate(`(() => {
      window.__pretendPads.button('wheel', ${buttons[name]}, ${down});
      return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    })()`);
  };
  const move = async (selector, direction = 'next', limit = 55) => {
    for (let attempts = 0; attempts < limit; attempts++) {
      if (await evaluate(focused(selector))) return;
      await press(direction);
    }
    throw Error('Cannot highlight ' + selector + ' with ' + direction);
  };

  await move('[data-action="new-player"]', 'previous');
  await press('confirm');
  await focus('#new-player-name');
  await move('[data-name-preset="Dusty"]');
  await screenshot('player-name');
  await press('confirm');
  assert.equal(await evaluate(`document.querySelector('#new-player-name').value`), 'Dusty');
  assert.notEqual(await evaluate(`${app}.player.name`), 'Dusty', 'a preset fills the field until Create Player');
  await move('#new-player-form [type="submit"]', 'previous');
  await press('confirm');
  await waitFor(`${app}.player.name === 'Dusty'`, 'Create Player uses the selected name');

  await evaluate(`(() => {
    const app = window.__qaApp;
    app.audio.setMuted(true);
    app.profile = {...app.profile, credits: 5000,
      courses: {version: 1, unlocked: ['tremblant-woods', 'tremblant-snow', 'panorama-ridge']},
      heli: {version: 1, fuelKg: 400, lessons: {liftoff: true, hover: true, landing: true, carry: true}}};
    if (!app._saveProfile()) throw Error('The memory-only helicopter fixture could not be written');
  })()`);
  await move('#heli-visit');
  await press('confirm');
  await focus('[data-action="heli-launch-assisted"]');
  await press('right');
  await focus('[data-action="heli-launch-real"]');
  await screenshot('helipad-flight-mode');
  await press('back');
  await waitFor(`!document.querySelector('#heli-flight-mode').open && ${app}.duel.state.status === 'menu'`, 'Back closes the chooser without starting a flight');
  await move('#heli-visit');
  await press('confirm');
  await press('right');
  await press('confirm');
  await waitFor(`${app}.duel.state.status === 'heli' && ${app}.heliSession.mode === 'real' && ${app}.visualReady`, 'Confirm starts Real flight', 120_000);
  await waitFor(`document.querySelector('.heli-board-jobs [data-heli-board^="take:"]')`, 'dispatch jobs are visible');
  await press('back');
  await move('[data-action="heli-dispatch-board"]');
  await press('confirm');
  await focus('.heli-board-jobs [data-heli-board^="take:"]');
  const firstJob = await evaluate('document.activeElement.closest("[data-job]").dataset.job');
  await press('down');
  const nextJob = await evaluate('document.activeElement.closest("[data-job]")?.dataset.job');
  assert.ok(nextJob && nextJob !== firstJob, 'Down moves to another dispatch job');
  await screenshot('helicopter-dispatch-board');
  await press('confirm');
  await focus('[data-job=' + JSON.stringify(nextJob) + '] [data-heli-board="drop"]');
  assert.ok(await evaluate(`${app}.heliSession.boardJobs().some(job => job.id === ${JSON.stringify(nextJob)} && job.taken)`));
  await press('back');
  await focus('#modal-layer [data-action="resume"]');
  await move('[data-action="heli-pilot-map"]');
  await press('confirm');
  await focus('[data-pilot-place][aria-current="location"]');
  const initialPlace = await evaluate('document.activeElement.dataset.pilotPlace');
  for (const direction of ['right', 'down', 'left', 'up']) {
    await press(direction);
    if (await evaluate('document.activeElement.dataset.pilotPlace') !== initialPlace) break;
  }
  assert.notEqual(await evaluate('document.activeElement.dataset.pilotPlace'), initialPlace, 'directions move to a different map control');
  await move('[data-pilot-place="panorama-ridge"]');
  await screenshot('pilot-map');
  await press('confirm');
  await waitFor(`${app}.heliView().destination === 'panorama-ridge'`, 'Confirm sets the destination');
  await press('back');
  await focus('#modal-layer [data-action="resume"]');
  await press('back');
  await waitFor(`!${app}.duel.state.paused`, 'Back returns controls to the flight');

  // Stage the car at the real ramp. The wheel opens Pause or chooses what happens at the ramp.
  await evaluate(`(() => {
    const app = window.__qaApp;
    app.returnToMenu();
    app.profile = {...app.profile, deep: {kit: true}};
    app._saveProfile();
    app.startCampaign({mode: 'duel', seed: 1989, opponentCount: 1, startStage: 0});
    const duel = app.duel, ramp = duel.course.deepRamp;
    const progress = ramp.shoreline.center.progress - .04;
    const index = ramp.points.findIndex(point => point.progress >= progress);
    const from = ramp.points[index - 1], to = ramp.points[index];
    const share = (progress - from.progress) / (to.progress - from.progress);
    const point = {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
      z: from.z + (to.z - from.z) * share,
    };
    const near = duel.course.nearest(point.x, point.z, duel.state.s);
    Object.assign(duel.state, {status: 'racing', countdown: 0, s: near.s, prevS: near.s, lateral: near.lateral,
      prevLateral: near.lateral, headingError: ramp.heading - duel.course.at(near.s).heading,
      speedMph: 35, groundHeight: point.y});
    duel.step(1 / 120);
  })()`);
  await waitFor(`${app}.visualReady`, 'Pacific Canyon view is ready', 90_000);
  await focus('[data-deep-choice="dive"]');
  await press('right');
  await focus('[data-deep-choice="turn-back"]');
  await screenshot('deep-choice');
  await press('back');
  await focus('#modal-layer [data-action="resume"]');
  assert.equal(await evaluate(`${app}.duel.state.deepJourney.phase`), 'choice');
  await press('back');
  await focus('[data-deep-choice="dive"]');
  await press('right');
  await press('confirm');
  await waitFor(`${app}.duel.state.deepJourney?.phase !== 'choice'`, 'Confirm turns back from the dive');

  await evaluate(`(() => {
    const app = window.__qaApp;
    app.returnToMenu();
    if (!app.duel.startBowlNight({night: 4, eventIndex: 2, seed: 1989, playerId: app.player.id})) throw Error('Cannot stage Last Truck Rolling');
  })()`);
  await focus('[data-weapon="hammer"][data-action="show-night-weapon"]');
  await press('down');
  await focus('[data-weapon="saw"][data-action="show-night-weapon"]');
  await screenshot('bowl-weapon-choice');
  await press('back');
  await focus('[data-weapon="saw"][data-action="show-night-weapon"]');
  assert.equal(await evaluate(`${app}.duel.state.status`), 'bowl_weapon_pick', 'Back does not choose a weapon');
  await press('confirm');
  await waitFor(`${app}.duel.state.bowlWeapon.kind === 'saw'`, 'Confirm chooses the saw');

  // Use the established temporary Night 2 player to stage the existing Home Ground forms.
  await evaluate(`(() => {
    const app = window.__qaApp;
    app.returnToMenu();
    const setup = [...document.querySelectorAll('.qa-temporary-saves button')].find(button => button.textContent === 'Create temporary player ready for Night 2');
    if (!setup) throw Error('Cannot stage the temporary Home Ground player');
    setup.click();
    document.querySelector('[data-action="wasteland-visit"]').click();
    document.querySelector('[data-action="yard-cards"]').click();
    document.querySelector('[data-action="story-open-roam"]').click();
  })()`);
  const home = `${app}.duel.state.arena?.worldJob?.open`;
  await waitFor(`${home}?.parts?.home?.on && ${app}.duel.state.status === 'racing'`, 'Home Ground outing', 90_000);
  const record = JSON.stringify(giveHens(newHome('Original Ground', 0)));
  await evaluate(`(() => {
    const open = ${home};
    open.world.open.home = ${record};
    Object.assign(open.parts.home, {naming: true, namingHen: null, namingKey: 'ground'});
  })()`);
  await focus('.world-hud-name input');
  await move('.world-hud-name [data-name-preset="Copper Patch"]');
  await screenshot('ground-name');
  await press('confirm');
  assert.equal(await evaluate(`${home}.world.open.home.name`), 'Original Ground', 'a preset waits for Keep Name');
  await move('.world-hud-name [type="submit"]');
  await press('confirm');
  await waitFor(`${home}.world.open.home.name === 'Copper Patch'`, 'Keep Name names the ground');
  await evaluate(`Object.assign(${home}.parts.home, {naming: true, namingHen: 0, namingKey: 'hen-0'})`);
  await focus('.world-hud-name input');
  await move('.world-hud-name [data-name-preset="Pip"]');
  await screenshot('hen-name');
  await press('confirm');
  await move('.world-hud-name [type="submit"]');
  await press('confirm');
  await waitFor(`${home}.world.open.home.hens[0].name === 'Pip'`, 'Keep Name names the hen');
}
