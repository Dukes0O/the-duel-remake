// VEHICLE-LOAD-NO-HANG: a vehicle model that fails to load never freezes the game.
//
// 1. A failed model is tried once more on its own, and only once.
// 2. If the retry fails too, a vehicle that may stand in (a rival, another racer, a job's car) is drawn as the plain
//    sedan in its own colours, the failure is written to the console once with its reason, and the gate lets the
//    picture go on.
// 3. The player's own car does not stand in: after its one retry it keeps the "The car couldn't load" message and the
//    RETRY CAR button, through the real readiness controller, and a hand retry tries the model again.
// 4. A model that loads on its retry is drawn as itself, and a model that is ready is never asked for.
// 5. The renderer is wired to the gate: every vehicle but the player's own asks with `standIn`, a stand-in does not hold
//    the first frame, and the rival, the other racers and the job cars are built through the stand-in-aware body.
// 6. The browser scenario that fails the model on purpose sends valid page programs, and its fault answers only the
//    model's file with a 404 and counts the requests. (The scenario itself is run by the browser harness:
//    `node tools/browser-harness.mjs scenario vehicle-load-no-hang`. It finds the veil lifted and the race running.)
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {createVehicleLoadGate} from '../src/vehicle-load-gate.js';
import {createRendererReadiness} from '../src/screen-readiness.js';
import {App} from '../src/app.js';
import {CARS} from '../src/config.js';
import {disposeTree} from '../src/world.js';
import * as scenario from './scenarios/vehicle-load-no-hang.mjs';

let checks = 0;
const check = (value, message) => {assert.ok(value, message);checks++;};
const same = (actual, expected, message) => {assert.deepEqual(actual, expected, message);checks++;};
const flush = async () => {for (let i = 0; i < 12; i++) await Promise.resolve();};
const missing = () => Promise.reject(new Error('fetch for "/assets/models/car-concept.glb" responded with 404: Not Found'));
// A loaded licensed model: a factory that builds a small group with the parts a car body carries.
const heroFactory = () => () => {
  const group = new THREE.Group();
  Object.assign(group.userData, {wheels: [], size: {width: 2, length: 4.8, height: 1.3}});
  return group;
};
// A loader that fails `failures` times, then gives the model.
function loader(failures) {
  const counted = {calls: 0};
  counted.load = () => {counted.calls++;return counted.calls <= failures ? missing() : Promise.resolve(heroFactory());};
  return counted;
}
function gateWith(failures) {
  const hero = loader(failures), warnings = [];
  const assets = createVehicleAssets({loadHero: hero.load});
  return {hero, warnings, assets, gate: createVehicleLoadGate({assets, warn: line => warnings.push(line)})};
}

// 1 and 2. A rival whose model never loads.
{
  const {hero, warnings, assets, gate} = gateWith(Infinity);
  same(gate.prepare('falcone_heritage', {standIn: true}), 'loading', 'the first frame starts the load and waits for it');
  await flush();
  same(hero.calls, 1, 'one load is asked for');
  same(assets.status('falcone_heritage'), 'error', 'the load failed');
  same(gate.prepare('falcone_heritage', {standIn: true}), 'loading', 'the frame after the failure starts the one retry and waits');
  await flush();
  same(hero.calls, 2, 'the retry is a second load');
  same(gate.prepare('falcone_heritage', {standIn: true}), 'stand-in', 'after the failed retry the rival stands in and the picture goes on');
  for (let frame = 0; frame < 30; frame++) same(gate.prepare('falcone_heritage', {standIn: true}), 'stand-in', 'later frames keep the stand-in');
  await flush();
  same(hero.calls, 2, 'the model is tried twice in all, not once a frame');
  same(warnings.length, 1, 'the failure is written to the console once');
  check(warnings[0].includes('Falcone Heritage') && warnings[0].includes('stand-in') && warnings[0].includes('404'),
    'the console line names the car, the stand-in and the reason: ' + warnings[0]);
  same(gate.standIns(), ['falcone_heritage'], 'the gate lists the stood-in model');
  same(assets.error('falcone_heritage'), 'fetch for "/assets/models/car-concept.glb" responded with 404: Not Found', 'the loader keeps the reason');
  same(assets.error('falcone_f42'), null, 'a ready model has no failure');
  same(assets.create('falcone_heritage'), null, 'the loader itself still never substitutes a body for a failed model');
  const body = gate.body('falcone_heritage', {color: 0xbfcace, accent: 0x142a36});
  check(body.isGroup && body.name === 'Stand-in for falcone_heritage', 'the stand-in is a whole vehicle named for the car it stands in for');
  same([body.userData.vehicleKey, body.userData.vehicleSource], ['falcone_heritage', 'stand-in'], 'it keeps the car\'s key, so sockets and kits find the car, and says it stands in');
  same(body.userData.paint.color.getHex(), 0xbfcace, 'the stand-in wears the rival\'s colours');
  check(body.userData.wheels.length === 4 && body.userData.damagePrepared && body.userData.size.length > 4,
    'the stand-in is the plain sedan, with its wheels, size and damage ready like any body');
  const own = gate.body('falcone_heritage');
  same(own.userData.paint.color.getHex(), CARS.falcone_heritage.color, 'without a rival paint the stand-in wears the car\'s own colour');
  disposeTree(body);disposeTree(own);
}

// 3. The player's own car keeps its message and its RETRY CAR button.
{
  const {hero, warnings, assets, gate} = gateWith(2);
  same(gate.prepare('aurora_gt'), 'loading', 'the player\'s own car starts its load');
  await flush();
  same(gate.prepare('aurora_gt'), 'loading', 'and is retried once on its own');
  await flush();
  same(hero.calls, 2, 'two loads');
  same(gate.prepare('aurora_gt'), 'error', 'after the retry fails the player\'s own car is an error, never a stand-in');
  same(gate.prepare('aurora_gt'), 'error', 'and it is not tried again by itself');
  same(warnings, [], 'the player\'s own car has its message on screen instead of a console line');
  same(gate.standIns(), [], 'nothing stood in');

  // The real readiness controller shows the message and the button for this state.
  const errorNodes = {strong: {textContent: ''}, span: {textContent: ''}, button: {textContent: ''}};
  const ui = {view3d: {dataset: {}, classList: {add() {}}}, 'renderer-loading': {hidden: false, lastChild: {textContent: ''}},
    'renderer-error': {hidden: true, querySelector: selector => errorNodes[selector]}, 'start-engine': {disabled: true}};
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key)};
  globalThis.window ??= new EventTarget();globalThis.window.location ??= {search: ''};globalThis.Element ??= class {};globalThis.cancelAnimationFrame ??= () => {};
  const app = new App(), owner = {};
  const renderer = {prepareVehicle(key, options) {
    const status = gate.prepare(key, options);
    ui.view3d.dataset.vehicleKey = key;ui.view3d.dataset.vehicleAsset = status;
    if (status !== 'ready') app.holdVisualReadiness(owner);
    return status === 'ready';
  }, retryVehicle() {return this.prepareVehicle(ui.view3d.dataset.vehicleKey, {retry: true});}, dispose() {}};
  const controller = createRendererReadiness({app, ui, choices: {car: 'aurora_gt', startStage: 0}, profile: () => app.profile, isDisposed: () => false,
    importRenderer: async () => ({attachRenderer() {app.claimVisualReadiness(owner);return renderer;}}), reportError() {}});
  app.menuCar = 'aurora_gt';
  await controller.ensureRenderer();await flush();
  controller.syncRendererReadiness(app.duel.state);
  check(ui['renderer-loading'].hidden && !ui['renderer-error'].hidden, 'the veil is down and the error is up, not "PREPARING THE ROAD" for good');
  same(errorNodes.strong.textContent, "The car couldn't load.", 'the message says the car could not load');
  same(errorNodes.button.textContent, 'RETRY CAR ↗', 'and offers a retry');
  check(ui['start-engine'].disabled, 'START waits for a car that is there');
  // RETRY CAR: the model is tried again, and this time it loads.
  same(renderer.retryVehicle(), false, 'a hand retry starts a new load');
  same(assets.status('aurora_gt'), 'loading', 'the hand retry is loading');
  await flush();
  same(hero.calls, 3, 'the hand retry is a third load');
  same(gate.prepare('aurora_gt'), 'ready', 'the hand retry\'s model is ready');
  controller.syncRendererReadiness(app.duel.state);
  check(ui['renderer-error'].hidden, 'the message goes once the car has loaded');
  controller.dispose();app.dispose();
}

// 4. A model that loads on its retry, and a model that is always ready.
{
  const {hero, warnings, gate} = gateWith(1);
  gate.prepare('falcone_heritage', {standIn: true});await flush();
  gate.prepare('falcone_heritage', {standIn: true});await flush();
  same(gate.prepare('falcone_heritage', {standIn: true}), 'ready', 'a model that loads on its retry is drawn as itself');
  same([hero.calls, warnings, gate.standIns()], [2, [], []], 'with no stand-in and no console line');
  const body = gate.body('falcone_heritage');
  same(body.userData.vehicleSource, 'licensed', 'its body is its own model');
  same(gate.prepare('falcone_f42', {standIn: true}), 'ready', 'a model built in code is ready at once');
  same(gate.body('falcone_f42').userData.vehicleSource, 'classic', 'and is drawn as itself');
  same(hero.calls, 2, 'a ready model is never asked for');
}

// 5. The renderer is wired to the gate.
{
  const source = await readFile(new URL('../src/render3d.js', import.meta.url), 'utf8');
  check(/const vehicleLoads=createVehicleLoadGate\(\{assets:vehicleAssets\}\),vehicleBody=vehicleLoads\.body;/.test(source), 'the renderer makes one gate over its vehicle assets');
  const prepare = source.slice(source.indexOf('function prepareVehicle('), source.indexOf('const traffic = [];'));
  check(prepare.includes('vehicleLoads.prepare(key,{retry,finish,standIn})'), 'prepareVehicle asks the gate');
  check(/if\(status==='stand-in'\)\{[^}]*return true;\}/.test(prepare) && prepare.indexOf("'stand-in'") < prepare.indexOf('holdVisualReadiness'),
    'a stand-in returns before the visual gate is held, so the first frame comes');
  check(source.includes('prepareVehicle(rivalCarKey,{standIn:true})'), 'the rival may stand in');
  check(/if\(key!==carKey&&!prepareVehicle\(key,\{standIn:true\}\)\)/.test(source), 'the other racers may stand in');
  check(source.includes('prepareVehicle(jobVehicleLook(actor),{standIn:true})'), 'a job\'s cars may stand in');
  check(source.includes('if(!prepareVehicle(carKey,{finish:modelFinish}))'), 'the player\'s own car asks without standIn');
  check(source.includes('vehicleBody(rivalCarKey,{') && source.includes('const mesh=vehicleBody(carKey,{color:paint?.color')
    && source.includes('const mesh=vehicleBody(jobVehicleLook(actor),'), 'the rival, the other racers and the job cars are built through the stand-in-aware body');
  same((source.match(/vehicleAssets\.create\(/g) || []).length, 2, 'only the player\'s own car and its ghost are built straight from the loader');
}

// 6. The browser scenario's page programs.
{
  for (const name of ['failModel', 'startRace', 'raceRunning', 'readClock']) {
    check(typeof scenario[name] === 'string', `${name} is a page program`);
    new Function(`return (${scenario[name].trim().replace(/;$/, '')})`);checks++;
  }
  // Run the fault in a small page: it answers only the model's file with a 404, counts it, and passes the rest through.
  const passed = [];
  const page = {location: {href: 'http://127.0.0.1:5199/tools/menu-check.html'}, fetch: async input => {passed.push(String(input?.url ?? input));return new Response('ok');}};
  page.window = page;
  new Function('window', 'location', 'Response', 'URL', scenario.failModel)(page, page.location, Response, URL);
  const model = await page.fetch('/assets/models/car-concept.glb');
  const request = await page.fetch({url: 'http://127.0.0.1:5199/assets/models/car-concept.glb'});
  const other = await page.fetch('/assets/models/wasteland/convoy-tanker.glb');
  same([model.status, request.status, other.status], [404, 404, 200], 'only the Heritage\'s model file is answered with a 404');
  same(page.__failedModelLoads, 2, 'each failed request is counted');
  same(passed, ['/assets/models/wasteland/convoy-tanker.glb'], 'every other request goes through untouched');
  // The scenario's steps, against a page that reports the race running with the rival standing in.
  const sent = [], shots = [], view = {status: 'racing', clock: 2, rival: 'falcone_heritage', veilHidden: true, errorHidden: true, standIns: 'falcone_heritage', tries: 2};
  let clockReads = 0;
  await scenario.run({
    warnings: ['The Falcone Heritage model could not be loaded after a second try (404), so it is drawn as a plain stand-in body and the game goes on.'],
    command: async (method, params) => sent.push([method, params?.source === scenario.failModel]),
    navigate: async path => same(path, '/tools/menu-check.html', 'the scenario opens the QA menu, whose storage is in memory'),
    waitFor: async source => {new Function(`return (${source})`);},
    evaluate: async source => {
      new Function(`return (${source})`);
      if (source === 'window.__failedModelLoads') return 0;
      if (source === scenario.readClock) return {...view, clock: view.clock + clockReads++ * 1.5};
      return true;
    },
    screenshot: async name => shots.push(name),
  });
  same(sent[0], ['Page.addScriptToEvaluateOnNewDocument', true], 'the fault is put in the page before the game loads');
  same(shots, ['race-with-stand-in-rival'], 'the scenario takes its picture of the race with the stand-in rival');
}

console.log(`Vehicle load no hang: ${checks} retry, stand-in, console, own-car message, wiring and scenario checks passed.`);
