import {digStepControls, readMachineInput} from '../src/machines/input.js';
import {machineInstructionName} from '../src/machines/controls-view.js';
import {finishControlInstructions} from '../src/control-text.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Group, Texture, TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CONTROLLER_INPUT_STORAGE_KEY, MENU_BACK} from '../src/input-setup.js';
import {readFile} from 'node:fs/promises';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {keyboardAction} from '../src/input-contexts.js';
import {closeDigSandbox,createDigSandbox,createPendingDigActions,DIG_HEAP,digSandboxMachineState,sendBorer,stepDigSandbox,switchDigMachine,teachBorerForCheck} from '../src/machines/dig-sandbox.js';
import {machineLoadVolume} from '../src/machines/tools.js';
import {machineToolPosition} from '../src/machines/machine.js';
import {machineDefinition} from '../src/machines/content/machines.js';
import {PLANT_CONTENT} from '../src/machines/content/plant.js';
import {scablandsGroundEdit,scablandsNaturalHeightAt} from '../src/world/scablands-ground.js';
import {MACHINE_SOUND_CUES} from '../src/machines/view.js';
import {DIG_MACHINE_TONES,SOUND_BANK} from '../src/sound-bank.js';
import {page as digScenarioPage} from './scenarios/the-dig.mjs';

const {gateDigKey, startTheDig} = await import('../src/machines/dig-game.js');
for (const type of ['keydown', 'keyup']) {
  for (const code of ['KeyW', 'KeyE', 'Space', 'KeyV', 'Escape', 'Digit1', 'KeyM']) {
    let stopped = false;
    gateDigKey({type, code, stopImmediatePropagation() { stopped = true; }});
    assert.equal(stopped, type === 'keydown' && code !== 'KeyM', `${type} ${code} follows the Dig input gate`);
  }
}
{
  const held = new Set();
  let digOpen = false;
  const send = (type, code) => {
    let stopped = false;
    const event = {type, code, stopImmediatePropagation() { stopped = true; }};
    if (digOpen) gateDigKey(event);
    if (!stopped) type === 'keydown' ? held.add(code) : held.delete(code);
  };
  send('keydown', 'KeyW');
  assert.ok(held.has('KeyW'), 'the game sees a key held before the Dig opens');
  digOpen = true;
  send('keyup', 'KeyW');
  assert.ok(!held.has('KeyW'), 'a release in the Dig clears the key held beneath');
  send('keydown', 'KeyA');
  assert.ok(!held.has('KeyA'), 'a key pressed in the Dig never reaches the game beneath');
  send('keyup', 'KeyA');
  assert.ok(!held.has('KeyA'), 'the game beneath still has no held key after release');
}
// A failed renderer must leave neither the overlay nor either mapping listener behind.
{
  const originals = {document: globalThis.document, window: globalThis.window, localStorage: globalThis.localStorage};
  const listeners = new Map(), nodes = [];
  let reads = 0;
  const makeNode = () => ({style:{}, append() {}, after() {}, setAttribute() {}, remove() { this.removed = true; },
    querySelector() { return makeNode(); }});
  globalThis.document = {createElement: makeNode, body:{append(node) { nodes.push(node); }}};
  globalThis.window = {addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); }};
  globalThis.localStorage = {getItem() { reads++; return null; }, setItem() {}};
  try {
    const failure = new Error('renderer failed');
    await assert.rejects(startTheDig({createRenderer() { throw failure; }}), error => error === failure);
    assert.equal(nodes[0].removed, true, 'failed start removes its host');
    assert.equal(listeners.has('storage'), false, 'failed start removes its storage listener');
    const before = reads;
    const {saveControllerBinding} = await import('../src/input-setup.js');
    // The writer now reads and verifies its own storage. Count only reads
    // from listeners asked to refresh the Dig's storage.
    const written = new Map();
    const writer = {getItem: key => written.get(key) ?? null,
      setItem: (key, value) => written.set(key, value)};
    assert.equal(saveControllerBinding('test', 'machine.swing', {kind:'axis', index:0, center:0, positive:1, negative:-1}, writer), true);
    assert.equal(reads, before, 'failed start stays detached when general setup changes');
  } finally {
    for (const [name, value] of Object.entries(originals)) {
      if (value === undefined) delete globalThis[name]; else globalThis[name] = value;
    }
  }
}

// Stub the browser and the model requests while running the real mounted Dig.
async function withDigPage(run) {
  const saved = new Map(), hosts = [], frames = new Map(), pads = [], nodes = [];
  const originals = Object.fromEntries(['document', 'window', 'navigator', 'localStorage', 'devicePixelRatio',
    'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', '__theDigGroundMemory', '__theDigRoadMemory', '__theDigPlantMemory']
    .map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const set = (name, value) => Object.defineProperty(globalThis, name, {value, configurable: true, writable: true});
  function node(tag) {
    const children = new Map(), events = new EventTarget();
    const element = {tag, style: {}, dataset: {}, append() {}, after() {}, setAttribute() {}, clientWidth: 800, clientHeight: 600,
      getContext: () => ({clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, stroke() {}, fillRect() {}}),
      remove() { this.removed = true; },
      addEventListener: events.addEventListener.bind(events),
      dispatchEvent: events.dispatchEvent.bind(events),
      querySelector(selector) {
        if (!children.has(selector)) children.set(selector, node());
        return children.get(selector);
      },
    };
    nodes.push(element);
    return element;
  }
  const document = new EventTarget();
  document.createElement = node;
  document.body = {append: host => hosts.push(host)};
  set('document', document);
  set('window', new EventTarget());
  set('navigator', {getGamepads: () => pads});
  set('localStorage', {getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value)});
  set('__theDigGroundMemory', {});
  set('__theDigRoadMemory', {});
  set('__theDigPlantMemory', {});
  set('devicePixelRatio', 1);
  set('ResizeObserver', class { observe() {} disconnect() {} });
  let nextFrame = 0;
  set('requestAnimationFrame', callback => { frames.set(++nextFrame, callback); return nextFrame; });
  set('cancelAnimationFrame', id => frames.delete(id));
  let now = performance.now();
  function frame() {
    now = Math.max(performance.now(), now + 20);
    for (const [id, callback] of [...frames]) { frames.delete(id); callback(now); }
  }
  const renderer = {shadowMap: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() { this.disposed = true; }};
  const app = {
    inputContext: null, setInputContext(context) { this.inputContext = context; },
    menuNavigation: {active: true, sync() { this.active = app.inputContext !== 'machine'; }},
    controllerSetup: {open: false, show() { this.open = true; }},
  };
  const scene = new Group();
  for (const name of ['excavator', 'dump-truck', 'trencher', 'drill-rig', 'dozer', 'borer', 'roller', 'paver',
    'loader', 'mixer-truck', 'crusher', 'conveyor', 'conveyor-end', 'batch-plant', 'formwork-1']) {
    const group = new Group(); group.name = name; scene.add(group);
  }
  const originalTexture = TextureLoader.prototype.load, originalModel = GLTFLoader.prototype.loadAsync;
  TextureLoader.prototype.load = () => new Texture();
  GLTFLoader.prototype.loadAsync = () => Promise.resolve({scene: scene.clone(true)});
  const keyboard = (type, code) => document.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {code}));
  try {
    await run({app, renderer, pads, saved, hosts, frame, frames, keyboard, scene, nodes});
  } finally {
    TextureLoader.prototype.load = originalTexture;
    GLTFLoader.prototype.loadAsync = originalModel;
    closeDigSandbox();
    for (const [name, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name];
    }
  }
}

await test('a failure after taking machine input frees the yard and the renderer', () => withDigPage(async ({app, renderer, hosts}) => {
  const failure = new Error('ground setup failed after the machine took input');
  renderer.setPixelRatio = () => {
    assert.equal(app.inputContext, 'machine');
    assert.equal(app.menuNavigation.active, false);
    throw failure;
  };
  await assert.rejects(startTheDig({app, createRenderer: () => renderer}), error => error === failure);
  assert.equal(hosts[0].removed, true, 'a failed opening removes the layer');
  assert.equal(app.inputContext, null, 'a failed opening restores the yard input context');
  assert.equal(app.menuNavigation.active, true, 'the yard accepts menu inputs again');
  assert.equal(renderer.disposed, true, 'a failed opening releases the renderer');
}));

await test('a model rejection removes the layer and enables the yard menu', () => withDigPage(async ({app, renderer, hosts}) => {
  const failure = new Error('yard model request failed');
  GLTFLoader.prototype.loadAsync = () => Promise.reject(failure);
  await assert.rejects(startTheDig({app, createRenderer: () => renderer}), error => error === failure);
  assert.equal(hosts[0].removed, true);
  assert.equal(app.inputContext, null);
  assert.equal(app.menuNavigation.active, true);
  assert.equal(renderer.disposed, true);
}));

await test('Back works on the first loading frames, without replaying the opening press',
  () => withDigPage(async ({app, renderer, pads, hosts, frame, frames, scene}) => {
    const back = {pressed: true, value: 1};
    const pad = {id: 'Test wheel', index: 0, connected: true, mapping: '', axes: [], buttons: [back]};
    pads.push(pad);
    app.controllerSetup.bindingsFor = () => ({[MENU_BACK]: {kind: 'button', index: 0}});
    let finishLoading;
    const pending = new Promise(resolve => { finishLoading = resolve; });
    GLTFLoader.prototype.loadAsync = () => pending;
    let exits = 0;
    const opening = startTheDig({app, createRenderer: () => renderer, onExit: () => { exits++; }});
    try {
      assert.ok(frames.size, 'input is scheduled while the models are still loading');
      frame();
      assert.equal(exits, 0, 'holding the opener cannot close the machine');
      back.pressed = false; back.value = 0; frame();
      back.pressed = true; back.value = 1; frame();
      back.pressed = false; back.value = 0; frame();
      assert.equal(exits, 1, 'a complete new tap during loading closes the machine once');
      assert.equal(hosts[0].removed, true);
    } finally {
      finishLoading({scene});
      const result = await opening;
      result?.stop();
    }
  }));

await test('the borer takes the device selected in setup as soon as setup closes',
  () => withDigPage(async ({app, renderer, pads, saved, frame, keyboard}) => {
    const old = {id: 'Old rig control', index: 0, connected: true, mapping: '', axes: [0, 0, 0, 0], buttons: []};
    const next = {...old, id: 'New rig control', index: 1, axes: [0, 0, 0, 0]};
    pads.push(old, next);
    saved.set(CONTROLLER_INPUT_STORAGE_KEY, JSON.stringify({machineDeviceId: old.id, devices: {}}));
    const dig = await startTheDig({app, createRenderer: () => renderer});
    try {
      frame();
      for (let step = 0; step < 5; step++) {
        keyboard('keydown', 'KeyQ'); keyboard('keyup', 'KeyQ'); frame();
      }
      assert.equal(dig.simulation.activeMachine, 'borer');
      dig.host.querySelector('[data-setup]').dispatchEvent(new Event('click'));
      frame();
      const before = dig.simulation.borer;
      app.controllerSetup.selectedDevice = next;
      app.controllerSetup.open = false;
      next.axes[1] = -.8;
      frame();
      const after = dig.simulation.borer;
      assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 0,
        'the newly selected device drives without a storage event on the first frame after setup');
    } finally { dig.stop(); }
  }));

await test('the mounted loader changes its pile hint and controls after a rebind or disconnect',
  () => withDigPage(async ({app, renderer, pads, frame, keyboard}) => {
    app._switches = () => ({enabled: name => name === 'wasteland-town'});
    const wheel = {id: 'Test wheel', index: 0, connected: true, mapping: '', axes: [0],
      buttons: Array.from({length: 8}, () => ({pressed: false, value: 0}))};
    let bindings = {'car.throttle': {kind: 'axis', index: 0, center: 0, positive: 1},
      'car.boost': {kind: 'button', index: 4}};
    app.controllerSetup.bindingsFor = id => id === wheel.id ? bindings : undefined;
    const dig = await startTheDig({app, createRenderer: () => renderer});
    try {
      const tap = code => { keyboard('keydown', code); keyboard('keyup', code); frame(); };
      for (let index = 0; index < 8; index++) tap('KeyQ');
      assert.equal(dig.simulation.activeMachine, 'loader');
      const plant = dig.simulation.plant;
      const pile = plant.layout.sandPile;
      Object.assign(plant.loader.machine, {x: pile.x + PLANT_CONTENT.loader.reachM + .5,
        z: pile.z, heading: -Math.PI / 2, speedMps: 0});
      plant.loader.lift = 0;
      const message = dig.host.querySelector('.the-dig-message');
      const card = dig.host.querySelector('.the-dig-controls').querySelector('.the-dig-control-content');
      keyboard('keydown', 'Space'); frame(); keyboard('keyup', 'Space');
      assert.equal(message.textContent, 'Push into the pile with W to fill the bucket.');
      assert.match(card.innerHTML, /W \/ S/);

      pads.push(wheel);
      wheel.buttons[4] = {pressed: true, value: 1};
      frame();
      assert.equal(message.textContent, 'Use Accelerator to push into the pile and fill the bucket.');
      assert.match(card.innerHTML, /Accelerator/);
      assert.match(card.innerHTML, /No control is set for “Steer left and right” on this device yet\. Set one in Controls\./);
      bindings = {...bindings, 'machine.driveForward': {kind: 'button', index: 6}};
      frame();
      assert.equal(message.textContent, 'Use Wheel button 7 to push into the pile and fill the bucket.');
      assert.match(card.innerHTML, /Wheel button 7/);
      pads.length = 0;
      frame();
      assert.equal(message.textContent, 'Push into the pile with W to fill the bucket.');
      assert.match(card.innerHTML, /W \/ S/);
    } finally { dig.stop(); }
  }));

for (const cue of [...Object.values(MACHINE_SOUND_CUES), ...Object.keys(DIG_MACHINE_TONES)]) {
  assert.ok(SOUND_BANK[cue], `the Dig's machine cue ${cue} exists in the sound bank`);
  assert.equal(SOUND_BANK[cue].flag, 'the-dig', `${cue} is available with the Dig switch`);
  assert.ok(SOUND_BANK[cue].file || SOUND_BANK[cue].layers?.length, `${cue} has sound to play`);
}

for (const expression of Object.values(digScenarioPage)) {
  assert.doesNotThrow(() => new Function(`return ${expression};`), 'Dig browser expression parses');
}

// The simulation emits literal event names plus one cue per drill material.
for (const file of ['borer.js', 'dig-sandbox.js', 'drill.js', 'roads.js']) {
  const source = await readFile(new URL(`../src/machines/${file}`, import.meta.url), 'utf8');
  for (const match of source.matchAll(/cue:\s*['"]([^'"]+)['"]/g))
    assert.ok(DIG_MACHINE_TONES[match[1]], `${file} cue ${match[1]} has a playable recipe`);
}
const gameSource = await readFile(new URL('../src/machines/dig-game.js', import.meta.url), 'utf8');
for (const match of gameSource.matchAll(/(?:drillSounds|roadSounds|borerSounds)\.play\(\s*['"]([^'"]+)['"]/g))
  assert.ok(DIG_MACHINE_TONES[match[1]], `Dig player cue ${match[1]} has a playable recipe`);
for (const material of ['clay', 'gravel', 'rock'])
  assert.ok(DIG_MACHINE_TONES[`drill-${material}`], `${material} has a drill sound`);

const flags=enabled=>({enabled:name=>name==='the-dig'&&enabled});
const home=featureFlags=>yardHomeScreen({profile:{wasteland:{}},playerName:'Test',escapeHTML:value=>String(value),featureFlags});
assert.doesNotMatch(home(flags(false)),/yard-the-dig|THE DIG/,'the yard must not show THE DIG when its switch is off');
assert.match(home(flags(true)),/data-action="yard-the-dig">THE DIG/,'the enabled yard shows its entry');
const router=await readFile(new URL('../src/screen-router.js',import.meta.url),'utf8');
assert.match(router,/import\('\.\/machines\/dig-game\.js'\)/,'the renderer and machine game load only after entry');

const dt=1/60, pressed=(key,mode)=>digStepControls('excavator', mode, readMachineInput({[key]:true})).controls;
const turnRight=stepDigSandbox({...createDigSandbox({seed:9}),activeMachine:'dumpTruck',mode:'drive'},{controls:{forward:1,steer:1}},1);
assert.ok(turnRight.haul.machines.dumpTruck.heading<0,'D steers to the right on screen, which is a falling heading when facing +z');
const pending=createPendingDigActions();
for(const edge of ['load','machine','camera','mode']){pending.push(edge);
  assert.equal(pending.consume(edge),true,`${edge} survives a rendered frame with no fixed step`);
  assert.equal(pending.consume(edge),false,`${edge} is consumed only once`);
}
assert.equal(keyboardAction('machine','Tab'),'machine-mode-toggle');
assert.equal(keyboardAction('machine','KeyQ'),'machine-switch');
let sim=createDigSandbox({seed:417});
assert.equal(sim.mode,'work','the excavator starts ready to work, so the first key press moves the arm');
assert.equal(sim.ground.cut({x:0,z:120,radius:2},-10).reason,'The Dome is built here. Dig around it.',
  'reserved Dome ground refuses the cut with a plain sentence');
const tipNow=state=>machineToolPosition(machineDefinition('excavator'),digSandboxMachineState(state,'excavator'),'bucket');
const beforeHeight=sim.ground.heightAt(DIG_HEAP.x,DIG_HEAP.z);
for(let i=0;i<126;i++)sim=stepDigSandbox(sim,{controls:{swing:1}},dt);
const heapTip=tipNow(sim);
assert.ok(Math.hypot(heapTip.x-DIG_HEAP.x,heapTip.z-DIG_HEAP.z)<1.4,
  `a 90 degree swing reaches the heap without track movement (${heapTip.x}, ${heapTip.z})`);
let lowered=0;
while(tipNow(sim).y>sim.ground.heightAt(tipNow(sim).x,tipNow(sim).z)+.05&&lowered++<300)sim=stepDigSandbox(sim,{controls:{boom:-1}},dt);
assert.ok(lowered<300,'lowering the boom brings the bucket tip to ground height');
assert.ok(lowered>10,'the bucket starts well above the ground, so lowering it is a real step');
for(const toolDefinition of [machineDefinition('excavator').tools.bucket,machineDefinition('trencher').tools.chain])
  assert.ok(toolDefinition.radiusM>=Math.SQRT1_2,'a digging tool always covers a sample of the 1 m ground grid, so there are no dead spots');
let high=createDigSandbox({seed:417});
const highResult=stepDigSandbox(high,{action:'dig'},dt);
assert.equal(highResult.excavatedM3,0,'Space does not dig while the bucket is above the ground');
assert.match(highResult.lastMessage,/Lower the boom/,'the raised bucket gives a plain lowering instruction');
const repeated=stepDigSandbox(highResult,{action:'dig'},dt);
assert.ok(repeated.events.some(event=>event.type==='machine-message' && event.message===highResult.lastMessage), 'The same instruction is emitted again.');
high={...high,haul:{...high.haul,machines:{...high.haul.machines,
  excavator:{...high.haul.machines.excavator,load:{topsoil:machineDefinition('excavator').tools.bucket.capacityM3}}}}};
const fullResult=stepDigSandbox(high,{action:'dig'},dt);
assert.equal(fullResult.excavatedM3,0,'a full bucket takes no more soil');
assert.match(fullResult.lastMessage,/bucket is full/,'a full bucket tells the player to load it');
let truckSide=createDigSandbox({seed:417});
for(let i=0;i<126;i++)truckSide=stepDigSandbox(truckSide,{controls:{swing:-1}},dt);
for(let i=0;i<54;i++)truckSide=stepDigSandbox(truckSide,{controls:{boom:-1}},dt);
for(let i=0;i<150;i++)truckSide=stepDigSandbox(truckSide,{action:'dig'},dt);
assert.ok(truckSide.excavatedM3<.1,'the truck-side cut removes only a little ground');
assert.equal(truckSide.lastMessage,'The bucket has reached the bottom here. Swing the bucket to fresh dirt.');
const work=digStepControls('excavator', 'work', readMachineInput()).controls;
const beforeDigTip=tipNow(sim);
const heightBeforeDig=sim.ground.heightAt(beforeDigTip.x,beforeDigTip.z);
for(let i=0;i<360;i++)sim=stepDigSandbox(sim,{controls:work,action:'dig'},dt);
assert.ok(sim.excavatedM3>0,'holding the excavator dig input removes real ground');
assert.notEqual(sim.ground.heightAt(beforeDigTip.x,beforeDigTip.z),heightBeforeDig,'the Scablands height layer records the cut');
assert.ok(machineLoadVolume(sim.haul.machines.excavator)>0,'the bucket holds excavated material');
const bucketBefore=machineLoadVolume(sim.haul.machines.excavator);
for(let i=0;i<40;i++)sim=stepDigSandbox(sim,{controls:{boom:1}},dt);
for(let i=0;i<252;i++)sim=stepDigSandbox(sim,{controls:{swing:-1}},dt);
const truckTip=tipNow(sim),truckAtLoad=sim.haul.machines.dumpTruck,bed=machineDefinition('dumpTruck').tools.bed;
assert.ok(Math.abs(truckTip.x-truckAtLoad.x)<=bed.widthM/2&&Math.abs(truckTip.z-truckAtLoad.z-bed.centerZ)<=bed.lengthM/2,
  `swinging back across reaches inside the truck bed without driving (${truckTip.x}, ${truckTip.z})`);
sim=stepDigSandbox(sim,{controls:work,action:'load'},dt);
assert.ok(sim.loadedM3>0,'the excavator loads the nearby truck');
assert.ok(machineLoadVolume(sim.haul.machines.dumpTruck)>0,'the truck carries the transferred material');
assert.ok(Math.abs(bucketBefore-machineLoadVolume(sim.haul.machines.excavator)-sim.loadedM3)<1e-5,
  'loading conserves material between the bucket and truck');
let miss=createDigSandbox({seed:417});
miss={...miss,haul:{...miss.haul,machines:{...miss.haul.machines,
  excavator:{...miss.haul.machines.excavator,load:{topsoil:.4}},dumpTruck:{...miss.haul.machines.dumpTruck,x:100}}}};
const spillTip=machineToolPosition(machineDefinition('excavator'),miss.haul.machines.excavator,'bucket');
const spillHeight=miss.ground.heightAt(spillTip.x,spillTip.z);
miss=stepDigSandbox(miss,{action:'load'},dt);
assert.ok(miss.haul.spilledVolumeM3>0,'a bucket outside the real bed spills its load');
assert.notEqual(miss.ground.heightAt(spillTip.x,spillTip.z),spillHeight,'missed dirt stays on the ground');
assert.match(miss.lastMessage,/spilled on the ground/,'the miss tells the player where the dirt went');

sim=switchDigMachine(sim);assert.equal(sim.activeMachine,'dumpTruck','Q selects the truck');
for(let i=0;i<90;i++)sim=stepDigSandbox(sim,{controls:pressed('KeyW','drive')},dt);
const truck=machineToolPosition(machineDefinition('dumpTruck'),sim.haul.machines.dumpTruck,'bed'),truckHeight=sim.ground.heightAt(truck.x,truck.z);
sim={...sim,mode:'work'};
let highestBed=0;for(let i=0;i<100;i++){sim=stepDigSandbox(sim,{controls:{},action:'tip'},dt);highestBed=Math.max(highestBed,sim.haul.machines.dumpTruck.bedAngle);}
assert.ok(sim.tippedM3>0,'the loaded truck tips a real heap');
assert.equal(sim.lastMessage,'The load is tipped. Fill the truck again.');
assert.ok(highestBed>=.4,'the bed really lifts while tipping');
assert.notEqual(sim.ground.heightAt(truck.x,truck.z),truckHeight,'tipped material lands behind the truck and changes the ground');
const retained=machineLoadVolume(sim.haul.machines.excavator)+machineLoadVolume(sim.haul.machines.dumpTruck);
assert.ok(Math.abs(sim.excavatedM3-sim.tippedM3-retained)<1e-4,'excavated material is conserved through loading and tipping');

sim=switchDigMachine(sim);assert.equal(sim.activeMachine,'trencher','Q selects the trencher');
sim={...sim,mode:'drive'};
for(let i=0;i<100;i++)sim=stepDigSandbox(sim,{controls:pressed('KeyW','drive')},dt);
const trenchState=sim.trencher;
sim={...sim,mode:'work'};
for(let i=0;i<240;i++)sim=stepDigSandbox(sim,{controls:pressed('KeyW','drive'),action:'trench'},dt);
assert.ok(sim.trencher.cutVolumeM3>0,'the moving trencher cuts a real ditch');
assert.ok(sim.trencher.ridgeLooseVolumeM3>=sim.trencher.cutVolumeM3*1.25-1e-5,
  `the cut material is deposited in a ridge beside the ditch (${sim.trencher.cutVolumeM3} cut, ${sim.trencher.ridgeLooseVolumeM3} ridge)`);
assert.ok(sim.ground.chunkCount>0,'the sandbox has persistent edited ground');
assert.equal(trenchState.machine.timeSeconds>0,true,'the machine state advances in fixed simulation time');
const emptyTruck={...createDigSandbox({seed:21,playerId:'empty-bed'}),activeMachine:'dumpTruck',mode:'work'};
assert.ok(stepDigSandbox(emptyTruck,{controls:{},action:'tip'},.5).haul.machines.dumpTruck.bedAngle>0,'the bed lifts with no load, so the control always answers');
const otherPlayer=createDigSandbox({seed:417,playerId:'someone-else'});
assert.equal(otherPlayer.ground.heightAt(truck.x,truck.z),scablandsNaturalHeightAt(truck.x,truck.z),'another player starts with their own untouched ground');
closeDigSandbox();
assert.equal(scablandsGroundEdit.heightAt(truck.x,truck.z),scablandsNaturalHeightAt(truck.x,truck.z),'leaving the yard hands the Scablands back with its natural ground');
const savedHeight=sim.ground.heightAt(truck.x,truck.z);
const nextVisit=createDigSandbox({seed:417});
assert.equal(nextVisit.ground.heightAt(truck.x,truck.z),savedHeight,'edited ground remains in memory across sandbox visits');
console.log('THE-DIG headless inputs passed: dig, load, drive, tip, trench, material conservation and switch-gated entry.');

await test('an unassigned machine instruction names the task', () => {
  const text = finishControlInstructions(`Press ${machineInstructionName('slow')} for slow work.`);
  const fallback = finishControlInstructions(`Press ${machineInstructionName('machine-send')} to send the borer.`);
  assert.equal(fallback, 'No control is set for “Machine send” on this device yet. Set one in Controls.');
  assert.equal(text, 'No control is set for “Slow down” on this device yet. Set one in Controls.');
});

await test('the mounted Dig puts a missing lever instruction beside the button', () =>
  withDigPage(async ({app, renderer, pads, frame, keyboard, nodes}) => {
    const wheel = {id:'Proof wheel', mapping:'', index:0, connected:true, axes:[], buttons:[{pressed:false, value:0}]};
    const bindings = {'machine.work':{kind:'button', index:0}};
    app.controllerSetup.bindingsFor = id => id === wheel.id ? bindings : undefined;
    const dig = await startTheDig({app, createRenderer:() => renderer});
    try {
      for (let i = 0; i < 5; i++) { keyboard('keydown', 'KeyQ'); keyboard('keyup', 'KeyQ'); frame(); }
      const sim = dig.simulation;
      Object.assign(sim, teachBorerForCheck(sim));
      Object.assign(sim.borer, {x:0, y:0, z:0, heading:0});
      sim.ground = {...sim.ground, heightAt:(x, z) => z >= 1 && z <= 120 ? 10 : 0, refusal:() => null};
      Object.assign(sim, sendBorer(sim, {x:0, y:0, z:0, heading:0, distanceM:120, riseM:6, heights:[0, 6]}));
      assert.equal(sim.boreOrders.length, 1);
      frame();
      pads.push(wheel);
      wheel.buttons[0] = {pressed:true, value:1};
      frame();
      const lever = nodes.filter(node => node.tag === 'button' && !node.hidden).find(node =>
        /Take the lever|Not set/.test(node.textContent));
      assert.equal(lever?.textContent, 'Not set');
      assert.ok(nodes.some(node => node.tag === 'p' && !node.hidden &&
        node.textContent === 'No control is set for “Take the lever” on this device yet. Set one in Controls.'));
    } finally { dig.stop(); }
  }));
