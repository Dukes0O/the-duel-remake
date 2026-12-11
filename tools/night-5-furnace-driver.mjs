// NIGHT-5-DOT-AND-BRIDGE-END item 3: a sim driver that plays Night 5's furnace fight (the `last-road` step, from its real start, in a real Duel)
// as a careful player would, through the car's own inputs and nothing else:
//   - follow Big Bess until the furnace is out, then match the furnace's pace and hold a car-width off the side of the next door
//     (left, then right, then the rear), a metre behind its front, while the door stokes;
//   - when the door glows, drive into it (the ram is the game's own: the car's centre within reach of an open door's edge). The furnace and Big Bess
//     are solid boxes of their drawn size (SOLID-BY-DEFAULT), so the car's side lies flush along the furnace's side, or its nose meets the back face;
//     it never stops dead in front of the furnace's nose, and does not keep driving at a rider it has already driven off;
//   - while a rider is near Bess and no door is about to glow, drive at the rider instead (they burn her fast);
//   - after a rest, drive back to the furnace.
// It is a measuring tool: `play()` returns when and where each door broke, how often Bess rested, and whether the furnace was stopped.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import '../src/story/ember-lines.js';
import {fieldBattleJob} from '../src/world/jobs/gas-run.js';
import {night5RoadBattle} from '../src/world/jobs/night-5-last.js';
import {nightLedger} from './nights-things-stand.mjs';
import {OLD_SMOKE, furnaceDoorSpot} from '../src/world/jobs/old-smoke.js';

const FLAGS = {'hidden-road': true, arsenal: true, 'arsenal-wave3': true, 'warlord-cards': true, 'crew-gear': true};
const MPH = 1.609344;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const worldOf = duel => duel.state.arena.worldJob;
const bessOf = duel => worldOf(duel).actors.find(actor => actor.id === 'big-bess');
const furnaceOf = duel => worldOf(duel).actors.find(actor => actor.furnace);

export function play(difficulty, {ambushes = false, riders = true, seconds = 420, log = false, aid = {}, tune = {}} = {}) {
  const road = night5RoadBattle({ledger: nightLedger([]), lastNight: {aid, first: 'road'}});
  const job = fieldBattleJob({runs: 0, difficulty});
  const step = {...road, then: 'done', ...(ambushes ? {} : {ambushes: []}), ...(riders ? {} : {roadRiders: []})};
  const duel = new Duel({seed: 1, featureFlags: FLAGS});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 1, cpuDifficulty: difficulty,
    opponents: [], weaponLoadout: ['bomb', 'crossbow', 'star'], arsenalRank: 9, job: {...job, seed: 1, steps: [step]}}), true);
  const s = duel.state;
  const out = {difficulty, hits: [], restarts: 0, comesOutAt: null, won: false, ended: null, minBess: 100, carArmour: null, notes: []};
  let prev = null, lastRested = false, t = 0, lastHits = 0, sinceOut = 0;
  const carPos = () => { const p = duel.course.worldAt(s.s, s.lateral); return {x: p.x, z: p.z, heading: duel.course.at(s.s).heading + s.headingError}; };
  const idle = {throttle: 0, brake: 1, steer: 0, boost: false, interact: false};
  const dt = 1 / 60;
  for (let tick = 0; tick < seconds / dt; tick++) {
    const car = carPos(), bess = bessOf(duel), fa = furnaceOf(duel);
    let input = {...idle, brake: 0};
    const posOf = a => a.position ?? {x: a.x, z: a.z};
    const live = worldOf(duel).actors.filter(a => (a.ambushKey || /rider/.test(a.id)) && a.health > 0 && Number.isFinite(posOf(a).x) &&
      // A rider the car has already hit is driven off and stops being a threat; its body is solid now, so the car must not keep driving into it.
      !(a.ramRetreat || a.ramContact));
    const threat = bess ? live.filter(a => Math.hypot(posOf(a).x - bess.position.x, posOf(a).z - bess.position.z) < (tune.threatRange ?? 90))
      .sort((a, b) => Math.hypot(posOf(a).x - car.x, posOf(a).z - car.z) - Math.hypot(posOf(b).x - car.x, posOf(b).z - car.z))[0] : null;
    if (s.status !== 'racing') { duel.setInput({...idle, brake: 0}); duel.step(dt); continue; }
    t = s.stageTimeSec;
    const speed = Math.abs(s.speedMph) * 0.44704;
    if (bess) out.minBess = Math.min(out.minBess, bess.health);
    const rested = worldOf(duel).job.stepState.rested === true;
    if (rested && !lastRested) out.restarts++;
    lastRested = rested;
    const fAny = fa?.furnace;
    const doorWindow = fAny && (fAny.phase === 'glow' || (fAny.phase === 'stoke' && fAny.phaseSec > (fAny.battle.stokeSec - 3.5)));
    if (threat && !doorWindow && !(fAny && fAny.dead)) {
      const bearing = Math.atan2(posOf(threat).x - car.x, posOf(threat).z - car.z), turn = wrap(bearing - car.heading);
      const want = 22;
      input = {throttle: speed < want ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, -turn * 2.2)), boost: false, interact: false};
      out.hunted = (out.hunted ?? 0) + dt;
      if (fAny) { if (fAny.hits > lastHits) { out.hits.push({n: fAny.hits, at: +(t - (out.comesOutAt ?? 0)).toFixed(1), bess: Math.round(bess.health), restarts: out.restarts}); lastHits = fAny.hits; } if (out.comesOutAt === null) out.comesOutAt = t; }
    } else if (fa) {
      const f = fa.furnace;
      if (out.comesOutAt === null) { out.comesOutAt = t; sinceOut = 0; }
      if (f.hits > lastHits) { out.hits.push({n: f.hits, door: f.legs[f.hits - 1]?.door, at: +(t - out.comesOutAt).toFixed(1), bess: Math.round(bess.health), restarts: out.restarts}); lastHits = f.hits; }
      if (f.dead) { out.won = true; out.ended = t - out.comesOutAt; out.carArmour = s.armor; break; }
      // Furnace velocity from two ticks.
      const vel = prev ? Math.hypot(f.x - prev.x, f.z - prev.z) / dt : 0;
      prev = {x: f.x, z: f.z};
      const door = f.legs[Math.min(f.hits, f.legs.length - 1)].door;
      const fwd = {x: Math.sin(f.heading), z: Math.cos(f.heading)}, right = {x: -Math.cos(f.heading), z: Math.sin(f.heading)};
      const glowing = f.phase === 'glow' && f.door === door;
      const spot = furnaceDoorSpot(f, door);
      const rel = {along: (car.x - f.x) * fwd.x + (car.z - f.z) * fwd.z, lateral: (car.x - f.x) * right.x + (car.z - f.z) * right.z};
      const sideSign = door === 'left' ? -1 : door === 'right' ? 1 : 0;
      const stationAlong = tune.stationAlong ?? (door === 'rear' ? -7 : -1);
      const stationLat = sideSign * (tune.stationLat ?? 4.2);
      let target, wantAlong;
      if (glowing) {
        // Ram: the furnace is a solid box (halfX 2.12, its back face 4.22 behind its middle) and the car is 1.9 wide and 4.4 long, so the car's side
        // lies flush along the furnace's side (centre 3.2 out) for a side door, and its nose meets the back face (centre 6.5 behind) for the rear door:
        // both put the car's centre inside the ram's reach (2.8 m) of the door's spot.
        wantAlong = door === 'rear' ? -6.5 : -1;
        const ramLat = sideSign * (tune.ramLat ?? 3.2);
        target = {x: f.x + fwd.x * wantAlong + right.x * ramLat, z: f.z + fwd.z * wantAlong + right.z * ramLat};
      } else {
        target = {x: f.x + fwd.x * stationAlong + right.x * stationLat, z: f.z + fwd.z * stationAlong + right.z * stationLat};
        wantAlong = stationAlong;
      }
      // Ahead of its place (the furnace is a solid box now, and the car in front of its nose is pushed): do not turn back across the nose;
      // keep the same side line and drop back along it.
      if (rel.along > wantAlong + 2 && rel.along < wantAlong + 25 && Math.abs(rel.lateral) < 15) {
        const lat = glowing ? sideSign * (tune.ramLat ?? 3.2) : stationLat;
        target = {x: f.x + fwd.x * rel.along + right.x * lat, z: f.z + fwd.z * rel.along + right.z * lat};
      }
      // Look ahead of the target along the furnace's way so that the car arrives going the furnace's way.
      const lead = Math.max(6, speed * .35);
      const aim = {x: target.x + fwd.x * lead * (glowing ? .3 : 1), z: target.z + fwd.z * lead * (glowing ? .3 : 1)};
      const bearing = Math.atan2(aim.x - car.x, aim.z - car.z);
      const turn = wrap(bearing - car.heading);
      const alongErr = wantAlong - rel.along;
      // The furnace is a solid box now: never stop dead ahead of it (it would run the car down), only fall back from it at up to `dropBack` m/s.
      let want = vel + Math.max(-Math.min(vel, tune.dropBack ?? 5), Math.min(35, alongErr * (tune.kAlong ?? 1.1)));
      if (Math.abs(rel.along) > 40) want = 32;
      if (glowing) want = Math.max(want, vel + 4);
      want = Math.max(0, want);
      input = {throttle: speed < want ? Math.min(1, (want - speed) * .25 + .15) : 0, brake: speed > want + 3 ? Math.min(1, (speed - want) * .1) : 0,
        steer: Math.max(-1, Math.min(1, -turn * (tune.kSteer ?? 2.2))), boost: false, interact: false};
      if (log && tick % 30 === 0) console.log(t.toFixed(1), difficulty, 'f', f.phase, f.door ?? '-', 'hits', f.hits, 'bess', Math.round(bess.health), 'rested', rested, 'gap', Math.hypot(f.x - bess.position.x, f.z - bess.position.z).toFixed(0),
        'car', speed.toFixed(0), 'furn', vel.toFixed(0), 'rel', rel.along.toFixed(1), rel.lateral.toFixed(1), 'armour', Math.round(s.armor));
    } else {
      // Follow Bess from behind.
      if (bess) {
        const gap = Math.hypot(bess.position.x - car.x, bess.position.z - car.z);
        const bv = 9;
        const bearing = Math.atan2(bess.position.x - car.x, bess.position.z - car.z);
        const turn = wrap(bearing - car.heading);
        const want = Math.max(0, bv + (gap - 30) * .8);
        input = {throttle: speed < want ? Math.min(1, (want - speed) * .25 + .1) : 0, brake: speed > want + 3 ? .5 : 0, steer: Math.max(-1, Math.min(1, -turn * 2)), boost: false, interact: false};
      }
    }
    duel.setInput(input);
    if (log && t > 98 && t < 98.12) { const cp = carPos(); console.log('TICK', t.toFixed(3), 'car', cp.x.toFixed(2), cp.z.toFixed(2), 'mph', s.speedMph.toFixed(2), 'thr', input.throttle.toFixed(2), 'brk', input.brake.toFixed(2), 'steer', input.steer.toFixed(2), 'hit', s.scablandsHitKmh, 'furn', fa ? fa.furnace.x.toFixed(2) + ',' + fa.furnace.z.toFixed(2) : '-', 'phase', fa?.furnace.phase); }
    duel.step(dt);
    if (duel.state.status === 'arena_result' || duel.state.arena.result != null) { out.ended = out.ended ?? 'result'; break; }
  }
  out.seconds = +s.stageTimeSec.toFixed(1);
  out.rests = furnaceOf(duel)?.furnace?.rests ?? null;
  return out;
}

if (process.argv[1].endsWith('night-5-furnace-driver.mjs') && process.env.SWEEP === '1') {
  const variants = {
    'default': {}, 'plated Bess': {aid: {bess: true}}, 'friends in tunnel': {aid: {tunnel: 'friends'}}, 'ash men in tunnel': {aid: {tunnel: 'ash-men'}},
    'sloppy (wide, slow steer)': {tune: {stationLat: 6.5, kSteer: 1.4, kAlong: .7}}, 'tight': {tune: {stationLat: 3.6, kSteer: 3}}, 'late riders (threat 50 m)': {tune: {threatRange: 50}},
  };
  for (const [name, opt] of Object.entries(variants)) for (const level of (process.env.LEVELS ?? 'medium').split(',')) {
    const r = play(level, {ambushes: true, ...opt});
    console.log(name.padEnd(28), level.padEnd(7), r.won ? 'WON ' : 'lost', 'doors', r.hits.length, 'restarts', r.restarts, 'minBess', Math.round(r.minBess), 'at', r.hits.map(h => h.at).join('/'), 'bess', r.hits.map(h => h.bess).join('/'));
  }
} else if (process.argv[1].endsWith('night-5-furnace-driver.mjs')) {
  const which = (process.env.LEVELS ?? 'easy,medium,hard').split(',');
  for (const level of which) console.log(JSON.stringify(play(level, {log: process.env.LOG === '1', ambushes: process.env.AMBUSH === '1', riders: process.env.RIDERS !== '0'})));
}
