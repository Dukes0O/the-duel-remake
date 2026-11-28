import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {LegacyRoadsideDuel} from './legacy-roadside-duel.mjs';
import {applyArmorDamage} from '../src/combat-armor.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {COURSE} from '../src/config.js';
import {CREW} from '../src/crew.js';
import {stepFootTransition} from '../src/onfoot-transition.js';

const STEP = 1 / 120;
// Rook is the free default crew member; his perk adds 10% on-foot health.
const BASE_HEALTH = 100;
const ROOK_HEALTH = Math.round(BASE_HEALTH * CREW.rook.perks.healthMultiplier);
test('entering the home outing car names the source of refilled rockets', () => {
  const duel = new LegacyRoadsideDuel({seed: 1989, featureFlags: {'crew-gear': true}});
  duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', discoveredGate: true, seed: 1989});
  const state = duel.state;
  Object.assign(state, {status: 'racing', countdown: 0, speedMph: 0});
  state.input.interact = true;
  for (let n = 0; n < 50; n++) stepFootTransition(duel, STEP);
  assert.equal(state.onFoot, true);
  state.input.interact = false; stepFootTransition(duel, STEP);
  const at = duel.course.groundAt(state.s, state.lateral);
  Object.assign(state.fighter, {x: at.x, y: at.y, z: at.z});
  state.footWeapons.ammo = 0;
  state.arena = {mode: 'world-job', worldJob: {job: {steps: [{kind: 'roam'}], stepIndex: 0},
    open: {parts: {home: {on: true}}, world: {open: {}}}}};
  const messages = [];
  duel._callout = words => messages.push(words);
  state.input.interact = true;
  for (let n = 0; n < 74; n++) stepFootTransition(duel, STEP);
  assert.equal(state.onFoot, false);
  assert.equal(state.footWeapons.ammo, COMBAT_TUNING.foot.rpgAmmo);
  assert.ok(messages.includes("You refilled your rockets from the car's supplies."));
});
function ticks(duel, count) {
  for (let index = 0; index < count; index++) duel.step(STEP);
}

function race(mode = 'wasteland', discoveredGate = true, keepOpponent = false, crewId = 'rook') {
  const duel = new LegacyRoadsideDuel({seed: 1989});
  duel.startCampaign({mode, car: 'falcone_f42', startStage: 0, discoveredGate: discoveredGate,
    seed: 1989, crewId});
  const state = duel.state;
  state.status = 'racing';
  state.countdown = 0;
  state.s = state.prevS = 500;
  state.lateral = state.prevLateral = 0;
  state.traffic = [];
  if (keepOpponent) state.opponents[0].s = state.s + 300;
  else state.opponents = [];
  if (state.combat) {
    state.combat.aiTimer = Infinity;
    state.combat.pickupTimer = Infinity;
  }
  return duel;
}

test('a low-speed hold exits at 0.4 s; walking leaves the race clock and car progress alone', () => {
  const duel = race(), state = duel.state;
  const startS = state.s, gate = state.nextLapGate;
  duel.setInput({interact: true});
  ticks(duel, 47);
  assert.equal(state.onFoot, false);
  ticks(duel, 1);
  assert.equal(state.onFoot, true);
  assert.equal(ROOK_HEALTH, 110);
  assert.equal(state.fighter.health, ROOK_HEALTH);
  assert.equal(duel.setFighterInput({forward: true}), true);
  const fighterStart = {x: state.fighter.x, z: state.fighter.z};
  duel.setInput({interact: false});
  ticks(duel, 120);
  assert.ok(Math.hypot(state.fighter.x - fighterStart.x,
    state.fighter.z - fighterStart.z) > 4);
  assert.equal(state.s, startS);
  assert.equal(state.nextLapGate, gate);
  assert.ok(state.stageTimeSec >= 1.4 - 1e-9);
});

test('a crew member without a health perk steps out with the base 100 health', () => {
  assert.equal(CREW.nell.perks.healthMultiplier, undefined);
  const duel = race('wasteland', true, false, 'nell'), state = duel.state;
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  assert.equal(state.fighter.health, BASE_HEALTH);
  assert.equal(state.fighter.maxHealth, BASE_HEALTH);
});

test('high-speed bail needs 1 s, costs 25 health, and the car coasts then brakes', () => {
  const duel = race(), state = duel.state;
  state.speedMph = 80;
  duel.setInput({interact: true});
  ticks(duel, 119);
  assert.equal(state.onFoot, false);
  const exitSpeed = state.speedMph;
  ticks(duel, 1);
  assert.equal(state.onFoot, true);
  assert.equal(state.fighter.health,
    ROOK_HEALTH - COMBAT_TUNING.foot.bailHealthLoss);
  assert.equal(COMBAT_TUNING.foot.bailHealthLoss, 25);
  assert.ok(state.fighter.bailTumbleSeconds > 0);
  assert.ok(state.speedMph < exitSpeed);
  const carAtExit = state.s;
  duel.setInput({interact: false});
  ticks(duel, 120);
  assert.ok(state.s > carAtExit, 'unoccupied car has a real coast path');
  assert.ok(state.speedMph < exitSpeed * .4,
    'parked car brakes itself instead of holding cruising speed');
});

test('a car left in reverse brakes to a stop instead of driving away from its fighter', () => {
  const duel = race(), state = duel.state;
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  state.gear = -1;
  state.speedMph = -6;
  const carAtExit = state.s;
  duel.setInput({interact: false});
  ticks(duel, 120);
  assert.equal(state.speedMph, 0);
  assert.equal(state.gear, 0);
  assert.ok(carAtExit - state.s < 3.5,
    'the stopped car remains close enough to re-enter');
});

test('re-entry requires release, proximity, and a fresh 0.6 s hold', () => {
  const duel = race(), state = duel.state;
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  ticks(duel, 120);
  assert.equal(state.onFoot, true, 'continuous F cannot immediately re-enter');
  duel.setInput({interact: false});
  ticks(duel, 1);
  duel.setFighterInput({forward: true, sprint: true});
  ticks(duel, 60);
  duel.setFighterInput({forward: false, sprint: false});
  assert.ok(state.fighter.s - state.s > 3.5);
  duel.setInput({interact: true});
  ticks(duel, 90);
  assert.equal(state.onFoot, true, 'F cannot pull a fighter back from afar');
  const near = duel.course.groundAt(state.s, state.lateral + 2.5);
  Object.assign(state.fighter, {x: near.x, y: near.y, z: near.z,
    s: state.s, lateral: state.lateral + 2.5, groundY: near.y});
  duel.setInput({interact: false});
  ticks(duel, 1);
  duel.setInput({interact: true});
  ticks(duel, 71);
  assert.equal(state.onFoot, true);
  ticks(duel, 1);
  assert.equal(state.onFoot, false);
  assert.equal(state.fighter, null);
});

test('parked car remains an armor target and recovers at the same site after 3 s', () => {
  const duel = race(), state = duel.state;
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  const parked = {s: state.s, lateral: state.lateral};
  const first = applyArmorDamage(duel, state, 'crossbow', {owner: 'cpu'});
  assert.ok(first > 0 && state.armor < state.maxArmor);
  while (!state.combatWrecking)
    applyArmorDamage(duel, state, 'rpg-direct', {level: 3, owner: 'cpu'});
  assert.equal(state.combatWreckTimer,
    COMBAT_TUNING.foot.parkedWreckSeconds);
  ticks(duel, 359);
  assert.equal(state.combatWrecking, true);
  ticks(duel, 1);
  assert.equal(state.combatWrecking, false);
  assert.equal(state.onFoot, true);
  assert.equal(state.s, parked.s);
  assert.equal(state.lateral, parked.lateral);
  assert.equal(state.speedMph, 0);
  assert.ok(state.armor > 0);
});

test('an opponent can ram the unoccupied player car', () => {
  const duel = race('wasteland', true, true), state = duel.state;
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  const opponent = state.opponents[0];
  const parkedS = state.s, parkedArmor = state.armor;
  Object.assign(opponent, {s: parkedS + 3, prevS: parkedS + 10,
    lateral: state.lateral, prevLateral: state.lateral,
    speedMph: 70, dir: -1, contactCooldown: 0});
  state.prevS = parkedS;
  state.prevLateral = state.lateral;
  assert.equal(duel._vehicleContact(state, opponent, 'rival'), true);
  assert.ok(state.armor < parkedArmor || state.s !== parkedS,
    'the parked car takes an actual ram response');
});

test('ordinary, time trial, objective, and pre-gate races cannot enter the fighter state', () => {
  for (const [mode, flag] of [['duel', true], ['timetrial', true],
    ['wasteland', false]]) {
    const duel = race(mode, flag), state = duel.state;
    duel.setInput({interact: true});
    ticks(duel, 150);
    assert.notEqual(state.onFoot, true, `${mode}/${flag} stayed in the car`);
    assert.equal(state.fighter, undefined);
  }
  const objective = new Duel({seed: 1989});
  objective.startCampaign({mode: 'wasteland', car: 'titan_monster',
    startStage: COURSE.findIndex(stage => stage.id === 'titan-stunt-trial'),
    seed: 1989});
  objective.state.status = 'racing';
  objective.state.countdown = 0;
  objective.setInput({interact: true});
  ticks(objective, 150);
  assert.notEqual(objective.state.onFoot, true);
  assert.equal(objective.state.fighter, undefined);
});
