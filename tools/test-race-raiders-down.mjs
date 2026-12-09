import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {stepRaiders, damageRaider, raiderShotScheduled} from '../src/raiders.js';
import {stepProjectiles} from '../src/combat-projectiles.js';
import {damageGearFighter, splashCarFighter} from '../src/crew-gear/contacts.js';
import {selectFighterPresentation} from '../src/fighter-presentation.js';
import {SOUND_BANK} from '../src/sound-bank.js';

// Duel has no profile storage. These races never construct App or touch saves.
function race(featureFlags) {
  const duel = new Duel({seed: 1989, featureFlags});
  duel.startCampaign({mode: 'wasteland', startStage: 0, opponentCount: 1, discoveredGate: true});
  const state = duel.state;
  Object.assign(state, {status: 'racing', countdown: 0, traffic: [], opponents: []});
  state.combat.aiTimer = state.combat.pickupTimer = Infinity;
  return duel;
}

function driveInto(duel, raider, kmh, dt = 1 / 120) {
  const state = duel.state;
  Object.assign(state, {s: raider.s - 3, prevS: raider.s - 3,
    lateral: raider.lateral, prevLateral: raider.lateral, speedMph: kmh / 1.609344});
  for (let tick = 0; tick < Math.ceil(2.5 / dt) && !raider.knockedDown; tick++) duel.step(dt);
  assert.equal(raider.knockedDown, true, `${kmh} km/h drive reaches the camp fighter`);
  state.speedMph = 0;
  state.s = state.prevS = 0;
}

function rocket(duel, raider) {
  duel.state.combat.projectiles.push({kind: 'rpg', owner: 'player', id: 'race-down-rpg',
    x: raider.x - 12, y: raider.y + 1, z: raider.z, launchX: raider.x - 12,
    launchZ: raider.z, vx: 55, vy: 0, vz: 0, age: .4, targetIndex: null});
  stepProjectiles(duel, .3);
}

test('60 km/h native drive flings a camper, leaves him down next lap, and scores once', () => {
  const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
  const origin = {x: raider.x, z: raider.z}, events = [];
  duel.onChange((_, event) => events.push(event));
  const armor = state.armor;
  driveInto(duel, raider, 60);
  assert.equal(raider.outForRace, true);
  stepRaiders(duel, 3.1);
  const figure = raider.launch.figure;
  assert.ok(Math.hypot(figure.x - origin.x, figure.z - origin.z) >= 40);
  assert.equal(figure.y, figure.groundY);
  const fallen = {x: figure.x, y: figure.y, z: figure.z};
  state.currentLap++;
  state.s += duel.course.length;
  state.prevS = state.s;
  state.stageTimeSec += 180;
  stepRaiders(duel, 180);
  assert.equal(raider.knockedDown, true);
  assert.equal(raider.health, 0);
  assert.deepEqual({x: figure.x, y: figure.y, z: figure.z}, fallen);
  assert.equal(selectFighterPresentation(raider, {time: state.stageTimeSec}).clip, 'knockdown');
  assert.equal(damageRaider(duel, raider, 100), false);
  assert.equal(state.combat.scoring.knockdowns, 1);
  assert.equal(state.combat.notorietyEvents?.length || 0, 0, 'car contact is not foot XP');
  assert.equal(state.armor, armor, 'a camper adds no car wear');
  assert.equal(events.filter(event => event.raiderKnockdown).length, 1);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'raider.launch').length, 1);
  assert.equal(events.filter(event => event.arenaTell?.cue === 'raider.down').length, 1);
  assert.equal(SOUND_BANK['raider.down'].aliasOf, 'night.ash-man.down');
  assert.equal(SOUND_BANK['raider.down'].flag, undefined, 'raiders are released, so the cue waits on no switch');
  assert.ok(state.combat.bursts.some(burst => burst.kind === 'raider-dust'));
});

test('a slow car hit in Preview still gives impact feedback and recovers', () => {
  const duel = race({'raider-flight-seen': true}), raider = duel.state.raids.zones[0].raiders[0];
  const thumps = [];
  duel.onChange((_, event) => { if (event.arenaTell?.cue === 'raider.thump') thumps.push(event); });
  driveInto(duel, raider, 15);
  assert.equal(thumps.length, 1);
  assert.ok(duel.state.combat.bursts.some(b => b.kind === 'raider-dust'));
  stepRaiders(duel, 3);
  assert.equal(raider.knockedDown, false);
});

test('15 km/h native drive is temporary and does not consume later foot XP', () => {
  const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
  driveInto(duel, raider, 15);
  assert.equal(raider.outForRace, false);
  stepRaiders(duel, 3);
  assert.equal(raider.knockedDown, false);
  assert.equal(raider.health, raider.maxHealth);
  rocket(duel, raider);
  assert.equal(raider.outForRace, true);
  assert.equal(state.combat.scoring.knockdowns, 1);
  assert.equal(state.combat.notorietyEvents.filter(event => event.type === 'raiderKnockdown').length, 1);
});

test('RPG, bomb and hand flame defeats leave campers out and a cleared camp quiet with salvage intact', () => {
  const duel = race(), state = duel.state, zone = state.raids.zones[0];
  const events = [];
  duel.onChange((_, event) => events.push(event));
  rocket(duel, zone.raiders[0]);
  const bombTarget = zone.raiders[1];
  splashCarFighter(duel, bombTarget, {kind: 'bomb', enemy: false,
    x: bombTarget.x, y: bombTarget.y + .9, z: bombTarget.z, vx: 0, vz: 1}, 6, true);
  const flameTarget = zone.raiders[2];
  damageGearFighter(duel, {fighter: flameTarget, raider: true}, 30, state);
  damageGearFighter(duel, {fighter: flameTarget, raider: true}, 30, state);
  damageGearFighter(duel, {fighter: flameTarget, raider: true}, 30, state);
  assert.ok(zone.raiders.every(raider => raider.outForRace && raider.knockedDown));
  const shots = state.raids.shots;
  state.s = state.prevS = zone.s; state.speedMph = 60;
  state.currentLap++; state.stageTimeSec += 180;
  stepRaiders(duel, 180);
  assert.equal(state.raids.shots, shots);
  assert.equal(raiderShotScheduled(duel, state, 180), false);
  state.s = state.prevS = zone.s - 140;
  stepRaiders(duel, 1 / 120);
  assert.equal(events.filter(event => event.raiderWarning).length, 0, 'a cleared camp makes no new warning');
  state.onFoot = true;
  state.fighter = {...zone.salvage, crewId: 'rook', knockedDown: false};
  stepRaiders(duel, 1 / 120);
  assert.equal(zone.salvage.collected, true);
});

test('bomb splash flings away from the blast even when the bomb is stationary or moving sideways', () => {
  for (const velocity of [0, -80]) {
    const duel = race(), raider = duel.state.raids.zones[0].raiders[0];
    const origin = {x: raider.x, z: raider.z};
    splashCarFighter(duel, raider, {kind: 'bomb', enemy: false,
      x: raider.x - 1, y: raider.y + .9, z: raider.z, vx: 0, vz: velocity}, 6, true);
    stepRaiders(duel, 1);
    assert.ok(raider.launch.figure.x > origin.x + 3);
    assert.equal(raider.launch.figure.z, origin.z);
  }
});

test('sweeps respect 25 km/h boundary, reverse motion, stationary cars and overflight', () => {
  for (const [kmh, height, down, out] of [[24.9, 0, true, false], [25, 0, true, true],
    [-25, 0, true, true], [0, 0, false, false], [60, 5, false, false]]) {
    const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
    Object.assign(state, {s: raider.s, prevS: raider.s - Math.sign(kmh) * 8,
      lateral: raider.lateral, prevLateral: raider.lateral,
      speedMph: kmh / 1.609344, airHeight: height, prevAirHeight: height});
    stepRaiders(duel, 1 / 120);
    assert.equal(raider.knockedDown, down, `${kmh} km/h at ${height} m`);
    assert.equal(!!raider.outForRace, out);
  }
});

test('arena raids, including Ambush Alley, Home Ground and world jobs, do not gain race fall state', () => {
  for (const mode of ['ambush-alley', 'world-job', 'open-roam']) {
    const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
    state.arena = {mode};
    Object.assign(state, {s: raider.s, prevS: raider.s - 8, lateral: raider.lateral,
      prevLateral: raider.lateral, speedMph: 60});
    stepRaiders(duel, 1 / 120);
    assert.equal(raider.knockedDown, false);
    damageRaider(duel, raider, raider.health);
    assert.equal(raider.outForRace, undefined);
    assert.equal(raider.campFall, undefined);
  }
});

test('the same seed and car inputs produce identical falls', () => {
  const snapshot = () => {
    const duel = race(), raider = duel.state.raids.zones[0].raiders[0];
    driveInto(duel, raider, 60);
    for (let i = 0; i < 240; i++) stepRaiders(duel, 1 / 120);
    return JSON.stringify(duel.state.raids);
  };
  assert.equal(snapshot(), snapshot());
});

test('30, 60 and 144 Hz native driving agree on defeat, score and permanent rest', () => {
  for (const hz of [30, 60, 144]) {
    const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
    driveInto(duel, raider, 60, 1 / hz);
    for (let i = 0; i < hz * 4; i++) stepRaiders(duel, 1 / hz);
    assert.equal(raider.outForRace, true, `${hz} Hz`);
    assert.equal(raider.knockedDown, true);
    assert.equal(state.combat.scoring.knockdowns, 1);
    assert.equal(raider.campFall, undefined);
    const pose = [raider.x, raider.y, raider.z];
    stepRaiders(duel, 180);
    assert.deepEqual([raider.x, raider.y, raider.z], pose);
  }
});
