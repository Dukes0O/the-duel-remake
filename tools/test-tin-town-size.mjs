// SCABLANDS-LAND-REST: Tin Town at a town's size (docs/board/cards/SCABLANDS-LAND-REST.md, "Tin Town at a town's size: the design").
// The West End's three blocks stand where the card's rules put them, read from the game's own files: inside the town, clear of the
// old blocks, the other solids, every place the story and the arcade name, the townspeople's walks, the job lines and the roads, on
// level ground. The open west fence stands 91 m out with its gaps where roads come in, and its standing sheets are solid. The gate
// stands where today's story needs it, a car goes through its opening and is stopped by each post and wing, and nothing new stands
// in the way in or out. The West End is drawn as one group of a few meshes, its stacks are solid where it is drawn below a car's roof,
// and the walking outlines hold it.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {LAND} from '../src/world/scablands-names.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {tinTownLayout, tinTownWestEnd, tinTownWestFence, tinTownFence, tinTownSolids, createTinTownShacks, createTinTownWestEnd,
  WEST_END, WEST_FENCE, TIN_TOWN_ROADS} from '../src/world/tin-town-shacks.js';
import {tinTownGateFor, tinTownGateSolids, TIN_TOWN_GATE} from '../src/world/tin-town-gate.js';
import {SCABLANDS_SOLIDS, createSolidGrid, WHEEL_HEIGHT} from '../src/world/scablands-solids.js';
import {ROAD_NET, EAST_ROAD, distanceToNet} from '../src/world/scablands-road.js';
import {TOWN_PEOPLE, TOWN_BACKGROUND, WALKER_COMPANIONS} from '../src/world/open/content/people-town.js';
import {EXILE_BARRICADES} from '../src/world/tin-town-exile-places.js';
import {TIN_TOWN_WALK} from '../src/world/tin-town-walk-outlines.js';
import {sweepObstacle} from '../src/collision.js';
import {tinTownYards, createTinTownYards, townWalks, YARDS, drawnTownGround} from '../src/world/tin-town-yards.js';
import {tinTownDoors} from '../src/world/tin-town-shacks.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const centre = LAND.at('tin-town');
const town = (east, south) => LAND.at('tin-town', east, south);
const westEnd = tinTownWestEnd(), oldBlocks = tinTownLayout().clusters;
// The job lines into the town, as pairs of points.
const JOB_LINES = TIN_TOWN_ROADS.map(([[ax, az], [bx, bz]]) => [{x: ax, z: az}, {x: bx, z: bz}]);
const isWestEnd = id => /^tin-town-cluster-(\d+)-slot-/.exec(id)?.[1] > oldBlocks.length || /^tin-town-fence-west-/.test(id);
const segment = (x, z, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz, t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
};
const rectToPoint = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
const rectToRect = (a, b) => Math.hypot(Math.max(a.x0 - b.x1, 0, b.x0 - a.x1), Math.max(a.z0 - b.z1, 0, b.z0 - a.z1));
// A solid's own footprint as an upright rectangle round it (a turned box is taken at its widest).
const footprint = solid => {
  const c = Math.abs(Math.cos(solid.heading || 0)), s = Math.abs(Math.sin(solid.heading || 0));
  const hx = solid.halfX * c + solid.halfZ * s, hz = solid.halfX * s + solid.halfZ * c;
  return {x0: solid.x - hx, x1: solid.x + hx, z0: solid.z - hz, z1: solid.z + hz};
};
// How far a point is from a solid's box as it stands, turned (its x runs along (cos h, -sin h)).
const boxToPoint = (solid, x, z) => {
  const dx = x - solid.x, dz = z - solid.z, c = Math.cos(solid.heading || 0), s = Math.sin(solid.heading || 0);
  if (solid.shape === 'ellipse') return Math.max(0, Math.hypot(dx, dz) - Math.max(solid.halfX, solid.halfZ));
  return Math.hypot(Math.max(Math.abs(dx * c - dz * s) - solid.halfX, 0), Math.max(Math.abs(dx * s + dz * c) - solid.halfZ, 0));
};
// Points along a rectangle's edges, a metre apart.
const edge = r => {
  const out = [];
  for (let x = r.x0; x <= r.x1 + 1e-9; x += 1) out.push([x, r.z0], [x, r.z1]);
  for (let z = r.z0; z <= r.z1 + 1e-9; z += 1) out.push([r.x0, z], [r.x1, z]);
  return out;
};

// Every point the game names within 100 m of Tin Town: what the modules under src/world export (anything with x and z, and every
// ['tin-town', east, south] row), the offsets written as at('tin-town', east, south) in their text, and the world positions written
// out as numbers (the raid's entries, the mission board's places). The West End's own rows are left out: they are what is checked.
async function townSpots() {
  const spots = new Map(), seen = new Set();
  const add = (x, z, from) => {
    if (Math.hypot(x - centre.x, z - centre.z) > 100) return;
    const key = x.toFixed(2) + ',' + z.toFixed(2);
    if (!spots.has(key)) spots.set(key, {x, z, from});
  };
  const walk = (value, from, depth) => {
    if (!value || typeof value !== 'object' || depth > 6 || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      if (value.length === 3 && value[0] === 'tin-town' && typeof value[1] === 'number') add(centre.x + value[1], centre.z + value[2], from);
      for (const item of value) walk(item, from, depth + 1);
      return;
    }
    if (typeof value.x === 'number' && typeof value.z === 'number') add(value.x, value.z, from);
    for (const [key, item] of Object.entries(value)) walk(item, from + '.' + key, depth + 1);
  };
  const files = [];
  const list = dir => { for (const name of readdirSync(dir)) { const path = join(dir, name); if (statSync(path).isDirectory()) list(path); else if (name.endsWith('.js')) files.push(path); } };
  list(join(ROOT, 'src/world'));
  files.push(join(ROOT, 'src/story/mission-board-places.js'));
  // The shacks' own module and the solids built from it hold the West End itself; the walking outlines hold no places.
  const skip = /tin-town-shacks\.js$|scablands-solids\.js$|walk-outlines\.js$/;
  for (const file of files.filter(file => !skip.test(file))) {
    const name = relative(ROOT, file).replaceAll('\\', '/'), text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/at\('tin-town', *(-?[0-9.]+), *(-?[0-9.]+)\)/g)) add(centre.x + +m[1], centre.z + +m[2], name);
    for (const m of text.matchAll(/\b(5[89][0-9]{2}|60[0-9]{2}|61[0-4][0-9])(\.[0-9]+)?, *(-?[0-9]{1,3}(\.[0-9]+)?)\b/g)) add(+(m[1] + (m[2] ?? '')), +m[3], name);
    let module = null;
    try { module = await import('../' + name); } catch { module = null; }
    if (module) for (const [key, value] of Object.entries(module)) if (typeof value !== 'function') walk(value, name + ':' + key, 0);
  }
  const own = [...westEnd.clusters.flatMap(cluster => cluster.slots), ...tinTownWestFence(), ...SCABLANDS_SOLIDS.filter(solid => isWestEnd(solid.id))];
  return [...spots.values()].filter(spot => !own.some(row => Math.abs(row.x - spot.x) < .01 && Math.abs(row.z - spot.z) < .01));
}

// The townspeople's walks: each track's stops in order, the last back to the first.
const walks = [];
for (const person of [...TOWN_PEOPLE, ...TOWN_BACKGROUND, ...WALKER_COMPANIONS]) for (const routine of Object.values(person.routine)) {
  if (routine?.kind !== 'track') continue;
  const stops = routine.stops.map(stop => LAND.at(stop.at[0], stop.at[1], stop.at[2]));
  stops.forEach((stop, index) => walks.push([stop, stops[(index + 1) % stops.length]]));
}

test('the West End is three blocks of 25 shacks, numbered after the six old blocks', () => {
  assert.equal(oldBlocks.length, 6, 'the six old blocks stand as they were');
  assert.equal(tinTownLayout().shacks, 45, 'with their 45 shacks');
  assert.deepEqual(westEnd.clusters.map(cluster => [cluster.index, cluster.name]),
    [[6, 'The Gate Stacks'], [7, 'The West Row'], [8, 'The Ridge Row']]);
  assert.equal(westEnd.shacks, 25, 'the West End holds 25 shacks');
  for (const cluster of westEnd.clusters) {
    const spec = WEST_END[cluster.index - oldBlocks.length];
    assert.deepEqual([cluster.centre.x - centre.x, cluster.centre.z - centre.z], [...spec.at], `${cluster.name} stands where the card puts it`);
    assert.equal(cluster.slots.length, spec.cols * spec.rows);
    // Every stack in a block faces its street: the row's side, as the card's table says.
    for (const slot of cluster.slots) assert.equal(slot.facing, spec.faces[Math.floor(slot.slot / spec.cols)]);
  }
});

test("every West End block keeps the card's rules: inside the town, clear of everything the story and the town already use", async () => {
  const spots = await townSpots();
  assert.ok(spots.length > 200, `the named places are read from the game's files (${spots.length})`);
  // The places the card names by hand are among them, so the reading found what it has to.
  for (const [east, south, what] of [[-16, 84, 'the mission board'], [-7.5, -44.75, "the Hold the Wall cabinet's shed"], [25, 3, 'the hearth']]) {
    const at = LAND.at('tin-town', east, south);
    assert.ok(spots.some(spot => Math.hypot(spot.x - at.x, spot.z - at.z) < 4), `${what} is among the named places`);
  }
  const others = SCABLANDS_SOLIDS.filter(solid => !isWestEnd(solid.id) && Math.hypot(solid.x - centre.x, solid.z - centre.z) < 140);
  const blocks = westEnd.clusters;
  for (const block of blocks) {
    const r = block.rect, label = block.name, corners = [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]];
    const far = Math.max(...corners.map(([x, z]) => Math.hypot(x - centre.x, z - centre.z)));
    assert.ok(far <= 82, `${label}: every corner is within 82 m of the centre (${far.toFixed(1)} m)`);
    for (const old of oldBlocks) assert.ok(rectToRect(old.rect, r) >= 8, `${label}: 8 m from old block ${old.index + 1} (${rectToRect(old.rect, r).toFixed(1)} m)`);
    for (const other of blocks) if (other !== block) assert.ok(rectToRect(other.rect, r) >= 8, `${label}: 8 m from ${other.name}`);
    for (const solid of others) assert.ok(rectToRect(footprint(solid), r) >= 4, `${label}: 4 m from ${solid.id} (${rectToRect(footprint(solid), r).toFixed(1)} m)`);
    for (const spot of spots) assert.ok(rectToPoint(r, spot.x, spot.z) >= 4, `${label}: 4 m from ${spot.from} at ${(spot.x - centre.x).toFixed(1)}, ${(spot.z - centre.z).toFixed(1)}`);
    for (const [a, b] of walks) for (const [x, z] of edge(r)) assert.ok(segment(x, z, a, b) >= 2.5, `${label}: 2.5 m off the townspeople's walks`);
    for (const [x, z] of edge(r)) {
      for (const [a, b] of JOB_LINES) assert.ok(segment(x, z, a, b) >= 11, `${label}: 11 m from a job line at ${(x - centre.x).toFixed(0)}, ${(z - centre.z).toFixed(0)}`);
      assert.ok(distanceToNet(x, z, ROAD_NET) >= 18, `${label}: 18 m from the centre line of every road (${distanceToNet(x, z, ROAD_NET).toFixed(1)} m)`);
    }
    let low = Infinity, high = -Infinity;
    for (let x = r.x0; x <= r.x1; x += 1) for (let z = r.z0; z <= r.z1; z += 1) { low = Math.min(low, ground(x, z)); high = Math.max(high, ground(x, z)); }
    assert.ok(high - low <= 1.5, `${label}: the ground under it is level to 1.5 m (${(high - low).toFixed(2)} m)`);
  }
});

test('the open west fence stands 91 m out, open where the roads come in, worn, and solid where it stands', () => {
  const sheets = tinTownWestFence(), standing = sheets.filter(sheet => sheet.state === 'standing' || sheet.state === 'leaning');
  const count = state => sheets.filter(sheet => sheet.state === state).length;
  assert.ok(sheets.length > 40 && standing.length > sheets.length / 2, `most of its ${sheets.length} sheets stand (${standing.length})`);
  for (const state of ['fallen', 'leaning', 'gone']) assert.ok(count(state) > 0, `some sheets are ${state}`);
  assert.ok(count('fallen') + count('gone') < sheets.length / 4, 'a quarter at most is down or gone');
  // It is not the ring fence: the Ash Men's wall entries come from that list, which keeps its own sheets.
  const ring = tinTownFence();
  assert.ok(sheets.every(sheet => ring.every(other => Math.hypot(other.x - sheet.x, other.z - sheet.z) > .5)), 'no west sheet is a ring sheet');
  for (const sheet of sheets) {
    const out = Math.hypot(sheet.x - centre.x, sheet.z - centre.z);
    // From the gate's west wing (77 m out) to the 91 m line, and on to the ring fence's last sheet (88 m).
    assert.ok(out > 76 && out < WEST_FENCE.radius + .5, `a sheet stands ${out.toFixed(1)} m out`);
    for (const [a, b] of JOB_LINES) assert.ok(segment(sheet.x, sheet.z, a, b) >= WEST_FENCE.roadClear, 'no sheet stands within 12.5 m of a job line');
  }
  // The exile's barricades close the west from inside it: none of the fence's solids crosses one.
  const solids = SCABLANDS_SOLIDS.filter(solid => /^tin-town-fence-west-/.test(solid.id));
  assert.ok(solids.length > 10, `the fence's runs are solid (${solids.length})`);
  for (const barricade of EXILE_BARRICADES) for (const solid of solids) {
    const a = footprint(solid), b = footprint(barricade);
    assert.ok(rectToRect(a, b) > 0 || Math.hypot(solid.x - barricade.x, solid.z - barricade.z) > 3, `${solid.id} keeps off ${barricade.id}`);
  }
  // Every standing or leaning sheet is inside a solid run; no run is a lone sheet or two between gaps.
  const inside = (solid, x, z) => { const c = Math.cos(solid.heading), s = Math.sin(solid.heading), dx = x - solid.x, dz = z - solid.z;
    return Math.abs(dx * c - dz * s) <= solid.halfX + .05 && Math.abs(dx * s + dz * c) <= solid.halfZ + .05; };
  for (const sheet of standing) assert.ok(solids.some(solid => inside(solid, sheet.x, sheet.z)), `the ${sheet.state} sheet at ${(sheet.x - centre.x).toFixed(0)}, ${(sheet.z - centre.z).toFixed(0)} is solid`);
  const runs = [];
  sheets.forEach((sheet, index) => { const previous = sheets[index - 1]; if (previous && Math.hypot(sheet.x - previous.x, sheet.z - previous.z) < 2.2) runs.at(-1).push(sheet); else runs.push([sheet]); });
  for (const run of runs) assert.ok(run.length >= WEST_FENCE.shortestRun, `a run of ${run.length} sheets stands between two gaps`);
  // Ridge Lane's way in, West Street's and the way from the Ridge Road down to the gate are open: a car drives each from 40 m outside to 40 m inside the fence.
  const grid = createSolidGrid(solids);
  const way = WEST_FENCE.way.map(({east, south}) => town(east, south));
  for (const sheet of sheets) assert.ok(segment(sheet.x, sheet.z, ...way) >= WEST_FENCE.wayClear, 'no sheet stands within 8 m of the way from the Ridge Road to the gate');
  for (const [a, b] of [...JOB_LINES, way]) {
    const crossing = sheets.length && (() => { for (let t = 0; t <= 1; t += .002) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (Math.abs(Math.hypot(x - centre.x, z - centre.z) - WEST_FENCE.radius) < .3) return {x, z}; } return null; })();
    if (!crossing) continue;
    const heading = Math.atan2(b.x - a.x, b.z - a.z), along = {x: Math.sin(heading), z: Math.cos(heading)};
    const start = {x: crossing.x - along.x * 40, z: crossing.z - along.z * 40}, end = {x: crossing.x + along.x * 40, z: crossing.z + along.z * 40};
    const hits = grid.near(start.x, start.z, end.x, end.z, 6).filter(solid => sweepObstacle(start, end, solid, heading));
    assert.deepEqual(hits.map(solid => solid.id), [], 'a job line runs through the fence without meeting it');
  }
});

test('the gate stands where the story needs it, a car goes through it, and each post and wing stops a car', () => {
  const {gate, posts} = tinTownGateFor(LAND), at = LAND.at('tin-town', -25, 62);
  assert.deepEqual([gate.x, gate.z], [at.x, at.z], 'the gate is 25 m west and 62 m south of the centre');
  assert.deepEqual([TIN_TOWN_GATE.x, TIN_TOWN_GATE.z], [gate.x, gate.z], 'the story reads the same gate');
  assert.equal(gate.opening, 9);
  assert.deepEqual(posts.map(post => post.side), ['left', 'right']);
  // The East Road ends inside the gate and its last stretch runs through the opening.
  const end = EAST_ROAD.points.at(-1);
  assert.ok(Math.abs(end.x - gate.x) < .01 && end.z < gate.z, 'the East Road ends inside the gate');
  const gateSolids = tinTownGateSolids(LAND);
  for (const solid of gateSolids) assert.ok(SCABLANDS_SOLIDS.some(row => row.id === solid.id && row.x === solid.x && row.z === solid.z), `${solid.id} is in the land's solids`);
  const grid = createSolidGrid(SCABLANDS_SOLIDS), north = Math.atan2(gate.through.x, gate.through.z);
  // Straight through the middle, from 12 m before the gate to 50 m beyond it: nothing is met.
  for (const off of [-2, 0, 2]) {
    const start = {x: gate.x + off, z: gate.z + 12}, finish = {x: gate.x + off, z: gate.z - 50};
    const hits = grid.near(start.x, start.z, finish.x, finish.z, 6).filter(solid => sweepObstacle(start, finish, solid, north));
    assert.deepEqual(hits.map(solid => solid.id), [], `a car ${off} m off the middle drives through the gate`);
  }
  // At each post and at the middle of each wing: the car meets it first, before anything else.
  for (const solid of gateSolids) {
    const start = {x: solid.x, z: solid.z + 12}, finish = {x: solid.x, z: solid.z - 12};
    const hits = grid.near(start.x, start.z, finish.x, finish.z, 6).map(row => ({row, hit: sweepObstacle(start, finish, row, north)})).filter(row => row.hit).sort((a, b) => a.hit.t - b.hit.t);
    assert.equal(hits[0]?.row.id, solid.id, `a car driven at ${solid.id} is stopped by it`);
  }
  // Nothing of the West End stands in the gate's way in or out: 12 m before it to 50 m beyond, the opening and 6 m each side.
  const way = {x0: gate.x - gate.opening / 2 - 6, x1: gate.x + gate.opening / 2 + 6, z0: gate.z - 50, z1: gate.z + 12};
  for (const solid of SCABLANDS_SOLIDS.filter(row => isWestEnd(row.id))) assert.ok(rectToRect(footprint(solid), way) > 0, `${solid.id} keeps out of the gate's way`);
  for (const block of westEnd.clusters) assert.ok(rectToRect(block.rect, way) > 0, `${block.name} keeps out of the gate's way`);
  // The gap between the gate's east wing and the ring fence's south end stays open: the exile closes it with its own barricade.
  assert.ok(EXILE_BARRICADES.some(row => row.id.startsWith('exile-east-join')), 'the exile still closes the east gap');
});

test('the West End is drawn as one group of a few meshes with the scrap wear, its windows light after the old six, and it is solid below a roof', () => {
  const group = createTinTownWestEnd(), old = createTinTownShacks([]);
  group.updateMatrixWorld(true);
  const meshes = []; group.traverse(node => { if (node.isMesh) meshes.push(node); });
  assert.equal(group.name, 'Tin Town west end');
  assert.equal(group.userData.shacks.length, 25);
  assert.ok(meshes.length <= 12, `${meshes.length} meshes`);
  assert.ok(group.userData.triangles < 30000, `${group.userData.triangles} triangles`);
  assert.ok(meshes.some(mesh => typeof mesh.material.onBeforeCompile === 'function' && /sheet/.test(mesh.name)), 'the sheet wears the scrap look');
  const windows = meshes.filter(mesh => /lit windows/.test(mesh.name)).map(mesh => mesh.name);
  assert.deepEqual(windows, ['Tin Town lit windows, cluster 7', 'Tin Town lit windows, cluster 8', 'Tin Town lit windows, cluster 9']);
  assert.equal(old.userData.shacks.length, 45, 'the old group still draws 45 shacks');
  // The drawn fence is the fence the solids are built from: every sheet but the gone ones.
  assert.equal(group.userData.fence.length, tinTownWestFence().filter(sheet => sheet.state !== 'gone').length);
  assert.ok(group.userData.chimneys.length >= 1, 'a chimney or two smokes in the West End');
  // Below 2 m off the ground (a car's roof), every drawn point of a stack (not washing on a line, not light) is inside its block's solids.
  const solids = tinTownSolids().filter(solid => /^tin-town-cluster-(7|8|9)-slot-/.test(solid.id));
  const v = new THREE.Vector3();
  let outside = 0, checked = 0;
  for (const mesh of meshes) {
    if (mesh.userData.walkThrough || /lit windows/.test(mesh.name)) continue;
    const position = mesh.geometry.attributes.position;
    for (let index = 0; index < position.count; index++) {
      v.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      if (!westEnd.clusters.some(block => rectToPoint(block.rect, v.x, v.z) === 0) || v.y - ground(v.x, v.z) > 2) continue;
      checked++;
      if (!solids.some(solid => Math.abs(v.x - solid.x) <= solid.halfX + .05 && Math.abs(v.z - solid.z) <= solid.halfZ + .05)) outside++;
    }
  }
  assert.ok(checked > 1000, `the stacks are drawn below a roof's height (${checked} points)`);
  assert.equal(outside, 0, `every point of a stack below 2 m is inside its solid (${outside} of ${checked} outside)`);
  group.userData.dispose(); old.userData.dispose();
});

test('the walking outlines hold the West End', () => {
  for (const block of westEnd.clusters) {
    const r = block.rect, cells = TIN_TOWN_WALK.filter(([state, x0, , z0, x1, , z1]) => state === 'town' &&
      (x0 + x1) / 8 > r.x0 && (x0 + x1) / 8 < r.x1 && (z0 + z1) / 8 > r.z0 && (z0 + z1) / 8 < r.z1);
    assert.ok(cells.length > 20, `${block.name}: a person on foot meets its stacks (${cells.length} boxes)`);
  }
});

// Round 2 (the card's "The ground inside the fence"): trodden paths where the town walks, and low scrap along the walls and the west fence.
const yards = tinTownYards(), allBlocks = [...oldBlocks, ...westEnd.clusters];
const well = town(YARDS.well.east, YARDS.well.south);

test('the trodden paths go where the town walks, inside the fence, and are paint on the ground', () => {
  const kinds = new Set(yards.paths.map(path => path.kind));
  for (const kind of ['street', 'walk', 'lane', 'door', 'well']) assert.ok(kinds.has(kind), `there are ${kind} paths`);
  for (const path of yards.paths) for (const point of path.points)
    assert.ok(Math.hypot(point.x - centre.x, point.z - centre.z) <= YARDS.inside + .01, `a ${path.kind} path stays inside the fence`);
  // Each townsperson's leg inside the fence is trodden, and each job line through the town is a street.
  const legsInside = townWalks().filter(([a, b]) => [a, b].some(p => Math.hypot(p.x - centre.x, p.z - centre.z) < YARDS.inside - 1));
  for (const [a, b] of legsInside) {
    const middle = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2};
    if (Math.hypot(middle.x - centre.x, middle.z - centre.z) < YARDS.middle || Math.hypot(middle.x - centre.x, middle.z - centre.z) > YARDS.inside) continue;
    assert.ok(yards.paths.some(path => path.kind === 'walk' && path.points.some(p => Math.hypot(p.x - middle.x, p.z - middle.z) < 1)), 'a walk leg is trodden');
  }
  for (const [a, b] of JOB_LINES) {
    const inside = [.25, .5, .75].map(t => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t}))
      .filter(p => Math.hypot(p.x - centre.x, p.z - centre.z) > YARDS.middle + 1 && Math.hypot(p.x - centre.x, p.z - centre.z) < YARDS.inside - 1);
    for (const p of inside) assert.ok(yards.paths.some(path => path.kind === 'street' && path.points.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1)), 'a job line is a street');
  }
  // Every ground-floor door, old and new, has its path, and every block has a path to the well.
  const doors = tinTownDoors();
  assert.equal(doors.length, 42, 'the 42 ground-floor shacks of the nine blocks');
  for (const door of doors) assert.ok(yards.paths.some(path => path.kind === 'door' && Math.hypot(path.points[0].x - door.deck.x, path.points[0].z - door.deck.z) < .5),
    `block ${door.cluster + 1}, slot ${door.slot + 1}: a path from its door`);
  const wells = yards.paths.filter(path => path.kind === 'well');
  for (const block of allBlocks) {
    const nearWell = rectToPoint(block.rect, well.x, well.z) < YARDS.well.apron + 4;
    assert.ok(nearWell || wells.some(path => rectToPoint(block.rect, path.points[0].x, path.points[0].z) < 3), `${block.name ?? 'old block ' + (block.index + 1)}: a path to the well`);
  }
  for (const path of wells) assert.ok(Math.abs(Math.hypot(path.points.at(-1).x - well.x, path.points.at(-1).z - well.z) - YARDS.well.apron) < .1, 'a well path ends at the pump\'s worn patch');
  // Drawn: one see-through mesh that lies on the ground, writes no depth, and is walked over.
  const group = createTinTownYards(), paths = group.getObjectByName('Tin Town trodden paths');
  assert.ok(paths.material.transparent && !paths.material.depthWrite && paths.userData.walkThrough, 'the paths are paint on the ground');
  const p = paths.geometry.attributes.position;
  for (let index = 0; index < p.count; index++) assert.ok(Math.abs(p.getY(index) - drawnTownGround(p.getX(index), p.getZ(index)) - .05) < .01, 'the paths lie on the drawn ground');
  // Every face is turned up, whichever way its path runs, so none is culled from above.
  const normal = paths.geometry.attributes.normal;
  for (let index = 0; index < normal.count; index++) assert.ok(normal.getY(index) > .9, 'the paths face up');
  group.userData.dispose();
});

test('the scrap is low, clear of everything the story uses, not in the cars\' solids, and walked round on foot', async () => {
  // The named spots, without the solids' own centres (the scrap keeps off the solids themselves, below).
  const spots = (await townSpots()).filter(spot => !/SCABLANDS_SOLIDS/.test(spot.from));
  const scrap = yards.scrap, fence = scrap.filter(piece => piece.along === 'fence'), wall = scrap.filter(piece => piece.along === 'wall');
  assert.ok(scrap.length > 50, `there is scrap in the town (${scrap.length} pieces)`);
  assert.ok(fence.length >= 4, `scrap lies at the foot of the west fence (${fence.length})`);
  for (const block of westEnd.clusters) assert.ok(wall.filter(piece => rectToPoint(block.rect, piece.x, piece.z) === 0).length >= 3, `${block.name}: scrap along its walls`);
  const near = SCABLANDS_SOLIDS.filter(solid => Math.hypot(solid.x - centre.x, solid.z - centre.z) < 140);
  const way = WEST_FENCE.way.map(({east, south}) => town(east, south));
  for (const piece of scrap) {
    const label = `${piece.kind} at ${(piece.x - centre.x).toFixed(1)}, ${(piece.z - centre.z).toFixed(1)}`, r = piece.radius;
    assert.ok(piece.high <= YARDS.tallest && YARDS.tallest < WHEEL_HEIGHT, `${label}: under ${YARDS.tallest} m, below a wheel's height`);
    for (const spot of spots) assert.ok(Math.hypot(spot.x - piece.x, spot.z - piece.z) >= 3.5 + r, `${label}: 3.5 m from ${spot.from} at ${(spot.x - centre.x).toFixed(1)}, ${(spot.z - centre.z).toFixed(1)}`);
    for (const [a, b] of walks) assert.ok(segment(piece.x, piece.z, a, b) >= 2.5 + r, `${label}: 2.5 m off the townspeople's walks`);
    for (const [a, b] of JOB_LINES) assert.ok(segment(piece.x, piece.z, a, b) >= (piece.along === 'fence' ? 12.5 : 9) + r, `${label}: clear of a job line`);
    // The fence's scrap keeps out of the fence's gap for the way; the way's straight line crosses the Gate Stacks themselves, whose
    // scrap stays inside the block's outline with the block.
    if (piece.along === 'fence') assert.ok(segment(piece.x, piece.z, way[0], way[1]) >= 8 + r, `${label}: 8 m from the way from the Ridge Road to the gate`);
    for (const solid of near) assert.ok(boxToPoint(solid, piece.x, piece.z) >= r, `${label}: off ${solid.id}`);
    if (piece.along === 'wall') assert.ok(allBlocks.some(block => rectToPoint(block.rect, piece.x, piece.z) === 0), `${label}: inside a block's outline`);
    else {
      const out = Math.hypot(piece.x - centre.x, piece.z - centre.z);
      assert.ok(out > 86.5 && out < WEST_FENCE.radius, `${label}: at the inside foot of the west fence (${out.toFixed(1)} m out)`);
    }
  }
  assert.ok(!SCABLANDS_SOLIDS.some(solid => /^tin-town-yard/.test(solid.id)), 'none of it is in the cars\' solids');
  // Drawn: every point of the scrap under its height, and every piece above the ankle is in the walking outlines.
  const group = createTinTownYards(), v = new THREE.Vector3();
  group.updateMatrixWorld(true);
  let tallest = 0;
  for (const mesh of group.children) {
    if (mesh.name === 'Tin Town trodden paths') continue;
    assert.ok(!mesh.userData.walkThrough, `${mesh.name} is walked round`);
    const p = mesh.geometry.attributes.position;
    for (let index = 0; index < p.count; index++) { v.fromBufferAttribute(p, index); tallest = Math.max(tallest, v.y - drawnTownGround(v.x, v.z)); }
  }
  assert.ok(tallest <= YARDS.tallest + .02, `the drawn scrap stands under ${YARDS.tallest} m (${tallest.toFixed(2)} m)`);
  assert.ok(group.children.length <= 3 && group.userData.triangles < 30000, `a few meshes and a small cost (${group.children.length} meshes, ${group.userData.triangles} triangles)`);
  // The outlines are cut from the drawing, so whatever of the scrap stands above the ankle is in them; a piece 0.45 m high or more
  // stands above it wherever it lies (where the drawn ground dips below the walking ground at the fence, a low heap may not).
  for (const piece of scrap.filter(piece => piece.high >= .45)) {
    const covered = TIN_TOWN_WALK.some(([state, x0, , z0, x1, , z1]) => state === 'town' &&
      Math.max(x0 / 4 - piece.x, 0, piece.x - x1 / 4) < piece.radius && Math.max(z0 / 4 - piece.z, 0, piece.z - z1 / 4) < piece.radius);
    assert.ok(covered, `${piece.kind} at ${(piece.x - centre.x).toFixed(1)}, ${(piece.z - centre.z).toFixed(1)}: in the walking outlines`);
  }
  group.userData.dispose();
});
