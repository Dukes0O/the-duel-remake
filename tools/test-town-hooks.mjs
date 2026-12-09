import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {createTown,stepTown} from '../src/town/index.js';
import {createTownStore,readTownPointer,saveTown,TOWN_POINTER_KEY} from '../src/town/town-store.js';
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
const {TOWN_DEEDS} = await import('../src/machines/work/content/deeds.js');
const {TOWN_CELL_METRES} = await import('../src/machines/work/town-world-data.js');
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
const {startTown, saveTownFromDrive} = await import(entryURL);
const {saveTownAfterFlight} = await import('../src/town/town-page-store.js');
async function saveFixtureFlight(town) {
  const [record] = await pageTownStore().towns([town.id]);
  return saveTownAfterFlight(town, {playerId: town.mayors[0], record});
}
const {captureCareer, restoreCareerBackup} = await import('../src/career-backup.js');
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

await test('a refused visit reopens the already-saved owner town without a second write', async () => {
  const {host, home, other, road, mounted, choose, store, observe} = await visitSaveFixture();
  assert.deepEqual(await observe(choose, {refuseVisit: true}), ['write owner', 'load visitor']);
  const returned = mounted();
  assert.ok(returned && returned !== host, 'the owner town opens again');
  assert.ok(returned.__town === home);
  assert.deepEqual(returned.__town.buildings.map(coords), [road]);
  assert.match(returned.querySelector('.town-entry-interface').innerHTML, /<strong>NEXT<\/strong><span>The visited record was refused\./i);
  assert.deepEqual((await store.load(home.id)).town.buildings.map(coords), [road], 'the road reaches memory storage');
  assert.equal((await store.load(other.id, {readOnly:true})).town.buildings.length, 0);
});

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

async function visitSaveFixture(openOptions) {
  const fx = await townEntryFixture();
  const store = pageTownStore();
  const other = createTown(69, 'Other mayor');
  other.id = fx.town.id + '-visit-save';
  other.mayors = ['other-mayor'];
  await saveTown(other, {store, reason: 'visit fixture'});
  const visitedBytes = async () => JSON.stringify((await store.towns([other.id]))[0],
    (_key, value) => typeof value === 'bigint' ? {$townBigInt: String(value)} : value);
  const before = await visitedBytes();
  const openErrors = [];
  const {host} = await fx.open(openOptions ?? {onOpenError: error => openErrors.push(error.message)});
  const home = host.__town;
  selectTool(fx, host, 'road', false);
  const canvas = host.querySelector('canvas');
  const road = {x: 0, z: 0};
  const point = cellScreenPoint(fx, road);
  dispatchPointer(canvas, 'pointerdown', point);
  dispatchPointer(canvas, 'pointerup', point);
  assert.deepEqual(home.buildings.map(coords), [road]);
  assert.deepEqual((await store.load(home.id)).town.buildings, [], 'the owner has a road younger than the last save');
  host.querySelector('[data-town-action="visit"]').click();
  await settleTown();
  const choice = host.querySelector('[data-visit-town]');
  assert.ok(choice, 'the real picker offers the other town');
  const mounted = () => fx.document.body.querySelector('.town-entry');

  async function observe(action, {refuseSave = false, refuseVisit = false} = {}) {
    const operations = [];
    const clone = structuredClone, set = Map.prototype.set;
    try {
      globalThis.structuredClone = value => {
        if (value?.id === other.id && value.town) {
          operations.push('load visitor');
          if (refuseVisit) throw new Error('The visited record was refused.');
        }
        if (refuseSave && value?.id === home.id && Array.isArray(value.buildings)) {
          operations.push('refuse owner');
          throw new Error('The owner save was refused.');
        }
        return clone(value);
      };
      Map.prototype.set = function (key, value) {
        if (key === home.id && value?.town?.id === key && typeof value.savedAt === 'string') operations.push('write owner');
        if (key === other.id && value?.town?.id === key && typeof value.savedAt === 'string') operations.push('write visitor');
        return set.call(this, key, value);
      };
      action();
      await settleTown();
    } finally {
      globalThis.structuredClone = clone;
      Map.prototype.set = set;
    }
    assert.equal(await visitedBytes(), before, 'the visited record is byte-for-byte unchanged');
    return operations;
  }
  return {fx, store, other, host, home, road, mounted, observe, openErrors,
    choose: () => { choice.focus(); fx.action('confirm'); }};
}

await test('choosing a visit writes the owner road before the visited record is loaded', async () => {
  const {home, other, road, mounted, choose, store, observe} = await visitSaveFixture();
  assert.deepEqual(await observe(choose), ['write owner', 'load visitor']);
  assert.equal(mounted().__town.id, other.id);
  assert.deepEqual((await store.load(home.id)).town.buildings.map(coords), [road]);
});

await test('a refused pre-visit save keeps the mounted owner town open with its road', async () => {
  const {home, host, road, other, mounted, choose, store, observe} = await visitSaveFixture();
  assert.deepEqual(await observe(choose, {refuseSave: true}), ['refuse owner']);
  assert.ok(mounted() === host, 'the same owner entry stays mounted');
  assert.deepEqual(mounted().__town.buildings.map(coords), [road]);
  assert.match(host.querySelector('.town-entry-interface').innerHTML, /<strong>NEXT<\/strong><span>The owner save was refused\./);
  assert.deepEqual((await store.load(home.id)).town.buildings, []);
  assert.deepEqual(await observe(() => {
    host.querySelector('[data-town-action="visit"]').click();
  }), ['load visitor'], 'the picker can be opened again without saving');
  assert.deepEqual(await observe(() => host.querySelector('[data-visit-town]').click()), ['write owner', 'load visitor']);
  assert.equal(mounted().__town.id, other.id);
});

for (const useEscape of [false, true]) {
  await test('a refused owner save on ' + (useEscape ? 'Escape' : 'RETURN') + ' reopens the owner snapshot and allows retry', async () => {
    const {fx, home, other, road, mounted, choose, store, observe} = await visitSaveFixture();
    await observe(choose);
    const visiting = mounted();
    assert.equal(visiting.__town.id, other.id);
    const leave = () => {
      if (useEscape) fx.key('Escape');
      else visiting.querySelector('[data-town-action="yard"]').click();
    };
    const operations = await observe(() => { leave(); leave(); }, {refuseSave: true});
    const returned = mounted();
    assert.equal(returned.__town.id, home.id, 'the player is back home even though saving failed');
    assert.ok(returned.__town === home, 'return reopens the original in-memory snapshot');
    assert.deepEqual(operations, ['refuse owner'], 'repeated input shares the same save attempt');
    assert.deepEqual(returned.__town.buildings.map(coords), [road]);
    assert.match(returned.querySelector('.town-entry-interface').innerHTML, /<strong>NEXT<\/strong><span>The owner save was refused\./);
    assert.deepEqual(await observe(() => returned.querySelector('[data-town-action="yard"]').click()), ['write owner']);
    assertYardRestored(fx);
    assert.deepEqual((await store.load(home.id)).town.buildings.map(coords), [road]);
  });
}

await test('a refused return save retains the owner snapshot through a failed reopen', async () => {
  const {fx, home, mounted, choose, observe, openErrors} = await visitSaveFixture();
  await observe(choose);
  fx.sceneError = new Error('The owner scene was refused.');
  assert.deepEqual(await observe(() => mounted().querySelector('[data-town-action="yard"]').click(),
    {refuseSave: true}), ['refuse owner']);
  assertYardRestored(fx);
  assert.deepEqual(openErrors, ['The owner scene was refused.']);
  fx.sceneError = null;
  assert.deepEqual(await observe(() => { void fx.open(); }), ['write owner'], 'the next opening retries the pending save');
  assert.ok(mounted().__town === home, 'the next opening uses the retained snapshot');
});

await test('dispatching the hidden backup action on the mounted visit writes and exports nothing', async () => {
  const {fx, other, mounted, choose, observe} = await visitSaveFixture();
  await observe(choose);
  const visiting = mounted();
  assert.equal(visiting.__town.id, other.id);
  const visit = fx.document.createElement('button');
  visit.setAttribute('data-town-action', 'visit');
  visiting.querySelector('.town-entry-interface').append(visit);
  assert.deepEqual(await observe(() => visit.click()), [], 'a hidden VISIT cannot start a visitor write');
  assert.ok(!visiting.querySelector('.town-visit-picker'));
  const backup = fx.document.createElement('button');
  backup.setAttribute('data-town-action', 'backup');
  visiting.querySelector('.town-entry-interface').append(backup);
  const previous = globalThis.showSaveFilePicker;
  let exports = 0;
  try {
    globalThis.showSaveFilePicker = async () => {
      exports++;
      return {createWritable: async () => ({write() {}, close() {}})};
    };
    assert.deepEqual(await observe(() => backup.click()), []);
    assert.equal(exports, 0);
  } finally { globalThis.showSaveFilePicker = previous; }
});

await test('opening without a selected player leaves the yard and does not read a town', async () => {
  const fx = await townEntryFixture();
  fx.app.player = null;
  fx.app.menuNavigation.sync();
  const clone = structuredClone;
  let reads = 0, reported;
  try {
    globalThis.structuredClone = value => {
      if (value?.town?.id === fx.town.id) reads++;
      return clone(value);
    };
    await fx.open({townId: fx.town.id, visiting: true, onOpenError: error => { reported = error; }});
  } finally { globalThis.structuredClone = clone; }
  assert.match(reported?.message ?? '', /choose a player/i);
  assert.equal(reads, 0);
  assertYardRestored(fx);
});

const staleNotice = 'An unsaved copy of this town was older than the saved one and was not used.';
const recordBytes = value => JSON.stringify(value, (_key, row) => typeof row === 'bigint' ? {$townBigInt: String(row)} : row);

async function pendingTownFixture() {
  const fixture = await visitSaveFixture();
  const {fx, choose, observe, mounted} = fixture;
  await observe(choose);
  fx.sceneError = new Error('The owner scene was refused.');
  assert.deepEqual(await observe(() => mounted().querySelector('[data-town-action="yard"]').click(),
    {refuseSave: true}), ['refuse owner']);
  assertYardRestored(fx);
  fx.sceneError = null;
  return fixture;
}

const replacementWriters = {
  'town file': ({store}, newer) => store.importTown(recordBytes({format: 'the-duel-town', version: 2, town: newer})),
  'career restore': async ({store}, newer) => {
    const [record] = await store.towns([newer.id]);
    const entries = captureCareer(localStorage);
    const backup = {id: 'pending-restore', entries, townRecords: [{...record, town: newer}]};
    const backupStore = {async load() { return structuredClone(backup); }};
    await restoreCareerBackup(backup.id, {storage: localStorage, townStore: store, backupStore});
  },
  'job/drive save': ({fx}, newer) => saveTownFromDrive(newer, 'mission', {playerId: fx.app.player.id}),
  'flight save': (_fixture, newer) => saveFixtureFlight(newer),
  'normal owner save': ({store}, newer) => saveTown(newer, {store}),
};

for (const [label, write] of Object.entries(replacementWriters)) {
  await test('a pending return snapshot cannot overwrite a ' + label, async () => {
    const fixture = await pendingTownFixture();
    const {fx, home, store, observe, mounted} = fixture;
    await write(fixture, {...structuredClone(home), name: 'Newer saved town', till: 777n});
    assert.equal(store.pendingTownSave(fx.app.player.id), undefined, 'the writer drops the snapshot immediately');
    const bytes = recordBytes((await store.towns([home.id]))[0]);
    const operations = await observe(() => { void fx.open(); });
    assert.deepEqual(operations.filter(op => op.startsWith('write ')), [], 'opening performs no town write');
    assert.equal(recordBytes((await store.towns([home.id]))[0]), bytes);
    assert.equal(mounted().__town.name, 'Newer saved town');
    assert.ok(mounted().querySelector('.town-entry-interface').innerHTML.includes('<span>' + staleNotice + '</span>'));
    mounted().querySelector('[data-town-action="yard"]').click();
    await settleTown();
    await fx.open();
    assert.ok(!mounted().querySelector('.town-entry-interface').innerHTML.includes(staleNotice), 'the notice is shown once');
  });
}

await test('a refused writer or a write to another town leaves the owner retry intact', async () => {
  const {fx, home, store, observe, mounted} = await pendingTownFixture();
  const originalClone = structuredClone;
  try {
    globalThis.structuredClone = value => {
      if (value?.id === home.id && value.name === 'Refused flight save') throw new Error('Flight save was refused.');
      return originalClone(value);
    };
    await assert.rejects(saveFixtureFlight({...home, name: 'Refused flight save'}), /Flight save was refused/);
  } finally { globalThis.structuredClone = originalClone; }
  const third = createTown(49, 'Third mayor');
  third.id = home.id + '-third';
  third.mayors = ['third-mayor'];
  await saveTown(third, {store});
  const bytes = recordBytes((await store.towns([third.id]))[0]);
  assert.deepEqual(await observe(() => { void fx.open(); }), ['write owner'], 'the unchanged owner record is retried once');
  assert.ok(mounted().__town === home);
  assert.ok(!mounted().querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
  assert.equal(recordBytes((await store.towns([third.id]))[0]), bytes);
});

await test('return handles a failed reopen when no opening-error callback was supplied', async () => {
  const yardMessages = [];
  const {fx, choose, observe, mounted} = await visitSaveFixture({
    onExit: error => yardMessages.push(error?.message),
  });
  await observe(choose);
  fx.sceneError = new Error('The owner scene was refused.');
  await observe(() => mounted().querySelector('[data-town-action="yard"]').click(), {refuseSave: true});
  assertYardRestored(fx);
  assert.deepEqual(yardMessages, ['The owner scene was refused.']);
});

await test('an interrupted career replacement rolls back before the pending owner save is retried', async () => {
  const {fx, home, store, observe, mounted} = await pendingTownFixture();
  const [prior] = await store.towns([home.id]);
  await store.install([{...prior, town: {...home, name: 'Uncommitted replacement'}}],
    {retainRecovery: true, restoreId: 'uncommitted-town'});
  // The existing career pointer never adopted the new restore id.
  const operations = await observe(() => { void fx.open(); });
  assert.deepEqual(operations, ['write owner', 'write owner'], 'the rollback and the retry each write the owner once');
  assert.ok(mounted().__town === home);
  assert.equal((await store.load(home.id)).town.name, home.name);
  assert.ok(!mounted().querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
});

await test('a drive snapshot kept after a refusal also yields to a newer flight save', async () => {
  const fx = await townEntryFixture();
  const store = pageTownStore();
  const oldDrive = {...fx.town, name: 'Refused drive snapshot'};
  const originalClone = structuredClone;
  try {
    globalThis.structuredClone = value => {
      if (value?.id === oldDrive.id && value.name === oldDrive.name) throw new Error('Drive save was refused.');
      return originalClone(value);
    };
    await assert.rejects(saveTownFromDrive(oldDrive, 'mission', {playerId: fx.app.player.id}), /Drive save was refused/);
  } finally {globalThis.structuredClone = originalClone;}
  assert.ok(store.pendingTownSave(fx.app.player.id)?.town === oldDrive);
  await saveFixtureFlight({...fx.town, name: 'Newer flight save'});
  const before = recordBytes((await store.towns([fx.town.id]))[0]);
  const {host} = await fx.open();
  assert.equal(host.__town.name, 'Newer flight save');
  assert.ok(host.querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
  assert.equal(recordBytes((await store.towns([fx.town.id]))[0]), before);
});

await test('a drive refused after a flight keeps the owner town against the flight save', async () => {
  const fx = await townEntryFixture();
  const store = pageTownStore();
  const entry = await fx.open();
  await entry.stop();
  assertYardRestored(fx);

  const home = entry.town;
  home.name = 'Saved after the flight';
  await saveFixtureFlight(home);
  home.name = 'Kept after the drive';
  const originalClone = structuredClone;
  try {
    globalThis.structuredClone = value => {
      if (value === home) throw new Error('Drive save was refused.');
      return originalClone(value);
    };
    await assert.rejects(saveTownFromDrive(home, 'mission', {playerId: fx.app.player.id}), /Drive save was refused/);
  } finally { globalThis.structuredClone = originalClone; }
  assert.equal((await store.towns([home.id]))[0].town.name, 'Saved after the flight');

  const reopened = await fx.open();
  await settleTown();
  assert.ok(reopened.town === home, 'the latest snapshot is opened');
  assert.equal((await store.towns([home.id]))[0].town.name, 'Kept after the drive');
  assert.ok(!reopened.host.querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
});

await test('a failed prune after visiting keeps the committed return and the next owner edit', async () => {
  const {fx, home, store, road, mounted, choose, observe} = await visitSaveFixture();
  for (let i = 0; i < 3; i++) await saveTown(home, {store, reason: 'older copy'});
  await observe(choose);
  const originalDelete = Map.prototype.delete;
  let refused = 0;
  try {
    Map.prototype.delete = function (key) {
      if (typeof key === 'string' && key.startsWith(home.id + ':')) {
        refused++;
        throw new Error('The old town copy could not be pruned.');
      }
      return originalDelete.call(this, key);
    };
    assert.deepEqual(await observe(() => mounted().querySelector('[data-town-action="yard"]').click()), ['write owner']);
  } finally { Map.prototype.delete = originalDelete; }
  assert.equal(refused, 1);
  const returned = mounted();
  assert.ok(returned.__town === home);
  assert.match(returned.querySelector('.town-entry-interface').innerHTML, /The old town copy could not be pruned\./);

  const newRoad = {x: 1, z: 0};
  selectTool(fx, returned, 'road', false);
  const point = cellScreenPoint(fx, newRoad);
  const canvas = returned.querySelector('canvas');
  dispatchPointer(canvas, 'pointerdown', point);
  dispatchPointer(canvas, 'pointerup', point);
  assert.deepEqual(home.buildings.map(coords), [road, newRoad]);
  assert.deepEqual(await observe(() => returned.querySelector('[data-town-action="yard"]').click()), ['write owner']);
  assertYardRestored(fx);
  const reopened = await fx.open();
  assert.deepEqual(reopened.town.buildings.map(coords), [road, newRoad]);
  assert.ok(!reopened.host.querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
});

async function memoryTownRows(store, townId) {
  const get = Map.prototype.get;
  let towns;
  try {
    Map.prototype.get = function (key) {
      const row = get.call(this, key);
      if (key === townId && row?.town?.id === townId) towns = this;
      return row;
    };
    await store.towns([townId]);
  } finally { Map.prototype.get = get; }
  assert.ok(towns, 'the real memory primary row was found');
  return towns;
}

for (const jobFirst of [true, false]) {
  await test('a stale drive retry warns once with the ' + (jobFirst ? 'job' : 'town') + ' screen first', async () => {
    const {fx, home, store} = await pendingTownFixture();
    const {createTownJobRun} = await import('../src/world/jobs/town-jobs.js');
    const {arenaResultsScreen} = await import('../src/screen-arena.js');
    const towns = await memoryTownRows(store, home.id);
    const newer = structuredClone(towns.get(home.id));
    const newerName = jobFirst ? 'Written in another page' : 'Written by a flight in this page';
    newer.town.name = newerName;
    if (jobFirst) towns.set(home.id, newer);
    else await saveFixtureFlight(newer.town);

    const runner = createTownJobRun({town: home, runId: 'stale-town-drive',
      save: (town, reason) => saveTownFromDrive(town, reason, {playerId: fx.app.player.id})});
    const worldJob = {definition: {kind: 'town-job', id: 'town-haul', name: 'Town haul'}};
    const result = {winnerId: 'player'};
    const state = {arena: {mode: 'world-job', worldJob, result}};
    const output = {metric: () => '', action: () => '', escapeHTML: String};
    assert.equal((await runner.settle(worldJob)).saved, false);
    const openTown = async () => (await fx.open()).host.querySelector('.town-entry-interface').innerHTML;
    const jobText = () => arenaResultsScreen(state, output).description;
    const first = jobFirst ? jobText() : await openTown();
    const second = jobFirst ? await openTown() : jobText();
    assert.equal(first.split(staleNotice).length - 1, 1);
    assert.ok(!second.includes(staleNotice), 'the later screen omits the warning');
    // The once-only notice may already have been read on the town screen. The job's results still say what happened.
    if (!jobFirst) assert.ok(second.includes('This run was not saved because the town has a newer save.'),
      'a refused job never shows TRY AGAIN without a sentence');
    assert.equal(jobText().split(staleNotice).length - 1, Number(jobFirst), 'redrawing keeps the first job message stable');

    await runner.settle(worldJob);
    assert.equal(towns.get(home.id).town.name, newerName, 'leaving the job cannot retry the discarded town');
  });
}

async function haulFixture({replaceDuringRun = false, start = true, sharedTown = false} = {}) {
  const fx = await townEntryFixture({withMission: true});
  const home = fx.town, store = pageTownStore();
  const {App} = await import('../src/app.js');
  const {finishArenaEvent} = await import('../src/arena/arena-event.js');
  const {createFeatureFlags} = await import('../src/feature-flags.js');
  const {createPlayerRegistry, savePlayers} = await import('../src/progression.js');
  const {arenaResultsScreen} = await import('../src/screen-arena.js');
  const {screenAction} = await import('../src/screen-results.js');

  const owner = fx.app.player.id;
  const registry = createPlayerRegistry();
  registry.players[0].id = registry.activePlayerId = owner;
  if (sharedTown) {
    const otherMayor = 'other-mayor';
    home.mayors.unshift(otherMayor);
    await saveTown(home, {store});
    registry.players.push({...registry.players[0], id: otherMayor, name: 'Other mayor'});
  }
  assert.ok(savePlayers(registry));
  fx.window.location = {search: ''};
  const app = new App();
  app.audio.unlock = () => {};
  app.duel.featureFlags = createFeatureFlags({storage: null, overrides: {'hidden-road': true, 'wasteland-town': true}});
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
  assert.ok(app._saveProfile());
  const state = app.duel.state;
  state.status = 'exploring';
  state.playerId = owner;
  state.hiddenRoadJourney = {id: 'town-retry-yard', phase: 'arrived', departed: true};
  state.wastelandGateDiscovered = true;
  assert.ok(app.isYardHomeActive());

  const newer = {...structuredClone(home), name: 'Current saved town', till: 777n};
  const [departureRecord] = await store.towns([home.id]);
  if (start) assert.ok(await app.startTownJob(home, 'town-salvage-run', {departureRecord}));
  if (replaceDuringRun) await saveFixtureFlight(newer);

  async function finish({deliveredKg} = {}) {
    const {worldJob} = app.duel.state.arena;
    if (deliveredKg !== undefined) {
      worldJob.job.done = true;
      worldJob.job.stepIndex = worldJob.job.steps.length;
      worldJob.haulResult = {good: 'salvage', deliveredKg, lostKg: 0,
        sentence: 'The haul reached the town pile.'};
    }
    finishArenaEvent(app.duel, deliveredKg === undefined ? 'job-quit' : 'job-complete',
      deliveredKg === undefined ? 'raiders' : 'player');
    return app._townJob.settlement;
  }
  const screen = () => arenaResultsScreen(app.duel.state, {metric: (label, value) => label + ' ' + value,
    action: screenAction, escapeHTML: String});
  async function tryAgain() {
    const panel = fx.document.createElement('section');
    panel.innerHTML = screen().actions;
    const button = panel.querySelector('[data-action="world-job-retry"]');
    assert.ok(button, 'the result offers TRY AGAIN through the world-job retry action');
    assert.match(panel.innerHTML, /TRY AGAIN/);
    assert.match(router, /case 'world-job-retry':\s*app\.worldJobAgain/);
    let restart;
    button.onclick = () => { restart = app.worldJobAgain(); };
    button.click();
    return restart;
  }
  return {app, fx, home, newer, store, finish, screen, tryAgain};
}

await test('TRY AGAIN after a refused town job saves the next haul on the current town', async () => {
  const {app, home, store, finish, screen, tryAgain} = await haulFixture({replaceDuringRun: true});
  try {
    const firstRunId = app.runId;
    assert.equal((await finish()).saved, false);
    assert.ok(screen().description.includes(staleNotice));
    assert.ok(await tryAgain(), 'TRY AGAIN starts a fresh run');
    assert.notEqual(app.runId, firstRunId);
    assert.notEqual(app._townJob.town, home, 'it leaves the discarded object behind');
    assert.equal(app._townJob.town.name, 'Current saved town');
    assert.equal((await finish({deliveredKg: 3000})).saved, true);
    const {town} = await store.load(home.id);
    assert.equal(town.name, 'Current saved town');
    assert.equal(town.till, 777n);
    assert.deepEqual(town.missions.settled, [app.runId]);
    assert.equal(town.missions.totals.salvage.deliveredKg, 3000);
  } finally { app.dispose(); }
});

await test('a later stale haul reports the refusal in its results and leaves the newer town intact', async () => {
  const {app, home, newer, store, finish, screen, tryAgain} = await haulFixture({replaceDuringRun: true});
  try {
    assert.equal((await finish()).saved, false);
    assert.ok(screen().description.includes(staleNotice));
    assert.ok(await tryAgain());
    const later = {...structuredClone(newer), name: 'Saved during the new haul', till: 888n};
    await saveFixtureFlight(later);
    assert.equal((await finish({deliveredKg: 5000})).saved, false);
    const results = screen();
    assert.equal(results.description.split(staleNotice).length - 1, 1, 'the new run reports its own refusal');
    assert.doesNotMatch(results.description, /The haul reached the town pile/);
    assert.match(results.metrics, /SCRAP EARNED/, 'the independently saved wallet result stays visible');
    assert.match(results.actions, /data-action="world-job-retry"[^>]*><span>TRY AGAIN/);
    const {town} = await store.load(home.id);
    assert.equal(town.name, later.name);
    assert.equal(town.till, 888n);
    assert.equal(town.missions?.totals?.salvage, undefined);
    assert.ok(await tryAgain(), 'a later refusal also allows TRY AGAIN');
    assert.equal(app._townJob.town.name, later.name);
  } finally { app.dispose(); }
});

await test('a kept replay saved from town can later start a new job on the same town', async () => {
  const {app, fx, store, finish, screen, tryAgain} = await haulFixture({replaceDuringRun: true});
  try {
    assert.equal((await finish()).saved, false);
    assert.ok(screen().description.includes(staleNotice));
    assert.ok(await tryAgain());
    const current = app._townJob.town;
    const clone = structuredClone;
    try {
      globalThis.structuredClone = value => {
        if (value === current) throw new Error('The drive save was temporarily refused.');
        return clone(value);
      };
      assert.equal((await finish({deliveredKg: 1000})).saved, false);
    } finally { globalThis.structuredClone = clone; }

    const opened = await fx.open();
    assert.ok(opened.town === current, 'the town opens the kept job snapshot');
    await settleTown();
    await opened.stop();
    assert.equal((await store.load(current.id)).town.missions.totals.salvage.deliveredKg, 1000);
    assert.ok(await app.startTownJob(current, 'town-salvage-run'));
    assert.equal((await finish({deliveredKg: 2000})).saved, true, 'the new job can save over the owner’s own save');
    assert.equal((await store.load(current.id)).town.missions.totals.salvage.deliveredKg, 3000);
  } finally { app.dispose(); }
});

await test('a second successful haul keeps the flight save made between runs', async () => {
  const {app, home, store, finish, tryAgain} = await haulFixture();
  try {
    assert.equal((await finish()).saved, true, 'the first run saved before TRY AGAIN');
    const {town: beforeFlight} = await store.load(home.id);
    const flown = {...beforeFlight, name: 'Saved between hauls', till: 855n};
    await saveFixtureFlight(flown);

    assert.ok(await tryAgain());
    assert.equal((await finish({deliveredKg: 3000})).saved, true);
    const {town} = await store.load(home.id);
    assert.equal(town.name, flown.name, 'the second haul does not overwrite the flight save');
    assert.equal(town.till, 855n);
    assert.equal(town.missions.totals.salvage.deliveredKg, 3000);
  } finally { app.dispose(); }
});

await test('TRY AGAIN reports a town read failure and can be pressed again', async () => {
  const {app, home, store, finish, screen, tryAgain} = await haulFixture();
  try {
    assert.equal((await finish()).saved, true);
    const arena = app.duel.state.arena, runId = app.runId;
    const [before] = await store.towns([home.id]);
    const clone = structuredClone;
    const message = 'The saved town could not be read yet.';
    let restarted;
    try {
      globalThis.structuredClone = value => {
        if (value?.id === home.id && value.town?.id === home.id) throw new Error(message);
        return clone(value);
      };
      restarted = await tryAgain();
    } finally { globalThis.structuredClone = clone; }

    assert.equal(restarted, false, 'a refused load starts no run');
    assert.ok(app.duel.state.arena === arena);
    assert.equal(app.runId, runId);
    assert.ok(screen().description.includes(message));
    assert.deepEqual((await store.towns([home.id]))[0], before);
    assert.ok(await tryAgain(), 'the same results action starts the job once reading works');
    assert.notEqual(app.runId, runId);
  } finally { app.dispose(); }
});

for (const removed of [true, false]) {
  await test('TRY AGAIN refuses when the town ' + (removed ? 'was removed' : 'has a different mayor'), async () => {
    const {app, home, store, finish, screen, tryAgain} = await haulFixture();
    try {
      assert.equal((await finish()).saved, true);
      const arena = app.duel.state.arena, runId = app.runId;
      const [before] = await store.towns([home.id]);
      if (removed) {
        const towns = await memoryTownRows(store, home.id);
        towns.delete(home.id);
        localStorage.setItem(TOWN_POINTER_KEY, JSON.stringify({version: 1, ids: readTownPointer().filter(id => id !== home.id)}));
      } else {
        await saveTown({...before.town, mayors: ['another-mayor']}, {store});
      }
      const current = await store.towns([home.id]);

      assert.equal(await tryAgain(), false, 'the old results cannot start a job on this town');
      assert.ok(app.duel.state.arena === arena);
      assert.equal(app.runId, runId);
      assert.match(screen().description, /Your saved town could not be opened for this run\./);
      assert.deepEqual(await store.towns([home.id]), current);
    } finally { app.dispose(); }
  });
}

async function finishWithRefusedTownWrite({home, store, finish}) {
  const towns = await memoryTownRows(store, home.id);
  const set = Map.prototype.set;
  let refusals = 0;
  try {
    Map.prototype.set = function(key, value) {
      if (this === towns && key === home.id && refusals === 0) {
        refusals++;
        throw new Error('Town storage is busy.');
      }
      return set.call(this, key, value);
    };
    assert.equal((await finish()).saved, false);
  } finally { Map.prototype.set = set; }
  assert.equal(refusals, 1);
}

await test('a first town launch with a refused record read stays in town and says why', async () => {
  const {app, fx, home, store} = await haulFixture({start: false});
  const {host} = await fx.open({app});
  const launch = app.startTownJob.bind(app);
  let starting;
  // Exercise the first-launch load fallback when there is no departure record available.
  app.startTownJob = (town, jobId, {departureRecord, ...options}) => {
    assert.ok(departureRecord);
    starting = launch(town, jobId, options);
    return starting;
  };
  const towns = await memoryTownRows(store, home.id);
  const set = Map.prototype.set, clone = structuredClone;
  let writes = 0, refusedReads = 0;
  try {
    Map.prototype.set = function(key, value) {
      if (this === towns && key === home.id) writes++;
      return set.call(this, key, value);
    };
    globalThis.structuredClone = value => {
      if (writes && value?.id === home.id && value.town?.id === home.id) {
        refusedReads++;
        throw new Error('The town record read was refused.');
      }
      return clone(value);
    };
    host.querySelector('[data-town-mission-open]').click();
    host.querySelector('[data-town-mission-go]').click();
    await settleTown();
    assert.ok(starting, 'GO YOURSELF requested the first run');
    assert.equal(await starting, false);
    await settleTown();
  } finally {
    Map.prototype.set = set;
    globalThis.structuredClone = clone;
  }
  try {
    assert.equal(writes, 1, 'the owner’s departure save committed before the admission read');
    assert.ok(!app._townJob, 'the first load refusal starts no job');
    assert.equal(refusedReads, 1);
    assert.ok(fx.document.body.querySelector('.town-entry') === host);
    const status = host.querySelector('.town-entry-interface').innerHTML;
    assert.match(status, /<strong>NEXT<\/strong><span>Your saved town could not be opened for this run\.<\/span>/);
    assert.ok(host.querySelector('[data-town-mission-go]'), 'the job can be selected again from town');
  } finally { app.dispose(); }
});

await test('TRY AGAIN refuses a newer town before driving after a temporary write failure', async () => {
  const fixture = await haulFixture();
  const {app, home, store, screen, tryAgain} = fixture;
  try {
    await finishWithRefusedTownWrite(fixture);
    const previousRun = app._townJob, arena = app.duel.state.arena;
    await saveFixtureFlight({...structuredClone(home), name: 'Saved before the retry', till: 888n});
    const [newer] = await store.towns([home.id]);

    assert.equal(await tryAgain(), false, 'the stale replay never enters the drive');
    assert.ok(app._townJob === previousRun && app.duel.state.arena === arena);
    assert.equal(screen().description, staleNotice);
    assert.deepEqual((await store.towns([home.id]))[0], newer);
    assert.ok(await tryAgain(), 'the next press starts on the current saved town');
    assert.equal(app._townJob.town.name, newer.town.name);
  } finally { app.dispose(); }
});

await test('a temporary town write keeps the playing co-mayor’s snapshot and TRY AGAIN can save it', async () => {
  const fixture = await haulFixture({sharedTown: true});
  const {app, home, store, finish, tryAgain} = fixture;
  try {
    const playingMayor = app.player.id, otherMayor = home.mayors[0];
    const snapshot = app._townJob.town;
    assert.notEqual(playingMayor, otherMayor);
    snapshot.till = 444n;
    await finishWithRefusedTownWrite(fixture);

    assert.ok(store.pendingTownSave(playingMayor)?.town === snapshot, 'the unsaved copy belongs to the player who drove');
    assert.equal(store.pendingTownSave(otherMayor), undefined);
    assert.ok(await tryAgain(), 'the saved town is still the record this run started from');
    assert.equal((await finish({deliveredKg: 1000})).saved, true);
    const {town} = await store.load(home.id);
    assert.equal(town.till, 444n);
    assert.equal(town.missions.totals.salvage.deliveredKg, 1000);
    assert.equal(store.pendingTownSave(playingMayor), undefined);
  } finally { app.dispose(); }
});

await test('another mayor’s save during the drive survives and the playing mayor receives the refusal', async () => {
  const {app, home, store, finish, screen} = await haulFixture({sharedTown: true});
  try {
    const playingMayor = app.player.id, otherMayor = home.mayors[0];
    await saveFixtureFlight({...structuredClone(home), name: 'Other mayor’s town save', till: 555n});
    const [newer] = await store.towns([home.id]);

    assert.equal((await finish({deliveredKg: 1000})).saved, false);
    assert.deepEqual((await store.towns([home.id]))[0], newer, 'the job cannot overwrite the other mayor’s save');
    assert.ok(store.hasStaleTownNotice(playingMayor));
    assert.equal(store.hasStaleTownNotice(otherMayor), false);
    assert.equal(screen().description, staleNotice);
    assert.match(screen().actions, /TRY AGAIN/);
  } finally { app.dispose(); }
});

for (const exit of ['returnToMenu', 'dispose']) {
  await test('a helicopter town save keeps a newer record on ' + exit, async () => {
    const {app, fx, home, store} = await haulFixture({start: false});
    const {createFeatureFlags} = await import('../src/feature-flags.js');
    const {heliOf} = await import('../src/heli/heli-save.js');
    app.duel.featureFlags = createFeatureFlags({storage: null,
      overrides: {'hidden-road': true, 'wasteland-town': true, helicopter: true, forestFire: true}});
    app.profile = {...app.profile, credits: 3000, heli: {...heliOf(app.profile), fuelKg: 300,
      lessons: {liftoff: true, hover: true, landing: true, carry: true}}};
    assert.ok(app._saveProfile());
    home.buildings.push({id: 'town-flight-pad', buildingId: 'helipad', regionId: 'scablands',
      x: 30, z: -12, width: 4, depth: 4, state: 'finished'});
    const departureRecord = await saveTown(home, {store});
    assert.ok(await app.startTownHeli(home, {departureRecord}));
    assert.ok(app.heliSession);

    const newer = {...structuredClone(departureRecord.town), name: 'Saved during the flight', till: 911n};
    const saved = await saveTown(newer, {store});
    app[exit]();
    try {
      const reopened = await fx.open();
      assert.equal(recordBytes((await store.towns([home.id]))[0]), recordBytes(saved), 'the flight cannot replace the newer row');
      const status = reopened.host.querySelector('.town-entry-interface').innerHTML;
      assert.match(status, new RegExp(staleNotice));
      assert.equal(status.split(staleNotice).length - 1, 1);
      assert.equal(reopened.town.name, newer.name);
      await reopened.stop();
      const again = await fx.open();
      assert.ok(!again.host.querySelector('.town-entry-interface').innerHTML.includes(staleNotice));
      await again.stop();
    } finally { if (exit !== 'dispose') app.dispose(); }
  });
}

for (const absent of [false, true]) {
  await test('the town shows the launch refusal when ' + (absent ? 'the job is absent' : 'there is no yard or arena'), async () => {
    const {app, fx} = await haulFixture({start: false});
    const {host} = await fx.open({app});
    const launch = app.startTownJob.bind(app);
    let starting;
    app.startTownJob = (town, jobId, options) => {
      starting = launch(town, absent ? 'missing-job' : jobId, options);
      return starting;
    };
    if (!absent) app.duel.state.status = 'menu';
    try {
      host.querySelector('[data-town-mission-open]').click();
      host.querySelector('[data-town-mission-go]').click();
      await settleTown();
      assert.ok(starting);
      assert.equal(await starting, false);
      assert.ok(!app._townJob);
      assert.ok(fx.document.body.querySelector('.town-entry') === host);
      const expected = absent ? 'This job is no longer open in your saved town.' : 'Return to the yard before starting a town job.';
      assert.ok(host.querySelector('.town-entry-interface').innerHTML.includes('<strong>NEXT</strong><span>' + expected + '</span>'));
    } finally { app.dispose(); }
  });
}

await test('RETURN pressed during a denied job launch still closes the town', async () => {
  const {app, fx} = await haulFixture({start: false});
  const {host} = await fx.open({app});
  let deny, requested = false;
  app.startTownJob = () => {
    requested = true;
    return new Promise(resolve => { deny = () => resolve(false); });
  };
  try {
    host.querySelector('[data-town-mission-open]').click();
    host.querySelector('[data-town-mission-go]').click();
    await settleTown();
    assert.ok(requested);

    host.querySelector('[data-town-action="yard"]').click();
    deny();
    await settleTown();
    assert.ok(!fx.document.body.querySelector('.town-entry'), 'one RETURN closes the town once the launch is refused');
  } finally { app.dispose(); }
});

await test('a haul fixture observes the first write and a separate settle retries it', async () => {
  const fixture = await haulFixture();
  const {app, home, store} = fixture;
  try {
    const [before] = await store.towns([home.id]);
    const worldJob = app.duel.state.arena.worldJob;
    await finishWithRefusedTownWrite(fixture);
    assert.deepEqual((await store.towns([home.id]))[0], before, 'finish alone did not retry the refused write');
    assert.equal((await app._townJob.settle(worldJob)).saved, true, 'only a separate settle retries the write');
  } finally { app.dispose(); }
});

await test('stale town job refusals share one fallback sentence', async () => {
  const appSource = await source('../src/app.js');
  const jobsSource = await source('../src/world/jobs/town-jobs.js');
  const townSource = await source('../src/town/town-store.js');
  const sentence = 'This run was not saved because the town has a newer save.';
  assert.equal([appSource, jobsSource, townSource].join(' ').split(sentence).length - 1, 1);
});

await test('the visit picker starts the visit and shows the warning after a committed save cannot prune', async () => {
  const {home, other, road, store, mounted, choose, observe} = await visitSaveFixture();
  for (let i = 0; i < 3; i++) await saveTown(home, {store, reason: 'older copy'});
  const originalDelete = Map.prototype.delete;
  const warning = 'The old town copy could not be pruned.';
  let refused = 0, operations;
  try {
    Map.prototype.delete = function (key) {
      if (typeof key === 'string' && key.startsWith(home.id + ':')) {
        refused++;
        throw new Error(warning);
      }
      return originalDelete.call(this, key);
    };
    operations = await observe(choose);
  } finally { Map.prototype.delete = originalDelete; }
  assert.equal(refused, 1);
  const visiting = mounted();
  assert.equal(visiting.__town.id, other.id, 'the visit starts on the first choice');
  assert.deepEqual(operations, ['write owner', 'load visitor']);
  assert.ok(visiting.querySelector('.town-entry-interface').innerHTML.includes(warning));
  assert.deepEqual((await store.load(home.id)).town.buildings.map(coords), [road]);
});

for (const savePoints of [true, false]) await test(
  'mission failure leaves the town layout intact with save points ' + (savePoints ? 'on' : 'off'), async () => {
  const {App} = await import('../src/app.js');
  const {PLAYERS_KEY} = await import('../src/progression.js');
  const {createTownWorld} = await import('../src/town/town-world.js');
  const fx = await townEntryFixture(), store = pageTownStore();
  const fixture = JSON.parse(await source('./fixtures/saves/27-story-save-point.json')).storage;
  const registry = fixture[PLAYERS_KEY], id = fx.town.mayors[0];
  registry.activePlayerId = registry.players[0].id = id;
  for (const [key, value] of Object.entries(fixture)) localStorage.setItem(key, JSON.stringify(value));
  fx.town.story = {facts: {pitsDug: true, wellBuilt: true},
    completed: {'town.act1.twelve': true, 'town.act1.water': true}};
  assert.ok(stepTown(fx.town, {type: 'placeBuilding', buildingId: 'road-dirt', x: 19, z: -12})[0].ok);
  await saveTown(fx.town, {store, reason: 'saved layout before the haul'});
  const departure = await store.townRecordForSave(fx.town.id);
  fx.window.location = new URL('http://127.0.0.1/');
  const app = new App();
  app.audio.unlock = () => {};
  app.duel.featureFlags = {enabled: flag =>
    flag === 'save-points' && savePoints || ['hidden-road', 'story-choices', 'people-harm', 'wasteland-town'].includes(flag)};
  assert(app.visitWasteland());
  const jobId = 'town-haul-salvage';
  assert(await app.startTownJob(fx.town, jobId));
  const {duel} = app, {state} = duel, job = state.arena.worldJob;
  assert.equal(job.definition.id, jobId);
  const carAt = () => duel.course.worldAt(duel.state.s, duel.state.lateral);
  const openedAt = carAt();
  const layout = createTownWorld(departure.town);
  assert.deepEqual(job.definition.layout, layout);
  const savedBytes = localStorage.getItem(PLAYERS_KEY);
  app._townJob.town.buildings.length = 0;
  state.countdown = 0;
  duel.step(1 / 60);
  const person = job.storyPeople.find(actor => actor.id === 'auntie-solder');
  assert(person);
  for (let i = 1; i <= 3; i++) {
    duel.emit({personInjured: {personId: person.id, cause: 'blast', item: 'rpg', damage: 40,
      at: i, position: person.position}});
    duel.step(1 / 60);
  }
  assert.equal(state.arena.result?.reason, 'people-harm-failed');
  assert.equal(await app.worldJobAgain(), true);
  const resumed = duel.state.arena.worldJob;
  if (savePoints) {
    const {savedRoamPoint} = await import('../src/world/open/save-point-places.js');
    const {savedOpenRecord} = await import('../src/world/open/open-save.js');
    const expected = savedRoamPoint(savedOpenRecord(app.profile), duel.featureFlags).footStart;
    assert.equal(resumed.savePointVisit.id, 'glasshouse');
    assert(Math.hypot(duel.state.fighter.x - expected.x, duel.state.fighter.z - expected.z) < 1);
  } else {
    const at = carAt();
    assert.equal(resumed.definition.id, jobId);
    assert.deepEqual(resumed.definition.layout, layout);
    assert(Math.hypot(at.x - openedAt.x, at.z - openedAt.z) < 1);
  }
  assert.equal(resumed.peopleHarm, null);
  assert.equal(localStorage.getItem(PLAYERS_KEY), savedBytes);
  assert.deepEqual(await store.townRecordForSave(fx.town.id), departure);
  assert(app.returnToYard());
  assert(await app.startTownJob(fx.town, jobId));
  assert.deepEqual(duel.state.arena.worldJob.definition.layout, layout);
});
