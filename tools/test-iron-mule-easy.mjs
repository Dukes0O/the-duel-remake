// One child-pace drive through jobs 1 and 2, ten seeds. No storage, graphics, teleports during play or rule changes.
// The Water Easy child's delay and 0.6 s decisions apply here too. Walking only; no boost, sprint or jump.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {childFor, CHILD, STARTER_CAR} from './water-easy-driver.mjs';
import {MULE_POINTS_JOB, muleWagonJob, MULE_HALT, MULE_PLACES, MULE_SWITCHES} from '../src/world/open/content/home-mule.js';
import {setScablandsIronLine, scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';

const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
setScablandsIronLine(true);
for (const p of [MULE_HALT, ...MULE_SWITCHES, ...Object.values(MULE_PLACES)])
  assert.ok(Math.abs(p.position.y - scablandsSurfaceHeightAt(p.position.x, p.position.z)) < .05, `${p.id} stands on the merged ground`);
const wins = [0, 0];
for (let seed = 1; seed <= 10; seed++) {
  const child = childFor(seed), duel = new Duel({seed, featureFlags: {'hidden-road': true, 'iron-line': true, 'crew-gear': true}});
  duel.state.wastelandGateDiscovered = true;
  const job = {id: 'iron-mule-part-one-easy', name: 'The Iron Mule', steps: [
    {...MULE_POINTS_JOB.steps[0], carStart: {...MULE_HALT.position, heading: Math.PI}}, ...muleWagonJob('points').steps]};
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: STARTER_CAR, seed,
    cpuDifficulty: 'easy', opponents: [], job}));
  const history = [];
  let planAt = 0, clearedPoints = false, maximumSpeed = 0, plan = null;
  for (let t = 0; t < 360 && duel.state.status !== 'arena_result'; t += DT) {
    const s = duel.state, world = s.arena.worldJob, rule = world.job.stepState;
    const car = duel.course.groundAt(s.s, s.lateral);
    if (world.job.stepIndex >= 1) clearedPoints = true;
    const marker = world.marker?.position ?? world.marker;
    const goal = marker ?? (world.job.stepIndex === 0 ? MULE_SWITCHES[rule.index ?? 0]?.position :
      muleWagonJob('points').steps[0].people[rule.rescued ?? 0]?.position) ?? MULE_HALT.position;
    const me = s.onFoot ? s.fighter : car;
    history.push({t, me: {x: me.x, z: me.z, yaw: s.onFoot ? me.yaw : car.heading + (s.headingError ?? 0)},
      goal: {x: goal.x, z: goal.z}, onFoot: !!s.onFoot, step: world.job.stepIndex, index: rule.index ?? 0, speed: Math.abs(s.speedMph ?? 0)});
    while (history.length > 2 && history[1].t <= t - child.seeLateSec) history.shift();
    if (t >= planAt && s.status === 'racing') {
      planAt = t + CHILD.replanSec;
      plan = history[0];
    }
    if (plan && s.status === 'racing') {
      const seen = {...plan, onFoot: !!s.onFoot, step: world.job.stepIndex, index: rule.index ?? 0, speed: Math.abs(s.speedMph ?? 0)};
      const dx = seen.goal.x - me.x, dz = seen.goal.z - me.z;
      const gap = Math.hypot(dx, dz), yaw = s.onFoot ? me.yaw : car.heading + (s.headingError ?? 0);
      const turn = wrap(Math.atan2(dx, dz) - yaw);
      duel.setInput({throttle: 0, brake: 0, steer: 0, boost: false, interact: false}); duel.setFighterInput({});
      if (seen.onFoot) {
        const returning = seen.step === 0 && seen.index >= 3;
        if (returning && gap < 3) duel.setInput({interact: !s.footTransition?.needsRelease});
        else duel.setFighterInput({forward: gap > 1.4 && Math.abs(turn) < 1.2,
          turnLeft: turn > .06, turnRight: turn < -.06, sprint: false, jump: false});
      } else if (seen.step === 0) {
        duel.setInput({brake: 1, interact: !s.footTransition?.needsRelease});
      } else {
        const limit = gap < 5 ? 0 : gap < 25 ? 9 : 28 * child.arenaPace;
        duel.setInput({throttle: seen.speed < limit && Math.abs(turn) < 1.1 ? 1 : 0,
          brake: seen.speed > limit + .5 || Math.abs(turn) > 1.5 ? 1 : 0,
          steer: clamp(-turn * 1.6, -1, 1), boost: false, interact: false});
      }
    }
    duel.step(DT); maximumSpeed = Math.max(maximumSpeed, Math.abs(s.speedMph ?? 0));
  }
  const world = duel.state.arena.worldJob;
  if (clearedPoints) wins[0]++;
  if (world.job.done) wins[1]++;
  console.log(`Iron Mule Easy seed ${seed}: points=${clearedPoints}, wagon=${world.job.done}, step=${world.job.stepIndex}, rescued=${world.job.stepState.rescued ?? 0}, peakMph=${Math.round(maximumSpeed)}, seconds=${Math.round(duel.state.stageTimeSec)}`);

}
setScablandsIronLine(false);
assert.ok(wins[0] >= 8, `Points Failure: ${wins[0]}/10, needs 8/10`);
assert.ok(wins[1] >= 8, `The Wrong Wagon: ${wins[1]}/10, needs 8/10`);
console.log(`Iron Mule Easy: Points Failure ${wins[0]}/10; The Wrong Wagon ${wins[1]}/10; all places grounded.`);

// Part two uses continuous supplied movement through the real nested rules. This is a rule-drive sample,
// not a measured child win rate or a browser drive. Decisions keep the same delayed child timing.
const {newHome, readableHome} = await import('../src/world/open/home-rule.js');
const {newMuleTwo} = await import('../src/world/open/content/home-mule-two.js');
const {MULE_TWO_PLACES, muleChaseJob, muleBoardJob, muleDefendJob, MULE_ON_TIME, muleMilkJob} = await import('../src/world/open/content/home-mule-jobs.js');
const {stepMuleTwo} = await import('../src/world/open/home-mule-two-rule.js');
const {createJob} = await import('../src/world/jobs/job-engine.js');
const {sampleIronLine, ironLineLength, MULE_DIMENSIONS} = await import('../src/world/iron-line.js');
const {makeRng} = await import('../src/rng.js');
const {HOME_CROSSBOW} = await import('../src/world/open/content/home-folk.js');
const results = {chase: 0, board: 0, defend: 0, drive: 0, milk: 0};
function fixture(kind) {
  const h = newHome('Tuesday', 1000); h.raids.sittings = 5;
  const count = {chase: 0, board: 1, defend: 2, drive: 3, milk: 4}[kind];
  h.mule = {...h.mule, opened: 4, met: true, nights: [1, 2, 3], selfNight: 1, choice: 'points',
    load: 'used', points: true, stopped: true, rescued: 2, freed: true, ...newMuleTwo(),
    lookout: 3600, lookoutTimber: true, jobs: [3, 4, 5, 6].slice(0, count),
    charge: {load: count >= 2 ? 'used' : 'forge', ordered: 4, ready: true},
    boiler: {load: count >= 3 ? 'used' : 'site', work: count >= 3 ? 172800 : 120960, towed: count >= 2},
    wagons: {load: 'used', work: 172800}, gate: count === 4, owned: count === 4 ? 5 : null};
  // Three friends from the existing raid roster accompany the defence. Nobody invents a new damage tune.
  h.builds = ['finch', 'dace', 'slack'].map((id, i) => ({kind: 'hut', i: 2 + i * 4, j: 8, turn: 0, stage: 4}));
  h.folk = ['finch', 'dace', 'slack'].map((id, i) => ({id, hut: {i: 2 + i * 4, j: 8}, arrived: true}));
  if (kind === 'chase') { h.mule.charge = {load: 'stack', ordered: null, ready: false}; h.mule.boiler = {load: 'stack', work: 0, towed: false}; h.mule.wagons = {load: 'boneyard', work: 0}; }
  if (kind === 'board') { h.mule.boiler = {load: 'stack', work: 0, towed: false}; h.mule.wagons = {load: 'boneyard', work: 0}; }
  return h;
}
function toward(from, to, amount) {
  const distance = Math.hypot(to.x - from.x, to.z - from.z), ratio = Math.min(1, amount / (distance || 1));
  return {...from, x: from.x + (to.x - from.x) * ratio, z: from.z + (to.z - from.z) * ratio};
}
for (let seed = 1; seed <= 10; seed++) for (const kind of Object.keys(results)) {
  const child = childFor(seed), rng = makeRng(seed ^ 0x13b), dt = 1 / 30;
  let home = fixture(kind), state = {kind, destination: {chase: 3, board: 4, defend: 5, drive: 6, milk: 'tin-town'}[kind],
    job: createJob({chase: muleChaseJob(0), board: muleBoardJob(0), defend: muleDefendJob(0), drive: MULE_ON_TIME, milk: muleMilkJob('tin-town')}[kind], seed)};
  assert(readableHome(home), kind + ' starts from a readable save');
  let me = {...(state.job.steps[0].path?.[0]?.position ?? MULE_HALT.position)}, train = null, oldTrain = null;
  let carMetres = 0, planAt = child.seeLateSec, plan = null, shotAt = 0, health = 100, retried = false;
  for (let time = 0; time < 2200 && state.job; time += dt) {
    const step = state.job.steps[state.job.stepIndex], rule = state.job.stepState;
    let interact = false, grapple = false;
    if (time >= planAt) {
      planAt = time + CHILD.replanSec;
      const length = step.path ? ironLineLength(step.path) : 0;
      plan = {stepIndex: state.job.stepIndex, stage: rule.stage, index: rule.index ?? 0,
        target: kind === 'board' ? rule.stage === 'clear' ? {...me, x: me.x + 20} :
          (rule.index ?? 0) < 2 ? train?.roofPlates?.[rule.index ?? 0]?.position : train?.coupling : null,
        brake: step.kind === 'drivetrain' && step.stopAtEnd && length - (rule.metres ?? 0) <=
          (rule.speed ?? 0) ** 2 / (2 * step.brakeKn / step.massTonnes) + .5 && (rule.speed ?? 0) > .05};
    }
    if (kind === 'chase') {
      const target = state.chaseMetres ?? 0;
      carMetres += Math.min(24 * child.arenaPace, Math.max(0, 15 + (target - carMetres) * .3)) * dt;
      me = sampleIronLine(step.path, carMetres);
    } else if (kind === 'board' && plan) {
      if (rule.stage === 'ground') grapple = true;
      else if (rule.stage === 'roof') {
        if (oldTrain && train) { me.x += train.position.x - oldTrain.position.x; me.z += train.position.z - oldTrain.position.z; }
        if (plan.target) me = toward(me, plan.target, 2.5 * dt);
        me.y = (train?.position.y ?? me.y) + 3.5;
        interact = (rule.index ?? 0) >= 2 && train?.coupling && Math.hypot(me.x - train.coupling.x, me.z - train.coupling.z) < 1.5;
      } else if (rule.stage === 'clear') me = toward(me, {...train.position, x: train.position.x + 22}, 3 * dt);
    }
    let actors = [];
    if (kind === 'defend' && state.battle) {
      if (time >= shotAt) {
        shotAt = time + HOME_CROSSBOW.seconds;
        const target = state.battle.riders.find(r => r.health > 0 && Math.hypot(r.position.x - me.x, r.position.z - me.z) < HOME_CROSSBOW.reach);
        actors = state.battle.riders.map(r => ({id: r.id, health: r === target && rng.float() < .8 ? Math.max(0, r.health - HOME_CROSSBOW.damage) : r.health}));
      }
      health = Math.max(0, health - state.battle.damage);
    }
    const out = stepMuleTwo(home, state, {homeGround: true, ironLine: true, difficulty: 'easy',
      onFoot: ['board', 'defend'].includes(kind), fighter: {position: me, health}, carPosition: me,
      car: {armour: 100}, actors, train, interact, grapple, controls: {throttle: plan?.brake ? 0 : 1, brake: plan?.brake ? 1 : 0}}, dt,
      {moment: 1000 + time, seed, tap: state.restart && !retried});
    if (state.restart && !retried) { retried = true; health = 100; }
    oldTrain = train; state = out.state; home = out.home;
    const request = out.requests.find(r => r.type === 'train');
    if (request) {
      train = {id: 'iron-mule', position: request.position, speed: request.speed,
        roofPlates: ['tank-wagon-2', 'tank-wagon-1'].map(id => {const at = sampleIronLine(request.path, Math.max(0, request.metres - MULE_DIMENSIONS.roofBehind[id])); return {id, position: {...at, y: at.y + 3.5}, radius: 4};})};
      const coupling = sampleIronLine(request.path, Math.max(0, request.metres - 12));
      train.coupling = {...coupling, y: coupling.y + 1};
    }
    for (const event of out.events) if (event.type === 'muleRoofBoard') me = {...event.position};
  }
  const won = kind === 'milk' ? home.mule.milk.manual === 1 : home.mule.jobs.includes({chase: 3, board: 4, defend: 5, drive: 6}[kind]);
  if (won) results[kind]++;
  console.log(`Iron Mule continuation Easy seed ${seed}: ${kind}=${won}`);
  assert(readableHome(home), kind + ' leaves a readable save');
}
for (const [kind, count] of Object.entries(results)) assert(count >= 8, `${kind}: ${count}/10, needs 8/10`);
console.log('Iron Mule Easy continuation rule drives:', results);
