import {EMBER_JOBS} from '../../src/story/ember-save.js';
import {advanceNight2Dialogue, pageSource as story} from './story-night-2.mjs';

const script = (callback, ...args) => `(${callback.toString()})(...${JSON.stringify(args)})`;
const stage = (id, phase) => story('step', id, phase);

function prepare() {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  if (!app.addPlayer('Mesa test').ok) throw Error('Could not create the temporary player.');
  app.cpuDifficulty = 'easy';
  const ledger = {version: 1, seed: 37, night: 3, stocks: {embers: 2, gas: 0}, words: {walkers: 'Friendly'},
    feud: 'Watching', roadWord: 1, marks: ['dace-kept-watch'], made: [], obligations: [], encounters: {}, extraHeatFrom: null, history: []};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}, story: {version: 1, ledger}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('Cannot open the Day 3 yard.');
}

function beginTunnelRun(jobs) {
  const app = window.__qaApp;
  if (!app.night2Continue()) throw Error('Day 3 did not reach its saved ending.');
  const story = app.profile.story;
  // The rules suite banks the intervening day. Start this picture from a career that already did so.
  app.profile = {...app.profile, story: {...story, ledger: {...story.ledger, night: 5, marks: [...story.ledger.marks, 'tunnel-open']},
    ember: {read: true, jobs, feud: 1}}};
  if (!app._saveProfile() || !app.gasRun('long')) throw Error('The gas run did not admit the saved tunnel.');
}

function placeAtApproach() {
  const app = window.__qaApp;
  const {duel} = app, world = duel.state.arena.worldJob, path = world.job.steps[0].path;
  const start = path.findIndex(row => row.id === 'mesa-approach'), mouth = path[start + 1].position;
  const at = path[start].position;
  const ahead = Math.atan2(mouth.x - at.x, mouth.z - at.z), nearest = duel.course.nearest(at.x, at.z);
  const height = duel.course.groundAt(nearest.s, nearest.lateral).y;
  const truck = world.actors.find(actor => actor.id === 'big-bess');
  if (start < 0 || !truck || !duel.course.groundTunnels) throw Error('Tunnel route, truck or ground is missing.');
  const truckPosition = {x: at.x + (mouth.x - at.x) * .76, z: at.z + (mouth.z - at.z) * .76};
  const truckPlace = duel.course.nearest(truckPosition.x, truckPosition.z);
  truckPosition.y = duel.course.groundAt(truckPlace.s, truckPlace.lateral).y;
  Object.assign(truck, {position: truckPosition, pathIndex: start + 1, reachedEnd: false, atDestination: false});
  const state = duel.state;
  Object.assign(state, {s: nearest.s, lateral: nearest.lateral, prevS: nearest.s, prevLateral: nearest.lateral,
    headingError: ahead - duel.course.at(nearest.s).heading, speedMph: 0, groundHeight: height, _jumpY: height,
    airHeight: 0, airborne: false});
  app.cameraMode = 'hood';
}

const drawing = name => script(name => {
  const root = window.__render.scene.getObjectByName('Mabel at the mesa');
  return name === 'at-face' ? root?.visible && root.getObjectByName('Mabel’s trailer')?.visible && !!root.getObjectByName('borerhead') :
    name === 'cutting' ? root?.userData.headSpeed > 0 && root.userData.spoilChunks > 0 : false;
}, name);

const atTunnel = script(() => {
  const {duel} = window.__qaApp, state = duel.state, course = duel.course;
  const car = course.worldAt(state.s, state.lateral);
  const y = state.groundHeight;
  if (!Number.isFinite(y) || !course.groundTunnels.tubeAt({...car, y}, y, .6)) return false;
  const {start, end} = course.groundTunnels.segments[0];
  const measured = (car.x - start.x) * (end.x - start.x) + (car.z - start.z) * (end.z - start.z);
  return measured >= 4800 && !!window.__render.scene.getObjectByName('Tunnel lining');
});

const pastTunnel = script(() => {
  const {duel} = window.__qaApp, car = duel.course.worldAt(duel.state.s, duel.state.lateral);
  const {start, end} = duel.course.groundTunnels.segments[0];
  return (car.x - end.x) * (end.x - start.x) + (car.z - end.z) * (end.z - start.z) > 8;
});

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-day-3,scablands-runs,story-everburn&harness=story-day-3-mesa');
  await context.waitFor(story('ready'), 'memory-only Mesa chapter controls', 90000);
  await context.evaluate(script(prepare));
  await context.evaluate("document.querySelector('.qa-temporary-saves')?.removeAttribute('open')");
  await context.waitFor(story('control', 'story-day-3'), 'Day 3 at the yard', 90000);
  await context.evaluate(story('control', 'story-day-3', true));
  await advanceNight2Dialogue(context, 'forge', 'lines', 4);
  await context.waitFor(stage('forge', 'options'), 'four Day 3 routes', 90000);
  await context.evaluate(`document.querySelector('[data-world-map-close]')?.click()`);
  await context.evaluate(story('choose', 'Under the mesa'));
  await context.waitFor(stage('mesa-arrive', 'lines'), 'Odessa at the face', 90000);
  await context.waitFor(drawing('at-face'), 'Mabel and the cutter head', 90000);
  await context.screenshot('mesa-machine-at-face');
  await advanceNight2Dialogue(context, 'mesa-arrive', 'lines', 1);
  await context.waitFor(stage('mesa-bore'), 'machine controls', 90000);
  const key = type => context.command('Input.dispatchKeyEvent', {type, key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87});
  await key('keyDown');
  await context.evaluate('window.__qaApp.advance(2)');
  await key('keyUp');
  await context.evaluate('window.__qaApp.advance(4)');
  await context.waitFor(drawing('cutting'), 'turning cutter and drawn spoil', 90000);
  await context.screenshot('mesa-head-and-spoil');
  // Drive the lesson through the actual fixed-step machine runner without waiting for wall clock.
  for (let i = 0; i < 18; i++) {
    await context.evaluate('window.__qaApp.advance(6)');
    if (await context.evaluate(stage('mesa-finisher'))) break;
  }
  await context.waitFor(stage('mesa-finisher', 'lines'), 'Dace takes the remaining cut', 90000);
  await advanceNight2Dialogue(context, 'mesa-finisher', 'lines', 2);
  await advanceNight2Dialogue(context, 'mesa-dusk', 'lines', 1);
  await context.waitFor("window.__qaApp.profile.story.ledger.night === 4 && window.__qaApp.profile.story.ledger.made.includes('tunnel-under-mesa')",
    'the cut banked with no gas baked', 90000);
  await context.evaluate(script(beginTunnelRun, EMBER_JOBS));
  await context.waitFor("window.__qaApp.duel.state.status === 'racing' && window.__qaApp.duel.state.arena.worldJob.actors.some(actor => actor.id === 'big-bess')",
    'Big Bess clears the gas-run countdown', 90000);
  await context.evaluate(script(placeAtApproach));
  await key('keyDown');
  await context.waitFor(atTunnel, 'the car driving with headlights inside the bore', 90000);
  await context.screenshot('mesa-tunnel-headlights');
  await context.waitFor(pastTunnel, 'the car driving out through the open mouth', 90000);
  await key('keyUp');
  await context.screenshot('mesa-daylight');
  await context.waitFor(script(() => {
    const {duel} = window.__qaApp, world = duel.state.arena.worldJob;
    const truck = world.actors.find(actor => actor.id === 'big-bess');
    return truck?.pathIndex > world.job.steps[0].path.findIndex(row => row.id === 'mesa-exit');
  }), 'Big Bess comes out of the same tunnel', 90000);
}
