// Easy child-pace proof, following the real car and the real ground. Memory only.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {enterNight1, night1Job} from '../src/world/jobs/night-1.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {createFighter, FIGHTER_STEP_SECONDS, stepFighter} from '../src/onfoot.js';
import {FOOT_FIGHT_RULE as FIGHT, footFightGap} from '../src/world/jobs/foot-fight-rule.js';
import {NIGHT_2_SITES as town} from '../src/world/jobs/night-2-sites.js';
import {childFor} from './water-easy-driver.mjs';
import {scablandsDriveAt} from '../src/world/scablands-regions.js';
import {worldPose} from '../src/arena/arena-floor.js';
import {activeNight1RiderWarning, eastRiderAtStation, night1BridgeLaneGoal} from '../src/world/jobs/night-1-combat.js';
import {NIGHT_1_ROAD_RISK, nearNight1Sand} from '../src/world/jobs/night-1-rule.js';
import {bridgeAshFall} from '../src/world/jobs/ember-rule.js';
import {RIDER_RULE} from '../src/world/jobs/rider-rule.js';
const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const configuredSeeds = process.env.NIGHT_1_EASY_SEEDS;
const seedCount = Number(configuredSeeds ?? 10);
const difficulty = process.env.NIGHT_1_EASY_DIFFICULTY ?? 'easy';
const hardRiders = process.argv.includes('--hard-riders');
function run(route, seed, steadyKmh = null, driver = 'plain', level = difficulty) {
  const responsive = driver !== 'plain';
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
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', opponents: [], seed, cpuDifficulty: level, job: definition}));
  let carried = null, elapsed = 0, lastDrive, watch, reverse = 0, grace = 0, side = 1;
  let nextFlame = 0, brokeOut = false;
  let fightGoal, nextDecision = 0, fightSeconds = 0;
  const sightings = [];
  let dangerMet = false, dangerCost = false;
  let dangerArmor = 0, nextResponse = 0, response = {};
  const notices = [], lumpHistory = [];
  const safety = [];
  let ashMet = false, riderMet = false, sheetHits = 0;
  let ashWarning, lastFall;
  const measurements = {wreck: {seconds: 0, speedSum: 0, min: Infinity, max: 0, slowest: null, bins: {}},
    chase: {seconds: 0, speedSum: 0, min: Infinity, max: 0, cleanLongest: 0}, scavengers: {},
    ashHits: 0, ashWarningsAtHits: [], bogs: 0, grabs: 0, pursuitHeat: 0, pursuitArmor: 0,
    noticeableArmor: duel.state.maxArmor / 4, riderWarnings: {ram: 0, crossbow: 0, 'ash-sack': 0},
    riderResponses: 0, riderBrakeFrames: 0, riderSteerFrames: 0,
    riderStations: [], riderCrossbowShots: 0, riderRamHits: 0,
    riderImpacts: Object.fromEntries(['ram', 'bolt', 'sack', 'touch'].map(kind => [kind, {hits: 0, heat: 0, cost: false}]))};
  const station = hardRiders ? {chaseFrames: 0, slowFrames: 0, riderFrames: 0, stationFrames: 0,
    aheadFrames: 0, overspeedFrames: 0} : null;
  if (station) measurements.station = station;
  duel.onChange((state, event) => {
    if (event.night1RiderWarning) measurements.riderWarnings[event.night1RiderWarning.kind]++;
    if (event.weaponFired === 'crossbow' && event.actor?.roadRider?.eastPursuit) measurements.riderCrossbowShots++;
    if (event.combatRamHit && event.victimIndex === -1 && event.armorRemoved > 0 &&
        state.opponents[event.attackerIndex]?.roadRider?.eastPursuit) measurements.riderRamHits++;
    const sack = event.riderAsh, world = state.arena?.worldJob;
    if (sack && world?.checkpointRoad?.id === 'night-1-east-pursuit' && world.riderFight.riders.includes(sack.ownerId)) {
      const player = worldPose(duel, state);
      if (Math.hypot(player.x - sack.position.x, player.z - sack.position.z) <= RIDER_RULE.ashRadius)
        measurements.riderImpacts.sack.hits++;
    }
  });
  const answeredTells = new Set();
  let riderReply;
  for (let tick = 0; tick < 1500 / DT; tick++) {
    const state = duel.state, w = state.arena.worldJob, job = w.job, step = job.steps[job.stepIndex];
    const here = bridgeChoice ? duel.course.groundAt(state.s, state.lateral) : null;
    const exit = crossing.path.at(-1).position, plan = crossing.bridgeAsh;
    const pastExit = here && (here.x - exit.x) * plan.tx + (here.z - exit.z) * plan.tz >= -14;
    if (!step || step.id === 'walk-hearth' || bridgeChoice && step.id === 'east-home' && pastExit) return {ok: carried !== false && w.night1.pot.lumps > 0 && (route !== 'break-out' || brokeOut), lumps: w.night1.pot.lumps, feud: w.night1.ledger.feud, elapsed,
      dangerMet, dangerCost, ashMet, riderMet, sheetHits, safety, measurements, heat: w.night1.pot.ember,
      fightSeconds: w.riderFight?.elapsed ?? fightSeconds, ...(steadyKmh !== null ? {jolts: w.night1.pot.joltCount} : {})};
    if (['return-yard', 'bridge-lost', 'walk-bridge-home'].includes(step.id)) return {ok: false, step: step.id, lumps: w.night1.pot.lumps, feud: w.night1.ledger.feud, elapsed, dangerMet, dangerCost, ashMet, riderMet, sheetHits, safety, measurements, fightSeconds, lastDrive,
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
      if (step.scavengers && Math.hypot(at.x - step.scavengers.x, at.z - step.scavengers.z) <= 100) {
        const m = measurements.wreck;
        m.seconds += DT; m.speedSum += speed * DT; m.max = Math.max(m.max, speed);
        if (speed < m.min) {m.min = speed; m.slowest = {x: at.x, z: at.z, index};}
        const bin = Math.round(Math.hypot(at.x - step.scavengers.x, at.z - step.scavengers.z) / 10) * 10;
        const b = m.bins[bin] ??= {seconds: 0, speedSum: 0}; b.seconds += DT; b.speedSum += speed * DT;
      }
      if (w.checkpointRoad?.id === 'night-1-east-pursuit' && state.opponents.some(c => c.roadRider?.phase === 'fighting')) {
        const m = measurements.chase;
        m.seconds += DT; m.speedSum += speed * DT; m.min = Math.min(m.min, speed); m.max = Math.max(m.max, speed);
        m.cleanLongest = Math.max(m.cleanLongest, w.riderFight?.cleanRun ?? 0);
        if (station) {
          const slow = w.riderFight.slowSeconds >= NIGHT_1_ROAD_RISK.pursuit.slowSeconds;
          const player = worldPose(duel, state);
          station.chaseFrames++;
          if (slow) station.slowFrames++;
          for (const rider of state.opponents) {
            if (!rider.roadRider?.eastPursuit || rider.roadRider.phase !== 'fighting' || rider.roadRider.approach) continue;
            const pose = worldPose(duel, rider);
            station.riderFrames++;
            if (eastRiderAtStation(duel, rider)) station.stationFrames++;
            if ((pose.x - player.x) * Math.sin(player.heading) + (pose.z - player.z) * Math.cos(player.heading) > 1)
              station.aheadFrames++;
            if (rider.speedMph - state.speedMph > 5) station.overspeedFrames++;
          }
        }
        for (const rider of state.opponents) {
          if (!rider.roadRider?.eastPursuit || rider.roadRider.phase !== 'fighting' ||
              measurements.riderStations.includes(rider.arenaId)) continue;
          if (eastRiderAtStation(duel, rider)) measurements.riderStations.push(rider.arenaId);
        }
      }
      for (const r of w.waveZones?.['night-1-scavengers']?.raiders ?? []) {
        const m = measurements.scavengers[r.id] ??= {closest: Infinity, longest: 0};
        m.closest = Math.min(m.closest, Math.hypot(r.x - at.x, r.z - at.z));
        m.longest = Math.max(m.longest, r.grabTime ?? 0);
      }
      if (step.bridgeAsh) {
        const warning = bridgeAshFall(job.stepState.bridgeAsh, step.bridgeAsh);
        if (warning?.warning && warning.fall !== lastFall) {
          lastFall = warning.fall;
          ashWarning = {x: at.x, z: at.z, speed, fall: warning.fall,
            along: (warning.x - at.x) * warning.tx + (warning.z - at.z) * warning.tz};
        }
      }
      if (responsive) {
        const warningRider = route === 'east' && activeNight1RiderWarning(state);
        const riderTell = warningRider ? {point: worldPose(duel, warningRider), id: warningRider.arenaId,
          releaseAt: warningRider.roadRider.attack.releaseAt} : null;
        notices.push({at: elapsed, sand: nearNight1Sand(step, at) && !job.stepState.passedSand,
          pursuit: Boolean(w.night1.eastPursuit), scavengers: Boolean(w.night1.scavengersSpawned), riderTell,
          ash: step.bridgeAsh ? bridgeAshFall(job.stepState.bridgeAsh, step.bridgeAsh) : null,
        });
        while (notices.length > 1 && notices[1].at <= elapsed - child.seeLateSec) notices.shift();
        if (elapsed >= nextResponse && elapsed - notices[0].at >= child.seeLateSec) {
          response = notices[0]; nextResponse = elapsed + .6;
        }
        const tell = response.riderTell;
        if (tell && state.stageTimeSec < tell.releaseAt) {
          const tellId = tell.id + ':' + tell.releaseAt;
          if (!answeredTells.has(tellId) && (driver === 'brake' || state.stageTimeSec >= (riderReply?.until ?? 0))) {
            const heading = worldPose(duel, state).heading;
            const across = (tell.point.x - at.x) * Math.cos(heading) - (tell.point.z - at.z) * Math.sin(heading);
            riderReply = driver === 'brake'
              ? {until: Math.max(tell.releaseAt, riderReply?.until ?? 0)}
              : {until: state.stageTimeSec + .25, steer: across >= 0 ? 1 : -1};
            measurements.riderResponses++;
            answeredTells.add(tellId);
          }
        }
      }
      const passage = step.scavengers;
      if (responsive && response.scavengers && passage) {
        const forward = (at.x - passage.x) * passage.tx + (at.z - passage.z) * passage.tz;
        if (forward < 8 && forward > -65)
          target = {x: passage.x + passage.tx * 18 - passage.tz * 3.4,
            z: passage.z + passage.tz * 18 + passage.tx * 3.4};
      }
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
      let leaveAsh = false;
      if (responsive) {
        if (response.sand) kmh = 55;
        if (response.pursuit) kmh = Math.max(kmh, 95);
        if (response.scavengers) kmh = Math.max(kmh, 65);
        if (step.bridge && response.ash) {
          const ash = response.ash;
          const ahead = (ash.x - at.x) * step.bridgeAsh.exitX + (ash.z - at.z) * step.bridgeAsh.exitZ;
          // Wait before a warned patch. Inside it, leave at the deck's safe speed.
          leaveAsh = ash.warning && Math.abs(ahead) <= ash.halfLength;
          if (ahead > ash.halfLength + 3 && ahead < ash.halfLength + 25 && ash.warning)
            kmh = 0;
        }
      }
      if (next.radius <= 12 && gap < 25) kmh = Math.min(kmh, 14);
      if (step.bridge && gap < 20) kmh = Math.min(kmh, 18);
      if (leaveAsh) kmh = 40;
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
      const answering = state.stageTimeSec < (riderReply?.until ?? 0) - 1e-9;
      const braking = answering && driver === 'brake';
      const steering = answering && driver === 'steer';
      if (braking) {
        // A deliberate stop on the horn must not arm the stuck-car reverse.
        watch = null;
        reverse = 0;
      } else if (reverse > 0) reverse -= DT;
      else if (grace > 0) {grace -= DT; watch = null;}
      else if (!stopping && gap > 8) {
        watch ??= {x: at.x, z: at.z, at: elapsed};
        if (elapsed - watch.at >= 1 + child.seeLateSec) {
          if (Math.hypot(at.x - watch.x, at.z - watch.z) < 1.2) {reverse = 1.5; grace = 1.5; side *= -1;}
          watch = null;
        }
      }
      const roadSteer = Math.max(-1, Math.min(1, -turn * 2));
      if (braking) measurements.riderBrakeFrames++;
      if (steering) measurements.riderSteerFrames++;
      if (reverse > 0 && !answering) duel.setInput({throttle: 0, brake: 1, steer: side, boost: false, interact: false});
      else duel.setInput({throttle: !braking && !stopping && speed < kmh ? 1 : 0,
        brake: braking || !steering && (stopping || speed > kmh + 4) ? 1 : 0,
        steer: steering ? riderReply.steer : roadSteer, boost: false, interact: false});
      carried = true;
    }
    const armor = state.armor, ashHit = job.stepState.bridgeAsh?.hitFall;
    const before = {...w.night1.pot}, wasBogged = job.stepState.bogSeconds > 0;
    const takes = w.waveZones?.['night-1-scavengers']?.raiders.filter(r => r.tookLump).length ?? 0;
    const holding = new Set(w.waveZones?.['night-1-scavengers']?.raiders.filter(r => r.grabTime > 0).map(r => r.id));
    const hadSheetHit = w.night1.wreckSheet?.hit;
    const eastPursuit = w.checkpointRoad?.id === 'night-1-east-pursuit';
    const previousContacts = eastPursuit ? new Set(duel._combatRamIncidents) : null;
    duel.step(DT); elapsed += DT;
    const pot = w.night1.pot, driving = step.kind === 'night-1-drive';
    const after = w.job.stepState;
    const ashCost = after.bridgeAsh?.hitFall !== undefined && after.bridgeAsh.hitFall !== ashHit;
    const bogCost = !wasBogged && after.bogSeconds > 0;
    const grabCount = Math.max(0, (w.waveZones?.['night-1-scavengers']?.raiders.filter(r => r.tookLump).length ?? 0) - takes);
    const grabCost = grabCount > 0;
    const grabStarts = w.waveZones?.['night-1-scavengers']?.raiders.some(r => r.grabTime > 0 && !holding.has(r.id));
    const pursuit = ['night-1-east-pursuit', 'night-1-wash-pursuit'].includes(w.checkpointRoad?.id);
    const player = state.arena.participants.find(actor => actor.id === 'player');
    const riderHit = pursuit && player?.lastHitAt === state.stageTimeSec &&
      w.riderFight?.riders.includes(player.lastHitBy);
    if (riderHit) dangerArmor += Math.max(0, armor - state.armor);
    const heatLoss = (before.lumps - pot.lumps) * 100 + before.ember - pot.ember;
    const newTouch = eastPursuit && state.opponents.some((rider, index) =>
      rider.roadRider?.eastPursuit && duel._combatRamIncidents.has('-1:' + index) && !previousContacts.has('-1:' + index));
    const attack = w.night1EastAttack?.at === state.stageTimeSec ? w.night1EastAttack.kind : null;
    const source = attack ?? (newTouch ? 'touch' : null);
    if (source) {
      const impact = measurements.riderImpacts[source];
      impact.hits++;
      if (pot.joltCount > before.joltCount && !ashCost) {
        impact.heat += heatLoss;
        impact.cost ||= pot.lumps < before.lumps || heatLoss >= 10;
      }
    }
    if (ashCost) {
      measurements.ashHits++;
      measurements.ashWarningsAtHits.push(ashWarning);
    }
    const sheetHit = !hadSheetHit && w.night1.wreckSheet?.hit;
    if (sheetHit) sheetHits++;
    if (bogCost) measurements.bogs++;
    measurements.grabs += grabCount;
    if (pursuit) {
      measurements.pursuitArmor = dangerArmor;
      if ((riderHit || newTouch) && !ashCost && heatLoss >= 10) measurements.pursuitHeat += heatLoss;
    }
    const dangerEvent = ashCost || bogCost || sheetHit || grabCost ||
      (riderHit || newTouch) && (state.armor < armor || heatLoss >= 10);
    dangerCost ||= driving && (grabStarts && pot.lumps < before.lumps ||
      dangerEvent && (pot.lumps < before.lumps || heatLoss >= 10) || dangerArmor >= state.maxArmor / 4);
    if (driving) {
      // Each scavenger's take is a separate event. Clinker's confiscation on
      // losing the break-out is its existing scripted ending, not a road hit.
      const confiscated = w.job.steps[w.job.stepIndex]?.id === 'bridge-lost';
      if (!confiscated && before.lumps - pot.lumps - grabCount > 1)
        safety.push({at: elapsed, lost: before.lumps - pot.lumps});
      lumpHistory.push({at: elapsed - DT, lumps: before.lumps});
      while (lumpHistory.length && lumpHistory[0].at <= elapsed - 10) lumpHistory.shift();
      if (!pot.lumps && lumpHistory.some(p => p.lumps >= 3)) safety.push({at: elapsed, collapse: true});
    }
    if (route === 'east') {
      ashMet ||= Boolean(after.bridgeAsh?.started);
      riderMet ||= Boolean(w.night1.eastPursuit);
      dangerMet ||= ashMet || riderMet;
    } else if (route === 'wash') {
      dangerMet ||= Boolean(after.inSoftSand);
    } else if (route === 'boneyard') {
      dangerMet ||= Boolean(w.night1.scavengersSpawned);
    }
  }
  const w = duel.state.arena.worldJob; return {ok:false, step:w.job.steps[w.job.stepIndex]?.id, at:duel.course.groundAt(duel.state.s,duel.state.lateral), lumps:w.night1.pot.lumps, dangerMet, dangerCost, safety, elapsed};
}
function measureEastRiders(level, driver) {
  const total = 10;
  const drives = Array.from({length: total}, (_, i) => run('east', i + 1, null, driver, level));
  assert(drives.every(drive => drive.measurements), level + ' ' + driver + ' drives must reach a terminal road outcome');
  const sum = pick => drives.reduce((count, drive) => count + pick(drive), 0);
  const warnings = Object.fromEntries(['ram', 'crossbow', 'ash-sack'].map(kind =>
    [kind, sum(drive => drive.measurements.riderWarnings[kind])]));
  const station = Object.fromEntries(Object.keys(drives[0].measurements.station).map(key =>
    [key, sum(drive => drive.measurements.station[key])]));
  const row = {level, driver, ...warnings, horns: Object.values(warnings).reduce((a, b) => a + b, 0),
    lumps: sum(drive => drive.lumps), arrivals: drives.filter(drive => drive.ok).length,
    elapsed: sum(drive => drive.elapsed) / total, station,
    unsafe: drives.filter(drive => drive.safety.length).length,
    boltHeat: Math.round(sum(drive => drive.measurements.riderImpacts.bolt.heat)),
    ramHeat: Math.round(sum(drive => drive.measurements.riderImpacts.ram.heat)),
    boltHits: sum(drive => drive.measurements.riderImpacts.bolt.hits),
    ramHits: sum(drive => drive.measurements.riderImpacts.ram.hits),
    seeds: drives.map(drive => ({horns: drive.measurements.riderWarnings, lumps: drive.lumps, arrived: drive.ok}))};
  console.log(JSON.stringify(row));
  return row;
}

const acceptance = [];
const routes = hardRiders ? [] :
  process.env.NIGHT_1_EASY_ROUTE?.split(',') ?? ['east', 'wash', 'boneyard', 'break-out', 'tip-half', 'lamp'];
for (const route of routes.filter(route => route !== 'lamp')) {
  const results = Array.from({length:seedCount}, (_, i) => run(route, i + 1));
  const wins = results.filter(r => r.ok).length;
  const met = results.filter(r => r.dangerMet).length, cost = results.filter(r => r.dangerCost).length;
  console.log(JSON.stringify({route,difficulty,wins,met,cost,total:seedCount,averageLumps: results.reduce((sum, result) => sum + result.lumps, 0) / seedCount,
    feuds: [...new Set(results.map(result => result.feud))], results}));
  if (seedCount === 10 && difficulty === 'easy' && ['east', 'wash', 'boneyard'].includes(route)) {
    if (met < 8) acceptance.push(route + ': danger met in ' + met + '/10, expected at least 8');
    if (cost < 5) acceptance.push(route + ': danger cost in ' + cost + '/10, expected at least 5');
    if (wins < 6) acceptance.push(route + ': red-fire arrival in ' + wins + '/10, expected at least 6');
  }
  if (['break-out', 'tip-half'].includes(route)) assert(results.every(result => result.feud === 'Raiding'), 'both bridge answers keep the feud from Clinker seeing the pot');
  if (route === 'break-out' && difficulty === 'easy') {
    assert(wins / seedCount >= .6 && wins / seedCount <= .7, 'break-out: about six in ten declared Easy profiles win');
    assert(results.filter(r => r.ok).every(r => r.fightSeconds >= 50 && r.fightSeconds <= 75), 'winning takes about a minute');
  } else if (difficulty === 'easy') assert(wins / seedCount >= .6, route + ': at least six in ten Easy child-pace drives bring red fire home');
  if (results.some(r => r.safety.length)) acceptance.push(route + ': unsafe lump loss');
  if (['east', 'wash', 'boneyard'].includes(route)) {
    const driver = route === 'east' ? 'brake' : 'responsive';
    const careful = Array.from({length: seedCount}, (_, i) => run(route, i + 1, null, driver));
    const wins = careful.filter(r => r.ok).length, cost = careful.filter(r => r.dangerCost).length;
    const lumpDifference = (careful.reduce((sum, r) => sum + r.lumps, 0) -
      results.reduce((sum, r) => sum + r.lumps, 0)) / seedCount;
    console.log(JSON.stringify({route, driver, wins, cost, met: careful.filter(r => r.dangerMet).length,
      total: seedCount, plainMinusResponsive: -lumpDifference, averageLumps: careful.reduce((sum, r) => sum + r.lumps, 0) / seedCount, results: careful}));
    if (seedCount === 10 && difficulty === 'easy') {
      if (lumpDifference < .5) acceptance.push(route + ': responsive drivers brought home ' + lumpDifference +
        ' more lumps on average, expected at least 0.5');
      if (cost > 2) acceptance.push(route + ': responsive cost in ' + cost + '/10, expected at most 2');
      if (wins < 9) acceptance.push(route + ': responsive red-fire arrival in ' + wins + '/10, expected at least 9');
    }
    if (route === 'east') {
      const steering = Array.from({length: seedCount}, (_, i) => run(route, i + 1, null, 'steer'));
      console.log(JSON.stringify({route, driver: 'steer', total: seedCount, wins: steering.filter(r => r.ok).length,
        met: steering.filter(r => r.dangerMet).length, cost: steering.filter(r => r.dangerCost).length,
        averageLumps: steering.reduce((sum, r) => sum + r.lumps, 0) / seedCount, results: steering}));
      for (const [driver, drives] of [['plain', results], ['brake', careful], ['steer', steering]]) {
        for (const [danger, metKey, costAt] of [
          ['ash', 'ashMet', m => m.ashHits > 0],
          ['riders', 'riderMet', m => m.pursuitHeat >= 10 || m.pursuitArmor >= m.noticeableArmor],
        ]) {
          console.log(JSON.stringify({route, danger, driver, met: drives.filter(r => r[metKey]).length,
            cost: drives.filter(r => r.measurements && costAt(r.measurements)).length, wins: drives.filter(r => r.ok).length}));
        }
        const impacts = Object.fromEntries(['ram', 'bolt', 'sack', 'touch'].map(kind => {
          const sources = drives.map(r => r.measurements?.riderImpacts[kind]).filter(Boolean);
          return [kind, {hits: sources.reduce((sum, r) => sum + r.hits, 0),
            heat: Math.round(sources.reduce((sum, r) => sum + r.heat, 0) * 10) / 10,
            cost: sources.filter(r => r.cost).length}];
        }));
        console.log(JSON.stringify({route, driver, impacts}));
      }
    }
    if (careful.some(r => r.safety.length)) acceptance.push(route + ': responsive unsafe lump loss');
  }
}
for (const kmh of (hardRiders || process.env.NIGHT_1_EASY_ROUTE ? [] : [52, 55, 58])) {
  const result = run('wash', 1, kmh);
  console.log(JSON.stringify({steadyWashKmh: kmh, ...result}));
  assert(result.ok && result.lumps >= 3 && result.lumps <= 4, 'a steady Wash drive brings three or four lumps home');
}
// Start at the hearth as the company arrives. Use the open alleys from the
// walking proof, ordinary foot movement and the same fire press a player uses.
function defendLamp(seed, cpuDifficulty) {
  const child = childFor(seed);
  const duel = new Duel({seed, featureFlags: {'hidden-road': true, 'story-choices': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42',
    opponents: [], seed, cpuDifficulty, job: night1Job(seed)}));
  const state = duel.state, world = state.arena.worldJob;
  const {job, night1} = world;
  night1.ledger.feud = 'Raiding';
  night1.ledger.marks.push('ash-saw-pot');
  job.stepIndex = job.steps.findIndex(step => step.id === 'light-gate');
  enterNight1(world);
  const step = job.steps[job.stepIndex], hearth = step.hearth.position, lamp = step.places[0].position;
  const gate = town.gate, shift = (p, x, z) => ({x: p.x + x, y: p.y ?? 0, z: p.z + z});
  const route = [hearth, shift(hearth, 0, 4), shift(gate, 45, -32), shift(gate, 0, -32), shift(lamp, -1.75, 0)];
  const pose = duel.course.nearest(hearth.x, hearth.z);
  const fighter = createFighter(duel.course, state, pose);
  Object.assign(fighter, hearth, {s: pose.s, lateral: pose.lateral, groundY: hearth.y});
  Object.assign(state, {status: 'racing', onFoot: true, fighter, fighterInput: {}});

  const substeps = 6, frame = substeps * FIGHTER_STEP_SECONDS;
  let waypoint = 1, retreating = false, nextSwing = 0;
  let respawns = fighter.respawns, retreats = 0;
  for (let elapsed = 0; elapsed <= FIGHT.lamp.deadline + frame; elapsed += frame) {
    const current = world.job.stepState;
    if (!fighter.knockedDown && !retreating && (fighter.health < fighter.maxHealth / 3 ||
        current.brandsUsed > 0 && !(current.brandSeconds > 0))) {
      retreating = true;
      waypoint = Math.max(0, waypoint - 1);
      retreats++;
    }
    if (footFightGap(fighter, hearth) <= 2.8 && fighter.health >= fighter.maxHealth * .9 && current.brandSeconds > 0) {
      retreating = false;
      waypoint = Math.max(1, waypoint);
    }
    if (retreating && waypoint > 0 && footFightGap(fighter, route[waypoint]) <= .35) waypoint--;
    if (!retreating && waypoint < route.length - 1 && footFightGap(fighter, route[waypoint]) <= .35) waypoint++;
    const nearest = !retreating && waypoint === route.length - 1 &&
      world.actors.filter(foe => foe.footFightKind && foe.health > 0).sort((a, b) =>
        footFightGap(a, fighter) - footFightGap(b, fighter))[0];
    const target = nearest || route[waypoint];
    const range = footFightGap(fighter, target);
    const fire = Boolean(nearest && current.brandSeconds > 0 && range <= FIGHT.brand.reach && elapsed >= nextSwing);
    if (fire) nextSwing = elapsed + FIGHT.brand.cooldown + child.seeLateSec;
    const yaw = Math.atan2(target.x - fighter.x, target.z - fighter.z);
    const stop = nearest ? FIGHT.kinds[nearest.footFightKind].reach * .85 : .2;
    duel.setFighterInput({fire});
    for (let tick = 0; tick < substeps; tick++) stepFighter(duel.course, state, fighter,
      {lookX: -wrap(yaw - fighter.yaw) / .0022, forward: range > stop ? child.arenaPace * .5 : 0, analogRun: false});
    stepWorldJob(duel, frame);
    if (fighter.respawns > respawns) {
      respawns = fighter.respawns;
      waypoint = 0;
    }
    const ending = world.job.events.find(event => event.type === 'night1Lamp');
    if (ending) {
      const carried = ending.carried === true;
      // A dark lamp at dawn was either never lit or put out again by the smotherer.
      const smothered = !ending.held && !carried && (Boolean(current.lastLamp) ||
        world.job.events.some(event => event.type === 'lampSmothered'));
      return {held: ending.held, carried, smothered, retreats};
    }
  }
  throw Error('A started lamp fight always ends by dawn.');
}

if (routes.includes('lamp')) {
  const total = configuredSeeds === undefined ? 100 : Math.max(seedCount, 40);
  const results = Object.fromEntries(['easy', 'medium'].map(level =>
    [level, Array.from({length: total}, (_, i) => defendLamp(i + 1, level))]));
  const wins = level => results[level].filter(result => result.held).length;
  const outcomes = Object.fromEntries(Object.entries(results).map(([difficulty, fights]) => [difficulty, {
    held: wins(difficulty),
    clockLosses: fights.filter(fight => !fight.held && !fight.carried && !fight.smothered).length,
    smothererLosses: fights.filter(fight => fight.smothered).length,
    knockouts: fights.filter(fight => fight.carried).length,
  }]));
  console.log(JSON.stringify({lamp: {easy: wins('easy'), medium: wins('medium'), total}, outcomes,
    easyRetreats: results.easy.filter(result => result.retreats > 0).length, easyKnockouts: outcomes.easy.knockouts}));
  assert(wins('easy') / total >= .5 && wins('easy') / total <= .7, 'the Easy lamp is held 50 to 70 times in 100');
  assert(wins('medium') < wins('easy'), 'the same player holds the Medium lamp less often');
}

if (hardRiders) {
  const medium = measureEastRiders('medium', 'plain');
  const hard = measureEastRiders('hard', 'plain');
  const brake = measureEastRiders('hard', 'brake');
  const failures = [];
  if (hard.horns < medium.horns) failures.push('Hard plain must hear at least as many horns as Medium plain');
  if (hard.lumps >= medium.lumps) failures.push('Hard plain must keep fewer lumps than Medium plain');
  if (hard.arrivals < 3 || hard.arrivals > 8) failures.push('Hard plain must reach the gate in 3–8 of 10 drives');
  if (brake.lumps <= hard.lumps) failures.push('Braking at horns on Hard must keep more lumps than plain driving');
  if (hard.unsafe || brake.unsafe) failures.push('Hard East drives must preserve the existing lump-loss safety bound');
  assert.deepEqual(failures, [], 'Night 1 Hard rider acceptance');
  console.log('PASS Night 1 Hard rider proof.');
} else {
  assert.deepEqual(acceptance, [], 'Night 1 road risk acceptance');
  console.log('PASS Night 1 Easy proof.');
}
