import {normalizeWeapons} from './weapon-upgrades.js';
import {sweepObstacle} from './collision.js';
import {CARS, DRIVE} from './config.js';
import {makeRng} from './rng.js';
import {WEAPONS, CPU_COMBAT, COMBAT_TUNING} from './wasteland-tuning.js';
import {arenaTargetOf, arenaTargetOutOfPlay, combatOwnerId} from './combat-teams.js';
import {carEffect,clearCarAlongPush} from './arsenal/car-effects.js';
import {combatCarGround, point, aimPoint, velocity, predictedPoint, burst} from './combat-actors.js';
import {deployOil} from './arsenal/oil.js';
import {deploySmoke} from './arsenal/smoke.js';
import {deployCaltrops} from './arsenal/caltrops.js';
import {launchHarpoon} from './arsenal/harpoon.js';
import {startRocketVolley} from './arsenal/rockets.js';
import {startFlamethrower} from './arsenal/flamethrower.js';
import {startScrapMagnet} from './arsenal/magnet.js';
import {launchMortar} from './arsenal/mortar.js';
import {startTeslaCharge} from './arsenal/tesla.js';
import {deployDecoyDrone} from './arsenal/decoy-drone.js';
import {startNitroRam} from './arsenal/nitro-ram.js';
import {startWaterCannon} from './arsenal/water-cannon.js';
import {targetFor, targetIdentity} from './arsenal/targeting.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {warlordFight} from './warlords/index.js';
import {eastRiderBraked, night1BoltTarget, night1Combat, warnNight1RiderAttack,
  NIGHT_1_RIDER_WARNING_SECONDS} from './world/jobs/night-1-combat.js';

const cpuCooldowns = new WeakMap();
const boltLaunchSpeeds = new WeakMap();

// Keep launch reach out of serialized race state. Older live bolts enter this
// cache before guidance; their horizontal speed is unchanged by native flight.
export function boltLaunchSpeed(projectile) {
  if (!boltLaunchSpeeds.has(projectile))
    boltLaunchSpeeds.set(projectile, Math.hypot(projectile.vx, projectile.vz));
  return boltLaunchSpeeds.get(projectile);
}

export function clearCpuWeaponCooldowns(actor) { cpuCooldowns.delete(actor); }
export function stepCpuWeaponCooldowns(actor, dt) {
  const timers = cpuCooldowns.get(actor);
  if (timers) for (const id of Object.keys(timers))
    timers[id] = Math.max(0, timers[id] - dt);
}

export {WEAPONS, point, aimPoint, velocity, predictedPoint, burst};
const T = COMBAT_TUNING;

// A course can opt out with noCombat (the Grand Circuits are pure race tracks, docs/CIRCUITS.md).
export const supportsCombat = stage => !!stage?.hasRival && !stage.practice && !stage.stuntTrial && !stage.noCombat;

export function arsenalEnabled(duel) {
  return duel.state.mode === 'wasteland' && duel.state.wastelandGateDiscovered === true &&
    duel.featureFlags?.enabled('arsenal') === true;
}
export function arsenalWaveThreeEnabled(duel) {
  return arsenalEnabled(duel) && duel.featureFlags?.enabled('arsenal-wave3') === true;
}
// WEAPON-WATER-CANNON: the car's water cannon is town gear behind its own switch, on top of the arsenal's.
export function waterCannonEnabled(duel) {
  return arsenalEnabled(duel) && duel.featureFlags?.enabled('water-cannon') === true;
}

// Road hazards and car effects also run in warlord fights, whose moves use
// them before the arsenal is released (docs/ARSENAL.md, Switch), and for a world job's thrown ash.
export function hazardsActive(duel) {
  return arsenalEnabled(duel) || duel.state.arena?.mode === 'warlord' || !!duel.state.arena?.worldJob?.riderFight;
}

export function createCombat(levels) {
  return {
    levels: normalizeWeapons({levels}).levels,
    cooldowns: {ufo: 0, bomb: 0, crossbow: 0, star: 0},
    ufoUsedLaps: [],
    shield: 0,
    rivalShield: 0,
    projectiles: [],
    bursts: [],
    pickups: [],
    pickupTimer: T.pickup.initialDelay,
    pickupCount: 0,
    serial: 0,
    aiTimer: null,
    aiShot: 0,
    aiShieldCooldown: 0,
    cpuPickupCharges: {bomb: 0, crossbow: 0, star: 0, ufo: 0},
    hits: 0,
    lastUfo: null,
  };
}

// Range checks and production share the native lead and launch direction.
function crossbowAim(duel, actor, target, at, level, straightShot, lead, object) {
  const goal = object ?? (straightShot ? {x: at.x + Math.sin(at.heading + (actor.headingError || 0)) * 100,
    y: at.y + T.crossbow.aimHeightOffset, z: at.z + Math.cos(at.heading + (actor.headingError || 0)) * 100}
    : aimPoint(duel, target));
  const speed = T.crossbow.baseSpeed + T.crossbow.speedPerLevel * level;
  let aimX = goal.x, aimZ = goal.z;
  let aimY = goal.y;
  if (!straightShot && lead) {
    const travel = Math.min(T.crossbow.leadTime,
      Math.hypot(goal.x - at.x, goal.z - at.z) / speed);
    const predicted = predictedPoint(duel, target, travel);
    aimX = predicted.x;
    aimZ = predicted.z;
    if (night1Combat(duel)) aimY = predicted.y + (target.airHeight || 0) + duel._vehicleSpec(target).height / 2;
  }
  const dx = aimX - at.x, dz = aimZ - at.z;
  const length = Math.hypot(dx, dz) || 1;
  return {goal, aimY, speed, dx: dx / length, dz: dz / length, length};
}

function relocate(actor, pose) {
  Object.assign(actor, pose);
  actor.prevS = actor.s;
  actor.prevLateral = actor.lateral;
  actor.headingError = pose.headingError || 0;
  actor.yawVelocity = 0;
  actor.pushVelocity = 0;
  clearCarAlongPush(actor);
  actor.slipAngle = 0; if(Object.hasOwn(actor,'tyreSlip'))actor.tyreSlip = 0;
  actor.airborne = false;
  actor.airHeight = 0;
  actor._jumpY = null;
  actor._verticalSpeed = 0;
  actor._airOrigin = null;
  actor._jumpOrigin = null;
  actor.groundHeight = null;
  actor.terrainPitch = null;
  actor.terrainRoll = null;
  actor.tumble = null;
}

// In the Scrapdome the UFO is a hop straight ahead (docs/SCRAPDOME.md): no
// laps or gates to respect, so its only limit is its recharge, and it must
// land on the floor clear of cars and junk.
function arenaUfoDestination(duel, actor, level) {
  const state = duel.state, course = duel.course, fromS = actor.s;
  const at = course.worldAt(actor.s, actor.lateral);
  const heading = course.at(actor.s).heading + (actor.headingError || 0);
  const limit = (course.def.scrapdome?.floorHalfWidth ?? course.roadHalfWidthAt(fromS)) - T.ufo.arenaWallMargin;
  const requested = T.ufo.baseDistance + T.ufo.distancePerLevel * level;
  const spec = duel._vehicleSpec(actor);
  const others = [state, ...state.opponents].filter(other => other !== actor && !other.combatWrecking);
  for (let distance = requested; distance >= T.ufo.scanStep; distance -= T.ufo.scanStep) {
    const x = at.x + Math.sin(heading) * distance, z = at.z + Math.cos(heading) * distance;
    const pose = course.nearest(x, z, actor.s);
    if (Math.abs(pose.lateral) > limit) continue;
    if (others.some(other => {
      const p = course.worldAt(other.s, other.lateral);
      return Math.hypot(p.x - x, p.z - z) < T.ufo.landingRadius;
    })) continue;
    const landing = course.worldAt(pose.s, pose.lateral);
    if (duel._obstacles(pose.s - T.ufo.obstacleReach, pose.s + T.ufo.obstacleReach)
      .some(obstacle => sweepObstacle(landing, landing, obstacle, heading, spec))) continue;
    const turn = heading - course.at(pose.s).heading;
    return {kind: 'jump', fromS, toS: pose.s, lateral: pose.lateral, gainMeters: distance,
      headingError: Math.atan2(Math.sin(turn), Math.cos(turn)), arena: true};
  }
  return {kind: 'blocked', reason: 'landing', fromS, toS: fromS, gainMeters: 0};
}

export function ufoDestination(duel, actor = duel.state) {
  const state = duel.state;
  const combat = state.combat;
  const player = actor === state;
  const level = player ? combat?.levels.ufo || 0 : 0;
  if (state.arena) return arenaUfoDestination(duel, actor, level);
  const usedLaps = player ? combat?.ufoUsedLaps : actor.ufoUsedLaps;
  const fromS = actor.s;
  const blocked = reason => ({kind: 'blocked', reason, fromS, toS: fromS, gainMeters: 0});
  if (usedLaps?.[actor.completedLaps]) return blocked('lap-used');
  if (actor.nextLapGate === 0) return blocked('charging');

  // A jump cannot bypass an unearned checkpoint or the finish line.
  const next = actor.completedLaps * duel.course.length +
    (duel._lapGates[actor.nextLapGate] ?? duel.course.length);
  const requested = T.ufo.baseDistance + T.ufo.distancePerLevel * level;
  const upper = Math.min(fromS + requested, next - T.ufo.gateMargin,
    duel.raceLength - T.ufo.gateMargin);
  const spec = duel._vehicleSpec(actor);
  const others = [state, ...state.opponents, ...state.traffic, state.police?.pursuit]
    .filter(other => other && other !== actor && other.alive !== false &&
      !other.crushed && !other.finished);
  const source = duel._surface(fromS, actor.lateral);
  const shortcut = duel.course.features.shortcuts?.find(cut => cut.id === source.shortcutId);

  for (let toS = upper; toS >= fromS + T.ufo.scanStep; toS -= T.ufo.scanStep) {
    const phase = duel.course.phase?.(toS) ?? toS;
    const branch = shortcut && phase >= shortcut.start && phase <= shortcut.end;
    const preferred = branch ? duel.course.shortcutOffset(shortcut, toS) : actor.lateral;
    const lanes = [preferred, -DRIVE.laneOffset, DRIVE.laneOffset, 0];
    for (const lateral of [...new Set(lanes)]) {
      if (!duel._surface(toS, lateral).road) continue;
      if (others.some(actor =>
        Math.abs(duel.relativeS(actor.s, toS) - toS) < T.ufo.landingRadius &&
        Math.abs(actor.lateral - lateral) < T.ufo.lateralClearance)) continue;
      const at = duel.course.worldAt(toS, lateral);
      if (duel._obstacles(toS - T.ufo.obstacleReach, toS + T.ufo.obstacleReach)
        .some(obstacle => sweepObstacle(at, at, obstacle, at.heading, spec))) continue;
      return {
        kind: 'jump', fromS, toS, lateral, gainMeters: toS - fromS,
        gateLimited: upper < fromS + requested,
      };
    }
  }
  return blocked(upper < fromS + T.ufo.scanStep ? 'checkpoint' : 'landing');
}

function fireCpuUfo(duel, actor, departure) {
  const state = duel.state, combat = state.combat;
  const index = state.opponents.indexOf(actor);
  const charges = actor === state.rival ? combat.cpuPickupCharges : actor.cpuPickupCharges;
  if (index < 0 || state.cpuDifficulty === 'easy' || !(charges?.ufo > 0)) return false;
  const destination = ufoDestination(duel, actor);
  if (destination.kind !== 'jump') return false;

  // Only a successful physical landing spends this rival's collected charge.
  actor.ufoUsedLaps ??= [];
  if (!destination.arena) actor.ufoUsedLaps[actor.completedLaps] = true;
  charges.ufo--;
  relocate(actor, {s: destination.toS, lateral: destination.lateral,
    ...(destination.arena ? {headingError: destination.headingError} : {})});
  Object.assign(actor, {
    prevAirHeight: 0, prevGroundHeight: null, _ramVerticalSpeed: null,
    airDistance: 0, airTime: 0, ramRecoverySec: 0, drifting: false,
    offRoad: false, offRoadTime: 0, roughness: 0, boosting: false,
    steerVisual: 0, _climbGain: 0, _climbRest: 0, _offroadSafe: null,
  });
  const car = actor.car === state.rival?.car && duel.rivalSpec
    ? duel.rivalSpec : CARS[actor.car] || duel.rivalSpec || duel.car;
  const surface = duel._drivingSurface(actor.s, actor.lateral, car);
  actor.speedMph = Math.sign(actor.speedMph) * Math.min(Math.abs(actor.speedMph), surface.speedLimit);
  actor.routeId = duel._surface(actor.s, actor.lateral).shortcutId || null;
  actor.routeLap = actor.routeId ? actor.completedLaps + 1 : null;
  duel._npcRoutePlanner?.land(actor, state.cpuDifficulty);
  if (actor === state.rival) combat.rivalShield = Math.max(combat.rivalShield, T.ufo.invulnerability);
  else actor.combatShield = Math.max(actor.combatShield || 0, T.ufo.invulnerability);
  actor.contactCooldown = Math.max(actor.contactCooldown || 0, T.ufo.invulnerability);
  burst(combat, departure, 'ufo');
  burst(combat, point(duel, actor), 'ufo');
  duel.emit({cpuPickupUsed: 'ufo', opponentIndex: index, fromS: destination.fromS,
    toS: destination.toS, gainMeters: destination.gainMeters});
  duel.emit({weaponFired: 'ufo', actor, enemy: true, opponentIndex: index});
  return true;
}

function loftNight1Bolt(duel, bolt, aim) {
  const target = duel.state, car = combatCarGround(duel, target), height = duel._vehicleSpec(target).height;
  const dx = aim.x - bolt.x, dz = aim.z - bolt.z, span = Math.hypot(dx, dz);
  const duration = Math.max(1 / 60, span / Math.hypot(bolt.vx, bolt.vz));
  const projection = ((car.x - bolt.x) * dx + (car.z - bolt.z) * dz) / Math.max(1, span ** 2);
  const nearCar = Math.max(.1, Math.min(.9, projection));
  const straightHeight = bolt.y + (aim.groundY - bolt.y) * nearCar;
  const aboveRoof = car.y + (target.airHeight || 0) + 1.25 * height;
  const lift = Math.max(4 * height, (aboveRoof - straightHeight) / (nearCar * (1 - nearCar)));
  bolt.night1Overflight = {x: aim.x, y: aim.groundY, z: aim.z,
    fromX: bolt.x, fromY: bolt.y, fromZ: bolt.z, duration, lift};
  bolt.vx = dx / duration;
  bolt.vz = dz / duration;
  bolt.vy = (aim.groundY - bolt.y + lift) / duration;
}

export function fireWeapon(duel, weapon, enemy = false, cpuActor = duel.state.rival, warnedAttack = null) {
  const state = duel.state;
  if (!enemy && state.arena?.worldJob?.arrivalHold) return false;
  if (state.onFoot && !enemy) return false;
  const combat = state.combat;
  const actor = enemy ? cpuActor : state;
  if (enemy && actor?.roadRider && (actor.roadRider.phase !== 'fighting' || actor.roadRider.weapon !== weapon)) return false;
  let target = enemy ? (state.arena ? arenaTargetOf(duel, cpuActor) : state) : state.opponents.length > 1
    ? state.opponents.filter(opponent => !opponent.finished && !opponent.crushed &&
        !opponent.combatWrecking)
      .reduce((closest, opponent) =>
        !closest || Math.abs(duel.relativeS(opponent.s, state.s) - state.s) <
          Math.abs(duel.relativeS(closest.s, state.s) - state.s) ? opponent : closest, null)
    : state.rival;
  if (!combat || state.mode !== 'wasteland' || state.status !== 'racing' ||
      state.paused || !actor || actor.finished || actor.crushed || actor.combatWrecking ||
      actor.impactTimer > 0 || actor.weaponsDisabledUntil > state.stageTimeSec ||
      !WEAPONS[weapon]) return false;
  if (!enemy && state.onFoot) return false;
  const arsenal = arsenalEnabled(duel);
  const nightBolt = weapon === 'crossbow' && night1Combat(duel);
  const eastRider = enemy && actor.roadRider?.eastPursuit;
  let straightShot = false;
  const rearHazard = ['oil', 'smoke', 'caltrops'].includes(weapon);
  const waveTwo = ['rockets', 'flamethrower', 'magnet'].includes(weapon);
  const waveThree = ['mortar', 'tesla', 'decoy', 'nitro'].includes(weapon);
  if ((rearHazard || weapon === 'harpoon' || waveTwo || waveThree) && !arsenal) return false;
  // Town gear: the player's only (computer cars never carry it), and only behind its switch.
  if (weapon === 'water' && (enemy || !waterCannonEnabled(duel))) return false;
  if (waveThree && !arsenalWaveThreeEnabled(duel) &&
      !(enemy && warlordFight(duel, actor)?.fullArsenal === true)) return false;
  if (enemy && warlordFight(duel, actor)?.mayUseWeapon?.(duel, actor, weapon) === false) return false;
  if (arsenal && carEffect(actor, 'disabled')) return false;
  if (arsenal && enemy && !actor.weaponLoadout?.includes(weapon)) return false;
  let cooldowns = combat.cooldowns;
  if (arsenal && enemy) {
    cooldowns = cpuCooldowns.get(actor);
    if (!cooldowns) cpuCooldowns.set(actor, cooldowns = {});
  }
  if ((!enemy || arsenal) && cooldowns[weapon] > 0) return false;
  if ((arsenal || eastRider) && weapon === 'crossbow' && !warnedAttack) {
    const origin = point(duel, actor);
    const level = enemy ? 0 : combat.levels.crossbow || 0;
    const carry = enemy ? null : velocity(actor, origin);
    target = targetFor(duel, actor, enemy ? {range: actor.roadRider?.shotRange ?? T.cpu.attackRange, origin} : {
      origin,
      rangeForTarget: candidate => {
        const {dx, dz, speed} = crossbowAim(duel, actor, candidate, origin, level, false, true);
        return Math.hypot(dx * speed + carry.x, dz * speed + carry.z) * T.crossbow.lifetime;
      },
    });
    // A player may still fire straight through smoke; CPUs cannot aim blind.
    if (!target && enemy) return false;
    straightShot = !target;
  }

  const at = point(duel, actor);
  if (warnedAttack && (warnedAttack !== actor.roadRider?.attack || warnedAttack.releaseAt > state.stageTimeSec)) return false;
  if (eastRider && weapon === 'crossbow' && !warnedAttack) {
    if (!target) return false;
    const from = aimPoint(duel, target);
    const prediction = predictedPoint(duel, target, NIGHT_1_RIDER_WARNING_SECONDS);
    const aim = {...prediction, groundY: prediction.y,
      y: prediction.y + (target.airHeight || 0) + duel._vehicleSpec(target).height / 2};
    const across = (from.x - at.x) * Math.cos(at.heading) - (from.z - at.z) * Math.sin(at.heading);
    return warnNight1RiderAttack(duel, actor, weapon, at, across > 0 ? -1 : 1, aim);
  }
  const level = enemy ? 0 : combat.levels[weapon] || 0;
  const object = nightBolt && !enemy ? night1BoltTarget(duel, at,
    at.heading + (actor.headingError || 0), (T.crossbow.baseSpeed + T.crossbow.speedPerLevel * level) * T.crossbow.lifetime) : null;
  if (nightBolt && !enemy && (object || !target)) straightShot = true;
  if (rearHazard) {
    const hazard = weapon === 'oil' ? deployOil(duel, actor) :
      weapon === 'caltrops' ? deployCaltrops(duel, actor, level) : deploySmoke(duel, actor);
    if (!hazard) return false;
  } else if (weapon === 'harpoon') {
    if (!launchHarpoon(duel, actor, enemy, level)) return false;
  } else if (weapon === 'rockets') {
    if (!startRocketVolley(duel, actor, level)) return false;
  } else if (weapon === 'flamethrower') {
    if (!startFlamethrower(duel, actor, level)) return false;
  } else if (weapon === 'magnet') {
    if (!startScrapMagnet(duel, actor)) return false;
  } else if (weapon === 'mortar') {
    if (!launchMortar(duel, actor, level)) return false;
  } else if (weapon === 'tesla') {
    if (!startTeslaCharge(duel, actor)) return false;
  } else if (weapon === 'decoy') {
    if (!deployDecoyDrone(duel, actor)) return false;
  } else if (weapon === 'nitro') {
    if (!startNitroRam(duel, actor, level)) return false;
  } else if (weapon === 'water') {
    if (!startWaterCannon(duel, actor, level)) return false;
  } else if (weapon === 'ufo') {
    if (enemy) return fireCpuUfo(duel, actor, at);
    const destination = ufoDestination(duel);
    if (destination.kind === 'blocked') {
      duel._callout(destination.reason === 'lap-used' ? 'UFO / ONE JUMP PER LAP' :
        destination.reason === 'charging' ? 'UFO / CHARGES AT FIRST GATE' :
        destination.reason === 'checkpoint' ? 'UFO / CHECKPOINT AHEAD' :
        'UFO / NO SAFE LANDING', T.ufo.calloutSeconds);
      return false;
    }
    if (!destination.arena) combat.ufoUsedLaps[state.completedLaps] = true;
    relocate(state, {s: destination.toS, lateral: destination.lateral,
      ...(destination.arena ? {headingError: destination.headingError} : {})});
    const surface = duel._drivingSurface(state.s, state.lateral, duel.car);
    state.speedMph = Math.sign(state.speedMph) *
      Math.min(Math.abs(state.speedMph), surface.speedLimit);
    state.routeId = duel._surface(state.s, state.lateral).shortcutId || null;
    state.routeLap = state.routeId ? state.completedLaps + 1 : null;
    state.assistedLaps ??= (state.lapTimes || []).map(() => false);
    state.assistedLap = true;
    duel._callout(destination.arena ? `UFO / HOP ${Math.round(destination.gainMeters)} m` :
      `UFO / JUMP +${Math.round(destination.gainMeters)} m TO ${Math.round(destination.toS)} m`,
      T.ufo.calloutSeconds);
    combat.lastUfo = {...destination};
    combat.shield = Math.max(combat.shield, T.ufo.invulnerability);
    state.invulnerableSec = Math.max(state.invulnerableSec, T.ufo.invulnerability);
    burst(combat, at, 'ufo');
    burst(combat, point(duel, state), 'ufo');
  } else if (weapon === 'star') {
    if (enemy) {
      if (actor === state.rival) combat.rivalShield = T.shieldDuration;
      else actor.combatShield = T.shieldDuration;
    } else {
      combat.shield = T.shieldDuration;
      state.invulnerableSec = Math.max(state.invulnerableSec, T.shieldDuration);
    }
    burst(combat, at, 'star');
  } else {
    if (weapon === 'crossbow' && !straightShot && (!target || (enemy && state.arena?.mode === 'fuel-run'
      ? arenaTargetOutOfPlay(duel, target)
      : target.finished || target.crushed || target.combatWrecking))) return false;
    const count = weapon === 'bomb' ? T.bomb.baseCount + T.bomb.countPerLevel * level : 1;
    if (combat.projectiles.length + count > T.projectileLimit) return false;
    const modernProjectile = state.mode === 'wasteland' && wastelandRulesActive(state);
    // Preserve the old bolt launch when the switch is off. Bombs already
    // inherit the thrower's velocity; the new rule extends this to bolts.
    const carry = weapon === 'bomb' || modernProjectile ? velocity(actor, at) : null;
    const carryX = carry?.x || 0;
    const carryZ = carry?.z || 0;

    for (let index = 0; index < count; index++) {
      let dx, dz, speed;
      let aimBias = 0;
      let vy = T.projectileInitialVerticalSpeed;
      if (weapon === 'bomb') {
        const angle = at.heading + index * Math.PI * 2 / count;
        dx = Math.sin(angle);
        dz = Math.cos(angle);
        speed = T.bomb.launchSpeed;
      } else {
        const aim = crossbowAim(duel, actor, target, at, level, straightShot,
          !warnedAttack && (enemy || modernProjectile), warnedAttack?.aim ?? object);
        const {goal, length} = aim;
        ({dx, dz, speed} = aim);
        if (enemy) {
          const baseSpread = CPU_COMBAT[state.cpuDifficulty]?.aimError ?? CPU_COMBAT.medium.aimError;
          const spread = state.cpuDifficulty === 'medium' && !duel.stageDef.arena &&
            duel.roadsideKnockAwayEnabled()
            ? baseSpread * T.roadside.mediumAimErrorMultiplier : baseSpread;
          const error = makeRng((duel.seed ^
            (state.stageIndex * T.cpu.aimSeedStageSalt) ^
            ((warnedAttack?.shot ?? combat.aiShot) * T.cpu.aimSeedShotSalt)) >>> 0).range(-spread, spread);
          aimBias = error;
          const x = dx * Math.cos(error) + dz * Math.sin(error);
          dz = dz * Math.cos(error) - dx * Math.sin(error);
          dx = x;
        }
        if (nightBolt) {
          const closingSpeed = speed + dx * carryX + dz * carryZ;
          vy = (straightShot && !object ? 0 : aim.aimY - at.y) /
            Math.max(T.projectileSpawnOffset, length - T.projectileSpawnOffset) * closingSpeed;
        } else vy = (goal.y - at.y - T.crossbow.aimHeightOffset) / length * speed;
      }
      const projectile = {
        id: ++combat.serial, kind: weapon, enemy, level,
        x: at.x + dx * T.projectileSpawnOffset,
        y: at.y + (nightBolt ? 0 : T.projectileSpawnHeight),
        z: at.z + dz * T.projectileSpawnOffset,
        vx: dx * speed + carryX,
        vz: dz * speed + carryZ,
        vy, age: 0,
        ...(eastRider && warnedAttack && weapon === 'crossbow' ? {night1WarnedBolt: true} : {}),
        ...(modernProjectile && weapon === 'crossbow' && !straightShot && !warnedAttack ? {
          targetIndex: enemy ? (state.arena && target !== state ? state.opponents.indexOf(target) : -1)
            : state.opponents.indexOf(target),
          ...(arsenal ? {targetId: targetIdentity(duel, target),
            attackerId: targetIdentity(duel, actor)} : {}),
          launchBearing: Math.atan2(dx * speed + carryX, dz * speed + carryZ),
          ...(enemy ? {aimBias} : {}),
        } : {}),
        ...(enemy && actor !== state.rival ? {sourceIndex: state.opponents.indexOf(actor)} : {}),
        ...(state.arena ? {ownerId: combatOwnerId(duel, actor)} : {}),
      };
      if (modernProjectile && weapon === 'crossbow') boltLaunchSpeed(projectile);
      if (projectile.night1WarnedBolt && eastRiderBraked(state, warnedAttack))
        loftNight1Bolt(duel, projectile, warnedAttack.aim);
      combat.projectiles.push(projectile);
    }
  }
  if (!enemy || arsenal) cooldowns[weapon] = arsenal
    ? WEAPONS[weapon].cooldown / 1.15 ** level
    : WEAPONS[weapon].cooldown * (1 - level * T.cooldownUpgradeDiscount);
  duel.emit({weaponFired: weapon, actor, enemy});
  return true;
}
