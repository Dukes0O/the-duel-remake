import assert from 'node:assert/strict';
import {BoxGeometry, Group, Mesh, MeshBasicMaterial} from 'three';
import {night1Outline, walkingOutline} from './world-outlines.mjs';
import {NIGHT_1_WALK} from '../src/world/night-1-walk-outlines.js';
import {Duel} from '../src/game.js';
import {FIGHTER_RULES, FIGHTER_STEP_SECONDS, createFighter, stepFighter} from '../src/onfoot.js';
import {night1Job, enterNight1, NIGHT_1_SITES, NIGHT_1_DINER} from '../src/world/jobs/night-1.js';
import {NIGHT_2_SITES as town} from '../src/world/jobs/night-2-sites.js';
import {thingPoint} from '../src/town/town-world-things.js';
import {yardPlan} from '../src/world/scablands-yard-look.js';
import {FOOT_GRADE, TRUCK_GRADE, stepMover} from '../src/world/scablands-movers.js';

const {rows, exceptions} = await night1Outline();
assert.deepEqual(rows, NIGHT_1_WALK, 'the walking list matches a fresh cut of the real Night 1 scene and both models');
assert.deepEqual(exceptions, [
  ['Night 1 brazier stop circle', 'mark on the ground'],
  ['Oven flame 1', 'flame'], ['Oven flame 2', 'flame'], ['Oven flame 3', 'flame'],
  ['Smoke from the oven chimney', 'smoke'],
  ['Wash wheel mark left', 'mark on the ground'], ['Wash wheel mark right', 'mark on the ground'],
]);
for (const [name, reason] of exceptions) console.log(name + ' — ' + reason);

// Check both cutoffs and the rule that even a transparent surface is solid until marked.
const fixture = new Group();
for (const [x, y] of [[0, .1], [1, .21], [2, 1.99], [3, 2.1]]) {
  const mesh = new Mesh(new BoxGeometry(.08, .04, .08), new MeshBasicMaterial({transparent: true, opacity: .1}));
  mesh.position.set(x, y, 0);
  fixture.add(mesh);
}
const cut = walkingOutline(fixture, () => 0);
function covered(x) { return cut.rows.some(([, , , west, east]) => west <= x * 4 && east > x * 4); }
assert.deepEqual([0, 1, 2, 3].map(covered), [false, true, true, false]);

const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
duel.state.wastelandGateDiscovered = true;
assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night1Job(29)}));
const {course, state} = duel, world = state.arena.worldJob, grid = world.solidGrid;
function enter(id) {
  world.job.stepIndex = world.job.steps.findIndex(step => step.id === id);
  assert(world.job.stepIndex >= 0);
  world.job.stepState = {};
  enterNight1(world);
}
function active(at, name) {
  return grid.walking.near(at.x, at.z, at.x, at.z, .5).some(solid => solid.walkState === name);
}
const {oven, dinerDoor, lamp, washTracks} = NIGHT_1_SITES;
assert(active(dinerDoor, 'closed'));
world.night1.route = 'boneyard';
assert(!active(dinerDoor, 'closed'));
world.night1.pie = true;
enter('give-dot');
assert(active(oven.position, 'pie'));
enter('tip-hearth');
assert(!active(oven.position, 'pie'));
world.job.stepState.placed = 1;
assert(active(town.hearth.position, 'coal-0') && !active(town.hearth.position, 'coal-1'));
world.job.stepState.placed = 2;
assert(active(town.hearth.position, 'coal-1'));

// A track stone is lower than a wheel. Feet hit it, cars still pass through.
const tracks = washTracks.position, stone = {x: tracks.x + 3.7, z: tracks.z};
const carStep = stepMover(stone, stone, {radius: .34, grade: TRUCK_GRADE, grid: grid.movers});
assert.equal(carStep.blocked, false);
const footStep = stepMover(stone, stone, {radius: .34, grade: FOOT_GRADE, grid: grid.movers});
assert.equal(footStep.blocked, 'solid');
assert(Math.hypot(footStep.x - stone.x, footStep.z - stone.z) > .34);
const settled = stepMover(footStep, footStep, {radius: .34, grade: FOOT_GRADE, grid: grid.movers});
assert.equal(settled.blocked, false, 'the neighbouring stone cannot catch a recovering mover');

function start(at) {
  const pose = course.nearest(at.x, at.z);
  return createFighter(course, state, {s: pose.s, lateral: pose.lateral});
}
for (const sprint of [false, true]) {
  const fighter = start({x: stone.x + 2, z: stone.z});
  fighter.yaw = -Math.PI / 2;
  for (let tick = 0; tick < 120; tick++) stepFighter(course, state, fighter, {forward: true, sprint});
  assert(fighter.contacts > 0 && fighter.x > stone.x + FIGHTER_RULES.radius,
    'a real fighter stops before the track stone, even at a sprint');
}
const resting = start({x: tracks.x, z: tracks.z});
Object.assign(resting, stone);
stepFighter(course, state, resting);
assert(Math.hypot(resting.x - footStep.x, resting.z - footStep.z) < 1e-4, 'a stationary fighter is put beside the same stone');
// The nearest free face of the entire row, rather than another cell in it.
const deep = {...oven.position};
Object.assign(resting, deep);
stepFighter(course, state, resting);
assert(Math.hypot(resting.x - deep.x, resting.z - deep.z) > .5);
const before = [resting.x, resting.z];
stepFighter(course, state, resting);
assert.deepEqual([resting.x, resting.z], before, 'recovery happens once');

const shifted = (at, dx, dz) => ({x: at.x + dx, z: at.z + dz});
const diner = (x, z) => thingPoint(NIGHT_1_DINER, x, z);
const yard = yardPlan().gate;
const yardPoint = metres => shifted(yard, Math.sin(yard.bearing) * metres, Math.cos(yard.bearing) * metres);
const bridge = world.job.steps.find(step => step.id === 'cross-bridge');
const bridgePoint = (along, side) => {
  const {heading} = bridge.barriers[0];
  return shifted(bridge.bridgeCentre, Math.sin(heading) * along + Math.cos(heading) * side,
    Math.cos(heading) * along - Math.sin(heading) * side);
};
const parking = world.job.steps.find(step => step.id === 'boneyard-road').path.at(-1).position;
const gate = town.gate, hearth = town.hearthFront.position;
const arrival = [town.gateOutside.position, gate, shifted(gate, 0, -32),
  shifted(gate, 45, -32), shifted(hearth, 0, 4), hearth];
const routes = [
  ['Cinder’s back gate', 'note', [yardPoint(-7), yardPoint(7)]],
  ['bridge lanes between the ash banks and kerbs', 'walk-bridge-home', [
    bridgePoint(-52, 4.5), bridgePoint(-24, 4.5), bridgePoint(24, -4.5), bridgePoint(52, -4.5)]],
  ['Dot’s roadside passage to the bread oven', 'dot-oven',
    [parking, diner(-9, -12), diner(-9, -1.5), diner(-10, -1.5)]],
  ['Tin Town gate and alleys into the hearth', 'walk-hearth', arrival],
  ['gap between the wheel marks and the Wash track stones', 'tracks',
    [shifted(tracks, 1.6, -2), shifted(tracks, 1.6, 2)]],
  ['return from the hearth to the gate lamp', 'light-gate',
    [...arrival.slice(2).reverse(), shifted(lamp.position, -1.75, 0)]],
];
for (const [label, step, points] of routes) {
  enter(step);
  if (step === 'walk-bridge-home') grid.setBarricades(bridge.barriers);
  else grid.setBarricades([]);
  for (const sprint of [false, true]) {
    const fighter = start(points[0]);
    const pace = sprint ? FIGHTER_RULES.sprintMetersPerSecond : FIGHTER_RULES.walkMetersPerSecond;
    const stride = pace * FIGHTER_STEP_SECONDS;
    for (const [i, dest] of points.slice(1).entries()) {
      const steps = Math.round(Math.hypot(dest.x - fighter.x, dest.z - fighter.z) / stride);
      fighter.yaw = Math.atan2(dest.x - fighter.x, dest.z - fighter.z);
      for (let tick = 0; tick < steps; tick++) stepFighter(course, state, fighter, {forward: true, sprint});
      assert(Math.hypot(dest.x - fighter.x, dest.z - fighter.z) <= stride,
        label + ' leg ' + (i + 1) + ' at ' + pace + ' m/s stopped at ' + fighter.x + ', ' + fighter.z);
      assert.equal(fighter.contacts, 0, label + ' cleared the frames');
    }
    if (step === 'dot-oven') assert(Math.hypot(fighter.x - oven.position.x, fighter.z - oven.position.z) < oven.radius);
    if (step === 'walk-hearth') assert(Math.hypot(fighter.x - town.hearth.position.x, fighter.z - town.hearth.position.z) < 3);
    if (step === 'light-gate') assert(Math.hypot(fighter.x - lamp.position.x, fighter.z - lamp.position.z) < lamp.radius);
  }
}
console.log('Night 1 drawing, walk grid, recovery and real fighter passages passed.');
