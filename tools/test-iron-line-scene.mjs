// MULE-SCENE: physical track support, model-derived solids and view-only state.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readModelParts, damOutline} from './iron-line-outlines.mjs';
import {DAM_OUTLINE} from '../src/world/iron-line-outlines.js';
import {IRON_LINE, ironLineLength, sampleIronLine} from '../src/world/iron-line.js';
import {IRON_PATHS, IRON_BRIDGE, IRON_DAM, IRON_LINE_PLACES, ironBridgeFrame,
  ironLineSolids, ironLineSceneState} from '../src/world/iron-line-layout.js';
import {createIronLineScene} from '../src/world/iron-line-scene.js';
import {SCABLANDS_PLACES} from '../src/world/scablands.js';
import {LAND} from '../src/world/scablands-names.js';
import {resetScablandsGroundEdit, setScablandsIronLine, scablandsSurfaceHeightAt,
  scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {createJobSolidGrid, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {cellIsReserved, SCABLANDS_TOWN_REGION} from '../src/machines/work/town-world-data.js';

resetScablandsGroundEdit();
const beforePlaces = JSON.stringify(SCABLANDS_PLACES);
const fixed = [LAND.at('ships-in-sand', 180, -220), LAND.at('the-wash')];
const beforeGround = fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z));
const beforeReserved = SCABLANDS_TOWN_REGION.reservedShapes;
setScablandsIronLine(true);
let supports = 0;
for (const path of IRON_PATHS) for (let metres = 0; metres <= ironLineLength(path); metres += 2) {
  const p = sampleIronLine(path, metres), frame = ironBridgeFrame(p.x, p.z);
  if (Math.abs(frame.along) < 12 && Math.abs(frame.across) < 2) continue;
  assert.ok(Math.abs(scablandsSurfaceHeightAt(p.x, p.z) - (p.y - .5)) < .01, `rail support at ${metres}`);
  assert.ok(cellIsReserved('scablands', Math.floor(p.x / 8), Math.floor(p.z / 8)), 'track kept clear of town growth');
  supports++;
}
assert.equal(JSON.stringify(SCABLANDS_PLACES), beforePlaces, 'no existing place moved');
assert.deepEqual(fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z)), beforeGround, 'old shore and Wash heights stay fixed');
assert.ok(IRON_LINE_PLACES.some(p => p.id === 'dam-gatehouse'));
for (const p of IRON_LINE_PLACES.filter(p => p.id.startsWith('dam-'))) {
  assert.ok(cellIsReserved('scablands', Math.floor(p.position.x / 8), Math.floor(p.position.z / 8)), `${p.id} reserved`);
}
const floors = [];
for (const [dx, dz] of [[45, -48], [42.9, -50.6], [47.1, -50.6], [42.9, -45.4], [47.1, -45.4]]) {
  assert.ok(Math.abs(scablandsSurfaceHeightAt(IRON_DAM.x + dx, IRON_DAM.z + dz) - (IRON_DAM.y + 29.5)) < .01,
    'gatehouse pad stays supported above the rail shoulder');
}
assert.equal(scablandsFloorsAt(IRON_BRIDGE.x, IRON_BRIDGE.z, floors), 2);
assert.ok(Math.abs(floors[0] - (IRON_BRIDGE.y - .14)) < .01, 'bridge deck supports its sleepers');
assert.ok(floors[0] - floors[1] > 6, 'channel is below the bridge');
const solids = ironLineSolids();
const modelParts = readModelParts(new URL('../public/assets/models/wasteland/scablands/dam.glb', import.meta.url));
assert.deepEqual(DAM_OUTLINE, damOutline(modelParts), 'runtime outlines match the shipped dam, excluding the rejected wrecks');
for (const [name, x0, y0, z0, x1, y1, z1] of DAM_OUTLINE) {
  const box = solids.find(s => s.id === `iron-${name}`);
  assert.ok(box, `${name} has a solid`);
  assert.ok(Math.abs(box.x - box.halfX - IRON_DAM.x - x0) < 1e-8);
  assert.ok(Math.abs(box.z + box.halfZ - IRON_DAM.z - z1) < 1e-8);
  assert.equal(box.base, IRON_DAM.y + y0);
  assert.ok(Math.abs(box.height - (y1 - y0)) < 1e-8);
}
const grid = createJobSolidGrid({near: () => []});
grid.setOpenSolids('iron-line', solids);
assert.ok(pushOutOfSolids(IRON_DAM.x, IRON_DAM.z, .4, grid, IRON_DAM.y).hit, 'whole gate blocks the opening');
grid.setOpenSolids('iron-line', ironLineSolids({gateBroken: true}));
assert.equal(pushOutOfSolids(IRON_DAM.x, IRON_DAM.z, .4, grid, IRON_DAM.y).hit, null, 'broken gate clears the opening');

// Load the actual model meshes; image decoding belongs to the browser look.
globalThis.self ??= globalThis;
const loader = new GLTFLoader();
loader.register(() => ({name: 'headless-geometry', loadTexture: () => Promise.resolve(null)}));
const loadAsset = async path => {
  const b = readFileSync(new URL('../public' + path, import.meta.url));
  return loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
};
const scene = createIronLineScene({loadAsset});
await scene.ready;
assert.equal(scene.group.userData.ready, true);
assert.ok(!scene.group.getObjectByName('spillway-wrecks'), 'unapproved wrecks hidden');
const train = scene.group.getObjectByName('Iron Mule scenery');
assert.equal(train.visible, false, 'ownership is required');
const world = {ledger: {marks: ['iron/mule-owned', 'iron/rail-gate-broken']}};
const untouched = JSON.stringify(world), state = ironLineSceneState(world);
scene.update(state, null, 1);
assert.equal(train.visible, true);
assert.equal(train.children.length, 9, 'cab, four wagons and their couplings');
const first = train.children[0].position.clone();
scene.update(state, null, 1);
assert.ok(train.children[0].position.distanceTo(first) > 7.5, 'owned train moves');
assert.equal(JSON.stringify(world), untouched, 'drawing never writes ownership or gate marks');
const tank = train.children.find(p => p.name === 'mule-tank-wagon-1');
const tankModel = tank.children[0];
assert.ok(Math.abs(tankModel.position.x) < 1e-5, 'rebuilt 18.25 m roof origin is centred for placement');
const tankGeometry = new THREE.Box3().setFromObject(tankModel);
assert.ok(tankGeometry.max.x - tankGeometry.min.x < 14, 'wagon rebuilt at photographed length, not 20 m');
const gate = scene.group.getObjectByName('Iron Line rail gate');
assert.equal(gate.children[0].visible, false);
assert.equal(gate.children[1].visible, true);
for (const mesh of gate.children[1].children) {
  const box = ironLineSolids({gateBroken: true}).find(s => s.id === mesh.name);
  const point = mesh.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.hypot(point.x - box.x, point.z - box.z) < 1e-7, 'gate art and solid use the same pose');
}
const nearEnd = (ironLineLength(IRON_LINE) - 140) / 8;
scene.update(state, null, nearEnd - 2 - .01);
const atEnd = train.children[0].position.clone();
scene.update(state, null, .02);
assert.ok(train.children[0].position.distanceTo(atEnd) < 1, 'train reverses without jumping or flipping its consist');
scene.dispose();
assert.equal(scene.group.children.length, 0);
setScablandsIronLine(false);
assert.equal(SCABLANDS_TOWN_REGION.reservedShapes, beforeReserved, 'switch off restores the prior reservations');
assert.deepEqual(fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z)), beforeGround);
console.log(`PASS MULE-SCENE: ${supports} rail supports, ${DAM_OUTLINE.length} dam outlines, gate, bridge and view-only train`);
