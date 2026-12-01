import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Course} from '../src/course.js';
import {Duel} from '../src/game.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {stepFootTransition} from '../src/onfoot-transition.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {scablandsNaturalHeightAt, scablandsSurfaceHeightAt, scablandsActorHeightAt, scablandsInteriorAt,
  scablandsGroundEdit, getScablandsSiteInteriors} from '../src/world/scablands-ground.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {WALL_TOWN} from '../src/world/open/content/wall-town.js';
import {wallTownEnabled, wallTownClimb} from '../src/world/open/wall-town-ground.js';
import {RATS_NEST_LAYOUT, ratsNestGround, buildRatsNest} from '../src/world/open/looks/rats-nest-look.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';
import {pipeMouths} from '../src/world/open/pipe-rule.js';

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let walks = 0, climbs = 0;
const failures = [];
function check(label, fn) { try { fn(); } catch (error) { failures.push(label + ': ' + error.message); } }

// Both switches are needed, and production URLs cannot request the dev town.
for (const search of ['', '?flags=under-the-wall', '?flags=home-ground'])
  assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: false, search: '?flags=under-the-wall,home-ground'})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search: '?flags=under-the-wall,home-ground'})), true);

const origin = sitePosition('rats-nest', 0);
const old = installSiteGround(0);
const baseline = scablandsGroundEdit.siteGround.toSave();
const oldPipes = structuredClone(getScablandsSiteInteriors());
old();
const off = installSiteGround(0, undefined, {underTheWall: false});
assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
assert.deepEqual(getScablandsSiteInteriors(), oldPipes);
assert.equal(off.wallTown, undefined);
const oldLook = buildRatsNest(), offLook = buildRatsNest({underTheWall: false});
const geometry = group => group.children.filter(node => node.geometry).map(node =>
  [...node.geometry.attributes.position.array]);
assert.deepEqual(geometry(oldLook), geometry(offLook));
oldLook.userData.dispose(); offLook.userData.dispose(); off();

const release = installSiteGround(0, undefined, {underTheWall: true});
const town = release.wallTown;
const world = (x, z, y = town.floor) => ({x: origin.x + x, z: origin.z + z, y});
const course = new Course(SCABLANDS_VENUE, 0), grid = createJobSolidGrid(course.solidGrid);
grid.siteClearings = [town.clearing, {x: origin.x, z: origin.z, radius: 95}];
grid.replacedSiteSolids = town.replacedSolids;
grid.setOpenSolids('ratchet', [...town.solids, ...town.nestSolids]);
const car = {arena: {worldJob: {solidGrid: grid}}};
function fighterAt(p) {
  return createFighter(course, car, {...course.nearest(p.x, p.z), height: p.y});
}
function walk(fighter, target, label) {
  const initial = near(fighter, target), limit = Math.ceil((initial / 4.5 + 1) * 120);
  for (let i = 0; i < limit && near(fighter, target) > .06; i++) {
    fighter.yaw = Math.atan2(target.x - fighter.x, target.z - fighter.z);
    stepFighter(course, car, fighter, {forward: true});
  }
  assert.ok(near(fighter, target) < .07,
    `${label}: stopped ${(fighter.x - origin.x).toFixed(2)},${(fighter.z - origin.z).toFixed(2)}, y=${fighter.y.toFixed(2)}; ` +
    `gap=${near(fighter, target).toFixed(2)}, contacts=${fighter.contacts}, slopes=${fighter.slopeStops}`);
  assert.equal(fighter.respawns, 0); walks++;
}

try {
  assert.equal(WALL_TOWN.east - WALL_TOWN.west, 240);
  assert.equal(WALL_TOWN.south - WALL_TOWN.north, 160);
  assert.equal(town.rooms.length, 15, 'all fifteen named rows, including Sump on the Ledge');
  assert.equal(town.buildings.length, 31, 'fifteen named rooms plus the sixteen solid buildings');
  assert.equal(town.buildings.filter(row => row.home).length, 12);
  assert.equal(town.solids.filter(row => row.kind === 'wreck').length % 4, 0);
  assert.ok(Math.abs(town.floor - (scablandsNaturalHeightAt(origin.x, origin.z) - 8)) < 1e-9);
  for (const [x, z] of [[110, 0], [140, 15], [110, -45], [-20, -60]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) - town.floor) < .02, 'level quarry floor');
  for (const [x, z] of [[-60, -65], [110, -80], [110, 80]])
    assert.ok(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) > town.floor + 6, 'rock rim');
  for (const [x, z] of [[0, 0], [0, -28], [0, 35], [-50, 29], [-82, 29]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) -
      (scablandsNaturalHeightAt(origin.x + x, origin.z + z) - ratsNestGround(x, z))) < .2, 'yard and road stay put');
  for (const row of town.solids.filter(row => row.kind === 'building'))
    assert.ok(Math.abs(row.z - origin.z) - row.halfZ > 45 || row.x - origin.x - row.halfX > 22.5 ||
      row.x - origin.x + row.halfX < -22.5, 'new closed building does not overlap the Nest');

  for (const way of town.ways) check(way.id, () => {
    if (way.climb) {
      const link = town.climbs.find(row => row.id === way.climb);
      assert(link);
      for (const [from, to] of [[link.from, link.to], [link.to, link.from]]) {
        const answer = wallTownClimb(town, from);
        assert.equal(answer?.id, link.id, 'climb is reachable at its own height');
        const fighter = fighterAt(to);
        assert.ok(Math.abs(fighter.y - to.y) < .05, 'landing has physical support');
        climbs++;
      }
      assert.ok(town.roomAt(way.inside), 'hatch leads into its room');
    } else {
      for (const [from, to] of [[way.outside, way.inside], [way.inside, way.outside]]) {
        const fighter = fighterAt(from);
        walk(fighter, to, way.id);
      }
      assert.equal(town.roomAt(way.inside)?.id, way.building);
    }
  });
  for (const route of [
    ['back-door', [world(14, -16, -7.18), world(30, -16)]],
    ['street', [world(30, -16), world(149, -16)]],
    ['stores-gate', [world(84, 10), world(84, 20)]],
    ['magpie-alley', [world(62, 4), world(79, 4)]],
    ['rows-roofs-to-loft', [world(35, -40, town.floor + 3.6), world(35, -44.5, town.floor + 3.6),
      world(97, -44.5, town.floor + 3.6), world(97, -28, town.floor + 3.6), world(160, -28, town.floor + 4), world(160, -22, town.floor + 4)]],
    ['ledge-stair', [world(98, 48), world(98, 56.5, town.floor + 3.6), world(98, 58, town.floor + 3.6),
      world(99.5, 58, town.floor + 3.6), world(118, 64, town.floor + 8), world(118, 69, town.floor + 8)]],
    ['pen-to-stores-drain', [world(10, -16, -7.18), world(10, -8, town.floor - 4), world(36, -8, town.floor - 4),
      world(36, 28, town.floor - 4), world(48, 28, town.floor - 4), world(60, 28)]],
    ['drain-to-south-rim', [world(36, 28, town.floor - 4), world(36, 88, town.floor - 4), world(36, 112, 2)]],
  ]) check(route[0], () => {
    for (const points of [route[1], [...route[1]].reverse()]) {
      const fighter = fighterAt(points[0]);
      for (const target of points.slice(1)) walk(fighter, target, route[0]);
    }
  });
  for (const link of town.climbs) check(link.id, () => {
    assert.equal(wallTownClimb(town, link.from)?.id, link.id);
    assert.ok(Math.abs(fighterAt(link.from).y - link.from.y) < .05, 'climb foot is supported');
    assert.equal(wallTownClimb(town, {...link.from, y: link.from.y - 2}), null, 'wrong floor cannot climb');
    assert.ok(Math.abs(fighterAt(link.to).y - link.to.y) < .05, 'climb top is supported');
  });
  for (const ramp of town.ramps) {
    assert.ok(Math.abs(ramp.to.y - ramp.from.y) / near(ramp.from, ramp.to) < Math.tan(40 * Math.PI / 180), 'ramp stays walkable: ' + ramp.id);
  }
  assert.ok(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor - 4));
  assert.equal(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor), null);
  assert.equal(pipeMouths(getScablandsSiteInteriors()).length, 6);
  for (const key of ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3', 'guard-gate', 'guard-back-door', 'guard-stores', 'guard-armoury', 'bell'])
    assert.ok(Number.isFinite(town.spots[key].x) && Number.isFinite(town.spots[key].y));
  // Every support plate is drawn; a roof hatch is a genuine hole, not a marker
  // painted over a solid roof. Inspect the rendered mesh with an actual ray.
  const look = buildWallTown(town); look.updateMatrixWorld(true);
  const hatch = town.ways.find(row => row.id === 'ratchet/tyre-shop/roof-light');
  const ray = new THREE.Raycaster(new THREE.Vector3(hatch.at.x, hatch.at.y + 1, hatch.at.z), new THREE.Vector3(0, -1, 0));
  const hits = ray.intersectObject(look, true);
  assert.ok(!hits.some(hit => Math.abs(hit.point.y - hatch.at.y) < .1), 'roof hole is open');
  assert.ok(hits.some(hit => Math.abs(hit.point.y - town.floor) < .1), 'floor is visible below hatch');
  look.userData.dispose();
  const shape = scablandsGroundEdit.siteGround;
  release.updateHome(null);
  assert.equal(scablandsGroundEdit.siteGround.wallTown, town, 'home edits preserve town support');
  assert.notEqual(scablandsGroundEdit.siteGround, shape);
  assert.equal(getScablandsSiteInteriors().length, 6, 'home edits preserve drain and cellar');
} finally { release(); }
assert.equal(scablandsGroundEdit.siteGround, null);
assert.equal(getScablandsSiteInteriors().length, 0);

// Exercise the actual outing adapter, not just the builder's optional argument.
for (const flags of [[], ['under-the-wall'], ['home-ground'], ['under-the-wall', 'home-ground']]) {
  const duel = new Duel({seed: 42});
  duel.featureFlags = {enabled: name => name === 'story-choices' || flags.includes(name)};
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'ratchet-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}}));
  assert.equal(!!duel.state.arena.worldJob.wallTown, flags.length === 2, 'both switches gate the installed town');
  if (flags.length !== 2) assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
}
// A normal event tears down the outing's lease without reading a player profile.
const climbRuns = [30, 60, 144].map(fps => {
  const game = new Duel({seed: 42});
  game.featureFlags = {enabled: name => ['story-choices', 'home-ground', 'under-the-wall', 'combat-armor', 'on-foot'].includes(name)};
  game.state.wastelandGateDiscovered = true;
  game.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'climb-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}});
  const state = game.state, ground = state.arena.worldJob.wallTown;
  const p = ground.climbs.find(link => link.id === 'children-ladder').from;
  Object.assign(state, {status: 'racing', paused: false, onFoot: true, fighterInput: {forward: true},
    footTransition: {heldSeconds: 0, needsRelease: false, fighterStepRemainder: 0}});
  state.input.interact = true;
  state.fighter = createFighter(game.course, state, {...game.course.nearest(p.x, p.z), height: p.y, yaw: Math.PI});
  let count = 0;
  game.emit = event => { if (event.arenaTell?.id === 'deck-climb') count++; };
  for (let frame = 0; frame < fps / 2; frame++) stepFootTransition(game, 1 / fps);
  assert.equal(count, 1, 'held interaction climbs only once');
  assert.equal(state.fighter.steps, 60);
  const {x, y, z} = state.fighter;
  return {x, y, z};
});
assert.deepEqual(climbRuns[1], climbRuns[0], 'moving climb repeats at 30 and 60 FPS');
assert.deepEqual(climbRuns[2], climbRuns[0], 'moving climb repeats at 30 and 144 FPS');

const duel = new Duel({seed: 42});
duel.featureFlags = {enabled: () => false};
duel.state.wastelandGateDiscovered = true;
duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'plain', steps: [{kind: 'roam'}]}});

if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`test-under-the-wall: passed; ${walks} production walks, ${climbs} hatch climbs, 15 rooms, 16 closed buildings, off-state exact.`);
