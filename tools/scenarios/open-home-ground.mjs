// HOME-GROUND-1 and HOME-GROUND-2: the player's own ground, by real key presses (docs/board/cards/HOME-GROUND-1.md and
// HOME-GROUND-2.md). He talks to Auntie Solder, walks out of Tin Town's gate, sprints and bursts, hangs the gate with a
// wrench and names the ground, fences the whole edge with a hammer, is refused across the lane, walks into his fence,
// picks a panel up and sets it elsewhere, marks a piece from above and builds it on the ground. Then Moss brings two hens
// in a crate, he names them, makes a nest box and sees the first egg laid; he leaves, the laptop's clock is put two days
// on, and on his next outing the board at the gate says what was laid and he gathers the eggs. Memory-only storage.
//
// Keys go to the page as the browser's own key events. Between them the page's simulation is stepped with
// window.__qaApp.advance, and the walker is turned to face where he is going (the mouse's job in play).
import {HOME_CORNER, HOME_STEP, HOME_WORDS, HOME_LOAD_STACK} from '../../src/world/open/content/home-ground.js';
import {boxInLand, buildInLand, crateSpot, newsBoardSpot} from '../../src/world/open/home-rule.js';

const FLAGS = 'hidden-road,story-choices,crew-gear,warlord-cards,home-ground';
const KEYS = {KeyW: ['w', 87], KeyB: ['b', 66], KeyR: ['r', 82], KeyG: ['g', 71], KeyV: ['v', 86], KeyX: ['x', 88],
  KeyF: ['f', 70], KeyD: ['d', 68], KeyS: ['s', 83], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
  ShiftLeft: ['Shift', 16], Space: [' ', 32], Digit1: ['1', 49], Enter: ['Enter', 13]};
const DAY = 24 * 60 * 60;
const point = (a, b) => ({x: HOME_CORNER.x + a * HOME_STEP, z: HOME_CORNER.z + b * HOME_STEP});

export const pageFunctions = {
  prepare: () => {
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
      throw Error('Memory-only storage is required.');
    const button = [...document.querySelectorAll('details button')]
      .find(el => el.textContent === 'Create temporary player ready for Night 2' && !el.hidden && !el.disabled);
    if (!button) return false;
    button.click();
    return true;
  },
  control: (action, click = false) => {
    const button = document.querySelector('[data-action="' + action + '"]');
    if (!button || button.hidden || button.disabled || !button.getClientRects().length) return false;
    if (click) button.click();
    return true;
  },
  ready: () => {
    const state = window.__qaApp?.duel.state, job = state?.arena?.worldJob;
    return state?.status === 'racing' && state.onFoot && job?.job.steps[job.job.stepIndex]?.kind === 'roam' &&
      job.open?.parts.home?.on === true && !!job.storyPeople?.some(person => person.id === 'auntie-solder');
  },
  advance: seconds => {
    for (let t = 0; t < seconds - 1e-9; t += .05) window.__qaApp.advance(.05);
    return true;
  },
  // Walk (W is held by the caller) toward a point, turning to face it as he goes; a person's id follows that person.
  walkTo: (target, within, limitSeconds = 40) => {
    const app = window.__qaApp, {fighter, arena} = app.duel.state;
    const where = () => typeof target === 'string'
      ? arena.worldJob.storyPeople.find(person => person.id === target).position : target;
    for (let t = 0; t < limitSeconds; t += .05) {
      const to = where(), distance = Math.hypot(to.x - fighter.x, to.z - fighter.z);
      if (distance <= within) return distance;
      fighter.yaw = Math.atan2(to.x - fighter.x, to.z - fighter.z);
      app.advance(Math.min(.05, Math.max(.01, (distance - within) / 9)));
    }
    const to = where();
    return Math.hypot(to.x - fighter.x, to.z - fighter.z);
  },
  camera: mode => { window.__qaApp.setFootCamera(mode); return window.__qaApp.footCameraMode; },
  driving: target => {
    const {duel} = window.__qaApp, state = duel.state, at = duel.course.worldAt(state.s, state.lateral);
    const error = Math.atan2(target.x - at.x, target.z - at.z) - duel.course.at(state.s).heading - state.headingError;
    return {onFoot: state.onFoot, vehicle: state.arena?.worldJob?.vehicle?.id, speed: Math.abs(state.speedMph),
      distance: Math.hypot(target.x - at.x, target.z - at.z), error: Math.atan2(Math.sin(error), Math.cos(error))};
  },
  // A point beside the outing's truck, `metres` out from its middle on its right-hand side (the truck's body is solid on foot).
  besideTruck: metres => {
    const {duel} = window.__qaApp, state = duel.state, at = duel.course.worldAt(state.s, state.lateral);
    const heading = duel.course.at(state.s).heading + state.headingError;
    return {x: at.x + Math.cos(heading) * metres, z: at.z - Math.sin(heading) * metres};
  },
  whereIs: () => {
    const {duel} = window.__qaApp, state = duel.state, at = duel.course.worldAt(state.s, state.lateral);
    return {truck: {x: at.x, z: at.z, heading: duel.course.at(state.s).heading + state.headingError}, onFoot: state.onFoot,
      walker: state.fighter && {x: state.fighter.x, z: state.fighter.z}};
  },
  face: yaw => { window.__qaApp.duel.state.fighter.yaw = yaw; window.__qaApp.advance(.05); return true; },
  // He tips his head up or down (the mouse's job in play); negative looks down.
  look: pitch => { window.__qaApp.duel.state.fighter.pitch = pitch; window.__qaApp.advance(.02); return true; },
  hen: index => {
    const hen = window.__qaApp.duel.state.arena.worldJob.open.parts.home.flock[index];
    return hen ? {x: hen.x, z: hen.z, mode: hen.mode} : null;
  },
  // The conversation's window and the HUD are drawn on the page's own frames, so after the rules move the page waits for two frames
  // before it is read or pressed (a loaded laptop showed the old line for seconds).
  framesDrawn: () => {
    const frames = window.__qaFrames ??= (() => { const count = {drawn: 0, seen: 0}; const tick = () => { count.drawn++; requestAnimationFrame(tick); };
      requestAnimationFrame(tick); return count; })();
    if (frames.drawn < frames.seen + 2) return false;
    frames.seen = frames.drawn;
    return true;
  },
  talk: () => {
    const talk = document.querySelector('.story-talk:not([hidden])');
    return talk ? {phase: talk.dataset.phase, words: talk.textContent} : null;
  },
  eggMenuReady: () => {
    const row = document.querySelector('.story-talk:not([hidden]) [data-amount-id="eggs"]');
    return !!row?.querySelector('[data-amount-control="more"]:not([aria-disabled="true"])');
  },
  gatherEggs: count => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp, world = app.duel.state.arena.worldJob;
    const talk = document.querySelector('.story-talk:not([hidden])');
    const row = talk.querySelector('[data-amount-id="eggs"]');
    const adjust = row.querySelector('[data-amount-control="more"]');
    const confirm = row.querySelector('[data-amount-control="confirm"]');
    adjust.focus();
    for (let n = 0; n < count; n++) {
      const page = world.job.stepState.screen;
      // Each adjustment goes through the production rule. A render frame updates the button after the loop.
      if (!app.duel.talkInput({type: 'adjustAmount', id: 'eggs', by: 1}, page)) throw Error('Egg amount input was rejected');
      app.advance(.05);
    }
    const page = world.job.stepState.screen;
    if (page.amounts.find(row => row.id === 'eggs').amount !== count) throw Error('The nest amount did not reach the expected count');
    confirm.focus();
    if (!app.duel.talkInput({type: 'confirmAmount', id: 'eggs'}, page)) throw Error('Egg confirmation was rejected');
    app.advance(.05);
    if (world.job.stepState.screen?.phase !== 'amounts') throw Error('Gathering closed the nest menu');
    const leave = world.job.stepState.screen.options.findIndex(row => row.words === 'Leave the nests.');
    app.duel.talkInput({type: 'select', index: leave}, world.job.stepState.screen);
    app.advance(.1);
  },
  home: () => {
    const app = window.__qaApp, state = app.duel.state, job = state.arena?.worldJob, part = job?.open?.parts.home;
    const record = job?.open?.world.open.home ?? null;
    const visible = selector => { const el = document.querySelector(selector); return !!el && !el.hidden && !!el.getClientRects().length; };
    const panels = window.__render?.scene.getObjectByName('home-panels');
    const hens = window.__render?.scene.getObjectByName('home-hens');
    return {record, kind: part?.kind, outline: part?.outline ? {mode: part.outline.mode, reason: part.outline.reason,
      piece: part.outline.piece, marked: part.outline.marked, progress: part.outline.progress} : null, above: part?.above, naming: part?.naming,
      namingHen: part?.namingHen, tool: part?.tool ?? null, strike: part?.strike ?? null, lowered: state.footWeapons?.lowered === true,
      flock: part?.flock?.length ?? 0, board: visible('.world-hud-board') ? document.querySelector('.world-hud-board').textContent : '',
      drawnHens: hens?.visible ? hens.children.filter(child => child.visible).length : 0,
      aimWords: visible('.combat-foot-action') ? document.querySelector('.combat-foot-action').textContent : '',
      burst: part?.burst, prompt: visible('.world-hud-home') ? document.querySelector('.world-hud-home').textContent : '',
      burstBar: visible('.world-hud-burst'), nameBox: visible('.world-hud-name'),
      drawnPanels: panels?.visible !== false && panels?.parent?.visible ? panels.count : null,
      fighter: state.fighter && {x: state.fighter.x, z: state.fighter.z, speed: state.fighter.speed},
      camera: window.__render?.camera ? {y: window.__render.camera.position.y} : null};
  },
  roaming: () => {
    const job = window.__qaApp.duel.state.arena.worldJob.job;
    return job.steps[job.stepIndex]?.kind === 'roam' && document.querySelector('.story-talk')?.hidden;
  },
  pause: () => { window.__qaApp.togglePause(); return window.__qaApp.duel.state.paused; },
  yardHome: () => window.__qaApp.isYardHomeActive(),
  // The HUD is drawn on the page's own frames, after the simulation has moved.
  hudShows: (selector, shown) => {
    const el = document.querySelector(selector);
    return (!!el && !el.hidden && !!el.getClientRects().length) === shown;
  },
  // The camera rises over real frames, as the player sees it.
  cameraHeight: (above, metres) => {
    const y = window.__render?.camera?.position.y;
    return Number.isFinite(y) && (above ? y > metres : y < metres);
  },
  // The HUD's sentence, once the page has drawn the frame after the simulation moved.
  promptStarts: text => {
    const el = document.querySelector('.world-hud-home');
    return !!el && !el.hidden && el.textContent.startsWith(text);
  },
  marker: () => window.__qaApp.duel.state.arena.worldJob.marker ?? null,
  savedHome: () => {
    const app = window.__qaApp, profile = app.profile;
    return profile?.story?.open?.home ?? null;
  },
  // HOME-GROUND-2: the laptop's clock, put on by a number of seconds for every reading the page makes from now on.
  clockOn: seconds => {
    const real = Date.now;
    Date.now = () => real() + seconds * 1000;
    return Date.now() - real();
  },
  talkShows: text => {
    const talk = document.querySelector('.story-talk:not([hidden])');
    return !!talk && talk.textContent.includes(text);
  },
  nameBoxHas: text => {
    const box = document.querySelector('.world-hud-name');
    return !!box && !box.hidden && box.querySelector('input')?.value === text;
  },
  hensDrawn: count => {
    const hens = window.__render?.scene.getObjectByName('home-hens');
    return !!hens?.visible && hens.children.filter(child => child.visible).length === count;
  },
  boardShows: text => {
    const el = document.querySelector('.world-hud-board');
    return !!el && !el.hidden && el.textContent.includes(text);
  },
};

export const pageSource = (name, ...args) =>
  '(' + pageFunctions[name].toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')';

export async function run(context) {
  const source = (name, ...args) => {
    const code = pageSource(name, ...args);
    new Function('return ' + code);
    return code;
  };
  const evaluate = (name, ...args) => context.evaluate(source(name, ...args));
  const wait = async (name, ...args) => {
    try { return await context.waitFor(source(name, ...args), name, 90000); }
    catch (error) {
      // A timed-out wait names what the page showed instead, so the next reader sees which sentence or state was in the way.
      if (name !== 'promptStarts') throw error;
      const shown = await evaluate('home');
      throw Error(error.message + ' Wanted ' + JSON.stringify(args[0]) + '; the page showed ' + JSON.stringify(shown.prompt) +
        ' (outline ' + JSON.stringify(shown.outline) + ', fighter ' + JSON.stringify(shown.fighter) + ').');
    }
  };
  const key = (type, code) => context.command('Input.dispatchKeyEvent', {type, code, key: KEYS[code][0],
    windowsVirtualKeyCode: KEYS[code][1], ...(type === 'keyDown' && KEYS[code][0].length === 1 ? {text: KEYS[code][0]} : {}),
    ...(type === 'keyDown' && code === 'Enter' ? {text: String.fromCharCode(13)} : {})});
  const tap = async code => { await key('keyDown', code); await evaluate('advance', .1); await key('keyUp', code); await evaluate('advance', .05); };
  const hold = async (code, seconds) => { await key('keyDown', code); await evaluate('advance', seconds); await key('keyUp', code); await evaluate('advance', .05); };
  const walk = async (to, within = .25, sprint = false) => {
    await key('keyDown', 'KeyW'); if (sprint) await key('keyDown', 'ShiftLeft');
    try { return await evaluate('walkTo', to, within); }
    finally { if (sprint) await key('keyUp', 'ShiftLeft'); await key('keyUp', 'KeyW'); await evaluate('advance', .1); }
  };
  const home = () => evaluate('home');
  const click = async action => {
    await wait('control', action);
    if (!await evaluate('control', action, true)) throw Error('Cannot open ' + action);
  };
  const fail = (text, value) => { throw Error(text + (value === undefined ? '' : ' ' + JSON.stringify(value))); };
  const report = {};

  await context.navigate('/tools/menu-check.html?flags=' + FLAGS + '&harness=story-night-2');
  await wait('prepare');
  await click('wasteland-visit');
  await click('yard-cards');
  await click('story-open-roam');
  await wait('ready');
  let now = await home();
  if (now.record) fail('A new player already has a ground.');

  // ---- Auntie Solder's talk. ------------------------------------------------------------------------------------
  if (await walk('auntie-solder', 1.6) > 2.4) fail('He could not walk to Auntie Solder.');
  await key('keyDown', 'KeyF');
  await evaluate('advance', .2);
  await key('keyUp', 'KeyF');
  await wait('framesDrawn');
  const opening = await evaluate('talk');
  if (!opening?.words.includes('bare patch of ground')) fail('F beside Auntie Solder did not open her talk about the ground.', opening);
  for (let n = 0; n < 8 && (await evaluate('talk'))?.phase !== 'options'; n++) { await tap('Space'); await evaluate('advance', .3); await wait('framesDrawn'); }
  if ((await evaluate('talk'))?.phase !== 'options') fail('The talk did not reach its answer.');
  await tap('Digit1');
  await evaluate('advance', .3);
  await wait('roaming');
  now = await home();
  if (!now.record || now.record.pieces.length) fail('Her talk did not give him a bare ground.', now.record);
  await wait('hudShows', '.story-talk', false);
  if (!await evaluate('marker')) fail('His ground was not marked for him to find.');
  report.name = now.record.name;

  // ---- Out of Tin Town's gate: sprint, then the burst. ----------------------------------------------------------
  if (await walk({x: 5975, z: 48}, 1.5, true) > 2) fail('He could not reach the inside of Tin Town\'s gate.');
  if (await walk({x: 5975, z: 80}, 1.5, true) > 2) fail('He could not walk out through the gate.');
  await evaluate('face', Math.atan2(5945 - 5975, 96 - 80));
  await key('keyDown', 'KeyW');
  await key('keyDown', 'KeyX');
  await evaluate('advance', 1);
  now = await home();
  await wait('hudShows', '.world-hud-burst', true);
  now = await home();
  if (!now.burst?.active || !(now.fighter.speed > 12)) fail('X did not give the burst.', now);
  report.burstSpeed = Math.round(now.fighter.speed * 10) / 10;
  await evaluate('advance', 2.2);
  now = await home();
  await key('keyUp', 'KeyX');
  await key('keyUp', 'KeyW');
  if (now.burst?.active || !now.burst?.spent || !(now.fighter.speed < 8)) fail('The burst did not empty in three seconds.', now);
  await evaluate('advance', 6.2);
  await wait('hudShows', '.world-hud-burst', false);
  const first = point(10, .8);
  if (await walk(first, .2) > .4) fail('He could not walk onto his ground.');
  if (await evaluate('marker')) fail('The marker stayed after he reached his ground.');
  await evaluate('face', Math.PI);
  // HOME-GROUND-2 (the drive of step 1, item 4): on his ground no outline stands in front of him until he asks for one.
  await wait('promptStarts', HOME_WORDS.startBuild);
  if ((await home()).outline) fail('An outline stood in front of him before he pressed a build key.');
  if (!(await home()).lowered) fail('The launcher was not lowered on his ground.');

  // ---- The gate, and its name. ----------------------------------------------------------------------------------
  await tap('KeyG');
  now = await home();
  if (now.outline?.piece?.kind !== 'gate') fail('G did not put the gate in his hands.', now.outline);
  if (now.tool !== 'wrench') fail('He did not hold a wrench for the gate.', now.tool);
  await key('keyDown', 'KeyB');
  await evaluate('advance', 2);
  now = await home();
  if (now.tool !== 'wrench' || !(now.outline?.progress > .4)) fail('Hanging the gate showed no wrench or no progress.', now);
  await evaluate('advance', 2.2);
  await key('keyUp', 'KeyB');
  await evaluate('advance', .05);
  now = await home();
  if (JSON.stringify(now.record.pieces) !== JSON.stringify([{kind: 'gate', i: 8, j: 0, axis: 'x'}])) fail('Holding B did not hang the gate.', now.record);
  if (!now.naming) fail('Hanging the gate did not ask for a name.');
  await wait('hudShows', '.world-hud-name', true);
  await context.command('Input.insertText', {text: 'G-Town'});
  await key('keyDown', 'Enter'); await key('keyUp', 'Enter');
  await evaluate('advance', .2);
  await wait('hudShows', '.world-hud-name', false);
  now = await home();
  if (now.record.name !== 'G-Town') fail('The name he typed was not kept.', now.record.name);

  // ---- The lane: a panel across it is refused, with a sentence. --------------------------------------------------
  if (await walk(point(10.5, 5.8), .2) > .4) fail('He could not walk into the lane.');
  await evaluate('face', Math.PI);
  // HOME-GROUND-FIX-B: a refusal sentence shows only while B is held on the refused place, so B stays down through the reading.
  await key('keyDown', 'KeyB');
  await evaluate('advance', .1);
  await wait('framesDrawn');
  if ((await home()).outline?.mode !== 'refused') fail('A panel across the lane was not refused.', (await home()).outline);
  await wait('promptStarts', HOME_WORDS.lane);
  await evaluate('advance', 3.3);
  await key('keyUp', 'KeyB');
  await evaluate('advance', .05);
  if ((await home()).record.pieces.length !== 1) fail('Holding B across the lane built something.');

  // ---- The whole edge, a panel at a time. ------------------------------------------------------------------------
  const ring = [
    ...[...Array(8).keys()].map(i => ({stand: point(i + .5, .8), yaw: Math.PI, piece: {kind: 'panel', i, j: 0, axis: 'x'}})),
    ...[...Array(8).keys()].map(n => n + 12).map(i => ({stand: point(i + .5, .8), yaw: Math.PI, piece: {kind: 'panel', i, j: 0, axis: 'x'}})),
    ...[...Array(20).keys()].map(j => ({stand: point(19.2, j + .5), yaw: Math.PI / 2, piece: {kind: 'panel', i: 20, j, axis: 'z'}})),
    ...[...Array(20).keys()].reverse().map(i => ({stand: point(i + .5, 19.2), yaw: 0, piece: {kind: 'panel', i, j: 20, axis: 'x'}})),
    ...[...Array(20).keys()].reverse().map(j => ({stand: point(.8, j + .5), yaw: -Math.PI / 2, piece: {kind: 'panel', i: 0, j, axis: 'z'}})),
  ];
  for (const [index, {stand, yaw, piece}] of ring.entries()) {
    if (await walk(stand, .12) > .3) fail('He could not reach the stand for panel ' + index + '.', piece);
    await evaluate('face', yaw);
    if (!(await home()).outline) await tap('KeyR'), await tap('KeyR');
    now = await home();
    if (now.outline?.mode !== 'build' || JSON.stringify(now.outline.piece) !== JSON.stringify(piece)) fail('The outline for panel ' + index + ' was wrong.', now.outline);
    if (index === 3) {
      // The hammer in his hands and the panel rising, half way through its three seconds.
      await key('keyDown', 'KeyB');
      await evaluate('advance', 1.5);
      now = await home();
      if (now.tool !== 'hammer' || now.strike === null || !(now.outline.progress > .4)) fail('Hammering showed no hammer or no rising panel.', now);
      if (now.aimWords) fail('The car-aim words showed on his ground.', now.aimWords);
      await wait('hudShows', '.world-hud-home', true);
      await context.screenshot('home-ground-hammering');
      await evaluate('advance', 1.6);
      await key('keyUp', 'KeyB');
      await evaluate('advance', .05);
    } else await hold('KeyB', 3.1);
    if ((await home()).record.pieces.length !== index + 2) fail('Panel ' + index + ' did not go up.', piece);
  }
  now = await home();
  report.fenced = now.record.pieces.length;
  if (now.drawnPanels !== 76) fail('The fence is not drawn panel for panel.', now.drawnPanels);

  // ---- The fence is solid: walking at it stops him. --------------------------------------------------------------
  if (await walk(point(4.5, 2), .2) > .4) fail('He could not walk back to the north fence.');
  await evaluate('face', Math.PI);
  await hold('KeyW', 2);
  now = await home();
  if (!(now.fighter.z > HOME_CORNER.z + .2)) fail('He walked through his own fence.', now.fighter);

  // ---- Pick a panel up and set it elsewhere; then put it back. ---------------------------------------------------
  if (await walk(point(2.5, .8), .12) > .3) fail('He could not reach the panel to pick up.');
  await evaluate('face', Math.PI);
  await wait('promptStarts', 'Press B to pick up this tin panel.');
  await tap('KeyB');
  if ((await home()).record.pieces.length !== 76) fail('B did not pick the panel up.');
  if (await walk(point(4.5, 10.8), .12) > .3) fail('He could not carry the panel inside.');
  await evaluate('face', Math.PI);
  await hold('KeyB', 3.1);
  now = await home();
  if (!now.record.pieces.some(row => row.i === 4 && row.j === 10 && row.axis === 'x')) fail('The panel was not set down elsewhere.', now.record.pieces.at(-1));
  await tap('KeyB');
  if (await walk(point(2.5, .8), .12) > .3) fail('He could not carry the panel back.');
  await evaluate('face', Math.PI);
  await hold('KeyB', 3.1);
  if ((await home()).record.pieces.length !== 77) fail('The panel did not go back into the fence.');

  // ---- From above: look down, mark a piece, come back down and build it. -----------------------------------------
  if (await walk(point(4, 12), .2) > .4) fail('He could not walk to the middle of his ground.');
  await evaluate('face', Math.PI);
  await tap('KeyV');
  if (!(await home()).above) fail('V did not lift the view above the ground.');
  await wait('cameraHeight', true, 50);
  await context.screenshot('home-ground-from-above');
  await hold('KeyD', .2);
  await tap('KeyB');
  now = await home();
  if (now.record.marks.length !== 1 || now.record.pieces.length !== 77) fail('B from above did not mark a piece.', now.record.marks);
  const mark = now.record.marks[0];
  await tap('KeyV');
  if ((await home()).above) fail('V again did not bring the view back down.');
  await wait('cameraHeight', false, 20);
  const markStand = mark.axis === 'x' ? point(mark.i + .5, mark.j + .7) : point(mark.i + .7, mark.j + .5);
  if (await walk(markStand, .1) > .3) fail('He could not walk to his mark.');
  await evaluate('face', mark.axis === 'x' ? Math.PI : -Math.PI / 2);
  if (!(await home()).outline) await tap('KeyR'), await tap('KeyR');
  now = await home();
  if (!now.outline?.marked) fail('The outline in front of him is not his mark.', now.outline);
  await hold('KeyB', 3.1);
  now = await home();
  if (now.record.marks.length || now.record.pieces.length !== 78) fail('The marked piece was not built.', now.record);
  // Out through his own gate, which opens for him, to look back at the fence and the board.
  if (await walk(point(10, 3), .3) > .6) fail('He could not walk back to his gate.');
  if (await walk(point(10, -7), .3) > .6) fail('He could not walk out through his own gate.');
  await evaluate('face', 0);
  await evaluate('camera', 'overhead');
  await evaluate('advance', .5);
  await context.screenshot('home-ground-at-the-gate');
  await evaluate('camera', 'first-person');


  // ---- HOME-GROUND-2: the fence is closed, so Moss has brought two hens in a crate by the gate. ------------------
  const gatePiece = now.record.pieces.find(piece => piece.kind === 'gate');
  const crate = crateSpot(gatePiece);
  if (await walk({x: crate.x, z: crate.z - 1.2}, .3) > .6) fail('He could not walk to the hens\' crate.');
  await evaluate('face', 0);
  await wait('promptStarts', HOME_WORDS.crateWaiting);
  await key('keyDown', 'KeyF');
  await evaluate('advance', .2);
  await key('keyUp', 'KeyF');
  await wait('talkShows', 'two hens');
  for (let n = 0; n < 16 && (await evaluate('talk'))?.phase !== 'options'; n++) { await tap('Space'); await evaluate('advance', .3); await wait('framesDrawn'); }
  if ((await evaluate('talk'))?.phase !== 'options') fail('The talk with Moss did not reach its answer.', await evaluate('talk'));
  await tap('Digit1');
  await evaluate('advance', .3);
  await wait('roaming');
  await wait('nameBoxHas', 'Clover');
  await context.command('Input.insertText', {text: 'Pepper'});
  await key('keyDown', 'Enter'); await key('keyUp', 'Enter');
  await evaluate('advance', .3);
  await wait('nameBoxHas', 'Nutmeg');
  await key('keyDown', 'Enter'); await key('keyUp', 'Enter');
  await evaluate('advance', .3);
  await wait('hudShows', '.world-hud-name', false);
  now = await home();
  if (JSON.stringify(now.record.hens.map(hen => hen.name)) !== JSON.stringify(['Pepper', 'Nutmeg'])) fail('The hens were not named as he typed.', now.record.hens);
  report.hens = now.record.hens.map(hen => hen.name);

  // A nest box from the old crate, hammered up inside the fence, west of the lane.
  if (await walk(point(10, 3), .3) > .6) fail('He could not walk back in through his gate.');
  if (await walk(point(4.5, 6.3), .12) > .3) fail('He could not walk to where the nest box will go.');
  await evaluate('face', Math.PI);
  await wait('hensDrawn', 2);
  if ((await home()).flock !== 2) fail('The two hens are not on his ground.');
  await tap('KeyB');
  for (let n = 0; n < 3 && (await home()).kind !== 'box'; n++) await tap('KeyG');
  now = await home();
  // HOME-GROUND-3B: the box is placed about 3 m ahead of him, where he looks; he faces north (smaller j) here.
  const boxCell = now.outline?.piece?.kind === 'box' ? {i: now.outline.piece.i, j: now.outline.piece.j} : null;
  if (now.kind !== 'box' || !boxCell || boxCell.i !== 4 || !(boxCell.j < 6)) fail('G did not give him the old crate in front of him.', now);
  await hold('KeyB', 2.7);
  now = await home();
  if (JSON.stringify(now.record.boxes) !== JSON.stringify([{...boxCell, eggs: 0}])) fail('Holding B did not make the nest box.', now.record.boxes);
  // The first egg, before he leaves.
  if (await walk(point(8, 9), .3) > .6) fail('He could not step back from the box.');
  await evaluate('advance', 130);
  now = await home();
  if (!(now.record.boxes[0].eggs >= 1)) fail('No egg was laid in the first few minutes.', now.record);
  report.firstEggs = now.record.boxes[0].eggs;
  const nest = boxInLand(boxCell);
  // Pictures for the look: the box with its first egg, looked down into, and a hen close to.
  if (await walk({x: nest.x, z: nest.z + 1.4}, .15) > .4) fail('He could not walk back to look at the box.');
  await evaluate('face', Math.PI);
  await evaluate('look', -.62);
  await context.screenshot('home-hens-nest-box');
  await evaluate('look', 0);
  const hen = await evaluate('hen', 1);
  if (hen) {
    const from = {x: hen.x + 1.1, z: hen.z + 1.1};
    await walk(from, .2);
    const close = await evaluate('hen', 1);
    await evaluate('face', Math.atan2(close.x - from.x, close.z - from.z));
    await evaluate('look', -.42);
    await context.screenshot('home-hens-on-his-ground');
    await evaluate('look', 0);
  }

  // ---- He leaves; two days later on the laptop's clock, his next outing brings it all back with eggs laid. -------
  const left = (await home()).record;
  if (!await evaluate('pause')) fail('Could not pause the outing.');
  await click('arena-yard');
  await wait('yardHome');
  const saved = await evaluate('savedHome');
  // The play-time raid clock (`raids.played`) keeps counting for the few frames between his last reading and the save, so it may be
  // a tick or two ahead; every other field of the raids and of the ground is the same.
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ticked = key => key === 'raids' && saved?.raids && left?.raids && same({...saved.raids, played: 0}, {...left.raids, played: 0}) &&
    Math.abs(saved.raids.played - left.raids.played) < 1;
  const differs = Object.keys({...saved, ...left}).filter(key => key !== 'lastSeen' && !same(saved?.[key], left?.[key]) && !ticked(key));
  if (differs.length) fail('The ground was not saved as he left it.', {differs, saved: Object.fromEntries(differs.map(key => [key, saved?.[key]])),
    left: Object.fromEntries(differs.map(key => [key, left?.[key]]))});
  if (!(await evaluate('clockOn', 2 * DAY) > 2 * DAY * 1000 - 5000)) fail('The page clock could not be put on two days.');
  await click('yard-cards');
  await click('story-open-roam');
  await wait('ready');
  await evaluate('advance', .5);
  now = await home();
  if (JSON.stringify(now.record.pieces) !== JSON.stringify(left.pieces) || now.drawnPanels !== 77) fail('The next outing did not bring his ground back.', now);
  if (now.record.boxes[0].eggs !== 18) fail('Two days away did not fill the nest box.', now.record);
  report.laidAway = now.record.boxes[0].eggs - left.boxes[0].eggs;
  // The board at the gate says what happened while he was away.
  const news = newsBoardSpot(gatePiece);
  if (await walk({x: 5975, z: 48}, 1.5, true) > 2) fail('He could not reach the inside of the Tin Town gate again.');
  if (await walk({x: 5975, z: 80}, 1.5, true) > 2) fail('He could not walk out through the Tin Town gate again.');
  if (await walk({x: news.x, z: news.z - 3.5}, 1.5, true) > 2.5) fail('He could not walk back to the board at his gate.');
  await wait('boardShows', 'Your hens laid');
  now = await home();
  report.board = now.board;
  if (!/full|hold/.test(now.board)) fail('The board did not say what the boxes hold.', now.board);
  await evaluate('face', Math.atan2(news.x - (await home()).fighter.x, news.z - (await home()).fighter.z));
  await context.screenshot('home-hens-board');
  // F opens the nest menu. He confirms the selected eggs once.
  if (await walk(point(10, 3), .3) > .6) fail('He could not walk in through his gate.');
  if (await walk({x: nest.x, z: nest.z + 1.3}, .12) > .3) fail('He could not walk to the nest box.');
  await evaluate('face', Math.PI);
  await wait('promptStarts', 'Press F to gather');
  await evaluate('look', -.62);
  await context.screenshot('home-hens-full-box');
  await evaluate('look', 0);
  const before = (await home()).record;
  await tap('KeyF');
  await wait('eggMenuReady');
  await evaluate('gatherEggs', before.boxes[0].eggs);
  now = await home();
  if (now.record.boxes[0].eggs !== 0 || now.record.eggs !== before.eggs + before.boxes[0].eggs)
    fail('The confirmed batch did not gather the eggs.', now.record);
  report.gathered = now.record.eggs;

  // Step 3 uses only keys. He marks the coop, returns to the yard, then chooses the flatbed outing.
  if (await walk(point(3, 13), .2) > .5) fail('He could not reach the place for his coop.');
  await evaluate('face', Math.PI);
  for (let n = 0; n < 5 && (await home()).kind !== 'coop'; n++) await tap('KeyG');
  if ((await home()).kind !== 'coop') fail('G did not offer the coop.');
  await tap('KeyB');
  now = await home();
  const coop = now.record.builds.find(row => row.kind === 'coop');
  if (!coop || coop.stage !== 0) fail('B did not mark the coop footprint.', now.record.builds);
  if (!await evaluate('pause')) fail('Could not pause before choosing the flatbed.');
  await click('arena-yard');
  await wait('yardHome');
  await click('yard-cards');
  await click('story-open-flatbed');
  await wait('ready');
  // The flatbed's body is solid on foot (6.5 m by 2.7 m), so he walks to the side of its cab, inside the 3.5 m of re-entry.
  // He starts at the hearth, so he goes out through Tin Town's gate first, the way he did on his first outing.
  if (await walk({x: 5975, z: 48}, 1.5, true) > 2) fail('He could not reach the inside of the Tin Town gate to the flatbed.');
  if (await walk({x: 5975, z: 80}, 1.5, true) > 2) fail('He could not walk out through the gate to the flatbed.');
  const beside = await evaluate('besideTruck', 2.3);
  if (await walk(beside, .3) > .7) fail('He could not walk beside the flatbed.', {beside, ...await evaluate('whereIs')});
  await hold('KeyF', .65);
  const driving = await evaluate('driving', HOME_LOAD_STACK);
  if (driving.onFoot || driving.vehicle !== 'flatbed') fail('He did not enter the outing\'s flatbed.', driving);
  // `through`: a point on the way, passed at a steady pace (no stop), so the truck keeps rolling into the next turn.
  const driveTo = async (target, through = false, within = 3) => {
    const held = new Set();
    const setKey = async (code, down) => {
      if (held.has(code) === down) return;
      await key(down ? 'keyDown' : 'keyUp', code);
      if (down) held.add(code); else held.delete(code);
    };
    const trail = [];
    // The flatbed turns in a circle about 7 m across at best. A stop that lies inside that circle (close, and well to one side or
    // behind) cannot be reached by steering at it: the truck would go round it for ever. So he drives straight on into open ground
    // until the stop is well clear, then turns toward it again, which is what a driver does.
    let clearing = false;
    try {
      for (let n = 0; n < 1800; n++) {
        const at = await evaluate('driving', target);
        if (n % 100 === 0) trail.push({n, speed: Math.round(at.speed * 10) / 10, distance: Math.round(at.distance * 10) / 10,
          error: Math.round(at.error * 100) / 100, ...(await evaluate('whereIs')).truck});
        if (at.onFoot) fail('He left the flatbed during the delivery.');
        if (through ? at.distance <= 4 : at.distance <= within && at.speed < .3) return;
        if (!through && !clearing && at.distance < 16 && Math.abs(at.error) > 1) clearing = true;
        if (clearing && (at.distance > 26 || Math.abs(at.error) < .5)) clearing = false;
        const braking = !through && at.distance < Math.max(within, at.speed * .7) || (!clearing && Math.abs(at.error) > .8 && at.speed > 7);
        await setKey('KeyW', !braking && at.speed < (through ? 8 : 10));
        await setKey('KeyS', braking);
        await setKey('ArrowLeft', !braking && !clearing && at.error > .08);
        await setKey('ArrowRight', !braking && !clearing && at.error < -.08);
        await evaluate('advance', .1);
      }
      const near = (await home()).record.pieces.filter(piece => piece.i >= 1 && piece.i <= 8 && piece.j >= 6 && piece.j <= 16);
      fail('The flatbed did not reach its delivery stop.', {target, coop: buildInLand(coop), pieces: near, trail: trail.slice(-4)});
    } finally { for (const code of held) await key('keyUp', code); }
  };
  await driveTo(HOME_LOAD_STACK);
  await tap('KeyF');
  if ((await home()).record.loads.coop !== 'bed') fail('One press did not load the coop.');
  // The truck turns in a circle about 7 m across, so he takes the gate in one long left-hand sweep: along the lane from the east,
  // round to face south in front of the gate, and in. Just inside, he is far enough from the coop's mark to swing round to it.
  // The coop's mark is only a mark (nothing is solid until its second stage), but the fence panel he built from above stands just
  // east of it (cell 5, 11), so the truck stops north-east of the mark's middle, 1.2 m east and 2.2 m north, which is inside the
  // 4 m that one press unloads from, and with its right-hand side about 1.4 m clear of that panel.
  const coopAt = buildInLand(coop);
  const vias = [{x: 5940, z: 80}, {x: 5920, z: 94}, {x: 5920, z: 103}, {x: coopAt.x + 10, z: coopAt.z - 14}, {x: coopAt.x + 4, z: coopAt.z - 8}];
  for (const via of vias) await driveTo(via, true);
  await driveTo({x: coopAt.x + 1.2, z: coopAt.z - 2.2}, false, 1);
  await tap('KeyF');
  if (typeof (await home()).record.loads.coop !== 'object')
    fail('One press did not unload the coop at its mark.', {mark: coopAt, ...(await evaluate('whereIs')), record: (await home()).record.flatbed});
  await hold('KeyF', .45);
  if (!(await evaluate('driving', coopAt)).onFoot) fail('F while stopped did not let him out.');
  await walk({x: coopAt.x, z: coopAt.z + 3}, .3);
  await evaluate('face', Math.PI);
  await hold('KeyB', 24.3);
  now = await home();
  if (now.record.builds.find(row => row.kind === 'coop')?.stage !== 4) fail('Holding B did not raise all four coop stages.', now.record.builds);
  if (now.record.boxes.length !== 4) fail('The coop did not add its three nest boxes.', now.record.boxes);
  report.coop = 'Marked, delivered and raised by real keys.';
  return {...report, pieces: left.pieces.length, kept: true};
}
