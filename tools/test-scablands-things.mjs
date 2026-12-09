import test from 'node:test';
import assert from 'node:assert/strict';
import {LAND, createLand, movedTable} from '../src/world/scablands-names.js';
import {SCABLANDS_PLACES} from '../src/world/scablands.js';
import {ROAD_NET, ROAD_HALF_WIDTH, distanceToNet} from '../src/world/scablands-road.js';
import {smallThingsInCell, SMALL_DENSITY, THINGS_CELL, nearRoadForLitter, tracksForWay, pylonCandidates, telegraphCandidates, fenceCandidates, deadTreeCandidates, scarpBoulderCandidates, loneBoulderInCell, BOULDER_CELL, thingFootprintClear, forkSigns, jobDrivingLegs, thingIndexStatus} from '../src/world/scablands-things.js';
import {HOT_DELIVERY_WAYS, routeFor, nearestOnLine} from '../src/world/scablands-ways.js';
import {RIVER_LAND, riverDepthAt, stepsWayFor} from '../src/world/scablands-regions.js';
import {createRiverDraw} from '../src/world/scablands-draw.js';
import {GAS_RUN_PATHS} from '../src/world/jobs/gas-run.js';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS} from './fixtures/everburn-parts.mjs';
import {FIRST_NIGHT_PLACES, firstNightPlaces, CHAPTER_CLEAR_PLACES, CHAPTER_CLEAR_STARTS} from '../src/story/chapter-places.js';
import {SCARPS, scarpsFor} from '../src/world/scablands-scarps.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {clearedFixedThings, clearedLoneBoulder, thingSolids, thingSolidGrid, realismThingsData, thingLandmarkLines} from '../src/world/scablands-things.js';
import {createFixedThingsView, createSmallThingsView, createThingsLinesView, createRealismThingsView, createForkSignsView} from '../src/world/scablands-things-view.js';
import * as THREE from 'three';
import {createJobSolidGrid, SOLID_GRID} from '../src/world/scablands-solids.js';
import {createNearGround, nearGroundHeightAt} from '../src/world/near-ground.js';
import {preparedScarps} from '../src/world/scablands-scarps.js';
import {HILLS} from '../src/world/scablands-height.js';

test('dead tree candidates repeat and grow on the bank tops', () => {
  const trees = deadTreeCandidates(1989);
  assert.deepEqual(trees, deadTreeCandidates(1989));
  assert.ok(trees.length >= 80 && trees.length <= 160, `${trees.length} trees`);
  assert.ok(trees.some(tree => tree.kind === 'snag'));
  const ways = HOT_DELIVERY_WAYS.map(way => routeFor(way.legs, {start: LAND.yard, destination: LAND.at('tin-town')}));
  for (const tree of trees) {
    const river = RIVER_LAND.nearest(tree.x, tree.z);
    assert.ok(river && river.distance >= 84 && river.distance <= 108);
    assert.ok(RIVER_LAND.crossings.every(p => Math.hypot(tree.x - p.x, tree.z - p.z) >= 120));
    assert.ok(distanceToNet(tree.x, tree.z) >= 60);
    assert.ok(ways.every(points => nearestOnLine(points, tree.x, tree.z).distance >= 60));
    assert.ok(SCABLANDS_PLACES.every(p => Math.hypot(tree.x - p.x, tree.z - p.z) >= p.flatRadius + 150));
    const heights = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([x, z]) => scablandsSurfaceHeightAt(tree.x + x, tree.z + z));
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 1);
    assert.ok(tree.kind === 'snag' ? tree.height >= 4 && tree.height <= 7 : tree.height >= 8 && tree.height <= 14);
  }
});

test('the height used for things follows the drawn hills and mesa faces', () => {
  const ground = createNearGround({material: new THREE.MeshBasicMaterial({side: THREE.DoubleSide}), heightAt: scablandsSurfaceHeightAt});
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  for (const kind of ['breaks', 'mesa']) {
    const hill = HILLS.find(item => item.kind === kind);
    ground.follow(hill.x, hill.z);
    ground.mesh.updateMatrixWorld(true);
    let checked = 0;
    for (let dx = -hill.radius; dx <= hill.radius; dx += 23) for (let dz = -hill.radius; dz <= hill.radius; dz += 29) {
      if (Math.hypot(dx, dz) > hill.radius) continue;
      const x = hill.x + dx, z = hill.z + dz;
      ray.set(new THREE.Vector3(x, 1000, z), down);
      const hits = ray.intersectObject(ground.mesh, true);
      assert.ok(hits.length, `${kind} ground covers the point`);
      assert.ok(Math.abs(nearGroundHeightAt(x, z, scablandsSurfaceHeightAt) - hits[0].point.y) < .001, `${kind} placement follows the mesh`);
      checked++;
    }
    assert.ok(checked > 100, `${kind} has enough samples`);
  }
  ground.dispose();
});

test('the river height for things follows the drawn bed and bank triangles', () => {
  const plainAt = (x, z) => scablandsSurfaceHeightAt(x, z) + riverDepthAt(x, z);
  const gorge = createRiverDraw({plainAt, material: new THREE.MeshBasicMaterial({side: THREE.DoubleSide})});
  const point = RIVER_LAND.line.points[Math.floor(RIVER_LAND.line.points.length / 2)];
  const unbuiltHeight = gorge.heightAtDrawn(point.x, point.z);
  assert.notEqual(unbuiltHeight, null);
  assert.equal(gorge.pieces.filter(piece => piece.mesh).length, 0, 'a height query does not build distant river pieces');
  gorge.update(point.x, point.z, {all: true});
  gorge.group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  let checked = 0;
  for (let dx = -75; dx <= 75; dx += 15) for (let dz = -75; dz <= 75; dz += 15) {
    const x = point.x + dx, z = point.z + dz;
    ray.set(new THREE.Vector3(x, 10000, z), down);
    const hits = ray.intersectObject(gorge.group, true);
    if (!hits.length) continue;
    assert.ok(Math.abs(gorge.heightAtDrawn(x, z) - hits[0].point.y) < .001);
    checked++;
  }
  assert.ok(checked > 40);
  gorge.dispose();
});

test('the height used for things follows the drawn scarp triangles', () => {
  const face = preparedScarps(SCARPS)[0];
  const ground = createNearGround({material: new THREE.MeshBasicMaterial({side: THREE.DoubleSide}), heightAt: scablandsSurfaceHeightAt});
  const middle = {x: face.a.x + face.tx * face.length / 2, z: face.a.z + face.tz * face.length / 2};
  ground.follow(middle.x, middle.z);
  ground.mesh.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  for (let along = -30; along <= 30; along += 10) for (let across = 2; across < face.width; across += 3) {
    const x = middle.x + face.tx * along - face.tz * across;
    const z = middle.z + face.tz * along + face.tx * across;
    ray.set(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0));
    const hits = ray.intersectObject(ground.mesh, true);
    assert.ok(hits.length, 'the drawn ground covers the point');
    assert.ok(Math.abs(nearGroundHeightAt(x, z, scablandsSurfaceHeightAt) - hits[0].point.y) < .001);
    assert.ok(Math.abs(ground.heightAtDrawn(x, z) - hits[0].point.y) < .001);
  }
  ground.dispose();
});

test('a course with the trial off builds no placement indexes', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  assert.deepEqual(thingIndexStatus(), {road: false, routes: false});
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: false});
  assert.equal(course.realismThings, undefined);
  assert.deepEqual(thingIndexStatus(), {road: false, routes: false});
});

test('cars meet trunks and clear them two metres to the side at three headings', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {_staticContacts} = await import('../src/sim-contacts.js');
  const {createSolidGrid} = await import('../src/world/scablands-solids.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  for (const kind of ['dead-tree', 'snag']) {
    const trunk = course.solidGrid.solids.find(solid => solid.kind === kind);
    assert.ok(trunk);
    course.solidGrid = createSolidGrid([trunk]);
    for (const heading of [0, Math.PI / 4, Math.PI / 2]) for (const offset of [0, 2]) {
      const c = Math.cos(heading), sn = Math.sin(heading);
      course.worldAt = s => ({x: trunk.x + c * offset + sn * s, z: trunk.z - sn * offset + c * s});
      course.at = () => ({heading});
      const car = {prevS: -5, s: 5, prevLateral: 0, lateral: 0, speedMph: 10};
      const duel = {course, state: {opponents: []}, car: {}, _obstacles: () => [], _vehicleSpec: () => ({}),
        roadsideKnockAwayEnabled: () => false, destructionEnabled: () => false,
        _roadPosition: p => ({s: sn * (p.x - trunk.x) + c * (p.z - trunk.z), lateral: 0}), _surface: () => ({mainRoad: false}), emit() {}};
      _staticContacts.call(duel, car, false);
      if (offset === 0) {
        assert.ok(car.speedMph < 10, `${kind} slows the car`);
        assert.ok(car.s < 0, `${kind} stops the car before the trunk`);
      }
      else assert.equal(car.speedMph, 10, `${kind} leaves the passing car alone`);
    }
    course.solidGrid = thingSolidGrid(course.realismThings.fixed, course.realismThings.loneBoulders);
  }
});

// QA-ROUND-SOLID-HEADING. Whether a car's body touches a solid is decided here from the body itself: the car is a rectangle
// 2.04 m by 4.70 m that slides along its path, and the answer is found by small steps along that path, not by the sweep under test.
const CAR_BODY = {halfWidth: 1.02, halfLength: 2.35};
function bodyTouchesRound(post, radius, from, to, carHeading) {
  const right = [Math.cos(carHeading), -Math.sin(carHeading)], forward = [Math.sin(carHeading), Math.cos(carHeading)];
  for (let step = 0; step <= 4000; step++) {
    const t = step / 4000, x = post.x - (from.x + (to.x - from.x) * t), z = post.z - (from.z + (to.z - from.z) * t);
    const across = Math.max(0, Math.abs(x * right[0] + z * right[1]) - CAR_BODY.halfWidth);
    const along = Math.max(0, Math.abs(x * forward[0] + z * forward[1]) - CAR_BODY.halfLength);
    if (Math.hypot(across, along) < radius) return true;
  }
  return false;
}

test('a car passing a round post is touched or not by its body alone, whatever the post\'s heading (QA-ROUND-SOLID-HEADING)', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {_staticContacts} = await import('../src/sim-contacts.js');
  const {createSolidGrid} = await import('../src/world/scablands-solids.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  const trunk = course.solidGrid.solids.find(solid => solid.kind === 'dead-tree');
  const radius = trunk.halfX;
  const seen = new Map();
  for (const road of [0, Math.PI / 4]) for (const turn of [0, Math.PI / 4]) for (const offset of [1.5, 2, 3]) {
    const c = Math.cos(road), sn = Math.sin(road);
    const at = s => ({x: trunk.x + c * offset + sn * s, z: trunk.z - sn * offset + c * s});
    const touched = bodyTouchesRound(trunk, radius, at(-5), at(5), road + turn);
    for (const postHeading of [0, Math.PI / 4, Math.PI / 2]) {
      course.solidGrid = createSolidGrid([{...trunk, heading: postHeading, collision: {...trunk.collision, heading: postHeading}}]);
      course.worldAt = at;
      course.at = () => ({heading: road});
      const car = {prevS: -5, s: 5, prevLateral: 0, lateral: 0, speedMph: 10, slipAngle: turn};
      const duel = {course, state: {opponents: []}, car: {}, _obstacles: () => [], _vehicleSpec: () => ({}),
        roadsideKnockAwayEnabled: () => false, destructionEnabled: () => false,
        _roadPosition: p => ({s: sn * (p.x - trunk.x) + c * (p.z - trunk.z), lateral: 0}), _surface: () => ({mainRoad: false}), emit() {}};
      _staticContacts.call(duel, car, false);
      const name = `road ${Math.round(road * 180 / Math.PI)}, car turned ${Math.round(turn * 180 / Math.PI)}, ${offset} m, post at ${Math.round(postHeading * 180 / Math.PI)}`;
      const key = `${road}:${turn}:${offset}`;
      if (!seen.has(key)) seen.set(key, car.speedMph);
      assert.equal(car.speedMph < 10, seen.get(key) < 10, `${name}: the post's heading changes nothing`);
      if (touched) assert.ok(car.speedMph < 10, `${name}: the body meets the post and the car is slowed`);
      else assert.equal(car.speedMph, 10, `${name}: the body is clear and the car keeps its speed`);
    }
  }
  // The geometry itself: along its path the body clears at 1.5 m, and turned 45 degrees it reaches 2.38 m to the side.
  assert.equal(bodyTouchesRound(trunk, radius, {x: trunk.x + 1.5, z: trunk.z - 5}, {x: trunk.x + 1.5, z: trunk.z + 5}, 0), false);
  assert.equal(bodyTouchesRound(trunk, radius, {x: trunk.x + 2, z: trunk.z - 5}, {x: trunk.x + 2, z: trunk.z + 5}, Math.PI / 4), true);
  assert.equal(bodyTouchesRound(trunk, radius, {x: trunk.x + 3, z: trunk.z - 5}, {x: trunk.x + 3, z: trunk.z + 5}, Math.PI / 4), false);
});

test('the sweep meets a long oval where the car\'s body meets it, at any heading of either (QA-ROUND-SOLID-HEADING)', async () => {
  const {sweepObstacle} = await import('../src/collision.js');
  // The body is sampled round its edge and the oval round its own; two convex shapes touch when an edge point of one lies in the other.
  const inOval = (o, x, z, grow) => {
    const dx = x - o.x, dz = z - o.z, c = Math.cos(o.heading), s = Math.sin(o.heading);
    return ((dx * c - dz * s) / (o.halfX + grow)) ** 2 + ((dx * s + dz * c) / (o.halfZ + grow)) ** 2 <= 1;
  };
  const touches = (o, from, to, heading, grow) => {
    const r = [Math.cos(heading), -Math.sin(heading)], f = [Math.sin(heading), Math.cos(heading)];
    for (let step = 0; step <= 600; step++) {
      const t = step / 600, cx = from.x + (to.x - from.x) * t, cz = from.z + (to.z - from.z) * t;
      for (let k = 0; k < 160; k++) {
        const u = k / 40, side = Math.floor(u), w = (u - side) * 2 - 1;
        const [a, b] = [[w, -1], [1, w], [-w, 1], [-1, -w]][side];
        const x = cx + r[0] * a * CAR_BODY.halfWidth + f[0] * b * CAR_BODY.halfLength;
        const z = cz + r[1] * a * CAR_BODY.halfWidth + f[1] * b * CAR_BODY.halfLength;
        if (inOval(o, x, z, grow)) return true;
      }
      for (let k = 0; k < 180; k++) {
        const angle = k / 180 * Math.PI * 2, lx = Math.cos(angle) * (o.halfX + grow), lz = Math.sin(angle) * (o.halfZ + grow);
        const c = Math.cos(o.heading), s = Math.sin(o.heading);
        const x = o.x + lx * c + lz * s - cx, z = o.z - lx * s + lz * c - cz;
        if (Math.abs(x * r[0] + z * r[1]) <= CAR_BODY.halfWidth && Math.abs(x * f[0] + z * f[1]) <= CAR_BODY.halfLength) return true;
      }
    }
    return false;
  };
  let checked = 0;
  for (const heading of [0, .5, Math.PI / 4, 1.2, Math.PI / 2]) for (const carHeading of [0, .7, Math.PI / 4]) {
    for (const travel of [0, Math.PI / 3]) for (const offset of [1.4, 2.2, 3, 3.8]) {
      const oval = {x: 0, z: 0, halfX: 2, halfZ: .6, heading, shape: 'ellipse'};
      const c = Math.cos(travel), s = Math.sin(travel);
      const from = {x: c * offset - s * 8, z: -s * offset - c * 8}, to = {x: c * offset + s * 8, z: -s * offset + c * 8};
      const hit = !!sweepObstacle(from, to, oval, carHeading);
      const inner = touches(oval, from, to, carHeading, -.03), outer = touches(oval, from, to, carHeading, .03);
      if (inner !== outer) continue;
      checked++;
      assert.equal(hit, inner, `oval at ${heading}, car at ${carHeading}, travel ${travel}, ${offset} m`);
      const round = {x: 0, z: 0, halfX: .45, halfZ: .45, heading, shape: 'ellipse'};
      const roundHit = sweepObstacle(from, to, round, carHeading), unturned = sweepObstacle(from, to, {...round, heading: 0}, carHeading);
      assert.equal(!!roundHit, !!unturned, 'a round post gives the same answer at every heading');
      if (roundHit) assert.ok(Math.abs(roundHit.t - unturned.t) < 1e-9, 'and meets the car at the same moment');
    }
  }
  assert.ok(checked > 100, `${checked} cases far enough from the edge to judge`);
});

test('a sight line is a point to an oval, and a car caught inside a long rock leaves by the short way (QA-ROUND-SOLID-HEADING)', async () => {
  const {sweepObstacle} = await import('../src/collision.js');
  const sight = {halfWidth: 0, halfLength: 0, height: 0};
  const post = {x: 0, z: 0, halfX: .45, halfZ: .45, heading: 0, shape: 'ellipse', y: 0, height: 6};
  assert.equal(sweepObstacle({x: -3, y: 1.6, z: .55}, {x: 3, y: 1.1, z: .6}, post, 0, sight), null, 'a line 10 cm clear of a post is clear');
  const through = sweepObstacle({x: -3, y: 1.6, z: 0}, {x: 3, y: 1.1, z: 0}, post, 0, sight);
  assert.ok(through && Math.abs(through.t - 2.55 / 6) < 1e-9 && Math.abs(through.nx + 1) < 1e-9, 'a line through the post meets its near face');
  const mountain = {x: 0, z: 0, halfX: 40, halfZ: 20, heading: .3, shape: 'ellipse'};
  assert.equal(sweepObstacle({x: 35, z: 25}, {x: 45, z: 30}, mountain, 0, sight), null, 'a line outside the oval but inside its square is clear');
  for (const heading of [0, Math.PI / 2]) {
    const rock = {x: 0, z: 0, halfX: 6.7, halfZ: 2.1, heading: 0, shape: 'ellipse'};
    const held = sweepObstacle({x: 0, z: 0}, {x: 0, z: 0}, rock, heading);
    assert.ok(held.inside && Math.abs(held.nx) < 1e-9, `a car turned ${heading} at the rock's middle is pushed out across it, not along it`);
    const reach = heading ? CAR_BODY.halfWidth : CAR_BODY.halfLength;
    assert.ok(Math.abs(held.penetration - (rock.halfZ + reach)) < 1e-9, 'by just enough to clear its side');
  }
});

test('a person is round: walking into a post a little off centre meets it from its centre, so the walk slides round it (QA-ROUND-SOLID-HEADING)', async () => {
  const {sweepObstacle} = await import('../src/collision.js');
  const person = {halfWidth: .34, halfLength: .34, height: 1.7};
  const reach = .37 + .34, offset = .2, gap = Math.sqrt(reach * reach - offset * offset);
  for (const heading of [0, Math.PI / 4, Math.PI / 2]) {
    const post = {x: 0, z: 0, halfX: .37, halfZ: .37, heading, shape: 'ellipse'};
    const hit = sweepObstacle({x: -3, z: offset}, {x: 3, z: offset}, post, 0, person);
    assert.ok(hit && Math.abs(hit.t - (3 - gap) / 6) < 1e-9, `post at ${heading}: met where the two round bodies touch`);
    assert.ok(Math.abs(hit.nx + gap / reach) < 1e-9 && Math.abs(hit.nz - offset / reach) < 1e-9, 'the contact faces out from the post\'s centre');
  }
});

test('fixed trees pass footprint clearance and leave room at job starts', () => {
  const candidates = deadTreeCandidates(1989);
  const fixed = clearedFixedThings(1989, []);
  assert.deepEqual(fixed.trees, candidates.filter(tree => thingFootprintClear(tree.x, tree.z, 1.2, [])));
  assert.ok(fixed.trees.length > 0);
  const start = fixed.trees[0];
  const withStart = clearedFixedThings(1989, [start]);
  assert.ok(!withStart.trees.some(tree => Math.hypot(tree.x - start.x, tree.z - start.z) < 7.2));
});

test('cleared trees have solid trunks at their full height', () => {
  const fixed = clearedFixedThings(1989, []);
  const grid = thingSolidGrid(fixed);
  for (const tree of fixed.trees) {
    const trunk = grid.solids.find(solid => solid.id === tree.id);
    assert.ok(trunk, `${tree.id} has a trunk`);
    assert.equal(trunk.shape, 'ellipse');
    assert.equal(trunk.halfX, tree.kind === 'snag' ? .35 : .45);
    assert.equal(trunk.halfZ, trunk.halfX);
    assert.equal(trunk.height, tree.height);
    assert.equal(trunk.heading, tree.heading);
    assert.equal(trunk.y, scablandsSurfaceHeightAt(tree.x, tree.z));
    assert.ok(grid.near(tree.x, tree.z, tree.x, tree.z, 0).includes(trunk));
  }
});

test('trees and their trunks share distinct seeded headings', () => {
  const fixed = clearedFixedThings(1989, []);
  const first = fixed.trees[0];
  const second = fixed.trees.find(tree => tree.heading !== first.heading);
  assert.ok(second);
  const solids = thingSolids(fixed, []);
  const view = createFixedThingsView(fixed, []);
  const rotations = [];
  for (const tree of [first, second]) {
    const trunk = solids.find(solid => solid.id === tree.id);
    assert.equal(trunk.heading, tree.heading);
    assert.equal(trunk.collision.heading, tree.heading);
    view.update(tree.x, tree.z);
    const mesh = view.group.getObjectByName(`Scablands ${tree.kind}`);
    let rotation;
    for (let index = 0; index < mesh.count; index++) {
      const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), quaternion = new THREE.Quaternion();
      mesh.getMatrixAt(index, matrix);
      matrix.decompose(position, quaternion, new THREE.Vector3());
      if (Math.hypot(position.x - tree.x, position.z - tree.z) < .001) rotation = quaternion;
    }
    assert.ok(rotation, `${tree.id} is drawn`);
    const expected = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tree.heading);
    assert.ok(rotation.angleTo(expected) < .001);
    rotations.push(rotation);
  }
  assert.ok(rotations[0].angleTo(rotations[1]) > .001);
  view.dispose();
});

test('all trees stand on the drawn ground and cast shadows', () => {
  const fixed = clearedFixedThings(1989, []);
  const groundAt = (x, z) => scablandsSurfaceHeightAt(x, z) + 3;
  const view = createFixedThingsView(fixed, [], null, groundAt);
  for (const tree of fixed.trees) {
    const {kind} = tree;
    const mesh = view.group.getObjectByName(`Scablands ${kind}`);
    assert.ok(tree && mesh && mesh.castShadow);
    view.update(tree.x, tree.z);
    let found = false;
    for (let index = 0; index < mesh.count; index++) {
      const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3();
      mesh.getMatrixAt(index, matrix);
      matrix.decompose(position, new THREE.Quaternion(), scale);
      if (Math.hypot(position.x - tree.x, position.z - tree.z) > .001) continue;
      assert.ok(Math.abs(position.y - scale.y / 2 - groundAt(tree.x, tree.z)) < .05);
      assert.ok(Math.abs(scale.x - tree.height) < .001 && Math.abs(scale.z - tree.height) < .001);
      found = true;
    }
    assert.ok(found, `${kind} is drawn at its tree`);
  }
  view.dispose();
});

test('a job queries its supplied land grid as well as its temporary braziers', () => {
  const fixed = clearedFixedThings(1989, []);
  const things = thingSolidGrid(fixed);
  const pole = things.solids.find(solid => solid.kind === 'telegraph');
  const job = createJobSolidGrid(things);
  job.setBraziers([{x: pole.x + 10, z: pole.z}]);
  const nearby = job.near(pole.x, pole.z, pole.x, pole.z, 12);
  assert.ok(nearby.includes(pole));
  assert.ok(nearby.some(solid => solid.id === 'brazier-1'));
  const defaultJob = createJobSolidGrid();
  assert.deepEqual(defaultJob.near(pole.x, pole.z, pole.x, pole.z, 6),
    [...SOLID_GRID.near(pole.x, pole.z, pole.x, pole.z, 6)]);
});

test('every collision footprint belongs to one batch, and is drawn at its own place and size when the player is near', () => {
  const fixed = clearedFixedThings(1989, []);
  const rock = clearedLoneBoulder(1989, 0, 0, []);
  const solids = thingSolids(fixed, [rock]);
  const view = createFixedThingsView(fixed, [rock]);
  const drawn = view.group.children.flatMap(mesh => mesh.userData.solidIds);
  assert.deepEqual([...drawn].sort(), solids.map(part => part.id).sort());
  // Standing things are drawn by distance (Claude's drawing): nothing before the first update, and after it each thing
  // well inside its range stands exactly on its footprint.
  assert.ok(view.group.children.every(mesh => mesh.count === 0));
  const centre = solids.find(part => part.kind === 'telegraph');
  view.update(centre.x, centre.z);
  const checked = [];
  for (const mesh of view.group.children) {
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
    const mine = new Set(mesh.userData.solidIds);
    assert.ok(mesh.count <= mine.size);
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix);
      matrix.decompose(position, rotation, scale);
      const solid = solids.find(part => mine.has(part.id) && Math.hypot(part.x - position.x, part.z - position.z) < .001);
      assert.ok(solid, `${mesh.name} draws a thing where a footprint is`);
      if (Math.hypot(solid.x - centre.x, solid.z - centre.z) > 300) continue;
      assert.ok(position.distanceTo(new THREE.Vector3(...solid.center)) < .001);
      const tree = solid.kind === 'dead-tree' || solid.kind === 'snag';
      const size = tree ? [solid.height, solid.height, solid.height] : solid.size;
      assert.ok(scale.distanceTo(new THREE.Vector3(...size)) < .001);
      const expected = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), tree ? fixed.trees.find(item => item.id === solid.id).heading : solid.heading);
      assert.ok(rotation.angleTo(expected) < .001);
      checked.push(solid.id);
    }
  }
  assert.ok(checked.length > 3, 'things near the player were checked');
  const near = solids.filter(part => Math.hypot(part.x - centre.x, part.z - centre.z) <= 300).map(part => part.id);
  assert.deepEqual(checked.sort(), near.sort(), 'every footprint within 300 m is drawn once');
  view.dispose();
  assert.equal(view.group.children.length, 0);
});

test('standing things and their lines follow the drawn ground', () => {
  const fixed = clearedFixedThings(1989, []);
  const solids = thingSolids(fixed, []);
  const groundAt = (x, z) => scablandsSurfaceHeightAt(x, z) + 3;
  const view = createFixedThingsView(fixed, [], null, groundAt);
  const centre = solids.find(part => part.kind === 'telegraph');
  view.update(centre.x, centre.z);
  let checked = 0;
  for (const mesh of view.group.children) {
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3();
    const ids = new Set(mesh.userData.solidIds);
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix); position.setFromMatrixPosition(matrix);
      const solid = solids.find(part => ids.has(part.id) && Math.hypot(part.x - position.x, part.z - position.z) < .001);
      if (!solid || Math.hypot(solid.x - centre.x, solid.z - centre.z) > 300) continue;
      assert.ok(Math.abs(position.y - solid.center[1] - 3) < .001, mesh.name);
      checked++;
    }
  }
  assert.ok(checked > 3);
  const normalLines = createThingsLinesView(fixed);
  const raisedLines = createThingsLinesView(fixed, (x, z) => scablandsSurfaceHeightAt(x, z) + 3);
  const originalTower = normalLines.group.getObjectByName('Scablands pylons');
  const raisedTower = raisedLines.group.getObjectByName('Scablands pylons');
  const before = new THREE.Matrix4(), after = new THREE.Matrix4();
  originalTower.getMatrixAt(0, before); raisedTower.getMatrixAt(0, after);
  assert.ok(Math.abs(after.elements[13] - before.elements[13] - 3) < .001);
  view.dispose(); normalLines.dispose(); raisedLines.dispose();
});

test('small things use one batch per kind and follow the player; only the kinds that stand up cast a shadow', () => {
  assert.throws(() => createSmallThingsView({seed: 1989}), TypeError);
  const view = createSmallThingsView({seed: 1989, jobStarts: []});
  const p = LAND.between('yard', 'tin-town', .4);
  view.update(p.x, p.z);
  assert.equal(view.group.children.length, 8);
  assert.ok(view.group.children.some(mesh => mesh.count > 0));
  assert.ok(view.group.children.every(mesh => mesh.isInstancedMesh));
  assert.deepEqual(view.group.children.filter(mesh => mesh.castShadow).map(mesh => mesh.name).sort(),
    ['Scablands brush', 'Scablands scrub', 'Scablands stump']);
  const first = view.group.children.map(mesh => Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16)));
  view.update(p.x, p.z);
  assert.deepEqual(view.group.children.map(mesh => Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16))), first);
  view.update(p.x + 200, p.z);
  assert.notDeepEqual(view.group.children.map(mesh => Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16))), first);
  view.dispose();
  assert.equal(view.group.children.length, 0);
});

test('drawn instance anchors identify their ground contact', () => {
  const groundAt = () => 17;
  const small = createSmallThingsView({seed: 1989, jobStarts: [], drawnHeightAt: groundAt});
  const p = LAND.between('yard', 'tin-town', .4);
  small.update(p.x, p.z);
  let count = 0;
  for (const mesh of small.group.children) {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      assert.ok(Math.abs(matrix.elements[13] - mesh.userData.groundAnchorOffsets[i] - 17) < .001, mesh.name);
      count++;
    }
  }
  assert.ok(count > 0);
  const fixed = clearedFixedThings(1989, []);
  const standing = createFixedThingsView(fixed, [], null, groundAt);
  standing.update(p.x, p.z);
  count = 0;
  for (const mesh of standing.group.children) {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      assert.ok(Math.abs(matrix.elements[13] - mesh.userData.groundAnchorOffsets[i] - 17) < .001, mesh.name);
      count++;
    }
  }
  assert.ok(count > 0);
  small.dispose(); standing.dispose();
});

test('cleared things produce collision records in the spatial index', () => {
  const fixed = clearedFixedThings(1989, []);
  const rock = clearedLoneBoulder(1989, 0, 0, []);
  const solids = thingSolids(fixed, [rock]);
  const grid = thingSolidGrid(fixed, [rock]);
  assert.deepEqual(grid.solids, solids);
  const things = [...fixed.pylons.filter(Boolean), ...fixed.telegraphs.flatMap(line => line.poles.filter(Boolean)),
    ...fixed.fences.flatMap(run => run.posts.filter(Boolean)), ...fixed.boulders, ...[rock].filter(Boolean)];
  for (const thing of things) {
    const parts = solids.filter(solid => solid.thingId === thing.id);
    assert.equal(parts.length, thing.id.startsWith('pylon:') ? 4 : 1);
    for (const part of parts) {
      assert.ok(grid.near(part.x, part.z, part.x, part.z, 0).includes(grid.solids.find(s => s.id === part.id)));
      assert.deepEqual(part.collision.center, part.center);
      if (part.kind === 'fence-post') assert.equal(part.canFall, true);
    }
  }
  assert.equal(new Set(solids.map(solid => solid.id)).size, solids.length);
});

test('fixed candidates retain line gaps and clear full footprints and job starts', () => {
  const original = clearedFixedThings(1989, []);
  assert.deepEqual(original, clearedFixedThings(1989, []));
  const first = original.telegraphs[0].poles.find(Boolean);
  const starts = [{x: first.x, z: first.z}];
  const cleared = clearedFixedThings(1989, starts);
  assert.equal(cleared.telegraphs[0].poles.find(p => p?.id === first.id), undefined);
  assert.equal(cleared.telegraphs[0].poles.length, telegraphCandidates(1989)[0].poles.length);
  for (const p of cleared.pylons.filter(Boolean)) assert.ok(thingFootprintClear(p.x, p.z, 6, starts));
  for (const line of cleared.telegraphs) for (const p of line.poles.filter(Boolean))
    assert.ok(thingFootprintClear(p.x, p.z, p.state === 'down' ? 7 : .5, starts));
  for (const run of cleared.fences) for (const p of run.posts.filter(Boolean)) {
    assert.ok(!p.gap && p.canFall);
    assert.ok(thingFootprintClear(p.x, p.z, .25, starts));
  }
  for (const rock of cleared.boulders) assert.ok(thingFootprintClear(rock.x, rock.z, rock.size / 2, starts));
  const yard = LAND.at('yard');
  for (let i = Math.floor(yard.x / BOULDER_CELL) - 3; i <= Math.floor(yard.x / BOULDER_CELL) + 3; i++)
    for (let j = Math.floor(yard.z / BOULDER_CELL) - 3; j <= Math.floor(yard.z / BOULDER_CELL) + 3; j++) {
      const rock = clearedLoneBoulder(1989, i, j, starts);
      if (rock) assert.ok(thingFootprintClear(rock.x, rock.z, rock.size / 2, starts));
    }
  assert.throws(() => clearedFixedThings(1989), RangeError);
  assert.throws(() => clearedLoneBoulder(1989, 0, 0), RangeError);
});

test('seeded rock falls follow the foot of each scarp', () => {
  const rocks = scarpBoulderCandidates(1989);
  assert.deepEqual(rocks, scarpBoulderCandidates(1989));
  assert.notDeepEqual(rocks, scarpBoulderCandidates(1990));
  for (const scarp of SCARPS) {
    const group = rocks.filter(rock => rock.scarp === scarp.id);
    assert.ok(group.length > 2);
    const {a, b} = scarp.stretches[0], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    for (const rock of group) {
      const foot = ((rock.x - a.x) * dz - (rock.z - a.z) * dx) / length;
      assert.ok(foot >= 3 && foot <= 27);
      assert.ok(rock.size >= 1 && rock.size < 4);
      assert.ok(Number.isFinite(rock.y));
    }
  }
  const moved = createLand(movedTable(SCABLANDS_PLACES, 'ridge', 200, 100));
  const old = rocks.find(rock => rock.scarp === 'ridge-south');
  const next = scarpBoulderCandidates(1989, scarpsFor(moved)).find(rock => rock.id === old.id);
  assert.ok(Math.abs(next.x - old.x - 200) < 1e-8);
  assert.ok(Math.abs(next.z - old.z - 100) < 1e-8);
});

const cell = point => [Math.floor(point.x / THINGS_CELL), Math.floor(point.z / THINGS_CELL)];
test('telegraph candidates follow both lines at 60 metre intervals', () => {
  const lines = telegraphCandidates(1989);
  assert.deepEqual(lines, telegraphCandidates(1989));
  assert.deepEqual(lines.map(line => line.id), ['east-road', 'iron-line']);
  assert.notDeepEqual(lines, telegraphCandidates(1990));
  for (const line of lines) {
    assert.ok(line.poles.length > 20);
    assert.ok(line.poles.some(p => p.state === 'down'));
    assert.ok(line.poles.some(p => p.state === 'leaning'));
    for (const [i, pole] of line.poles.entries()) {
      assert.equal(pole.along, i * 60);
      assert.ok(Number.isFinite(pole.x) && Number.isFinite(pole.y) && Number.isFinite(pole.z));
    }
  }
});
test('pylon candidates follow named places at a continuous 350 metre spacing', () => {
  const line = pylonCandidates(1989);
  assert.ok(line.length > 20);
  assert.deepEqual(line, pylonCandidates(1989));
  assert.notDeepEqual(line.map(p => p.cableDown), pylonCandidates(1990).map(p => p.cableDown));
  assert.deepEqual({x: line[0].x, z: line[0].z}, LAND.at('dry-dam', 100, 0));
  for (const [i, p] of line.entries()) {
    assert.equal(p.along, i * 350);
    assert.equal(p.height, 40);
    assert.ok(Number.isFinite(p.y));
  }
  const moved = createLand(movedTable(SCABLANDS_PLACES, 'dry-dam', 200, 100));
  assert.deepEqual({x: pylonCandidates(1989, moved)[0].x, z: pylonCandidates(1989, moved)[0].z}, moved.at('dry-dam', 100, 0));
});
test('small things are stable by seed and cell and avoid roads and job starts', () => {
  const [i, j] = cell(LAND.between('yard', 'tin-town', .4));
  const starts = [LAND.between('yard', 'tin-town', .4)];
  let count = 0;
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    const things = smallThingsInCell(1989, i + dx, j + dz, starts);
    assert.deepEqual(things, smallThingsInCell(1989, i + dx, j + dz, starts));
    for (const item of things) {
      assert.equal(ROAD_NET.nearest(item.x, item.z), null);
      assert.ok(Math.hypot(item.x - starts[0].x, item.z - starts[0].z) >= 6);
      assert.ok(Number.isFinite(item.y));
      if (item.kind === 'stone') assert.ok(item.size >= .1 && item.size <= .6 && item.shape < 3);
      count++;
    }
  }
  assert.ok(count > 0);
  assert.notDeepEqual(smallThingsInCell(1989, i, j), smallThingsInCell(1990, i, j));
});
test('ground preferences keep scrub off salt and put more stones on plates', () => {
  assert.equal(SMALL_DENSITY['salt-pan'].scrub, undefined);
  assert.ok(SMALL_DENSITY['scab-plates'].stone > SMALL_DENSITY.flats.stone);
  assert.ok(SMALL_DENSITY['wreck-fields'].scrap > 0);
  assert.ok(SMALL_DENSITY.burn.stump > 0);
});

test('single boulders are stable within their cells and follow ground height', () => {
  const origin = LAND.at('yard');
  const i = Math.floor(origin.x / BOULDER_CELL), j = Math.floor(origin.z / BOULDER_CELL);
  let count = 0, changed = false;
  for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) {
    const xCell = i + dx, zCell = j + dz;
    const rock = loneBoulderInCell(1989, xCell, zCell);
    assert.deepEqual(rock, loneBoulderInCell(1989, xCell, zCell));
    if (JSON.stringify(rock) !== JSON.stringify(loneBoulderInCell(1990, xCell, zCell))) changed = true;
    if (!rock) continue;
    assert.equal(Math.floor(rock.x / BOULDER_CELL), xCell);
    assert.equal(Math.floor(rock.z / BOULDER_CELL), zCell);
    assert.ok(rock.size >= 1 && rock.size < 4);
    assert.equal(rock.y, scablandsSurfaceHeightAt(rock.x, rock.z));
    count++;
  }
  assert.ok(count > 0);
  assert.ok(changed);
});

test('the local roadside search agrees with the complete road net', () => {
  for (const road of ROAD_NET.roads) {
    for (let i = 0; i + 1 < road.points.length; i += 3) {
      const a = road.points[i], b = road.points[i + 1], dx = b.x - a.x, dz = b.z - a.z;
      const length = Math.hypot(dx, dz) || 1;
      for (const offset of [-65, -42.1, -41.9, 0, 41.9, 42.1, 65]) {
        const x = (a.x + b.x) / 2 + dz / length * offset;
        const z = (a.z + b.z) / 2 - dx / length * offset;
        assert.equal(nearRoadForLitter(x, z), distanceToNet(x, z) < ROAD_HALF_WIDTH + 28, `${road.id} at ${offset} m`);
      }
    }
  }
});

test('track data follows map routes in pairs and is stronger at crossings', () => {
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'river-bed');
  const points = routeFor(way.legs, {start: LAND.yard, destination: LAND.at('tin-town')});
  const tracks = tracksForWay(points);
  assert.ok(tracks.length > 0);
  assert.deepEqual(tracks, tracksForWay(points));
  assert.equal(tracks.length % 2, 0);
  assert.ok(tracks.some(track => track.strength === 1));
  assert.ok(tracks.some(track => track.strength === .5));
  for (let i = 0; i < tracks.length; i += 2) {
    const a = tracks[i], b = tracks[i + 1];
    assert.ok(Math.abs(Math.hypot(a.x1 - b.x1, a.z1 - b.z1) - 1.6) < 1e-7);
    assert.equal(a.strength, b.strength);
    assert.equal(ROAD_NET.nearest(a.x1, a.z1), null);
    assert.equal(ROAD_NET.nearest(b.x2, b.z2), null);
    const x = (a.x1 + a.x2 + b.x1 + b.x2) / 4, z = (a.z1 + a.z2 + b.z1 + b.z2) / 4;
    assert.equal(a.strength === 1, RIVER_LAND.crossings.some(p => Math.hypot(x - p.x, z - p.z) < p.reach));
  }
  assert.deepEqual(tracksForWay([]), []);
});


test('fence candidates follow town approaches with seeded gaps and fall markers', () => {
  const runs = fenceCandidates(1989);
  assert.ok(runs.length > 0);
  assert.deepEqual(runs, fenceCandidates(1989));
  assert.notDeepEqual(runs, fenceCandidates(1990));
  assert.ok(runs.some(run => run.posts.some(post => post.gap)));
  for (const run of runs) {
    assert.equal(run.town, 'tin-town');
    assert.ok(run.length >= 200 && run.length <= 600);
    assert.ok(run.posts.length > 20);
    for (const post of run.posts) {
      assert.equal(post.canFall, true);
      assert.ok(Number.isFinite(post.y));
      assert.ok(Math.hypot(post.x - LAND.at('tin-town').x, post.z - LAND.at('tin-town').z) < 1000);
    }
  }
});


test('whole footprints clear roads, existing solids and job starts', async () => {
  const {SCABLANDS_SOLIDS} = await import('../src/world/scablands-solids.js');
  const road = ROAD_NET.roads[0], a = road.points[0], b = road.points[1];
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
  assert.equal(thingFootprintClear(x, z, 2, []), false);
  assert.equal(thingFootprintClear(x + dz / length * (ROAD_HALF_WIDTH + 1), z - dx / length * (ROAD_HALF_WIDTH + 1), 2, []), false);
  const solid = SCABLANDS_SOLIDS[0];
  assert.equal(thingFootprintClear(solid.x, solid.z, 2, []), false);
  const start = LAND.between('yard', 'tin-town', .4);
  assert.equal(thingFootprintClear(start.x, start.z, 2, [start]), false);
  assert.throws(() => thingFootprintClear(x, z, 2), RangeError);
  assert.throws(() => thingFootprintClear(x, z, 29, []), RangeError);
});

test('a tower is drawn at each standing pylon, and spans sag without crossing missing supports', () => {
  const p = (x, y = 0) => ({x, y, z: 0, heading: 0, state: 'upright'});
  const fixed = {pylons: [p(0), p(350), null, p(1050)],
    telegraphs: [{poles: [p(0), p(60), null, p(180), {...p(240), state: 'down'}]}],
    fences: [{posts: [p(0), p(8), null, p(24)]}]};
  const view = createThingsLinesView(fixed);
  const tower = view.group.getObjectByName('Scablands pylons');
  const wire = view.group.getObjectByName('Scablands wires');
  assert.ok(tower.isInstancedMesh);
  assert.equal(tower.count, 3);
  assert.equal(wire.geometry.getAttribute('position').count, 3 * 8 * 2);
  const points = wire.geometry.getAttribute('position');
  assert.ok(points.getY(7) < points.getY(0));
  assert.ok(points.getY(7) < points.getY(15));
  view.dispose();
  assert.equal(view.group.children.length, 0);
});

test('the scene trial keeps its batches until disposal and creates nothing when off', () => {
  const options = {seed: 1989, jobStarts: [], halfWidth: 240, halfDepth: 240};
  assert.equal(createRealismThingsView({...options, enabled: false}), null);
  const view = createRealismThingsView({...options, enabled: true});
  const batches = [...view.group.children[0].children];
  view.update(0, 0);
  assert.ok(batches.some(mesh => mesh.count > 0));
  view.update(50, 50);
  assert.deepEqual(view.group.children[0].children, batches);
  assert.ok(view.group.getObjectByName('Scablands pylons'));
  assert.ok(view.group.getObjectByName('Scablands wires'));
  view.dispose();
  assert.equal(view.group.children.length, 0);
});

test('the scene and a separate solid index use the same seeded land', () => {
  const options = {seed: 1989, jobStarts: [], halfWidth: 240, halfDepth: 240};
  assert.equal(realismThingsData({...options, enabled: false}), null);
  const data = realismThingsData({...options, enabled: true});
  const view = createRealismThingsView({...options, enabled: true});
  const grid = thingSolidGrid(data.fixed, data.loneBoulders);
  assert.deepEqual(data.fixed, view.fixed);
  assert.deepEqual(data.loneBoulders, view.loneBoulders);
  const drawn = view.group.children[1].children.flatMap(mesh => mesh.userData.solidIds);
  assert.deepEqual(drawn.sort(), grid.solids.map(solid => solid.id).sort());
  view.dispose();
});

test('the course owns the trial solids used by the car and job grids', async () => {
  const {featureFlags} = await import('../src/feature-flags.js');
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {scablandsContactObstacles} = await import('../src/sim-scablands.js');
  const enabled = featureFlags.enabled;
  try {
    featureFlags.enabled = name => name === 'scablands-realism';
    const course = new Course(SCABLANDS_VENUE, 1989);
    const rock = course.solidGrid.solids.find(solid => solid.kind === 'boulder');
    assert.ok(rock);
    const duel = {course, state: {}};
    assert.ok(scablandsContactObstacles(duel, null, rock, rock, []).includes(rock));
    const job = createJobSolidGrid(course.solidGrid);
    duel.state.arena = {worldJob: {solidGrid: job}};
    assert.ok(scablandsContactObstacles(duel, null, rock, rock, []).includes(rock));
    const view = createRealismThingsView({enabled: true, seed: course.seed, ...SCABLANDS_VENUE.scablands,
      jobStarts: course.realismThings.jobStarts, data: course.realismThings});
    assert.equal(view.fixed, course.realismThings.fixed);
    view.dispose();
    featureFlags.enabled = () => false;
    const plain = new Course(SCABLANDS_VENUE, 1989);
    assert.equal(plain.realismThings, undefined);
    assert.equal(plain.solidGrid, undefined);
    assert.ok(!scablandsContactObstacles({course: plain, state: {}}, null, rock, rock, []).includes(rock));
  } finally { featureFlags.enabled = enabled; }
});

test('an arena uses its own realism switch when it creates the course', async () => {
  const {Duel} = await import('../src/game.js');
  for (const enabled of [false, true]) {
    const duel = new Duel({seed: 1989, featureFlags: {'hidden-road': true, 'scablands-realism': enabled}});
    duel.state.wastelandGateDiscovered = true;
    assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'last-car-rolling', car: 'falcone_f42', seed: 1989, opponents: [{car: 'dusthawk_rally'}]}), true);
    assert.equal(Boolean(duel.course.realismThings), enabled);
    assert.equal(Boolean(duel.course.solidGrid), enabled);
  }
});

test('the scene loads the trial only with its switch on', async () => {
  const {featureFlags} = await import('../src/feature-flags.js');
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {createScablandsScene} = await import('../src/world/scablands-scene.js');
  const enabled = featureFlags.enabled;
  featureFlags.enabled = name => name === 'scablands-realism' || enabled(name);
  let scene;
  try {
    scene = createScablandsScene(new Course(SCABLANDS_VENUE, 1989), {groundPhotos: false, loadAsset: async () => {
      const root = new THREE.Group();
      for (const name of ['Big Bess gas truck', "Old Smoke's rolling furnace"]) {
        const model = new THREE.Group(); model.name = name; root.add(model);
      }
      const auntie=new THREE.Group(); auntie.name='auntie-solder root';
      auntie.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial())); root.add(auntie);
      return {scene: root};
    }});
    assert.equal(await scene.ready, true);
    assert.ok(scene.group.getObjectByName('Scablands realism things'));
  } finally {
    scene?.dispose();
    featureFlags.enabled = enabled;
  }
});


test('fork signs use road destinations and share their posts with the solid index', () => {
  const signs = forkSigns([]);
  assert.ok(signs.length > 0);
  assert.deepEqual(signs, forkSigns([]));
  const fixed = clearedFixedThings(1989, []), grid = thingSolidGrid(fixed);
  assert.deepEqual(fixed.signs, signs);
  for (const sign of signs) {
    assert.ok(thingFootprintClear(sign.x, sign.z, .25, []));
    assert.ok(sign.destinations.length > 0);
    for (const destination of sign.destinations) {
      assert.equal(LAND.place(destination.id).name, destination.name);
      assert.ok(Number.isInteger(destination.km) && destination.km > 0);
    }
    assert.ok(grid.near(sign.x, sign.z, sign.x, sign.z, 0).some(part => part.id === sign.id && part.kind === 'sign-post'));
  }
  const blocked = forkSigns([{x: signs[0].x, z: signs[0].z}]);
  assert.ok(Math.hypot(blocked[0].x - signs[0].x, blocked[0].z - signs[0].z) >= 6.25);
  const written = [];
  const original = globalThis.document;
  // A stand-in canvas: every drawing call does nothing, and the words painted are kept.
  const pen = new Proxy({}, {get: (target, name) => name === 'fillText' ? text => { written.push(text); } : name in target ? target[name] : () => {}, set: (target, name, value) => { target[name] = value; return true; }});
  globalThis.document = {createElement: () => ({getContext: () => pen})};
  let view;
  try {
    view = createForkSignsView(signs);
    assert.equal(view.group.children.length, 1);
    assert.ok(view.group.children[0].material.map.isCanvasTexture);
    assert.equal(written.length, signs.reduce((sum, sign) => sum + Math.min(sign.destinations.length, 4), 0));
    assert.ok(written.every(text => /^[A-Z' ]+  \d+ km$/.test(text)), 'each line is a place and its distance; the arrow is painted, not written');
  } finally {
    view?.dispose();
    if (original === undefined) delete globalThis.document; else globalThis.document = original;
  }
});

test('ground track hook preserves the original shader when tracks are absent', async () => {
  const {createGroundLook} = await import('../src/world/scablands-ground-look.js');
  const compile = look => {
    const material = look.apply(new THREE.MeshStandardMaterial());
    const shader = {uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <normal_fragment_maps>'};
    material.onBeforeCompile(shader);
    return shader;
  };
  const original = compile(createGroundLook());
  const disabled = createGroundLook();
  disabled.setTracks(null);
  assert.deepEqual(compile(disabled), original);
  const enabled = createGroundLook();
  enabled.setTracks({texture: {value: null}, box: {value: new THREE.Vector4()}});
  assert.match(compile(enabled).fragmentShader, /texture2D\(uTracks,trackUV\)/);
});

test('track drawing uses the named ways and refreshes as the player moves', async () => {
  const {scablandsTracks, createScablandsTracks} = await import('../src/world/scablands-tracks.js');
  const segments = scablandsTracks();
  assert.ok(segments.some(item => item.strength === .5));
  assert.ok(segments.some(item => item.strength === 1));
  let clears = 0, strokes = 0;
  const context = {fillRect() { clears++; }, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { strokes++; }};
  const view = createScablandsTracks({getContext: () => context});
  const point = segments[0];
  view.update(point.x1, point.z1);
  assert.ok(strokes > 0);
  view.update(point.x1, point.z1);
  assert.equal(clears, 1);
  view.update(point.x1 + 512, point.z1);
  assert.equal(clears, 2);
  view.dispose();
});


test('map landmark lines follow the drawn supports and stop at gaps', () => {
  const a = {x: 0, z: 0}, b = {x: 1, z: 1}, c = {x: 2, z: 2};
  const lines = thingLandmarkLines({pylons: [a, b, null, c], telegraphs: [
    {id: 'east-road', poles: [a, b, {...c, state: 'down'}, a, c]},
    {id: 'iron-line', poles: [b, c]},
  ]});
  assert.deepEqual(lines.map(line => [line.kind, line.id, line.points]), [
    ['pylon', 'pylons', [a, b]], ['telegraph', 'east-road', [a, b]],
    ['telegraph', 'east-road', [a, c]], ['telegraph', 'iron-line', [b, c]],
  ]);
});


test('named ways, truck routes and crossing ramps reject new footprints', () => {
  const routes = HOT_DELIVERY_WAYS.map(way => routeFor(way.legs, {start: LAND.yard, destination: LAND.at('tin-town')}));
  routes.push(...Object.values(GAS_RUN_PATHS).map(path => path.map(place => place.position)));
  for (const job of EVERBURN_JOBS) for (const step of job.steps)
    if (step.path && (step.kind === 'escort' || step.actor?.id === 'old-smoke-furnace')) routes.push(step.path.map(place => place.position));
  const steps = stepsWayFor();
  routes.push([-1, 1].map(side => ({x: steps.x + side * steps.nx * steps.reach, z: steps.z + side * steps.nz * steps.reach})));
  for (const points of routes) for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 20);
    for (let n = 0; n <= count; n++) {
      const t = n / count;
      assert.equal(thingFootprintClear(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0, []), false);
    }
  }
  for (const crossing of RIVER_LAND.crossings.filter(item => ['wash', 'ford', 'bridge', 'pipe'].includes(item.kind)))
    assert.equal(thingFootprintClear(crossing.x, crossing.z, 0, []), false, crossing.id);
});

test('the new solid index leaves the named driving corridors clear', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  const {fixed, loneBoulders} = course.realismThings;
  const grid = thingSolidGrid(fixed, loneBoulders);
  const routes = HOT_DELIVERY_WAYS.map(way => ({width: 7, points: routeFor(way.legs,
    {start: LAND.yard, destination: LAND.at('tin-town')})}));
  routes.push(...Object.values(GAS_RUN_PATHS).map(path => ({width: 8, points: path.map(place => place.position)})));
  for (const job of EVERBURN_JOBS) for (const step of job.steps)
    if (step.path && (step.kind === 'escort' || step.actor?.id === 'old-smoke-furnace'))
      routes.push({width: 8, points: step.path.map(place => place.position)});
  const jobLegs = jobDrivingLegs();
  const survey = EVERBURN_SIDE_JOBS.find(job => job.id === 'everburn-survey-flags').steps[0];
  const same = (a, b) => a.x === b.x && a.z === b.z;
  assert.ok(jobLegs.some(points => points.length === survey.finds.length + 1 &&
    same(points[0], survey.carStart) && survey.finds.every((place, i) => same(points[i + 1], place.position))),
  'all survey legs must follow the flags in order');
  const defend = EVERBURN_JOBS.flatMap(job => job.steps).find(step => step.raiderEntries?.length);
  for (const entry of defend.raiderEntries) {
    assert.ok(jobLegs.some(points => points.length === 2 && same(points[0], entry.position) && same(points[1], defend.raiderHold.position)));
  }
  routes.push(...jobLegs.map(points => ({width: 7, points})));
  const steps = stepsWayFor();
  routes.push({width: 7, points: [-1, 1].map(side =>
    ({x: steps.x + side * steps.nx * steps.reach, z: steps.z + side * steps.nz * steps.reach}))});
  for (const {points, width} of routes) for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)));
    for (let n = 0; n <= count; n++) {
      const x = a.x + (b.x - a.x) * n / count, z = a.z + (b.z - a.z) * n / count;
      for (const solid of grid.near(x, z, x, z, width + 4)) {
        const dx = x - solid.x, dz = z - solid.z, c = Math.cos(solid.heading), s = Math.sin(solid.heading);
        const localX = dx * c - dz * s, localZ = dx * s + dz * c;
        const gap = Math.hypot(Math.max(0, Math.abs(localX) - solid.halfX), Math.max(0, Math.abs(localZ) - solid.halfZ));
        assert.ok(gap >= width - .5, `${solid.id} intrudes into a driving corridor`);
      }
    }
  }
});

test('job destinations have 30 metres clear of new solid footprints', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  const grid = thingSolidGrid(course.realismThings.fixed, course.realismThings.loneBoulders);
  const points = [];
  for (const job of [...EVERBURN_JOBS, ...EVERBURN_SIDE_JOBS]) for (const step of job.steps) {
    for (const key of ['origin', 'destination', 'place', 'zone', 'carPlace', 'escapePlace', 'home', 'returnToCar'])
      if (step[key]?.position) points.push(step[key].position);
    for (const key of ['places', 'finds', 'people', 'safePoints', 'path', 'returnPath'])
      for (const place of step[key] ?? []) if (place?.position) points.push(place.position);
  }
  for (const path of Object.values(GAS_RUN_PATHS)) for (const place of path) points.push(place.position);
  assert.ok(points.length > 0);
  for (const point of points) for (const solid of grid.near(point.x, point.z, point.x, point.z, 34)) {
    const dx = point.x - solid.x, dz = point.z - solid.z, c = Math.cos(solid.heading), s = Math.sin(solid.heading);
    const gap = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - solid.halfX),
      Math.max(0, Math.abs(dx * s + dz * c) - solid.halfZ));
    assert.ok(gap >= 30, `${solid.id} is too close to a job destination`);
  }
});

test('a fast fence hit removes only that visit post, lowers the wire and does no damage', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {_staticContacts} = await import('../src/sim-contacts.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  const run = course.realismThings.fixed.fences.find(r => r.posts.some((p, i) => p && r.posts[i + 1]));
  const id = run.posts.find((p, i) => p && run.posts[i + 1]).id;
  const post = course.solidGrid.solids.find(s => s.id === id);
  const job = createJobSolidGrid(course.solidGrid);
  const view = createRealismThingsView({enabled: true, seed: course.seed, ...SCABLANDS_VENUE.scablands,
    jobStarts: course.realismThings.jobStarts, data: course.realismThings});
  view.update(post.x, post.z);
  const mesh = view.group.getObjectByName('Scablands fence-post');
  const before = Array.from(mesh.instanceMatrix.array);
  const wire = view.group.getObjectByName('Scablands wires').geometry.getAttribute('position');
  const wireBefore = Array.from(wire.array);
  const car = {prevS: -5, s: 5, prevLateral: 0, lateral: 0, speedMph: 30, headingError: 0};
  const events = [];
  const duel = {course, state: {opponents: []}, car: {}, _obstacles: () => [], _vehicleSpec: () => ({}),
    _breakDrift() {}, _surface: () => ({mainRoad: false}), emit: e => events.push(e)};
  course.worldAt = s => ({x: post.x, z: post.z + s});
  course.at = () => ({heading: 0});
  _staticContacts.call(duel, car, true);
  assert.ok(course.fallenFenceIds.has(post.id));
  assert.ok(!course.solidGrid.near(post.x, post.z, post.x, post.z).includes(post));
  assert.ok(!job.near(post.x, post.z, post.x, post.z).includes(post));
  assert.equal(car.speedMph, 27.6);
  assert.equal(events[0].fenceSnap.cue, 'world.fence.snap');
  view.setFallen(course.fallenFenceIds); view.update(post.x, post.z);
  assert.notDeepEqual(Array.from(mesh.instanceMatrix.array), before);
  assert.notDeepEqual(Array.from(wire.array), wireBefore);
  assert.ok(new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true}).solidGrid.near(post.x, post.z, post.x, post.z).some(s => s.id === post.id));
  view.dispose();
});


test('a slow fence hit leaves the post standing', async () => {
  const {Course} = await import('../src/course.js');
  const {SCABLANDS_VENUE} = await import('../src/world/scablands.js');
  const {_staticContacts} = await import('../src/sim-contacts.js');
  const course = new Course(SCABLANDS_VENUE, 1989, {scablandsRealism: true});
  const post = course.solidGrid.solids.find(s => s.kind === 'fence-post');
  course.worldAt = s => ({x: post.x, z: post.z + s});
  course.at = () => ({heading: 0});
  const car = {prevS: -5, s: 5, prevLateral: 0, lateral: 0, speedMph: 10};
  const events = [];
  const duel = {course, state: {opponents: []}, _obstacles: () => [], _vehicleSpec: () => ({}),
    roadsideKnockAwayEnabled: () => false, destructionEnabled: () => false,
    _roadPosition: p => ({s: p.z - post.z, lateral: 0}), _surface: () => ({mainRoad: false}), emit: e => events.push(e)};
  _staticContacts.call(duel, car, false);
  assert.equal(course.fallenFenceIds.size, 0);
  assert.ok(course.solidGrid.near(post.x, post.z, post.x, post.z).includes(post));
  assert.ok(car.speedMph < 10);
  assert.equal(events.length, 0);
});

test('small things remain on ways away from roads', () => {
  const ways = HOT_DELIVERY_WAYS.map(way => routeFor(way.legs, {start: LAND.yard, destination: LAND.at('tin-town')}));
  let found = false;
  for (const points of ways) for (let n = 1; n < points.length && !found; n++) {
    const a = points[n - 1], b = points[n], length = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0; d < length && !found; d += 16) {
      const x = a.x + (b.x - a.x) * d / length, z = a.z + (b.z - a.z) * d / length;
      const i = Math.floor(x / THINGS_CELL), j = Math.floor(z / THINGS_CELL);
      for (const thing of smallThingsInCell(1989, i, j, [])) {
        const t = Math.max(0, Math.min(1, ((thing.x - a.x) * (b.x - a.x) + (thing.z - a.z) * (b.z - a.z)) / (length * length)));
        if (Math.hypot(thing.x - a.x - t * (b.x - a.x), thing.z - a.z - t * (b.z - a.z)) < 7) found = true;
      }
    }
  }
  assert.ok(found, 'a named way retains small things');
});

// STORY-EVERBURN-UNHOOK: the places Night 1 shares with the Everburn's first job live in a table of their own, with no value
// changed, and the chapters' places are kept clear of things beside the Everburn's.
test('the shared places are the places of the Everburn\'s first job', () => {
  const hot = EVERBURN_JOBS[0].steps[0];
  assert.deepEqual(FIRST_NIGHT_PLACES.carStart, hot.carStart);
  assert.deepEqual(FIRST_NIGHT_PLACES.cinder.place, hot.pickup.place);
  assert.deepEqual(FIRST_NIGHT_PLACES.cinder.figure, hot.pickup.figure);
  assert.deepEqual(FIRST_NIGHT_PLACES.braziers, hot.braziers);
  assert.deepEqual(FIRST_NIGHT_PLACES.bridgeAsh, hot.bridgeAsh);
  assert.deepEqual(FIRST_NIGHT_PLACES.yard, hot.origin);
  const again = firstNightPlaces(LAND, ROAD_NET);
  assert.deepEqual(again, FIRST_NIGHT_PLACES, 'building the places again gives the same numbers');
});

test('the chapters\' own places and starts are listed for the land to keep clear', () => {
  assert.ok(CHAPTER_CLEAR_PLACES.length > 0 && CHAPTER_CLEAR_PLACES.every(p => Number.isFinite(p.x) && Number.isFinite(p.z)));
  assert.deepEqual(CHAPTER_CLEAR_STARTS, [FIRST_NIGHT_PLACES.carStart], 'Night 1 keeps its start clear');
  // A place the chapters list stays clear of fixed things as well as small ones: no thing stands within the job-place ring.
  const jobStarts = [];
  for (const place of CHAPTER_CLEAR_PLACES) {
    assert.equal(thingFootprintClear(place.x + 12, place.z, .3, jobStarts, {jobLegs: false}), false, 'a thing may not stand 12 m from a chapter place');
  }
});

test('the ground kept clear is plain data and still matches the tables of the retired jobs', async () => {
  const data = await import('../src/world/scablands-clear-ground.js');
  const jobs = [...EVERBURN_JOBS, ...EVERBURN_SIDE_JOBS];
  const pair = point => [(point.position ?? point).x, (point.position ?? point).z];
  const places = [];
  for (const job of jobs) for (const step of job.steps) {
    for (const key of ['origin', 'destination', 'place', 'zone', 'carPlace', 'escapePlace', 'home', 'returnToCar'])
      if (step[key]?.position) places.push(pair(step[key].position));
    for (const key of ['places', 'finds', 'people', 'safePoints', 'path', 'returnPath'])
      for (const place of step[key] ?? []) if (place?.position) places.push(pair(place.position));
  }
  assert.deepEqual(data.CLEAR_PLACES, places, 'the places kept clear match the jobs');
  const lines = [];
  for (const job of jobs) for (const step of job.steps)
    if (step.path && (step.kind === 'escort' || step.actor?.id === 'old-smoke-furnace')) lines.push(step.path.map(place => pair(place.position)));
  assert.deepEqual(data.CLEAR_ROUTE_LINES, lines, 'the route lines kept clear match the jobs');
  assert.deepEqual(data.CLEAR_CAR_STARTS, jobs.map(job => job.steps[0]?.carStart).filter(Boolean).map(s => ({x: s.x, z: s.z, heading: s.heading})),
    'the car starts kept clear match the jobs');
  const after = [];
  for (const job of jobs) for (const step of job.steps) {
    for (const entry of step.raiderEntries ?? []) if (step.raiderHold) after.push([pair(entry.position), pair(step.raiderHold.position)]);
    for (const path of [step.path, step.actor?.path]) if (path?.length > 1) after.push(path.map(place => pair(place)));
  }
  assert.deepEqual(data.CLEAR_LEGS_AFTER_GAS, after, 'the legs after the gas run match the jobs');
  assert.equal(data.CLEAR_LEGS_BEFORE_GAS.length, 10);
  assert.ok(Object.isFrozen(data.CLEAR_PLACES) && Object.isFrozen(data.CLEAR_PLACES[0]));
});
