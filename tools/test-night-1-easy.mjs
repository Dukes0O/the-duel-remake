// Easy child-pace proof, following the real car and the real ground. Memory only.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {childFor} from './water-easy-driver.mjs';
import {scablandsDriveAt} from '../src/world/scablands-regions.js';
const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const seedCount = Number(process.env.NIGHT_1_EASY_SEEDS ?? 10);
function run(route, seed, steadyKmh = null) {
  const child = childFor(seed), duel = new Duel({seed, featureFlags: {'hidden-road': true, 'story-choices': true, arsenal: true, 'arsenal-wave3': true}});
  duel.state.wastelandGateDiscovered = true;
  const definition = night1Job(seed);
  if (route === 'break-out') {
    const escape = definition.steps.find(step => step.id === 'escape-bridge'), bank = escape.barriers[0].position;
    const heading = Math.atan2(escape.bridgeAsh.tx, escape.bridgeAsh.tz);
    const surround = definition.steps.find(step => step.id === 'surround');
    definition.steps = [{...surround, carStart: {x: bank.x - Math.sin(heading) * 8,
      z: bank.z - Math.cos(heading) * 8, heading}}, ...definition.steps.filter(step => step !== surround)];
  }
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', opponents: [], seed, cpuDifficulty: 'easy', job: definition}));
  let carried = null, elapsed = 0, lastDrive, watch, reverse = 0, grace = 0, side = 1;
  let nextFlame = 0, brokeOut = false;
  for (let tick = 0; tick < 1500 / DT; tick++) {
    const state = duel.state, w = state.arena.worldJob, job = w.job, step = job.steps[job.stepIndex];
    if (!step || step.id === 'walk-hearth' || route === 'break-out' && step.id === 'east-home') return {ok: carried !== false && w.night1.pot.lumps > 0 && (route !== 'break-out' || brokeOut), lumps: w.night1.pot.lumps, elapsed,
      ...(steadyKmh !== null ? {heat: w.night1.pot.ember, jolts: w.night1.pot.joltCount} : {})};
    if (step.id === 'return-yard' || step.id === 'walk-bridge-home') return {ok: false, step: step.id, lumps: w.night1.pot.lumps, elapsed, lastDrive};
    if (step.kind === 'talk') {
      const screen = job.stepState.screen;
      if (screen?.phase === 'options') {
        const answer = step.id === 'gate' ? route === 'break-out' ? 'east' : route
          : step.id === 'dot' ? 'pass-dot' : route === 'break-out' ? 'break-out' : 'tip-half';
        const options = [...(step.scene.questions ?? []), ...(step.scene.choices ?? [])];
        w.talkAction = {type: 'select', index: options.findIndex(c => c.id === answer)};
      } else w.talkAction = {type: 'advance'};
    } else if (step.kind === 'night-1-drive') {
      const at = duel.course.groundAt(state.s, state.lateral), speed = state.speedMph * 1.609344;
      const index = job.stepState.index ?? 0, next = step.path[index] ?? step.path.at(-1);
      // Water Road's race driver follows a known road with current car hands,
      // at the child's seeded road pace. Unexpected blockages are noticed late.
      const target = next.position, ground = scablandsDriveAt(at.x, at.z);
      const gap = Math.hypot(target.x - at.x, target.z - at.z);
      lastDrive = {step: step.id, index, x: at.x, z: at.z, speed, gap, target, lumps: w.night1.pot.lumps, heat: w.night1.pot.ember, rate: w.night1.pot.rate, armor: state.armor, feet: state.groundHeight, airborne: state.airborne};
      let kmh = Math.max(15, Math.min(95, Number.isFinite(ground.safeKmh) ? ground.safeKmh * .9 : 95) * child.roadPace *
        (step.bridge ? .6 : 1));
      if (steadyKmh !== null) kmh = steadyKmh;
      if (next.radius <= 12 && gap < 25) kmh = Math.min(kmh, 14);
      if (step.bridge && gap < 20) kmh = Math.min(kmh, 18);
      const atLast = index >= step.path.length - 1 && step.stopAtDestination;
      if (atLast && gap < 60) kmh = Math.min(kmh, Math.max(8, (gap - 6) * 1.5));
      const stopping = atLast && gap < 10;
      if (step.escape) {
        brokeOut = true;
        const fence = step.barriers.some(bank => !job.stepState.burntBarricades?.includes(bank.id) &&
          Math.hypot(bank.position.x - at.x, bank.position.z - at.z) < 9);
        if (fence && elapsed >= nextFlame && duel.fireWeapon('flamethrower'))
          nextFlame = elapsed + 4 + child.seeLateSec;
      }
      const turn = wrap(Math.atan2(target.x - at.x, target.z - at.z) - at.heading - (state.headingError || 0));
      if (Math.abs(turn) > .65) kmh = Math.min(kmh, 22);
      if (reverse > 0) reverse -= DT;
      else if (grace > 0) {grace -= DT; watch = null;}
      else if (!stopping && gap > 8) {
        watch ??= {x: at.x, z: at.z, at: elapsed};
        if (elapsed - watch.at >= 1 + child.seeLateSec) {
          if (Math.hypot(at.x - watch.x, at.z - watch.z) < 1.2) {reverse = 1.5; grace = 1.5; side *= -1;}
          watch = null;
        }
      }
      if (reverse > 0) duel.setInput({throttle: 0, brake: 1, steer: side, boost: false, interact: false});
      else duel.setInput({throttle: !stopping && speed < kmh ? 1 : 0, brake: stopping || speed > kmh + 4 ? 1 : 0,
        steer: Math.max(-1, Math.min(1, -turn * 2)), boost: false, interact: false});
      carried = true;
    }
    duel.step(DT); elapsed += DT;
  }
  const w = duel.state.arena.worldJob; return {ok:false, step:w.job.steps[w.job.stepIndex]?.id, at:duel.course.groundAt(duel.state.s,duel.state.lateral), elapsed};
}
for (const route of (process.env.NIGHT_1_EASY_ROUTE ? [process.env.NIGHT_1_EASY_ROUTE] : ['east', 'wash', 'boneyard', 'break-out'])) {
  const results = Array.from({length:seedCount}, (_, i) => run(route, i + 1));
  const wins = results.filter(r => r.ok).length;
  console.log(JSON.stringify({route,wins,total:seedCount,results}));
  assert(wins / seedCount >= .6, route + ': at least six in ten Easy child-pace drives bring red fire home');
}
for (const kmh of (process.env.NIGHT_1_EASY_ROUTE ? [] : [52, 55, 58])) {
  const result = run('wash', 1, kmh);
  console.log(JSON.stringify({steadyWashKmh: kmh, ...result}));
  assert(result.ok && result.lumps >= 3 && result.lumps <= 4, 'a steady Wash drive brings three or four lumps home');
}
console.log('PASS Night 1 Easy proof.');
