import assert from 'node:assert/strict';
import test from 'node:test';
import {App} from '../src/app.js';
import {Duel} from '../src/game.js';
import {FightStop, fightImpact} from '../src/fight-stop.js';
import {createFootFight, stepFootFight} from '../src/world/jobs/foot-fight-rule.js';
import {stepRaiderFlights} from '../src/raider-flight.js';

test('the foot rule distinguishes a landed blow, a finishing blow and the enemy striking back', () => {
  const foe = {id: 'test', kind: 'ash-thrower', position: {x: 0, y: 0, z: 1}};
  const view = {brandSwing: true, onFoot: true, ashMen: [foe], brandSeconds: 4,
    fighter: {health: 100, yaw: 0, position: {x: 0, y: 0, z: 0}}};
  const first = stepFootFight(createFootFight([foe]), view, {}, .01);
  assert.equal(fightImpact(first.events[0])?.frames, 3);
  const struck = stepFootFight(first.state, {...view, brandSwing: false}, {}, .55);
  assert.equal(fightImpact(struck.events.find(e => e.type === 'footPlayerHit'))?.frames, 2);
  const last = stepFootFight(first.state, view, {}, 1);
  assert.equal(fightImpact(last.events[0])?.frames, 8);
});

test('the longest hold wins, stops clocks, fighters and the car, then sounds once and keeps held keys', () => {
  const app = new App(), stop = app.fightStop, state = app.duel.state;
  app.keys.KeyW = true;
  Object.assign(state, {stageTimeSec: 20, s: 50});
  const man = {x: 1}, dawn = {elapsed: 13};
  let cues = 0;
  app.audio.fightBoof = () => cues++;
  app.duel.step = dt => { state.stageTimeSec += dt; dawn.elapsed += dt; man.x++; state.s++; };
  app._applyInput = () => assert.equal(app.keys.KeyW, true);
  stop.request(state, {frames: 3});
  stop.request(state, {frames: 30});
  stop.request(state, {frames: 2});
  for (let frame = 0; frame < 10; frame++) app._simulate(1 / 60);
  assert.deepEqual([state.stageTimeSec, dawn.elapsed, man.x, state.s, cues], [20, 13, 1, 50, 1]);
  app._simulate(1 / 120);
  assert.equal(state.s, 51);
  assert.equal(app.keys.KeyW, true);
});

test('reduced motion and closely spaced hits keep their holds without drawing another flash', () => {
  const stop = new FightStop(), state = {};
  const impact = fightImpact({type: 'footEnemyDown'});
  stop.request(state, impact);
  assert.equal(stop.picture(state, true), null);
  assert.equal(stop.picture(state, false)?.kind, 'down');
  stop.consume(state, 8 / 60, () => {});
  stop.request(state, impact);
  assert.equal(stop.picture(state, false), null);
  assert.equal(stop.active(state), true);
});

test('the native car sweep throws an enemy along its line with bounded speed, height and distance', () => {
  for (const kmh of [30, 60, 120]) {
    const duel = new Duel({seed: 29, featureFlags: {'fight-hit-feel': true}});
    duel.startCampaign({mode: 'wasteland', startStage: 0, discoveredGate: true});
    const state = duel.state, foe = state.raids.zones[0].raiders[0];
    foe.brandAsh = true;
    Object.assign(state, {status: 'racing', countdown: 0, s: foe.s - 3, prevS: foe.s - 3,
      lateral: foe.lateral, prevLateral: foe.lateral, speedMph: kmh / 1.609344});
    const events = []; duel.onChange((_, event) => events.push(event));
    for (let i = 0; i < 120 && !foe.knockedDown; i++) duel.step(1/120);
    const flight = foe.launch;
    assert(flight?.bounded);
    assert.equal(events.find(e => e.fightImpact)?.fightImpact.frames, 4);
    let last = {...flight.figure}, high = 0;
    for (let frame = 0; frame < 240 && !flight.landed; frame++) {
      stepRaiderFlights(duel, 1/120);
      const at = flight.figure;
      assert(Math.hypot(at.x - last.x, at.z - last.z) <= 14/120 + 1e-7);
      high = Math.max(high, at.airHeight); last = {...at};
    }
    assert(high > 0 && high <= 2.5 && flight.landed);
    assert(Math.hypot(last.x - foe.x, last.z - foe.z) <= 18);
    assert(Math.abs(Math.atan2(flight.dx, flight.dz) - flight.yaw) < 1e-7);
    assert.equal(state.combat.bursts.at(-1).kind, 'fight-ash');
  }
});
