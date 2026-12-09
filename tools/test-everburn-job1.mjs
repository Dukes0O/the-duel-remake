import {controlKey} from '../src/control-text.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS} from '../src/world/jobs/everburn.js';
import {gasRunPaths} from '../src/world/jobs/gas-run.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {stepCarry} from '../src/world/jobs/steps/carry.js';
import {worldJobMapData} from '../src/route-map.js';
import {worldHudModel, worldMapFrame, worldMapWays, waysMarkup, brazierArrow, learnWayCrossings, checkWayCrossings, learnDrivenWays, learnHotDeliveryDangers, moveMapCaption} from '../src/world/world-hud.js';
import {createHudScreen, presentJumpHeight} from '../src/screen-hud.js';
import {createCombatHud} from '../src/combat-hud.js';
import {arenaPauseScreen} from '../src/screen-arena.js';
import {WEAPON_IDS} from '../src/weapon-upgrades.js';
import {brazierSpotsFor, createBraziers} from '../src/world/ember-pot.js';
import {LAND, createLand, movedTable} from '../src/world/scablands-names.js';
import {ROAD_NET, roadPointFrom} from '../src/world/scablands-road.js';
import {createKnowledge, jobFacts, learn, drawSmallMap, drawBigMap, drawGlassRing, getLandPicture, smallView, wholeView, toScreen} from '../src/world/scablands-map.js';
import {sees, HOT_DELIVERY_WAYS, WATCH, routeFor, nearestOnLine, sliceLine, sampleLine, pathLength} from '../src/world/scablands-ways.js';
import {scablandsSurfaceHeightAt, scablandsActorHeightAt, scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {pushOutOfSolids, createJobSolidGrid, createSolidGrid, SCABLANDS_SOLIDS} from '../src/world/scablands-solids.js';
import {FORGE, forgePlan, createForge} from '../src/world/forge-look.js';
import {riverDepthAt, scablandsDriveAt, stepsWayFor, GROUND_AREAS, RIVER_LAND} from '../src/world/scablands-regions.js';
import {createWorldJob, initializeWorldJob, stepWorldJob, worldJobHitTargets, roadRiderSight} from '../src/arena/modes/world-job.js';
import {startFlamethrower, stepFlamethrowers, flameHitsSegment} from '../src/arsenal/flamethrower.js';
import {Course} from '../src/course.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {createScablandsScene} from '../src/world/scablands-scene.js';
import {animateScene, syncScene} from '../src/scene-systems.js';
import {yardPlan} from '../src/world/scablands-yard-look.js';
import {FURNACE_SKYLINE, FURNACE_PATIENCE_SECONDS, FURNACE_GLASS, furnaceSighting, stepSkylineSight,
  furnaceGlassRound, hotDeliveryGlass, glassOnRound, stepGlassSeen, glassWarningDue, stepGlassPursuit, glassPursuitReady, beginGlassPursuit} from '../src/world/jobs/furnace-sightings.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {BRIDGE_ASH, bridgeAshFall, stepBridgeAsh, EMBER_RULE} from '../src/world/jobs/ember-rule.js';
import {SALT_RIDERS, saltIntercept, saltRiderSpeed, saltRidersTurnHome,
  BED_MIST, bedMistFor, bedColdFactor, inBedMist, bedMistCorners} from '../src/world/jobs/ember-rule.js';
import {Duel} from '../src/game.js';
import {arenaFloorSpeed} from '../src/arena/venues.js';
import {CARS} from '../src/config.js';
import {scablandsLanded} from '../src/sim-scablands.js';
import {GROUND} from '../src/world/scablands-ground-rules.js';
import {sightStretches, coverStretches, separatedCover, platesCoverLine, bedStepsRoute, driveToCinder, driveThroughYardGate, driveAlongRoad, drivePlatesShelter, drivePlatesRoughGround, driveMeasuredStretches, driveToBrazier, driveToForge} from './everburn-job1-drive.mjs';
import {placeActor} from '../src/arena/arena-event.js';
import {updateArenaMarkers} from '../src/arena/arena-tell-view.js';
import {wrapHeading} from '../src/offroad-physics.js';
import '../src/story/ember-lines.js';
import {mapFailures, pictureFailures, drawFocusedPicture} from './scenarios/everburn-job1.mjs';
import {createProfile} from '../src/progression.js';
import {markEmberRead, markEmberJob, EMBER_JOBS} from '../src/story/ember-save.js';
import {emberStoryProps} from '../src/story/ember-road.js';
import {emberWallMarkup, emberNextUp} from '../src/story/ember-ui.js';
import {arenaResultsScreen} from '../src/screen-arena.js';

// Bridge ash follows the carry clock and charges once per fall, on the bed only.
{
  const plan = EVERBURN_JOBS[0].steps[0].bridgeAsh;
  assert.equal(plan.gaps.length, 3);
  assert.ok(SOUND_BANK['world.bridge.ash'].layers.length);
  const away = {x:plan.x - plan.exitX * 301, z:plan.z - plan.exitZ * 301};
  const facts = {car:away, loaded:true, inBed:true};
  assert.equal(stepBridgeAsh({}, plan, facts, 1).state.started, undefined);
  assert.equal(stepBridgeAsh({}, plan, {...facts, car:plan, inBed:false}, 1).state.started, undefined);
  assert.equal(stepBridgeAsh({}, plan, {...facts, car:plan, loaded:false}, 1).state.started, undefined);
  const car = plan.gaps[0];
  const first = stepBridgeAsh({}, plan, {...facts, car}, .1);
  assert.equal(first.loss, 20);
  assert.equal(first.events[0].text, "Rook: They're on the bridge with ash. Watch the gaps and go through the one that has just emptied.");
  assert.equal(first.events.filter(event => event.type === 'bridgeAshFall').length, 1);
  assert.equal(stepBridgeAsh(first.state, plan, {...facts, car}, .1).loss, 0);
  assert.equal(stepBridgeAsh(first.state, plan, {...facts, car, inBed:false}, .1).loss, 0);
  for (let fall = 0; fall < 7; fall++) {
    const state = {started:true, elapsed:fall * BRIDGE_ASH.fallSeconds};
    assert.equal(bridgeAshFall(state, plan).fall, fall);
    const under = plan.gaps[fall % 3];
    const hit = stepBridgeAsh(state, plan, {...facts, car:under}, .01);
    assert.equal(hit.loss, 20);
    assert.equal(stepBridgeAsh(hit.state, plan, {...facts, car:under}, .01).loss, 0);
    const other = plan.gaps[(fall + 1) % 3];
    assert.equal(stepBridgeAsh(state, plan, {...facts, car:other}, .01).loss, 0);
  }
  const boundary = stepBridgeAsh({started:true, elapsed:1.9}, plan, {...facts, car:plan.gaps[1]}, .1);
  assert.equal(boundary.events.filter(event => event.type === 'bridgeAshFall').length, 1);
  const beyond = {x:plan.x + plan.exitX * 100.01, z:plan.z + plan.exitZ * 100.01};
  const done = stepBridgeAsh(first.state, plan, {...facts, car:beyond}, .1);
  assert.equal(done.state.done, true);
  assert.equal(bridgeAshFall(done.state, plan), null);
  assert.equal(stepBridgeAsh(done.state, plan, {...facts, car}, 1).loss, 0);
  const step = {ember:{...EMBER_RULE, coldPerSecond:0}, bridgeAsh:plan,
    destination:{x:1e6, z:1e6}};
  const view = {player:{position:plan.gaps[1]}, carPosition:plan.gaps[0],
    groundRegion:'road', carGroundRegion:'river-bed', onFoot:true};
  const loaded = {loaded:true, ember:100};
  const hit = stepCarry(step, loaded, view, .1);
  assert.equal(hit.state.ember, 80, 'ash takes twenty from the loaded car while its driver is elsewhere');
  assert.equal(stepCarry(step, hit.state, view, .1).state.ember, 80, 'the same fall costs only once');
  assert.equal(stepCarry(step, loaded, {...view, carGroundRegion:'road'}, .1).state.ember, 100,
    'the bed warning cannot start from the car on the deck');
  const empty = stepCarry(step, {...hit.state, ember:0, out:true}, view, 1);
  assert.ok(empty.state.bridgeAsh.elapsed > hit.state.bridgeAsh.elapsed, 'an out pot does not stop the ash clock');
}

// Cold is a place the player can steer around. The land seed fixes the patches.
{
  const patches = EVERBURN_JOBS[0].steps[0].bedMist;
  assert.deepEqual(patches, bedMistFor(RIVER_LAND));
  assert.notDeepEqual(patches, bedMistFor(RIVER_LAND, BED_MIST.seed + 1));
  const span = Math.abs(RIVER_LAND.crossings.find(c => c.id === 'the-wash').along -
    RIVER_LAND.crossings.find(c => c.id === 'the-steps').along);
  const covered = patches.reduce((sum, patch) => sum + patch.length, 0) / span;
  assert.ok(covered >= .25 && covered <= 1 / 3, 'a quarter to a third of the bed has mist');
  for (const patch of patches) {
    assert.ok(patch.length >= 30 && patch.length <= 50);
    assert.equal(scablandsDriveAt(patch.x, patch.z).id, 'river-bed');
    assert.equal(bedColdFactor(patch, patches), 5);
    assert.ok(inBedMist(patch, patch));
    assert.equal(bedMistCorners(patch).length, 4);
    // A five-metre lane on the opposite side remains dry and free of solids.
    for (let along = -patch.length / 2; along <= patch.length / 2; along += 1)
      for (const across of [-2.5, 0, 2.5]) {
        const offset = -patch.offset + across;
        const centre = {x:patch.x - patch.tz * patch.offset, z:patch.z + patch.tx * patch.offset};
        const point = {x:centre.x + patch.tx * along + patch.tz * offset,
          z:centre.z + patch.tz * along - patch.tx * offset};
        assert.equal(bedColdFactor(point, patches), 1, `${patch.id} leaves a dry lane`);
        assert.equal(scablandsDriveAt(point.x, point.z).id, 'river-bed');
        const pushed = pushOutOfSolids(point.x, point.z, .01, undefined,
          scablandsSurfaceHeightAt(point.x, point.z));
        assert.equal(pushed.hit, null, `${patch.id} leaves a solid-free lane`);
      }
    const step = EVERBURN_JOBS[0].steps[0];
    const carry = (point, region = 'river-bed') => stepCarry(step, {loaded:true, ember:100},
      {player:{position:point}, groundRegion:region}, 1).state.ember;
    assert.ok(Math.abs((100 - carry(patch)) / step.ember.coldPerSecond - 5) < 1e-9);
    assert.ok(Math.abs((100 - carry(patch, 'road')) / step.ember.coldPerSecond - 1) < 1e-9,
      'a deck above mist does not cool like the bed');
  }
}

// Cold follows the loaded car when its driver steps out or crosses a region boundary.
{
  const step = EVERBURN_JOBS[0].steps[0], mist = step.bedMist[0];
  const dry = {x:LAND.yard.x, z:LAND.yard.z};
  const loss = (carPosition, carGroundRegion, driver, groundRegion) => 100 - stepCarry(step,
    {loaded:true, ember:100}, {carPosition, carGroundRegion, player:{position:driver},
      groundRegion, onFoot:true, speedKmh:0}, 1).state.ember;
  assert.ok(Math.abs(loss(mist, 'river-bed', dry, 'road') - step.ember.coldPerSecond * 5) < 1e-9,
    'a car in mist stays cold while its driver stands outside');
  assert.ok(Math.abs(loss(dry, 'road', mist, 'river-bed') - step.ember.coldPerSecond) < 1e-9,
    'a driver in mist cannot chill a car on the road');
  assert.ok(Math.abs(loss(dry, 'salt-pan', mist, 'river-bed') - step.ember.coldPerSecond * 1.5) < 1e-9,
    'the pan factor follows the car region');
  assert.ok(Math.abs(loss(dry, 'road', dry, 'salt-pan') - step.ember.coldPerSecond) < 1e-9,
    'a driver on the pan cannot chill a car on the road');
}

// Salt riders lead a moving car, rather than steering to where it was.
{
  const rider = {x:0, z:0};
  const cases = [
    {car:{x:100, z:0}, velocity:{x:0, z:10}, speed:20},
    {car:{x:100, z:0}, velocity:{x:-10, z:0}, speed:10},
    {car:{x:100, z:0}, velocity:{x:-20, z:0}, speed:10},
    {car:{x:100, z:0}, velocity:{x:0, z:0}, speed:10},
    {car:{x:100, z:0}, velocity:{x:9.999999999, z:0}, speed:10},
  ];
  for (const {car, velocity, speed} of cases) {
    const aim = saltIntercept(rider, car, velocity, speed);
    assert.ok(aim.seconds >= 0 && aim.seconds !== null);
    assert.ok(Math.abs(Math.hypot(aim.x, aim.z) - speed * aim.seconds) <
      Math.max(1, speed * aim.seconds) * 1e-12, 'both arrive at the same point at the same time');
    const shift = {x:731, z:-948};
    const moved = saltIntercept(shift, {x:car.x + shift.x, z:car.z + shift.z}, velocity, speed);
    assert.equal(moved.seconds, aim.seconds, 'the rule follows the land, without a fixed origin');
    assert.ok(Math.abs(moved.x - shift.x - aim.x) < 1e-9);
    assert.ok(Math.abs(moved.z - shift.z - aim.z) < 1e-9);
  }
  assert.equal(saltIntercept(rider, {x:100, z:0}, {x:-20, z:0}, 10).seconds,
    100 / 30, 'choose the first of two future meetings');
  for (const velocity of [{x:10, z:0}, {x:20, z:0}, {x:0, z:20}]) {
    assert.deepEqual(saltIntercept(rider, {x:100, z:0}, velocity, 10),
      {x:100, z:0, seconds:null}, 'without a future meeting chase the current place');
  }
  assert.deepEqual(saltIntercept(rider, {x:100, z:0}, {x:0, z:0}, 0),
    {x:100, z:0, seconds:null});
  assert.equal(saltIntercept(rider, rider, {x:20, z:0}, 10).seconds, 0);
  for (const top of [40, 80, 120]) {
    assert.equal(saltRiderSpeed(top, 'medium'), top / 3.6);
    assert.equal(saltRiderSpeed(top, 'hard'), top / 3.6);
    assert.equal(saltRiderSpeed(top, 'easy'), (top - 5) / 3.6);
  }
  assert.equal(saltRiderSpeed(3, 'easy'), 0);
  const chase = {car:{x:1000, z:0}, rider:{x:1200, z:0}, ridge:rider,
    onPan:true, chaseSeconds:119.9};
  assert.equal(saltRidersTurnHome(chase), false);
  assert.equal(saltRidersTurnHome({...chase, onPan:false}), true);
  assert.equal(saltRidersTurnHome({...chase, chaseSeconds:SALT_RIDERS.chaseSeconds}), true);
  assert.equal(saltRidersTurnHome({...chase, car:{x:650, z:0}}), true);
  assert.equal(saltRidersTurnHome({...chase, rider:{x:0, z:650}}), true);
  assert.equal(saltRidersTurnHome({...chase, car:{x:650.01, z:0}}), false);
}

// The two salt lines are rule probes at fixed speed, with no steering driver.
{
  const step = EVERBURN_JOBS[0].steps[0], post = step.saltPost.position;
  const route = routeFor(HOT_DELIVERY_WAYS[2].legs, {start:LAND.yard, destination:LAND.at('tin-town')});
  const at = along => sliceLine(route, along, along + .01)[0];
  const mid = at(3000), ahead = at(3001), length = Math.hypot(ahead.x - mid.x, ahead.z - mid.z);
  const south = {x:-(ahead.z - mid.z) / length, z:(ahead.x - mid.x) / length};
  assert.ok(Math.abs(Math.hypot(post.x - mid.x, post.z - mid.z) - 400) < 1e-8);
  assert.equal(scablandsDriveAt(post.x, post.z).id, 'salt-pan');
  assert.equal(pushOutOfSolids(post.x, post.z, 5).hit, null);
  assert.ok(SOUND_BANK['world.salt.horn'].layers.length);
  for (const difficulty of ['medium', 'easy']) for (const wide of [false, true]) {
    const floor = arenaFloorSpeed(SCABLANDS_VENUE.scrapdome, CARS.falcone_f42.topSpeed);
    const speed = floor * (wide ? 1.25 : 1) * 1.609344 / 3.6;
    const riderSpeed = saltRiderSpeed(floor * 1.25 * 1.609344, difficulty);
    const start = at(2400);
    const line = wide ? [start, {x:start.x - south.x * 500, z:start.z - south.z * 500}, {x:mid.x - south.x * 500, z:mid.z - south.z * 500},
      ...[4000, 5000, 6000].map(along => {const p = at(along); return {x:p.x - south.x * 500, z:p.z - south.z * 500};})] : sliceLine(route, 2400, 6500);
    const riders = step.saltRiders.map(actor => ({...actor.start.position}));
    let seen = null, caught = null, lead = Infinity, finish = null;
    const dt = .025;
    for (let t = 0; t < 120 && speed * t < pathLength(line) - 1; t += dt) {
      const car = sliceLine(line, speed * t, speed * t + 1)[0];
      const next = sliceLine(line, speed * t + 1, speed * t + 2)[0];
      const span = Math.hypot(next.x - car.x, next.z - car.z);
      if (Math.hypot(car.x - step.saltRidge.x, car.z - step.saltRidge.z) <= 650) {
        finish = t; lead = Math.min(...riders.map(rider => Math.hypot(car.x - rider.x, car.z - rider.z) / riderSpeed)); break;
      }
      if (seen === null && riders.some(rider => sees(rider, car, {heightAt:scablandsSurfaceHeightAt,
          eye:SALT_RIDERS.eye, target:1.5, step:SALT_RIDERS.sightStep, range:SALT_RIDERS.sightMetres})))
        seen = {seconds:t, along:nearestOnLine(route, car.x, car.z).along};
      if (seen !== null) for (const rider of riders) {
        const aim = saltIntercept(rider, car, {x:(next.x - car.x) / span * speed, z:(next.z - car.z) / span * speed}, riderSpeed);
        const distance = Math.hypot(aim.x - rider.x, aim.z - rider.z), travel = Math.min(distance, riderSpeed * dt);
        rider.x += (aim.x - rider.x) / (distance || 1) * travel;
        rider.z += (aim.z - rider.z) / (distance || 1) * travel;
        if (caught === null && Math.hypot(car.x - rider.x, car.z - rider.z) <= 3)
          caught = {seconds:t, along:nearestOnLine(route, car.x, car.z).along};
      }
    }
    console.log('Salt rule proof:', JSON.stringify({difficulty, wide, seen, caught, finish, lead}));
    assert.ok(finish !== null, 'the line reaches the Ridge boundary');
    if (wide) assert.ok(seen === null || lead >= 4, 'the wide line has four seconds or stays unseen');
    else assert.ok(caught !== null, 'the road line is caught before the Ridge boundary');
  }
}

// The salt horn reveals both actors; each chase boundary sends both home.
for (const reason of ['ridge-car', 'ridge-rider', 'off-pan', 'time']) {
  const definition = EVERBURN_JOBS[0], step = definition.steps[0];
  const world = createWorldJob(definition), events = [], captions = [];
  let car = {...step.saltPost.position, z:step.saltPost.position.z - 50};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const state = {arena:{mode:'world-job',worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, headingError:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, car:CARS.falcone_f42, seed:19, course:{def:SCABLANDS_VENUE,
    nearest:() => ({s:0, lateral:0}), at:() => ({heading:0}), worldAt:() => car},
    emit:event => events.push(event), _storyCallout:line => captions.push(line)};
  initializeWorldJob(duel, definition);
  const map = () => worldJobMapData(duel.course, state).marks.filter(mark => mark.kind === 'rider');
  world.job.stepState = {loaded:false, ember:100};
  stepWorldJob(duel, 0);
  assert.equal(world.saltWarned, undefined);
  assert.equal(map().length, 0);
  world.job.stepState.loaded = true;
  stepWorldJob(duel, 0);
  assert.equal(world.saltWarned, true);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.salt.horn').length, 1);
  assert.ok(captions.includes("Rook: Salt riders. They won't climb the Ridge. Get to it first."));
  assert.equal(map().length, 2);
  const riders = world.actors.filter(actor => actor.id.startsWith('salt-rider-'));
  assert.ok(riders.every(actor => actor.pursuing && actor.renderCar === 'dusthawk_rally'));
  if (reason === 'ridge-car') car = {...step.saltRidge};
  if (reason === 'ridge-rider') riders[0].position = {...step.saltRidge, y:0};
  if (reason === 'off-pan') car = {...LAND.yard};
  if (reason === 'time') world.saltChaseSeconds = SALT_RIDERS.chaseSeconds;
  stepWorldJob(duel, 0);
  assert.equal(world.saltDone, true, reason);
  assert.ok(riders.every((actor, index) => !actor.pursuing && (actor.returningToPost ||
    Math.hypot(actor.position.x - step.saltRiders[index].start.position.x,
      actor.position.z - step.saltRiders[index].start.position.z) <= 1)), reason);
  stepWorldJob(duel, 0);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.salt.horn').length, 1);
  for (const [index, rider] of riders.entries()) rider.position = {...step.saltRiders[index].start.position};
  car = {...step.saltPost.position};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  stepWorldJob(duel, .1);
  const homes = riders.map(rider => ({...rider.position}));
  for (let i = 0; i < 20; i++) stepWorldJob(duel, .1);
  assert.ok(riders.every(rider => !rider.pursuing && rider.speed === 0), 'finished salt riders stay home');
  assert.deepEqual(riders.map(rider => rider.position), homes, 'a nearby car cannot restart salt pursuit');
}

// A salt rider blocked on its way home parks after one second and stays done.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const car = {...definition.steps[0].saltPost.position};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0,lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  world.saltDone = true;
  world.saltWarned = true;
  const rider = world.actors.find(actor => actor.id === 'salt-rider-1');
  const home = definition.steps[0].saltRiders[0].start.position;
  rider.position = {...home, x:home.x + 30, y:scablandsSurfaceHeightAt(home.x + 30, home.z)};
  const start = {...rider.position};
  const wall = {id:'salt-return-wall', shape:'box', x:start.x - 11.3, z:start.z, y:start.y,
    halfX:10, halfZ:10, heading:0, height:10, minY:start.y - 10, maxY:start.y + 10};
  world.solidGrid = createJobSolidGrid(createSolidGrid([wall]));
  rider.returningToPost = true;
  for (let i = 0; i < 9; i++) stepWorldJob(duel, .1);
  assert.equal(rider.returningToPost, true, 'the rider tries for a full second');
  stepWorldJob(duel, .2);
  assert.equal(rider.returningToPost, false, 'one second against a solid ends the salt return');
  assert.equal(rider.speed, 0);
  const parked = {...rider.position};
  for (let i = 0; i < 60; i++) stepWorldJob(duel, .1);
  assert.deepEqual(rider.position, parked, 'the blocked salt rider stays where it stopped');
  assert.equal(rider.pursuing, false);
}

// The job counts light exposure, not all time in the watch's view.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const captions = [], events = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:event => events.push(event),
    _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  const tick = dt => {world.sightStep = 0; stepWorldJob(duel, dt);};
  const line = "Rook: That light is the furnace's glass. Stay out of it, or get behind rock.";
  assert.equal(scablandsDriveAt(car.x, car.z).id, 'scab-plates');
  tick(2);
  assert.equal(world.skylineSight.seenSeconds, 2);
  assert.equal(captions.filter(text => text === line).length, 1);
  tick(1);
  assert.equal(captions.filter(text => text === line).length, 1, 'Rook says the warning once');
  car = {x:FURNACE_SKYLINE.x + 30, z:FURNACE_SKYLINE.z};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  tick(1);
  assert.equal(world.skylineSight.visible, true);
  assert.equal(world.skylineSight.seenSeconds, 2, 'clear sight outside the light drains SEEN');
  tick(10);
  assert.equal(world.skylineSight.seenSeconds, 0);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.furnace.horn').length, 0,
    'ten seconds in view outside the light cannot sound the horn');
}

// The ground and map read the same circle without advancing the job clock.
{
  const world = createWorldJob(EVERBURN_JOBS[0]);
  world.clockSec = 7;
  const before = JSON.stringify(world), glass = hotDeliveryGlass(world);
  assert.deepEqual(glass, glassOnRound(furnaceGlassRound(), 7));
  assert.equal(JSON.stringify(world), before, 'reading the light leaves the job unchanged');
  const view = smallView(glass), arcs = [];
  const ctx = {save(){}, restore(){}, beginPath(){}, stroke(){}, arc(...args){arcs.push(args);}};
  drawGlassRing(ctx, view, glass);
  const at = toScreen(view, glass.x, glass.z);
  assert.deepEqual(arcs[0], [at.x, at.y, glass.radius * view.scale, 0, Math.PI * 2]);
  world.job.done = true;
  assert.equal(hotDeliveryGlass(world), null);
  drawGlassRing(ctx, view, null);
  assert.equal(arcs.length, 1, 'a finished job draws no ring');
  const scene = createScablandsScene(new Course(SCABLANDS_VENUE, 19),
    {openMarks:[], loadAsset:async () => ({scene:new THREE.Group()})});
  world.job.done = false;
  const state = {arena:{mode:'world-job', worldJob:world}};
  syncScene(scene.group, state);
  const patch = scene.group.getObjectByName("The furnace's glass on the ground");
  assert.equal(patch.visible, true);
  const mist = scene.group.getObjectByName('Cold mist in the river bed');
  assert.equal(mist.visible, true);
  const ashColumn = scene.group.getObjectByName('Ash falling under the Girder Bridge');
  assert.equal(ashColumn.visible, false);
  world.job.stepState.bridgeAsh = {started:true, elapsed:2};
  syncScene(scene.group, state);
  assert.equal(ashColumn.visible, true);
  const ashPlan = world.job.steps[0].bridgeAsh, ashGap = ashPlan.gaps[1], floors = [];
  assert.equal(ashColumn.position.x, ashGap.x);
  assert.equal(ashColumn.position.z, ashGap.z);
  const floorCount = scablandsFloorsAt(ashGap.x, ashGap.z, floors);
  assert.equal(ashColumn.position.y - ashColumn.scale.y / 2, floors[floorCount - 1],
    'the ash reaches the bed below the deck');
  const heldAsh = ashColumn.position.clone();
  animateScene(scene.group, 200);
  syncScene(scene.group, state);
  assert.deepEqual(ashColumn.position, heldAsh, 'drawing cannot advance the fall');
  assert.equal(mist.children.length, world.job.steps[0].bedMist.length);
  for (const [index, sheet] of mist.children.entries()) {
    const corners = bedMistCorners(world.job.steps[0].bedMist[index]);
    const vertices = sheet.geometry.attributes.position;
    for (let i = 0; i < corners.length; i++) {
      assert.ok(Math.abs(vertices.getX(i) - corners[i].x) < .001);
      assert.ok(Math.abs(vertices.getZ(i) - corners[i].z) < .001);
      assert.ok(Math.abs(vertices.getY(i) - scene.group.userData.drawnGroundHeightAt(corners[i].x, corners[i].z) - BED_MIST.drawLift) < .001);
    }
  }
  const vertices = patch.geometry.attributes.position;
  for (let index = 0; index < vertices.count; index++) {
    const x = vertices.getX(index), z = vertices.getZ(index);
    assert.ok(Math.hypot(x - glass.x, z - glass.z) <= glass.radius + .001);
    assert.ok(Math.abs(vertices.getY(index) - scene.group.userData.drawnGroundHeightAt(x, z) - FURNACE_GLASS.drawLift) < .001,
      'the bright sheet follows the drawn ground');
  }
  const positions = vertices.array.slice();
  animateScene(scene.group, 200);
  syncScene(scene.group, state);
  assert.deepEqual(vertices.array, positions, 'animation time cannot move the job light');
  world.clockSec += 3;
  syncScene(scene.group, state);
  assert.notDeepEqual(vertices.array, positions, 'the job clock moves the sheet');
  world.job.done = true;
  syncScene(scene.group, state);
  assert.equal(patch.visible, false);
  assert.equal(mist.visible, false);
  assert.equal(ashColumn.visible, false);
  scene.dispose();
}

// The land round crosses both the direct way's exposed ground and the
// cover-to-cover line's openings. This checks geometry, without driving.
{
  const round = furnaceGlassRound(), closed = [...round, round[0]];
  for (const point of round) assert.ok(stepSkylineSight({}, point, 0).visible,
    'the light turns on ground visible from the watch');
  const moved = createLand(movedTable(LAND.table, 'tin-town', 100, 50));
  const movedRound = furnaceGlassRound(moved);
  assert.notDeepEqual(movedRound, round, 'the round follows the named land');
  assert.deepEqual(movedRound, FURNACE_GLASS.roundMarks.map(mark =>
    moved.between(mark.from, mark.to, mark.share, 0, -mark.north)));
  const route = routeFor(HOT_DELIVERY_WAYS.find(way => way.id === 'scab-plates').legs,
    {start:LAND.yard, destination:LAND.at('tin-town')});
  for (const line of [route, platesCoverLine(route, -40)]) {
    const samples = sampleLine(line, 2).filter(point => point.along <= 3600);
    const visible = point => stepSkylineSight({}, point, 0).visible;
    const exposed = samples.filter(visible);
    for (const point of exposed) assert.ok(nearestOnLine(closed, point.x, point.z).distance <= FURNACE_GLASS.glassRadius,
      `the light crosses exposed ground at ${point.along.toFixed(0)} m`);
    const gaps = sightStretches(samples, point => visible(point) ? 'open' : 'hidden')
      .filter(run => run.visibility === 'open');
    assert.ok(gaps.length > 0, 'there is exposed ground to cross');
    const widest = gaps.reduce((a, b) => b.to - b.from > a.to - a.from ? b : a);
    const crossingSeconds = (widest.to - widest.from + 2) / (FURNACE_GLASS.crossingKmh / 3.6);
    const gap = exposed.filter(point => point.along >= widest.from && point.along <= widest.to);
    // Two rounds include any dark interval that crosses the clock's wrap.
    const tick = .01;
    let dark = 0, longestDark = 0;
    for (let index = 0; index < FURNACE_GLASS.roundSeconds * 2 / tick; index++) {
      const glass = glassOnRound(round, index * tick);
      const lit = gap.some(point => Math.hypot(point.x - glass.x, point.z - glass.z) <= glass.radius);
      dark = lit ? 0 : dark + tick;
      longestDark = Math.max(longestDark, dark);
    }
    // Discount the two sample edges instead of claiming unmeasured time.
    assert.ok(longestDark - 2 * tick >= crossingSeconds + FURNACE_GLASS.crossingSpareSeconds,
      'the widest cover gap can be crossed between passes with a second to spare');
    console.log(`Glass crossing: ${(widest.to - widest.from + 2).toFixed(0)} m, ${crossingSeconds.toFixed(2)} s at 50 km/h, ${(longestDark - 2 * tick).toFixed(2)} s clear`);
  }
}

// Slice 8B's clock and detection rules need no graphics or scripted drive.
{
  const world = createWorldJob(EVERBURN_JOBS[0]);
  const model = () => worldHudModel({worldJob:world}).seen;
  assert.equal(model(), null, 'SEEN is hidden before the first light exposure');
  world.skylineSight = {seenSeconds:0};
  assert.equal(model(), null, 'an empty SEEN bar is hidden');
  world.skylineSight.seenSeconds = 0.01;
  assert.deepEqual(model(), {value:0.01, max:FURNACE_PATIENCE_SECONDS}, 'the first exposure shows SEEN');
  world.skylineSight.seenSeconds = 4;
  assert.deepEqual(model(), {value:4, max:FURNACE_PATIENCE_SECONDS});
  world.skylineSight.seenSeconds = 12;
  assert.deepEqual(model(), {value:8, max:FURNACE_PATIENCE_SECONDS}, 'the drawn bar stops at full');
  assert.equal(world.skylineSight.seenSeconds, 12, 'drawing never changes the rule count');
  world.job.done = true;
  assert.equal(model(), null, 'finishing the job hides SEEN');
  world.job.done = false;
  world.settled = true;
  assert.equal(model(), null, 'settling the job hides SEEN');
  world.settled = false;
  world.definition = EVERBURN_JOBS[2];
  assert.equal(model(), null, 'another job has no Hot Delivery SEEN bar');
}
{
  const riders = [{id:'furnace-rider-1'}, {id:'furnace-rider-2'}], state = {};
  assert.equal(glassPursuitReady(state, riders), true);
  beginGlassPursuit(state);
  assert.equal(glassPursuitReady(state, riders), false, 'the horn cannot restart an active chase');
  stepGlassPursuit(state, false, FURNACE_GLASS.lostRiderSightSeconds);
  assert.equal(glassPursuitReady(state, riders), false, 'returning is not yet home');
  state.furnaceRidersGone.push(riders[0].id);
  assert.equal(glassPursuitReady(state, riders), false, 'one rider still returning prevents another chase');
  state.actors = [{id:riders[1].id, health:0}];
  assert.equal(glassPursuitReady(state, riders), true, 'the surviving rider can come back while the wreck stays');
  state.actors = [];
  state.furnaceRidersGone.push(riders[1].id);
  assert.equal(glassPursuitReady(state, riders), true, 'both riders can be called again after going home');
  beginGlassPursuit(state);
  assert.deepEqual(state.furnaceRidersGone, []);
  assert.equal(state.furnaceRidersReturning, false);
  assert.equal(state.furnacePursuitSeconds, 0);
  assert.equal(state.furnaceLostSightSeconds, 0);
  stepGlassPursuit(state, false, 4.9);
  assert.equal(state.furnaceRidersReturning, false, 'a renewed chase gets its own full sight-loss count');
  state.ridersRetreating = true;
  assert.equal(glassPursuitReady(state, riders), false, 'the safe town cannot call out a fresh pair');
}
{
  const state = {skylineSight:{visible:true, seenSeconds:8}};
  stepGlassPursuit(state, false, 4.9);
  assert.equal(state.furnaceRidersReturning, undefined);
  stepGlassPursuit(state, true, .1);
  assert.equal(state.furnaceLostSightSeconds, 0, 'either rider seeing the car resets the count');
  stepGlassPursuit(state, false, 4.9);
  stepGlassPursuit(state, false, -.1);
  assert.equal(state.furnaceLostSightSeconds, 4.9, 'negative time does not advance the count');
  stepGlassPursuit(state, false, .1);
  assert.equal(state.furnaceRidersReturning, true, 'five seconds without either rider ends pursuit');
  assert.equal(state.skylineSight.seenSeconds, 0, 'going home resets SEEN');
  stepGlassPursuit(state, true, 1);
  assert.equal(state.furnaceRidersReturning, true, 'returning riders finish going home');
}
{
  const round = [{x:0, z:0}, {x:100, z:0}, {x:100, z:100}, {x:0, z:100}];
  assert.deepEqual(glassOnRound(round, 0), {x:0, z:0, radius:30});
  assert.deepEqual(glassOnRound(round, 5), {x:50, z:0, radius:30});
  assert.deepEqual(glassOnRound(round, 15), {x:100, z:50, radius:30});
  assert.deepEqual(glassOnRound(round, 35), {x:0, z:50, radius:30});
  assert.deepEqual(glassOnRound(round, 45), glassOnRound(round, 5));
  assert.deepEqual(glassOnRound(round, -5), glassOnRound(round, 35));
  assert.deepEqual(glassOnRound([round[0], ...round], 5), glassOnRound(round, 5),
    'a repeated point does not make the light stop');
  const unequal = [{x:0,z:0}, {x:300,z:0}, {x:300,z:100}, {x:0,z:100}];
  assert.deepEqual(glassOnRound(unequal, 10), {x:200,z:0,radius:30},
    'speed follows distance, rather than the number of points');
  assert.throws(() => glassOnRound([], 0), RangeError);
  assert.throws(() => glassOnRound([round[0], round[0]], 0), RangeError);
  const glass = glassOnRound(round, 0), sight = {};
  const facts = {car:{x:30,z:0}, glass, loaded:true, visible:true};
  stepGlassSeen(sight, facts, 4);
  assert.equal(sight.seenSeconds, 4, 'the circle includes its 30 m edge');
  assert.equal(glassWarningDue(sight, false), false);
  stepGlassSeen(sight, {...facts, visible:false}, 1);
  assert.equal(sight.seenSeconds, 3, 'rock drains the count at the same rate');
  stepGlassSeen(sight, {...facts, car:{x:30.01,z:0}}, 1);
  assert.equal(sight.seenSeconds, 2, 'leaving the patch drains the count');
  stepGlassSeen(sight, {...facts, loaded:false}, 1);
  assert.equal(sight.seenSeconds, 1, 'a car without the load drains the count');
  stepGlassSeen(sight, {...facts, glass:null}, 2);
  assert.equal(sight.seenSeconds, 0, 'the count never becomes negative');
  stepGlassSeen(sight, facts, FURNACE_PATIENCE_SECONDS);
  assert.equal(glassWarningDue(sight, false), true, 'the horn is due at eight seconds');
  assert.equal(glassWarningDue(sight, true), false, 'an active pursuit has no second horn');
  stepGlassSeen(sight, facts, 20);
  assert.equal(sight.seenSeconds, FURNACE_PATIENCE_SECONDS, 'exposure stops at eight seconds');
  stepGlassSeen(sight, {...facts, visible:false}, 1);
  assert.equal(sight.seenSeconds, FURNACE_PATIENCE_SECONDS - 1, 'one second behind rock drains a full bar');
  stepGlassSeen(sight, facts, 1);
  stepGlassSeen(sight, facts, -2);
  assert.equal(sight.seenSeconds, FURNACE_PATIENCE_SECONDS, 'negative time cannot change the count');
  assert.equal(FURNACE_GLASS.roundSeconds, 40);
}

// These proof drives represent a driver who already caught the scout.
function stopScoutForProof(duel) {
  duel.state.worldJobThingsHit = [{id:'ash-scout', actorId:'ash-scout', kind:'vehicle', flame:true}];
  stepWorldJob(duel, 0);
  assert.equal(duel.state.arena.worldJob.job.stepState.scoutStopped, true);
}

// Cinder's road ring, figure and brazier share the gate line and remain clear of its solids.
{
  const carry = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery').steps[0];
  const gate = yardPlan().gate, forward = {x:Math.sin(gate.bearing), z:Math.cos(gate.bearing)};
  const relative = point => ({along:(point.x - LAND.yard.x - gate.x) * forward.x + (point.z - LAND.yard.z - gate.z) * forward.z,
    left:-(point.x - LAND.yard.x - gate.x) * forward.z + (point.z - LAND.yard.z - gate.z) * forward.x});
  const grid = createJobSolidGrid(); grid.setYard(yardPlan().solids);
  for (const [point, along, left] of [[carry.pickup.place.position, -16, 0], [carry.pickup.figure.position, -16, 4],
    [carry.braziers[0].position, -22, 8]]) {
    const measured = relative(point);
    assert.ok(Math.abs(measured.along - along) < 1e-8 && Math.abs(measured.left - left) < 1e-8);
    assert.equal(pushOutOfSolids(point.x, point.z, 1, grid, scablandsSurfaceHeightAt(point.x, point.z)).hit, null);
  }
  const ring = carry.pickup.place.position;
  const stopAt = distance => stepCarry(carry, {}, {player:{position:{x:ring.x + distance, z:ring.z}}, speedKmh:0}, 0);
  assert.equal(stopAt(5.9).state.pickingUp, true);
  assert.equal(stopAt(6.1).state.pickingUp, undefined);
  assert.equal(stopAt(5.9).requests[0].place.radius, 6);
}

// The scout's post and speeds are tied to the East Road.
{
  const scout = EVERBURN_JOBS[0].steps[0].scout, road = ROAD_NET.road('east-road');
  const post = nearestOnLine(road.points, scout.start.position.x, scout.start.position.z);
  const roadStart = nearestOnLine(road.points, scout.roadStart.position.x, scout.roadStart.position.z);
  const yard = nearestOnLine(road.points, LAND.yard.x, LAND.yard.z);
  assert.ok(Math.abs(roadStart.along - yard.along - 900) < 0.01);
  assert.ok(Math.abs(post.distance - 8) < 0.01);
  assert.ok(Math.abs(post.along - roadStart.along) < 0.01);
  const ahead = roadPointFrom(road, roadStart.x, roadStart.z, 1);
  assert.ok(Math.sin(scout.heading) * (ahead.x - roadStart.x) + Math.cos(scout.heading) * (ahead.z - roadStart.z) > 0.99);
  assert.equal(scout.health, 100);
  assert.equal(scout.sightRadius, 250);
  assert.equal(scout.speedKmh, 70);
  assert.equal(scout.easySpeedKmh, 55);
}

// Both stops have the same ring, above the ground, from at least 40 m away.
{
  const definition = EVERBURN_JOBS[0], step = definition.steps[0];
  for (const loaded of [false, true]) {
    const world = createWorldJob(definition), stop = loaded ? step.destination : step.pickup.place;
    const at = stop.position, car = {x:at.x + 40, z:at.z, y:scablandsSurfaceHeightAt(at.x + 40, at.z)};
    const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
      speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
    const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
      at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
    initializeWorldJob(duel, definition);
    if (loaded) world.job.stepState = {loaded:true, ember:100};
    stepWorldJob(duel, 0);
    const marker = state.arena.markers.find(item => item.id === 'world-job-marker');
    assert.equal(marker.kind, 'ring');
    assert.equal(marker.radius, stop.radius);
    for (let i = 0; i < 48; i++) {
      const angle = i * Math.PI * 2 / 48;
      assert.ok(marker.y >= scablandsSurfaceHeightAt(at.x + Math.cos(angle) * stop.radius,
        at.z + Math.sin(angle) * stop.radius));
    }
  }
}

// The scout enters the job as the same kind of car as the other riders.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => LAND.yard}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  assert.equal(world.actors.some(actor => actor.id === 'ash-scout'), false);
  world.job.stepState = {loaded:true, ember:100};
  stepWorldJob(duel, 0.1);
  const scout = world.actors.find(actor => actor.id === 'ash-scout');
  assert.equal(scout.health, 100);
  assert.equal(scout.renderCar, definition.steps[0].scout.renderCar);
  assert.equal(scout.heading, definition.steps[0].scout.heading);
  assert.ok(worldJobHitTargets(duel).some(target => target.actorId === scout.id));
}

// A loaded car in the scout's sight sounds its horn once.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition), events = [], captions = [];
  const post = definition.steps[0].scout.start.position;
  let car = {...post, x:post.x + 10, y:scablandsSurfaceHeightAt(post.x + 10, post.z)};
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:event => events.push(event), _storyCallout:text => captions.push(text)};
  state.arena.mode = 'world-job';
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  const start = {...post};
  for (let i = 0; i < 10; i++) stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutWarned, true);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.ashmen.horn').length, 1);
  assert.equal(SOUND_BANK['world.ashmen.horn'].flag, 'story-everburn');
  assert.equal(captions.filter(text => text === "Rook: That's their scout. If he reaches the camp, they'll be waiting for you. Catch him.").length, 1);
  assert.equal(worldHudModel({worldJob:world, player:car}).line, 'Catch the scout before the camp.');
  assert.ok(worldJobMapData(duel.course, state).marks.some(mark => mark.kind === 'rider' && mark.position === world.actors.find(actor => actor.id === 'ash-scout').position));
  const scout = world.actors.find(actor => actor.id === 'ash-scout');
  assert.ok(Math.hypot(scout.position.x - start.x, scout.position.z - start.z) > 10,
    'the warned scout leaves its post');
  assert.ok(nearestOnLine(ROAD_NET.road('east-road').points, scout.position.x, scout.position.z).distance < 0.1,
    'the scout joins the road');
  state.worldJobThingsHit = [{id:scout.id, actorId:scout.id, kind:'vehicle', flame:true}];
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutStopped, true, 'a flame stops the scout');
  assert.equal(captions.filter(text => text === "Rook: He's done. The camp is asleep. Burn the fence before they wake.").length, 1);
  assert.notEqual(worldHudModel({worldJob:world, player:car}).line, 'Catch the scout before the camp.');
  assert.equal(scout.health, 0, 'the scout becomes a wreck');
  assert.ok(Math.abs(nearestOnLine(ROAD_NET.road('east-road').points, scout.position.x, scout.position.z).distance - 8) < 0.1,
    'the wreck leaves the road');
  const wreckPosition = {...scout.position};
  for (let i = 0; i < 10; i++) stepWorldJob(duel, 0.1);
  assert.deepEqual(scout.position, wreckPosition, 'the wreck stays beside the road');
}

// A ram from behind stops the scout and uses the cars' meeting speed for the pot.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  let car = {...LAND.yard};
  const state = {arena:{mode:'world-job',worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, headingError:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, scoutWarned:true};
  stepWorldJob(duel, 0);
  const scout = world.actors.find(actor => actor.id === 'ash-scout');
  scout.heading = 0;
  scout.speed = 70 / 3.6;
  car = {...scout.position, z:scout.position.z - 2};
  state.speedMph = 85 / 1.609344;
  state.headingError = 0;
  stepWorldJob(duel, 0);
  assert.equal(world.job.stepState.scoutStopped, true);
  assert.equal(scout.health, 0);
  stepWorldJob(duel, 0);
  assert.ok(Math.abs(world.job.stepState.jolt - 2.1) < 1e-8, 'a 15 km/h meeting costs 2.1 fire');
  const wreck = {...scout.position};
  stepWorldJob(duel, 0.1);
  assert.deepEqual(scout.position, wreck);
}

// A scout that reaches the camp goes around the standing fence and wakes its rider.
{
  const definition = EVERBURN_JOBS[0], step = definition.steps[0], world = createWorldJob(definition), captions = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => LAND.yard}, emit:() => {}, _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, scoutWarned:true};
  stepWorldJob(duel, 0);
  const scout = world.actors.find(actor => actor.id === 'ash-scout');
  for (let i = 0; i < 1200 && !world.job.stepState.scoutHome; i++) stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutHome, true, 'the scout reaches home');
  assert.equal(captions.filter(text => text === "Rook: He's home. The camp is awake.").length, 1);
  assert.equal(world.job.stepState.campAwake, true, 'the scout wakes the camp');
  assert.ok(Math.hypot(scout.position.x - step.scout.camp.position.x, scout.position.z - step.scout.camp.position.z) < 0.1);
  const home = {...scout.position};
  for (let i = 0; i < 10; i++) stepWorldJob(duel, 0.1);
  assert.deepEqual(scout.position, home, 'the scout stays behind the fence');
  const beforeCaptions = captions.length, health = scout.health;
  state.worldJobThingsHit = [{id:scout.id, actorId:scout.id, kind:'vehicle', flame:true}];
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutStopped, undefined);
  assert.equal(world.job.stepState.campAwake, true);
  assert.equal(scout.health, health);
  assert.deepEqual(scout.position, home);
  assert.equal(captions.length, beforeCaptions, 'a flame at home says nothing');
}

// A burnt fence changes the stopping line; other weapons stop the scout too.
for (const awake of [false, true]) {
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition), captions = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => LAND.yard}, emit:() => {}, _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  stepWorldJob(duel, 0);
  if (awake) {
    const fence = definition.steps[0].barriers[0];
    state.worldJobThingsHit = [{kind:'barricade', id:fence.id, burnable:true, flame:true}];
    stepWorldJob(duel, 0.1);
    assert.equal(world.job.stepState.campAwake, true);
  }
  state.worldJobThingsHit = [{id:'ash-scout', actorId:'ash-scout', kind:'vehicle', damage:100}];
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutStopped, true);
  const line = awake ? "Rook: He's done, but the camp is already awake." :
    "Rook: He's done. The camp is asleep. Burn the fence before they wake.";
  assert.equal(captions.filter(text => text === line).length, 1);
  stepWorldJob(duel, 0.1);
  assert.equal(captions.filter(text => text === line).length, 1, 'the stopping line is said once');
}

// Damage already applied outside the hit list also stops the scout once.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition), captions = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => LAND.yard}, emit:() => {}, _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  stepWorldJob(duel, 0);
  world.actors.find(actor => actor.id === 'ash-scout').health = 0;
  stepWorldJob(duel, 0.1);
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoutStopped, true);
  assert.equal(captions.filter(text => text === "Rook: He's done. The camp is asleep. Burn the fence before they wake.").length, 1);
}

// The camp rider sleeps until its fence burns or a Hard scoop wakes it.
{
  const definition = EVERBURN_JOBS[0], step = definition.steps[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const fence = step.barriers[0], road = ROAD_NET.road('east-road').points;
  const point = nearestOnLine(road, fence.position.x, fence.position.z);
  let car = sampleLine(road, 1).find(p => Math.abs(nearestOnLine(road, p.x, p.z).along - (point.along - 20)) < 1);
  car = {...car, y:scablandsSurfaceHeightAt(car.x, car.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  const rider = world.actors[0], post = {...rider.position};
  for (let i = 0; i < 300; i++) stepWorldJob(duel, 0.1);
  assert.equal(rider.pursuing, false);
  assert.deepEqual(rider.position, post, 'the sleeping rider does not push against the fence');
  const wash = LAND.at('the-wash');
  for (let i = 0; i <= 100; i++) {
    const share = i / 100;
    car = {x:fence.position.x + (wash.x - fence.position.x) * share,
      z:fence.position.z + (wash.z - fence.position.z) * share};
    car.y = scablandsSurfaceHeightAt(car.x, car.z);
    stepWorldJob(duel, 0.1);
    assert.equal(rider.pursuing, false, 'the sleeping rider ignores a car turning toward the Wash');
  }
  const view = {player:{position:car}, speedKmh:0, difficulty:'medium',
    thingsHit:[{kind:'barricade', id:fence.id, burnable:true, flame:true}]};
  let result = stepCarry(step, {loaded:true, ember:100}, view, 0.1);
  assert.equal(result.state.campAwake, true, 'burning the camp fence wakes the camp');
  result = stepCarry(step, result.state, {...view, thingsHit:[]}, 0.1);
  assert.equal(result.state.campAwake, true, 'the camp stays awake');
  const scoop = {player:{position:step.braziers[1].position}, speedKmh:0, thingsHit:[]};
  assert.notEqual(stepCarry(step, {loaded:true, ember:50}, {...scoop, difficulty:'medium'}, 0.1).state.campAwake, true);
  assert.equal(stepCarry(step, {loaded:true, ember:50}, {...scoop, difficulty:'hard'}, 0.1).state.campAwake, true);
}

// A warned rider waits beyond the standing fence, then reaches a car on the road.
{
  const definition = EVERBURN_JOBS[0], step = definition.steps[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const fence = step.barriers[0], road = ROAD_NET.road('east-road').points;
  const along = nearestOnLine(road, fence.position.x, fence.position.z).along;
  let car = sampleLine(road, 1).find(p => Math.abs(p.along - (along - 300)) < 1);
  car = {...car, y:scablandsSurfaceHeightAt(car.x, car.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const rider = world.actors[0];
  for (let i = 0; i < 100; i++) stepWorldJob(duel, 0.1);
  assert.ok(Math.abs(Math.hypot(rider.position.x - fence.position.x, rider.position.z - fence.position.z) - 10) < 0.11,
    'the warned rider waits four metres beyond the fence end');
  car = sampleLine(road, 1).find(p => Math.abs(p.along - (along - 30)) < 1);
  car = {...car, y:scablandsSurfaceHeightAt(car.x, car.z)};
  let previous = Math.hypot(car.x - rider.position.x, car.z - rider.position.z);
  for (let i = 0; i < 60 && !rider.ramContact; i++) {
    stepWorldJob(duel, 0.1);
    if ((i + 1) % 5 === 0 || rider.ramContact) {
      const distance = Math.hypot(car.x - rider.position.x, car.z - rider.position.z);
      assert.ok(distance < previous, 'the charge closes every half second until contact');
      previous = distance;
    }
  }
  assert.ok(rider.ramContact, 'the rider reaches the car within six seconds');
}

// After a lost chase, compare the camp's rams on the road to the Wash.
{
  const definition = EVERBURN_JOBS[0];
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'river-bed');
  const line = routeFor(way.legs, {start:LAND.yard, destination:LAND.at('tin-town')});
  const wash = LAND.at('the-wash');
  const end = nearestOnLine(line, wash.x, wash.z).along;
  const points = sampleLine(line, 1);
  const counts = [];
  for (const kmh of [30, 70]) {
    const world = createWorldJob(definition);
    const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
      speedMph:kmh / 1.609344, headingError:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
    let car = points[0], heading = 0;
    const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
      at:() => ({heading}), worldAt:() => ({...car, heading})}, emit:() => {}, _storyCallout:() => {}};
    initializeWorldJob(duel, definition);
    world.job.stepState = {loaded:true, ember:100, scoutWarned:true, scoutHome:true, campAwake:true};
    for (let distance = 0; distance < end; distance += kmh / 3.6 * 0.1) {
      const index = Math.min(points.length - 2, Math.floor(distance));
      const a = points[index], b = points[index + 1], share = distance - index;
      car = {x:a.x + (b.x - a.x) * share, z:a.z + (b.z - a.z) * share};
      car.y = scablandsSurfaceHeightAt(car.x, car.z);
      heading = Math.atan2(b.x - a.x, b.z - a.z);
      stepWorldJob(duel, 0.1);
    }
    counts.push(world.job.stepState.joltCount ?? 0);
  }
  console.log('Lost chase rams at 30 and 70 km/h:', counts.join(', '));
  assert.ok(counts[0] >= 1, 'the camp rams the slow car at least once');
  assert.ok(counts[1] <= 1, 'the camp rams the fast car at most once');
}

// A small final movement on Easy still carries the rider's full closing speed.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'easy'};
  let car;
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  const rider = world.actors[0];
  car = {...rider.position, x:rider.position.x + 5.02};
  for (let i = 0; i < 60 && !rider.ramContact; i++) stepWorldJob(duel, 1 / 60);
  assert.ok(rider.ramContact, 'the rider reaches the stopped car');
  assert.ok(Math.abs(world.riderHitKmh - 18) < 1e-6, 'the clipped last movement keeps the closing speed');
  const target = {...rider.ramRetreat};
  for (let i = 0; i < 479; i++) stepWorldJob(duel, 1 / 60);
  assert.equal(world.job.stepState.joltCount, 1, 'the rider cannot ram twice inside eight seconds');
  assert.ok(Math.hypot(rider.position.x - target.x, rider.position.z - target.z) <= 3,
    'the rider backs off to within three metres of its forty metre target');
  assert.ok(Math.abs(world.job.stepState.ember - (100 - 1.5 - 479 / 60 * definition.steps[0].ember.coldPerSecond)) < 0.1,
    'Easy halves the 18 km/h ram once');
}

// A solid behind the rammed rider cannot hold it in retreat forever.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'easy'};
  let car;
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  const rider = world.actors[0], start = {...rider.position};
  car = {...start, z:start.z + 2};
  rider.pursuing = true;
  const wall = {id:'retreat-wall', shape:'box', x:start.x - 10, z:start.z, y:start.y,
    halfX:1, halfZ:10, heading:0, height:10, minY:start.y - 10, maxY:start.y + 10};
  world.solidGrid = createJobSolidGrid(createSolidGrid([wall]));
  state.speedMph = 10; state.headingError = Math.PI;
  stepWorldJob(duel, 0.01);
  assert.ok(rider.ramRetreat, 'the rider rams before retreating toward the wall');
  for (let i = 0; i < 79; i++) stepWorldJob(duel, 0.1);
  assert.ok(rider.ramRetreat.stopped, 'the rider stops driving away after standing against the solid');
  assert.ok(rider.ramRetreat, 'the rider waits for the full eight seconds');
  stepWorldJob(duel, 0.11);
  assert.equal(rider.ramRetreat, null, 'the rider can charge again after eight seconds');
}

// A moving car can also close the last gap to a rider.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:10, headingError:Math.PI, stageTimeSec:0, input:{}, cpuDifficulty:'easy'};
  let car;
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  const rider = world.actors[0];
  car = {...rider.position, z:rider.position.z + 2};
  state.speedMph = 10;
  rider.pursuing = true;
  state.headingError = 0;
  stepWorldJob(duel, 1 / 60);
  assert.notEqual(rider.ramContact, true, 'a car moving away does not ram');
  state.headingError = Math.PI;
  stepWorldJob(duel, 1 / 60);
  assert.equal(rider.ramContact, true, 'the approaching car makes contact');
  assert.ok(Math.abs(world.riderHitKmh - 16.09344) < 1e-6, 'the car contributes its closing speed');
  assert.ok(rider.ramRetreat, 'the rider backs off after contact');
  world.ridersRetreating = true;
  for (let i = 0; i < 81; i++) stepWorldJob(duel, 0.1);
  assert.equal(rider.ramRetreat, null, 'the ram retreat expires while riders return home');
}

// A rider sees the loaded car near its fence even beyond the old 120 m limit.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition), step = definition.steps[0];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'easy'};
  let car;
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  const fence = step.barriers[0].position, rider = world.actors[0];
  const road = ROAD_NET.road('east-road').points;
  const post = nearestOnLine(road, fence.x, fence.z);
  const distant = sampleLine(road, 1).find(p => {
    const onRoad = nearestOnLine(road, p.x, p.z);
    return Math.hypot(p.x - fence.x, p.z - fence.z) > 160 &&
      Math.hypot(p.x - rider.position.x, p.z - rider.position.z) > 130 &&
      Math.abs(onRoad.along - post.along) < 900 &&
      sees(rider.position, {...p, y:scablandsSurfaceHeightAt(p.x, p.z)},
        {heightAt:scablandsSurfaceHeightAt, actorFloors:true, eye:1.5, step:5});
  });
  assert.ok(distant, 'the road has a visible point beyond both start distances');
  car = {...distant, y:scablandsSurfaceHeightAt(distant.x, distant.z)};
  stepWorldJob(duel, 0.1);
  assert.ok(!rider.pursuing, 'a waiting rider does not start from far down the road');
  rider.pursuing = true;
  stepWorldJob(duel, 0.1);
  assert.equal(rider.pursuing, true, 'a rider already chasing continues down the road');
  rider.pursuing = false;
  rider.position = {...car};
  stepWorldJob(duel, 0.1);
  assert.equal(rider.pursuing, true, 'a waiting rider starts within 120 metres of the car');
  rider.pursuing = false;
  rider.position = {...step.waitingActors[0].start.position, y:scablandsSurfaceHeightAt(step.waitingActors[0].start.position.x, step.waitingActors[0].start.position.z)};
  rider.sightSeconds = 0;
  car = sampleLine(ROAD_NET.road('east-road').points, 1).find(p =>
    Math.hypot(p.x - fence.x, p.z - fence.z) > 140 && Math.hypot(p.x - fence.x, p.z - fence.z) < 150 &&
    Math.hypot(p.x - rider.position.x, p.z - rider.position.z) > 120 &&
    sees(rider.position, {...p, y:scablandsSurfaceHeightAt(p.x, p.z)},
      {heightAt:scablandsSurfaceHeightAt, actorFloors:true, eye:1.5, step:5}));
  assert.ok(car, 'the road has a visible approach within 150 metres of the fence');
  car = {...car, y:scablandsSurfaceHeightAt(car.x, car.z)};
  stepWorldJob(duel, 0.1);
  assert.equal(rider.pursuing, true, 'the rider charges on sight');
  // The fence radius starts a chase but cannot extend a chase beyond the road.
  const roadPoint = sampleLine(road, 1).find(p => Math.hypot(p.x - fence.x, p.z - fence.z) < 2);
  assert.ok(roadPoint, 'the fence has a road point');
  let offRoad;
  for (let angle = 0; angle < Math.PI * 2; angle += 0.01) {
    const candidate = {x:roadPoint.x + 140 * Math.cos(angle), z:roadPoint.z + 140 * Math.sin(angle)};
    if (nearestOnLine(road, candidate.x, candidate.z).distance >= 139.9) { offRoad = candidate; break; }
  }
  assert.ok(offRoad, 'the road has a point 140 metres away');
  const barrier = world.job.steps[world.job.stepIndex].barriers[0];
  const savedFence = barrier.position;
  barrier.position = {x:offRoad.x + 100, z:offRoad.z};
  car = {...offRoad, y:scablandsSurfaceHeightAt(offRoad.x, offRoad.z)};
  rider.pursuing = true;
  stepWorldJob(duel, 0.1);
  assert.equal(rider.pursuing, false, 'a chasing rider gives up outside the road limit');
  rider.returningToPost = false;
  for (let i = 0; i < 200; i++) {
    stepWorldJob(duel, 0.1);
    assert.equal(rider.pursuing, false, 'a waiting rider never starts outside the road limit');
  }
  barrier.position = savedFence;

}

// Completing Hot Delivery offers the checked Light the Town, with the same saved job ID.
{
  let profile = markEmberRead(createProfile()).profile;
  profile = markEmberJob(profile, EMBER_JOBS[0]).profile;
  const props = emberStoryProps(profile, {available:true});
  const wall = emberWallMarkup(props);
  assert.match(wall, /Light the Town/);
  assert.match(wall, /data-ember-step="get-out-and-walk"/);
  assert.match(emberNextUp(props).text,/^Next up: Light the Town\./);
  assert.match(emberNextUp(props).button,/data-ember-step="get-out-and-walk"/);
  const screen = arenaResultsScreen({arena:{mode:'world-job', result:{winnerId:'player'},
    worldJob:{definition:EVERBURN_JOBS[0]}}}, {metric:()=>'', action:(label, id)=>`${id}:${label}|`, escapeHTML:String});
  assert.doesNotMatch(screen.description, /The next job is being made\./);
  assert.match(screen.actions,/ember-next-job:NEXT JOB: LIGHT THE TOWN/);
}

{
  assert.doesNotThrow(() => new Function(`return (${drawFocusedPicture.toString()})`), 'the focused view function parses for the page');
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 1000);
  const scene = new THREE.Scene(), target = new THREE.Vector3(20, 3, -40);
  let drawn = false;
  drawFocusedPicture(camera, {render(actualScene, actualCamera) {
    drawn = true;
    assert.equal(actualScene, scene);
    const projected = target.clone().add(new THREE.Vector3(0, 1, 0)).project(actualCamera);
    assert.ok(Math.abs(projected.x) < .001 && Math.abs(projected.y) < .001, 'the focused target is at the centre when the picture is drawn');
  }}, scene, target, {dx:12, dy:6, dz:15});
  assert.ok(drawn, 'the focused picture is drawn without resetting the camera');
}

// The visual handoff names all map faults, rather than accepting any open map.
assert.deepEqual(mapFailures('start', {map:'WHAT YOU KNOW\nEast Road', mapWays:['East Road']}, true), []);
assert.deepEqual(mapFailures('start', {map:'Other routes', mapWays:['Plates', 'Salt pan']}, true), [
  'start: the map has no What you know heading', 'start: the East Road is missing from the map',
  'start: the starting map must list only the East Road',
]);
assert.deepEqual(mapFailures('bridge', {map:null, mapWays:[]}), ['bridge: the large map is not open']);
assert.deepEqual(mapFailures('bridge', {map:'WHAT YOU KNOW\nEast Road\nA barricade of the Ash Men.', mapWays:['East Road']}, false, true), []);
assert.deepEqual(mapFailures('bridge', {map:'WHAT YOU KNOW\nEast Road', mapWays:['East Road']}, false, true), [
  'bridge: the barricade met on the road is missing from the map',
]);
assert.deepEqual(pictureFailures('Cinder', {target:'Cinder', visible:true, inView:true, loaded:true, potInView:true}, {loaded:true, pot:true}), []);
assert.deepEqual(pictureFailures('Cinder', {target:'Cinder', visible:false, inView:false, loaded:false, potInView:false}, {loaded:true, pot:true}), [
  'Cinder: Cinder is not visible inside the picture', 'Cinder: the pot is not on the car', 'Cinder: the pot is not visible inside the picture',
]);
assert.deepEqual(pictureFailures('pot', {target:'pot', visible:true, inView:true, aboveCar:true, holdElapsed:3}, {aboveCar:true, holdAt:3}), []);
assert.deepEqual(pictureFailures('pot', {target:'pot', visible:false, inView:false, aboveCar:false, holdElapsed:2}, {aboveCar:true, holdAt:3}), [
  'pot: pot is not visible inside the picture', 'pot: the pot is not above the car', 'pot: the delivery hold is not at 3 seconds',
]);
assert.deepEqual(pictureFailures('fire', {target:'fire', visible:true, inView:true, forgeFire:{}, holdElapsed:8}, {forge:true, holdAt:8}), []);
assert.deepEqual(pictureFailures('fire', {target:'fire', visible:false, inView:false, forgeFire:null, holdElapsed:8}, {forge:true, holdAt:8}), [
  'fire: fire is not visible inside the picture', 'fire: the forge has not caught fire',
]);

const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');
// Count the actual sight calls made by the same scheduler used in the job step.
{
  const riders = [{}, {}], counts = [0, 0], first = [];
  for (let tick = 0; tick < 1200; tick++) {
    riders.forEach((rider, index) => roadRiderSight(rider, 1 / 120, index, () => {
      counts[index]++;
      first[index] ??= tick;
      return true;
    }));
  }
  assert.ok(counts.every(count => count <= 40 && count >= 38), `sight traces: ${counts}`);
  assert.notEqual(first[0], first[1], 'the riders trace at different times');
}
// The actual job step confines barricade riders to their road and returns them to post.
{
  const world = createWorldJob(definition), state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {...definition.steps[0].waitingActors[0].start.position};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  const [camp, bridge] = world.actors, posts = definition.steps[0].waitingActors;
  const tick = dt => stepWorldJob(duel, dt);
  car = {...posts[0].start.position, y:camp.position.y};
  tick(0.1);
  assert.equal(camp.pursuing, true, 'the camp rider chases a car on the road');
  car = {...car, y:car.y - 100};
  tick(4.9);
  assert.equal(camp.pursuing, true, 'the rider searches for five seconds after losing sight');
  tick(0.2);
  assert.equal(camp.pursuing, false, 'the rider turns back after five seconds without sight');
  const crossing = LAND.at('girder-bridge'), floors = [];
  scablandsFloorsAt(crossing.x, crossing.z, floors);
  car = {...crossing, y:floors[1]};
  bridge.pursuing = true;
  tick(0.1);
  assert.equal(bridge.pursuing, false, 'the bridge rider does not chase beneath the deck');
  const steps = stepsWayFor();
  car = {x:steps.x, z:steps.z, y:scablandsSurfaceHeightAt(steps.x, steps.z)};
  bridge.pursuing = true;
  tick(0.1);
  assert.equal(bridge.pursuing, false, 'the bridge rider does not chase on the Steps');
  car = {...posts[0].start.position, x:posts[0].start.position.x + 2000, y:camp.position.y};
  camp.position = {...posts[0].start.position, y:camp.position.y, x:posts[0].start.position.x + 10};
  camp.pursuing = true;
  for (let i = 0; i < 100; i++) tick(0.1);
  assert.ok(Math.hypot(camp.position.x - posts[0].start.position.x, camp.position.z - posts[0].start.position.z) <= 1,
    'the rider returns to its post');
  assert.equal(camp.pursuing, false);
  // A blocked return is measured by actual progress, not by requested speed.
  camp.position = {...posts[0].start.position, x:posts[0].start.position.x + 100,
    y:scablandsSurfaceHeightAt(posts[0].start.position.x + 100, posts[0].start.position.z)};
  const blocked = {...camp.position};
  car = {...blocked};
  camp.returningToPost = true;
  for (let i = 0; i < 49; i++) { tick(0.1); camp.position = {...blocked}; }
  assert.ok(!camp.returnStuck, 'the rider keeps trying for five seconds');
  tick(0.2);
  assert.equal(camp.returnStuck, true, 'the rider stops after making less than ten metres of progress');
  assert.equal(camp.speed, 0);
  const stopped = {...camp.position};
  tick(1);
  assert.deepEqual(camp.position, stopped, 'the stranded rider stays stopped');
  // A parked rider beside the car in open ground stays put.
  car = {...stopped};
  tick(21);
  assert.deepEqual(camp.position, stopped, 'a nearby rider in open ground stays parked');
  // Find real ground that hides the post and a rider less than 600 m away.
  let hiddenCar, hiddenRider;
  const home = posts[0].start.position;
  for (let angle = 0; angle < Math.PI * 2 && !hiddenCar; angle += Math.PI / 24) {
    for (let distance = 700; distance <= 2400 && !hiddenCar; distance += 100) {
      const candidate = {x:home.x + Math.sin(angle) * distance, z:home.z + Math.cos(angle) * distance};
      candidate.y = scablandsSurfaceHeightAt(candidate.x, candidate.z);
      const hidden = point => !sees(candidate, point, {heightAt:scablandsSurfaceHeightAt,
        actorFloors:true, eye:5, target:2, step:5});
      if (!hidden(home)) continue;
      for (let separation = 100; separation < 600; separation += 50) {
        const point = {x:candidate.x - Math.sin(angle) * separation, z:candidate.z - Math.cos(angle) * separation};
        point.y = scablandsSurfaceHeightAt(point.x, point.z);
        if (hidden(point)) { hiddenCar = candidate; hiddenRider = point; break; }
      }
    }
  }
  assert.ok(hiddenCar, 'the land hides the rider and post while the rider is within 600 metres');
  car = hiddenCar;
  camp.position = hiddenRider;
  tick(0.1);
  assert.ok(Math.hypot(camp.position.x - home.x, camp.position.z - home.z) < 0.01,
    'both blocked sight lines allow recovery');
  camp.position = {...stopped};
  camp.returningToPost = true;
  camp.returnStuck = true;
  car = {x:stopped.x + 2000, z:stopped.z, y:scablandsSurfaceHeightAt(stopped.x + 2000, stopped.z)};
  tick(0.1);
  assert.ok(Math.hypot(camp.position.x - home.x, camp.position.z - home.z) < 0.01,
    'both ends 600 metres away allow recovery');
  // A wreck cannot use either recovery threshold, even after it was stranded.
  camp.position = {...stopped};
  camp.health = 0;
  camp.returningToPost = true;
  camp.returnStuck = true;
  camp.returnHiddenSeconds = 19.9;
  tick(21);
  assert.deepEqual(camp.position, stopped, 'a wrecked road rider stays where it fell');
  assert.equal(camp.returnStuck, true, 'a wrecked road rider is not returned to its post');
}
// The camp rider reaches a scooping car later on Easy than on Hard.
{
  for (const difficulty of ['easy', 'hard']) {
    const world = createWorldJob(definition), car = {...definition.steps[0].braziers[1].position};
    const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
      opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:difficulty};
    const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
      at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
    initializeWorldJob(duel, definition);
    world.job.stepState = {loaded:true, ember:60};
    for (let i = 0; i < 30; i++) {
      stepWorldJob(duel, 0.1);
      if (state.knock) state.speedMph = 7;
    }
    const scooped = world.job.stepState.scoopedBraziers?.includes('halfway-brazier') ?? false;
    assert.equal(scooped, difficulty === 'easy', `${difficulty}: the scoop ${scooped ? 'finished' : 'was interrupted'}`);
    assert.equal(!!state.knock, difficulty === 'hard', `${difficulty}: rider contact during the scoop`);
  }
}

// Measure cover only within the furnace's range, using the same sight rule as the job.
{
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'scab-plates');
  const route = routeFor(way.legs, {start: LAND.yard, destination: LAND.at('tin-town')});
  const samples = sampleLine(route, 10);
  const classify = point => {
    if (Math.hypot(point.x - FURNACE_SKYLINE.x, point.z - FURNACE_SKYLINE.z) > WATCH.furnace.range) return 'out of range';
    return stepSkylineSight({}, point, 0).visible ? 'open' : 'hidden';
  };
  const proofRuns = sightStretches(sampleLine(platesCoverLine(route, -40), 2).filter(point => point.along <= 3600), classify);
  for (let i = 1; i < proofRuns.length - 1; i++) {
    const gap = proofRuns[i];
    if (gap.visibility !== 'open' || proofRuns[i - 1].visibility !== 'hidden' || proofRuns[i + 1].visibility !== 'hidden') continue;
    const width = gap.to - gap.from + 2;
    const seconds = width / 13.9;
    console.log(`Plates proof cover gap: ${gap.from.toFixed(0)} to ${gap.to.toFixed(0)} m, ${width.toFixed(0)} m wide, ${seconds.toFixed(1)} seconds`);
    assert.ok(seconds <= FURNACE_PATIENCE_SECONDS - 1, `Cover gap at ${gap.from.toFixed(0)} m is ${width.toFixed(0)} m wide`);
  }
  const runs = sightStretches(samples, classify);
  const stretches = coverStretches(samples, classify);
  const separated = separatedCover(samples, classify);
  assert.ok(separated.length >= 3, 'three 150 m stretches have at least 100 m of visible ground between them');
  console.log(`Separated plates cover: ${separated.map(run => `${run.from.toFixed(0)} to ${run.to.toFixed(0)} m`).join('; ')}`);
  const longestOpen = runs.filter(run => run.visibility === 'open')
    .reduce((longest, run) => run.to - run.from > longest.to - longest.from ? run : longest);
  assert.ok(longestOpen.to > longestOpen.from, 'the longest open stretch has a measurable length');
  console.log(`Plates longest open stretch: ${longestOpen.from.toFixed(0)} to ${longestOpen.to.toFixed(0)} m; ${stretches.length} qualifying covered stretches`);
  assert.ok(stretches.length >= 1,
  'the plates have at least one 150 m stretch hidden from the furnace with open ground on each side');
  const firstCover = runs.find(run => run.visibility === 'hidden');
  assert.ok(firstCover && firstCover.from < 910 && firstCover.to > 1100, 'the first butte hides the approach within range');
  console.log(`First butte cover: ${firstCover.from.toFixed(0)} to ${firstCover.to.toFixed(0)} m`);
  const lastCover = runs.find(run => run.visibility === 'hidden' && run.from > 3300);
  assert.ok(lastCover && lastCover.from < 3370 && lastCover.to > 3570,
    'the second butte hides the far approach within the furnace range');
  console.log(`Second butte cover: ${lastCover.from.toFixed(0)} to ${lastCover.to.toFixed(0)} m`);
  const points = Array.from({length: 23}, (_, index) => ({along:index * 20}));
  const types = ['open', ...Array(9).fill('hidden'), 'out of range', ...Array(9).fill('hidden'), 'open', 'hidden', 'open'];
  assert.equal(coverStretches(points, point => types[point.along / 20]).length, 0,
    'out-of-range gaps and short hidden runs cannot count as separate cover');
  assert.equal(separatedCover(points, point => types[point.along / 20]).length, 1,
    'out-of-range ground cannot separate two stretches of cover');
  const shortGap = ['open', 'open', 'open', 'open', 'open', ...Array(9).fill('hidden'), ...Array(7).fill('open')];
  assert.equal(coverStretches(points, point => shortGap[point.along / 20]).length, 0,
    'less than 100 m of open ground cannot separate cover');
  assert.equal(separatedCover(points, point => shortGap[point.along / 20]).length, 1,
    'a single covered stretch does not need open ground on both sides');
  const pairedPoints = Array.from({length: 26}, (_, index) => ({along:index * 20}));
  const paired = [...Array(9).fill('hidden'), ...Array(8).fill('open'), ...Array(9).fill('hidden')];
  assert.equal(separatedCover(pairedPoints, point => paired[point.along / 20]).length, 2,
    'two covered stretches separated by at least 100 m of open ground both count');
  const narrow = [...Array(9).fill('hidden'), ...Array(5).fill('open'), ...Array(9).fill('hidden')];
  assert.equal(separatedCover(pairedPoints.slice(0, narrow.length), point => narrow[point.along / 20]).length, 1,
    'less than 100 m of open ground cannot separate two stretches');
  const clearGap = [...Array(6).fill('open'), ...Array(9).fill('hidden'), ...Array(8).fill('open')];
  assert.equal(coverStretches(points, point => clearGap[point.along / 20]).length, 1,
    '100 m of open ground on both sides separates a covered stretch');
}
// The real job applies ground cooling and remembers the bed warning.
{
  const step = definition.steps[0];
  const polygon = GROUND_AREAS.polygons.find(area => area.id === 'salt-pan');
  const centre = polygon.points.reduce((sum, point) => ({x:sum.x + point.x / polygon.points.length, z:sum.z + point.z / polygon.points.length}), {x:0, z:0});
  let pan;
  for (let dx = -1000; dx <= 1000 && !pan; dx += 100) for (let dz = -1000; dz <= 1000; dz += 100) {
    const point = {x:centre.x + dx, z:centre.z + dz};
    if (scablandsDriveAt(point.x, point.z).id === 'salt-pan') { pan = point; break; }
  }
  assert.ok(pan, 'the land has a salt pan point');
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = pan;
  const captions = [];
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}), at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  const lossAt = point => {
    car = {...point, y:scablandsSurfaceHeightAt(point.x, point.z)};
    world.job.stepState = {loaded:true, ember:100, campAwake:true};
    stepWorldJob(duel, 1);
    return 100 - world.job.stepState.ember;
  };
  const normal = step.carStart;
  assert.notEqual(scablandsDriveAt(normal.x, normal.z).id, 'salt-pan');
  const ordinaryLoss = lossAt(normal), panLoss = lossAt(pan);
  assert.ok(Math.abs(ordinaryLoss - 100 / 900) < 1e-9, 'a full pot cools in fifteen minutes on ordinary ground');
  assert.ok(Math.abs(ordinaryLoss - step.ember.coldPerSecond) < 1e-9);
  assert.ok(Math.abs(panLoss / ordinaryLoss - 1.5) < 1e-9, 'the pan cools the pot half as fast again');
  const wash = LAND.at('the-wash');
  let bed;
  for (let dx = -500; dx <= 500 && !bed; dx += 20) for (let dz = -500; dz <= 500; dz += 20) {
    const point = {x:wash.x + dx, z:wash.z + dz};
    const ground = scablandsDriveAt(point.x, point.z);
    if (ground.id === 'river-bed' && !ground.soft) { bed = point; break; }
  }
  assert.ok(bed, 'the land has firm river bed');
  assert.equal(scablandsDriveAt(bed.x, bed.z).safeKmh, 80);
  state.speedMph = 80 / 1.609344;
  world.lastKmh = 80;
  const bedLoss = lossAt(bed);
  assert.ok(Math.abs(bedLoss / ordinaryLoss - 1.0) < 1e-9, 'the dry bed cools at the plain rate at 80 km/h');
  lossAt(bed);
  assert.equal(captions.filter(text => text === 'Cold mist lies in the hollows. Steer round it.').length, 1);
  state.speedMph = 0;


  const knowledge = createKnowledge();
  const routes = worldMapWays({worldJob:world, car:normal, target:LAND.at('tin-town')});
  const map = () => waysMarkup(routes, 'Tin Town', knowledge, {hotDelivery:true});
  learnHotDeliveryDangers(knowledge, world, normal);
  assert.doesNotMatch(map(), /wind on the salt pan|Cross the Pipe|Cold mist lies/i);
  learnHotDeliveryDangers(knowledge, world, bed);
  assert.match(map(), /Cold mist lies in the hollows\. Steer round it\./);
  lossAt(pan);
  learnHotDeliveryDangers(knowledge, world, car);
  assert.match(map(), /The wind on the salt pan cools the ember faster\./);
  assert.doesNotMatch(map(), /Cross the Pipe/i);
  lossAt({...LAND.at('the-pipe')});
  assert.equal(world.pipeDeck.onDeck, true);
  learnHotDeliveryDangers(knowledge, world, car);
  assert.match(map(), /Cross the Pipe at 40 km\/h or less\./);
  lossAt(normal);
  learnHotDeliveryDangers(knowledge, world, car);
  assert.match(map(), /wind on the salt pan/);
  assert.match(map(), /Cross the Pipe/);

}
// The final approach must count rider contact too, rather than hiding a late ram.
{
  const world = {definition:{steps:[{riderSafeWall:{x:0, z:0, through:{x:0, z:1}}}]},
    job:{stepState:{ember:50, joltCount:0}}, actors:[{id:'late-rider', ramContact:true, position:{x:0, y:0, z:0}}]};
  const state = {arena:{worldJob:world}, s:0, lateral:0, headingError:0, speedMph:0};
  const duel = {state, course:{def:{}, worldAt:() => ({x:0, y:0, z:0, heading:0})}, setInput:() => {},
    step:() => { world.job.stepState.joltCount++; world.job.stepState.jolt = 15; world.job.done = true; }};
  const arrival = driveToForge(duel, {x:0, z:30});
  assert.equal(arrival.jolts.length, 1, 'the final approach records the jolt');
  assert.equal(arrival.jolts[0].riders[0].id, 'late-rider', 'the final approach records the rider in contact');
}
// Floor it towards town across the plain, starting with the real pickup and gate.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
  duel.state.countdown = 0;
  const pickup = definition.steps[0].pickup.place.position;
  const pickupDrive = driveToCinder(duel, pickup);
  assert.ok(pickupDrive.loaded);
  assert.ok(pickupDrive.distance <= 3, 'the driver stops near the centre of the pickup ring');
  const exit = driveThroughYardGate(duel, yardPlan().gate);
  assert.ok(exit.along >= 20);
  const state = duel.state, pot = state.arena.worldJob.job.stepState;
  const start = duel.course.worldAt(state.s, state.lateral), town = LAND.at('tin-town');
  let driven = 0, ticks = 0, previous = start, firstOut = null;
  for (; ticks < 18000 && driven < 1500 && firstOut === null; ticks++) {
    const car = duel.course.worldAt(state.s, state.lateral);
    driven += Math.hypot(car.x - previous.x, car.z - previous.z);
    previous = car;
    if (state.arena.worldJob.job.stepState.ember <= 0) { firstOut = driven; break; }
    const turn = wrapHeading(Math.atan2(town.x - car.x, town.z - car.z) - (car.heading + state.headingError));
    duel.setInput({throttle:1, brake:0, steer:Math.max(-1, Math.min(1, -turn * 2))});
    duel.step(1 / 60);
  }
  const actual = state.arena.worldJob.job.stepState;
  const measurement = {metres:driven, minutes:ticks / 3600, ember:actual.ember,
    jolts:actual.joltCount ?? 0, firstOut, timedOut:ticks === 18000};
  console.log('Straight-across measurement:', JSON.stringify(measurement));
  assert.ok(pot.loaded && driven > 0, 'the actual car carries the pot across the plain');
  assert.equal(firstOut !== null, actual.ember <= 0, 'the recorded outage agrees with the job state');
  assert.ok(!measurement.timedOut, 'the measurement reaches its distance or the ember goes out');
  assert.ok(firstOut !== null && firstOut < 1500, 'the ember goes out before 1.5 km');
}
// Measure one seeded East Road delivery after the riders' road rule.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}));
  duel.state.countdown = 0;
  const step = definition.steps[0];
  assert.ok(driveToCinder(duel, step.pickup.place.position).loaded);
  stopScoutForProof(duel);
  const startClock = duel.state.arena.worldJob.clockSec;
  const exit = driveThroughYardGate(duel, yardPlan().gate);
  const road = ROAD_NET.road('east-road').points;
  const opening = driveMeasuredStretches(duel, road, [500, 1000, 1500, 2000], 100 / 1.609344);
  const camp = driveAlongRoad(duel, road, 2350, 7200, 100 / 1.609344, false, false, 3, 45, 40);
  const scoop = driveToBrazier(duel, step.braziers.find(place => place.id === 'halfway-brazier'));
  const remaining = driveMeasuredStretches(duel, road, [2500, 3000, 3500, 4000, 4500, 5000, 5500, 6500, 7000, 7600], 100 / 1.609344, false, 40);
  const gate = driveAlongRoad(duel, road, 7810, 12000, 25, true);
  const pot = duel.state.arena.worldJob.job.stepState;
  const scoops = [...(pot.scoopedBraziers || [])];
  const arrival = driveToForge(duel, step.destination.position);
  const stretches = [...opening.stretches, camp, ...remaining.stretches, gate];
  const result = {kilometres:(exit.driven + stretches.reduce((sum, item) => sum + item.driven, 0) + scoop.driven + arrival.driven) / 1000,
    minutes:(duel.state.arena.worldJob.clockSec - startClock) / 60,
    rams:[...stretches.flatMap(item => item.jolts), ...scoop.jolts, ...arrival.jolts].filter(jolt => jolt.riders.length > 0).length,
    jolts:stretches.reduce((sum, item) => sum + item.jolts.length, 0) + scoop.jolts.length + arrival.jolts.length,
    scoops, ember:arrival.fire?.ember ?? pot.ember, campAwake:!!pot.campAwake, result:duel.state.arena.worldJob.emberResult};
  console.log('East Road delivery:', JSON.stringify(result));
  assert.ok(arrival.done && arrival.distance < 5, 'the car reaches the forge and completes the job');
  const rule = step.ember, grade = result.ember >= rule.brightFrom ? 'bright' : result.ember >= rule.aliveFrom ? 'alive' : 'barely';
  const pay = result.result.relights > 0 ? Math.min(rule.pay[grade], rule.pay.afterRelight) : rule.pay[grade];
  assert.equal(result.result.grade, grade, 'the arrival records the ember band');
  assert.equal(result.result.pay, pay, 'the job pays for that band');
}
// Measure the Steps route using the real car and job state.
{
  for (const scoopAtWash of [true, false]) {
    const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
    duel.state.wastelandGateDiscovered = true;
    assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
      cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}));
    duel.state.countdown = 0;
    const step = definition.steps[0];
    assert.ok(driveToCinder(duel, step.pickup.place.position).loaded);
    stopScoutForProof(duel);
    const startClock = duel.state.arena.worldJob.clockSec;
    const yard = driveThroughYardGate(duel, yardPlan().gate);
    const way = HOT_DELIVERY_WAYS.find(item => item.id === 'river-bed');
    const line = routeFor(way.legs, {start:LAND.yard, destination:LAND.at('tin-town')});
    const wash = step.braziers.find(item => item.id === 'wash-brazier');
    const approach = driveMeasuredStretches(duel, line, [500, 1000, 1500, 2000, 2500, 3000,
      nearestOnLine(line, wash.position.x, wash.position.z).along - 30], 80 / 1.609344);
    assert.ok(approach.reachedAll, 'the car reaches the Wash');
    const scoop = scoopAtWash ? driveToBrazier(duel, wash) : null;
    if (scoopAtWash) assert.ok(scoop.scooped || scoop.ember >= 60, 'the Wash lifts a low pot or leaves a pot at 60 or more alone');
    const route = bedStepsRoute();
    const car = duel.course.worldAt(duel.state.s, duel.state.lateral);
    const bedLine = [{x:car.x, z:car.z}, ...route.bed];
    const ends = [];
    for (let along = 500; along < pathLength(bedLine) - 50; along += 500) ends.push(along);
    const bed = driveMeasuredStretches(duel, bedLine, ends, 80 / 1.609344);
    assert.ok(bed.reachedAll, 'the car follows the bed');
    assert.ok(bed.stretches.some(stretch => stretch.passedUnderBridge), 'the car passes under the bridge');
    const end = driveAlongRoad(duel, bedLine, pathLength(bedLine) - 25, 7200, 80 / 1.609344);
    assert.ok(end.along >= pathLength(bedLine) - 25, 'the car reaches the Steps');
    const here = duel.course.worldAt(duel.state.s, duel.state.lateral);
    const climbLine = [{x:here.x, z:here.z}, route.steps, route.exit];
    const climb = driveAlongRoad(duel, climbLine, pathLength(climbLine) - 25, 18000, 20 / 1.609344);
    assert.ok(climb.along >= pathLength(climbLine) - 25, 'the car climbs the Steps');
    const afterSteps = duel.course.worldAt(duel.state.s, duel.state.lateral);
    const gate = step.riderSafeWall;
    const townLine = [{x:afterSteps.x, z:afterSteps.z}, {x:route.exit.x + 600, z:route.exit.z},
      {x:gate.x - gate.through.x * 180, z:gate.z - gate.through.z * 180}];
    const town = driveAlongRoad(duel, townLine, pathLength(townLine) - 150, 18000, 48 / 1.609344, true);
    assert.ok(town.along >= pathLength(townLine) - 150, 'the car reaches town');
    const gateCar = duel.course.worldAt(duel.state.s, duel.state.lateral);
    const gateLine = [{x:gateCar.x, z:gateCar.z},
      {x:gate.x - gate.through.x * 80, z:gate.z - gate.through.z * 80},
      {x:gate.x - gate.through.x * 25, z:gate.z - gate.through.z * 25},
      {x:gate.x + gate.through.x * 15, z:gate.z + gate.through.z * 15}];
    const gateDrive = driveAlongRoad(duel, gateLine, pathLength(gateLine) - 1, 12000, 12, true);
    assert.ok(gateDrive.along >= pathLength(gateLine) - 1, 'the car passes the gate');
    const pot = duel.state.arena.worldJob.job.stepState;
    const scoops = [...(pot.scoopedBraziers || [])];
    const arrival = driveToForge(duel, step.destination.position, 18000);
    const stretches = [...approach.stretches, ...bed.stretches, end, climb, town, gateDrive];
    const result = {kilometres:(yard.driven + stretches.reduce((sum, item) => sum + item.driven, 0) + (scoop?.driven ?? 0) + arrival.driven) / 1000,
      minutes:(duel.state.arena.worldJob.clockSec - startClock) / 60,
      rams:[...stretches.flatMap(item => item.jolts), ...(scoop?.jolts ?? []), ...arrival.jolts].filter(jolt => jolt.riders.length).length,
      jolts:stretches.reduce((sum, item) => sum + item.jolts.length, 0) + (scoop?.jolts.length ?? 0) + arrival.jolts.length,
      scoops, ember:arrival.fire?.ember ?? pot.ember, campAwake:!!pot.campAwake, scoutHome:!!pot.scoutHome,
      done:arrival.done, result:duel.state.arena.worldJob.emberResult};
    console.log(scoopAtWash ? 'Bed delivery:' : 'Bed without scoop delivery:', JSON.stringify(result));
    {
      assert.equal(result.rams, 0, 'the sleeping camp does not ram the bed car');
      if (scoopAtWash) assert.ok(result.ember >= 14 && result.ember <= 15, 'the unchanged bed drive leaves about 14.5 fire with plain cooling outside mist');
    }
    assert.ok(arrival.done && arrival.distance < 5, 'the car reaches the forge and completes the job');
    const rule = step.ember, grade = result.ember >= rule.brightFrom ? 'bright' : result.ember >= rule.aliveFrom ? 'alive' : 'barely';
    const pay = result.result.relights > 0 ? Math.min(rule.pay[grade], rule.pay.afterRelight) : rule.pay[grade];
    assert.equal(result.result.grade, grade, 'the arrival records the ember band');
    assert.equal(result.result.pay, pay, 'the job pays for that band');
  }
}
// Prove the clean plates delivery using its measured cover route.
{
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'scab-plates');
  const route = routeFor(way.legs, {start:LAND.yard, destination:LAND.at('tin-town')});
  const trialDuel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
  trialDuel.state.wastelandGateDiscovered = true;
  assert.ok(trialDuel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}));
  trialDuel.state.countdown = 0;
  assert.ok(driveToCinder(trialDuel, definition.steps[0].pickup.place.position).loaded);
  stopScoutForProof(trialDuel);
  const trialExit = driveThroughYardGate(trialDuel, yardPlan().gate);
  assert.ok(trialExit.along >= 20);
  const trialLine = platesCoverLine(route, -40);
  const trialOpening = driveAlongRoad(trialDuel, trialLine, 1200, 18000, 30.4, false, false, 0.1);
  const trialShelter = drivePlatesShelter(trialDuel, trialLine, 2900);
  assert.ok(trialOpening.along >= 1200 && trialShelter.along >= 2900);
  assert.equal(trialOpening.jolts.length + trialShelter.jolts.length, 0, 'the opening avoids jolts');
  assert.equal(trialOpening.abovePlatesLimitTicks + trialShelter.abovePlatesLimitTicks, 0, 'the opening stays within 50 km/h');
  console.log('Plates opening furnace sight:', JSON.stringify({opening:trialOpening.longestFurnaceSightSeconds, shelter:trialShelter.longestFurnaceSightSeconds, openingAt:trialOpening.longestFurnaceSight, shelterAt:trialShelter.longestFurnaceSight}));
  assert.ok(trialOpening.longestFurnaceSightSeconds <= FURNACE_PATIENCE_SECONDS && trialShelter.longestFurnaceSightSeconds <= FURNACE_PATIENCE_SECONDS,
    'the opening stays within the furnace sight limit');
  const trialCrossing = drivePlatesRoughGround(trialDuel, trialLine, 3600, 15);
  console.log('Plates intermediate crossing:', JSON.stringify(trialCrossing));
  assert.ok(trialCrossing.along >= 3600, 'the car reaches the far side on the intermediate line');
  assert.equal(trialCrossing.jolts.length, 0, 'the intermediate crossing avoids jolts');
  assert.equal(trialCrossing.abovePlatesLimitTicks, 0, 'the intermediate crossing stays within 50 km/h');
  assert.ok(trialCrossing.longestFurnaceSightSeconds <= 6 && !trialDuel.state.arena.worldJob.skylineWarned,
    'the intermediate crossing avoids the furnace warning');
  const beyondCrossing = drivePlatesShelter(trialDuel, trialLine, 4200);
  console.log('Plates beyond the crossing:', JSON.stringify(beyondCrossing));
  assert.ok(beyondCrossing.along >= 4200, 'the car reaches the ground beyond the crossing');
  assert.equal(beyondCrossing.jolts.length, 0, 'the ground beyond the crossing avoids jolts');
  assert.equal(beyondCrossing.abovePlatesLimitTicks, 0, 'the ground beyond the crossing stays within 50 km/h');
  assert.ok(beyondCrossing.longestFurnaceSightSeconds <= 6 && !trialDuel.state.arena.worldJob.skylineWarned,
    'the ground beyond the crossing avoids the furnace warning');
  const townward = drivePlatesShelter(trialDuel, trialLine, 4700);
  console.log('Plates townward approach:', JSON.stringify(townward));
  assert.ok(townward.along >= 4700, 'the car reaches the next stretch toward town');
  assert.equal(townward.jolts.length, 0, 'the townward stretch avoids jolts');
  assert.equal(townward.abovePlatesLimitTicks, 0, 'the townward stretch stays within 50 km/h');
  assert.ok(townward.longestFurnaceSightSeconds <= 6 && !trialDuel.state.arena.worldJob.skylineWarned,
    'the townward stretch avoids the furnace warning');
  const finalApproach = drivePlatesShelter(trialDuel, trialLine, 5200);
  console.log('Plates final approach:', JSON.stringify(finalApproach));
  assert.ok(finalApproach.along >= 5200, 'the car reaches the final approach toward town');
  assert.equal(finalApproach.jolts.length, 0, 'the final approach avoids jolts');
  assert.equal(finalApproach.abovePlatesLimitTicks, 0, 'the final approach stays within 50 km/h');
  assert.ok(finalApproach.longestFurnaceSightSeconds <= 6 && !trialDuel.state.arena.worldJob.skylineWarned,
    'the final approach avoids the furnace warning');
  const nearTown = drivePlatesShelter(trialDuel, trialLine, 5700);
  console.log('Plates near town:', JSON.stringify(nearTown));
  assert.ok(nearTown.along >= 5700, 'the car reaches the ground near town');
  assert.equal(nearTown.jolts.length, 0, 'the ground near town avoids jolts');
  assert.equal(nearTown.abovePlatesLimitTicks, 0, 'the ground near town stays within 50 km/h');
  assert.ok(nearTown.longestFurnaceSightSeconds <= 6 && !trialDuel.state.arena.worldJob.skylineWarned,
    'the ground near town avoids the furnace warning');
  const gate = definition.steps[0].riderSafeWall;
  const car = trialDuel.course.worldAt(trialDuel.state.s, trialDuel.state.lateral);
  const gateLine = [{x:car.x, z:car.z},
    {x:gate.x - gate.through.x * 80, z:gate.z - gate.through.z * 80},
    {x:gate.x - gate.through.x * 25, z:gate.z - gate.through.z * 25},
    {x:gate.x + gate.through.x * 15, z:gate.z + gate.through.z * 15}];
  const gateDrive = driveAlongRoad(trialDuel, gateLine, pathLength(gateLine) - 1, 12000, 12, true);
  console.log('Clean plates gate approach:', JSON.stringify(gateDrive));
  assert.ok(gateDrive.along >= pathLength(gateLine) - 1, 'the clean plates car passes through the town gate');
  assert.equal(gateDrive.jolts.length, 0, 'the gate approach avoids jolts');
  assert.equal(trialDuel.state.arena.worldJob.tinTownGateRequested, true, 'the slow approach opens the gate');
  const arrival = driveToForge(trialDuel, definition.steps[0].destination.position);
  console.log('Clean plates forge arrival:', JSON.stringify(arrival));
  assert.ok(arrival.distance < 5 && Math.abs(arrival.speedMph) < 0.5, 'the clean plates car stops at the forge');
  assert.ok(arrival.done && arrival.fire.ember >= 30 && arrival.fire.ember < 70, 'the clean plates drive arrives alive');
  assert.equal(arrival.observedJoltCount, 0, 'the clean plates drive takes no jolts');
  assert.ok(!trialDuel.state.arena.worldJob.skylineWarned, 'the furnace sends no riders on the clean drive');
  const cleanStretches = [trialExit, trialOpening, trialShelter, trialCrossing, beyondCrossing, townward,
    finalApproach, nearTown, gateDrive, arrival];
  const measurement = {km:cleanStretches.reduce((sum, stretch) => sum + stretch.driven, 0) / 1000,
    minutes:cleanStretches.reduce((sum, stretch) => sum + stretch.ticks, 0) / 3600,
    rams:arrival.observedJoltCount, scoops:[], arrival:arrival.fire.ember,
    campAwake:!!trialDuel.state.arena.worldJob.job.stepState.campAwake};
  console.log('Clean plates measurement:', JSON.stringify(measurement));
}
const step = definition.steps[0], pickup = step.pickup.place.position;
// Cold loss is read from the actual carry step on ordinary ground.
{
  const carry = definition.steps[0];
  const view = {player:{position:carry.carStart}, speedKmh:0, safeKmh:Infinity, difficulty:'medium'};
  const result = stepCarry(carry, {loaded:true, ember:100}, view, 1);
  assert.ok(Math.abs(100 - result.state.ember - 100 / 900) < 1e-9, 'a full pot cools in fifteen minutes');
}
// The real carry step caps ordinary hits and applies Easy after the cap.
{
  const view = {player:{position:definition.steps[0].carStart}, speedKmh:0, safeKmh:Infinity, hitKmh:28, difficulty:'medium'};
  const hit = changes => stepCarry(definition.steps[0], {loaded:true, ember:100}, {...view, ...changes}, 0);
  assert.equal(hit({}).state.jolt, 6, 'a 28 km/h ram costs 6');
  assert.equal(hit({hitKmh:58}).state.jolt, 15, 'a 58 km/h ram reaches the cap');
  assert.equal(hit({hitKmh:58, difficulty:'easy'}).state.jolt, 7.5, 'Easy halves the capped hit');
  assert.equal(hit({severeHit:true, hitKmh:150}).state.jolt, 40, 'a severe fall or crash is capped at 40');
  assert.equal(hit({severeHit:true, hitKmh:150, difficulty:'easy'}).state.jolt, 20);
}
// Process impacts through the world job, including the previous-speed crash threshold.
{
  const step = definition.steps[0], car = {...step.carStart};
  const waitingWorld = createWorldJob(definition);
  const waitingState = {arena:{worldJob:waitingWorld}, weaponLoadout:[], s:0, lateral:0};
  const waitingDuel = {state:waitingState, seed:19, course:{def:{scablands:true},
    nearest:() => ({s:0, lateral:0}), at:() => ({heading:0})}};
  initializeWorldJob(waitingDuel, definition);
  Object.assign(waitingState, {opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'});
  Object.assign(waitingDuel, {emit:() => {}, _storyCallout:() => {}});
  waitingDuel.course.worldAt = () => car;
  const impact = ({lastKmh = 0, ram = 0, fall = false, fallKmh = 0, difficulty = 'medium'} = {}) => {
    waitingWorld.job.stepState = {loaded:true, ember:100, campAwake:true};
    waitingWorld.lastKmh = lastKmh;
    waitingWorld.riderHitKmh = ram;
    waitingState.scablandsLongFall = fall;
    waitingState.scablandsHitKmh = fallKmh;
    waitingState.cpuDifficulty = difficulty;
    stepWorldJob(waitingDuel, 0);
    return waitingWorld.job.stepState.jolt;
  };
  assert.equal(impact({ram:28}), 6, 'the real job charges for an 18 km/h excess');
  assert.equal(impact({ram:28, difficulty:'easy'}), 3);
  assert.equal(impact({lastKmh:80}), 15, '80 km/h is not over the crash threshold');
  assert.ok(Math.abs(impact({lastKmh:81}) - 21.9) < 1e-9, 'just over 80 km/h is a severe crash: it passes the ordinary cap of 15');
  assert.equal(impact({lastKmh:150}), 40, 'a crash to rest from over 80 km/h has the higher cap');
  assert.equal(impact({fall:true, fallKmh:150}), 40, 'a long fall has the higher cap');
  assert.equal(impact({fallKmh:150}), 15, 'a shorter fall keeps the ordinary cap');
  waitingDuel._scrape = () => {};
  waitingDuel._callout = () => {};
  for (const [drop, long] of [[2.9, false], [3.1, true]]) {
    waitingState.scablandsLongFall = false;
    waitingState._scablandsLanding = Math.sqrt(2 * GROUND.gravity * drop);
    scablandsLanded(waitingDuel, waitingState);
    assert.equal(waitingState.scablandsLongFall === true, long, 'the landing measures its own drop');
  }
  waitingState.cpuDifficulty = 'medium';
}
// The starting map tells Cinder's one known way without revealing other routes or dangers.
{
  const worldJob = {definition, job:createJob(definition), actors:[]};
  const result = worldMapWays({worldJob, car:LAND.yard, target:LAND.at('tin-town')});
  const markup = waysMarkup(result, 'Tin Town', createKnowledge(), {hotDelivery:true});
  assert.match(markup, /WHAT YOU KNOW/);
  assert.match(markup, /The East Road/);
  assert.match(markup, /The Ash Men hold the Girder Bridge\./);
  for (const way of result.ways.slice(1)) assert.ok(!markup.includes(way.name));
  assert.doesNotMatch(markup, /barricade|furnace|Pipe|salt pan/i);
}
// The map lists dangers only after the job's knowledge has recorded them.
{
  const worldJob = {definition, job:createJob(definition), actors:[]};
  const result = worldMapWays({worldJob, car:LAND.yard, target:LAND.at('tin-town')});
  const facts = jobFacts(worldJob), knowledge = createKnowledge();
  const barricade = facts.barricades[0], furnace = facts.furnaces.find(item => !item.hidden);
  assert.ok(barricade && furnace);
  let markup = waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true});
  assert.doesNotMatch(markup, /A barricade of|furnace watches/i);
  learn(knowledge, {car:barricade, barricades:[barricade]});
  markup = waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true});
  assert.match(markup, /A barricade of the Ash Men\./);
  assert.doesNotMatch(markup, /furnace watches/i);
  learn(knowledge, {car:furnace, furnaces:[furnace]});
  markup = waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true});
  assert.match(markup, /The furnace watches the land\./);
}
// Drive distinct parts of an actual way, without seeing a crossing.
{
  const worldJob = {definition, job:createJob(definition), actors:[]};
  const result = worldMapWays({worldJob, car:LAND.yard, target:LAND.at('tin-town')});
  const way = result.ways.find(item => item.id === 'scab-plates');
  const point = metres => sliceLine(way.points, metres, metres)[0];
  const knowledge = createKnowledge();
  for (let metres = 0; metres <= 200; metres += 10) learnDrivenWays(knowledge, result, point(metres));
  for (let metres = 190; metres >= 0; metres -= 10) learnDrivenWays(knowledge, result, point(metres));
  assert.ok(!knowledge.ways.has(way.id), 'repeating 200 metres does not discover the way');
  for (let metres = 10; metres <= 290; metres += 10) learnDrivenWays(knowledge, result, point(metres));
  assert.ok(!knowledge.ways.has(way.id), 'less than 300 metres stays hidden');
  for (let metres = 300; metres <= 310 && !knowledge.ways.has(way.id); metres += 10) learnDrivenWays(knowledge, result, point(metres));
  assert.ok(knowledge.ways.has(way.id), '300 metres of the way reveals it');
  assert.ok(waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true}).includes(way.name));
  const teleported = createKnowledge();
  learnDrivenWays(teleported, result, point(0));
  learnDrivenWays(teleported, result, point(400));
  assert.ok(!teleported.ways.has(way.id), 'a position jump does not count as driving');
}
// Screen updates cannot trace a crossing more than twice per second.
{
  const knowledge = createKnowledge(), schedule = {last: -Infinity};
  const result = {ways:[{id:'plates', crossings:[{id:'test-crossing'}]}]};
  const crossings = [{id:'test-crossing', x:0, z:0}];
  let traces = 0;
  for (let frame = 0; frame < 1200; frame++) {
    checkWayCrossings(schedule, frame / 120, knowledge, result, crossings, LAND.yard, null, () => { traces++; return false; });
  }
  assert.equal(traces, 20, 'ten seconds of screen updates make twenty crossing traces');
}

// Repeated screen updates and pauses do not advance discovery between simulation ticks.
{
  const crossings = [{id:'crossing', x:0, z:0}];
  const result = {ways:[{id:'plates', crossings:[{id:'crossing'}]}]};
  const drive = extraUpdates => {
    const knowledge = createKnowledge(), schedule = {last:-Infinity}, snapshots = [];
    for (let tick = 0; tick <= 1200; tick++) {
      const seconds = tick / 120;
      const car = {x:seconds, z:0};
      for (let update = 0; update < (extraUpdates && tick % 37 === 0 ? 8 : 1); update++) {
        checkWayCrossings(schedule, seconds, knowledge, result, crossings, car, null,
          point => point.x >= 4 && point.x <= 5);
      }
      if (tick % 120 === 0) snapshots.push([...knowledge.ways.keys()]);
    }
    return snapshots;
  };
  const first = drive(false), second = drive(true);
  assert.deepEqual(second, first, 'identical drives learn the same ways at each simulated second');
  assert.ok(first[5].includes('plates'), 'the visible crossing is actually learned');
}

// Seeing a real crossing adds its way and length to the player's map knowledge.
{
  const worldJob = {definition, job:createJob(definition), actors:[]};
  const result = worldMapWays({worldJob, car:LAND.yard, target:LAND.at('tin-town')});
  const crossings = getLandPicture().marks.crossings;
  const plates = result.ways.find(way => way.id === 'scab-plates');
  const crossing = crossings.find(item => plates.crossings.some(hit => hit.id === item.id));
  assert.ok(crossing, 'the plates way has a real crossing');
  const knowledge = createKnowledge();
  assert.equal(learnWayCrossings(knowledge, result, crossings, LAND.yard), false);
  assert.ok(!waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true}).includes(plates.name));
  assert.equal(learnWayCrossings(knowledge, result, crossings, crossing), true);
  assert.ok(knowledge.ways.has(plates.id));
  const markup = waysMarkup(result, 'Tin Town', knowledge, {hotDelivery:true});
  assert.ok(markup.includes(plates.name));
  assert.match(markup, /<em>[^<]+<\/em>/);
  assert.equal(learnWayCrossings(knowledge, result, crossings, crossing), false);
}
// The actual pause screen names the job and the land, including between steps.
{
  const views = {metric: () => '', action: () => '', time: () => '0:00', escapeHTML: String};
  const worldJob = {definition, job:{steps:[{what:'Carry the fire.'}], stepIndex:0}};
  const state = {arena:{mode:'world-job', worldJob}};
  assert.equal(arenaPauseScreen(state, views).description, 'Hot Delivery, the Scablands. Carry the fire.');
  worldJob.job.stepIndex = 1;
  assert.equal(arenaPauseScreen(state, views).description, 'Hot Delivery, the Scablands.');
  worldJob.definition = EVERBURN_JOBS[1];
  assert.equal(arenaPauseScreen(state, views).description, `${EVERBURN_JOBS[1].name}.`);
}
// Inspect the actual weapon bar as the loan changes and the job ends.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:definition}));
  duel.state.status = 'racing';
  function element() {
    const children = new Map(), attrs = new Map(), styles = new Map();
    return {dataset:{}, hidden:false, disabled:false, textContent:'', style:{getPropertyValue:k => styles.get(k) || '',
      setProperty:(k,v) => styles.set(k,String(v))}, classList:{toggle(){}}, append(){}, remove(){}, addEventListener(){},
      getBoundingClientRect:() => ({x:0,y:0,left:0,top:0,right:1280,bottom:800,width:1280,height:800}),
      setAttribute:(k,v) => attrs.set(k,String(v)), getAttribute:k => attrs.get(k) ?? null,
      querySelector(k) {if (!children.has(k)) children.set(k,element()); return children.get(k);},
      querySelectorAll(k) {
        if (!children.has(k)) children.set(k, k === '[data-combat-weapon]' ? WEAPON_IDS.map((id,slot) =>
          Object.assign(element(), {dataset:{combatWeapon:id,combatSlot:String(slot)}})) : k === '.combat-edge-cue' ?
          ['left','right'].map(side => Object.assign(element(), {dataset:{side}})) : []);
        return children.get(k);
      }};
  }
  const previous = globalThis.document, created = [];
  globalThis.document = {createElement() {const node = element(); created.push(node); return node;}};
  let hud;
  try {
    hud = createCombatHud({root:element(), app:{duel}});
    const slots = created[0].querySelectorAll('[data-combat-weapon]'), loan = created[3];
    const world = duel.state.arena.worldJob;
    for (const index of [0, 3]) {
      duel.state.weaponLoadout = ['crossbow','tesla','decoy','nitro'].slice(0,index).concat('flamethrower');
      world.activeLoan = 'flamethrower';
      hud.update(duel.state);
      const visible = [...slots,loan].filter(button => !button.hidden);
      assert.equal(visible.length, 4);
      const borrowed = visible.find(button => Number(button.dataset.combatSlot) === index);
      assert.equal(borrowed.dataset.combatWeapon, 'flamethrower');
      assert.equal(Number(borrowed.dataset.combatSlot), index);
    }
    world.activeLoan = null;
    hud.update(duel.state);
    assert.equal([...slots,loan].filter(button => !button.hidden).length, 4);
    duel.state.arena = null;
    duel.state.weaponLoadout = ['crossbow','tesla','decoy','nitro'];
    hud.update(duel.state);
    assert.equal(slots.filter(button => !button.hidden).length, 4);
  } finally {
    hud?.dispose();
    if (previous === undefined) delete globalThis.document; else globalThis.document = previous;
  }
}
// The real screen hides race-only readouts during a world job and restores them afterwards.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:definition}));
  const node = () => ({hidden:false, textContent:'', dataset:{}, style:{}, firstChild:{textContent:''},
    lastChild:{textContent:''}, classList:{toggle(){}}, setAttribute(){}});
  const ui = new Proxy({}, {get:(target, key) => target[key] ??= node()});
  const clock = {hidden:false};
  ui['race-time'].closest = () => clock;
  ui['race-position'].closest = () => ({hidden:false});
  ui['route-section'].closest = () => ({querySelector:() => ({textContent:''})});
  const text = (id, value) => {ui[id].textContent = String(value);};
  const app = {duel, player:{name:'Test'}};
  const update = createHudScreen({app, ui, text, time:String, credits:String,
    clamp:value => Math.max(0, Math.min(1, value)), routeMap:{update(){}}});
  duel.state.status = 'racing';
  update(duel.state);
  duel.onStoryCaption('Cinder has a line.', false, duel.state, 5);
  duel.state.paused = true;
  app.worldMapOpen = true;
  update(duel.state);
  assert.equal(ui['race-callout'].hidden, false, 'the caption remains visible while the map pauses the job');
  assert.equal(ui['callout-text'].textContent, 'Cinder has a line.');
  app.worldMapOpen = false;
  update(duel.state);
  assert.equal(ui['race-callout'].hidden, true, 'the ordinary pause screen hides the caption');
  duel.state.paused = false;
  assert.equal(clock.hidden, true, 'world jobs hide the race clock');
  assert.equal(ui['style-score-panel'].hidden, true, 'world jobs hide style points');
  const readout = {update:() => ({phase:'airborne', heightMeters:25, peakMeters:25, distanceMeters:10, durationSeconds:1})};
  presentJumpHeight(readout, duel.state, {duel}, ui, text);
  assert.equal(ui['jump-height-panel'].hidden, true, 'world jobs hide the jump readout in the air');
  const race = {...duel.state, arena:null};
  update(race);
  presentJumpHeight(readout, race, {duel}, ui, text);
  assert.equal(clock.hidden, false, 'the race clock returns outside a world job');
  assert.equal(ui['style-score-panel'].hidden, false, 'style points return outside a world job');
  assert.equal(ui['jump-height-panel'].hidden, false, 'the jump readout returns outside a world job');
  duel.featureFlags = {enabled: name => name === 'controls-setup'};
  const prompt = `Hold ${controlKey('car', 'interact')} to step out.`;
  duel._storyCallout(prompt);
  Object.assign(race, {callout: duel.state.callout, calloutTimer: duel.state.calloutTimer});
  update(race);
  assert.equal(ui['callout-text'].textContent, 'Hold F to step out.');
  const wheel = {id: 'Proof wheel', mapping: '', index: 0, connected: true};
  app.activePromptDevice = wheel;
  app._controllerFrame = [wheel];
  let bindings = {'car.interact': {kind: 'button', index: 4}};
  app.controllerSetup = {bindingsFor: () => bindings};
  update(race);
  assert.equal(ui['callout-text'].textContent, 'Hold wheel button 5 to step out.');
  bindings = {'car.interact': {kind: 'button', index: 7}};
  update(race);
  assert.equal(ui['callout-text'].textContent, 'Hold wheel button 8 to step out.');
  app._controllerFrame = [];
  update(race);
  assert.equal(ui['callout-text'].textContent, 'Hold F to step out.');
}
// The same live caption moves onto the map and returns to its original place.
{
  const next = {}, caption = {nextSibling:next};
  const parent = {insertBefore(node, sibling) {assert.equal(node, caption); assert.equal(sibling, next); node.parentNode = this;}};
  const map = {append(node) {assert.equal(node, caption); node.parentNode = this;}};
  caption.parentNode = parent;
  const original = moveMapCaption(caption, map);
  assert.equal(caption.parentNode, map);
  assert.equal(moveMapCaption(caption, map, original), null);
  assert.equal(caption.parentNode, parent);
}
// The drawn furnace and its sight share the named high ground north of the Steps.
{
  const crossing = LAND.at('the-steps'), watch = LAND.at('furnace-watch');
  const sighting = furnaceSighting({definition, job:{done:false}, actors:[]});
  assert.deepEqual(FURNACE_SKYLINE, watch);
  assert.equal(sighting.x, watch.x);
  assert.equal(sighting.z, watch.z);
  assert.ok(watch.z < crossing.z, 'the furnace stands north of the Steps');
  assert.ok(scablandsSurfaceHeightAt(watch.x, watch.z) > scablandsSurfaceHeightAt(crossing.x, crossing.z) + 25,
    'the furnace stands on high ground');
}
// The yard belongs only to jobs that request it, and its scene owns its meshes.
{
  const scene = createScablandsScene(new Course(SCABLANDS_VENUE, 19), {openMarks:[], loadAsset:async () => ({scene:new THREE.Group()})});
  const stateFor = jobDefinition => ({arena:{mode:'world-job', worldJob:{definition:jobDefinition, job:{steps:[],stepIndex:0}, actors:[]}}});
  syncScene(scene.group, stateFor(EVERBURN_JOBS[1]));
  assert.equal(scene.group.getObjectByName('Scrapdome yard on the land'), undefined);
  syncScene(scene.group, stateFor(definition));
  const yards = [];
  scene.group.traverse(node => {if (node.name === 'Scrapdome yard on the land') yards.push(node);});
  assert.equal(yards.length, 1);
  const yard = yards[0], meshes = [];
  yard.traverse(node => {if (node.isMesh) meshes.push(node);});
  assert.equal(meshes.length, 2);
  assert.equal(yard.position.x, LAND.yard.x);
  assert.equal(yard.position.z, LAND.yard.z);
  let disposed = false;
  meshes[0].geometry.addEventListener('dispose', () => {disposed = true;});
  syncScene(scene.group, stateFor(EVERBURN_JOBS[1]));
  assert.equal(scene.group.getObjectByName('Scrapdome yard on the land'), undefined);
  scene.dispose();
  assert.equal(disposed, true, 'the detached yard is disposed with the scene');
}
// Drive real cars through the job's own yard grid. Other jobs have no yard solids.
{
  const plan = yardPlan();
  const makeDuel = job => {
    const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
    duel.state.wastelandGateDiscovered = true;
    assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
      cpuDifficulty:'medium', opponents:[], job:{...job, seed:19}}), true);
    duel.state.countdown = 0;
    return duel;
  };
  const duel = makeDuel(definition), grid = duel.state.arena.worldJob.solidGrid;
  assert.equal(grid.yard.length, plan.solids.length);
  for (const [index, solid] of plan.solids.entries()) {
    const actual = grid.yard[index];
    for (const key of ['id', 'shape', 'x', 'z', 'halfX', 'halfZ', 'height']) assert.equal(actual[key], solid[key]);
    assert.equal(actual.heading, solid.heading ?? 0);
    assert.equal(actual.y, scablandsSurfaceHeightAt(actual.x, actual.z));
  }
  assert.equal(makeDuel(EVERBURN_JOBS[1]).state.arena.worldJob.solidGrid?.yard?.length ?? 0, 0);
  const cinder = definition.steps[0].pickup.figure.position;
  assert.equal(pushOutOfSolids(cinder.x + .1, cinder.z, 1, grid).hit?.id, 'hot-delivery-cinder');
  const ring = definition.steps[0].pickup.place.position;
  for (let ahead = -6; ahead <= 40; ahead += 1) {
    const x = ring.x + Math.sin(plan.gate.bearing) * ahead;
    const z = ring.z + Math.cos(plan.gate.bearing) * ahead;
    assert.equal(pushOutOfSolids(x, z, 1, grid).hit, null, 'the pickup ring and gate exit stay clear');
  }
  const world = duel.state.arena.worldJob, rider = world.actors[0];
  assert.ok(grid.cars.some(solid => solid.jobActor === rider));
  assert.equal(grid.movers.near(rider.position.x, rider.position.z, rider.position.x, rider.position.z, 2)
    .some(solid => solid.jobActor), false, 'a rider never pushes itself out of its own car');
  for (const health of [100, 0]) {
    rider.health = health;
    grid.setCars([rider]);
    assert.equal(pushOutOfSolids(rider.position.x + .1, rider.position.z, 1, grid, rider.position.y).hit?.jobActor, rider,
      'a waiting car and its wreck stay solid');
  }

  // Sweep the real player into a stopped rider, without a scripted drive.
  {
    const d = makeDuel(definition), w = d.state.arena.worldJob, a = w.actors[0];
    const at = roadPointFrom(ROAD_NET.road('east-road'), LAND.yard.x, LAND.yard.z, 500);
    a.position = {x:at.x, y:scablandsSurfaceHeightAt(at.x, at.z), z:at.z};
    a.heading = 0;
    w.solidGrid.setCars([a]);
    w.job.stepState = {loaded:true, ember:100};
    const from = d.course.nearest(at.x, at.z - 12), to = d.course.nearest(at.x, at.z + 12);
    placeActor(d, d.state, {s:to.s, lateral:to.lateral,
      headingError:wrapHeading(-d.course.at(to.s).heading)}, 30 / 1.609344);
    d.state.prevS = from.s; d.state.prevLateral = from.lateral;
    w.lastKmh = 30;
    d._staticContacts(d.state, true);
    const end = d.course.worldAt(d.state.s, d.state.lateral);
    assert.ok(end.z < at.z - 2.2, 'the sweep stops before the rider instead of crossing it');
    assert.ok(w.carContacts?.some(hit => hit.actor === a));
    stepWorldJob(d, 0);
    assert.equal(w.job.stepState.joltCount, 1, 'solid contact and the ram charge once together');
    placeActor(d, d.state, {s:to.s, lateral:to.lateral,
      headingError:wrapHeading(-d.course.at(to.s).heading)}, 30 / 1.609344);
    d.state.prevS = from.s; d.state.prevLateral = from.lateral;
    w.lastKmh = 30;
    d._staticContacts(d.state, true);
    stepWorldJob(d, 0);
    assert.equal(w.job.stepState.joltCount, 1, 'continued solid contact does not repeat the ram');
  }
  const run = (target, bearing) => {
    const d = makeDuel(definition), direction = {x:Math.sin(bearing), z:Math.cos(bearing)};
    const start = {x:target.x - direction.x * 14, z:target.z - direction.z * 14};
    const at = d.course.nearest(start.x, start.z);
    placeActor(d, d.state, {s:at.s, lateral:at.lateral,
      headingError:wrapHeading(bearing - d.course.at(at.s).heading)}, 30 / 1.609344);
    d.state.countdown = 0;
    for (let i = 0; i < 240; i++) { d.setInput({throttle:1}); d.step(1 / 60); }
    const end = d.course.worldAt(d.state.s, d.state.lateral);
    return (end.x - target.x) * direction.x + (end.z - target.z) * direction.z;
  };
  const wall = plan.solids.find(solid => solid.id.startsWith('yard-wall-'));
  const wallBearing = Math.atan2(wall.x, wall.z);
  assert.ok(run(wall, wallBearing) < 0, 'the car stops at a wall sheet');
  const tower = plan.solids.find(solid => solid.id === 'yard-gate-tower-a');
  assert.ok(run(tower, plan.gate.bearing) < 0, 'the car stops at a gate tower');
  assert.ok(run(cinder, plan.gate.bearing) < 0, 'the real car cannot drive through Cinder');

  assert.equal(plan.openings.length, 6);
  for (const opening of plan.openings) {
    const target = {x:Math.sin(opening.bearing) * plan.radius, z:Math.cos(opening.bearing) * plan.radius};
    assert.ok(run(target, opening.bearing) > 3, `the car passes the ${opening.id} opening`);
  }
}
// Cinder uses her crew model, stands on the ground and leaves view after the loaded car drives away.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
  const source = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial());
  body.position.y = 1.4; body.name = 'cinder-near'; source.add(body);
  const farModel = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  farModel.name = 'cinder-far'; source.add(farModel);
  const requested = [];
  const scene = createScablandsScene(duel.course, {openMarks:[], loadAsset:async path => {
    requested.push(path); return {scene:path.endsWith('/crew/cinder.glb') ? source : new THREE.Group()};
  }});
  syncScene(scene.group, duel.state);
  const figure = scene.group.getObjectByName('Cinder at the yard gate');
  assert.equal(figure.visible, true);
  assert.equal(figure.children.length, 0, 'the yard holds her place while her own model loads');
  await figure.userData.modelReady;
  assert.ok(requested.includes('/assets/models/wasteland/crew/cinder.glb'));
  assert.equal(figure.getObjectByName('Cinder crew model'), source);
  figure.updateWorldMatrix(true, true);
  assert.equal(farModel.visible, false, 'the distant detail does not overlap Cinder');
  const bounds = new THREE.Box3().setFromObject(body);
  assert.ok(Math.abs(bounds.min.y - scablandsSurfaceHeightAt(pickup.x, pickup.z)) < .05);
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 1.7) < .001);
  assert.ok(Math.hypot(pickup.x-step.braziers[0].position.x, pickup.z-step.braziers[0].position.z) >= 1.5);
  const cinderPosition = step.pickup.figure.position;
  assert.ok(Math.abs(wrapHeading(figure.rotation.y - Math.atan2(step.carStart.x-cinderPosition.x, step.carStart.z-cinderPosition.z))) < 1e-9);
  assert.deepEqual(figure.children.map(child => child.uuid), [source.uuid], 'the yard draws only Cinder’s own model');
  duel.state.arena.worldJob.job.stepState.loaded = true;
  const far = {x:pickup.x + 100, z:pickup.z};
  const at = duel.course.nearest(far.x, far.z);
  placeActor(duel, duel.state, {s:at.s, lateral:at.lateral, headingError:0}, 0);
  syncScene(scene.group, duel.state);
  assert.equal(figure.visible, false, 'Cinder is hidden once the loaded car is 60 m away');
  scene.dispose();
}
// Start the salt-pan measurement from the real pickup and yard gate.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true, 'story-everburn':true}});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
  duel.state.countdown = 0;
  assert.ok(driveToCinder(duel, pickup).loaded, 'the salt-pan driver collects the actual pot');
  stopScoutForProof(duel);
  const yardExit = driveThroughYardGate(duel, yardPlan().gate);
  assert.ok(yardExit.along >= 20, 'the salt-pan driver leaves through the gate');
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'salt-pan');
  const route = routeFor(way.legs, {start:LAND.yard, destination:LAND.at('tin-town')});
  const gate = yardPlan().gate;
  const car = duel.course.worldAt(duel.state.s, duel.state.lateral);
  const approach = [{x:car.x, z:car.z},
    {x:gate.x + Math.sin(gate.bearing) * 200, z:gate.z + Math.cos(gate.bearing) * 200},
    sliceLine(route, 350, 351).at(-1)];
  const join = driveAlongRoad(duel, approach, pathLength(approach) - 1, 12000, 20);
  console.log('Salt-pan join:', JSON.stringify(join));
  assert.ok(join.along >= pathLength(approach) - 1, 'the car joins the salt road outside the yard');
  const opening = driveMeasuredStretches(duel, route, [500, 1000, 1500], 100 / 1.609344, true);
  console.log('Salt-pan opening:', JSON.stringify(opening));
  assert.equal(opening.reachedAll, true, 'the car reaches each opening stretch on the salt-pan way');
  assert.ok(opening.stretches.every(stretch => stretch.maxDistance < 30), 'the car follows the real way');
  assert.ok(opening.stretches.slice(1).every(stretch => stretch.fastRoadSpeedTicks / stretch.ticks > 0.95),
    'the car holds road speed on the clear opening');
  assert.equal(opening.stretches.at(-1).ember, duel.state.arena.worldJob.job.stepState.ember,
    'the drive records the actual pot');
  // Keep the same road speed for the remaining route. Do not tune the
  // driver to produce a particular ember value.
  const townGate = definition.steps[0].riderSafeWall;
  const gateAlong = nearestOnLine(route, townGate.x, townGate.z).along;
  const ends = [];
  for (let along = 2000; along < gateAlong - 150; along += 500) ends.push(along);
  ends.push(Math.min(pathLength(route) - 1, gateAlong - 150));
  const remaining = driveMeasuredStretches(duel, route, ends, 100 / 1.609344, true);
  const stretches = [join, ...opening.stretches, ...remaining.stretches];
  const pipePeakKmh = Math.max(...stretches.map(item => item.pipePeakSpeedMph)) * 1.609344;
  assert.ok(pipePeakKmh > 0 && pipePeakKmh <= 40,
    'the real car stays within the Pipe speed limit');
  let arrival = null;
  if (remaining.reachedAll) {
    const car = duel.course.worldAt(duel.state.s, duel.state.lateral);
    const gateLine = [{x:car.x, z:car.z},
      {x:townGate.x - townGate.through.x * 80, z:townGate.z - townGate.through.z * 80},
      {x:townGate.x - townGate.through.x * 25, z:townGate.z - townGate.through.z * 25},
      {x:townGate.x + townGate.through.x * 15, z:townGate.z + townGate.through.z * 15}];
    const gateDrive = driveAlongRoad(duel, gateLine, pathLength(gateLine) - 1, 12000, 12, true);
    stretches.push(gateDrive);
    if (gateDrive.along >= pathLength(gateLine) - 1) arrival = driveToForge(duel, step.destination.position);
  }
  const pot = duel.state.arena.worldJob.job.stepState;
  const measurement = {kilometres:(yardExit.driven + stretches.reduce((sum, item) => sum + item.driven, 0) + (arrival?.driven || 0)) / 1000,
    minutes:(yardExit.ticks + stretches.reduce((sum, item) => sum + item.ticks, 0) + (arrival?.ticks || 0)) / 3600,
    rams:stretches.flatMap(item => item.jolts).filter(jolt => jolt.riders.length > 0).length,
    jolts:stretches.reduce((sum, item) => sum + item.jolts.length, 0) + (arrival?.jolts.length || 0),
    scoops:pot.scoopedBraziers || [], arrival:arrival?.done ? arrival.fire.ember : null,
    ember:pot.ember, campAwake:!!pot.campAwake, pipePeakKmh, reachedAll:remaining.reachedAll, last:remaining.stretches.at(-1), forge:arrival};
  console.log('Salt-pan measurement:', JSON.stringify(measurement));
  assert.equal(measurement.ember, pot.ember, 'the measurement reads the real pot');
  assert.equal(measurement.jolts, arrival?.observedJoltCount ?? pot.joltCount ?? 0,
    'the measurement accounts for the real jolts');
  // Re-recorded from 6 for WASH-SAND-SEEN-ALWAYS (rule 18): the firm road reaches the drawn edge, so the drive spends
  // 110 more ticks on it at the Salt Road join and meets the salt riders once more; every other assertion holds.
  assert.equal(measurement.rams, 7, 'the unchanged road-line drive meets the new salt riders seven times');
  assert.equal(measurement.ember, 0, 'the unchanged road-line drive loses its fire to the salt riders');
  assert.equal(measurement.arrival, null, 'an out pot cannot be delivered');
  assert.ok(remaining.reachedAll && arrival?.done === false, 'the unchanged drive reaches the forge with an out pot');
  if (arrival) assert.ok(arrival.distance < 5 && Math.abs(arrival.speedMph) < 0.5, 'an arrival stops at the forge');
  else assert.equal(measurement.arrival, null, 'a stuck drive is not recorded as an arrival');

}

// The real job opens the gate for an approaching car.
{
  const world = createWorldJob(definition), events = [], gate = step.riderSafeWall;
  const state = {arena:{mode:'world-job', worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {x:gate.x, z:gate.z + 30};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => ({...car, y:scablandsSurfaceHeightAt(car.x, car.z)})},
    emit:event => events.push(event), _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  const door = world.solidGrid.townGate[0];
  assert.equal(door.id, 'hot-delivery-town-door');
  assert.equal(pushOutOfSolids(gate.x, gate.z, 1, world.solidGrid).hit?.id, door.id,
    'the closed door blocks the opening');
  const scene = createScablandsScene(new Course(SCABLANDS_VENUE, 19), {openMarks:[], loadAsset:async () => ({scene:new THREE.Group()})});
  const drawnDoor = scene.group.getObjectByName('Hot Delivery town gate door');
  syncScene(scene.group, state);
  assert.equal(drawnDoor.visible, true, 'the closed door is drawn');
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const tick = (seconds = .01) => stepWorldJob(duel, seconds);
  tick();
  assert.notEqual(world.tinTownGateRequested, true, 'a distant car does not request the gate');
  car = {x:gate.x, z:gate.z + 10};
  state.speedMph = 30 / 1.609344;
  state.onFoot = true;
  tick();
  assert.notEqual(world.tinTownGateRequested, true, 'a person does not request the gate');
  state.onFoot = false;
  tick();
  assert.equal(world.tinTownGateRequested, true);
  assert.equal(pushOutOfSolids(gate.x, gate.z, 1, world.solidGrid).hit?.id, door.id,
    'the door still blocks the opening as it starts to swing');
  const checkDoor = () => {
    syncScene(scene.group, state);
    scene.group.updateMatrixWorld(true);
    const at = drawnDoor.getWorldPosition(new THREE.Vector3()), solid = world.solidGrid.townGate[0];
    assert.ok(Math.hypot(at.x - solid.x, at.z - solid.z) < 1e-8, 'drawing and solid share the hinge');
    assert.ok(Math.abs(at.y - 1.5 - solid.minY) < 1e-8);
    assert.ok(Math.abs(solid.heading - Math.PI - drawnDoor.rotation.y) < 1e-8);
    assert.equal(pushOutOfSolids(solid.x + .1, solid.z, 1, world.solidGrid).hit?.id, door.id,
      'the moving leaf remains solid');
  };
  tick(.74); checkDoor();
  assert.ok(Math.abs(drawnDoor.rotation.y - Math.PI / 4) < 1e-8, 'half open after .75 seconds');
  tick(.75); checkDoor();
  assert.notEqual(pushOutOfSolids(gate.x, gate.z, 1, world.solidGrid).hit?.id, door.id);
  assert.equal(drawnDoor.visible, true);
  assert.equal(drawnDoor.rotation.y, Math.PI / 2, 'the door swings clear after 1.5 seconds');
  assert.ok(SOUND_BANK['world.tintown.gate']?.layers.length);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.tintown.gate').length, 1);
  car = {x:gate.x, z:gate.z - 30};
  tick(1.5); checkDoor();
  assert.equal(drawnDoor.rotation.y, Math.PI / 2, 'the gate stays open after the car leaves the 20 m area');
  state.onFoot = true;
  tick(1.5); checkDoor();
  assert.equal(drawnDoor.rotation.y, Math.PI / 2, 'getting out of the car leaves the gate open');
  assert.notEqual(pushOutOfSolids(gate.x, gate.z, 1, world.solidGrid).hit?.id, door.id);
  state.onFoot = false;
  car = {x:gate.x, z:gate.z + 10};
  tick(1.5); checkDoor();
  assert.equal(drawnDoor.rotation.y, Math.PI / 2, 'the returning car finds the gate still open');
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.tintown.gate').length, 1,
    'leaving, getting out and returning never start another swing');
  scene.dispose();
}
// A stopped car in the gateway is not pushed by the opening leaf.
{
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
  const world = duel.state.arena.worldJob, gate = step.riderSafeWall;
  world.job.stepState = {loaded:true, ember:100};
  duel.state.countdown = 0;
  // On the approach side of the closed leaf, inside the gateway and clear of its solid.
  const at = duel.course.nearest(gate.x, gate.z + 3);
  placeActor(duel, duel.state, {s:at.s, lateral:at.lateral,
    headingError:wrapHeading(-duel.course.at(at.s).heading)}, 0);
  const before = duel.course.worldAt(duel.state.s, duel.state.lateral);
  duel._staticContacts(duel.state, true);
  const parked = duel.course.worldAt(duel.state.s, duel.state.lateral);
  assert.ok(Math.hypot(parked.x - before.x, parked.z - before.z) < 1e-8,
    'the full car fits in the gateway before the door starts moving');
  for (let i = 0; i < 100; i++) {
    stepWorldJob(duel, 1 / 60);
    duel._staticContacts(duel.state, true);
    const after = duel.course.worldAt(duel.state.s, duel.state.lateral);
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 1e-8,
      'the opening door never moves a car standing in the gateway');
    if (i === 20) duel.state.onFoot = true;
  }
  assert.equal(world.tinTownGateProgress, 1, 'the swing finishes even when the driver gets out');
}
// The real job records the delivered fire and sounds the forge when the ember lands.
{
  assert.ok(SOUND_BANK['world.forge.catch']?.layers.length);
  assert.equal(step.arrivalHold.catchAt, FORGE.times.lit);
  const flameHeights = [];
  for (const [ember, grade, pay] of [[70, 'bright', 120], [1, 'barely', 50]]) {
    const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
    duel.state.wastelandGateDiscovered = true;
    assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
      cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
    const state = duel.state, world = state.arena.worldJob, bay = step.destination.position;
    const at = duel.course.nearest(bay.x, bay.z);
    placeActor(duel, state, {s:at.s, lateral:at.lateral, headingError:0}, 0);
    world.job.stepState = {loaded:true, ember, triggeredLines:step.sayNear.map(cue => `near:${cue.lineId}`)};
    const events = [], emit = duel.emit.bind(duel);
    duel.emit = event => {events.push(event); emit(event);};
    const scene = createScablandsScene(duel.course, {openMarks:[], loadAsset:async () => ({scene:new THREE.Group()})});
    const flame = scene.group.getObjectByName('Hot Delivery forge fire');
    const pot = scene.group.getObjectByName('Hot Delivery pot transfer');
    syncScene(scene.group, state);
    assert.equal(flame.visible, false, 'the forge is cold before delivery');
    assert.equal(pot.visible, false);
    stepWorldJob(duel, 0);
    assert.deepEqual(world.forgeFire, {ember, grade});
    assert.equal(world.job.done, false, 'the job waits for the forge');
    assert.equal(world.arrivalHold.elapsed, 0);
    const arrivalHud = worldHudModel({worldJob:world});
    assert.equal(arrivalHud.line, 'Delivered. The forge takes the fire.');
    assert.equal(arrivalHud.ember.value, ember, 'the gauge shows the ember that arrived');
    assert.equal(events.filter(event => event.arenaTell?.cue === 'world.forge.catch').length, 0);
    // The forge and its crane (src/world/forge-look.js, 16 November 2026) replace the plain flame and the flying pot. The pot stands where it
    // stood on the car until the hook has it, is lifted off, is carried to the hearth and tipped, and only then does the forge catch.
    const where = object => { scene.group.updateMatrixWorld(true); return object.getWorldPosition(new THREE.Vector3()); };
    syncScene(scene.group, state);
    assert.equal(pot.visible, true, 'the pot leaves the car');
    const from = where(pot);
    assert.ok(Math.hypot(from.x - bay.x, from.z - bay.z) < 4, 'and stands at the back of the stopped car');
    // While the job holds, the crane keeps the job's own count and nothing else (reviewers found twice that it could run ahead of the job on
    // the scene's clock: through a pause, and whenever the count stood still). So the scene's clock alone moves nothing, paused or not.
    animateScene(scene.group, 2);
    assert.ok(where(pot).distanceTo(from) < 1e-6, 'the crane does not move while the job’s count stands still');
    state.paused = true; syncScene(scene.group, state); animateScene(scene.group, 4);
    assert.ok(where(pot).distanceTo(from) < 1e-6, 'a paused game holds the crane still');
    state.paused = false;
    // The job's count is set here by hand, as the job itself sets it a step at a time (proved further down).
    const holdAt = seconds => { world.arrivalHold.elapsed = seconds; syncScene(scene.group, state); animateScene(scene.group, 4 + seconds); };
    holdAt(3);
    assert.equal(pot.visible, true);
    assert.ok(where(pot).distanceTo(from) > .1, 'the pot moves toward the forge');
    assert.ok(where(pot).y > from.y + 1, 'the pot is lifted off the car');
    assert.equal(flame.visible, false, 'the forge stays cold until the ember is tipped into it');
    holdAt(4.9);
    assert.equal(flame.visible, false, 'and is still cold a tenth of a second before the cue');
    holdAt(6);
    assert.equal(flame.visible, true, 'a flame shows within a second of the cue at five seconds, whatever the ember');
    holdAt(8.9);
    const hearth = forgePlan().hearth, over = where(pot);
    assert.ok(Math.hypot(over.x - hearth.x, over.z - hearth.z) < .5, 'the transfer ends over the hearth');
    assert.equal(flame.visible, true, 'and the forge has caught');
    // After the hold the fire burns on under the results by the scene's own clock.
    const held = world.arrivalHold; world.arrivalHold = null; syncScene(scene.group, state);
    animateScene(scene.group, 26);
    flameHeights.push(flame.scale.y);
    world.arrivalHold = held; held.elapsed = 0;
    const fire = where(flame);
    assert.ok(Math.hypot(fire.x - hearth.x, fire.z - hearth.z) < 1, 'the fire burns in the hearth');
    for (const id of ['tin-town-forge', 'tin-town-crane', 'tin-town-anvil']) assert.ok(SCABLANDS_SOLIDS.some(solid => solid.id === id), `${id} is solid`);
    // Each stands square to the land (heading 0), so its nearest point to the bay's middle is found a side at a time.
    assert.ok(forgePlan().solids.every(solid => Math.hypot(Math.max(0, Math.abs(solid.x - bay.x) - solid.halfX), Math.max(0, Math.abs(solid.z - bay.z) - solid.halfZ)) > step.radius + .5), 'and none of them stands in the bay');
    state.status = 'racing';
    state.paused = true;
    duel.step(1 / 60);
    assert.equal(world.arrivalHold.elapsed, 0, 'pausing stops the hold');
    state.paused = false;
    const armor = state.armor, before = {...world.emberResult}, place = {s:state.s, lateral:state.lateral};
    const rider = world.actors.find(actor => actor.id === step.waitingActors[0].id);
    const home = step.waitingActors[0].start.position;
    rider.position = {...home, x:home.x + 30};
    rider.returningToPost = true;
    const riderBefore = {...rider.position};
    state.scablandsHitKmh = 200;
    world.riderHitKmh = 200;
    duel.setInput({throttle:1, steer:1, boost:true});
    assert.equal(duel.fireWeapon('flamethrower'), false, 'weapons cannot fire during the hold');
    for (let i = 0; i < 294; i++) duel.step(1 / 60);
    assert.equal(events.filter(event => event.arenaTell?.cue === 'world.forge.catch').length, 0);
    for (let i = 0; i < 6; i++) duel.step(1 / 60);
    assert.equal(events.filter(event => event.arenaTell?.cue === 'world.forge.catch').length, 1);
    for (let i = 0; i < 234; i++) duel.step(1 / 60);
    assert.equal(world.job.done, false, 'the job is still in progress at 8.9 seconds');
    assert.equal(state.speedMph, 0);
    assert.deepEqual({s:state.s, lateral:state.lateral}, place);
    assert.equal(state.armor, armor);
    assert.deepEqual(world.emberResult, before);
    const heldHud = worldHudModel({worldJob:world});
    assert.equal(heldHud.line, 'Delivered. The forge takes the fire.');
    assert.equal(heldHud.ember.value, ember, 'the gauge keeps the delivered ember during the hold');
    assert.notDeepEqual(rider.position, riderBefore, 'a retreating rider continues home');
    for (let i = 0; i < 6; i++) duel.step(1 / 60);
    assert.equal(world.job.done, true, 'the job ends at 9.0 seconds');
    assert.deepEqual(world.emberResult, before);
    assert.equal(world.emberResult.pay, pay, 'the hold keeps the delivery payment');
    scene.dispose();
    const catches = events.filter(event => event.arenaTell?.cue === 'world.forge.catch');
    assert.equal(catches.length, 1);
    assert.deepEqual(catches[0].arenaTell.position, bay);
  }
  assert.ok(flameHeights[0] > flameHeights[1], 'a bright delivery catches more strongly and quickly');
  // The forge's solids are in the land for every job. No place, start or path point of any Everburn job, board job or gas run stands
  // inside one, or within 1 m of one (a reviewer asked for this to be shown, not assumed).
  {
    const solids = forgePlan().solids, seen = new Set(), found = [];
    const walk = node => {
      if (!node || typeof node !== 'object' || seen.has(node)) return;
      seen.add(node);
      // The new job's hearth names the fire inside the solid forge. Its usable
      // standing places are checked by job 2's own clearance/relight suite.
      if (node.id === 'town-hearth') return;
      if (node.id === 'hearth-front') {
        assert.equal(pushOutOfSolids(node.position.x,node.position.z,.55).hit,null,
          'the new hearth approach fits the existing fighter');
        const fire=EVERBURN_JOBS[1].steps[0].hearth.position;
        assert(Math.hypot(node.position.x-fire.x,node.position.z-fire.z)<=3,
          'the usable hearth approach is inside the designed three-metre relight range');
        return;
      }
      const point = node.position ?? node;
      if (Number.isFinite(point?.x) && Number.isFinite(point?.z)) found.push({id: node.id ?? '(a point)', x: point.x, z: point.z});
      for (const value of Array.isArray(node) ? node : Object.values(node)) walk(value);
    };
    walk([EVERBURN_JOBS, EVERBURN_SIDE_JOBS, gasRunPaths(LAND)]);
    assert.ok(found.length > 100, `the walk found the jobs' places (${found.length})`);
    for (const point of found) for (const solid of solids)
      assert.ok(Math.abs(point.x - solid.x) > solid.halfX + 1 || Math.abs(point.z - solid.z) > solid.halfZ + 1, `${point.id} stands clear of ${solid.id}`);
  }
  // The crane keeps the job's own count of its hold, not the wall clock, so the ember lands with the cue.
  {
    const forge = createForge({documentLike: null}), bay = step.destination.position;
    forge.animate(0); forge.deliver({x: bay.x, y: 1, z: bay.z}, 'bright', 1, 0); forge.hold(0, false);
    forge.hold(4.9, false); forge.animate(.01);
    assert.equal(forge.lit, false, 'the ember has not landed at 4.9 s of the hold');
    forge.hold(5, false); forge.animate(.02);
    assert.equal(forge.lit, true, 'and has landed at 5.0 s');
    forge.hold(5, true); forge.animate(30);
    assert.equal(forge.phase, 'pour', 'a pause holds the crane where it was, however long it lasts');
    forge.dispose();
  }
}
// The bed route reaches the Wash scoop, then passes beneath the bridge on the lower floor.
{
  const way = HOT_DELIVERY_WAYS.find(item => item.id === 'river-bed');
  const route = routeFor(way.legs, {start:LAND.yard, destination:LAND.at('tin-town')});
  const wash = step.braziers.find(item => item.id === 'wash-brazier').position;
  const bridge = LAND.at('girder-bridge');
  const washHit = nearestOnLine(route, wash.x, wash.z), passage = LAND.at('girder-bed-passage');
  const bridgeHit = nearestOnLine(route, passage.x, passage.z);
  assert.ok(washHit.distance < 1 && bridgeHit.distance < 1 && washHit.along < bridgeHit.along);
  const a = LAND.at('girder-bed-approach');
  const heading = Math.atan2(passage.x - a.x, passage.z - a.z);
  const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
    cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
  const state = duel.state, world = state.arena.worldJob;
  const washStart = {x:wash.x - 15 * Math.sin(heading), z:wash.z - 15 * Math.cos(heading)};
  const washAt = duel.course.nearest(washStart.x, washStart.z);
  placeActor(duel, state, {s:washAt.s, lateral:washAt.lateral,
    headingError:wrapHeading(heading - duel.course.at(washAt.s).heading)}, 10 / 1.609344);
  state.countdown = 0;
  world.job.stepState = {loaded:true, ember:30};
  for (let i = 0; i < 900 && !world.job.stepState.scoopedBraziers?.includes('wash-brazier'); i++) {
    const point = duel.course.worldAt(state.s, state.lateral);
    const distance = Math.hypot(point.x - wash.x, point.z - wash.z);
    duel.setInput(distance > 7 ? {throttle:0.2, brake:0} : {throttle:0, brake:1});
    duel.step(1 / 60);
  }
  assert.ok(world.job.stepState.scoopedBraziers?.includes('wash-brazier'), 'the car reaches and scoops at the Wash');
  const start = {x:passage.x - Math.sin(heading) * 35, z:passage.z - Math.cos(heading) * 35};
  const at = duel.course.nearest(start.x, start.z);
  placeActor(duel, state, {s:at.s, lateral:at.lateral,
    headingError:wrapHeading(heading - duel.course.at(at.s).heading)}, 25 / 1.609344);
  state.countdown = 0;
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  let passed = false, closest = Infinity, last;
  for (let i = 0; i < 900; i++) {
    duel.setInput({throttle:0.4, brake:0}); duel.step(1 / 60);
    const point = duel.course.worldAt(state.s, state.lateral), floors = [];
    const along = (point.x - passage.x) * Math.sin(heading) + (point.z - passage.z) * Math.cos(heading);
    closest = Math.min(closest, Math.hypot(point.x - bridge.x, point.z - bridge.z));
    last = {point, along, height:state.groundHeight, floors};
    if (scablandsFloorsAt(point.x, point.z, floors) === 2 && along > 5 && state.groundHeight < floors[0] - 2) passed = true;
  }
  assert.ok(passed, `the car drives under the bridge on the river floor: ${JSON.stringify({closest,last})}`);
}
// The actual job update measures speed on the Pipe's deck, not the bed below.
{
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const pipe = LAND.at('the-pipe');
  let car = {x:pipe.x, z:pipe.z, y:scablandsSurfaceHeightAt(pipe.x, pipe.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}), at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const tick = kmh => {state.speedMph = kmh / 1.609344; stepWorldJob(duel, 1 / 120); return world.pipeDeck;};
  assert.deepEqual(tick(40), {onDeck:true, tooFast:false});
  assert.deepEqual(tick(41), {onDeck:true, tooFast:true});
  assert.ok(state.knock, 'speeding starts a sideways slide');
  state.knock = null;
  const floors = [];
  assert.equal(scablandsFloorsAt(pipe.x, pipe.z, floors), 2);
  car = {...car, y:floors[1]};
  assert.deepEqual(tick(60), {onDeck:false, tooFast:false}, 'the bed is not the deck');
  car = {x:step.carStart.x, z:step.carStart.z, y:scablandsSurfaceHeightAt(step.carStart.x, step.carStart.z)};
  assert.deepEqual(tick(60), {onDeck:false, tooFast:false}, 'other roads are not the Pipe');
}
// Drive the real car along the Pipe with the pot loaded at each speed.
{
  const pipe = LAND.at('the-pipe');
  const road = ROAD_NET.nearest(pipe.x, pipe.z);
  const points = road.road.points, a = points[road.index], b = points[road.index + 1];
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  const drive = kmh => {
    const duel = new Duel({seed:19, featureFlags:{'hidden-road':true, arsenal:true}});
    duel.state.wastelandGateDiscovered = true;
    assert.equal(duel.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:19,
      cpuDifficulty:'medium', opponents:[], job:{...definition, seed:19}}), true);
    const state = duel.state, world = state.arena.worldJob;
    const at = duel.course.nearest(pipe.x, pipe.z);
    placeActor(duel, state, {s:at.s, lateral:at.lateral,
      headingError:wrapHeading(heading - duel.course.at(at.s).heading)}, kmh / 1.609344);
    state.countdown = 0;
    world.job.stepState = {loaded:true, ember:100, campAwake:true};
    let maxAcross = 0, highestAir = 0;
    const falls = [];
    duel.onChange((s, event) => {
      if (event.scablandsHit?.kind === 'fall' && event.scablandsHit.player) falls.push(event.scablandsHit);
    });
    let emberBeforeLanding, emberAfterLanding;
    for (let i = 0; i < (kmh === 50 ? 600 : 150); i++) {
      duel.setInput({throttle:0});
      const previousFalls = falls.length, previousEmber = world.job.stepState.ember;
      duel.step(1 / 60);
      if (falls.length > previousFalls) { emberBeforeLanding = previousEmber; emberAfterLanding = world.job.stepState.ember; }
      const point = duel.course.worldAt(state.s, state.lateral);
      highestAir = Math.max(highestAir, state.airHeight || 0);
      maxAcross = Math.max(maxAcross, Math.abs((point.x - pipe.x) * Math.cos(heading) - (point.z - pipe.z) * Math.sin(heading)));
    }
    return {maxAcross, highestAir, falls, emberBeforeLanding, emberAfterLanding};
  };
  const slow = drive(35), fast = drive(50);
  assert.ok(slow.maxAcross < 3.6, 'a car below 40 km/h stays on the Pipe');
  assert.ok(fast.maxAcross > 3.6, 'a faster car slides off the Pipe');
  assert.ok(fast.highestAir > 3, 'the fast car leaves the deck above the bed');
  assert.equal(slow.falls.length, 0, 'the slow car does not fall');
  assert.equal(fast.falls.length, 1, 'the fast car takes one landing hit');
  assert.ok(fast.falls[0].drop > 2, 'the hit measures the real fall');
  assert.ok(fast.emberAfterLanding < fast.emberBeforeLanding, 'the landing jolts the pot');
}
// Furnace riders use the road riders' meeting speed and back off after one hit.
{
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const point = LAND.between('yard', 'the-steps', .4);
  const car = {...point, y:scablandsSurfaceHeightAt(point.x, point.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  world.skylineWarned = true;
  stepWorldJob(duel, 0);
  const riders = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  const cacheSight = values => riders.forEach((rider, index) => {
    rider.roadVisible = values[index];
    rider.sightWait = .25;
  });
  world.skylineSight = {visible:false, seenSeconds:8};
  world.sightStep = 1;
  world.furnaceLostSightSeconds = 4.9;
  cacheSight([false, true]);
  stepWorldJob(duel, .1);
  assert.equal(world.furnaceLostSightSeconds, 0, 'the second rider keeps the chase alive without the watch');
  assert.equal(world.furnaceRidersReturning, undefined);
  world.skylineSight = {visible:true, seenSeconds:8};
  world.sightStep = 1;
  world.furnaceLostSightSeconds = 4.9;
  cacheSight([false, false]);
  stepWorldJob(duel, .1);
  assert.equal(world.furnaceRidersReturning, true, 'the watch cannot keep a blind pair in pursuit');
  assert.equal(world.skylineSight.seenSeconds, 0);
}
for (const meeting of ['rider-arrives', 'car-arrives']) {
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const point = LAND.between('yard', 'the-steps', .4);
  const car = {...point, y:scablandsSurfaceHeightAt(point.x, point.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  world.skylineWarned = true;
  stepWorldJob(duel, 0);
  const riders = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  const rider = riders[0];
  riders[1].health = 0;
  const separation = meeting === 'rider-arrives' ? -5 : 2;
  state.headingError = 0;
  rider.position = {x:car.x, z:car.z + separation,
    y:scablandsSurfaceHeightAt(car.x, car.z + separation)};
  if (meeting === 'car-arrives') state.speedMph = 20 / 1.609344;
  stepWorldJob(duel, .2);
  const expectedKmh = meeting === 'rider-arrives' ? 18 * 3.6 : 20;
  assert.ok(Math.abs(world.riderHitKmh - expectedKmh) < .01,
    `${meeting}: the full meeting speed reaches the ember rule`);
  assert.equal(rider.ramContact, true);
  assert.ok(rider.ramRetreat, `${meeting}: the rider backs off`);
  const retreat = {...rider.ramRetreat};
  assert.ok(Math.abs(Math.hypot(retreat.x - rider.position.x, retreat.z - rider.position.z) - 40) < .01);
  const before = {...rider.position};
  state.speedMph = 0;
  stepWorldJob(duel, .1);
  assert.equal(world.riderHitKmh, 0, `${meeting}: the same contact does not charge twice`);
  assert.ok(Math.hypot(rider.position.x - retreat.x, rider.position.z - retreat.z) <
    Math.hypot(before.x - retreat.x, before.z - retreat.z), `${meeting}: the rider moves away`);
  assert.equal(world.job.stepState.joltCount, 1, `${meeting}: the pot pays for the hit once`);
  stepWorldJob(duel, .1);
  assert.equal(world.job.stepState.joltCount, 1, `${meeting}: backing off does not charge again`);
}
// The bed's exit uses the same glass and watch, 100 m east of the Steps.
{
  const world = createWorldJob(definition), events = [];
  const car = {...LAND.at('the-steps', 100, 0)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const round = furnaceGlassRound();
  let phase = null;
  for (let t = 0; t < FURNACE_GLASS.roundSeconds; t += .01) {
    const patch = glassOnRound(round, t);
    if (Math.hypot(car.x - patch.x, car.z - patch.z) < FURNACE_GLASS.glassRadius) { phase = t; break; }
  }
  assert.notEqual(phase, null, 'the unchanged round crosses the bed exit');
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:phase, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:event => events.push(event), _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  // Hold the clock at an illuminated instant to isolate exposure from beam motion.
  stepWorldJob(duel, 4);
  assert.equal(world.skylineSight.visible, true);
  assert.equal(world.skylineSight.seenSeconds, 4);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.furnace.horn').length, 0);
  stepWorldJob(duel, 4);
  assert.equal(world.skylineSight.seenSeconds, 8);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'world.furnace.horn').length, 1);
  assert.equal(world.actors.filter(actor => actor.id.startsWith('furnace-rider-') && actor.pursuing).length, 2);
}
// Both furnace riders start at the watch and descend toward the car for ten seconds.
{
  const definition = EVERBURN_JOBS[0], world = createWorldJob(definition);
  let car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0, opponents:[],
    speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0,lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100};
  world.skylineSight = {seenSeconds:FURNACE_PATIENCE_SECONDS};
  stepWorldJob(duel, 0);
  const riders = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  assert.equal(riders.length, 2);
  const starts = riders.map(rider => ({...rider.position}));
  for (const [index, start] of starts.entries()) {
    const post = definition.steps[0].furnaceRiders[index].start.position;
    assert.ok(Math.hypot(start.x - FURNACE_SKYLINE.x, start.z - FURNACE_SKYLINE.z) < 10);
    assert.deepEqual({x:start.x,z:start.z}, {x:post.x,z:post.z}, 'each rider starts at its watch post');
  }
  car = {x:FURNACE_SKYLINE.x + 625 * Math.sin(Math.PI / 12),
    z:FURNACE_SKYLINE.z + 625 * Math.cos(Math.PI / 12)};
  car.y = scablandsActorHeightAt(car.x, car.z);
  for (let i = 0; i < 100; i++) stepWorldJob(duel, .1);
  for (const [index, rider] of riders.entries()) {
    assert.ok(rider.pursuing, 'the rider is still pursuing after ten seconds');
    assert.ok(Math.hypot(rider.position.x - car.x, rider.position.z - car.z) <
      Math.hypot(starts[index].x - car.x, starts[index].z - car.z), 'the rider is nearer the car after ten seconds');
    assert.ok(rider.position.y < starts[index].y, 'the rider is lower after ten seconds');
  }
}
// The real watch and moving glass share the eight-second rule and can call the pair again.
{
  const world = createWorldJob(definition), events = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:event => events.push(event), _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const tick = dt => { world.sightStep = 0; stepWorldJob(duel, dt); };
  const horns = () => events.filter(event => event.arenaTell?.cue === 'world.furnace.horn');
  assert.ok(SOUND_BANK['world.furnace.horn']?.layers.length);
  tick(4);
  assert.equal(world.skylineSight.visible, true);
  car = {x:FURNACE_SKYLINE.x + 2000, z:FURNACE_SKYLINE.z, y:0};
  tick(0.1);
  assert.equal(world.skylineSight.seconds, 0);
  car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  tick(3.9);
  assert.equal(horns().length, 0);
  assert.equal(world.actors.filter(actor => actor.id.startsWith('furnace-rider-')).length, 0);
  tick(0.2);
  assert.equal(horns().length, 1);
  const riders = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  assert.equal(riders.length, 2);
  assert.ok(riders.every(rider => rider.pursuing && rider.renderCar === 'dusthawk_rally'));
  const starts = riders.map(rider => ({...rider.position}));
  assert.ok(starts.every(start => Math.hypot(start.x - FURNACE_SKYLINE.x, start.z - FURNACE_SKYLINE.z) < 10));
  car = {x:FURNACE_SKYLINE.x + 300, z:FURNACE_SKYLINE.z};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  for (let i = 0; i < 30; i++) tick(0.1);
  for (const [index, rider] of riders.entries()) {
    assert.ok(Math.hypot(rider.position.x - car.x, rider.position.z - car.z) <
      Math.hypot(starts[index].x - car.x, starts[index].z - car.z) - 30, 'the rider pursues before losing sight');
  }
  for (let i = 0; i < 90; i++) tick(0.1);
  assert.equal(world.skylineSight.visible, false, 'the furnace cannot see the car at this position');
  assert.equal(world.furnaceRidersReturning, true, 'the riders give up after five seconds out of both riders sight');
  for (const rider of riders) {
    assert.equal(rider.returningToPost, true, 'the rider is returning instead of reaching the car');
  }
  tick(1);
  assert.equal(horns().length, 1);
  assert.equal(world.actors.filter(actor => actor.id.startsWith('furnace-rider-')).length, 0,
    'both hidden riders can leave once their five-second return begins');
  car = {...hotDeliveryGlass(world)};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  tick(FURNACE_PATIENCE_SECONDS - .1);
  assert.equal(horns().length, 1, 'returning home alone does not sound another horn');
  tick(.1);
  assert.equal(horns().length, 2, 'fresh detection calls the pair down again');
  const renewed = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  assert.equal(renewed.length, 2);
  assert.ok(renewed.every(rider => rider.pursuing && !rider.returningToPost));
  assert.ok(renewed.every(rider => !riders.includes(rider)), 'returned actors are replaced at their posts');
  assert.equal(world.furnaceRidersReturning, false);
  assert.equal(world.furnacePursuitSeconds, .1, 'only the new chase tick is counted');
  assert.equal(world.furnaceLostSightSeconds, .1, 'the distant patch starts the new riders sight-loss clock');
}
// Furnace riders stop for lost sight, the town wall, or the horn's time limit.
for (const reason of ['sight', 'town', 'time']) {
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {x:FURNACE_SKYLINE.x + 100, z:FURNACE_SKYLINE.z};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  world.skylineWarned = true;
  world.skylineSight = {visible:true};
  world.sightStep = 1;
  stepWorldJob(duel, 0);
  for (const rider of world.actors.filter(actor => actor.id.startsWith('furnace-rider-'))) rider.position.x += 30;
  world.skylineSight = {visible:reason !== 'sight'};
  world.furnaceLostSightSeconds = reason === 'sight' ? 4.9 : 0;
  for (const rider of world.actors.filter(actor => actor.id.startsWith('furnace-rider-'))) {
    rider.roadVisible = reason !== 'sight';
    rider.sightWait = .25;
  }
  world.furnacePursuitSeconds = reason === 'time' ? 89.9 : 0;
  if (reason === 'town') {
    const wall = step.riderSafeWall;
    car = {x:wall.x, z:wall.z, y:scablandsSurfaceHeightAt(wall.x, wall.z)};
    state.headingError = Math.atan2(FURNACE_SKYLINE.x - car.x, FURNACE_SKYLINE.z - car.z);
  }
  world.sightStep = 1;
  stepWorldJob(duel, 0.11);
  assert.equal(world.furnaceRidersReturning, true, `furnace riders return after ${reason}`);
  const riders = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  if (reason !== 'town') {
    assert.equal(riders.length, 2);
    assert.ok(riders.every(rider => rider.returningToPost && !rider.pursuing));
  }
  if (reason === 'town' && riders.length === 0) continue;
  // A nearby rider and its post in open ground cannot disappear.
  const remaining = world.actors.filter(actor => actor.id.startsWith('furnace-rider-'));
  car = {...remaining[0].position};
  world.sightStep = 1;
  stepWorldJob(duel, 0.1);
  assert.ok(world.actors.includes(remaining[0]), 'a nearby rider in open ground remains');
  // Both ends are far away, regardless of heading or terrain.
  car = {x:FURNACE_SKYLINE.x + 2000, z:FURNACE_SKYLINE.z,
    y:scablandsSurfaceHeightAt(FURNACE_SKYLINE.x + 2000, FURNACE_SKYLINE.z)};
  world.sightStep = 1;
  stepWorldJob(duel, 0.1);
  assert.equal(world.actors.filter(actor => actor.id.startsWith('furnace-rider-')).length, 0,
    'both distant ends allow removal');
  stepWorldJob(duel, 0.1);
  assert.equal(world.actors.filter(actor => actor.id.startsWith('furnace-rider-')).length, 0,
    'removed furnace riders do not reappear');
}
// The furnace rider can leave when terrain hides both it and its post, even nearby.
{
  const world = createWorldJob(definition), state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {...FURNACE_SKYLINE, y:scablandsSurfaceHeightAt(FURNACE_SKYLINE.x, FURNACE_SKYLINE.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  world.skylineWarned = true;
  world.furnaceRidersReturning = true;
  world.sightStep = 1;
  stepWorldJob(duel, 0);
  const actorDef = step.furnaceRiders[0], rider = world.actors.find(actor => actor.id === actorDef.id);
  const home = actorDef.start.position;
  let hiddenCar, hiddenRider;
  for (let angle = 0; angle < Math.PI * 2 && !hiddenCar; angle += Math.PI / 24) {
    for (let distance = 700; distance <= 2400 && !hiddenCar; distance += 100) {
      const candidate = {x:home.x + Math.sin(angle) * distance, z:home.z + Math.cos(angle) * distance};
      candidate.y = scablandsSurfaceHeightAt(candidate.x, candidate.z);
      const hidden = point => !sees(candidate, point, {heightAt:scablandsSurfaceHeightAt,
        actorFloors:true, eye:5, target:2, step:5});
      if (!hidden(home)) continue;
      for (let separation = 100; separation < 600; separation += 50) {
        const point = {x:candidate.x - Math.sin(angle) * separation, z:candidate.z - Math.cos(angle) * separation};
        point.y = scablandsSurfaceHeightAt(point.x, point.z);
        if (hidden(point)) { hiddenCar = candidate; hiddenRider = point; break; }
      }
    }
  }
  assert.ok(hiddenCar, 'the land hides a nearby furnace rider and its post');
  car = hiddenCar;
  rider.position = hiddenRider;
  stepWorldJob(duel, 0.1);
  assert.ok(!world.actors.includes(rider), 'both blocked sight lines allow furnace rider removal');
}
// A wrecked furnace rider stays where it was wrecked, even after the car leaves.
{
  const world = createWorldJob(definition), state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {x:FURNACE_SKYLINE.x + 100, z:FURNACE_SKYLINE.z, y:0};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  world.skylineWarned = true;
  world.skylineSight = {visible:true};
  world.sightStep = 1;
  stepWorldJob(duel, 0);
  const wreck = world.actors.find(actor => actor.id.startsWith('furnace-rider-'));
  wreck.health = 0;
  const wreckPosition = {...wreck.position};
  world.furnaceRidersReturning = true;
  car = {x:FURNACE_SKYLINE.x + 2000, z:FURNACE_SKYLINE.z, y:0};
  stepWorldJob(duel, 1);
  assert.ok(world.actors.includes(wreck), 'the wreck remains after the car leaves');
  assert.deepEqual(wreck.position, wreckPosition, 'the wreck stays where it fell');
  assert.ok(!world.furnaceRidersGone?.includes(wreck.id), 'the wreck is not marked removed');
}
// The mode creates the actual waiting vehicles, on the appropriate floor at each barricade.
const waitingWorld = createWorldJob(definition);
const waitingState = {arena:{worldJob:waitingWorld}, weaponLoadout:[], s:0, lateral:0};
const waitingDuel = {state:waitingState, seed:19, course:{def:{scablands:true},
  nearest:() => ({s:0, lateral:0}), at:() => ({heading:0})}};
initializeWorldJob(waitingDuel, definition);
assert.equal(waitingWorld.actors.length, 4);
assert.deepEqual(waitingWorld.actors.map(actor => actor.id), [...step.waitingActors, ...step.saltRiders].map(actor => actor.id));
for (const [index, actor] of waitingWorld.actors.filter(actor => step.waitingActors.some(def => def.id === actor.id)).entries()) {
  const barrier = step.barriers[index], floors = [];
  assert.equal(actor.id, step.waitingActors[index].id);
  assert.equal(actor.renderCar, 'dusthawk_rally');
  assert.equal(actor.speed, 0);
  const road = ROAD_NET.road('east-road').points;
  const barrierOnRoad = nearestOnLine(road, barrier.position.x, barrier.position.z);
  const postOnRoad = nearestOnLine(road, actor.position.x, actor.position.z);
  assert.ok(Math.abs(postOnRoad.distance - (index === 0 ? 0 : 5)) < 0.1, 'the post is on its assigned side of the road');
  assert.ok(Math.abs(postOnRoad.along - barrierOnRoad.along - (index === 0 ? 25 : -12)) < 0.1,
    'the post is at its assigned distance from the barricade');
  scablandsFloorsAt(actor.position.x, actor.position.z, floors);
  assert.equal(actor.position.y, floors[0]);
  assert.equal(pushOutOfSolids(actor.position.x, actor.position.z, 1, undefined, actor.position.y).hit, null);
}
// The bridge rider can reach a stopped car before the fence with the real land mover and solids.
for (const index of [1]) {
  const world = createWorldJob(definition), state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const fence = step.barriers[index].position;
  const target = roadPointFrom(ROAD_NET.road('east-road'), fence.x, fence.z, -30);
  const car = {...target, y:scablandsSurfaceHeightAt(target.x, target.z)};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const rider = world.actors[index];
  for (let tick = 0; tick < 360 && !rider.ramContact; tick++) stepWorldJob(duel, 1 / 60);
  assert.ok(rider.ramContact, `rider ${index + 1} reaches the road in six seconds`);
}
// A loaded pot near a post draws that post's rider; the other remains waiting.
{
  const rider = waitingWorld.actors[0], distant = waitingWorld.actors[1];
  const start = {...rider.position}, otherStart = {...distant.position};
  const car = {x:start.x + 30, y:start.y, z:start.z};
  Object.assign(waitingState, {opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'});
  Object.assign(waitingDuel, {emit:() => {}, _storyCallout:() => {}});
  waitingDuel.course.worldAt = () => car;
  waitingWorld.job.stepState = {};
  stepWorldJob(waitingDuel, 0.25);
  assert.deepEqual(rider.position, start, 'the rider waits before the pot is loaded');
  waitingWorld.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  stepWorldJob(waitingDuel, 0.25);
  assert.ok(Math.hypot(rider.position.x - car.x, rider.position.z - car.z) < 30);
  assert.ok(rider.speed > 0);
  assert.deepEqual(distant.position, otherStart);
}
// Drive the actual rider into a stationary car, then process the impact through the job.
{
  const rider = waitingWorld.actors[0];
  const car = {x:rider.position.x + 5, y:rider.position.y, z:rider.position.z};
  const cues = [];
  waitingDuel.course.worldAt = () => car;
  waitingDuel.emit = event => cues.push(event);
  waitingWorld.job.stepState = {loaded:true, ember:100, campAwake:true, burntBarricades:['ash-men-barricade-1']};
  waitingState.speedMph = 0;
  stepWorldJob(waitingDuel, 0.2);
  assert.ok(waitingState.knock, 'the ram shoves the car');
  assert.ok(waitingWorld.riderHitKmh > step.ember.hitFreeKmh);
  stepWorldJob(waitingDuel, 0.01);
  assert.equal(waitingWorld.job.stepState.joltCount, 1);
  assert.ok(waitingWorld.job.stepState.ember < 100);
  assert.ok(cues.some(event => event.arenaTell?.cue === 'world.ember.spark'));
  stepWorldJob(waitingDuel, 0.01);
  assert.equal(waitingWorld.job.stepState.joltCount, 1, 'continued contact is one ram');
}
assert.deepEqual(step.braziers.map(b => b.id), ['yard-brazier', 'halfway-brazier', 'wash-brazier']);
// On Hard, the camp scoop wakes its rider for the rest of the job.
{
  const world = createWorldJob(definition);
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'hard'};
  let car = {...step.braziers[0].position};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:80};
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoopBrazier, 'yard-brazier');
  assert.notEqual(world.actors[0].pursuing, true);
  car = {...step.braziers[1].position};
  world.job.stepState.ember = 50;
  // Let the rider finish returning to its post after the yard visit.
  world.actors[0].position = {...step.waitingActors[0].start.position};
  stepWorldJob(duel, 0.1);
  world.actors[0].position = {...world.actors[0].position, x:car.x + 200, z:car.z};
  stepWorldJob(duel, 0.1);
  assert.equal(world.job.stepState.scoopBrazier, 'halfway-brazier');
  assert.ok(world.job.stepState.scoopTime < 3, 'the ambush begins during the scoop');
  assert.equal(world.job.stepState.campAwake, true);
  stepWorldJob(duel, 0.1);
  assert.equal(world.actors[0].pursuing, true, 'the camp rider chases during the Hard scoop');
  assert.notEqual(world.actors[1].pursuing, true);
}
// A loaded car crossing the 400 m line at the gate sends both riders home once.
{
  const world = createWorldJob(definition), wall = step.riderSafeWall, captions = [];
  const state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  let car = {x:wall.x, z:wall.z + wall.radius + 1};
  car.y = scablandsSurfaceHeightAt(car.x, car.z);
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => car}, emit:() => {}, _storyCallout:text => captions.push(text)};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const riders = step.waitingActors.map(def => world.actors.find(actor => actor.id === def.id));
  for (const rider of riders) rider.pursuing = true;
  stepWorldJob(duel, 0);
  assert.notEqual(world.ridersRetreating, true, 'outside 400 m the pursuit continues');
  car = {...car, z:wall.z + wall.radius - 1};
  for (const rider of riders) rider.position.x += 30;
  const before = riders.map(rider => ({...rider.position}));
  stepWorldJob(duel, 0.1);
  assert.equal(world.ridersRetreating, true);
  for (const [index, rider] of riders.entries()) {
    const home = step.waitingActors[index].start.position;
    assert.equal(rider.pursuing, false);
    assert.ok(Math.hypot(rider.position.x-home.x, rider.position.z-home.z) <
      Math.hypot(before[index].x-home.x, before[index].z-home.z));
  }
  const line = captions.filter(text => text.includes('Our guns cover the road.'));
  assert.equal(line.length, 1);
  car = {...car, z:wall.z + wall.radius + 100};
  stepWorldJob(duel, 0.1);
  assert.equal(captions.filter(text => text.includes('Our guns cover the road.')).length, 1);
  assert.ok(world.actors.every(rider => !rider.pursuing), 'the riders do not resume pursuit');
}
// The actual job grid holds both barricades on their named floor, including the bridge deck.
const barricadeGrid = createJobSolidGrid(createSolidGrid([]));
barricadeGrid.setBarricades(step.barriers);
for (const [index, barrier] of step.barriers.entries()) {
  const named = LAND.at(['safe-road', 'girder-bridge'][index]), floors = [];
  assert.deepEqual({x:barrier.position.x, z:barrier.position.z}, named);
  scablandsFloorsAt(named.x, named.z, floors);
  assert.equal(barrier.position.y, floors[0]);
  assert.equal(pushOutOfSolids(named.x, named.z, 1, barricadeGrid, floors[0]).hit?.id, barrier.id);
  if (index === 1) {
    assert.equal(floors.length, 2);
    assert.equal(pushOutOfSolids(named.x, named.z, 1, barricadeGrid, floors[1]).hit, null);
  }
}
// The flame catches a fence edge in range and cone, but not a fence outside either boundary.
{
  const origin = {x:0, z:0};
  assert.equal(flameHitsSegment(origin, 0, [{x:-6, z:9.6}, {x:6, z:9.6}], 0.7), true, 'the flame reaches the near face');
  assert.equal(flameHitsSegment(origin, 0, [{x:-6, z:10}, {x:6, z:10}], 0.7), false, 'the near face is out of reach');
  assert.equal(flameHitsSegment(origin, 0, [{x:0, z:9}, {x:12, z:9}]), true);
  assert.equal(flameHitsSegment(origin, 0, [{x:0, z:9.01}, {x:12, z:9.01}]), false);
  assert.equal(flameHitsSegment(origin, 0, [{x:3, z:6}, {x:12, z:6}]), false);
  const world = createWorldJob(definition), fence = step.barriers[0];
  world.job.stepState = {loaded:true, ember:100, burntBarricades:[]};
  const at = fence.position;
  const line = x => worldHudModel({worldJob:world, player:{x:at.x+x, z:at.z}}).line;
  assert.equal(line(40), 'Burn the fence: get close and press 4.');
  assert.equal(line(40.1), step.what);
  world.job.stepState.burntBarricades = [fence.id];
  assert.equal(line(0), step.what);
}
// A stopped car just outside either delivery ring gets the same useful direction.
{
  const world = createWorldJob(definition);
  const line = (place, distance, speedKmh = 0, onFoot = false) => worldHudModel({worldJob:world,
    player:{x:place.position.x + distance, z:place.position.z}, speedKmh, onFoot}).line;
  assert.equal(line(step.pickup.place, step.pickup.radius + 0.15), 'A little closer: stop inside the ring.');
  assert.equal(line(step.pickup.place, step.pickup.radius + 6.1), 'Drive to Cinder and stop.');
  assert.equal(line(step.pickup.place, step.pickup.radius + 0.15, 2), 'Drive to Cinder and stop.');
  assert.equal(line(step.pickup.place, step.pickup.radius + 0.15, 0, true), 'Drive to Cinder and stop.');
  world.job.stepState = {loaded:true, ember:80};
  world.tinTownGateRequested = true;
  const gate = step.riderSafeWall;
  assert.equal(worldHudModel({worldJob:world, player:{x:gate.x - gate.through.x, z:gate.z - gate.through.z}, speedKmh:2}).line, step.what);
  assert.equal(worldHudModel({worldJob:world, player:{x:gate.x + gate.through.x, z:gate.z + gate.through.z}, speedKmh:2}).line, 'Stop in the ring at the forge.');
  assert.equal(line(step.destination, step.radius + 0.2), 'A little closer: stop inside the ring.');
  assert.equal(line(step.destination, step.radius + 6.1), 'Stop in the ring at the forge.');
  assert.equal(line(step.destination, step.radius + 0.2, 2), 'Stop in the ring at the forge.');
  world.arrivalHold = {};
  assert.equal(line(step.destination, step.radius + 0.2), 'Delivered. The forge takes the fire.');
}
// Fire the real car flamethrower at each named barricade and step the job.
{
  const world = createWorldJob(definition);
  const state = {arena:{mode:'world-job', worldJob:world, participants:[]}, weaponLoadout:[],
    s:0, lateral:0, opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium',
    combat:{serial:0, flameBursts:[], flameBurns:{}}};
  let car;
  const duel = {state, seed:19, course:{def:{scablands:true}, solidGrid:createSolidGrid([]),
    nearest:() => ({s:0, lateral:0}), at:() => ({heading:0}),
    worldAt:() => car, groundAt:() => car}, emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job.stepState = {loaded:true, ember:100, campAwake:true};
  const scene = createScablandsScene(new Course(SCABLANDS_VENUE, 19), {openMarks:[], loadAsset:async () => ({scene:new THREE.Group()})});
  syncScene(scene.group, state);
  const drawings = scene.group.children.filter(node => node.name === 'Ash Men barricade');
  assert.equal(drawings.length, 2);
  state.worldJobThingsHit = [{id:step.barriers[0].id, kind:'barricade', burnable:true}];
  car = {...step.barriers[0].position, heading:0};
  stepWorldJob(duel, 0.01);
  assert.ok(!world.job.stepState.burntBarricades.includes(step.barriers[0].id), 'a projectile does not burn a barricade');
  for (const [index, barrier] of step.barriers.entries()) {
    const p = barrier.position;
    const edge = {x:p.x + Math.cos(barrier.heading) * 5.5, z:p.z - Math.sin(barrier.heading) * 5.5};
    car = {x:edge.x - Math.sin(barrier.heading) * 8, y:p.y,
      z:edge.z - Math.cos(barrier.heading) * 8, heading:barrier.heading};
    state.headingError = 0;
    stepWorldJob(duel, 0.01);
    assert.equal(pushOutOfSolids(p.x, p.z, 1, world.solidGrid, p.y).hit?.id, barrier.id);
    const solid = world.solidGrid.barricades.find(item => item.id === barrier.id);
    const drawing = drawings[index], standing = drawing.children[0], burnt = drawing.children[1];
    syncScene(scene.group, state);
    standing.geometry.computeBoundingBox();
    const size = standing.geometry.boundingBox.getSize(new THREE.Vector3());
    assert.ok(Math.abs(size.x - 2 * solid.halfX) < .3);
    assert.ok(Math.abs(size.z - 2 * solid.halfZ) < .3);
    assert.equal(drawing.position.y, solid.minY);
    assert.ok(Math.abs(drawing.rotation.y - barrier.heading - Math.PI) < 1e-9);
    assert.equal(standing.visible, true);
    assert.equal(burnt.visible, false);
    assert.ok(startFlamethrower(duel, state));
    stepFlamethrowers(duel, 0.1);
    assert.ok(state.worldJobThingsHit.some(hit => hit.id === barrier.id && hit.flame));
    stepWorldJob(duel, 0.01);
    assert.ok(world.job.stepState.burntBarricades.includes(barrier.id));
    assert.equal(pushOutOfSolids(p.x, p.z, 1, world.solidGrid, p.y).hit, null);
    syncScene(scene.group, state);
    assert.equal(standing.visible, false);
    assert.equal(burnt.visible, true);
    assert.notEqual(standing.geometry, burnt.geometry);
    assert.equal(standing.material, burnt.material);
    assert.ok(!worldJobHitTargets(duel).some(target => target.id === barrier.id));
    state.combat.flameBursts = [];
  }
  assert.equal(drawings[0].children[0].material, drawings[1].children[0].material);
  scene.dispose();
}

for (const [index, brazier] of step.braziers.entries()) {
  const p = brazier.position, named = LAND.at(['yard', 'safe-road', 'the-wash'][index]);
  if (index > 0) assert.ok(Math.hypot(p.x - named.x, p.z - named.z) <= 9.000001);
  assert.equal(p.y, scablandsSurfaceHeightAt(p.x, p.z));
  assert.equal(pushOutOfSolids(p.x, p.z, 1, undefined, p.y).hit, null);
}
assert.ok(riverDepthAt(step.braziers[2].position.x, step.braziers[2].position.z) > 0);
for (let i = 0; i < 3; i++) {
  assert.deepEqual({x:step.braziers[i].position.x, z:step.braziers[i].position.z}, brazierSpotsFor(step)[i]);
}
const braziers = createBraziers(3);
braziers.place(step.braziers.map(b => b.position));
braziers.group.updateMatrixWorld(true);
assert.equal(braziers.group.children.length, 3);
for (const [index, stand] of braziers.group.children.entries()) {
  const position = step.braziers[index].position;
  assert.deepEqual(stand.position.toArray(), [position.x, position.y, position.z]);
  const smoke = stand.getObjectByName('Brazier smoke column');
  assert.ok(smoke);
  const mouth = smoke.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.hypot(mouth.x - position.x, mouth.z - position.z) < .2);
  assert.ok(Math.abs(mouth.y - position.y - 1.1) < 1e-9);
  assert.equal(smoke.material.uniforms.uHeight.value, 40);
}
braziers.group.visible = true;
braziers.animate(12.5);
for (const stand of braziers.group.children) assert.equal(stand.getObjectByName('Brazier smoke column').material.uniforms.uTime.value, 12.5);
braziers.setYardPotLoaded(true);
assert.deepEqual(braziers.group.children.map(stand => stand.getObjectByName('Brazier smoke column').visible), [false, true, true]);
braziers.setYardPotLoaded(false);
assert.ok(braziers.group.children.every(stand => stand.getObjectByName('Brazier smoke column').visible));
braziers.dispose();
assert.ok(Math.hypot(pickup.x - brazierSpotsFor(step)[0].x, pickup.z - brazierSpotsFor(step)[0].z) >= 6);
// Measure the real start and pickup against the gate and job solids.
{
  const gate = yardPlan().gate, forward = {x:Math.sin(gate.bearing), z:Math.cos(gate.bearing)};
  const relative = point => ({along:(point.x - LAND.yard.x - gate.x) * forward.x + (point.z - LAND.yard.z - gate.z) * forward.z,
    left:-(point.x - LAND.yard.x - gate.x) * forward.z + (point.z - LAND.yard.z - gate.z) * forward.x});
  const start = relative(step.carStart), ring = relative(pickup), cinder = relative(step.pickup.figure.position), fire = relative(step.braziers[0].position);
  assert.ok(Math.abs(start.along + 40) < 1e-9 && Math.abs(start.left) < 1e-9);
  assert.ok(Math.abs(step.carStart.heading - gate.bearing) < 1e-9);
  assert.ok(Math.abs(fire.along + 22) < 1e-9 && Math.abs(fire.left - 8) < 1e-9);
  assert.ok(Math.abs(cinder.along + 16) < 1e-9 && Math.abs(cinder.left - 4) < 1e-9);
  assert.ok(Math.abs(ring.along + 16) < 1e-9 && Math.abs(ring.left) < 1e-9);
  assert.equal(step.pickup.radius, 6);
  assert.equal(step.pickup.place.radius, 6);
  const grid = createJobSolidGrid();
  grid.setYard(yardPlan().solids);
  for (const point of [step.carStart, pickup, step.pickup.figure.position, step.braziers[0].position]) {
    assert.equal(pushOutOfSolids(point.x, point.z, 1, grid, scablandsSurfaceHeightAt(point.x, point.z)).hit, null);
  }
}
let job = createJob(definition, 19);
const view = (x, z, speedKmh = 0) => ({player: {position: {x, z}}, speedKmh});
const hud = () => worldHudModel({worldJob: {job, definition}, player: {x: step.carStart.x, z: step.carStart.z}});
job = stepJob(job, view(step.carStart.x, step.carStart.z), 5);
assert.equal(job.stepState.loaded, undefined);
assert.equal(hud().ember, null);
assert.equal(hud().target.id, 'cinder');
const worldJob = {job, definition, actors: [{id: 'rider', ambushKey: 'camp', position: {x: pickup.x, z: pickup.z}}]};
const state = {s: 0, lateral: 0, arena: {mode: 'world-job', worldJob}};
const course = {worldAt: () => ({x: step.carStart.x, z: step.carStart.z, heading: step.carStart.heading})};
const frame = () => worldMapFrame({state, course, model: worldHudModel({worldJob}), knowledge: {}, picture: {}, canvas: null});
assert.equal(frame().target.id, 'cinder');
assert.deepEqual(frame().actors, []);
job = stepJob(job, view(pickup.x, pickup.z, 10), 1);
assert.equal(job.stepState.pickingUp, undefined);
job = stepJob(job, view(pickup.x + 6.1, pickup.z), 1);
assert.equal(job.stepState.pickingUp, undefined);
job = stepJob(job, view(pickup.x + 5.9, pickup.z), .1);
const lines = job.requests.filter(request => request.type === 'say').map(request => request.lineId);
for (let i = 0; i < 100 && !job.stepState.loaded; i++) {
  job = stepJob(job, view(pickup.x, pickup.z), .1);
  lines.push(...job.requests.filter(request => request.type === 'say').map(request => request.lineId));
  if (!job.stepState.loaded) assert.equal(hud().ember, null);
}
assert.deepEqual(lines, step.pickup.lines);
assert.equal(job.stepState.loaded, true);
worldJob.job = job;
assert.equal(frame().actors.length, 1);
assert.ok(hud().ember.value > 99);
assert.equal(hud().target.id, 'cold-forge');
// Delivery requires the loaded car to stop in the forge bay; the arrival event carries the actual pay.
{
  const bay = step.destination.position;
  assert.deepEqual({x:bay.x, z:bay.z}, LAND.at('tin-town', 25, 14));
  assert.equal(step.radius, 8);
  assert.equal(step.destination.radius, step.radius);
  const grid = createJobSolidGrid();
  assert.equal(pushOutOfSolids(bay.x, bay.z, 2, grid, scablandsSurfaceHeightAt(bay.x, bay.z)).hit, null);
  const ready = () => {
    const delivery = createJob(definition, 19);
    delivery.stepState = {loaded:true, ember:100, triggeredLines:step.sayNear.map(cue => `near:${cue.lineId}`)};
    return delivery;
  };
  assert.equal(stepJob(ready(), view(bay.x + 7.5, bay.z), 0).done, true);
  assert.equal(stepJob(ready(), view(bay.x + 8.5, bay.z), 0).done, false);
  assert.equal(stepJob(ready(), view(bay.x, bay.z, 1), 0).done, false);
  assert.equal(stepJob(ready(), {...view(bay.x, bay.z), onFoot:true}, 0).done, false);
  for (const [ember, grade, pay, relights] of [[70, 'bright', 120, 0], [30, 'alive', 80, 0], [1, 'barely', 50, 0], [70, 'bright', 80, 1]]) {
    const delivery = ready();
    delivery.stepState = {...delivery.stepState, ember, relights};
    const result = stepJob(delivery, view(bay.x, bay.z), 0);
    assert.equal(result.done, true);
    const arrival = result.events.find(event => event.type === 'emberArrived');
    assert.deepEqual({ember:arrival.ember, grade:arrival.grade, pay:arrival.pay, relights:arrival.relights}, {ember, grade, pay, relights});
  }
  const out = ready();
  out.stepState = {...out.stepState, ember:0, out:true};
  assert.equal(stepJob(out, view(bay.x, bay.z), 0).done, false);
  const world = createWorldJob(definition), state = {arena:{worldJob:world}, weaponLoadout:[], s:0, lateral:0,
    opponents:[], speedMph:0, stageTimeSec:0, input:{}, cpuDifficulty:'medium'};
  const duel = {state, seed:19, course:{def:{scablands:true}, nearest:() => ({s:0, lateral:0}),
    at:() => ({heading:0}), worldAt:() => ({x:bay.x + 20, z:bay.z, y:scablandsSurfaceHeightAt(bay.x + 20, bay.z)})},
    emit:() => {}, _storyCallout:() => {}};
  initializeWorldJob(duel, definition);
  world.job = ready();
  stepWorldJob(duel, 0);
  const group = new THREE.Group();
  updateArenaMarkers(group, state.arena.markers, 0);
  const ring = group.getObjectByName('Arena floor ring');
  assert.ok(ring?.visible, 'the delivery ring is drawn');
  assert.equal(ring.geometry.parameters.outerRadius * ring.scale.x, step.radius, 'the visible ring matches the trigger');
}
// Exercise each one-time scoop, including interrupted stops.
job.stepState = {...job.stepState, ember: 10, out: false};
for (const brazier of step.braziers) {
  const {x, z} = brazier.position;
  job.stepState = {...job.stepState, ember:10};
  job = stepJob(job, view(x + 8.1, z), 3);
  assert.ok(!job.events.some(event => event.type === 'emberRelit'));
  job = stepJob(job, view(x, z), 2);
  job = stepJob(job, view(x, z, -2), 1);
  job = stepJob(job, view(x, z), 2);
  assert.ok(!job.events.some(event => event.type === 'emberRelit'));
  job = stepJob(job, view(x, z), 1);
  assert.equal(job.stepState.ember, brazier.id === 'yard-brazier' ? 100 : 60);
  assert.equal(job.stepState.out, false);
  assert.deepEqual(job.events.filter(event => event.type === 'emberRelit').map(event => event.place), [brazier.id]);
  job = stepJob(job, view(x + 20, z), 4);
  assert.ok(!job.events.some(event => event.type === 'emberRelit'));
}
// Map knowledge starts with the yard, then keeps each brazier seen within 400 m.
const knowledge = createKnowledge(), facts = jobFacts({job, definition});
const yard = step.braziers[0].position;
learn(knowledge, {car: {x: yard.x, z: yard.z}, ...facts});
assert.deepEqual([...knowledge.braziers.keys()], ['yard-brazier']);
for (const brazier of step.braziers.slice(1)) {
  const p = brazier.position;
  const far = {x: p.x + 401, z: p.z};
  learn(knowledge, {car: far, braziers: [step.braziers[0], brazier]});
  assert.equal(knowledge.braziers.has(brazier.id), false);
  const near = {x: p.x + 10, z: p.z};
  assert.ok(sees(near, p, {heightAt: scablandsSurfaceHeightAt, actorFloors: true, eye: 1.5, target: 2, step: 5, range: 400}));
  learn(knowledge, {car: near, braziers: [step.braziers[0], brazier]});
  assert.equal(knowledge.braziers.has(brazier.id), true);
}
// Find a real blocked sight line within range, and show that it does not reveal the brazier.
const hidden = step.braziers[1].position;
let blocked = null;
for (let dx = -390; dx <= 390 && !blocked; dx += 20) for (let dz = -390; dz <= 390; dz += 20) {
  const car = {x: hidden.x + dx, z: hidden.z + dz};
  if (Math.hypot(dx, dz) <= 400 && !sees(car, hidden, {heightAt: scablandsSurfaceHeightAt, actorFloors: true, eye: 1.5, target: 2, step: 5, range: 400})) { blocked = car; break; }
}
assert.ok(blocked, 'the real land has a blocked view near the camp');
const obscured = createKnowledge();
learn(obscured, {car: blocked, braziers: step.braziers.slice(0, 2)});
assert.equal(obscured.braziers.has('halfway-brazier'), false);
// The out-pot pointer uses only map knowledge and turns with the car.
const arrowCar = {x: hidden.x + 10, z: hidden.z, heading: 0};
assert.equal(brazierArrow({out: false}, arrowCar, knowledge), null);
const yardOnly = brazierArrow({out: true}, arrowCar, obscured);
assert.equal(yardOnly.id, 'yard-brazier');
assert.ok(Math.abs(yardOnly.distance - Math.hypot(yard.x - arrowCar.x, yard.z - arrowCar.z)) < 1e-9);
const campArrow = brazierArrow({out: true}, arrowCar, knowledge);
assert.equal(campArrow.id, 'halfway-brazier');
assert.equal(campArrow.distance, 10);
assert.ok(Math.abs(campArrow.angle + 90) < 1e-9);
assert.ok(Math.abs(campArrow.x - 4) < 1e-9);
const turned = brazierArrow({out: true}, {...arrowCar, heading: -Math.PI / 2}, knowledge);
assert.ok(Math.abs(turned.angle) < 1e-9);
assert.ok(Math.abs(turned.y - 6) < 1e-9);
// Record the actual flame marks painted by both maps.
const picture = getLandPicture(), translations = [], marks = [];
let current = null;
const context = new Proxy({measureText: value => ({width: String(value).length * 8}), save() {}, restore() {},
  translate(x, y) { current = {x, y}; translations.push(current); },
  fill() { if (this.fillStyle === '#ff8a4c' && current) marks.push(current); }},
  {get(target, key) { return key in target ? target[key] : () => {}; }, set(target, key, value) { target[key] = value; return true; }});
const car = {x: yard.x, z: yard.z, heading: 0};
const mapFrame = {picture, canvas: null, car, target: null, knowledge, actors: []};
for (const [draw, size, view] of [[drawSmallMap, {width: 400, height: 280}, smallView(car)],
  [drawBigMap, {width: 1400, height: 1000}, wholeView(picture, {width: 1400, height: 1000})]]) {
  marks.length = 0;
  draw(context, mapFrame, size);
  const visible = [...knowledge.braziers.values()].map(p => toScreen(view, p.x, p.z)).filter(p => p.x >= 0 && p.y >= 0 && p.x <= size.width && p.y <= size.height);
  for (const p of visible) assert.ok(marks.some(m => Math.abs(m.x - p.x) < 1e-7 && Math.abs(m.y - p.y) < 1e-7));
  assert.equal(marks.length, visible.length);
}
assert.deepEqual(job.stepState.scoopedBraziers, step.braziers.map(b => b.id));
assert.equal(job.stepState.relights, 0);
// All scoops have been used, but an out pot can be relit repeatedly at any known brazier.
for (const brazier of [...step.braziers, step.braziers[0]]) {
  const {x, z} = brazier.position;
  job.stepState = {...job.stepState, ember: 0, out: true};
  const previousRelights = job.stepState.relights;
  assert.equal(brazierArrow({out:true}, {x:x + 1, z, heading:0}, knowledge).id, brazier.id);
  job = stepJob(job, view(x, z), 2.9);
  assert.equal(job.stepState.out, true);
  job = stepJob(job, view(x, z), 0.1);
  assert.equal(job.stepState.ember, brazier.id === 'yard-brazier' ? 100 : 60);
  assert.equal(job.stepState.out, false);
  assert.equal(job.stepState.relights, previousRelights + 1);
  assert.deepEqual(job.stepState.scoopedBraziers, step.braziers.map(b => b.id));
  assert.deepEqual(job.events.filter(event => event.type === 'emberRelit').map(event => event.place), [brazier.id]);
}
// The yard can fill the pot again after a relight without charging another relight.
job.stepState = {...job.stepState, ember: 0, out: true, scoopedBraziers: []};
job = stepJob(job, view(yard.x, yard.z), 3);
assert.deepEqual(job.stepState.scoopedBraziers, []);
job = stepJob(job, view(yard.x, yard.z), 3);
assert.deepEqual(job.stepState.scoopedBraziers, ['yard-brazier']);
console.log('Hot Delivery pickup: start, stop, three lines and ember passed.');

// Slice 8A: the yard fills on every visit; roadside scoops wait until below 60.
{
  const base = {loaded:true, ember:20, relights:0, scoopedBraziers:[]};
  const yard = step.braziers[0], camp = step.braziers[1];
  const at = place => ({player:{position:place.position}, speedKmh:0});
  let first = stepCarry(step, base, at(yard), 3);
  assert.equal(first.state.ember, 100);
  const again = stepCarry(step, {...first.state, ember:45}, at(yard), 3);
  assert.equal(again.state.ember, 100);
  assert.equal(again.state.relights, 0);
  for (const fire of [60, 75]) {
    const waiting = stepCarry(step, {...base, ember:fire}, at(camp), 0);
    assert.equal(waiting.state.ember, fire);
    assert.deepEqual(waiting.state.scoopedBraziers, []);
    assert.equal(waiting.state.scoopBrazier, null);
  }
  first = stepCarry(step, base, at(camp), 3);
  assert.equal(first.state.ember, 60);
  assert.deepEqual(first.state.scoopedBraziers, [camp.id]);
  assert.equal(stepCarry(step, {...first.state, ember:10}, at(camp), 3).state.ember < 10, true);
  const relit = stepCarry(step, {...first.state, ember:0, out:true}, at(camp), 3);
  assert.equal(relit.state.ember, 60);
  assert.equal(relit.state.relights, 1);
  for (const [place, name] of step.braziers.map((place, index) => [place, ["Cinder's brazier", 'the Halfway Camp', 'the Wash camp'][index]])) {
    const near = {player:{position:{x:place.position.x + 10, z:place.position.z}}, speedKmh:0};
    const out = stepCarry(step, {...base, ember:0.01}, near, 1);
    assert.equal(out.events.find(event => event.type === 'emberOut').text,
      `The pot is out. The nearest fire is at ${name}, 10 m.`);
    assert.equal(stepCarry(step, out.state, near, 1).events.some(event => event.type === 'emberOut'), false);
  }
  const bess = step.bessGreeting;
  const outside = {player:{position:{x:bess.x + 40.1, z:bess.z}}};
  assert.equal(stepCarry(step, base, outside, 0).state.bessGreeted, undefined);
  const inside = {player:{position:{x:bess.x + 40, z:bess.z}}};
  assert.equal(stepCarry(step, {}, inside, 0).events[0].type, 'bessGreeting', 'Moss also greets a car before pickup');
  const greeting = stepCarry(step, base, inside, 0);
  assert.equal(greeting.events.find(event => event.type === 'bessGreeting').text,
    'Moss: Get that fire to the forge and Bess has a load to haul.');
  assert.equal(stepCarry(step, greeting.state, inside, 0).events.some(event => event.type === 'bessGreeting'), false);
}
