// HAND-DRIVE-WALK-ROUTE: the hand-drive tool's walk and route steps. The route search runs on drawn boxes first, then on the
// game's own walking outlines (Night 5's hearth to its gate, and Tin Town's square to the forge), with the fighter moved only by
// the keys the tool would press, through stepFighter, never placed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter, FIGHTER_STEP_SECONDS, FIGHTER_RULES} from '../src/onfoot.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {night5Job, NIGHT_5_PLACES} from '../src/world/jobs/night-5.js';
import {newWorld} from '../src/world/open/open-record.js';
import {WALK, blocked, bounds, nextBurst, planWalk, readWalk, readWalkSource, solidIndex, trimRoute} from './hand-drive-walk.mjs';

assert.equal(WALK.radius, FIGHTER_RULES.radius, 'the walk plans for the fighter\'s own body');
assert.equal(WALK.metresPerSecond, FIGHTER_RULES.walkMetersPerSecond);
assert.equal(WALK.turnRadiansPerSecond, FIGHTER_RULES.turnRadiansPerSecond);

const box = (id, x, z, halfX, halfZ) => ({id, kind: 'building', shape: 'box', x, z, heading: 0, halfX, halfZ, minY: 0, maxY: 3});
const from = {x: 0, z: 0, y: 0};
const legsClear = (points, solids, margin) => {
  const index = solidIndex(solids);
  return points.slice(1).every((point, i) => !blocked(index, points[i], point, 0, margin));
};
const length = points => points.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - points[i].x, point.z - points[i].z), 0);

// Open ground: a straight line, the start and the end.
const open = planWalk({from, to: {x: 20, z: 5}, solids: []});
assert.equal(open.points.length, 2);
assert.ok(Math.hypot(open.points.at(-1).x - 20, open.points.at(-1).z - 5) <= 1.2);

// A long wall with one gap: the route goes through the gap and no leg touches the wall.
const wall = [box('wall-a', 10, -64, .2, 60), box('wall-b', 10, 64, .2, 60)];
const around = planWalk({from, to: {x: 20, z: 0}, solids: wall});
assert.ok(around.points, 'a way through the gap');
assert.ok(legsClear(around.points, wall, 0), 'no leg of the route crosses the wall');
assert.ok(blocked(solidIndex([box('wall', 10, 0, .2, 12)]), from, {x: 20, z: 0}, 0, 0), 'a straight line does meet a wall');

// A doorway narrower than the grown body is still found with the true body.
const door = [box('door-a', 10, -60.4, .2, 60), box('door-b', 10, 60.4, .2, 60)];
const narrow = planWalk({from, to: {x: 20, z: 0}, solids: door});
assert.ok(narrow.points, 'a doorway 0.8 m wide');
assert.equal(narrow.margin, 0);
assert.ok(legsClear(narrow.points, door, 0));

// A way round a closed shape: longer than the straight line but not by much.
const house = [box('house', 10, 0, 3, 6)];
const roundHouse = planWalk({from, to: {x: 20, z: 0}, solids: house});
assert.ok(roundHouse.points && length(roundHouse.points) > 20 && length(roundHouse.points) < 40);

// A target inside a building is reached from outside, within the stopping distance.
const inside = planWalk({from, to: {x: 12, z: 0}, solids: [box('inner', 12, 0, 1.5, 1.5)], arrive: 3});
assert.ok(inside.points && Math.hypot(inside.points.at(-1).x - 12, inside.points.at(-1).z) <= 3);

// A target walled in: no route, and the report names how near it got.
const ring = [box('n', 20, -4, 4.2, .2), box('s', 20, 4, 4.2, .2), box('e', 24, 0, .2, 4.2), box('w', 16, 0, .2, 4.2)];
const shut = planWalk({from, to: {x: 20, z: 0}, solids: ring});
assert.equal(shut.points, null);
assert.ok(Math.hypot(shut.closest.x - 20, shut.closest.z) > 3 && /closed by a drawn shape/.test(shut.why));
assert.match(planWalk({from, to: {x: 900, z: 900}, solids: []}).why, /too long/);

// The keys: facing +z (yaw 0), a point to +x asks for the left arrow, to -x the right arrow, straight ahead W.
assert.deepEqual(nextBurst({x: 0, z: 0, yaw: 0}, {x: 10, z: 0}).keys, ['ArrowLeft']);
assert.deepEqual(nextBurst({x: 0, z: 0, yaw: 0}, {x: -10, z: 0}).keys, ['ArrowRight']);
assert.deepEqual(nextBurst({x: 0, z: 0, yaw: 0}, {x: 0, z: 10}).keys, ['KeyW']);
assert.ok(nextBurst({x: 0, z: 0, yaw: 0}, {x: 0, z: 100}).ms <= 600, 'a stretch is short enough to read the player\'s place between');
// The turn is the angle over the turn rate, and the left arrow raises the yaw by the angle the tool counted on.
const fighterAt = (duel, at, yaw) => {
  const fighter = createFighter(duel.course, duel.state, duel.course.nearest(at.x, at.z));
  fighter.yaw = yaw;
  return fighter;
};
const keyed = (duel, burst) => {
  const input = {forward: burst.keys.includes('KeyW'), turnLeft: burst.keys.includes('ArrowLeft'), turnRight: burst.keys.includes('ArrowRight')};
  for (let i = 0, n = Math.round(burst.ms / 1000 / FIGHTER_STEP_SECONDS); i < n; i++) {
    stepFighter(duel.course, duel.state, duel.state.fighter, input);
    stepWorldJob(duel, FIGHTER_STEP_SECONDS);
  }
};
const legs = [{x: 0, z: 0}, {x: 5, z: 0}, {x: 9, z: 0}];
assert.deepEqual(trimRoute(legs, {x: 2, z: 0}), [{x: 5, z: 0}, {x: 9, z: 0}], 'beside the first leg: aim at its end');
assert.deepEqual(trimRoute(legs, {x: 4.8, z: 0}), [{x: 9, z: 0}], 'the point reached is dropped');
assert.deepEqual(trimRoute(legs, {x: 7, z: .5}), [{x: 9, z: 0}], 'past a point: never turn back to it');
assert.equal(trimRoute([{x: 0, z: 0}, {x: 5, z: 0}], {x: 5, z: 0}).length, 1, 'the last point is kept to stop on');

// The page reader stands alone and says why it cannot read.
const reader = new Function('return ' + readWalkSource)();
assert.doesNotMatch(readWalkSource, /\bimport\b|\bsweepObstacle\b/);
assert.match(reader({duel: {state: {}}}, 'marker').error, /No world job/);
assert.match(reader({duel: {state: {arena: {worldJob: {}}, onFoot: false}}}, 'marker').error, /not on foot/);
const standIn = {duel: {state: {
  onFoot: true, paused: false, fighter: {x: 1, y: 0, z: 2, yaw: .5},
  arena: {markers: [{x: 10, z: 20}], worldJob: {job: {steps: [{id: 'reach-it', place: {position: {x: 7, z: 8}}}], stepIndex: 0},
    storyPeople: [{id: 'cinder', position: {x: 3, z: 4}}],
    solidGrid: {walking: {near: () => [{id: 'a', x: 1, z: 1, halfX: 1, halfZ: 1, shape: 'box', deep: {nested: true}, note: 'ok'}]}}}},
}}};
assert.deepEqual(reader(standIn, 'marker').target, {x: 10, z: 20});
assert.deepEqual(reader(standIn, 'step').target, {x: 7, z: 8});
// A marker not drawn yet (the game has not run a moment on the step) is the step's own place.
assert.deepEqual(reader({duel: {state: {...standIn.duel.state, arena: {...standIn.duel.state.arena, markers: []}}}}, 'marker').target, {x: 7, z: 8});
assert.deepEqual(reader(standIn, 'person:cinder').target, {x: 3, z: 4});
assert.deepEqual(reader(standIn, '12.5,-3').target, {x: 12.5, z: -3});
assert.match(reader(standIn, 'person:nobody').error, /No place for "person:nobody"/);
assert.deepEqual(reader(standIn, 'marker', [0, 0, 5, 5]).solids, [{id: 'a', x: 1, z: 1, halfX: 1, halfZ: 1, shape: 'box', note: 'ok'}], 'solids come back as plain numbers and words');
assert.equal(reader(standIn, 'marker').step, 'reach-it');

// The real thing: Night 5's own world and walking outlines. The fighter starts on foot and is moved only by the tool's keys.
const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
duel.state.wastelandGateDiscovered = true;
assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night5Job(45, {world: newWorld({seed: 45, night: 5, embers: 2})})}));
const world = duel.state.arena.worldJob;
const {hearth, gateMeeting} = NIGHT_5_PLACES;
const free = at => {
  for (const [dx, dz] of [[0, 0], [1.5, 1.5], [-1.5, 1.5], [3, 0], [0, 3], [-3, -3], [3, 3], [-3, 3], [3, -3]]) {
    try { return fighterAt(duel, {x: at.x + dx, z: at.z + dz}, 0); } catch { /* inside a shape: try the next */ }
  }
  throw Error('no free ground near ' + JSON.stringify(at));
};
const enter = id => { world.job.stepIndex = world.job.steps.findIndex(step => step.id === id); assert(world.job.stepIndex >= 0); world.job.stepState = {}; };
const standAt = at => {
  Object.assign(duel.state, {onFoot: true, fighter: free(at), status: 'racing', countdown: 0});
  stepWorldJob(duel, FIGHTER_STEP_SECONDS);
};

// The walk, as the tool does it: read the page, search once, then bursts of keys until it arrives or the step moves on.
function walk(target, arrive = 1.2) {
  let pose = readWalk({duel}, target, null);
  assert.equal(pose.error, undefined, pose.error);
  const startStep = pose.step, goal = pose.target;
  const seen = readWalk({duel}, target, bounds(pose, goal));
  const found = planWalk({from: pose, to: goal, solids: seen.solids, y: seen.y, arrive});
  assert.ok(found.points, `a way to ${target}: ${found.why}`);
  let bursts = 0;
  for (; bursts < 400; bursts++) {
    pose = readWalk({duel}, target, null);
    if (pose.step !== startStep || Math.hypot(pose.x - goal.x, pose.z - goal.z) <= arrive) break;
    const b = nextBurst(pose, trimRoute(found.points, pose)[0]);
    if (process.env.TRACE && bursts % 10 === 0) console.log('T', bursts, pose.x.toFixed(1), pose.z.toFixed(1), pose.yaw.toFixed(2), JSON.stringify(b), JSON.stringify(route[0]), '');
    keyed(duel, b);
  }
  for (let i = 0; i < 30; i++) stepWorldJob(duel, FIGHTER_STEP_SECONDS);
  return {pose: readWalk({duel}, target, null), goal, bursts, startStep, found};
}

// Night 5: the hearth to the gate, the marker the job puts there. A straight walk is stopped by the town; the route is not.
enter('walk-to-gate');
standAt(hearth);
assert.equal(world.job.steps[world.job.stepIndex].id, 'walk-to-gate');
const start = {x: duel.state.fighter.x, z: duel.state.fighter.z};
const aimed = Math.atan2(gateMeeting.position.x - start.x, gateMeeting.position.z - start.z);
duel.state.fighter.yaw = aimed;
for (let i = 0; i < 25 / FIGHTER_STEP_SECONDS; i++) stepFighter(duel.course, duel.state, duel.state.fighter, {forward: true});
const straight = Math.hypot(duel.state.fighter.x - gateMeeting.position.x, duel.state.fighter.z - gateMeeting.position.z);
standAt(hearth);
const toGate = walk('marker');
assert.ok(straight > 3, `a straight walk is stopped short of the gate (it stood ${straight.toFixed(1)} m short)`);
assert.notEqual(toGate.pose.step, 'walk-to-gate', 'the gate step is done: the walk reached the marker with no placing');
assert.ok(toGate.found.points.length >= 3, 'the way bends round the town');
console.log(`Night 5: a straight walk of 25 s ended ${straight.toFixed(1)} m from the gate (it began ${Math.hypot(start.x - gateMeeting.position.x, start.z - gateMeeting.position.z).toFixed(0)} m away); the route reached the gate in ${toGate.bursts} bursts.`);

// Tin Town: from the square to the forge (its ring where Day 4 puts the crane, the place Day 3's forge talk stands, and the hearth).
const square = {x: 6000, z: 5};
for (const [name, to] of [['the forge ring', '6013,10'], ['the Day 3 forge talk place', '5980,12'], ['the forge hearth', `${hearth.x},${hearth.z}`], ['the gate and back', '5974,69'], ['the square again', '6000,5']]) {
  if (name === 'the square again') standAt({x: 5974, z: 69});
  else if (name !== 'the gate and back') standAt(square);
  const there = walk(to, 1.5);
  assert.ok(Math.hypot(there.pose.x - there.goal.x, there.pose.z - there.goal.z) <= 1.5, `${name}: the walk ended ${Math.hypot(there.pose.x - there.goal.x, there.pose.z - there.goal.z).toFixed(1)} m short`);
  console.log(`Tin Town: ${name} in ${there.bursts} bursts, ${there.found.points.length} points.`);
}

// A person by name: the route goes to wherever the person stands now, and stops beside, not on, the person.
enter('walk-to-gate');
standAt(square);
const people = [...(world.storyPeople ?? [])].filter(person => person.position);
assert.ok(people.length, 'the hearth scene has people to walk to');
const wanted = people[0];
const toPerson = walk('person:' + wanted.id, 2.5);
assert.ok(Math.hypot(toPerson.pose.x - toPerson.goal.x, toPerson.pose.z - toPerson.goal.z) <= 2.5, 'walked up to ' + wanted.id);
console.log(`A person: ${wanted.id} in ${toPerson.bursts} bursts.`);

// The tool names its steps in its usage lines and keeps the game running through a walk.
const tool = readFileSync(new URL('./hand-drive.mjs', import.meta.url), 'utf8');
for (const phrase of ['walk:marker', 'walk:5974,69', 'walk:person:cinder', 'route:marker', 'round the buildings'])
  assert.ok(tool.includes(phrase), `hand-drive.mjs usage lines name ${phrase}`);
assert.match(tool, /kind === 'walk' \|\| kind === 'route'/);
assert.match(tool, /readWalkSource/);

console.log('hand-drive walk: routes round drawn shapes, keys from the player\'s own place, and the real Night 5 and Tin Town walks ok');
