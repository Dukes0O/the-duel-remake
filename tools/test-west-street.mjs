// WEST-STREET-STANDING: West Street's market (src/world/tin-town-street.js, drawn by tin-town-street-look.js). Every rule on the card
// is checked here against the game's own files: where each thing stands, what it keeps clear of, that it is solid and stops a car,
// that a car along West Street meets none of it, that it is drawn where it is solid, and that the walking outlines hold it.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {LAND} from '../src/world/scablands-names.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {SCABLANDS_SOLIDS, createSolidGrid, WHEEL_HEIGHT} from '../src/world/scablands-solids.js';
import {tinTownWestEnd, tinTownLayout, TIN_TOWN_ROADS, TIN_TOWN_CLEAR_ROAD, WEST_FENCE} from '../src/world/tin-town-shacks.js';
import {tinTownYards} from '../src/world/tin-town-yards.js';
import {TIN_TOWN_WALK} from '../src/world/tin-town-walk-outlines.js';
import {sweepObstacle} from '../src/collision.js';
import {WEST_STREET, westStreetStanding, westStreetSolids} from '../src/world/tin-town-street.js';
import {createWestStreet, drawnStreetGround} from '../src/world/tin-town-street-look.js';
import {townSpots, townWalks} from './fixtures/tin-town-spots.mjs';

const centre = LAND.at('tin-town'), town = (east, south) => LAND.at('tin-town', east, south);
const plan = westStreetStanding(), solids = westStreetSolids();
const mine = id => /^tin-town-west-street-/.test(id);
const segment = (x, z, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz, t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
};
// A solid's outline: points round its edge (a turned box's sides, a round post's rim), 0.2 m apart.
const outline = solid => {
  const out = [], c = Math.cos(solid.heading || 0), s = Math.sin(solid.heading || 0);
  if (solid.shape === 'ellipse') { for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; out.push([solid.x + Math.cos(a) * solid.halfX, solid.z + Math.sin(a) * solid.halfZ]); } return out; }
  const steps = (half) => Math.max(1, Math.ceil(half * 2 / .2));
  for (const [u0, v0, u1, v1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
    const n = steps(u0 === u1 ? solid.halfZ : solid.halfX);
    for (let k = 0; k < n; k++) {
      const t = k / n, u = (u0 + (u1 - u0) * t) * solid.halfX, v = (v0 + (v1 - v0) * t) * solid.halfZ;
      out.push([solid.x + c * u + s * v, solid.z - s * u + c * v]);
    }
  }
  return out;
};
// How far a point is from a solid as it stands (its x runs along (cos h, -sin h)).
const solidToPoint = (solid, x, z) => {
  const dx = x - solid.x, dz = z - solid.z, c = Math.cos(solid.heading || 0), s = Math.sin(solid.heading || 0);
  if (solid.shape === 'ellipse') return Math.max(0, Math.hypot(dx, dz) - Math.max(solid.halfX, solid.halfZ));
  return Math.hypot(Math.max(Math.abs(dx * c - dz * s) - solid.halfX, 0), Math.max(Math.abs(dx * s + dz * c) - solid.halfZ, 0));
};
const solidToSolid = (a, b) => Math.min(...outline(a).map(([x, z]) => solidToPoint(b, x, z)), ...outline(b).map(([x, z]) => solidToPoint(a, x, z)));
const rectToPoint = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
const off = (x, z) => `${(x - centre.x).toFixed(1)}, ${(z - centre.z).toFixed(1)}`;

test('the market stands on West Street\'s north side, where the card puts it, and is all in the land\'s solids', () => {
  assert.equal(plan.posts.length, 5); assert.equal(plan.lines.length, 4); assert.equal(plan.stalls.length, 3); assert.equal(plan.barrels.length, 3);
  WEST_STREET.posts.forEach((east, index) => { const at = town(east, WEST_STREET.kerb); assert.deepEqual([plan.posts[index].x, plan.posts[index].z], [at.x, at.z]); });
  for (const solid of solids) {
    // North of the street (negative south) and between the West Row and the old block.
    for (const [x, z] of outline(solid)) assert.ok(z - centre.z < -10 && x - centre.x > -60 && x - centre.x < -30, `${solid.id} stands north of West Street, east of the West Row (${off(x, z)})`);
    const row = SCABLANDS_SOLIDS.find(other => other.id === solid.id);
    assert.ok(row && row.placeId === 'tin-town' && row.x === solid.x && row.z === solid.z && row.shape === solid.shape, `${solid.id} is in the land's solids`);
    assert.ok(row.height > WHEEL_HEIGHT, `${solid.id} stands above a wheel (${row.height} m), so it is solid and not driven over`);
  }
  assert.equal(SCABLANDS_SOLIDS.filter(row => mine(row.id)).length, solids.length, 'and nothing else of West Street is');
});

test('it keeps clear of every job line, every named spot, every walk, the West Yard\'s way, every block and every other solid', async () => {
  // The land's solids are checked as solids below, not as named spots.
  const spots = (await townSpots()).filter(spot => !/SCABLANDS_SOLIDS/.test(spot.from)), walks = townWalks();
  assert.ok(spots.length > 200, `the named places are read from the game's files (${spots.length})`);
  const lines = TIN_TOWN_ROADS.map(([[ax, az], [bx, bz]]) => [{x: ax, z: az}, {x: bx, z: bz}]);
  const way = WEST_FENCE.way.map(p => town(p.east, p.south));
  const blocks = [...tinTownLayout().clusters, ...tinTownWestEnd().clusters];
  const others = SCABLANDS_SOLIDS.filter(row => !mine(row.id) && Math.hypot(row.x - centre.x, row.z - centre.z) < 140);
  const yards = tinTownYards().paths;
  for (const solid of solids) {
    const edge = outline(solid);
    for (const [x, z] of edge) {
      const label = `${solid.id} at ${off(x, z)}`;
      assert.ok(Math.hypot(x - centre.x, z - centre.z) < 86, `${label}: inside the fence`);
      for (const [a, b] of lines) assert.ok(segment(x, z, a, b) >= TIN_TOWN_CLEAR_ROAD, `${label}: ${TIN_TOWN_CLEAR_ROAD} m from a job line (${segment(x, z, a, b).toFixed(2)} m)`);
      for (const spot of spots) assert.ok(Math.hypot(spot.x - x, spot.z - z) >= 4, `${label}: 4 m from ${spot.from} at ${off(spot.x, spot.z)}`);
      for (const [a, b] of walks) assert.ok(segment(x, z, a, b) >= 2.5, `${label}: 2.5 m from a townsperson's walk`);
      assert.ok(segment(x, z, way[0], way[1]) >= WEST_FENCE.wayClear, `${label}: ${WEST_FENCE.wayClear} m from the West Yard's way`);
      for (const block of blocks) assert.ok(rectToPoint(block.rect, x, z) >= 4, `${label}: 4 m from ${block.name ?? `block ${block.index + 1}`}`);
      for (const path of yards) for (let k = 1; k < path.points.length; k++) {
        const d = segment(x, z, path.points[k - 1], path.points[k]) - path.width / 2;
        assert.ok(d >= 1, `${label}: 1 m from the yards' ${path.kind} path (${d.toFixed(2)} m)`);
      }
    }
    for (const other of others) assert.ok(solidToSolid(solid, other) >= 1.4, `${solid.id}: 1.4 m from ${other.id}`);
    for (const other of solids) if (other !== solid) assert.ok(solidToSolid(solid, other) >= 1.4, `${solid.id}: 1.4 m from ${other.id} (${solidToSolid(solid, other).toFixed(2)} m)`);
    const heights = edge.map(([x, z]) => ground(x, z));
    assert.ok(Math.max(...heights) - Math.min(...heights) < .3, `${solid.id} stands on level ground`);
  }
});

test('a car along West Street meets none of it, and a car driven at any of it from open ground is stopped by it', () => {
  const grid = createSolidGrid(SCABLANDS_SOLIDS), west = Math.atan2(-1, 0);
  // From the west gap to the old block, anywhere across the street's 20 m.
  for (const across of [-9, -5, 0, 5, 9]) {
    const start = town(-84, across), finish = town(-31, across);
    const hits = grid.near(start.x, start.z, finish.x, finish.z, 6).filter(row => mine(row.id) && sweepObstacle(start, finish, row, west));
    assert.deepEqual(hits.map(row => row.id), [], `a car ${across} m off West Street's line drives its length`);
  }
  // At each thing from open ground, from whichever side it stands open to: the first solid the car meets is that thing.
  for (const solid of solids) {
    const met = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dz]) => {
      const start = {x: solid.x + dx * 9, z: solid.z + dz * 9}, finish = {x: solid.x, z: solid.z}, heading = Math.atan2(-dx, -dz);
      const hits = grid.near(start.x, start.z, finish.x, finish.z, 6).map(row => ({row, hit: sweepObstacle(start, finish, row, heading)})).filter(row => row.hit)
        .sort((a, b) => a.hit.t - b.hit.t);
      return hits[0]?.row.id;
    });
    assert.ok(met.includes(solid.id), `a car driven at ${solid.id} is stopped by it (from each side it met ${met.join(', ')})`);
  }
});

test('it is drawn where it is solid, in a few meshes, and what hangs on the lines is above a person and walked under', () => {
  const group = createWestStreet();
  group.updateMatrixWorld(true);
  assert.equal(group.name, 'Tin Town West Street');
  assert.ok(group.children.length <= 3 && group.userData.triangles < 12000, `three meshes at most and a small cost (${group.children.length}, ${group.userData.triangles})`);
  const v = new THREE.Vector3();
  let lowestCloth = Infinity, outside = 0, example = '';
  for (const mesh of group.children) {
    const p = mesh.geometry.attributes.position, washing = mesh.userData.walkThrough === 'washing cloth';
    assert.equal(washing, /washing/.test(mesh.name), `${mesh.name}: only the washing is walked through`);
    for (let index = 0; index < p.count; index++) {
      v.fromBufferAttribute(p, index);
      if (washing) { lowestCloth = Math.min(lowestCloth, v.y - drawnStreetGround(v.x, v.z)); continue; }
      // Everything else stands inside one of the market's solids (a few centimetres of give), and no higher than it.
      const inside = solids.some(solid => solidToPoint(solid, v.x, v.z) < .06 && v.y - solid.base <= solid.height + .06);
      if (!inside) { outside++; example ||= `${mesh.name} at ${off(v.x, v.z)}, ${v.y.toFixed(2)} m`; }
    }
  }
  assert.equal(outside, 0, `every part stands inside its solid (${outside} points outside, e.g. ${example})`);
  assert.ok(lowestCloth >= WEST_STREET.line.lowest, `nothing on the lines hangs below ${WEST_STREET.line.lowest} m (${lowestCloth.toFixed(2)} m)`);
  group.userData.dispose();
});

test('the walking outlines hold every thing of the market', () => {
  for (const solid of solids) {
    const covered = TIN_TOWN_WALK.some(([state, x0, , z0, x1, , z1]) => state === 'town' &&
      solid.x >= x0 / 4 - .3 && solid.x <= x1 / 4 + .3 && solid.z >= z0 / 4 - .3 && solid.z <= z1 / 4 + .3);
    assert.ok(covered, `${solid.id} at ${off(solid.x, solid.z)} is in Tin Town's walking outlines`);
  }
});
