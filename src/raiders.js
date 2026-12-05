import {makeRng} from './rng.js';
import {point, predictedPoint, burst} from './combat-weapons.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {crewPerks} from './crew.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {cpuCrewActor, damageCpuCrewFighter} from './crew-gear/cpu-crews.js';
import {stepFighter, FIGHTER_STEP_SECONDS} from './onfoot.js';
import {footRocketCapacity} from './onfoot-weapons.js';
import {sees} from './world/scablands-ways.js';
import {scablandsActorHeightAt, scablandsActorFeet, scablandsSurfaceHeightAt} from './world/scablands-ground.js';
import {stepMover, FOOT_GRADE} from './world/scablands-movers.js';
import {sweepObstacle} from './collision.js';
import {actorBody} from './vehicle-knock.js';
import {carFightEnabled} from './fight-stop.js';
import {launchRaider, raiderImpact, stepRaiderFlights} from './raider-flight.js';

// Course geometry is untouched. These three small camps exist only in flagged
// Wasteland simulation state, so ordinary races retain their original route.
const ZONE_FRACTIONS = [.29, .55, .81];
const WARNING_METERS = 190;
const FIRE_METERS = 82;
const SHOT_GAP_SECONDS = {easy: 1.6, medium: .8, hard: .8};
const RAID_SALT = 0x7a1d0b5e;
const T = COMBAT_TUNING.raider;
const raiderSightOptions = {heightAt: scablandsSurfaceHeightAt, actorFloors: true, tunnels: null, eye: 1.48, target: 1.5, step: 2};
const aimScratch = {};

// Only Scablands camps use its land for cover. Other venues keep their shot rules.
export function raiderHasClearShot(course, raider, target) {
  if (!course.def.scablands) return true;
  raiderSightOptions.tunnels = course.groundTunnels;
  return sees(raider, target, raiderSightOptions);
}

// A camp raider remembers only the last place it could see. It searches there
// for five seconds, then returns to its post; seeing the car starts this over.
export function stepRaiderSearch(raider, target, dt, move = stepMover, course = {def: {scablands: true}}) {
  const memory = raider.search ??= {home: {x: raider.x, z: raider.z}, last: null, phase: 'post', seconds: 0};
  const visible = target && Math.hypot(target.x - raider.x, target.z - raider.z) <= FIRE_METERS &&
    raiderHasClearShot(course, raider, target);
  if (visible) {
    memory.last = {x: target.x, z: target.z};
    memory.phase = 'seen'; memory.seconds = 0;
  }
  if (!visible && memory.phase === 'seen') memory.phase = 'going';
  if (memory.phase === 'post') return;
  if (memory.phase === 'searching') {
    memory.seconds += dt;
    if (memory.seconds >= 5) memory.phase = 'returning';
    else return;
  }
  const destination = memory.phase === 'returning' ? memory.home : memory.last;
  const dx = destination.x - raider.x, dz = destination.z - raider.z;
  const distance = Math.hypot(dx, dz);
  // Keep a little room to fire while following a car in sight.
  const travel = Math.min(Math.max(0, distance - (memory.phase === 'seen' ? 12 : 0)), 3 * dt);
  if (distance > 1e-6 && travel > 0) {
    const heading = Math.atan2(dx, dz);
    const options = {radius: .4, grade: FOOT_GRADE, height: scablandsActorFeet(raider, raider.groundY)};
    const tryHeading = (angle, length) => move(raider,
      {x: raider.x + Math.sin(angle) * length, z: raider.z + Math.cos(angle) * length}, options);
    const clear = (next, length) => !next.blocked && Math.hypot(next.x - raider.x, next.z - raider.z) >= length * .9;
    // Keep the chosen side until there is room ahead. This prevents alternating
    // around the same corner when a solid or a steep bank blocks the direct way.
    const pathClear = length => {
      let from = {x: raider.x, z: raider.z};
      const steps = Math.ceil(length / .75), stride = length / steps;
      for (let i = 0; i < steps; i++) {
        const next = move(from, {x: from.x + Math.sin(heading) * stride, z: from.z + Math.cos(heading) * stride}, options);
        if (next.blocked || Math.hypot(next.x - from.x, next.z - from.z) < stride * .9) return false;
        from = next;
      }
      return true;
    };
    if (memory.detour && pathClear(Math.min(distance, 6))) memory.detour = 0;
    const side = memory.detour || 1;
    const turns = memory.detour ? [side, -side] : [0, side, -side];
    let next = null, usedHeading = heading;
    for (const turn of turns) {
      for (const angle of turn === 0 ? [0] : [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
        const candidateHeading = heading + turn * angle;
        const candidate = tryHeading(candidateHeading, travel);
        if (!clear(candidate, travel)) continue;
        next = candidate; usedHeading = candidateHeading; memory.detour = turn;
        break;
      }
      if (next) break;
    }
    if (!next) return;
    raider.x = next.x; raider.z = next.z; raider.yaw = usedHeading;
    raider.y = raider.groundY = scablandsActorHeightAt(raider.x, raider.z, options.height);
  }
  if (memory.phase !== 'seen' && Math.hypot(destination.x - raider.x, destination.z - raider.z) < .1) {
    if (memory.phase === 'returning') { memory.phase = 'post'; memory.last = null; }
    else { memory.phase = 'searching'; memory.seconds = 0; }
  }
}

// One notice covers all camp raiders, so moving between their views does not
// produce a lost and seen pair while another raider still watches the car.
export function campSightChange(wasSeen, zones) {
  const seen = zones.some(zone => !zone.ambushWave && zone.raiders.some(raider =>
    !raider.ambushKey && !raider.knockedDown && raider.search?.phase === 'seen'));
  return {seen, change: seen === !!wasSeen ? null : seen ? 'seen' : 'lost'};
}

function clearRoadside(course, s, lateral) {
  if (course.tunnelAt(s)) return false;
  return !course.features.stations.some(station =>
    Math.abs(course.phase(station.s - s + course.length / 2) - course.length / 2) < 36 &&
    Math.abs(station.off - lateral) < 22);
}

function clearRaiderSpot(course, at) {
  return !course.features.obstacles.some(obstacle =>
    Number.isFinite(obstacle.x) && Number.isFinite(obstacle.z) &&
    Math.hypot(obstacle.x - at.x, obstacle.z - at.z) < 2.8);
}

function salvageForZone(course, s, side, raiders, zoneIndex) {
  for (const shift of [19, 24, 29, 34, -19, -24, -29]) {
    const atS = course.phase(s + shift);
    const lateral = side * (course.roadHalfWidthAt(atS) +
      (course.def.arena ? 6 : 18));
    const at = course.groundAt(atS, lateral);
    if (at.y <= -12 || course.surfaceAt(atS, lateral).road ||
        !clearRaiderSpot(course, at) ||
        raiders.some(raider => Math.hypot(raider.x - at.x,
          raider.z - at.z) < 5)) continue;
    return {id: `salvage-${zoneIndex}`, s: atS, lateral,
      x: at.x, y: at.y, z: at.z, collected: false};
  }
  return null;
}

export function createRaidZones(course, seed) {
  const rng = makeRng((seed ^ Math.imul(course.def.stage + 1, RAID_SALT)) >>> 0);
  return ZONE_FRACTIONS.map((fraction, zoneIndex) => {
    const side = rng.chance(.5) ? 1 : -1;
    let s = course.length * (fraction + rng.range(-.014, .014));
    let lateral = side * (course.roadHalfWidthAt(s) + 12);
    for (let attempt = 0; attempt < 10 && !clearRoadside(course, s, lateral); attempt++) {
      s = course.phase(s + 43);
      lateral = side * (course.roadHalfWidthAt(s) + 12);
    }
    const raiders = Array.from({length: 3}, (_, index) => {
      const intendedS = s + (index - 1) * 7;
      let atS, off, at;
      for (const shift of [0, 4, -4, 8, -8, 12, -12]) {
        atS = course.phase(intendedS + shift);
        off = side * (course.roadHalfWidthAt(atS) +
          (course.def.arena ? 5 : 10 + (index % 2) * 3));
        at = course.groundAt(atS, off);
        if (clearRaiderSpot(course, at)) break;
      }
      const road = course.groundAt(atS, 0);
      return {id: `${zoneIndex}-${index}`, s: atS, lateral: off,
        x: at.x, y: at.y, z: at.z, yaw: Math.atan2(road.x - at.x, road.z - at.z),
        groundY: at.y, crewId: 'tusk', health: T.health, maxHealth: T.health,
        knockedDown: false, knockdownRemaining: 0, knockdownAwarded: false,
        firedLap: 0};
    });
    const warningS = course.phase(s - 125);
    const warningOff = side * (course.roadHalfWidthAt(warningS) + 2.4);
    return {id: zoneIndex, s, side, raiders,
      salvage: salvageForZone(course, s, side, raiders, zoneIndex),
      warning: course.groundAt(warningS, warningOff),
      warnedLap: 0, nextShotAt: 0, shotCount: 0};
  });
}

export function initializeRaiders(duel) {
  const state = duel.state;
  if (state.mode !== 'wasteland' || !state.combat ||
      !wastelandRulesActive(state)) {
    delete state.raids;
    return;
  }
  state.raids = {zones: createRaidZones(duel.course, duel.seed), shots: 0};
  // The low rock ledges are solid for cars and fighters in this flagged stage.
  // They live in this course instance's collision index, not in saved course
  // geometry, so the ordinary route and its signatures remain unchanged.
  const course = duel.course;
  course.raidLedges = state.raids.zones.flatMap(zone => {
    const crate = zone.salvage;
    return crate ? [{id: `ledge-${crate.id}`, kind: 'salvageLedge',
      s: crate.s, off: crate.lateral, x: crate.x, y: crate.y, z: crate.z,
      heading: course.at(crate.s).heading, halfX: 1.4, halfZ: 1.4,
      height: 1.35, shape: 'box'}] : [];
  });
  const buckets = course.bucketCount;
  for (const ledge of course.raidLedges) {
    const reach = Math.hypot(ledge.halfX, ledge.halfZ) * 1.5 + 20;
    for (let bucket = Math.floor((ledge.s - reach) / 64);
         bucket <= Math.floor((ledge.s + reach) / 64); bucket++) {
      const key = ((bucket % buckets) + buckets) % buckets;
      if (!course.obstacleBuckets.has(key)) course.obstacleBuckets.set(key, []);
      course.obstacleBuckets.get(key).push(ledge);
    }
  }
}

function raceCamp(duel, raider) {
  return duel.state.mode === 'wasteland' && !duel.state.arena && !raider.ambushKey &&
    duel.state.raids?.zones.some(zone => !zone.ambushWave && zone.raiders.includes(raider));
}

function startCampFall(duel, raider, impact, travel) {
  const car = point(duel, duel.state);
  let dx = impact?.x ?? raider.x - car.x, dz = impact?.z ?? raider.z - car.z;
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 1e-8) {
    dx = Math.sin(raider.yaw); dz = Math.cos(raider.yaw);
  }
  const length = Math.hypot(dx, dz);
  const distance = travel ?? (raider.outForRace ? 4 : 1.5);
  raider.yaw = Math.atan2(dx, dz);
  raider.campFall = {x: raider.x, z: raider.z, dx: dx / length * distance,
    dz: dz / length * distance, age: 0};
  raider.presentation = {clip: 'knockdown', startedAt: duel.state.stageTimeSec};
  burst(duel.state.combat, {x: raider.x, y: raider.y, z: raider.z}, 'raider-dust');
  duel.emit({arenaTell: {id: 'race-raider-down', cue: 'raider.down',
    position: {x: raider.x, y: raider.y, z: raider.z}}});
}

function stepCampFall(duel, raider, dt) {
  const fall = raider.campFall;
  if (!fall) return;
  fall.age = Math.min(.65, fall.age + dt);
  const t = fall.age / .65;
  raider.x = fall.x + fall.dx * t;
  raider.z = fall.z + fall.dz * t;
  const at = duel.course.nearest(raider.x, raider.z, raider.s);
  raider.s = at.s; raider.lateral = at.lateral;
  raider.groundY = duel.course.def.scablands
    ? scablandsActorHeightAt(raider.x, raider.z, raider.groundY)
    : duel.course.groundAt(at.s, at.lateral).y;
  raider.y = raider.groundY + (raider.outForRace ? 4 : 1) * t * (1 - t);
  if (t === 1) delete raider.campFall;
}

function runOverCampRaiders(duel, dt) {
  const state = duel.state;
  if (!(dt > 0) || state.arena || state.mode !== 'wasteland' || state.onFoot ||
      state.finished || state.crushed || state.combatWrecking) return;
  const body = actorBody(duel, state), speed = Math.hypot(body.vx, body.vz);
  if (speed < .01) return;
  const start = duel.course.groundAt(state.prevS ?? state.s, state.prevLateral ?? state.lateral);
  const end = duel.course.groundAt(state.s, state.lateral);
  start.y += state.prevAirHeight ?? state.airHeight ?? 0;
  end.y += state.airHeight || 0;
  for (const zone of state.raids.zones) for (const raider of zone.raiders) {
    if (!raceCamp(duel, raider) || raider.knockedDown) continue;
    const hit = sweepObstacle(start, end, {x: raider.x, y: raider.y, z: raider.z,
      halfX: T.hitRadius, halfZ: T.hitRadius, height: T.hitHeight * 2,
      shape: 'box', exactCarCorners: true}, body.heading, duel._vehicleSpec(state));
    if (!hit) continue;
    damageRaider(duel, raider, raider.health, {source: 'car', owner: 'player',
      temporary: speed < 25 / 3.6 - 1e-9, impact: {x: body.vx, z: body.vz}, speedMps: speed});
  }
}

export function damageRaider(duel, raider, amount,
    {source = 'onFoot', owner = 'player', temporary = false, impact = null, speedMps} = {}) {
  if (cpuCrewActor(duel, raider))
    return damageCpuCrewFighter(duel, raider, amount, {source, owner});
  const raids = duel.state.raids;
  if (!raids || !Number.isFinite(amount) || amount <= 0 ||
      raider.knockedDown || !raids.zones.some(zone =>
        zone.raiders.includes(raider))) return false;
  raider.health = Math.max(0, raider.health - amount);
  duel.emit({raiderHit: true, raider: raider.id, owner, source,
    hitPosition: {x: raider.x, y: raider.y + 1, z: raider.z}});
  if (raider.health > 0) return true;
  raider.knockedDown = true;
  raider.knockdownRemaining = T.knockdownSeconds;
  if (raceCamp(duel, raider)) {
    raider.outForRace = !temporary;
    const shortFall = temporary && !(source === 'car' && carFightEnabled(duel));
    if (shortFall && source === 'car' && duel.featureFlags?.enabled('raider-flight-seen')) raiderImpact(duel);
    if (source === 'bop-gun') startCampFall(duel, raider, impact, 0);
    else if (shortFall || !launchRaider(duel, raider, {impact, speedMps, carHit: source === 'car'})) startCampFall(duel, raider, impact);
  } else if (raider.ambushKey && owner === 'player' && source !== 'bop-gun') {
    launchRaider(duel, raider, {impact, speedMps, carHit: source === 'car'});
  }
  const combat = duel.state.combat;
  // Count the physical down once, separately from the first eligible foot XP.
  if (owner === 'player' && !raider.knockdownCounted) {
    raider.knockdownCounted = true;
    combat.scoring.knockdowns++;
  }
  if (owner === 'player' && source === 'onFoot' && !raider.knockdownAwarded) {
    raider.knockdownAwarded = true;
    combat.notorietyEvents ??= [];
    if (combat.notorietyEvents.length < 256) combat.notorietyEvents.push({
      id: `raider-${raider.id}`, type: 'raiderKnockdown',
      owner: 'player', source: 'onFoot',
    });
    duel._callout('RAIDER DOWN / +25 NOTORIETY', 1.6);
  } else if (source !== 'bop-gun') duel._callout(raider.launch ? 'RAIDER DOWN / +STYLE' : 'RAIDER DOWN', 1.2);
  duel.emit({raiderKnockdown: true, owner, source, raider: raider.id,
    hitPosition: {x: raider.x, y: raider.y + 1, z: raider.z}});
  return true;
}

function collectSalvage(duel, zone) {
  const state = duel.state, crate = zone.salvage, fighter = state.fighter;
  if (!crate || crate.collected || !state.onFoot || !fighter ||
      fighter.knockedDown) return;
  const reach = crewPerks(fighter.crewId).crateReachMeters ||
    T.salvageReachMeters;
  if (Math.hypot(fighter.x - crate.x, fighter.z - crate.z) > reach ||
      Math.abs(fighter.y - crate.y) > 1.7) return;
  const weapons = state.footWeapons;
  const rockets = weapons ? Math.min(T.salvageRockets,
    Math.max(0, footRocketCapacity(state) - weapons.ammo)) : 0;
  const armor = Math.min(T.salvageArmor,
    Math.max(0, state.maxArmor - state.armor));
  const scrapCareer = wastelandRulesActive(state);
  if (!rockets && !armor && !scrapCareer) return;
  crate.collected = true;
  if (weapons && rockets) {
    weapons.ammo += rockets;
    if (state.footGear?.name === 'LONGHORN RPG') state.footGear.ammo = weapons.ammo;
  }
  state.armor += armor;
  duel._callout(`LEDGE SALVAGE / +${rockets} ROCKET +${Math.round(armor)} ARMOR${scrapCareer?' / +25 SCRAP AT FINISH':''}`, 2);
  duel.emit({salvageCollected: true, zone: zone.id, rockets, armor,
    hitPosition: {x: crate.x, y: crate.y + 1, z: crate.z}});
}

export function targetFor(duel, zone, preview = null, seconds = 0, ready = false) {
  const state = duel.state;
  let best = null, distance = Infinity;
  for (let index = 0; index <= state.opponents.length; index++) {
    const original = index === 0 ? state : state.opponents[index - 1];
    const actor = original === preview?.actor ? preview.pose : original;
    if (!actor || actor.finished || actor.crushed || actor.combatWrecking ||
        (!duel.course.def.scablands && Math.abs(actor.speedMph || 0) < 8)) continue;
    let gap = Math.abs(duel.relativeS(zone.s, actor.s) - actor.s);
    if (duel.course.def.scablands) {
      const at = point(duel, actor, aimScratch);
      at.y = scablandsActorFeet(actor, undefined);
      gap = Infinity;
      for (const member of zone.raiders) {
        if (member.outForRace || (member.knockedDown && !(member.knockdownRemaining <= seconds)) || member.firedLap === state.currentLap ||
            (ready && (member.sightTime?.get(original) || 0) < 1.2)) continue;
        const memberGap = Math.hypot(member.x - at.x, member.z - at.z);
        if (memberGap <= FIRE_METERS && memberGap < gap && raiderHasClearShot(duel.course, member, at)) gap = memberGap;
      }
    }
    if (gap > FIRE_METERS) continue;
    if (gap < distance) {best = {actor: original, targetIndex: index - 1}; distance = gap;}
  }
  return best;
}

// Sight time belongs to each watcher and car. Losing sight resets the clock.
export function stepRaiderAim(duel, zone, dt) {
  const state = duel.state;
  for (const member of zone.raiders) {
    const times = member.sightTime ??= new Map();
    for (let index = -1; index < state.opponents.length; index++) {
      const actor = index < 0 ? state : state.opponents[index];
      let visible = !member.knockedDown && !(member.bopStaggerUntil > state.stageTimeSec || member.taserUntil > state.stageTimeSec) && !actor.finished && !actor.crushed && !actor.combatWrecking;
      if (visible) {
        const at = point(duel, actor, aimScratch);
        at.y = scablandsActorFeet(actor, undefined);
        visible = Math.hypot(member.x - at.x, member.z - at.z) <= FIRE_METERS &&
          raiderHasClearShot(duel.course, member, at);
      }
      times.set(actor, visible ? (times.get(actor) || 0) + dt : 0);
    }
  }
}

// Read-only stop admission: reuse the current native camp target and shot rules.
export function raiderShotScheduled(duel, actor, seconds, pose = actor) {
  const state = duel.state, targetIndex = actor === duel.state ? -1 : state.opponents.indexOf(actor);
  if ((state.combat?.projectiles || []).some(shot => shot.raid && !shot.dead &&
      shot.targetIndex === targetIndex)) return true;
  return (state.raids?.zones || []).some(zone => !zone.ambushWave &&
    zone.nextShotAt <= state.stageTimeSec + seconds &&
    zone.raiders.some(member => !member.outForRace && (!member.knockedDown || member.knockdownRemaining <= seconds) &&
      member.firedLap !== state.currentLap) &&
    targetFor(duel, zone, {actor, pose}, seconds)?.actor === actor);
}

function fire(duel, zone, raider, target) {
  const combat = duel.state.combat;
  if (combat.projectiles.length >= COMBAT_TUNING.projectileLimit) return false;
  const at = point(duel, target.actor);
  const speed = COMBAT_TUNING.crossbow.baseSpeed * .72;
  const flight = Math.min(COMBAT_TUNING.crossbow.leadTime,
    Math.hypot(at.x - raider.x, at.z - raider.z) / speed);
  const future = predictedPoint(duel, target.actor, flight);
  const dx = future.x - raider.x, dz = future.z - raider.z;
  // Each member gets its own sample per lap. Hash the complete identity so
  // camp iteration and other actors' shots cannot consume this aim sequence.
  const state = duel.state;
  const identity = JSON.stringify([duel.course.seed ?? duel.seed,
    state.stageIndex, state.currentLap, raider.id]);
  let aimSeed = RAID_SALT;
  for (let index = 0; index < identity.length; index++) {
    aimSeed = Math.imul(aimSeed ^ identity.charCodeAt(index), 16777619);
  }
  const spread = T.aimError[state.cpuDifficulty] ?? T.aimError.medium;
  const aimBias = makeRng(aimSeed >>> 0).range(-spread, spread);
  const bearing = Math.atan2(dx, dz) + aimBias;
  const originY = raider.y + 1.48;
  combat.projectiles.push({id: ++combat.serial, kind: 'crossbow', enemy: true,
    raid: true, raidZone: zone.id, targetIndex: target.targetIndex,
    launchBearing: bearing, aimBias, level: 0, age: 0,
    x: raider.x + Math.sin(bearing), y: originY,
    z: raider.z + Math.cos(bearing),
    vx: Math.sin(bearing) * speed, vz: Math.cos(bearing) * speed,
    vy: (at.y - originY) / Math.max(1, Math.hypot(dx, dz)) * speed});
  raider.firedLap = duel.state.currentLap;
  zone.nextShotAt = duel.state.stageTimeSec +
    (SHOT_GAP_SECONDS[state.cpuDifficulty] ?? SHOT_GAP_SECONDS.medium);
  zone.shotCount++;
  duel.state.raids.shots++;
  duel.emit({raiderShot: true, zone: zone.id,
    target: target.targetIndex < 0 ? 'player' : 'opponent',
    hitPosition: {x: raider.x, y: originY, z: raider.z}});
  return true;
}

function stepAmbushRaiders(duel, zone, dt) {
  const state = duel.state, alley = state.arena?.ambushAlley;
  if (state.arena?.mode !== 'ambush-alley' || !alley ||
      zone.ambushWave !== alley.wave || alley.gapLeftSec > 0) return;
  for (const raider of zone.raiders) {
    if (raider.knockedDown) continue;
    const fort = alley.fort;
    const yaw = Math.atan2(fort.x - raider.x, fort.z - raider.z);
    raider.yaw = yaw;
    if (dt > 0) {
      raider.fighterStepRemainder = (raider.fighterStepRemainder || 0) + dt;
      while (raider.fighterStepRemainder + 1e-10 >= FIGHTER_STEP_SECONDS) {
        if (Math.hypot(raider.x - fort.x, raider.z - fort.z) > 9) {
          raider.yaw = Math.atan2(fort.x - raider.x, fort.z - raider.z);
          stepFighter(duel.course, state, raider, {forward: true}, FIGHTER_STEP_SECONDS);
          if (raider.speed < .01) {
            raider.yaw += (zone.side > 0 ? 1 : -1) * Math.PI / 2;
            stepFighter(duel.course, state, raider, {forward: true}, FIGHTER_STEP_SECONDS);
          }
        }
        raider.fighterStepRemainder = Math.max(0, raider.fighterStepRemainder - FIGHTER_STEP_SECONDS);
      }
    }
  }
  if (state.stageTimeSec < zone.nextShotAt) return;
  const raider = zone.raiders.find(member => !member.knockedDown && !(member.bopStaggerUntil > state.stageTimeSec || member.taserUntil > state.stageTimeSec));
  if (!raider || state.combat.projectiles.length >= COMBAT_TUNING.projectileLimit) return;
  const cover = alley.fort.cover.reduce((best, candidate) =>
    Math.hypot(candidate.x - raider.x, candidate.z - raider.z) <
      Math.hypot(best.x - raider.x, best.z - raider.z) ? candidate : best);
  const dx = cover.x - raider.x, dz = cover.z - raider.z;
  const originY = raider.y + COMBAT_TUNING.foot.rpgEyeHeight;
  const dy = cover.y + cover.height / 2 - originY;
  const length = Math.hypot(dx, dy, dz);
  if (length > COMBAT_TUNING.foot.rpgSpeed * COMBAT_TUNING.foot.rpgLifetimeSeconds) return;
  for (let metre = 1; metre < length; metre += 2) {
    const t = metre / length;
    const at = duel.course.nearest(raider.x + dx * t, raider.z + dz * t);
    if (originY + dy * t <= duel.course.groundAt(at.s, at.lateral).y +
        COMBAT_TUNING.projectileFloorClearance) return;
  }
  const scale = COMBAT_TUNING.foot.rpgSpeed / Math.max(1, length);
  state.combat.projectiles.push({id: ++state.combat.serial, kind: 'rpg',
    enemy: true, raid: true, owner: 'raider', ownerId: 'raiders', raidZone: zone.id,
    targetIndex: null, level: 0, age: 0, x: raider.x, y: originY, z: raider.z,
    launchX: raider.x, launchZ: raider.z, vx: dx * scale, vy: dy * scale, vz: dz * scale});
  zone.nextShotAt = state.stageTimeSec +
    (zone.shotGapSec ?? COMBAT_TUNING.foot.rpgReloadSeconds);
  zone.shotCount++; state.raids.shots++;
  duel.emit({raiderShot: true, audioWeapon: 'rpg', zone: zone.id,
    hitPosition: {x: raider.x, y: originY, z: raider.z}});
}

export function stepRaiders(duel, dt = 0) {
  const state = duel.state, raids = state.raids;
  if (state.status !== 'racing' || state.paused) return;
  stepRaiderFlights(duel, dt);
  if (!raids) return;
  runOverCampRaiders(duel, dt);
  for (const zone of raids.zones) {
    if (zone.ambushWave && state.arena?.mode === 'ambush-alley') {
      stepAmbushRaiders(duel, zone, dt);
      continue;
    }
    for (const raider of zone.raiders) {
      if (dt > 0) stepCampFall(duel, raider, dt);
      if (!raider.knockedDown || !(dt > 0)) continue;
      // RUN-GAS: a raider of an ambush on an escort's road, once knocked down, stays down for the rest of that ambush.
      if (raider.ambushKey || raider.outForRace) continue;
      raider.knockdownRemaining = Math.max(0,
        raider.knockdownRemaining - dt);
      if (raider.knockdownRemaining <= 1e-8) {
        if (raider.launch?.bounded) { raider.launch.hidden = true; delete raider.launch; }
        raider.knockedDown = false;
        raider.health = T.health;
        raider.knockdownRemaining = 0;
      }
    }
    if (zone.night1Scavengers) continue;
    collectSalvage(duel, zone);
    if (duel.course.def.scablands && dt > 0 && !zone.ambushWave && !zone.raiders.some(raider => raider.ambushKey)) {
      const car = !state.finished && !state.crushed && !state.combatWrecking ? point(duel, state) : null;
      if (car) car.y = scablandsActorFeet(state, undefined);
      for (const raider of zone.raiders) if (!raider.knockedDown) stepRaiderSearch(raider, car, dt, stepMover, duel.course);
    }
    if (duel.course.def.scablands && dt > 0) stepRaiderAim(duel, zone, dt);
    const ahead = duel.relativeS(zone.s, state.s) - state.s;
    if (ahead > 0 && ahead < WARNING_METERS && zone.warnedLap !== state.currentLap &&
        zone.raiders.some(raider => !raider.outForRace)) {
      zone.warnedLap = state.currentLap;
      duel._callout('ROADSIDE AMBUSH AHEAD', 2.2);
      duel.emit({raiderWarning: true, zone: zone.id});
    }
    if (state.stageTimeSec < zone.nextShotAt) continue;
    const target = targetFor(duel, zone, null, 0, !!duel.course.def.scablands);
    if (!target) continue;
    const targetPoint = point(duel, target.actor);
    if (duel.course.def.scablands) targetPoint.y = scablandsActorFeet(target.actor, undefined);
    const raider = zone.raiders.find(member =>
      !member.knockedDown && !(member.bopStaggerUntil > state.stageTimeSec || member.taserUntil > state.stageTimeSec) && member.firedLap !== state.currentLap &&
      (!duel.course.def.scablands || (member.sightTime?.get(target.actor) || 0) >= 1.2) &&
      (!duel.course.def.scablands || Math.hypot(member.x - targetPoint.x, member.z - targetPoint.z) <= FIRE_METERS) &&
      raiderHasClearShot(duel.course, member, targetPoint));
    if (raider) fire(duel, zone, raider, target);
  }
  if (duel.course.def.scablands && dt > 0) {
    const sight = campSightChange(raids.campSawCar, raids.zones);
    raids.campSawCar = sight.seen;
    if (sight.change) {
      duel._callout(sight.seen ? 'Raiders can see your car.' : 'Raiders have lost sight of your car.', 2.2);
      duel.emit({arenaTell: {id: 'raider-sight', targetId: 'player', seconds: 0,
        cue: sight.seen ? 'arena.tell' : 'gate.latch', position: point(duel, state)}});
    }
  }
}
