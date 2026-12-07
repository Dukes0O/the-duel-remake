import {createUnlockedVehicle} from '../src/unlock-vehicles.js';
import {createMountedAsh} from '../src/world/ash-bodies.js';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createOnFootFigures, MAX_FIGHTER_FIGURES} from '../src/onfoot-figures.js';
import {createCombatScene} from '../src/combat-scene.js';

import {createBrandAshView} from '../src/world/brand-ash-view.js';

const figures = createOnFootFigures();
const meshes = Object.values(figures.meshes);
const fighter = (index = 0) => ({x: index * 3, y: 2, z: 20,
  yaw: 0, steps: 0, airHeight: 0, knockedDown: false});
const local = fighter(11);
const roster = [...Array.from({length: 11}, (_, index) => ({fighter: fighter(index)})),
  {fighter: local, local: true}];
const position = (mesh, index) => {
  const matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  mesh.getMatrixAt(index, matrix);
  return point.setFromMatrixPosition(matrix);
};

assert.equal(MAX_FIGHTER_FIGURES, 12);
assert.equal(figures.update(roster, {active: true}), 12);
assert.equal(figures.drawCallBudget, 4);
assert.ok(meshes.every(mesh => mesh.isInstancedMesh && mesh.count <= mesh.instanceMatrix.count));
assert.ok(meshes.length <= 16, 'twelve fighters stay below the draw-call ceiling');
assert.ok(Math.abs(position(figures.meshes.joints, 11 * 5).y - 3.56) < .01,
  'standing head follows the fighter ground position');

const nearEye = new THREE.PerspectiveCamera();
nearEye.position.set(local.x, local.y + 1.62, local.z);
for (const mesh of meshes) {
  mesh.onBeforeRender(null, null, nearEye);
  assert.equal(mesh.count, 11 * (mesh.instanceMatrix.count / 12),
    'first-person camera omits only the local fighter');
}
nearEye.position.set(local.x + 4, local.y + 1.62, local.z);
for (const mesh of meshes) {
  mesh.onBeforeRender(null, null, nearEye);
  assert.equal(mesh.count, mesh.instanceMatrix.count,
    'distant mirror or photo camera retains all twelve figures');
}

figures.update(roster,{active:true,drawnShift:()=>.8});
nearEye.position.set(local.x,local.y+1.62+.8,local.z);
for(const mesh of meshes){
  mesh.onBeforeRender(null,null,nearEye);
  assert.equal(mesh.count,11*(mesh.instanceMatrix.count/12),'The shifted eye omits only the local fallback fighter.');
}

local.y += 1.1; local.airHeight = 1.1;
figures.update(roster, {active: true});
assert.ok(Math.abs(position(figures.meshes.joints, 11 * 5).y - 4.66) < .01,
  'jump moves the complete figure with the fighter');
local.y = 2; local.airHeight = 0; local.yaw = Math.PI / 2;
figures.update(roster, {active: true});
assert.ok(position(figures.meshes.plates, 11 * 12 + 4).x < local.x - .2,
  'backpack turns with fighter yaw');
local.knockedDown = true;
figures.update(roster, {active: true});
assert.ok(position(figures.meshes.joints, 11 * 5).y < local.y + .7,
  'knockdown lays the helmet close to the ground');

// The gate poses use travel and the fight clock, including two paints of a paused step.
const foe = fighter(), lampPose = {gait: .29, fall: 0, strike: 0};
const draw = () => figures.update([{fighter: foe, lampPose}], {active: true});
draw();
const boot = position(figures.meshes.plates, 6);
assert(boot.z > foe.z + .35);
draw();
assert.deepEqual(position(figures.meshes.plates, 6), boot);
const idleHand = position(figures.meshes.plates, 8);
lampPose.strike = .85; draw();
assert(position(figures.meshes.plates, 8).y > idleHand.y + .5);
lampPose.strike = 0;
lampPose.burner = {x: foe.x + .49, y: 5, z: foe.z}; lampPose.climb = 1; draw();
for (const i of [7, 8]) assert(position(figures.meshes.plates, i).distanceTo(
  new THREE.Vector3().copy(lampPose.burner)) < .2, 'both gloves cover the lantern');
const left = position(figures.meshes.plates, 7), right = position(figures.meshes.plates, 8);
lampPose.strike = .85; draw();
assert.deepEqual(position(figures.meshes.plates, 7), left, 'one hand stays over the light');
assert(position(figures.meshes.plates, 8).distanceTo(right) > .45, 'the other hand draws back for the strike');

for (const [kind, stepId, road] of [['night-2-scout', 'scout', false], ['night-2-pursuer', 'chase', false],
  ['night-2-wash-crew', 'wash-fight', true]]) {
  const view = createBrandAshView({road});
  const actor = {...fighter(), id: kind, footFightKind: kind, brandAsh: !road, riderCrew: road,
    walkedMetres: .36, walkedAt: 2};
  const man = {kind, health: 40, strike: null};
  const world = {actors: [actor], clockSec: 2, job: {steps: [{id: stepId}], stepIndex: 0, stepState: {}},
    night2: {footFight: {men: {[kind]: man}}}, riderFight: road ? {} : null};
  const draw = () => view.update(world);
  draw();
  const plates = view.figures.meshes.plates, hand = position(plates, 8);
  assert(position(plates, 6).z > actor.z + .35, kind + ' takes a visible stride');
  man.strike = .01; draw();
  assert(position(plates, 8).y > hand.y + .5, kind + ' draws back to strike');
  Object.assign(actor, {knockedDown: true, fellAt: 2}); world.clockSec = 2.6; draw();
  assert(position(view.figures.meshes.joints, 0).y < actor.y + .5, kind + ' lies flat');
  const stain = view.group.getObjectByName('Small ground stain 1');
  assert(stain?.visible && stain.scale.x < .6, kind + ' leaves a small pool');
  actor.flameAsh = {age: .6}; draw();
  assert(!stain.visible && plates.count === 0, kind + ' leaves neither a second body nor a pool after the flamer');
  view.dispose();
}

figures.update(roster, {active: false});
assert.equal(figures.group.visible, false);
assert.ok(meshes.every(mesh => mesh.count === 0), 'flag-off and ordinary races draw no figures');
figures.dispose();
const scene=createCombatScene();
const duel={state:{status:'racing',mode:'wasteland',onFoot:true,fighter:local,
  combat:{pickups:[],projectiles:[],bursts:[]},opponents:[]},
  featureFlags:{enabled:()=>false}};
scene.update(duel);
assert.equal(scene.onFootFigures.group.visible,false,
  'the scene hook keeps the local figure hidden with the feature switch off');
duel.state.mode='duel';scene.update(duel);
assert.equal(scene.onFootFigures.group.visible,false,
  'ordinary race mode never shows a fighter figure');
scene.dispose();
console.log('On-foot figures: twelve pooled poses, jump, yaw, knockdown, first-person hide and four draw calls pass.');

{
  const requests=[];
  const loader=new GLTFLoader();
  loader.register(()=>({name:'NODE_COLOR_IMAGE',loadTexture:()=>Promise.resolve(new THREE.Texture())}));
  async function loadAsset(path) {
    requests.push(path);
    const bytes=readFileSync(new URL('../public'+path,import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  }
  const view=createBrandAshView({raidCapacity:6,loadAsset});
  const actors=Array.from({length:6},(_,i)=>({...fighter(i),id:'ash-'+i,brandAsh:true,footFightKind:'ash-searcher',health:40}));
  const men=Object.fromEntries(actors.map(actor=>[actor.id,{kind:'ash-searcher',health:40,strike:null}]));
  const world={actors,clockSec:2,job:{steps:[{kind:'town-raid',brand:true}],stepIndex:0,stepState:{brandAsh:{men,strikeCues:{}}}}};
  const near={x:0,z:18}, draw=eye=>view.update(world,()=>.2,null,eye);
  draw(near);
  assert.equal(view.figures.meshes.plates.count,0,'a loaded game never shows an Ash box while its body arrives');
  await view.figures.whenReady();
  draw(near);
  assert.equal(new Set(requests).size,3,'three installed Ash bodies serve six men');
  assert.equal(view.figures.meshes.plates.count,0,'the loaded Ash bodies replace their old boxes');
  const paired=actors.map(actor=>view.group.getObjectByProperty('name','Ash body drawings').children.find(n=>n.userData.fightActor===actor.id));
  assert.equal(new Set(paired.map(man=>man?.name)).size,6,'three roles each draw a grey and a charcoal coat');
  for(const man of paired){
    const skins=[];man.traverse(n=>{if(n.isSkinnedMesh&&n.visible)skins.push(n);});
    assert.equal(skins.length,1);assert.equal(skins[0].userData.lod,'near');
    const {coatUv,coatSleeves=[]} = skins[0].userData;
    assert.equal(coatUv.length,4);
    assert.equal(coatSleeves.length,man.name.includes('thrower') ? 0 : 8,'a sleeveless quilt leaves the shirt sleeves alone');
    for (const value of [...coatUv,...coatSleeves]) assert.ok(value >= 0 && value <= 1,'coat rectangle stays on the photograph');
  }
  Object.assign(actors[0],{knockedDown:true,fellAt:2});
  world.clockSec=2.375;draw(near);
  assert.equal(paired[0].userData.clip,'fall');
  assert.equal(paired[0].position.x,actors[0].x);
  assert.equal(paired[0].position.z,actors[0].z);
  world.clockSec=3.1;draw({x:90,z:90});
  assert.equal(paired[0].userData.clip,'lying');
  for(const man of paired)man.traverse(n=>{if(n.isSkinnedMesh)assert.equal(n.visible,n.userData.lod==='far');});
  actors[0].flameAsh={age:.2};draw(near);
  assert.equal(paired[0].parent,null,'the rule removes a flamed man from the drawing');
  const course = {at:()=>({heading:0}), worldAt:()=>({x:4,z:8})};
  const mounted = createMountedAsh(course,loadAsset);
  const road = {riderFight:{riders:['ash-car','rat-car']}, actors:[], clockSec:6};
  const car = {arenaId:'ash-car',jobId:'ash-car',s:0,lateral:0,groundHeight:1,roadRider:{checkpoint:true,phase:'fighting'}};
  const rat = {...car,arenaId:'rat-car',jobId:'rat-car'};
  const state = {opponents:[car,rat],arena:{participants:[{id:'ash-car',name:'The Ash Men'},{id:'rat-car',name:'Road Rats'}]}};
  const vehicle = createUnlockedVehicle({key:'dusthawk_rally'}), ratCar = createUnlockedVehicle({key:'dusthawk_rally'});
  vehicle.position.set(4, 1.3, 8);
  vehicle.rotation.set(.12, .68, -.19, 'YXZ');
  const vehicleFor = actor => actor===car ? vehicle : ratCar;
  const drawSeats = () => mounted.update(state,road,near,()=>17,vehicleFor);
  drawSeats();
  await mounted.whenReady();
  drawSeats();
  const passenger = mounted.group.children.find(n=>n.userData.fightActor==='ash-car/seat');
  assert.equal(passenger?.userData.clip,'ride','Ash rider is seated');
  assert.equal(mounted.group.children.some(n=>n.userData.fightActor==='rat-car/seat'),false,'Road Rats keep their driver');
  const visibleLevels=[];
  passenger.traverse(n=>{if (n.isSkinnedMesh && n.visible) visibleLevels.push(n.userData.lod);});
  assert.deepEqual(visibleLevels,['far'],'seated riders use one light draw even beside the player');
  assert.equal(vehicle.userData.driver.visible,false,'only the Ash driver occupies this seat');
  assert.equal(ratCar.userData.driver.visible,true,'the neighbouring Road Rat keeps his own driver');
  assert.ok(passenger.quaternion.angleTo(vehicle.quaternion)<1e-6,'the rider follows car pitch, heading and roll');
  const far = passenger.getObjectsByProperty('isSkinnedMesh',true).find(mesh=>mesh.visible);
  passenger.updateMatrixWorld(true);
  const local = new THREE.Vector3(), bounds = new Map(), palms = {handL:Infinity, handR:Infinity};
  const wheel = vehicle.userData.steeringPivot;
  const vertices=[], owners=[];
  for(let i=0;i<far.geometry.attributes.position.count;i++) {
    const bone = far.skeleton.bones[far.geometry.attributes.skinIndex.getX(i)].name;
    far.getVertexPosition(i,local);vehicle.worldToLocal(far.localToWorld(local));
    if (!bounds.has(bone)) bounds.set(bone,new THREE.Box3());
    bounds.get(bone).expandByPoint(local);
    vertices.push(local.clone());owners.push(bone);
  }
  const indices=far.geometry.index.array, triangle=new THREE.Triangle();
  for(let i=0;i<indices.length;i+=3) {
    const [a,b,c]=indices.subarray(i,i+3), hand=owners[a];
    if (!Object.hasOwn(palms,hand) || owners[b]!==hand || owners[c]!==hand) continue;
    const rim=wheel.position.clone();rim.x+=hand==='handL'?-.16:.16;
    triangle.set(vertices[a],vertices[b],vertices[c]).closestPointToPoint(rim,local);
    palms[hand]=Math.min(palms[hand],rim.distanceTo(local));
  }
  console.log('Glove surface distance to wheel centreline',palms);
  for(const [hand,gap] of Object.entries(palms)) assert.ok(gap<=.023,hand+' touches the 23 mm tube radius: '+gap);
  assert.ok(bounds.get('head').max.y<1.62,'the hood clears the Dusthawk roof');
  for(const foot of ['footL','footR']) assert.ok(bounds.get(foot).min.y>.727,'both boots clear the footwell floor');
  console.log('Dusthawk grip gaps in metres',palms,'roof clearance',1.62-bounds.get('head').max.y,
    'boot clearances',...['footL','footR'].map(foot=>bounds.get(foot).min.y-.727));
  road.actors.push({id:'ash-car/crew/0',riderCrew:true});
  drawSeats();
  assert.equal(passenger.parent,null,'the seat empties when its crew leaves');
  assert.equal(vehicle.userData.driver.visible,false,'the escaped driver leaves an empty car');
  road.actors=[];car.roadRider.phase='wrecked';drawSeats();
  assert.equal(mounted.group.children.some(man=>man.userData.fightActor==='ash-car/seat'),false,
    'the wreck stays empty after both escaped crew have left the scene');
  car.roadRider.phase='fighting';
  // PEOPLE-REBUILD-NIGHT-2 (7 December 2026): Night 2 seats its Ash riders as every other job does. Its buggies at the
  // Wash are open frames with no driver of their own, so on the siege ring each has its rider at the wheel.
  road.night2={};
  const siege={id:'wash-rider-1',renderCar:'dusthawk_rally',vehicleLook:'ash-raider-buggy',position:{x:9,y:1,z:8},heading:.4};
  const plainCar={id:'night-2-plain-car',renderCar:'dusthawk_rally',position:{x:12,y:1,z:8},heading:0};
  road.actors=[siege,plainCar];drawSeats();
  const seatOf=id=>mounted.group.children.find(n=>n.userData.fightActor===id+'/seat');
  assert.equal(seatOf('ash-car')?.userData.clip,'ride','Night 2 seats the Ash rider in the fight');
  assert.equal(vehicle.userData.driver.visible,false,'in place of the stock driver');
  assert.equal(seatOf('wash-rider-1')?.userData.clip,'ride','the siege buggy has its rider at the wheel');
  assert.equal(seatOf('night-2-plain-car'),undefined,'a car without the Ash buggy look keeps its own driver');
  delete road.night2;drawSeats();
  assert.equal(seatOf('wash-rider-1'),undefined,'outside Night 2 the buggy is seated only by its own step');
  assert.equal(ratCar.userData.driver.visible,true,'and the car under it has its stock driver back');
  road.actors=[];drawSeats();
  assert.equal(vehicle.userData.driver.visible,false,'the Ash job keeps ownership');
  mounted.update({},null,near,null,vehicleFor);
  assert.equal(vehicle.userData.driver.visible,true,'leaving the job restores the original driver on a reusable car');
  mounted.dispose();
  view.dispose();

  // Night 2's own men wear the three Ash bodies: the scout the smotherer's, the pursuer the thrower's and a Wash crew man
  // the raider's, and none is left a block figure (PEOPLE-REBUILD-NIGHT-2, 7 December 2026).
  for (const [kind, stepId, road, id, body] of [['night-2-scout', 'scout', false, 'night-2-scout', 'Ash smotherer · grey'],
    ['night-2-pursuer', 'chase', false, 'night-2-pursuer', 'Ash thrower · grey'],
    ['night-2-wash-crew', 'wash-fight', true, 'wash-rider-2/crew/0', 'Ash raider · grey']]) {
    const night = createBrandAshView({road, loadAsset});
    const actor = {...fighter(), id, footFightKind: kind, brandAsh: !road, riderCrew: road, health: 40, walkedMetres: .36, walkedAt: 2};
    const world = {actors: [actor], clockSec: 2, job: {steps: [{id: stepId}], stepIndex: 0, stepState: {}},
      night2: {footFight: {men: {[id]: {kind, health: 40, strike: null}}}}, riderFight: road ? {} : null};
    night.update(world, () => 0, null, near);
    await night.figures.whenReady();
    night.update(world, () => 0, null, near);
    const man = night.group.getObjectByProperty('name', 'Ash body drawings').children.find(n => n.userData.fightActor === id);
    assert.equal(man?.name, body, kind + ' wears his Ash body');
    assert.equal(man.userData.clip, 'walk', kind + ' walks in his body');
    assert.equal(night.figures.meshes.plates.count, 0, kind + ' is not drawn as a block figure');
    // He falls backwards, away from the player, whichever way he was facing, and his small pool lies under him on that
    // side, not off to one side along his old heading.
    Object.assign(actor, {yaw: 1.3, knockedDown: true, fellAt: 2}); world.clockSec = 3.5;
    night.update(world, () => 0, null, near);
    const pool = night.group.getObjectByName('Small ground stain 1');
    const away = Math.atan2(actor.x - near.x, actor.z - near.z);
    const towards = Math.atan2(pool.position.x - actor.x, pool.position.z - actor.z);
    assert.ok(pool.visible && Math.cos(towards - away) > .95, kind + "'s pool lies under him, away from the player");
    night.dispose();
  }
}
