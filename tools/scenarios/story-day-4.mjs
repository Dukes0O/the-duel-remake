import {advanceNight2Dialogue, pageSource as story} from './story-night-2.mjs';

const runInPage = (callback, ...args) => '(' + callback.toString() + ')(...' + JSON.stringify(args) + ')';
const stage = (id, phase) => story('step', id, phase);
const flags = 'hidden-road,story-choices,story-day-3,story-day-4';

function prepare(name) {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  if (!app.addPlayer(name).ok) throw Error('Could not create the temporary player.');
  app.cpuDifficulty = 'medium';
  const ledger = {version: 1, seed: 37, night: 4, stocks: {embers: 12, gas: 0}, words: {walkers: 'Friendly'},
    feud: 'Watching', roadWord: 3, marks: ['paid-ash-toll'], made: [], obligations: [], encounters: {},
    extraHeatFrom: null, history: []};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}, story: {version: 1, ledger}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('Cannot open the temporary yard.');
  document.querySelector('.qa-temporary-saves')?.removeAttribute('open');
}

function place(where) {
  const {duel} = window.__qaApp, world = duel.state.arena.worldJob;
  const step = world.job.steps[world.job.stepIndex];
  const item = where === 'lamp' ? step.places.find(lamp => lamp.id === 'mast') : step[where];
  const at = item?.position;
  if (!at) throw Error('Missing Day 4 place ' + where);
  const close = duel.course.nearest(at.x, at.z), y = duel.course.groundAt(close.s, close.lateral).y;
  if (duel.state.onFoot) {
    const fighter = duel.state.fighter;
    const dx = where === 'lamp' ? -1.2 : 0, dz = where === 'hearth' ? 2.1 : 0;
    const stood = duel.course.nearest(at.x + dx, at.z + dz);
    Object.assign(fighter, {x: at.x + dx, y, groundY: y, z: at.z + dz, s: stood.s, lateral: stood.lateral, speed: 0});
    return;
  }
  Object.assign(duel.state, {s: close.s, lateral: close.lateral, prevS: close.s, prevLateral: close.lateral,
    speedMph: 0, headingError: -duel.course.at(close.s).heading, _jumpY: y, groundHeight: y, airborne: false, airHeight: 0});
}

function jobField(kind, detail) {
  const state = window.__qaApp.duel.state;
  const world = state.arena?.worldJob;
  const job = world?.job;
  const step = job?.steps?.[job.stepIndex];
  switch (kind) {
    case 'family': {
      const scene = window.__render.scene;
      const cast = scene.getObjectByName('Wasteland story people');
      const bodies = cast?.children.filter(object => object.visible).map(object => object.name) ?? [];
      return ['odessa', 'miss-quill', 'bo', 'day-4-family-4'].every(id => world.storyPeople.some(person => person.id === id)) &&
        ['story-person-miss-quill', 'story-person-bo'].every(name => bodies.includes(name)) &&
        // Odessa once, and each of the four families as itself, no longer in a borrowed figure.
        bodies.filter(name => name === 'story-person-odessa').length === 1 &&
        [1, 2, 3, 4].every(n => bodies.includes('story-person-day-4-family-' + n)) &&
        scene.getObjectByName("Dot's bakery van")?.visible === true &&
        scene.getObjectByName('Bedding by the families')?.visible === true;
    }
    case 'load': return world.vehicle?.id === 'flatbed' && job.stepState.loaded === 4 &&
      !!window.__render.scene.getObjectByName('work-vehicle:flatbed');
    case 'crane': return step?.id === 'raise-tower' && job.stepState.lift >= detail &&
      window.__render.scene.getObjectByName('Watchtower on the forge crane')?.visible === true;
    case 'sat': return world.storyPeople.find(row => row.id === 'auntie-solder')?.action === 'sit';
    case 'lamp': return job.stepState.lamps?.mast === detail;
    case 'raid': return job.stepState.phase === detail;
    case 'ship': return step?.id === 'ships-drive' && step.pot.lumps === 2 && state.speedMph > 4 &&
      window.__render.scene.getObjectByName("Cinder's ember pot")?.visible === true;
    default: throw Error('Unknown Day 4 proof field');
  }
}

function workFrame() {
  const state = window.__qaApp.duel.state;
  const {job, storyPeople} = state.arena.worldJob;
  const {scene, camera} = window.__render;
  const step = job.steps[job.stepIndex];
  const visible = selector => [...document.querySelectorAll(selector)].some(node => node.getClientRects().length > 0);
  const gear = scene.getObjectByName('First-person hands and gear');
  const fromCrane = step.sceneCamera && camera.position.distanceTo(step.sceneCamera.position) < .05;
  return {
    step: step.id,
    fighting: visible('.combat-slot-bar, .combat-player-armor, .boost-readout, .weapon-hud'),
    mirror: document.querySelector('#view3d')?.dataset.rearView,
    towerCues: window.__day4TowerCueCount,
    footPrompts: visible('.combat-foot-action, .combat-foot-car, .combat-foot-reticle'),
    // DAY-4-PILE-AND-PROMPTS: the three on-foot prompts are put away (hidden), not only unseen under the hidden hud.
    promptsAway: ['.combat-foot-action', '.combat-foot-car', '.combat-foot-reticle'].every(selector => document.querySelector(selector)?.hidden === true),
    heldGear: gear?.visible === true,
    onFoot: state.onFoot,
    raised: fromCrane && job.stepState.lift === 1 && job.stepState.hold >= 2 &&
      scene.getObjectByName('Watchtower on the forge crane')?.visible === true,
    cheering: ['cinder', 'odessa', 'moss'].every(id =>
      storyPeople.some(person => person.id === id && person.action === 'wave') &&
      scene.getObjectByName('story-person-' + id)?.visible),
    coldCount: document.querySelector('.world-hud-line')?.textContent.includes('Embers baked: 0 of 0'),
  };
}

const advance = (context, seconds) => context.evaluate('window.__qaApp.advance(' + seconds + ')');

async function key(context, type, code) {
  const key = code === 'ArrowRight' ? 'ArrowRight' : code.at(-1).toLowerCase();
  const windowsVirtualKeyCode = code === 'ArrowRight' ? 39 : code.charCodeAt(code.length - 1);
  await context.command('Input.dispatchKeyEvent', {type, key, code, windowsVirtualKeyCode});
}

// A key press reaches the page as an input event, which a busy page can handle after a later page call. So the hold waits
// until the page has seen the key go down before the test's steps run, and seen it come up before the next step.
// Without the first wait a slow page ran the whole hold before it saw the press, and the press was lost.
//
// While a conversation window is still on the screen it takes every key (talk-view.js stops the key before the game sees it),
// and the window closes on a later drawn frame than the story step that ends it. So the hold also waits until no
// conversation window is open before the key goes down; the game state alone does not say the window is gone.
async function hold(context, code, duration) {
  const held = 'window.__qaApp.keys[' + JSON.stringify(code) + ']';
  await context.waitFor('!document.querySelector(".story-talk:not([hidden])")', 'the conversation window closed before ' + code, 90000);
  await key(context, 'keyDown', code);
  await context.waitFor(held + ' === true', code + ' seen held by the page', 90000);
  await advance(context, duration);
  await key(context, 'keyUp', code);
  await context.waitFor('!' + held, code + ' seen released by the page', 90000);
  await advance(context, .08);
}

async function readScene(context, id) {
  await context.waitFor(stage(id), id + ' scene', 90000);
  let previous = null;
  for (let index = 0; index < 18; index++) {
    if (!await context.evaluate(stage(id))) return;
    const phase = await context.evaluate(runInPage(() => window.__qaApp.duel.state.arena.worldJob.job.stepState.screen?.phase));
    if (phase === 'options') return;
    if (!['lines', 'thoughts'].includes(phase)) {
      await advance(context, .09);
      continue;
    }
    await context.waitFor(story('renderedTurn', id, phase, previous), id + ' dialogue rendered', 90000);
    previous = await context.evaluate(story('renderedTurn', id, phase, previous, true));
    await advance(context, .09);
  }
  throw Error(id + ' did not finish its lines.');
}

async function choose(context, id, label) {
  await readScene(context, id);
  await context.waitFor(stage(id, 'options'), id + ' choices', 90000);
  await context.evaluate(story('choose', label));
  await advance(context, .09);
}

async function start(context, name) {
  await context.navigate('/tools/menu-check.html?flags=' + flags + '&harness=story-day-4');
  await context.waitFor(story('ready'), 'memory-only Day 4 controls', 90000);
  await context.evaluate(runInPage(prepare, name));
  await context.waitFor(story('control', 'story-day-4'), 'Day 4 in the yard', 90000);
  await context.evaluate(story('control', 'story-day-4', true));
  await context.waitFor(stage('gate', 'lines'), 'the first-light queue', 90000);
}

async function commonAsks(context, pictures = false) {
  await readScene(context, 'gate');
  if (pictures) {
    await readScene(context, 'dot');
    await context.waitFor(stage('dot', 'options'), 'Dot’s choices', 90000);
    await context.waitFor(runInPage(() => {
      const van = window.__render.scene.getObjectByName("Dot's bakery van");
      return van?.visible && !!van.getObjectByName('Dot_bakery_van');
    }), 'Dot’s carved van at the serving hatch', 90000);
    await context.screenshot('day-4-dot-options');
  }
  await choose(context, 'dot', "I can't spare any embers this week, Dot.");
  await context.waitFor(stage('school', 'lines'), 'Miss Quill and Bo', 90000);
  if (pictures) {
    await advanceNight2Dialogue(context, 'school', 'lines', 2);
    await context.waitFor(story('renderedTurn', 'school', 'lines'), 'Bo’s line rendered', 90000);
    await context.screenshot('day-4-miss-quill-and-bo');
  }
  await choose(context, 'school', "I can give you one. It's all I can spare.");
  await choose(context, 'odessa', 'Bess will have to stay as she is.');
}

async function checkForgeWork(context, failures) {
  const photograph = async name => {
    await context.evaluate(runInPage(() => {
      const app = window.__qaApp;
      app.onFrame?.(app.duel.state, 0);
      window.__render.renderFrame();
    }));
    const view = await context.evaluate(runInPage(workFrame));
    await context.screenshot(name);
    return view;
  };
  // Keep real keyboard input, but let only the test's advances move through the short hold.
  await context.evaluate(runInPage(() => {
    window.__qaApp.stop();
    window.__day4TowerCueCount = 0;
    window.__stopDay4TowerCueCount = window.__qaApp.duel.onChange((state, event) => {
      if (event.arenaTell?.cue === 'story.tower.raised') window.__day4TowerCueCount++;
    });
  }));
  try {
    const crane = await photograph('day-4-crane-controls');
    if (crane.fighting || crane.mirror !== 'off')
      failures.push('the stationary crane shows driving combat controls or the rear view');
    if (crane.footPrompts || !crane.promptsAway)
      failures.push('the crane frame leaves the on-foot combat prompts in the layout: ' + JSON.stringify(crane));

    await hold(context, 'KeyF', .12);
    await hold(context, 'ArrowRight', 3.7);
    await hold(context, 'KeyW', 4.3);
    await context.waitFor(runInPage(jobField, 'crane', .94), 'the frame upright on the crane', 90000);
    await photograph('day-4-frame-on-the-crane');
    await advance(context, 2.08);
    const tower = await photograph('day-4-standing-tower');
    if (!tower.raised || !tower.cheering || tower.towerCues !== 1)
      failures.push('the crane camera, watching townsfolk and one sound cue must hold on the standing tower: ' + JSON.stringify(tower));

    await context.evaluate(runInPage(() => {
      const app = window.__qaApp, {worldJob} = app.duel.state.arena;
      const atCrane = () => worldJob.job.steps[worldJob.job.stepIndex].id === 'raise-tower';
      for (let frame = 0; frame < 100 && atCrane(); frame++) app.advance(1 / 60);
    }));
    await context.waitFor(stage('kiln-count'), 'the first kiln frame', 90000);
    const kiln = await photograph('day-4-kiln-first-frame');
    if (!kiln.onFoot || kiln.heldGear || kiln.footPrompts || !kiln.promptsAway)
      failures.push('the first kiln frame shows held gear or on-foot combat prompts');
    if (kiln.coldCount) failures.push('the cold kiln shows a zero-of-zero counter');
  } finally {
    await context.evaluate(runInPage(() => {
      window.__stopDay4TowerCueCount();
      window.__qaApp.start();
    }));
  }
}

export {start as startDay4};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const failures = [];
  await start(context, 'Day 4 tower');
  await context.waitFor(runInPage(jobField, 'family'), 'the first-light queue, bedding and van', 90000);
  await context.screenshot('day-4-the-queue');
  await commonAsks(context, true);
  await choose(context, 'woodpile', 'Set the wood aside for a tower.');
  await choose(context, 'outing', 'Haul girders for a tower.');
  await choose(context, 'tower-site', 'The open west fence');
  await choose(context, 'tower-keeper', "Ask one of Rell's people.");
  await context.waitFor(stage('haul-girders'), 'the working flatbed', 90000);
  // Set the car beside the pile. The real loading, weight, return and crane rules still run.
  await context.evaluate(runInPage(place, 'pile'));
  await advance(context, 12.4);
  await context.waitFor(runInPage(jobField, 'load'), 'four girders visible on the working flatbed', 90000);
  await context.screenshot('day-4-flatbed-girders');
  await hold(context, 'KeyW', .5);
  await context.evaluate(runInPage(place, 'drop'));
  await advance(context, .1);
  await context.waitFor(stage('raise-tower'), 'the manual forge crane', 90000);
  await checkForgeWork(context, failures);
  await advance(context, 4);
  await context.waitFor(stage('kiln', 'lines'), 'the kiln’s count', 90000);
  await readScene(context, 'kiln');
  await context.waitFor(runInPage(jobField, 'sat'), 'Auntie Solder sitting at the hearth', 90000);
  await context.screenshot('day-4-auntie-at-the-hearth');
  await choose(context, 'rule', 'Fire for work: a day on the fence earns a night by the hearth.');
  await readScene(context, 'rule-reply');
  await readScene(context, 'raid-intro');
  await context.waitFor(stage('town-raid'), 'the real town raid', 90000);
  await context.evaluate(runInPage(place, 'lamp'));
  await hold(context, 'KeyF', .12);
  await context.waitFor(runInPage(jobField, 'lamp', true), 'the mast lamp chosen and lit', 90000);
  await context.screenshot('day-4-lamp-chosen');
  await context.evaluate(runInPage(place, 'hearth'));
  await hold(context, 'KeyF', .12);
  await context.waitFor(runInPage(jobField, 'raid', 'offer'), 'Clinker’s earlier toll remembered', 90000);
  await hold(context, 'KeyF', .12);
  await advance(context, 24);
  await context.waitFor("window.__qaApp.profile.story.ledger.night === 5 && window.__qaApp.profile.story.ledger.made.includes('tower-west-fence')",
    'one saved night and the stood tower', 90000);

  await start(context, 'Day 4 ships');
  await commonAsks(context);
  await choose(context, 'woodpile', 'Keep the wood for the kiln.');
  await choose(context, 'outing', 'Take the embers to the ships.');
  await context.waitFor(stage('ships-drive'), 'the ships’ road with the hot pot', 90000);
  await hold(context, 'KeyW', 1.1);
  await context.waitFor(runInPage(jobField, 'ship'), 'car underway with two embers', 90000);
  await context.screenshot('day-4-ships-road');
  if (failures.length) throw Error(failures.join(' | '));
}
