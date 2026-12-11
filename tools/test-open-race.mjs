import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {DRIVE} from '../src/config.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {cleanupWorldJobLoan, stepWorldJob} from '../src/arena/modes/world-job.js';
import {MISSION_KINDS} from '../src/world/open/content/mission-kinds.js';
import {LAND} from '../src/world/scablands-names.js';

const start = LAND.at('yard'), mark = LAND.at('yard', 0, 800), finish = LAND.at('yard', 140, 1590);
const mission = {id: 'test/race', kind: 'race', by: 'car', rule: {
  rival: 'lug', start, marks: [{at: mark, bend: true}], finish, width: 14, soft: true, softSpeedMph: 24,
}};
// The race reads the save's seed and night for its named draw, and never the land's seed.
const worldFor = (seed, night = 1, landSeed = seed) => ({seed, ledger: {night}, open: {landSeed}});
function run(seed = 1, difficulty = 'easy', row = mission, world = worldFor(seed)) {
  const race = MISSION_KINDS.race, route = race.prepare(row, key => key);
  const begun = race.begin(row, route, {});
  let state = begun.state, car = begun.requests.find(r => r.type === 'threadCarPosition').place;
  return {get car() { return car; }, get state() { return state; }, begun,
    tick(dt, position = car, speed = 0) {
      const result = race.step(row, state, {carPosition: position, carSpeedMph: speed, difficulty}, dt, {world});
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
function drive(seed, difficulty, row = mission) {
  const r = run(seed, difficulty, row);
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
  assert.ok(['won','lost', ...(row.rule.closeLengths === undefined ? [] : ['lost-close'])].includes(outcome));
  return {outcome, mistakes};
}
// 400 seeds, because 100 of them spread about five points either side of the true share (2,000 seeds: 55, 46, 19).
test('script wins cleanly or loses across 400 seeds per difficulty', () => {
  const wins = ['easy','medium','hard'].map(level => Array.from({length:400}, (_,i) => drive(i+1,level))
    .filter(result => result.outcome === 'won').length / 4);
  console.log('Easy / Medium / Hard wins (%):', wins.join(' / '));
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

test('close loss uses the gap when the rival crosses, including the exact bound', () => {
  const race = MISSION_KINDS.race;
  function finishWith(gap, closeLengths) {
    const row = {...mission, rule: {...mission.rule, start: {x:0,z:0}, marks: [], finish: {x:0,z:100}, closeLengths}};
    const route = race.prepare(row, key => key);
    // At 20 m/s the rival covers the last ten metres halfway through this tick.
    const state = {...race.begin(row, route, {}).state, elapsed:5, along:90, pace:20,
      rival:{x:2,z:90,heading:0}, previous:{x:-2,z:100-gap-6}};
    return race.step(row, state, {carPosition:{x:-2,z:100-gap+6}, carSpeedMph:27}, 1, {}).outcome;
  }
  assert.equal(finishWith(9, 2), 'lost-close');
  assert.equal(finishWith(8, 2), 'lost-close');
  assert.equal(finishWith(9.01, 2), 'lost');
  assert.equal(finishWith(1, undefined), 'lost');
});

test("the rival's pace is a named draw: the save, the race and the night, never the land", () => {
  const paceOf = (seed, id, night, landSeed = seed) => {
    const r = run(seed, 'medium', {...mission, id}, worldFor(seed, night, landSeed));
    r.tick(.1);
    return r.state.pace;
  };
  assert.equal(paceOf(7, 'test/race', 3), paceOf(7, 'test/race', 3));
  assert.equal(paceOf(7, 'test/race', 3, 1), paceOf(7, 'test/race', 3, 99));
  const seeds = Array.from({length: 20}, (_, i) => i + 1);
  assert.ok(seeds.filter(seed => paceOf(seed, 'test/race', 3) !== paceOf(seed, 'test/other-race', 3)).length >= 18);
  assert.ok(seeds.filter(seed => paceOf(seed, 'test/race', 3) !== paceOf(seed, 'test/race', 4)).length >= 18);
});

test('the gap line is a sentence with the right count of lengths', () => {
  const straight = {...mission, rule: {...mission.rule, start: {x: 0, z: 0}, marks: [], finish: {x: 0, z: 1000}}};
  const gapAt = z => {
    const race = MISSION_KINDS.race, route = race.prepare(straight, key => key);
    const player = {x: -2, z};
    // The step crosses the six-second line; the rival stands at 100 m and moves a few centimetres.
    const state = {...race.begin(straight, route, {}).state, elapsed: 5.9995, along: 100, pace: 20, previous: player};
    const result = race.step(straight, state, {carPosition: player, carSpeedMph: 0}, .001, {world: worldFor(1)});
    return result.requests.filter(r => r.lineId === 'test/race/gap').map(r => r.text);
  };
  assert.deepEqual(gapAt(100 - 3 * 4.5), ['Lug is 3 lengths ahead.']);
  assert.deepEqual(gapAt(100 - 4.5), ['Lug is 1 length ahead.']);
  assert.deepEqual(gapAt(100 + 4.5), ['Lug is 1 length behind.']);
  assert.deepEqual(gapAt(100 + 2 * 4.5), ['Lug is 2 lengths behind.']);
  assert.deepEqual(gapAt(100), ['You are level with Lug.']);
});

test('circling slowly in front of a held rival ends the race as left after twenty seconds with no gain', () => {
  const r = run();
  r.tick(3);
  r.tick(.1);
  // Park just ahead of the rival in its lane, so that it yields and holds still behind the player.
  const {rival, along} = r.state, h = rival.heading;
  const ahead = (forward, across) => ({x: rival.x + forward * Math.sin(h) + across * Math.cos(h),
    z: rival.z + forward * Math.cos(h) - across * Math.sin(h)});
  let outcome = null, seconds = 0;
  for (let i = 0; !outcome && i < 600; i++) {
    const turn = i * .07;
    const result = r.tick(.1, ahead(3.5 + Math.cos(turn), Math.sin(turn)), 1.5);
    seconds += .1;
    outcome = result.outcome;
  }
  assert.ok(r.state.along - along < 1, 'the rival held still behind the player');
  assert.equal(outcome, 'left');
  assert.ok(seconds > 19.8 && seconds < 20.3, `the race ended after ${seconds.toFixed(1)} s`);
});

test('a driver who keeps gaining along the route is never sent home by the no-gain clock', () => {
  const r = run();
  r.tick(3);
  // Creep forward a car length every nineteen seconds, slower than any race, and never stop.
  let outcome = null;
  const from = {...r.car};
  for (let i = 1; !outcome && i <= 600; i++) {
    const z = from.z + Math.floor(i / 190) * 4.6;
    outcome = r.tick(.1, {x: from.x + Math.sin(i * .3) * .5, z}, 1.5).outcome;
  }
  assert.equal(outcome, 'lost', 'the rival finished while the creeping driver was still racing');
});

test('past the finish plane but outside the gate is a plain loss, whatever the gap', () => {
  const race = MISSION_KINDS.race;
  const row = {...mission, rule: {...mission.rule, start: {x: 0, z: 0}, marks: [], finish: {x: 0, z: 100}, closeLengths: 2}};
  const finishFrom = (from, to) => {
    const route = race.prepare(row, key => key);
    const state = {...race.begin(row, route, {}).state, elapsed: 5, along: 90, pace: 20,
      rival: {x: 2, z: 90, heading: 0}, previous: from};
    return race.step(row, state, {carPosition: to, carSpeedMph: 27}, 1, {world: worldFor(1)}).outcome;
  };
  // Beside the gate, then past its plane, without passing between the drums.
  assert.equal(finishFrom({x: -12, z: 96}, {x: -12, z: 104}), 'lost');
  // Round the outside of the gate and back into the lane beyond the line.
  assert.equal(finishFrom({x: -12, z: 101}, {x: 0, z: 103}), 'lost');
  // The same gap short of the line is a close loss.
  assert.equal(finishFrom({x: -2, z: 92}, {x: -2, z: 96}), 'lost-close');
});

test('with closeLengths 2 the 100-seed measure keeps every win and splits the losses', () => {
  const close = {...mission, rule: {...mission.rule, closeLengths: 2}};
  const shares = [];
  for (const level of ['easy', 'medium', 'hard']) {
    let closeLosses = 0, losses = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const plain = drive(seed, level).outcome, measured = drive(seed, level, close).outcome;
      if (plain === 'won') assert.equal(measured, 'won', `seed ${seed} on ${level}`);
      else {
        assert.ok(['lost', 'lost-close'].includes(measured), `seed ${seed} on ${level}: ${measured}`);
        losses++;
        if (measured === 'lost-close') closeLosses++;
      }
    }
    shares.push(`${level} ${closeLosses} of 100 races (${closeLosses} of ${losses} losses)`);
  }
  console.log('lost-close at closeLengths 2:', shares.join(', '));
});

test('the arena brakes on the soft shoulder only while over the row cap', () => {
  const duel = new Duel({seed: 42});
  duel.featureFlags = {enabled: id => id === 'story-choices'};
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', job:{
    id:'open-race-check', steps:[{kind:'roam'}], open:{world:sampleWorld('first-night')},
  }}));
  const state = duel.state, job = state.arena.worldJob;
  try {
    state.status = 'racing';
    const at = duel.course.worldAt(state.s, state.lateral);
    function measure(side, speed) {
      const row = {...mission, rule:{...mission.rule, marks:[], start:{x:at.x+side,z:at.z-50},
        finish:{x:at.x+side,z:at.z+1000}}};
      const race = MISSION_KINDS.race, route = race.prepare(row, key => key);
      const initial = race.begin(row, route, {}).state;
      job.open.parts.missions = {active:{id:row.id, holder:'test/race', mission:row,
        state:{...initial, elapsed:5, previous:at}}};
      state.speedMph = speed;
      stepWorldJob(duel, .1);
      return state.speedMph;
    }
    const braking = DRIVE.brakeAccel * duel.car.braking * duel._roadGrip(state.s,state.lateral).grip;
    assert.equal(measure(15, 70), 70 - braking*.1);
    assert.equal(measure(15, 24.1), 24);
    assert.equal(measure(15, 18), 18);
    assert.equal(measure(0, 70), 70);
  } finally {
    cleanupWorldJobLoan(duel);
  }
});

// RAID-AND-RACE-SIGNALS: the count, GO at the instant the car is free, the finish ahead, the end line in the gap call's
// place, and the words for a stop.
const saysOf = result => result.requests.filter(r => r.type === 'say');
test('the count and GO share one caption group, each giving way to the next, and GO comes when the car is free', () => {
  const race = MISSION_KINDS.race, route = race.prepare(mission, key => key);
  const begun = race.begin(mission, route, {});
  const three = saysOf(begun)[0];
  assert.equal(three.text, '3');
  const r = run(), said = [three];
  for (let i = 0; i < 40; i++) said.push(...saysOf(r.tick(.1)).filter(s => s.lineId !== 'test/race/gap').map(s => ({...s, at: r.state.elapsed})));
  assert.deepEqual(said.map(s => s.text), ['3', '2', '1', 'Go! Drive for the first pair of drums.']);
  assert.ok(said.every(s => s.group === 'test/race/count' && s.givesWay === true && s.urgent === true),
    'each count word gives way to the next at once');
  assert.ok(Math.abs(said.at(-1).at - 3) < 1e-6, 'GO is said at three seconds');
  // A jump start is told why it waits, and GO comes at four seconds, when the car is let go.
  const early = run(), jumped = [], held = [];
  for (let i = 0; i < 50; i++) {
    const result = early.tick(.1, early.car, i === 2 ? 8 : 0);
    held.push(result.requests.some(q => q.type === 'threadCarPosition'));
    jumped.push(...saysOf(result).filter(s => s.lineId !== 'test/race/gap').map(s => ({text: s.text, at: early.state.elapsed, tick: i})));
  }
  assert.deepEqual(jumped.map(s => s.text), ['2', '1', 'You moved before the go, so your car is held for one more second.',
    'Go! Drive for the first pair of drums.']);
  assert.ok(Math.abs(jumped[2].at - 3) < 1e-6 && Math.abs(jumped[3].at - 4) < 1e-6);
  // The step that reaches a second is the last one held, at three seconds as at four: the car is free from GO on.
  assert.ok(held[jumped[2].tick + 1] && !held[jumped[3].tick + 1], 'the car is held after the jump-start line and free after GO');
});

test('past the last mark the race says where the finish is, once, in the gap call\'s place', () => {
  const r = run();
  r.tick(3);
  const lines = [];
  for (const at of [{x: mark.x, z: mark.z - 2}, {x: mark.x, z: mark.z + 2}, {x: mark.x, z: mark.z + 30}])
    lines.push(...saysOf(r.tick(.1, at, 40)).filter(s => s.lineId === 'test/race/finish-ahead'));
  assert.equal(lines.length, 1);
  assert.equal(lines[0].text, 'The finish line is under the banner at the last pair of drums.');
  assert.equal(lines[0].group, 'test/race/gap');
  assert.ok(lines[0].givesWay !== true, 'it is not dropped by the next gap call');
  // A straight race with no mark has nothing to say.
  const straight = {...mission, rule: {...mission.rule, marks: []}};
  const race = MISSION_KINDS.race, route = race.prepare(straight, key => key);
  let state = race.begin(straight, route, {}).state;
  const out = race.step(straight, {...state, elapsed: 5}, {carPosition: {...start, z: start.z + 10}, carSpeedMph: 30}, .1, {world: worldFor(1)});
  assert.ok(!saysOf(out).some(s => s.lineId === 'test/race/finish-ahead'));
});

test('a stop is warned at ten seconds and the end line says why the race counts the driver out', () => {
  const r = run();
  r.tick(3);
  const warned = [];
  for (let i = 0; i < 199; i++) warned.push(...saysOf(r.tick(.1)).filter(s => s.lineId === 'test/race/stopped').map(s => r.state.stalled));
  assert.equal(warned.length, 1, 'the warning is said once');
  assert.ok(Math.abs(warned[0] - 10) < .11, 'at ten seconds: ' + warned[0]);
  const end = r.tick(.1);
  assert.equal(end.outcome, 'left');
  const line = saysOf(end).find(s => s.lineId === 'test/race/left');
  assert.equal(line.text, 'You have not gained any ground for twenty seconds, so the race counts you as having left it.');
  assert.equal(line.group, 'test/race/gap', 'the end line takes the gap call\'s place');
  // Moving on clears the warning, and a second stop is warned again.
  const s = run();
  s.tick(3);
  let warnings = 0;
  for (let i = 0; i < 120; i++) warnings += saysOf(s.tick(.1)).filter(q => q.lineId === 'test/race/stopped').length;
  warnings += saysOf(s.tick(.1, {x: s.car.x, z: s.car.z + 40}, 40)).filter(q => q.lineId === 'test/race/stopped').length;
  assert.equal(s.state.warned, false);
  for (let i = 0; i < 120; i++) warnings += saysOf(s.tick(.1, {x: s.car.x, z: s.car.z}, 0)).filter(q => q.lineId === 'test/race/stopped').length;
  assert.equal(warnings, 2);
  // Driving off the course is told so.
  const away = run();
  away.tick(3);
  const gone = away.tick(.1, {...start, x: start.x + 151});
  assert.equal(saysOf(gone).find(q => q.lineId === 'test/race/left').text,
    'You drove too far from the drums, so the race counts you as having left it.');
});

test('the end lines name the rival and take the gap call\'s place', () => {
  const race = MISSION_KINDS.race;
  const row = {...mission, rule: {...mission.rule, start: {x: 0, z: 0}, marks: [], finish: {x: 0, z: 100}, closeLengths: 2}};
  const route = race.prepare(row, key => key);
  // The rival covers the last ten metres halfway through the step; a car from 99.5 m to 101.5 m crosses a quarter of the way.
  const endOf = (gap, player) => {
    const state = {...race.begin(row, route, {}).state, elapsed: 5, along: 90, pace: 20,
      rival: {x: 2, z: 90, heading: 0}, previous: {x: -2, z: player ?? 100 - gap - 6}};
    const out = race.step(row, state, {carPosition: {x: -2, z: player === undefined ? 100 - gap + 6 : player + 2}, carSpeedMph: 27}, 1, {});
    return saysOf(out).find(s => s.lineId === 'test/race/' + out.outcome);
  };
  assert.equal(endOf(9).text, 'Lug just beat you to the line.');
  assert.equal(endOf(20).text, 'Lug crossed the line first.');
  assert.equal(endOf(0, 99.5).text, 'You crossed the line first.');
  for (const line of [endOf(9), endOf(20), endOf(0, 99.5)]) assert.ok(line.group === 'test/race/gap' && line.urgent === true);
});
