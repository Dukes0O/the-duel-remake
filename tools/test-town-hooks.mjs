import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {createTown,stepTown} from '../src/town/index.js';
import {createTownStore,readTownPointer,saveTown} from '../src/town/town-store.js';
import {townScreenModel} from '../src/town/ui/town-screen.js';

const source=async path=>readFile(new URL(path,import.meta.url),'utf8');
const router=await source('../src/screen-router.js'),entry=await source('../src/town/town-entry.js');
const ui=await source('../src/town/ui/town-screen.js'),scenario=await source('./scenarios/town-opens.mjs');
const home=enabled=>yardHomeScreen({profile:{wasteland:{}},playerName:'QA',escapeHTML:String,
  featureFlags:{enabled:name=>name==='wasteland-town'&&enabled}});
assert.doesNotMatch(home(false),/THE TOWN|yard-the-town/,'the town button is hidden while its switch is off');
assert.match(home(true),/data-action="yard-the-town">THE TOWN/,'the town button appears when enabled');
assert.match(router,/import\('\.\/town\/town-entry\.js'\)/,'the router loads town code dynamically after its switch check');
assert.doesNotMatch(router,/^import .*town\//m,'the router has no static town imports');
assert.match(entry,/catch\(error\).*message=error\?\.message/,'a failed save is shown as a plain status and does not stop the loop');
assert.match(entry,/cancelAnimationFrame\(raf\).*sceneView\?\.dispose\(\).*renderer\?\.dispose\(\)/,'leaving cancels the loop and frees scene and renderer resources');
assert.match(entry,/const QA_TOWN_MEMORY=\{towns:new Map\(\),copies:new Map\(\)\}/,'QA towns share memory across entries for one page');
assert.match(router,/app\.townMenuScope\?\.\(\)/,'the main menu navigator routes into the town overlay');
assert.match(entry,/canvasInput=bindTownCanvas\(canvas,\{\s*tools:input,command,pick:host\.__townPickGround/,
  'the real canvas uses the shared stepped and mouse placement handler and the live town command');
assert.doesNotMatch(entry,/map\.append\(sceneView\.canvas\)/,'painting leaves the full-screen canvas in place');
assert.match(ui,/till:town\.till\?\?0/,'a new town shows a zero till');
const newTownScreen=townScreenModel(createTown(53,'New Town'));
assert.equal(newTownScreen.till,0);assert.equal(newTownScreen.people,0,'a new town shows zero people and zero scrap');
assert.match(scenario,/Input\.dispatchMouseEvent/,'the browser scenario places roads through a real pointer path');
assert.match(scenario,/town\.buildings\.filter\(row=>row\.buildingId==='road-dirt'\)/,'the browser scenario checks placed road cells in town state');

const {controlSource} = await import('./scenarios/town-opens.mjs');
for (const [name, source] of Object.entries(controlSource)) {
  const args = {pad: ['up', true], focused: ['canvas'], zoom: [1], drawn: [[{x: 19, z: -12}]], placed: ['road-dirt', {x: 19, z: -12}]}[name] ?? [];
  new Function((name === 'pads' ? '' : 'return ') + source(...args));
}
const storageData=new Map(),storage={getItem:key=>storageData.get(key)??null,setItem:(key,value)=>storageData.set(key,value),removeItem:key=>storageData.delete(key)};
const memory={},store=createTownStore({memoryOnly:true,memory,storage});
const town=createTown(814,'Tin Flat',[]);town.mayors=[];
await saveTown(town,{store,storage,reason:'first visit'});
assert.deepEqual(readTownPointer(storage),[town.id],'the first visit records its town pointer');
const firstLoad=await store.load(readTownPointer(storage)[0]);
assert.equal(firstLoad.town.name,'Tin Flat','the first visit saves the named town');
const placed=stepTown(firstLoad.town,{type:'placeBuilding',buildingId:'road-dirt',x:19,z:-12})[0];
assert.equal(placed.ok,true,'the first visit can place a road');
await saveTown(firstLoad.town,{store,storage,reason:'leaving'});
const secondLoad=await store.load(readTownPointer(storage)[0]);
assert.equal(secondLoad.town.buildings[0].buildingId,'road-dirt','returning loads the saved road');

const failingStore={save:async()=>{throw new Error('Town storage could not be saved.');}};
const running=secondLoad.town,startingTick=BigInt(secondLoad.town.tick);let shown='';
try{await saveTown(running,{store:failingStore,storage});}catch(error){shown=error.message;}
stepTown(running);assert.equal(running.tick,startingTick+1n,'the town simulation keeps stepping after a rejected save');
assert.equal(shown,'Town storage could not be saved.','the store sentence is preserved for the screen');
console.log('TOWN-HOOKS passed: switch-gated route, first save, return load, leaving save and failed-save continuation.');

/* Test startTown itself. Only DOM, WebGL, asset loading and animation scheduling
   are supplied here. The scene, picker, menus, town commands and store are real. */
const {register} = await import('node:module');
const {test} = await import('node:test');
const {Group, Matrix4, Texture, Vector3} = await import('three');
const {createTownScene} = await import('../src/town/view/town-scene.js');
const {pageTownStore} = await import('../src/town/town-page-store.js');
const {createMenuNavigation} = await import('../src/menu-navigation.js');
const {TOWN_HAUL_CHAPTER} = await import('../src/world/jobs/town-jobs.js');
const {TOWN_DEEDS} = await import('../src/town/content/deeds.js');
const {TOWN_CELL_METRES} = await import('../src/town/town-world-data.js');
const {scablandsSurfaceHeightAt} = await import('../src/world/scablands-ground.js');

const entryURL = new URL('../src/town/town-entry.js', import.meta.url).href;
const moduleMocks = new Map([
  ['three', 'export const WebGLRenderer = globalThis.townEntryFixture.Renderer; export const ACESFilmicToneMapping = 4;'],
  ['./view/town-scene.js', 'export const createTownScene = globalThis.townEntryFixture.createScene;'],
  ['./ui/town-screen.css', ''],
]);
let activeFixture;
globalThis.townEntryFixture = {
  Renderer: class {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    dispose() { activeFixture.rendererDisposed = true; }
    forceContextLoss() {}
  },
  createScene(options) {
    if (activeFixture.sceneError) throw activeFixture.sceneError;
    const model = async () => new Group();
    const view = createTownScene({...options, loadModel: model, loadLifeModel: model,
      loadFxArt: {texture: async () => new Texture(), table: async () => ({size: 1, frames: {}})}});
    activeFixture.view = view;
    return view;
  },
};
const loader = `data:text/javascript,${encodeURIComponent(`
  let entryURL, mocks;
  export function initialize(options) { ({entryURL, mocks} = options); }
  export function resolve(specifier, context, next) {
    if (context.parentURL === entryURL && mocks.has(specifier)) {
      return {url: 'data:text/javascript,' + encodeURIComponent(mocks.get(specifier)), shortCircuit: true};
    }
    return next(specifier, context);
  }
`)}`;
register(loader, {parentURL: import.meta.url, data: {entryURL, mocks: moduleMocks}});
const {startTown} = await import(entryURL);
delete globalThis.townEntryFixture;

const rect = {left: 0, top: 0, width: 1280, height: 800};
const mapRect = {left: 198, top: 100, width: 904, height: 600};
const dataName = key => key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
class TownElement extends EventTarget {
  children = [];
  dataset = {};
  style = {};
  attributes = new Map();
  classList = {add() {}, remove() {}, toggle() {}};
  markup = '';
  constructor(localName, ownerDocument) {
    super();
    Object.assign(this, {localName, ownerDocument, clientWidth: rect.width, clientHeight: rect.height});
  }
  append(...nodes) { for (const node of nodes) { node.parentElement = this; this.children.push(node); } }
  remove() {
    const parent = this.parentElement;
    if (parent) parent.children = parent.children.filter(node => node !== this);
    this.parentElement = null;
  }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  setAttribute(key, value) {
    this.attributes.set(key, String(value));
    if (key.startsWith('data-')) this.dataset[dataName(key)] = String(value);
    if (key === 'class') this.className = value;
    if (key === 'disabled') this.disabled = true;
  }
  hasAttribute(key) { return this.attributes.has(key); }
  removeAttribute(key) {
    this.attributes.delete(key);
    if (key.startsWith('data-')) delete this.dataset[dataName(key)];
  }
  set innerHTML(markup) {
    for (const child of [...this.children]) child.remove();
    this.markup = markup;
    this.insertAdjacentHTML('beforeend', markup);
  }
  get innerHTML() { return this.markup; }
  insertAdjacentText(where, text) {
    const label = new TownElement('span', this.ownerDocument);
    label.textContent = text;
    const siblings = this.parentElement.children;
    siblings.splice(siblings.indexOf(this), 0, label);
  }
  insertAdjacentHTML(where, markup) {
    const stack = [where === 'afterbegin' || where === 'beforeend' ? this : this.parentElement];
    for (const [, end, tag, attrs] of markup.matchAll(/<(\/?)([a-z][a-z0-9-]*)([^<>]*)>/gi)) {
      if (end) {
        if (stack.at(-1)?.localName === tag && stack.length > 1) stack.pop();
        continue;
      }
      const node = new TownElement(tag, this.ownerDocument);
      for (const [, key, value] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) node.setAttribute(key, value ?? '');
      stack.at(-1).append(node);
      if (!['br','input','img','hr','path'].includes(tag) && !attrs.endsWith('/')) stack.push(node);
    }
  }
  matches(selectors) {
    return selectors.split(',').some(raw => {
      const selector = raw.trim();
      const tag = selector.match(/^[a-z]+(?=\[|:|$)/)?.[0];
      if (tag && this.localName !== tag) return false;
      if (selector.includes(':disabled') && !!this.disabled === selector.includes(':not(:disabled)')) return false;
      const className = selector.match(/^\.([\w-]+)/)?.[1];
      if (className && !this.className?.split(' ').includes(className)) return false;
      const attr = selector.match(/\[([\w-]+)(?:=(?:"([^"]*)"|([\w-]+)))?\]/);
      const attrValue = attr?.[2] ?? attr?.[3];
      if (attr && (!this.hasAttribute(attr[1]) || attrValue !== undefined && this.attributes.get(attr[1]) !== attrValue)) return false;
      return !!(tag || className || attr || selector === ':disabled');
    });
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null; }
  querySelectorAll(selector) {
    return this.children.flatMap(node => [...(node.matches(selector) ? [node] : []), ...node.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  getBoundingClientRect() { return this.matches('.town-map') ? mapRect : rect; }
  checkVisibility() { return true; }
  scrollIntoView() {}
  toggleAttribute(key, force) { if (force) this.setAttribute(key, ''); else this.removeAttribute(key); }
  focus() {
    if (this.ownerDocument.activeElement === this) return;
    this.ownerDocument.activeElement?.dispatchEvent(new Event('blur'));
    this.ownerDocument.activeElement = this;
    this.dispatchEvent(new Event('focus'));
  }
  click() {
    for (let node = this; node; node = node.parentElement) {
      const event = Object.defineProperty(new Event('click'), 'target', {value: this});
      node.dispatchEvent(event);
      node.onclick?.(event);
    }
  }
}

let fixtureNumber = 0;
async function townEntryFixture({owner = true, withMission = false} = {}) {
  const id = 'town-hook-' + ++fixtureNumber;
  const storage = new Map();
  const window = new EventTarget(), document = new EventTarget();
  document.defaultView = window;
  document.createElement = tag => new TownElement(tag, document);
  document.body = document.createElement('body');
  const yard = document.createElement('main');
  yard.innerHTML = '<button data-yard-default>Yard</button>';
  document.body.append(yard);
  const pointerStorage = {getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)};
  Object.assign(globalThis, {window, document, localStorage: pointerStorage, __DUEL_QA__: true,
    devicePixelRatio: 1, requestAnimationFrame: () => 1, cancelAnimationFrame() {}});
  const app = {player: {id}, profile: {}, _switches: () => ({enabled: () => true})};
  app.menuNavigation = createMenuNavigation(yard, () => app.townMenuScope?.() ?? {root: yard});
  const town = createTown(53, 'Town hooks');
  town.id = id;
  town.mayors = owner ? [id] : [];
  if (withMission) town.story = {completed: {[TOWN_HAUL_CHAPTER]: true}};
  await saveTown(town, {store: pageTownStore(), reason: 'test fixture'});
  const fx = activeFixture = {app, town, document, yard, window,
    open: options => startTown({app, ...options}),
    action: name => app.menuNavigation.handleControllerFrame(['menu-' + name]),
    key(code) {
      const keyEvent = () => Object.defineProperty(Object.assign(new Event('keydown', {cancelable: true}), {code}),
        'target', {value: document.activeElement});
      const event = keyEvent();
      window.dispatchEvent(event);
      const forwarded = event.defaultPrevented ? event : keyEvent();
      if (forwarded !== event) document.dispatchEvent(forwarded);
      window.dispatchEvent(Object.assign(new Event('keyup'), {code}));
      return forwarded.defaultPrevented;
    },
  };
  return fx;
}

const coords = ({x,z}) => ({x,z});
const placementDrawn = fx => {
  const {state, scene} = fx.view;
  const position = new Vector3(), matrix = new Matrix4();
  const cell = at => ({x: Math.floor(at.x / TOWN_CELL_METRES), z: Math.floor(at.z / TOWN_CELL_METRES)});
  const preview = scene.getObjectByName('Town placement cells');
  return preview?.visible ? Array.from({length: preview.count}, (_, index) => {
    preview.getMatrixAt(index, matrix);
    return cell(position.setFromMatrixPosition(matrix));
  }) : state.ghost.visible ? [cell(state.ghost.position)] : [];
};
const ordered = cells => cells.map(coords).sort((a, b) => a.x - b.x || a.z - b.z);
function cellScreenPoint(fx, cell) {
  const x = (cell.x + .5) * TOWN_CELL_METRES, z = (cell.z + .5) * TOWN_CELL_METRES;
  const p = new Vector3(x, scablandsSurfaceHeightAt(x, z), z).project(fx.view.camera);
  return {x: (p.x + 1) * rect.width / 2, y: (1 - p.y) * rect.height / 2};
}
function dispatchPointer(canvas, type, point) {
  return canvas.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {
    clientX: point.x, clientY: point.y, button: 0, pointerId: 1,
  }));
}
function selectTool(fx, host, kind, stepped) {
  if (kind !== 'road') host.querySelector('[data-town-tab="homes"]').click();
  const tool = host.querySelector(kind === 'road' ? '[data-town-build="road-dirt"]' : `[data-town-home-tool="${kind}"]`);
  if (stepped) { tool.focus(); fx.action('confirm'); }
  else tool.click();
}
function reticleCell(host) {
  const {style} = host.querySelector('.town-map-cursor');
  return coords(host.__townPickGround(parseFloat(style.left), parseFloat(style.top)));
}

function assertYardRestored(fx) {
  assert.deepEqual({entry: !!fx.document.body.querySelector('.town-entry'), scope: !!fx.app.townMenuScope},
    {entry: false, scope: false});
  assert.ok(fx.document.activeElement === fx.yard.querySelector('[data-yard-default]'), 'focus returned to the yard');
}

await test('a rejected town list restores the yard and releases its controls', async () => {
  const fx = await townEntryFixture();
  const clone = globalThis.structuredClone;
  const refusal = new Error('The fixture refused town storage.');
  try {
    globalThis.structuredClone = () => { throw refusal; };
    await assert.rejects(fx.open(), refusal);
  } finally { globalThis.structuredClone = clone; }
  assertYardRestored(fx);
});

await test('a rejected or damaged town load gives the yard the error', async () => {
  const fx = await townEntryFixture();
  const clone = globalThis.structuredClone;
  let recordReads = 0, reported;
  const refusal = new Error('The fixture refused to load the record.');
  try {
    globalThis.structuredClone = value => {
      if (value?.id === fx.town.id && value.town && ++recordReads === 2) throw refusal;
      return clone(value);
    };
    await fx.open({onOpenError: error => { reported = error; }});
  } finally { globalThis.structuredClone = clone; }
  assert.equal(reported, refusal);
  assertYardRestored(fx);
  await assert.rejects(fx.open({townId: 'missing-town', visiting: true}), /damaged and no good copy/);
  assertYardRestored(fx);
});

await test('an error building the scene also disposes the renderer', async () => {
  const fx = await townEntryFixture();
  fx.sceneError = new Error('The fixture could not create the scene.');
  await assert.rejects(fx.open(), fx.sceneError);
  assert.ok(fx.rendererDisposed);
  assertYardRestored(fx);
});

await test('a refused take-over save exits onboarding without assigning a mayor', async () => {
  const fx = await townEntryFixture({owner: false});
  let reported;
  const pending = fx.open({onOpenError: error => { reported = error; }});
  await new Promise(resolve => setImmediate(resolve));
  const button = fx.document.body.querySelector('[data-takeover]');
  assert.ok(button, 'Hollis offers the original unclaimed town');
  const clone = globalThis.structuredClone;
  const refusal = new Error('The fixture could not save the new mayor.');
  try {
    globalThis.structuredClone = value => {
      if (value?.id === fx.town.id && value.mayors?.includes(fx.app.player.id)) throw refusal;
      return clone(value);
    };
    button.focus();
    fx.action('confirm');
    await pending;
  } finally { globalThis.structuredClone = clone; }
  assert.equal(reported, refusal);
  assertYardRestored(fx);
  assert.deepEqual((await pageTownStore().load(fx.town.id)).town.mayors, []);
});

await test('an initial town creation error exits the naming screen cleanly', async () => {
  const fx = await townEntryFixture({owner: false});
  let reported;
  const pending = fx.open({onOpenError: error => { reported = error; }});
  await new Promise(resolve => setImmediate(resolve));
  const form = fx.document.body.querySelector('form');
  form.querySelector('[name="name"]').value = '   ';
  form.dispatchEvent(new Event('submit', {cancelable: true}));
  await pending;
  assert.match(reported?.message, /Give the town a name/);
  assertYardRestored(fx);
});

for (const kind of ['road', 'paint', 'clear']) for (const stepped of [true, false]) {
  await test(`the real ${kind} preview covers the cells committed by ${stepped ? 'stepping' : 'mouse drag'}`, async () => {
    const fx = await townEntryFixture();
    const {host, town} = await fx.open();
    const canvas = host.querySelector('canvas');
    selectTool(fx, host, kind, stepped);
    const start = stepped ? reticleCell(host) : {x: 0, z: 0};
    const mouseEnd = {x: start.x + 2, z: start.z + 1};
    if (stepped) fx.action('confirm');
    else dispatchPointer(canvas, 'pointerdown', cellScreenPoint(fx, start));
    const initiallyDrawn = placementDrawn(fx);
    if (stepped) for (const direction of ['right', 'right', 'right', 'down', 'down']) fx.action(direction);
    else dispatchPointer(canvas, 'pointermove', cellScreenPoint(fx, mouseEnd));
    const drawn = placementDrawn(fx);
    if (stepped) assert.equal(host.querySelector('.town-map-cursor').textContent, 'Choose the end point');
    const end = stepped ? reticleCell(host) : mouseEnd;
    if (kind === 'clear') {
      const cells = [];
      for (let x = Math.min(start.x, end.x); x <= Math.max(start.x, end.x); x++)
        for (let z = Math.min(start.z, end.z); z <= Math.max(start.z, end.z); z++) cells.push({x,z});
      assert.equal(stepTown(town, {type: 'paintHomeGround', cells})[0].ok, true);
    }
    const oldPlots = town.homePlots.map(coords);
    if (stepped) fx.action('confirm');
    else dispatchPointer(canvas, 'pointerup', cellScreenPoint(fx, end));
    const committed = kind === 'road' ? town.buildings.filter(row => row.buildingId === 'road-dirt') :
      kind === 'paint' ? town.homePlots : oldPlots.filter(old => !town.homePlots.some(row => row.x === old.x && row.z === old.z));
    assert.ok(committed.length > 1, 'the fixture committed more than one cell');
    assert.deepEqual({start: initiallyDrawn, plan: ordered(drawn)}, {start: [start], plan: ordered(committed)});
    if (stepped) {
      fx.action('confirm');
      fx.action('left');
      fx.action('back');
      assert.equal(host.querySelector('.town-map-cursor').textContent, '', 'Back cancels the marked start');
      assert.ok(placementDrawn(fx).length <= 1, 'Back leaves only the current cell preview');
    } else assert.deepEqual(placementDrawn(fx), [], 'release clears the held drag preview');
  });
}

await test('a single direction press picks the next cell at opening zoom', async () => {
  const fx = await townEntryFixture(), {host} = await fx.open();
  selectTool(fx, host, 'road', true);
  const start = reticleCell(host);
  fx.action('right');
  const right = reticleCell(host);
  fx.key('ArrowDown');
  assert.deepEqual([right, reticleCell(host)], [{x: start.x + 1, z: start.z}, {x: start.x + 1, z: start.z + 1}]);
  const cursor = host.querySelector('.town-map-cursor');
  const downCenter = cellScreenPoint(fx, reticleCell(host));
  assert.ok(Math.abs(parseFloat(cursor.style.left) - downCenter.x) < .01);
  assert.ok(Math.abs(parseFloat(cursor.style.top) - downCenter.y) < .01);
  fx.action('left');
  fx.key('ArrowUp');
  assert.deepEqual(reticleCell(host), start, 'all four directions can step by one cell');

  fx.view.move({zoom: .025});
  fx.view.step(0);
  const before = parseFloat(cursor.style.left);
  fx.action('right');
  assert.ok(Math.abs(parseFloat(cursor.style.left) - before - 24) < .01, 'distant cells retain the pixel step');
});

await test('M leaves the Workshop, ledger and mission card open on their own', async () => {
  const fx = await townEntryFixture({withMission: true}), {host} = await fx.open();
  const panels = [
    ['[data-workshop-open]', '[data-workshop-close]'],
    ['[data-town-action="ledger"]', '[data-town-ledger-close]'],
    ['[data-town-mission-open]', '[data-town-mission-later]'],
  ];
  for (const [open, close] of panels) {
    const opener = host.querySelector(open);
    assert.ok(opener, 'the entry offers ' + open);
    if (open.includes('ledger')) opener.click();
    else { opener.focus(); fx.action('confirm'); }
    const button = host.querySelector(close);
    assert.ok(button, 'the entry rendered ' + close);
    button.focus();
    assert.ok(fx.key('KeyM'), 'the panel keeps M from reaching the yard mute shortcut');
    assert.ok(!host.querySelector('.town-wasteland-map'), close);
    assert.ok(fx.document.activeElement === button, 'M leaves panel focus in place');
    button.click();
  }
  fx.key('KeyM');
  assert.ok(host.querySelector('.town-wasteland-map'), 'M still opens the map when no town panel is open');
  fx.key('KeyM');
  assert.ok(!host.querySelector('.town-wasteland-map'), 'M still closes its own map');
});

const settleTown = () => new Promise(resolve => setImmediate(resolve));

for (const refusedSave of [false, true]) {
  await test(`an unsaved road survives a refused visit${refusedSave ? ' and refused snapshot save' : ''}`, async () => {
    const fx = await townEntryFixture();
    const store = pageTownStore();
    const other = createTown(69, 'Other mayor');
    other.id = fx.town.id + '-visit';
    other.mayors = ['other-mayor'];
    await saveTown(other, {store, reason: 'visit fixture'});
    const [visitedBefore] = await store.towns([other.id]);
    const reported = [];
    const {host} = await fx.open({onOpenError: error => reported.push(error.message)});
    const canvas = host.querySelector('canvas');
    selectTool(fx, host, 'road', false);
    const road = {x: 0, z: 0};
    const point = cellScreenPoint(fx, road);
    dispatchPointer(canvas, 'pointerdown', point);
    dispatchPointer(canvas, 'pointerup', point);
    assert.deepEqual(host.__town.buildings.map(coords), [road]);
    assert.deepEqual((await store.load(fx.town.id)).town.buildings, [], 'the road is still unsaved');

    host.querySelector('[data-town-action="visit"]').click();
    await settleTown();
    const visit = host.querySelector('[data-visit-town]');
    assert.ok(visit, 'the real picker offers the other town');
    const writes = [];
    const clone = structuredClone, set = Map.prototype.set;
    let snapshotAttempts = 0;
    try {
      globalThis.structuredClone = value => {
        if (value?.id === other.id && value.town) throw new Error('The visited record was refused.');
        if (value?.id === fx.town.id && value.buildings?.some(row => row.x === road.x && row.z === road.z)) {
          snapshotAttempts++;
          if (refusedSave) throw new Error('The owner snapshot could not be saved.');
        }
        return clone(value);
      };
      Map.prototype.set = function (key, value) {
        if ([fx.town.id, other.id].includes(key) && value?.town?.id === key) writes.push(key);
        return set.call(this, key, value);
      };
      visit.focus();
      fx.action('confirm');
      await settleTown();
    } finally {
      globalThis.structuredClone = clone;
      Map.prototype.set = set;
    }

    assert.deepEqual((await store.towns([other.id]))[0], visitedBefore, 'the visited record is byte-equivalent');
    if (refusedSave) {
      assertYardRestored(fx);
      assert.match(reported.join(' '), /owner snapshot could not be saved/);
      assert.equal(snapshotAttempts, 1);
      assert.deepEqual(writes, [], 'a refused owner save writes neither town');
      assert.deepEqual((await store.load(fx.town.id)).town.buildings, []);
      await fx.open();
      await settleTown();
    } else {
      assert.deepEqual(reported, []);
      assert.deepEqual(writes, [fx.town.id], 'the refused visit saves exactly one owner snapshot');
    }
    const returned = fx.document.body.querySelector('.town-entry');
    assert.ok(returned && returned !== host, 'the owner town opens again');
    assert.deepEqual(returned.__town.buildings.map(coords), [road]);
    if (!refusedSave) assert.match(returned.querySelector('.town-entry-interface').innerHTML, /<strong>NEXT<\/strong><span>The visited record was refused\./i);
    assert.deepEqual((await store.load(fx.town.id)).town.buildings.map(coords), [road], 'the road reaches memory storage');
    assert.deepEqual((await store.towns([other.id]))[0], visitedBefore);
  });
}

await test('a damaged take-over row leaves the other onboarding choices available', async () => {
  const fx = await townEntryFixture({owner: false});
  const other = createTown(71, 'Another town');
  other.id = fx.town.id + '-available';
  other.mayors = [];
  await saveTown(other, {store: pageTownStore(), reason: 'test fixture'});
  const reported = [];
  const pending = fx.open({onOpenError: error => reported.push(error.message)});
  await settleTown();
  const host = fx.document.body.querySelector('.town-entry');
  const damaged = host.querySelector(`[data-takeover="${fx.town.id}"]`);
  const clone = structuredClone;
  try {
    globalThis.structuredClone = value => value?.town?.id === fx.town.id ? {...clone(value), town: null} : clone(value);
    damaged.click();
    await settleTown();
  } finally { globalThis.structuredClone = clone; }
  assert.ok(host.contains(damaged) && fx.document.body.contains(host), 'the naming note stays on screen');
  assert.match(damaged.parentElement.children[damaged.parentElement.children.indexOf(damaged)-1].textContent,
    /damaged and no good copy/);
  assert.ok(host.querySelector('form'), 'starting a new town is still offered');
  host.querySelector(`[data-takeover="${other.id}"]`).click();
  assert.equal((await pending)?.town.id, other.id, 'the other row can still be taken over');
  assert.deepEqual(reported, []);
});

await test('M closes a map over a newly open mission card', async () => {
  const fx = await townEntryFixture({withMission: true}), {host} = await fx.open();
  fx.key('KeyM');
  assert.ok(host.querySelector('.town-wasteland-map'));
  host.querySelector('[data-town-mission-open]').click();
  assert.ok(host.querySelector('.town-mission-card'));
  fx.key('KeyM');
  assert.ok(!host.querySelector('.town-wasteland-map'), 'M closes the map first');
  assert.ok(host.querySelector('.town-mission-card'), 'the mission card remains open');
  host.querySelector('[data-town-mission-later]').click();
  const [deed] = TOWN_DEEDS;
  host.__town.deeds = {items: {[deed.id]: {ownerId: 'vane'}}};
  host.__town.dispatch = {explored: [deed.territoryId]};
  fx.key('KeyM');
  const offer = host.querySelector('input[type="number"]');
  assert.ok(offer, 'the open map offers a numeric bid');
  offer.focus();
  fx.key('KeyM');
  assert.ok(!host.querySelector('.town-wasteland-map'), 'M closes the map while the bid field has focus');
});

await test('a plan keeps stepping a cell when the pointer reaches the inset', async () => {
  const fx = await townEntryFixture(), {host} = await fx.open();
  selectTool(fx, host, 'road', true);
  const start = reticleCell(host);
  for (let press = 1; press <= 14; press++) {
    fx.action('right');
    assert.deepEqual(reticleCell(host), {x: start.x + press, z: start.z}, 'right press ' + press);
  }
  const targetX = fx.view.camera.userData.townView.target.x;
  assert.ok(targetX >= TOWN_CELL_METRES && targetX % TOWN_CELL_METRES === 0, 'the camera pans in whole cells');
});

for (const pointerEvent of ['pointerleave', 'pointerdown']) {
  await test(`camera motion forgets an old mouse position after ${pointerEvent}`, async () => {
    const fx = await townEntryFixture(), {host} = await fx.open();
    const canvas = host.querySelector('canvas');
    selectTool(fx, host, 'road', false);
    canvas.focus();
    dispatchPointer(canvas, 'pointermove', cellScreenPoint(fx, {x: 1, z: 1}));
    assert.equal(placementDrawn(fx).length, 1);
    const offGround = {x: 0, y: -12000};
    assert.equal(host.__townPickGround(offGround.x,offGround.y), null);
    dispatchPointer(canvas, pointerEvent, offGround);
    let picks = 0;
    const pick = fx.view.pickGround;
    fx.view.pickGround = (...args) => { picks++; return pick(...args); };
    fx.view.move({right: 40});
    fx.window.dispatchEvent(new Event('resize'));
    assert.deepEqual(placementDrawn(fx), [], 'the camera does not restore the ghost');
    assert.equal(picks, 0, 'the camera does not reuse the previous mouse coordinates');
  });
}

await test('ten right presses pick ten cells before and after two zoom-out actions', async () => {
  const fx = await townEntryFixture(), {host} = await fx.open();
  selectTool(fx, host, 'road', true);
  const travel = direction => { for (let i = 0; i < 10; i++) fx.action(direction); };
  const start = reticleCell(host);
  travel('right');
  const close = reticleCell(host);
  travel('left');
  for (let i = 0; i < 2; i++) host.querySelector('[data-town-action="zoom-out"]').click();
  fx.view.step(0);
  const farther = reticleCell(host);
  travel('right');
  assert.deepEqual([close, reticleCell(host)], [
    {x: start.x+10, z: start.z}, {x: farther.x+10, z: farther.z},
  ]);
});
