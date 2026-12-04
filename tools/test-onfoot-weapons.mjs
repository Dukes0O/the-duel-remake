import assert from 'node:assert/strict';
import test from 'node:test';
import {LegacyRoadsideDuel, PRE_RELEASE_FLAGS} from './legacy-roadside-duel.mjs';
import {damageFighter} from '../src/onfoot.js';
import {footItemRaised, heldFootItem, resetFootWeaponUser, stepFootWeapons, usingHeldFootItem} from '../src/onfoot-weapons.js';
import {footActionPresentation, footAmmoPresentation} from '../src/combat-hud.js';
import {selectFirstPersonPresentation} from '../src/first-person-presentation.js';
import {combatResultSnapshot} from '../src/combat-scoring.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {checkpointRoadView} from '../src/arena/modes/road-riders.js';

const STEP = 1 / 120;
const ticks = (duel, count) => {for (let index = 0; index < count; index++) duel.step(STEP);};

function race({mode = 'wasteland', enabled = true, opponents = 1, belt = false} = {}) {
  const duel = new LegacyRoadsideDuel({seed: 1989, featureFlags: {...PRE_RELEASE_FLAGS, belt}});
  duel.startCampaign({mode, car: 'falcone_f42', startStage: 0, seed: 1989, discoveredGate: enabled,
    opponentCount: opponents});
  const state = duel.state;
  Object.assign(state, {status: 'racing', countdown: 0,
    s: 500, prevS: 500, lateral: 0, prevLateral: 0, speedMph: 0,
    traffic: []});
  if (state.combat) {
    state.combat.aiTimer = Infinity;
    state.combat.pickupTimer = Infinity;
  }
  duel._rival = () => {};
  duel._traffic = () => {};
  return duel;
}

function leaveCar(duel) {
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(duel.state.onFoot, true);
  duel.setInput({interact: false});
  ticks(duel, 1);
}

function aimAt(duel, actor) {
  const fighter = duel.state.fighter;
  const at = duel.course.groundAt(actor.s, actor.lateral);
  fighter.yaw = Math.atan2(at.x - fighter.x, at.z - fighter.z);
  fighter.pitch = Math.atan2(at.y + 1 - fighter.y - 1.62,
    Math.hypot(at.x - fighter.x, at.z - fighter.z));
}

test('gear is flagged and stage scoped; car weapons cannot fire while walking', () => {
  const duel = race(), state = duel.state;
  assert.deepEqual(state.footGear, {name: 'LONGHORN RPG', ammo: 3});
  assert.equal(state.footWeapons.ammo, 3);
  assert.equal(duel.selectFootGear(2), false, 'car controls cannot change foot gear');
  leaveCar(duel);
  assert.equal(duel.fireWeapon('crossbow'), false);
  assert.equal(duel.selectFootGear(3), false, 'signature slot is reserved');
  assert.equal(duel.selectFootGear(2), true);
  assert.deepEqual(state.footGear, {name: 'WRENCH', ammo: null});
  assert.equal(duel.selectFootGear(1), true);
  const ordinary = race({mode: 'duel'});
  assert.equal(ordinary.state.footWeapons, undefined);
  const flagOff = race({enabled: false});
  assert.equal(flagOff.state.footGear, undefined);
});

test('RPG locks after 0.8 s, fires three 55 m/s rockets with a 2.2 s reload', () => {
  const duel = race(), state = duel.state;
  const target = state.rival;
  target.s = state.s + 65;
  target.lateral = 3;
  leaveCar(duel);
  aimAt(duel, target);
  duel.setFighterInput({aim: true});
  ticks(duel, 95);
  assert.ok(state.footWeapons.lockSeconds < .8);
  ticks(duel, 1);
  assert.equal(state.footWeapons.lockTargetIndex, 0);
  assert.ok(state.footWeapons.lockSeconds >= .8 - 1e-8);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2);
  assert.equal(state.footGear.ammo, 2);
  const rocket = state.combat.projectiles.find(item => item.kind === 'rpg');
  assert.ok(rocket);
  assert.equal(rocket.targetIndex, 0);
  assert.ok(Math.abs(Math.hypot(rocket.vx, rocket.vy, rocket.vz) - 55) < .01);
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2, 'holding fire does not spend another rocket');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2, 'reload gates a second trigger pull');
  duel.setFighterInput({fire: false, aim: false});
  ticks(duel, 264);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 1);
  duel.setFighterInput({fire: false});
  ticks(duel, 264);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 0);
  assert.equal(COMBAT_TUNING.foot.rpgReloadSeconds, 2.2);
  duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', seed: 1989, discoveredGate: true});
  assert.equal(duel.state.footWeapons.ammo, 3, 'a fresh stage stocks three rockets');
});

test('swept RPG direct and splash damage armor once and records owned direct XP', () => {
  const duel = race({opponents: 2}), state = duel.state;
  const impactKinds = [];
  duel.onChange((_, event) => {
    if (event.audioWeapon === 'rpg') impactKinds.push(event.audioImpact);
  });
  const [target, neighbor] = state.opponents;
  target.s = state.s + 55;
  target.lateral = 3;
  neighbor.s = target.s + 2;
  neighbor.lateral = target.lateral + 4;
  leaveCar(duel);
  aimAt(duel, target);
  const first = target.armor, nearby = neighbor.armor;
  duel.setFighterInput({aim: true});
  ticks(duel, 96);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  duel.setFighterInput({fire: false});
  for (let index = 0; index < 240 && target.armor === first; index++) ticks(duel, 1);
  assert.equal(first - target.armor, 35);
  assert.equal(nearby - neighbor.armor, 20);
  const events = combatResultSnapshot(duel).notorietyEvents;
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'rpgDirectHit');
  assert.deepEqual(impactKinds, ['direct'], 'the impact event selects the direct-hit sound');
  assert.equal(state.combat.scoring.hitsLanded, 2);
});

test('wrench repairs 40 over four race seconds and a hit interrupts until release', () => {
  const duel = race({opponents: 0}), state = duel.state;
  let interruptions = 0;
  duel.onChange((_, event) => {if (event.footRepairInterrupted) interruptions++;});
  state.armor = 30;
  leaveCar(duel);
  assert.equal(duel.selectFootGear(2), true);
  const raceTime = state.stageTimeSec;
  duel.setFighterInput({fire: true});
  ticks(duel, 240);
  assert.ok(Math.abs(state.armor - 50) < 1e-6);
  assert.ok(state.stageTimeSec >= raceTime + 2 - 1e-8);
  damageFighter(state.fighter, 5);
  ticks(duel, 120);
  assert.equal(interruptions, 1, 'a disrupted repair sounds once');
  assert.ok(Math.abs(state.armor - 50) < 1e-6,
    'damage interrupts repair rather than finishing it');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 480);
  assert.ok(Math.abs(state.armor - 90) < 1e-6);
  assert.equal(state.footWeapons.repairBlockedUntilRelease, true);
  ticks(duel, 120);
  assert.ok(Math.abs(state.armor - 90) < 1e-6,
    'holding the wrench does not start a second repair');
});

test('RPG ammo remains spent after re-entry in the same stage', () => {
  const duel = race({opponents: 0}), state = duel.state;
  leaveCar(duel);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(state.footWeapons.ammo, 2);
  duel.setFighterInput({fire: false});
  duel.setInput({interact: true});
  ticks(duel, 72);
  assert.equal(state.onFoot, false);
  assert.equal(state.footWeapons.ammo, 2);
  duel.setInput({interact: false});
  ticks(duel, 1);
  duel.setInput({interact: true});
  ticks(duel, 48);
  assert.equal(state.onFoot, true);
  assert.equal(state.footGear.ammo, 2);
  resetFootWeaponUser(duel);
  assert.equal(state.footWeapons.ammo, 2);
});

test('belt draws, stows and cycles one held item; a held trigger cannot fire on draw', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  assert.equal(duel.footBeltAction('draw'), false, 'the belt cannot be used in the car');
  leaveCar(duel);
  const {footWeapons: weapons} = state;
  const presentation = () => selectFirstPersonPresentation({fighter: state.fighter, weapons,
    input: state.fighterInput, heldItem: heldFootItem(state)});
  assert.equal(heldFootItem(state), null);
  assert.equal(presentation().weapon, null);
  assert.deepEqual(footAmmoPresentation(state), {name: 'EMPTY HANDS', ammo: ''});
  duel.setFighterInput({fire: true, aim: true});
  ticks(duel, 1);
  assert.equal(weapons.ammo, 2);
  assert.equal(duel.footBeltAction('draw'), true);
  ticks(duel, 32);
  assert.equal(weapons.ammo, 2, 'the trigger was already down when the item was drawn');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(weapons.ammo, 1);
  assert.deepEqual(footAmmoPresentation(state), {name: 'LONGHORN RPG', ammo: 'ROCKETS 1',
    restock: 'Get back in your car for more rockets.'});
  assert.match(footActionPresentation(state).text, /^RELOADING /, 'the low-ammo sentence leaves the reload cue visible');
  assert.equal(presentation().weapon, 'rpg');
  duel.setFighterInput({fire: false});
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'wrench');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(presentation().weapon, 'hammer');
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'rpg', 'next wraps to the first item');
  assert.equal(duel.footBeltAction('previous'), true);
  assert.equal(heldFootItem(state).id, 'hammer', 'previous wraps to the last item');
  assert.equal(duel.selectFootGear(2), true);
  assert.equal(duel.footBeltAction('draw'), true);
  assert.equal(heldFootItem(state), null);
  assert.equal(duel.footBeltAction('draw'), true);
  assert.equal(heldFootItem(state).id, 'wrench', 'redraw remembers the chosen item');
});

test('the belt uses the game clock and discards presses before the item is raised', () => {
  for (const held of [false, true]) {
    const duel = race({belt: true, opponents: 0}), {state} = duel;
    const {footWeapons: weapons} = state;
    leaveCar(duel);
    duel.selectFootGear(2);
    const drawnAt = state.stageTimeSec;
    ticks(duel, 31);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), false);
    assert.equal(footItemRaised(weapons, drawnAt + .26), true);
    state.paused = true;
    ticks(duel, 120);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), false, 'paused time does not finish drawing');
    state.paused = false;
    ticks(duel, 1);
    assert.equal(footItemRaised(weapons, state.stageTimeSec), true);
    duel.selectFootGear(1);
    const switchedAt = state.stageTimeSec;
    assert.equal(footItemRaised(weapons, switchedAt + .48 - .0001), false);
    assert.equal(footItemRaised(weapons, switchedAt + .48), true);
    ticks(duel, held ? 57 : 20);
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, 2, 'a press before the deadline is inert even if its frame crosses the deadline');
    if (!held) duel.setFighterInput({fire: false});
    ticks(duel, 60);
    assert.equal(weapons.ammo, 2, 'an early press is not queued');
    duel.setFighterInput({fire: false});
    ticks(duel, 1);
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, 1, 'the first new press fires');
  }
});

test('the mending wrench on the road waits for the raise and for a new press, and works at once without the belt', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  const mending = () => checkpointRoadView(duel, {actors: []}).wrench;
  duel.setFighterInput({fire: true});
  duel.selectFootGear(2);
  ticks(duel, 4);
  assert.equal(heldFootItem(state).id, 'wrench');
  assert.equal(mending(), false, 'a wrench still on its way up mends nothing');
  ticks(duel, 40);
  assert.equal(footItemRaised(state.footWeapons, state.stageTimeSec), true);
  assert.equal(mending(), false, 'a press held through the draw is not a press on the raised wrench');
  duel.setFighterInput({fire: false});
  ticks(duel, 1);
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(mending(), true, 'the first new press mends');
  const plain = race({opponents: 0});
  leaveCar(plain);
  plain.selectFootGear(2);
  plain.setFighterInput({fire: true});
  ticks(plain, 1);
  assert.equal(checkpointRoadView(plain, {actors: []}).wrench, true, 'without the belt the first press mends');
});

test('with the belt, only a successful shot spends a rocket and the car restocks both', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  const {footWeapons: weapons} = state;
  leaveCar(duel);
  duel.selectFootGear(1);
  assert.deepEqual(footAmmoPresentation(state), {name: 'LONGHORN RPG', ammo: 'ROCKETS 2'});
  assert.equal(weapons.belt.shot, undefined, 'drawing the launcher makes no shot');
  ticks(duel, 32);
  for (const remaining of [1, 0]) {
    duel.setFighterInput({fire: true});
    ticks(duel, 1);
    assert.equal(weapons.ammo, remaining);
    assert.deepEqual(weapons.belt.shot, {serial: 2 - remaining, weapon: 'rpg'});
    assert.equal(footAmmoPresentation(state).restock, 'Get back in your car for more rockets.');
    duel.setFighterInput({fire: false});
    ticks(duel, 270);
  }
  const shot = weapons.belt.shot;
  duel.setFighterInput({fire: true});
  ticks(duel, 1);
  assert.equal(weapons.belt.shot, shot, 'pulling an empty trigger cannot raise another alarm');
  duel.setFighterInput({fire: false});
  duel.setInput({interact: true});
  ticks(duel, 72);
  assert.equal(state.onFoot, false);
  assert.equal(weapons.ammo, 2);
  duel.setInput({interact: false});
  ticks(duel, 1);
  leaveCar(duel);
  assert.equal(heldFootItem(state), null, 'ordinary exits start empty-handed again');
  duel.selectFootGear(1);
  assert.equal(footAmmoPresentation(state).restock, undefined);
});

test('Home Ground B draws the hammer without firing; the watchtower admits only the launcher', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  const home = {on: true};
  state.arena = {worldJob: {job: {steps: [], stepIndex: 0}, open: {parts: {home}}}};
  duel.setFighterInput({homeBuild: true});
  stepFootWeapons(duel, STEP);
  assert.equal(heldFootItem(state).id, 'hammer');
  assert.equal(state.footWeapons.ammo, 2);
  assert.equal(state.fighterInput.fire, undefined, 'B never injects a fire press');
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), false, 'the hammer cannot build during the draw');
  state.stageTimeSec += .3;
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), false, 'a held early press cannot start building later');
  duel.setFighterInput({fire: false});
  stepFootWeapons(duel, STEP);
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(usingHeldFootItem(state, 'build'), true);
  home.tower = {progress: .5};
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(heldFootItem(state).id, 'rpg');
  assert.equal(duel.selectFootGear(2), false);
  assert.equal(duel.footBeltAction('next'), true);
  assert.equal(heldFootItem(state).id, 'rpg');
  assert.equal(state.footWeapons.ammo, 2, 'the climb cannot launch a rocket');
  home.tower.progress = 1;
  state.stageTimeSec += .5;
  duel.setFighterInput({fire: false, homeBuild: false});
  stepFootWeapons(duel, STEP);
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(state.footWeapons.ammo, 1);
  assert.equal(footAmmoPresentation(state).restock, 'Climb down and get more rockets from your car.');
});

test('the watchtower remembers trigger releases and damage taken during the climb', () => {
  const duel = race({belt: true, opponents: 0}), {state} = duel;
  leaveCar(duel);
  duel.selectFootGear(1);
  ticks(duel, 32);
  const {footWeapons: weapons} = state;
  const home = {on: true};
  state.arena = {worldJob: {job: {steps: [], stepIndex: 0}, open: {parts: {home}}}};

  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'start the climb after using the launcher');
  home.tower = {progress: .5};
  duel.setFighterInput({fire: false});
  stepFootWeapons(duel, STEP);

  home.tower.progress = 1;
  state.stageTimeSec += 10;
  // A second rocket is put in the launcher by hand, so the held press below has one to fire if the guard fails.
  weapons.ammo = 2;
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'the first press after reaching the top fires');
  state.stageTimeSec += 10;
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.ammo, 1, 'holding that press does not fire again, with a rocket left and the reload over');
  assert.equal(weapons.serial, 2, 'holding that press does not fire again');

  home.tower.progress = .5;
  duel.setFighterInput({fire: false});
  damageFighter(state.fighter, 10);
  state.armor = 50;
  stepFootWeapons(duel, STEP);
  home.tower = null;
  duel.selectFootGear(2);
  state.stageTimeSec += .5;
  duel.setFighterInput({fire: true});
  stepFootWeapons(duel, STEP);
  assert.ok(weapons.repairing && state.armor > 50, 'damage on the ladder does not interrupt a later repair');
  damageFighter(state.fighter, 10);
  stepFootWeapons(duel, STEP);
  assert.equal(weapons.repairing, false, 'a new hit still interrupts the repair');
});
