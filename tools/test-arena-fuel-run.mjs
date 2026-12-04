import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Duel} from '../src/game.js';
import {App} from '../src/app.js';
import {FEATURE_STATES, createFeatureFlags} from '../src/feature-flags.js';
import {COURSE} from '../src/config.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {applyArmorDamage} from '../src/combat-armor.js';
import {fireWeapon, point as vehiclePoint} from '../src/combat-weapons.js';
import {arenaCarSpec} from '../src/arena/arena-pilot.js';
import {arenaFloorSpeed} from '../src/arena/venues.js';
import {arenaReward, settleArenaResult} from '../src/arena/arena-settlement.js';
import {beginWarlordEvent, startWarlordEvent} from '../src/arena/warlord-event.js';
import {arenaHud, arenaBoardMarkup, arenaYardPanel} from '../src/screen-arena.js';
import {loadPlayers, PLAYERS_KEY} from '../src/progression.js';
import * as THREE from 'three';
import {createFuelRunView} from '../src/arena/modes/fuel-run-view.js';

// ARENA-03: SCRAPDOME 10 Fuel Run, shared 3/6, SPEC 0.12.
// All saves are fabricated in memory. Race rules run through the actual engine.
const DT = 1 / 120;
// Arsenal (released 4 October 2026) is pinned off: the controls below are the earlier traces.
const ON = {'hidden-road': true,
  'fuel-run': true, arsenal: false};
const FIELD = [{car: 'dusthawk_rally', brain: 'collector'},
  {car: 'aurora_gt', brain: 'rammer'}, {car: 'stuttgart_959s', brain: 'hunter'}];
const values = new Map();
let failWrites = false, writes = 0, checks = 0;
globalThis.localStorage = {
  get length() { return values.size; }, key: n => [...values.keys()][n] ?? null,
  getItem: key => values.get(String(key)) ?? null,
  setItem: (key, value) => {
    if (failWrites) throw Error('synthetic Fuel Run save failure');
    writes++; values.set(String(key), String(value));
  },
  removeItem: key => values.delete(String(key)), clear: () => values.clear(),
};
globalThis.cancelAnimationFrame = () => {};
const equal = (a, b, message) => { checks++; assert.deepEqual(a, b, message); };
const ok = (condition, message) => { checks++; assert.ok(condition, message); };
const near = (a, b, message, tolerance = 1e-8) => ok(Math.abs(a - b) <= tolerance,
  `${message}: expected ${b}, received ${a}`);
const tick = (duel, count = 1) => { for (let n = 0; n < count; n++) duel.step(DT); };
const member = (duel, id = 'player') => duel.state.arena.participants.find(p => p.id === id);
const actor = (duel, id = 'player') => id === 'player' ? duel.state :
  duel.state.opponents.find(a => a.arenaId === id);
const fuel = duel => {
  ok(duel.state.arena?.fuelRun, 'Fuel Run exposes canisters, refill pads and depots in arena.fuelRun');
  return duel.state.arena.fuelRun;
};
function start({flags = ON, opponents = FIELD, seed = 1989, difficulty = 'medium'} = {}) {
  const duel = new Duel({seed, featureFlags: flags});
  duel.state.wastelandGateDiscovered = true;
  equal(duel.startArenaEvent({mode: 'fuel-run', car: 'falcone_f42', seed,
    cpuDifficulty: difficulty, playerId: 'fuel-driver', opponents}), true,
  'the real Duel entry starts Fuel Run with its switch enabled');
  duel.state.countdown = 0; tick(duel, 2);
  equal(duel.state.status, 'racing', 'Fuel Run reaches the actual fight step');
  fuel(duel);
  return duel;
}

test('Fuel Run still exits with the launcher when the belt is on', () => {
  const duel = start({flags: {...ON, belt: true}});
  const {state} = duel;
  state.speedMph = 0;
  duel.setInput({interact: true});
  tick(duel, 48);
  equal(state.onFoot, true, 'Fuel Run still admits the fighter on foot');
  equal(state.footWeapons.selected, 'rpg', 'the fighter draws the launcher without another input');
});

// Controlled poses select interactions; the real step owns collection and scoring.
function place(duel, id, pose) {
  const car = actor(duel, id);
  Object.assign(car, {s: pose.s, prevS: pose.s, lateral: pose.lateral,
    prevLateral: pose.lateral, speedMph: 0, headingError: 0, yawVelocity: 0,
    pushVelocity: 0, airborne: false, airHeight: 0, groundHeight: null});
  if (id === 'player') duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false});
}
function holdOthers(duel, except = 'player') {
  for (const p of duel.state.arena.participants) if (p.id !== except) {
    // Keep unrelated cars in a long wreck wait, without fabricating fuel state.
    Object.assign(actor(duel, p.id), {combatWrecking: true, combatWreckTimer: 100000});
    p.wreckCounted = true;
  }
}
function pick(duel, id = 'player', padIndex = 0) {
  const pad = fuel(duel).pads[padIndex];
  ok(pad.canisterId, 'the chosen pad has a real available canister');
  const canisterId = pad.canisterId;
  place(duel, id, pad); tick(duel);
  equal(member(duel, id).fuelCanisterId, canisterId, 'driving over fuel picks up that canister');
  equal(fuel(duel).canisters.find(c => c.id === canisterId)?.carriedBy, id,
    'the physical canister has the same owner as the scoreboard participant');
  return canisterId;
}
function deliver(duel, id = 'player') {
  const depot = fuel(duel).depots.find(d => d.participantId === id);
  ok(depot, 'every participant has a depot');
  place(duel, id, depot); tick(duel);
}
function point(duel, id = 'player', padIndex = 0) {
  if (!fuel(duel).pads[padIndex].canisterId) {
    const depot = fuel(duel).depots.find(d => d.participantId === id);
    for (let step = 0; step < 601; step++) {
      place(duel, id, depot); tick(duel);
    }
  }
  pick(duel, id, padIndex); deliver(duel, id);
}
function hit(duel, amount, id = 'player', owner = 'cpu-1') {
  const car = actor(duel, id);
  car.armor = car.maxArmor = 1000;
  duel.state.invulnerableSec = 0;
  for (const p of duel.state.arena.participants) p.protectedSec = 0;
  const removed = applyArmorDamage(duel, car, 'crossbow',
    {owner, damageMultiplier: amount / COMBAT_TUNING.armor.crossbow});
  near(removed, amount, 'the real armor hit removes the controlled amount');
}
function yard({rank = 6, discovered = true, flags = ON, enter = true} = {}) {
  values.clear(); failWrites = false; writes = 0;
  const app = new App();
  app.duel.featureFlags = createFeatureFlags({storage: null, overrides: flags});
  app.audio.unlock = () => {};
  app.cpuDifficulty = 'medium';
  app.profile.wasteland.discoveredGate = discovered;
  // Rank 6 starts at 3500 XP; rank 5 at 2500 XP. Normalization derives rank.
  app.profile.wasteland.xp = rank === 6 ? 3500 : 2500;
  app.profile.wasteland.rank = rank;
  app.profile.wasteland.unknownFuelField = {kept: true};
  equal(app._saveProfile(), true, 'the fabricated profile saves to memory');
  if (enter && discovered) {
    equal(app.visitWasteland(), true, 'the discovered player can visit the yard');
    app.advance(8);
    equal(app.isYardHomeActive(), true, 'the visit reaches the active yard');
  }
  return app;
}
function appFight(options = {}) {
  const app = yard(options);
  equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), true,
    'the yard action starts Fuel Run');
  equal(app.duel.state.arena.mode, 'fuel-run', 'App passes the selected mode to the simulation');
  app.duel.state.countdown = 0; tick(app.duel, 2);
  fuel(app.duel); holdOthers(app.duel);
  return app;
}
function finishApp(app) {
  for (let n = 0; n < 5; n++) point(app.duel);
  equal(app.duel.state.status, 'arena_result', 'five actual deliveries produce a settled result event');
  return app.duel.state.arena.result;
}

let modePromise;
test('Fuel Run has its own headless mode module', async () => {
  const mode = await (modePromise ??= import('../src/arena/modes/fuel-run.js').catch(error => {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/modes/fuel-run.js')) return null;
    throw error;
  }));
  ok(mode, 'ARENA-03 must supply the Fuel Run mode module');
});
test('the Fuel switch is released (4 October 2026); a dev Fuel switch stays hidden from players', () => {
  equal(FEATURE_STATES['fuel-run'], 'on', 'Fuel Run is released');
  equal(createFeatureFlags({storage: null, qa: false}).enabled('fuel-run'), true,
    'the released player runs Fuel Run');
  equal(createFeatureFlags({catalog: {...FEATURE_STATES, 'fuel-run': 'dev'}, storage: null, qa: false}).enabled('fuel-run'), false,
    'the dev rule is kept with the switch pinned to dev');
});

test('four distinct fuel pads in the middle and one coloured depot per starting team', () => {
  const duel = start(), state = fuel(duel);
  equal(state.pads.length, 4, 'there are exactly four fuel pads');
  equal(new Set(state.pads.map(p => p.id)).size, 4, 'pad identifiers are distinct');
  equal(state.canisters.filter(c => !c.carriedBy).length, 4, 'one canister starts on every pad');
  equal(state.depots.length, 4, 'each of the four cars has its own depot');
  equal(new Set(state.depots.map(d => d.color)).size, 4, 'depot colours distinguish the teams');
  for (const pad of state.pads) {
    ok([pad.s, pad.lateral].every(Number.isFinite), 'pad pose is on the actual arena floor');
    ok(pad.lateral <= 0 && Math.abs(pad.lateral) < duel.course.def.scrapdome.floorHalfWidth,
      'fuel is in the inner floor by the middle, rather than outside the wall');
    equal(state.canisters.filter(c => c.id === pad.canisterId).length, 1,
      'each pad points to exactly one available canister');
  }
  for (const p of duel.state.arena.participants) {
    const depot = state.depots.find(d => d.participantId === p.id);
    ok(depot, `${p.id} has a depot`);
    equal(depot.team, p.team, 'depot ownership follows the actual combat team');
    ok(typeof depot.color === 'string' && depot.color.length > 0, 'a depot has renderer-readable colour metadata');
    const spawn = duel.state.arena.spawnSlots[p.spawnSlot];
    const a = duel.course.worldAt(spawn.s, spawn.lateral), b = duel.course.worldAt(depot.s, depot.lateral);
    ok(Math.hypot(a.x - b.x, a.z - b.z) <= 20, 'the depot is near its own spawn');
    equal(p.fuelDelivered, 0, 'delivery score starts at zero');
    equal(p.fuelCanisterId, null, 'nobody starts carrying fuel');
  }
  equal(duel.state.arena.timeLimitSec, 180, 'Fuel Run lasts three minutes');
});

test('a car carries only one canister and the taken pad refills after exactly five seconds', () => {
  const duel = start(); holdOthers(duel);
  const first = pick(duel), pad = fuel(duel).pads[0];
  equal(pad.canisterId, null, 'a taken pad is empty');
  place(duel, 'player', fuel(duel).pads[1]); tick(duel);
  equal(member(duel).fuelCanisterId, first, 'a second drive-over cannot replace the carried canister');
  ok(fuel(duel).pads[1].canisterId, 'the second canister stays available');
  place(duel, 'player', fuel(duel).depots[0]); tick(duel, 597);
  equal(pad.canisterId, null, 'the taken pad is still empty just before five seconds');
  tick(duel, 2);
  ok(pad.canisterId, 'the taken pad refills at five seconds');
  equal(fuel(duel).canisters.filter(c => c.id === pad.canisterId).length, 1,
    'refill creates one available canister, without duplicates');
});

test('only your own depot scores and staying on it never duplicates a delivery', () => {
  const duel = start(); holdOthers(duel);
  pick(duel);
  place(duel, 'player', fuel(duel).depots.find(d => d.participantId === 'cpu-1')); tick(duel);
  equal(member(duel).fuelDelivered, 0, 'an enemy depot gives no point');
  ok(member(duel).fuelCanisterId, 'an enemy depot does not consume your canister');
  deliver(duel);
  equal(member(duel).fuelDelivered, 1, 'your own depot awards exactly one point');
  equal(member(duel).fuelCanisterId, null, 'delivery consumes the carried fuel');
  tick(duel, 120);
  equal(member(duel).fuelDelivered, 1, 'remaining inside the depot cannot score again');
});

for (const id of ['player', 'cpu-1']) test(`${id} wins on five deliveries, never on five wrecks`, () => {
  const duel = start(); holdOthers(duel, id);
  member(duel, id).wrecks = 99;
  tick(duel);
  equal(duel.state.status, 'racing', 'wreck count cannot end Fuel Run');
  for (let n = 1; n <= 5; n++) {
    point(duel, id);
    equal(member(duel, id).fuelDelivered, n, 'actual deliveries own the score');
    equal(duel.state.status, n < 5 ? 'racing' : 'arena_result', 'only delivery five ends before the whistle');
  }
  equal(duel.state.arena.result.winnerId, id, 'the first driver to deliver five wins');
  const result = structuredClone(duel.state.arena.result);
  tick(duel, 120);
  equal(duel.state.arena.result, result, 'later steps preserve the one result');
});

test('most deliveries at three minutes wins even when another car caused more wrecks', () => {
  const duel = start(); holdOthers(duel);
  point(duel); point(duel, 'player', 1);
  member(duel, 'cpu-1').wrecks = 99; member(duel, 'cpu-1').damageDealt = 9999;
  duel.state.arena.clockSec = 180 - DT / 2; tick(duel);
  equal(duel.state.status, 'arena_result', 'a delivery leader ends the event at the whistle');
  equal(duel.state.arena.result.winnerId, 'player', 'deliveries outrank wrecks and damage');
});

test('a delivery tie enters sudden death and the next delivery wins; a wreck does not', () => {
  const duel = start(); holdOthers(duel);
  pick(duel);
  member(duel, 'cpu-1').wrecks = 99; member(duel, 'cpu-1').damageDealt = 9999;
  duel.state.arena.clockSec = 180 - DT / 2; tick(duel);
  equal(duel.state.arena.phase, 'sudden-death', 'tied deliveries trigger sudden death despite unequal wrecks');
  member(duel, 'cpu-1').wrecks++; tick(duel);
  equal(duel.state.status, 'racing', 'a wreck in sudden death does not win a delivery contest');
  deliver(duel);
  equal(duel.state.arena.result?.winnerId, 'player', 'the next delivery resolves sudden death');
});

for (const amount of [25, 26]) test(`one ${amount}-armor hit ${amount > 25 ? 'drops' : 'retains'} carried fuel`, () => {
  const duel = start(); holdOthers(duel);
  const id = pick(duel), pose = {s: duel.state.s, lateral: duel.state.lateral};
  hit(duel, amount);
  if (amount === 25) equal(member(duel).fuelCanisterId, id, 'exactly 25 lost armor retains fuel');
  else {
    equal(member(duel).fuelCanisterId, null, 'more than 25 lost armor in one hit drops fuel');
    const dropped = fuel(duel).canisters.find(c => c.id === id);
    equal(dropped.carriedBy, null, 'dropped fuel is unowned');
    near(dropped.s, pose.s, 'fuel drops at the hit car along the floor');
    near(dropped.lateral, pose.lateral, 'fuel drops at the hit car sideways');
  }
});

test('separate sub-threshold hits do not add together into a fuel drop', () => {
  const duel = start(); holdOthers(duel); const id = pick(duel);
  hit(duel, 24); hit(duel, 24);
  equal(member(duel).fuelCanisterId, id, 'two 24-armor hits keep fuel despite exceeding 25 in total');
  tick(duel);
  equal(member(duel).fuelCanisterId, id, 'the event step does not infer one hit from cumulative loss');
});

test('the drop threshold uses actual armor lost, rather than nominal weapon damage', () => {
  const duel = start(); holdOthers(duel); const id = pick(duel);
  duel.state.invulnerableSec = 1;
  equal(applyArmorDamage(duel, duel.state, 'rpg-direct', {owner: 'cpu-1'}), 0,
    'the real protection rule rejects this hit');
  equal(member(duel).fuelCanisterId, id, 'a blocked large weapon does not drop fuel');
});

test('wrecking drops fuel before the respawn and an enemy can take the dropped canister', () => {
  const duel = start(); holdOthers(duel);
  const id = pick(duel), pose = {s: duel.state.s, lateral: duel.state.lateral};
  duel.state.armor = 1; duel.state.invulnerableSec = 0;
  applyArmorDamage(duel, duel.state, 'crossbow', {owner: 'cpu-1'}); tick(duel);
  equal(duel.state.combatWrecking, true, 'the carrier is waiting for the real respawn');
  equal(member(duel).fuelCanisterId, null, 'a wreck drops fuel even when the last hit removed only one armor');
  equal(fuel(duel).canisters.find(c => c.id === id)?.carriedBy, null, 'dropped fuel remains in the arena');
  const enemy = actor(duel, 'cpu-1');
  Object.assign(enemy, {combatWrecking: false, combatWreckTimer: 0, armor: enemy.maxArmor});
  member(duel, 'cpu-1').wreckCounted = false;
  place(duel, 'cpu-1', pose); tick(duel);
  equal(member(duel, 'cpu-1').fuelCanisterId, id, 'an enemy drive-over takes the same dropped canister');
  equal(member(duel).fuelDelivered, 0, 'a wreck is not a delivery point');
});

test('the original carrier can immediately recover their dropped fuel, just like an enemy', () => {
  const duel = start(); holdOthers(duel);
  const id = pick(duel);
  hit(duel, 26);
  equal(member(duel).fuelCanisterId, null, 'the heavy hit first drops the carried item');
  equal(fuel(duel).canisters.find(c => c.id === id)?.carriedBy, null, 'the item becomes available on the floor');
  tick(duel);
  equal(member(duel).fuelCanisterId, id, 'anyone includes the original carrier on the very next drive-over step');
  equal(fuel(duel).canisters.find(c => c.id === id)?.carriedBy, 'player', 'immediate recovery owns the same canister');
});

function leave(duel) {
  duel.setInput({interact: true}); tick(duel, 48);
  equal(duel.state.onFoot, true, 'holding actual F exits the car inside Fuel Run');
  duel.setInput({interact: false}); tick(duel);
}
function placeFighter(duel, pose) {
  const at = duel.course.groundAt(pose.s, pose.lateral);
  Object.assign(duel.state.fighter, {s: pose.s, lateral: pose.lateral,
    x: at.x, y: at.y, z: at.z, groundY: at.y, yaw: at.heading, airHeight: 0});
}
test('the real fighter picks up and delivers fuel from their own pose while the car stays parked', () => {
  const duel = start(); holdOthers(duel); leave(duel);
  const carPose = {s: duel.state.s, lateral: duel.state.lateral}, pad = fuel(duel).pads[0];
  const id = pad.canisterId;
  placeFighter(duel, pad); tick(duel);
  equal(member(duel).fuelCanisterId, id, 'the fighter has the same participant carry ownership as their car');
  equal(fuel(duel).canisters.find(c => c.id === id)?.carriedBy, 'player', 'the carried item belongs to the player');
  const depot = fuel(duel).depots.find(d => d.participantId === 'player');
  placeFighter(duel, depot); tick(duel);
  equal(member(duel).fuelDelivered, 1, 'a fighter delivers at the actual foot pose');
  near(duel.state.s, carPose.s, 'walking leaves the parked car position unchanged');
  near(duel.state.lateral, carPose.lateral, 'walking leaves the parked car sideways unchanged');
});

test('carried fuel reduces actual walking speed to 70 percent and F re-entry preserves the canister', () => {
  const duel = start(); holdOthers(duel);
  place(duel, 'player', {s: duel.state.s + 20, lateral: duel.state.lateral});
  leave(duel);
  // Use one clear starting strip for both measurements, with the same yaw/input.
  const origin = {s: duel.state.s, lateral: duel.state.lateral - 3};
  placeFighter(duel, origin);
  const walk = () => {
    const f = duel.state.fighter, from = {x: f.x, z: f.z};
    duel.setFighterInput({forward: true, sprint: false}); tick(duel, 24);
    duel.setFighterInput({forward: false});
    return {distance: Math.hypot(f.x - from.x, f.z - from.z), dx: f.x - from.x, dz: f.z - from.z};
  };
  const empty = walk(); ok(empty.distance > .5, 'the empty fighter walks in unobstructed floor space');
  const pad = fuel(duel).pads[0], id = pad.canisterId;
  placeFighter(duel, pad); tick(duel);
  equal(member(duel).fuelCanisterId, id, 'the actual foot pickup starts the carrying measurement');
  placeFighter(duel, origin); const loaded = walk();
  near(loaded.distance / empty.distance, .7, 'fuel walking is exactly 70 percent of empty walking', 1e-6);
  near(loaded.dx / loaded.distance, empty.dx / empty.distance, 'carrying keeps the same input direction', 1e-6);
  near(loaded.dz / loaded.distance, empty.dz / empty.distance, 'carrying keeps the same forward direction', 1e-6);
  placeFighter(duel, {s: duel.state.s, lateral: duel.state.lateral + 2.5});
  duel.setInput({interact: true}); tick(duel, 72);
  equal(duel.state.onFoot, false, 'a fresh actual F hold returns to the parked car');
  equal(member(duel).fuelCanisterId, id, 'returning to the car preserves the single carried canister');
});

test('collectors pursue available canisters then their own depot without selecting a combat target', () => {
  const duel = start(), p = member(duel, 'cpu-1'), car = actor(duel, 'cpu-1');
  tick(duel, 90);
  equal(p.targetId, null, 'a collector avoids combat targeting');
  ok(p.goal && fuel(duel).canisters.filter(c => !c.carriedBy).some(c => {
    const at = duel.course.worldAt(c.s, c.lateral);
    return Math.hypot(p.goal.x - at.x, p.goal.z - at.z) < 3;
  }), 'the actual collector brain sends its pilot to available fuel');
  holdOthers(duel, 'cpu-1'); pick(duel, 'cpu-1');
  place(duel, 'cpu-1', {s: car.s + 20, lateral: 0}); tick(duel, 90);
  const depot = fuel(duel).depots.find(d => d.participantId === 'cpu-1');
  const at = duel.course.worldAt(depot.s, depot.lateral);
  ok(p.goal && Math.hypot(p.goal.x - at.x, p.goal.z - at.z) < 3,
    'a loaded collector sends the same pilot to its own depot');
  equal(p.targetId, null, 'a loaded collector still avoids fights');
});

for (const brain of ['rammer', 'hunter']) test(`${brain} pursues a carrier through the existing pilot limits`, () => {
  const duel = start();
  member(duel, 'cpu-1').brain = brain;
  pick(duel, 'cpu-2');
  // A much closer empty player must not distract the aggressive fuel brain.
  const attacker = actor(duel, 'cpu-1');
  place(duel, 'player', {s: attacker.s + 8, lateral: attacker.lateral});
  tick(duel, 90);
  const p = member(duel, 'cpu-1');
  equal(p.targetId, 'cpu-2', `${brain} chases the loaded car, rather than the closer empty player`);
  ok(p.goal && [p.goal.x, p.goal.z, p.goal.speedMph].every(Number.isFinite), 'the brain creates a real pilot goal');
  const limit = arenaFloorSpeed(duel.course.def.scrapdome, arenaCarSpec(duel, attacker).topSpeed);
  ok(p.goal.speedMph <= limit + 1e-8, 'fuel targeting stays inside the existing arena car speed limit');
  ok(Number.isFinite(attacker.yawVelocity) && Math.abs(attacker.lateral) <= duel.course.def.scrapdome.wallOffset,
    'the actual pilot keeps the attacker finite and inside the arena wall');
});

function footCarrier(brain = 'rammer') {
  const duel = start({difficulty: 'hard'});
  holdOthers(duel); leave(duel);
  const pad = fuel(duel).pads[0], id = pad.canisterId;
  placeFighter(duel, pad); tick(duel);
  equal(member(duel).fuelCanisterId, id, 'actual F exit and actual pad pickup create the on-foot carrier');
  const cpu = actor(duel, 'cpu-1'), p = member(duel, 'cpu-1');
  Object.assign(cpu, {combatWrecking: false, combatWreckTimer: 0, armor: cpu.maxArmor, impactTimer: 0});
  Object.assign(p, {brain, wreckCounted: false, protectedSec: 0,
    targetId: null, goal: null, reactionSec: 0, targetHeldSec: 0});
  place(duel, 'cpu-1', {s: pad.s + 20, lateral: 0});
  duel.state.combat.aiTimer = Infinity;
  tick(duel);
  equal(p.targetId, 'player', 'the real brain selects the participant carrying fuel on foot');
  return duel;
}
const bearing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const angleGap = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

for (const brain of ['rammer', 'hunter']) test(`${brain} chases the actual on-foot carrier rather than the parked car`, () => {
  const duel = footCarrier(brain), p = member(duel, 'cpu-1'), fighter = duel.state.fighter;
  const parked = duel.course.worldAt(duel.state.s, duel.state.lateral);
  ok(Math.hypot(fighter.x - parked.x, fighter.z - parked.z) > 40,
    'the fighter and parked car are far enough apart to distinguish targeting');
  ok(p.goal && Math.hypot(p.goal.x - fighter.x, p.goal.z - fighter.z) < 3,
    `${brain} pilot goal follows the actual stationary fighter carrying fuel`);
});

function carrierBolt() {
  const duel = footCarrier(), cpu = actor(duel, 'cpu-1'), fighter = duel.state.fighter;
  place(duel, 'cpu-1', {s: fighter.s - 40, lateral: fighter.lateral});
  // Fire from rest: this isolates target bearing from inherited car velocity.
  const launch = duel.course.worldAt(cpu.s, cpu.lateral);
  equal(fireWeapon(duel, 'crossbow', true, cpu), true, 'the actual CPU weapon entry fires its crossbow');
  const bolt = duel.state.combat.projectiles.at(-1);
  equal(bolt.ownerId, 'cpu-1', 'this is the real CPU-owned bolt');
  const physicalCar = vehiclePoint(duel, duel.state), parked = duel.course.groundAt(duel.state.s, duel.state.lateral);
  near(physicalCar.x, parked.x, 'the occupied-car physical point remains at the parked car');
  near(physicalCar.z, parked.z, 'aiming at a fighter does not move the parked-car damage hitbox');
  return {duel, bolt, launch};
}

test('a Hard CPU crossbow launch aims at the actual on-foot carrier, keeping the existing spread', () => {
  const {duel, bolt, launch} = carrierBolt(), fighter = duel.state.fighter;
  const intended = bearing(launch, fighter), actual = Math.atan2(bolt.vx, bolt.vz);
  const degrees = Math.abs(angleGap(actual, intended)) * 180 / Math.PI;
  ok(Math.abs(angleGap(actual, intended)) <= .03 + 1e-8,
    `Hard bolt follows the fighter within its existing 0.03-radian spread; error was ${degrees} degrees`);
});

test('the actual Hard CPU attack uses on-foot carrier range when choosing its crossbow', () => {
  const duel = footCarrier(), fighter = duel.state.fighter, cpu = actor(duel, 'cpu-1');
  place(duel, 'cpu-1', {s: fighter.s - 40, lateral: fighter.lateral});
  const from = duel.course.worldAt(cpu.s, cpu.lateral), parked = duel.course.worldAt(duel.state.s, duel.state.lateral);
  ok(Math.hypot(from.x - fighter.x, from.z - fighter.z) > 35,
    'the actual fighter is beyond the existing CPU bomb range');
  ok(Math.hypot(from.x - parked.x, from.z - parked.z) < 35,
    'the parked car gives the opposite weapon choice, making this a meaningful range check');
  let weapon = null;
  duel.onChange((_s, event) => { if (event.weaponFired) weapon = event.weaponFired; });
  duel.state.combat.aiTimer = 0; duel.state.combat.aiTurn = 0;
  tick(duel);
  equal(weapon, 'crossbow', 'the real scheduled CPU attack measures its on-foot carrier, not the parked car');
});

test('CPU bolt guidance follows a moved on-foot carrier while the parked-car hitbox stays in place', () => {
  const {duel, bolt, launch} = carrierBolt(), fighter = duel.state.fighter;
  const parked = duel.course.worldAt(duel.state.s, duel.state.lateral);
  const initial = bearing(launch, fighter), speed = Math.hypot(bolt.vx, bolt.vz);
  // Isolate guidance from the separately tested launch: place this real fired
  // bolt along the stationary carrier bearing, then move the real fighter.
  Object.assign(bolt, {vx: Math.sin(initial) * speed, vz: Math.cos(initial) * speed,
    launchBearing: initial, x: launch.x + Math.sin(initial) * 3,
    z: launch.z + Math.cos(initial) * 3});
  const oldPose = {s: fighter.s, lateral: fighter.lateral};
  const parkedSide = Math.sign(angleGap(initial, bearing(bolt, parked)));
  const candidate = [-3, 3].map(offset => {
    const pose = {s: oldPose.s, lateral: oldPose.lateral + offset};
    return {pose, at: duel.course.worldAt(pose.s, pose.lateral)};
  }).find(({at}) => Math.sign(angleGap(initial, bearing(bolt, at) + bolt.aimBias)) !== parkedSide);
  ok(candidate, 'the foot movement separates fighter guidance from parked-car guidance');
  placeFighter(duel, candidate.pose);
  const desired = bearing(bolt, duel.state.fighter) + bolt.aimBias;
  const before = Math.abs(angleGap(Math.atan2(bolt.vx, bolt.vz), desired));
  tick(duel);
  ok(duel.state.combat.projectiles.some(p => p.id === bolt.id), 'the real bolt is still in flight for its guidance check');
  const after = Math.abs(angleGap(Math.atan2(bolt.vx, bolt.vz),
    bearing(bolt, duel.state.fighter) + bolt.aimBias));
  ok(after < before, `guidance turns toward the moved fighter; angular error ${before} became ${after}`);
  near(vehiclePoint(duel, duel.state).x, parked.x, 'the parked car keeps its physical hit position during guidance');
  near(vehiclePoint(duel, duel.state).z, parked.z, 'the parked car remains separate from its fighter');
});

test('rank 6 and the new dev switch govern the yard choice; locked choices stay hidden', () => {
  const below = arenaYardPanel({profile: {wasteland: {discoveredGate: true, rank: 5}},
    featureFlags: createFeatureFlags({storage: null, overrides: ON})});
  equal(/FUEL RUN/i.test(below), false, 'rank 5 cannot see an unfinished locked mode');
  const unlocked = arenaYardPanel({profile: {wasteland: {discoveredGate: true, rank: 6}},
    featureFlags: createFeatureFlags({storage: null, overrides: ON})});
  ok(/FUEL RUN/i.test(unlocked), 'rank 6 sees Fuel Run in the enabled yard panel');
  const released = arenaYardPanel({profile: {wasteland: {discoveredGate: true, rank: 6}},
    featureFlags: createFeatureFlags({storage: null, qa: false})});
  ok(/FUEL RUN/i.test(released), 'the default released player at rank 6 sees the released mode');
  const dev = arenaYardPanel({profile: {wasteland: {discoveredGate: true, rank: 6}},
    featureFlags: createFeatureFlags({catalog: {...FEATURE_STATES, 'fuel-run': 'dev'}, storage: null, qa: false})});
  equal(/FUEL RUN/i.test(dev), false, 'a dev Fuel switch hides the mode');
});

for (const blocked of ['rank', 'fuel-run', 'discovery', 'menu']) test(`${blocked} gate blocks a Fuel Run start atomically`, () => {
  const options = blocked === 'rank' ? {rank: 5} : blocked === 'discovery' ? {discovered: false} :
    blocked === 'menu' ? {enter: false} : {flags: {...ON, [blocked]: false}};
  const app = yard(options), previous = [...values.entries()], state = app.duel.state;
  equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), false, `${blocked} gate refuses the launch`);
  equal(app.duel.state, state, 'a refused launch leaves the current race state object alone');
  equal([...values.entries()], previous, 'a refused launch does not write or mutate a player save');
  app.dispose?.();
});

// Same-owner writes below are fabricated other-tab writes to memory. Launch
// must validate refreshed eligibility before changing run or simulation state.
function durableFuelEligibility(app, {rank = 6, discovered = true} = {}) {
  const registry = JSON.parse(values.get(PLAYERS_KEY));
  const owner = registry.players.find(p => p.id === app.player.id);
  ok(owner, 'the eligibility update targets the same actual named owner');
  owner.profile.wasteland.xp = rank === 6 ? 3500 : 2500;
  owner.profile.wasteland.rank = rank;
  owner.profile.wasteland.discoveredGate = discovered;
  owner.profile.credits = 8765;
  owner.profile.eligibilityOtherTab = {kept: true};
  values.set(PLAYERS_KEY, JSON.stringify(registry));
  return registry;
}
const launchContext = app => ({runId: app.runId, owner: app._runPlayerId,
  marker: app._markedRaceKey, serial: app._arenaSerial, opponents: app._arenaOpponents,
  fuelRetry: app._fuelSettlementRetry, warlordRetry: app._warlordSettlementRetry,
  verifiedOwner: app._warlordVerifiedOwner, seed: app.duel.seed, course: app.duel.course});
for (const boundary of ['rank', 'discovery']) test(`Fuel launch rejects newer durable ${boundary} lock before creating a run`, () => {
  const app = yard();
  try {
    equal(app.profile.wasteland.rank, 6, 'the live yard begins with an eligible local rank-six profile');
    durableFuelEligibility(app, boundary === 'rank' ? {rank: 5} : {discovered: false});
    const storage = [...values.entries()], state = app.duel.state;
    const snapshot = structuredClone(state), context = launchContext(app), beforeWrites = writes;
    equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), false,
      `newer durable ${boundary} lock must refuse Fuel before starting or seeding an event`);
    checks++; assert.strictEqual(app.duel.state, state, 'rejected eligibility preserves the actual Duel state object');
    equal(app.duel.state, snapshot, 'rejected eligibility preserves every current Duel field');
    equal(launchContext(app), context, 'rejected eligibility leaves run, seed, receipt and retry context unchanged');
    equal([...values.entries()], storage, 'rejected eligibility leaves exact durable memory bytes unchanged');
    equal(writes, beforeWrites, 'rejected eligibility performs no storage write');
    equal(app.profile.credits, 8765, 'the local view may adopt newer durable progress without starting Fuel');
    equal(app.profile.eligibilityOtherTab, {kept: true}, 'durable unknown owner fields survive refresh');
  } finally { app.dispose?.(); }
});
test('Fuel launch accepts an eligible newer durable rank-six owner without writing a receipt', () => {
  const app = yard();
  try {
    durableFuelEligibility(app);
    const storage = [...values.entries()], beforeWrites = writes;
    equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), true, 'durable discovered rank six remains eligible');
    equal(app.duel.state.arena.mode, 'fuel-run', 'the real App starts the requested Fuel mode');
    equal(app.profile.wasteland.rank, 6, 'the eligible durable owner stays rank six');
    equal(app.profile.credits, 8765, 'launch uses the newer durable owner profile');
    equal([...values.entries()], storage, 'launch alone creates no durable result receipt');
    equal(writes, beforeWrites, 'eligible launch performs no registry write');
  } finally { app.dispose?.(); }
});
for (const localRank of [5, 6]) test(`failed local save retains session rank ${localRank} at the Fuel launch boundary`, () => {
  const app = yard({rank: localRank === 6 ? 5 : 6});
  try {
    app.profile.wasteland.xp = localRank === 6 ? 3500 : 2500;
    app.profile.wasteland.rank = localRank;
    failWrites = true;
    try { equal(app._saveProfile(), false, 'the local eligibility change has a real synthetic atomic save failure'); }
    finally { failWrites = false; }
    equal(app.profileSaved, false, 'the session remembers its unsaved profile');
    const storage = [...values.entries()], beforeWrites = writes;
    equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), localRank === 6,
      'eligibility refresh preserves the existing failed-save session guard');
    equal(app.profile.wasteland.rank, localRank, 'launch does not replace unsaved session progress with older durable rank');
    equal(app.profileSaved, false, 'launch does not claim the failed save succeeded');
    equal([...values.entries()], storage, 'launch preserves the durable registry after a local save failure');
    equal(writes, beforeWrites, 'launch adds no write after the failed local save');
  } finally { failWrites = false; app.dispose?.(); }
});

function withFuelCanvas(action) {
  const previous = globalThis.document;
  const context = {fillRect() {}, strokeRect() {}, fillText() {}};
  // Only unavailable Canvas2D label drawing is substituted. The Three scene,
  // matrices, geometries, instance buffers and actual Fuel view remain real.
  globalThis.document = {createElement(tag) {
    assert.equal(tag, 'canvas');
    return {width: 0, height: 0, getContext: () => context};
  }};
  try { return action(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}
const cargoBuffers = cargo => ({mesh: cargo, geometry: cargo.geometry,
  matrix: cargo.instanceMatrix, matrixArray: cargo.instanceMatrix.array,
  color: cargo.instanceColor, colorArray: cargo.instanceColor.array});
function sameCargoBuffers(cargo, original) {
  for (const [name, value] of Object.entries(cargoBuffers(cargo))) {
    checks++; assert.strictEqual(value, original[name], `actual Fuel ${name} buffer identity is stable`);
  }
}
function looseFuelPose(view, duel, canisterId, groundAt) {
  const items = fuel(duel).canisters, index = items.findIndex(c => c.id === canisterId);
  ok(index >= 0 && !items[index].carriedBy, 'the pose check uses a real available canister');
  const cargo = view.group.getObjectByName('Fuel canisters'), matrix = new THREE.Matrix4();
  cargo.getMatrixAt(index, matrix);
  const actual = new THREE.Vector3().setFromMatrixPosition(matrix), item = items[index];
  const at = groundAt(item.s, item.lateral);
  equal(actual.toArray(), [Math.fround(at.x), Math.fround(at.y + .08), Math.fround(at.z)],
    'the actual instance follows the latest real ground pose with its existing presentation lift');
}
test('stationary Fuel view has no repeated ground samples or new pose objects over 144 frames', () => withFuelCanvas(() => {
  const duel = start(), view = createFuelRunView(duel), groundAt = duel.course.groundAt.bind(duel.course);
  const samples = [];
  duel.course.groundAt = (...args) => { const at = groundAt(...args); samples.push(at); return at; };
  try {
    view.update(duel.state, duel.course, []);
    const cargo = view.group.getObjectByName('Fuel canisters'), stable = cargoBuffers(cargo);
    const before = structuredClone(duel.state), matrices = [...cargo.instanceMatrix.array];
    samples.length = 0;
    for (let frame = 0; frame < 144; frame++) view.update(duel.state, duel.course, []);
    sameCargoBuffers(view.group.getObjectByName('Fuel canisters'), stable);
    equal(duel.state, before, 'all stationary view updates leave the actual race state unchanged');
    equal([...cargo.instanceMatrix.array], matrices, 'stationary loose fuel keeps its actual instance poses');
    equal(cargo.count, 4, 'all four real loose canisters remain represented');
    equal(samples.length, 0, '144 steady Fuel view updates must make zero groundAt calls for unchanged loose fuel');
    equal(new Set(samples).size, 0, 'steady rendering creates no repeated ground pose objects');
  } finally { view.dispose(); }
}));
for (const event of ['creation', 'refill', 'drop']) test(`real Fuel ${event} prepares correct loose cargo pose outside rendering`, () => withFuelCanvas(() => {
  const duel = new Duel({seed: 1989, featureFlags: ON}), view = createFuelRunView(duel);
  duel.state.wastelandGateDiscovered = true;
  let groundAt, samples = [];
  try {
    equal(duel.startArenaEvent({mode: 'fuel-run', car: 'falcone_f42', seed: 1989,
      cpuDifficulty: 'medium', playerId: 'fuel-driver', opponents: FIELD}), true,
    'the event pose check starts the actual Fuel engine with its existing view attached');
    duel.state.countdown = 0; tick(duel, 2);
    const control = start(); holdOthers(duel); holdOthers(control);
    const cargo = view.group.getObjectByName('Fuel canisters'), stable = cargoBuffers(cargo);
    let id = fuel(duel).pads[0].canisterId;
    if (event === 'drop') {
      pick(duel); pick(control);
      const pose = {s: fuel(duel).pads[0].s + 37, lateral: -11};
      place(duel, 'player', pose); place(control, 'player', pose);
      hit(duel, 26); hit(control, 26);
      equal(fuel(duel).canisters.find(c => c.id === id).carriedBy, null, 'an actual qualifying armor hit drops that same fuel');
    } else if (event === 'refill') {
      pick(duel); pick(control); deliver(duel); deliver(control);
      tick(duel, 601); tick(control, 601);
      const replacement = fuel(duel).pads[0].canisterId;
      ok(replacement && replacement !== id, 'the real five-second timer creates a new replacement canister');
      id = replacement;
    }
    equal(duel.state, control.state, 'actual Fuel events with presentation match the same engine events without presentation');
    groundAt = duel.course.groundAt.bind(duel.course);
    duel.course.groundAt = (...args) => { const at = groundAt(...args); samples.push(at); return at; };
    const before = structuredClone(duel.state);
    view.update(duel.state, duel.course, []);
    looseFuelPose(view, duel, id, groundAt);
    sameCargoBuffers(view.group.getObjectByName('Fuel canisters'), stable);
    equal(duel.state, before, 'event presentation never writes cached poses into race state');
    equal(samples.length, 0, `${event} ground poses must be prepared at the actual event before rendering`);
  } finally { view.dispose(); }
}));

test('Fuel HUD and scoreboard name deliveries and delivery sudden death without changing race state', () => {
  const duel = start(); holdOthers(duel); point(duel);
  const before = JSON.stringify(duel.state.arena), hud = arenaHud(duel.state);
  ok(/FUEL/.test(hud.modeLabel), 'the HUD identifies Fuel Run');
  ok(/1/.test(hud.scoreText) && /FUEL|DELIVER/i.test(hud.scoreText), 'the HUD reports delivered fuel');
  const markup = arenaBoardMarkup(hud, value => String(value));
  ok(/DELIVER|FUEL/i.test(markup), 'the scoreboard labels delivery counts');
  equal(JSON.stringify(duel.state.arena), before, 'HUD and scoreboard rendering leave arena rules untouched');
  duel.state.arena.phase = 'sudden-death';
  ok(/DELIVER|FUEL/i.test(arenaHud(duel.state).timeLabel), 'sudden death asks for the next delivery');
});

function finishedRoster({place = 1, opponents = 3, wrecks = 2} = {}) {
  const participants = [{id: 'player', kind: 'player', team: 'player', fuelDelivered: place === 1 ? 5 : 1,
    fuelCanisterId: null, wrecks, wrecked: 0, damageDealt: 100},
  ...Array.from({length: opponents}, (_, n) => ({id: `cpu-${n + 1}`, kind: 'cpu', team: `cpu-${n + 1}`,
    fuelDelivered: n < place - 1 ? 5 - n : 0, fuelCanisterId: null, wrecks: 0, wrecked: 0, damageDealt: 0}))];
  const others = participants.slice(1).map(p => p.id);
  const placings = [...others.slice(0, place - 1), 'player', ...others.slice(place - 1)];
  return {version: 1, venueId: 'scrapdome', mode: 'fuel-run', phase: 'over', participants,
    result: {placings, winnerId: placings[0], reason: 'fuel'}};
}
const profile = () => ({version: 2, credits: 765, unknownRoot: {kept: true}, wasteland: {
  version: 1, discoveredGate: true, rank: 6, xp: 3500, scrap: 10, settledResults: ['old-result'],
  territories: {kettle: {hold: 0, claimed: false, unknownHold: 'kept'}}, unknownCareer: {kept: true}}});
const payload = arena => ({runId: 'fuel-run-1', ownerPlayerId: 'driver-a', activePlayerId: 'driver-a',
  cpuDifficulty: 'medium', arena});

test('Fuel Run uses the unchanged CAR-01 place/wreck pay and Kettle hold once per complete event', () => {
  const arena = finishedRoster(), before = profile(), result = settleArenaResult(before, payload(arena));
  equal(arenaReward(arena, 'medium'), {base: 80, placing: 120, wrecks: 120, factor: 1.2, total: 384},
    'four-car win with two wrecks pays (80 + 120 + 120) times 1.2');
  equal(result.awarded, true, 'Fuel Run completion is a supported settlement');
  equal(result.scrapEarned, 384, 'Fuel Run adds exactly the CAR-01 scrap amount');
  equal(result.profile.wasteland.scrap, 394, 'the saved Wasteland bank receives the scrap');
  equal(result.holdAdded, 25, 'winning against at least two computers adds 25 Kettle hold');
  equal(result.profile.credits, 765, 'ordinary racing credits are preserved');
  equal(result.profile.unknownRoot, before.unknownRoot, 'unknown root fields survive');
  equal(result.profile.wasteland.unknownCareer, before.wasteland.unknownCareer, 'unknown Wasteland fields survive');
  equal(result.profile.wasteland.territories.kettle.unknownHold, 'kept', 'unknown territory fields survive');
  const duplicate = settleArenaResult(result.profile, payload(arena));
  equal(duplicate.awarded, false, 'duplicate settlement cannot pay');
  equal(duplicate.profile, result.profile, 'duplicate settlement returns the unchanged profile');
  equal(settleArenaResult(before, payload(finishedRoster({opponents: 1}))).holdAdded, 0,
    'a one-computer win earns no hold');
  equal(settleArenaResult(before, payload(finishedRoster({place: 2}))).holdAdded, 0,
    'a loss earns no hold');
});

test('settlement rejects malformed Fuel rosters, results, identity and incomplete events without consuming the marker', () => {
  const original = profile();
  const mutations = [
    a => ({...a, phase: 'fight'}), a => ({...a, result: null}),
    a => ({...a, participants: a.participants.slice(0, 1)}),
    a => ({...a, participants: [...a.participants, a.participants[1]]}),
    a => ({...a, result: {...a.result, placings: ['player', 'cpu-1']}}),
    a => ({...a, result: {...a.result, placings: ['player', 'cpu-1', 'cpu-1', 'cpu-3']}}),
    a => ({...a, result: {...a.result, winnerId: 'cpu-1'}}),
    a => ({...a, result: {...a.result, placings: ['player', 'cpu-1', 'cpu-2', 'fake']}}),
    a => ({...a, participants: a.participants.map((p, n) => n ? p : {...p, fuelDelivered: -1})}),
  ];
  for (const change of mutations) {
    const result = settleArenaResult(original, payload(change(finishedRoster())));
    equal(result.awarded, false, 'a malformed Fuel Run result cannot settle');
    equal(result.profile, original, 'invalid completion keeps the exact profile and its marker history');
  }
  for (const change of [{ownerPlayerId: 'other'}, {activePlayerId: 'other'}, {runId: ''}]) {
    const result = settleArenaResult(original, {...payload(finishedRoster()), ...change});
    equal(result.awarded, false, 'Fuel Run must settle for the exact starting named owner');
    equal(result.profile, original, 'invalid ownership cannot bank or consume a marker');
  }
});

test('real App result pays once, writes one registry, preserves the other named player and ordinary bank', () => {
  const app = yard();
  app.returnToMenu();
  ok(app.addPlayer('Fuel spectator').ok, 'the second synthetic named player exists');
  const spectator = app.player.id, spectatorBefore = structuredClone(app.profile);
  const owner = app.players.players.find(p => p.id !== spectator).id;
  equal(app.selectPlayer(owner), true, 'the Fuel owner is selected');
  app.cpuDifficulty = 'medium'; equal(app.visitWasteland(), true, 'the owner re-enters their yard'); app.advance(8);
  equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), true, 'the real yard action starts Fuel Run');
  equal(app.duel.state.arena.mode, 'fuel-run', 'App starts the selected rules');
  app.duel.state.countdown = 0; tick(app.duel, 2); holdOthers(app.duel);
  const runId = app.runId, credits = app.profile.credits, scrap = app.profile.wasteland.scrap;
  const writesBefore = writes, result = finishApp(app);
  equal(result.scrapEarned, 240, 'Medium four-car win without credited wrecks pays exactly 240');
  equal(app.profile.wasteland.scrap, scrap + 240, 'the real App banks the award');
  equal(app.profile.credits, credits, 'the real App leaves the ordinary bank alone');
  equal(result.holdAdded, 25, 'the real App stores one hold award');
  equal(writes - writesBefore, 1, 'one completed Fuel Run makes one atomic registry write');
  equal(app.profile.wasteland.settledResults.filter(k => k === `arena:${runId}`).length, 1,
    'one settlement marker identifies the event');
  equal(app._settleArenaResult({result}, app.duel.state), false, 'a repeated result event cannot pay again');
  const reloaded = loadPlayers(globalThis.localStorage);
  equal(reloaded.players.find(p => p.id === spectator).profile, spectatorBefore, 'the other named player is preserved');
  equal(app.profile.wasteland.unknownFuelField, {kept: true}, 'unknown owner fields survive the actual save path');
  app.dispose?.();
});

test('a failed Fuel App save restores the owner and a retry banks once', () => {
  const app = appFight(), before = structuredClone(app.profile), storageBefore = [...values.entries()];
  const runId = app.runId;
  failWrites = true; const result = finishApp(app); failWrites = false;
  equal(app.profile, before, 'failed persistence restores all prior owner fields');
  equal([...values.entries()], storageBefore, 'failed persistence leaves the memory registry unchanged');
  equal(result.scrapEarned, 0, 'unpaid results display zero scrap');
  equal(result.holdAdded, 0, 'unpaid results display zero hold');
  equal(result.settlementSaved, false, 'the result records the failed save');
  equal(app.profile.wasteland.settledResults.includes(`arena:${runId}`), false, 'failure does not burn the settlement marker');
  equal(app._settleArenaResult({result}, app.duel.state), true, 'retry performs the existing atomic settlement');
  equal(result.scrapEarned, 240, 'retry pays the original selected Medium award once');
  equal(app._settleArenaResult({result}, app.duel.state), false, 'another retry pays nothing');
  app.dispose?.();
});

test('Fuel abandonment and changed owner cannot bank scrap or hold', () => {
  const app = appFight(), runId = app.runId, before = structuredClone(app.profile);
  pick(app.duel); deliver(app.duel);
  equal(app.returnToYard(), true, 'the player can abandon Fuel Run to the yard');
  equal(app.profile, before, 'abandonment leaves all earned banks and holds unchanged');
  equal(app.profile.wasteland.settledResults.includes(`arena:${runId}`), false, 'an abandoned Fuel event has no settlement marker');
  app.dispose?.();
  const wrong = appFight(), wrongBefore = structuredClone(wrong.profile);
  wrong._runPlayerId = 'another-owner'; const result = finishApp(wrong);
  equal(wrong.profile, wrongBefore, 'a changed run owner preserves the current named profile');
  equal(result.scrapEarned, 0, 'a changed owner gets no reward');
  wrong.dispose?.();
});

// Other-tab writes replace only the fabricated registry in the memory store.
// They do not use App's stale local registry or count as this App's writes.
function failedNamedFuel() {
  const app = yard({enter: false}), owner = app.player.id;
  app.profile.credits = 1000;
  equal(app._saveProfile(), true, 'the original owner starts with 1000 memory-only credits');
  ok(app.addPlayer('Retry spectator').ok, 'the independent named spectator exists');
  const spectator = app.player.id;
  equal(app.selectPlayer(owner), true, 'the event owner is selected before starting');
  app.cpuDifficulty = 'medium';
  equal(app.visitWasteland(), true, 'the owner reaches the actual yard action'); app.advance(8);
  equal(app.startArenaEvent({mode: 'fuel-run', opponents: 3}), true, 'the owner starts the actual Fuel event');
  equal(app.duel.state.cpuDifficulty, 'medium', 'the retry fixture uses the actual Medium 240-scrap event');
  app.duel.state.countdown = 0; tick(app.duel, 2); holdOthers(app.duel);
  const durable = JSON.parse(values.get(PLAYERS_KEY));
  failWrites = true;
  let result;
  try { result = finishApp(app); } finally { failWrites = false; }
  equal(result.settlementSaved, false, 'the completed event has not been paid after its failed atomic write');
  equal(result.settlementRetryable, true, 'the actual failed completion exposes Retry');
  equal(JSON.parse(values.get(PLAYERS_KEY)), durable, 'the failed completion leaves the durable registry intact');
  return {app, owner, spectator, result, durable};
}
function otherTabProgress(fixture) {
  const registry = structuredClone(fixture.durable), owner = registry.players.find(p => p.id === fixture.owner);
  owner.profile.credits = 2000;
  owner.profile.wasteland.scrap = 100;
  owner.profile.upgrades.falcone_f42 = {...owner.profile.upgrades.falcone_f42, engine: 1};
  owner.profile.wasteland.territories.kettle.hold = 10;
  owner.profile.otherTabFuelField = {kept: true};
  registry.players.find(p => p.id === fixture.spectator).profile.credits = 3333;
  values.set(PLAYERS_KEY, JSON.stringify(registry));
  return registry;
}

test('real Fuel Retry adds its award to newer durable owner progress with one atomic write', () => {
  const f = failedNamedFuel(), durable = otherTabProgress(f), before = writes;
  equal(f.app.retryArenaSettlement(), true, 'real Retry successfully settles the completed event');
  const saved = JSON.parse(values.get(PLAYERS_KEY)), owner = saved.players.find(p => p.id === f.owner);
  equal({credits: owner.profile.credits, scrap: owner.profile.wasteland.scrap,
    engine: owner.profile.upgrades.falcone_f42.engine}, {credits: 2000, scrap: 340, engine: 1},
  'Retry preserves durable 2000 credits and engine 1, adding exactly 240 to durable scrap 100');
  equal(owner.profile.wasteland.territories.kettle.hold, 35, 'Retry adds 25 hold to the durable 10 hold');
  equal(owner.profile.otherTabFuelField, {kept: true}, 'Retry preserves the newer unknown owner field');
  equal(saved.players.find(p => p.id === f.spectator), durable.players.find(p => p.id === f.spectator),
    'Retry preserves the entire newer named spectator');
  equal(saved.players.map(p => p.id), durable.players.map(p => p.id), 'Retry preserves all named player identities');
  equal(writes - before, 1, 'Retry persists the whole award with one registry write');
  equal(owner.profile.wasteland.settledResults.filter(k => k === `arena:${f.app.runId}`).length, 1,
    'Retry stores exactly one receipt for this completed event');
  equal(f.result.scrapEarned, 240, 'Retry displays only its own 240-scrap award');
  equal(f.result.holdAdded, 25, 'Retry displays only its own 25-hold award');
  equal(f.result.settlementSaved, true, 'Retry reports its successful atomic save');
  equal(f.result.settlementRetryable, false, 'a paid result no longer offers Retry');
  const paid = values.get(PLAYERS_KEY), paidWrites = writes;
  equal(f.app.retryArenaSettlement(), false, 'a second real Retry cannot pay again');
  equal(f.app._settleArenaResult({result: f.result}, f.app.duel.state), false, 'a duplicate result event cannot pay again');
  equal(values.get(PLAYERS_KEY), paid, 'duplicates preserve the exact paid registry');
  equal(writes, paidWrites, 'duplicates do not write a registry');
  f.app.dispose?.();
});

test('another failed real Fuel Retry leaves newer durable progress intact until a successful retry', () => {
  const f = failedNamedFuel(); otherTabProgress(f);
  const durable = values.get(PLAYERS_KEY), before = writes;
  failWrites = true;
  try { equal(f.app.retryArenaSettlement(), false, 'a second blocked atomic write reports failure'); }
  finally { failWrites = false; }
  equal(values.get(PLAYERS_KEY), durable, 'a failed Retry preserves every newer durable byte');
  equal(writes, before, 'a failed Retry makes no successful write');
  equal(f.result.scrapEarned, 0, 'a failed Retry still displays no banked reward');
  equal(f.result.settlementRetryable, true, 'another write failure retains Retry');
  equal(f.app.retryArenaSettlement(), true, 'a later successful Retry can settle once');
  const owner = JSON.parse(values.get(PLAYERS_KEY)).players.find(p => p.id === f.owner);
  equal({credits: owner.profile.credits, scrap: owner.profile.wasteland.scrap,
    engine: owner.profile.upgrades.falcone_f42.engine}, {credits: 2000, scrap: 340, engine: 1},
  'repeated failure never authorizes replacing newer durable owner progress');
  equal(writes - before, 1, 'only the successful Retry writes the registry');
  f.app.dispose?.();
});

for (const boundary of ['changed active owner', 'removed event owner', 'invalid event owner'])
  test(`real Fuel Retry refuses a ${boundary} without replacing the durable registry`, () => {
    const f = failedNamedFuel(), registry = otherTabProgress(f);
    if (boundary === 'changed active owner') registry.activePlayerId = f.spectator;
    else if (boundary === 'removed event owner') {
      registry.players = registry.players.filter(p => p.id !== f.owner); registry.activePlayerId = f.spectator;
    } else registry.players.find(p => p.id === f.owner).profile.wasteland.version = 2;
    values.set(PLAYERS_KEY, JSON.stringify(registry));
    const durable = values.get(PLAYERS_KEY), before = writes;
    equal(f.app.retryArenaSettlement(), false, `${boundary} cannot authorize the event owner's Retry`);
    equal(values.get(PLAYERS_KEY), durable, 'a refused Retry preserves the exact other-tab registry');
    equal(writes, before, 'a refused Retry writes nothing');
    equal(f.result.scrapEarned, 0, 'a refused Retry adds no reward');
    equal(f.result.holdAdded, 0, 'a refused Retry adds no hold');
    f.app.dispose?.();
  });

test('real Fuel Retry recognizes a durable receipt without paying or erasing newer progress', () => {
  const f = failedNamedFuel(), registry = otherTabProgress(f), owner = registry.players.find(p => p.id === f.owner);
  owner.profile.wasteland.scrap = 340; owner.profile.wasteland.territories.kettle.hold = 35;
  owner.profile.wasteland.settledResults.push(`arena:${f.app.runId}`);
  values.set(PLAYERS_KEY, JSON.stringify(registry));
  const durable = values.get(PLAYERS_KEY), before = writes;
  equal(f.app.retryArenaSettlement(), false, 'an already-paid durable receipt cannot pay through Retry');
  equal(values.get(PLAYERS_KEY), durable, 'receipt detection preserves the exact durable registry');
  equal(writes, before, 'recognizing the durable receipt makes no new save');
  equal(f.result.scrapEarned, 0, 'receipt detection does not claim another award');
  equal(f.result.holdAdded, 0, 'receipt detection does not claim another hold award');
  equal(f.result.settlementRetryable, false, 'a durably paid result stops offering Retry');
  equal(f.app.profile.credits, 2000, 'receipt detection adopts the newer durable owner');
  equal(f.app.profile.wasteland.scrap, 340, 'receipt detection shows the already-paid durable bank');
  f.app.dispose?.();
});

const forgedFuelResults = [
  ['early all-zero first-five', a => { a.participants.forEach(p => { p.fuelDelivered = 0; }); a.clockSec = 1; }],
  ['declared winner below CPU delivery five', a => {
    a.participants[0].fuelDelivered = 1; a.participants[1].fuelDelivered = 5;
  }],
  ['unsupported completion reason', a => { a.result.reason = 'damage'; }],
  ['time result before the three-minute whistle', a => { a.result.reason = 'time'; a.clockSec = 1; }],
  ['first-five result with no fifth delivery', a => { a.participants[0].fuelDelivered = 4; }],
  ['time result with tied leaders', a => {
    a.result.reason = 'time'; a.clockSec = 180;
    a.participants[0].fuelDelivered = 2; a.participants[1].fuelDelivered = 2;
  }],
  ['time winner below another delivery score', a => {
    a.result.reason = 'time'; a.clockSec = 180;
    a.participants[0].fuelDelivered = 1; a.participants[1].fuelDelivered = 2;
  }],
  ['sudden death with no delivery', a => {
    a.result.reason = 'sudden-death'; a.clockSec = 180;
    a.participants.forEach(p => { p.fuelDelivered = 0; });
  }],
  ['placings reversing unequal nonwinner deliveries', a => {
    a.participants[1].fuelDelivered = 2; a.participants[2].fuelDelivered = 1;
    a.result.placings = ['player', 'cpu-2', 'cpu-1', 'cpu-3'];
  }],
];
for (const [label, forge] of forgedFuelResults) test(`Fuel settlement rejects ${label}`, () => {
  const arena = finishedRoster({wrecks: 0}), before = profile(); forge(arena);
  const settled = settleArenaResult(before, payload(arena));
  equal({awarded: settled.awarded, scrap: settled.scrapEarned, hold: settled.holdAdded},
    {awarded: false, scrap: 0, hold: 0}, `${label} is not a completed Fuel result and earns no reward or hold`);
  equal(settled.profile, before, 'rejecting a forged result leaves the exact profile and receipts unchanged');
  equal(settled.profile.wasteland.settledResults, ['old-result'], 'a forged result cannot consume its receipt');
});

for (const ending of ['fuel', 'time', 'sudden-death']) test(`actual engine ${ending} Fuel completion remains eligible for settlement`, () => {
  const duel = start(); holdOthers(duel);
  if (ending === 'fuel') for (let n = 0; n < 5; n++) point(duel);
  else if (ending === 'time') {
    point(duel); point(duel, 'player', 1);
    duel.state.arena.clockSec = 180 - DT / 2; tick(duel);
  } else {
    pick(duel); duel.state.arena.clockSec = 180 - DT / 2; tick(duel);
    equal(duel.state.arena.phase, 'sudden-death', 'a real score tie reaches delivery sudden death');
    deliver(duel);
  }
  equal(duel.state.status, 'arena_result', 'the actual engine completes this Fuel event');
  equal(duel.state.arena.result.reason, ending, 'the engine provides this supported reason');
  const before = profile(), settled = settleArenaResult(before, payload(duel.state.arena));
  equal(settled.awarded, true, 'a genuine engine Fuel completion still earns its reward');
  equal(settled.scrapEarned, 240, 'each genuine four-car Medium win without credited wrecks earns 240');
  equal(settled.holdAdded, 25, 'each genuine four-car win earns 25 hold');
  equal(settled.profile.wasteland.settledResults, ['old-result', 'arena:fuel-run-1'], 'genuine completion stores one receipt');
  const tiedOrder = structuredClone(duel.state.arena);
  tiedOrder.result.placings = ['player', 'cpu-3', 'cpu-2', 'cpu-1'];
  equal(settleArenaResult(before, payload(tiedOrder)).awarded, true,
    'equal-score nonwinners may be ordered differently without invalidating a genuine winner');
});

test('actual sudden-death next delivery may settle for a winner below the previous tied leaders', () => {
  const duel = start();
  for (const id of ['player', 'cpu-1']) {
    holdOthers(duel, id);
    Object.assign(actor(duel, id), {combatWrecking: false, combatWreckTimer: 0});
    member(duel, id).wreckCounted = false;
    point(duel, id); point(duel, id);
  }
  holdOthers(duel, 'cpu-2');
  Object.assign(actor(duel, 'cpu-2'), {combatWrecking: false, combatWreckTimer: 0});
  member(duel, 'cpu-2').wreckCounted = false;
  pick(duel, 'cpu-2', 2);
  duel.state.arena.clockSec = 180 - DT / 2; tick(duel);
  equal(duel.state.arena.phase, 'sudden-death', 'the actual two-delivery leaders tie at the whistle');
  deliver(duel, 'cpu-2');
  equal(duel.state.arena.result.reason, 'sudden-death', 'the next actual delivery ends sudden death');
  equal(duel.state.arena.result.winnerId, 'cpu-2', 'a lower scorer may win by the next delivery');
  equal(duel.state.arena.participants.map(p => p.fuelDelivered), [2, 2, 1, 0],
    'the legitimate winner still has fewer deliveries than the previous tied leaders');
  const settled = settleArenaResult(profile(), payload(duel.state.arena));
  equal(settled.awarded, true, 'settlement accepts the actual lower-scoring sudden-death winner');
  equal(settled.scrapEarned, 192, 'the player in second receives Medium base plus two cars behind');
  equal(settled.holdAdded, 0, 'the losing player receives no hold');
  const tiedOrder = structuredClone(duel.state.arena);
  tiedOrder.result.placings = ['cpu-2', 'cpu-1', 'player', 'cpu-3'];
  equal(settleArenaResult(profile(), payload(tiedOrder)).awarded, true,
    'the equal-score nonwinner leaders can exchange positions beneath the sudden-death winner');
});

test('Fuel settlement rejects sudden death after a nonwinner already delivered five', () => {
  const arena = finishedRoster({opponents: 2, wrecks: 0}), before = profile();
  arena.clockSec = 180;
  arena.participants[0].fuelDelivered = 1;
  arena.participants[1].fuelDelivered = 5;
  arena.participants[2].fuelDelivered = 0;
  arena.result = {placings: ['player', 'cpu-1', 'cpu-2'], winnerId: 'player', reason: 'sudden-death'};
  const settled = settleArenaResult(before, payload(arena));
  equal({awarded: settled.awarded, scrap: settled.scrapEarned, hold: settled.holdAdded},
    {awarded: false, scrap: 0, hold: 0},
  'a nonwinner with five deliveries already ended Fuel Run before sudden death and cannot authorize payment');
  equal(settled.profile, before, 'the impossible sudden-death result preserves the exact profile');
  equal(settled.profile.wasteland.settledResults, ['old-result'], 'the impossible result stores no receipt');
});

function controls(spec) {
  const duel = new Duel({seed: spec.seed, featureFlags: {...ON, 'fuel-run': spec.fuelEnabled}});
  duel.state.wastelandGateDiscovered = true;
  if (spec.kind === 'road') duel.startCampaign({seed: spec.seed, mode: spec.mode, car: 'falcone_f42',
    startStage: COURSE.findIndex(c => c.id === spec.course), difficulty: 'casual', cpuDifficulty: 'medium'});
  else if (spec.kind === 'sal') {
    startWarlordEvent(duel, {warlordId: 'sal', seed: spec.seed, car: 'falcone_f42', cpuDifficulty: 'medium'});
    beginWarlordEvent(duel);
  } else duel.startArenaEvent({seed: spec.seed, mode: 'last-car-rolling', car: 'falcone_f42',
    cpuDifficulty: 'medium', opponents: FIELD.map(({car}) => ({car}))});
  const samples = [];
  for (let n = 0; n < 1200; n++) {
    duel.setInput({throttle: 1, brake: n > 800 ? .2 : 0, steer: n < 500 ? .08 : -.04, boost: false});
    duel.step(DT);
    if (n % 120 === 119) samples.push({status: duel.state.status, s: duel.state.s,
      lateral: duel.state.lateral, speed: duel.state.speedMph, time: duel.state.stageTimeSec,
      rivals: duel.state.opponents.map(a => [a.s, a.lateral, a.speedMph, a.armor]),
      arena: structuredClone(duel.state.arena), results: structuredClone(duel.state.results)});
  }
  return createHash('sha256').update(JSON.stringify(samples)).digest('hex');
}
test('Fuel switch on and off preserve ordinary roads, Last Car Rolling and Sal engine fingerprints', () => {
  const fixture = JSON.parse(readFileSync(new URL('./replays/arena-fuel-run-controls.json', import.meta.url), 'utf8'));
  for (const spec of fixture.cases) {
    equal(controls({...spec, fuelEnabled: false}), spec.fingerprint, `${spec.kind}: Fuel disabled keeps the pre-card engine trace`);
    equal(controls({...spec, fuelEnabled: true}), spec.fingerprint, `${spec.kind}: Fuel enabled leaves other modes unchanged`);
  }
});

function framedFuel(fps) {
  const app = appFight(), duel = app.duel, events = [];
  duel.onChange((_s, event) => { if (event.arenaPhase || event.arenaResult || event.fuelPickup ||
    event.fuelDrop || event.fuelDelivery) events.push(structuredClone(event)); });
  const samples = [];
  for (let n = 0; n < 5; n++) {
    if (!fuel(duel).pads[0].canisterId) {
      place(duel, 'player', fuel(duel).depots[0]); app.advance(5.1, 1 / fps);
    }
    place(duel, 'player', fuel(duel).pads[0]); app.advance(.1, 1 / fps);
    place(duel, 'player', fuel(duel).depots.find(d => d.participantId === 'player'));
    app.advance(.1, 1 / fps);
    samples.push({fuel: structuredClone(fuel(duel)), participants: structuredClone(duel.state.arena.participants),
      s: duel.state.s, lateral: duel.state.lateral, time: duel.state.stageTimeSec, status: duel.state.status});
  }
  equal(duel.state.arena.result?.winnerId, 'player', 'scripted deliveries end the actual engine event');
  const result = structuredClone(duel.state.arena.result);
  app.dispose?.();
  return {samples, events, result};
}
test('same Fuel inputs produce identical carry, refill, delivery, timing and result at 30, 60 and 144 FPS', () => {
  const baseline = framedFuel(30);
  for (const fps of [30, 60, 144]) equal(framedFuel(fps), baseline, `${fps} FPS has the same Fuel Run result and event trace`);
});

test.after(() => console.log(`Fuel Run: ${checks} acceptance checks executed.`));

// Separate private-browser acceptance. The owned Fuel scenario invokes this
// with the normal browser-harness context. Node-only results exclude this UI
// verdict: it requires actual DOM selection and the actual yard start button.
export async function checkFuelPlayerModeFallback(c) {
  const click = async selector => {
    const where = await c.evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});
      if(!b||b.hidden||b.disabled)throw Error('Missing visible player-mode control');
      b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!b.contains(document.elementFromPoint(x,y)))throw Error('Player-mode control is covered');
      return{x,y};})()`);
    for (const type of ['mousePressed', 'mouseReleased'])
      await c.command('Input.dispatchMouseEvent', {type, button: 'left', clickCount: 1, ...where});
  };
  const ready = async label => c.waitFor(`(()=>{const a=window.__qaApp;
    a?.onFrame?.(a.duel.state,0);window.__render?.renderFrame();
    return a?.visualReady&&document.querySelector('#renderer-loading')?.hidden;})()`, label, 60000);
  const choosePlayer = async id => {
    // The visible native select's real change handler calls production App.
    await c.evaluate(`(()=>{const s=document.querySelector('#player-select');
      if(!s||s.hidden||!s.getBoundingClientRect().width)throw Error('Named-player select is not visible');
      if(![...s.options].some(o=>o.value===${JSON.stringify(id)}))throw Error('Named-player option missing');
      s.value=${JSON.stringify(id)};s.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
    await c.waitFor(`window.__qaApp.player.id===${JSON.stringify(id)}`, 'actual named-player change');
  };
  await c.evaluate('window.name=""');
  await c.navigate('/tools/menu-check.html?flags=fuel-run&harness=fuel-player-mode-fallback');
  await c.waitFor('window.__qaApp?.duel.state.status==="menu"', 'memory-only player-mode menu', 60000);
  const players = await c.evaluate(`(()=>{const a=window.__qaApp;a.stop();
    if(!window.name.startsWith('__duel_qa_tab_v2:')||!Object.getOwnPropertyDescriptor(window,'localStorage')?.value)
      throw Error('The fallback check requires the isolated memory-only QA store');
    document.head.insertAdjacentHTML('beforeend','<style>details{display:none!important}</style>');
    if(!a.addPlayer('Fuel rank six').ok)throw Error('Rank-six named fixture failed');
    const six=a.player.id;a.profile.wasteland.discoveredGate=true;
    a.profile.wasteland.xp=3500;a.profile.wasteland.rank=6;
    if(!a._saveProfile())throw Error('Rank-six memory save failed');
    if(!a.addPlayer('Fuel rank five').ok)throw Error('Rank-five named fixture failed');
    const five=a.player.id;a.profile.wasteland.discoveredGate=true;
    a.profile.wasteland.xp=2500;a.profile.wasteland.rank=5;
    if(!a._saveProfile())throw Error('Rank-five memory save failed');
    a.onFrame?.(a.duel.state,0);return{six,five};})()`);
  // App fixtures do not go through the real new-player form's menu refresh.
  // Changing an existing native option invokes the production refresh handler.
  const existingPlayer = await c.evaluate("document.querySelector('#player-select')?.options[0]?.value??null");
  if (!existingPlayer) throw Error('Initial named-player option missing');
  await choosePlayer(existingPlayer);
  await c.waitFor(`(()=>{const s=document.querySelector('#player-select');
    return s&&[${JSON.stringify(players.six)},${JSON.stringify(players.five)}]
      .every(id=>[...s.options].some(o=>o.value===id));})()`, 'both named-player fixture options');
  await ready('rank-six menu ready');
  await choosePlayer(players.six); await ready('rank-six player selected');
  await click('#wasteland-visit'); await ready('rank-six yard transition');
  await c.evaluate('window.__qaApp.advance(8)'); await ready('rank-six yard ready');
  await click('[data-action="yard-scrapdome"]'); await click('[data-arena-mode="fuel-run"]');
  const selected = await c.evaluate(`({rank:window.__qaApp.profile.wasteland.rank,
    label:document.querySelector('.arena-yard-mode')?.textContent,
    selected:document.querySelector('[data-arena-mode="fuel-run"]')?.getAttribute('aria-pressed')})`);
  assert.equal(selected.rank, 6, 'Fuel was selected by the actual discovered rank-six named player');
  assert.match(selected.label, /FUEL RUN/, 'the visible yard actually displays Fuel before the player change');
  assert.equal(selected.selected, 'true', 'the actual Fuel control is selected');
  await click('[data-action="yard-menu"]'); await ready('main menu after rank-six yard');
  await choosePlayer(players.five); await ready('rank-five player selected');
  await click('#wasteland-visit'); await ready('rank-five yard transition');
  await c.evaluate('window.__qaApp.advance(8)'); await ready('rank-five yard ready');
  await click('[data-action="yard-scrapdome"]');
  const shown = await c.evaluate(`({rank:window.__qaApp.profile.wasteland.rank,
    fuelVisible:!!document.querySelector('[data-arena-mode="fuel-run"]'),
    label:document.querySelector('.arena-yard-mode')?.textContent})`);
  assert.equal(shown.rank, 5, 'the second actual named player is rank five');
  assert.equal(shown.fuelVisible, false, 'the second player cannot see the locked Fuel choice');
  assert.match(shown.label, /LAST CAR ROLLING/, 'the second player sees Last Car Rolling');
  await click('[data-action="arena-start"]');
  const started = await c.evaluate(`({mode:window.__qaApp.duel.state.arena?.mode??null,
    playerId:window.__qaApp.duel.state.playerId})`);
  assert.equal(started.mode, 'last-car-rolling',
    'the rank-five real yard button must start displayed Last Car Rolling after another player selected Fuel');
  assert.equal(started.playerId, players.five, 'the displayed event starts for the current named owner');
  return {checks: 8, rankSixSelection: selected, rankFiveDisplay: shown, started};
}
