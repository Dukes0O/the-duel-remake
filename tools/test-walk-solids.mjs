import {checkOpenLandWalking} from './open-land-walk-checks.mjs';
import {checkLowHeadroom} from './walk-low-headroom-check.mjs';
import {checkHomeFenceRing} from './home-fence-ring-check.mjs';
import {checkWalkRecovery} from './walk-recovery-check.mjs';
import {checkHomeWalking} from './home-walk-checks.mjs';
import assert from 'node:assert/strict';
import {BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {night1Outline, night2Outline, tinTownOutline, walkingOutline} from './world-outlines.mjs';
import {TIN_TOWN_WALK} from '../src/world/tin-town-walk-outlines.js';
import {checkWalkOpening} from './town-walk-checks.mjs';
import {createNight2Look} from '../src/world/night-2-look.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {NIGHT_1_WALK} from '../src/world/night-1-walk-outlines.js';
import {NIGHT_2_WALK, NIGHT_2_WALK_ATTACHMENTS} from '../src/world/night-2-walk-outlines.js';
import {night2Job, enterNight2Step, watchNight2Camp} from '../src/world/jobs/night-2.js';
import {fighterCanReachCar} from '../src/onfoot-transition.js';
import {Duel} from '../src/game.js';
import {FIGHTER_RULES, FIGHTER_STEP_SECONDS, createFighter, stepFighter} from '../src/onfoot.js';
import {night1Job, enterNight1, NIGHT_1_SITES, NIGHT_1_DINER} from '../src/world/jobs/night-1.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {NIGHT_2_SITES as town} from '../src/world/jobs/night-2-sites.js';
import {thingPoint} from '../src/world/neighbours/town-world-things.js';
import {yardPlan} from '../src/world/scablands-yard-look.js';
import {FOOT_GRADE, TRUCK_GRADE, stepMover} from '../src/world/scablands-movers.js';

checkOpenLandWalking();
const {cutSites} = await import('./sites-outlines.mjs');
const {siteWalkData} = await import('../src/world/sites-walk-data.js');
const {isDeepStrictEqual} = await import('node:util');
assert.ok(isDeepStrictEqual(await cutSites('openland'),siteWalkData.openland),
  'open land walking cells match a fresh cut of the drawings');
const townCut = await tinTownOutline();
assert.deepEqual(townCut.boxes, TIN_TOWN_WALK, 'fresh cuts of Tin Town, both rooms, the Mall and the road match the shipping collision');
const townStates = new Set(townCut.boxes.map(([state]) => state));
for (const state of ['town', 'mall', 'service-shells', 'forge-shed', 'bess-shed', 'dry-pump',
  'dry-pump/valve', 'dry-pump/lamp-0', 'dry-pump/lamp-1', 'mission-board', 'toll', 'toll/closed', 'toll/open',
  'toll/buggy', 'stall/gate', 'stake/the-pump']) assert.ok(townStates.has(state), state);
for (const [name, reason] of townCut.exceptions) console.log(name + ' — ' + reason);
const {rows, exceptions} = await night1Outline();
assert.deepEqual(rows, NIGHT_1_WALK, 'the walking list matches a fresh cut of the real Night 1 scene and both models');
assert.deepEqual(exceptions, [
  ['Night 1 brazier stop circle', 'mark on the ground'],
  ['Night 1 Boneyard door skin', 'moving road obstacle'],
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
checkWalkRecovery(course);
await checkHomeWalking(duel);
function enter(id) {
  world.job.stepIndex = world.job.steps.findIndex(step => step.id === id);
  assert(world.job.stepIndex >= 0);
  world.job.stepState = {};
  enterNight1(world);
}
function active(at, name) {
  return grid.walking.near(at.x, at.z, at.x, at.z, .5).some(solid => solid.walkState === name);
}
const {oven, ovenMouth, dinerDoor, lamp, washTracks} = NIGHT_1_SITES;
assert(active(dinerDoor, 'closed'));
assert(grid.walkPeople.some(person => person.id === 'tin-town-folk-2'), 'the town folk are in the walking grid');
assert(!grid.walkPeople.some(person => person.id === 'dot'), 'Dot is at the closed diner window');
world.night1.route = 'boneyard';
assert(grid.walkPeople.some(person => person.id === 'dot'), 'Dot is outside when the diner opens');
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
    [parking, diner(-9, -12), diner(-9, -1.5), diner(-10, -1.5),
      shifted(oven.position, -2.25, 1.75), shifted(ovenMouth.position, -2, 0)]],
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
    if (step === 'dot-oven') assert(canUseFrom(fighter, ovenMouth, ovenMouth.radius, grid.walking));
    if (step === 'walk-hearth') {
      const target = world.job.steps[world.job.stepIndex].place;
      assert(canUseFrom(fighter, target, target.radius, grid.walking));
    }
    if (step === 'light-gate') assert(canUseFrom(fighter, lamp, lamp.radius, grid.walking));
  }
}
// The two lamp positions are both in range and put the real fence between
// the player and the post only on the outside. Press F through the job input.
enter('light-gate');
const behind = start({x: lamp.position.x, z: gate.z + .8});
const inFront = start({x: lamp.position.x, z: gate.z - 3.75});
assert(canUseFrom(behind, lamp, lamp.radius), 'the far side would qualify by range alone');
assert(!canUseFrom(behind, lamp, lamp.radius, grid.walking), 'the real gate fence interrupts reach');
Object.assign(state, {onFoot: true, fighter: behind, status: 'racing', countdown: 0});
duel.setInput({interact: true});
world.job.stepState = {brandSeconds: 90, brandsUsed: 1};
stepWorldJob(duel, BRAND_RULE.lampSeconds);
assert.equal(world.job.steps[world.job.stepIndex].id, 'light-gate', 'F through the fence does not advance the job');
assert.equal(world.job.stepState.lightingSeconds, 0, 'no lighting progress builds through the fence');
assert(!world.job.stepState.lamps[lamp.id]);
state.fighter = inFront;
stepWorldJob(duel, BRAND_RULE.lampSeconds);
assert.equal(world.night1.lamps[lamp.id], true, 'the same press and time light the lamp from its own side');

enter('walk-hearth');
const door = {x: gate.x + 3.5, z: gate.z};
const doorPosition = start(door);
const doorStart = shifted(door, 0, 2);
function faceDoor(id) {
  const person = createStoryPeople([{id, figure: 'moss', position: doorPosition}])[0];
  grid.setStoryPeople([person]);
  assert(grid.walking.near(door.x, door.z, door.x, door.z).some(solid => solid.id === id));
  state.fighter = start(doorStart);
  state.fighter.yaw = Math.PI;
  return state.fighter;
}
const enemy = faceDoor('clinker');
for (let tick = 0; tick < 240; tick++) stepFighter(course, state, enemy, {forward: true});
assert(enemy.z > door.z && !grid.walkPose('clinker'), 'an opponent still blocks the straight walk');

const fighter = faceDoor('door-villager');
let yielded = false, crossed = false;
for (let tick = 0; tick < 240; tick++) {
  stepFighter(course, state, fighter, {forward: true});
  yielded ||= !!grid.walkPose('door-villager');
  crossed ||= fighter.z < door.z - 1;
}
assert(yielded && crossed, 'the villager yields and the fighter is through in two seconds');
assert(!grid.walkPose('door-villager'), 'the villager has gone back once the player passes');
assert(grid.near(door.x, door.z, door.x, door.z).some(solid => solid.id === 'door-villager' && solid.z === doorPosition.z),
  'the car hull keeps the original story collision');

// Jobs without a walking camp still serialize for the HUD.
const {createJobSolidGrid} = await import('../src/world/scablands-solids.js');
assert.doesNotThrow(() => JSON.stringify(createJobSolidGrid()), 'a job grid with no walking camp can be written out as text');
console.log('Night 1 drawing, walk grid, recovery, wall reach and doorway yielding passed.');

const night2Cut = await night2Outline();
assert.deepEqual(night2Cut.rows, NIGHT_2_WALK);
assert.deepEqual(night2Cut.attachments, NIGHT_2_WALK_ATTACHMENTS);
assert.deepEqual(night2Cut.exceptions, [
  ['Auntie’s shawl cloth', 'cloth'], ['Brazier flame', 'flame'], ['Brazier ground light', 'light'],
  ['Sparks from the brazier', 'sparks'], ['Brazier smoke column', 'smoke'],
  ['Wash rider roof light', 'light'],
]);
const second = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
second.state.wastelandGateDiscovered = true;
assert(second.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night2Job(29)}));
const camp = second.state.arena.worldJob;
function stageCamp(id) {
  camp.job.stepIndex = camp.job.steps.findIndex(step => step.id === id);
  assert(camp.job.stepIndex >= 0);
  camp.job.stepState = {};
  enterNight2Step(camp);
}
function walker(at) {
  return createFighter(second.course, second.state, second.course.nearest(at.x, at.z));
}
function walk(fighter, yaw, sprint, metres) {
  fighter.yaw = yaw;
  const speed = sprint ? FIGHTER_RULES.sprintMetersPerSecond : FIGHTER_RULES.walkMetersPerSecond;
  for (let i = 0; i < Math.ceil(metres / speed / FIGHTER_STEP_SECONDS); i++)
    stepFighter(second.course, second.state, fighter, {forward: true, sprint});
}
function hasWalkingState(at, name) {
  return camp.solidGrid.walking.near(at.x, at.z, at.x, at.z, .5).some(solid => solid.walkState === name);
}
const fireSite = shifted(town.camp.position, -5, -5);
stageCamp('escaped');
assert(hasWalkingState(fireSite, 'campLights'));
stageCamp('tower');
assert(!hasWalkingState(fireSite, 'campLights'));
const saltSite = shifted(town.gate, -2.8, 9.4);
stageCamp('salt');
assert(hasWalkingState(saltSite, 'salt'));
stageCamp('gate');
assert(!hasWalkingState(saltSite, 'salt'));
// Read the drawn inner edges of the shelter's pipe feet throughout ankle-to-head
// height. Their radius tapers and the Wash ground slopes under the lean-to.
const shelterLook = createNight2Look();
function shelterOpening(centre, x, z, tx, tz) {
  const origin = shifted(centre,x,z);
  const ground = scablandsSurfaceHeightAt(origin.x,origin.z);
  const meshes = [];
  shelterLook.group.traverseVisible(mesh => {
    if (mesh.isMesh && !mesh.userData.walkThrough) { mesh.material.side = DoubleSide; meshes.push(mesh); }
  });
  return [-1,1].map(sign => {
    let distance = Infinity;
    const direction = new Vector3(sign*tx,0,sign*tz);
    for (let cm=20;cm<=200;cm+=2) {
      const ray = new Raycaster(new Vector3(origin.x,ground+cm/100,origin.z),direction);
      distance = Math.min(distance,ray.intersectObjects(meshes,false)[0]?.distance ?? Infinity);
    }
    return shifted(origin,direction.x*distance,direction.z*distance);
  });
}
for (const {id, cart} of camp.storyPeople.filter(person => person.cart)) {
  assert(camp.solidGrid.walking.near(cart.x, cart.z, cart.x, cart.z, .5)
    .some(solid => solid.ownerId === id && solid.walkState === 'cart'));
}
for (const [stage, centre, dx, dz] of [
  ['escaped', town.campShelter.position, 0, 0], ['at-hearth', town.pump.position, -6, 8],
]) {
  stageCamp(stage);
  shelterLook.update(camp,0,()=>0,[]);
  shelterLook.group.updateMatrixWorld(true);
  for (const offset of [-5, 5]) {
    const roof = shifted(centre, dx, dz + offset);
    // The second Wash brazier splits its east side into two usable gaps while lit.
    const east = stage === 'escaped' && offset === 5
      ? [['east by the windbreak',4,-1,0,1],['east by the front post',4,2,0,1]] : [['east',4,0,0,1]];
    for (const [side, x, z, tx, tz] of [['front',0,3,1,0],['west',-4,0,0,1],...east]) {
      const jambs = shelterOpening(roof,x,z,tx,tz);
      checkWalkOpening(second,stage+' shelter '+offset+' '+side,...jambs,1);
    }
    for (const sprint of [false, true]) {
      const under = walker(shifted(roof, -1, 4.25));
      walk(under, Math.PI, sprint, 3.5);
      assert(under.z < roof.z + 1 && !under.contacts, stage + ': walk under the roof');
    }
    const post = shifted(roof, -4, 3);
    const before = walker(shifted(post, 0, 1.8));
    walk(before, Math.PI, true, 2.8);
    assert(before.contacts && before.z > post.z, stage + ': the drawn post stops a sprint');
    const otherSide = {...post, y: before.y, z: post.z - .9};
    assert(canUseFrom(before, otherSide, 3));
    assert(!canUseFrom(before, otherSide, 3, camp.solidGrid.walking), 'the post interrupts the use line');
    second.state.fighter = before;
    const parked = second.course.nearest(otherSide.x, otherSide.z);
    Object.assign(second.state, {s: parked.s, lateral: parked.lateral});
    assert(!fighterCanReachCar(second), 'F cannot board through the post');
  }
}
shelterLook.dispose();
console.log('Night 2 drawings, both shelters at the Wash and pump, and use lines passed.');

// Trace the authored paths with the foot mover against the fixed scene.
// The escaping group and its carts are moving together, not parked at their starting spots.
function walkPath(person, movingIds) {
  const fixed = {walking: {near: (...args) => camp.solidGrid.movers.walking.near(...args)
    .filter(solid => !movingIds.has(solid.ownerId) && !movingIds.has(solid.id))}};
  let from = {...person.position};
  for (const goal of person.path) {
    const distance = Math.hypot(goal.x - from.x, goal.z - from.z);
    const steps = Math.max(1, Math.ceil(distance / .2));
    const start = from;
    for (let i = 1; i <= steps; i++) {
      const to = {x: start.x + (goal.x - start.x) * i / steps, z: start.z + (goal.z - start.z) * i / steps};
      const next = stepMover(from, to, {radius: person.radius, grade: FOOT_GRADE, grid: fixed, height: from.y});
      assert.equal(next.blocked, false, person.id + ' path blocked at ' + to.x + ', ' + to.z);
      from = next;
    }
  }
}
stageCamp('chase');
const runner = camp.storyPeople.find(person => person.id === 'dace');
assert(runner.path.length);
walkPath(runner, new Set([runner.id]));
stageCamp('tower');
camp.crewGoalTaken = true;
assert(watchNight2Camp(camp, () => {}));
const escaping = camp.storyPeople.filter(person => person.path.length);
assert.equal(escaping.length, 11);
const movingIds = new Set(escaping.map(person => person.id));
for (const person of escaping) walkPath(person, movingIds);
console.log('Dace and all eleven Walkers have clear fixed paths.');

// At the real gate-talk target, range alone qualifies. The villager blocks the
// use line until the player walks towards them and they step clear.
stageCamp('walk-to-gate');
const gateTalk = town.gateTalk.position;
const villager = createStoryPeople([{id: 'gate-villager', figure: 'moss', position: {...gateTalk}}])[0];
camp.storyPeople = [villager];
camp.solidGrid.setStoryPeople(camp.storyPeople);
const waiting = walker(shifted(gateTalk, 0, -1.9));
waiting.yaw = 0;
Object.assign(second.state, {onFoot: true, fighter: waiting, status: 'racing', countdown: 0});
assert(canUseFrom(waiting, town.gateTalk, town.gateTalk.radius));
stepWorldJob(second, 1 / 60);
assert.equal(camp.job.steps[camp.job.stepIndex].id, 'walk-to-gate');
let steppedAside = false;
for (let frame = 0; frame < 180 && camp.job.steps[camp.job.stepIndex].id === 'walk-to-gate'; frame++) {
  stepFighter(second.course, second.state, waiting, {forward: true});
  steppedAside ||= !!camp.solidGrid.walkPose(villager.id);
  stepWorldJob(second, FIGHTER_STEP_SECONDS);
}
assert(steppedAside, 'the Night 2 villager stepped clear');
assert.equal(camp.job.steps[camp.job.stepIndex].id, 'gate');

const {packedRatchet} = await import('./ratchet-outlines.mjs');
const {RATCHET_WALK} = await import('../src/world/ratchet-walk-outlines.js');
assert.deepEqual(packedRatchet(), RATCHET_WALK, 'Ratchet fittings and each walkable floor match the current drawing');
await checkLowHeadroom();
checkHomeFenceRing();

await import('./site-outpost-checks.mjs');
await import('./sites-walk-checks.mjs');
await import('./site-dam-checks.mjs');
