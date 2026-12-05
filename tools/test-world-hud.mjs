import {controlKey} from '../src/control-text.js';
import assert from 'node:assert/strict';
import {createWorldHud, worldHudModel, worldHudStep} from '../src/world/world-hud.js';
import {EMBER_SCOOP, EMBER_RULE} from '../src/world/jobs/ember-rule.js';
import {stepCarry} from '../src/world/jobs/steps/carry.js';
import {boardLines, newHome} from '../src/world/open/home-rule.js';
import {HOME_WORDS} from '../src/world/open/content/home-ground.js';
import {createPretendPads} from './pretend-pads.mjs';

{
  const fire = {id:'test-fire', position:{x:0,z:0}};
  const step = {kind:'carry', ember:EMBER_RULE, destination:{position:{x:100,z:0}}, braziers:[fire]};
  const worldJob = {job:{steps:[step], stepIndex:0, stepState:{loaded:true, ember:0, out:true}}};
  const model = (x, speedKmh = 0) => worldHudModel({worldJob, player:{x,z:0}, speedKmh});
  assert.equal(model(60).line, 'Stop beside the fire for three seconds to relight the pot.');
  assert.notEqual(model(60.01).line, model(60).line);
  const view = {player:{position:{x:0,z:0}}, speedKmh:0};
  worldJob.job.stepState = stepCarry(step, worldJob.job.stepState, view, EMBER_SCOOP.seconds - .01).state;
  assert.equal(worldJob.job.stepState.out, true);
  assert.equal(model(0).line, 'Relighting: hold still.');
  assert.equal(model(0, 2).line, 'Stop beside the fire for three seconds to relight the pot.');
  assert.equal(model(20).line, 'Stop beside the fire for three seconds to relight the pot.');
  worldJob.job.stepState = stepCarry(step, worldJob.job.stepState, view, .01).state;
  assert.equal(worldJob.job.stepState.out, false);
  assert.notEqual(model(0).line, 'Relighting: hold still.');
}

const place = (id, x, z, name = id) => ({id, name, position: {x, z}});
{
  const step = {kind: 'onfoot', brand: true, hearth: place('hearth', 20, 0), places: [place('mast', 0, 0)]};
  const worldJob = {job: {steps: [step], stepIndex: 0, stepState: {brandBriefed: true, brandsUsed: 1, brandSeconds: 0}}};
  const model = () => worldHudModel({worldJob, player: {x: 3.4, z: 0}, onFoot: true});
  assert.equal(model().line, 'The brand is out. Relight it at the hearth or a lit lamp.');
  Object.assign(worldJob.job.stepState, {brandSeconds: 80, lightingLamp: 'mast', lightingSeconds: 1});
  assert.equal(model().line, 'Stay by the lamp.');
}
const target = place('tin-town', 10, 0, 'Tin Town');
const actors = [{id: 'raider', position: {x: 4, z: 0}}, {id: 'truck', position: {x: 3, z: 2}}];
const cases = [
  [{kind: 'reach', place: target}, 'Drive to Tin Town', target],
  [{kind: 'carry', load: 'ember', destination: target}, 'Carry ember to Tin Town', target],
  [{kind: 'chase', targetId: 'raider', actor: {id: 'raider'}}, 'Catch raider', actors[0]],
  [{kind: 'escort', actorId: 'truck', actor: {id: 'Big Bess'}, destination: target}, 'Keep Big Bess safe to Tin Town', target],
  [{kind: 'onfoot', places: [target], returnToCar: place('car', 0, 0)}, 'Walk to Tin Town', target],
  [{kind: 'heist', takeId: 'valve-key', zone: target, escapePlace: place('car', 0, 0)}, 'Take valve key', target],
  [{kind: 'rescue', people: [place('prospector', 6, 0)], home: target}, 'Rescue prospector', place('prospector', 6, 0)],
  [{kind: 'defend', place: target}, 'Defend Tin Town', target],
  [{kind: 'explore', finds: [place('flag', 8, 0, 'survey flag')]}, 'Find survey flag', place('flag', 8, 0, 'survey flag')],
];
for (const [step, line, expectedTarget] of cases) {
  const view = worldHudStep(step, {actors, inventory: [], found: []}, [target]);
  assert.equal(view.line, line, `${step.kind} line`);
  assert.deepEqual(view.target, {id: expectedTarget.id ?? null,
    name: expectedTarget.name ?? expectedTarget.id?.replaceAll('-', ' ') ?? 'the marked place',
    x: expectedTarget.position?.x ?? expectedTarget.x, z: expectedTarget.position?.z ?? expectedTarget.z}, `${step.kind} marker`);
  const point = expectedTarget.position ?? expectedTarget;
  const bearing = (Math.atan2(point.x, point.z) * 180 / Math.PI + 360) % 360;
  const model = worldHudModel({worldJob: {definition: {}, actors, inventory: [],
    job: {steps: [step], stepIndex: 0}}, player: {x: 0, z: 0}, places: [target]});
  assert.equal(model.bearing, bearing, `${step.kind} compass bearing`);
  assert.equal(model.arrow, bearing, `${step.kind} compass arrow`);
}

assert.equal(worldHudStep(cases[5][0], {stepState: {phase: 'return'}}, [target]).line, 'Carry valve key to your car', 'heist changes from taking the key to returning to the car');
assert.equal(worldHudStep(cases[5][0], {stepState: {phase: 'escape'}}, [target]).line, 'Drive to car', 'heist points to its escape goal after reaching the car');
assert.equal(worldHudStep(cases[4][0], {stepState: {index: 1}}, [target]).line, 'Return to your car', 'on-foot steps move to the car after the last marked place');
assert.equal(worldHudStep(cases[6][0], {stepState: {rescued: 1}}, [target]).line, 'Bring everyone to Tin Town', 'rescue points home after collecting the required passengers');
assert.equal(worldHudStep(cases[7][0], {found: ['tin-town']}, [target]).line, 'Defend Tin Town', 'defence line does not change when location is found');
const explore = worldHudStep(cases[8][0], {found: ['flag'], stepState: {index: 1}}, [target]);
assert.equal(explore.line, 'Explore the Scablands', 'exploration names its completed state');
assert.equal(explore.target, null);

const job = {definition: {finds: [place('crate', 0, 10, 'Old crate')]}, actors, inventory: [],
  job: {steps: [{kind: 'reach', place: target}], stepIndex: 0}};
const before = JSON.stringify(job);
const model = worldHudModel({worldJob: job, player: {x: 0, z: 0},
  found: ['crate'], places: [target]});
assert.equal(model.line, 'Drive to Tin Town');
assert.equal(model.bearing, 90);
assert.equal(model.arrow, 90);
assert.deepEqual(model.finds.map(item => [item.id, item.found]), [['crate', true]]);
assert.equal(JSON.stringify(job), before, 'HUD model reads job and find state without changing it');
console.log('PASS world-hud: next lines, goal markers, compass bearing, and read-only found ticks for each job step kind');

// Mount the real Home Ground panels while leaving the unrelated map canvas headless.
{
  const makeNode = (tag = '') => {
    const selectors = new Map();
    return {
      children: [], classList: {toggle() {}, add() {}, remove() {}}, dataset: {},
      style: {setProperty() {}}, textContent: '',
      append(...children) { this.children.push(...children); },
      appendChild(child) { this.append(child); },
      replaceChildren(...children) { this.children = children; },
      querySelector(selector) {
        if (selector === '#race-callout') return null;
        if (!selectors.has(selector)) selectors.set(selector, makeNode());
        return selectors.get(selector);
      },
      ...(tag === 'canvas' && {getContext: () => ({putImageData() {}})}),
      setAttribute() {}, remove() {}, addEventListener() {}, removeEventListener() {},
    };
  };
  const make = tag => {
    const node = makeNode(tag);
    const query = node.querySelector;
    node.querySelector = selector => {
      const child = query(selector);
      if (selector === '.world-hud-line' && !child.children.length) child.append(makeNode(), makeNode());
      return child;
    };
    return node;
  };
  const host = make();
  host.ownerDocument = {createElement: make, addEventListener() {}, removeEventListener() {}};
  const savedImageData = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
  Object.defineProperty(globalThis, 'ImageData', {configurable: true, value: class {}});
  const pads = createPretendPads();
  const home = {on: true, prompt: HOME_WORDS.digDrive, drivingDigger: true, digger: {mode: 'drive'}};
  const worldJob = {open: {parts: {home}, world: {open: {home: {}}}}, definition: {id: 'open-roam'},
    job: {steps: [{kind: 'roam'}], stepIndex: 0, stepState: {}}};
  const state = {status: 'racing', arena: {mode: 'world-job', worldJob}};
  const duel = {state, featureFlags: {enabled: name => name === 'controls-setup'}, course: {worldAt: () => ({x: 0, z: 0})}};
  const app = {duel, _controllerFrame: []};
  const picture = {done: true, width: 1, height: 1, pixels: [0, 0, 0, 255], marks: {crossings: []}};
  const hud = createWorldHud({host, app, picture});
  const rowHost = host.children[0].children.find(node => node.className === 'world-hud-home-keys');
  const root = host.children[0];
  const stack = root.children.find(node => node.className === 'world-hud-home-stack');
  const [prompt, progress] = stack.children;
  const frame = () => { app._controllerFrame = pads.getGamepads().filter(Boolean); hud.update(state, duel); };
  const rows = () => rowHost.children.map(row => row.textContent);
  try {
    frame();
    assert.deepEqual(rows(), ['Use W, A, S and D to drive.', 'Press B to work the bucket.']);
    home.digger.mode = 'work'; frame();
    assert.deepEqual(rows(), ['Use A and D to swing.', 'Use W and S to raise and lower the boom.',
      'Use I and K to move the arm.', 'Use J and L to curl the bucket.',
      'Hold Space to dig. Press E to empty.', 'Press G to choose the job. Press B to drive.']);

    pads.connect('wheel'); pads.connect('joystick');
    const [, wheel, , stick] = pads.getGamepads();
    const axis = (index, positive = 1) => ({kind: 'axis', index, center: 0, positive, negative: -positive});
    const button = index => ({kind: 'button', index});
    let wheelBindings = {'car.throttle': axis(0), 'car.brake': axis(1), 'car.steering': axis(2),
      'machine.machine-mode-toggle': button(2), 'machine.machine-home-job': button(3),
      'machine.work': button(4), 'machine.unload': button(5), 'foot.use': button(8), 'firetruck.spray': button(9)};
    const stickBindings = {'machine.swing': axis(0), 'machine.boom': axis(1), 'machine.arm': axis(2),
      'machine.bucket': axis(3), 'foot.fire': button(4)};
    app.controllerSetup = {bindingsFor: id => id === wheel.id ? wheelBindings : stickBindings};
    app.activePromptDevice = wheel;
    frame();
    assert.deepEqual(rows(), ['Use Stick left / Stick right to swing.', 'Use Stick forward / Stick back to raise and lower the boom.',
      'Use Twist left / Twist right to move the arm.', 'Use Slider back / Slider forward to curl the bucket.',
      'Hold Wheel button 5 / Trigger to dig. Press Wheel button 6 to empty.',
      'Press Wheel button 4 to choose the job. Press Wheel button 3 to drive.']);
    const mounted = rowHost.children;
    frame();
    assert.equal(rowHost.children, mounted, 'fresh pad snapshots do not rebuild the rows');
    wheelBindings = {...wheelBindings, 'machine.machine-mode-toggle': button(6)};
    frame();
    assert.match(rows().at(-1), /Press Wheel button 7 to drive/);
    home.digger.mode = 'drive'; frame();
    assert.deepEqual(rows(), ['Drive with Accelerator / Brake pedal. Steer with Wheel left / Wheel right.',
      'Press Wheel button 7 to work the bucket.']);
    pads.disconnect('wheel'); pads.disconnect('joystick'); frame();
    assert.deepEqual(rows(), ['Use W, A, S and D to drive.', 'Press B to work the bucket.']);

    home.drivingDigger = false;
    Object.assign(home, {above: true, abovePrompt: {kind: 'mark', tool: 'hammer'}, prompt: HOME_WORDS.aboveHelp});
    state.onFoot = true; state.fighter = {x: 0, z: 0};
    state.footWeapons = {belt: true};
    frame();
    assert.equal(prompt.textContent, 'Move the outline with W, A, S and D. Press B to mark a piece, R to turn it and G to change it. Press V to go back down.');
    pads.connect('wheel'); pads.connect('joystick'); frame();
    assert.match(prompt.textContent, /north or south with Accelerator \/ Brake pedal/);
    assert.match(prompt.textContent, /Press Joystick button 5 to mark a piece/);
    assert.match(prompt.textContent, /On the keyboard, press R to turn it, G to change it and V to go back down/);
    home.abovePrompt = {kind: 'clear', tool: 'hammer'}; home.prompt = 'Press fire to clear this mark.';
    frame();
    assert.equal(prompt.textContent, 'Press Joystick button 5 to clear this mark.');
    pads.disconnect('wheel'); pads.disconnect('joystick'); frame();
    assert.equal(prompt.textContent, 'Press fire to clear this mark.');

    Object.assign(home, {above: false, abovePrompt: null, hammer: true, tool: 'hammer', outline: {progress: .55},
      prompt: 'Press F to start building.', controlPrompt: `Press ${controlKey('play', 'interact')} to start building.`});
    pads.connect('wheel'); pads.connect('joystick'); frame();
    assert.equal(prompt.textContent, 'Press wheel button 9 to start building.');
    assert.equal(progress.hidden, false);
    assert.equal(progress.value, .55);
    assert.equal(stack.children[1], progress, 'hammer progress gets a separate row beneath the Home prompt');

    const building = {id: 'diner', name: 'Dot’s diner', x: 6, z: 0};
    worldJob.job.steps = [{kind: 'douse', mainId: building.id, buildings: [building]}];
    worldJob.job.stepState = {tankL: 2000, fires: {diner: {state: 'burning'}}};
    const next = root.querySelector('.world-hud-line').children[0];
    frame();
    assert.match(next.textContent, /hold wheel button 10 to spray/);
    assert.equal(prompt.textContent, 'Press wheel button 9 to start building.', 'other prompts still use the active set on a douse frame');
    wheelBindings = {...wheelBindings, 'foot.use': button(10), 'firetruck.spray': button(11)};
    frame();
    assert.match(next.textContent, /hold wheel button 12 to spray/);
    assert.match(prompt.textContent, /wheel button 11/);
    delete wheelBindings['firetruck.spray'];
    wheelBindings = {...wheelBindings};
    frame();
    assert.match(next.textContent, /No control is set for “Spray water” on this device yet\. Set one in Controls\./);
    pads.disconnect('wheel'); pads.disconnect('joystick'); frame();
    assert.match(next.textContent, /hold H to spray/);
    assert.equal(prompt.textContent, 'Press F to start building.');

    const record = {...newHome('The Yard', 0), loot: [{}]};
    home.board = {lines: boardLines(null, record), controlLines: boardLines(null, record, true)};
    const board = root.children.find(node => node.className === 'world-hud-board');
    const carters = () => board.children.find(row => row.textContent.includes('send Tin Town')).textContent;
    frame();
    assert.equal(carters(), "Press F to send Tin Town's carters for the loot.");
    assert.ok(board.children.some(row => row.textContent === 'They keep a fifth as their pay.'));
    pads.connect('standard');
    app.activePromptDevice = pads.getGamepads()[0];
    frame();
    assert.equal(carters(), "Press X to send Tin Town's carters for the loot.");
    pads.disconnect('standard');
    pads.connect('wheel');
    app.activePromptDevice = wheel;
    frame();
    assert.equal(carters(), "Press wheel button 11 to send Tin Town's carters for the loot.");
    home.controlPrompt = `${controlKey('foot', 'use')} works here. ${controlKey('foot', 'use')} works there.`;
    frame();
    assert.equal(prompt.textContent, 'Wheel button 11 works here. Wheel button 11 works there.');
    pads.disconnect('wheel');
    frame();
    assert.equal(carters(), "Press F to send Tin Town's carters for the loot.");
    assert.equal(prompt.textContent, 'F works here. F works there.');
  } finally {
    hud.dispose();
    if (savedImageData) Object.defineProperty(globalThis, 'ImageData', savedImageData); else delete globalThis.ImageData;
  }
}
