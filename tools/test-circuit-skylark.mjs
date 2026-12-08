// WHEEL-COURSES: Skylark Downs, the course made for the steering wheel (docs/board/cards/WHEEL-COURSES.md "Design").
// The road's numbers, the corners that tighten and open, the braking point, the two crests, the scenery's distance
// from the road, the switch, and two drives through the real Duel rules with memory-only saves: a child's pace on
// Easy and the manifest's test driver. `--pace [easy|medium|hard]` adds a field check of six seeded races a level.
import assert from 'node:assert/strict';
import test from 'node:test';
import {SKYLARK_DOWNS, manifest} from '../src/circuits/skylark-downs.js';
import {buildTrackScript} from '../src/track-script.js';
import {Course} from '../src/course.js';
import {COURSE, DRIVE} from '../src/config.js';
import {CIRCUIT_MANIFESTS} from '../src/circuit-manifests.js';
import {circuitsEnabled} from '../src/circuits/index.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {COURSE_PRICES} from '../src/course-access.js';
import {normalizeKitPlacements} from '../src/track-kits.js';
import {driveCircuit} from './track-script-drive.mjs';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createTrackKits} from '../src/track-kits.js';
import {beechTreePlacements} from '../src/vegetation.js';
import {renderedGroundHeight} from '../src/rendered-ground.js';
import {buildEnvironment, disposeTree} from '../src/world.js';

const road = buildTrackScript(SKYLARK_DOWNS);
const course = new Course(SKYLARK_DOWNS, 1989);
const named = name => road.pieces.find(piece => piece.name === name);
const kmh = worldSpeed => worldSpeed / DRIVE.mphToWorld * 1.609344;
const curve = s => {
  const p = ((s % road.length) + road.length) % road.length, i = Math.min(road.count - 1, Math.floor(p / road.step)), u = p / road.step - i;
  return road.samples[i].curvature * (1 - u) + road.samples[i + 1].curvature * u;
};
const NAMES = ['Paddock Straight', 'Hilltop', 'Hedgerow 1', 'Hedgerow 2', 'Hedgerow 3', 'Hedgerow 4', 'Skylark 1', 'Skylark 2',
  'Skylark 3', 'Downs Straight', 'The Drop', 'Dew Pond', 'Long Acre 1', 'Long Acre 2', 'Long Acre 3', 'Mast Rise', 'Beacon', 'Farm Bend'];
// The corners whose inside must stay open, so the road ahead shows across them.
const LONG_ACRE_END = road.pieces.find(piece => piece.name === 'Long Acre 3').s1;
const OPEN_INSIDE = ['Skylark 1', 'Skylark 2', 'Skylark 3', 'Dew Pond', 'Long Acre 1', 'Long Acre 2', 'Long Acre 3', 'Beacon'];

test('the road: 22 pieces, 4.79 km, clockwise, closed with changes too small to see', () => {
  assert.equal(road.closed, true);
  assert.equal(road.pieces.length, 22);
  assert.ok(Math.abs(road.length - 4794.4) < 1, `length ${road.length}`);
  assert.equal(road.report.turnSumDeg, -360, 'clockwise');
  assert.equal(road.report.turnAdjustDeg, 0);
  assert.ok(road.report.straightChanges.every(change => Math.abs(change.percent) < .01), 'the drawn plan closes as drawn');
  assert.deepEqual(road.pieces.filter(piece => piece.name).map(piece => piece.name), NAMES);
  assert.deepEqual(road.report.tightestRadius, {radius: 30, name: 'Dew Pond', index: 13});
  // The steepest metre is the face of the Mast Rise crest (about 11%); the climbs and falls between stay under 7%.
  assert.ok(road.report.highestGradePercent < 11, `steepest ${road.report.highestGradePercent}%`);
  assert.equal(road.pieceAt(road.report.highestGradeAt).name, 'Mast Rise');
  for (let s = 0; s < road.length; s += 2) {
    const piece = road.pieceAt(s);
    if (piece.crest && Math.abs(s - (piece.s0 + piece.s1) / 2) < 40) continue;
    assert.ok(Math.abs(road.heightAt(s + 1) - road.heightAt(s - 1)) / 2 < .07, `grade under 7% at ${s}`);
  }
  for (const piece of road.pieces) assert.equal(piece.walls, 'none', `${piece.name}: barriers stand beyond the run-off, no walls at the edge`);
  for (let s = 0; s < road.length; s += 2) assert.ok(road.halfWidthAt(s) >= 7.5 - 1e-9, `15 m wide or more at ${s}`);
  assert.equal(road.halfWidthAt(named('Downs Straight').s0 + 200), 8, 'the long straight is 16 m wide');
  assert.equal(SKYLARK_DOWNS.stage, 23);
  assert.equal(SKYLARK_DOWNS.laps, 3);
  assert.equal(SKYLARK_DOWNS.grandPrixLaps, 3);
  assert.equal(SKYLARK_DOWNS.fieldSize, 8);
  assert.ok(SKYLARK_DOWNS.noCombat && SKYLARK_DOWNS.noTraffic && SKYLARK_DOWNS.airborne);
  assert.ok(Object.isFrozen(SKYLARK_DOWNS));
  // The same road every build, whatever the seed.
  assert.equal(new Course(SKYLARK_DOWNS, 7).samples.length, course.samples.length);
  assert.deepEqual(new Course(SKYLARK_DOWNS, 7).samples.at(-200), course.samples.at(-200));
});

test('Skylark tightens and Long Acre opens, one corner each, never straightening between radii', () => {
  for (const [first, last, tightens] of [['Skylark 1', 'Skylark 3', true], ['Long Acre 1', 'Long Acre 3', false]]) {
    const a = named(first), b = named(last);
    assert.ok(a.flow && named(first.replace(/1$/, '2')).flow && !b.flow, `${first}: joined by flow`);
    let previous = Math.abs(curve(a.arcStart + road.step));
    for (let s = a.arcStart + road.step; s <= b.arcEnd - road.step; s += 1) {
      const k = Math.abs(curve(s));
      assert.ok(k >= 1 / Math.max(a.radius, b.radius) * .99, `${first}: still turning at ${s.toFixed(0)}`);
      assert.ok(tightens ? k >= previous - 1e-6 : k <= previous + 1e-6, `${first}: ${tightens ? 'tightens' : 'opens'} at ${s.toFixed(0)}`);
      previous = k;
    }
    // The computer's racing line takes it as one corner: one swing in to a single apex in the tightest turn and
    // out again, its speed falling through Skylark and rising all the way out of Long Acre.
    const line = course.racingLine, middle = piece => (piece.arcStart + piece.arcEnd) / 2;
    const tightest = tightens ? b : a, apex = tightest.s0 + (tightest.s1 - tightest.s0) * .55;
    for (let s = a.s0 + 1; s <= b.s1; s += 1) {
      const inward = (line.offsetAt(s) - line.offsetAt(s - 1)) * a.dir;
      if (Math.abs(s - apex) > road.step) assert.ok(s < apex ? inward >= -1e-9 : inward <= 1e-9, `${first}: one swing of the line, at ${s.toFixed(0)}`);
    }
    const speeds = [a.index, a.index + 1, b.index].map(i => line.speedAt(middle(road.pieces[i])));
    assert.ok(tightens ? speeds[0] > speeds[1] && speeds[1] > speeds[2] : speeds[0] < speeds[1] && speeds[1] < speeds[2],
      `${first}: speeds ${speeds.map(v => kmh(v).toFixed(0)).join(', ')} km/h`);
    if (!tightens) for (let s = apex + 10; s < b.s1 + 100; s += 2)
      assert.ok(line.speedAt(s) >= line.speedAt(s - 2) - 1e-6, `Long Acre: the line never lifts on the way out (${s.toFixed(0)})`);
  }
});

test('the braking point: a kilometre of straight downhill into Dew Pond, boards at 150, 100 and 50 m', () => {
  const downs = named('Downs Straight'), drop = named('The Drop'), dew = named('Dew Pond');
  assert.equal(downs.s1, drop.s0); assert.equal(drop.s1, dew.s0);
  assert.ok(dew.s0 - named('Skylark 3').s1 >= 1000, 'more than a kilometre of straight road');
  assert.ok(road.heightAt(dew.s0) < road.heightAt(drop.s0) - 15, 'The Drop falls into the valley');
  assert.deepEqual(road.boards.filter(board => board.piece === dew.index).map(board => board.distance), [150, 100, 50]);
  for (const piece of [named('Hilltop'), named('Farm Bend')])
    assert.deepEqual(road.boards.filter(board => board.piece === piece.index).map(board => board.distance), [150, 100, 50], piece.name);
  assert.equal(road.boards.length, 9, 'boards only where the card puts them');
  // On the reference line the car arrives at the top of its speed and leaves Dew Pond under 100 km/h: the
  // biggest single stop of the lap.
  const line = course.racingLine;
  let top = 0, slowest = Infinity;
  for (let s = drop.s0; s < drop.s1; s++) top = Math.max(top, line.speedAt(s));
  for (let s = dew.s0; s < dew.s1; s++) slowest = Math.min(slowest, line.speedAt(s));
  assert.ok(kmh(top) > 300 && kmh(slowest) < 100, `${kmh(top).toFixed(0)} to ${kmh(slowest).toFixed(0)} km/h`);
  for (const piece of road.pieces.filter(item => item.kind === 'turn' && item !== dew)) {
    let low = Infinity;
    for (let s = piece.s0; s < piece.s1; s++) low = Math.min(low, line.speedAt(s));
    assert.ok(low > slowest, `${piece.name}: slower than Dew Pond`);
  }
});

test('the crests stand on straight road, with room to land before the next corner', () => {
  for (const [name, height, next] of [['Downs Straight', 1.2, 'Dew Pond'], ['Mast Rise', 1.2, 'Beacon']]) {
    const piece = named(name), top = (piece.s0 + piece.s1) / 2;
    assert.equal(piece.kind, 'straight');
    assert.equal(piece.crest, height);
    for (let s = top - 40; s <= top + 40; s += 2) assert.ok(Math.abs(curve(s)) < 1e-6, `${name}: straight over the crest`);
    assert.ok(named(next).s0 - top >= 120, `${name}: ${(named(next).s0 - top).toFixed(0)} m from the crest to ${next}`);
  }
});

test('scenery stands clear of the road, its run-off and the insides of the long corners', () => {
  const rows = SKYLARK_DOWNS.kitPlacements;
  assert.equal(normalizeKitPlacements(course, rows).length, rows.length, 'every row places');
  const ids = new Set(rows.map(row => row.id));
  assert.deepEqual([...ids].sort(), ['armco', 'braking-board-100', 'braking-board-150', 'braking-board-50', 'drystone-wall',
    'grandstand', 'hedge-row', 'marshal-post', 'pit-garage', 'start-gantry', 'tyre-wall'], 'existing kits only');
  for (const row of rows) {
    if (row.id === 'start-gantry') { assert.equal(row.s, 0); continue; }
    const clear = Math.abs(row.lateral) - road.halfWidthAt(row.s);
    if (row.id.startsWith('braking-board')) assert.ok(clear >= 2, 'boards stand beside the road');
    else assert.ok(clear >= 12.5, `${row.id} at ${row.s.toFixed(0)}: ${clear.toFixed(1)} m beyond the edge, past the 12 m run-off`);
  }
  for (const name of OPEN_INSIDE) {
    const piece = named(name);
    assert.ok(!rows.some(row => row.s >= piece.s0 && row.s <= piece.s1 && Math.sign(row.lateral) === piece.dir),
      `${name}: nothing built on the inside`);
  }
  // Trees: none within the run-off anywhere, none within 150 m inside the long corners, and none within 30 m inside
  // the tight ones (Hilltop, Farm Bend).
  for (const tree of course.features.trees) {
    const at = course.nearest(tree.x, tree.z), piece = road.pieceAt(at.s), out = Math.abs(at.lateral) - road.halfWidthAt(at.s);
    assert.ok(out >= 12, `${tree.id}: ${out.toFixed(1)} m beyond the edge`);
    if (piece.kind !== 'turn' || Math.sign(at.lateral) !== piece.dir) continue;
    if (OPEN_INSIDE.includes(piece.name)) assert.ok(out > 150, `${tree.id} on the inside of ${piece.name}`);
    if (piece.radius < 100) assert.ok(out > 30, `${tree.id} on the inside of ${piece.name}`);
  }
  // Dew Pond lies beside The Drop, clear of the road.
  const pond = SKYLARK_DOWNS.basins[0];
  assert.ok(Math.abs(pond.lateral) - pond.across - road.halfWidthAt(pond.s) > 40, 'the pond is well off the road');
  // The mast stands beyond the Mast Rise crest, on the right, where the road turns.
  const mast = SKYLARK_DOWNS.circuitLandmarks.find(item => item.id === 'downs-mast');
  assert.ok(mast.s > named('Mast Rise').s1 && mast.s < named('Beacon').s1 && mast.lateral < 0);
});

test('the downs: low round hills, beech woods with a few firs, hedges with broken tops', () => {
  // The course's own relief: from 20 m beyond the edge the alpine hills fall to a third, so no ground within 400 m
  // stands more than 35 m above its own road (84 m without it), and the road and its first 20 m are as they were.
  const alpine = new Course({...SKYLARK_DOWNS, relief: undefined}, 1989);
  let highest = 0, alpineHighest = 0;
  for (let s = 0; s < course.length; s += 10) for (const off of [-400, -250, -150, 150, 250, 400]) {
    highest = Math.max(highest, renderedGroundHeight(course, course.groundAt(s, off)) - course.groundAt(s, 0).y);
    alpineHighest = Math.max(alpineHighest, renderedGroundHeight(alpine, alpine.groundAt(s, off)) - alpine.groundAt(s, 0).y);
  }
  assert.ok(highest < 35 && alpineHighest > 70, `highest ground ${highest.toFixed(1)} m (alpine ${alpineHighest.toFixed(1)} m)`);
  assert.equal(course.features.mountains.length, 0, 'no peaks');
  for (let s = 0; s < course.length; s += 50) for (const out of [0, 12, 20])
    for (const side of [-1, 1]) {
      const off = side * (road.halfWidthAt(s) + out);
      assert.equal(course.groundAt(s, off).y, alpine.groundAt(s, off).y, `ground ${out} m out at ${s}`);
    }
  // Beech on the hills, a fir kept among every few: more than half the trees are beech, and between Ardennes' and
  // Eifel's counts of beech, so the drawing cost stays where theirs is.
  const beeches = beechTreePlacements(course), trees = course.features.trees.length;
  assert.ok(beeches.length >= 300 && beeches.length <= 450, `beeches ${beeches.length}`);
  assert.ok(beeches.length > 1.5 * (trees - beeches.length), `beeches ${beeches.length}, firs ${trees - beeches.length}`);
  for (const beech of beeches) assert.ok(Math.abs(beech.lateral) - road.halfWidthAt(beech.s) >= 16, 'beech beyond 16 m');
  // Hedges: every piece its own height and shade, with pieces missing, so the top is broken and the line has gaps.
  const hedges = SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'hedge-row');
  const heights = hedges.map(row => row.scale[1]), shades = new Set(hedges.map(row => row.bands[0][1].toFixed(2)));
  assert.ok(Math.max(...heights) - Math.min(...heights) > .4, 'hedge heights vary');
  assert.ok(shades.size > 15, `hedge shades ${shades.size}`);
  const mastHedge = hedges.filter(row => row.s > LONG_ACRE_END && row.s < named('Mast Rise').s1 && row.lateral > 0)
    .map(row => row.s).sort((a, b) => a - b);
  const steps = mastHedge.slice(1).map((s, i) => s - mastHedge[i]);
  assert.ok(steps.filter(step => step > 6 && step < 12).length >= 3, 'single pieces missing beside Mast Rise');
});

test('the pit lane shares the road surface, grip unchanged, and the start says THE DUEL once', async () => {
  assert.equal(SKYLARK_DOWNS.pitLane.roadSurface, true);
  assert.equal(SKYLARK_DOWNS.dampRoad, undefined, 'a dry road: no damp shader');
  assert.equal(SKYLARK_DOWNS.finishBanner, false);
  // Grip in the pit lane is asphalt with or without the shared surface.
  const plain = new Course({...SKYLARK_DOWNS, pitLane: {straight: 'Paddock Straight', side: 'right'}}, 1989), lane = course.pitLane;
  for (const s of [lane.entry + 20, lane.box, lane.exit - 20]) {
    const off = lane.offsetAt(s);
    assert.equal(course.gripKindAt(s, off), 'asphalt');
    assert.deepEqual(course.surfaceAt(s, off), plain.surfaceAt(s, off));
  }
  // The drawn world: the pit lane is drawn in the road's own material, and only the gantry kit spans the line.
  const context = new Proxy({measureText: text => ({width: String(text).length * 8}),
    createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}),
    getImageData: () => ({data: new Uint8ClampedArray(4)}), createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)})},
  {get: (target, key) => key in target ? target[key] : () => {}});
  const hadSelf = Object.getOwnPropertyDescriptor(globalThis, 'self'), hadDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const load = THREE.TextureLoader.prototype.load;
  globalThis.self ??= globalThis;
  const loader = new GLTFLoader(), worlds = [];
  // The kits load from their real files first; only the world's own canvas and texture reads are stood in for.
  const draw = async def => {
    const drawn = new Course(def, 1989);
    const kits = createTrackKits(drawn, {loadAsset: async path => {
      const bytes = readFileSync(new URL('../public' + path, import.meta.url));
      return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    }});
    assert.equal(await kits.ready, true, kits.error?.message);
    globalThis.document = {createElement: () => ({width: 0, height: 0, getContext: () => context})};
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    try {
      const world = buildEnvironment(drawn, {trackKits: kits});
      worlds.push([world, kits]);
      return world;
    } finally {
      THREE.TextureLoader.prototype.load = load;
      if (hadDocument) Object.defineProperty(globalThis, 'document', hadDocument); else delete globalThis.document;
    }
  };
  try {
    const world = await draw(SKYLARK_DOWNS), legacy = await draw({...SKYLARK_DOWNS, finishBanner: undefined});
    const pit = world.getObjectByName('pit-lane-road');
    let sharing = 0;
    world.traverse(node => { if (node.isMesh && node !== pit && node.material === pit.material) sharing++; });
    assert.ok(sharing >= 1 && pit.material.map, 'the pit lane is drawn in the textured road material');
    // The older banner stands on two 9 m posts: the legacy drawing has them, this course does not.
    const posts = group => { let n = 0; group.traverse(node => { const p = node.geometry?.parameters;
      if (node.isMesh && node.geometry.type === 'BoxGeometry' && p.width === .5 && p.height === 9) n++; }); return n; };
    assert.equal(posts(legacy) - posts(world), 2, 'no red banner over the gantry');
  } finally {
    for (const [world, kits] of worlds) { disposeTree(world); kits.dispose(); }
    if (hadSelf) Object.defineProperty(globalThis, 'self', hadSelf); else delete globalThis.self;
  }
});

test('behind its own switch: hidden from the game until it is turned on', () => {
  assert.equal(manifest.state, 'dev');
  assert.equal(manifest.flag, 'skylark-downs');
  assert.equal(manifest.price, 1800);
  assert.equal(COURSE_PRICES['skylark-downs'], 1800);
  assert.equal(manifest.grandPrix, true);
  assert.equal(manifest.releaseOrder, 17);
  assert.equal(CIRCUIT_MANIFESTS.filter(item => item.releaseOrder === 17).length, 1);
  assert.equal(CIRCUIT_MANIFESTS.at(-1).id, 'skylark-downs', 'last in release order');
  assert.ok(!COURSE.some(def => def.id === 'skylark-downs'), 'not in the ordinary game');
  const flags = overrides => createFeatureFlags({storage: null, qa: true, search: '', overrides});
  assert.ok(!circuitsEnabled(flags({})).some(def => def.id === 'skylark-downs'), 'off by default');
  assert.ok(circuitsEnabled(flags({'skylark-downs': true})).includes(SKYLARK_DOWNS), 'the switch shows it');
});

// Flights over a crest, measured in game seconds: where the car left the ground, where it landed, how long and how high.
function watchFlights(flights) {
  let open = null;
  return (state, duel) => {
    if (state.status !== 'racing') return;
    if (state.airborne && !open) open = {from: duel.course.phase(state.s), start: state.stageTimeSec, height: 0};
    if (open) open.height = Math.max(open.height, state.airHeight || 0);
    if (!state.airborne && open) {
      flights.push({...open, to: duel.course.phase(state.s), seconds: state.stageTimeSec - open.start});
      open = null;
    }
  };
}

test('a child on Easy finishes three laps with no crash, no reset and no jump', () => {
  const flights = [], watch = watchFlights(flights);
  let offRoad = 0;
  // Skill .65: the car keeps to about two thirds of the racing line's corner speeds, a child's pace.
  const run = driveCircuit(SKYLARK_DOWNS, {difficulty: 'casual', cpuDifficulty: 'easy', skill: .65, maxSeconds: 600,
    onTick: (state, duel) => {
      watch(state, duel);
      if (state.status === 'racing' && !duel.course.surfaceAt(state.s, state.lateral).road) offRoad++;
    }});
  assert.ok(run.completed && run.laps === 3, JSON.stringify(run));
  assert.equal(run.crashes, 0); assert.equal(run.boundaryResets, 0); assert.equal(run.checkpointResets, 0);
  assert.equal(run.finite, true);
  assert.ok(run.maxStuckSeconds < 1);
  assert.equal(offRoad, 0, 'keeps to the road all the way');
  assert.deepEqual(flights, [], 'the crests are felt, not jumped, at this pace');
  console.log(`child pace on Easy: ${run.timeSec.toFixed(1)} s, laps ${run.lapTimes.map(t => t.toFixed(1)).join(', ')}, ` +
    `top ${(run.topMph * 1.609344).toFixed(0)} km/h`);
});

test('the test driver laps clean; a crest lifts the car briefly and sets it down on straight road', () => {
  const flights = [], watch = watchFlights(flights);
  const run = driveCircuit(SKYLARK_DOWNS, {car: manifest.driver.car, difficulty: 'pro', cpuDifficulty: 'medium',
    skill: manifest.driver.skill, maxSeconds: 600, onTick: watch});
  assert.ok(run.completed && run.laps === 3, JSON.stringify(run));
  assert.equal(run.crashes, 0); assert.equal(run.boundaryResets, 0); assert.equal(run.checkpointResets, 0);
  for (const flight of flights) {
    const piece = road.pieceAt(flight.from);
    assert.ok(['Downs Straight', 'Mast Rise'].includes(piece.name), `a flight leaves only from a crest (${piece.name})`);
    assert.ok(flight.seconds <= .6, `${piece.name}: ${flight.seconds.toFixed(2)} s in the air`);
    assert.ok(flight.height <= .8, `${piece.name}: ${flight.height.toFixed(2)} m up`);
    assert.equal(road.pieceAt(flight.to).kind, 'straight', `${piece.name}: lands on straight road`);
    const next = road.pieces[piece.index + 1].kind === 'turn' ? road.pieces[piece.index + 1] : road.pieces[piece.index + 2];
    assert.ok(next.s0 - flight.to >= 80, `${piece.name}: lands ${(next.s0 - flight.to).toFixed(0)} m before ${next.name}`);
  }
  console.log(`test driver (${manifest.driver.car}, skill ${manifest.driver.skill}): ${run.timeSec.toFixed(1)} s, ` +
    `best lap ${run.bestLap.toFixed(1)} s, top ${(run.topMph * 1.609344).toFixed(0)} km/h; flights ` +
    flights.map(flight => `${road.pieceAt(flight.from).name} ${flight.seconds.toFixed(2)} s ${(flight.to - flight.from).toFixed(0)} m ` +
      `${flight.height.toFixed(2)} m`).join(', '));
});

// The field check is explicit because it is far longer than the rest: run with LINE_SKILL=.95 and
// --pace [easy|medium|hard]. Every computer car finishes every race; a computer crashes on its own (no other car
// within 9 m) at most once in six races a level.
if (process.argv.includes('--pace')) {
  test('the Grand Prix field races cleanly at every level', async () => {
    assert.equal(Number(process.env.LINE_SKILL), manifest.driver.skill, 'set LINE_SKILL to the manifest test-driver skill');
    const {runRace} = await import('./race-field-balance.mjs');
    const selected = process.argv[process.argv.indexOf('--pace') + 1];
    const levels = ['easy', 'medium', 'hard'].includes(selected) ? [selected] : ['easy', 'medium', 'hard'];
    // runRace adds the course to COURSE for the run: its switch is off.
    for (const cpuDifficulty of levels) {
      let own = 0, contacts = 0;
      for (let index = 0; index < 6; index++) {
        let seen = 0;
        const result = runRace(cpuDifficulty, index, {course: manifest.id, car: manifest.driver.car, fieldSize: SKYLARK_DOWNS.fieldSize - 1,
          onStep: duel => {
            const list = duel.state.field.stats.crashes;
            for (; seen < list.length; seen++) {
              if (list[seen].index < 0) continue;
              const car = duel.state.opponents[list[seen].index];
              const apart = other => Math.hypot(duel.relativeS(other.s, car.s) - car.s, (other.lateral - car.lateral) * 1.5);
              if ([duel.state, ...duel.state.opponents].some(other => other !== car && apart(other) < 9)) contacts++; else own++;
            }
          }});
        assert.equal(result.finished, SKYLARK_DOWNS.fieldSize - 1, `${cpuDifficulty} ${index}: the whole field finishes`);
        assert.ok(Number.isFinite(result.playerTime), `${cpuDifficulty} ${index}: the test driver finishes`);
      }
      console.log(JSON.stringify({cpuDifficulty, races: 6, ownCrashes: own, contacts}));
      assert.ok(own <= 1, `${cpuDifficulty}: ${own} computer crashes of their own in six races`);
    }
  });
}
