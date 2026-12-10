// RADIO-GOODS: pictures of the radio's loads for Claude's look (docs/board/cards/RADIO-GOODS.md), in a memory-only tab,
// all from the game's own cameras as the player sees them (round 2: the director judges at the chase camera). A ground
// with a finished shed is staged in the memory-only save. In the car's outing the car is parked by Tin Town's gate and
// the loads are laid out from the trade part's own state: a crate of eggs on the car's back with the jerry cans, a drum
// and a crate of parts set down beside it; the drum and the crate of parts on its back; a cracked, stained crate; the
// eggs burst on the car, shells in the air and yolk on it; and the splash in the hood view. Then in the flatbed's outing
// ten loads stand on its deck. The rules stop for each picture; only the drawing runs. Seven pictures are taken; the
// review sheet holds five of them, and the drum and the crate of parts on the car stay beside it in the output folder.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MAX_REVIEW_BYTES} from './review-sheet.mjs';
import {pageSource as forge} from './open-forge-shed.mjs';
import {beginLedger} from '../../src/story/ledger-save.js';
import {worldForProfile} from '../../src/world/open/open-world.js';
import {settleOpenWorld} from '../../src/world/open/open-save.js';
import {newHome} from '../../src/world/open/home-rule.js';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const FLAGS = 'hidden-road,scablands-runs,story-choices,home-ground,scablands-radio';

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

// In the page: lay the loads out in the trade part's own state, choose the game's view and draw frames with the rules
// stopped.
function show(car, loads, view, extra) {
  const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob, part = job.open.parts.trade;
  if (!part?.on) throw Error('The trade part is not on.');
  const side = {x: Math.cos(car.heading), z: -Math.sin(car.heading)}, ahead = {x: Math.sin(car.heading), z: Math.cos(car.heading)};
  const ground = (right, forward) => ({x: car.x + side.x * right + ahead.x * forward, z: car.z + side.z * right + ahead.z * forward, yaw: car.heading + .4});
  const vehicle = job.vehicle?.id === 'flatbed' ? 'flatbed' : 'car';
  job.open.parts.trade = {...part, splash: null, yolk: null, ...extra, vehicle, driving: vehicle,
    pose: {x: car.x, z: car.z, yaw: car.heading},
    loads: loads.map((load, n) => ({id: 'pic-' + n, from: 'store', ...load, at: load.at ? ground(...load.at) : null}))};
  app.inspectionCamera = null;
  if (app.setCamera(view) !== view) throw Error('The ' + view + ' view could not be chosen.');
  if (!window.__tradeLookFrames) {
    window.__tradeLookFrames = true;
    const frame = () => { if (!app.running) app.onFrame(state, 1 / 60); requestAnimationFrame(frame); };
    frame();
  }
}

// In the page: the review sheet, two pictures a row, each with its label above it, within the sheet budget.
async function sheet(shots, maxBytes, width) {
  const images = await Promise.all(shots.map(async shot => { const image = new Image(); image.src = shot.uri; await image.decode(); return image; }));
  const height = Math.round(width * images[0].height / images[0].width), rows = Math.ceil(images.length / 2);
  const canvas = document.createElement('canvas');
  canvas.width = 2 * width; canvas.height = rows * (height + 32);
  const brush = canvas.getContext('2d');
  brush.fillStyle = '#201e1a'; brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.font = '17px sans-serif'; brush.fillStyle = '#fff5de';
  images.forEach((image, i) => {
    const x = (i % 2) * width, y = Math.floor(i / 2) * (height + 32);
    brush.fillText(shots[i].label, x + 12, y + 22);
    brush.drawImage(image, x, y + 32, width, height);
  });
  for (const quality of [.86, .78, .7, .62, .54, .46]) {
    const bytes = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (bytes.length * 3 / 4 <= maxBytes) return bytes;
  }
  throw Error('The pictures exceed the review sheet budget.');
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

  // The car's outing, at Tin Town's gate in daylight, every picture from the chase camera unless it says otherwise.
  await context.evaluate(forge('start'));
  await context.waitFor(forge('racing'), 'outing', 90000);
  await context.waitFor('window.__qaApp.duel.state.arena.worldJob.open.parts.trade?.on === true', 'the trade part on', 60000);
  const gate = {x: 5975, z: 140};
  const eggs = {good: 'eggs', riding: 'car', eggs: 12, stained: 0};
  const lyingThree = [{good: 'water', riding: null, from: 'tank', at: [2.4, 1.8]}, {good: 'fuel', riding: null, from: 'given', at: [2.6, .2]},
    {good: 'parts', riding: null, from: 'wreck', at: [2.4, -1.4]}];
  const lay = async (at, heading, loads, view = 'chase', extra = {}) => {
    const car = await context.evaluate(source(park, at, heading));
    await context.evaluate(source(show, car, loads, view, extra));
  };
  await lay(gate, .5, [eggs, ...lyingThree]);
  await settle();
  await shoot('car-crate-of-eggs', 'The car: a crate of eggs on its back; four jerry cans, a drum and a crate of parts beside it');
  await lay(gate, .5, [{good: 'fuel', riding: 'car', from: 'given'}]);
  await settle();
  await shoot('car-drum', 'The car carrying a drum of fuel', false);
  await lay(gate, .5, [{good: 'parts', riding: 'car', from: 'wreck'}, {good: 'water', riding: null, from: 'tank', at: [2.4, .6]}]);
  await settle();
  await shoot('car-parts', 'A crate of parts on its back, and the jerry cans set down', false);
  await lay(gate, .5, [{...eggs, eggs: 6, stained: 2}]);
  await settle();
  await shoot('cracked-crate', 'A crate cracked twice: six eggs left, its sides stained');
  // A big jump, a third of a second on: bits of shell in the air and yolk on the deck and the back window.
  const burst = {splash: {left: 3.65, seconds: 4, seed: 3141}, yolk: {seed: 3141, bursts: 1, vehicle: 'car'}};
  await lay(gate, .5, [{...eggs, eggs: 9, stained: 1}], 'chase', burst);
  await settle();
  const chaseSplash = await evaluate(() => {
    const layer = document.querySelector('.trade-egg-splash');
    return layer ? getComputedStyle(layer).display : 'none';
  });
  if (chaseSplash === 'block') throw Error('The chase view shows a screen splash.');
  await shoot('eggs-burst-on-the-car', 'A big jump: shells fly from the crate, yolk lands on the deck and back window');
  // The same jump from the hood view, nearly two seconds on: the second sweep of the wipers.
  await lay(gate, .5, [{...eggs, eggs: 9, stained: 1}], 'hood', {...burst, splash: {left: 2.2, seconds: 4, seed: 3141}});
  await settle();
  const hoodSplash = await evaluate(() => {
    const layer = document.querySelector('.trade-egg-splash');
    return layer && getComputedStyle(layer).display;
  });
  if (hoodSplash !== 'block') throw Error('The hood view does not show the splash: ' + hoodSplash);
  await shoot('hood-view-splash', 'The hood view: egg on the windscreen, the wipers on their second sweep');
  const hood = shots.pop();
  await evaluate(() => window.__qaApp.setCamera('chase'));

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
  await lay(gate, .5, ten);
  await settle();
  await shoot('flatbed-ten', 'The flatbed with ten loads: eggs, jerry cans, a drum and crates of parts');
  shots.push(hood);
  const jpeg = await context.evaluate(source(sheet, shots, MAX_REVIEW_BYTES, 720));
  await writeFile(join(context.outputDir, 'round-2.jpg'), Buffer.from(jpeg, 'base64'));
  await writeFile(join(context.outputDir, 'radio-goods.json'), JSON.stringify({card: 'RADIO-GOODS', memoryOnly: true,
    pictures: shots.map(shot => shot.label)}, null, 2) + '\n');
}
