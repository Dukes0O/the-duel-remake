// The bellows rule checked against its own files (src/world/jobs/bellows-rule.js and src/world/boneyard-wrecks.js), and the
// parts of the arena, the job engine, the weapons, the gauge and the results screen that read it. These checks were the
// bellows half of the old Run Him Down suite (tools/test-everburn-job3.mjs, removed with the job in 254847239). The rule is
// still used, so its checks stay. Nothing here builds the removed job: the one chase step the rule needs is written below.
// Memory only: no save is read or written.
import assert from 'node:assert/strict';
import {loadGeometry} from './world-outlines.mjs';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {BELLOWS_RULE, BELLOWS_LINES, bellowsPay, bellowsSentence, bellowsGrade, bellowsClosingLineId,
  stepBellowsLoad, bellowsAshBox, stepBellowsAsh, bellowsThiefSpeedKmh, bellowsBoneyardSpeedKmh,
  bellowsBlockingSide, bellowsBlockingMove, stepBellowsPursuit, stepBellowsEnding,
  bellowsWreckRoute, stepBellowsChase, bellowsFootStart, bellowsRestartPlaces, bellowsRoadFacts} from '../src/world/jobs/bellows-rule.js';
import {BONEYARD_WRECKS, boneyardWrecks} from '../src/world/boneyard-wrecks.js';
import {LAND} from '../src/world/scablands-names.js';
import {SCABLANDS_SOLIDS} from '../src/world/scablands-solids.js';
import {ROAD_NET} from '../src/world/scablands-road.js';
import {sweepObstacle, CAR_HALF_WIDTH} from '../src/collision.js';
import {captionSeconds} from '../src/story/caption-queue.js';
import {worldReturnNotice} from '../src/screen-hud.js';
import {FIGHTER_RULES} from '../src/onfoot.js';
import {tinTownGateFor} from '../src/world/tin-town-gate.js';
import {brandSites} from '../src/world/jobs/brand-sites.js';
import '../src/story/ember-lines.js'; // Cinder's closing lines, read through the results screen

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const eq = (actual, expected, message) => { assert.equal(actual, expected, message); checks++; };
const same = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const throwsWith = (fn, expected) => { assert.throws(fn, expected); checks++; };
const near = (actual, expected, tolerance, message) => check(Math.abs(actual - expected) < tolerance, `${message ?? 'near'}: ${actual} is not within ${tolerance} of ${expected}`);

// ---- The one chase step the rule needs, built from the land (the old suite took it from the job) -----------------------
// A chase step with the town gate, the road and the wreck line as the rule reads them. The town gate, the roads and the
// Boneyard come from the land's own tables; nothing here is the removed job.
const place = (id, point, radius = 12) => Object.freeze({id, position: Object.freeze({x: point.x, y: 0, z: point.z}), radius});
const forge = place('cold-forge', LAND.at('tin-town', 25, 14), 8);
const southGate = tinTownGateFor(LAND).gate;
const townLights = brandSites(LAND);
const wingGap = place('wing-gap', LAND.at('boneyard', -284, 166));
const tinRoad = ROAD_NET.road('tin-road');
const wreckRoute = bellowsWreckRoute(BONEYARD_WRECKS, tinRoad.points[0], wingGap.position);
const route = Object.freeze({
  road: Object.freeze([place('thief-town-gate', southGate),
    ...[...tinRoad.points].reverse().map((point, index) => place(`thief-road-${index}`, point))]),
  wrecks: Object.freeze(wreckRoute.line.map((point, index) => place(index === 0 ? 'plane-row' : `thief-wreck-${index}`, point))),
  wide: Object.freeze(wreckRoute.wide.map((point, index) => place(`thief-wide-${index}`, point))),
  roadWidthMetres: tinRoad.halfWidth * 2,
  wideExtraMetres: wreckRoute.wideExtraMetres,
});
const thiefPath = Object.freeze([...route.road, ...route.wrecks.slice(1)]);
const townGatePlace = place('town-gate', southGate);
const carStart = Object.freeze({x: forge.position.x, z: forge.position.z,
  heading: Math.atan2(townGatePlace.position.x - forge.position.x, townGatePlace.position.z - forge.position.z)});
const townBox = Object.freeze({
  minX: Math.min(...townLights.ashEntries.map(entry => entry.position.x)), maxX: Math.max(...townLights.ashEntries.map(entry => entry.position.x)),
  minZ: Math.min(...townLights.ashEntries.map(entry => entry.position.z)), maxZ: Math.max(...townLights.ashEntries.map(entry => entry.position.z))});
const chaseDefinition = Object.freeze({id: 'bellows-rule-fixture', storyId: 'everburn', number: 3, name: 'Run Him Down', kind: 'chase',
  captions: Object.freeze(Object.fromEntries(Object.entries(BELLOWS_LINES).map(([id, text]) => [`bellows.${id}`, text]))),
  steps: [Object.freeze({kind: 'chase', what: 'Stop the thief and bring back the bellows.', bellows: true, targetId: 'ash-man-bellows-thief',
    path: thiefPath, bellowsRoute: route, roadWidthMetres: route.roadWidthMetres, carStart,
    townGate: Object.freeze({...townGatePlace, through: southGate.through, opening: southGate.opening, box: townBox}),
    bellowsFootStart: bellowsFootStart(forge.position, townLights.lamps[0].position),
    actor: {id: 'ash-man-bellows-thief', renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 20, speed: 17, path: thiefPath},
    bellowsRiders: Object.freeze([-1, 1].map((side, index) => Object.freeze({
      id: `bellows-furnace-rider-${index + 1}`, renderCar: 'dusthawk_rally', vehicleLook: 'ash-ember-hauler', physicsCar: 'bully', health: 100,
      start: place(`bellows-rider-post-${index + 1}`, {x: wingGap.position.x + side * BELLOWS_RULE.riderPostSideMetres,
        z: wingGap.position.z + BELLOWS_RULE.riderPostAheadMetres})}))),
    reward: 'flamethrower', lentWeapon: 'cinders-hand-flamer'})]});
const fixtureStep = chaseDefinition.steps[0];

throwsWith(() => stepBellowsPursuit({}, {roadMetres: 800, behindMetres: 10}, 0),
  {message: 'The thief needs the pursuing car’s road point for his sack.'});

// ---- Slice 11.2: every reported weapon contact damages the load, never earns a knock -------------------------------------
for (const [weapon, damage] of [['rpg', 40], ['rocket-pod', 40], ['bomb', 40],
  ['sticky-bomb', 40], ['crossbow', 20], ['marksman', 20], ['harpoon', 10], ['scrap-cannon', 10], ['scrap-turret', 10]]) {
  const hit = stepBellowsLoad({}, {weaponHits: [{weapon}], behindMetres: 500}, 0);
  eq(hit.state.bellows, 100 - damage, weapon);
  eq(hit.state.knocks, 0, weapon);
  eq(hit.state.thiefStopped, undefined, weapon);
  eq(hit.events.filter(event => event.lineId === 'bellows.warning').length, 1, weapon);
  eq(stepBellowsLoad(hit.state, {weaponHits: [{weapon}], behindMetres: 500}, 0)
    .events.filter(event => event.lineId === 'bellows.warning').length, 0);
}
eq(stepBellowsLoad({}, {weaponHits: [{weapon: 'bomb'}, {weapon: 'crossbow'}]}, 0).state.bellows, 40);
console.log('PASS weapon load damage and first-contact warning.');

// Native crew shots and rockets must reach the separate job actor too.
const {stepGearProjectile} = await import('../src/crew-gear/projectiles.js');
const {stepRocketPod} = await import('../src/arsenal/rockets.js');
const {stepGearDeployables} = await import('../src/crew-gear/signature.js');
const weaponDuel = {
  state: {status: 'racing', mode: 'wasteland', wastelandGateDiscovered: true,
    opponents: [], onFoot: false, stageTimeSec: 0,
    combat: {bursts: [], serial: 0}, worldJobThingsHit: [],
    arena: {mode: 'world-job', participants: [], worldJob: {actors: [
      {id: 'thief', health: 20, position: {x: 0, y: 0, z: 10}}],
    job: {steps: [{bellows: true, targetId: 'thief'}], stepIndex: 0, stepState: {}}, hitTargets: []}}},
  course: {nearest: (x, z) => ({s: z, lateral: x}),
    groundAt: (s, lateral) => ({x: lateral ?? 0, y: 0, z: s ?? 0, heading: 0})},
  featureFlags: {enabled: () => true}, _obstacles: () => [], emit: () => {},
};
for (const [kind, crewId, damage] of [['marksman', 'dune', 20], ['scrap-cannon', 'tusk', 10],
  ['sticky-bomb', 'nell', 40], ['rocket-pod', null, 40]]) {
  weaponDuel.state.worldJobThingsHit = [];
  const shot = {id: kind, kind, crewId, attackerId: 'player', ownerId: 'player',
    crewGearShot: !!crewId, x: 0, y: 1, z: 0, launchX: 0, launchY: 1, launchZ: 0,
    vx: 0, vy: 0, vz: 40, age: 0, travelled: 0};
  if (crewId) {
    if (kind === 'sticky-bomb') Object.assign(shot, {thrown: true, stuck: true, fuseSeconds: 3, z: 10});
    stepGearProjectile(weaponDuel, shot, .5);
  } else stepRocketPod(weaponDuel, shot, .5);
  const hits = weaponDuel.state.worldJobThingsHit;
  eq(hits.length, 1, `${kind} reaches the thief exactly once.`);
  const result = stepBellowsLoad({}, {weaponHits: hits, behindMetres: 500}, 0);
  eq(result.state.bellows, 100 - damage, kind);
  eq(result.state.knocks, 0, kind);
  eq(weaponDuel.state.arena.worldJob.actors[0].health, 20);
}
weaponDuel.state.worldJobThingsHit = [];
weaponDuel.state.crewGear = {crewId: 'odessa', serial: 0,
  turret: {id: 'turret', x: 0, y: 0, z: 0, age: 0, shotSeconds: 0}};
stepGearDeployables(weaponDuel, .8);
eq(weaponDuel.state.worldJobThingsHit.length, 1, 'The turret shoots the thief.');
eq(stepBellowsLoad({}, {weaponHits: weaponDuel.state.worldJobThingsHit}, 0).state.bellows, 90);
weaponDuel.state.worldJobThingsHit = [];
stepGearDeployables(weaponDuel, 1.6);
eq(weaponDuel.state.worldJobThingsHit.length, 2, 'Separate turret rounds each count.');
weaponDuel.state.worldJobThingsHit = [];
weaponDuel._obstacles = () => [{x: 0, y: 0, z: 5, halfX: 3, halfZ: 1, height: 3, shape: 'box'}];
stepGearProjectile(weaponDuel, {id: 'blocked', kind: 'marksman', crewId: 'dune', crewGearShot: true,
  attackerId: 'player', x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 40, age: 0, travelled: 0}, .5);
eq(weaponDuel.state.worldJobThingsHit.length, 0, 'Scenery stops a crew shot before the thief.');
weaponDuel._obstacles = () => [];
weaponDuel.state.status = 'countdown';
stepRocketPod(weaponDuel, {id: 'early', kind: 'rocket-pod', attackerId: 'player',
  x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 40, age: 0, travelled: 0}, .5);
eq(weaponDuel.state.worldJobThingsHit.length, 0, 'The target is absent before racing.');
console.log('PASS native crew shots, sticky blasts, rockets and turret hits damage only the bellows.');

// ---- Slice 11.1: step only the rules on a straight road, without a driver --------------------------------------------------
const reachStep = {targetId: 'thief', path: []};
const reachTick = (state, thief, car, speedKmh, dt, extra = {}) => stepBellowsChase(
  reachStep, state, {onFoot: speedKmh === 0, speedKmh, difficulty: 'medium',
    carPosition: {x: car, z: 0}, actors: [{id: 'thief', position: {x: thief, z: 0}}],
    bellows: {roadMetres: thief, behindMetres: thief - car, playerTopSpeedKmh: 200,
      furnaceMetres: 10000, ...extra}}, dt);
// He creeps away at 15 km/h until the player's car moves (Claude's hand drive, 17 November: at 40 km/h he was in the
// Boneyard before a player on foot among the shacks had reached the car).
eq(reachTick({}, 250, 0, 0, 0).requests.find(r => r.type === 'follow').speed, 15 / 3.6);
const startGate = fixtureStep.path[0].position;
const startGap = Math.hypot(startGate.x - fixtureStep.carStart.x, startGate.z - fixtureStep.carStart.z);
let reachState = {}, thiefRoad = 0, carRoad = -startGap, caughtAt = null;
// Walk from the authored foot start to the car, then use top speed on the road.
for (let frame = 0; frame < 18000 && caughtAt === null; frame++) {
  const dt = 1 / 60, seconds = frame * dt, driving = seconds >= BELLOWS_RULE.footStartFromCarMetres / FIGHTER_RULES.walkMetersPerSecond;
  const result = reachTick(reachState, thiefRoad, carRoad, driving ? 200 : 0, dt);
  reachState = result.state;
  thiefRoad += result.requests.find(r => r.type === 'follow').speed * dt;
  if (driving) carRoad += 200 / 3.6 * dt;
  if (thiefRoad - carRoad <= 60) caughtAt = thiefRoad;
}
check(caughtAt !== null && caughtAt < 1500, `Medium must close before 1500 m, got ${caughtAt}.`);
let waitingState = {}, waitingThief = 0, waitingCar = -startGap;
for (let frame = 0; frame < 1500; frame++) {
  const result = reachTick(waitingState, waitingThief, waitingCar, 0, 1 / 60);
  waitingState = result.state;
  waitingThief += result.requests.find(r => r.type === 'follow').speed / 60;
}
check(Math.abs(waitingThief - 15 / 3.6 * 25) < .1, 'With the car still standing he is about 104 m down the road after 25 seconds.');
check(waitingThief - waitingCar <= 400, 'A stationary car must still see him after 25 seconds.');
// After ninety seconds he goes whether or not the car has moved, at the pace of a car far behind.
for (let frame = 1500; frame < 5400; frame++) waitingState = reachTick(waitingState, waitingThief, waitingCar, 0, 1 / 60).state;
eq(reachTick(waitingState, 500, 0, 0, 1 / 60).requests.find(r => r.type === 'follow').speed * 3.6, 100);
console.log(`PASS slice 11.1: Medium closes at ${caughtAt.toFixed(1)} m; stationary gap ${(waitingThief - waitingCar).toFixed(1)} m.`);

// Exact pace boundaries, launch latch and three-second recovery.
for (const [gap, difficulty, expected] of [
  [120, 'medium', 180], [400, 'medium', 100], [260, 'medium', 140],
  [0, 'easy', 160], [260, 'easy', 130], [500, 'easy', 100],
]) eq(bellowsThiefSpeedKmh(200, false, gap, difficulty), expected);
eq(bellowsThiefSpeedKmh(200, false, 120, 'medium', true), 140);
eq(bellowsThiefSpeedKmh(200, true, 120, 'medium', true), 60);
// Each arrival at the furnace slows his next pass through the wrecks by 10 km/h, never under 30.
for (const [arrivals, kmh] of [[0, 60], [1, 50], [2, 40], [3, 30], [9, 30]]) {
  eq(bellowsThiefSpeedKmh(200, true, 120, 'medium', false, arrivals), kmh);
  eq(bellowsBoneyardSpeedKmh(arrivals), kmh);
}
const pace = result => result.requests.find(request => request.type === 'follow').speed * 3.6;
// And the chase itself asks for that pace: after two arrivals he is followed through the wrecks at 40 km/h.
check(Math.abs(pace(reachTick({launchEnded: true, furnaceArrivals: 2}, 120, 0, 60, 1 / 60, {inBoneyard: true})) - 40) < 1e-9);
check(Math.abs(pace(reachTick({launchEnded: true}, 120, 0, 60, 1 / 60, {inBoneyard: true})) - 60) < 1e-9);
check(Math.abs(pace(reachTick({}, 120, 0, 20, 89.99)) - 15) < 1e-9);
eq(pace(reachTick({}, 120, 0, 20, 90)), 180);
const launched = reachTick({}, 120, 0, 20.01, 0);
eq(pace(launched), 180);
eq(pace(reachTick(launched.state, 120, 0, 0, 0)), 180);
const shaken = reachTick(launched.state, 120, 0, 40, 0,
  {carContact: true, meetingKmh: 20});
eq(shaken.state.knocks, 1);
eq(pace(shaken), 140);
const recovering = reachTick(shaken.state, 120, 0, 40, 2.99);
eq(pace(recovering), 140);
eq(pace(reachTick(recovering.state, 120, 0, 40, .011)), 180);

// Both sacks wait for a pursuing car, and burst at its current road point.
const sackFacts = {roadMetres: 1700, behindMetres: 60, roadWidthMetres: 28,
  furnaceMetres: 1000, sackPoint: {x: 1633, z: 12, heading: .7}};
for (const extra of [{behindMetres: 60.01}, {behindMetres: -.01}, {onFoot: true}, {inBoneyard: true}])
  same(stepBellowsPursuit({}, {...sackFacts, ...extra}).state.sacksThrown, []);
// One sack at a time, and it lands 45 m ahead of the car along the road (short of the thief by 8 m), so that the car
// drives into it (Claude's hand drive, 17 November: both burst at once at the car's own place).
const oneSack = stepBellowsPursuit({}, sackFacts);
same(oneSack.state.sacksThrown, [0]);
eq(oneSack.state.clouds.length, 1);
same(stepBellowsPursuit(oneSack.state, sackFacts, 5.9).state.sacksThrown, [0], 'The second waits for the first cloud to settle.');
const lateSacks = stepBellowsPursuit(oneSack.state, sackFacts, 6);
same(lateSacks.state.sacksThrown, [0, 1]);
for (const box of [...oneSack.state.clouds, ...lateSacks.state.clouds]) {
  check(Math.abs(box.x - (1633 + Math.sin(.7) * 45)) < 1e-9); check(Math.abs(box.z - (12 + Math.cos(.7) * 45)) < 1e-9); eq(box.yaw, .7);
  eq(box.remaining, 6); eq(box.width, 28); eq(box.length, 30);
}
check(Math.abs(stepBellowsPursuit({}, {...sackFacts, behindMetres: 20}).state.clouds[0].x - (1633 + Math.sin(.7) * 12)) < 1e-9, 'A car close behind him gets the ash 8 m short of him.');
console.log('PASS slice 11.1: launch latch, pace boundaries, recovery and sacks aimed at a nearby car.');

// ---- Job 3.4: prove whole segments clear, rather than sampling points or driving -------------------------------------------
const wreckSnapshot = JSON.stringify(BONEYARD_WRECKS);
const entry = tinRoad.points[0];
const exit = LAND.at('boneyard', -284, 166);
const clearance = Math.max(CAR_HALF_WIDTH, BELLOWS_RULE.thiefRadiusMetres) + BELLOWS_RULE.sideClearanceMetres;
for (const points of [wreckRoute.line, wreckRoute.wide]) {
  same(points[0], {x: entry.x, z: entry.z});
  same(points.at(-1), exit);
  for (let index = 1; index < points.length; index++) {
    for (const solid of SCABLANDS_SOLIDS) {
      eq(sweepObstacle(points[index - 1], points[index], solid, 0,
        {halfWidth: clearance, halfLength: clearance}), null,
      `Segment ${index} needs the car width and one metre clear of ${solid.id}.`);
    }
  }
}
const turns = wreckRoute.line.slice(1, -1).map((point, index) => {
  const from = wreckRoute.line[index], to = wreckRoute.line[index + 2];
  const ax = point.x - from.x, az = point.z - from.z, bx = to.x - point.x, bz = to.z - point.z;
  return Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) /
    (Math.hypot(ax, az) * Math.hypot(bx, bz))))) * 180 / Math.PI;
});
check(turns.filter(degrees => degrees >= BELLOWS_RULE.wreckTurnDegrees).length >= BELLOWS_RULE.wreckTurnCount);
// Each designated end is passed exactly the rule's clearance clear, using that box's size.
for (const [id, segment, end] of [['east', 2, 'south'], ['north', 4, 'north'], ['south', 6, 'south']]) {
  const wreck = BONEYARD_WRECKS.find(row => row.id === id);
  const z = wreck.z + (end === 'north' ? -1 : 1) * wreck.size[2] / 2;
  for (const point of wreckRoute.line.slice(segment, segment + 2))
    eq(Math.abs(point.z - z), BELLOWS_RULE.wreckEndClearanceMetres);
}
check(wreckRoute.wideExtraMetres > 0);
same(bellowsWreckRoute(BONEYARD_WRECKS, entry, exit), wreckRoute);
eq(JSON.stringify(BONEYARD_WRECKS), wreckSnapshot);
throwsWith(() => bellowsWreckRoute(BONEYARD_WRECKS.filter(row => row.id !== 'east'), entry, exit),
  {message: 'The bellows route needs the east wreck.'});
// Moving the land moves the route with it; no absolute world coordinates.
const movedLand = {at: (id, dx = 0, dz = 0) => {
  const p = LAND.at(id, dx, dz); return {x: p.x + 137, z: p.z - 211};
}};
const shifted = bellowsWreckRoute(boneyardWrecks(movedLand),
  {x: entry.x + 137, z: entry.z - 211}, {x: exit.x + 137, z: exit.z - 211});
for (let index = 0; index < wreckRoute.line.length; index++)
  same(shifted.line[index], {x: wreckRoute.line[index].x + 137, z: wreckRoute.line[index].z - 211});
check(Math.abs(shifted.wideExtraMetres - wreckRoute.wideExtraMetres) < 1e-9);
console.log(`PASS wreck ends clear by ${BELLOWS_RULE.wreckEndClearanceMetres} m, ${turns.filter(degrees => degrees >= 40).length} turns, every segment clears all solids; wide way adds ${wreckRoute.wideExtraMetres.toFixed(1)} m.`);

// The route as the chase reads it: the road reversed, then the wreck line, on the road's own width.
same(fixtureStep.path, [...route.road, ...route.wrecks.slice(1)]);
same(route.wrecks.map(item => ({x: item.position.x, z: item.position.z})), wreckRoute.line);
same(route.road.at(-1).position, route.wrecks[0].position);
eq(route.roadWidthMetres, tinRoad.halfWidth * 2);
same(route.road.slice(1).map(item => ({x: item.position.x, z: item.position.z})),
  [...tinRoad.points].reverse().map(point => ({x: point.x, z: point.z})));

// The wreck table itself (new beside the old checks): every wreck is a box on the Boneyard, built from the land, with its
// solid parts named after it, and Big Bess's resting place stands clear of all three boxes.
{
  const {wreckSolidParts, bessRest, BESS_REST} = await import('../src/world/boneyard-wrecks.js');
  same(BONEYARD_WRECKS.map(row => row.id), ['north', 'east', 'south']);
  const yardAt = LAND.at('boneyard');
  for (const row of BONEYARD_WRECKS) {
    eq(row.x, yardAt.x + row.dx);
    eq(row.z, yardAt.z + row.dz);
    const parts = wreckSolidParts(row);
    eq(parts.length, row.parts.length);
    eq(parts[0].id, `boneyard-wreck-${row.id}`);
    if (parts.length > 1) eq(parts[1].id, `boneyard-wreck-${row.id}-2`);
    const clearOf = BESS_REST.x < row.x - row.size[0] / 2 - 5 || BESS_REST.x > row.x + row.size[0] / 2 + 5 ||
      BESS_REST.z < row.z - row.size[2] / 2 - 5 || BESS_REST.z > row.z + row.size[2] / 2 + 5;
    check(clearOf, `Big Bess's rest stands 5 m clear of the ${row.id} wreck.`);
  }
  same(bessRest(LAND), BESS_REST);
  const movedBess = bessRest(movedLand), baseBess = bessRest(LAND);
  eq(movedBess.x, baseBess.x + 137);
  eq(movedBess.z, baseBess.z - 211);
}

// ---- Job 3.2: speed, attempted passes and each sack's six-second road-width box ------------------------------------------
eq(bellowsThiefSpeedKmh(200, false), 180);
eq(bellowsThiefSpeedKmh(130, false), 117);
eq(bellowsThiefSpeedKmh(200, true), 60);
for (const [along, side, expected] of [
  [-30, -2, -1], [-30, 2, 1], [-30.01, 2, 0], [0, 2, 1], [0.01, 2, 0], [-5, 0, 0],
]) eq(bellowsBlockingSide(along, side), expected);
const cloud = Object.freeze(bellowsAshBox('first', {x: 10, z: 20, heading: 0.7}, 12));
same(cloud, {id: 'first', x: 10, z: 20, yaw: 0.7,
  length: 30, width: 12, remaining: 6});
const aged = stepBellowsAsh([cloud], 5);
eq(aged[0].remaining, 1);
eq(cloud.remaining, 6);
same(stepBellowsAsh(aged, 1), []);
console.log('PASS road speed, passing side and ash box lifetime.');

// Blocking reads the attempted pass in the road's frame, at any heading.
// These are one-step facts, without scripted controls or a driving route.
for (const heading of [0, .7, Math.PI / 2, Math.PI]) {
  const f = {x: Math.sin(heading), z: Math.cos(heading)};
  const r = {x: f.z, z: -f.x};
  const point = (along, across) => ({x: 100 + f.x * along + r.x * across,
    z: 200 + f.z * along + r.z * across});
  for (const side of [-1, 1]) {
    const from = Object.freeze(point(50, 0)), proposed = Object.freeze(point(51, 0));
    const moved = bellowsBlockingMove(from, proposed, point(0, 0), point(100, 0), point(30, side * 4), 12, .5);
    check(Math.abs((moved.x - proposed.x) * r.x + (moved.z - proposed.z) * r.z - side) < 1e-9);
    check(Math.abs((moved.x - proposed.x) * f.x + (moved.z - proposed.z) * f.z) < 1e-9);
    for (const along of [19.9, 50.1]) same(
      bellowsBlockingMove(from, proposed, point(0, 0), point(100, 0), point(along, side * 4), 12, .5), proposed);
    const edge = bellowsBlockingMove(from, proposed, point(0, 0), point(100, 0), point(30, side * 40), 12, 10);
    check(Math.abs((edge.x - proposed.x) * r.x + (edge.z - proposed.z) * r.z - side * (6 - BELLOWS_RULE.thiefRadiusMetres)) < 1e-9);
    const aligned = point(51, side * 4);
    same(bellowsBlockingMove(point(50, side * 4), aligned, point(0, 0), point(100, 0), point(30, side * 4), 12, 1), aligned);
    for (const [player, width, dt] of [[null, 12, 1], [point(30, 4), 12, 0], [point(30, 4), 2, 1]])
      same(bellowsBlockingMove(from, proposed, point(0, 0), point(100, 0), player, width, dt), proposed);
  }
}
console.log('PASS blocking follows either passing side within the road and the 30 m approach.');

// ---- Job 3.3 and 3.6: snapshots of contacts and loads, never a driving script ---------------------------------------------
const tick = (state = {}, facts = {}, dt = 0) => stepBellowsLoad(state, facts, dt);
eq(tick().state.bellows, 100);
eq(tick({}, {}, 10).state.bellows, 100);
const scorched = tick({}, {flameContact: true}, 2);
eq(scorched.state.bellows, 70);
same(scorched.events, [{type: 'say', lineId: 'bellows.warning'}]);
eq(tick(scorched.state, {flameContact: true}, 10).state.bellows, 0);
eq(tick(scorched.state, {flameContact: true}, 1).events.length, 0);
eq(tick({}, {behindMetres: 100}).events[0].lineId, 'bellows.warning');
eq(tick({}, {behindMetres: 100.01}).events.length, 0);
eq(tick({}, {behindMetres: -1}).events.length, 0);
eq(BELLOWS_LINES.warning, "Cinder: Don't use the flamethrower! The bellows are leather, and leather burns.");

const hard = {carContact: true, carGapMetres: 3, meetingKmh: 20};
eq(tick({}, {...hard, meetingKmh: 19.99}).state.knocks, 0);
let state = tick({}, hard).state;
eq(state.knocks, 1);
eq(tick(state, hard, 10).state.knocks, 1);
state = tick(state, {carGapMetres: 8}).state;
eq(tick(state, hard).state.knocks, 1, 'Eight metres still holds the meeting.');
state = tick(state, {carGapMetres: 8.01}).state;
state = tick(state, hard).state;
eq(state.knocks, 2);
state = tick(state, {carGapMetres: 9}).state;
const stopped = tick(state, hard);
eq(stopped.state.knocks, BELLOWS_RULE.stopKnocks);
eq(stopped.state.thiefStopped, true);
eq(stopped.events.at(-1).type, 'thiefStopped');
same(tick(stopped.state, {flameContact: true}, 9).state, stopped.state);
const soft = tick({}, {...hard, meetingKmh: 1}).state;
eq(tick(soft, hard).state.knocks, 0, 'A soft touch must separate before a new knock.');
const wall = {solidContact: true, solidImpactKmh: 20};
state = tick({}, wall).state;
eq(state.knocks, 1);
eq(tick(state, wall).state.knocks, 1);
state = tick(state, {}).state;
eq(tick(state, wall).state.knocks, 2);
eq(tick({}, {...hard, ...wall}).state.knocks, 1);
eq(tick({}, {...wall, solidImpactKmh: 19.99}).state.knocks, 0);
for (const [condition, pay, sentence] of [
  [100, 120, 'The bellows came back whole.'], [80, 120, 'The bellows came back whole.'],
  [79.99, 80, 'The bellows will patch.'], [40, 80, 'The bellows will patch.'],
  [39.99, 50, 'The bellows are scorched.'], [0, 50, 'The bellows are scorched.'],
]) {
  eq(bellowsPay(condition), pay);
  eq(bellowsSentence(condition), sentence);
}
const before = Object.freeze({bellows: 90, knocks: 1});
same(tick(before, hard), tick(before, hard));
same(before, {bellows: 90, knocks: 1});
// Flame costs depend on elapsed contact time, not how many frames are drawn.
let partitioned = {};
for (let frame = 0; frame < 120; frame++)
  partitioned = tick(partitioned, {flameContact: true}, 1 / 120).state;
check(Math.abs(partitioned.bellows - tick({}, {flameContact: true}, 1).state.bellows) < 1e-9);
eq(tick({}, {flameContact: true}, 0).state.bellows, 100);
const softWall = tick({}, {...wall, solidImpactKmh: 1}).state;
eq(tick(softWall, wall).state.knocks, 0, 'Leaning against a solid is one meeting too.');
console.log('PASS load, warning, separate meetings, three knocks and result boundaries.');

// ---- Job 3.2 and 3.5: rules snapshots cross sack marks and reach the furnace ----------------------------------------------
const roadFacts = {roadMetres: 0, roadWidthMetres: 28, furnaceMetres: 1000, behindMetres: 60,
  sackPoint: {x: 10, z: 20, heading: 1}};
const pursue = (state, facts = {}, dt = 0) => stepBellowsPursuit(state, {...roadFacts, ...facts}, dt);
eq(pursue({}, {roadMetres: 799.99}).state.clouds.length, 0);
let pursuit = pursue({}, {roadMetres: 800});
same(pursuit.state.sacksThrown, [0]);
same(pursuit.events, [{type: 'thiefAsh', id: 'thief-ash-0'}]);
eq(pursuit.state.clouds[0].width, 28);
const firstSack = pursuit.state;
pursuit = pursue(firstSack, {roadMetres: 800}, 6);
same(pursuit.events, []);
same(pursuit.state.clouds, []);
eq(firstSack.clouds[0].remaining, 6, 'Stepping must not age the earlier snapshot.');
pursuit = pursue(pursuit.state, {roadMetres: 1600, sackPoint: {x: 30, z: 40, heading: 2}});
same(pursuit.state.sacksThrown, [0, 1]);
// The cloud lands 45 m ahead of the car along the road's heading (the car is 60 m behind him here).
check(Math.abs(pursuit.state.clouds[0].x - (30 + Math.sin(2) * 45)) < 1e-9);
check(Math.abs(pursuit.state.clouds[0].z - (40 + Math.cos(2) * 45)) < 1e-9);
eq(pursue({}, {roadMetres: 2000}).state.clouds.length, 1, 'One sack is in the air at a time.');
eq(pursue({}, {furnaceMetres: 400.01}).requests.length, 0);
pursuit = pursue(pursuit.state, {furnaceMetres: 400});
same(pursuit.requests, [{type: 'bellowsRiders'}]);
eq(pursue(pursuit.state, {furnaceMetres: 100}).requests.length, 0);
eq(pursue(pursuit.state, {furnaceMetres: 30.01}).events.length, 0);
const waitingAtGate = pursue({...pursuit.state, bellows: 37}, {furnaceMetres: 0}, 30);
eq(waitingAtGate.state.bellows, 37);
eq(waitingAtGate.state.returnNotice, undefined);
same(waitingAtGate.requests, []);
const loadedChase = {...pursuit.state, leftTownGate: true, bellows: 37, knocks: 2, meetingHeld: true, solidHeld: true};
const restarted = pursue(loadedChase, {furnaceMetres: 30});
// The furnace's crew has had its hands on them: each arrival takes 25 from the bellows (it was a restart that cost nothing
// and could turn for ever; Claude's redesign of 17 November).
eq(restarted.state.bellows, 12);
eq(restarted.state.furnaceArrivals, 1);
same(restarted.state.returnNotice, {text: BELLOWS_LINES.restart, remaining: captionSeconds(BELLOWS_LINES.restart)});
same(restarted.requests, []);
let reading = pursue(restarted.state, {furnaceMetres: 30, recovering: true}, 10);
same(reading.state.returnNotice, restarted.state.returnNotice, 'A fighter or car recovery cannot spend the unseen notice.');
reading = pursue(reading.state, {furnaceMetres: 30}, reading.state.returnNotice.remaining - 1 / 120);
same(reading.requests, []);
eq(reading.state.furnaceArrivals, 1);
const moved = pursue(reading.state, {furnaceMetres: 30}, 1 / 120);
same(moved.requests, [{type: 'bellowsRestart', leadMetres: 150}]);
same(moved.events, [{type: 'bellowsRestart'}]);
eq(moved.state.returnNotice, null);
same(pursue(moved.state, {furnaceMetres: 100}).requests, []);
const secondArrival = pursue(moved.state, {furnaceMetres: 30});
eq(secondArrival.state.bellows, 0, 'The bellows never go below 0.');
eq(secondArrival.state.furnaceArrivals, 2);
eq(restarted.state.knocks, 2);
eq(restarted.state.ridersStarted, true);
same(restarted.state.sacksThrown, [0, 1]);
same(restarted.state.clouds, []);
eq(restarted.state.meetingHeld, false);
eq(restarted.state.solidHeld, false);
eq(pursue({...loadedChase, thiefStopped: true}, {furnaceMetres: 0}).requests.length, 0);
console.log('PASS two sacks, furnace riders and restart preserve the load.');

// ---- Job 3.6: the player must collect the bellows; proximity while walking or driving through the circle cannot bank -----
const endingFacts = {onFoot: false, playerSpeedKmh: 0, carGapMetres: 8};
const end = (state, facts = {}, dt = 0) => stepBellowsEnding(state, {...endingFacts, ...facts}, dt);
eq(end({}).complete, false);
const captured = {thiefStopped: true, bellows: 70, knocks: 3};
for (const facts of [{onFoot: true}, {playerSpeedKmh: 1}, {playerSpeedKmh: -1}, {carGapMetres: 8.01}]) {
  const waiting = end(captured, facts, 9);
  eq(waiting.complete, false);
  eq(waiting.state.bellowsLoaded, undefined);
  same(waiting.requests, [{type: 'bellowsThiefFlee'}]);
}
let ending = end(captured, {}, 0);
eq(ending.complete, false);
same(ending.events, [{type: 'bellowsLoaded'}]);
// Stopped on the road, the furnace is only heard leaving; among the wrecks it is seen (17 November 2026: "There it goes,
// out the far end" was said on the road too, of a furnace two kilometres away).
same(ending.requests, [{type: 'bellowsThiefFlee'}, {type: 'bellowsFurnaceLeave'},
  {type: 'say', lineId: 'bellows.road'}]);
same(end(captured, {inBoneyard: true}, 0).requests, [{type: 'bellowsThiefFlee'}, {type: 'bellowsFurnaceLeave'},
  {type: 'say', lineId: 'story.ember.cinder.22'}]);
check(BELLOWS_LINES.road.startsWith('Cinder: He was taking the bellows to the furnace.'));
ending = end(ending.state, {}, 8.99);
eq(ending.complete, false);
same(ending.requests, [{type: 'say', lineId: 'bellows.patch'}]);
ending = end(ending.state, {}, .01);
eq(ending.complete, true);
same(ending.events, [{type: 'bellowsArrived', bellows: 70, knocks: 3,
  pay: 80, sentence: 'The bellows will patch.'}]);
same(end(ending.state, {}, 10).events, []);
const lateCollection = end(end(captured, {carGapMetres: 100}, 20).state);
eq(lateCollection.complete, false);
eq(lateCollection.state.endingElapsed, 0);
eq(lateCollection.events.filter(event => event.type === 'bellowsArrived').length, 0);
check(lateCollection.requests.some(request => request.type === 'bellowsFurnaceLeave'));
eq(end(lateCollection.state, {}, 8.99).complete, false);
eq(end(lateCollection.state, {}, 9).complete, true);
same(end(Object.freeze(captured)), end(Object.freeze(captured)));
console.log('PASS theft escape, collection, furnace departure and nine-second ending.');

// ---- The existing job engine runs the chase with snapshots, without a driver ----------------------------------------------
// The bellows chase must not inherit the old health, contact or leash shortcuts. (The step is written above.)
const chaseStep = {kind: 'chase', bellows: true, targetId: 'thief',
  townGate: {position: {x: 0, z: 0}, through: {x: 0, z: -1}, opening: 9},
  path: [{position: {x: 0, z: 0}}, {position: {x: 2000, z: 0}}]};
const chaseView = {onFoot: false, speedKmh: 0, carPosition: {x: 0, z: 0},
  player: {position: {x: 0, z: 0}},
  actors: [{id: 'thief', health: 0, position: {x: 3, z: 0}}], contact: 'thief',
  bellows: {...roadFacts, behindMetres: Infinity, playerTopSpeedKmh: 200}};
let chase = createJob({steps: [chaseStep]}, 17);
const missing = stepJob(chase, {...chaseView, actors: []}, 100);
eq(missing.done, false);
eq(missing.stepState.bellows, undefined);
eq(missing.requests.find(request => request.type === 'follow').speed, 0);
chase = stepJob(chase, chaseView);
eq(chase.done, false, 'Health zero and proximity cannot stop the thief.');
eq(chase.stepState.knocks, 0);
eq(chase.requests.find(request => request.type === 'follow').speed, BELLOWS_RULE.launchSpeedKmh / 3.6, 'He waits at the gate.');
eq(chase.requests.find(request => request.type === 'follow').actorId, 'thief');
chase = stepJob(chase, {...chaseView, carPosition: {x: -10000, z: 0}});
eq(chase.failedStep, false, 'The bellows chase has no old distance leash.');
const warning = stepJob(chase, {...chaseView,
  bellows: {...chaseView.bellows, flameContact: true}}, 1);
eq(warning.stepState.bellows, 85);
check(warning.requests.some(request => request.type === 'say' && request.lineId === 'bellows.warning'));
for (let knock = 0; knock < 3; knock++) {
  chase = stepJob(chase, {...chaseView, bellows: {...chaseView.bellows, ...hard}});
  eq(chase.stepState.knocks, knock + 1);
  if (knock < 2) chase = stepJob(chase, {...chaseView, carPosition: {x: -10, z: 0}});
}
eq(chase.done, false);
eq(chase.stepState.bellowsLoaded, true);
eq(chase.requests.find(request => request.type === 'follow').speed, 0);
check(chase.requests.some(request => request.type === 'bellowsThiefFlee'));
chase = stepJob(chase, chaseView, 5);
chase = stepJob(chase, chaseView, 4);
eq(chase.done, true);
check(chase.events.some(event => event.type === 'bellowsArrived' && event.knocks === 3));
check(chase.events.some(event => event.type === 'done'));
eq(chaseView.actors[0].health, 0, 'The rule never writes into an actor snapshot.');
const atGate = stepJob(createJob({steps: [chaseStep]}), chaseView);
let retry = stepJob(atGate, {...chaseView, carPosition: {x: 0, z: 1},
  bellows: {...chaseView.bellows, flameContact: true, furnaceMetres: 30}}, 2);
eq(retry.failedStep, false, 'Restarting the route must not reset the job state.');
// Two seconds of flame take 30, and the arrival at the furnace 25 more.
eq(retry.stepState.bellows, 45);
check(!retry.requests.some(request => request.type === 'bellowsRestart'));
check(retry.requests.some(request => request.type === 'say' && request.lineId === 'bellows.warning'));
eq(retry.stepState.returnNotice.text, BELLOWS_LINES.restart);
retry = stepJob(retry, chaseView, retry.stepState.returnNotice.remaining);
check(retry.requests.some(request => request.type === 'bellowsRestart' && request.leadMetres === 150));
check(!retry.requests.some(request => request.lineId === 'bellows.restart'), 'The return reason is displayed once.');
const footAtGate = {...chaseView, onFoot: true, carPosition: {x: 0, z: 1}, fighter: {position: {x: 0, z: -1}},
  bellows: {...chaseView.bellows, furnaceMetres: 0}};
const parkedOutside = stepJob(createJob({steps: [chaseStep]}), footAtGate, 30);
eq(parkedOutside.stepState.returnNotice, undefined, 'A parked car outside cannot stand in for its driver.');
const walkedOut = stepJob(parkedOutside, {...footAtGate, fighter: {position: {x: 0, z: 1}}});
eq(walkedOut.stepState.returnNotice.text, BELLOWS_LINES.restart);
const finalKnock = createJob({steps: [chaseStep]});
finalKnock.stepState = {bellows: 70, knocks: 2};
retry = stepJob(finalKnock, {...chaseView,
  bellows: {...chaseView.bellows, ...hard, furnaceMetres: 30}});
eq(retry.stepState.thiefStopped, true);
eq(retry.stepState.bellows, 70);
check(!retry.requests.some(request => request.type === 'bellowsRestart'),
  'A third knock wins before the same step can restart at the furnace.');
console.log('PASS existing chase engine uses knocks, captions, collection and hold.');


// ---- The rule's own helpers on the authored route (new beside the old checks, from the same facts the arena reads) ---------
// The chase starts on foot a set run from the car, on the lamp's side of the bay.
{
  const lamp = townLights.lamps[0].position, start = fixtureStep.bellowsFootStart;
  near(Math.hypot(start.x - forge.position.x, start.z - forge.position.z), BELLOWS_RULE.footStartFromCarMetres, 1e-9, 'a 60 m run from the car');
  check((start.x - forge.position.x) * (lamp.x - forge.position.x) + (start.z - forge.position.z) * (lamp.z - forge.position.z) > 0,
    'The player starts on the lamp side of the bay.');
  near(start.heading, Math.atan2(forge.position.x - lamp.x, forge.position.z - lamp.z), 1e-12, 'he faces back toward the car');
  throwsWith(() => bellowsFootStart(forge.position, forge.position), {message: 'The lamp must be away from the bay.'});
}
// The restart puts the thief a set lead along the wreck line, and neither car inside a wreck (the old restart check).
{
  const places = bellowsRestartPlaces(route);
  const chasePath = [...route.road, ...route.wrecks.slice(1)];
  let leadAlong = 0;
  for (let index = route.road.length; index < places.thief.pathIndex; index++) {
    const from = chasePath[index - 1].position, to = chasePath[index].position;
    leadAlong += Math.hypot(to.x - from.x, to.z - from.z);
  }
  const segmentStart = chasePath[places.thief.pathIndex - 1].position;
  leadAlong += Math.hypot(places.thief.x - segmentStart.x, places.thief.z - segmentStart.z);
  near(leadAlong, BELLOWS_RULE.restartLeadMetres, 1e-8, 'the thief restarts 150 m along the wreck line');
  same({x: places.player.x, z: places.player.z}, {x: route.wrecks[0].position.x, z: route.wrecks[0].position.z});
  near(places.player.heading, Math.atan2(route.wrecks[1].position.x - route.wrecks[0].position.x,
    route.wrecks[1].position.z - route.wrecks[0].position.z), 1e-12, 'the player faces down the wreck line');
  for (const solid of SCABLANDS_SOLIDS) {
    for (const at of [places.player, places.thief])
      eq(sweepObstacle(at, at, solid, 0, {halfWidth: clearance, halfLength: clearance}), null, solid.id);
  }
  throwsWith(() => bellowsRestartPlaces({road: route.road, wrecks: route.wrecks.slice(0, 2)}),
    {message: 'The bellows wreck line must leave room for the restart lead.'});
}
// Road facts are measured on the authored road, not the nearest world road (what the arena hands the rule each step).
{
  const thiefAt = {...route.road[2].position};
  const car = {x: route.road[1].position.x, z: route.road[1].position.z};
  const measured = bellowsRoadFacts(route, thiefAt, car, 3);
  check(measured.roadMetres > 0);
  check(Number.isFinite(measured.sackPoint.x) && Number.isFinite(measured.sackPoint.z));
  eq(measured.roadWidthMetres, route.roadWidthMetres);
  eq(measured.inBoneyard, false);
  near(measured.behindMetres, measured.roadMetres - bellowsRoadFacts(route, car, car, 3).roadMetres, 1e-9, 'behind is the gap along the road');
  const lastWreck = route.wrecks.at(-1).position;
  const inWrecks = bellowsRoadFacts(route, lastWreck, car, route.road.length);
  eq(inWrecks.inBoneyard, true);
  eq(inWrecks.furnaceMetres, 0);
  check(measured.furnaceMetres > BELLOWS_RULE.ridersFromFurnaceMetres, 'he is far from the furnace on the road');
}
// Grades and the closing line each grade says.
for (const [condition, grade, lineId] of [[100, 'whole', 'story.ember.cinder.10'], [80, 'whole', 'story.ember.cinder.10'],
  [79.99, 'patch', 'bellows.patch'], [40, 'patch', 'bellows.patch'], [39.99, 'scorched', 'bellows.scorched'], [0, 'scorched', 'bellows.scorched']]) {
  eq(bellowsGrade(condition), grade);
  eq(bellowsClosingLineId(condition), lineId);
}
console.log('PASS foot start, restart places, road facts and grades follow the rule.');

// ---- The load gauge reads the load before boarding, during the chase and through collection; it never changes the rule ----
const {worldHudModel, drawBellowsGauge, TOWN_GATE_ARROW} = await import('../src/world/world-hud.js');
for (const onFoot of [true, false]) {
  for (const condition of [undefined, 100, 79, 40, 0]) {
    const ruleState = Object.freeze(condition === undefined ? {} : {bellows: condition, bellowsLoaded: true});
    const job = Object.freeze({steps: [chaseStep], stepIndex: 0, stepState: ruleState});
    const worldJob = Object.freeze({job, actors: chaseView.actors});
    const snapshot = JSON.stringify(worldJob);
    const hud = worldHudModel({worldJob, onFoot});
    same(hud.bellows, {value: condition ?? 100, max: 100});
    eq(JSON.stringify(worldJob), snapshot);
    const removed = [], properties = {}, attributes = {};
    const gauge = {style: {setProperty: (name, value) => { properties[name] = value; }},
      classList: {remove: (...names) => removed.push(...names)},
      setAttribute: (name, value) => { attributes[name] = value; }};
    const bar = {style: {}}, label = {}, note = {};
    drawBellowsGauge(hud.bellows, gauge, bar, label, note);
    eq(label.textContent, 'BELLOWS');
    eq(bar.style.width, `${(condition ?? 100).toFixed(1)}%`);
    eq(note.textContent, `${condition ?? 100} / 100`);
    eq(attributes['aria-label'], bellowsSentence(condition ?? 100));
    same(removed, ['is-out', 'is-losing', 'is-flashing']);
    eq(properties['--ember-glow'], ((condition ?? 100) / 100).toFixed(2));
  }
}
eq(worldHudModel().bellows, null);
eq(worldHudModel({worldJob: {job: {steps: [{kind: 'chase'}], stepIndex: 0,
  stepState: {bellows: 50}}}}).bellows, null);
console.log('PASS bellows gauge shows the rule load and clears ember styles without changing rules.');

// The way out of town (17 November 2026): while the car is inside Tin Town's fence and the thief is beyond it, the
// arrow leads to the gate; through the gate it is on the thief again; on foot it is never the gate.
{
  const chase = fixtureStep, gate = chase.townGate.position;
  const thief = {id: chase.targetId, position: {x: gate.x - 200, y: 0, z: gate.z + 900}};
  const hudAt = (player, onFoot = false, stepState = {}) => worldHudModel({worldJob: {job: {stepIndex: 0, steps: [chase], stepState}, actors: [thief]}, player, onFoot});
  const inBay = hudAt({x: chase.carStart.x, z: chase.carStart.z});
  eq(inBay.target.id, 'town-gate');
  eq(inBay.line, 'Out by the town gate, then after him.');
  eq(hudAt({x: gate.x, z: gate.z - TOWN_GATE_ARROW.pastMetres - .1}).target.id, 'town-gate');
  check(hudAt({x: gate.x, z: gate.z - TOWN_GATE_ARROW.pastMetres + .1}).target.id !== 'town-gate', 'At the gate the arrow goes back to the thief.');
  check(hudAt({x: gate.x, z: gate.z + 30}).target.id !== 'town-gate', 'Outside the town the arrow is on the thief.');
  // Ground west of the fence, north of the gate's line, is not the town (the review of slice 14), and the far corner
  // of the town is (it lay beyond a 140 m limit that is gone).
  const box = chase.townGate.box;
  check(hudAt({x: box.minX - 20, z: gate.z - 60}).target.id !== 'town-gate', 'West of the fence the arrow is on the thief.');
  eq(hudAt({x: box.maxX - 5, z: box.minZ + 80}).target.id, 'town-gate', 'In the far corner of the town the arrow leads to the gate.');
  check(hudAt({x: chase.carStart.x, z: chase.carStart.z}, true).target?.id !== 'town-gate', 'On foot the arrow to the car leads, not the gate.');
  check(hudAt({x: chase.carStart.x, z: chase.carStart.z}, false, {thiefStopped: true}).target?.id !== 'town-gate');
  console.log('PASS the arrow leads out by the town gate while the car is inside the fence.');
}

// ---- The walk to the car (17 November 2026) and the way out of town -----------------------------------------------------
// The chase starts on foot among Tin Town's shacks, and the arrow to the car used to point through one of them. With the
// job's solids the arrow follows a way that can be walked: a walker the size of the player who steps toward the arrow's aim
// arrives at the car, in no more than 1.35 times the straight line plus 10 m, and the metres shown at the start are within
// 15 % of that walk.
{
  const {createJobSolidGrid, pushOutOfSolids} = await import('../src/world/scablands-solids.js');
  const {scablandsSurfaceHeightAt} = await import('../src/world/scablands-ground.js');
  const {townCarWay} = await import('../src/world/jobs/brand-ways.js');
  const {footCarDirection} = await import('../src/combat-hud.js');
  const chase = fixtureStep;
  const grid = createJobSolidGrid(), car = chase.carStart, start = chase.bellowsFootStart;
  const ways = townCarWay(chase, grid.movers, car, brandSites().ashEntries);
  let at = {x: start.x, z: start.z}, metres = 0, said = null;
  for (let step = 0; step < 4000 && Math.hypot(at.x - car.x, at.z - car.z) > 3; step++) {
    const aim = ways.aim(at, 'car');
    check(aim, `A way to the car is shown from ${at.x.toFixed(1)}, ${at.z.toFixed(1)}.`);
    said ??= aim.metres;
    const gap = Math.hypot(aim.x - at.x, aim.z - at.z), stride = Math.min(.25, gap);
    const x = at.x + (aim.x - at.x) / gap * stride, z = at.z + (aim.z - at.z) / gap * stride;
    const stood = pushOutOfSolids(x, z, .34, grid.movers, scablandsSurfaceHeightAt(x, z));
    metres += Math.hypot(stood.x - at.x, stood.z - at.z);
    at = {x: stood.x, z: stood.z};
  }
  const straight = Math.hypot(start.x - car.x, start.z - car.z);
  check(Math.hypot(at.x - car.x, at.z - car.z) <= 3, 'The walker reaches the car.');
  check(metres <= straight * 1.35 + 10, `The walk to the car is ${metres.toFixed(0)} m for ${straight.toFixed(0)} m straight.`);
  check(Math.abs(said - metres) <= metres * .15 + 4, `The arrow says ${said.toFixed(0)} m for a walk of ${metres.toFixed(0)} m.`);
  // The screen's own arrow uses that way: at the start it is not the straight line, which a shack stands in.
  const course = {groundAt: () => ({x: car.x, y: 0, z: car.z})};
  const world = {solidGrid: grid, job: {stepIndex: 0, steps: [chase], stepState: {}}};
  const arrow = footCarDirection(course, {onFoot: true, fighter: {x: start.x, y: 0, z: start.z, yaw: 0}, arena: {mode: 'world-job', worldJob: world}});
  const first = ways.aim(start, 'car');
  eq(arrow.distance, Math.round(first.metres));
  eq(arrow.angle, Math.round(Math.atan2(first.x - start.x, first.z - start.z) * 180 / Math.PI));
  check(arrow.angle !== Math.round(Math.atan2(car.x - start.x, car.z - start.z) * 180 / Math.PI));
  console.log(`PASS the arrow leads the walker to the car by a way of ${metres.toFixed(0)} m (${straight.toFixed(0)} m straight).`);

  // The way to the car is worked out only for a car inside the town (the review of slice 14: with the car a kilometre down
  // the road the squares ran to hundreds of thousands and the game stood still for seconds).
  const entries = brandSites().ashEntries;
  const road = chase.bellowsRoute.road.map(item => item.position ?? item);
  for (const far of [road[Math.floor(road.length / 2)], road.at(-1)]) {
    const began = performance.now();
    eq(townCarWay(chase, grid.movers, far, entries), null, 'No town way for a car out on the road.');
    check(performance.now() - began < 50, 'And asking costs nothing.');
  }
  check(townCarWay(chase, grid.movers, chase.carStart, entries));
  console.log('PASS the walkable way to the car is made only inside the town.');
}

// ---- The same load moves between roofs; opaque ash uses the rule's road box, expires and leaves no drawing behind ----------
{
  const {createBellowsView} = await import('../src/world/bellows-view.js');
  const THREE = await import('three');
  const drawing = createBellowsView({groundAt: () => ({x: 10, y: 2, z: 20}),
    nearest: () => ({s: 1, lateral: 2}), at: () => ({heading: .4})});
  const loadState = {s: 1, lateral: 2, headingError: .2, onFoot: true,
    arena: {mode: 'world-job', worldJob: {actors: [{id: 'thief',
      position: {x: 100, y: 3, z: 200}, heading: .7}],
    job: {steps: [chaseStep], stepIndex: 0, stepState: {clouds: [cloud]}}}}};
  const beforeDrawing = JSON.stringify(loadState);
  drawing.update(loadState);
  eq(drawing.group.visible, true);
  eq(drawing.load.visible, true);
  same(drawing.load.position.toArray(), [100, 3 + BELLOWS_RULE.roofLoadLift, 200]);
  eq(drawing.load.rotation.y, .7);
  const drawnAsh = drawing.clouds.get('first');
  same(drawnAsh.scale.toArray(), [cloud.width, BELLOWS_RULE.ashHeightMetres, cloud.length]);
  same(drawnAsh.position.toArray(), [cloud.x, 2 + BELLOWS_RULE.ashHeightMetres / 2, cloud.z]);
  eq(drawnAsh.rotation.y, cloud.yaw);
  eq(drawnAsh.material.transparent, false);
  eq(drawnAsh.material.side, THREE.DoubleSide);
  eq(drawnAsh.material.depthWrite, true);
  eq(JSON.stringify(loadState), beforeDrawing, 'Drawing must not write any job fact.');
  drawing.update(loadState, () => .8);
  check(Math.abs(drawing.load.position.y - (3 + BELLOWS_RULE.roofLoadLift + .8)) < 1e-8, 'The bellows follow their carrier on the drawn ground.');
  check(Math.abs(drawnAsh.position.y - (2 + BELLOWS_RULE.ashHeightMetres / 2 + .8)) < 1e-8, 'The ash cloud follows the drawn ground.');
  drawing.update(loadState);
  eq(drawing.clouds.get('first'), drawnAsh, 'A living cloud reuses its mesh.');
  loadState.arena.worldJob.job.stepState = {bellowsLoaded: true, clouds: [{...cloud, remaining: 0}]};
  drawing.update(loadState);
  same(drawing.load.position.toArray(), [10, 2 + BELLOWS_RULE.roofLoadLift, 20]);
  check(Math.abs(drawing.load.rotation.y - .6) < 1e-9);
  eq(drawing.clouds.size, 0);
  eq(drawnAsh.parent, null);
  drawing.update({arena: {mode: 'race'}});
  eq(drawing.group.visible, false);
  eq(drawing.load.visible, false);
  const released = [];
  for (const resource of [drawing.load.geometry, drawing.load.material, drawnAsh.geometry, drawnAsh.material])
    resource.addEventListener('dispose', () => released.push(resource));
  drawing.dispose();
  eq(new Set(released).size, 4);
  eq(drawing.group.children.length, 0);
  console.log('PASS roof transfer, opaque road ash, read-only drawing and cleanup.');
}

// ---- The arena event bridge selects procedural bank recipes, places each sound, and leaves the rule snapshots alone -------
const {playBellowsEvent, applyBellowsFurnaceLeave} = await import('../src/arena/modes/world-job.js');
{
  const {SOUND_BANK} = await import('../src/sound-bank.js');
  const heard = [];
  const listener = {emit: event => heard.push(event)};
  const audioJob = Object.freeze({job: Object.freeze({stepState: Object.freeze({clouds: Object.freeze([cloud])})})});
  const parked = Object.freeze({x: 1, y: 2, z: 3});
  const beforeAudio = JSON.stringify(audioJob);
  const ashEvent = Object.freeze({type: 'thiefAsh', id: 'first'});
  eq(playBellowsEvent(listener, audioJob, chaseStep, ashEvent, parked), true);
  eq(playBellowsEvent(listener, audioJob, chaseStep, {type: 'bellowsLoaded'}, parked), true);
  same(heard.map(event => event.arenaTell), [
    {id: 'first', targetId: 'player', seconds: 0, cue: 'world.thief.ash',
      position: {x: cloud.x, y: parked.y, z: cloud.z}},
    {id: 'bellows-load', targetId: 'player', seconds: 0, cue: 'world.bellows.load', position: {...parked}},
  ]);
  for (const cueId of ['world.thief.ash', 'world.bellows.load']) {
    const recipe = SOUND_BANK[cueId];
    check(recipe.layers.length > 0);
    check(!recipe.files?.length, 'These cues must use bank recipes without new audio files.');
  }
  eq(playBellowsEvent(listener, audioJob, {kind: 'chase'}, ashEvent, parked), false);
  eq(playBellowsEvent(listener, audioJob, chaseStep, {type: 'say'}, parked), false);
  eq(heard.length, 2);
  eq(JSON.stringify(audioJob), beforeAudio);
  same(parked, {x: 1, y: 2, z: 3});
  console.log('PASS sack and loading sounds use bank recipes and read-only event positions.');
}

// ---- The furnace waits at the wing gap until collection; stopping the thief, waiting or reading the scene cannot release it
{
  const {furnaceSighting, FURNACE_LEAVING} = await import('../src/world/jobs/furnace-sightings.js');
  const furnaceJob = {definition: {storyId: 'everburn', number: 3}, clockSec: 0,
    job: {steps: [chaseStep], stepIndex: 0, stepState: {}}};
  const waiting = furnaceSighting(furnaceJob);
  eq(waiting.x, FURNACE_LEAVING.from.x);
  eq(waiting.z, FURNACE_LEAVING.from.z);
  furnaceJob.wonAtSec = 0;
  furnaceJob.clockSec = 100;
  furnaceJob.job.stepState.thiefStopped = true;
  const beforeSighting = JSON.stringify(furnaceJob);
  same(furnaceSighting(furnaceJob), waiting);
  eq(JSON.stringify(furnaceJob), beforeSighting);
  const horns = [];
  const hornListener = {emit: event => horns.push(event)};
  eq(applyBellowsFurnaceLeave(hornListener, furnaceJob, {type: 'follow'}), false);
  const release = {type: 'bellowsFurnaceLeave'};
  eq(applyBellowsFurnaceLeave(hornListener, furnaceJob, release), true);
  eq(furnaceJob.bellowsLeavingAtSec, 100);
  eq(horns.length, 1);
  eq(horns[0].arenaTell.cue, 'world.furnace.horn');
  eq(horns[0].arenaTell.position.x, waiting.x);
  eq(horns[0].arenaTell.position.z, waiting.z);
  same(furnaceSighting(furnaceJob), waiting);
  furnaceJob.clockSec += FURNACE_LEAVING.seconds / 2;
  applyBellowsFurnaceLeave(hornListener, furnaceJob, release);
  eq(horns.length, 1);
  eq(furnaceJob.bellowsLeavingAtSec, 100);
  const halfway = furnaceSighting(furnaceJob);
  eq(halfway.x, (FURNACE_LEAVING.from.x + FURNACE_LEAVING.to.x) / 2);
  eq(halfway.z, (FURNACE_LEAVING.from.z + FURNACE_LEAVING.to.z) / 2);
  furnaceJob.clockSec += FURNACE_LEAVING.seconds / 2;
  same(furnaceSighting(furnaceJob), {hidden: true});
  const oldChase = {...furnaceJob, clockSec: 0, wonAtSec: undefined,
    job: {steps: [{kind: 'chase'}], stepIndex: 0, stepState: {}}};
  eq(furnaceSighting(oldChase), null);
  applyBellowsFurnaceLeave(hornListener, oldChase, release);
  eq(horns.length, 1);
  console.log('PASS furnace waits, horns once at collection, leaves and disappears.');
}

// ---- Condition changes pay, never the saved shape or the kept reward -----------------------------------------------------
{
  const {arenaReward, settleArenaResult} = await import('../src/arena/arena-settlement.js');
  const {arenaResultsScreen} = await import('../src/screen-arena.js');
  for (const [condition, pay, sentence] of [
    [100, 120, 'The bellows came back whole.'], [80, 120, 'The bellows came back whole.'],
    [79, 80, 'The bellows will patch.'], [40, 80, 'The bellows will patch.'],
    [39, 50, 'The bellows are scorched.'], [0, 50, 'The bellows are scorched.'],
  ]) {
    const bellowsResult = {bellows: condition, knocks: 3, pay: bellowsPay(condition), sentence: bellowsSentence(condition)};
    const finishedArena = {version: 1, venueId: 'scablands', mode: 'world-job', phase: 'over',
      participants: [{id: 'player', kind: 'player'}],
      result: {placings: ['player'], winnerId: 'player', reason: 'job-complete'},
      worldJob: {definition: chaseDefinition, bellowsResult, job: {steps: chaseDefinition.steps, stepIndex: chaseDefinition.steps.length}}};
    for (const [difficulty, factor] of [['easy', 1], ['medium', 1.2], ['hard', 1.4]])
      same(arenaReward(finishedArena, difficulty),
        {base: pay, placing: 0, wrecks: 0, factor, total: Math.round(pay * factor)});
    const profile = {credits: 123, kept: 'unchanged', wasteland: {
      version: 1, discoveredGate: true, scrap: 10, settledResults: [],
      territories: {kettle: {hold: 0, claimed: false}}, kept: 'unchanged',
    }};
    const beforeProfile = JSON.stringify(profile);
    const request = {runId: `bellows-${condition}`, ownerPlayerId: 'test-player',
      activePlayerId: 'test-player', cpuDifficulty: 'easy', arena: finishedArena};
    const paid = settleArenaResult(profile, request);
    eq(paid.awarded, true);
    eq(paid.scrapEarned, pay);
    eq(paid.profile.wasteland.scrap, 10 + pay);
    eq(paid.holdAdded, 0);
    eq(JSON.stringify(profile), beforeProfile, 'Settlement leaves its input alone.');
    same(Object.keys(paid.profile), Object.keys(profile));
    same(Object.keys(paid.profile.wasteland), Object.keys(profile.wasteland));
    eq(paid.profile.credits, 123);
    eq(paid.profile.kept, 'unchanged');
    eq(paid.profile.wasteland.kept, 'unchanged');
    const duplicate = settleArenaResult(paid.profile, request);
    eq(duplicate.awarded, false);
    eq(duplicate.profile, paid.profile);
    eq(duplicate.scrapEarned, 0);
    const unfinishedArena = {...finishedArena, phase: 'active'};
    eq(settleArenaResult(profile, {...request, arena: unfinishedArena}).awarded, false);
    const screen = arenaResultsScreen({arena: finishedArena},
      {metric: () => '', action: () => '', escapeHTML: String});
    eq(screen.description.split(sentence).length - 1, 1);
    const closingId = condition >= 80 ? 'story.ember.cinder.10' : condition >= 40 ? 'bellows.patch' : 'bellows.scorched';
    const closingText = condition >= 80 ? 'Those are good bellows' : condition >= 40
      ? "Cinder: They will patch. Keep the flamethrower, because you've earned it."
      : "Cinder: They're scorched, but Auntie can sew them. Keep the flamethrower, because you've earned it.";
    check(screen.description.includes(closingText));
    eq(screen.description.includes('Those are good bellows'), condition >= 80);
    const closingTick = end({...captured, bellows: condition, bellowsLoaded: true, thiefFled: true}, {}, 5);
    check(closingTick.requests.some(request => request.lineId === closingId));
    const lost = arenaResultsScreen({arena: {...finishedArena,
      result: {winnerId: 'raiders', reason: 'job-failed'}}},
    {metric: () => '', action: () => '', escapeHTML: String});
    eq(lost.description.includes(sentence), false);
  }
  console.log('PASS graded payment, results, unchanged saved fields and duplicate protection.');
}

// The return notice reads through the screen's own function while the restart waits (screen-hud.js worldReturnNotice).
{
  const noticeState = text => ({arena: {mode: 'world-job', worldJob: {job: {steps: [chaseStep], stepIndex: 0,
    stepState: text ? {returnNotice: {text, remaining: 3}} : {}}}}});
  eq(worldReturnNotice(noticeState(BELLOWS_LINES.restart)), BELLOWS_LINES.restart);
  eq(worldReturnNotice(noticeState(null)), '');
  eq(worldReturnNotice({arena: {mode: 'race'}}), '');
}

// ---- The real arena path: the job started on foot, memory-only saves --------------------------------------------------------
const memory = new Map();
globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
globalThis.cancelAnimationFrame ??= () => {};
const {Duel} = await import('../src/game.js');
const {placeActor} = await import('../src/arena/arena-event.js');
const {stepFootTransition, fighterDistanceToCar} = await import('../src/onfoot-transition.js');
const {stepWorldJob, applyBellowsThiefFlee, applyBellowsRestart, updateBellowsRiders, applyBellowsRiderHit,
  bellowsArenaFacts, reportWorldJobThingHit, moveJobRaiders} = await import('../src/arena/modes/world-job.js');
const {createBellowsView} = await import('../src/world/bellows-view.js');
const arenaFlags = {'hidden-road': true, 'scablands-realism': true, arsenal: true, 'arsenal-wave3': true};
const startBellowsJob = (job = chaseDefinition, flags = arenaFlags) => {
  const duel = new Duel({seed: 1989, featureFlags: flags});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 1989, opponents: [], job}), true);
  return duel;
};
const savedAtStart = JSON.stringify([...memory]);

{
  const duel = startBellowsJob(), playerState = duel.state;
  eq(playerState.onFoot, true);
  check(playerState.fighter && playerState.footTransition && playerState.footWeapons);
  const bay = duel.course.groundAt(playerState.s, playerState.lateral);
  const far = townLights.lamps[0].position;
  check(Math.hypot(bay.x - carStart.x, bay.z - carStart.z) < 1e-6);
  check(Math.abs(fighterDistanceToCar(duel) - BELLOWS_RULE.footStartFromCarMetres) < 1e-6);
  check((playerState.fighter.x - bay.x) * (far.x - bay.x) +
    (playerState.fighter.z - bay.z) * (far.z - bay.z) > 0, 'The player starts on the lamp side of the bay.');
  eq(playerState.speedMph, 0);
  eq(JSON.stringify([...memory]), savedAtStart, 'The start writes no saved fields.');
  playerState.status = 'racing'; playerState.countdown = 0;
  const beforeWalk = {...playerState.fighter};
  playerState.fighterInput = {forward: 1};
  stepFootTransition(duel, 1 / 120);
  check(Math.hypot(playerState.fighter.x - beforeWalk.x,
    playerState.fighter.z - beforeWalk.z) > 0, 'The normal fighter can walk from the starting point.');
  playerState.fighterInput = {};
  Object.assign(playerState.fighter, {x: bay.x, y: bay.y, z: bay.z,
    s: playerState.s, lateral: playerState.lateral, groundY: bay.y});
  playerState.input.interact = true;
  for (let n = 0; n < 120 && playerState.onFoot; n++) stepFootTransition(duel, 1 / 120);
  eq(playerState.onFoot, false, 'The normal hold-F transition returns the player to the car.');
  eq(JSON.stringify([...memory]), savedAtStart);
  console.log('PASS real arena starts the existing fighter 60 m from the parked bay car.');
}

// A hard meeting with the thief in the real step is one knock (a review of slice 12 found the step's order turned round:
// the car's meetings were cleared for the riders before the bellows read them, so no knock could count).
{
  const duel = startBellowsJob(), state = duel.state, world = state.arena.worldJob;
  state.status = 'racing'; state.countdown = 0; state.onFoot = false;
  stepWorldJob(duel, 1 / 60);
  const thief = world.actors.find(actor => actor.id === world.job.steps[0].targetId);
  check(thief, 'The thief is an actor of the real job.');
  eq(world.job.stepState.knocks ?? 0, 0);
  world.carContacts = [{actor: thief, kmh: BELLOWS_RULE.hardKnockKmh + 5, nx: 0, nz: 1}];
  stepWorldJob(duel, 1 / 60);
  eq(world.job.stepState.knocks, 1, 'A hard meeting with the thief in the real step counts one knock.');
  same(world.carContacts, [], 'The meetings are cleared once they have been read.');
}

// ---- Stopping the car releases one unarmed foot actor, carried away by the same mover the other raiders use ------------------
{
  const escapeDuel = startBellowsJob(), escapeState = escapeDuel.state;
  escapeState.onFoot = false;
  const escapeJob = escapeState.arena.worldJob;
  const carAt = escapeDuel.course.worldAt(escapeState.s, escapeState.lateral);
  const stoppedCar = {id: 'thief', position: {x: carAt.x + 12, y: carAt.y, z: carAt.z}, heading: 0,
    health: 20, renderCar: 'dusthawk_rally'};
  escapeJob.actors = [stoppedCar];
  escapeJob.job = createJob({steps: [chaseStep]}, 1989);
  escapeJob.job.stepState = {thiefStopped: true, bellows: 70, knocks: 3};
  const savedBeforeEscape = JSON.stringify([...memory]);
  const raidCount = escapeState.raids?.zones.length ?? 0;
  eq(applyBellowsThiefFlee(escapeDuel, escapeJob, {type: 'follow'}), false);
  stepWorldJob(escapeDuel, 0);
  const runner = escapeJob.actors.find(actor => actor.bellowsThief);
  check(runner, 'The ending request must reach the arena actor bridge.');
  eq(runner.approachSpeed, BELLOWS_RULE.thiefRunMps);
  check(Math.abs(Math.hypot(runner.x - stoppedCar.position.x,
    runner.z - stoppedCar.position.z) - BELLOWS_RULE.thiefExitMetres) < 1e-6);
  eq(runner.groundY, undefined, 'The foot mover owns his current floor.');
  const parkedBeforeEscape = JSON.stringify(stoppedCar.position);
  const beforeEscape = {x: runner.x, z: runner.z};
  eq(applyBellowsThiefFlee(escapeDuel, escapeJob, {type: 'bellowsThiefFlee'}), true);
  eq(escapeJob.actors.filter(actor => actor.bellowsThief).length, 1);
  // Flat test ground isolates the existing foot mover from the wreck route. No driving or walking controls are supplied.
  escapeDuel.course.def = {...escapeDuel.course.def, scablands: false};
  stepWorldJob(escapeDuel, .5);
  check(Math.abs(Math.hypot(runner.x - beforeEscape.x,
    runner.z - beforeEscape.z) - BELLOWS_RULE.thiefRunMps * .5) < 1e-6);
  check(runner.x > beforeEscape.x, 'He runs away from the player.');
  eq(JSON.stringify(stoppedCar.position), parkedBeforeEscape);
  eq(escapeState.raids?.zones.length ?? 0, raidCount, 'He cannot join a shooting raid.');
  eq(JSON.stringify([...memory]), savedBeforeEscape);

  const escapeDrawing = createBellowsView(escapeDuel.course, loadGeometry);
  escapeDrawing.update(escapeState);
  await escapeDrawing.figures.whenReady();
  escapeDrawing.update(escapeState);
  eq(escapeDrawing.figures.group.visible, true);
  const fleeingBody = escapeDrawing.figures.group.children.find(body => body.userData.fightActor === runner.id);
  eq(fleeingBody?.name, 'Ash raider \u00b7 grey', 'The fleeing thief draws his own raider body.');
  same(fleeingBody.position.toArray(), [runner.x, runner.y, runner.z]);
  eq(fleeingBody.getObjectsByProperty('isSkinnedMesh', true).filter(mesh => mesh.visible).length, 1);
  const beforeEscapeDrawing = JSON.stringify(runner);
  escapeDrawing.update(escapeState);
  eq(JSON.stringify(runner), beforeEscapeDrawing, 'Drawing never moves the thief.');
  escapeDrawing.update({arena: {mode: 'race'}});
  eq(escapeDrawing.figures.group.visible, false);
  eq(fleeingBody.parent, null, 'The fleeing body leaves the scene when the job ends.');
  escapeDrawing.dispose();
  // The actor bridge applies blocking only to the remade thief. Use flat ground to isolate steering from the wreck route.
  const blockingPath = [{position: {x: carAt.x - 4, z: carAt.z - 50}},
    {position: {x: carAt.x - 4, z: carAt.z + 100}}];
  const blockingStep = {...chaseStep, path: blockingPath, roadWidthMetres: 12,
    actor: {id: 'thief', path: blockingPath}};
  for (const [remade, onFoot, expectedShift] of [[true, false, 1], [false, false, 0], [true, true, 0]]) {
    escapeState.onFoot = onFoot;
    escapeJob.job = createJob({steps: [{...blockingStep, bellows: remade}]});
    escapeJob.actors = [{id: 'thief', health: 20, renderCar: 'dusthawk_rally', pathIndex: 1,
      position: {x: carAt.x - 4, y: carAt.y, z: carAt.z + 20}}];
    escapeJob.follow = {actorId: 'thief', speed: 10};
    stepWorldJob(escapeDuel, .5);
    check(Math.abs(escapeJob.actors[0].position.x - (carAt.x - 4) - expectedShift) < 1e-9);
  }
  eq(JSON.stringify([...memory]), savedBeforeEscape);
  console.log('PASS stopped thief runs once through the existing foot mover; the mover blocks a driving pass only in the remade chase.');
}

// Follow the solid as the thief runs. Once he stops, a car can nose up to him.
{
  const duel = startBellowsJob();
  const state = duel.state, world = state.arena.worldJob;
  Object.assign(state, {onFoot: false, fighter: null, status: 'racing', countdown: 0});
  duel.step(1 / 120);
  const placeCar = (x, z, heading, speedKmh) => {
    const p = duel.course.nearest(x, z);
    placeActor(duel, state, {...p, headingError: heading - duel.course.at(p.s).heading}, speedKmh / 1.609344);
  };
  // The parked car and a straight, empty stretch of real ground isolate this collision.
  const parked = world.actors.find(actor => actor.id === chaseDefinition.steps[0].targetId);
  const road = duel.course.nearest(100, 0);
  parked.position = duel.course.groundAt(road.s, road.lateral);
  placeCar(100, -12, 0, 0);
  world.job.stepState.thiefStopped = true;
  applyBellowsThiefFlee(duel, world, {type: 'bellowsThiefFlee'});
  const runner = world.actors.find(actor => actor.bellowsThief), start = {...runner};
  for (let n = 0; n < 60; n++) moveJobRaiders(duel, world, 1 / 60);
  check(Math.abs(Math.hypot(runner.x - start.x, runner.z - start.z) - BELLOWS_RULE.thiefRunMps) < 1e-6,
    'The thief can leave his own previous collider.');
  const solid = world.solidGrid.near(runner.x, runner.z, runner.x, runner.z, 2).find(item => item.id === runner.id);
  same([solid.x, solid.minY, solid.z], [runner.x, runner.y, runner.z], 'The collider follows the thief on his floor.');
  eq(solid.verticalClearance, true, 'Actors on another floor can pass above or below him.');
  runner.approachTarget = {x: runner.x, z: runner.z};
  placeCar(runner.x + 12, runner.z, -Math.PI / 2, 20);
  for (let n = 0; n < 400; n++) { duel.setInput({throttle: 1}); duel.step(1 / 120); }
  const car = duel.course.worldAt(state.s, state.lateral);
  check(car.x > runner.x + 2 && car.x < runner.x + 4 && Math.abs(car.z - runner.z) < .1, 'The car arrives and stops short of him.');
}
console.log('PASS the thief on foot is a solid that follows him, and the car stops short of him.');

// ---- The live bridge reads swept meetings, not closeness or weapon buttons ----------------------------------------------
{
  const factsDuel = startBellowsJob(), factsState = factsDuel.state;
  const factsJob = factsState.arena.worldJob;
  const factsStep = {...chaseDefinition.steps[0], bellows: true};
  const roadPlaces = factsStep.bellowsRoute.road;
  const thiefAt = {...roadPlaces[2].position};
  factsJob.actors = [{id: factsStep.targetId, position: thiefAt, pathIndex: 3,
    bellowsSolidContact: false, bellowsSolidImpactKmh: 0}];
  factsState.onFoot = false;
  factsState.input.fire = true;
  const factsSaved = JSON.stringify([...memory]);
  const readFacts = hits => bellowsArenaFacts(factsDuel, factsJob, factsStep, hits).bellows;
  let measured = readFacts([]);
  eq(measured.flameContact, false);
  eq(measured.carContact, false);
  eq(measured.meetingKmh, 0);
  eq(measured.inBoneyard, false);
  check(measured.roadMetres > 0);
  check(Number.isFinite(measured.sackPoint.x));
  check(Number.isFinite(measured.sackPoint.z));
  eq(measured.roadWidthMetres, route.roadWidthMetres);
  const thiefPose = factsDuel.course.nearest(thiefAt.x, thiefAt.z);
  eq(measured.playerTopSpeedKmh,
    factsDuel._drivingSurface(thiefPose.s, thiefPose.lateral).speedLimit * 1.609344);
  factsJob.carContacts = [{actor: factsJob.actors[0], kmh: 31}, {actor: {id: 'other'}, kmh: 90}];
  const contactsBefore = JSON.stringify(factsJob.carContacts);
  measured = readFacts([{id: factsStep.targetId, flame: true}]);
  eq(measured.flameContact, true);
  eq(measured.carContact, true);
  eq(measured.meetingKmh, 31);
  eq(JSON.stringify(factsJob.carContacts), contactsBefore);
  eq(readFacts([{id: 'other', flame: true}]).flameContact, false);
  factsState.worldJobThingsHit = [];
  for (const [hitId, weapon] of [['first', 'rpg'], ['second', 'crossbow']]) {
    eq(reportWorldJobThingHit(factsDuel, {id: factsStep.targetId, hitId, weapon}), true);
    eq(reportWorldJobThingHit(factsDuel, {id: factsStep.targetId, hitId, weapon}), false);
  }
  const loadHits = readFacts(factsState.worldJobThingsHit).weaponHits;
  eq(loadHits.length, 2);
  eq(stepBellowsLoad({}, {weaponHits: loadHits, behindMetres: 500}, 0).state.bellows, 40);
  factsState.worldJobThingsHit = [];
  factsState.onFoot = true;
  factsState.footWeapons.selected = 'hand-flamer';
  Object.assign(factsState.fighter, {x: thiefAt.x, z: thiefAt.z - 5, y: thiefAt.y ?? 0, yaw: 0, pitch: 0, flaming: true});
  eq(readFacts([]).flameContact, true);
  eq(stepBellowsLoad({}, readFacts([]), 2).state.bellows, 70);
  // Kyle's try, 18 November: the fire follows the barrel, so a barrel aimed well over the thief does not burn him.
  factsState.fighter.pitch = .7;
  eq(readFacts([]).flameContact, false, 'a barrel 40 degrees up does not burn the thief');
  factsState.fighter.pitch = -.39;
  eq(readFacts([]).flameContact, true, 'a barrel 22 degrees down still burns him');
  factsState.fighter.pitch = 0;
  factsState.fighter.yaw = Math.PI;
  eq(readFacts([]).flameContact, false);
  factsState.fighter.yaw = 0;
  factsState.fighter.z = thiefAt.z - 7;
  eq(readFacts([]).flameContact, false);
  factsState.fighter.flaming = false;
  factsState.onFoot = true;
  eq(readFacts([]).carContact, false, 'The parked car cannot ram while the player walks.');
  factsJob.actors[0].pathIndex = roadPlaces.length;
  factsJob.actors[0].position = {...factsStep.bellowsRoute.wrecks.at(-1).position};
  factsJob.actors[0].bellowsSolidContact = true;
  factsJob.actors[0].bellowsSolidImpactKmh = 22;
  measured = readFacts([]);
  eq(measured.inBoneyard, true);
  eq(measured.furnaceMetres, 0);
  eq(measured.solidContact, true);
  eq(measured.solidImpactKmh, 22);
  same(bellowsArenaFacts(factsDuel, factsJob, {...chaseDefinition.steps[0], bellows: false}, []), {});
  eq(JSON.stringify([...memory]), factsSaved);
  console.log('PASS arena facts measure the authored road, surface speed, flame and swept impacts without save writes.');
}

// ---- A furnace arrival resets placement, never the earned load or knocks; proved through the real arena ------------------
{
  const game = startBellowsJob(), s = game.state;
  Object.assign(s, {onFoot: false, fighter: null, status: 'racing', countdown: 0});
  game.step(1 / 120);
  const world = s.arena.worldJob, step = chaseDefinition.steps[0], gate = step.townGate.position;
  const thief = world.actors.find(actor => actor.id === step.targetId);
  thief.position = {...step.bellowsRoute.wrecks.at(-1).position};
  thief.pathIndex = step.path.length - 1;
  const carNow = () => game.course.worldAt(s.s, s.lateral);
  const closeTo = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < .05;
  const parked = carNow();
  game._storyCallout('A different job line was already on screen.', 3, true);
  for (let n = 0; n < 240; n++) game.step(1 / 120);
  check(closeTo(carNow(), parked));
  eq(world.job.stepState.furnaceArrivals, undefined);
  for (const [dx, dz, hasLeft] of [[18, 3, false], [0, 3, false], [0, -1, false], [0, 1, true]]) {
    const pose = game.course.nearest(gate.x + dx, gate.z + dz);
    placeActor(game, s, {s: pose.s, lateral: pose.lateral}, 0);
    game.step(1 / 120);
    eq(!!world.job.stepState.leftTownGate, hasLeft, 'Only an outward crossing through the opening counts.');
  }
  const beforeMove = carNow(), readingTime = captionSeconds(BELLOWS_LINES.restart);
  for (let n = 1; n < Math.ceil(readingTime * 120); n++) {
    eq(worldReturnNotice(s), BELLOWS_LINES.restart);
    if (n === 120) game._storyCallout('An urgent line arrived while Cinder was explaining.', 3, true);
    game.step(1 / 120);
    check(closeTo(carNow(), beforeMove));
  }
  eq(worldReturnNotice(s), BELLOWS_LINES.restart);
  game.step(1 / 120);
  check(closeTo(carNow(), bellowsRestartPlaces(step.bellowsRoute).player));
  eq(worldReturnNotice(s), '');
  eq(world.job.stepState.furnaceArrivals, 1);
  for (let n = 0; n < 60; n++) game.step(1 / 120);
  eq(worldReturnNotice(s), '');
  eq(world.job.stepState.furnaceArrivals, 1);
}
{
  const routeDefinition = chaseDefinition.steps[0].bellowsRoute;
  const restartPlaces = bellowsRestartPlaces(routeDefinition);
  const chasePath = [...routeDefinition.road, ...routeDefinition.wrecks.slice(1)];
  const restartedStep = {...chaseDefinition.steps[0], bellows: true, path: chasePath};
  const restartDuel = startBellowsJob({...chaseDefinition, steps: [restartedStep]}), restartState = restartDuel.state;
  const restartJob = restartState.arena.worldJob;
  const restartThief = {id: restartedStep.targetId, position: {x: 0, y: 0, z: 0},
    renderCar: 'dusthawk_rally', health: 20, speed: 20, reachedEnd: true,
    bellowsSolidContact: true, bellowsSolidImpactKmh: 40};
  restartJob.actors = [restartThief];
  restartJob.job.stepState = {bellows: 63, knocks: 2, sacksThrown: [0, 1], ridersStarted: true};
  const preservedRules = JSON.stringify(restartJob.job.stepState);
  const restartSaved = JSON.stringify([...memory]);
  const restartRequest = {type: 'bellowsRestart', leadMetres: 150};
  eq(applyBellowsRestart(restartDuel, restartJob, {type: 'follow'}), false);
  for (const onFoot of [false, true]) {
    restartState.onFoot = onFoot;
    restartState.speedMph = 80; restartState.pushVelocity = 10;
    restartJob.carContacts = [{actor: restartThief, kmh: 40}];
    eq(applyBellowsRestart(restartDuel, restartJob, restartRequest), true);
    const playerAt = restartDuel.course.groundAt(restartState.s, restartState.lateral);
    check(Math.hypot(playerAt.x - routeDefinition.wrecks[0].position.x,
      playerAt.z - routeDefinition.wrecks[0].position.z) < 1e-6);
    eq(restartState.speedMph, 0);
    eq(restartState.pushVelocity, 0);
    eq(restartState.onFoot, onFoot);
    if (onFoot) check(Math.hypot(restartState.fighter.x - playerAt.x,
      restartState.fighter.z - playerAt.z) < 1e-6);
    eq(restartThief.pathIndex, restartPlaces.thief.pathIndex);
    eq(restartThief.heading, restartPlaces.thief.heading);
    eq(restartThief.bellowsSolidContact, false);
    eq(restartThief.bellowsSolidImpactKmh, 0);
    eq(restartThief.reachedEnd, false);
    same(restartJob.carContacts, []);
    eq(JSON.stringify(restartJob.job.stepState), preservedRules);
    for (const solid of SCABLANDS_SOLIDS) {
      for (const at of [playerAt, restartThief.position])
        eq(sweepObstacle(at, at, solid, 0,
          {halfWidth: clearance, halfLength: clearance}), null, solid.id);
    }
  }
  eq(JSON.stringify([...memory]), restartSaved);
  console.log('PASS restart places both cars on the clear wreck line, 150 m apart along it, preserving load, knocks and saves.');
}

// ---- The existing rider mover waits for the rule's distance crossing, then pursues and backs away after one ram -------------
{
  const {EMBER_RULE, emberLoss} = await import('../src/world/jobs/ember-rule.js');
  const routeDefinition = chaseDefinition.steps[0].bellowsRoute;
  const restartPlaces = bellowsRestartPlaces(routeDefinition);
  const ridersDuel = startBellowsJob(), ridersState = ridersDuel.state;
  const ridersJob = ridersState.arena.worldJob;
  ridersJob.actors = [];
  ridersJob.job.stepState = {};
  const ridersSaved = JSON.stringify([...memory]);
  updateBellowsRiders(ridersDuel, ridersJob, 1);
  eq(ridersJob.actors.length, 0, 'Riders cannot start before the distance crossing.');
  ridersJob.job.stepState.ridersStarted = true;
  ridersState.onFoot = true;
  updateBellowsRiders(ridersDuel, ridersJob, 0);
  eq(ridersJob.actors.length, 2);
  for (const actor of ridersJob.actors) {
    for (const solid of SCABLANDS_SOLIDS) eq(sweepObstacle(actor.position, actor.position,
      solid, 0, {halfWidth: BELLOWS_RULE.thiefRadiusMetres, halfLength: BELLOWS_RULE.thiefRadiusMetres}), null, solid.id);
  }
  const waitingRiders = ridersJob.actors.map(actor => ({...actor.position}));
  updateBellowsRiders(ridersDuel, ridersJob, 1);
  same(ridersJob.actors.map(actor => actor.position), waitingRiders, 'Riders do not ram a foot player.');
  // Put the car and a rider on open ground, facing a head-on meeting.
  const testAt = restartPlaces.player;
  const testPose = ridersDuel.course.nearest(testAt.x, testAt.z);
  ridersState.s = testPose.s; ridersState.lateral = testPose.lateral;
  ridersState.onFoot = false; ridersState.speedMph = 0;
  const rider = ridersJob.actors[0];
  rider.position = {...ridersDuel.course.groundAt(testPose.s, testPose.lateral)};
  rider.position.z += 4;
  ridersJob.actors[1].health = 0;
  updateBellowsRiders(ridersDuel, ridersJob, 1);
  eq(rider.ramContact, true);
  check(rider.ramRetreat);
  check(ridersJob.riderHitKmh > 0);
  const armourBefore = ridersState.armor;
  const expectedHit = emberLoss(EMBER_RULE, {lostKmh: ridersJob.riderHitKmh,
    difficulty: ridersState.cpuDifficulty}).hit;
  check(expectedHit > 0);
  applyBellowsRiderHit(ridersDuel, ridersJob);
  check(Math.abs(armourBefore - ridersState.armor - expectedHit) < 1e-8);
  ridersJob.riderHitKmh = 0;
  updateBellowsRiders(ridersDuel, ridersJob, 0.1);
  eq(ridersJob.riderHitKmh, 0, 'The same meeting cannot charge twice.');
  eq(applyBellowsRiderHit(ridersDuel, ridersJob), 0);
  for (const [difficulty, speed] of [['easy', 28], ['medium', 100], ['hard', 8]]) {
    ridersState.cpuDifficulty = difficulty;
    ridersJob.riderHitKmh = speed;
    const armourWas = ridersState.armor;
    applyBellowsRiderHit(ridersDuel, ridersJob);
    check(Math.abs(armourWas - ridersState.armor - emberLoss(EMBER_RULE,
      {lostKmh: speed, difficulty}).hit) < 1e-8);
  }
  ridersJob.job.stepState.thiefStopped = true;
  const stoppedAt = {...rider.position};
  updateBellowsRiders(ridersDuel, ridersJob, 1);
  same(rider.position, stoppedAt);
  eq(rider.speed, 0);
  eq(JSON.stringify([...memory]), ridersSaved);
  console.log('PASS two clear furnace riders share pursuit, ram retreat and ember hit loss on armour, without save writes.');
}

// The arena must retain the rule's result before completion clears stepState.
{
  const paidDuel = startBellowsJob(chaseDefinition, {'hidden-road': true}), paidWorld = paidDuel.state.arena.worldJob;
  stepWorldJob(paidDuel, 0);
  paidWorld.job.stepState = {thiefStopped: true, thiefFled: true, bellowsLoaded: true,
    endingElapsed: 9, bellowsClosing: true, bellows: 63, knocks: 3, linesStarted: true, linesClosing: true};
  stepWorldJob(paidDuel, 0);
  same(paidWorld.bellowsResult, {bellows: 63, knocks: 3, pay: 80, sentence: 'The bellows will patch.'});
  eq(paidWorld.job.done, true);
  console.log('PASS arena keeps the earned load and knocks through step completion.');
}
eq(JSON.stringify([...memory]), savedAtStart, 'Nothing above wrote a saved field.');

console.log(`test-bellows-rules: ${checks} checks passed`);
