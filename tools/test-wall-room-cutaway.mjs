import assert from 'node:assert/strict';
import {createWallTown} from '../src/world/open/wall-town-ground.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';

const town = createWallTown({x: 1200, z: -700}, () => 25);
const before = JSON.stringify(town), drawing = buildWallTown(town);
const meshes = drawing.children.filter(node => node.geometry?.index && node.name.startsWith('Ratchet/'));
const full = meshes.map(mesh => ({mesh, indices: mesh.geometry.index.array.slice(), count: mesh.geometry.drawRange.count}));
const sets = drawing.userData.cutawaySets;
assert.equal(sets.size, 15);
const restored = () => {
  for (const {mesh, indices, count} of full) {
    assert.equal(mesh.geometry.drawRange.count, count, mesh.name + ' restored count');
    assert.deepEqual(mesh.geometry.index.array, indices, mesh.name + ' restored triangles');
  }
};
drawing.userData.updateRoom(null);
restored();
for (const [id, set] of sets) {
  for (const side of ['roof', 'north', 'south', 'east', 'west'])
    assert(set.parts.some(part => part.side === side), id + ' has ' + side);
  for (const feet of [set.row.floor, ...(set.row.loft ? [set.row.floor + set.row.loft] : [])]) {
    drawing.userData.updateRoom(id, feet);
    const visible = new Map(meshes.map(mesh => [mesh.name.slice(8), new Set(mesh.geometry.index.array.subarray(0, mesh.geometry.drawRange.count))]));
    for (const [owner, other] of sets) for (const part of other.parts) {
      const hidden = owner === id && (['roof', 'south'].includes(part.side) || part.side === 'ceiling' && part.height > feet + .6);
      assert.equal(visible.get(part.kind).has(part.start), !hidden, id + ': ' + owner + '/' + part.side);
    }
    // Every untagged triangle (street, furniture, quarry, other buildings) stays.
    for (const {mesh, indices} of full) {
      const omitted = new Set(set.parts.filter(p => p.kind === mesh.name.slice(8) &&
        (['roof', 'south'].includes(p.side) || p.side === 'ceiling' && p.height > feet + .6))
        .flatMap(p => Array.from({length: p.count}, (_, i) => p.start + i)));
      const expected = indices.filter(i => !omitted.has(i));
      assert.deepEqual(mesh.geometry.index.array.slice(0, mesh.geometry.drawRange.count), expected);
    }
    const versions = meshes.map(mesh => mesh.geometry.index.version);
    drawing.userData.updateRoom(id, feet);
    assert.deepEqual(meshes.map(mesh => mesh.geometry.index.version), versions, 'steady room does not upload indices');
  }
  drawing.userData.updateRoom(null);
  restored();
}
drawing.userData.updateRoom('forge-shed');
restored();
assert.equal(JSON.stringify(town), before, 'look never mutates solids, openings or any town state');
drawing.userData.dispose();
console.log('Room cutaway: 15 roofs and wall sets; only active roof/south/overhead hidden; outside fully restored; state unchanged.');
