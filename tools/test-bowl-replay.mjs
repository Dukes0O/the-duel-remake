// BOWL-REPLAY: the replay of a missile hit. A knock-out starts one and the event's clock stands still through it; the
// first hit of an event is shown and a second plain hit is not; the fight after a replay ends as the same seed and
// inputs end without one; a key or click skips it after half a second; the camera follows the missile to half its
// flight and then holds still. No browser and no save.
// test-reads: src/bowl/ src/game.js
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Duel} from '../src/game.js';
import {SHOW_NIGHTS} from '../src/bowl/bowl-show.js';
import {chooseShowWeapon} from '../src/bowl/bowl-weapons.js';
import {MISSILE_RULES} from '../src/bowl/bowl-missile.js';
import {truckPoint} from '../src/bowl/bowl-hook.js';
import {REPLAY_RULES, createReplayStore, queueReplay, replayCameraPose, replayLength, replayMoment} from '../src/bowl/bowl-replay.js';
import {createBowlReplayView} from '../src/bowl/bowl-replay-view.js';
import {replayReadout} from '../src/bowl/bowl-replay-hud.js';

let checks = 0;
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const dt = 1 / 120;

function fight({seed = 1989, level = 'easy'} = {}) {
  const duel = new Duel({seed});
  duel.featureFlags = {enabled: name => name === 'titan-bowl' || name === 'bowl-insane'};
  ok(duel.startBowlNight({night: 5, eventIndex: SHOW_NIGHTS[4].events.indexOf('lastTruckRolling'), cpuDifficulty: level,
    seed, insane: true}) && chooseShowWeapon(duel, 'missile'), 'an insane Night 5 with the missile');
  while (duel.state.status === 'countdown') duel.step(dt);
  const events = [];
  duel.onChange((_, event) => { if (event?.bowlReplay || event?.bowlMissile) events.push(event); });
  return {duel, state: duel.state, course: duel.course, events};
}

// The sight's angles that look from the roof at the nearest rival still rolling.
function aimAt({state, course}) {
  const from = truckPoint(course, state), eye = from.y - 1.15 + MISSILE_RULES.roof;
  const targets = state.opponents.filter(truck => !truck.combatWrecking).map(truck => truckPoint(course, truck))
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
  if (!targets.length) return {sightYaw: 0, sightPitch: 0};
  const to = targets[0], turn = from.heading - Math.atan2(to.x - from.x, to.z - from.z);
  return {sightYaw: Math.atan2(Math.sin(turn), Math.cos(turn)),
    sightPitch: Math.atan2(to.y - eye, Math.hypot(to.x - from.x, to.z - from.z))};
}

// Drive the fight by the night's own clock, so a held night is given the same input again: stand still, sight up,
// follow the nearest rival and click once a second.
function play(run, seconds, {skips = () => 0, each = () => {}} = {}) {
  const night = run.state.bowlNight;
  for (let i = 0; i < seconds / dt && run.state.status === 'racing'; i++) {
    const held = !!night.replay;
    if (!held) run.duel.setInput({throttle: 0, brake: 0, steer: 0, sight: true, ...aimAt(run), shots: Math.floor(night.clock)});
    run.duel.setInput({sight: true, skips: skips(run, i)});
    run.state.armor = run.state.maxArmor;
    run.duel.step(dt);
    each(run, held);
  }
}

// The first hit of an event gets a replay, and the clock and the trucks stand still through it.
{
  const run = fight();
  const night = run.state.bowlNight;
  let held = 0, moved = 0, last = null, longest = null;
  play(run, 60, {each: r => {
    if (!night.replay) { last = null; return; }
    longest ??= night.replay.length;
    const now = JSON.stringify([night.clock, r.state.stageTimeSec, [r.state, ...r.state.opponents].map(t => [t.s, t.lateral, t.armor])]);
    if (last && now !== last) moved++;
    last = now; held++;
  }});
  const starts = run.events.filter(event => event.bowlReplay?.phase === 'start');
  const hits = run.events.filter(event => event.bowlMissile?.phase === 'hit');
  ok(hits.length > 0, 'the fight has a missile hit');
  ok(starts.length >= 1 && starts.length <= 1 + hits.filter(event => event.bowlMissile.knockout).length,
    `one for the first hit and one for each knock-out (${starts.length} for ${hits.length} hits)`);
  equal(moved, 0, 'nothing moves while it plays');
  ok(held * dt > 1 && longest > 1.5, `it holds for a while (${(held * dt).toFixed(1)} s)`);
}

// Which hits are shown.
{
  const night = {event: {}};
  const hit = (knockout, hitAt) => queueReplay(night, {knockout, hitAt, launchAt: hitAt - 1});
  ok(hit(false, 3), 'the first hit');
  night.event.replayDue = null;
  ok(!hit(false, 9) && night.event.replayDue === null, 'not a second plain hit');
  ok(hit(true, 12) && night.event.replayDue.at === 13, 'every knock-out, a second after it');
}

// The picture's own clock: full speed, half speed into the hit, full speed after.
{
  const replay = {launchAt: 10, hitAt: 12};
  equal(replayLength(replay), (2 + REPLAY_RULES.lead - REPLAY_RULES.slow) + REPLAY_RULES.slow * 2 + 1, 'its length');
  equal(replayMoment(replay, 0), 9.75, 'it starts just before the launch');
  const quick = 12 - .6 - 9.75;
  ok(Math.abs(replayMoment(replay, quick + .6) - 11.7) < 1e-9, 'half speed for the last 0.6 seconds');
  ok(Math.abs(replayMoment(replay, quick + 1.2 + .5) - 12.5) < 1e-9, 'full speed after the blast');
  equal(replayMoment(replay, 99), 13, 'and ends a second after it');
  const long = {launchAt: 0, hitAt: 20};
  equal(replayMoment(long, 0), 15, 'never further back than the store keeps');
}

// The fight after a replay ends as it would have without one.
{
  const shape = run => JSON.stringify({clock: run.state.bowlNight.clock.toFixed(6),
    trucks: [run.state, ...run.state.opponents].map(t => [t.s, t.lateral, t.armor, t.speedMph])});
  const until = (run, clock, without) => {
    const night = run.state.bowlNight;
    play(run, 200, {each: r => {
      if (without) night.event.replayDue = null;
      if (night.clock >= clock) r.state.status = 'stopped';
    }});
    run.state.status = 'racing';
  };
  const a = fight(), b = fight();
  const stop = a.state.bowlNight.clock + 20;
  until(a, stop, false);
  until(b, stop, true);
  ok(a.events.some(event => event.bowlReplay), 'one fight had a replay');
  ok(!b.events.some(event => event.bowlReplay), 'the other had none');
  equal(shape(a), shape(b), 'and they end the same');
}

// A key or a click ends it, after half a second.
{
  const run = fight();
  const night = run.state.bowlNight;
  let at = 0, clicks = 0, endedAt = null;
  play(run, 60, {skips: () => clicks, each: () => {
    if (night.replay) { at = night.replay.elapsed; clicks++; }
    else if (at && endedAt === null) { endedAt = at; at = 0; }
  }});
  ok(endedAt !== null && endedAt >= REPLAY_RULES.skipAfter - dt && endedAt < REPLAY_RULES.skipAfter + .05,
    `a click skips it at half a second (${endedAt?.toFixed(2)} s)`);
  ok(run.events.some(event => event.bowlReplay?.phase === 'end' && event.bowlReplay.skipped), 'and says it was skipped');
}

// A knock-out that ends the fight is shown before the result.
{
  const run = fight();
  const night = run.state.bowlNight;
  run.state.opponents.slice(1).forEach((truck, index) => { truck.armor = 0; truck.combatWrecking = true;
    night.event.rivals[index + 1].out = true; });
  run.state.opponents[0].armor = run.state.opponents[0].maxArmor * .1;
  let shown = false;
  play(run, 60, {each: r => { shown ||= !!night.replay && r.state.status === 'racing'; }});
  ok(shown, 'the last knock-out is replayed with the fight still on screen');
  equal(run.state.status, 'bowl_break', 'and then the result');
}

// The camera: behind the missile to half its flight, then still.
{
  const replay = {from: {x: 0, y: 3, z: 0}, to: {x: 0, y: 1, z: 60}, launchAt: 0, hitAt: 1.5};
  const cam = {}, seen = [];
  for (let z = 0; z <= 60; z += 1) seen.push(replayCameraPose(cam, replay, {x: 0, y: 3, z}));
  const chased = seen.filter(pose => pose.chasing), still = seen.filter(pose => !pose.chasing);
  ok(chased.length === 30 && chased.at(-1).position.z > 20, 'it follows for the first half');
  ok(Math.abs(chased[5].position.z - 1) < .1, 'four metres behind');
  ok(still.every(pose => pose.position === still[0].position), 'then does not move');
  ok(still.at(-1).target.z > still[0].target.z, 'and turns to watch');
  equal(replayCameraPose(cam, replay, null).position, still[0].position, 'still after the blast');
  const short = replayCameraPose({}, {...replay, hitAt: .5}, {x: 0, y: 3, z: 5});
  ok(!short.chasing && Math.abs(short.position.x) > 10, 'a short flight is watched from the side');
  // As a replay really opens: a few frames with the missile not yet out, then the chase.
  const waiting = {}, before = [null, null, null].map(() => replayCameraPose(waiting, replay, null));
  ok(before.every(pose => !pose.chasing && pose.target === replay.from), 'it waits behind the tube');
  const out = [1, 5, 10, 20].map(z => replayCameraPose(waiting, replay, {x: 0, y: 3, z}));
  ok(out.every(pose => pose.chasing) && out.at(-1).position.z > 14, 'and then follows the missile');
}

// A replay in a real fight follows its missile.
{
  const run = fight(), view = createBowlReplayView();
  const night = run.state.bowlNight;
  const mesh = () => ({position: {toArray: () => [0, 0, 0], fromArray() {}}, quaternion: {toArray: () => [0, 0, 0, 1], fromArray() {}}});
  const trucks = [run.state, ...run.state.opponents].map(mesh);
  let chased = 0, replayed = false, flight = 0;
  play(run, 60, {each: r => {
    const drawn = view.update(r.state, trucks);
    if (drawn?.pose.chasing) chased++;
    replayed ||= !!night.replay;
    if (night.replay) flight = night.replay.hitAt - night.replay.launchAt;
    if (replayed && !night.replay) r.state.status = 'stopped';
  }});
  ok(replayed && (flight < REPLAY_RULES.shortFlight ? chased === 0 : chased > 20),
    `a ${flight.toFixed(2)} s shot, chased for ${chased} frames`);
  equal(run.state.bowlMissile.burst, null, 'and the blast it showed does not go off again');
}

// A restart in the middle of a replay leaves it behind.
{
  const run = fight();
  const night = run.state.bowlNight;
  play(run, 60, {each: r => { if (night.replay) r.state.status = 'stopped'; }});
  ok(night.replay, 'a replay is running');
  run.state.status = 'racing';
  ok(run.duel.retryBowlEvent() !== false, 'restart');
  equal(night.replay, null, 'no replay in the new event');
}

// The store keeps the last six seconds and reads between its frames.
{
  const store = createReplayStore();
  for (let i = 0; i <= 1000; i++) store.push({t: i * .01, trucks: [{p: [i, 0, 0], q: [0, 0, 0, 1]}], missile: null});
  ok(store.frames[0].t > 3.9 && store.frames.at(-1).t === 10, 'six seconds kept');
  ok(Math.abs(store.sample(9.005).trucks[0].p[0] - 900.5) < 1e-6, 'read between frames');
}

// The view records, then puts the trucks back.
{
  const view = createBowlReplayView();
  const mesh = {position: new THREE.Vector3(), quaternion: new THREE.Quaternion()};
  const state = {status: 'racing', bowlWeapon: {kind: 'missile'}, bowlMissile: {flight: null},
    bowlNight: {clock: 0, event: {}}};
  for (let i = 0; i < 300; i++) { state.bowlNight.clock = i * .01; mesh.position.x = i; equal(view.update(state, [mesh]), null, 'recording'); }
  mesh.position.x = 999;
  state.bowlNight.replay = {elapsed: 0, launchAt: 1.5, hitAt: 2, from: {x: 0, y: 3, z: 0}, to: {x: 0, y: 1, z: 20}};
  const shot = view.update(state, [mesh]);
  ok(shot.pose && Math.abs(mesh.position.x - 125) < 1, 'the truck stands where it stood');
  ok(shot.state.bowlMissile.burst === null, 'no blast yet');
  state.bowlNight.replay.elapsed = 5;
  ok(view.update(state, [mesh]).state.bowlMissile.burst?.hit, 'the blast once it gets there');
}

// What the screen says.
{
  const state = {status: 'racing', bowlNight: {clock: 10, event: {}, replay: {elapsed: .2}}};
  equal(replayReadout(state), {on: true, skippable: false, fade: 0}, 'REPLAY, not yet skippable');
  state.bowlNight.replay = null;
  state.bowlNight.event.replayEndedAt = 10;
  state.bowlNight.clock = 10.2;
  ok(Math.abs(replayReadout(state).fade - .5) < 1e-9, 'half way through the fade');
  state.bowlNight.clock = 11;
  equal(replayReadout(state), null, 'then nothing');
}

console.log(`test-bowl-replay: ${checks} checks passed`);
