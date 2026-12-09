import {CONTROLLER_INPUT_STORAGE_KEY} from '../../src/input-setup.js';
import {TOWN_ZOOM} from '../../src/town/view/town-camera.js';
import {cellIsReserved, TOWN_CELL_METRES} from '../../src/machines/work/town-world-data.js';
import {createPretendPads} from '../pretend-pads.mjs';

const entry='/tools/menu-check.html?flags=wasteland-town,controls-setup';
const wheelId='Pretend T128P Wheel';
const buttons={confirm:7,back:6,next:11,up:13,right:14,down:15,left:16};
const settings={devices:{[wheelId]:Object.fromEntries(Object.entries(buttons)
  .map(([action,index])=>['menu.menu-'+action,{kind:'button',index}]))}};
const memory=() => window.name.startsWith('__duel_qa_tab_v2:') &&
  !!Object.getOwnPropertyDescriptor(window,'localStorage')?.value && !!window.__qaApp;

function program(fn, ...args) {
  const source='('+fn.toString()+')(...'+JSON.stringify(args)+')';
  new Function('return '+source);
  return source;
}
export const controlSource = {
  pads: () => 'window.__pretendPads = (' + createPretendPads.toString() + ')();' +
    'Object.defineProperty(navigator, "getGamepads", {value: window.__pretendPads.getGamepads});',
  memory: () => program(memory),
  settings: () => program((key,saved)=>window.localStorage.setItem(key,saved),CONTROLLER_INPUT_STORAGE_KEY,JSON.stringify(settings)),
  connect: () => program(()=>window.__pretendPads.connect('wheel')),
  pad: (action,down) => program((index,pressed)=>{
    window.__pretendPads.button('wheel',index,pressed);
    return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  },buttons[action],down),
  focused: selector => program(target=>document.activeElement?.matches(target) &&
    document.activeElement.hasAttribute('data-menu-focus'),selector),
  reticle: () => program(()=>{
    const host=document.querySelector('.town-entry'),cursor=host.querySelector('.town-map-cursor');
    const cell=host.__townPickGround(parseFloat(cursor.style.left),parseFloat(cursor.style.top));
    return cell && {x:cell.x,z:cell.z,occupied:host.__town.buildings.some(row =>
      cell.x>=row.x && cell.x<row.x+row.width && cell.z>=row.z && cell.z<row.z+row.depth)};
  }),
  zoom: direction => program((deltaY) => {
    document.querySelector('.town-entry > canvas').dispatchEvent(new WheelEvent('wheel', {deltaY, cancelable: true}));
  }, direction),
  zoomSettled: () => program((street, far) => {
    const camera = document.querySelector('.town-entry').__townLife().camera;
    const view = camera.userData.townView;
    return Math.abs(camera.position.distanceTo(view.target) - (street + view.zoom * (far - street))) < .1;
  }, TOWN_ZOOM.street, TOWN_ZOOM.scablands),
  drawn: cells => program((expected, cellSize) => {
    const view = document.querySelector('.town-entry')?.__townLife();
    const mesh = view?.scene.getObjectByName('Town placement cells');
    if (!mesh?.visible || mesh.count !== expected.length) return false;
    const matrices = mesh.instanceMatrix.array;
    return expected.every(({x,z}, index) => Math.floor(matrices[index * 16 + 12] / cellSize) === x &&
      Math.floor(matrices[index * 16 + 14] / cellSize) === z);
  }, cells, TOWN_CELL_METRES),
  placed: (id,cell) => program((kind,{x,z})=>document.querySelector('.town-entry').__town.buildings
    .some(row=>row.buildingId===kind && row.x===x && row.z===z),id,cell),
};

async function steppedPlans(context) {
  const evaluate = source => context.evaluate(source);
  const wheel = async action => {
    for (const down of [true,false]) await evaluate(controlSource.pad(action,down));
  };
  const focus = async selector => {
    await context.waitFor(program(target=>!!document.querySelector(target),selector),'the selected town control is ready');
    for (let step=0;step<65;step++) {
      if (await evaluate(controlSource.focused(selector))) return;
      await wheel('next');
    }
    throw Error('The configured wheel could not reach '+selector);
  };
  const enter = async code => {
    const keyCode = {Enter: 13, ArrowUp: 38, KeyM: 77}[code];
    for (const type of ['keyDown','keyUp']) await context.command('Input.dispatchKeyEvent',{
      type,code,key:code==='KeyM'?'m':code,windowsVirtualKeyCode:keyCode,
    });
  };
  const openCell = async (move, earlier) => {
    for (let step=0;step<12;step++) {
      await move();
      const cell = await evaluate(controlSource.reticle());
      if (cell && !cell.occupied && !cellIsReserved('scablands',cell.x,cell.z,1,1) &&
          (!earlier || cell.x!==earlier.x || cell.z!==earlier.z)) return cell;
    }
    throw Error('Could not step to a free map cell');
  };
  const canvas = '.town-entry > canvas';
  await focus('[data-town-build="road-dirt"]:not(:disabled)');
  await wheel('confirm');
  await context.waitFor(controlSource.focused(canvas),'Confirm enters the real canvas');
  const checkTenCells = async label => {
    const start = await evaluate(controlSource.reticle());
    if (!start) throw Error('The reticle did not pick the ground ' + label);
    for (let step = 1; step <= 10; step++) {
      await wheel('right');
      const cell = await evaluate(controlSource.reticle());
      if (cell?.x !== start.x + step || cell.z !== start.z)
        throw Error(`Right press ${step} did not pick the next cell ${label}`);
    }
    for (let step = 0; step < 10; step++) await wheel('left');
  };
  const zoomTwice = async direction => {
    for (let step = 0; step < 2; step++) await evaluate(controlSource.zoom(direction));
    await context.waitFor(controlSource.zoomSettled(), 'town camera finishes zooming');
  };
  await checkTenCells('at the opening zoom');
  await zoomTwice(1);
  await checkTenCells('after two zoom-out steps');
  await zoomTwice(-1);
  const start = await openCell(()=>wheel('up'));
  await wheel('confirm');
  await context.waitFor(controlSource.drawn([start]), 'the first road cell stays marked');
  const end = await openCell(()=>wheel('right'),start);
  const cells = line(start,end);
  await context.waitFor(controlSource.drawn(cells), 'every cell of the stepped road is previewed');
  await wheel('confirm');
  for (const cell of cells) await context.waitFor(controlSource.placed('road-dirt',cell),'road cell placed by the configured wheel');
  await wheel('back');
  await focus('[data-town-tab="water"]');
  await wheel('confirm');
  await focus('[data-town-build="hand-well"]:not(:disabled)');
  await enter('Enter');
  await context.waitFor(controlSource.focused(canvas),'keyboard Confirm enters the real canvas');
  const building = await openCell(()=>enter('ArrowUp'));
  await enter('Enter');
  await context.waitFor(controlSource.placed('hand-well',building),'keyboard placed the well');
  await wheel('back');
  await focus('[data-town-action="ledger"]');
  await wheel('confirm');
  await context.waitFor(controlSource.focused('[data-town-ledger-close]'), 'the open ledger owns menu focus');
  await enter('KeyM');
  if (!(await evaluate(controlSource.focused('[data-town-ledger-close]'))))
    throw Error('M took focus away from the ledger');
  if (await evaluate(program(() => !!document.querySelector('.town-wasteland-map'))))
    throw Error('M opened the Wasteland map over the ledger');
  await wheel('back');
}

async function picture(context,name){
  await context.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  await context.screenshot(name);
}
async function drag(context,from,to,cells){
  await context.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:from.x,y:from.y});
  await context.command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x:from.x,y:from.y});
  await context.command('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:to.x,y:to.y});
  await context.waitFor(controlSource.drawn(cells), 'every cell of the held mouse road is previewed');
  await context.command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:to.x,y:to.y});
}
function line(start,end){
  const cells=[],dx=Math.abs(end.x-start.x),sx=start.x<end.x?1:-1,dz=-Math.abs(end.z-start.z),sz=start.z<end.z?1:-1;let error=dx+dz,x=start.x,z=start.z;
  for(;;){cells.push({x,z});if(x===end.x&&z===end.z)break;const twice=2*error;if(twice>=dz){error+=dz;x+=sx;}if(twice<=dx){error+=dx;z+=sz;}}
  return cells;
}

export async function run(context){
  const pads=controlSource.pads();
  new Function(pads);
  await context.command('Page.addScriptToEvaluateOnNewDocument',{source:pads});
  await context.navigate(entry);
  await context.waitFor(controlSource.memory(),'memory-only QA storage');
  await context.evaluate(controlSource.settings());
  await context.navigate(entry);
  await context.waitFor(controlSource.memory(),'memory-only QA storage after configuring the wheel');
  await context.evaluate(controlSource.connect());
  await context.waitFor(`document.readyState==='complete'&&!!window.__qaApp`,'the QA game',90_000);
  await context.waitFor(`window.__qaApp.visualReady===true`,'the yard renderer',60_000);
  await context.evaluate(`(() => {const app=window.__qaApp;app.audio.setMuted?.(true);app.addPlayer('Town QA');app.profile={...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true}};app._saveProfile();if(!app.visitWasteland())throw Error('Could not enter the Wasteland.');app.advance(8);})()`);
  await context.waitFor(`!!document.querySelector('[data-action="yard-the-town"]')`,'the yard',30_000);
  await picture(context,'town-yard');
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-onboard form')`,'Hollis note',30_000);
  await picture(context,'town-note');
  await context.evaluate(`document.querySelector('#town-name').value='Town QA';document.querySelector('.town-onboard form button').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')`,'the town view',30_000);
  await picture(context,'town-first-visit');
  await context.evaluate(`document.querySelector('[data-town-build="road-dirt"]')?.click()`);
  const points=await context.evaluate(`(() => {const canvas=document.querySelector('.town-entry>canvas'),r=canvas.getBoundingClientRect();return {from:{x:r.left+r.width*.43,y:r.top+r.height*.53},to:{x:r.left+r.width*.57,y:r.top+r.height*.53}};})()`);
  const cells=await context.evaluate(`(() => {const h=document.querySelector('.town-entry'),r=h.querySelector(':scope>canvas').getBoundingClientRect();return {from:h.__townPickGround(r.left+r.width*.43,r.top+r.height*.53),to:h.__townPickGround(r.left+r.width*.57,r.top+r.height*.53)};})()`);
  if(!cells.from||!cells.to)throw new Error('The map points did not hit the town ground.');
  const expected=line(cells.from,cells.to);
  await drag(context,points.from,points.to,expected);
  await context.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  const placed=await context.evaluate(`(() => {const town=document.querySelector('.town-entry').__town;return {cells:town.buildings.filter(row=>row.buildingId==='road-dirt').map(({x,z})=>({x,z})),next:document.querySelector('.town-next span').textContent};})()`);
  for(const cell of expected)if(!placed.cells.some(row=>row.x===cell.x&&row.z===cell.z))throw new Error(`The road is missing expected cell ${cell.x}, ${cell.z}.`);
  if(placed.next!=='Road laid.')throw new Error(`The road message was not plain and clear: ${placed.next}`);
  await picture(context,'town-road');
  await steppedPlans(context);
  await context.evaluate(`(() => {const t=document.querySelector('.town-entry').__town;window.__townRoadExpected={id:t.id,cells:${JSON.stringify(expected)}};document.querySelector('[data-town-action="yard"]').click();})()`);
  await context.waitFor(`!document.querySelector('.town-entry')`,'return to yard',30_000);
  await picture(context,'town-left');
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')`,'return to town',30_000);
  const returned=await context.evaluate(`(() => {const town=document.querySelector('.town-entry').__town,expected=window.__townRoadExpected;return {sameTown:town.id===expected.id,cells:town.buildings.filter(row=>row.buildingId==='road-dirt').map(({x,z})=>({x,z})),expected:expected.cells};})()`);
  if(!returned.sameTown)throw new Error('Returning opened a different town.');
  for(const cell of returned.expected)if(!returned.cells.some(row=>row.x===cell.x&&row.z===cell.z))throw new Error(`The saved town lost road cell ${cell.x}, ${cell.z}.`);
  await picture(context,'town-return');
  await context.evaluate(`(() => {const canvas=document.querySelector('.town-entry>canvas');for(let i=0;i<48;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:120,cancelable:true}));})()`);
  await context.waitFor(`document.querySelectorAll('.town-map-pin:not([hidden])').length>0`,'Scablands map markers after zooming out',15_000);
  await picture(context,'town-map-far');
  const mapBefore=await context.evaluate(`document.querySelector('.town-entry').__townCameraState()`);
  await context.evaluate(`document.querySelector('.town-map-pin[data-marker-kind="place"]:not([hidden])').click()`);
  await context.waitFor(`Math.abs(document.querySelector('.town-entry').__townCameraState().target.x-${mapBefore.target.x})+Math.abs(document.querySelector('.town-entry').__townCameraState().target.z-${mapBefore.target.z})>1`,'marker camera flight',10_000);
  await context.waitFor(`document.querySelector('.town-entry').__townCameraState().zoom<=.2401`,'the marker flight to end, zoomed in',5_000);
  await context.waitFor(`document.querySelectorAll('.town-map-pin:not([hidden])').length===0`,'pins to clear when zoomed in',5_000);
  await picture(context,'town-map-flown');
  await context.evaluate(`(() => {const canvas=document.querySelector('.town-entry>canvas');for(let i=0;i<48;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:120,cancelable:true}));})()`);
  await context.waitFor(`document.querySelectorAll('.town-map-pin:not([hidden])').length>0`,'pins back after zooming out',15_000);
  await context.evaluate(`(() => {const host=document.querySelector('.town-entry'),target=host.__townCameraState().target;(host.__town.reports||=[]).push({id:'qa-map-report',what:'A report on the map.',where:'Town',unanswered:true,priority:9,x:target.x,z:target.z,createdTick:BigInt(host.__town.tick),expiresTick:BigInt(host.__town.tick)+1000000n,answers:[{id:'help',label:'Help'}]});host.__townCommand({type:'setSpeed',speed:4});})()`);
  await context.waitFor(`!!document.querySelector('[data-marker-id="report:qa-map-report"]:not([hidden])')`,'report pin with saved coordinates',15_000);
  await context.evaluate(`document.querySelector('[data-marker-id="report:qa-map-report"]').click()`);
  await context.waitFor(`!!document.querySelector('[data-town-report="qa-map-report"].is-selected')`,'selected report panel item',5_000);
  const reportTick=await context.evaluate(`String(document.querySelector('.town-entry').__town.tick)`);
  await context.waitFor(`BigInt(document.querySelector('.town-entry').__town.tick)>BigInt('${reportTick}')`,'a town tick after report selection',5_000);
  if(!(await context.evaluate(`!!document.querySelector('[data-town-report="qa-map-report"].is-selected')`)))throw new Error('The selected report lost its selection after the next town tick.');
  await context.evaluate(`document.querySelector('[data-town-action="yard"]').click()`);
  await context.waitFor(`!document.querySelector('.town-entry')`,'leave the first town',30_000);

  await context.evaluate(`(() => {const app=window.__qaApp;window.__townVisitOwners={first:app.player.id};app.returnToMenu();const result=app.addPlayer('Gratian QA');if(!result.ok)throw Error('Could not add the second town player.');window.__townVisitOwners.second=result.player.id;app.profile={...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true}};app._saveProfile();if(!app.visitWasteland())throw Error('The second player could not enter the Wasteland.');app.advance(8);})()`);
  await context.waitFor(`!!document.querySelector('[data-action="yard-the-town"]')`,'the second player yard',30_000);
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-onboard form')`,'the second Hollis note',30_000);
  await context.evaluate(`document.querySelector('[data-onboard-visits]').click()`);
  await context.waitFor(`!!document.querySelector('[data-visit-town]')`,'visits from Hollis note',30_000);
  await context.evaluate(`document.querySelector('[data-visit-town]').click()`);
  await context.waitFor(`!!document.querySelector('.town-visit-banner')`,'first town visit before naming a town',30_000);
  const hollisVisit=await context.evaluate(`document.querySelector('.town-visit-banner').textContent`);if(!hollisVisit.includes('Visiting Town QA, Town QA'))throw new Error(`The Hollis visit showed the wrong town: ${hollisVisit}`);
  await picture(context,'town-hollis-visit');
  await context.evaluate(`document.querySelector('[data-town-action="yard"]').click()`);
  await context.waitFor(`!document.querySelector('.town-entry')`,'return to yard before making a town',30_000);
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-onboard form')`,'Hollis note after visit',30_000);
  await context.evaluate(`document.querySelector('#town-name').value='Dust Home';document.querySelector('.town-onboard form button').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')`,'the second town',30_000);
  await picture(context,'town-second-player');
  await context.evaluate(`document.querySelector('[data-town-action="yard"]').click()`);
  await context.waitFor(`!document.querySelector('.town-entry')`,'the second town yard',30_000);
  await context.evaluate(`(() => {const app=window.__qaApp;app.returnToMenu();app.selectPlayer(window.__townVisitOwners.first);app.profile={...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true}};app._saveProfile();if(!app.visitWasteland())throw Error('The first player could not return to the Wasteland.');app.advance(8);})()`);
  await context.waitFor(`!!document.querySelector('[data-action="yard-the-town"]')`,'the first player yard again',30_000);
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')`,'the first player town again',30_000);
  await context.evaluate(`document.querySelector('[data-town-action="visit"]').click()`);
  await context.waitFor(`!!document.querySelector('[data-visit-town]')`,'the other town list',30_000);
  await context.evaluate(`document.querySelector('[data-visit-town]').click()`);
  await context.waitFor(`!!document.querySelector('.town-visit-banner')`,'the visit banner',30_000);
  const visit=await context.evaluate(`(async()=>{const host=document.querySelector('.town-entry'),town=host.__town,before=await host.__townStoredRecord(),tick=String(town.tick),result=host.__townCommand({type:'placeBuilding',buildingId:'road-dirt',x:20,z:20});await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));return {banner:document.querySelector('.town-visit-banner').textContent,name:town.name,tick,afterTick:String(town.tick),before,after:await host.__townStoredRecord(),refused:result[0]?.ok===false&&result[0]?.message.includes('Nothing you do here changes it.'),builds:document.querySelectorAll('[data-town-build]').length,speeds:document.querySelectorAll('[data-town-speed]').length};})()`);
  if(!visit.banner.includes('Visiting Dust Home, Gratian QA'))throw new Error(`The visit banner was wrong: ${visit.banner}`);
  if(visit.name!=='Dust Home'||visit.builds||visit.speeds)throw new Error('The visit screen showed controls that can change the town.');
  if(visit.before!==visit.after||visit.tick!==visit.afterTick||!visit.refused)throw new Error('A visit command changed the town or was not refused.');
  await picture(context,'town-visiting');
  await context.evaluate(`document.querySelector('[data-town-action="yard"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')&&document.querySelector('.town-screen strong')?.textContent==='Town QA'`,'return to the first player town',30_000);
  const afterVisit=await context.evaluate('window.__townVisitStoredRecord()');if(afterVisit!==visit.before)throw new Error('The visited town changed after leaving.');
  await picture(context,'town-visit-return');
}
