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
