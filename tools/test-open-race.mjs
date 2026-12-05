import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSION_KINDS} from '../src/world/open/content/mission-kinds.js';
import {LAND} from '../src/world/scablands-names.js';

const start = LAND.at('yard'), mark = LAND.at('yard', 0, 800), finish = LAND.at('yard', 140, 1590);
const mission = {id: 'test/race', kind: 'race', by: 'car', rule: {
  rival: 'lug', start, marks: [{at: mark, bend: true}], finish, width: 14, soft: true, softSpeedMph: 24,
}};
function run(seed = 1, difficulty = 'easy') {
  const race = MISSION_KINDS.race, route = race.prepare(mission, key => key);
  const begun = race.begin(mission, route, {});
  let state = begun.state, car = begun.requests.find(r => r.type === 'threadCarPosition').place;
  return {get car() { return car; }, get state() { return state; }, begun,
    tick(dt, position = car, speed = 0) {
      const result = race.step(mission, state, {carPosition: position, carSpeedMph: speed, difficulty}, dt,
        {world: {open: {landSeed: seed}}});
      car = result.requests.find(r => r.type === 'threadCarPosition')?.place ?? position;
      state = result.state;
      return result;
    }};
}
test('three full seconds and one-second jump-start hold', () => {
  const r = run();
  const cues = [];
  for (let i = 0; i < 30; i++) cues.push(...r.tick(.1, r.car, i === 2 ? 8 : 0).events.map(e => e.cue));
  assert.deepEqual(cues, ['open.race.count','open.race.count','open.race.count','open.race.go']);
  assert.ok(r.tick(.9).requests.some(r => r.type === 'threadCarPosition'));
  r.tick(.1);
  assert.ok(!r.tick(.1).requests.some(r => r.type === 'threadCarPosition'));
});
function drive(seed, difficulty) {
  const r = run(seed, difficulty);
  r.tick(3);
  let mistakes = 0, outcome;
  for (let i = 0; !outcome && i < 1500; i++) {
    const goal = r.state.index === 1 ? mark : finish;
    const dx = goal.x - r.car.x, dz = goal.z - r.car.z, d = Math.hypot(dx, dz);
    const speed = goal === mark && d < 30 ? 19 : 30;
    const t = Math.min(1, speed * .1 / d);
    const result = r.tick(.1, {x: r.car.x + dx*t, z: r.car.z + dz*t}, speed / .44704);
    mistakes += result.events.filter(e => e.moment === 'ran-wide').length;
    outcome = result.outcome;
  }
  assert.ok(['won','lost'].includes(outcome));
  return {outcome, mistakes};
}
test('script wins cleanly or loses across 100 seeds per difficulty', () => {
  const wins = ['easy','medium','hard'].map(level => Array.from({length:100}, (_,i) => drive(i+1,level))
    .filter(result => result.outcome === 'won').length);
  console.log('Easy / Medium / Hard wins:', wins.join(' / '));
  assert.ok(wins[0] >= 50 && wins[0] <= 70 && wins[0] > wins[1] && wins[1] > wins[2]);
});
test('repeatable race, one run wide on Easy and Medium', () => {
  for (const level of ['easy','medium','hard']) {
    const result = drive(12, level);
    assert.deepEqual(drive(12, level), result);
    assert.equal(result.mistakes, level === 'hard' ? 0 : 1);
  }
});
test('leave the line or stop for twenty seconds', () => {
  const r = run(); r.tick(3);
  assert.equal(r.tick(19.9).outcome, null);
  assert.equal(r.tick(.1).outcome, 'left');
  const s = run(); s.tick(3);
  assert.equal(s.tick(.1, {...start, x:start.x + 151}).outcome, 'left');
});
test('push the rival outside the paint and cross first', () => {
  const r = run(); r.tick(3);
  for (let i=0; i<30 && !r.state.foul; i++) {
    const rival = r.state.rival;
    r.tick(.05, {...rival, x:rival.x-3.5}, 40);
    r.tick(.05, {...r.state.rival, x:r.state.rival.x-1}, 40);
  }
  assert.ok(r.state.foul);
  r.tick(.1, mark, 60);
  assert.equal(r.tick(.1, finish, 60).outcome, 'won-by-a-foul');
});
