// NIGHTS-THINGS: the look stand the card's look scenarios share (docs/board/cards/NIGHTS-THINGS.md).
// A memory-only player with a Night 5 ledger starts the Long Cold, and the stand swaps the chapter's first step for one
// still step that holds the camera, the light and the people of the picture. Each look scenario names the step's data;
// the scene draws it through the same call the chapter uses. Nothing here is read by the game.
import {applyChoice, createLedger} from '../src/story/ledger.js';
import {ROAD_NET} from '../src/world/scablands-road.js';
import {nearestOnLine, sliceLine} from '../src/world/scablands-ways.js';
import {NIGHT_2_SITES as town, night2Point} from '../src/world/jobs/night-2-sites.js';

export const FLAGS = 'hidden-road,story-choices,story-night-5,story-day-4,crew-gear';
const east = ROAD_NET.road('east-road').points;
const gate = town.gateOutside.position;
const gateAlong = nearestOnLine(east, gate.x, gate.z).along;
export const roadAt = along => sliceLine(east, along, along + .05)[0];
export const raise = (point, metres) => ({...point, y: (point.y ?? 0) + metres});
export const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
export const turn = (point, heading, side, forward) => night2Point(
  point.x + Math.cos(heading) * side + Math.sin(heading) * forward,
  point.z - Math.sin(heading) * side + Math.cos(heading) * forward);
export const near = (point, x, z) => night2Point(point.x + x, point.z + z);
export const cut = (position, target, fov = 51) => ({position, target, fov, keepFrame: true});

export function nightLedger(effects = [], night = 5) {
  return applyChoice(createLedger({seed: 37, night, embers: 2}), {id: 'nights-things-look', effects}).ledger;
}

// Where the furnace stops on the East Road on the last night, and the his-fire frame of src/world/jobs/night-5-last.js
// (`hisFire`), with the same camera, light and seat.
export function furnaceStop(metresFromGate = 640) {
  const along = gateAlong - metresFromGate;
  const at = roadAt(along), ahead = roadAt(along + 6);
  return {position: night2Point(at.x, at.z), heading: facing(at, ahead)};
}
export function hisFireStep({open = true, quenched = false, stop = furnaceStop(), seated = true} = {}) {
  const {position, heading} = stop;
  const smoke = turn(position, heading, -1.1, -5.65);
  const eye = turn(position, heading, 5.7, -9.9);
  return {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done',
    actor: {id: 'old-smoke-furnace', path: [{id: 'long-cold-road', position: {...position, y: 0}, radius: 36}], position, heading, speed: 0, health: 3},
    ...(open && {furnaceOpen: true}), ...(quenched && {furnaceQuenched: true}),
    camera: cut(raise(eye, 1.65), raise(turn(position, heading, -.2, -3.8), 1.55), 57),
    sceneLight: {...raise(smoke, 1.3), intensity: 33},
    chapterStage: {positions: seated ? [{id: 'old-smoke', position: smoke, yaw: heading + Math.PI, figure: 'clinker-folk', action: 'sit',
      seat: 'furnace-step'}] : [], footStart: null, carStart: null, resetActors: true}};
}

// ---- Page functions (run in the browser through context.evaluate) ----
export const page = {
  // A memory-only player at the yard with this ledger.
  prepare: (ledger, name) => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
    const app = window.__qaApp;
    document.querySelector('.qa-temporary-saves')?.setAttribute('hidden', '');
    if (app.duel.state.status !== 'menu') app.returnToMenu();
    if (!app.addPlayer(name + ' ' + app.players.players.length).ok) throw Error('No temporary player.');
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true},
      story: {version: 1, ledger: {version: 1, ...ledger}}};
    if (!app._saveProfile() || !app.visitWasteland()) throw Error('The temporary player did not enter the yard.');
  },
  offered: action => { const el = document.querySelector('[data-action="' + action + '"]'); return Boolean(el && !el.hidden); },
  start: action => document.querySelector('[data-action="' + action + '"]').click(),
  // Swap the chapter's current step for a short still step that leads to `row`, and let the chapter stage it. The game runs
  // on while it waits (up to 45 seconds): a chapter that has just started may still be drawing its first frames, or counting in.
  stage: async row => {
    const app = window.__qaApp, world = app.duel.state.arena.worldJob, job = world.job;
    job.steps[job.stepIndex] = {id: 'look-lead', kind: 'night-5-action', action: 'still', stationary: true, seconds: .05, then: row.id};
    const index = job.steps.findIndex(step => step.id === row.id);
    if (index >= 0) job.steps[index] = row; else job.steps.push(row);
    job.stepState = {};
    const deadline = Date.now() + 45000;
    while (world.job.steps[world.job.stepIndex]?.id !== row.id) {
      if (Date.now() > deadline) throw Error('The look step did not start: ' + world.job.steps[world.job.stepIndex]?.id + ' (' + app.duel.state.status +
        ', visual ready ' + app.visualReady + ', elapsed ' + world.job.stepState?.elapsed + ')');
      app.advance(.05, 1 / 60);
      await new Promise(done => setTimeout(done, 50));
    }
    return row.id;
  },
  // Put the camera where the step says, hide the page's panels and draw one frame.
  frame: (hidePanels = true) => {
    // Only the 3D view shows: the page is hidden and the view made visible again (visibility is inherited, and may be undone).
    document.body.style.visibility = hidePanels ? 'hidden' : '';
    const view = document.querySelector('#view3d');
    if (view) view.style.visibility = hidePanels ? 'visible' : '';
    for (const node of document.querySelectorAll('#view3d .rear-view-frame')) node.style.display = hidePanels ? 'none' : '';
    const app = window.__qaApp;
    app.onFrame(app.duel.state, 0);
    window.__render.renderFrame();
    return true;
  },
  // A step's data changed in place (for a with and a without picture of the same frame).
  patch: values => {
    const world = window.__qaApp.duel.state.arena.worldJob, step = world.job.steps[world.job.stepIndex];
    for (const [key, value] of Object.entries(values)) { if (value === null) delete step[key]; else step[key] = value; }
    return step.id;
  },
};
export const call = (name, ...args) => '(' + page[name].toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')';

// Start the Long Cold for a ledger and wait for the Scablands to be drawn.
export async function startNight5(context, ledger, name) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=' + FLAGS + '&harness=nights-things');
  await context.waitFor("window.__qaApp?.duel.state.status === 'menu' && !!window.__render", 'memory-only menu', 90000);
  await context.evaluate(call('prepare', ledger, name));
  await context.waitFor(call('offered', 'story-night-5'), 'the Long Cold offered in the yard', 90000);
  await context.evaluate(call('start', 'story-night-5'));
  await context.waitFor("window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'story-night-5'", 'the Long Cold started', 60000);
  await context.waitFor("window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready'", 'Scablands art ready', 120000);
}

// The same stand run from inside a page (for Claude's own look rounds on a private dev server): start, stage, night.
export async function standInPage(effects, row, {night = true} = {}) {
  const run = source => (0, eval)(source);
  const wait = async (test, ms = 120000) => { const start = Date.now(); while (!test()) { if (Date.now() - start > ms) throw Error('Timed out: ' + test); await new Promise(done => setTimeout(done, 250)); } };
  await wait(() => window.__qaApp?.duel?.state?.status === 'menu' && window.__render);
  run(call('prepare', nightLedger(effects), 'Look'));
  await wait(() => run(call('offered', 'story-night-5')));
  run(call('start', 'story-night-5'));
  await wait(() => window.__qaApp.duel.state.arena?.worldJob?.definition?.id === 'story-night-5');
  await wait(() => window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus === 'ready');
  await run(call('stage', row));
  if (night) window.__qaApp.duel.state.arena.worldJob.chapter.night = true;
  for (let i = 0; i < 50; i++) { window.__render.renderFrame(); await new Promise(done => setTimeout(done, 100)); }
  return run(call('frame'));
}
