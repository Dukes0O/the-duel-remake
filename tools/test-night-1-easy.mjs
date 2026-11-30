// Easy child-pace proof, following the real car and the real ground. Memory only.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {childFor} from './water-easy-driver.mjs';
import {scablandsDriveAt} from '../src/world/scablands-regions.js';
const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const seedCount = Number(process.env.NIGHT_1_EASY_SEEDS ?? 10);
function run(route, seed) {
  const child = childFor(seed), duel = new Duel({seed, featureFlags: {'hidden-road': true, 'story-choices': true, arsenal: true, 'arsenal-wave3': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', opponents: [], seed, cpuDifficulty: 'easy', job: night1Job(seed)}));
  let carried = null, lastTarget = null, reactAt = 0, elapsed = 0;
  for (let tick = 0; tick < 1500 / DT; tick++) {
    const state = duel.state, w = state.arena.worldJob, job = w.job, step = job.steps[job.stepIndex];
    if (!step || step.id === 'walk-hearth') return {ok: carried !== false && w.night1.pot.lumps > 0, lumps: w.night1.pot.lumps, elapsed};
    if (step.id === 'return-yard' || step.id === 'walk-bridge-home') return {ok: false, step: step.id, lumps: w.night1.pot.lumps, elapsed};
    if (step.kind === 'talk') {
      const screen = job.stepState.screen;
      if (screen?.phase === 'options') {
        const answer = step.id === 'gate' ? route : step.id === 'dot' ? 'pass-dot' : 'tip-half';
        const options = [...(step.scene.questions ?? []).filter(q => !job.stepState.talk.asked.includes(q.id)), ...(step.scene.choices ?? [])];
        w.talkAction = {type: 'select', index: options.findIndex(c => c.id === answer)};
      } else w.talkAction = {type: 'advance'};
    } else if (step.kind === 'night-1-drive') {
      const at = duel.course.groundAt(state.s, state.lateral), speed = Math.abs(state.speedMph) * 1.609344;
      const index = job.stepState.index ?? 0, next = step.path[index] ?? step.path.at(-1);
      if (next.id !== lastTarget && elapsed >= reactAt) {lastTarget = next.id; reactAt = elapsed + child.seeLateSec;}
      // The child's delayed reaction and pace come from the same seeded driver as Water Road.
      const target = next.position, ground = scablandsDriveAt(at.x, at.z);
      const gap = Math.hypot(target.x - at.x, target.z - at.z);
      let kmh = Math.max(15, Math.min(95, Number.isFinite(ground.safeKmh) ? ground.safeKmh * .9 : 95) * child.roadPace *
        (step.bridge ? .6 : 1));
      const atLast = index >= step.path.length - 1 && step.stopAtDestination;
      if (atLast && gap < 60) kmh = Math.min(kmh, Math.max(8, (gap - 6) * 1.5));
      const stopping = atLast && gap < 10;
      const turn = wrap(Math.atan2(target.x - at.x, target.z - at.z) - at.heading - (state.headingError || 0));
      duel.setInput({throttle: !stopping && speed < kmh ? 1 : 0, brake: stopping || speed > kmh + 4 ? 1 : 0,
        steer: elapsed < reactAt - child.seeLateSec * .5 ? 0 : Math.max(-1, Math.min(1, -turn * 2)), boost: false, interact: false});
      carried = true;
    }
    duel.step(DT); elapsed += DT;
  }
  const w = duel.state.arena.worldJob; return {ok:false, step:w.job.steps[w.job.stepIndex]?.id, at:duel.course.groundAt(duel.state.s,duel.state.lateral), elapsed};
}
for (const route of ['east', 'wash', 'boneyard']) {
  const results = Array.from({length:seedCount}, (_, i) => run(route, i + 1));
  const wins = results.filter(r => r.ok).length;
  console.log(JSON.stringify({route,wins,total:seedCount,results}));
  assert(wins / seedCount >= .6, route + ': at least six in ten Easy child-pace drives bring red fire home');
}
console.log('PASS Night 1 Easy proof.');
