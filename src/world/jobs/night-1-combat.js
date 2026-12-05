import {NIGHT_1_RIDER_WARNING_SECONDS, RIDER_RULE} from './rider-rule.js';
import {NIGHT_1_ROAD_RISK} from './night-1-rule.js';
import {MPH_TO_KMH} from './ember-rule.js';

export const NIGHT_1_RIDER_WARNING = 'A rider is swinging in. Brake or steer away.';
// The horn's words fit the attack. Braking answers all three. Steering clears a ram and a thrown sack,
// but a bolt is steered onto the car, so its line names the one answer that works.
const NIGHT_1_RIDER_WARNINGS = Object.freeze({
  crossbow: 'A rider is aiming a crossbow. Brake hard.',
  'ash-sack': 'A rider is about to throw ash. Steer away.',
});
export const night1RiderWarningLine = kind => NIGHT_1_RIDER_WARNINGS[kind] ?? NIGHT_1_RIDER_WARNING;
export {NIGHT_1_RIDER_WARNING_SECONDS};
export const NIGHT_1_RIDER_ARRIVAL_LINE = 'Two Ash riders are ahead. Keep moving or fight them off.';

// The live Night 1 job owns these targets. The car's usual combat rules can
// query them without knowing about conversations, the pot or the road choice.
export function night1Combat(duel) {
  const arena = duel.state?.arena;
  const world = arena?.mode === 'world-job' && arena.worldJob;
  return world?.night1 && !world.settled && !arena.result &&
    duel.featureFlags?.enabled('story-choices') === true ? world : null;
}

export function eastRiderAtStation(duel, car, target = duel.state) {
  const player = duel.course.worldAt(target.s, target.lateral);
  const rider = duel.course.worldAt(car.s, car.lateral);
  const heading = player.heading + (target.headingError || 0);
  const dx = rider.x - player.x, dz = rider.z - player.z;
  return Math.hypot(dx, dz) <= NIGHT_1_ROAD_RISK.pursuit.stationMetres &&
    dx * Math.sin(heading) + dz * Math.cos(heading) <= 1;
}

export function eastRiderMayWarn(duel, car, target = duel.state) {
  const slowSeconds = duel.state.arena?.worldJob?.riderFight?.slowSeconds ?? 0;
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  if (slowSeconds >= pursuit.slowSeconds) {
    const player = duel.course.worldAt(target.s, target.lateral);
    const rider = duel.course.worldAt(car.s, car.lateral);
    return Math.hypot(rider.x - player.x, rider.z - player.z) <= pursuit.slowAttackMetres;
  }
  return eastRiderAtStation(duel, car, target);
}

export function warnNight1RiderAttack(duel, car, kind, at, side, aim = null) {
  const rider = car.roadRider;
  const state = duel.state, now = state.stageTimeSec;
  if (rider.phase !== 'fighting' || rider.approach || rider.attack || now < (rider.restUntil ?? 0)) return false;
  if (state.opponents.some(other => other !== car && other.roadRider?.eastPursuit && other.roadRider.attack))
    return false;
  const releaseAt = now + NIGHT_1_RIDER_WARNING_SECONDS;
  const player = duel.state;
  const lane = duel.course.worldAt(player.s, player.lateral);
  const driverHeading = lane.heading + (player.headingError || 0);
  const riderHeading = at.heading + (car.headingError || 0);
  const travel = Math.cos(riderHeading - driverHeading) >= 0 ? driverHeading : driverHeading + Math.PI;
  const across = (at.x - lane.x) * Math.cos(travel) - (at.z - lane.z) * Math.sin(travel);
  // An inward-pointing rider still has to move away from the driver's lane.
  const away = Math.sign(across) || side;
  const attack = {kind, releaseAt, aim, speedMph: Math.abs(player.speedMph)};
  if (kind === 'ram') {
    const swing = away * duel._vehicleSpec(car).halfWidth;
    Object.assign(attack, {endAt: releaseAt + NIGHT_1_ROAD_RISK.pursuit.ramSeconds,
      windup: {
        x: at.x + Math.cos(travel) * swing, z: at.z - Math.sin(travel) * swing, heading: travel}});
  } else {
    attack.heading = travel + away * RIDER_RULE.swerveRadians / 5;
    attack.shot = duel.state.combat.aiShot;
  }
  rider.attack = attack;
  car.arenaTellSec = NIGHT_1_RIDER_WARNING_SECONDS;
  const chapter = night1Combat(duel)?.night1;
  if (chapter) delete chapter.eastRiderAnnouncementUntil;
  duel.emit({arenaTell: {id: car.arenaId, targetId: rider.targetId, cue: 'night.one.rider.warning',
    seconds: NIGHT_1_RIDER_WARNING_SECONDS, position: at}, night1RiderWarning: {rider: car.arenaId, kind, releaseAt}});
  return true;
}

export function eastRiderBraked(target, attack) {
  const {brakeAtKmh, brakeSpeedRatio} = NIGHT_1_ROAD_RISK.pursuit;
  return attack.speedMph * MPH_TO_KMH >= brakeAtKmh &&
    Math.abs(target.speedMph) < attack.speedMph * brakeSpeedRatio;
}

export function finishNight1RiderAttack(duel, car) {
  const rider = car.roadRider;
  delete rider.attack;
  rider.restUntil = duel.state.stageTimeSec + NIGHT_1_ROAD_RISK.pursuit.riderRestSeconds;
  car.arenaTellSec = 0;
}

export function activeNight1RiderWarning(state) {
  if (state.onFoot || state.arena?.worldJob?.checkpointRoad?.id !== 'night-1-east-pursuit') return null;
  return state.opponents?.find(car => car.roadRider?.eastPursuit && car.roadRider.phase === 'fighting' &&
    !car.combatWrecking && car.roadRider.attack?.releaseAt > state.stageTimeSec) ?? null;
}

export function noteNight1BrakeSuccess(duel, kind, flight = null) {
  const world = night1Combat(duel);
  if (world?.checkpointRoad?.id !== 'night-1-east-pursuit') return;
  const now = duel.state.stageTimeSec;
  const text = kind === 'bolt' ? 'You braked in time and the bolt went over the car.'
    : 'You braked in time and the rider swung past.';
  world.night1.brakeFeedback = {text, until: now + 2};
  if (flight) world.brakeBoltTrail = {...flight, until: now + .65};
}

export function noteNight1EastAttack(duel, kind) {
  const world = night1Combat(duel);
  if (world?.checkpointRoad?.id === 'night-1-east-pursuit')
    world.night1EastAttack = {kind, at: duel.state.stageTimeSec};
}

export function night1RiderRamReady(duel, car, now = duel.state.stageTimeSec) {
  const attack = car.roadRider?.attack;
  if (car.roadRider?.phase !== 'fighting' || car.combatWrecking || attack?.kind !== 'ram' || attack.hit ||
    attack.ramHeading === undefined || now < attack.releaseAt || now >= attack.endAt) return false;
  const at = duel.course.worldAt(car.s, car.lateral);
  const past = (at.x - attack.aim.x) * Math.sin(attack.ramHeading) + (at.z - attack.aim.z) * Math.cos(attack.ramHeading);
  return past < NIGHT_1_ROAD_RISK.pursuit.ramPastMetres;
}

export function night1BridgeBodies(duel) {
  const job = night1Combat(duel)?.job;
  return (job?.steps[job.stepIndex]?.barriers ?? []).map(bank => ({...bank.position,
    shape: 'box', heading: bank.heading, halfX: bank.halfWidth, halfZ: bank.halfDepth, height: bank.height}));
}

// A chase can begin on either side of a bank. Route through its open half
// before resuming the direct chase, including when the target doubles back.
export function night1BridgeLaneGoal(step, from, goal) {
  if (!step?.bridge) return goal;
  const {x, z, exitX: tx, exitZ: tz} = step.bridgeAsh;
  const along = p => (p.x - x) * tx + (p.z - z) * tz;
  const across = p => (p.x - x) * tz - (p.z - z) * tx;
  const start = along(from), span = along(goal) - start;
  if (Math.abs(span) < 1 || Math.abs(across(from)) > 12) return goal;
  const direction = Math.sign(span);
  const banks = direction > 0 ? step.barriers : step.barriers.toReversed();
  for (const bank of banks) {
    const station = along(bank.position), ahead = (station - start) * direction;
    if (ahead < -4 || ahead > Math.min(55, Math.abs(span))) continue;
    const side = -Math.sign(across(bank.position));
    const atBank = across(from) + (across(goal) - across(from)) * Math.max(0, ahead) / Math.abs(span);
    if (across(from) * side >= 2 && atBank * side >= 3) continue;
    const pass = station + (across(from) * side >= 2 ? 7 : -9) * direction;
    return {...goal, x: x + pass * tx + side * 4.5 * tz, z: z + pass * tz - side * 4.5 * tx};
  }
  return goal;
}

export function night1BoltTarget(duel, origin, heading, range) {
  const aim = {x: Math.sin(heading), z: Math.cos(heading)};
  const candidates = (duel.state.raids?.zones ?? []).flatMap(zone => zone.raiders).filter(raider => !raider.knockedDown);
  let closest = null, distance = range;
  for (const target of candidates) {
    const dx = target.x - origin.x, dz = target.z - origin.z, gap = Math.hypot(dx, dz);
    if (gap > 3 && gap < distance && (dx * aim.x + dz * aim.z) / gap >= Math.cos(Math.PI / 15)) {
      closest = {x: target.x, y: target.y + .9, z: target.z};
      distance = gap;
    }
  }
  return closest;
}
