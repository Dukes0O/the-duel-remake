// FAR-REGION (docs/board/cards/FAR-REGION.md): the Far Side as a region through the tunnel under The Teeth.
//
// A headless car crosses the join both ways with its speed, heading and armour kept; mud slows a narrow tyre more than a wide
// one; every place of the region's data sits on its ground; the lining's lamps stand where they stood across the join; and with
// the switch off nothing of this is read: no mark, no bore, the Scablands' ground as it was.
import {boreGroundSlope, vehicleGroundSlope} from '../src/vehicle-grounding.js';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {Duel} from '../src/game.js';
import {CARS} from '../src/config.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {TUNNEL_LAMP_EVERY} from '../src/world/tunnel-look.js';
import {regionAt, REGIONS} from '../src/world/regions.js';
import {getScablandsOpenMarks, scablandsSurfaceHeightAt, setScablandsOpenMarks} from '../src/world/scablands-ground.js';
import {scablandsHeightAt} from '../src/world/scablands-height.js';
import {SCABLANDS_LAYOUT} from '../src/world/scablands.js';
import {FAR_CAMERA_RISE, FAR_JOIN, JOIN, joinMove} from '../src/world/far-side/far-side-join.js';
import {inNarrowBore, NARROW_BORE, narrowBoreChase, raiseScablandsCamera, stepNarrowBore} from '../src/camera-clearance.js';
import {FAR_LAND, FAR_PLACES, FAR_RIVER, FAR_TRACK, farPlace, farPondEdge, farSideHeightAt, farSideWaterAt, inLongBottom, nearestOnLine, pondShoreAt} from '../src/world/far-side/far-side-land.js';
import {createFarSideScene, needsFineGround} from '../src/world/far-side/far-side-scene.js';
import {createFarWaterMaterial, createReeds, FAR_MOUTH_FADE_SECONDS, FAR_REEDS, FAR_WATER, mouthVeilOpacity, reedSwayAt} from '../src/world/far-side/far-side-look.js';
import {RAIN_LOOK} from '../src/render/rain-look.js';
import * as THREE from 'three';
import {atFarSide, drawFarSideBigMap, drawFarSideMap, farBigView, farFloorEdge, farSideWayHome, FAR_MAP_HOME, FAR_MAP_NAMES} from '../src/world/far-side/far-side-map.js';
import {toScreen} from '../src/world/scablands-map.js';
import {FAR_KIT, kitCorners} from '../src/world/far-side/far-side-kit.js';
import {FAR_DRIVE, farSideDriveAt, MUD, mudDrive, TYRE_WIDTH_M, tyreWidthFor} from '../src/world/far-side/far-side-ground.js';
import {FAR_SIDE_MARK, FAR_SIDE_PLACES, FAR_SIDE_REGION, farSideWorldDriveAt, farToWorld, inFarSide} from '../src/world/far-side/far-side-region.js';
import {moveCarAcross, moveFighterAcross} from '../src/world/far-side/far-side-step.js';
import {FAR_SIDE_VISIT} from '../src/world/far-side/far-side-visit.js';

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const near = (a, b, tolerance, message) => check(Math.abs(a - b) <= tolerance, `${message}: ${a} against ${b}`);
const DT = 1 / 120;
const flags = on => createFeatureFlags({storage: null, overrides: on ? {'far-side-open': true} : {}});

// --- The switch. ---
check(FEATURE_STATES['far-side-open'] === 'dev', 'far-side-open is a dev switch');
check(!createFeatureFlags({storage: null, qa: false}).enabled('far-side-open'), 'far-side-open is off for players');

// --- The rules' files import nothing that draws, and nothing from the app (the drawing files, named here, are the ones that
// may: the scene, its look, and the minimap's picture). ---
const farFiles = readdirSync(new URL('../src/world/far-side/', import.meta.url));
const DRAWING = ['far-side-scene.js', 'far-side-look.js', 'far-side-map.js'];
for (const name of DRAWING) check(farFiles.includes(name), `the Far Side has its drawing file ${name}`);
for (const name of farFiles.filter(file => !DRAWING.includes(file))) {
  const text = readFileSync(new URL(`../src/world/far-side/${name}`, import.meta.url), 'utf8');
  const imports = [...text.matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map(match => match[1]);
  check(imports.every(path => path.startsWith('./') || path.startsWith('../') && !/render|app\.js|three|scene|look/.test(path)),
    `${name} imports only pure files: ${imports.join(', ')}`);
  check(!/\b(document|window|THREE)\b/.test(text.replace(/\/\/.*$/gm, '')), `${name} touches no DOM and no Three.js`);
}

// --- With the switch off: the Far Side's job is a plain Scablands drive, and nothing of the Far Side is read. ---
function startVisit(on, car = 'titan_monster') {
  const duel = new Duel({seed: 7, featureFlags: flags(on)});
  duel.state.wastelandGateDiscovered = true;
  check(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car, seed: 7, opponents: [], job: FAR_SIDE_VISIT}),
    `the visit starts (${on ? 'switch on' : 'switch off'})`);
  duel.state.status = 'racing';
  return duel;
}
const inside = farToWorld(0, 0), farMouth = FAR_JOIN.farSide.mouth;
{
  const duel = startVisit(false);
  check(duel.course.farSide !== true && !duel.course.groundTunnels, 'switch off: no Far Side and no bore on the course');
  check(!getScablandsOpenMarks().has(FAR_SIDE_MARK), 'switch off: the mark is not set');
  check(regionAt(inside.x, inside.z, getScablandsOpenMarks()) === null, 'switch off: no region south of the wall');
  near(scablandsSurfaceHeightAt(inside.x, inside.z), scablandsHeightAt(inside.x, inside.z), 1e-9,
    'switch off: the ground south of the wall is the closed world\'s');
  check(duel.state.weatherRegion === undefined, 'switch off: no weather region');
}

// --- The Scablands is the same with the mark open as without it: the Far Side is outside all of it. ---
{
  const half = SCABLANDS_LAYOUT.halfWidth;
  setScablandsOpenMarks([]);
  const samples = [];
  for (let x = -half; x <= half; x += 211) for (let z = -SCABLANDS_LAYOUT.halfDepth; z <= SCABLANDS_LAYOUT.halfDepth; z += 197) samples.push([x, z, scablandsSurfaceHeightAt(x, z)]);
  setScablandsOpenMarks([FAR_SIDE_MARK]);
  const moved = samples.filter(([x, z, y]) => scablandsSurfaceHeightAt(x, z) !== y);
  check(moved.length === 0, `the Scablands' ground is unchanged with the Far Side's mark open (${samples.length} points)`);
  setScablandsOpenMarks([]);
}

// --- The region is a row of data. ---
check(REGIONS.includes(FAR_SIDE_REGION) && FAR_SIDE_REGION.opensWith === FAR_SIDE_MARK, 'the Far Side is a row of REGIONS');
check(regionAt(inside.x, inside.z, [FAR_SIDE_MARK])?.id === 'far-side', 'its mark opens it');
check(FAR_SIDE_REGION.origin.z - SCABLANDS_LAYOUT.halfDepth + FAR_SIDE_REGION.bounds.minZ > 500,
  'it lies wholly south of the Scablands\' drawn land, with room between');

// --- The join. ---
check(JOIN.lampEvery === TUNNEL_LAMP_EVERY, 'the join\'s lamp spacing is the lining\'s');
near(FAR_JOIN.jumpM / TUNNEL_LAMP_EVERY, Math.round(FAR_JOIN.jumpM / TUNNEL_LAMP_EVERY), 1e-6,
  'the jump is a whole number of lamp spacings, so the lamps stand where they stood');
near(FAR_JOIN.farSide.mouth.y, FAR_LAND.mouthFloor, 1e-9, 'the Far Side\'s mouth is at the bench');
near(farSideHeightAt(0, -420), FAR_LAND.mouthFloor, .01, 'the bench is level with the bore\'s floor at its mouth');
check(scablandsHeightAt(FAR_JOIN.scablands.mouth.x, FAR_JOIN.scablands.mouth.z + JOIN.faceWithin) -
  FAR_JOIN.scablands.mouth.y >= JOIN.face, 'the Scablands\' mouth has its face within 12 m');
check(farSideHeightAt(0, -420 - JOIN.faceWithin) - FAR_LAND.mouthFloor >= JOIN.face, 'and so has the Far Side\'s');
{
  const floorAt = z => FAR_JOIN.scablands.mouth.y - (z - FAR_JOIN.scablands.mouth.z) * JOIN.grade;
  const z = FAR_JOIN.scablands.join.z + .4;
  check(joinMove(farMouth.x, z, floorAt(z))?.to === 'far-side', 'a car on the floor past the Scablands join is sent on');
  check(joinMove(farMouth.x, z, floorAt(z) + 40) === null, 'one far above the tube is not');
  check(joinMove(farMouth.x + 20, z, floorAt(z)) === null, 'nor one beside it');
  check(joinMove(farMouth.x, FAR_JOIN.scablands.join.z - .4, floorAt(z)) === null, 'nor one short of the join');
}

// A car on the floor of a tube, at speed, facing along it.
function placeCar(duel, x, z, heading, speedMph) {
  const {state, course} = duel, at = course.nearest(x, z, state.s);
  const floor = course.groundTunnels.groundAt({x, y: 1e3, z}, 1e3, -1e3);
  const tubeFloor = z < FAR_JOIN.scablands.end.z + 1 ? FAR_JOIN.scablands.mouth.y - (z - FAR_JOIN.scablands.mouth.z) * JOIN.grade :
    farMouth.y - (z - farMouth.z) * JOIN.grade;
  Object.assign(state, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral, headingError: heading - course.at(at.s).heading,
    speedMph, yawVelocity: 0, pushVelocity: 0, groundHeight: tubeFloor, prevGroundHeight: tubeFloor, _jumpY: tubeFloor,
    _verticalSpeed: 0, airborne: false, airHeight: 0});
  return floor;
}
const worldHeading = duel => duel.course.at(duel.state.s).heading + duel.state.headingError;
// Hold the tube's line and a speed, by the car's own controls.
function drive(duel, seconds, heading, speedMph, onStep = () => {}) {
  const {state, course} = duel;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const p = course.worldAt(state.s, state.lateral), h = worldHeading(duel);
    const off = (p.x - farMouth.x) * Math.cos(heading), want = heading - off * .05;
    const error = Math.atan2(Math.sin(h - want), Math.cos(h - want));
    duel.setInput({throttle: state.speedMph < speedMph ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, error * 2))});
    const before = {speed: state.speedMph, heading: h, armour: state.armor, at: p};
    duel.step(DT);
    if (onStep(before) === false) break;
  }
}

// The move itself, on its own: everything on the car but where it is stays as it was.
{
  const duel = startVisit(true);
  check(duel.course.farSide === true && duel.course.groundTunnels?.segments?.length === 3, 'switch on: the Far Side is open with its bore');
  check(getScablandsOpenMarks().has(FAR_SIDE_MARK), 'switch on: the mark is set');
  const z = FAR_JOIN.scablands.join.z + .3;
  placeCar(duel, farMouth.x + .6, z, .02, 44);
  const s = duel.state;
  Object.assign(s, {yawVelocity: .07, armor: s.armor - 13, damageZones: {front: .2, rear: 0, left: .1, right: 0}});
  const before = {...s, damageZones: {...s.damageZones}}, at = duel.course.worldAt(s.s, s.lateral), heading = worldHeading(duel);
  const move = moveCarAcross(duel.course, s);
  check(move?.to === 'far-side', 'the car past the join is moved to the Far Side');
  const after = duel.course.worldAt(s.s, s.lateral);
  near(after.x - at.x, FAR_JOIN.offset.x, .02, 'by the join\'s offset across');
  near(after.z - at.z, FAR_JOIN.offset.z, .02, 'and along');
  near(s.groundHeight - before.groundHeight, FAR_JOIN.offset.y, 1e-9, 'and up');
  near(worldHeading(duel), heading, 1e-9, 'its heading is kept');
  for (const key of ['speedMph', 'yawVelocity', 'pushVelocity', 'armor', 'airborne', 'airHeight', '_verticalSpeed', 'boost'])
    check(Object.is(s[key], before[key]), `${key} is kept`);
  assert.deepEqual(s.damageZones, before.damageZones, 'dents are kept'); checks++;
  check(s.prevS === s.s && s.prevLateral === s.lateral, 'the swept contact starts afresh where it now is');
  const person = {x: farMouth.x, y: FAR_JOIN.farSide.join.y + .1, z: FAR_JOIN.farSide.join.z - .5};
  check(moveFighterAcross(duel.course, person)?.to === 'scablands' && Math.abs(person.z - (FAR_JOIN.scablands.join.z - .5)) < 1e-9,
    'a person on foot crosses the same way');
}

// Driven across, south then north.
{
  const duel = startVisit(true), events = [];
  const emit = duel.emit.bind(duel);
  duel.emit = event => { if (event.farSideJoin) events.push(event.farSideJoin); return emit(event); };
  let crossing = null, previous = null;
  // South: the car starts on its marks, facing the bore, and drives in.
  drive(duel, 30, 0, 45, before => {
    if (!crossing && events.length) crossing = {before, after: duel.state.speedMph, previous};
    previous = before;
    return !(crossing && duel.course.worldAt(duel.state.s, duel.state.lateral).z > farMouth.z + 30);
  });
  check(events.length === 1 && events[0].to === 'far-side', 'driven south, the car crosses the join once, to the Far Side');
  check(crossing && Math.abs(crossing.after - crossing.before.speed) < .5, `its speed is kept across (${crossing?.before.speed} to ${crossing?.after} mph)`);
  check(crossing.before.speed > 30, 'at speed');
  const out = duel.course.worldAt(duel.state.s, duel.state.lateral);
  check(out.z > farMouth.z && inFarSide(out.x, out.z), 'and drives out of the Far Side\'s mouth');
  check(duel.state.armor === CARS.titan_monster.armor || duel.state.armor === duel.state.maxArmor, 'with no harm from the drive');
  check(duel.state.weatherRegion === 'far-side', 'the rain\'s region is the Far Side');
  near(duel.state.groundHeight, scablandsSurfaceHeightAt(out.x, out.z), .3, 'its wheels are on the Far Side\'s ground');

  // North: back up the Far Side's tube from just inside its mouth, at speed, and through.
  placeCar(duel, farMouth.x, farMouth.z - 20, Math.PI, 0);
  crossing = null; previous = null;
  drive(duel, 30, Math.PI, 40, before => {
    if (!crossing && events.length === 2) crossing = {before, after: duel.state.speedMph};
    return !(crossing && duel.course.worldAt(duel.state.s, duel.state.lateral).z < FAR_JOIN.scablands.mouth.z - 20);
  });
  check(events.length === 2 && events[1].to === 'scablands', 'driven north, the car crosses back to the Scablands');
  check(crossing && Math.abs(crossing.after - crossing.before.speed) < .5 && crossing.before.speed > 25,
    `its speed is kept across (${crossing?.before.speed} to ${crossing?.after} mph)`);
  const home = duel.course.worldAt(duel.state.s, duel.state.lateral);
  check(home.z < FAR_JOIN.scablands.mouth.z && !inFarSide(home.x, home.z), 'and drives out on the Scablands');
  check(duel.state.weatherRegion === undefined, 'where the Far Side\'s rain is not');
  check(duel.state.farSideJoin?.count === 2, 'the state counts both moves, for the camera');
}

// --- Mud and tyres. ---
check(Object.keys(CARS).every(id => Number.isFinite(TYRE_WIDTH_M[id]) && TYRE_WIDTH_M[id] > .15 && TYRE_WIDTH_M[id] < 1.2),
  'every car has a tyre width');
check(tyreWidthFor('titan_monster') > tyreWidthFor('nissan_skyline_gtr_r34'), 'a monster truck\'s tyre is wider than a Skyline\'s');
{
  const narrow = mudDrive(MUD.narrowM), wide = mudDrive(MUD.wideM);
  check(narrow.top < wide.top && narrow.grip < wide.grip && narrow.scrub > wide.scrub && narrow.mud > wide.mud,
    'the mud holds a narrow tyre more than a wide one: less speed, less grip, more drag, deeper');
  check(farSideWorldDriveAt(...Object.values(farToWorld(160, -60)), 'nissan_skyline_gtr_r34').id === 'far-mud', 'the Long Bottom is mud');
}
// Each car, full throttle from rest for four seconds, in the Long Bottom and on the meadow beside it. The share of its meadow
// distance a car makes in the mud is its own, so a fast car and a slow one compare fairly.
function distance(car, localX, localZ) {
  const duel = startVisit(true, car), {state, course} = duel, start = farToWorld(localX, localZ);
  const at = course.nearest(start.x, start.z, state.s), y = scablandsSurfaceHeightAt(start.x, start.z);
  Object.assign(state, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral, headingError: Math.PI / 2 - course.at(at.s).heading,
    speedMph: 0, groundHeight: y, prevGroundHeight: y, _jumpY: y, airborne: false, airHeight: 0, _verticalSpeed: 0});
  const regions = new Set();
  for (let i = 0; i < 4 / DT; i++) {
    duel.setInput({throttle: 1, brake: 0, steer: 0});
    duel.step(DT);
    regions.add(state.groundRegion);
  }
  const end = course.worldAt(state.s, state.lateral);
  return {metres: Math.hypot(end.x - start.x, end.z - start.z), regions: [...regions], mud: state.surfaceMud};
}
{
  const shares = {};
  for (const car of ['nissan_skyline_gtr_r34', 'titan_monster']) {
    const mud = distance(car, 112, -60), meadow = distance(car, 112, -10);
    check(mud.regions.every(id => id === 'far-mud'), `${car} stays in the mud (${mud.regions})`);
    check(meadow.regions.every(id => id === 'far-meadow'), `${car} stays on the meadow (${meadow.regions})`);
    check(mud.mud > 0, `${car}'s wheels sink in the mud`);
    shares[car] = mud.metres / meadow.metres;
  }
  check(shares.nissan_skyline_gtr_r34 < shares.titan_monster * .75,
    `the mud slows the Skyline's narrow tyres more than the monster truck's wide ones (${shares.nissan_skyline_gtr_r34.toFixed(2)} against ${shares.titan_monster.toFixed(2)} of their meadow distance)`);
  console.log(`Mud: the Skyline makes ${shares.nissan_skyline_gtr_r34.toFixed(2)} of its meadow distance, the monster truck ${shares.titan_monster.toFixed(2)}.`);
}

// --- Every place of the region's data sits on its ground. ---
setScablandsOpenMarks([FAR_SIDE_MARK]);
check(FAR_SIDE_PLACES.length === FAR_PLACES.length && FAR_SIDE_PLACES.every(place => place.region === 'far-side'), 'every place is the Far Side\'s');
for (const place of FAR_SIDE_PLACES) {
  const {x, y, z} = place.position, local = FAR_PLACES.find(row => row.id === place.id);
  near(y, scablandsSurfaceHeightAt(x, z), .01, `${place.id} sits on the ground`);
  check(inFarSide(x, z), `${place.id} is inside the Far Side`);
  const water = farSideWaterAt(local.x, local.z);
  if (place.water) check(water?.kind === 'pond', `${place.id} is the pond's water`);
  else check(water === null, `${place.id} is dry`);
}
for (const id of ['low-road', 'low-road-family-1', 'low-road-family-2']) {
  const local = FAR_PLACES.find(row => row.id === id), heights = [];
  for (let a = 0; a < 8; a++) heights.push(farSideHeightAt(local.x + Math.cos(a) * local.radius * .6, local.z + Math.sin(a) * local.radius * .6));
  check(Math.max(...heights) - Math.min(...heights) < .25, `${id} stands on level ground`);
}
// The kit's buildings stand on level, dry ground over their whole footprint; everything else of the kit is on dry ground.
for (const item of FAR_KIT) {
  if (item.place) check(Math.hypot(item.x - farPlace(item.place).x, item.z - farPlace(item.place).z) <= farPlace(item.place).radius + 30,
    `${item.part} stands at ${item.place}`);
  check(farSideWaterAt(item.x, item.z) === null && !inLongBottom(item.x, item.z), `${item.part} stands on dry ground`);
  if (!item.footprint) continue;
  const [a, b, , d] = kitCorners(item), heights = [];
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
    const x = a.x + (b.x - a.x) * i / 12 + (d.x - a.x) * j / 12, z = a.z + (b.z - a.z) * i / 12 + (d.z - a.z) * j / 12;
    heights.push(farSideHeightAt(x, z));
    check(farSideWaterAt(x, z) === null, `${item.part}'s footprint is dry at (${x.toFixed(1)}, ${z.toFixed(1)})`);
  }
  check(Math.max(...heights) - Math.min(...heights) < .25, `${item.part} stands on level ground (${(Math.max(...heights) - Math.min(...heights)).toFixed(2)} m)`);
}
// The mill's wheel side faces the river: the wheel, at the part's +X, is the side nearest the river.
{
  const mill = FAR_KIT.find(item => item.part === 'highwater-mill'), c = Math.cos(mill.yaw), s = Math.sin(mill.yaw);
  const wheel = {x: mill.x + 5.58 * c, z: mill.z - 5.58 * s}, back = {x: mill.x - 4 * c, z: mill.z + 4 * s};
  check(nearestOnLine(FAR_RIVER, wheel.x, wheel.z).distance < nearestOnLine(FAR_RIVER, back.x, back.z).distance,
    'the mill\'s wheel is on its river side');
}
// The places FAR-JOBS needs from section 5 are all here.
for (const id of ['far-portal', 'highwater-mill', 'long-bottom', 'top-pond', 'low-road', 'spill-flag-1', 'spill-flag-4'])
  check(FAR_SIDE_PLACES.some(place => place.id === id), `the place ${id} is in the data`);
check(FAR_DRIVE.pond.waterDepth === 1 && FAR_DRIVE.ford.waterDepth < FAR_DRIVE.river.waterDepth, 'the ford is shallower than the river');

// --- The chase camera in the bore (the drawing's rule, read headless). The bore falls 1 in 10, so 8.7 m behind a car going
// down it the floor is 0.87 m above the car's feet. The camera must still find the bore, not stand on the hill above it
// (the first look's chase pictures at the join were taken from the hill). ---
{
  const duel = startVisit(true), course = duel.course;
  const tubes = [['the Scablands tube', FAR_JOIN.scablands.join.z - 4, FAR_JOIN.scablands.mouth],
    ['the Far Side tube', farMouth.z - 12, farMouth]];
  for (const [label, z, mouth] of tubes) {
    const feet = mouth.y - (z - mouth.z) * JOIN.grade, car = {x: mouth.x, y: feet, z};
    for (const back of [8.7, 16, NARROW_BORE.chase.back, NARROW_BORE.wide.back]) {
      const at = {x: mouth.x, y: feet + 3.65, z: z - back}, surface = scablandsSurfaceHeightAt(at.x, at.z);
      const without = {...at};
      raiseScablandsCamera(course, without, car, feet, scablandsSurfaceHeightAt);
      check(without.y > surface, `${label}, ${back} m back: without the rise the camera's test misses the bore`);
      const camera = {...at};
      raiseScablandsCamera(course, camera, car, feet, scablandsSurfaceHeightAt, FAR_CAMERA_RISE);
      check(camera.y < feet + JOIN.radius * 1.6 && camera.y >= feet + back * JOIN.grade + 1.2 - 1e-9,
        `${label}, ${back} m back: with it the camera stays in the bore, above its floor (${camera.y.toFixed(2)} at feet ${feet.toFixed(2)})`);
      const behind = course.nearest(at.x, at.z, duel.state.s);
      near(course.groundAt(behind.s, behind.lateral, feet + FAR_CAMERA_RISE).y, feet + back * JOIN.grade, .05,
        `${label}, ${back} m back: the ground behind the car is the bore's floor`);
    }
  }
}
// --- A car in the bore is drawn tilted with the bore's floor, not with the hill over it (round 2's look: 12 m inside the far
// mouth the Teeth's face stands over the bore, and a road car was drawn nose down, showing its underside). ---
{
  const duel = startVisit(true), course = duel.course, grade = Math.atan(JOIN.grade), deg = value => (value * 180 / Math.PI).toFixed(1);
  for (const [label, z, mouth] of [['the Far Side tube by its mouth', farMouth.z - 12, farMouth],
    ['the Far Side tube at its join', FAR_JOIN.farSide.join.z, farMouth],
    ['the Scablands tube by its join', FAR_JOIN.scablands.join.z - 4, FAR_JOIN.scablands.mouth]]) {
    const feet = mouth.y - (z - mouth.z) * JOIN.grade, at = course.nearest(mouth.x, z, duel.state.s);
    const bore = course.groundTunnels.tubeAt({x: mouth.x, y: feet, z}, feet, .6);
    check(!!bore, `${label}: the car stands in the bore`);
    const hill = vehicleGroundSlope(course, at.s, at.lateral, 0 - course.at(at.s).heading);
    for (const [way, yaw, sign] of [['going south', 0, 1], ['going north', Math.PI, -1], ['across', Math.PI / 2, 0]]) {
      const slope = boreGroundSlope(bore.tube, yaw);
      check(Math.abs(slope.pitch - sign * grade) < 1e-6 && Math.abs(Math.abs(slope.roll) - (sign ? 0 : grade)) < 1e-6,
        `${label}, ${way}: the car tilts with the floor (pitch ${deg(slope.pitch)}°, roll ${deg(slope.roll)}°)`);
    }
    if (label.endsWith('mouth')) check(Math.abs(hill.pitch) > .5, `${label}: the hill over it would have tipped the car ${deg(hill.pitch)}°`);
  }
}
// --- In the narrow bore the chase and wide cameras come in closer and lower over a little over half a second, and go back out
// of it; the driver's seat stays where it is, and a wide bore (the Scablands' own, 4.5 m round and more) changes nothing. ---
{
  const duel = startVisit(true), tunnels = duel.course.groundTunnels;
  const feet = farMouth.y + 30 * JOIN.grade, inBore = {x: farMouth.x, y: feet, z: farMouth.z - 30};
  check(inNarrowBore(tunnels, inBore, feet), 'the Far Side tube is a narrow bore');
  const valley = farToWorld(0, -380), ground = farSideHeightAt(0, -380);
  check(!inNarrowBore(tunnels, {x: valley.x, y: ground, z: valley.z}, ground), 'the valley is not');
  check(!inNarrowBore(tunnels, {...inBore, y: feet + 40}, feet + 40), 'nor the Teeth above the bore');
  const wide = {tubeAt: () => ({tube: {radius: 4.5}})};
  check(!inNarrowBore(wide, inBore, feet), 'a 9 m bore is not narrow');
  let share = 0;
  for (let t = 0; t < NARROW_BORE.seconds * .5; t += 1 / 60) share = stepNarrowBore(share, true, 1 / 60);
  check(share > .4 && share < .6, `half way in after half the time (${share.toFixed(2)})`);
  for (let t = 0; t < NARROW_BORE.seconds; t += 1 / 60) share = stepNarrowBore(share, true, 1 / 60);
  check(share === 1, 'all the way in');
  const chase = narrowBoreChase('chase', false, 1, -8.7, 3.65), wideCamera = narrowBoreChase('wide', false, 1, -16, 5.6);
  near(chase.back, -NARROW_BORE.chase.back, 1e-9, 'the chase camera comes in'); near(chase.height, NARROW_BORE.chase.height, 1e-9, 'and down');
  near(wideCamera.back, -NARROW_BORE.wide.back, 1e-9, 'the wide camera comes in'); near(wideCamera.height, NARROW_BORE.wide.height, 1e-9, 'and down');
  check(chase.height < JOIN.radius * 1.55 - .3 && wideCamera.height < JOIN.radius * 1.55 - .3, 'both stand under the bore\'s roof');
  const hood = narrowBoreChase('hood', false, 1, .8, 1.38);
  check(hood.back === .8 && hood.height === 1.38, 'the driver\'s seat is unchanged');
  const out = narrowBoreChase('chase', false, 0, -8.7, 3.65);
  check(out.back === -8.7 && out.height === 3.65, 'out of the bore the chase camera is the usual one');
  for (let t = 0; t < NARROW_BORE.seconds * 1.1; t += 1 / 60) share = stepNarrowBore(share, false, 1 / 60);
  check(share === 0, 'and it goes back out');
}

// --- The shores are one smooth slope through the water's edge: no step where the river's bed meets its bank, or where the
// pond's dish meets its shelf (the first look saw both as hard lines). ---
{
  const steepest = (heightAt, from, to, step = .05) => {
    let most = 0;
    for (let a = from; a < to; a += step) most = Math.max(most, Math.abs(heightAt(a + step) - heightAt(a)) / step);
    return most;
  };
  const pond = farPlace('top-pond');
  // Slice 4: the shore wanders, so each direction's rim is its own (pondShoreAt); the bank must still be a slope, at most 0.3.
  const radii = [];
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 18) {
    const along = r => farSideHeightAt(pond.x + r * Math.cos(angle), pond.z + r * Math.sin(angle)), shore = pondShoreAt(angle);
    radii.push(shore.radius);
    const slope = steepest(along, shore.radius - 3, shore.radius + 14);
    check(slope < .3, `the Top Pond's shore at ${angle.toFixed(2)} rad is a slope, not a step (steepest ${slope.toFixed(2)})`);
    check(along(shore.radius - .5) < FAR_LAND.pondWater && along(shore.radius + 1) > FAR_LAND.pondWater,
      `and the water's edge is at the dish's rim (${angle.toFixed(2)} rad)`);
    check(farSideWaterAt(pond.x + (shore.radius - .5) * Math.cos(angle), pond.z + (shore.radius - .5) * Math.sin(angle))?.kind === 'pond'
      && farSideWaterAt(pond.x + (shore.radius + 1.5) * Math.cos(angle), pond.z + (shore.radius + 1.5) * Math.sin(angle)) === null, 'and the water ends there');
    // The ground dips down to the water: 6 m back from it, it stands well above it.
    check(along(shore.radius + 6) > FAR_LAND.pondWater + .6, `the bank stands up from the water at ${angle.toFixed(2)} rad (${(along(shore.radius + 6) - FAR_LAND.pondWater).toFixed(2)} m at 6 m)`);
  }
  check(Math.max(...radii) - Math.min(...radii) > 4, `the Top Pond's shore is uneven (${Math.min(...radii).toFixed(1)} to ${Math.max(...radii).toFixed(1)} m out)`);
  // Along the built stone bank the shore keeps its line, and the bank's foot stands in the water.
  const dam = FAR_KIT.find(item => item.part === 'top-pond-bank'), damAngle = Math.atan2(dam.z - pond.z, dam.x - pond.x);
  near(pondShoreAt(damAngle).radius, FAR_LAND.pondBasin, .05, 'the shore keeps its line along the stone bank');
  check(Math.hypot(dam.x - pond.x, dam.z - pond.z) > pondShoreAt(damAngle).radius, 'and the stone bank stands at the water\'s edge');
  // Reeds stand at the water's edge in patches, never along the stone bank; stones sit half in the water where the bank is steep.
  const edge = farPondEdge();
  check(edge.reeds.length >= 40 && edge.stones.length >= 6, `the pond's edge has reeds and stones (${edge.reeds.length} reed clumps, ${edge.stones.length} stones)`);
  for (const [kind, rows, deepest] of [['reed', edge.reeds, .55], ['stone', edge.stones, .6]]) for (const row of rows) {
    const out = Math.hypot(row.x - pond.x, row.z - pond.z) - pondShoreAt(row.angle).radius;
    check(Math.abs(out) < 1.6 && row.y > FAR_LAND.pondWater - deepest && Math.abs(row.y - farSideHeightAt(row.x, row.z)) < 1e-9,
      `a ${kind} stands at the water's edge on the ground (${out.toFixed(2)} m out)`);
    check(pondShoreAt(row.angle).natural > .55, `and not along the stone bank`);
  }
  // The muddy margin drives as mud, as the Long Bottom does; the shore past it and the water do not.
  let margins = 0;
  for (let angle = 0; angle < Math.PI * 2; angle += .05) {
    const shore = pondShoreAt(angle);
    if (shore.margin < 1.5) continue;
    const at = r => [pond.x + r * Math.cos(angle), pond.z + r * Math.sin(angle)];
    const inMargin = farSideDriveAt(...at(shore.radius + shore.margin * .3)), past = farSideDriveAt(...at(shore.radius + shore.margin + 3));
    check(inMargin.id === 'far-mud' && inMargin.name === 'The Top Pond’s margin' && inMargin.soft === true, `the pond's margin at ${angle.toFixed(2)} rad drives as mud`);
    check(past.id === 'far-meadow', `and past it is meadow (${past.id})`);
    margins++;
  }
  check(margins > 10, `the pond has a muddy margin in places (${margins} directions)`);
  check(mudDrive(.3).name === 'The Long Bottom' && mudDrive(.3) !== mudDrive(.3, 'The Top Pond’s margin'), 'the Long Bottom\'s mud keeps its name');
  const patches = new Set(edge.reeds.map(row => Math.round(Math.atan2(Math.sin(row.angle), Math.cos(row.angle)) * 2)));
  check(patches.size >= 3 && patches.size < 12, `the reeds stand in patches, not all round (${patches.size} half-radian stretches)`);
  for (const [x, z] of [[33, -320], [27, -180], [130, -106], [250, -96], [420, 60]]) {
    const river = nearestOnLine(FAR_RIVER, x, z), point = river.index;
    const a = FAR_RIVER.points[point - 1], b = FAR_RIVER.points[point], length = Math.hypot(b.x - a.x, b.z - a.z);
    const across = d => farSideHeightAt(x - (b.z - a.z) / length * d, z + (b.x - a.x) / length * d);
    const slope = steepest(across, FAR_LAND.riverHalfWidth - 2, FAR_LAND.riverHalfWidth + 2);
    check(slope < .7, `the river's bank at (${x}, ${z}) is a slope, not a step (steepest ${slope.toFixed(2)})`);
  }
}

// --- The drawing's measure of the track flips sign only across the track itself, so that no track is drawn where none is
// (a measure that flipped far from the track, past its start, would draw a phantom line of track there). ---
{
  const scene = createFarSideScene({tunnels: startVisit(true).course.groundTunnels, loadAsset: async () => null});
  const fine = scene.land.getObjectByName('Far Side ground (near)').geometry;
  const track = fine.attributes.aFarTrack, position = fine.attributes.position, index = fine.index;
  let flips = 0, tris = 0;
  for (let i = 0; i < index.count; i += 3) {
    const values = [0, 1, 2].map(k => track.getX(index.getX(i + k)));
    if (Math.min(...values) < 0 && Math.max(...values) > 0 && Math.min(...values.map(Math.abs)) > 3) flips++;
    tris++;
  }
  // Slice 5: 2 m only where the ground shows its detail, 4 m blocks on the open meadow, and no crack where they meet: every
  // edge inside the mesh is shared by two triangles, and an edge used once lies on the mesh's outer edge.
  check(tris > 70000 && tris < 120000, `the near ground is fine only where it shows detail (${tris} triangles, 218,240 at 2 m everywhere)`);
  const edges = new Map(), key = (p, q) => p < q ? `${p},${q}` : `${q},${p}`;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    for (let k = 0; k < 3; k++) { const edge = key(corners[k], corners[(k + 1) % 3]); edges.set(edge, (edges.get(edge) ?? 0) + 1); }
  }
  let inner = 0, over = 0;
  for (const [edge, uses] of edges) {
    if (uses > 2) over++;
    if (uses !== 1) continue;
    const [p, q] = edge.split(',').map(Number), onRim = n => [position.getX(n) === -260, position.getX(n) === 360, position.getZ(n) === -452, position.getZ(n) === 252];
    if (!onRim(p).some((on, side) => on && onRim(q)[side])) inner++;
  }
  check(inner === 0 && over === 0, `the near ground has no cracks (${inner} open edges inside it, ${over} edges used three times)`);
  // Every triangle faces up.
  let down = 0;
  for (let i = 0; i < index.count; i += 3) {
    const [p, q, r] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const ax = position.getX(q) - position.getX(p), az = position.getZ(q) - position.getZ(p), bx = position.getX(r) - position.getX(p), bz = position.getZ(r) - position.getZ(p);
    if (az * bx - ax * bz <= 0) down++;
  }
  check(down === 0, `every triangle of the near ground faces up (${down} do not)`);
  for (const [x, z, what] of [[6, -104, 'the ford'], [-180, 150, 'the Top Pond'], [0, -400, 'the mouth'], [160, -60, 'the Long Bottom'], [-11, -250, 'the track']])
    check(needsFineGround(x, z), `the ground at ${what} is drawn at 2 m`);
  check(!needsFineGround(-150, -200) && !needsFineGround(250, 200), 'and the open meadow at 4 m');
  check(flips === 0, `the track's measure flips only on the track (${flips} triangles flip away from it)`);
  let onLine = 0;
  for (let i = 0; i < position.count; i += 97) {
    const x = position.getX(i), z = position.getZ(i), lateral = Math.abs(track.getX(i)), nearest = nearestOnLine(FAR_TRACK, x, z);
    // Past its start and its end the measure runs on along the track's line (the look ends the track's drawing there).
    const beyond = nearest.index === 1 && nearest.t === 0 || nearest.index === FAR_TRACK.points.length - 1 && nearest.t === 1;
    if (lateral < 20 && !beyond) { near(lateral, nearest.distance, .01, 'the measure is the distance to the track'); onLine++; }
  }
  check(onLine > 20, 'enough corners near the track were measured');
  // The veil at the mouth ahead: dark at the join, clear a second and a half later, and none for a scene made after a join.
  check(scene.join({count: 0}, 0) === 0, 'no veil before a join');
  check(scene.join({count: 1, to: 'far-side'}, 0) === 1, 'at the join the far mouth is veiled');
  let opacity = 1, last = 1, steady = true;
  for (let t = 0; t < FAR_MOUTH_FADE_SECONDS + .2; t += 1 / 60) { opacity = scene.join({count: 1, to: 'far-side'}, 1 / 60); steady &&= opacity <= last + 1e-9; last = opacity; }
  check(steady && opacity === 0, 'the veil clears steadily over the fade');
  near(mouthVeilOpacity(FAR_MOUTH_FADE_SECONDS / 2), .5, 1e-9, 'half way through the fade the veil is half dark');
  check(scene.join({count: 2, to: 'scablands'}, 0) === 1 && scene.group.getObjectByName('Scablands mouth veil').visible, 'going home the Scablands mouth is veiled');
  check(!scene.group.getObjectByName('Far Side mouth veil').visible, 'and the far one is not');
  const later = createFarSideScene({tunnels: startVisit(true).course.groundTunnels, loadAsset: async () => null});
  check(later.join({count: 3, to: 'far-side'}, 0) === 0, 'a scene made after a join shows no veil');
  // The water (round 3): drawn after rain's wet ground, so the wet ground's puddles in the river's bed do not darken it.
  const wetGround = /'Rain wet ground';[^\n]*?renderOrder = ([\d.]+)/.exec(readFileSync(new URL('../src/render/rain-view.js', import.meta.url), 'utf8'));
  check(wetGround && FAR_WATER.renderOrder > Number(wetGround[1]), `the water is drawn after rain's wet ground (${FAR_WATER.renderOrder} after ${wetGround?.[1]})`);
  for (const name of ['Far Side river', 'The Top Pond'])
    check(scene.land.getObjectByName(name)?.renderOrder === FAR_WATER.renderOrder, `${name} is drawn at the water's order`);
  check(scene.rain(.5) === .5 && scene.rain(3) === 1 && scene.rain(-1) === 0 && scene.rain(NaN) === 0, 'the rain on the water runs 0 to 1');
  // It mirrors less than the whole sky (darker than the sky), more the lower the eye looks across it, less at the bank.
  const {mirror, edge} = FAR_WATER;
  check(0 < mirror.facing && mirror.facing < mirror.low && mirror.low < 1, `it mirrors ${mirror.facing} of the sky from above and ${mirror.low} across`);
  check(0 < edge.dark && edge.dark < 1 && 0 < edge.from && edge.from < edge.to, 'and is darker in a band at the shore');
  // Every piece of three's shader it adds to is there (a missing one would leave the water unlit or the rings unmade).
  const water = createFarWaterMaterial(), shader = {uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader,
    fragmentShader: THREE.ShaderLib.physical.fragmentShader};
  water.material.onBeforeCompile(shader);
  check(shader.vertexShader.includes('vFarDepth=aDepth'), 'the water\'s depth reaches its fragments');
  for (const [mark, what] of [['diffuseColor.a=smoothstep', 'the shore line'], ['fRing=exp', 'the rain rings'],
    ['totalEmissiveRadiance+=fSky*fMirror', 'the mirrored sky'], ['vec3 fSky=fogColor', 'the sky\'s grey from the fog']])
    check(shader.fragmentShader.includes(mark), `the water's shader makes ${what}`);
  check(shader.uniforms.uFarRain === water.uniforms.uFarRain && water.rain(.25) === .25 && shader.uniforms.uFarRain.value === .25, 'its rain level reaches the shader');
  water.material.dispose();
  scene.dispose(); later.dispose();
}

// --- The reeds sway: in still air a little, in the rain more, and leaning with the wind that drives the rain. ---
{
  const {sway} = FAR_REEDS, wind = Math.hypot(...RAIN_LOOK.fall.wind), down = RAIN_LOOK.fall.wind.map(v => v / wind);
  const edge = farPondEdge(), tallest = 1.9 * Math.max(...edge.reeds.map(reed => reed.size));
  let biggest = 0, still = 0, along = 0, samples = 0;
  const clumps = new Set();
  for (const reed of edge.reeds.slice(0, 30)) for (let seconds = 0; seconds < 12; seconds += .25) {
    const foot = reedSwayAt(reed.x, reed.z, 0, seconds, 1), calm = reedSwayAt(reed.x, reed.z, tallest, seconds, 0), storm = reedSwayAt(reed.x, reed.z, tallest, seconds, 1);
    check(foot.x === 0 && foot.z === 0 && foot.drop === 0, 'a reed\'s foot stays where it stands');
    biggest = Math.max(biggest, Math.hypot(storm.x, storm.z)); still = Math.max(still, Math.hypot(calm.x, calm.z));
    along += storm.x * down[0] + storm.z * down[1]; samples++;
    check(storm.drop >= 0 && storm.drop < .1, `the tip stays on its blade as it bends (drops ${storm.drop.toFixed(3)} m)`);
    if (seconds === 3) clumps.add(Math.round(Math.hypot(storm.x, storm.z) * 100));
  }
  check(biggest > .2 && biggest < .5, `in the rain the tallest tip sways up to ${biggest.toFixed(2)} m, under half a metre`);
  check(still > .02 && still < .12, `in still air it sways a little (${still.toFixed(2)} m)`);
  check(along / samples > sway.lean * .5, `in the rain the reeds lean on the whole with the wind that drives it (${(along / samples).toFixed(2)} m downwind)`);
  check(clumps.size > 8, `the clumps do not sway in step (${clumps.size} different bends at one moment)`);
  const middle = reedSwayAt(edge.reeds[0].x, edge.reeds[0].z, tallest / 2, 3, 1), tip = reedSwayAt(edge.reeds[0].x, edge.reeds[0].z, tallest, 3, 1);
  check(Math.hypot(middle.x, middle.z) < Math.hypot(tip.x, tip.z) * .3, 'a blade bends most at its tip');
  const reeds = createReeds([new THREE.Matrix4()]), shader = {uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader};
  reeds.material.onBeforeCompile(shader);
  check(shader.vertexShader.includes('mvPosition.xyz=farReedBend(') && !shader.vertexShader.includes('#include <project_vertex>'), 'the reeds\' shader bends them');
  const depth = {uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader};
  reeds.customDepthMaterial.onBeforeCompile(depth);
  check(depth.vertexShader.includes('mvPosition.xyz=farReedBend(') && depth.uniforms.uFarReedTime === shader.uniforms.uFarReedTime, 'and their shadows bend with them');
  check(reeds.userData.excludeAmbientOcclusion === true, 'the contact shading leaves the reeds out, as its pass does not bend them');
  reeds.userData.farReeds.animate(4.5); reeds.userData.farReeds.rain(2);
  check(shader.uniforms.uFarReedTime.value === 4.5 && shader.uniforms.uFarReedRain.value === 1, 'the time and the rain reach the shader');
  reeds.geometry.dispose(); reeds.material.dispose(); reeds.customDepthMaterial.dispose();
  const scene = createFarSideScene({tunnels: startVisit(true).course.groundTunnels, loadAsset: async () => null});
  const inScene = scene.land.getObjectByName('Top Pond reeds');
  const pondAt = farToWorld(-180, 150);
  scene.update(pondAt.x, pondAt.z); scene.animate(7); scene.rain(.6);
  check(inScene.userData.farReeds.uniforms.uFarReedTime.value === 7 && inScene.userData.farReeds.uniforms.uFarReedRain.value === .6, 'the scene sways its reeds with the race\'s time and the rain');
  let depthFreed = false; inScene.customDepthMaterial.addEventListener('dispose', () => { depthFreed = true; });
  scene.dispose();
  check(depthFreed, 'the scene frees the reeds\' shadow material when it goes');
}

// --- The small map draws the Far Side when the car is in it, and only then. ---
{
  const duel = startVisit(true);
  const valley = farToWorld(60, -60);
  check(atFarSide(duel.course, {x: valley.x, z: valley.z}), 'the small map draws the Far Side for a car in it');
  check(!atFarSide(duel.course, {x: FAR_JOIN.scablands.mouth.x, z: FAR_JOIN.scablands.mouth.z - 50}), 'and the Scablands for a car there');
  check(!atFarSide(startVisit(false).course, {x: valley.x, z: valley.z}), 'and never with the switch off');
  // A context that records what is written, and where, at the font's size (a letter is 0.6 of the size wide).
  const letter = state => .6 * Number(/(\d+)px/.exec(state.font ?? '')?.[1] ?? 12);
  const draw = (car, drawMap = drawFarSideMap, size = undefined) => {
    const drawn = {texts: [], at: [], fills: 0, strokes: 0, arrows: 0}, state = {};
    const context = new Proxy({fillText: (text, x, y) => { drawn.texts.push(String(text)); drawn.at.push({text: String(text), x, y, letter: letter(state)}); },
      fill: () => drawn.fills++, stroke: () => drawn.strokes++, measureText: text => ({width: String(text).length * letter(state)})},
    {get: (target, key) => key in target ? target[key] : key in state ? state[key] : () => {}, set: (target, key, value) => (state[key] = value, true)});
    drawMap(context, {car: {...car, heading: 0}, target: null}, size);
    return drawn;
  };
  const boxesOf = (drawn, names) => drawn.at.filter(item => names.has(item.text))
    .map(item => ({x: item.x - item.text.length * item.letter / 2 - 3, y: item.y - item.letter * 1.25, w: item.text.length * item.letter + 6, h: item.letter * 2.5}));
  const crossing = boxes => boxes.some((box, index) => boxes.some((other, j) => j > index &&
    box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h));
  const west = farToWorld(-60, -250), drawn = draw(west);
  for (const name of ['HIGHWATER MILL', 'THE LONG BOTTOM', 'THE FAR SIDE']) check(drawn.texts.includes(name), `the small map names ${name}`);
  check(drawn.fills >= 5 && drawn.strokes > 5, 'and draws the valley, the water and the track');
  // Its names never lie on top of each other, wherever the car is (round 1's names piled up at the valley's foot).
  const names = new Set(Object.values(FAR_MAP_NAMES));
  for (const [x, z] of [[-60, -250], [0, -380], [40, -120], [180, -60], [-180, 150], [120, 40], [0, 0]]) {
    const boxes = boxesOf(draw(farToWorld(x, z)), names);
    check(boxes.length >= 2 && !crossing(boxes), `the small map's names stand apart with the car at (${x}, ${z}) (${boxes.length} names)`);
  }
  const edge = farFloorEdge();
  check(edge.length === 180 && edge.every(point => !inLongBottom(point.x, point.z)), 'the valley floor has its edge');
  // The big map (M, slice 3): the whole valley floor on it, every place named and the way home, wherever the car is.
  const BIG = {width: 1400, height: 1000}, view = farBigView(BIG);
  check(edge.every(point => { const p = toScreen(view, point.x + FAR_SIDE_REGION.origin.x, point.z + FAR_SIDE_REGION.origin.z);
    return p.x >= 0 && p.x <= BIG.width && p.y >= 0 && p.y <= BIG.height; }), 'the big map shows the whole valley floor');
  const bigNames = new Set([...Object.values(FAR_MAP_NAMES), `▲ ${FAR_MAP_HOME}`]);
  for (const [x, z] of [[0, -400], [40, -120], [180, -60], [-180, 150], [300, 20]]) {
    const drawn = draw(farToWorld(x, z), drawFarSideBigMap, BIG), boxes = boxesOf(drawn, bigNames);
    check(boxes.length === bigNames.size && !crossing(boxes), `the big map names every place and the way home apart with the car at (${x}, ${z}) (${boxes.length} of ${bigNames.size})`);
    check(drawn.at.every(item => !bigNames.has(item.text) || item.letter >= 12), 'in writing larger than the small map\'s');
  }
  // The way home is the drive up the track to the tunnel's mouth: nothing at the mouth, longer the further down the valley.
  const home = [[0, -415], [-11, -190], [40, -110], [120, 40], [300, 20]].map(([x, z]) => farSideWayHome(farToWorld(x, z)).metres);
  check(home[0] < 10 && home.every((metres, index) => !index || metres > home[index - 1]), `the way home lengthens down the valley (${home.map(Math.round).join(', ')} m)`);
  near(home[1], 412 - 190, 3, 'and runs along the track');
}
setScablandsOpenMarks([]);

console.log(`FAR-REGION: ${checks} checks pass.`);
