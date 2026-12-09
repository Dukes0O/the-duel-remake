import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {createHomeRideModel, createHomeRaidersLook} from '../src/world/open/looks/home-raiders-look.js';
import {HOME_SNEAK} from '../src/world/open/content/home-ground.js';
import {createMountedAsh} from '../src/world/ash-bodies.js';
import {prepareVehicleGrounding} from '../src/vehicle-grounding.js';
import {CARS} from '../src/config.js';
import {WORKSHOP_CARS} from '../src/vehicles/content/workshop-cars.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {Duel} from '../src/game.js';
import {applyCheckpointRoadRequest} from '../src/arena/modes/road-riders.js';
import {ROAD_REQUEST} from '../src/world/open/encounter-rule.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {LAND} from '../src/world/scablands-names.js';

const key='ash-scout-bike', assets=createVehicleAssets({flags:{enabled:n=>n==='ash-vehicles'}});
assert.equal(Object.hasOwn(CARS,key),false);
assert.equal(Object.hasOwn(WORKSHOP_CARS,key),false);
assert.equal(createVehicleAssets({flags:{enabled:()=>false}}).source(key),null);
assert.equal(await assets.load(key),true);
const bike=assets.create(key), other=assets.create(key), home=createHomeRideModel('bike');
const ground=prepareVehicleGrounding(bike);
assert.equal(ground.wheels.length,2);
assert.ok(Math.abs(ground.contactY)<.01);
const sloped=assets.create(key), plane=(x,z)=>2+x*.08+z*.12;
sloped.rotation.y=.8;
sloped.userData.updateWorldRide(plane);
sloped.updateMatrixWorld(true);
for(const [i,w] of prepareVehicleGrounding(sloped).wheels.entries()) {
  const centre=sloped.userData.wheelPivots[i].getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(centre.y-w.radius-plane(centre.x,centre.z))<.02,'both tyres meet the drawn slope');
}
sloped.position.x+=.5;sloped.userData.updateWorldRide(plane);
assert.ok(sloped.userData.wheels.every(w=>Math.abs(w.rotation.x)>.1),'scripted travel turns both wheels');
const spin=sloped.userData.wheels.map(w=>w.rotation.x);
sloped.userData.updateWorldRide(plane);
assert.deepEqual(sloped.userData.wheels.map(w=>w.rotation.x),spin,'held frames do not turn wheels');
sloped.userData.scablandsFeet={blocked:true};sloped.position.y=15;
sloped.userData.updateWorldRide(plane);
assert.equal(sloped.position.y,15,'a raised floor is not pulled down to terrain');
assert.deepEqual(ground.wheels.map(w=>[w.x,w.z]),home.wheels.map(w=>[w.spin.position.x,w.spin.position.z]));
for(let i=0;i<2;i++) {
  const a=bike.userData.wheels[i],b=home.wheels[i].spin;
  for(let j=0;j<a.children.length;j++) assert.deepEqual(a.children[j].geometry.attributes.position.array,b.children[j].geometry.attributes.position.array,
    'both bikes use the same measured wheel geometry');
}
bike.userData.updateFirepot(1,2);
assert.equal(bike.getObjectByName('Ash firepot').visible,true);
assert.equal(other.getObjectByName('Ash firepot').visible,false);
assert.equal(bike.getObjectByName('Ash firepot').children.find(n=>n.isPointLight).castShadow,false);
bike.userData.updateFirepot(0,3);
assert.equal(bike.getObjectByName('Ash firepot').visible,false);
const scout=EVERBURN_JOBS.flatMap(j=>j.steps).find(s=>s.scout)?.scout;
assert.equal(scout.vehicleLook,key);
assert.equal(CARS[scout.physicsCar].mass,Math.min(...Object.values(CARS).map(c=>c.mass).filter(Number.isFinite)));
assert.equal(scout.sightRadius,250); assert.equal(scout.health,100);
assert.equal(scout.speedKmh,70); assert.equal(scout.easySpeedKmh,55);

const loader=new GLTFLoader();
loader.register(()=>({name:'NODE_COLOR_IMAGE',loadTexture:()=>Promise.resolve(new THREE.Texture())}));
const loadAsset=async path=>{
  const bytes=await readFile(new URL('../public'+path,import.meta.url));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
};
// A loaded Home rider must still reset its shared pose before every frame.
// Include HOME-SNEAKS' departing bike, which uses the same drawing and rider fit.
const homeView=createHomeRaidersLook(loadAsset);
const raid={id:'home-merge',seconds:HOME_SNEAK.dropSeconds+1,normal:{x:0,z:1},sneaks:[{from:{x:3,z:0}}],
  riders:[{id:'home-bike',kind:'bike',health:100,travel:1,position:{x:0,z:0},yaw:0}]};
const homeWorld={open:{parts:{home:{raid}},world:{open:{home:{loot:[]}}}}};
const drawHome=()=>homeView.update(homeWorld,{x:0,z:0},1,()=>0);
drawHome();
await Promise.all(homeView.group.children.map(n=>n.userData.ready));
drawHome(); drawHome();
const homePeople=homeView.group.children.find(n=>n.name==='Wasteland story people');
assert.equal(homePeople.userData.loadError,null);
assert.equal(homePeople.children.filter(n=>n.visible).length,2,'the raider and departing drop-bike rider load');
const homePose=()=>{
  homeView.group.updateMatrixWorld(true);
  const result=[];
  homePeople.traverse(n=>{if(n.isBone)result.push(...n.matrixWorld.elements);});
  return result;
};
const heldHomePose=homePose();
assert.ok(heldHomePose.length>0,'real mounted Home bones are exercised');
for(let i=0;i<20;i++)drawHome();
assert.ok(homePose().every((v,i)=>Math.abs(v-heldHomePose[i])<1e-9),'a held Home rider pose never drifts');
const departing=homeView.group.children.find(n=>n.name==='home-raid-bike'&&Math.abs(n.position.x-15)<1e-9);
assert.ok(departing?.visible && Math.abs(departing.position.z+2.75)<1e-9,'HOME-SNEAKS bike follows its departure path');
raid.seconds=HOME_SNEAK.dropSeconds+8;drawHome();
assert.equal(departing.visible,false,'the drop bike leaves without a wreck');
homeView.dispose();
const view=createMountedAsh({},loadAsset);
const actor={...scout,position:{x:0,y:0,z:0}},world={actors:[actor],clockSec:3,job:{steps:[{scout}],stepIndex:0}};
const draw=()=>view.update({},world,{x:0,z:2},null,()=>bike);
draw(); await view.whenReady(); draw();
const man=view.group.children.find(n=>n.userData.fightActor==='ash-scout/seat');
assert.ok(man); assert.equal(man.userData.clip,'ride');
const bones={}; man.traverse(n=>{if(n.isBone)bones[n.name]=n;});
man.updateMatrixWorld(true);
const skin=man.getObjectsByProperty('isSkinnedMesh',true).find(n=>n.visible);
const bounds=new Map(), p=new THREE.Vector3(), vertices=[],owners=[];
for(let i=0;i<skin.geometry.attributes.position.count;i++) {
  const owner=skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(i)].name;
  skin.getVertexPosition(i,p); skin.localToWorld(p);
  if(!bounds.has(owner)) bounds.set(owner,new THREE.Box3());
  bounds.get(owner).expandByPoint(p);
  vertices.push(p.clone()); owners.push(owner);
}
const palmGaps={handL:Infinity,handR:Infinity},triangle=new THREE.Triangle(),indices=skin.geometry.index.array;
for(let i=0;i<indices.length;i+=3) {
  const [a,b,c]=indices.subarray(i,i+3),owner=owners[a];
  if(!(owner in palmGaps)||owners[b]!==owner||owners[c]!==owner)continue;
  const grip=new THREE.Vector3(owner==='handL'?-.29:.29,1.172,.2525);
  triangle.set(vertices[a],vertices[b],vertices[c]).closestPointToPoint(grip,p);
  palmGaps[owner]=Math.min(palmGaps[owner],p.distanceTo(grip));
}
console.log('Scout glove gaps and boot soles',palmGaps,bounds.get('footL').min.y,bounds.get('footR').min.y);
for(const gap of Object.values(palmGaps))assert.ok(gap<.025,'glove surface reaches the grip');
for(const side of ['L','R']) assert.ok(Math.abs(bounds.get('foot'+side).min.y-.385)<.015,'boot rests on the peg');
const pose=Object.values(bones).map(b=>b.quaternion.toArray());
for(let i=0;i<20;i++)draw();
Object.values(bones).forEach((b,i)=>assert.ok(b.quaternion.toArray().every((v,j)=>Math.abs(v-pose[i][j])<1e-10),'a held pose never drifts'));
for(const [side,sign] of [['L',-1],['R',1]]) {
  const hand=bones['hand'+side].getWorldPosition(new THREE.Vector3());
  assert.ok(hand.distanceTo(new THREE.Vector3(sign*.32,1.19,.15))<.025,side+' wrist meets its fitted position');
}
view.dispose(); home.dispose();

function checkpoint(enabled,group='ash-men') {
  const duel=new Duel({seed:37,featureFlags:{'hidden-road':true,'story-choices':true,'ash-vehicles':enabled,arsenal:true}});
  const memory=sampleWorld('first-night');
  duel.state.wastelandGateDiscovered=true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',cpuDifficulty:'easy',opponents:[],
    job:{...openRoamJob({},37),open:{world:memory}}}));
  const world=duel.state.arena.worldJob, at=LAND.at('tin-town');
  applyCheckpointRoadRequest(duel,world,{type:ROAD_REQUEST,action:'start',id:'checkpoint/scout-test',displayGroup:group,phase:'pass',tracks:[],
    vehicles:[0,1].map(i=>({start:{x:at.x+i*8,z:at.z+80,heading:0},home:at}))});
  return duel.state.opponents;
}
const offCars=checkpoint(false), onCars=checkpoint(true), traders=checkpoint(true,'traders');
assert.equal(onCars[0].vehicleLook,key); assert.equal(onCars[0].car,scout.physicsCar);
assert.equal(onCars[1].car,offCars[1].car); assert.equal(onCars[1].vehicleLook,undefined);
for(let i=0;i<2;i++) for(const field of ['maxArmor','armor','weaponLoadout','roadRider'])
  assert.deepEqual(onCars[i][field],offCars[i][field],'checkpoint rules retain '+field);
assert.ok(traders.every(c=>c.car==='falcone_f42' && !c.vehicleLook));
console.log('PASS scout bike: shared wheels, grounding, world-only routing, isolated fire, light physics class and stable mounted Ash rider.');
