// RADIO-GOODS: pictures of the radio's loads for Claude's look (docs/board/cards/RADIO-GOODS.md), in a memory-only tab.
// A ground with a finished shed is staged in the memory-only save. In the car's outing the car is parked by Tin Town's
// gate and the loads are laid out from the trade part's own state: a crate of eggs on the car's back with cans, a drum
// and a box beside it; the drum on its back; a cracked, stained crate close up; and the splash on the windscreen from the
// driving camera. Then in the flatbed's outing ten loads stand on its bed. The rules stop for each picture; only the
// drawing runs. Six pictures are taken; the review sheet holds four of them (the loads beside the car, the cracked crate,
// the splash and the flatbed), and the drum and the box on the car stay beside it in the output folder.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MAX_REVIEW_BYTES} from './review-sheet.mjs';
import {pageSource as forge} from './open-forge-shed.mjs';
import {beginLedger} from '../../src/story/ledger-save.js';
import {worldForProfile} from '../../src/world/open/open-world.js';
import {settleOpenWorld} from '../../src/world/open/open-save.js';
import {newHome} from '../../src/world/open/home-rule.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const FLAGS = 'hidden-road,story-everburn,story-choices,home-ground,scablands-radio';

// The ground with a finished shed and thirty eggs, staged in node from the page's memory-only profile and handed back.
async function stageHome(context) {
  const {profile, seed} = JSON.parse(await context.evaluate('JSON.stringify({profile: window.__qaApp.profile, seed: window.__qaApp.seed})'));
  const begun = profile.story?.version === 1 ? {ok: true, profile} : beginLedger(profile, {seed, night: 1, embers: 4});
  if (!begun.ok) throw Error('The story could not be begun for the pictures.');
  const start = worldForProfile(begun.profile, seed);
  const home = {...newHome('Picture Ground', 1000), eggs: 30, builds: [{kind: 'shed', i: 2, j: 8, turn: 0, stage: 4}]};
  const kept = settleOpenWorld(begun.profile, {...start, open: {...start.open, home}}, {atStart: start});
  if (!kept.ok) throw Error('The ground could not be staged: ' + kept.reason);
  await context.evaluate(`(() => {
    const app = window.__qaApp;
    if (!window.name.startsWith('__duel_qa_tab_v2:') || !window.__qaMemoryBackupStore) throw Error('The pictures need memory-only storage.');
    app.profile = ${JSON.stringify(kept.profile)};
    if (!app._saveProfile()) throw Error('The memory-only save refused the ground.');
  })()`);
}

// In the page: stop the rules and put the car (or truck) on the road at `at`, facing `heading`. Returns its pose.
function park(at, heading) {
  const app = window.__qaApp, state = app.duel.state, course = app.duel.course;
  app.stop(); app.audio.setMuted(true);
  const pose = course.nearest(at.x, at.z);
  Object.assign(state, {s: pose.s, prevS: pose.s, lateral: pose.lateral, prevLateral: pose.lateral, speedMph: 0, yawVelocity: 0,
    pushVelocity: 0, onFoot: false, headingError: heading - course.at(pose.s).heading});
  const where = course.worldAt(state.s, state.lateral);
  return {x: where.x, z: where.z, heading: course.at(state.s).heading + state.headingError};
}

// In the page: lay the loads out in the trade part's own state, aim the camera and draw frames with the rules stopped.
function show(car, loads, camera, extra) {
  const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob, part = job.open.parts.trade;
  if (!part?.on) throw Error('The trade part is not on.');
  const side = {x: Math.cos(car.heading), z: -Math.sin(car.heading)}, ahead = {x: Math.sin(car.heading), z: Math.cos(car.heading)};
  const ground = (right, forward) => ({x: car.x + side.x * right + ahead.x * forward, z: car.z + side.z * right + ahead.z * forward, yaw: car.heading + .4});
  job.open.parts.trade = {...part, splash: null, ...extra, vehicle: job.vehicle?.id === 'flatbed' ? 'flatbed' : 'car', driving: true,
    pose: {x: car.x, z: car.z, yaw: car.heading},
    loads: loads.map((load, n) => ({id: 'pic-' + n, from: 'store', ...load, at: load.at ? ground(...load.at) : null}))};
  const point = (right, forward, up) => [car.x + side.x * right + ahead.x * forward, car.floor + up, car.z + side.z * right + ahead.z * forward];
  app.inspectionCamera = camera ? {position: point(...camera.from), target: point(...camera.to)} : null;
  if (!window.__tradeLookFrames) {
    window.__tradeLookFrames = true;
    const frame = () => { if (!app.running) app.onFrame(state, 1 / 60); requestAnimationFrame(frame); };
    frame();
  }
}

export async function run(context) {
  const shots = [];
  const shoot = async (name, label, onSheet = true) => {
    const path = await context.screenshot(name);
    if (onSheet) shots.push({label, uri: 'data:image/png;base64,' + (await readFile(path)).toString('base64')});
  };
  const evaluate = (fn, ...args) => context.evaluate(source(fn, ...args));
  const settle = () => sleep(2500);
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  const openYard = async () => {
    await context.navigate('/tools/menu-check.html?flags=' + FLAGS + '&harness=look-radio-goods');
    await context.waitFor(forge('ready'), 'menu', 90000);
    await context.evaluate(forge('enter'));
    await context.waitFor(forge('yard'), 'yard', 90000);
    await context.evaluate(source(() => {
      const quality = document.querySelector('#graphics-quality');
      if (!quality) return;
      quality.value = 'performance';
      quality.dispatchEvent(new Event('change', {bubbles: true}));
    }));
    await stageHome(context);
  };
  await openYard();

  // The car's outing, at Tin Town's gate in daylight.
  await context.evaluate(forge('start'));
  await context.waitFor(forge('racing'), 'outing', 90000);
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.open.parts.trade?.on === true', 'the trade part on', 60000);
  const gate = {x: 5975, z: 140};
  const eggs = {good: 'eggs', riding: 'car', eggs: 12, stained: 0};
  const lyingThree = [{good: 'water', riding: null, from: 'tank', at: [2.6, 1.2]}, {good: 'fuel', riding: null, from: 'given', at: [2.6, -.4]},
    {good: 'parts', riding: null, from: 'wreck', at: [2.6, -1.9]}];
  const lay3 = async (at, heading, loads, camera, extra = {}) => {
    const car = await context.evaluate(source(park, at, heading));
    car.floor = scablandsSurfaceHeightAt(car.x, car.z);
    await context.evaluate(source(show, car, loads, camera, extra));
  };
  await lay3(gate, .5, [eggs, ...lyingThree], {from: [6.4, -5.6, 3.0], to: [1.2, -.9, .7]});
  await settle();
  await shoot('car-crate-of-eggs', 'The car: a crate of eggs on its back; four cans, a drum and a box set down beside it');
  await lay3(gate, .5, [{good: 'fuel', riding: 'car', from: 'given'}], {from: [4.6, -5.4, 2.4], to: [0, -1.4, .9]});
  await settle();
  await shoot('car-drum', 'The car carrying a drum of fuel', false);
  await lay3(gate, .5, [{good: 'parts', riding: 'car', from: 'wreck'}, {good: 'water', riding: null, from: 'tank', at: [-2.6, -1]}],
    {from: [-4.2, -5.6, 2.6], to: [.6, -1.2, .8]});
  await settle();
  await shoot('car-box', 'A box of parts on its back, and cans set down', false);
  await lay3(gate, .5, [{...eggs, eggs: 6, stained: 2}], {from: [1.3, -3.9, 2.3], to: [0, -1.3, 1.0]});
  await settle();
  await shoot('cracked-crate', 'A crate cracked twice: six eggs left, the side stained');
  // The splash, seen from the driving camera, two seconds in: the wipers are sweeping it.
  await lay3(gate, .5, [eggs], null, {splash: {left: 2.2, seconds: 4, seed: 3141}});
  await settle();
  const splash = await evaluate(() => {
    const layer = document.querySelector('.trade-egg-splash');
    return layer && getComputedStyle(layer).display;
  });
  if (splash !== 'block') throw Error('The splash layer is not showing: ' + splash);
  await shoot('windscreen-splash', 'A big jump with eggs aboard: yolk on the windscreen, the wipers smearing it');

  // The flatbed's outing, in a fresh memory-only tab with the same ground staged.
  await openYard();
  await context.evaluate(source(() => {
    const app = window.__qaApp;
    if (!app.startOpenRoam('flatbed')) throw Error('The flatbed outing could not start.');
    app.duel.state.arena.worldJob.open.daySeconds = 2 * 60;
  }));
  await context.waitFor(forge('racing'), 'flatbed outing', 90000);
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.open.parts.trade?.on === true', 'the trade part on the flatbed', 60000);
  const ten = [...Array(4).fill({good: 'eggs', riding: 'flatbed', eggs: 12, stained: 0}), ...Array(3).fill({good: 'water', riding: 'flatbed', from: 'tank'}),
    {good: 'fuel', riding: 'flatbed', from: 'given'}, ...Array(2).fill({good: 'parts', riding: 'flatbed', from: 'wreck'})];
  await lay3(gate, .5, ten, {from: [5.2, -7.4, 5.4], to: [0, -1.6, 1.4]});
  await settle();
  await shoot('flatbed-ten', 'The flatbed with ten loads: eggs, cans, a drum and boxes of parts');
  const jpeg = await context.evaluate(forge('sheet', shots, MAX_REVIEW_BYTES));
  await writeFile(join(context.outputDir, 'round-1.jpg'), Buffer.from(jpeg, 'base64'));
  await writeFile(join(context.outputDir, 'radio-goods.json'), JSON.stringify({card: 'RADIO-GOODS', memoryOnly: true,
    pictures: shots.map(shot => shot.label)}, null, 2) + '\n');
}
