// The gas load rules (Big Bess's tank), checked against the rule files themselves, with no scripted drive and no saved
// progress: holes, the hose, blocks to burn, riders, plugs, checkpoints, restart and result, plus the furnace sightings,
// the gas gauge, the tank drawing and the forge look. Five Cold Nights and the gas run still use these files.
// The job below is a small fixture of this suite. It stands in for the removed Slow Ride job and is built only from the rule
// files, the Tin Road and the land's own places. Where a check runs inside a real Duel, it is the same Duel the game uses.
import strictAssert from 'node:assert/strict';
import '../src/story/ember-lines.js'; // Moss's and Auntie Solder's words, read through the job code
import {furnaceSighting, FURNACE_PACING} from '../src/world/jobs/furnace-sightings.js';
import {ROAD_NET, roadPointFrom} from '../src/world/scablands-road.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {GAS_LOAD_RULE, GAS_LOAD_LINES, GAS_RAID_LINES, GAS_FLASH_LINE, GAS_DRY_LINE, gasLoadBlocks, gasLoadRaids, gasLoadFlash,
  gasLoadPlug, gasLoadCheckpoint, gasLoadRestart, gasLoadResult} from '../src/world/jobs/gas-load-rule.js';
import {burnBarricades} from '../src/world/jobs/barricade.js';
import {createKnowledge, jobFacts, learn} from '../src/world/scablands-map.js';
import {alongPath, metresAtPlace, stepEscort, escortCarStart} from '../src/world/jobs/steps/escort.js';
import {worldHudModel, drawGasGauge} from '../src/world/world-hud.js';
import {Duel} from '../src/game.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {createForge} from '../src/world/forge-look.js';
import {createBrandLamps} from '../src/world/brand-lamps.js';
import {createGasLoadView} from '../src/world/gas-load-view.js';
import {startFlamethrower} from '../src/arsenal/flamethrower.js';
import {worldJobMapData} from '../src/route-map.js';
import {worldJobHitTargets, reportWorldJobThingHit} from '../src/arena/modes/world-job.js';
import {arenaReward, settleArenaResult} from '../src/arena/arena-settlement.js';
import {arenaResultsScreen} from '../src/screen-arena.js';
import {LAND} from '../src/world/scablands-names.js';
import {tinTownGateFor} from '../src/world/tin-town-gate.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {brandSites} from '../src/world/jobs/brand-sites.js';

// Every assertion is counted, so that the closing line says how many were made.
let checks = 0;
const assert = {
  ok: (value, message) => {strictAssert.ok(value, message); checks++;},
  equal: (actual, expected, message) => {strictAssert.equal(actual, expected, message); checks++;},
  notEqual: (actual, expected, message) => {strictAssert.notEqual(actual, expected, message); checks++;},
  deepEqual: (actual, expected, message) => {strictAssert.deepEqual(actual, expected, message); checks++;},
};

// ---- The fixture job: an escort with a gas load, on the real Tin Road -----------------------------------------------------
const path = (...places) => Object.freeze(places);
function gasLoadJob() {
  const {at} = LAND;
  const place = (id, point, radius = 12) => Object.freeze({id, position: Object.freeze({x: point.x, y: 0, z: point.z}), radius});
  const net = ROAD_NET, southGate = tinTownGateFor(LAND).gate, townLights = brandSites(LAND);
  const roadPath = path(...net.road('tin-road').points.map((point, index) => place(`bess-tin-road-${index}`, point)),
    place('bess-south-gate', {x: southGate.x, z: southGate.z}),
    place('bess-inside-gate', {x: southGate.x, z: southGate.z - GAS_LOAD_RULE.arrivalGateInsideMetres}),
    place('bess-forge-turn', at('tin-town', GAS_LOAD_RULE.tankBayEastMetres, southGate.z - LAND.at('tin-town').z - GAS_LOAD_RULE.arrivalGateInsideMetres)),
    place('bess-forge-tank', at('tin-town', GAS_LOAD_RULE.tankBayEastMetres, GAS_LOAD_RULE.tankBaySouthMetres), 1));
  const meeting = place('moss-meeting', escortCarStart(roadPath, 0, GAS_LOAD_RULE.meetingSideMetres), GAS_LOAD_RULE.meetingRadiusMetres);
  const tinRoad = {points: roadPath.map(item => item.position)}, tinStart = tinRoad.points[0];
  const tinLength = tinRoad.points.slice(1).reduce((sum, point, index) => sum +
    Math.hypot(point.x - tinRoad.points[index].x, point.z - tinRoad.points[index].z), 0);
  const raids = path(...GAS_LOAD_RULE.raidShares.map((share, index) => {
    const point = roadPointFrom(tinRoad, tinStart.x, tinStart.z, tinLength * share);
    const ahead = roadPointFrom(tinRoad, tinStart.x, tinStart.z, tinLength * share + 1);
    const heading = Math.atan2(ahead.x - point.x, ahead.z - point.z), side = index % 2 ? -1 : 1;
    return Object.freeze({id: `bess-raid-${index + 1}`, share, side,
      place: place(`bess-raid-post-${index + 1}`, {x: point.x + Math.cos(heading) * side * GAS_LOAD_RULE.raidSideMetres,
        z: point.z - Math.sin(heading) * side * GAS_LOAD_RULE.raidSideMetres})});
  }));
  const raiders = path(...raids.flatMap(raid => Array.from({length: GAS_LOAD_RULE.raidCount}, (_, index) =>
    Object.freeze({id: `${raid.id}-rider-${index + 1}`, raidId: raid.id, raidIndex: index, gasRaid: true,
      stationSide: raid.side * (index ? -1 : 1), renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 100,
      start: place(`${raid.id}-start-${index + 1}`, {...raid.place.position,
        z: raid.place.position.z + index * GAS_LOAD_RULE.raidRiderSpacingMetres})}))));
  const blocks = path(...GAS_LOAD_RULE.blockShares.map((share, index) => {
    const metres = tinLength * share;
    const point = roadPointFrom(tinRoad, tinStart.x, tinStart.z, metres);
    const ahead = roadPointFrom(tinRoad, tinStart.x, tinStart.z, metres + 1);
    return Object.freeze({id: `bess-road-block-${index + 1}`, metres, car: index === 1,
      position: Object.freeze({...point, y: scablandsSurfaceHeightAt(point.x, point.z)}),
      heading: Math.atan2(ahead.x - point.x, ahead.z - point.z)});
  }));
  const blockCars = path(...[blocks[1], blocks[2]].map((block, index) => {
    const point = index === 0 ? block.position : roadPointFrom(tinRoad, tinStart.x, tinStart.z, block.metres + GAS_LOAD_RULE.riderBehindMetres);
    return Object.freeze({id: index === 0 ? block.id : 'bess-block-rider', gasBlockCar: index === 0, gasBlockRider: index === 1,
      renderCar: 'dusthawk_rally', ...(index === 1 && {vehicleLook: 'ash-raider-buggy'}), health: 100,
      heading: block.heading + Math.PI / 2, start: place(`bess-block-car-${index}`, point)});
  }));
  return Object.freeze({id: 'gas-load-fixture', storyId: 'everburn', number: 4, name: 'Gas load fixture', kind: 'escort',
    captions: Object.freeze({...GAS_LOAD_LINES, ...GAS_RAID_LINES, 'gas.flash': GAS_FLASH_LINE, 'gas.dry': GAS_DRY_LINE}),
    resultLineId: 'story.ember.auntie-solder.6',
    easy: Object.freeze({truckHealth: 100, raiderPressure: 'low', breakdownRecovery: 'one-rest-then-restart'}), lineId: 'story.ember.moss.1',
    steps: [Object.freeze({kind: 'escort', what: 'Open the road and keep the raiders off her tank.', gasLoad: true, meeting,
      gasTank: place('forge-gas-tank', at('tin-town', GAS_LOAD_RULE.tankEastMetres, GAS_LOAD_RULE.tankSouthMetres)),
      gasFurnacePlace: place('gas-furnace-high-ground', at('tin-town', GAS_LOAD_RULE.arrivalFurnaceEastMetres, GAS_LOAD_RULE.arrivalFurnaceSouthMetres)),
      gasLamps: townLights.lamps,
      blocks, barriers: path(blocks[0], blocks[2]), waitingActors: blockCars,
      hoseFrom: place('bess-plane-wing', at('boneyard', 13, -32)), actorId: 'big-bess',
      actor: {id: 'big-bess', renderCar: false, escort: true, health: 100, speed: GAS_LOAD_RULE.speedKmh / 3.6, path: roadPath},
      path: roadPath, destination: roadPath.at(-1),
      carStart: escortCarStart(roadPath, GAS_LOAD_RULE.carStartBehindMetres, GAS_LOAD_RULE.carStartSideMetres),
      speed: GAS_LOAD_RULE.speedKmh / 3.6, health: 100, restLineId: 'story.ember.moss.3', restartFrom: 'last-marker', restSeconds: 3,
      lentWeapon: 'flamethrower', giveUpLineId: 'story.ember.moss.10',
      gasRaids: raids, gasRaiders: raiders,
      sayAtShare: [{share: .3, lineId: 'story.ember.moss.4'}],
      arrivalHold: Object.freeze({seconds: GAS_LOAD_RULE.arrivalSeconds, catchAt: GAS_LOAD_RULE.arrivalCatchSeconds}),
      gasArrivalLineId: 'story.ember.auntie-solder.6', reward: 'scrap'})]});
}

const definition = gasLoadJob();
const step = definition.steps[0];
assert.equal(step.gasLoad, true);
// The car starts the rule's distance behind her first place, on the line of her road (escort.js).
const startAt = escortCarStart(step.path, GAS_LOAD_RULE.carStartBehindMetres, GAS_LOAD_RULE.carStartSideMetres);
assert.ok(Math.abs(Math.hypot(startAt.x - step.path[0].position.x, startAt.z - step.path[0].position.z) - 60) < .1);
const truck = {id: step.actorId, health: 100, position: step.path[0].position, pathIndex: 1};
let job = createJob(definition, 7);
const tick = (position, speedKmh = 0, onFoot = false, dt = .1) => {
  job = stepJob(job, {player: {position}, speedKmh, onFoot, actors: [truck]}, dt);
  return job.requests;
};
const followSpeed = requests => requests.find(request => request.type === 'follow')?.speed;

// ---- 1. The meeting with Moss, through the job engine ---------------------------------------------------------------------
assert.equal(followSpeed(tick(step.carStart)), 0, 'Bess waits before the meeting.');
assert.equal(job.stepState.gasMeeting, undefined);
assert.equal(job.stepState.gas, 100, 'The tank starts full before the meeting.');
assert.equal(job.stepState.holes, 0);
assert.equal(followSpeed(tick(step.meeting.position, 10)), 0, 'Driving through does not start it.');
assert.equal(job.stepState.gasMeeting, undefined);
tick(step.meeting.position, 0, true);
assert.equal(job.stepState.gasMeeting, undefined, 'Walking into the ring does not start it.');
const heard = [];
let requests = tick(step.meeting.position);
for (let i = 0; i < 110; i++) {
  heard.push(...requests.filter(request => request.type === 'say').map(request => request.lineId));
  if (!job.stepState.gasLoaded) assert.equal(followSpeed(requests), 0, 'Bess waits for all the lines.');
  requests = tick(step.meeting.position);
}
assert.deepEqual(heard, [...Object.keys(GAS_LOAD_LINES), 'story.ember.moss.1']);
assert.equal(job.stepState.gasLoaded, true);
assert.equal(followSpeed(requests), 32 / 3.6);
assert.ok(!requests.some(request => request.type === 'say'), 'The meeting does not repeat.');
console.log('Gas load: meeting checks passed.');

// ---- 2. The gas gauge and the shared escort's health rule -----------------------------------------------------------------
for (const onFoot of [true, false]) {
  for (const [gas, holes] of [[undefined, undefined], [100, 0], [79, 1], [40, 2], [0, 3]]) {
    const stepState = Object.freeze(gas === undefined ? {} : {gas, holes});
    const worldJob = {job: {steps: [step], stepIndex: 0, stepState}, actors: [truck]};
    const before = JSON.stringify(worldJob);
    const hud = worldHudModel({worldJob, onFoot});
    assert.deepEqual(hud.gas, {value: gas ?? 100, max: 100, holes: holes ?? 0});
    assert.equal(hud.truck, null, 'Gas replaces health only for a gas load.');
    const removed = [], properties = {}, attributes = {};
    const gauge = {style: {setProperty: (key, value) => {properties[key] = value;}},
      classList: {remove: (...names) => removed.push(...names)},
      setAttribute: (key, value) => {attributes[key] = value;}};
    const bar = {style: {}}, label = {}, note = {};
    drawGasGauge(hud.gas, gauge, bar, label, note);
    assert.equal(label.textContent, 'GAS');
    assert.equal(bar.style.width, `${(gas ?? 100).toFixed(1)}%`);
    assert.equal(note.textContent, `${gas ?? 100} / 100. ${holes ?? 0} ${(holes ?? 0) === 1 ? 'hole' : 'holes'} open.`);
    assert.equal(attributes['aria-label'], `Gas is ${gas ?? 100} out of 100. ${holes ?? 0} ${(holes ?? 0) === 1 ? 'hole' : 'holes'} open.`);
    assert.deepEqual(removed, ['is-out', 'is-losing', 'is-flashing']);
    assert.equal(properties['--ember-glow'], ((gas ?? 100) / 100).toFixed(2));
    assert.equal(JSON.stringify(worldJob), before, 'The gauge never changes the tank.');
  }
}
const oldEscort = {...step, gasLoad: false, ambushes: [{id: 'legacy', count: 2, place: step.path[1]}]};
const oldHud = worldHudModel({worldJob: {job: {steps: [oldEscort], stepIndex: 0, stepState: {}}, actors: [truck]}});
assert.deepEqual(oldHud.truck, {value: 100, max: 100});
assert.equal(oldHud.gas, null);
assert.equal(worldHudModel().gas, null);
const emptyHealth = {...truck, health: 0};
const moving = stepEscort(step, {gasLoaded: true, gas: 73, holes: 1}, {actors: [emptyHealth]}, .1);
assert.equal(moving.state.gas, 72.95, 'An open hole drains gas while health is ignored.');
assert.equal(moving.state.holes, 1);
assert.equal(followSpeed(moving.requests), step.speed, 'The obsolete health rule cannot stop a gas load.');
assert.equal(stepEscort(oldEscort, {}, {actors: [emptyHealth]}, .1).state.rested, true,
  'The shared escort still rests at zero health.');
console.log('Gas load: gas gauge and health isolation checks passed.');

// ---- 3. The blocks: shares, stops, burn times, hard knocks ----------------------------------------------------------------
const total = metresAtPlace(step.path, step.path.length - 1);
assert.equal(step.blocks.length, 3);
for (const [index, block] of step.blocks.entries()) {
  assert.ok(Math.abs(block.metres / total - GAS_LOAD_RULE.blockShares[index]) < 1e-10);
  assert.ok(Math.abs(alongPath(step.path, block).metres - block.metres) < 1e-8);
}
const knowledge = createKnowledge();
learn(knowledge, {car: step.carStart, ...jobFacts({job: {steps: [step], stepIndex: 0}})});
assert.equal(knowledge.barricades.size, 3, 'All blocks are on the map from the start.');
const flame = id => ({id, kind: 'barricade', burnable: true, flame: true});
let blocks = {gasLoaded: true};
const blockTick = (along, dt, facts = {}) => {
  const out = gasLoadBlocks(step, blocks, facts, along, dt);
  blocks = out.state;
  return out;
};
const first = step.blocks[0];
assert.equal(blockTick(first.metres - 30, 1).speed, 5, 'The mover is capped before the stop.');
assert.equal(blockTick(first.metres - 25, .1).speed, 0);
assert.equal(blocks.stoppedBlock, first.id);
// A block burns in GAS_LOAD_RULE.blockBurnSeconds of flame, so that one 3 second burst of the flamethrower opens it. Half a
// second at a time: nothing burns before the last half.
const halves = Math.round(GAS_LOAD_RULE.blockBurnSeconds / .5);
assert.equal(halves * .5, GAS_LOAD_RULE.blockBurnSeconds);
assert.ok(GAS_LOAD_RULE.blockBurnSeconds < 3, 'One burst of the flamethrower (3 s) opens a block.');
for (let half = 0; half < halves - 1; half++) {
  const out = blockTick(first.metres - 25, .5, {thingsHit: [flame(first.id), flame(first.id)]});
  assert.equal(out.events.length, 0, 'Multiple flame contacts cannot burn faster.');
}
const burnt = blockTick(first.metres - 25, .5, {thingsHit: [flame(first.id)]});
assert.deepEqual(burnt.events, [{type: 'burn', id: first.id}]);
assert.equal(burnt.speed, 0);
for (let second = 0; second < 7; second++) assert.equal(blockTick(first.metres - 25, 1).speed, 0);
assert.equal(blockTick(first.metres - 25, 1).speed, step.speed, 'Moving off takes eight seconds after removal.');
// The mover can leave a hair of distance to the stopping place; she is stopped there all the same.
{
  const hair = gasLoadBlocks(step, {gasLoaded: true}, {}, first.metres - 25 - 1e-12, .1);
  assert.equal(hair.speed, 0);
  assert.equal(hair.state.stoppedBlock, first.id, 'A hair short of the stopping place is stopped at the block.');
  assert.equal(hair.state.blockRestartLeft, GAS_LOAD_RULE.blockRestartSeconds);
}
// The gauge shows the gas rounded down, so that the figure is never above the grade it is paid at.
{
  const note = {}, label = {}, gauge = {style: {setProperty() {}}, classList: {remove() {}}, setAttribute() {}};
  drawGasGauge({value: 79.2, max: 100, holes: 0}, gauge, {style: {}}, label, note);
  assert.equal(note.textContent, '79 / 100. 0 holes open.');
  assert.equal(gasLoadResult(79.2).pay, GAS_LOAD_RULE.mostPay);
}
const parked = step.blocks[1];
blockTick(0, .1, {carContacts: [{id: parked.id, kmh: 19.99}]});
assert.ok(!blocks.clearedBlocks.includes(parked.id));
blockTick(0, .1, {carContacts: [{id: parked.id, kmh: 20}]});
assert.ok(blocks.clearedBlocks.includes(parked.id));
blocks = {gasLoaded: true};
const clearEarly = blockTick(0, 4, {thingsHit: step.barriers.map(barrier => flame(barrier.id)),
  carContacts: [{id: parked.id, kmh: 20}]});
assert.equal(clearEarly.state.clearedBlocks.length, 3);
for (let along = 0; along < total; along += step.speed) {
  assert.equal(blockTick(along, 1).speed, step.speed, 'Cleared early means Bess never stops.');
  assert.equal(blocks.stoppedBlock, null);
}
// With no burn time named, a flame contact burns a barricade at once (the shared default, still used by the carry step).
const immediate = burnBarricades(step.barriers, {}, [flame(first.id)], 0);
assert.deepEqual(immediate.events, [{type: 'burn', id: first.id}], 'The default keeps its immediate burn.');
assert.deepEqual(burnBarricades(step.barriers, {}, [{...flame(first.id), flame: false}], 10, 4).events, []);
console.log('Gas load: blocks, burn times, hard knocks, map and moving-off checks passed.');

// ---- 4. A real burst of flame must report sustained contact, not one frame per burst ---------------------------------------
{
  const flameDuel = new Duel({seed: 7, featureFlags: {'hidden-road': true, arsenal: true}});
  flameDuel.state.wastelandGateDiscovered = true;
  assert.ok(flameDuel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 7,
    cpuDifficulty: 'easy', opponents: [], job: definition}));
  flameDuel.state.status = 'racing';
  const flameWorld = flameDuel.state.arena.worldJob;
  flameWorld.job.stepState = {gasLoaded: true, gas: 100, holes: 0};
  flameDuel.setInput({throttle: 0, brake: 0, steer: 0});
  flameDuel.step(.01);
  const pose = flameDuel.course.nearest(first.position.x - Math.sin(first.heading) * 6,
    first.position.z - Math.cos(first.heading) * 6);
  Object.assign(flameDuel.state, {s: pose.s, lateral: pose.lateral, speedMph: 0,
    headingError: first.heading - flameDuel.course.at(pose.s).heading});
  assert.ok(flameDuel.fireWeapon('flamethrower'), 'The loaned car flamethrower fires.');
  // One burst, held from within reach, opens the block: 300 ticks of 0.01 s are the burst's 3 seconds.
  let ticksToBurn = 0;
  for (let tick = 0; tick < 2400 && !flameWorld.job.stepState.burntBarricades?.includes(first.id); tick++, ticksToBurn++) {
    const heat = flameWorld.job.stepState.barrierHeat?.[first.id] ?? 0;
    if (heat < GAS_LOAD_RULE.blockBurnSeconds)
      assert.ok(!flameWorld.job.stepState.burntBarricades?.includes(first.id));
    flameDuel.fireWeapon('flamethrower');
    flameDuel.step(.01);
  }
  assert.ok(flameWorld.job.stepState.burntBarricades?.includes(first.id),
    `Live flame burns the timber block (heat ${flameWorld.job.stepState.barrierHeat?.[first.id] ?? 0}).`);
  const heat = flameWorld.job.stepState.barrierHeat[first.id];
  assert.ok(heat >= GAS_LOAD_RULE.blockBurnSeconds && heat < GAS_LOAD_RULE.blockBurnSeconds + .02, 'Removal needs the seconds of flame contact that the rule names.');
  assert.ok(ticksToBurn <= 300, `The block opens within the first burst (${ticksToBurn} ticks).`);
  assert.ok(!flameWorld.solidGrid.barricades.some(barrier => barrier.id === first.id));
}
console.log(`Gas load: live flame removes its block at ${GAS_LOAD_RULE.blockBurnSeconds} seconds of contact, within one burst.`);

// ---- 5. The existing simulation stepped at staged contacts (no drive route) -----------------------------------------------
const duel = new Duel({seed: 7, featureFlags: {'hidden-road': true, arsenal: true}});
duel.state.wastelandGateDiscovered = true;
assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 7,
  cpuDifficulty: 'easy', opponents: [], job: definition}), true);
duel.state.status = 'racing';
duel.setInput({throttle: 0, brake: 1, steer: 0});
const world = duel.state.arena.worldJob;
world.job.stepState = {gasLoaded: true, gas: 100, holes: 0};
duel.step(.01);
assert.equal(world.solidGrid.barricades.length, 2, 'Both timber blocks use the existing solid grid.');
const parkedActor = world.actors.find(actor => actor.id === parked.id);
assert.ok(parkedActor?.renderCar, 'The parked driver is a real car actor.');
assert.ok(worldJobHitTargets(duel).some(target => target.id === first.id && target.burnable));
const knock = kmh => {
  world.carContacts = [{actor: parkedActor, kmh, nx: Math.sin(parked.heading), nz: Math.cos(parked.heading)}];
  duel.step(.01);
};
knock(19.99);
assert.equal(parkedActor.ramRetreat, undefined, 'A soft touch leaves the parked car in place.');
assert.ok(!world.job.stepState.clearedBlocks.includes(parked.id));
duel.state.worldJobThingsHit = [{id: parked.id, flame: true, damage: 100}];
duel.step(.01);
assert.equal(parkedActor.health, 100, 'Flame cannot replace the designed hard knock.');
knock(20);
assert.ok(world.job.stepState.clearedBlocks.includes(parked.id));
assert.ok(parkedActor.ramRetreat, 'The knocked driver uses the existing ram retreat.');
assert.ok(parkedActor.speed > 0, 'The knocked car drives away.');
const fenceHit = flame(first.id);
for (let tick = 0; tick < 481; tick++) {
  duel.state.worldJobThingsHit = [fenceHit];
  duel.step(1 / 120);
}
assert.ok(world.job.stepState.burntBarricades.includes(first.id));
assert.equal(world.solidGrid.barricades.length, 1, 'The burnt block leaves the shared solid grid.');
console.log('Gas load: shared car contacts, retreat, flame targets and solids checks passed.');

// ---- 6. The four raids: one horn each, hole clocks, the three hole limit, gas loss, defeated riders -----------------------
const raidView = {difficulty: 'medium', actors: []};
let raidState = {gas: 100, holes: 0};
const raidTick = (share, seconds = 0) => {
  const out = gasLoadRaids(step, raidState, raidView, truck, share, seconds);
  raidState = out.state;
  return out;
};
assert.equal(raidTick(.149).events.length, 0);
for (const [index, raid] of step.gasRaids.entries()) {
  assert.equal(raid.share, GAS_LOAD_RULE.raidShares[index]);
  assert.equal(raid.side, index % 2 ? -1 : 1);
  assert.ok(raid.place.id);
  const setOut = raidTick(raid.share);
  assert.deepEqual(setOut.events, [{type: 'gasRaid', id: raid.id}]);
  // Moss says once where the riders come from, by the compass (north is toward smaller z, east toward larger x).
  const said = setOut.requests.filter(request => request.type === 'say').map(request => request.lineId);
  const dx = raid.place.position.x - truck.position.x, dz = raid.place.position.z - truck.position.z;
  assert.deepEqual(said, [`gas.raid.${Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : (dz > 0 ? 'south' : 'north')}`]);
  assert.ok(GAS_RAID_LINES[said[0]].startsWith('Moss: Riders are coming in from the '));
  const again = raidTick(raid.share);
  assert.equal(again.events.length, 0, 'Each horn sounds once.');
  assert.equal(again.requests.filter(request => request.type === 'say').length, 0, 'And Moss says it once.');
}
raidView.actors = step.gasRaiders.map(def => ({id: def.id, health: 100, position: {...truck.position}}));
let out = raidTick(1, 3);
assert.equal(out.events.filter(event => event.type === 'gasLeak').length, 3);
assert.equal(raidState.holes, 3, 'At most three holes open, however many riders reach her.');
assert.equal(raidState.gas, 100, 'Gas starts leaking when the hole opens.');
assert.equal(raidTick(1, 3).events.length, 0, 'A full set of holes emits no extra leak cue.');
raidState = {gas: 100, holes: 0};
raidView.difficulty = 'easy';
raidView.actors = [{id: step.gasRaiders[0].id, health: 100, position: {...truck.position}},
  {id: step.gasRaiders[1].id, health: 100, position: {...truck.position}}];
assert.equal(raidTick(.15, 2.99).state.holes, 0);
assert.equal(raidTick(.15, .01).state.holes, 1, 'Only one rider on Easy opens a hole.');
assert.equal(raidTick(.15, 1).state.gas, 99.75, 'Easy loses a quarter gas per hole per second.');
raidView.actors[0].drivenOff = true;
assert.equal(raidTick(.15, 6).state.holes, 1, 'A rammed rider opens no more holes.');
raidView.actors[0].health = 0;
assert.equal(raidTick(.15, 6).state.holes, 1, 'A burnt rider opens no more holes.');
console.log('Gas load: four raids, one horn each, hole clocks, limit, gas loss and defeated riders passed.');

// ---- 7. Raiders in the live job: real car actors, map mark, pursuit, ram retreat, flame ---------------------------------
const raidTruck = world.actors.find(actor => actor.id === step.actorId);
world.job.stepState = {...world.job.stepState, gasRaids: [step.gasRaids[0].id]};
duel.step(.01);
const firstRider = world.actors.find(actor => actor.id === step.gasRaiders[0].id);
assert.ok(firstRider?.renderCar, 'A raid uses a real car actor.');
assert.equal(world.actors.some(actor => actor.id === step.gasRaiders[1].id), false,
  'Easy spawns only one rider per raid.');
assert.ok(worldJobMapData(duel.course, duel.state).marks.some(mark => mark.kind === 'rider' &&
  mark.position === firstRider.position), 'The active rider is marked on the map.');
const startGap = Math.hypot(firstRider.position.x - raidTruck.position.x, firstRider.position.z - raidTruck.position.z);
for (let tick = 0; tick < 120; tick++) duel.step(1 / 120);
assert.ok(Math.hypot(firstRider.position.x - raidTruck.position.x, firstRider.position.z - raidTruck.position.z) < startGap,
  'The existing pursuit mover takes the rider toward Bess.');
firstRider.position = {...raidTruck.position, x: raidTruck.position.x + 6};
world.job.stepState.holeClocks = {[firstRider.id]: 2.99};
duel.step(.02);
assert.equal(world.job.stepState.holes, 1, 'Real actor facts open a hole.');
world.carContacts = [{actor: firstRider, kmh: 20, nx: 1, nz: 0}];
duel.step(.01);
assert.ok(firstRider.ramRetreat, 'A raid rider uses the existing ram retreat.');
const holesAfterRam = world.job.stepState.holes;
for (let tick = 0; tick < 1100; tick++) duel.step(1 / 120);
assert.equal(world.job.stepState.holes, holesAfterRam);
assert.equal(firstRider.gasDrivenOff, true, 'A rammed rider never returns.');
// Flame drives a rider off as a ram does.
{
  const burned = {id: 'flame-check-rider', position: {...raidTruck.position, x: raidTruck.position.x + 9}, health: 100, renderCar: 'dusthawk_rally'};
  const def = step.waitingActors.find(item => item.gasRaid) ?? step.gasRaiders[0];
  Object.assign(burned, {id: def.id === firstRider.id ? step.gasRaiders.find(item => item.id !== firstRider.id).id : def.id});
  world.actors = world.actors.filter(actor => actor.id !== burned.id).concat(burned);
  assert.equal(burned.ramRetreat, undefined);
  reportWorldJobThingHit(duel, {id: burned.id, actorId: burned.id, kind: 'actor', position: burned.position, flame: true});
  duel.step(.01);
  assert.ok(burned.ramRetreat, 'Flame turns a raid rider away.');
  const car = duel.course.worldAt(duel.state.s, duel.state.lateral);
  assert.ok(Math.hypot(burned.ramRetreat.x - car.x, burned.ramRetreat.z - car.z) > Math.hypot(burned.position.x - car.x, burned.position.z - car.z),
    'He turns away from the car.');
}
console.log('Gas load: Easy car count, map, shared pursuit and permanent ram retreat passed.');

// ---- 8. The leak sound and the read-only hole drawing ---------------------------------------------------------------------
assert.ok(SOUND_BANK['world.bess.leak'].layers.length);
const drawing = createGasLoadView();
const beforeDraw = JSON.stringify(world.job.stepState);
drawing.update(world, () => 12);
const leaks = drawing.group.getObjectByName('Tank holes and spray');
assert.equal(leaks.children.filter(hole => hole.visible && hole.name !== 'Tank gas flash').length, world.job.stepState.holes);
assert.equal(leaks.position.y, 12, 'Spray sits with the drawn tank floor.');
assert.equal(drawing.group.getObjectByName('Plane wing gas hose').visible, false);
assert.equal(JSON.stringify(world.job.stepState), beforeDraw, 'Drawing holes cannot drain gas.');
console.log('Gas load: leak sound recipe and read-only hole drawing passed.');

// ---- 9. The flash: range, cost, cooldown, one warning, recipe, drawing ---------------------------------------------------
const flameView = {playerFlaming: true, player: {position: {...truck.position}}};
const flashed = gasLoadFlash(step, {gas: 100, holes: 1}, flameView, truck, .1);
assert.equal(flashed.state.gas, 85);
assert.deepEqual(flashed.events, [{type: 'gasFlash', actorId: step.actorId}]);
assert.deepEqual(flashed.requests, [{type: 'say', lineId: 'gas.flash'}]);
assert.equal(GAS_FLASH_LINE, "Moss: Don't use the flamer near the tank while she's leaking! You just burned off some of our gas.");
assert.equal(definition.captions['gas.flash'], GAS_FLASH_LINE);
assert.equal(gasLoadFlash(step, flashed.state, flameView, truck, 1.99).state.gas, 85);
const flashAgain = gasLoadFlash(step, flashed.state, flameView, truck, 2);
assert.equal(flashAgain.state.gas, 70);
assert.deepEqual(flashAgain.requests, [], 'Moss warns only once.');
for (const facts of [{...flameView, playerFlaming: false},
  {...flameView, player: {position: {...truck.position, x: truck.position.x + 8.01}}}]) {
  assert.equal(gasLoadFlash(step, {gas: 100, holes: 1}, facts, truck, .1).state.gas, 100);
}
assert.equal(gasLoadFlash(step, {gas: 100, holes: 0}, flameView, truck, 1).state.gas, 100);
assert.equal(gasLoadFlash(step, {gas: 5, holes: 1}, flameView, truck, .1).state.gas, 0);
assert.equal(gasLoadFlash(step, {gas: 100, holes: 1}, {...flameView,
  player: {position: {...truck.position, x: truck.position.x + 8}}}, truck, .1).state.gas, 85);
world.job.stepState.flashVisible = GAS_LOAD_RULE.flashVisibleSeconds;
drawing.update(world, () => 12);
assert.equal(drawing.group.getObjectByName('Tank gas flash').visible, true);
world.job.stepState.flashVisible = 0;
drawing.update(world, () => 12);
assert.equal(drawing.group.getObjectByName('Tank gas flash').visible, false);
assert.ok(SOUND_BANK['world.gas.flash'].layers.length);
console.log('Gas load: flash range, cost, cooldown, one warning, recipe and drawing passed.');

// ---- 10. A live player flame burst reaches the flash rule, and the flash sound is sent ----------------------------------
const flashSounds = [];
duel.onChange((_state, event) => {if (event.arenaTell?.cue === 'world.gas.flash') flashSounds.push(event.arenaTell);});
world.job.stepState = {gasLoaded: true, gas: 100, holes: 1};
const carAt = duel.course.groundAt(duel.state.s, duel.state.lateral);
Object.assign(raidTruck.position, {x: carAt.x + 6, z: carAt.z});
assert.ok(startFlamethrower(duel, duel.state));
duel.step(.01);
assert.ok(world.job.stepState.gas < 85 && world.job.stepState.gas > 84.9,
  'A real player flame burst reaches the gas rule, after the ordinary leak.');
assert.equal(flashSounds.length, 1);
assert.ok(world.job.stepState.flashVisible > 0);
console.log('Gas load: live player flame facts and flash sound dispatch passed.');

// ---- 11. Plugging: two holes stop her, six seconds repair, one hole waits at a block ----------------------------------------
let plugging = gasLoadPlug(step, {gas: 80, holes: 2}, step.speed, 0);
assert.equal(plugging.speed, 0);
assert.deepEqual(plugging.requests, [{type: 'say', lineId: step.restLineId}]);
for (let second = 0; second < 5; second++) {
  plugging = gasLoadPlug(step, plugging.state, step.speed, 1);
  assert.equal(plugging.speed, 0);
  assert.equal(plugging.state.holes, 2);
  assert.deepEqual(plugging.requests, [], 'The rest line is said once per repair.');
}
plugging = gasLoadPlug(step, plugging.state, step.speed, 1);
assert.equal(plugging.speed, step.speed);
assert.equal(plugging.state.holes, 0);
assert.equal(plugging.state.gas, 80, 'Plugging never refills gas.');
assert.deepEqual(plugging.state.holeClocks, {});
assert.deepEqual(plugging.events, [{type: 'gasPlug', actorId: step.actorId}]);
assert.equal(gasLoadPlug(step, plugging.state, step.speed, 6).events.length, 0);
const oneHoleMoving = gasLoadPlug(step, {gas: 80, holes: 1}, step.speed, 6);
assert.equal(oneHoleMoving.state.holes, 1, 'One hole cannot stop her.');
assert.equal(oneHoleMoving.state.plugElapsed, 0);
const atBlock = gasLoadPlug(step, oneHoleMoving.state, 0, 5);
assert.equal(atBlock.state.holes, 1);
assert.equal(gasLoadPlug(step, atBlock.state, 0, 1).state.holes, 0,
  'Moss also plugs a single hole while waiting at a block.');
assert.equal(gasLoadPlug(step, atBlock.state, step.speed, 1).state.plugElapsed, 0,
  'Moving interrupts work on a single hole.');
const stoppedForBlock = gasLoadPlug(step, {gas: 80, holes: 2}, 0, 6);
assert.equal(stoppedForBlock.speed, 0, 'Plugging cannot release a standing road block.');
assert.ok(SOUND_BANK['world.bess.plug'].layers.length);
console.log('Gas load: two-hole stop, six-second plug, single-hole block repair and moving off passed.');

// ---- 12. The same plug in the live job: real stopped movement, leaking during repair, plug sound ------------------------
duel.state.combat.flameBursts = [];
world.job.stepState = {gasLoaded: true, gas: 100, holes: 2};
Object.assign(raidTruck.position, step.path[0].position);
raidTruck.pathIndex = 1;
world.follow.speed = step.speed;
const plugSounds = [];
duel.onChange((_state, event) => {if (event.arenaTell?.cue === 'world.bess.plug') plugSounds.push(event.arenaTell);});
const beforePlug = {...raidTruck.position};
for (let tick = 0; tick < 59; tick++) duel.step(.1);
assert.equal(raidTruck.position.x, beforePlug.x);
assert.equal(raidTruck.position.z, beforePlug.z);
assert.equal(world.job.stepState.holes, 2);
assert.ok(Math.abs(world.job.stepState.gas - (100 - 2 * GAS_LOAD_RULE.easyLeakPerSecond * 5.9)) < 1e-8, 'The tank still leaks during repairs.');
duel.step(.1);
// Allow only floating-point clock residue, without shortening the six seconds.
if (world.job.stepState.holes) duel.step(.001);
assert.equal(world.job.stepState.holes, 0);
assert.equal(plugSounds.length, 1);
assert.ok(Math.hypot(raidTruck.position.x - beforePlug.x, raidTruck.position.z - beforePlug.z) > 0,
  'The shared mover sets off after the plug.');
assert.equal(world.follow.speed, step.speed);
console.log('Gas load: real stopped movement, leaking during repair and plug sound dispatch passed.');

// ---- 13. Checkpoint gas, restart, the dry line, and the live restart ------------------------------------------------------
// The checkpoint is the farthest cleared block Bess has passed, with the gas she had as she passed it: a block opened ahead of
// her must not carry a dry tank forward past blocks still standing.
assert.equal(gasLoadCheckpoint(step, {clearedBlocks: []}, {gasLoaded: true, gas: 90, clearedBlocks: [step.blocks[2].id]},
  step.blocks[0].metres).gasCheckpoint, undefined, 'A block opened ahead of her is no checkpoint yet.');
assert.equal(gasLoadCheckpoint(step, {clearedBlocks: []}, {gasLoaded: true, gas: 90, clearedBlocks: [step.blocks[0].id]},
  step.blocks[0].metres - 1).gasCheckpoint, undefined, 'Nor is a cleared block she has not reached.');
const checkpointState = gasLoadCheckpoint(step, {clearedBlocks: []},
  {gasLoaded: true, gas: 73, clearedBlocks: [step.blocks[0].id]}, step.blocks[0].metres);
assert.equal(checkpointState.gasCheckpoint.gas, 73);
assert.equal(gasLoadCheckpoint(step, checkpointState, {...checkpointState, gas: 50}, step.blocks[0].metres + 40).gasCheckpoint.gas, 73);
assert.equal(gasLoadCheckpoint(step, checkpointState, {...checkpointState, gas: 50, clearedBlocks: step.blocks.map(block => block.id)},
  step.blocks[1].metres - 5).gasCheckpoint.id, step.blocks[0].id, 'With all three open, the checkpoint is still the last one she has passed.');
const dry = gasLoadRestart(step, {...checkpointState, gas: 0, holes: 3, plugging: true,
  stoppedBlock: step.blocks[1].id, blockRestartLeft: 8, flashVisible: 1});
assert.equal(dry.state.gas, 73);
assert.equal(dry.state.holes, 0);
assert.equal(dry.state.plugging, false);
assert.equal(dry.state.stoppedBlock, null);
assert.equal(dry.state.flashVisible, 0);
assert.deepEqual(dry.events[0].place.position, step.blocks[0].position);
assert.equal(dry.events[0].pathIndex,
  step.path.findIndex((_, index) => index > 0 && metresAtPlace(step.path, index) > step.blocks[0].metres));
assert.deepEqual(dry.requests.filter(request => request.type === 'say'), [{type: 'say', lineId: 'gas.dry'}]);
assert.equal(GAS_DRY_LINE, "Moss: She's dry. Back to the planes.");
assert.equal(definition.captions['gas.dry'], GAS_DRY_LINE);
assert.equal(gasLoadRestart(step, {gas: .001}), null);
const dryAtStart = gasLoadRestart(step, {gas: 0});
assert.equal(dryAtStart.state.gas, 100);
assert.deepEqual(dryAtStart.events[0].place, step.path[0]);
assert.equal(dryAtStart.events[0].pathIndex, 1);
const laterCheckpoint = gasLoadCheckpoint(step, checkpointState,
  {...checkpointState, gas: 46, clearedBlocks: step.blocks.map(block => block.id)}, step.blocks[2].metres);
assert.equal(laterCheckpoint.gasCheckpoint.id, step.blocks[2].id);
assert.equal(laterCheckpoint.gasCheckpoint.gas, 46);
world.job.stepState = {...laterCheckpoint, gas: .000001, holes: 1,
  burntBarricades: step.barriers.map(barrier => barrier.id)};
world.solidGrid.setBarricades([]);
raidTruck.health = 17;
duel.step(.001);
assert.equal(world.job.stepState.gas, 46, 'The live leak restarts the tank with its checkpoint gas.');
assert.equal(world.job.stepState.holes, 0);
assert.deepEqual(raidTruck.position, step.blocks[2].position,
  'The existing escort restart puts Bess at the cleared block.');
assert.equal(raidTruck.health, 17, 'Gas restart does not run the shared health recovery rule.');
assert.equal(raidTruck.atDestination, false);
assert.equal(world.follow.speed, 0, 'There is no movement on the restart tick.');
duel.step(.1);
assert.equal(world.follow.speed, step.speed, 'The existing mover resumes on the road.');
console.log('Gas load: checkpoint gas, start fallback, dry caption and shared live restart passed.');

// ---- 14. The furnace sightings on the high ground ----------------------------------------------------------------------
const pacingWorld = {definition, job: {steps: [step], stepIndex: 0}, actors: [truck]};
function placeBess(metres) {
  let left = metres;
  for (let index = 1; index < step.path.length; index++) {
    const from = step.path[index - 1].position, to = step.path[index].position;
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    if (left <= length) {
      truck.position = {x: from.x + (to.x - from.x) * left / length,
        z: from.z + (to.z - from.z) * left / length};
      truck.pathIndex = index;
      return;
    }
    left -= length;
  }
}
placeBess(total * (FURNACE_PACING.fromShare - .001));
assert.equal(furnaceSighting(pacingWorld), null);
for (const share of [.301, .5, .699]) {
  placeBess(total * share);
  const sight = furnaceSighting(pacingWorld);
  assert.ok(Number.isFinite(sight.x) && Number.isFinite(sight.z));
  assert.ok(Math.abs(Math.hypot(sight.x - truck.position.x,
    sight.z + FURNACE_PACING.northMetres - truck.position.z) - FURNACE_PACING.aheadMetres) < 1e-8,
  'The furnace paces Bess on the high ground.');
}
console.log('Gas load: furnace pacing passed.');

// ---- 15. A dry tank at arrival, the gas grades, the frozen delivery and the shared nine second hold ----------------------
const dryAtArrival = stepEscort(step, {gasLoaded: true, gas: 0},
  {actors: [{...truck, atDestination: true}]}, .1);
assert.ok(dryAtArrival.events.some(event => event.type === 'restarted'));
assert.equal(dryAtArrival.complete, false, 'A dry tank restarts even at arrival.');

// Arrival freezes the delivered gas, then uses the shared hold.
assert.deepEqual(step.arrivalHold, {seconds: 9, catchAt: 5});
for (const [gas, pay, sentence] of [[100, 150, 'Bess came in full.'], [80, 150, 'Bess came in full.'],
  [79.99, 100, 'Bess came in most of the way full.'], [40, 100, 'Bess came in most of the way full.'],
  [39.99, 60, 'Bess came in nearly dry.']]) {
  assert.deepEqual(gasLoadResult(gas), {gas, pay, sentence});
}
const arrivalSounds = [];
const arrivalCaptions = [];
const auntieArrival = "Auntie Solder: Listen to that. That's a forge. That is a forge, you lovely thing.";
duel.onStoryCaption = text => arrivalCaptions.push(text);
duel.onChange((_state, event) => {if (event.arenaTell?.cue === 'world.furnace.horn') arrivalSounds.push(event.arenaTell);});
world.job.stepState = {gasLoaded: true, gas: 82, holes: 0, clearedBlocks: step.blocks.map(block => block.id)};
raidTruck.position = {...step.destination.position};
raidTruck.pathIndex = step.path.length;
raidTruck.atDestination = raidTruck.reachedEnd = true;
duel.step(.01);
if (!world.arrivalHold) duel.step(.01);
assert.equal(world.arrivalHold.elapsed, 0);
assert.equal(world.job.done, false);
assert.deepEqual(world.gasResult, {gas: 82, pay: 150, sentence: 'Bess came in full.'});
assert.equal(world.forgeGasShare, 0);
assert.equal(arrivalSounds.length, 1);
assert.equal(arrivalCaptions.filter(text => text === auntieArrival).length, 1, 'Auntie speaks her exact arrival line.');
for (let count = 0; count < 8; count++) duel.step(1);
assert.equal(world.settled, false, 'Eight seconds cannot end the hold.');
assert.ok(Math.abs(world.forgeGasShare - 8 / 9) < 1e-8);
assert.equal(world.gasResult.gas, 82, 'Arrival freezes gas before the hold.');
duel.step(1);
assert.equal(world.settled, true);
assert.equal(world.forgeGasShare, 1);
assert.equal(arrivalSounds.length, 1, 'The furnace sounds once at arrival.');
assert.equal(arrivalCaptions.filter(text => text === auntieArrival).length, 1, 'Her line does not repeat during the hold.');
console.log('Gas load: gas grade boundaries, frozen delivery, shared nine-second hold and one arrival horn passed.');

// ---- 16. Pay by gas, the shared difficulty factors, one settlement, unchanged save keys, the results sentence ----------------
for (const gas of [100, 80, 79.99, 40, 39.99]) {
  const gasResult = gasLoadResult(gas);
  const arena = {version: 1, venueId: 'scablands', mode: 'world-job', phase: 'over',
    participants: [{id: 'player', kind: 'player'}],
    result: {placings: ['player'], winnerId: 'player', reason: 'job-complete'},
    worldJob: {definition, gasResult, job: {steps: definition.steps, stepIndex: definition.steps.length}}};
  for (const [difficulty, factor] of [['easy', 1], ['medium', 1.2], ['hard', 1.4]]) {
    assert.deepEqual(arenaReward(arena, difficulty),
      {base: gasResult.pay, placing: 0, wrecks: 0, factor, total: Math.round(gasResult.pay * factor)});
  }
  const profile = {credits: 123, wasteland: {version: 1, discoveredGate: true, scrap: 10,
    settledResults: [], territories: {kettle: {hold: 0, claimed: false}}}};
  const before = JSON.stringify(profile);
  const request = {runId: `gas-${gas}`, ownerPlayerId: 'test-player', activePlayerId: 'test-player', cpuDifficulty: 'easy', arena};
  const paid = settleArenaResult(profile, request);
  assert.equal(paid.scrapEarned, gasResult.pay);
  assert.equal(paid.profile.wasteland.scrap, 10 + gasResult.pay);
  assert.equal(JSON.stringify(profile), before);
  assert.deepEqual(Object.keys(paid.profile.wasteland), Object.keys(profile.wasteland));
  assert.equal(settleArenaResult(paid.profile, request).awarded, false);
  assert.ok(arenaResultsScreen({arena}, {metric: () => '', action: () => '', escapeHTML: String}).description.includes(gasResult.sentence));
}
console.log('Gas load: reward by gas, difficulty factors, single settlement, unchanged save keys and results sentences passed.');

// ---- 17. The forge look: hose, rising fire and lamps, and the furnace leaving ----------------------------------------------
const forgeView = createForge({heightAt: () => 0});
const townLamps = createBrandLamps();
const arrivalView = {definition, actors: [{...truck, position: step.destination.position}],
  job: {steps: [step], stepIndex: 0, stepState: {gasLoaded: true, gas: 82, holes: 0}}, forgeGasShare: 0};
const frozenArrival = JSON.stringify(arrivalView);
drawing.update(arrivalView, () => 0);
assert.equal(drawing.group.getObjectByName('Forge tank hose').visible, true);
assert.equal(drawing.group.getObjectByName('Forge gas tank').visible, true);
forgeView.gas(GAS_LOAD_RULE.forgeBeforeGasShare); forgeView.animate(0);
const smallFire = forgeView.flame.scale.y;
townLamps.update(arrivalView); townLamps.animate(0);
const firstLamp = townLamps.group.children[0];
const smallLamp = firstLamp.getObjectByName('Lamp flame').scale.y;
assert.equal(townLamps.group.children.length, 3);
const leavingStart = furnaceSighting(arrivalView);
assert.deepEqual(leavingStart, {x: step.gasFurnacePlace.position.x, z: step.gasFurnacePlace.position.z, heading: Math.PI});
assert.equal(JSON.stringify(arrivalView), frozenArrival, 'Arrival drawing leaves the job unchanged.');
arrivalView.forgeGasShare = 1;
forgeView.gas(1); forgeView.animate(0);
townLamps.update(arrivalView); townLamps.animate(0);
assert.ok(forgeView.flame.scale.y > smallFire);
assert.ok(firstLamp.getObjectByName('Lamp flame').scale.y > smallLamp);
assert.equal(furnaceSighting(arrivalView).z, leavingStart.z - GAS_LOAD_RULE.arrivalFurnaceAwayMetres);
forgeView.gas(null); forgeView.animate(0);
assert.equal(forgeView.flame.visible, false, 'Gas fire does not remain in another job.');
forgeView.dispose(); townLamps.dispose();
console.log('Gas load: connected hose, rising fire and lamps, and furnace departure passed.');

// ---- 18. Leaving the scene releases every drawing resource once -----------------------------------------------------------
const drawingResources = new Set();
drawing.group.traverse(node => {
  if (node.geometry) drawingResources.add(node.geometry);
  for (const material of [].concat(node.material ?? [])) drawingResources.add(material);
});
let released = 0;
for (const resource of drawingResources) resource.addEventListener('dispose', () => {released++;});
drawing.dispose();
assert.equal(released, drawingResources.size, 'Leaving the scene releases every tank, hose and meeting drawing resource once.');
assert.equal(drawing.group.children.length, 0);

// ---- 19. Within 40 m of a block that still stands, the screen says how to open it and how near to come --------------------
{
  const block = step.blocks[0], state = {gas: 100, holes: 0, burntBarricades: [], gasLoaded: true};
  const hudAt = (player, stepState = state, onFoot = false, controlNames) => worldHudModel({worldJob: {definition, job: {stepIndex: 0, steps: [step], stepState}, actors: []}, player, onFoot, controlNames});
  const near = {x: block.position.x + 20, z: block.position.z}, far = {x: block.position.x + 41, z: block.position.z};
  assert.equal(hudAt(near).line, 'Burn the block: get within 9 m and hold 4.');
  assert.equal(hudAt(near, state, false, {flame: 'Wheel button 5'}).line,
    'Burn the block: get within 9 m and hold Wheel button 5.');
  assert.notEqual(hudAt(far).line, 'Burn the block: get within 9 m and hold 4.');
  assert.notEqual(hudAt(near, {...state, burntBarricades: [block.id]}).line, 'Burn the block: get within 9 m and hold 4.');
  assert.notEqual(hudAt(near, {...state, gasLoaded: false}).line, 'Burn the block: get within 9 m and hold 4.', 'Not before the meeting with Moss.');
}
console.log(`PASS test-gas-load-rules: ${checks} checks passed`);
