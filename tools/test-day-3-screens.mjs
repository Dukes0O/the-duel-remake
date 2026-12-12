// DAY-3-SCREENS: Day 3's screens as a player meets them. The forge's map stands beside its choices and marks each way
// with the choice's own number, the question list names who answers, the cut names its keys, the results page has its
// panel, the ending lines say what happened, and Rell stands at the kiln when she speaks there.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {beginLedger} from '../src/story/ledger-save.js';
import {applyChoice} from '../src/story/ledger.js';
import {newWorld} from '../src/world/open/open-record.js';
import {startTalk, talkScreen, actOnTalk} from '../src/story/talk.js';
import {day3Forge} from '../src/story/scenes/day-3.js';
import {day3Job, day3Page, day3Remembered} from '../src/world/jobs/day-3.js';
import {DAY_3_FOUGHT_NOT_CROSSED, LEDGER_MARK_LINES, day3LedgerMemories, night2DawnMarkup} from '../src/story/ledger-ui.js';
import {createWorldHud, mesaCutWords, wayMark, waysMarkup, worldHudModel} from '../src/world/world-hud.js';

const night3 = () => newWorld({seed: 37, night: 3, embers: 2});
const effect = (world, effects) => ({...world, ledger: applyChoice(world.ledger, {id: 'fixture/' + world.ledger.history.length, effects}).ledger});
const withWalkers = world => effect(world, [{type: 'word', person: 'walkers', set: 'Friendly'},
  {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch on the fence.'}]);
const withMarks = (world, ...ids) => effect(world, ids.map(id => ({type: 'mark', id})));
const escapeHTML = value => String(value).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const atChoices = scene => {
  let state = startTalk(scene);
  while (!['options', 'done'].includes(state.phase)) state = actOnTalk(scene, state, {type: 'advance'}).state;
  return state;
};

test('the map marks each way with the number its choice has in the forge talk', () => {
  for (const [world, numbers] of [[withWalkers(night3()), {bridge: '5', ships: '6', ford: '7', mesa: '8'}],
    [night3(), {bridge: '4', ships: '5', ford: null, mesa: '6'}]]) {
    const definition = day3Job(world.seed, {world});
    const forge = definition.steps.find(step => step.id === 'forge').scene;
    const screen = talkScreen(forge, atChoices(forge));
    for (const way of definition.mapWays) {
      assert.equal(way.mark, numbers[way.id], way.id);
      const index = screen.options.findIndex(option => option.kind === 'say' && option.words === way.name);
      if (way.mark === null) assert.equal(index, -1, 'a way not offered has no number and no choice');
      else assert.equal(String(index + 1), way.mark, way.id + ' carries the key that picks it');
      assert(way.markAt && Number.isFinite(way.markAt.x), way.id + ' has its own place for its number');
    }
    const list = waysMarkup({authored: true, ways: definition.mapWays}, null, null);
    for (const way of definition.mapWays.filter(row => row.mark)) assert.match(list, new RegExp(`<b>${way.mark}</b><div><strong>${escapeHTML(way.name)}`));
    if (!numbers.ford) assert.match(list, /world-hud-way-unmarked/);
  }
  const marks = day3Job(37, {world: withWalkers(night3())}).mapWays.map(way => way.markAt);
  for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++)
    assert(Math.hypot(marks[i].x - marks[j].x, marks[i].z - marks[j].z) > 150, 'the numbers stand apart on the map');
  assert.equal(wayMark({}, 2), 'C', 'ways without a talk keep their letters');
});

test('the question list names the one person who answers, or no one', () => {
  const forge = day3Forge(2, ['bridge', 'ships', 'ford', 'mesa']);
  assert.equal(talkScreen(forge, atChoices(forge)).askOf, null, 'Moss, Cinder, Rell and Odessa answer at the forge');
  const one = {lines: [{speaker: 'moss', words: 'Ask me.'}],
    questions: [{id: 'a', words: 'One?', asked: 'I told you already: one.', lines: [{speaker: 'cinder', words: 'One.'}]},
      {id: 'b', words: 'Two?', asked: 'I told you already: two.', lines: [{speaker: 'cinder', words: 'Two.'}]}],
    choices: [{id: 'go', words: 'Go.'}]};
  assert.equal(talkScreen(one, atChoices(one)).askOf, 'cinder', 'the one who answers, not the last who spoke');
  const unwritten = {...one, questions: [{id: 'a', words: 'One?', asked: 'I told you already: one.'}]};
  assert.equal('askOf' in talkScreen(unwritten, atChoices(unwritten)), false, 'with no answer written the view keeps its old header');
  const view = readFileSync(new URL('../src/story/talk-view.js', import.meta.url), 'utf8');
  assert.match(view, /page\.askOf !== undefined \? page\.askOf/);
  assert.match(view, /'Ask ' \+ \(speaker \? speakerName\(speaker\) : 'a question'\)/);
});

test("the cut names the player's own keys for the lever and the slope", () => {
  const step = {kind: 'mesa-bore', what: 'fallback'};
  const worldJob = {job: {steps: [step], stepIndex: 0, stepState: {borer: {distanceM: 0, lever: 0}}}};
  const keyboard = worldHudModel({worldJob}).line;
  assert.match(keyboard, /Raise the thrust lever with W to cut, lower it with S to clear a stall, and follow the survey with ↑ and ↓\./);
  const pad = {id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', mapping: 'standard', index: 0, axes: [0, 0, 0, 0],
    buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
  const padLine = worldHudModel({worldJob, controlOptions: {device: pad, controllers: [{pad, bindings: {}}]}}).line;
  assert.match(padLine, /Raise the thrust lever with left stick up to cut, lower it with left stick down to clear a stall, and follow the survey with right stick up and right stick down\./);
  worldJob.job.stepState.borer.message = 'The head has stalled. Ease off, then push again.';
  assert.match(worldHudModel({worldJob}).line, /stalled/, "Mabel's own message still comes first");
  assert.equal(mesaCutWords({leverUp: 'W', leverDown: 'S', slopeUp: '↑', slopeDown: '↓'}),
    'Raise the thrust lever with W to cut, lower it with S to clear a stall, and follow the survey with ↑ and ↓.');
  const cut = day3Job(37, {world: night3()}).steps.find(row => row.id === 'mesa-bore');
  assert.match(cut.what, /slope controls/, 'the fallback is the keyless sentence');
  assert.doesNotMatch(cut.what, /\b[WASD]\b|[↑↓←→]|\barrow/, 'the fallback names no key: no W, A, S, D, arrows or key glyphs');
});

test('every dawn page has the panel, and the ending lines say whether the bridge was crossed', () => {
  const fought = withMarks(night3(), 'fought-the-bridge');
  const wrecked = withMarks(fought, 'day-3-player-car-wrecked');
  assert.deepEqual(day3LedgerMemories(fought.ledger), ['You fought your way across the Girder Bridge.']);
  assert.deepEqual(day3LedgerMemories(wrecked.ledger), [DAY_3_FOUGHT_NOT_CROSSED, "Your car was wrecked and can't answer the night's alarm."]);
  assert.deepEqual(day3LedgerMemories(fought.ledger, {stopped: true}), [DAY_3_FOUGHT_NOT_CROSSED], 'Bess towed in at dawn never crossed');
  assert.equal(day3Remembered(fought.ledger), 'The Ash Men remember that you fought your way across the bridge.');
  assert.equal(day3Remembered(wrecked.ledger), 'The Ash Men remember that you refused their toll and fought them at the bridge.');
  assert.equal(day3Remembered(fought.ledger, {stopped: true}), 'The Ash Men remember that you refused their toll and fought them at the bridge.');
  assert.equal(LEDGER_MARK_LINES['fought-the-bridge'], DAY_3_FOUGHT_NOT_CROSSED, 'comparing tellings reads the mark alone');
  assert(wrecked.ledger.marks.includes('fought-the-bridge'), 'the marks themselves stay as they are');
  const page = day3Page(wrecked.ledger);
  const dawn = night2DawnMarkup({remembered: day3Remembered(wrecked.ledger), page}, escapeHTML);
  assert.match(dawn, /class="story-dawn story-dawn-page"/);
  assert.doesNotMatch(dawn, /night-one-dawn/);
  assert.match(night2DawnMarkup({remembered: 'x', page: {...page, night: 1}}, escapeHTML), /story-dawn story-dawn-page night-one-dawn/);
  assert.doesNotMatch(night2DawnMarkup({remembered: 'x'}, escapeHTML), /story-dawn-page/, 'a dawn note without a page stays bare');
  // NIGHT-5-SCREENS: the Long Cold's dawn page pins the ending's name above the picture.
  assert.match(night2DawnMarkup({remembered: 'x', page, night: 5}, escapeHTML), /story-dawn story-dawn-page night-five-dawn/);
  assert.doesNotMatch(night2DawnMarkup({remembered: 'x', page, night: 4}, escapeHTML), /night-five-dawn/, 'other nights keep the note in the stack');
  // NIGHT-5-ENDING-PAGES: the ending's name is the page's title and "What people remember" the small label over the count.
  const ending = night2DawnMarkup({remembered: 'Shared fire', page, night: 5}, escapeHTML);
  assert.match(ending, /<h3 id="ledger-title">Shared fire<\/h3><p class="ledger-label">What people remember<\/p>/);
  assert.doesNotMatch(ending, /story-dawn-note/, 'the name is the title, not a second note');
  const other = night2DawnMarkup({remembered: 'x', page, night: 4}, escapeHTML);
  assert.match(other, /<h3 id="ledger-title">What people remember<\/h3>/);
  assert.match(other, /story-dawn-note/, 'other nights keep the name as a note');
  const css = readFileSync(new URL('../src/story/talk-view.css', import.meta.url), 'utf8');
  assert.match(css, /\.story-dawn-page \.story-ledger, \.yard-home-panel\.story-replay\.story-tin-ledger \{/);
  assert.match(css, /body:has\(\.story-dawn-page\) \.story-talk \{ display: none \}/);
});

function withDay3App(world, check) {
  const previousStorage = globalThis.localStorage, previousCancel = globalThis.cancelAnimationFrame;
  const previousImageData = Object.getOwnPropertyDescriptor(globalThis, 'ImageData');
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    app.audio.unlock = () => {};
    const flags = new Set(['hidden-road', 'story-choices', 'warlord-cards', 'story-day-3']);
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    const started = beginLedger(profile, {seed: 37, night: 3, embers: 2}).profile;
    app.profile = {...started, story: {...started.story, ledger: {...world.ledger, version: 1}, open: world.open}};
    assert(app._saveProfile());
    assert(app.visitWasteland());
    assert(app.startChapter('story-day-3'));
    const worldJob = () => app.duel.state.arena.worldJob;
    const stepId = () => worldJob().job.steps[worldJob().job.stepIndex]?.id;
    check({app, worldJob, stepId});
  } finally {
    globalThis.localStorage = previousStorage;
    globalThis.cancelAnimationFrame = previousCancel;
    if (previousImageData) Object.defineProperty(globalThis, 'ImageData', previousImageData);
    else delete globalThis.ImageData;
  }
}

// A page made of plain objects: enough of the DOM for the world HUD, with classes and listeners that can be read.
function fakePage() {
  const noop = new Proxy(function () {}, {get: (target, key) => key === 'width' || key === 'height' ? 0 : noop,
    apply: () => noop, set: () => true});
  const makeNode = () => {
    const selectors = new Map(), classes = new Set(), listeners = {};
    return {
      children: [], dataset: {}, hidden: false, style: {setProperty() {}}, textContent: '', innerHTML: '', classes, listeners,
      classList: {toggle(name, on) { if (on ?? !classes.has(name)) classes.add(name); else classes.delete(name); },
        add(name) { classes.add(name); }, remove(name) { classes.delete(name); }, contains: name => classes.has(name)},
      append(...children) { this.children.push(...children); }, appendChild(child) { this.append(child); },
      replaceChildren(...children) { this.children = children; },
      querySelector(selector) {
        if (selector === '#race-callout') return null;
        if (!selectors.has(selector)) selectors.set(selector, makeNode());
        const child = selectors.get(selector);
        if (selector === '.world-hud-line' && !child.children.length) child.append(makeNode(), makeNode());
        return child;
      },
      querySelectorAll: () => [], getContext: () => noop, setAttribute() {}, getAttribute: () => null, remove() {},
      addEventListener(type, listener) { listeners[type] = listener; }, removeEventListener() {},
    };
  };
  const host = makeNode();
  host.ownerDocument = {createElement: makeNode, addEventListener() {}, removeEventListener() {}};
  Object.defineProperty(globalThis, 'ImageData', {configurable: true, value: class {}});
  return host;
}

test("the forge's map stands beside its choices, steps aside for an answer and stays shut once closed", () => {
  withDay3App(withWalkers(night3()), ({app, worldJob, stepId}) => {
    const host = fakePage();
    const hud = createWorldHud({host, app});
    const root = host.children[0], map = root.querySelector('.world-hud-map');
    const tick = (seconds = .08) => { app.advance(seconds); hud.update(app.duel.state, app.duel, app.profile); };
    const talk = action => { worldJob().talkAction = action; tick(); };
    const phase = () => worldJob().job.stepState.screen?.phase;
    const beside = () => host.classes.has('world-map-beside') && !map.hidden && app.worldMapBeside === true;
    tick();
    for (let i = 0; i < 8 && phase() !== 'options'; i++) talk({type: 'advance'});
    assert.equal(phase(), 'options');
    assert(beside(), 'the map opens beside the choices');
    assert.equal(app.duel.state.paused, false, 'a talk is not paused for its map');
    talk({type: 'select', index: 0});
    assert.equal(phase(), 'answer');
    assert(!beside() && map.hidden, 'the map steps aside for the answer');
    talk({type: 'advance'});
    assert.equal(phase(), 'options');
    assert(beside(), 'and comes back with the choices');
    root.listeners.click({target: {closest: selector => selector === '[data-world-map-close]' ? {} : null}});
    assert(map.hidden && !host.classes.has('world-map-beside') && app.worldMapBeside === false, 'CLOSE puts it away');
    talk({type: 'select', index: 1});
    talk({type: 'advance'});
    assert.equal(phase(), 'options');
    assert(map.hidden, 'a map put away stays away for the rest of the talk');
    const ways = worldJob().job.stepState.screen.options;
    talk({type: 'select', index: ways.findIndex(option => option.words === 'The Girder Bridge')});
    tick(.2);
    assert.equal(stepId(), 'road-well');
    assert(map.hidden && !host.classes.has('world-map-beside') && app.worldMapBeside === false, 'the road starts without it');
  });
  const css = readFileSync(new URL('../src/world/world-hud.css', import.meta.url), 'utf8');
  assert.match(css, /\.world-map-beside \.world-hud-map\{[^}]*visibility:visible[^}]*left:1\.5vw/);
  const router = readFileSync(new URL('../src/screen-router.js', import.meta.url), 'utf8');
  assert.match(router, /app\.worldMapOpen && !app\.worldMapBeside && root\.querySelector/, "a pad's menu stays on the talk");
});

test('Rell stands beside Cinder at the kiln in the towed ending', () => {
  withDay3App(withWalkers(night3()), ({app, worldJob, stepId}) => {
    const tick = (seconds = .08) => app.advance(seconds);
    tick();
    for (let i = 0; i < 8 && worldJob().job.stepState.screen?.phase !== 'options'; i++) { worldJob().talkAction = {type: 'advance'}; tick(); }
    const options = worldJob().job.stepState.screen.options;
    worldJob().talkAction = {type: 'select', index: options.findIndex(option => option.words === 'The Girder Bridge')};
    tick();
    assert.equal(stepId(), 'road-well');
    worldJob().job.stepState.gas = 0;
    for (let i = 0; i < 200 && stepId() !== 'kiln-count'; i++) tick(.25);
    assert.equal(stepId(), 'kiln-count');
    const step = worldJob().job.steps[worldJob().job.stepIndex];
    const at = id => step.chapterStage.positions.find(person => person.id === id)?.position;
    assert(at('rell'), 'Rell is staged for the count and her line');
    const gap = Math.hypot(at('rell').x - at('cinder').x, at('rell').z - at('cinder').z);
    assert(gap < 4, `Rell stands beside Cinder at the kiln mouth (${gap.toFixed(1)} m)`);
    for (let i = 0; i < 80 && stepId() !== 'kiln'; i++) tick(.25);
    assert.equal(stepId(), 'kiln');
    assert(worldJob().job.steps[worldJob().job.stepIndex].scene.lines.some(line => line.speaker === 'rell'), 'and speaks there');
  });
});

// DAY-4-LIGHT-AND-STEP: no story heading shows the job's internal step number ("WORD GETS ROUND · STEP 36").
import {arenaHud, worldJobHeading} from '../src/screen-arena.js';
import {day4Job} from '../src/world/jobs/day-4.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {night2Job} from '../src/world/jobs/night-2.js';
import {night5Job} from '../src/world/jobs/night-5.js';
test('no story heading shows a step number, at any step of Day 3 or Day 4', () => {
  const world = newWorld({seed: 37, night: 4, embers: 9});
  for (const job of [day3Job(37, {world}), day4Job(37, {world})]) {
    for (let stepIndex = 0; stepIndex < job.steps.length; stepIndex++) {
      const hud = arenaHud({stageTimeSec: 0, arena: {mode: 'world-job', phase: 'running',
        worldJob: {definition: job, job: {...job, stepIndex, stepState: {}}}}});
      const heading = worldJobHeading(hud);
      assert.equal(heading, job.name.toUpperCase());
      assert.doesNotMatch(heading, /STEP|\d/i, `${job.id} step ${stepIndex} heading: ${heading}`);
    }
  }
  // NIGHT-5-DOT-AND-BRIDGE-END: no heading ends (or begins) in a separator, for every story night and day, at every step; the map's
  // heading and the corner's are the same line.
  for (const job of [night1Job(37), night2Job(37), night5Job(37, {world: newWorld({seed: 37, night: 5, embers: 2})}), day3Job(37, {world}), day4Job(37, {world})]) {
    for (let stepIndex = 0; stepIndex < job.steps.length; stepIndex++) {
      const hud = arenaHud({stageTimeSec: 0, arena: {mode: 'world-job', phase: 'running',
        worldJob: {definition: job, job: {...job, stepIndex, stepState: {}}}}});
      const heading = worldJobHeading(hud);
      assert.match(heading, /^[A-Z]/, `${job.id} step ${stepIndex} heading starts with a letter: "${heading}"`);
      assert.match(heading, /[A-Z]$/, `${job.id} step ${stepIndex} heading ends with a letter, not a separator: "${heading}"`);
      assert.equal(heading, job.name.toUpperCase().trim(), `${job.id} step ${stepIndex}`);
    }
  }
  const hud = readFileSync(new URL('../src/screen-hud.js', import.meta.url), 'utf8');
  assert.doesNotMatch(hud, /STEP\s*\$\{|STEP '\s*\+/, 'the HUD builds no heading from a step count');
});

// DAY-3-BURN-WAIT-SHOWN: while the flamethrower recharges beside a standing block or a charging rider, the line says the wait is the
// recharge, how many seconds are left and which key to press again; it goes back to the old line the moment the flame is ready.
test('the flamethrower recharge is named on the screen while the car waits at a block or a rider', () => {
  const block = {id: 'block-0', position: {x: 0, z: 10}};
  const stepState = {gasLoaded: true, burntBarricades: []};
  const worldJob = {job: {steps: [{kind: 'day-3-road', gasLoad: true, barriers: [block], gasRaiders: []}], stepIndex: 0, stepState},
    actors: [], definition: {}};
  const at = (flameWait, extra = {}) => worldHudModel({worldJob, player: {x: 0, z: 0}, flameWait, controlNames: {flame: '4'}, ...extra}).line;
  assert.equal(at(0), 'Burn the block: get within 9 m and hold 4.');
  assert.equal(at(7.2), 'The flamethrower is recharging: 8 s. Press 4 again when it is ready.');
  assert.equal(at(.4), 'The flamethrower is recharging: 1 s. Press 4 again when it is ready.');
  assert.equal(worldHudModel({worldJob, player: {x: 0, z: 0}, flameWait: 5, controlNames: {flame: ''}}).line, 'The flamethrower is recharging: 5 s.');
  stepState.burntBarricades.push('block-0');
  assert.doesNotMatch(at(5), /recharging/, 'with no block standing the old line rules');
  stepState.burntBarricades.length = 0;
  const rider = {id: 'rider-1', turnsOnCar: true};
  worldJob.job.steps[0].gasRaiders = [rider];
  worldJob.actors = [{id: 'rider-1', turnedOnCar: true, leaving: false, health: 50}];
  stepState.burntBarricades.push('block-0');
  assert.equal(at(0), 'An Ash rider is coming for your car. Burn him with 4 to send him off.');
  assert.equal(at(3), 'An Ash rider is coming for your car. The flamethrower is recharging: 3 s. Press 4 again when it is ready.');
});
