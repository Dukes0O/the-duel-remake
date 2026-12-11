import assert from 'node:assert/strict';
import {newWorld} from '../src/world/open/open-record.js';
import {createJob} from '../src/world/jobs/job-engine.js';
import {night5Job, BRIDGE_ROAD_METRES} from '../src/world/jobs/night-5.js';
import {createNight5, night5Midnight} from '../src/world/jobs/night-5-rule.js';
import {enterLastNight, night5RoadBattle, ROAD_WATCH, ROAD_WATCH_CAPTIONS} from '../src/world/jobs/night-5-last.js';
import {ROAD_WATCH_AGAIN_SECONDS, ROAD_WATCH_AHEAD_METRES, ROAD_WATCH_BACK_METRES, ROAD_WATCH_FAR_METRES, stepEscort} from '../src/world/jobs/steps/escort.js';
import {OLD_SMOKE, furnaceDoorSpot, oldSmokeVentTargets} from '../src/world/jobs/old-smoke.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';

// NIGHT-5-ROADS: the East Road's three watch lines, the caption that names the way, and the guns' reach on a side door.
const world = newWorld({night: 5, seed: 45, embers: 2});
const definition = night5Job(45, {world});
const chapter = enterLastNight(night5Midnight(createNight5(world)), createJob(definition));
const step = night5RoadBattle(chapter);

// The caption names both ways to break a door, and every watch line is a whole sentence with a speaker and one job.
assert.equal(step.what, 'Follow Big Bess. Ram the glowing door, or shoot it while it glows.');
assert.deepEqual(step.roadWatch, ROAD_WATCH);
for (const lineId of Object.values(ROAD_WATCH)) {
  const text = definition.captions[lineId];
  assert.equal(text, ROAD_WATCH_CAPTIONS[lineId], lineId + ' is on the job');
  assert.match(text, /^Moss: [A-Z][^.!?]+[.]$/, lineId + ' is one whole sentence');
}
assert.equal(definition.captions[ROAD_WATCH.behindLineId],
  'Moss: Bess is falling behind, so get back to her before the furnace finds her.');

// A point `metres` along the road, to put the car and the truck where the tests want them.
const points = step.path.map(place => place.position ?? place);
const cumulative = points.reduce((sum, point, index) => [...sum, index ? sum[index - 1] + Math.hypot(point.x - points[index - 1].x, point.z - points[index - 1].z) : 0], []);
function onRoad(metres) {
  const index = Math.max(1, cumulative.findIndex(total => total >= metres));
  const t = (metres - cumulative[index - 1]) / (cumulative[index] - cumulative[index - 1]);
  const a = points[index - 1], b = points[index];
  return {index, position: {x: a.x + (b.x - a.x) * t, y: 0, z: a.z + (b.z - a.z) * t}};
}
const TRUCK = 60;  // metres along; the road in this fixture is 310 m long
const truckAt = onRoad(TRUCK);
function tick(state, {carAt, riders = [], roadWatch = true} = {}) {
  const view = {player: {position: onRoad(carAt).position}, ridersOnTruck: riders,
    actors: [{id: step.actorId, position: truckAt.position, pathIndex: truckAt.index, health: 100, atDestination: false}]};
  return stepEscort(roadWatch ? step : {...step, roadWatch: undefined}, state, view, .1);
}
const says = result => result.requests.filter(request => request.type === 'say').map(request => request.lineId);
const marker = result => result.requests.find(request => request.type === 'marker')?.place;

// Close to Bess: nothing is said and the marker stays on the road's end.
let run = tick({}, {carAt: TRUCK + 20});
assert.deepEqual(says(run), []);
assert.equal(marker(run), step.destination);

// More than 150 m ahead: one line, and the marker goes back to her.
run = tick(run.state, {carAt: TRUCK + ROAD_WATCH_AHEAD_METRES + 20});
assert.deepEqual(says(run), [ROAD_WATCH.behindLineId]);
assert.equal(marker(run).id, 'big-bess');
assert.deepEqual(marker(run).position, {x: truckAt.position.x, y: 0, z: truckAt.position.z});
// Still ahead, still marked, said only once.
run = tick(run.state, {carAt: TRUCK + ROAD_WATCH_AHEAD_METRES + 60});
assert.deepEqual(says(run), []);
assert.equal(marker(run).id, 'big-bess');
// Back inside 150 m but outside 90 m: the marker stays on her, so it does not flicker at the edge.
run = tick(run.state, {carAt: TRUCK + (ROAD_WATCH_AHEAD_METRES + ROAD_WATCH_BACK_METRES) / 2});
assert.equal(marker(run).id, 'big-bess');
// Back with her: the marker goes back to the road's end, and a later gap says it again.
run = tick(run.state, {carAt: TRUCK + ROAD_WATCH_BACK_METRES - 20});
assert.equal(marker(run), step.destination);
run = tick(run.state, {carAt: TRUCK + ROAD_WATCH_AHEAD_METRES + 30});
assert.deepEqual(says(run), [ROAD_WATCH.behindLineId]);
// NIGHT-5-LAST-NIGHT-MENDS item 4: a car that keeps going far ahead (more than 300 m) is called back again every 20 s, and a car that is
// ahead by less than that, or back with her, is not. The call comes long before the road's end, where the car would meet the town's buildings.
{
  // A straight road 2,000 m long, as the whole East Road is (the fixture above is its last, short stretch).
  const long = Array.from({length: 21}, (_, i) => ({id: 'long-' + i, position: {x: 5975, y: 0, z: 2000 - i * 100}, radius: 36}));
  const longStep = {...step, path: long, destination: long.at(-1), ambushes: []};
  const bessAt = 100, bess = {id: step.actorId, position: {x: 5975, y: 0, z: 2000 - bessAt}, pathIndex: 2, health: 100, atDestination: false};
  const go = (state, ahead, dt = .1, options = longStep) => stepEscort(options, state,
    {player: {position: {x: 5975, y: 0, z: 2000 - bessAt - ahead}}, ridersOnTruck: [], actors: [bess]}, dt);
  const far = ROAD_WATCH_FAR_METRES + 40;
  let next = go({}, far);
  assert.deepEqual(says(next), [ROAD_WATCH.behindLineId], 'the first call is the same line at 150 m');
  const calls = [];
  for (let t = .1; t < 61; t += .1) {
    next = go(next.state, far);
    if (says(next).length) calls.push([Math.round(t), says(next)[0]]);
  }
  assert.deepEqual(calls, [20, 40, 60].map(t => [t, ROAD_WATCH.behindAgainLineId]),
    'again, in its own line, every ' + ROAD_WATCH_AGAIN_SECONDS + ' s while the car stays far ahead');
  // Between 150 m and 300 m the car is told once, and the clock does not run.
  next = go({}, ROAD_WATCH_AHEAD_METRES + 60);
  const middling = [];
  for (let t = 0; t < 60; t += .1) { next = go(next.state, ROAD_WATCH_AHEAD_METRES + 60); middling.push(...says(next)); }
  assert.deepEqual(middling, [], 'ahead but not far: said once, not again');
  // Back inside 300 m the clock starts over.
  next = go({}, far);
  for (let t = 0; t < 15; t += .1) next = go(next.state, far);
  assert.ok(next.state.farSeconds > 14);
  next = go(next.state, ROAD_WATCH_AHEAD_METRES + 60);
  assert.equal(next.state.farSeconds, 0);
  // A step with no behindAgainLineId (the other escorts) never repeats.
  const quiet = {...longStep, roadWatch: {...step.roadWatch, behindAgainLineId: undefined}};
  let still = go({}, far, .1, quiet);
  const heard = [];
  for (let t = 0; t < 60; t += .1) { still = go(still.state, far, .1, quiet); heard.push(...says(still)); }
  assert.deepEqual(heard, []);
}
// Behind her is not "falling behind": the car trailing the truck says nothing.
assert.deepEqual(says(tick({}, {carAt: 0})), []);

// Riders on Bess: a line the first time, a second line when a new group reaches her, the marker on them while they stand there.
const groupA = [{x: truckAt.position.x + 3, z: truckAt.position.z, key: 'night-5-road-riders-0'}];
run = tick({}, {carAt: TRUCK + 10, riders: groupA});
assert.deepEqual(says(run), [ROAD_WATCH.ridersLineId]);
assert.equal(marker(run).id, 'riders-on-truck');
assert.equal(marker(run).position.x, groupA[0].x);
run = tick(run.state, {carAt: TRUCK + 10, riders: groupA});
assert.deepEqual(says(run), [], 'the same riders are not announced twice');
assert.equal(marker(run).id, 'riders-on-truck');
const groupB = [{x: truckAt.position.x, z: truckAt.position.z + 2, key: 'night-5-road-riders-1'}];
run = tick(run.state, {carAt: TRUCK + 10, riders: groupB});
assert.deepEqual(says(run), [ROAD_WATCH.ridersAgainLineId]);
// The riders win over a gap: she is losing health now, so the marker is on them.
run = tick({}, {carAt: TRUCK + ROAD_WATCH_AHEAD_METRES + 40, riders: groupA});
assert.equal(marker(run).id, 'riders-on-truck');
assert.ok(says(run).includes(ROAD_WATCH.behindLineId) && says(run).includes(ROAD_WATCH.ridersLineId));
// Riders knocked off her: the marker is free again.
run = tick(run.state, {carAt: TRUCK + 10, riders: []});
assert.equal(marker(run), step.destination);

// Another escort (Day 3's, the Everburn's) never carries roadWatch, so none of this reaches it.
run = tick({}, {carAt: TRUCK + ROAD_WATCH_AHEAD_METRES + 80, riders: groupA, roadWatch: false});
assert.deepEqual(says(run), []);
assert.equal(marker(run), step.destination);
assert.equal(night5RoadBattle.length, 1);

// The guns' reach on a side door. The furnace's left and right doors sit 2.4 m off its axis, 1 m behind its centre; a bolt
// counts if it passes within the door's radius (2 m easy, 1.2 m medium and hard) and 4 m of its height. A car is drivable
// 18 to 44 m behind the furnace on the road; the crossbow bolt flies 200 m/s for 2.5 s, so range is no problem. What
// matters is the aim: a shot down the furnace's own axis from behind misses the side door by 2.4 m minus the radius, and the
// game aims at the target's own position, so the target must be at the door.
for (const difficulty of ['easy', 'medium', 'hard']) for (const door of ['left', 'right']) {
  const furnace = {difficulty, x: 100, z: 200, heading: 0.6, phase: 'glow', door};
  const actor = {id: 'old-smoke-furnace', position: {x: furnace.x, y: 0, z: furnace.z}, furnace};
  const [target, ...rest] = oldSmokeVentTargets(actor);
  assert.equal(rest.length, 0, 'only the open door is a target');
  assert.equal(target.door, door);
  assert.deepEqual({x: target.position.x, z: target.position.z}, furnaceDoorSpot(furnace, door));
  const side = Math.hypot(target.position.x - furnace.x, target.position.z - furnace.z);
  assert.ok(Math.abs(side - Math.hypot(OLD_SMOKE.doors[door].lateral, OLD_SMOKE.doors[door].along)) < 1e-9);
  // From the car's lane behind (18 to 44 m back) a shot aimed at the door's own spot is well inside the bolt's flight...
  for (const behind of [18, 30, 44]) {
    const forward = {x: Math.sin(furnace.heading), z: Math.cos(furnace.heading)};
    const car = {x: furnace.x - forward.x * behind, z: furnace.z - forward.z * behind};
    const aimed = Math.hypot(target.position.x - car.x, target.position.z - car.z);
    assert.ok(aimed < 200 * 2.5, 'the bolt flies far enough: ' + aimed.toFixed(1) + ' m to the ' + door + ' door');
  }
  assert.ok(target.radius >= 1.2 && target.position.y - actor.position.y === OLD_SMOKE.doorHeight);
  assert.ok(OLD_SMOKE.doorHeight < COMBAT_TUNING.projectileHitHeight, 'the door is within the bolt\'s height window');
}
console.log('night-5 roads: ok');
