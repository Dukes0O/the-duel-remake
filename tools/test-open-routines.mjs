import assert from 'node:assert/strict';
import {applyEffects} from '../src/world/open/open-effects.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {createRoutineRouteStep, followRoutine, routinePose} from '../src/world/open/routine-rule.js';
import {LAND} from '../src/world/scablands-names.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createJobSolidGrid, SOLID_GRID} from '../src/world/scablands-solids.js';
import {advanceStoryPeople, createStoryPeople, STORY_FIGURES} from '../src/world/jobs/story-people.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {buildingWalls} from '../src/world/open/building-rule.js';

import {Course} from '../src/course.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {wallTownSchedule} from '../src/world/open/wall-town-people-rule.js';
import {brandAshAim, brandSites} from '../src/world/jobs/brand-sites.js';
import {DUSK_START, DARK_START} from '../src/world/open/day-rule.js';

const sample = sampleWorld('first-night');
const world = applyEffects(sample, {id: 'test/invite', effects: [{type: 'mark', id: 'walkers-inside'}]}).world;
const {seed} = world;
const at = (x, z) => ['tin-town', x, z];
const track = {kind: 'track', pace: 1, stops: [
  {at: at(28, 10), seconds: 1, task: 'stand'}, {at: at(31, 10), seconds: 2, task: 'sit'},
]};
assert.deepEqual(routinePose(track, 2.5, seed), routinePose(track, 11.5, seed));
assert.equal(routinePose(track, 5, seed).task, 'sit');
const turn = {...track, loop: false, stops: [...track.stops, {at: at(34, 10), seconds: 1, task: 'stand'}]};
assert.equal(routinePose(turn, 13, seed).task, 'sit', 'a non-looping track visits its middle stop on the way back');

const wander = {kind: 'wander', around: at(29, 8), radius: 2, pause: [4, 9]};
const centre = LAND.at(...wander.around);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let time = 0; time <= 600; time += .5) {
  const pose = routinePose(wander, time, seed);
  assert.deepEqual(pose, routinePose(wander, time, seed));
  assert(distance(pose, centre) <= wander.radius + 1e-7);
}
assert.notDeepEqual(routinePose(wander, 5, seed), routinePose(wander, 5, seed + 1));

const dt = .25, grid = createJobSolidGrid();
grid.setTownGate(NIGHT_2_SITES.gate, 1);
grid.openBuildingShells(BUILDINGS, BUILDINGS.flatMap(buildingWalls));
const tick = (state, seconds, partOfDay) => peoplePart.step(state,
  {world, seed, seconds, view: {openRoam: true, partOfDay, peopleGrid: grid, carPosition: NIGHT_2_SITES.car}}, dt).state;
let state = peoplePart.begin(), movedAfterPhase = false;
for (let time = 0; time <= 800; time += dt) {
  const phase = time <= 600 ? 'day' : time < 700 ? 'dusk' : 'dark';
  const next = tick(state, time, phase);
  assert.equal(next.cast.length, 16);
  for (const [i, person] of next.cast.entries()) {
    const old = state.cast[i]?.position, point = person.position;
    const clear = stepMover(point, point, {radius: person.radius, grid, height: point.y, moverId: person.id});
    assert(distance(point, clear) <= 1e-7, person.id + ' stands outside solids at ' + time);
    if (time === 600) assert(person.distance >= 30, person.id + ' walks at least 30 m in ten minutes of day');
    if (!old) continue;
    const travelled = distance(point, old);
    assert(travelled <= STORY_FIGURES[person.figure].pace * 1.15 * dt + 1e-7, 'the phase cannot teleport a person');
    if (travelled > 1e-7) {
      assert((point.y - old.y) / travelled <= FOOT_GRADE + 1e-7, 'no uphill step exceeds the foot grade');
      if (time >= 700 && time <= 705) movedAfterPhase = true;
    }
  }
  grid.setStoryPeople(next.cast);
  state = next;
}
assert(movedAfterPhase, 'the dark routine is reached on foot');
for (const id of ['auntie-solder', 'cinder']) assert.equal(state.cast.find(person => person.id === id).task, 'sleep');

const cinder = state.cast.find(person => person.id === 'cinder');
const car = {...cinder.position, z: cinder.position.z - 1};
const moved = followRoutine(cinder, cinder.position, dt, {pace: 1.4, radius: cinder.radius, car, grid});
assert(distance(moved.position, car) > distance(cinder.position, car), 'a walker steps away from a nearby car');

const p = LAND.at('tin-town', 29, 10);
const route = [{...p}, {...p, x: p.x + 1}, {...p, x: p.x + 1}];
const makeCast = loop => createStoryPeople([{id: 'cinder', position: {...p, y: 0}, action: 'walk', pace: 1, path: route, loop}]);
const looping = makeCast(true), oneWay = makeCast(false);
advanceStoryPeople(looping, 3.5, () => 0);
advanceStoryPeople(oneWay, 3.5, () => 0);
assert.equal(looping[0].action, 'walk');
assert.equal(looping[0].distance, 3.5);
assert.equal(oneWay[0].distance, 1);
assert.equal(oneWay[0].action, 'stand');
// The live Ratchet view selects twelve nearby people. Exercise the entire schedule
// together so a blocked post outside that view also appears in the report.
function checkTownPaths() {
  const sites = brandSites();
  const ash = {...sites.hearthFront.position};
  brandAshAim(ash, sites.lamps[2].position, sites.ashEntries, SOLID_GRID);
  assert.deepEqual(ash.brandAlley.route.map(({x, z}) => [x, z]), [
    [6034.28076275917, 5.002585902207599],
    [6046.28076275917, -6.997414097792401],
    [6050.95, -13.5],
  ], "Ash's route from the hearth to the mast matches the pre-fix route");

  const course = new Course(SCABLANDS_VENUE, 0);
  const release = installSiteGround(0, undefined, {underTheWall: true});
  const town = release.wallTown, {origin} = town;
  const ratchet = createJobSolidGrid(course.solidGrid);
  ratchet.siteClearings = [town.clearing, {x: origin.x, z: origin.z, radius: 95}];
  ratchet.replacedSiteSolids = town.replacedSolids;
  ratchet.setOpenSolids('ratchet', [...town.solids, ...town.nestSolids]);

  const step = .05;
  for (const [from, to, clock] of [['dark', 'dawn', 0], ['dawn', 'day', 120],
    ['day', 'dusk', DUSK_START], ['dusk', 'dark', DARK_START]]) {
    const schedule = (partOfDay, elapsed) => wallTownSchedule(town, {partOfDay, seed,
      seconds: clock + elapsed, clockSec: clock + elapsed, darkSeconds: partOfDay === 'dark' ? Math.max(0, elapsed) : 0});
    let cast = schedule(from, -step).map(row => {
      const {height, width} = STORY_FIGURES[row.figure];
      const radius = .4 * width * height / 1.7;
      const position = stepMover(row.target, row.target, {radius, grade: FOOT_GRADE, grid: ratchet, height: row.target.y});
      return {id: row.id, position, radius, height, distance: 0, yaw: row.target.yaw, task: row.target.task};
    });
    let tin = tick(peoplePart.begin(), clock - step, from);
    const max = {ratchet: [0, 0], tin: [0, 0]};
    const reached = new Set();
    for (let i = 0; i < 120 / step; i++) {
      const elapsed = i * step;
      const routeStep = createRoutineRouteStep(clock + elapsed);
      ratchet.setStoryPeople(cast.map(p => ({...p, action: p.task})));
      cast = schedule(to, elapsed).map((row, n) => {
        const person = cast[n], target = row.target;
        const moved = row.awake ? followRoutine(person, target, step, {pace: row.pace, radius: person.radius,
          grid: ratchet, routeGrid: ratchet, routeExact: true, routeStep,
          returnBounds: [{x: origin.x - 55, z: origin.z - 78}, {x: origin.x + 178, z: origin.z + 78}, target]})
          : {...person, position: target, task: 'sleep'};
        if (distance(moved.position, target) <= .4) reached.add(row.id);
        return moved;
      });
      grid.setStoryPeople(tin.cast.map(p => ({...p, action: p.task})));
      const result = peoplePart.step(tin, {world, seed, seconds: clock + elapsed,
        view: {openRoam: true, partOfDay: to, peopleGrid: grid, carPosition: NIGHT_2_SITES.car}}, step);
      tin = result.state;
      for (const [town, counts] of Object.entries({ratchet: routeStep, tin: result.routeStep})) {
        const label = town + ' ' + from + ' -> ' + to + ' at ' + elapsed + 's';
        assert(counts.searches <= 2, label + ' starts at most two searches');
        assert(counts.lookups <= 14400, label + ' uses at most 2400 samples per search and three lookups per sample');
        max[town][0] = Math.max(max[town][0], counts.searches);
        max[town][1] = Math.max(max[town][1], counts.lookups);
      }
    }
    console.log(from + ' -> ' + to, JSON.stringify(max));
    const local = p => [Math.round((p.x - origin.x) * 10) / 10, Math.round((p.z - origin.z) * 10) / 10];
    const missed = schedule(to, 120 - step).flatMap((row, n) => reached.has(row.id) ? [] :
      [[row.id, row.place, local(row.target), local(cast[n].position)]]);
    console.log('Ratchet missed:', JSON.stringify(missed));
  }
  release();
}

checkTownPaths();
console.log('test-open-routines: ok');
