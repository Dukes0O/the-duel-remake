import {installWalkingTown} from '../src/world/scablands-story-data.js';
import assert from 'node:assert/strict';
import {Raycaster, Vector3} from 'three';
import {createTinTownShacks} from '../src/world/tin-town-shacks.js';
import {checkWalkOpening, checkWalkSurface} from './town-walk-checks.mjs';
import {sampleWorld} from '../src/world/open/samples.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {buildingWalls, inBay, pointInBuilding, roomAt} from '../src/world/open/building-rule.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {forgePosts} from '../src/world/open/content/people-forge.js';
import {buildingsPart} from '../src/world/open/parts/buildings.js';
import {servicePrice, wrenchLimit} from '../src/world/open/service-rule.js';
import {dirtAfter} from '../src/world/open/dirt-rule.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, TRUCK_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createSignView} from '../src/world/open/sign-view.js';
import {createBuildingView, roomCameraFor} from '../src/world/open/building-view.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {createJob} from '../src/world/jobs/job-engine.js';
import {night2Job, createNight2, enterNight2Step} from '../src/world/jobs/night-2.js';
import {actOnTalk, startTalk, talkScreen} from '../src/story/talk.js';
import {footActionPresentation} from '../src/combat-hud.js';
import {App} from '../src/app.js';
import {pageFunctions, pageSource} from './scenarios/open-forge-shed.mjs';

const [forge, shed] = BUILDINGS, world = sampleWorld('first-night');
{
  const signs = createSignView();
  const here = pointInBuilding(forge);
  const job = {serviceSheds: true, open: beginOpenLand({id: 'open-roam', open: {world}, steps: [{kind: 'roam'}]})};
  for (const inside of [null, forge.id, shed.id, null]) {
    job.open.parts.buildings = {inside};
    signs.update(job, here, 0);
    for (const [id, name] of [[forge.id, 'FORGE'], [shed.id, 'WASH']])
      assert.equal(signs.group.getObjectByName(name + ' painted shed sign').visible, id !== inside);
  }
  signs.dispose?.();
}
const car = {armour: 44, maxArmour: 100};
assert.deepEqual(['Wary','Strangers','Friendly','Sworn','Cold'].map(word => servicePrice('repair', word, car)),
  [15,12,9,6,null]);
assert.equal(servicePrice('repair','Strangers',{armour: 99,maxArmour:100}),4);
assert.equal(servicePrice('wash','Friendly',car),5);
const dirt = world.open.car.dirt;
assert.equal(dirtAfter(dirt,100,'sand',false), 3*dirtAfter(dirt,100,'road',true));
assert.ok(dirtAfter(dirt,0,'ash-hit',true) > dirt);
assert.equal(dirtAfter(.99,10000,'burn',false),1);

const grid = createJobSolidGrid();
grid.openBuildingShells(BUILDINGS,BUILDINGS.flatMap(buildingWalls));
installWalkingTown(grid, {serviceSheds: true});
for (const row of BUILDINGS) {
  const [w,d] = row.size, centre = pointInBuilding(row);
  function walk(from,to,radius) {
    let pos = pointInBuilding(row,from);
    const end = pointInBuilding(row,to);
    const dx = (end.x-pos.x)/60, dz = (end.z-pos.z)/60;
    for (let i = 0; i < 60; i++) {
      const next = {x: pos.x+dx, z: pos.z+dz};
      pos = stepMover(pos,next,{radius, grade: radius === 1 ? TRUCK_GRADE : FOOT_GRADE, grid: grid.movers});
    }
    return pos;
  }
  assert.equal(roomAt(walk([0,d/2+1],[0,0],.34))?.id,row.id);
  assert.equal(roomAt(walk([0,0],[0,d/2+1],.34)),null);
  for (const [from,to] of [[[w/2+1,0],[0,0]],[[-w/2-1,0],[0,0]],[[0,-d/2-1],[0,0]],
    [[w/2-.4,d/2+1],[w/2-.4,0]]]) {
    const stopped = walk(from,to,.34);
    if (row.backRoom && from[1] === -d/2-1) {
      assert.equal(roomAt(stopped)?.id,row.id + '/back-room','the north approach now starts in the back room');
      assert.ok(stopped.z < centre.z-d/2-.3,'the shut shared door still stops entry to the forge');
    } else assert.equal(roomAt(stopped),null);
  }
  assert.equal(roomAt(walk([0,d/2+2],[0,0],1)),null,'the car cannot fit between the jambs');
  assert.ok(inBay(row,pointInBuilding(row,row.carBay.at)) && !inBay(row,centre));
}

const posts = forgePosts('day',()=>0);
const action = (row, baseWorld = world) => {
  let land = beginOpenLand({open:{world:baseWorld},steps:[{kind:'roam'}]});
  const view = {serviceSheds:true, onFoot:true, player:{position:pointInBuilding(row)}, people:posts, car,
    carPosition: pointInBuilding(row,row.carBay.at)};
  const step = (input = {}) => {
    const out = stepOpenLand(land,{...view,...input},1/60,[buildingsPart]);
    land = out.open;
    return out;
  };
  const reply = (id, yes = true) => step({jobEvents:[{type:'talkChoice',id:id+(yes?'/yes':'/no')}]});
  return {step,reply,get world(){return land.world;}};
};
for (const row of BUILDINGS) {
  const y = scablandsSurfaceHeightAt(pointInBuilding(row).x, pointInBuilding(row).z);
  const point = offset => ({...pointInBuilding(row, [offset, .15]), y});
  const west = -row.size[0]/2;
  const out = action(row).step({interact: true, walkingGrid: grid.walking,
    player: {position: point(west + .65)}, people: [{id: row.services[0].by, position: point(west - .6)}]});
  assert.ok(!out.requests.some(request => request.type === 'talk'), row.id + ' service refuses F through a wall');
}
const tab = action(forge);
let offered = tab.step({interact:true});
assert.deepEqual(offered.requests.filter(r=>r.type==='solids'), BUILDINGS.map(row=>({type:'solids',id:row.id,solids:buildingWalls(row)})));
assert.equal(offered.requests.at(-1).type,'talk');
assert.deepEqual(action(forge).step({serviceSheds:false, interact:true}).requests,[]);
const first = offered.open.parts.buildings.offer;
assert.equal(first.price,12);
assert.match(offered.requests.at(-1).scene.lines[0].words,/12 scrap/);
tab.reply(first.id,false);
assert.equal(tab.world.scrap,world.scrap);
offered = tab.step({interact:true});
tab.reply(offered.open.parts.buildings.offer.id);
assert.equal(tab.world.scrap,world.scrap-12);
assert.deepEqual(tab.step().requests.find(r=>r.type==='repair'), {type:'repair',armour:56,scrap:12});
const second = tab.step({interact:true}).open.parts.buildings.offer;
assert.notEqual(second.id,first.id);
tab.reply(first.id);
assert.equal(tab.world.scrap,world.scrap-12,'a stale answer cannot buy another repair');

const armedForge = action(forge);
const blockedForge = armedForge.step({interact: true, weaponDrawn: true, heldTool: 'rpg'});
assert.match(blockedForge.requests.find(row => row.type === 'say')?.text, /put that weapon away\.$/);
assert(blockedForge.requests.some(row => row.type === 'shedCue' && row.cue === 'open.encounter.leave'));
assert.ok(!blockedForge.open.parts.buildings.offer);
assert.equal(armedForge.world.ledger.encounters.odessa, undefined, 'refusing a weapon is not a first meeting');
armedForge.step({interact: false, weaponDrawn: false, heldTool: 'wrench'});
const wrenchOffer = armedForge.step({interact: true}).open.parts.buildings.offer;
assert(wrenchOffer, 'the wrench does not prevent a service offer');
assert(armedForge.world.ledger.encounters.odessa, 'the first visit where Odessa deals records the meeting');
const blockedReply = armedForge.step({interact: false, weaponDrawn: true,
  jobEvents: [{type: 'talkChoice', id: wrenchOffer.id + '/yes'}]});
assert(blockedReply.requests.some(row => row.type === 'say'));
assert.equal(armedForge.world.scrap, world.scrap, 'the armed reply cannot buy a repair');

const sworn = applyEffects(world,{id:'test/sworn',effects:[{type:'word',person:'tin-town',set:'Sworn'}]}).world;
const swornForge = action(forge, sworn);
const swornOffer = swornForge.step({interact: true, weaponDrawn: true}).open.parts.buildings.offer;
assert(swornOffer && swornForge.world.ledger.encounters.odessa, 'Sworn Odessa makes the offer and records the meeting while armed');
assert(swornForge.step({weaponDrawn: true, jobEvents: [{type:'talkChoice', id: swornOffer.id + '/yes'}]})
  .open.parts.buildings.payment, 'Sworn Odessa accepts the trade while armed');

const poor = action(forge,applyEffects(world,{id:'test/spent',effects:[{type:'scrap',by:-58}]}).world);
const refusal = poor.reply(poor.step({interact:true}).open.parts.buildings.offer.id);
assert.match(refusal.requests.at(-1).scene.lines[0].words,/10 scrap short/);
assert.equal(poor.world.scrap,2);
assert.ok(!poor.step().requests.some(r=>r.type==='repair'));
for (const [view,match] of [[{partOfDay:'dark'},/forge is cold/],[{carPosition:{x:0,z:0}},/marked patch/],
  [{car:{armour:100,maxArmour:100}},/isn't a mark/]]) {
  const out = action(forge).step({...view,interact:true});
  assert.match(out.requests.at(-1).scene.lines[0].words,match);
  assert.ok(!out.open.parts.buildings.offer);
}
const cold = applyEffects(world,{id:'test/cold',effects:[{type:'word',person:'tin-town',set:'Cold'}]}).world;
assert.match(action(forge,cold).step({interact:true}).requests.at(-1).scene.lines[0].words,/busy tomorrow/);
const wash = action(shed,applyEffects(world,{id:'test/dust',effects:[{type:'dirt',by:.6}]}).world);
const quote = wash.step({interact:true}).open.parts.buildings.offer;
wash.reply(quote.id);
const washRequests = wash.step().requests;
assert.ok(washRequests.some(r=>r.type==='wash') && washRequests.some(r=>r.cue==='open.wash'));
assert.equal(wash.world.scrap,world.scrap-6);
assert.equal(wrenchLimit({serviceSheds:true},100),60);
assert.equal(wrenchLimit({night2:{},definition:{steps:[{kind:'talk'}]}},100),100);

for (const [amount, words] of [[0,/clean today/],[.4,/very dirty/]]) {
  const nw = applyEffects(sampleWorld('first-night'),{id:'test/night-dirt',effects:[{type:'dirt',to:amount}]}).world;
  const definition = {...night2Job(nw.seed), open:{world:nw}};
  const job = createJob(definition,nw.seed);
  job.stepIndex = job.steps.findIndex(step=>step.id==='gate');
  enterNight2Step({job,night2:createNight2(definition),solidGrid:createJobSolidGrid(),open:beginOpenLand(definition)});
  assert.match(job.steps[job.stepIndex].scene.lines.find(line=>line.speaker==='wim').words,words);
}
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name));
const drawing = createBuildingView();
drawing.update({serviceSheds:true,open:offered.open},pointInBuilding(forge));
assert.equal(drawing.group.getObjectByName('forge-shed/roof').visible,false);
const forgeRoom = drawing.group.getObjectByName(forge.id), washRoom = drawing.group.getObjectByName(shed.id);
drawing.group.updateMatrixWorld(true);
// The new room is part of Odessa's shed; the door stays shut until the gift card.
{
  assert.equal(washRoom.getObjectByName('Sheet-covered cabinet'),undefined,'no other shed gains a room');
  assert.equal(forgeRoom.getObjectByName('Back room roof').visible,false,'the interior cutaway includes the lean-to');
  const cabinet = forgeRoom.getObjectByName('Sheet-covered cabinet');
  assert.ok(cabinet && forgeRoom.getObjectByName('Back room shut door'));
  for (const name of ['Back room shared wall','Back room side','Back room rear','Back room shut door','Sheet-covered cabinet']) {
    let touched = 0;
    forgeRoom.traverse(prop => {
      if (prop.name !== name) return;
      prop.traverse(mesh => {
        if (!mesh.isMesh) return;
        const positions = mesh.geometry.getAttribute('position'), point = new Vector3();
        for (let i=0;i<positions.count;i++) {
          point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
          if (checkWalkSurface(grid.walking,point,name,[forge.id])) touched++;
        }
      });
    });
    assert.ok(touched > 0,name + ' has measured walking solids');
  }
  function trace(from,to) {
    let feet = {...pointInBuilding(forge,from),y:forgeRoom.position.y};
    const start = {...feet}, goal = pointInBuilding(forge,to);
    for (let i=1;i<=100;i++) feet = stepMover(feet,
      {x:feet.x+(goal.x-start.x)/100,z:feet.z+(goal.z-start.z)/100},
      {radius:.34,grade:FOOT_GRADE,grid:grid.movers});
    return feet;
  }
  for (const [from,to] of [[[0,-1],[0,-3]],[[0,-3],[0,-1]]]) {
    const feet = trace(from,to), shared = pointInBuilding(forge,[0,-2]);
    assert.ok(from[1] > -2 ? feet.z > shared.z+.3 : feet.z < shared.z-.3,'closed door blocks both ways');
  }
  for (const [from,to] of [[[-1,-3],[-3,-3]],[[1,-3],[3,-3]],[[1,-3.8],[1,-5.5]]]) {
    const feet = trace(from,to), goal = pointInBuilding(forge,to);
    assert.ok(Math.hypot(feet.x-goal.x,feet.z-goal.z) > .5,'outer lean-to wall stops the walker');
  }
  const route = [[0,-2.45],[1,-2.45],[1,-3.94],[-.85,-3.94],[-.85,-2.45],[0,-2.45]];
  for (let i=1;i<route.length;i++) {
    const feet = trace(route[i-1],route[i]), goal = pointInBuilding(forge,route[i]);
    assert.ok(Math.hypot(feet.x-goal.x,feet.z-goal.z) < .01,'clear floor around the covered cabinet: ' + JSON.stringify({from:route[i-1],to:route[i],feet,goal}));
  }
  const blocked = trace([0,-2.45],[0,-3.2]), centre = pointInBuilding(forge,[0,-3.2]);
  assert.ok(blocked.z > centre.z+.4,'covered cabinet stops the walker');
  const inside = roomAt({...centre,y:forgeRoom.position.y});
  assert.equal(inside?.id,forge.id + '/back-room','back room has its own interior');
  assert.deepEqual(inside.services,[],'the rack room adds no service');
  const camera = roomCameraFor(inside.id,forgeRoom.position.y);
  drawing.update({serviceSheds:true,open:{parts:{buildings:{inside:inside.id}}}},centre);
  // Include the actual neighbouring shacks: a camera-position check alone missed their rusty roof.
  const shacks = createTinTownShacks(BUILDINGS.map(row => row.shell));
  // Match scablands-scene: the service sheds replace their old occupied shells.
  shacks.userData.occupied.visible = false;
  drawing.group.updateMatrixWorld(true);
  shacks.updateMatrixWorld(true);
  const eye = new Vector3().copy(camera.position), meshes = [];
  for (const root of [drawing.group,shacks]) root.traverseVisible(node => {
    if (node.isMesh && node.material.visible !== false) meshes.push(node);
  });
  for (const [name, offset] of [['Sheet-covered cabinet',[0,1.1,-2.83]],['parts-rack',[-1.28,.9,-3.2]]]) {
    const point = new Vector3(offset[0],offset[1],offset[2]).applyMatrix4(forgeRoom.matrixWorld);
    const direction = point.clone().sub(eye), length = direction.length();
    const ray = new Raycaster(eye,direction.normalize(),0,length);
    const target = forgeRoom.getObjectByName(name);
    const hits = ray.intersectObjects(meshes,false).filter(hit => {
      for (let node = hit.object; node; node = node.parent) if (node === target) return false;
      return true;
    });
    assert.equal(hits.length,0,name + ' has a clear camera ray; blocked by ' + hits.map(hit => {
      const path = [];
      for (let node = hit.object; node; node = node.parent) path.push(node.name || node.type);
      return path.join('/') + ' at ' + hit.point.toArray().join(',');
    }).join('; '));
  }
  shacks.traverse(node => { node.geometry?.dispose(); });
  assert.equal(camera.side,'south');
  assert.ok(camera.position.z > centre.z && Math.abs(camera.target.z-centre.z) < .001,'camera faces the cabinet front from above the forge');
  assert.equal(forgeRoom.getObjectByName('Back room rear').visible,true);
  const sharedPanels = forgeRoom.children.filter(node => node.name === 'Back room shared wall');
  assert.equal(sharedPanels.length,2);
  assert.ok(sharedPanels.every(panel => !panel.visible),'both shared panels cut away inside back room');
  assert.equal(forgeRoom.getObjectByName('Back room shut door').visible,true);
  assert.equal(forgeRoom.getObjectByName('Back room roof').visible,false);
  drawing.update({serviceSheds:true,open:offered.open},pointInBuilding(forge));
  assert.ok(sharedPanels.every(panel => panel.visible),'forge view restores both shared panels');
  assert.equal(forgeRoom.getObjectByName('Back room rear').visible,true,'forge view restores the rear wall');
}
for (const [row, room] of [[forge,forgeRoom],[shed,washRoom]]) {
  for (const thing of row.room.things) {
    const prop = room.getObjectByName(thing.id ?? thing);
    assert.ok(prop?.isMesh && prop.geometry.getAttribute('position').count > 0);
    let touched = 0;
    prop.traverse(mesh => {
      if (!mesh.isMesh || mesh.userData.walkThrough) return;
      const positions = mesh.geometry.getAttribute('position'), point = new Vector3();
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        if (checkWalkSurface(grid.walking, point, prop.name, [row.id])) touched++;
      }
    });
    if (['cot', 'bench', 'anvil', 'gas-bottles', 'parts-rack', 'hearth', 'bucket', 'brush'].includes(prop.name))
      assert.ok(touched > 0, row.id + '/' + prop.name + ' has measured furniture in the walking band');
  }
}
const hearth = forgeRoom.getObjectByName('hearth');
assert.ok(hearth.children.some(node => node.isPointLight && node.visible));
assert.ok(hearth.children.some(node => node.isPoints));
const door = forgeRoom.getObjectByName('Doorway light'), daylight = door.intensity;
drawing.update({serviceSheds:true,open:offered.open,definition:{open:{partOfDay:'dark'}}},pointInBuilding(forge));
assert.ok(door.visible && door.intensity > 0 && door.intensity < daylight);
assert.ok(door.color.b > door.color.r);
const insideWash = {parts:{buildings:{inside:shed.id}}};
drawing.update({serviceSheds:true,open:insideWash},pointInBuilding(shed));
assert.equal(door.visible,false);
assert.equal(washRoom.getObjectByName('Doorway light').visible,true);
assert.equal(washRoom.getObjectByName(shed.id + '/roof').visible,false);
drawing.update({serviceSheds:false},pointInBuilding(shed));
assert.equal(drawing.group.visible,false);
drawing.dispose();

// OPEN-ROAM owns the talk host, merged on 25 November: the part's talk request opens a real talk step, which is driven
// here through the game's own talk input. Payment, armour and wash use the real outing.
const stepBuildings = buildingsPart.step;
let lastTalk, conversation;
buildingsPart.step = function (...args) {
  const out = stepBuildings(...args);
  const request = out.requests?.find(r=>r.type==='talk');
  if (request) lastTalk = request;
  return out;
};
const memory = new Map();
globalThis.localStorage = {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
globalThis.cancelAnimationFrame = () => {};
const app = new App();
app.audio.unlock = () => {};
app.duel.featureFlags = {enabled:id=>['hidden-road','story-choices','crew-gear','warlord-cards'].includes(id)};
app.profile = {...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true,scrap:60}};
assert.ok(app._saveProfile());
assert.ok(app.visitWasteland());
app.advance(8);
globalThis.window = {__qaApp:app};
const street = pointInBuilding(forge,[0,forge.size[1]/2+1]);
pageFunctions.start();
const {duel} = app, job = duel.state.arena.worldJob;
const tick = () => duel.step(1/120);
// Stage daytime before the first tick: dawn can start the runaway story and put Slack in the wash doorway.
job.open.daySeconds = 2 * 60;
app.advance(4);
for (const row of BUILDINGS) {
  const threshold = side => pointInBuilding(row, [side*row.door.width/2, row.size[1]/2]);
  checkWalkOpening(duel, row.id, threshold(-1), threshold(1), 1);
  const centre = pointInBuilding(row, [0, .6]), outside = pointInBuilding(row, [0, row.size[1]/2 + 1]);
  const ground = scablandsSurfaceHeightAt(centre.x, centre.z);
  const worker = {position: {...pointInBuilding(row, row.room.spots.work), y: ground}, useSolidId: row.services[0].by};
  const farSide = {x: centre.x - row.size[0]/2 - .45, y: ground, z: worker.position.z};
  assert.ok(canUseFrom(farSide, worker, 2.5), row.id + ' worker is within speaking distance through the wall');
  assert.equal(canUseFrom(farSide, worker, 2.5, job.solidGrid.walking), false, row.id + ' wall blocks F');
  for (const sprint of [false, true]) {
    const fighter = createFighter(duel.course, duel.state, duel.course.nearest(outside.x, outside.z));
    function walkTo(target) {
      for (let tick = 0; tick < 200; tick++) {
        const dx = target.x - fighter.x, dz = target.z - fighter.z;
        if (Math.hypot(dx, dz) < .08) return true;
        fighter.yaw = Math.atan2(dx, dz);
        stepFighter(duel.course, duel.state, fighter, {forward: true, sprint});
      }
      return false;
    }
    assert.ok(walkTo(centre), row.id + ' entry from street to floor, sprint=' + sprint);
    assert.ok(canUseFrom(fighter, worker, 2.5, job.solidGrid.walking), row.id + ' clear conversation from the floor');
    const furniture = pointInBuilding(row, row.room.spots[row.id === 'forge-shed' ? 'cot' : 'bench']);
    const contacts = fighter.contacts;
    assert.equal(walkTo(furniture), false, row.id + ' furniture stops the feet');
    assert.ok(fighter.contacts > contacts);
    assert.ok(walkTo(centre) && walkTo(outside), row.id + ' exits to street, sprint=' + sprint);
  }
}
{
  const wall = pointInBuilding(shed, [0,shed.size[1]/2]);
  const approach = {x:wall.x-.15,z:wall.z+.42};
  pageFunctions.park(approach,scablandsSurfaceHeightAt(approach.x,approach.z),pointInBuilding(shed,shed.carBay.at));
  duel.setFighterInput({forward:true,back:false});
  const moss = job.storyPeople.find(person => person.id === 'moss');
  assert.ok(moss && Math.abs(moss.position.z - wall.z + 1.5) < .1, 'Moss is at his wash post');
  let contact, passed, yieldFrame;
  for (let i=0;i<180;i++) {
    const before = duel.state.fighter.contacts;
    tick();
    if (contact === undefined && duel.state.fighter.contacts !== before) contact = i;
    if (yieldFrame === undefined && job.solidGrid.walkPose('moss')) yieldFrame = i;
    if (passed === undefined && duel.state.fighter.z < moss.position.z) passed = i;
  }
  duel.setFighterInput({forward:false});
  assert.ok(passed !== undefined && contact !== undefined && yieldFrame !== undefined &&
    yieldFrame <= contact+60 && passed <= contact+60,
    'Moss yields and the offset walker passes his post within half a second of contact: ' + [contact,yieldFrame,passed]);
}
pageFunctions.park(street,scablandsSurfaceHeightAt(street.x,street.z),pointInBuilding(forge,forge.carBay.at));
pageFunctions.walk(true);
assert.equal(job.open.parts.buildings.inside,'forge-shed');
assert.equal(duel.state.footGear.name,'LONGHORN RPG');
assert.deepEqual(footActionPresentation(duel.state),{text:'',locked:false});
assert.equal(duel.featureFlags.enabled('belt'), false);
assert.equal(duel.state.footWeapons.selected, 'rpg');
assert.equal(job.open.world.ledger.encounters.odessa, undefined);
pageFunctions.speak();
tick();
assert.match(job.open.world.ledger.encounters.odessa, /Odessa at the forge/);
assert.match(talkScreen(lastTalk.scene,job.job.stepState.talk).line.words,/6 scrap/);
const respond = action => {
  duel.talkInput(action, job.job.stepState.screen);
  tick();
};
respond({type:'advance'});
respond({type:'select',index:0});
for (let i=0;i<4;i++) tick();
assert.match(talkScreen(lastTalk.scene,job.job.stepState.talk).line.words,/every panel/);
assert.equal(duel.state.armor,duel.state.maxArmor);
assert.equal(job.open.world.scrap,54);
assert.equal(app.profile.wasteland.scrap,60);
respond({type:'advance'});
pageFunctions.walk(false);
assert.equal(job.open.parts.buildings.inside,null);
// The RPG is back in hand after the forge, held low because Tin Town is peaceful (OPEN-ROAM-2), so no aiming prompt.
assert.equal(duel.state.footWeapons.selected,'rpg');
assert.equal(duel.state.footWeapons.lowered,true);
assert.equal(footActionPresentation(duel.state).text,'');
assert.equal(job.job.steps[0].kind,'roam');
// The real wrench stops mid-stroke at sixty percent and leaves a better car alone.
const bay = pointInBuilding(forge, forge.carBay.at);
const beside = pointInBuilding(forge, [2,forge.carBay.at[1]]);
pageFunctions.park(beside,scablandsSurfaceHeightAt(beside.x,beside.z),bay);
const cap = duel.state.maxArmor * .6;
duel.state.armor = cap - 1;
tick();
assert.ok(duel.selectFootGear(2));
duel.setFighterInput({fire:true});
for (let i=0;i<180;i++) tick();
assert.equal(duel.state.armor,cap);
assert.ok(job.fieldPatched);
duel.setFighterInput({fire:false});
tick();

// An ash sack that lands on the parked car also counts. Moss tells where it came from,
// quotes the price and delivers a clean car to the same outing after the yes answer.
const mossStreet = pointInBuilding(shed,[0,shed.size[1]/2+1]);
pageFunctions.park(mossStreet,scablandsSurfaceHeightAt(mossStreet.x,mossStreet.z),pointInBuilding(shed,shed.carBay.at));
job.ashHit = true;
tick();
pageFunctions.walk(true);
assert.equal(job.open.parts.buildings.inside,'bess-shed');
assert.equal(duel.state.footGear.name,'WRENCH');
assert.equal(footActionPresentation(duel.state).text,'');
assert.ok(job.open.world.open.car.dirt > 0);
assert(duel.selectFootGear(1));
assert.equal(duel.state.footWeapons.selected, 'rpg');
assert.equal(job.open.world.ledger.encounters.moss, undefined);
pageFunctions.speak();
tick();
assert.match(job.open.world.ledger.encounters.moss, /Moss at the wash/);
assert.match(talkScreen(lastTalk.scene,job.job.stepState.talk).line.words,/ash on your car/);
respond({type:'advance'});
assert.match(talkScreen(lastTalk.scene,job.job.stepState.talk).line.words,/6 scrap/);
respond({type:'advance'});
respond({type:'select',index:0});
for (let i=0;i<4;i++) tick();
assert.match(talkScreen(lastTalk.scene,job.job.stepState.talk).line.words,/what colour/);
assert.equal(job.open.world.open.car.dirt,0);
assert.equal(job.open.parts.buildings.ash,false);
assert.equal(job.open.world.scrap,48);
assert.equal(app.profile.wasteland.scrap,60);
buildingsPart.step = stepBuildings;
console.log('test-open-doors: shed furnishings and lights, indoor prompts, room collision, prices, dirt, field wrench, scenario syntax and both in-game services passed.');
