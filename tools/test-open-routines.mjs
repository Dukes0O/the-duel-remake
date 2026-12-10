import assert from 'node:assert/strict';
import {applyEffects} from '../src/world/open/open-effects.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {createRoutineRouteStep, followRoutine, routinePose, ROUTINE_ROUTE_RULE} from '../src/world/open/routine-rule.js';
import {LAND} from '../src/world/scablands-names.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createJobSolidGrid, pushOutOfSolids, SOLID_GRID} from '../src/world/scablands-solids.js';
import {advanceStoryPeople, createStoryPeople, STORY_FIGURES} from '../src/world/jobs/story-people.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {buildingWalls} from '../src/world/open/building-rule.js';

import {Course} from '../src/course.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {townDoorHeld, wallTownSchedule, wallTownWayTo} from '../src/world/open/wall-town-people-rule.js';
import {installRatchetWalking} from '../src/world/ratchet-walking.js';
import {newTownRecord} from '../src/world/open/wall-town-notice-rule.js';
import {alleyRouteSearch, brandAshAim, brandSites} from '../src/world/jobs/brand-sites.js';
import {PEOPLE} from '../src/world/open/content/people.js';
import {TOWN_BACKGROUND, WALKER_COMPANIONS} from '../src/world/open/content/people-town.js';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';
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
// A temporary blocker holds the route for the retry window. Clearing it
// lets the same route resume without spending the cast's lookup budget.
{
  const position = {...centre, y: 0};
  const goal = {...position, x: position.x + 10, task: 'stand'};
  const waypoint = {...position, z: position.z + 5};
  const blocker = {id: 'cart', kind: 'vehicle', x: position.x, z: position.z,
    halfX: 1, halfZ: 1, heading: 0};
  const route = [waypoint, goal];
  let person = {id: 'held', position, distance: 0, returnRoute: {goal, route}};
  for (const seconds of [0, .05, .1]) {
    const routeStep = createRoutineRouteStep(seconds);
    person = followRoutine(person, goal, .05, {pace: 1, radius: .4, returnBounds: [goal],
      grid: {near: () => [blocker]}, routeStep});
    assert.equal(person.returnRoute.route, route);
    assert.deepEqual(person.position, position);
    assert.equal(routeStep.searches, 0);
  }
  const routeStep = createRoutineRouteStep(.15);
  const moved = followRoutine(person, goal, .05, {pace: 1, radius: .4, returnBounds: [goal],
    grid: {near: () => []}, routeStep});
  assert(moved.position.z > position.z);
  assert.equal(moved.returnRoute.blockedSince, undefined);
  assert.equal(routeStep.lookups, 0);
}

// RATCHET-WALKS-BODY: a walker standing in a band narrower than a route cell still finds his way out. The band is an
// L of two lanes, each 1.2 m between its walls, so a 0.4 m body has a strip 0.4 m wide, centred on half a metre. The
// 2 m cell and the 1 m cell have no grid point in it; the half metre cell has. The search for a town walker halves the
// cell when it finds no route, and Ash's search, which has no limits, keeps the one cell and its pinned route.
{
  const wall = (x0, x1, z0, z1) => ({id: 'wall-' + [x0, x1, z0, z1], kind: 'wall', shape: 'box', heading: 0,
    x: (x0 + x1) / 2, z: (z0 + z1) / 2, halfX: (x1 - x0) / 2, halfZ: (z1 - z0) / 2});
  const walls = [wall(-2.5, 9.1, -.15, -.05), wall(-2.5, 7.9, 1.05, 1.15), wall(7.85, 7.95, 1.1, 10),
    wall(9.05, 9.15, -.1, 10), wall(-2.55, -2.45, -.1, 1.1)];
  const grid = {near: () => walls};
  const start = {x: 0, y: 0, z: .5}, goal = {x: 8.5, y: 0, z: 9};
  const run = options => {
    const search = alleyRouteSearch(start, goal, [], options);
    let result = search.next();
    while (!result.done) result = search.next(grid);
    return result.value.route;
  };
  assert.equal(run({radius: .4}).length, 0, 'the 2 m cell finds no way out of the band');
  const found = run({radius: .4, limits: {cells: 4000, samples: 40000}});
  assert(found.length >= 2, 'the finer cell finds the way out of the band');
  let here = start;
  for (const turn of found) {
    for (let i = 1; i <= 40; i++) {
      const x = here.x + (turn.x - here.x) * i / 40, z = here.z + (turn.z - here.z) * i / 40;
      assert(!pushOutOfSolids(x, z, .4, grid, 0).hit, 'the route through the band keeps a body clear of its walls');
    }
    here = turn;
  }
  assert(distance(here, goal) < 1e-9, 'the route ends at the goal');
}
// A turn is counted as reached half a metre short of it. If the next leg is blocked from there, he goes on to the turn he
// has just passed, as he did before the leg that followed it was planned, instead of standing at the corner.
{
  const position = {...centre, y: 0};
  const goal = {...position, x: position.x + 10, task: 'stand'};
  const waypoint = {...position, z: position.z + 5};
  const blocker = {id: 'block', kind: 'wall', shape: 'box', x: position.x, z: position.z + .9, halfX: 1, halfZ: .5, heading: 0};
  const passed = {...position, x: position.x - 3};
  const walk = extra => followRoutine({id: 'corner', position, distance: 0, returnRoute: {goal, route: [waypoint, goal], ...extra}},
    goal, .05, {pace: 1, radius: .4, returnBounds: [goal], grid: {near: () => [blocker]}, routeStep: createRoutineRouteStep(0)});
  assert(walk({}).position.x >= position.x - 1e-9, 'with no turn behind him he does not go back');
  assert(walk({passed}).position.x < position.x, 'a blocked leg takes him back toward the turn he has just passed');
}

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
  // RATCHET-WALKS-OUTLINES: the same people walk again on the game's own walking outlines (installRatchetWalking), as a
  // new player finds the town: each kept building's panels shut but for the doors its people hold open as they pass
  // (townDoorHeld), the chain shut from dusk to dawn, and Dunk's chair where the part of day stands it.
  const outlined = createJobSolidGrid(course.solidGrid);
  outlined.siteClearings = ratchet.siteClearings;
  outlined.replacedSiteSolids = town.replacedSolids;
  outlined.setOpenSolids('ratchet', [...town.solids, ...town.nestSolids]);
  const walkJob = {solidGrid: outlined, wallTown: town, open: {world: {open: {wallTown: newTownRecord(1), stages: {'rats-nest': 'den'}}},
    parts: {people: {}, sites: {}}}};
  installRatchetWalking(outlined, walkJob, false);

  const step = .05;
  const tinRows = new Map([...PEOPLE, ...TOWN_BACKGROUND, ...WALKER_COMPANIONS].map(row => [row.id, row]));
  // Recorded on 4213250c1 with this same full-cast driver and .4 m arrival test. For WALL-PEOPLE-POSTS Claude
  // raised Ratchet's counts to the people who arrive with that card's moved posts, its aims through doors and the
  // Stores gate and its corners on the gate side (on integration just before, 23, 40, 23, 39 and 22 arrived).
  // RATCHET-WALKS-LEFT raised them again to the people who arrive with Chain's steps, the stairs to the ledge, the
  // plank road, the turn clear of the back passage's rock toe, the nearer posts, the walk on in through a doorway and
  // the line through a doorway clear of both jambs (on integration just before, 34, 40, 36, 39 and 32 arrived). Sump
  // coming down from the ledge and the lamp guard coming off his round are still walking at dawn.
  // The third count, Ratchet on its walking outlines, was recorded by RATCHET-WALKS-OUTLINES with the people who
  // arrive there through the gate's wider gap, along the clear lane through the Nest's clutter, through the kept doors
  // held open for them, past the back guard and the relief guard on their moved posts and to Sump's moved porch post
  // (RATCHET-WALKS-LEFT measured 29, 40, 31, 40 and 31 there before this card). RATCHET-WALKS-OUTLINES left 33, 40, 38,
  // 40 and 35 there. RATCHET-WALKS-BODY raised it to 38, 40, 39, 40 and 39 with the people who arrive now that
  //  - a route is searched again on a cell half the size, and again on a quarter of it, when the search finds none, so
  //    Spanner and Tappet in the Flat Tyre's first row of seats (a band 1.8 m between the counter and the benches, with no
  //    2 m grid point in it) and the stallholders by their stalls find the way out;
  //  - a route is planned for the body that steps it, a body wider than 0.4 m planning wider (the buggy-line worker at the
  //    tyre shop's corner);
  //  - a step that a corner pushes out too far to take slides along one axis, and a man whose next leg is blocked from where
  //    he stands goes on to the turn he has just passed, or to the place his search began, and takes the leg again from
  //    there (the people who stood at a bench's end and a wall's corner).
  // The Tin Town count rose from 15 to 16 on day to dusk with the sliding step. The box-solid Ratchet count is where it was.
  // Still short at 120 s: Sump, whose way to his shack is 221 m and which 1.6 m/s covers in 138 s, and the lamp guard on his
  // way from the buggy line, whose first search spends its samples and is tried again five seconds later. At dusk, one
  // worker in the Flat Tyre cannot get past Bonnet Bill at his post. They are named on RATCHET-WALKS-BODY.
  for (const [from, to, clock, baseline] of [
    ['dark', 'dawn', 0, [38, 16, 38]],
    ['dawn', 'day', 120, [40, 16, 40]],
    ['day', 'dusk', DUSK_START, [40, 16, 39]],
    ['dusk', 'dark', DARK_START, [40, 16, 40]],
    ['dusk', 'day', 120, [39, 16, 39]],
  ]) {
    const fromClock = from === 'dusk' && to === 'day' ? DUSK_START : clock;
    const schedule = (partOfDay, elapsed) => wallTownSchedule(town, {partOfDay, seed,
      seconds: (elapsed < 0 ? fromClock : clock) + elapsed, clockSec: (elapsed < 0 ? fromClock : clock) + elapsed, darkSeconds: partOfDay === 'dark' ? Math.max(0, elapsed) : 0});
    const startCast = grid => schedule(from, -step).map(row => {
      const {height, width} = STORY_FIGURES[row.figure];
      const radius = .4 * width * height / 1.7;
      const position = stepMover(row.target, row.target, {radius, grade: FOOT_GRADE, grid, height: row.target.y});
      return {id: row.id, position, radius, height, distance: 0, yaw: row.target.yaw, task: row.target.task};
    });
    // The game's own aim, through a room's door; arrival is still measured at the post.
    const walkCast = (cast, elapsed, grid, routeGrid, routeStep, reached, doorsHeld) => {
      grid.setStoryPeople(cast.map(p => ({...p, action: p.task})));
      return schedule(to, elapsed).map((row, n) => {
        const person = cast[n], target = row.target;
        const aim = wallTownWayTo(town, person.position, target);
        const door = doorsHeld && row.awake && aim !== target ? townDoorHeld(town, person.position, aim) : null;
        if (door && !doorsHeld.includes(door)) doorsHeld.push(door);
        const moved = row.awake ? followRoutine(person, aim, step, {pace: row.pace, radius: person.radius,
          grid, routeGrid, routeExact: true, routeStep,
          returnBounds: [{x: origin.x - 55, z: origin.z - 78}, {x: origin.x + 178, z: origin.z + 78}, aim]})
          : {...person, position: target, task: 'sleep'};
        if (distance(moved.position, target) <= .4) reached.add(row.id);
        return moved;
      });
    };
    const partOfDay = part => {
      walkJob.open.parts.sites.partOfDay = part;
      walkJob.open.parts.people = {townVisit: {chainClosed: !['day', 'dawn'].includes(part)}};
    };
    partOfDay(from);
    let cast = startCast(ratchet), walkers = startCast(outlined);
    partOfDay(to);
    let tin = tick(peoplePart.begin(), fromClock - step, from);
    const towns = ['ratchet', 'tin', 'outlines'];
    const max = Object.fromEntries(towns.map(town => [town, [0, 0]]));
    const reached = new Set(), tinReached = new Set(), walkersReached = new Set();
    const previousStarts = Object.fromEntries(towns.map(town => [town, new Map()]));
    const totalStarts = Object.fromEntries(towns.map(town => [town, 0]));
    for (let i = 0; i < 120 / step; i++) {
      const elapsed = i * step;
      const routeStep = createRoutineRouteStep(clock + elapsed), walkersStep = createRoutineRouteStep(clock + elapsed);
      cast = walkCast(cast, elapsed, ratchet, ratchet, routeStep, reached);
      const doorsHeld = [];
      walkers = walkCast(walkers, elapsed, outlined, outlined.movers.walking, walkersStep, walkersReached, doorsHeld);
      walkJob.open.parts.people.doorsHeld = doorsHeld;
      grid.setStoryPeople(tin.cast.map(p => ({...p, action: p.task})));
      const result = peoplePart.step(tin, {world, seed, seconds: clock + elapsed,
        view: {openRoam: true, partOfDay: to, peopleGrid: grid, carPosition: NIGHT_2_SITES.car}}, step);
      tin = result.state;
      for (const person of tin.cast) {
        const row = tinRows.get(person.id);
        if (row && distance(person.position, routinePose({id: row.id, pace: STORY_FIGURES[row.figure].pace,
          ...row.routine}, clock + elapsed, seed, to)) <= .4) tinReached.add(person.id);
      }
      for (const [town, counts] of Object.entries({ratchet: routeStep, tin: result.routeStep, outlines: walkersStep})) {
        const label = town + ' ' + from + ' -> ' + to + ' at ' + elapsed + 's';
        assert(counts.searches <= ROUTINE_ROUTE_RULE.searchesPerStep, label + ' exceeds the search start budget');
        assert(counts.lookups <= ROUTINE_ROUTE_RULE.lookupsPerStep, label + ' exceeds the solid lookup budget');
        for (const {id, goal} of counts.started) {
          const previous = previousStarts[town].get(id);
          assert(!previous || distance(goal, previous) > BRAND_RULE.alleyRepathMetres,
            label + ' starts another search for ' + id + ' toward the same goal');
        }
        previousStarts[town] = new Map(counts.started.map(({id, goal}) => [id, goal]));
        totalStarts[town] += counts.searches;
        max[town][0] = Math.max(max[town][0], counts.searches);
        max[town][1] = Math.max(max[town][1], counts.lookups);
      }
    }
    const arrivals = [reached.size, tinReached.size, walkersReached.size];
    console.log(from + ' -> ' + to, JSON.stringify({max, totalStarts, arrivals}));
    const local = p => [Math.round((p.x - origin.x) * 10) / 10, Math.round((p.z - origin.z) * 10) / 10];
    const missed = (people, arrived) => JSON.stringify(schedule(to, 120 - step).flatMap((row, n) => arrived.has(row.id) ? [] :
      [[row.id, row.place, local(row.target), local(people[n].position)]]));
    console.log('Ratchet missed:', missed(cast, reached));
    console.log('Ratchet missed on its walking outlines:', missed(walkers, walkersReached));
    arrivals.forEach((count, i) => assert(count >= baseline[i],
      `${from} -> ${to}: ${['Ratchet', 'Tin Town', 'Ratchet on its walking outlines'][i]} arrivals ${count} < ${baseline[i]}`));
  }
  release();
}

checkTownPaths();
console.log('test-open-routines: ok');
