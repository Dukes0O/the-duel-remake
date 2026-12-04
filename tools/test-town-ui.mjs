import assert from 'node:assert/strict';
import {townScreenMarkup,townScreenModel} from '../src/town/ui/town-screen.js';
import {townBuildMenuMarkup,townBuildMenuModel} from '../src/town/ui/town-build-menu.js';
import {bindTownCanvas, bindTownInput, repaintTownControls} from '../src/town/ui/town-input.js';

import {createTown, stepTown} from '../src/town/index.js';

let checks=0;
function equal(actual,expected,message){assert.equal(actual,expected,message);checks++;}
function ok(value,message){assert.ok(value,message);checks++;}

const town={name:'Rustwall <Camp>',tick:0n,people:[{id:'one'}],buildings:[],till:1500};
const model=townScreenModel(town,{next:'Build a road.',speed:2});
equal(model.date,'Year 1, Spring, day 1','the first town date is clear');
equal(model.people,1,'people count comes from current town data');
const html=townScreenMarkup(model);
ok(html.includes('data-town-action="visit">VISIT</button>')&&!html.includes('THE BOOK: VISIT'),'the visit button has its short label');
ok(html.includes('NEXT')&&html.includes('Build a road.'),'the next line stays visible');
ok(html.includes('Rustwall &lt;Camp&gt;'),'town names are escaped');
for(const label of ['TILL','PEOPLE','MOOD','WATER IN','WATER OUT','POWER IN','POWER OUT','THE YARD','THE BOOK']) ok(html.includes(label),`${label} is on the screen`);
for(const label of ['Water','Pressure','Clean','Food','Goods','Safety','Fire','Mood','Reach','Underground']) ok(html.includes(label),`${label} overlay is available`);
ok(html.includes('aria-pressed="true">2×'),'current speed is shown');

const menu=townBuildMenuModel({tab:'water',unlockedBuildingIds:['hand-well'],availableBuildingIds:['hand-well']});
equal(menu.entries[0].id,'hand-well','content data fills the build menu');
ok(menu.entries[0].needs.includes('40 kg Timber'),'material amounts are visible');
ok(menu.entries.some(entry=>entry.locked&&entry.reason?.startsWith('Opens with')),'locked plans say what opens them');
const menuHtml=townBuildMenuMarkup(menu);
ok(menuHtml.includes('role="tab"')&&menuHtml.includes('disabled aria-disabled="true"'),'tabs and locked plans are accessible');
const homesModel=townScreenModel(town,{tab:'homes'}),homesHtml=townScreenMarkup(homesModel);
ok(homesModel.menu.tab==='homes'&&homesHtml.includes('data-town-home-tool="paint"'),'the selected Homes and Shops tab shows its paint tool');

const listeners=new Map(),commands=[],views=[];
const root={addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type),querySelector:()=>null};
const controls=bindTownInput(root,{command:value=>commands.push(value),viewAction:value=>views.push(value)});
const target=(data,classes=[])=>({dataset:data,closest(selector){return (selector.includes('data-town-build')&&data.townBuild)||(selector.includes('data-town-tab')&&data.townTab)?this:selector.split(',').some(part=>part.trim()==='.town-map'&&classes.includes('town-map'))?this:null;}});
listeners.get('click')({target:target({townBuild:'soup-kitchen'})});
equal(controls.getPlacement().buildingId,'soup-kitchen','choosing a plan starts placement');
listeners.get('click')({target:target({townTab:'homes'})});
equal(views.at(-1).type,'showBuildTab','choosing a build tab updates view state');
equal(views.at(-1).tab,'homes','the selected build tab is passed to view state');
listeners.get('keydown')({key:'r'});
equal(controls.getPlacement().rotation,90,'R rotates the placement preview');
const cell={dataset:{cellX:'12',cellZ:'-3'},closest:selector=>selector.includes('[data-cell-x]')?cell:null};
listeners.get('pointerup')({target:{...cell,closest(selector){return selector.includes('.town-map')?this:selector.includes('[data-cell-x]')?cell:null;}}});
equal(commands[0].type,'placeBuilding','placing sends a town command');
equal(commands[0].x,12,'placement sends the selected map cell');
equal(commands[0].building.width,1,'a quarter turn swaps the planned footprint width');
equal(commands[0].building.depth,2,'a quarter turn swaps the planned footprint depth');
listeners.get('keydown')({key:'Escape'});
equal(controls.getPlacement().buildingId,null,'Escape cancels placement');
equal(views.at(-1).type,'cancelPlacement','cancelling updates the view through its callback');
controls.dispose();
equal(listeners.has('click'),false,'disposing removes the delegated click handler');

// These are the handlers bound to the canvas by startTown. Use actual town commands
// with a fixed pixel-to-cell picker, so the two pointer paths must place the same cells.
function canvasFixture() {
  const canvas = new EventTarget();
  const rect = {left: 200, top: 100, width: 240, height: 240};
  canvas.ownerDocument = {activeElement: canvas};
  canvas.getBoundingClientRect = () => rect;
  const town = createTown(53, 'Map input'), commands = [], previews = [], motions = [], inspected = [];
  let placement = {buildingId: 'road-dirt', rotation: 0};
  const cursor = {style: {}, textContent: ''};
  const input = bindTownCanvas(canvas, {
    tools: {getPlacement: () => placement, cancel: () => { placement = {}; input.reset(); }},
    command: action => { commands.push(action); return stepTown(town, action); },
    bounds: () => rect, cursor,
    pick: (x, y) => ({x: 19 + Math.floor((x - 320) / 24), z: -12 + Math.floor((y - 220) / 24)}),
    preview: point => previews.push(point), pan: motion => motions.push(motion),
    inspect: (...args) => inspected.push(args),
  });
  const event = (type, clientX, clientY, button = 0) =>
    canvas.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {clientX, clientY, button, pointerId: 1}));
  const setTool = options => { input.reset(); placement = options; };
  return {input, event, setTool, town, cursor, commands, previews, motions, inspected};
}
const mouse = canvasFixture(), stepped = canvasFixture();
mouse.event('pointerdown', 320, 220);
mouse.event('pointermove', 368, 244);
mouse.event('pointerup', 368, 244);
stepped.input.action('menu-confirm');
ok(stepped.cursor.textContent.includes('end point'), 'a road confirm starts with a visible endpoint prompt');
equal(stepped.town.buildings.length, 0, 'the start point alone places no road');
stepped.input.action('menu-right');
stepped.input.action('menu-right');
stepped.input.action('menu-down');
stepped.input.action('menu-confirm');
assert.deepEqual(stepped.town.buildings, mouse.town.buildings, 'stepped and dragged roads place the same real road plans');
equal(stepped.town.buildings.length, 3, 'the diagonal road includes both endpoints and its middle cell');
equal(stepped.cursor.textContent, '', 'confirm ends the stepped drag');

stepped.input.action('menu-confirm');
ok(stepped.input.back(), 'the first Back drops the pending endpoint');
stepped.input.action('menu-up');
stepped.input.action('menu-confirm');
equal(stepped.commands.length, 3, 'Back never commits the cancelled drag');
stepped.input.back();

for (const kind of ['paint', 'clear']) {
  const pointer = canvasFixture(), directions = canvasFixture();
  pointer.setTool({homeTool: kind}); directions.setTool({homeTool: kind});
  pointer.event('pointerdown', 320, 220);
  pointer.event('pointerup', 368, 244);
  for (const action of ['menu-confirm', 'menu-right', 'menu-right', 'menu-down', 'menu-confirm']) directions.input.action(action);
  assert.deepEqual(directions.commands, pointer.commands, 'home tools use the same rectangle by drag and step');
  equal(directions.commands[0].cells.length, 6, 'the full home rectangle reaches the real town command');
  assert.deepEqual(directions.town.homePlots, pointer.town.homePlots);
}

for (const mode of ['mouse', 'stepped']) {
  const fixture = canvasFixture();
  fixture.setTool({buildingId: 'soup-kitchen', rotation: 90});
  if (mode === 'mouse') {
    fixture.event('pointerdown', 320, 220);
    fixture.event('pointerup', 368, 244);
  } else fixture.input.action('menu-confirm');
  const building = fixture.town.buildings[0];
  assert.deepEqual([building.x, building.z, building.width, building.depth], [19, -12, 1, 2],
    'building placement uses its first cell and rotated footprint from either pointer');
  fixture.input.dispose();
  fixture.event('pointerdown', 368, 244);
  fixture.event('pointerup', 368, 244);
  equal(fixture.commands.length, 1, 'disposing the map removes pointer actions');
}

const view = canvasFixture();
view.setTool({});
for (let i = 0; i < 6; i++) view.input.action('menu-right');
ok(view.motions.at(-1).right > 0, 'stepping past the map edge pans into the next ground');
view.input.action('menu-confirm');
ok(view.inspected.at(-1)[2], 'map confirm without a tool keeps the inspect action available');
view.event('pointerdown', 320, 220, 2);
view.event('pointermove', 344, 220, 2);
view.event('pointerup', 344, 220, 2);
ok(view.motions.at(-1).right < 0, 'right-button drag still pans the map');
view.setTool({buildingId: 'road-dirt'});
view.event('pointerdown', 320, 220, 2);
view.event('pointerup', 320, 220, 2);
view.input.action('menu-confirm');
equal(view.commands.length, 0, 'right click cancels a placement without building');

// The running town repaints its controls about once a second, and the menu marks the highlighted control with
// data-menu-focus. The repaint must find that same control again, or the highlight jumps back to the first plan
// (seen with the wheel in the town-opens scenario and by hand, 4 December 2026).
{
  const doc = {activeElement: null};
  const control = dataset => ({localName: 'button', name: '', dataset, parentElement: {dataset: {}}, disabled: false,
    focus() { doc.activeElement = this; }});
  let live = [control({townBuild: 'road-dirt'}), control({townOverlay: 'pressure', menuFocus: ''})];
  const page = {ownerDocument: doc, contains: element => live.includes(element),
    querySelectorAll: selector => selector.startsWith('.town-build-panel') ? [] : live};
  doc.activeElement = live[1];
  repaintTownControls(page, () => { live = [control({townBuild: 'road-dirt'}), control({townOverlay: 'pressure'})]; });
  equal(doc.activeElement, live[1], 'a repaint keeps the focus on the control the menu had highlighted');
}

console.log(`Town UI: ${checks} checks passed.`);
