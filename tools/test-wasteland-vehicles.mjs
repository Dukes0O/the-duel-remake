import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CARS} from '../src/config.js';
import {WORKSHOP_CARS} from '../src/vehicles/content/workshop-cars.js';
import {loadWastelandVehicle, wastelandModelUrl} from '../src/wasteland-vehicles.js';
import {createVehicleAssets} from '../src/vehicle-assets.js';
import {ensureVehicleSockets} from '../src/vehicle-sockets.js';
import {prepareVehicleGrounding} from '../src/vehicle-grounding.js';
import {updateVehicleDamage} from '../src/vehicles.js';
import {applyVehiclePaint} from '../src/vehicle-paint.js';

globalThis.ProgressEvent ??= class {constructor(type, props) {Object.assign(this, {type}, props);}};
const flags = {enabled: name => name === 'wasteland-cars'};
const factories = new Map();
async function shippedFactory(id) {
  // Parse the shipped mesh buffers. Images need a browser decoder, so these
  // headless geometry checks omit texture bindings, never substitute geometry.
  const bytes = await readFile(new URL('../public' + wastelandModelUrl(id), import.meta.url));
  const length = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + length));
  gltf.buffers[0].uri = 'data:application/octet-stream;base64,' + bytes.subarray(28 + length).toString('base64');
  const stripTextures = object => {
    for (const key of Object.keys(object)) {
      if (key.endsWith('Texture')) delete object[key];
      else if (object[key] && typeof object[key] === 'object') stripTextures(object[key]);
    }
  };
  gltf.materials.forEach(stripTextures);
  delete gltf.images; delete gltf.textures;
  const asset = await new GLTFLoader().parseAsync(JSON.stringify(gltf), '');
  const factory = await loadWastelandVehicle(id, {loadAsset: async url => {
    assert.equal(url, wastelandModelUrl(id)); return asset;
  }});
  return factory;
}
for (const [id, definition] of Object.entries(WORKSHOP_CARS)) {
  const factory = await shippedFactory(id);
  factories.set(id, factory);
  const vehicle = factory(), other = factory(), data = vehicle.userData;
  assert.equal(data.wheels.length, id === 'longhaul' ? 6 : 4, `${id}: all authored wheels roll`);
  assert.equal(data.wheelPivots.filter(pivot => pivot.userData.front).length, 2);
  const ground = prepareVehicleGrounding(vehicle);
  assert.ok(Math.abs(ground.contactY) < .02, `${id}: tyres stand on the ground (${ground.contactY})`);
  assert.ok(ground.wheels.every(wheel => wheel.radius > .3 && wheel.radius < .9));
  if (id === 'rattler') {
    assert.ok(Math.abs(ground.wheels[0].radius - .38) < .01);
    assert.ok(Math.abs(ground.wheels[2].radius - .51) < .01);
  }
  assert.ok(Math.abs(data.size.width - definition.spec.collision.halfWidth * 2) < .003);
  assert.ok(Math.abs(data.size.length - definition.spec.collision.halfLength * 2) < .003);
  assert.ok(Math.abs(data.size.height - definition.spec.height) < .003);
  assert.equal(Object.keys(ensureVehicleSockets(vehicle)).length, 8);
  assert.ok(data.driver && data.steeringPivot && data.brakeLights.length && data.boostFlames.length);
  let vertices = 0, draws = 0;
  vehicle.traverse(node => {if (node.isMesh) {vertices += node.geometry.attributes.position.count; draws++;}});
  assert.ok(vertices > 10000, `${id}: the full model is installed`);
  assert.ok(draws < 80, `${id}: source parts batch into ${draws} draws`);
  const before = data.damageMeshes.map(({mesh}) => mesh.geometry.attributes.position.array.slice());
  const untouched = other.userData.damageMeshes.map(({mesh}) => mesh.geometry.attributes.position.array.slice());
  updateVehicleDamage(vehicle, 3, false, 0, {front: 1, rear: .5, left: .8, right: .2});
  assert.ok(data.damageMeshes.some(({mesh}, i) => mesh.geometry.attributes.position.array.some((value, j) => value !== before[i][j])), `${id}: body dents`);
  other.userData.damageMeshes.forEach(({mesh}, i) => assert.deepEqual(mesh.geometry.attributes.position.array, untouched[i], `${id}: another instance keeps its body`));
  updateVehicleDamage(vehicle, 0, false, 0, {front: 0, rear: 0, left: 0, right: 0});
  data.damageMeshes.forEach(({mesh}, i) => assert.deepEqual(mesh.geometry.attributes.position.array, before[i], `${id}: exact reset`));
  applyVehiclePaint(vehicle, {id: 'test', color: 0x243688});
  assert.notEqual(data.paint.color.getHex(), other.userData.paint.color.getHex(), 'paint is private');
  console.log(`PASS ${id}: ${vertices / 3} triangles, ${draws} draws, ${data.wheels.length} wheels, grounding, sockets and private damage.`);
}
const buggy = 'ash-raider-buggy';
assert.equal(Object.hasOwn(CARS, buggy), false);
assert.equal(Object.hasOwn(WORKSHOP_CARS, buggy), false);
const buggyFactory = await shippedFactory(buggy);
const ashAssets = createVehicleAssets({flags: {enabled: name => name === 'ash-vehicles'}, loadWasteland: async id => {
  assert.equal(id, buggy);
  return buggyFactory;
}});
assert.equal(ashAssets.status(buggy), 'idle');
assert.equal(await ashAssets.load(buggy), true);
const ash = ashAssets.create(buggy, {color: 0xfe0101}), second = ashAssets.create(buggy);
assert.equal(ash.userData.vehicleKey, buggy);
assert.equal(ash.userData.wheelPivots.length, 4);
assert.equal(ash.userData.paint.color.getHex(), second.userData.paint.color.getHex(), 'enemy steel keeps its photographed colour');
assert.equal(ash.userData.driver, undefined, 'the people line supplies the sole rider');
const firepot = ash.getObjectByName('Ash firepot');
const spill = firepot.children.find(child => child.isPointLight);
assert.equal(firepot.visible, false, 'the photographed coals are untouched in daylight');
assert.equal(spill.castShadow, false);
assert.ok(spill.distance > 1 && spill.distance < 3, 'the spill reaches the driver and stays local');
const power = [];
for (let t = 0; t <= 6; t += .1) {
  ash.userData.updateFirepot(1, t);
  power.push(spill.intensity);
}
assert.equal(firepot.visible, true);
assert.ok(Math.min(...power) > 0 && Math.max(...power)-Math.min(...power) > .1, 'coals vary without going out');
assert.ok(power.slice(1).every((value,i) => Math.abs(value-power[i]) < .1), 'the pulse changes slowly');
assert.equal(second.getObjectByName('Ash firepot').visible, false, 'each vehicle has its own fire');
ash.userData.updateFirepot(0, 6);
assert.equal(firepot.visible, false);
const rim = ash.userData.steeringPivot.position, frontAxle = ash.userData.wheelPivots[0].position;
assert.ok(Math.abs(rim.x) < .01 && Math.abs(rim.y-frontAxle.y-.5308) < .001 &&
  Math.abs(rim.z-frontAxle.z+1.3694) < .001, 'the buggy exposes the measured steering rim beside its seat');
// ASH-VEHICLES-FIXES: the fight scene hangs its pieces on the buggy's sockets; a missing entry stopped the Wash.
const sockets = ensureVehicleSockets(ash), shell = new THREE.Box3().setFromObject(ash);
assert.ok(Math.abs(sockets.roof.position.y - shell.max.y) < .15, 'the roof socket sits on the cage top');
assert.ok(Math.abs(sockets.front.position.z - shell.max.z) < .15 && sockets.front.position.y > .37 && sockets.front.position.y < .88,
  'the front socket is on the nose frame');
const support = prepareVehicleGrounding(ash);
assert.ok(Math.abs(support.contactY) < .02 && support.wheels.every(w => w.radius > .39 && w.radius < .44));
const outside = createVehicleAssets({flags});
assert.equal(outside.status(buggy), 'error');
console.log('PASS: four articulated buggy wheels, grounded, outside the garage and behind the enemy-art switch.');
let loads = 0;
const assets = createVehicleAssets({flags, loadWasteland: async id => {loads++; return factories.get(id);}});
for (const id of Object.keys(WORKSHOP_CARS)) {
  assert.equal(assets.source(id), 'wasteland');
  assert.equal(assets.create(id), null, 'no placeholder while the model loads');
  const first = assets.load(id), second = assets.load(id);
  assert.equal(first, second, 'one in-flight load per car');
  assert.equal(await first, true);
  assert.equal(assets.create(id).userData.vehicleKey, id);
}
assert.equal(loads, 4);
const off = createVehicleAssets({flags: {enabled: () => false}, loadWasteland: () => {throw Error('must not load');}});
assert.equal(await off.load('rattler'), false);
assert.equal(off.create('rattler'), null);
let attempts = 0;
const retry = createVehicleAssets({flags, loadWasteland: async id => {
  if (++attempts === 1) throw Error('offline'); return factories.get(id);
}});
assert.equal(await retry.load('bully'), false);
assert.equal(await retry.load('bully'), false);
assert.equal(attempts, 1, 'no request loop after failure');
assert.equal(await retry.load('bully', {retry: true}), true);
assert.equal(retry.status('bully'), 'ready');
console.log('PASS: Workshop asset routing, switch isolation, concurrent loads and retry.');
