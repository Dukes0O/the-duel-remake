// ASH-VEHICLES, the ember hauler: the furnace riders' cut-down flatbed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HAULER_SOURCE, SOOT_CAST, SOOT_SHEEN} from '../src/ash-ember-hauler.js';
import {ensureVehicleSockets} from '../src/vehicle-sockets.js';
import {loadWastelandVehicle, wastelandModelUrl, isWorldVehicle} from '../src/wasteland-vehicles.js';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {prepareVehicleGrounding} from '../src/vehicle-grounding.js';
import {updateVehicleDamage} from '../src/vehicles.js';
import {createMountedAsh} from '../src/world/ash-bodies.js';
import {CARS} from '../src/config.js';
import {WORKSHOP_CARS} from '../src/vehicles/content/workshop-cars.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {createWorldJob, initializeWorldJob, stepWorldJob} from '../src/arena/modes/world-job.js';
import {scablandsSurfaceHeightAt, scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {FURNACE_PATIENCE_SECONDS, FURNACE_SKYLINE, hotDeliveryGlass} from '../src/world/jobs/furnace-sightings.js';

globalThis.ProgressEvent ??= class {constructor(type, props) {Object.assign(this, {type}, props);}};
const key = 'ash-ember-hauler';

// The shipped town file, with its photographs left out: a browser decodes
// them, and these checks measure geometry, wheels, fire and the rider.
const bytes = await readFile(new URL('../public' + HAULER_SOURCE.url, import.meta.url));
const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
json.buffers[0].uri = 'data:application/octet-stream;base64,' + bytes.subarray(28 + length).toString('base64');
const strip = object => {
  for (const name of Object.keys(object)) {
    if (name.endsWith('Texture')) delete object[name];
    else if (object[name] && typeof object[name] === 'object') strip(object[name]);
  }
};
json.materials.forEach(strip);
delete json.images; delete json.textures;
const town = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
const loadAsset = async url => { assert.equal(url, HAULER_SOURCE.url); return town; };

// --- World-only, behind the switch, never a car anyone can own or race.
assert.equal(isWorldVehicle(key), true);
assert.equal(wastelandModelUrl(key), HAULER_SOURCE.url, 'the hauler reads the existing town truck file; no new model file');
assert.equal(Object.hasOwn(CARS, key), false);
assert.equal(Object.hasOwn(WORKSHOP_CARS, key), false);
assert.equal(createVehicleAssets({flags: {enabled: () => false}}).source(key), null);
assert.equal(createVehicleAssets({flags: {enabled: name => name === 'wasteland-cars'}}).status(key), 'error',
  'the Workshop cars switch alone never draws the hauler');
const assets = createVehicleAssets({flags: {enabled: name => name === 'ash-vehicles'},
  loadWasteland: id => loadWastelandVehicle(id, {loadAsset})});
assert.equal(assets.source(key), 'wasteland');
assert.equal(await assets.load(key), true);
const hauler = assets.create(key, {color: 0xfe0101}), other = assets.create(key), data = hauler.userData;
assert.equal(data.vehicleKey, key);
assert.equal(data.driver, undefined, 'the people line supplies the driver');

// --- Size: near the job cars' solid box and the truck class it drives as.
const box = new THREE.Box3().setFromObject(hauler), size = box.getSize(new THREE.Vector3());
let triangles = 0, draws = 0;
hauler.traverse(node => { if (node.isMesh) { triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3; draws++; } });
console.log('Ember hauler size', size.toArray().map(v => +v.toFixed(3)), 'triangles', Math.round(triangles), 'draws', draws);
assert.ok(size.x < 2.85 && size.z > 5 && size.z < 5.6 && size.y > 2.3 && size.y < 2.7, 'a cut-down flatbed, not the town\'s long truck');
assert.ok(triangles < 24000 && draws <= 20, 'four of them fit the night frame');
for (const step of EVERBURN_JOBS.flatMap(job => job.steps)) for (const rider of [...step.furnaceRiders ?? [], ...step.bellowsRiders ?? []]) {
  const truck = WORKSHOP_CARS[rider.physicsCar]?.spec;
  assert.equal(rider.vehicleLook, key, rider.id + ' rides the hauler');
  assert.equal(truck?.kind, 'truck', rider.id + ' drives as a truck');
  const nearest = Object.values(WORKSHOP_CARS).filter(car => car.spec.kind === 'truck')
    .sort((a, b) => Math.abs(a.spec.collision.halfLength * 2 - size.z) - Math.abs(b.spec.collision.halfLength * 2 - size.z))[0];
  assert.equal(truck, nearest.spec, 'the nearest truck class by length');
  assert.equal(rider.renderCar, 'dusthawk_rally', 'with the switch off, nothing changes');
  assert.equal(rider.health, 100);
}

// --- Standing on the ground: four tyres on a slope, wheels that roll.
const ground = prepareVehicleGrounding(hauler);
assert.equal(ground.wheels.length, 4);
assert.ok(Math.abs(ground.contactY) < .01, 'tyres stand on the ground ' + ground.contactY);
assert.ok(ground.wheels.every(w => w.radius > .4 && w.radius < .62));
assert.equal(data.wheelPivots.filter(pivot => pivot.userData.front).length, 2);
const sloped = assets.create(key), plane = (x, z) => 2 + x * .08 + z * .12;
sloped.rotation.y = .8;
sloped.userData.updateWorldRide(plane);
sloped.updateMatrixWorld(true);
for (const [i, w] of prepareVehicleGrounding(sloped).wheels.entries()) {
  const centre = sloped.userData.wheelPivots[i].getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(centre.y - w.radius - plane(centre.x, centre.z)) < .02, 'all four tyres meet the drawn slope');
}
const bumpy = assets.create(key), ridge = (x, z) => x > 0 ? .3 : 0;
bumpy.userData.updateWorldRide(ridge);
bumpy.updateMatrixWorld(true);
const sunk = bumpy.userData.wheelPivots.map((pivot, i) => {
  const centre = pivot.getWorldPosition(new THREE.Vector3());
  return centre.y - prepareVehicleGrounding(bumpy).wheels[i].radius - ridge(centre.x, centre.z);
});
assert.ok(Math.min(...sunk) > -.02, 'no tyre is buried on uneven ground ' + sunk.map(v => v.toFixed(3)));
sloped.position.x += .5; sloped.position.z += .5; sloped.userData.updateWorldRide(plane);
assert.ok(sloped.userData.wheels.every(w => Math.abs(w.rotation.x) > .1), 'scripted travel turns all four wheels');
const spin = sloped.userData.wheels.map(w => w.rotation.x);
sloped.userData.updateWorldRide(plane);
assert.deepEqual(sloped.userData.wheels.map(w => w.rotation.x), spin, 'held frames do not turn wheels');
sloped.userData.scablandsFeet = {blocked: true}; sloped.position.y = 15;
sloped.userData.updateWorldRide(plane);
assert.equal(sloped.position.y, 15, 'a raised floor is not pulled down to terrain');

// --- Each hauler keeps its own dents and its own soot-black steel.
const before = data.damageMeshes.map(({mesh}) => mesh.geometry.attributes.position.array.slice());
const untouched = other.userData.damageMeshes.map(({mesh}) => mesh.geometry.attributes.position.array.slice());
updateVehicleDamage(hauler, 3, false, 0, {front: 1, rear: .5, left: .8, right: .2});
assert.ok(data.damageMeshes.some(({mesh}, i) => mesh.geometry.attributes.position.array.some((v, j) => v !== before[i][j])), 'the body dents');
other.userData.damageMeshes.forEach(({mesh}, i) => assert.deepEqual(mesh.geometry.attributes.position.array, untouched[i], 'another hauler keeps its body'));
updateVehicleDamage(hauler, 0, false, 0, {front: 0, rear: 0, left: 0, right: 0});
data.damageMeshes.forEach(({mesh}, i) => assert.deepEqual(mesh.geometry.attributes.position.array, before[i], 'exact reset'));
assert.equal(data.paint.color.getHex(), other.userData.paint.color.getHex(), 'enemy steel ignores paint requests');
const source = town.scene.getObjectByName(HAULER_SOURCE.node), sourceMaterials = new Set();
source.traverse(node => { if (node.isMesh) sourceMaterials.add(node.material); });
hauler.traverse(node => {
  if (!node.isMesh) return;
  assert.equal(sourceMaterials.has(node.material), false, 'the town\'s own truck keeps its paint');
  // The fire's own pieces glow; the drawn steel, ash and leather must not.
  if (node.name !== 'Ash hauler fittings') return;
  const colours = node.geometry.attributes.color;
  // Soot, ash, leather and dark heat tints only: nothing bright or painted.
  // The palest, warmest colour allowed is the tan stitching thread (linear
  // .27, .22, .15); a painted red or yellow is far brighter and stronger.
  for (let i = 0; i < colours.count; i++) {
    const c = [colours.getX(i), colours.getY(i), colours.getZ(i)];
    assert.ok(Math.max(...c) < .3 && Math.max(...c) - Math.min(...c) < .12, 'no bright paint on ' + node.name);
  }
});

// --- Soot by day (ASH-VEHICLES-FIXES): in noon sun the code-drawn cage read khaki and the body olive. Every steel
// surface is matte (a quarter of the sheen) and its soot takes the blue cast; the cage keeps leather, heat and ash.
const include = name => `#include <${name}>`;
const fakeShader = () => ({uniforms: {}, vertexShader: [include('common'), include('begin_vertex')].join('\n'),
  fragmentShader: [include('common'), include('map_fragment'), include('color_fragment'), include('roughnessmap_fragment'),
    include('lights_fragment_end')].join('\n')});
const cast = `vec3(${SOOT_CAST.map(v => v.toFixed(2)).join(', ')})`, steel = [];
hauler.traverse(node => {
  const key = node.isMesh && node.material.customProgramCacheKey?.();
  if (!/^ash-hauler-(soot-photo|wear)/.test(key ?? '')) return;
  const shader = fakeShader();
  node.material.onBeforeCompile(shader, null);
  assert.equal(node.material.roughness, 1); assert.equal(node.material.metalness, 0);
  for (const part of ['directSpecular', 'indirectSpecular'])
    assert.ok(shader.fragmentShader.includes(`reflectedLight.${part} *= ${SOOT_SHEEN.toFixed(2)}`), key + ' is matte');
  assert.ok(shader.fragmentShader.includes(cast), key + ' has the soot cast');
  steel.push(key);
});
assert.ok(steel.some(key => key.startsWith('ash-hauler-wear')) && steel.some(key => key.startsWith('ash-hauler-soot-photo')),
  'both the drawn cage and the photographed body: ' + steel);
assert.ok(SOOT_CAST[2] > SOOT_CAST[1] && SOOT_CAST[1] > SOOT_CAST[0], 'the cast is blue, against the warm noon sun');
// The hauler's sockets: the cab is open, so the roof is its back frame; the nose is the bumper.
const sockets = ensureVehicleSockets(assets.create(key));
assert.ok(sockets.roof.position.y < size.y && sockets.roof.position.y > 1.6 && sockets.roof.position.z > .36,
  'the roof socket stands on the back frame of the cab');
assert.ok(Math.abs(sockets.front.position.z - size.z / 2) < .2, 'the front socket is at the bumper');

// --- The fire: a glowing bed in its basket, lit only at night, no shadows.
const fire = hauler.getObjectByName('Ash firepot'), vents = hauler.getObjectByName('Ash hauler draught holes');
const spill = fire.children.find(n => n.isPointLight);
assert.equal(fire.visible, false, 'daylight shows cold coal');
assert.equal(spill.castShadow, false);
const power = [];
for (let t = 0; t <= 6; t += .1) { data.updateFirepot(1, t); power.push(spill.intensity); }
assert.equal(fire.visible, true); assert.equal(vents.visible, true);
assert.ok(vents.material.opacity > .6, 'the draught holes glow at night');
assert.ok(Math.min(...power) > 0 && Math.max(...power) - Math.min(...power) > .1, 'the coals flicker without going out');
assert.ok(power.slice(1).every((v, i) => Math.abs(v - power[i]) < .25), 'the flicker is slow');
assert.equal(other.getObjectByName('Ash firepot').visible, false, 'each hauler has its own fire');
const coal = fire.getObjectByName('Glowing coal bed').getWorldPosition(new THREE.Vector3());
assert.ok(coal.z < data.steeringPivot.position.z - 1.5 && coal.y > 1.5, 'the coals ride on the bed, behind the cab');
const light = spill.getWorldPosition(new THREE.Vector3());
assert.ok(light.distanceTo(data.steeringPivot.position) < spill.distance, 'the fire warms the driver');
data.updateFirepot(0, 7);
assert.equal(fire.visible, false); assert.equal(vents.visible, false);

// --- The driver: the Ash rider sits on the bench, gloves on the rim.
const riderLoader = new GLTFLoader();
riderLoader.register(() => ({name: 'NODE_COLOR_IMAGE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
const loadRider = async path => {
  const file = await readFile(new URL('../public' + path, import.meta.url));
  return riderLoader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '');
};
const furnace = EVERBURN_JOBS.flatMap(job => job.steps).find(step => step.furnaceRiders).furnaceRiders[0];
for (const yaw of [0, 2.3]) {
  const truck = assets.create(key);
  truck.position.set(4, 1, -3); truck.rotation.y = yaw; truck.updateMatrixWorld(true);
  const view = createMountedAsh({}, loadRider);
  const world = {actors: [{...furnace, renderCar: 'bully', position: {x: 4, y: 1, z: -3}, heading: yaw}], clockSec: 3,
    job: {steps: [{furnaceRiders: [furnace]}], stepIndex: 0}};
  const draw = () => view.update({}, world, {x: 0, z: 9}, null, () => truck);
  draw(); await view.whenReady(); draw();
  const man = view.group.children.find(n => n.userData.fightActor === furnace.id + '/seat');
  assert.ok(man, 'the furnace rider is seated'); assert.equal(man.userData.clip, 'ride');
  man.updateMatrixWorld(true);
  const skin = man.getObjectsByProperty('isSkinnedMesh', true).find(n => n.visible);
  const toTruck = truck.matrixWorld.clone().invert(), p = new THREE.Vector3(), bounds = new Map(), gloves = {handL: Infinity, handR: Infinity};
  const rim = data.steeringPivot.position, tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.52);
  for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
    const owner = skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(i)].name;
    skin.getVertexPosition(i, p); skin.localToWorld(p); p.applyMatrix4(toTruck);
    if (!bounds.has(owner)) bounds.set(owner, new THREE.Box3());
    bounds.get(owner).expandByPoint(p);
    if (owner in gloves) {
      // Distance from the glove's surface to the rim's leather tube.
      const q = p.clone().sub(rim).applyQuaternion(tilt);
      gloves[owner] = Math.min(gloves[owner], Math.hypot(Math.hypot(q.x, q.y) - .2, q.z) - .019);
    }
  }
  const floor = data.cabSeat.foot[1] - .2, seat = data.cabSeat.hip[1] - .04;
  const thighs = Math.min(bounds.get('thighL')?.min.y ?? Infinity, bounds.get('thighR')?.min.y ?? Infinity);
  console.log('Hauler driver, yaw', yaw, 'glove gaps', gloves, 'boot soles above floor',
    ['footL', 'footR'].map(b => +(bounds.get(b).min.y - floor).toFixed(3)), 'thighs above seat', +(thighs - seat).toFixed(3));
  for (const gap of Object.values(gloves)) assert.ok(gap < .025 && gap > -.03, 'each glove holds the rim');
  for (const side of ['L', 'R']) assert.ok(Math.abs(bounds.get('foot' + side).min.y - floor) < .03, 'each boot rests on the cab floor');
  assert.ok(Math.abs(thighs - seat) < .06, 'the driver sits on the bench');
  assert.ok(bounds.get('head').min.y > rim.y, 'the driver\'s head shows above the wheel');
  const bones = []; man.traverse(n => { if (n.isBone) bones.push(n); });
  const pose = bones.map(b => b.quaternion.toArray());
  for (let i = 0; i < 20; i++) draw();
  bones.forEach((b, i) => assert.ok(b.quaternion.toArray().every((v, j) => Math.abs(v - pose[i][j]) < 1e-10), 'a held pose never drifts'));
  view.dispose();
}

// --- The furnace riders' rules are the same with the switch on or off:
// the watch calls them, and they come down after the car for ten seconds.
function chase(enabled) {
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const state = {arena: {worldJob: world}, weaponLoadout: [], s: 0, lateral: 0,
    opponents: [], speedMph: 0, stageTimeSec: 0, input: {}, cpuDifficulty: 'medium'};
  let car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const duel = {state, seed: 19, featureFlags: {enabled: name => enabled && name === 'ash-vehicles'},
    course: {def: {scablands: true}, nearest: () => ({s: 0, lateral: 0}), at: () => ({heading: 0}), worldAt: () => car},
    emit: () => {}, _storyCallout: () => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded: true, ember: 100};
  world.skylineSight = {seenSeconds: FURNACE_PATIENCE_SECONDS};
  stepWorldJob(duel, 0);
  car = {x: FURNACE_SKYLINE.x + 625 * Math.sin(Math.PI / 12), z: FURNACE_SKYLINE.z + 625 * Math.cos(Math.PI / 12)};
  car.y = scablandsActorHeightAt(car.x, car.z);
  const frames = [];
  for (let i = 0; i < 100; i++) {
    stepWorldJob(duel, .1);
    frames.push(world.actors.filter(actor => actor.id.startsWith('furnace-rider-'))
      .map(({renderCar, ...actor}) => ({renderCar, actor: JSON.stringify(actor)})));
  }
  return frames;
}
const on = chase(true), off = chase(false), first = on[0].map(r => JSON.parse(r.actor)), last = on.at(-1).map(r => JSON.parse(r.actor));
assert.equal(last.length, 2);
assert.ok(last.every((rider, i) => rider.pursuing && rider.position.y < first[i].position.y), 'the riders come down after the car');
assert.ok(on.flat().every(r => r.renderCar === 'bully'));
assert.ok(off.flat().every(r => r.renderCar === 'dusthawk_rally'));
assert.deepEqual(on.map(frame => frame.map(r => r.actor)), off.map(frame => frame.map(r => r.actor)),
  'every tenth of a second of the chase: places, speeds and health are unchanged');
console.log('PASS ember hauler: world-only behind ash-vehicles, truck class, grounded on four tyres, private damage, night fire, seated driver and unchanged rules.');
