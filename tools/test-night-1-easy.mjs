// Easy child-pace proof, following the real car and the real ground. Memory only.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {childFor} from './water-easy-driver.mjs';
import {scablandsDriveAt} from '../src/world/scablands-regions.js';
import {worldPose} from '../src/arena/arena-floor.js';
import {night1BridgeLaneGoal} from '../src/world/jobs/night-1-combat.js';
const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const seedCount = Number(process.env.NIGHT_1_EASY_SEEDS ?? 10);
const difficulty = process.env.NIGHT_1_EASY_DIFFICULTY ?? 'easy';
function run(route, seed, steadyKmh = null) {
  const bridgeChoice = ['break-out', 'tip-half'].includes(route);
  const child = childFor(seed), duel = new Duel({seed, featureFlags: {'hidden-road': true, 'story-choices': true, arsenal: true, 'arsenal-wave3': true}});
  duel.state.wastelandGateDiscovered = true;
  const definition = night1Job(seed);
  const crossing = definition.steps.find(step => step.id === 'cross-bridge');
  if (bridgeChoice) {
    const escape = definition.steps.find(step => step.id === 'escape-bridge'), bank = escape.barriers[0].position;
    const heading = Math.atan2(escape.bridgeAsh.tx, escape.bridgeAsh.tz);
    // Play Clinker's existing introduction before the surround so both choices
    // inherit the real encounter's feud, with the same full pot and parked car.
    const greeting = definition.steps.find(step => step.id === 'bridge');
    definition.steps = [{...greeting, then: 'surround', carStart: {x: bank.x - Math.sin(heading) * 8,
      z: bank.z - Math.cos(heading) * 8, heading}}, ...definition.steps.filter(step => step !== greeting)];
  }
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', opponents: [], seed, cpuDifficulty: difficulty, job: definition}));
  let carried = null, elapsed = 0, lastDrive, watch, reverse = 0, grace = 0, side = 1;
  let nextFlame = 0, brokeOut = false;
  let fightGoal, nextDecision = 0, fightSeconds = 0;
  const sightings = [];
  let dangerMet = false, dangerCost = false;
  for (let tick = 0; tick < 1500 / DT; tick++) {
    const state = duel.state, w = state.arena.worldJob, job = w.job, step = job.steps[job.stepIndex];
    const here = bridgeChoice ? duel.course.groundAt(state.s, state.lateral) : null;
    const exit = crossing.path.at(-1).position, plan = crossing.bridgeAsh;
    const pastExit = here && (here.x - exit.x) * plan.tx + (here.z - exit.z) * plan.tz >= -14;
    if (!step || step.id === 'walk-hearth' || bridgeChoice && step.id === 'east-home' && pastExit) return {ok: carried !== false && w.night1.pot.lumps > 0 && (route !== 'break-out' || brokeOut), lumps: w.night1.pot.lumps, feud: w.night1.ledger.feud, elapsed,
      dangerMet, dangerCost, fightSeconds: w.riderFight?.elapsed ?? fightSeconds, ...(steadyKmh !== null ? {heat: w.night1.pot.ember, jolts: w.night1.pot.joltCount} : {})};
    if (['return-yard', 'bridge-lost', 'walk-bridge-home'].includes(step.id)) return {ok: false, step: step.id, lumps: w.night1.pot.lumps, feud: w.night1.ledger.feud, elapsed, dangerMet, dangerCost, fightSeconds, lastDrive,
      riders: state.opponents.map(car => ({armor: car.armor, phase: car.roadRider?.phase}))};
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
      let target = next.position;
      const ground = scablandsDriveAt(at.x, at.z);
      if (step.escape) {
        fightSeconds = job.stepState.elapsed ?? 0;
        const foes = state.opponents.filter(car => car.roadRider?.phase === 'fighting' && !car.combatWrecking)
          .map(car => worldPose(duel, car));
        sightings.push({at: elapsed, foes});
        while (sightings.length > 1 && sightings[1].at <= elapsed - child.seeLateSec) sightings.shift();
        if (elapsed >= nextDecision) {
          fightGoal = sightings[0].foes.toSorted((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0];
          nextDecision = elapsed + .6;
        }
        if (w.riderFight?.outcome !== 'won' && fightGoal) target = night1BridgeLaneGoal(step, at, fightGoal);
      }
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
        const bearing = wrap(Math.atan2(target.x - at.x, target.z - at.z) - worldPose(duel, state).heading);
        if (fightGoal && target === fightGoal && gap < 22 && Math.abs(bearing) < .45 &&
            elapsed >= nextFlame && duel.fireWeapon('flamethrower'))
          nextFlame = elapsed + 4 + child.seeLateSec;
        if (fightGoal && w.riderFight?.outcome !== 'won') kmh = Math.min(kmh, gap < 10 ? 8 : 25);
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
    const armor = state.armor, ashHit = job.stepState.bridgeAsh?.hitFall;
    duel.step(DT); elapsed += DT;
    if (route === 'east') {
      dangerMet ||= Boolean(w.night1.eastPursuit || job.stepState.bridgeAsh?.started);
      dangerCost ||= (job.stepState.bridgeAsh?.hitFall !== undefined && job.stepState.bridgeAsh.hitFall !== ashHit) ||
        (w.checkpointRoad?.id === 'night-1-east-pursuit' && state.armor < armor);
    } else if (route === 'wash') {
      dangerMet ||= Boolean(job.stepState.inSoftSand);
      dangerCost ||= job.stepState.bogSeconds > 0 || (w.checkpointRoad?.id === 'night-1-wash-pursuit' && state.armor < armor);
    } else if (route === 'boneyard') {
      dangerMet ||= Boolean(w.night1.scavengersSpawned);
      dangerCost ||= Boolean(w.waveZones?.['night-1-scavengers']?.raiders.some(raider => raider.tookLump));
    }
  }
  const w = duel.state.arena.worldJob; return {ok:false, step:w.job.steps[w.job.stepIndex]?.id, at:duel.course.groundAt(duel.state.s,duel.state.lateral), lumps:w.night1.pot.lumps, dangerMet, dangerCost, elapsed};
}
const acceptance = [];
for (const route of (process.env.NIGHT_1_EASY_ROUTE ? process.env.NIGHT_1_EASY_ROUTE.split(',') : ['east', 'wash', 'boneyard', 'break-out', 'tip-half'])) {
  const results = Array.from({length:seedCount}, (_, i) => run(route, i + 1));
  const wins = results.filter(r => r.ok).length;
  const met = results.filter(r => r.dangerMet).length, cost = results.filter(r => r.dangerCost).length;
  console.log(JSON.stringify({route,difficulty,wins,met,cost,total:seedCount,averageLumps: results.reduce((sum, result) => sum + result.lumps, 0) / seedCount,
    feuds: [...new Set(results.map(result => result.feud))], results}));
  if (seedCount === 10 && difficulty === 'easy' && ['east', 'wash', 'boneyard'].includes(route)) {
    if (met < 8) acceptance.push(route + ': danger met in ' + met + '/10, expected at least 8');
    if (cost < 3 || cost > 5) acceptance.push(route + ': danger cost in ' + cost + '/10, expected 3–5');
    if (wins < 6 || wins > 8) acceptance.push(route + ': red-fire arrival in ' + wins + '/10, expected 6–8');
  }
  if (['break-out', 'tip-half'].includes(route)) assert(results.every(result => result.feud === 'Raiding'), 'both bridge answers keep the feud from Clinker seeing the pot');
  if (route === 'break-out' && difficulty === 'easy') {
    assert(wins / seedCount >= .6 && wins / seedCount <= .7, 'break-out: about six in ten declared Easy profiles win');
    assert(results.filter(r => r.ok).every(r => r.fightSeconds >= 50 && r.fightSeconds <= 75), 'winning takes about a minute');
  } else if (difficulty === 'easy') assert(wins / seedCount >= .6, route + ': at least six in ten Easy child-pace drives bring red fire home');
}
for (const kmh of (process.env.NIGHT_1_EASY_ROUTE ? [] : [52, 55, 58])) {
  const result = run('wash', 1, kmh);
  console.log(JSON.stringify({steadyWashKmh: kmh, ...result}));
  assert(result.ok && result.lumps >= 3 && result.lumps <= 4, 'a steady Wash drive brings three or four lumps home');
}
assert.deepEqual(acceptance, [], 'Night 1 road risk acceptance');
console.log('PASS Night 1 Easy proof.');
