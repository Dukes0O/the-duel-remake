import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWallTown} from '../src/world/open/wall-town-ground.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';
import {roomCamera} from '../src/world/open/building-view.js';

const required = {
  'chain-hut': ['tag-tally', 'pen-key'],
  'sump-shack': ['bonnet-desk', 'road-map'],
  'flat-tyre': ['bar-counter', 'fizz', 'pies', 'table-1', 'table-2', 'table-3', 'cellar-hatch', 'cot-1', 'cot-2', 'cot-3'],
  'magpie-shed': ['bought-stock', 'seller-book'],
  'wash-house': ['tub-1', 'tub-2', 'tub-3', 'basket-1', 'basket-2', 'basket-3', 'washing-jacket'],
  'nan-bus': ['stove', 'soup-pot'],
  'rattlings-den': ['town-chalk', 'tower-warning'],
  'buggy-line': ['tools', 'apron-1', ...Array.from({length: 6}, (_, i) => 'buggy-' + (i + 1))],
  'tyre-shop': ['tyre-stack-0', 'tyre-stack-1', 'tyre-stack-2', 'tyre-stack-3'],
  'tappet-office': ['buggy-drawings', 'ram-truck-keys'],
  armoury: ['launchers', 'crossbows', 'jinx-kite', ...Array.from({length: 8}, (_, i) => 'rocket-crate-' + (i + 1))],
  'show-night-box': Array.from({length: 40}, (_, i) => 'firework-crate-' + (i + 1)),
  'loot-store': ['marigold-cart', 'marigold-glass', 'own-tin-panels', 'camp-crate-glasshouse', 'camp-crate-mall-road'],
  'counting-house': ['account-book', 'scrap-box', 'spanner-ledgers'],
  'house-of-doors': ['spare-keys', 'best-bonnet'],
};
const town = createWallTown({x: 1200, z: -700}, () => 25);
const original = JSON.stringify(town), drawing = buildWallTown(town);
drawing.updateMatrixWorld(true);
const things = drawing.userData.roomThings;
assert.equal(Object.keys(required).length, town.rooms.length);
for (const row of town.rooms) {
  for (const name of ['floor-finish', ...required[row.id.slice(8)]]) {
    const id = row.id + '/' + name, thing = things.get(id);
    assert(thing && !thing.bounds.isEmpty() && thing.parts.length, id + ' has real geometry');
    assert(drawing.getObjectByName(id)?.userData.lookOnly, id + ' has a stable look-only handle');
    for (const part of thing.parts) {
      const geometry = drawing.getObjectByName('Ratchet/' + part.kind).geometry;
      assert(part.count > 0 && part.start + part.count <= geometry.attributes.position.count, id + ' addresses drawn triangles');
    }
  }
}
const count = (room, prefix) => [...things.keys()].filter(id => id.startsWith('ratchet/' + room + '/' + prefix)).length;
assert.equal(count('armoury', 'rocket-crate-'), 8);
assert.equal(count('show-night-box', 'firework-crate-'), 40);
assert.equal(count('buggy-line', 'buggy-'), 6);
assert.equal(count('flat-tyre', 'cot-'), 3);
const stacks = new Map();
for (const thing of things.values()) if (thing.id.includes('/firework-crate-')) {
  const c = thing.bounds.getCenter(new THREE.Vector3()), key = c.x.toFixed(2) + '/' + c.z.toFixed(2);
  stacks.set(key, (stacks.get(key) ?? 0) + 1);
}
assert.equal(stacks.size, 10);
assert([...stacks.values()].every(count => count === 4), 'ten stacks of four');

// Test actual triangles at each opening, not merely collision or prop centres.
// Includes a metre of approach/landing, and the full shaft beneath roof hatches.
const meshes = drawing.children.filter(n => n.isMesh && n.geometry?.index);
const names = new Map();
for (const thing of things.values()) for (const part of thing.parts) {
  if (!names.has(part.kind)) names.set(part.kind, []);
  names.get(part.kind).push({...part, id: thing.id});
}
let probes = 0;
function clear(from, to, label) {
  const delta = to.clone().sub(from), ray = new THREE.Raycaster(from, delta.clone().normalize(), .001, delta.length());
  for (const hit of ray.intersectObjects(meshes, false)) {
    const part = names.get(hit.object.name.slice(8))?.find(p => hit.faceIndex * 3 >= p.start && hit.faceIndex * 3 < p.start + p.count);
    assert(!part, label + ' blocked by ' + part?.id);
  }
  probes++;
}
for (const way of town.ways) {
  const row = town.rooms.find(row => row.id === way.building), authored = row.ways.find(w => way.id === row.id + '/' + w.id);
  if (['roof', 'cellar'].includes(way.side)) {
    for (const dx of [-.6, 0, .6]) for (const dz of [-.6, 0, .6]) {
      const top = new THREE.Vector3(way.at.x + dx, way.at.y + .6, way.at.z + dz);
      const foot = new THREE.Vector3(top.x, way.side === 'roof' ? row.floor + .2 : row.floor - 2.5, top.z);
      clear(top, foot, way.id);
    }
  } else {
    const n = new THREE.Vector3(way.normal.x, 0, way.normal.z), tangent = new THREE.Vector3(n.z, 0, -n.x);
    for (const offset of [-.4, 0, .4]) for (const height of [.15, .5, .85]) {
      const point = new THREE.Vector3(way.at.x, row.floor + authored.bottom + (authored.top - authored.bottom) * height, way.at.z)
        .addScaledVector(tangent, authored.width * offset);
      clear(point.clone().addScaledVector(n, 1.1), point.clone().addScaledVector(n, -1.1), way.id);
    }
  }
}
assert.equal(JSON.stringify(town), original, 'dressing does not write town/race state');
// The existing loft road and balcony pass through the tyre-shop camera.
// They must be cut away as drawing only while this room is active.
const tyreRoom = town.rooms.find(r => r.id === 'ratchet/tyre-shop'), view = roomCamera(tyreRoom, tyreRoom.floor);
const eye = new THREE.Vector3(view.position.x, view.position.y, view.position.z);
const target = new THREE.Vector3(view.target.x, view.target.y, view.target.z);
const sight = new THREE.Raycaster(eye, target.clone().sub(eye).normalize(), .001, 1);
drawing.userData.updateRoom(tyreRoom.id, tyreRoom.floor);
assert.equal(sight.intersectObjects(meshes, false).length, 0, 'near loft walkway no longer fills the tyre-shop camera');
drawing.userData.updateRoom(null);
assert(sight.intersectObjects(meshes, false).length > 0, 'the same walkway drawing returns outside');
assert.equal(drawing.children.filter(n => n.isMesh).length, 12, 'reuse the existing twelve mesh batches');
// The drawn chain follows the rule's hours: the walking gap is open at dawn and by day, shut at dusk, in the dark
// and while the bell rings (townGateChainRequest in world-job.js and wall-town-people-rule.js).
{
  const gate = drawing.getObjectByName('Ratchet/gate-chain');
  const shut = phase => (drawing.userData.update(0, phase === 'dusk' || phase === 'dark', phase), gate.visible);
  assert.deepEqual(['dawn', 'day', 'dusk', 'dark'].map(shut), [false, false, true, true], 'the drawn gap is open at dawn and by day');
  drawing.userData.updateLamps(null, {remaining: 5});
  assert.equal(shut('dawn'), true, 'a ringing bell shuts the drawn gap at any hour');
  drawing.userData.updateLamps(null, null);
  assert.equal(shut('day'), false);
}
drawing.userData.dispose();
console.log(`Room dress: 15 furnished rooms, 8 rocket crates, 40 fireworks in ten stacks, ${probes} clear opening probes; no town writes or added batches.`);
