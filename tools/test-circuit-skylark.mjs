// WHEEL-COURSES: Skylark Downs, the course made for the steering wheel (docs/board/cards/WHEEL-COURSES.md "Design").
// The road's numbers, the corners that tighten and open, the braking point, the two crests, the scenery's distance
// from the road, the far land, the mature beeches and the beech hedge, the switch, and two drives through the real Duel rules with memory-only saves: a child's pace on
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
import {kitStandsClearOfRoad} from '../src/kit-footprints.js';
import {driveCircuit} from './track-script-drive.mjs';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createTrackKits} from '../src/track-kits.js';
import {beechTreePlacements, oldBeeches, OLD_BEECH_COLOURS, MATURE_BEECH_CROWNS, MATURE_BEECH_TALL, matureBeechCrown,
  matureBeechLobes} from '../src/vegetation.js';
import {ARDENNES_FOREST} from '../src/circuits/ardennes-forest.js';
import {EIFEL_CROWN} from '../src/circuits/eifel-crown.js';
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
// The Hedgerows' hedges run from 60 m before Hedgerow 1 to 40 m after Hedgerow 4.
const HEDGES_FROM = road.pieces.find(piece => piece.name === 'Hedgerow 1').s0 - 60;
const HEDGES_TO = road.pieces.find(piece => piece.name === 'Hedgerow 4').s1 + 40;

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
  // The far land's swells (the next test) stand on that relief and keep within the same 35 m; the alpine course here
  // has neither.
  const alpine = new Course({...SKYLARK_DOWNS, relief: undefined, farLand: undefined}, 1989);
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
  // Eifel's counts of beech. The beeches are the hedge's kit beeches and the beeches drawn as domes (their own test
  // below) together.
  const beeches = [...beechTreePlacements(course).map(row => ({s: row.s, lateral: row.lateral})),
    ...oldBeeches(course).map(({tree}) => ({s: tree.s, lateral: tree.off}))], trees = course.features.trees.length;
  assert.ok(beeches.length >= 300 && beeches.length <= 450, `beeches ${beeches.length}`);
  assert.ok(beeches.length > 1.5 * (trees - beeches.length), `beeches ${beeches.length}, firs ${trees - beeches.length}`);
  for (const beech of beeches) assert.ok(Math.abs(beech.lateral) - road.halfWidthAt(beech.s) >= 16, 'beech beyond 16 m');
  // Hedges: every piece its own height and shade, with pieces missing, so the top is broken and the line has gaps.
  const hedges = SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'hedge-row');
  const heights = hedges.map(row => row.scale[1]), shades = new Set(hedges.map(row => row.bands[0][1].toFixed(2)));
  assert.ok(Math.max(...heights) - Math.min(...heights) > .4, 'hedge heights vary');
  assert.ok(shades.size > 15, `hedge shades ${shades.size}`);
  for (const side of [-1, 1]) {
    const ridge = hedges.filter(row => row.s > HEDGES_FROM && row.s < HEDGES_TO && Math.sign(row.lateral) === side)
      .map(row => row.s).sort((a, b) => a - b);
    const steps = ridge.slice(1).map((s, i) => s - ridge[i]);
    assert.ok(steps.filter(step => step > 6 && step < 12).length >= 3, `single pieces missing along the Hedgerows (side ${side})`);
  }
});

// The skyline from 4 m above the road at a place, every 2 degrees across 40 degrees either side of the road ahead: the
// highest angle of drawn ground out to 1,650 m, where the clear look's fog closes.
function skyline(target, s) {
  const at = target.worldAt(s, 0), eye = target.groundAt(s, 0).y + 4, row = [];
  for (let degrees = -40; degrees <= 40; degrees += 2) {
    const heading = at.heading + degrees * Math.PI / 180;
    let top = -90;
    for (let d = 20; d <= 1650; d += 8) {
      const x = at.x + Math.sin(heading) * d, z = at.z + Math.cos(heading) * d, near = target.nearest(x, z);
      const y = renderedGroundHeight(target, {x, z, s: near.s, off: near.lateral});
      if (Number.isFinite(y)) top = Math.max(top, Math.atan2(y - eye, d) * 180 / Math.PI);
    }
    row.push(top);
  }
  // How often the skyline turns from rising to falling or back, each swing at least 0.3 degrees, and how many
  // stretches of 20 degrees stay within 0.2 degrees of level.
  let turns = 0, low = row[0], high = row[0], going = 0, level = 0;
  for (const angle of row) {
    if (going >= 0) high = Math.max(high, angle);
    if (going <= 0) low = Math.min(low, angle);
    if (going >= 0 && high - angle >= .3) { turns += going > 0; going = -1; low = angle; }
    else if (going <= 0 && angle - low >= .3) { turns += going < 0; going = 1; high = angle; }
  }
  for (let i = 0; i + 10 < row.length; i++) level += Math.max(...row.slice(i, i + 11)) - Math.min(...row.slice(i, i + 11)) < .2;
  return {turns, level};
}

test('the far land: swells and low ridges beyond 80 m, walls and beech clumps over them, the lap untouched', () => {
  const {farLand} = SKYLARK_DOWNS, swells = farLand.domes.filter(dome => !dome.ridge), humps = farLand.domes.filter(dome => dome.ridge);
  // Swells 8 to 25 m high and 300 to 1,500 m across; three skyline ridges of seven humps, none above 36 m.
  assert.ok(swells.length >= 40, `swells ${swells.length}`);
  for (const dome of swells) {
    assert.ok(dome.height >= 8 && dome.height <= 25, `a swell ${dome.height} m high`);
    assert.ok(2 * Math.min(dome.along, dome.across) >= 300 && 2 * Math.max(dome.along, dome.across) <= 1500,
      `a swell ${2 * dome.along} by ${2 * dome.across} m`);
  }
  assert.equal(humps.length, 21, 'three ridges of seven humps');
  for (const hump of humps) assert.ok(hump.height >= 18 && hump.height <= 36, `a ridge hump ${hump.height} m high`);
  const xs = course.samples.map(p => p.x), zs = course.samples.map(p => p.z);
  let tallest = 0, raised = 0, points = 0;
  for (let x = Math.min(...xs) - 1100; x < Math.max(...xs) + 1100; x += 40)
    for (let z = Math.min(...zs) - 1100; z < Math.max(...zs) + 1100; z += 40, points++) {
      const height = course.farLandAt(x, z);
      tallest = Math.max(tallest, height);
      raised += height > 4;
    }
  assert.ok(tallest <= 36, `the far land stands ${tallest.toFixed(1)} m at most`);
  assert.ok(raised / points > .4, `${(100 * raised / points).toFixed(0)}% of the far land raised more than 4 m`);
  // The road and the ground a car can reach (a car is put back on the road at 78 m) are exactly as without the far land.
  const own = new Course({...SKYLARK_DOWNS, farLand: undefined}, 1989);
  for (let s = 0; s < course.length; s += 10) for (const out of [-7.5, 0, 20, 40, 60, 78]) for (const side of [-1, 1]) {
    const off = side * (road.halfWidthAt(s) + out);
    assert.equal(course.groundAt(s, off).y, own.groundAt(s, off).y, `ground ${out} m out at ${s}`);
  }
  // The drawn far ground carries the swells where they stand: 300 m and more beyond the road, it stands above the same
  // land without domes by the swells' own height, within half a metre (its grid is 16 m), behind the hairpins too.
  const level = new Course({...SKYLARK_DOWNS, farLand: {...farLand, domes: []}}, 1989);
  let checked = 0;
  for (let x = Math.min(...xs) - 1000; x < Math.max(...xs) + 1000; x += 37) for (let z = Math.min(...zs) - 1000; z < Math.max(...zs) + 1000; z += 37) {
    const near = course.nearest(x, z);
    if (Math.abs(near.lateral) - road.halfWidthAt(near.s) < 300) continue;
    const at = {x, z, s: near.s, off: near.lateral}, lift = renderedGroundHeight(course, at) - renderedGroundHeight(level, at);
    if (!Number.isFinite(lift)) continue;
    checked++;
    assert.ok(Math.abs(lift - course.farLandAt(x, z)) < .5, `drawn ground at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
  assert.ok(checked > 5000, `${checked} places checked`);
  // The skyline is never level across 20 degrees from the four places on the sheet, and beyond Dew Pond and from the
  // top of Mast Rise it rises and falls again and again. Without the far land, beyond Dew Pond it runs level.
  const places = {start: 0, brow: named('Downs Straight').s0 + 265, dewPond: named('Dew Pond').s0 - 40, beacon: named('Beacon').s0 - 60};
  for (const [name, s] of Object.entries(places)) {
    const line = skyline(course, s);
    assert.equal(line.level, 0, `${name}: a level skyline`);
    if (name === 'dewPond' || name === 'beacon') assert.ok(line.turns >= 4, `${name}: the skyline turns ${line.turns} times`);
  }
  assert.ok(skyline(own, places.dewPond).level > 10, 'without the far land, the skyline beyond Dew Pond is level');
  // Walls: seven long field walls, each piece 60 m or more beyond any road's edge, each wall over 600 m long and
  // climbing at least 8 m of swell, so the walls draw the land's rise and fall.
  const runs = [];
  let last = null;
  for (const wall of SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'drystone-wall' && row.scale?.[0] === 1.5)) {
    const p = course.worldAt(wall.s, wall.lateral), near = course.nearest(p.x, p.z);
    assert.ok(Math.abs(near.lateral) - road.halfWidthAt(near.s) >= 60, `a far wall ${Math.abs(near.lateral).toFixed(0)} m out`);
    if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 6.5) runs.push([]);
    runs.at(-1).push(course.farLandAt(p.x, p.z));
    last = p;
  }
  assert.equal(runs.length, 7, 'seven far walls');
  for (const run of runs) {
    assert.ok(run.length * 6 >= 600, `a far wall ${run.length * 6} m long`);
    assert.ok(Math.max(...run) - Math.min(...run) >= 8, `a far wall climbs ${(Math.max(...run) - Math.min(...run)).toFixed(1)} m`);
  }
  // Beech clumps stand on the swells: every tree of the far forest stands on land the swells raise more than 4 m (the
  // mature beeches and the beech hedge, placed one by one, have their own test below).
  const farTrees = course.features.trees.filter(tree => tree.farForest && !tree.mature);
  assert.ok(farTrees.length >= 300, `far trees ${farTrees.length}`);
  for (const tree of farTrees) assert.ok(course.farLandAt(tree.x, tree.z) > 4, `${tree.id} off the swells`);
  // The lap: the test driver's three laps take exactly as long with and without the far land.
  const drive = def => driveCircuit(def, {car: manifest.driver.car, difficulty: 'pro', cpuDifficulty: 'medium',
    skill: manifest.driver.skill, maxSeconds: 600});
  const withLand = drive(SKYLARK_DOWNS), without = drive({...SKYLARK_DOWNS, farLand: undefined});
  assert.ok(withLand.completed && withLand.laps === 3);
  assert.deepEqual(withLand.lapTimes, without.lapTimes);
  console.log(`far land: ${swells.length} swells, ${humps.length} ridge humps, highest ${tallest.toFixed(1)} m; ` +
    `${runs.length} far walls; ${farTrees.length} far trees; laps ${withLand.lapTimes.map(t => t.toFixed(2)).join(', ')} s`);
});

test('a far wall stands only clear of the road it is built on: a reverse from the same rows leaves out the rest', async () => {
  // Each far wall piece is read along the road, so on a road built backwards from the same rows (the layout suite's
  // reverse drive) its place lands somewhere else, and some would stand on that road. Those pieces get no box and are
  // never drawn, and every other row keeps its index. On its own road every piece stands.
  const far = SKYLARK_DOWNS.kitPlacements.map((row, index) => ({row, index})).filter(({row}) => row.roadClear !== undefined);
  assert.ok(far.length > 900 && far.every(({row}) => row.id === 'drystone-wall' && row.roadClear === 60));
  assert.ok(far.every(({row}) => kitStandsClearOfRoad(course, row)), 'every far wall piece stands on its own road');
  assert.equal(course.features.kitSolids.length, SKYLARK_DOWNS.kitPlacements.filter(row => row.solid).length);
  const reverse = new Course({...SKYLARK_DOWNS, id: 'skylark-downs-reverse-test', reverse: true, noTraffic: true}, 1989);
  const leftOut = new Set(far.filter(({row}) => !kitStandsClearOfRoad(reverse, row)).map(({index}) => index));
  assert.ok(leftOut.size > 0, 'the reverse leaves some pieces out');
  const solidRows = new Set(reverse.features.kitSolids.map(solid => Number(/^kit-solid-(\d+)-/.exec(solid.id)[1])));
  for (const index of leftOut) assert.ok(!solidRows.has(index), `row ${index} has no box on the reverse`);
  for (const solid of reverse.features.kitSolids) {
    const index = Number(/^kit-solid-(\d+)-/.exec(solid.id)[1]);
    if (SKYLARK_DOWNS.kitPlacements[index].roadClear === undefined) continue;
    assert.ok(Math.abs(solid.off) - road.halfWidthAt(solid.s) >= 60, `row ${index} stands ${Math.abs(solid.off).toFixed(0)} m out`);
  }
  assert.throws(() => normalizeKitPlacements(course, [{...far[0].row, roadClear: 0}]), /roadClear/);
  // The drawing: a left-out piece is never drawn; every other far piece is, from a view with no camera limits.
  globalThis.self ??= globalThis;
  const loader = new GLTFLoader();
  const kits = createTrackKits(reverse, {validateClearance: false, loadAsset: async path => {
    const bytes = readFileSync(new URL('../public' + path, import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  }});
  try {
    assert.equal(await kits.ready, true, kits.error?.message);
    assert.equal(kits.placements.length, SKYLARK_DOWNS.kitPlacements.length + beechTreePlacements(reverse).length, 'every row kept');
    kits.update({high: false});
    const drawn = new Set();
    kits.group.traverse(node => { for (const index of node.userData?.trackKitDrawnPlacementIndices ?? []) drawn.add(index); });
    for (const index of leftOut) assert.ok(!drawn.has(index), `row ${index} is not drawn on the reverse`);
    for (const {index} of far) if (!leftOut.has(index)) assert.ok(drawn.has(index), `row ${index} is drawn`);
  } finally { kits.dispose(); }
});

// The world as the game draws it: the kits load from their real files first; only the world's own canvas and
// texture reads are stood in for. The caller disposes the world and its kits.
const STAND_IN_CONTEXT = new Proxy({measureText: text => ({width: String(text).length * 8}),
  createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}),
  getImageData: () => ({data: new Uint8ClampedArray(4)}), createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)})},
{get: (target, key) => key in target ? target[key] : () => {}});
async function drawWorld(drawn) {
  globalThis.self ??= globalThis;
  const loader = new GLTFLoader();
  const kits = createTrackKits(drawn, {loadAsset: async path => {
    const bytes = readFileSync(new URL('../public' + path, import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  }});
  assert.equal(await kits.ready, true, kits.error?.message);
  const hadDocument = Object.getOwnPropertyDescriptor(globalThis, 'document'), load = THREE.TextureLoader.prototype.load;
  globalThis.document = {createElement: () => ({width: 0, height: 0, getContext: () => STAND_IN_CONTEXT})};
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
  try {
    return {world: buildEnvironment(drawn, {trackKits: kits}), kits};
  } catch (error) {
    kits.dispose();
    throw error;
  } finally {
    THREE.TextureLoader.prototype.load = load;
    if (hadDocument) Object.defineProperty(globalThis, 'document', hadDocument); else delete globalThis.document;
  }
}

// The Ardennes beech kit, measured from its file: its height at scale 1, and how far its crown reaches from the trunk.
async function beechKit() {
  globalThis.self ??= globalThis;
  const bytes = readFileSync(new URL('../public/assets/models/circuits/kits/ardennes-beech.glb', import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  gltf.scene.updateMatrixWorld(true);
  let tall = 0, reach = 0, triangles = 0;
  const v = new THREE.Vector3();
  gltf.scene.traverse(node => {
    const position = node.geometry?.attributes.position;
    if (node.isMesh) triangles += (node.geometry.index?.count ?? position.count) / 3;
    for (let i = 0; position && i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
      tall = Math.max(tall, v.y); reach = Math.max(reach, Math.hypot(v.x, v.z));
    }
  });
  disposeTree(gltf.scene);
  return {tall, reach, triangles};
}
// An old beech's dome as drawn (vegetation.js `matureBeechCrown`), measured at scale 1: its top, its breadth both
// ways, how far it reaches from the trunk, its lowest leaf, how far it reaches in each tenth of its height, its dark
// heart's triangles, and how many triangles it has in all.
function domeShape(crown, build = {}) {
  const parts = matureBeechCrown(crown, build), bands = Array(10).fill(0), heart = [];
  let top = 0, lowest = Infinity, reach = 0, triangles = 0;
  for (const geometry of Object.values(parts)) triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  const x = [Infinity, -Infinity], z = [Infinity, -Infinity];
  for (const name of ['heart', 'leaves', 'underside']) {
    const position = parts[name].attributes.position;
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i), py = position.getY(i), pz = position.getZ(i), out = Math.hypot(px, pz);
      top = Math.max(top, py); reach = Math.max(reach, out);
      if (name !== 'heart') lowest = Math.min(lowest, py);
      x[0] = Math.min(x[0], px); x[1] = Math.max(x[1], px); z[0] = Math.min(z[0], pz); z[1] = Math.max(z[1], pz);
      const band = Math.min(9, Math.floor(py / MATURE_BEECH_TALL * 10));
      bands[band] = Math.max(bands[band], out);
    }
  }
  const position = parts.heart.attributes.position, index = parts.heart.index;
  for (let t = 0; t < (index ? index.count : position.count); t += 3)
    heart.push([0, 1, 2].map(k => { const i = index ? index.getX(t + k) : t + k; return [position.getX(i), position.getY(i), position.getZ(i)]; }));
  for (const geometry of Object.values(parts)) geometry.dispose();
  return {top, width: x[1] - x[0], depth: z[1] - z[0], reach, lowest, bands, heart, triangles};
}
const inTriangle = (x, y, a, b, c) => {
  const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(d) < 1e-12) return false;
  const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
  return u >= 0 && v >= 0 && u + v <= 1;
};
const segmentDistance = (p, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
};

test('mature beeches: 15 to 25 m, on the swells and along a far wall, off every sight line into a braking point', async () => {
  const {reach} = await beechKit();
  const mature = course.features.trees.filter(tree => tree.mature && tree.scale > 1);
  const kitBeeches = new Set(beechTreePlacements(course).map(row => row.scenery.id));
  const shapes = Object.fromEntries(MATURE_BEECH_CROWNS.map(crown => [crown, domeShape(crown)]));
  // Old beech, each drawn as an old beech's dome (not the kit's young beech) at its own height, 15 to 25 m (to the
  // centimetre the scale is written in). The next test shows each dome drawn at its tree's place and scale.
  assert.ok(mature.length >= 30, `mature beeches ${mature.length}`);
  for (const tree of mature) {
    assert.ok(MATURE_BEECH_CROWNS.includes(tree.crown) && !kitBeeches.has(tree.id), `${tree.id} is an old beech`);
    const height = tree.scale * shapes[tree.crown].top;
    assert.ok(height >= 14.99 && height <= 25.01, `${tree.id} ${height.toFixed(2)} m tall`);
  }
  // Far from the road: 80 m or more beyond the nearest edge, 160 m on the inside of a corner, so none stands at a
  // corner's apex or where a car leaving the road could reach (a car is put back on the road at 78 m).
  for (const tree of mature) {
    const at = course.nearest(tree.x, tree.z), out = Math.abs(at.lateral) - road.halfWidthAt(at.s), piece = road.pieceAt(at.s);
    assert.ok(out >= 80, `${tree.id} ${out.toFixed(0)} m beyond the edge`);
    if (piece.kind === 'turn' && Math.sign(at.lateral) === piece.dir) assert.ok(out >= 160, `${tree.id} inside ${piece.name}`);
  }
  // In clumps on the swells, and in a line along a far wall: most stand on land the swells raise 8 m or more, in at
  // least six clumps (trees within 35 m of each other); eight or more stand within 7 m of a far wall.
  const onSwells = mature.filter(tree => course.farLandAt(tree.x, tree.z) >= 8);
  const clumps = [];
  for (const tree of onSwells) {
    const clump = clumps.find(group => group.some(other => Math.hypot(other.x - tree.x, other.z - tree.z) < 35));
    if (clump) clump.push(tree); else clumps.push([tree]);
  }
  assert.ok(clumps.filter(clump => clump.length >= 3).length >= 6, `clumps ${clumps.map(clump => clump.length)}`);
  const farWall = SKYLARK_DOWNS.kitPlacements.filter(row => row.roadClear !== undefined).map(row => course.worldAt(row.s, row.lateral));
  const byWall = mature.filter(tree => farWall.some(p => Math.hypot(p.x - tree.x, p.z - tree.z) < 7));
  assert.ok(byWall.length >= 8, `beside a far wall ${byWall.length}`);
  // Off the sight lines: the racing line brakes from the highest speed before each corner to the lowest in it. From
  // the racing line over the 300 m before that braking point, the line of sight to any place on the racing line
  // between the braking point and the slowest place passes 2 m or more clear of every mature crown. The crown is
  // measured as the kit beech's, which reaches further from the trunk than an old beech's dome.
  for (const crown of MATURE_BEECH_CROWNS) assert.ok(shapes[crown].reach < reach, `the ${crown} dome reaches ${shapes[crown].reach.toFixed(2)} m`);
  const line = course.racingLine, step = 5, braking = [];
  const speed = s => line.speedAt(((s % road.length) + road.length) % road.length);
  for (let s = 0; s < road.length; s += step)
    if (speed(s) < speed(s - step) && speed(s) <= speed(s + step) && speed(s - 150) - speed(s) > 1) {
      let start = s;
      while (speed(start - step) > speed(start) && s - start < 600) start -= step;
      braking.push({start, slowest: s});
    }
  assert.ok(braking.length >= 10, `braking zones ${braking.length}`);
  const on = s => course.worldAt(((s % road.length) + road.length) % road.length, line.offsetAt(((s % road.length) + road.length) % road.length));
  let lines = 0;
  for (const {start, slowest} of braking) for (let eye = start - 300; eye <= start; eye += 10)
    for (let mark = start; mark <= slowest; mark += 10, lines++) {
      const a = on(eye), b = on(mark);
      for (const tree of mature) {
        const clear = segmentDistance(tree, a, b) - reach * tree.scale;
        assert.ok(clear >= 2, `${tree.id} stands ${clear.toFixed(1)} m from the line into the braking point at ${start}`);
      }
    }
  // Planted only clear of the road they are read along: on a road built backwards from the same rows (the layout
  // suite's reverse drive) every one that is planted stands as far out as its list asks.
  const reverse = new Course({...SKYLARK_DOWNS, id: 'skylark-downs-reverse-test', reverse: true, noTraffic: true}, 1989);
  const {mature: list} = SKYLARK_DOWNS.scenery;
  for (const tree of reverse.features.trees.filter(item => item.mature)) {
    const at = reverse.nearest(tree.x, tree.z), row = list.trees[Number(tree.id.slice('mature-'.length))];
    assert.ok(Math.abs(at.lateral) - reverse.roadHalfWidthAt(at.s) >= (row.clear ?? list.clear) - 1e-9, `${tree.id} on the reverse`);
  }
  // The lap: the test driver's three laps take exactly as long with and without them.
  const drive = def => driveCircuit(def, {car: manifest.driver.car, difficulty: 'pro', cpuDifficulty: 'medium',
    skill: manifest.driver.skill, maxSeconds: 600});
  const withTrees = drive(SKYLARK_DOWNS), without = drive({...SKYLARK_DOWNS, scenery: {...SKYLARK_DOWNS.scenery, mature: undefined}});
  assert.ok(withTrees.completed && withTrees.laps === 3);
  assert.deepEqual(withTrees.lapTimes, without.lapTimes);
  console.log(`mature beeches: ${mature.length} (${clumps.filter(clump => clump.length >= 3).length} clumps, ${byWall.length} by a wall), ` +
    `${Math.min(...mature.map(tree => tree.scale * shapes[tree.crown].top)).toFixed(1)} to ` +
    `${Math.max(...mature.map(tree => tree.scale * shapes[tree.crown].top)).toFixed(1)} m; ` +
    `${braking.length} braking zones, ${lines} sight lines`);
});

test('beeches as domes: a full, rounded dome two thirds as broad as it is tall, low on a clump\'s outer trees', async () => {
  // Built for the kit beech's height at scale 1, so a tree's scale means the same height drawn either way.
  const {tall, reach, triangles} = await beechKit();
  const mature = course.features.trees.filter(tree => tree.mature && tree.scale > 1);
  assert.ok(Math.abs(MATURE_BEECH_TALL - tall) < .001, `the kit stands ${tall.toFixed(3)} m`);
  for (const crown of MATURE_BEECH_CROWNS) {
    const shape = domeShape(crown), widest = Math.max(...shape.bands);
    // As tall as the kit beech, and as broad as about two thirds of that height, seen from any side.
    assert.ok(shape.top > .98 * tall && shape.top <= tall + .01, `${crown}: top ${(shape.top / tall).toFixed(3)} of the kit`);
    for (const across of [shape.width, shape.depth])
      assert.ok(across / shape.top >= .62 && across / shape.top <= .76, `${crown}: ${(across / shape.top).toFixed(2)} as broad as tall`);
    // A dome, not an umbrella: the crown is as full halfway up as at its widest, and rounds off to the top, where
    // it is little more than half as broad (an umbrella's crown is broadest at the top and bare halfway up).
    assert.ok(shape.bands[4] >= .85 * widest, `${crown}: ${(shape.bands[4] / widest).toFixed(2)} as broad halfway up`);
    assert.ok(shape.bands[9] <= .6 * widest, `${crown}: ${(shape.bands[9] / widest).toFixed(2)} as broad at the top`);
    // Reaching no further than the kit beech's crown, with which every distance rule is measured.
    assert.ok(shape.reach < reach, `${crown}: reaches ${shape.reach.toFixed(2)} m`);
    // Dense: seen from the front and from the side, the dark heart covers the middle half of the crown's breadth
    // from just above its foot to near its top, so no sky shows through the leaves there.
    const {base} = matureBeechLobes(crown), heart = shape.heart;
    for (let y = base + .1 * tall; y <= .85 * tall; y += .05 * tall) {
      const band = shape.bands[Math.min(9, Math.floor(y / tall * 10))];
      for (let x = -.5 * band; x <= .5 * band + 1e-9; x += .05 * band)
        for (const axis of [0, 2]) assert.ok(heart.some(([a, b, c]) => inTriangle(x, y, [a[axis], a[1]], [b[axis], b[1]], [c[axis], c[1]])),
          `${crown}: a gap ${x.toFixed(2)} m across, ${y.toFixed(2)} m up`);
    }
  }
  // The crown comes well down the trunk on the low form, to an eighth of the height; the high form starts it at a
  // fifth to a third, over a short grey trunk.
  const low = domeShape('low'), high = domeShape('high');
  assert.ok(low.lowest <= .15 * tall, `low crown from ${(low.lowest / tall).toFixed(2)} of the height`);
  assert.ok(high.lowest >= .2 * tall && high.lowest <= .35 * tall, `high crown from ${(high.lowest / tall).toFixed(2)} of the height`);
  // The light build, for the far groves: the full build's outline, within the kit beech's own triangles.
  for (const crown of MATURE_BEECH_CROWNS) {
    const full = domeShape(crown), light = domeShape(crown, {light: true});
    for (const key of ['top', 'width', 'depth', 'reach']) assert.ok(Math.abs(light[key] / full[key] - 1) < .1, `${crown} light ${key}`);
    assert.ok(Math.abs(light.lowest - full.lowest) < .05 * tall, `${crown} light crown from the same height`);
    assert.ok(light.triangles <= triangles, `${crown} light: ${light.triangles} triangles, the kit ${triangles}`);
  }
  // Every beech of the groves is a dome on the downs, low-crowned, at the size the kit's beech had there; the kit
  // draws only the hedge's small beeches. Ardennes and Eifel keep the kit's beeches and have no domes.
  const domes = oldBeeches(course), grove = domes.filter(item => !item.tree.crown);
  assert.equal(domes.length, mature.length + grove.length);
  assert.ok(grove.length >= 300 && grove.every(item => item.crown === 'low' && item.light === !!item.tree.farForest), `grove beeches ${grove.length}`);
  assert.ok(beechTreePlacements(course).every(row => course.features.trees.find(tree => tree.id === row.scenery.id).mature), 'the kit draws the hedge');
  for (const def of [ARDENNES_FOREST, EIFEL_CROWN]) {
    const other = new Course(def, 1989);
    assert.equal(oldBeeches(other).length, 0, `${def.id} has no domes`);
    assert.ok(beechTreePlacements(other).length > 100, `${def.id} keeps its kit beeches`);
  }
  // On a clump's outer trees the crown is low: in every clump on the swells (trees within 35 m of each other, the
  // wall's line left out), each tree but the one nearest the clump's middle has the low form.
  const farWall = SKYLARK_DOWNS.kitPlacements.filter(row => row.roadClear !== undefined).map(row => course.worldAt(row.s, row.lateral));
  const clumps = [];
  for (const tree of mature.filter(tree => course.farLandAt(tree.x, tree.z) >= 8 && !farWall.some(p => Math.hypot(p.x - tree.x, p.z - tree.z) < 7))) {
    const clump = clumps.find(group => group.some(other => Math.hypot(other.x - tree.x, other.z - tree.z) < 35));
    if (clump) clump.push(tree); else clumps.push([tree]);
  }
  let outer = 0;
  for (const clump of clumps.filter(group => group.length >= 3)) {
    const x = clump.reduce((sum, tree) => sum + tree.x, 0) / clump.length, z = clump.reduce((sum, tree) => sum + tree.z, 0) / clump.length;
    const byMiddle = [...clump].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (const tree of byMiddle.slice(1)) { assert.equal(tree.crown, 'low', `${tree.id} on a clump's outside`); outer++; }
  }
  assert.ok(outer >= 12, `outer trees ${outer}`);
  // Drawn: every dome once, in its own form and build at its own place and scale, in two draws a cell: a dark body
  // (the trunk in the kit's bark colour, the heart darker than the kit's leaves, so the crown reads deep and dark
  // green) and the leaves on the kit's own leaf sprays and cut-out. The full build casts its shadow, as the near firs
  // do; the light build stands beyond the sun's shadow box. None of them is a kit beech.
  globalThis.self ??= globalThis;
  const {world, kits} = await drawWorld(course);
  try {
    const kitLeaves = kits.beechParts().leaves, drawn = new Map(), cells = new Map(), byPlace = new Map();
    for (const item of domes) byPlace.set(`${item.tree.x.toFixed(2)},${item.tree.z.toFixed(2)}`, item);
    const sum = color => color.r + color.g + color.b, heart = new THREE.Color(OLD_BEECH_COLOURS.heart);
    assert.ok(sum(heart) < .6 * sum(kitLeaves.color), 'a heart darker than the kit\'s leaves');
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3();
    world.traverse(node => {
      const found = /^Old beech (body|leaves) (low|high)( light)? (\S+)$/.exec(node.name);
      if (!node.isInstancedMesh || !found) return;
      const [, part, form, light, cell] = found, key = `${form}${light ?? ''} ${cell}`;
      cells.set(key, [...cells.get(key) ?? [], part]);
      assert.equal(node.castShadow, !light, `${node.name} shadow`);
      if (part === 'body') {
        const colours = node.geometry.attributes.color, bark = kits.beechParts().bark.color;
        let hearts = 0, trunks = 0;
        for (let i = 0; i < colours.count; i++) {
          const c = [colours.getX(i), colours.getY(i), colours.getZ(i)];
          if (Math.hypot(c[0] - heart.r, c[1] - heart.g, c[2] - heart.b) < 1e-6) hearts++;
          else if (Math.hypot(c[0] - bark.r, c[1] - bark.g, c[2] - bark.b) < 1e-6) trunks++;
        }
        assert.ok(hearts > 0 && trunks > 0 && hearts + trunks === colours.count, `${node.name}: a heart and a trunk`);
        return;
      }
      const leaves = node.material;
      assert.ok(leaves !== kitLeaves && leaves.name === kitLeaves.name && leaves.map === kitLeaves.map &&
        leaves.alphaTest === kitLeaves.alphaTest && leaves.vertexColors, 'the kit beech\'s own leaves');
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, matrix); matrix.decompose(position, turn, scale);
        const item = byPlace.get(`${position.x.toFixed(2)},${position.z.toFixed(2)}`), tree = item?.tree;
        assert.ok(tree && !drawn.has(tree.id), 'each dome drawn once');
        assert.ok(form === item.crown && !!light === item.light, `${tree.id} in its own form and build`);
        assert.ok(Math.abs(scale.x - item.scale) < 1e-6 && Math.abs(scale.y - item.scale) < 1e-6 && Math.abs(position.y - tree.y + .24) < 1e-3,
          `${tree.id} at its own size, on its ground`);
        drawn.set(tree.id, form);
      }
    });
    assert.equal(drawn.size, domes.length, 'every dome drawn');
    for (const [key, parts] of cells) assert.deepEqual(parts.sort(), ['body', 'leaves'], `two draws in ${key}`);
    assert.ok(cells.size * 2 <= 90, `${cells.size * 2} draws`);
    for (const row of kits.placements) assert.ok(!drawn.has(row.scenery?.id), `${row.scenery?.id} is not a kit beech`);
    console.log(`domes: ${mature.length} old beeches, ${grove.filter(item => !item.light).length} near the road, ` +
      `${grove.filter(item => item.light).length} in the far groves; ${cells.size * 2} draws`);
  } finally {
    disposeTree(world);
    kits.dispose();
  }
});

test('the beech hedge beside Mast Rise: a ragged, leafy top over a dark foot, with gaps, after a wall', () => {
  const rise = named('Mast Rise'), hedge = course.features.trees.filter(tree => tree.mature && tree.scale < 1);
  const beeches = new Map(beechTreePlacements(course).map(row => [row.scenery.id, row]));
  // Small beeches along the left of the rise, 17 m beyond the edge, each its own size (3 to 5 m): the top is uneven.
  assert.ok(hedge.length >= 35, `hedge trees ${hedge.length}`);
  for (const tree of hedge) {
    assert.ok(tree.s > rise.s0 && tree.s < rise.s1 && tree.off > 0, `${tree.id} beside the rise`);
    assert.ok(Math.abs(tree.off - road.halfWidthAt(tree.s) - 17) < .5, `${tree.id} on the field edge`);
    assert.equal(beeches.get(tree.id)?.scale, tree.scale, `${tree.id} is a beech`);
    assert.ok(tree.scale * 7.477 > 3 && tree.scale * 7.477 < 5);
  }
  const sizes = hedge.map(tree => tree.scale);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) > .1, 'the hedge trees differ in size');
  // Gaps: single trees missing (steps of 5 m and more where the trees stand 2.6 m apart) and gateways of 8 m or more.
  const at = hedge.map(tree => tree.s).sort((a, b) => a - b), steps = at.slice(1).map((s, i) => s - at[i]);
  assert.ok(steps.filter(step => step > 4.5 && step < 6).length >= 3, 'single trees missing');
  assert.ok(steps.some(step => step >= 8), 'a gateway');
  // Its foot: a solid, low base of the hedge kit, darker than any hedge on the Hedgerows, every piece its own height.
  const base = SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'hedge-row' && row.s > rise.s0 && row.s < rise.s1 && row.lateral > 0);
  const ridge = SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'hedge-row' && row.s > HEDGES_FROM && row.s < HEDGES_TO);
  assert.ok(base.length >= 25 && base.every(row => row.solid), `hedge base ${base.length}`);
  const shade = rows => rows.map(row => row.bands[0][1]);
  assert.ok(Math.max(...shade(base)) < .45 && Math.min(...shade(ridge)) > .55, 'a dark foot');
  assert.ok(new Set(base.map(row => row.scale[1].toFixed(3))).size > 10, 'the base varies in height');
  // Every tree stands inside the stretch of the base and the base runs only where the trees do: the hedge is beech.
  assert.ok(Math.min(...base.map(row => row.s)) < at[0] + 6 && Math.max(...base.map(row => row.s)) > at.at(-1) - 6);
  // Below it, from the end of Long Acre, a drystone wall carries the field edge on.
  const wall = SKYLARK_DOWNS.kitPlacements.filter(row => row.id === 'drystone-wall' && row.roadClear === undefined &&
    row.s > LONG_ACRE_END && row.s < at[0] && row.lateral > 0);
  assert.ok(wall.length >= 10, `wall below the hedge ${wall.length}`);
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
  const hadSelf = Object.getOwnPropertyDescriptor(globalThis, 'self'), worlds = [];
  const draw = async def => { const {world, kits} = await drawWorld(new Course(def, 1989)); worlds.push([world, kits]); return world; };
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
