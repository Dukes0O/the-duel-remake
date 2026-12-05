// Laptop review of the ordinary Story Wall. Positioning in each branch is
// for repeatable screenshots. The native scripted watch proves navigation.
import {setTimeout as delay} from 'node:timers/promises';
import {NIGHT_2_SITES as sites} from '../../src/world/jobs/night-2-sites.js';
import {namedThrow, createLedger} from '../../src/story/ledger.js';
import {night2Opening} from '../../src/world/jobs/night-2.js';

let theftSeed = 1;
while (!namedThrow(createLedger(night2Opening(theftSeed)), 'night-2/dace-steals', .5)) theftSeed++;

export const pageFunctions = {
  ready: () => window.__qaApp?.duel.state.status === 'menu' && !!window.__render &&
    [...document.querySelectorAll('details button')].some(button =>
      button.textContent === 'Create temporary player ready for Night 2' && !button.hidden && !button.disabled),
  prepare: seed => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
    const button = [...document.querySelectorAll('details button')]
      .find(button => button.textContent === 'Create temporary player ready for Night 2');
    if (!button || button.hidden) throw Error('Missing Night 2 QA player button.');
    button.click();
    window.__qaApp.seed = seed;
  },
  control: (action, click = false) => {
    const el = document.querySelector('[data-action="' + action + '"]');
    if (click) el.click();
    return Boolean(el && !el.hidden);
  },
  step: (id, phase) => {
    const {worldJob: world} = window.__qaApp.duel.state.arena ?? {};
    if (world?.job.steps[world.job.stepIndex]?.id !== id) return false;
    const talk = document.querySelector('.story-talk');
    return !phase || !talk?.hidden && talk?.dataset.scene === id && talk.dataset.phase === phase;
  },
  renderedTurn: (id, phase, after = null, click = false) => {
    const {worldJob: world} = window.__qaApp.duel.state.arena ?? {};
    const talk = document.querySelector('.story-talk:not([hidden])');
    const page = world?.job.stepState.screen;
    const turn = talk?.dataset.turn;
    if (world?.job.steps[world.job.stepIndex]?.id !== id || page?.phase !== phase ||
        talk?.dataset.scene !== id || talk.dataset.phase !== phase || !turn || turn === after) return false;
    const shown = phase === 'thoughts' ? talk.querySelector('.story-thoughts')?.lastElementChild?.textContent
      : talk.querySelector('.story-words')?.textContent;
    const expected = phase === 'thoughts' ? page.thoughts.at(-1) : page.line?.words;
    if (!expected || shown !== expected || world.talkAction) return false;
    if (click) talk.querySelector('.story-talk-controls button:first-child').click();
    return turn;
  },
  choose: words => {
    const button = [...document.querySelectorAll('.story-options button')].find(button => button.textContent.includes(words));
    if (!button || button.disabled) throw Error('Missing available choice: ' + words);
    button.click();
  },
  at: (point, face) => {
    const {duel} = window.__qaApp, fighter = duel.state.fighter;
    const {x,y,z} = point.position ?? point;
    const {s,lateral} = duel.course.nearest(x,z);
    const yaw = face === undefined ? fighter.yaw : face;
    Object.assign(fighter, {x, y, z, groundY: y, s, lateral, yaw});
  },
  gateCast: () => {
    const {scene} = window.__render;
    const wim = scene.getObjectByName('story-bubble-wim');
    const carts = ['walker-1', 'walker-3', 'walker-6', 'walker-8']
      .every(id => scene.getObjectByName('story-handcart-' + id)?.visible === true);
    const {worldJob: world} = window.__qaApp.duel.state.arena;
    if (!wim || !carts) return false;
    if (world.storyPeople.find(person => person.id === 'wim').seat !== 'handcart' ||
        scene.getObjectByName('Camp stool')?.visible)
      throw Error('Wim needs to be sitting on the cart.');
    return true;
  },
  wordsFit: () => {
    const talk = document.querySelector('.story-talk:not([hidden])');
    if (!talk) return false;
    for (const voice of talk.querySelectorAll('.story-speech:not([hidden]), .story-options:not([hidden])')) {
      if (!voice.offsetWidth) continue;
      const rect = voice.getBoundingClientRect();
      if (rect.left < 0 || rect.top < 0 || rect.bottom > innerHeight || rect.right > innerWidth)
        throw Error('Clipped dialogue: ' + voice.innerText);
    }
    return true;
  },
  gateChoicesClear: () => {
    const options = document.querySelector('.story-talk[data-scene="gate"] .story-options');
    const buttons = options ? [...options.querySelectorAll('button')] : [];
    if (buttons.length !== 7) throw Error('The gate should show seven options.');
    const box = options.getBoundingClientRect();
    // STORY-TALK-LOOK-2: full-size steel tabs may cover feet; the speaker's plate must stay clear.
    if (innerWidth !== 1280 || innerHeight !== 720 || box.top < 0 || box.left < 0 ||
        box.right > innerWidth || box.bottom > innerHeight || options.scrollHeight > options.clientHeight)
      throw Error('Gate choices are clipped: ' + JSON.stringify({viewport: [innerWidth, innerHeight], box}));
    const root = options.closest('.story-talk');
    const size = parseFloat(getComputedStyle(root).fontSize);
    for (const button of buttons) {
      if (parseFloat(getComputedStyle(button).fontSize) < size ||
          button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1)
        throw Error('Gate answer is small or clipped: ' + button.textContent);
    }
    for (const panel of root.querySelectorAll('.story-speech:not([hidden]), .story-inner-voice:not([hidden])')) {
      const plate = panel.getBoundingClientRect();
      if (box.left < plate.right && box.right > plate.left && box.top < plate.bottom && box.bottom > plate.top)
        throw Error('Gate choices cover a speaker or thought plate');
    }
    return true;
  },
  scoutAim: () => {
    const {duel} = window.__qaApp, {worldJob} = duel.state.arena;
    const scout = worldJob.actors.find(actor => actor.brandAsh);
    const point = {x: scout.x, y: scout.y, z: scout.z + 3};
    const {s,lateral} = duel.course.nearest(point.x, point.z);
    Object.assign(duel.state.fighter, point, {s,lateral,groundY: point.y, yaw: Math.PI, pitch: 0});
  },
  scoutBurned: () => {
    const {fighter,arena} = window.__qaApp.duel.state;
    if (arena.worldJob.night2.scoutBurned) return true;
    const scout = arena.worldJob.actors.find(actor => actor.id === 'night-2-scout');
    if (scout) fighter.yaw = Math.atan2(scout.x-fighter.x,scout.z-fighter.z);
    return false;
  },
  canvasPressPoint: () => {
    const canvas = document.querySelector('#view3d canvas');
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2), y = Math.round(rect.top + rect.height / 2);
    return document.elementFromPoint(x, y) === canvas && {x, y};
  },
  peacefulPress: () => {
    const app = window.__qaApp, state = app.duel.state;
    if (!app._footPointer.fire || !state.arena.worldJob.night2.holstered || state.footWeapons.selected !== 'rpg')
      throw Error('The mouse press did not reach the peaceful RPG guard.');
    const {ammo, serial} = state.footWeapons;
    app.advance(.08);
    if (state.footWeapons.ammo !== ammo || state.footWeapons.serial !== serial ||
        state.combat.projectiles.some(projectile => projectile.kind === 'rpg'))
      throw Error('The peaceful mouse press fired a rocket.');
    return true;
  },
  pumpDirection: () => {
    const {worldJob: world} = window.__qaApp.duel.state.arena;
    return world.night2.routes[0]?.name === 'The pump lamp' && !!world.marker &&
      document.querySelector('.world-hud-line').textContent === 'Carry the brand to the pump lamp.';
  },
  towerLights: () => {
    const {camera, scene} = window.__render;
    const {worldJob: world} = window.__qaApp.duel.state.arena;
    const eye = world.night2.camera?.position;
    const fires = scene.getObjectByName('Walkers’ camp fires');
    // STORY-NIGHT-2-FLOW: a refused camp is dark; the riders' lights, one of them circling, are what the tower sees.
    return eye && Math.abs(camera.position.x - eye.x) < .01 && Math.abs(camera.position.y - eye.y) < .01 &&
      fires && !fires.visible && [1, 2, 3].every(index =>
      scene.getObjectByName('Wash rider ' + index + ' lights')?.visible);
  },
  towerOptions: washFight => {
    const buttons = [...document.querySelectorAll('.story-talk[data-scene="tower"] .story-options button')];
    if (buttons.length !== (washFight ? 3 : 2) || buttons.some(button => button.disabled) ||
        !buttons[0].textContent.includes('Rell will probably turn Clinker down.') ||
        !buttons.at(-1).textContent.includes('Carry one ember out to the Walkers') ||
        washFight && !buttons[1].textContent.includes('Drive out and run the riders off'))
      throw Error('The tower is missing an available branch or the Watch hint.');
    return true;
  },
  advanceChase: () => {
    const app = window.__qaApp, {worldJob: world} = app.duel.state.arena;
    const inChase = () => world.job.steps[world.job.stepIndex]?.id === 'chase';
    if (inChase()) app.advance(3, .1);
    return inChase();
  },
  washLoanStowed: () => {
    const {state} = window.__qaApp.duel, {worldJob} = state.arena;
    return !state.onFoot && worldJob.activeLoan === null && state.crewId === worldJob.originalCrewId;
  },
  handFlamerDrawn: () => {
    const gear = window.__render.scene.getObjectByName('First-person hands and gear');
    return gear?.visible && gear.userData.assetStatus === 'ready' && gear.userData.presentation.weapon === 'hand-flamer' &&
      gear.getObjectByName('Cinder hand flamer')?.visible;
  },
  escapeCamp: () => {
    const {camera, scene} = window.__render;
    const {worldJob: world} = window.__qaApp.duel.state.arena;
    return Math.abs(camera.position.x - world.night2.camera.position.x) < .01 &&
      scene.getObjectByName('Walkers’ camp fires')?.visible && world.storyPeople.some(person => person.id === 'rell') &&
      world.storyPeople.filter(person => person.cart).every(person => scene.getObjectByName('story-handcart-' + person.id)?.visible);
  },
  carAt: ({x, y, z}) => {
    const {duel} = window.__qaApp;
    const {s, lateral} = duel.course.nearest(x, z);
    Object.assign(duel.state, {s, lateral, prevS: s, prevLateral: lateral, groundHeight: y, speedMph: 0,
      headingError: -Math.PI / 2 - duel.course.at(s).heading});
  },
  washBattle: () => {
    const state = window.__qaApp.duel.state;
    return !state.onFoot && state.opponents.length === 3 &&
      state.opponents.every(actor => actor.roadRider) && [1, 2, 3].every(index =>
        window.__render.scene.getObjectByName('Wash rider ' + index + ' lights')?.visible);
  },
  // STORY-NIGHT-2-FLOW: the night ends in the world. One line of what people remember, a Continue, and no journal page.
  dawn: remembered => {
    const note = document.querySelector('.story-dawn-note');
    const button = document.querySelector('.story-dawn [data-action="night-2-continue"]');
    return window.__qaApp.profile.story?.ledger?.night === 3 && !document.querySelector('.story-ledger') &&
      note?.textContent === remembered && !!button && document.activeElement === button &&
      document.querySelector('#stage')?.classList.contains('story-dawn-active') &&
      note.getBoundingClientRect().top < innerHeight * .2 && button.getBoundingClientRect().bottom > innerHeight * .7;
  },
  journal: () => {
    const page = document.querySelector('.story-journal .story-ledger');
    return !!page && page.innerText.includes('What people remember') && !!page.querySelector('.ledger-tonight') &&
      !/Raiding|Watching|Friendly|night-2\/dace-steals/.test(page.innerText) &&
      !!document.querySelector('[data-action="story-journal-close"]');
  },
  pausedCard: () => !!document.querySelector('[data-action="story-journal"]') && !document.querySelector('.story-journal'),
  pause: () => { const app = window.__qaApp; if (!app.duel.state.paused) app.togglePause(); return app.duel.state.paused; },
  resume: () => { const app = window.__qaApp; if (app.duel.state.paused) app.togglePause(); return !app.duel.state.paused; },
  yardWithoutArrival: () => {
    const app = window.__qaApp, journey = app.duel.state.hiddenRoadJourney;
    return app.isYardHomeActive() && journey?.phase === 'arrived' &&
      document.querySelector('[data-gatekeeper-subtitle]')?.hidden !== false;
  },
  savedBytes: () => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
    return localStorage.getItem('the-duel-players-v2');
  },
  replay: (confirming = false) => {
    const page = document.querySelector('.story-replay');
    if (!page) return false;
    const headings = [...page.querySelectorAll('th')].map(heading => heading.textContent);
    const focused = document.activeElement?.dataset.action;
    return headings.join('|') === 'As it stands|This time' &&
      page.innerText.includes('What people remember') && page.innerText.includes('3 embers in store.') &&
      page.innerText.includes('2 embers in store.') &&
      (confirming ? page.innerText.includes('The first telling will be forgotten.') && focused === 'night-2-replay-cancel'
        : !page.querySelector('.story-replay-warning') && focused === 'night-2-replay-keep');
  },
  replayLayout: (width, height, confirming = false) => {
    const page = document.querySelector('.story-replay');
    if (!page || innerWidth !== width || innerHeight !== height) return false;
    const view = page.parentElement.getBoundingClientRect();
    const panel = page.getBoundingClientRect();
    const region = page.querySelector('.story-replay-comparison');
    const controls = page.querySelector('footer').getBoundingClientRect();
    const overflow = region.scrollHeight > region.clientHeight + 1;
    const columns = [...region.querySelectorAll('th')].map(th => th.getBoundingClientRect().width);
    if (panel.left < view.left || panel.top < view.top || panel.right > view.right || panel.bottom > view.bottom ||
        Math.abs(panel.left + panel.right - view.left - view.right) > 2 ||
        Math.abs(panel.top + panel.bottom - view.top - view.bottom) > 2 ||
        controls.bottom > panel.bottom || region.scrollWidth > region.clientWidth + 1 ||
        Math.abs(columns[0] - columns[1]) > 2 || (width === 1280 && (panel.width < 760 || overflow))) {
      throw Error('The replay panel or its columns do not fit ' + width + '×' + height);
    }
    if (confirming) {
      const warning = page.querySelector('#ledger-replay-warning');
      const bounds = warning?.getBoundingClientRect();
      if (warning?.innerText !== 'The first telling will be forgotten.' || bounds.height <= 0 ||
          bounds.top < region.getBoundingClientRect().bottom || bounds.bottom > controls.top) {
        throw Error('The replay warning must stay visible above the confirmation buttons.');
      }
    }
    return true;
  },
  replayCopy: () => {
    const cells = [...document.querySelectorAll('.story-replay td')].map(cell => cell.textContent.trim());
    return cells.includes('No debt.') && cells.includes('The Walkers: Friendly.') &&
      !cells.some(cell => cell.startsWith('No debt') && cell !== 'No debt.');
  },
  replayScroll: (focus = false) => {
    const region = document.querySelector('.story-replay-comparison');
    if (!region) return false;
    if (focus) region.focus();
    return region.scrollHeight <= region.clientHeight + 1 || region.scrollTop > 0;
  },
  ledgerResult: embers => {
    const note = document.querySelector('.story-dawn-note');
    return window.__qaApp.profile.story?.ledger?.stocks.embers === embers &&
      !document.querySelector('.story-replay') && note?.textContent.startsWith('Remembered: ');
  },
};

export const pageSource = (name, ...args) =>
  '(' + pageFunctions[name].toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')';

export async function advanceNight2Dialogue(context, id, phase, times) {
  let previous = null;
  for (let i = 0; i < times; i++) {
    await context.waitFor(pageSource('renderedTurn', id, phase, previous), id + ' rendered ' + phase, 90000);
    if (!await context.evaluate(pageSource('wordsFit'))) throw Error('Dialogue is hidden in ' + id);
    const turn = await context.evaluate(pageSource('renderedTurn', id, phase, previous, true));
    if (!turn) throw Error('Dialogue changed before Continue in ' + id);
    previous = turn;
  }
}

export async function advanceNight2Chase(context) {
  for (let batch = 0; batch < 80; batch++) {
    if (batch > 0) await delay(25);
    if (!await context.evaluate(pageSource('advanceChase'))) return;
  }
  throw Error('The Night 2 chase did not finish after 240 seconds of play.');
}

export async function run(context) {
  const evaluate = (name, ...args) => context.evaluate(pageSource(name, ...args));
  const wait = (name, ...args) => context.waitFor(pageSource(name, ...args), name + ' ' + args.join(' '), 90000);
  const click = async action => { await wait('control', action); await evaluate('control', action, true); };
  const advance = (id, times) => advanceNight2Dialogue(context, id, 'lines', times);
  const viewport = (width, height) => context.command('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
  const replayKey = (type, code, windowsVirtualKeyCode, autoRepeat = false) =>
    context.command('Input.dispatchKeyEvent', {type, code, key: code === 'Space' ? ' ' : code, windowsVirtualKeyCode, autoRepeat,
      // A real keyboard sends the character with the press; without it Chrome never activates the focused button.
      ...(type === 'keyDown' && code === 'Enter' ? {text: '\r'} : type === 'keyDown' && code === 'Space' ? {text: ' '} : {})});
  await viewport(1280, 720);
  async function reachGate({freshPlayer = true, washFight = false} = {}) {
    if (freshPlayer) {
      const flags = 'hidden-road,story-choices,crew-gear,warlord-cards' + (washFight ? ',road-riders' : '');
      await context.navigate('/tools/menu-check.html?flags=' + flags + '&harness=story-night-2');
      await wait('ready');
      await evaluate('prepare', theftSeed);
      await click('wasteland-visit');
    } else {
      // STORY-NIGHT-2-FLOW: Continue at dawn goes straight to the yard, without the Wasteland arrival.
      await click('night-2-continue');
      await wait('yardWithoutArrival');
    }
    await click('yard-cards');
    await click('story-night-2');
    await advance('hearth', 6);
    await wait('step', 'walk-to-gate');
    await evaluate('at', sites.gateTalk);
    await wait('step', 'gate', 'lines');
    await wait('gateCast');
  }
  async function leftMouse(type, point) {
    await context.command('Input.dispatchMouseEvent', {...point, type, button: 'left', clickCount: 1,
      buttons: type === 'mousePressed' ? 1 : 0});
  }
  async function captureMouse(point) {
    const ready = `document.pointerLockElement === document.querySelector('#view3d canvas') ||
      window.__qaApp._footPointer.capture === 'refused'`;
    if (await context.evaluate(ready)) return;
    await leftMouse('mousePressed', point);
    await leftMouse('mouseReleased', point);
    await context.waitFor(ready, 'mouse capture or on-canvas fallback');
  }
  async function gateOptions() {
    await advance('gate', 7);
    await advanceNight2Dialogue(context, 'gate', 'thoughts', 2);
    await wait('step', 'gate', 'options');
    await evaluate('wordsFit');
    await evaluate('gateChoicesClear');
  }

  await reachGate();
  await context.screenshot('night-2-at-the-gate');
  await gateOptions();
  await context.screenshot('night-2-prices');
  await evaluate('choose', "You don't owe us anything for it.");
  await advance('gift', 4);
  await advance('theft', 1);
  await wait('step', 'reach-store');
  await evaluate('at', sites.storeApproach);
  await wait('step', 'chase');
  await wait('handFlamerDrawn');
  await context.waitFor("document.querySelector('.night-2-alternative-route')?.hidden === false", 'both chase routes', 12000);
  await context.screenshot('night-2-chase');
  await advanceNight2Chase(context);
  await wait('step', 'escaped', 'lines');
  await wait('escapeCamp');
  await context.screenshot('night-2-escape-camp');

  await reachGate();
  await gateOptions();
  await evaluate('choose', 'keep watch on our fence for two nights');
  await advance('watch', 4);
  await wait('step', 'walk-watch-post');
  await evaluate('at', sites.watchPost);
  await wait('step', 'whistle', 'lines');
  await context.screenshot('night-2-scout-watch');
  await advance('whistle', 1);
  await wait('step', 'scout');
  await wait('handFlamerDrawn');
  await context.screenshot('night-2-scout');
  // The journal opens from the pause card, and Esc goes back to the card.
  await wait('pause');
  await click('story-journal');
  await wait('journal');
  await context.screenshot('night-2-journal');
  await context.command('Input.dispatchKeyEvent', {type: 'keyDown', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27});
  await context.command('Input.dispatchKeyEvent', {type: 'keyUp', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27});
  await wait('pausedCard');
  await wait('resume');
  await wait('canvasPressPoint');
  const scoutPoint = await evaluate('canvasPressPoint');
  await captureMouse(scoutPoint);
  await evaluate('scoutAim');
  await leftMouse('mousePressed', scoutPoint);
  await wait('scoutBurned');
  await leftMouse('mouseReleased', scoutPoint);
  await advance('scout-downed', 1);
  await advance('close', 1);
  await wait('dawn', "Remembered: the Walkers owe you two nights' watch.");
  await context.screenshot('night-2-dawn');

  const firstSave = await evaluate('savedBytes');
  async function finishRefusal(holdEnter = false) {
    await reachGate({freshPlayer: false});
    await gateOptions();
    await evaluate('choose', "I can't.");
    await advance('refuse', 4);
    await wait('step', 'refuse', 'options');
    await evaluate('choose', 'Say nothing');
    await advance('tower', 1);
    await advanceNight2Dialogue(context, 'tower', 'thoughts', 1);
    await wait('step', 'tower', 'options');
    await evaluate('choose', 'Stay on the tower and watch');
    await advanceNight2Dialogue(context, 'tower-outcome', 'thoughts', 1);
    if (holdEnter) {
      await context.waitFor(pageSource('renderedTurn', 'close', 'lines'), 'closing line', 90000);
      await replayKey('keyDown', 'Enter', 13);
    } else await advance('close', 1);
    await wait('replay');
    if (await evaluate('savedBytes') !== firstSave) throw Error('The replay wrote before a choice.');
  }
  await finishRefusal(true);
  await replayKey('keyDown', 'Enter', 13, true);
  await replayKey('keyUp', 'Enter', 13);
  if (!await evaluate('replay')) throw Error('Held Enter consumed the replay choice.');
  await wait('replayLayout', 1280, 720);
  if (!await evaluate('replayCopy')) throw Error('The comparison did not show the plain difference in debt and word.');
  await context.screenshot('night-2-replay-compare');
  await replayKey('keyDown', 'Enter', 13);
  await replayKey('keyUp', 'Enter', 13);
  await wait('ledgerResult', 2);
  if (await evaluate('savedBytes') !== firstSave) throw Error('Keep how it stands changed the save.');

  await finishRefusal();
  await click('night-2-replay-review');
  await wait('replay', true);
  await wait('replayLayout', 1280, 720, true);
  await viewport(420, 380);
  await wait('replayLayout', 420, 380, true);
  await evaluate('replayScroll', true);
  await replayKey('keyDown', 'ArrowDown', 40);
  await replayKey('keyUp', 'ArrowDown', 40);
  await wait('replayScroll');
  await replayKey('keyDown', 'Tab', 9);
  await replayKey('keyUp', 'Tab', 9);
  await viewport(1280, 720);
  await wait('replayLayout', 1280, 720, true);
  await wait('replay', true);
  if (await evaluate('savedBytes') !== firstSave) throw Error('The replay wrote before confirmation.');
  await context.screenshot('night-2-replay-confirmation');
  await replayKey('keyDown', 'Tab', 9);
  await replayKey('keyUp', 'Tab', 9);
  await replayKey('keyDown', 'Space', 32);
  await replayKey('keyUp', 'Space', 32);
  await wait('ledgerResult', 3);
  if (await evaluate('savedBytes') === firstSave) throw Error('The replacement was not saved.');

  await reachGate();
  await gateOptions();
  await evaluate('choose', 'come inside and share our fire');
  await advance('inside', 5);
  await advance('lamp', 1);
  await wait('step', 'light-pump');
  await evaluate('at', sites.hearthFront);
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.job.stepState.brandSeconds > 0', 'the brand', 12000);
  await wait('pumpDirection');
  await evaluate('at', {x: sites.pump.position.x + 1.6, y: sites.pump.position.y, z: sites.pump.position.z});
  await wait('canvasPressPoint');
  const pumpPoint = await evaluate('canvasPressPoint');
  await captureMouse(pumpPoint);
  await leftMouse('mousePressed', pumpPoint);
  await evaluate('peacefulPress');
  await leftMouse('mouseReleased', pumpPoint);
  await wait('step', 'back-to-hearth');
  await context.screenshot('night-2-pump-lamp');
  await evaluate('at', sites.hearthApproach);
  await wait('step', 'at-hearth', 'lines');
  await context.screenshot('night-2-back-at-the-hearth');

  await reachGate({washFight: true});
  await gateOptions();
  await evaluate('choose', "I can't.");
  await advance('refuse', 4);
  await wait('step', 'refuse', 'options');
  await evaluate('choose', 'Go to the Dead Mall.');
  await advance('tell-mall', 1);
  await wait('step', 'tower', 'lines');
  await wait('towerLights');
  await context.screenshot('night-2-tower');
  await advance('tower', 1);
  await advanceNight2Dialogue(context, 'tower', 'thoughts', 1);
  await wait('step', 'tower', 'options');
  await evaluate('towerOptions', true);
  await evaluate('choose', 'Drive out and run the riders off');
  await wait('step', 'wash-get-car');
  await evaluate('at', sites.car);
  for (const type of ['keyDown', 'keyUp']) {
    await context.command('Input.dispatchKeyEvent', {type, key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70});
    if (type === 'keyDown') await context.evaluate('window.__qaApp.advance(.75)');
  }
  await wait('step', 'wash-drive');
  await evaluate('carAt', sites.washApproach.position);
  await wait('step', 'wash-fight');
  await wait('washBattle');
  await wait('washLoanStowed');
  await context.screenshot('night-2-wash-fight');
}
