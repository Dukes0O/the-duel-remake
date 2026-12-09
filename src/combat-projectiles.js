import {targetFor, targetIdentity, actorForTarget} from './arsenal/targeting.js';
import {steerHarpoon, harpoonTravelStep, hitHarpoon} from './arsenal/harpoon.js';
import {contactZone, sweepObstacle} from './collision.js';
import {point, aimPoint, predictedPoint, burst, arsenalEnabled, boltLaunchSpeed} from './combat-weapons.js';
import {applyArmorDamage, combatArmorEnabled} from './combat-armor.js';
import {combatCarGround} from './combat-actors.js';
import {night1BridgeBodies, night1Combat, noteNight1BrakeSuccess, noteNight1EastAttack} from './world/jobs/night-1-combat.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {tickCombatScoring} from './combat-scoring.js';
import {damageRaider} from './raiders.js';
import {arenaDamageBlocked, arenaStrikeCandidates, arenaTargetOutOfPlay} from './combat-teams.js';
import {FIGHTER_RULES} from './onfoot.js';
import {stepGearProjectile} from './crew-gear/projectiles.js';
import {stepRocketPod} from './arsenal/rockets.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {carFighterTargets, fighterBody, hitCarFighter, splashCarFighter} from './crew-gear/contacts.js';
import {cpuCrewAimPoint} from './crew-gear/cpu-crews.js';
import {isConvoyRig} from './arena/modes/convoy-raid.js';
import {convoyBlastDistance} from './arena/convoy.js';
import {ambushFortTargets, damageAmbushFort} from './arena/modes/ambush-alley.js';
import {livePeopleForHarm, peopleHarmSolidGrid, reportPeopleBlast,
  reportPeopleBolt} from './world/jobs/people-harm-runtime.js';
import {reportWorldJobThingHit, worldJobHitTargets} from './arena/modes/world-job.js';

const T = COMBAT_TUNING;
const HOLDOUT_FIREWORK_COLOURS = [0xffcf46, 0x55eaff, 0xff65c8, 0x99ff66, 0xff864d];

// RADIO-HOLDOUT-HOME: the fireworks third. The rocket bursts in colour (a fixed spread of stars, so no draw is spent)
// and every raid rider within the ring is knocked off his bike, taking the fling an ambush knock-down takes.
function launchHoldoutFireworks(duel, projectile, radius, owner) {
  const combat = duel.state.combat;
  const stars = Array.from({length: 24}, (_, n) => {
    const angle = n * 2.399963, up = -.6 + 1.5 * ((n * 7) % 24) / 23, velocity = 8 + (n % 5) * 1.4;
    const horizontal = Math.sqrt(Math.max(0, 1 - up * up)) * velocity;
    return {vx: Math.sin(angle) * horizontal, vy: up * velocity, vz: Math.cos(angle) * horizontal,
      colour: HOLDOUT_FIREWORK_COLOURS[n % HOLDOUT_FIREWORK_COLOURS.length], x: 0, y: 0, z: 0, fade: 1};
  });
  burst(combat, {x: projectile.x, y: projectile.y + 2, z: projectile.z, stars}, 'raider-fireworks');
  duel.emit({arenaTell: {id: 'radio.holdout.fireworks', cue: 'radio.holdout.fireworks',
    position: {x: projectile.x, y: projectile.y, z: projectile.z}}});
  for (const zone of duel.state.raids?.zones || []) for (const raider of zone.raiders) {
    if (!raider.homeRaid || raider.homeSneak || raider.knockedDown || !(raider.health > 0)) continue;
    const distance = Math.hypot(raider.x - projectile.x, raider.z - projectile.z);
    if (distance < radius) damageRaider(duel, raider, raider.health, {owner, source: 'onFoot',
      impact: {x: raider.x - projectile.x, z: raider.z - projectile.z}});
  }
}
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const angleDifference = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function steerBolt(duel, projectile, dt, sampleSeconds = dt * .5) {
  if (projectile.kind !== 'crossbow' || !Number.isInteger(projectile.targetIndex) ||
      !Number.isFinite(projectile.launchBearing) || !(dt > 0)) return;
  const state = duel.state;
  const launchSpeed = boltLaunchSpeed(projectile);
  let target = projectile.targetIndex < 0 ? state : state.opponents[projectile.targetIndex];
  if (arsenalEnabled(duel) && !projectile.raid) {
    const attacker = actorForTarget(duel, projectile.attackerId) ||
      (projectile.enemy ? state.opponents[projectile.sourceIndex || 0] : state);
    const remainingLife = Math.max(0, T.crossbow.lifetime - projectile.age);
    target = targetFor(duel, attacker, {
      range: launchSpeed * remainingLife, origin: projectile,
      lockedTargetId: projectile.targetId || (target && targetIdentity(duel, target)),
    });
    if (target) projectile.targetId = targetIdentity(duel, target);
    else projectile.targetIndex = null;
  }
  if (!target || (projectile.enemy && state.arena?.mode === 'fuel-run'
    ? arenaTargetOutOfPlay(duel, target)
    : target.finished || target.crushed || target.combatWrecking)) return;
  const speed = Math.hypot(projectile.vx, projectile.vz);
  if (!(speed > 0)) return;
  // Sample biased enemy guidance halfway through the step. At close range,
  // aiming only from the old position adds a frame-rate-dependent angular lag.
  const biasedEnemy = projectile.enemy && Number.isFinite(projectile.aimBias);
  const sampleX = projectile.x + (biasedEnemy ? projectile.vx * sampleSeconds : 0);
  const sampleZ = projectile.z + (biasedEnemy ? projectile.vz * sampleSeconds : 0);
  const at = aimPoint(duel, target);
  const travel = Math.min(T.crossbow.leadTime,
    Math.hypot(at.x - sampleX, at.z - sampleZ) / speed);
  const future = predictedPoint(duel, target, travel);
  // Enemy accuracy remains a property of the shot while its target moves.
  // Re-aiming at the unbiased lead point would erase the difficulty spread.
  const bias = biasedEnemy ? projectile.aimBias : 0;
  const desired = Math.atan2(future.x - sampleX, future.z - sampleZ) + bias;
  const launch = projectile.launchBearing;
  const goal = launch + clamp(angleDifference(launch, desired),
    -T.crossbow.homingConeRadians, T.crossbow.homingConeRadians);
  const current = Math.atan2(projectile.vx, projectile.vz);
  const step = T.crossbow.homingTurnRadiansPerSecond * dt;
  const next = current + clamp(angleDifference(current, goal), -step, step);
  projectile.vx = Math.sin(next) * speed;
  projectile.vz = Math.cos(next) * speed;
}

function steerRpg(duel, projectile, dt) {
  if (projectile.kind !== 'rpg' || !Number.isInteger(projectile.targetIndex)) return;
  let actor = projectile.targetIndex < 0 ? duel.state : duel.state.opponents[projectile.targetIndex];
  const attacker = actorForTarget(duel, projectile.attackerId) ||
    (projectile.enemy ? duel.state.opponents[projectile.sourceIndex || 0] : duel.state);
  if (arsenalEnabled(duel)) {
    actor=targetFor(duel,attacker,{range:T.foot.rpgLockRange*(projectile.lockRangeMultiplier||1),
      origin:projectile,lockedTargetId:projectile.targetId || (actor && targetIdentity(duel,actor))});
    if(actor)projectile.targetId=targetIdentity(duel,actor);
    else projectile.targetIndex=null;
  }
  if (!actor || actor.finished || actor.crushed || actor.combatWrecking) return;
  const speed = Math.hypot(projectile.vx, projectile.vy, projectile.vz);
  if (!(speed > 0)) return;
  const crewShot = projectile.enemy && projectile.crewId && attacker?.cpuCrew;
  const at = crewShot ? cpuCrewAimPoint(duel, actor) : point(duel, actor);
  const travel = Math.min(1, Math.hypot(at.x - projectile.x, at.z - projectile.z) / speed);
  const future = crewShot ? cpuCrewAimPoint(duel, actor, travel) : predictedPoint(duel, actor, travel);
  const dx = future.x - projectile.x, dy = future.y + T.pointHeight - projectile.y,
    dz = future.z - projectile.z;
  const distance = Math.hypot(dx, dy, dz);
  if (!(distance > 0)) return;
  const current = {x: projectile.vx / speed, y: projectile.vy / speed,
    z: projectile.vz / speed};
  const target = {x: dx / distance, y: dy / distance, z: dz / distance};
  const dot = clamp(current.x * target.x + current.y * target.y +
    current.z * target.z, -1, 1);
  const angle = Math.acos(dot);
  const fraction = angle > 0
    ? Math.min(1, T.foot.rpgTurnRadiansPerSecond * dt / angle) : 1;
  const x = current.x + (target.x - current.x) * fraction;
  const y = current.y + (target.y - current.y) * fraction;
  const z = current.z + (target.z - current.z) * fraction;
  const magnitude = Math.hypot(x, y, z);
  if (magnitude < 1e-6) return;
  const scale = speed / magnitude;
  projectile.vx = x * scale;
  projectile.vy = y * scale;
  projectile.vz = z * scale;
}

function hit(duel, actor, projectile, power, enemy, armorOptions = {}) {
  const state = duel.state;
  const combat = state.combat;
  if (!actor) return;
  const trafficInModernCombat = state.mode === 'wasteland' &&
    wastelandRulesActive(state) && state.traffic.includes(actor);
  const shielded = trafficInModernCombat ? false : actor === state
    ? combat.shield > 0 || state.invulnerableSec > 0
    : state.opponents.length <= 1 || actor === state.rival
      ? combat.rivalShield > 0
      : state.opponents.includes(actor) && (actor.combatShield || 0) > 0;
  if (actor.finished || actor.crushed || actor.combatWrecking || shielded ||
      (projectile.kind === 'bomb' && actor.bombImpactCooldown > 0)) return;
  if (state.arena && arenaDamageBlocked(duel, actor, projectile.ownerId)) return;

  const where = point(duel, actor);
  const normal = Math.sign((where.x - projectile.x) * Math.cos(where.heading) -
    (where.z - projectile.z) * Math.sin(where.heading)) || 1;
  const renderedTurn = actor === state
    ? (actor.slipAngle || 0) + (actor.crashSpin || 0)
    : actor !== state.rival && actor.dir < 0 ? Math.PI : 0;
  const heading = where.heading + (actor.headingError || 0) + renderedTurn;
  let nx = where.x - projectile.x;
  let nz = where.z - projectile.z;
  // An exact overlap has no visible side; use travel, then the rear default.
  if (nx * nx + nz * nz < T.hit.overlapEpsilon) {
    nx = projectile.vx || 0;
    nz = projectile.vz || 0;
  }
  if (nx * nx + nz * nz < T.hit.overlapEpsilon) {
    nx = Math.sin(heading);
    nz = Math.cos(heading);
  }
  const zone = contactZone(nx, nz, heading);
  actor.speedMph *= 1 - power * T.hit.speedLoss;
  actor.pushVelocity = Math.max(-T.hit.pushLimit, Math.min(T.hit.pushLimit,
    (actor.pushVelocity || 0) + normal * power * T.hit.pushImpulse));
  actor.headingError = Math.max(-T.hit.turnLimit, Math.min(T.hit.turnLimit,
    (actor.headingError || 0) + normal * power * T.hit.turnImpulse));
  actor.damageZones ??= {front: 0, rear: 0, left: 0, right: 0};
  actor.damageZones[zone] = Math.min(T.hit.damageLimit, actor.damageZones[zone] + power);

  // One bomb ring makes one shove, even if several explosions overlap.
  if (projectile.kind === 'bomb') actor.bombImpactCooldown = T.bomb.impactCooldown;
  if (actor === state) {
    state.crashFlash = T.hit.flashSeconds;
    state.impactStrength = power;
    duel._callout('INCOMING / ARMOR HIT', T.hit.calloutSeconds);
  } else if (state.opponents.includes(actor) && !actor.decoy && !enemy) {
    combat.hits++;
    duel._callout('DIRECT HIT / RIVAL SHOVED', T.hit.calloutSeconds);
  }
  // Preserve the audio-facing hit position and the first-rival event fields.
  duel.emit({
    combatHit: true,
    strength: power,
    enemy,
    ...(projectile.raid ? {owner: 'raider', raidZone: projectile.raidZone} : {}),
    victim: actor === state ? 'player' : state.opponents.includes(actor) ? 'rival' : 'traffic',
    hitPosition: isConvoyRig(duel, actor) && armorOptions.hitPosition ? {
      x: armorOptions.hitPosition.x, y: armorOptions.hitPosition.y, z: armorOptions.hitPosition.z,
    } : {x: where.x, y: where.y, z: where.z},
  });
  const removed = applyArmorDamage(duel, actor, projectile.kind === 'rpg'
    ? armorOptions.splash ? 'rpg-splash' : 'rpg-direct'
    : projectile.kind === 'bomb' ? 'bomb' : 'crossbow',
    {level: projectile.level, ...armorOptions,
      ...(projectile.kind !== 'bomb' && !armorOptions.splash ? {contactFace: zone} : {}),
      owner: projectile.raid ? 'raider' : state.arena ? projectile.ownerId : enemy ? 'cpu' : 'player'});
  if (removed > 0 && actor === state && projectile.night1WarnedBolt) noteNight1EastAttack(duel, 'bolt');
  return removed;
}

function sweptApproach(projectile, old, target, radius) {
  const dx = projectile.x - old.x;
  const dz = projectile.z - old.z;
  const distanceSquared = dx * dx + dz * dz;
  const toX = target.x - old.x;
  const toZ = target.z - old.z;
  const centerFraction = distanceSquared
    ? (toX * dx + toZ * dz) / distanceSquared
    : 0;
  const closestFraction = Math.max(0, Math.min(1, centerFraction));
  const distance = Math.hypot(old.x + closestFraction * dx - target.x,
    old.z + closestFraction * dz - target.z);
  // Compare the first point where the sweep enters each vehicle's radius.
  // A center projection can put a wider, nearer car behind a narrower one.
  const perpendicularSquared = Math.max(0,
    toX * toX + toZ * toZ - centerFraction * centerFraction * distanceSquared);
  const entryFraction = distanceSquared
    ? Math.max(0, centerFraction -
      Math.sqrt(Math.max(0, radius * radius - perpendicularSquared) / distanceSquared))
    : 0;
  return {
    fraction: entryFraction,
    distance,
  };
}

function sweptVehicleContact(projectile, old, from, to, radius, height) {
  // Move both bodies through the frame. Their relative X/Z path must enter
  // the vehicle's radius while their relative Y enters its hit band.
  const startX = old.x - from.x, startZ = old.z - from.z;
  const endX = projectile.x - to.x, endZ = projectile.z - to.z;
  const dx = endX - startX, dz = endZ - startZ;
  const a = dx * dx + dz * dz;
  const c = startX * startX + startZ * startZ - radius * radius;
  let horizontalStart = 0, horizontalEnd = 1;
  if (a < 1e-12) {
    if (c >= 0) return null;
  } else {
    const b = 2 * (startX * dx + startZ * dz);
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return null;
    const root = Math.sqrt(discriminant);
    horizontalStart = Math.max(0, (-b - root) / (2 * a));
    horizontalEnd = Math.min(1, (-b + root) / (2 * a));
    if (horizontalStart > horizontalEnd) return null;
  }

  const startY = old.y - from.y;
  const dy = projectile.y - to.y - startY;
  let verticalStart = 0, verticalEnd = 1;
  if (Math.abs(dy) < 1e-12) {
    if (Math.abs(startY) >= height) return null;
  } else {
    const low = (-height - startY) / dy;
    const high = (height - startY) / dy;
    verticalStart = Math.max(0, Math.min(low, high));
    verticalEnd = Math.min(1, Math.max(low, high));
    if (verticalStart > verticalEnd) return null;
  }
  const fraction = Math.max(horizontalStart, verticalStart);
  return fraction <= Math.min(horizontalEnd, verticalEnd) ? {fraction} : null;
}

export function tickImpactCooldowns(duel, dt) {
  const state = duel.state;
  state.bombImpactCooldown = Math.max(0, (state.bombImpactCooldown || 0) - dt);
  for (const opponent of state.opponents) {
    opponent.bombImpactCooldown = Math.max(0, (opponent.bombImpactCooldown || 0) - dt);
  }
  for (const actor of state.traffic) {
    if (actor) actor.bombImpactCooldown = Math.max(0, (actor.bombImpactCooldown || 0) - dt);
  }
}

function stepNight1Overflight(bolt, dt) {
  const flight = bolt.night1Overflight;
  const advance = Math.min(dt, flight.duration - bolt.age);
  bolt.age += advance;
  const progress = Math.min(1, bolt.age / flight.duration);
  const rise = flight.y - flight.fromY;
  bolt.x += bolt.vx * advance;
  bolt.z += bolt.vz * advance;
  bolt.y = flight.fromY + rise * progress + flight.lift * progress * (1 - progress);
  bolt.vy = (rise + flight.lift * (1 - 2 * progress)) / flight.duration;
  if (progress < 1) return true;
  Object.assign(bolt, {x: flight.x, y: flight.y, z: flight.z});
  return false;
}

function tracePeopleShot(world, projectile, old, firstContact) {
  if (!world?.peopleHarmOn || projectile.enemy || projectile.raid ||
      (projectile.kind !== 'rpg' && projectile.kind !== 'crossbow')) return null;
  let contact = null;
  for (const person of livePeopleForHarm(world)) {
    const center = {...person.position, y: person.position.y + person.height / 2};
    const hit = sweptVehicleContact(projectile, old, center, center, person.radius, person.height / 2);
    if (!hit || hit.fraction >= firstContact) continue;
    firstContact = hit.fraction;
    contact = {...hit, person};
  }
  const solids = peopleHarmSolidGrid(world)?.near(old.x, old.z, projectile.x, projectile.z, .08) ?? [];
  for (const wall of solids) {
    if (wall.kind === 'person' || wall.kind === 'vehicle') continue;
    const hit = sweepObstacle(old, projectile, wall, 0, {halfWidth: .04, halfLength: .04, height: .08});
    if (!hit || hit.t >= firstContact) continue;
    firstContact = hit.t;
    // Leave the detonation on the side the shot reached.
    contact = {fraction: Math.max(0, hit.t - .05 / Math.hypot(projectile.x - old.x, projectile.z - old.z))};
  }
  return contact;
}

export function stepProjectiles(duel, dt, onPlayerCrossbowHit) {
  const state = duel.state;
  const combat = state.combat;
  tickCombatScoring(duel);
  const live = [];
  const modernProjectiles = state.mode === 'wasteland' && wastelandRulesActive(state);
  const night = night1Combat(duel);
  const bridgeBanks = night ? night1BridgeBodies(duel) : [];
  for (const projectile of combat.projectiles) {
    if (projectile.night1Overflight) {
      if (stepNight1Overflight(projectile, dt)) live.push(projectile);
      else noteNight1BrakeSuccess(duel, 'bolt', projectile.night1Overflight);
      continue;
    }
    if (projectile.crewGearShot) {
      if (stepGearProjectile(duel, projectile, dt)) live.push(projectile);
      continue;
    }
    if (projectile.kind === 'rocket-pod') {
      if (stepRocketPod(duel, projectile, dt)) live.push(projectile);
      continue;
    }
    const old = {x: projectile.x, y: projectile.y, z: projectile.z};
    const biasedEnemyBolt = modernProjectiles && projectile.kind === 'crossbow' &&
      projectile.enemy && Number.isFinite(projectile.aimBias);
    if (modernProjectiles) {
      steerBolt(duel, projectile, biasedEnemyBolt ? dt / 2 : dt, dt / 2);
      steerRpg(duel, projectile, dt);
      if (projectile.kind === 'harpoon') steerHarpoon(duel, projectile, dt);
    }
    projectile.age += dt;
    const travelStep = projectile.kind === 'harpoon' ? harpoonTravelStep(projectile, dt) : dt;
    projectile.x += projectile.vx * travelStep;
    projectile.z += projectile.vz * travelStep;
    projectile.y += projectile.vy * travelStep;
    // Travel with the midpoint direction, then retain the endpoint direction
    // for the next step. Two half-turn budgets preserve the full-step cap.
    if (biasedEnemyBolt) steerBolt(duel, projectile, dt / 2, 0);
    if (projectile.kind === 'bomb') projectile.vy -= T.bomb.gravity * dt;

    // World-job targets observe real projectile sweeps. This is a side
    // channel: the existing projectile collision and damage path still runs.
    if (state.arena?.mode === 'world-job') {
      projectile.worldJobHits ??= [];
      for (const thing of worldJobHitTargets(duel)) {
        if (projectile.worldJobHits.includes(thing.id)) continue;
        const at = thing.position;
        const approach = sweptApproach(projectile, old, at, thing.radius);
        if (approach && approach.distance < thing.radius &&
            Math.abs(projectile.y - (at.y ?? 0)) < T.projectileHitHeight + 1) {
          projectile.worldJobHits.push(thing.id);
          reportWorldJobThingHit(duel, {...thing, weapon:projectile.kind,
            hitId:projectile.id, damage: thing.kind === 'furnace-vent' ? 1 : undefined});
        }
      }
    }

    const nearest = duel.course.nearest(projectile.x, projectile.z);
    let floor = duel.course.groundAt(nearest.s, nearest.lateral, night ? old.y - T.pointHeight : undefined).y;
    let target = null;
    let raiderTarget = null;
    let fighterTarget = null;
    let fortTarget = null;
    let firstContact = Infinity;
    for (const actor of projectile.raid ? [state, ...state.opponents]
      : state.arena ? arenaStrikeCandidates(duel, projectile.ownerId)
        : projectile.enemy ? [state, ...(arsenalEnabled(duel) ? state.opponents.filter(actor =>
          actor.drone && actor.ownerId === 'player') : [])] : state.opponents) {
      const at = point(duel, actor);
      const vehicle = duel._vehicleSpec(actor);
      const radius = vehicle.halfWidth + T.projectileRadiusPadding;
      let approach;
      if (modernProjectiles) {
        const stoppedRig = isConvoyRig(duel, actor) && actor.speedMph === 0;
        const from = combatCarGround(duel, actor, !stoppedRig);
        // Bolts must cross the car's body, from its base to its actual roof.
        // Keep the existing hit band for bombs and RPGs.
        const halfHeight = projectile.kind === 'crossbow'
          ? vehicle.height / 2 : T.projectileHitHeight;
        const centerHeight = projectile.kind === 'crossbow'
          ? halfHeight : T.pointHeight;
        from.y += centerHeight + (actor.prevAirHeight ?? actor.airHeight ?? 0);
        at.y += centerHeight - T.pointHeight;
        approach = sweptVehicleContact(projectile, old, from, at, radius,
          halfHeight);
      } else if (Math.abs(projectile.y - at.y) < T.projectileHitHeight) {
        const legacy = sweptApproach(projectile, old, at, radius);
        if (legacy.distance < radius) approach = legacy;
      }
      if (approach && approach.fraction < firstContact) {
        firstContact = approach.fraction;
        target = actor;
      }
    }
    if (modernProjectiles && ['crossbow', 'rpg'].includes(projectile.kind)) {
      for (const candidate of carFighterTargets(duel, projectile)) {
        if (candidate.raider) continue;
        const fighter = candidate.fighter;
        const center = fighterBody(fighter);
        const approach = sweptVehicleContact(projectile, old, center, center,
          FIGHTER_RULES.radius, FIGHTER_RULES.height / 2);
        if (approach && approach.fraction < firstContact) {
          firstContact = approach.fraction; target = null; fighterTarget = fighter;
        }
      }
    }
    if (modernProjectiles && !projectile.enemy && !projectile.raid &&
        ['rpg', 'crossbow'].includes(projectile.kind)) {
      for (const zone of state.raids?.zones || []) {
        for (const raider of zone.raiders) {
          if (raider.knockedDown) continue;
          const center = {x: raider.x, y: raider.y + .9, z: raider.z};
          const approach = sweptVehicleContact(projectile, old, center,
            center, T.raider.hitRadius, T.raider.hitHeight);
          if (approach && approach.fraction < firstContact) {
            firstContact = approach.fraction;
            target = null;
            raiderTarget = raider;
            fighterTarget = null;
          }
        }
      }
    }
    if (projectile.kind === 'rpg' && projectile.raid &&
        state.arena?.mode === 'ambush-alley') {
      for (const cover of ambushFortTargets(duel)) {
        const approach = sweepObstacle(old, projectile, cover, 0,
          {halfWidth: .08, halfLength: .08, height: .16});
        if (approach && approach.t < firstContact) {
          firstContact = approach.t; fortTarget = cover;
          target = null; raiderTarget = null; fighterTarget = null;
        }
      }
    }
    if (bridgeBanks.length && (projectile.kind === 'crossbow' || projectile.kind === 'harpoon')) {
      let bankContact = false;
      for (const bank of bridgeBanks) {
        const approach = sweepObstacle(old, projectile, bank, 0,
          {halfWidth: .04, halfLength: .04, height: .08});
        if (approach && approach.t < firstContact) {firstContact = approach.t; bankContact = true;}
      }
      if (bankContact) {
        const at = {x: old.x + (projectile.x - old.x) * firstContact,
          y: old.y + (projectile.y - old.y) * firstContact, z: old.z + (projectile.z - old.z) * firstContact};
        burst(combat, at, 'spark');
        continue;
      }
    }
    const localShot = tracePeopleShot(state.arena?.worldJob, projectile, old, firstContact);
    if (localShot) {
      firstContact = localShot.fraction;
      target = raiderTarget = fighterTarget = fortTarget = null;
    }
    const contact = !!localShot || !!target || !!raiderTarget || !!fighterTarget || !!fortTarget;
    const rpgLifetime = (Number.isInteger(projectile.targetIndex) || projectile.homeTower === true) &&
      Number.isFinite(projectile.lifetimeSeconds)
      ? clamp(projectile.lifetimeSeconds, T.foot.rpgLifetimeSeconds,
        T.foot.rpgLifetimeSeconds * 1.25 * (projectile.homeTower === true ? 1.25 : 1))
      : T.foot.rpgLifetimeSeconds;
    const expired = projectile.kind === 'harpoon' ? projectile.travelled >= 50 - 1e-10 : projectile.age > (projectile.kind === 'bomb'
      ? T.bomb.lifetime : projectile.kind === 'rpg'
        ? rpgLifetime : T.crossbow.lifetime);
    if (!contact && projectile.y > floor + T.projectileFloorClearance && !expired) {
      live.push(projectile);
      continue;
    }

    const hitPosition = target && modernProjectiles ? {
      x: old.x + (projectile.x - old.x) * firstContact,
      y: old.y + (projectile.y - old.y) * firstContact,
      z: old.z + (projectile.z - old.z) * firstContact,
    } : {x: projectile.x, y: projectile.y, z: projectile.z};
    if (projectile.kind === 'harpoon') {
      if (target) hitHarpoon(duel, target, projectile, hitPosition);
      continue;
    }

    const bombRadius = T.bomb.radius + T.bomb.radiusPerLevel * projectile.level;
    const rpgSplashRadius = Number.isFinite(projectile.splashRadius) &&
      projectile.splashRadius > 0 ? projectile.splashRadius : T.foot.rpgSplashRadius;
    if (combatArmorEnabled(duel) && projectile.kind === 'bomb' &&
        projectile.age < T.armor.bombArmingSeconds) {
      const thrower = projectile.enemy
        ? state.opponents[projectile.sourceIndex] || state.rival
        : state;
      if (thrower) {
        const at = point(duel, thrower);
        if (Math.hypot(at.x - projectile.x, at.z - projectile.z) < bombRadius) {
          projectile.y = Math.max(projectile.y, floor + T.projectileFloorClearance);
          live.push(projectile);
          continue;
        }
      }
    }

    if (combatArmorEnabled(duel) && projectile.kind === 'rpg' &&
        projectile.age < T.armor.bombArmingSeconds &&
        Math.hypot(projectile.x - projectile.launchX,
          projectile.z - projectile.launchZ) < rpgSplashRadius) {
      projectile.y = Math.max(projectile.y, floor + T.projectileFloorClearance);
      live.push(projectile);
      continue;
    }

    if (localShot || raiderTarget || fighterTarget || fortTarget || target && isConvoyRig(duel, target)) {
      projectile.x = old.x + (projectile.x - old.x) * firstContact;
      projectile.y = old.y + (projectile.y - old.y) * firstContact;
      projectile.z = old.z + (projectile.z - old.z) * firstContact;
      const impactGround = duel.course.nearest(projectile.x, projectile.z);
      floor = duel.course.groundAt(impactGround.s, impactGround.lateral, night ? old.y - T.pointHeight : undefined).y;
    }

    burst(combat, {
      x: projectile.x,
      y: Math.max(floor + T.projectileBurstFloorClearance, projectile.y),
      z: projectile.z,
    }, projectile.kind === 'bomb' || projectile.kind === 'rpg' ? 'blast' : 'spark');
    if (projectile.kind === 'rpg' || projectile.kind === 'bomb' && !combat.blastSound) {
      duel.emit({combatExplosion: true,
        ...(projectile.kind === 'rpg' ? {
          audioWeapon: 'rpg', audioImpact: contact ? 'direct' : 'splash'} : {}),
        hitPosition: {
        x: projectile.x, y: projectile.y, z: projectile.z}});
      combat.blastSound = T.bomb.soundCooldown;
    }
    if (!projectile.enemy && !projectile.raid && (projectile.kind === 'bomb' || projectile.kind === 'rpg')) {
      const at = {...projectile, y: Math.max(floor + T.projectileBurstFloorClearance, projectile.y)};
      reportPeopleBlast(duel, at, projectile.kind === 'rpg' ? rpgSplashRadius : bombRadius, projectile.kind, localShot?.person);
    }
    if (projectile.kind === 'crossbow' && localShot?.person) reportPeopleBolt(duel, localShot.person);
    if (projectile.kind === 'bomb') {
      const thrower = projectile.enemy
        ? state.opponents[projectile.sourceIndex] || state.rival
        : state;
      for (const actor of [state, ...state.opponents, ...state.traffic]) {
        if (!actor || actor.alive === false) continue;
        const at = point(duel, actor);
        const distance = isConvoyRig(duel, actor) ? convoyBlastDistance(duel, actor, projectile) :
          Math.hypot(at.x - projectile.x, at.z - projectile.z, at.y - projectile.y);
        const radius = bombRadius;
        const selfDamage = actor === thrower ? T.bomb.selfDamage : 1;
        if (distance < radius) {
          hit(duel, actor, projectile,
            (1 - distance / radius) * T.bomb.blastPower *
            (1 + projectile.level * T.bomb.powerPerLevel) * selfDamage,
            projectile.enemy, {distanceFraction: distance / radius,
              self: actor === thrower, hitPosition: projectile, blastRadius: radius});
        }
      }
      if (modernProjectiles) {
        for (const candidate of carFighterTargets(duel, projectile))
          splashCarFighter(duel, candidate.fighter, projectile, bombRadius, candidate.raider);
      }
    } else if (projectile.kind === 'rpg') {
      if (projectile.raid && state.arena?.mode === 'ambush-alley') {
        const distance = ambushFortTargets(duel).reduce((best, cover) =>
          Math.min(best, Math.hypot(cover.x - projectile.x,
            cover.y + cover.height / 2 - projectile.y, cover.z - projectile.z)), Infinity);
        if (fortTarget || distance < rpgSplashRadius)
          damageAmbushFort(duel, fortTarget ? T.armor.rpgDirect :
            T.armor.rpgSplash * (1 - distance / rpgSplashRadius),
          {source: 'rpg', owner: 'raiders', hitPosition: {x: projectile.x, y: projectile.y, z: projectile.z}});
      }
      const owner = projectile.raid ? 'raider' : projectile.owner || (projectile.enemy ? 'cpu' : 'player');
      if (raiderTarget) damageRaider(duel, raiderTarget, T.raider.directDamage,
        {owner, source: 'onFoot', impact: {x: projectile.vx, z: projectile.vz}});
      if (contact) {
        const removed = target && hit(duel, target, projectile, 1.35, !!projectile.enemy,
          {hitPosition, blastRadius: rpgSplashRadius});
        if (removed > 0 && !projectile.enemy && !projectile.raid && state.opponents.includes(target)) {
          combat.notorietyEvents ??= [];
          if (combat.notorietyEvents.length < 256) combat.notorietyEvents.push({
            id: projectile.id, type: 'rpgDirectHit', owner: 'player', source: 'onFoot',
          });
        }
      }
      for (const actor of [state, ...state.opponents, ...state.traffic]) {
        if (!actor || actor === target || actor.alive === false) continue;
        const at = point(duel, actor);
        const distance = isConvoyRig(duel, actor) ? convoyBlastDistance(duel, actor, projectile) :
          Math.hypot(at.x - projectile.x, at.y - projectile.y, at.z - projectile.z);
        if (distance < rpgSplashRadius) hit(duel, actor, projectile,
          1 - distance / rpgSplashRadius, !!projectile.enemy,
          {splash: true, self: !projectile.raid &&
            actor === (projectile.enemy ? state.opponents[projectile.sourceIndex] : state),
            hitPosition: projectile, blastRadius: rpgSplashRadius});
      }
      if (fighterTarget) hitCarFighter(duel, fighterTarget, projectile,
        T.raider.directDamage, false, false, {source: 'onFoot'});
      for (const candidate of carFighterTargets(duel, projectile)) {
        if (candidate.raider || candidate.fighter === fighterTarget) continue;
        const at = fighterBody(candidate.fighter);
        const distance = Math.hypot(at.x - projectile.x, at.y - projectile.y, at.z - projectile.z);
        if (distance < rpgSplashRadius) hitCarFighter(duel, candidate.fighter, projectile,
          T.raider.splashDamage * (1 - distance / rpgSplashRadius), false, false, {source: 'onFoot'});
      }
      // RADIO-HOLDOUT-HOME: fireworks, the third rocket crate, burst every rocket in colour and knock a raid's riders
      // off their bikes in a ring half as wide again as the splash.
      const fireworks = !projectile.enemy && !projectile.raid && state.holdoutThirds?.fireworks === true;
      if (fireworks) launchHoldoutFireworks(duel, projectile, rpgSplashRadius * 1.5, owner);
      for (const zone of !projectile.enemy && !projectile.raid ? state.raids?.zones || [] : []) {
        for (const raider of zone.raiders) {
          if (raider === raiderTarget || raider.knockedDown) continue;
          const distance = Math.hypot(raider.x - projectile.x,
            raider.y + .9 - projectile.y, raider.z - projectile.z);
          if (distance < rpgSplashRadius) damageRaider(duel, raider,
            T.raider.splashDamage * (1 - distance / rpgSplashRadius), {owner, source: 'onFoot',
              impact: {x: raider.x - projectile.x, z: raider.z - projectile.z}});
        }
      }
    } else if (fighterTarget) {
      hitCarFighter(duel, fighterTarget, projectile, 35);
    } else if (raiderTarget) {
      hitCarFighter(duel, raiderTarget, projectile, 35, false, true);
    } else if (contact) {
      const hits = combat.hits;
      hit(duel, target, projectile,
        projectile.raid ? .32 :
          T.crossbow.power * (1 + projectile.level * T.crossbow.powerPerLevel),
        projectile.enemy, {hitPosition});
      if (projectile.kind === 'crossbow' && combat.hits > hits) onPlayerCrossbowHit?.(target);
    }
  }
  combat.projectiles = live;
}
