import {BOWL_STADIUM, bowlSpineTopAt} from './bowl/bowl-course.js';
import {bowlHealthLoss} from './bowl/bowl-weapons.js';
import {constrainTow, finishTowContact, rexSolids} from './bowl/bowl-hook.js';
import {inboundGateHeading, outsideGateAt, rexGateIsShut, rexGateShutters, terraceHeight} from './bowl/bowl-outside.js';
import {scablandsActorFeet} from './world/scablands-ground.js';
// RFX-02: extracted from Duel without changing fixed-step race rules.
import { CARS, DRIVE, TRAFFIC, SCORING, BOOST } from './config.js';
import {hitSnowman} from './snowmen.js';
import { sweepBox, sweepObstacle, contactZone, CAR_HALF_WIDTH, CAR_HALF_LENGTH } from './collision.js';
import { vehicleContactEnvelope, npcYieldContactNormal } from './npc-yielding.js';
import { offroadCapability, rockHeight, rockSupportHeight, canCrushVehicle, crushedVehicleSupport } from './offroad-physics.js';
import { sampleMountainSupport } from './mountain-support.js';
import {combatContactCleared, combatCrashThresholdMph, combatFrontSpikes,
  combatRamResponse} from './vehicle-impact.js';
import { breakableScenery, roadsideScenery, roadsideTrafficDecision, sceneryIdentity,
  trafficDestruction } from './destructibles.js';
import { GLANCING_WALL_NORMAL_FRACTION, clamp, freshDamageZones } from './sim-common.js';
const RAIL_SLIDE_INCOMING = Math.sin(50 * Math.PI / 180), RAIL_SLIDE_SHED = .1;
import {applyArmorDamage, applyRamArmorDamage, applySceneryArmorDamage, combatArmorEnabled, combatShielded} from './combat-armor.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {arenaDamageBlocked, combatOwnerId} from './combat-teams.js';
import {warlordFight} from './warlords/index.js';
import {vehicleContactModifiers} from './vehicle-contact-modifiers.js';
import {burst} from './combat-weapons.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {KNOCK, resolveCarCrash} from './vehicle-knock.js';
import {CRASH_TUNING} from './vehicle-collision.js';
import {upgradedCar} from './progression.js';
import {armorKitMass} from './armor-kits.js';
import {applyDriverModifiers} from './drivers.js';
import {arenaJunkSpec, contactArenaJunk} from './arena/arena-junk.js';
import {carAlongPush,dampCarAlongPush,addCarAlongPush,clearCarAlongPush} from './arsenal/car-effects.js';
import {actorForTarget} from './arsenal/targeting.js';
import {CONVOY_BODY, isConvoyRig} from './arena/modes/convoy-raid.js';
import {night1RiderRamReady, noteNight1EastAttack} from './world/jobs/night-1-combat.js';
import {bumpStoryPerson, clearPassedBumps} from './world/jobs/people-car-bump.js';
import {scablandsContactObstacles} from './sim-scablands.js';

const BOWL_CONTACT_TURN_SECONDS = .25;
const BOWL_MAX_TURN_STEP = Math.PI / 12;
const wrapBowlHeading = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// The rebound decides velocity immediately. It takes a quarter-second for the
// truck's body to turn, and the driver's own steering is still applied.
function stepBowlContactTurn(duel, actor) {
  const turn = actor.bowlContactTurn;
  if (!turn) return;
  const clock = duel.state.bowlNight?.clock ?? duel.state.stageTimeSec;
  const dt = clock - turn.clock;
  if (dt < 0 || dt > BOWL_CONTACT_TURN_SECONDS || actor.bowlFlight || actor.combatWrecking) {
    delete actor.bowlContactTurn;
    return;
  }
  if (dt === 0) return;
  const fraction = Math.min(1, dt / Math.max(dt, turn.left));
  const steering = clamp((actor.yawVelocity || 0) * dt, -BOWL_MAX_TURN_STEP, BOWL_MAX_TURN_STEP);
  const delta = clamp(turn.angle * fraction, -BOWL_MAX_TURN_STEP - Math.min(0, steering),
    BOWL_MAX_TURN_STEP - Math.max(0, steering));
  const before = actor.headingError || 0, after = wrapBowlHeading(before + delta);
  const speed = actor.speedMph * (actor.dir || 1) * DRIVE.mphToWorld;
  actor.headingError = after;
  actor.pushVelocity = (actor.pushVelocity || 0) + speed * (Math.sin(before) - Math.sin(after));
  addCarAlongPush(actor, speed * (Math.cos(before) - Math.cos(after)));
  turn.left = Math.max(0, turn.left - dt);
  turn.angle -= delta;
  turn.clock = clock;
  if (Math.abs(turn.angle) < 1e-8) delete actor.bowlContactTurn;
}

function stepBowlSpineSlide(duel, actor) {
  const bowl = duel.course.features.bowl;
  if (!bowl) return;
  if (actor.bowlSpineExit) {
    const {halfWidth, halfLength} = duel._vehicleSpec(actor);
    const clear = duel.course.def.scrapdome.wallOffset - .5 - Math.hypot(halfWidth, halfLength);
    if (actor.lateral > -clear || actor.bowlFlight || actor.combatWrecking) delete actor.bowlSpineExit;
  }
  if (actor.airborne || actor.combatWrecking || actor.bowlFlight || !Number.isFinite(actor._jumpY)) return;
  const top = bowlSpineTopAt(duel.course, actor.s, actor.lateral);
  if (top == null || actor._jumpY < top - .01) return;
  const side = Math.sign(actor.lateral + bowl.ring.radius) || 1;
  // The narrow roof sheds a landed truck onto the nearer straight.
  actor.bowlSpineExit = true;
  const push = actor.pushVelocity || 0;
  if (side * push < 2) actor.pushVelocity = side * 2;
}

// A saw holds the contacted face. Stop inward travel without knocking the pair apart.
function holdBowlSawContact(duel, a, b, nx, nz, start, end, width, length) {
  const paired = a.bowlSawTargetId && a.bowlSawTargetId === combatOwnerId(duel, b) ||
    b.bowlSawTargetId && b.bowlSawTargetId === combatOwnerId(duel, a);
  if (!paired) return false;
  const axis = nx ? 'x' : 'z', normal = nx || nz, clearance = nx ? width : length;
  const position = nx ? 'lateral' : 's', previous = nx ? 'prevLateral' : 'prevS';
  const needed = Math.min(clearance, start[axis] * normal) - end[axis] * normal;
  if (needed <= 0) return true;
  const travelA = Math.max(0, ((a[previous] ?? a[position]) - a[position]) * normal);
  const travelB = Math.max(0, (b[position] - (b[previous] ?? b[position])) * normal);
  const trim = Math.min(1, needed / Math.max(1e-8, travelA + travelB));
  a[position] += travelA * trim * normal;
  b[position] -= travelB * trim * normal;
  return true;
}

// Velocity is measured against the contacted face, in the local road frame.
function bowlImpact(rules, mph, tangentMph) {
  if (mph < rules.scrapeSine * Math.hypot(mph, tangentMph)) return 'scrape';
  if (mph < rules.softBelowMph) return 'bounce';
  return mph > rules.bigAboveMph ? 'big' : 'hard';
}

function bowlRebound(duel, actor, nx, nz, tangent, outward, kind, speed, continuedScrape = false) {
  const rules = duel.course.def.scrapdome.wallBounce;
  const direction = Math.abs(tangent) > .001 ? Math.sign(tangent) : nx > 0 ? -1 : 1;
  // Tangent points along the wall. Body and impulse are independent: even a
  // square impact turns the nose along the wall while the tyres rebound.
  const tx = nz, tz = -nx;
  const oldHeading = actor.headingError || 0;
  const spin = (Math.cos(oldHeading) * tx - Math.sin(oldHeading) * tz) * direction >= 0 ? 1 : -1;
  const nose = kind === 'big' ? oldHeading + spin * Math.PI / 2
    : Math.atan2(tx * direction, tz * direction);
  const scrapeSpeed = continuedScrape ? speed : speed * rules.scrapeKeep;
  const along = kind === 'scrape'
    ? direction * Math.sqrt(Math.max(0, scrapeSpeed ** 2 - outward ** 2))
    : tangent * rules.tangentKeep;
  const vx = tx * along + nx * outward, vz = tz * along + nz * outward;
  actor.speedMph = Math.hypot(vx, vz);
  if (!actor.bowlFlight) {
    const angle = wrapBowlHeading(nose - oldHeading), pending = actor.bowlContactTurn;
    const changedDirection = pending && Math.abs(wrapBowlHeading(angle - pending.angle)) > Math.PI / 6;
    const left = changedDirection ? BOWL_CONTACT_TURN_SECONDS : pending?.left || BOWL_CONTACT_TURN_SECONDS;
    actor.bowlContactTurn = {angle, left, clock: duel.state.bowlNight?.clock ?? duel.state.stageTimeSec};
  }
  actor.slipAngle = 0;
  const driveSpeed = actor.speedMph * (actor.dir || 1);
  actor.pushVelocity = (vx - driveSpeed * Math.sin(oldHeading)) * DRIVE.mphToWorld;
  clearCarAlongPush(actor);
  addCarAlongPush(actor, (vz - driveSpeed * Math.cos(oldHeading)) * DRIVE.mphToWorld);
}

function bowlReturn(rules, kind, mph) {
  if (kind === 'scrape') return Math.min(.05, mph * rules.scrapeKeep);
  const ratio = kind === 'big' ? rules.bigReturn : kind === 'hard' ? rules.hardReturn : rules.bounceReturn;
  return Math.max(rules.minimumMps / DRIVE.mphToWorld, mph * ratio);
}

function bowlWear(duel, actor, kind, owner, zone, ramShare = 1) {
  const rules = duel.course.def.scrapdome.wallBounce, event = duel.state.bowlNight?.event;
  const fraction = kind === 'big' ? rules.bigDamage : kind === 'hard' ? rules.hardDamage : 0;
  if (!rules.fights.includes(event?.type)) return;
  if (event.type === 'lastTruckRolling' && actor.bowlWeapon && owner) actor.bowlLastHitBy = owner;
  if (!fraction) return;
  if (actor.bowlWeapon && event.type === 'lastTruckRolling') {
    const wallShare = actor === duel.state && !owner ? (actor.bowlWeapon.wallShare ?? 1) : ramShare;
    bowlHealthLoss(duel, actor, fraction * wallShare, owner, zone);
    return;
  }
  if (event.rex) {
    event.rex.hits += fraction * event.rex.maxHits;
  } else {
    const removed = applyArmorDamage(duel, actor, 'fixed', {amount: fraction * actor.maxArmor, owner, contactFace: zone});
    if (!removed) return;
  }
  actor.damageZones ??= freshDamageZones();
  actor.damageZones[zone] = Math.min(5, actor.damageZones[zone] + 5 * fraction);
}

function recordBoardingCrash(duel, a, b, crash) {
  const boarding = duel.state.boarding;
  if (boarding?.phase !== 'roof' || !crash?.result) return;
  const victim = actorForTarget(duel, boarding.targetId);
  if (victim !== a && victim !== b) return;
  const dvMph = victim === a ? crash.result.a.dvMph : crash.result.b.dvMph;
  if (Number.isFinite(dvMph)) boarding.pendingCrashDvMph =
    Math.max(boarding.pendingCrashDvMph || 0, dvMph);
}

function roadsideTopSpeedMph(duel, actor) {
  if (actor === duel.state) return duel.car.topSpeed;
  const carKey = actor.car || duel.state.car;
  const base = CARS[carKey] || CARS[duel.state.car];
  return applyDriverModifiers(upgradedCar(base, actor.upgrades || {}),
    actor.driverId, carKey).topSpeed;
}

// A hulk thrown by a hit over 250 km/h blows up where it has got to
// (CRASH-05). It stays as a burnt-out wreck for the rest of the race.
export function explodeTrafficWreck(duel, car) {
  const wreck = car.wrecked;
  if (!wreck || wreck.exploded) return false;
  wreck.exploded = true;
  wreck.verticalVelocity = Math.max(wreck.verticalVelocity || 0, 3.2) + 4.9 * (wreck.age || 0);
  const point = duel.course.groundAt(car.s, car.lateral);
  emitRoadsideImpact(duel, {id: `traffic-${duel.state.traffic.indexOf(car)}`,
    kind: 'traffic', outcome: 'obliterate', impactMph: 0, thresholdMph: 0,
    hitPosition: {x: point.x, y: point.y, z: point.z}, actor: car});
  duel._callout('TRAFFIC EXPLODED', 1.6);
  return true;
}

function emitRoadsideImpact(duel, impact) {
  duel.emit({roadsideImpact: impact});
  if (impact.outcome !== 'obliterate') return;
  const bursts = duel.state.roadsideBursts ??= [];
  const serial = duel.state.roadsideBurstSerial =
    (duel.state.roadsideBurstSerial || 0) + 1;
  bursts.push({id: impact.id, kind: impact.kind, atTime: duel.state.stageTimeSec,
    x: impact.hitPosition.x, y: impact.hitPosition.y, z: impact.hitPosition.z,
    impactMph: impact.impactMph, serial});
  if (bursts.length > COMBAT_TUNING.roadside.burstRecordLimit) bursts.shift();
}

function emitVehicleSmash(duel, {a, b, crash, zone}) {
  if (!crash || crash.severityB === 'nudge' ||
      a !== duel.state && b !== duel.state) return false;
  duel.emit({vehicleSmash: {severity: crash.severityB,
    dvMph: crash.result.b.dvMph, point: crash.result.point,
    traffic: duel.state.traffic.includes(b), actor: b, zone}});
  return true;
}

function combatShieldForActor(duel, actor) {
  const state = duel.state;
  if (actor === state) return state.combat?.shield;
  // Only the actor wearing a shield gets protection in discovered Wasteland combat.
  if (state.mode === 'wasteland' && wastelandRulesActive(state) &&
      state.traffic.includes(actor)) return 0;
  if (state.opponents.length <= 1 || actor === state.rival) return state.combat?.rivalShield;
  return state.opponents.includes(actor) ? actor.combatShield : 0;
}

function armoredVehicleContact(duel, {a, b, nx, nz, end, width, length, specA, specB,
  impactMph, zoneA, zoneB, pairKey, worldFrame}) {
  const incidents = duel._combatRamIncidents;
  const firstImpact = !incidents.has(pairKey);
  const warnedEastRam = a === duel.state && b.roadRider?.eastPursuit && night1RiderRamReady(duel, b);
  const correction = Math.max(0, nx ? width + .04 - end.x * nx : length + .04 - end.z * nz);
  const shareA = specB.mass / (specA.mass + specB.mass), shareB = 1 - shareA;
  // Continue to separate solid bodies while the incident is latched. Only the
  // first contact transfers momentum or armor and emits a hit.
  if (worldFrame) {
    // A lane metre far outside the Scablands oval can span several metres on the ground.
    // Apply the same separation in world space that was measured by the swept bodies.
    const dx = nx * worldFrame.cos + nz * worldFrame.sin;
    const dz = -nx * worldFrame.sin + nz * worldFrame.cos;
    for (const [car, share] of [[a,shareA],[b,-shareB]]) {
      const at = duel.course.worldAt(car.s, car.lateral);
      const next = duel.course.nearest(at.x+dx*correction*share, at.z+dz*correction*share, car.s);
      car.s = next.s;
      car.lateral = next.lateral;
    }
  } else {
    a.lateral += nx * correction * shareA;
    b.lateral -= nx * correction * shareB;
    a.s += nz * correction * shareA;
    b.s -= nz * correction * shareB;
  }
  a.offRoad = !duel._surface(a.s, a.lateral).mainRoad;
  b.offRoad = !duel._surface(b.s, b.lateral).mainRoad;
  if (!firstImpact) return true;
  incidents.add(pairKey);
  // A warlord's fight may react to its own cars colliding (the Twin Vultures).
  warlordFight(duel, a)?.contact?.(duel, a, b, impactMph);

  if (a !== duel.state) duel._dentVehicle(a, zoneA, impactMph);
  if (b !== duel.state) duel._dentVehicle(b, zoneB, impactMph);
  const response = combatRamResponse({closingMph: impactMph, massA: specA.mass,
    massB: specB.mass, speedA: a.speedMph, zoneA, offset: b.lateral - a.lateral,
    steerA: a.input?.steer || 0});
  // Motion comes from the rigid-body solver (docs/CRASH_PHYSICS.md); the
  // ram response still sets the computer's recovery timing and ram cadence.
  // Armor keeps the player in control below a big hit: a lower bar on the
  // road in Mad Max (CRASH-04) than in the Scrapdome arena.
  const crash = resolveCarCrash(duel, a, b, {arenaShoveMph: duel.state.arena ? impactMph : 0,
    playerKnockMinDvMph: duel.state.mode !== 'wasteland' ? 0 : duel.state.arena ?
      CRASH_TUNING.armoredPlayerKnockDvMph : CRASH_TUNING.madMax.playerKnockDvMph});
  recordBoardingCrash(duel, a, b, crash);
  // A real armed ram can jolt the pot below the arena's armor-damage speed.
  if (warnedEastRam && impactMph >= COMBAT_TUNING.roadside.minimumImpactMph &&
    !combatShielded(duel, a) && !arenaDamageBlocked(duel, a, combatOwnerId(duel, b))) {
    b.roadRider.attack.hit = true;
    noteNight1EastAttack(duel, 'ram');
  }
  for (const actor of [a, b]) if (actor !== duel.state)
    actor.ramRecoverySec = Math.max(actor.ramRecoverySec || 0, response.recoverySeconds);
  emitVehicleSmash(duel, {a, b, crash, zone: zoneB});
  b.contactCooldown = Math.max(b.contactCooldown || 0, .8);
  if (a === duel.state && duel.state.invulnerableSec <= 0 && impactMph > 1)
    duel._scrape(zoneA, impactMph);

  const closingKph = impactMph * COMBAT_TUNING.armor.kphPerMph;
  // On the road, crash physics judges ram damage by each car's own change
  // in velocity (F = ma): a heavy car deals more and takes less (CRASH-04).
  const dvDamage = !duel.state.arena;
  const dvOf = victim => victim === a ? crash.result.a.dvMph : crash.result.b.dvMph;
  if (dvDamage ? Math.max(dvOf(a), dvOf(b)) > COMBAT_TUNING.armor.ramDvThresholdMph :
    closingKph > COMBAT_TUNING.armor.ramThresholdKph) {
    const pointA = duel.course.groundAt(a.s, a.lateral);
    const pointB = duel.course.groundAt(b.s, b.lateral);
    const rigContact = isConvoyRig(duel, a) || isConvoyRig(duel, b);
    const hitPosition = {x: rigContact ? crash.result.point.x : (pointA.x + pointB.x) / 2,
      y: (pointA.y + pointB.y) / 2,
      z: rigContact ? crash.result.point.z : (pointA.z + pointB.z) / 2};
    const report = (attacker, victim, face, victimFace) => {
      const eastRam = victim === duel.state && attacker.roadRider?.eastPursuit;
      if (eastRam && !warnedEastRam) return;
      const attackerIndex = attacker === duel.state ? -1 : duel.state.opponents.indexOf(attacker);
      const victimIndex = victim === duel.state ? -1 : duel.state.opponents.indexOf(victim);
      const spiked = combatFrontSpikes(attacker, face);
      const modifiers = vehicleContactModifiers(duel, attacker, victim, face, victimFace);
      const armorRemoved = applyRamArmorDamage(duel, victim, impactMph,
        {spiked, owner: combatOwnerId(duel, attacker), contactFace: victimFace,
          contactPoint: hitPosition,
          damageMultiplier: modifiers.multiplier * (victim === duel.state ? attacker.openMissionRamDamageScale ?? 1 : 1),
          ...(dvDamage ? {dvMph: dvOf(victim)} : {})});
      const sawHit = armorRemoved > 0 && (modifiers.sideSaws || modifiers.warlordMove);
      // This existing bounded spark pool is already drawn by combat effects.
      // Ordinary contacts never add a burst or a new simulation field.
      if (sawHit) burst(duel.state.combat, hitPosition, 'spark');
      if (armorRemoved > 0 && modifiers.warlordMove) modifiers.warlordFight.onMoveHit?.(duel, attacker);
      duel.emit({combatRamHit: true, attacker: attackerIndex < 0 ? 'player' : 'rival',
        victim: victimIndex < 0 ? 'player' : 'rival', attackerIndex, victimIndex,
        armorRemoved, closingKph, spiked, hitPosition, ...(sawHit ? {sideSaws: true} : {})});
    };
    report(b, a, zoneB, zoneA);
    report(a, b, zoneA, zoneB);
  }
  if (a === duel.state && duel.state.opponents.includes(b) && zoneA === 'front' && zoneB === 'rear')
    duel.emit({vehicleRam: true, victim: 'rival', impactMph,
      lateralKick: response.shovelFromA,
      launched: crash.severityB === 'launched'});
  return true;
}

export function _vehicleSpec(actor) {
  if (isConvoyRig(this, actor)) return CONVOY_BODY;
  if (this.state.arena && actor.kind === 'junkCar') return arenaJunkSpec(actor);
  // Upgrades change handling and power, never the collision shell. Armor-kit
  // plating adds its weight to the mass (Mad Max only; CRASH-04).
  const car = CARS[actor === this.state ? this.state.car : actor.car || (actor === this.state.rival ? this.state.car : null)] || {};
  return { halfWidth: car.collision?.halfWidth ?? CAR_HALF_WIDTH, halfLength: car.collision?.halfLength ?? CAR_HALF_LENGTH,
    mass: (actor.roadRider?.mass ?? car.mass ?? 1450) + armorKitMass(actor.combatArmorKit), height: car.height || 1.35 };
}

export function _collisions() {
  const s = this.state;
  if (this.course.def.bowl) {
    for (const actor of [s, ...s.opponents]) {
      stepBowlContactTurn(this, actor);
      stepBowlSpineSlide(this, actor);
    }
  }
  this._staticContacts(s, true);
  for (const opponent of s.opponents) this._vehicleContact(s, opponent, 'rival');
  for (let i = 0; i < s.opponents.length; i++) {
    for (let j = i + 1; j < s.opponents.length; j++) this._vehicleContact(s.opponents[i], s.opponents[j], 'rival');
  }
  for (const c of s.traffic) {
    // Mad Max hulks and shoved cars stay solid (CRASH-05).
    if (!c.alive && !solidTraffic(this, c) || c.crushed) continue;
    // swept longitudinal test: a head-on closing speed can cross the whole
    // hit window in one clamped frame, so a relative sign flip counts too
    const phase = this.relativeS(c.s, s.s) - c.s;
    const now = c.s + phase - s.s;
    const prev = (c.prevS ?? c.s) + phase - (s.prevS ?? s.s);
    const clearance = Math.abs(c.lateral - s.lateral);
    this._vehicleContact(s, c, c.dir < 0 ? 'head_on' : 'traffic');
    if (!c.alive && !solidTraffic(this, c) || c.crushed) continue;
    for (const opponent of s.opponents) this._vehicleContact(opponent, c, 'traffic');
    if (!c.alive || c.wrecked) continue;
    // Reward a completed pass once, rather than every frame spent near a car.
    if (c.passedLap !== s.completedLaps && prev > 0 && now <= 0) {
      c.passed = true; c.passedLap = s.completedLaps;
      if (!this.course.def.practice && !c.crushed && s.invulnerableSec <= 0 && clearance >= TRAFFIC.collideLatU && clearance < TRAFFIC.nearMissLatU && s.speedMph >= TRAFFIC.nearMissMinMph) {
        s.combo = Math.min(SCORING.comboMax, s.combo + 1);
        s.comboTimer = SCORING.comboWindowSec;
        s.nearMisses++;
        const points = SCORING.nearMissPoints * s.combo * this.scoreMultiplier;
        s.stageStyleScore += points; s.score += points;
        s.boost = Math.min(1, s.boost + BOOST.nearMissRefill);
        this._callout(`NEAR MISS  +${points}${s.combo > 1 ? `  /  ${s.combo}× COMBO` : ''}`);
        this.emit({ nearMiss: { points, combo: s.combo } });
      }
    }
  }
  // A vehicle pushed sideways may now touch scenery. Resolve that contact
  // again, including when damage is temporarily disabled after a crash.
  this._staticContacts(s, true);
  for (const opponent of s.opponents) this._staticContacts(opponent, false);
  const rex = s.bowlNight?.event?.rex;
  if (this.course.def.bowl && rex?.hook.phase === 'attached') finishTowContact(this, rex, s);
}

export function _obstacles(fromS, toS) {
  if (this.course.obstaclesNear) {
    const townLayout=this.state.arena?.worldJob?.definition?.layout??null;
    if(this._townObstacleLayout!==townLayout){
      this._townObstacleLayout=townLayout;
      this._obstacleQueryCache.clear();
    }
    const hollowObstacles = this.course.muddyHollow?.obstacles;
    if (this._obstacleArray !== this.course.features.obstacles ||
        this._muddyHollowObstacleArray !== hollowObstacles) {
      this._obstacleArray = this.course.features.obstacles;
      this._muddyHollowObstacleArray = hollowObstacles;
      this._obstacleQueryCache.clear();
    }
    const first = Math.floor((Math.min(fromS, toS) - 10) / 64), last = Math.floor((Math.max(fromS, toS) + 10) / 64), key = `${first}:${last}`;
    if (!this._obstacleQueryCache.has(key)) {
      const obstacles = this.course.obstaclesNear(fromS, toS,townLayout);
      if (this.course.muddyHollow?.obstaclesNear)
        obstacles.push(...this.course.muddyHollow.obstaclesNear(
          first * 64, (last + 1) * 64));
      this._obstacleQueryCache.set(key, obstacles.filter(obstacle =>
        !this._brokenSceneryIds?.has(sceneryIdentity(obstacle)) &&
        !this._brokenSnowmanIds?.has(obstacle.snowmanId) &&
        !(this.roadsideKnockAwayEnabled() && this._fallenCactusIds?.has(obstacle.id))));
    }
    return this._obstacleQueryCache.get(key);
  }
  // Keeps older exported courses usable while they acquire world colliders.
  return (this.course.rocksNear?.(fromS, toS) || []).map(rock => ({
    ...this.course.worldAt(rock.s, rock.off), id: rock.id, kind: 'rock', s: rock.s, off: rock.off,
    halfX: rock.radiusX, halfZ: rock.radiusZ,
  }));
}

export function _roadPosition(world, hintS) {
  if (this.course.nearest) return this.course.nearest(world.x, world.z, hintS);
  // Local projection fallback for older saved course objects.
  const f = this.course.at(hintS), dx = world.x - f.x, dz = world.z - f.z;
  return { s: hintS + dx * Math.sin(f.heading) + dz * Math.cos(f.heading),
    lateral: dx * Math.cos(f.heading) - dz * Math.sin(f.heading) };
}

export function _supportAt(distance, lateral, actor = this.state) {
  const height = this.course.def?.scablands || this.course.groundTunnels
    ? scablandsActorFeet(actor) : undefined;
  const ground = this.course.groundAt(distance, lateral, height);
  const outside = this.course.features?.bowl?.outside;
  const spine = outside ? bowlSpineTopAt(this.course, distance, lateral) : null;
  if (spine != null && (actor._jumpY ?? ground.y) >= spine - .01) {
    ground.y = spine;
    ground.bowlSpine = true;
  }
  if (outside && lateral > outside.wall && lateral <= outside.back) {
    const deck = terraceHeight(outside, lateral);
    const feet = actor._jumpY ?? actor.groundHeight ?? 0;
    if (outsideGateAt(outside, this.course.phase(distance), lateral) && feet >= deck - .6)
      ground.y = deck;
    // A car approaching the retaining wall from below remains at car-park
    // level until its contact sweep, even when its nose overlaps the back row.
    if (actor.prevLateral > outside.back && feet < outside.top - 2) ground.y = 0;
  }
  const capability = actor === this.state ? offroadCapability(this.car) : null;
  // FREESTYLE-MOUNTAINS (Kyle, 16 November 2026: Gratian's Koenigsegg crashed far from the Freestyle quarry's mountains
  // and in mid-air above them): in the playground every car drives on the mountains' real surface, as the off-road
  // trucks do; they are ground there, not walls.
  const quarry = this.course.def?.practice === true && actor === this.state;
  if (!capability && !quarry) return ground;
  // Surface obstacles must not lift an underground car back onto the hill.
  const tunnels = this.course.groundTunnels;
  if (tunnels && Number.isFinite(height)) {
    const tube = tunnels.tubeAt(ground, height, 0.6);
    if (tube && Math.abs(ground.y - tube.floor) < 1e-6) return ground;
  }
  const inMuddyHollow = this.course.muddyHollow?.contains(ground.x, ground.z);
  if (!inMuddyHollow && this.course.features.mountains?.length) {
    const mountain = sampleMountainSupport(this.course, ground.x, ground.z);
    if (mountain != null) ground.y = Math.max(ground.y, mountain);
  }
  if (!capability) return ground;
  for (const obstacle of this._obstacles(distance - 5, distance + 5)) {
    const height = rockSupportHeight(obstacle, ground.x, ground.z, capability);
    if (height != null) ground.y = Math.max(ground.y, height);
  }
  for (const wreck of this._crushedVehicles || []) {
    const height = crushedVehicleSupport(wreck, ground.x, ground.z, this._vehicleSpec(actor).halfLength);
    if (height != null) ground.y = Math.max(ground.y, height);
  }
  return ground;
}

export function _staticContacts(car, player, journeyColliders = null) {
  if (car.crushed || car.combatWrecking || car.tumble) return;
  const oldS = car.prevS ?? car.s, oldLateral = car.prevLateral ?? car.lateral;
  let start = this.course.worldAt(oldS, oldLateral), end = this.course.worldAt(car.s, car.lateral);
  const fight=this.state?.bowlNight?.event?.rex;
  if(player && fight?.hook?.phase==='attached'){
    const held=constrainTow(fight,this.course,car,end);
    if(held!==end){
      const dx=end.x-held.x,dz=end.z-held.z;
      const angle=this.course.at(car.s).heading+(car.headingError||0);
      const outward=(Math.sin(angle)*dx+Math.cos(angle)*dz)/Math.max(1e-8,Math.hypot(dx,dz));
      if(outward*car.speedMph>0){
        if(!fight.hook.tight)fight.hook.arrivalSpeed=Math.max(fight.hook.arrivalSpeed||0,car.speedMph);
        car.speedMph*=Math.max(0,1-outward*outward);
      }
      const corrected=this._roadPosition(held,car.s);
      car.s=corrected.s;car.lateral=corrected.lateral;end=held;
    }
    if(fight.hook.pulling && car.bowlPose)car.bowlPose.pitch=.49;
  }
  if (![start.x, start.z, end.x, end.z].every(Number.isFinite)) return;
  const layeredGround = this.course.def?.scablands;
  if (journeyColliders || car.airborne || car.airHeight > 0 || car.prevAirHeight > 0 || car.groundHeight != null ||
      ((this.course.groundTunnels || layeredGround) && Number.isFinite(car._jumpY))) {
    start.y = (car.prevGroundHeight ?? (this.course.groundTunnels || layeredGround ? car._jumpY : undefined) ?? this.course.groundAt(oldS, oldLateral).y) + (car.prevAirHeight ?? car.airHeight ?? 0);
    if (this.course.def?.scablands) {
      end.y = scablandsActorFeet(car);
      if (!Number.isFinite(end.y)) end.y = this.course.groundAt(car.s, car.lateral).y;
    } else {
      end.y = (car.groundHeight ?? (this.course.groundTunnels || layeredGround ? car._jumpY : undefined) ?? this.course.groundAt(car.s, car.lateral).y) + (car.airHeight || 0);
    }
  } else {
    // Grounded cars keep the established horizontal contact rules; only
    // airborne vehicles need extra terrain samples and vertical clearance.
    start.y = end.y = undefined;
  }
  // A surface above a bore is a separate floor, even when feet overlap the
  // crown. Only apply bore walls when one end selects the tunnel floor.
  if (this.course.groundTunnels && Number.isFinite(start.y) && Number.isFinite(end.y)) {
    const tunnels = this.course.groundTunnels;
    const startTube = tunnels.tubeAt(start, start.y, 0.6);
    const startFloor = startTube?.floor;
    const endTube = tunnels.tubeAt(end, end.y, 0.6);
    const endFloor = endTube?.floor;
    const selectedStart = startTube && Math.abs(this.course.groundAt(oldS, oldLateral, start.y).y - startFloor) < 1e-6;
    const selectedEnd = endTube && Math.abs(this.course.groundAt(car.s, car.lateral, end.y).y - endFloor) < 1e-6;
    const constrained = selectedStart || selectedEnd || (!startTube && !endTube)
      ? tunnels.constrainMotion(start, end, this._vehicleSpec(car).halfWidth)
      : {hit: false};
    if (constrained.hit) {
      end = constrained.position;
      const road = this._roadPosition(end, car.s);
      if (Number.isFinite(road.s) && Number.isFinite(road.lateral)) {
        car.s = road.s; car.lateral = road.lateral;
      }
    }
  }
  const travelHeading = this.course.at(car.s).heading + (car.headingError || 0) + (car.dir < 0 ? Math.PI : 0);
  const heading = travelHeading + (car.slipAngle || 0);
  // The Scablands' solids are found by a grid by world position (src/world/scablands-solids.js), not by the car's place along the oval frame.
  const obstacles = this.course.def.scablands ? scablandsContactObstacles(this, car, start, end, this._obstacles(oldS, car.s)) : this._obstacles(oldS, car.s);
  const beastParts = fight && !fight.done && fight.phase !== 'gone' ? rexSolids(fight, this.course) : null;
  const shutters = beastParts && player && this.featureFlags?.enabled('titan-bowl') === true
    ? rexGateShutters(this.course).filter(shutter => rexGateIsShut(this.state, shutter.gateName)) : null;
  const nearby = beastParts ? obstacles.concat(beastParts, shutters ?? []) : obstacles;
  const dimensions = {...this._vehicleSpec(car),
    useModelBounds: !!(car.airborne || car.airHeight > 0 || car.prevAirHeight > 0)};
  const capability = player ? offroadCapability(this.car) : null;
  const exterior = this.course.features?.bowl?.outside;
  const bumpContacts = this.state?.arena?.worldJob?.carBumpContacts?.get(car);
  if (bumpContacts?.size) clearPassedBumps(bumpContacts, start, heading, dimensions);
  for (let attempt = 0; attempt < 4; attempt++) {
    let first = null, verticalStart, verticalEnd;
    for (let index = 0; index < nearby.length + (journeyColliders?.length || 0); index++) {
      const obstacle = index < nearby.length ? nearby[index] : journeyColliders[index - nearby.length];
      if (obstacle.bowlGateAI && player) continue;
      if (exterior && obstacle.arenaWall && obstacle.off < 0) {
        const aboveSpine = Math.min(start.y ?? 0, end.y ?? 0) >= this.course.features.bowl.spine.height - .01;
        // While shedding from the roof the rear may still overlap its side.
        // Keep it clear while moving out, up to the first fully clear pose.
        const leavingSpine = car.bowlSpineExit && car.lateral >= oldLateral - 1e-8;
        if (aboveSpine || leavingSpine) continue;
      }
      if (obstacle.bowlBoundary) {
        if (obstacle.bowlBoundary === 'back' && car.lateral >= oldLateral && (oldLateral <= exterior.back || car.airborne)) continue;
        if ((obstacle.bowlBoundary === 'tunnel' || obstacle.bowlBoundary === 'guide') && car.lateral <= exterior.back && (car._jumpY ?? car.groundHeight ?? 0) >= terraceHeight(exterior, car.lateral) - .6 && car.lateral > exterior.wall + 1) continue;
      }
      if (this._brokenSceneryIds?.has(sceneryIdentity(obstacle))) continue;
      if(obstacle.snowmanId && (this._brokenSnowmanIds?.has(obstacle.snowmanId) ||
        Math.hypot(end.x-start.x,end.z-start.z)<.0001))continue;
      if (capability && obstacle.kind === 'rock' && rockHeight(obstacle) <= capability.rockHeight) continue;
      // A mountain the car drives on is no wall (FREESTYLE-MOUNTAINS: every car in the playground).
      if ((capability || this.course.def.practice === true && player) && obstacle.kind === 'mountain' && !obstacle.tunnelCover &&
        this.course.features.mountains?.includes(obstacle)) continue;
      const cactus = obstacle.kind === 'tree' && obstacle.theme === 'desert';
      if (cactus && this._fallenCactusIds?.has(obstacle.id)) continue;
      // Older/custom courses without measurements keep their scale-aware shell.
      const collider = cactus && (!dimensions.useModelBounds || !Number.isFinite(obstacle.modelMaxY)) && Number.isFinite(start.y)
        ? {...obstacle, height: 3.1 * (obstacle.scale || 1)} : obstacle;
      // Authored overhead roofs need height even when a grounded car has none.
      // Local copies leave every unflagged obstacle's historical sweep exact.
      let hit;
      const rim = exterior && obstacle.arenaWall && obstacle.off === exterior.wall;
      // Scablands bridge and pipe solids use the same 2.5 m actor height
      // as job movers. Other solids keep their established contact envelope.
      const contactDimensions = this.course.def.scablands && obstacle.verticalClearance
        ? {...dimensions, height: 2.5} : dimensions;
      if (obstacle.verticalClearance && (!Number.isFinite(start.y) || !Number.isFinite(end.y))) {
        verticalStart ??= {...start, y: Number.isFinite(start.y) ? start.y :
          (car.prevGroundHeight ?? this.course.groundAt(oldS, oldLateral).y) + (car.prevAirHeight ?? car.airHeight ?? 0)};
        verticalEnd ??= {...end, y: Number.isFinite(end.y) ? end.y :
          (car.groundHeight ?? this.course.groundAt(car.s, car.lateral).y) + (car.airHeight || 0)};
        hit = sweepObstacle(verticalStart, verticalEnd, collider, heading, contactDimensions);
      } else if (rim && (player ? car.airborne && oldLateral <= exterior.wall && car.lateral >= oldLateral : car.bowlFlight?.owner)) {
        // An outbound jump must clear the real wall top. Grounded rivals still meet the closed gates.
        const top = obstacle.y + BOWL_STADIUM.wallHeight;
        hit = sweepObstacle(start, end, {...collider, minY:-1, maxY:top, modelMaxY:top}, heading, contactDimensions);
      } else if (!player && exterior && obstacle.arenaWall) {
        hit = sweepObstacle({...start, y: undefined}, {...end, y: undefined}, collider, heading, contactDimensions);

      } else if (rim && oldLateral > obstacle.off && car.lateral <= oldLateral) {
        const fenceTop = obstacle.y + exterior.fenceTop;
        hit = sweepObstacle(start, end, {...collider, maxY: fenceTop, modelMaxY: fenceTop}, heading, contactDimensions);
      } else hit = sweepObstacle(start, end, collider, heading, contactDimensions);
      if (hit && (!first || hit.t < first.t)) first = hit;
    }
    // A bank seam can report the outside face after the truck's nose has
    // passed it. Keep the inside face until a jump clears the wall's height.
    if (player && exterior && oldLateral <= exterior.wall && car.lateral > exterior.wall) {
      const share = (exterior.wall - oldLateral) / (car.lateral - oldLateral);
      const rimS = oldS + (car.s - oldS) * share;
      const top = this.course.groundAt(rimS, exterior.wall - .5).y + BOWL_STADIUM.wallHeight;
      const feet = start.y + (end.y - start.y) * share;
      const clearsWall = (car.airborne || car.prevAirHeight > 0) && feet >= top;
      const gate = outsideGateAt(exterior, this.course.phase(rimS));
      const shut = shutters?.some(shutter => shutter.gateName === gate?.name);
      const ramp = this.course.features.bowl.crowdRamp;
      const up = ramp && Math.abs(this.course.phase(rimS) - ramp.s) <= ramp.halfWidth;
      if (!clearsWall && !up && (!gate || shut)) {
        const yaw = this.course.at(rimS).heading, nx = -Math.cos(yaw), nz = Math.sin(yaw);
        const wrongFace = first?.obstacle.arenaWall && first.obstacle.off === exterior.wall &&
          first.nx * nx + first.nz * nz < .5;
        if (!first || first.t > share || wrongFace) {
          first = {t: share, nx, nz, penetration: .5, obstacle: {arenaWall: true, off: exterior.wall, bowlBoundary: 'rim'}};
        }
      }
    }
    if (!first) break;
    if(!journeyColliders && hitSnowman(this,first.obstacle,player,start,end,first.t)){
      attempt--; continue; // Search the unchanged sweep again: a wall behind snow remains solid.
    }
    if (player && !journeyColliders) this._breakDrift('hit');
    const { nx, nz, t, penetration, obstacle } = first;
    const thinSceneryWall = this.course.def.scablands && obstacle.shape === 'box' && obstacle.kind === 'wall' &&
      Math.min(obstacle.halfX, obstacle.halfZ) <= .12;
    const dx = end.x - start.x, dz = end.z - start.z;
    const incoming = Math.max(0, -(Math.sin(travelHeading) * nx + Math.cos(travelHeading) * nz) * (car.speedMph < 0 ? -1 : 1));
    const roadHeading = this.course.at(car.s).heading;
    const pushNormal = Math.cos(roadHeading) * nx - Math.sin(roadHeading) * nz;
    const alongPush = carAlongPush(car), alongNormal = Math.sin(roadHeading) * nx + Math.cos(roadHeading) * nz;
    const impactMph = Math.max(0, Math.abs(car.speedMph) * incoming +
      Math.max(0, -(car.pushVelocity || 0) * pushNormal) / DRIVE.mphToWorld -
      alongPush * alongNormal / DRIVE.mphToWorld);
    if (obstacle.kind === 'person' && bumpStoryPerson(this, car, obstacle, start, end, heading, dimensions, impactMph)) {
      // The old body left this sweep. A wall or another person behind it can still be met.
      const met = nearby.indexOf(obstacle);
      if (met >= 0) nearby.splice(met, 1);
      attempt--;
      continue;
    }
    if (player && obstacle.jobActor) {
      const rider = obstacle.jobActor, world = this.state.arena.worldJob;
      const riderToward = (Math.sin(rider.heading || 0) * nx + Math.cos(rider.heading || 0) * nz) * (rider.speed || 0);
      (world.carContacts ??= []).push({actor:rider, nx, nz,
        kmh:Math.max(0, impactMph * DRIVE.mphToWorld + riderToward) * 3.6});
    }
    if (!journeyColliders && obstacle.canFall && this.course.fallenFenceIds && impactMph * 1.609344 > 25) {
      this.course.fallenFenceIds.add(obstacle.id);
      car.speedMph *= .92;
      this.emit({fenceSnap: {id: obstacle.id, impactMph, cue: 'world.fence.snap'}});
      obstacles.splice(obstacles.indexOf(obstacle), 1);
      if(nearby!==obstacles)nearby.splice(nearby.indexOf(obstacle),1);
      attempt--;
      continue;
    }
    // A shallow hit on a continuous rail/lining is a sliding scrape, not a
    // crash. Measure incidence against the actual contacted face: striking
    // a rail end remains head-on. Signed reverse travel and sideways pushes
    // count too; body yaw alone cannot turn a sharp impact into a safe one.
    const velocityX = Math.sin(travelHeading) * car.speedMph * DRIVE.mphToWorld + Math.cos(roadHeading) * (car.pushVelocity || 0) + Math.sin(roadHeading) * alongPush;
    const velocityZ = Math.cos(travelHeading) * car.speedMph * DRIVE.mphToWorld - Math.sin(roadHeading) * (car.pushVelocity || 0) + Math.cos(roadHeading) * alongPush;
    const normalFraction = Math.max(0, -(velocityX * nx + velocityZ * nz)) / Math.max(.000001, Math.hypot(velocityX, velocityZ));
    // NIGHT-5-BRIDGE-WEDGE: in Night 5's job, a car going forward that meets a sliding rail (the bridge's trusses) at under 50 degrees is turned along it and keeps
    // nearly all its speed, however fast it is, rather than losing a share of it on every tick it touches.
    
    const slides = !journeyColliders && obstacle.slides === true && this.state.arena?.worldJob?.job?.id === 'story-night-5' && car.speedMph > 0 && incoming < RAIL_SLIDE_INCOMING;
    const glancingWall = slides || !obstacle.arenaWall && (obstacle.tunnelWall || obstacle.barrier) && normalFraction < GLANCING_WALL_NORMAL_FRACTION - 1e-10;
    const zone = contactZone(nx, nz, heading);
    if (!journeyColliders && capability && obstacle.kind === 'rock' && rockHeight(obstacle) > capability.rockHeight && impactMph >= capability.tipSpeed) {
      car.s = oldS; car.lateral = oldLateral;
      this._terrainPose(); this._startTumble('oversized_rock'); return;
    }
    if (!journeyColliders && this.roadsideKnockAwayEnabled() &&
        (player || this.state.opponents.includes(car))) {
      const topSpeedMph = roadsideTopSpeedMph(this, car);
      const roadsideHit = roadsideScenery(obstacle, impactMph, topSpeedMph);
      if (roadsideHit) {
        const distance = Math.hypot(dx, dz);
        const event = {id: roadsideHit.id, kind: roadsideHit.kind,
          outcome: roadsideHit.outcome, atTime: this.state.stageTimeSec,
          directionX: distance > .0001 ? dx / distance : -nx,
          directionZ: distance > .0001 ? dz / distance : -nz};
        if (roadsideHit.kind === 'cactus') {
          (this._fallenCactusIds ??= new Set()).add(event.id);
          this.state.fallenCacti.push(event);
        } else {
          (this._brokenSceneryIds ??= new Set()).add(event.id);
          this.state.brokenScenery.push(event);
        }
        this._obstacleQueryCache.clear();
        car.speedMph = Math.sign(car.speedMph) * Math.max(0,
          Math.abs(car.speedMph) - roadsideHit.speedLossMph);
        const hitX = start.x + dx * t, hitZ = start.z + dz * t;
        const ground = this.course.groundAt(obstacle.s, obstacle.off ?? 0);
        emitRoadsideImpact(this, {id: event.id, kind: event.kind,
          outcome: event.outcome, impactMph, thresholdMph: roadsideHit.thresholdMph,
          hitPosition: {x: hitX, y: ground.y, z: hitZ}});
        attempt--;
        continue;
      }
    }
    if (!journeyColliders && obstacle.kind === 'tree' && obstacle.theme === 'desert') {
      const distance = Math.hypot(dx, dz);
      const fallen = { id: obstacle.id, atTime: this.state.stageTimeSec,
        directionX: distance > .0001 ? dx / distance : -nx,
        directionZ: distance > .0001 ? dz / distance : -nz };
      (this._fallenCactusIds ??= new Set()).add(obstacle.id);
      this.state.fallenCacti.push(fallen);
      car.speedMph *= .92;
      if (player && this.state.invulnerableSec <= 0 && impactMph > 1) this._scrape(zone, Math.min(impactMph, 12));
      this.emit({ cactusHit: fallen });
      // Search the same sweep again: a wall behind the cactus remains solid.
      // Each pass removes one cactus, so this cannot loop on the same plant.
      attempt--;
      continue;
    }
    const broken = !journeyColliders && breakableScenery(obstacle, impactMph, {
      mode: this.state.mode, enabled: this.destructionEnabled(),
    });
    if (broken) {
      const distance = Math.hypot(dx, dz);
      const event = { id: broken.id, kind: broken.kind, atTime: this.state.stageTimeSec,
        directionX: distance > .0001 ? dx / distance : -nx,
        directionZ: distance > .0001 ? dz / distance : -nz };
      (this._brokenSceneryIds ??= new Set()).add(broken.id);
      this._obstacleQueryCache.clear();
      this.state.brokenScenery.push(event);
      car.speedMph = Math.sign(car.speedMph) * Math.max(0, Math.abs(car.speedMph) - broken.speedLossMph);
      if (player && this.state.invulnerableSec <= 0 && impactMph > 1) this._scrape(zone, Math.min(impactMph, 18));
      this.emit({ sceneryBroken: event });
      attempt--;
      continue;
    }
    // Stop the normal component at the first contact; allow the unused
    // tangential movement to slide along the wall instead of sticking.
    const stop = { x: start.x + dx * t + nx * (penetration + .04), z: start.z + dz * t + nz * (penetration + .04),
      y: Number.isFinite(start.y) ? start.y + (end.y - start.y) * t : undefined };
    const remainingX = dx * (1 - t), remainingZ = dz * (1 - t);
    const inward = Math.min(0, remainingX * nx + remainingZ * nz);
    end = { x: stop.x + remainingX - nx * inward, z: stop.z + remainingZ - nz * inward, y: end.y };
    if (first.inside) end = stop;
    start = stop;
    const road = this._roadPosition(end, car.s);
    if (Number.isFinite(road.s) && Number.isFinite(road.lateral)) { car.s = road.s; car.lateral = road.lateral; }
    // A sheet contact must keep the body used by the sweep. Snapping a CPU car
    // toward the road turns its nose into the fence and adds metres of overlap
    // on the next tick. Preserve world heading through the road-frame change too.
    if (thinSceneryWall) car.headingError = wrapBowlHeading(travelHeading - this.course.at(car.s).heading - (car.dir < 0 ? Math.PI : 0));
    if (obstacle.bowlBoundary === 'rim') car.lateral = Math.min(car.lateral, exterior.wall - .5);
    const bowlRules = this.course.def.scrapdome?.wallBounce;
    if (bowlRules && obstacle.arenaWall) {
      const frame = this.course.at(car.s).heading;
      car.headingError = wrapBowlHeading(travelHeading - frame - (car.dir < 0 ? Math.PI : 0));
      if (car.bowlFlight) {
        const flight = car.bowlFlight;
        const at = this.course.worldAt(car.s, car.lateral);
        // A rising truck slides up the wall. Discard only the distance blocked
        // this tick so it can continue forward once its tires clear the top.
        const risingAtRim = flight.owner && obstacle.off === exterior?.wall && car._verticalSpeed > 0;
        if (!risingAtRim) flight.range = 0;
        const distance = flight.range * flight.elapsed / flight.duration;
        flight.x = at.x - Math.sin(flight.heading) * distance;
        flight.z = at.z - Math.cos(flight.heading) * distance;
      }
      const mph = -(velocityX * nx + velocityZ * nz) / DRIVE.mphToWorld;
      const lining = obstacle.bowlBoundary === 'guide' || obstacle.bowlBoundary === 'tunnel';
      if (player && lining && !car.airborne && !car.bowlFlight && velocityX * Math.cos(frame) - velocityZ * Math.sin(frame) < 0) {
        const heading = inboundGateHeading(this.course, obstacle, car.s, car.lateral);
        if (heading != null) {
          const toward = heading - frame;
          const speed = Math.hypot(velocityX, velocityZ) / DRIVE.mphToWorld;
          const now = this.state.bowlNight?.clock ?? this.state.stageTimeSec;
          const recent = car.bowlGateScrape;
          const continued = recent?.guide === obstacle.id && now >= recent.at && now - recent.at <= .12;
          car.bowlGateScrape = {guide: obstacle.id, at: now};
          bowlRebound(this, car, -Math.cos(toward), Math.sin(toward), speed, 0, 'scrape', speed, continued);
          if (!continued && mph > 0) this.emit({bowlWall: {kind: 'scrape', mph, cue: 'bowl.wall.scrape'}});
          return;
        }
      }
      if (mph > 0) {
        const lateralNormal = Math.cos(frame) * nx - Math.sin(frame) * nz;
        const alongNormal = Math.sin(frame) * nx + Math.cos(frame) * nz;
        const tangent = (velocityX * nz - velocityZ * nx) / DRIVE.mphToWorld;
        const kind = bowlImpact(bowlRules, mph, tangent);
        bowlRebound(this, car, lateralNormal, alongNormal, tangent, bowlReturn(bowlRules, kind, mph), kind, Math.hypot(mph, tangent));
        bowlWear(this, car, kind, undefined, zone);
        this.emit({bowlWall: {kind, mph, cue: 'bowl.wall.' + kind}});
        if(obstacle.rexPart && (!fight.bumpAt || this.state.stageTimeSec-fight.bumpAt>.7)){
          fight.bumpAt=this.state.stageTimeSec;this.emit({bowlRex:{type:'bump',cue:'bowl.rex.bump'}});
        }
      }
      return;
    }
    car.pushVelocity = (car.pushVelocity || 0) * .25;
    dampCarAlongPush(car, .25);
    if (journeyColliders) {
      car.speedMph *= Math.max(.08, 1 - incoming * .94);
      continue;
    }
    const armorContact = combatArmorEnabled(this) &&
      (player || this.state.opponents.includes(car));
    let crashThreshold = 0;
    if (player || armorContact) {
      const thresholdCar = player ? this.car : CARS[car.car] || this.car;
      crashThreshold = this.state.mode === 'wasteland' ?
        combatCrashThresholdMph(thresholdCar) : 28;
    }
    if (armorContact && impactMph >= crashThreshold && !glancingWall) {
      applySceneryArmorDamage(this, car, impactMph);
      if (player && !car.combatWrecking) this._scrape(zone, impactMph);
    } else if (player && this.state.invulnerableSec <= 0 && this.state.impactTimer <= 0) {
      if (impactMph >= crashThreshold && !glancingWall)
        this._crash(obstacle.kind || 'rock', Math.sign(nx), impactMph, zone);
      else if (impactMph > 4) this._scrape(zone, impactMph);
    }
    const beforeSolidMph = car.speedMph;
    if (slides) {
      // The rail's own direction nearest the way the car is going; the car's heading takes it, and the speed lost is a tenth of the old rule's.
      const sign = Math.sin(travelHeading) * nz - Math.cos(travelHeading) * nx >= 0 ? 1 : -1;
      const along = Math.atan2(nz * sign, -nx * sign);
      car.headingError = wrapBowlHeading(along - this.course.at(car.s).heading - (car.dir < 0 ? Math.PI : 0));
      car.slipAngle = 0;
      car.speedMph *= 1 - incoming * RAIL_SLIDE_SHED;
    } else car.speedMph *= Math.max(.08, 1 - incoming * .94);
    if (player && obstacle.jobActor?.health > 0 && (obstacle.jobActor.ramContact || obstacle.jobActor.ramRetreat)) {
      // Pursuit already charged this meeting. Keep the physical stop, without a second pot jolt.
      const world = this.state.arena.worldJob;
      world.riderContactShedKmh = (world.riderContactShedKmh || 0) + Math.abs(beforeSolidMph - car.speedMph) * 1.609344;
    }
    if (!player) {
      car.contactCooldown = 1.2;
      if (!thinSceneryWall) car.headingError = clamp((car.headingError || 0) - Math.sign(car.lateral) * .25, -.65, .65);
    }
  }
  car.offRoad = !this._surface(car.s, car.lateral).mainRoad;
}

// In Mad Max on the road, a smashed or shoved car and its hulk stay solid
// (CRASH-05); elsewhere they are scenery the cars pass.
function solidTraffic(duel, actor) {
  return duel.state.mode === 'wasteland' && !duel.state.arena &&
    duel.roadsideKnockAwayEnabled() &&
    duel.state.traffic.includes(actor) && !!(actor.wrecked?.physical || actor.knock);
}

export function _vehicleContact(a, b, reason) {
  const ghost = actor => (actor.wrecked || actor.roadsideMotion) && !solidTraffic(this, actor);
  // A warlord mid-leap (the Kingpin) touches nothing until its landing move.
  if (a.contactExempt || b.contactExempt) return false;
  if (a.crushed || b.crushed || ghost(a) || ghost(b) ||
      (!this.state.arena && (a.combatWrecking || b.combatWrecking)) || a.tumble || b.tumble) return false;
  if (b === this.state && a !== this.state) return this._vehicleContact(b, a, reason);
  const armorContact = combatArmorEnabled(this);
  const armoredPair = armorContact &&
    (a === this.state || this.state.opponents.includes(a)) &&
    (b === this.state || this.state.opponents.includes(b));
  const pairKey = armoredPair ? [a === this.state ? -1 : this.state.opponents.indexOf(a),
    b === this.state ? -1 : this.state.opponents.indexOf(b)].sort((left,right)=>left-right).join(':') : null;
  const phase = this.relativeS(b.s, a.s) - b.s;
  const start = { x: (a.prevLateral ?? a.lateral) - (b.prevLateral ?? b.lateral), z: (a.prevS ?? a.s) - (b.prevS ?? b.s) - phase };
  const end = { x: a.lateral - b.lateral, z: a.s - b.s - phase };
  let worldFrame;
  if (armoredPair && (this.course.def.scablands || this.state.arena?.worldJob?.riderFight)) {
    // The arena envelope and crash response are shared. At a world job's remote coordinates
    // the ring's distance along its centreline is not the distance between the two bumpers.
    const heading = this.course.at(a.s).heading;
    worldFrame = {sin:Math.sin(heading), cos:Math.cos(heading)};
    const relative = (to, at, other) => {
      const dx = at.x - other.x, dz = at.z - other.z;
      to.x = dx * worldFrame.cos - dz * worldFrame.sin;
      to.z = dx * worldFrame.sin + dz * worldFrame.cos;
    };
    relative(start, this.course.worldAt(a.prevS??a.s,a.prevLateral??a.lateral),
      this.course.worldAt(b.prevS??b.s,b.prevLateral??b.lateral));
    relative(end, this.course.worldAt(a.s,a.lateral), this.course.worldAt(b.s,b.lateral));
  }
  // A road-aligned envelope is intentionally a little generous to avoid
  // the visible cars interpenetrating while their bodies drift.
  const angleA = (a.headingError || 0) + (a.slipAngle || 0), angleB = (b.headingError || 0) + (b.slipAngle || 0);
  const specA = this._vehicleSpec(a), specB = this._vehicleSpec(b);
  if (a.airborne || b.airborne || a.groundHeight != null || b.groundHeight != null) {
    const heightA = (a.groundHeight ?? this.course.groundAt(a.s, a.lateral).y) + (a.airHeight || 0), heightB = (b.groundHeight ?? this.course.groundAt(b.s, b.lateral).y) + (b.airHeight || 0);
    if (heightA > heightB + specB.height || heightB > heightA + specA.height) return false;
  }
  const { width, length } = vehicleContactEnvelope(a, b, specA, specB);
  if (armoredPair && this._combatRamIncidents?.has(pairKey) &&
      combatContactCleared(end,width,length)) {
    this._combatRamIncidents.delete(pairKey);
    return false;
  }
  const hit = sweepBox(start, end, width, length);
  if (!hit) return false;
  const descendingCrush = a === this.state && a.airborne && a._verticalSpeed < -1 && (a.prevAirHeight || 0) > (a.airHeight || 0)
    && canCrushVehicle(this.car, specB, { descending: true });
  // Road traffic yields to the player; hostile arena participants remain solid.
  // In a Grand Prix the field are racers, not road users, and share the road on equal terms.
  const yieldNormal = !this.state.arena && !this.state.field && a === this.state && !this.state.onFoot && !descendingCrush &&
    !b.wrecked && !b.knock ?
    npcYieldContactNormal(a, b, hit, start.z) : null;
  if (yieldNormal && !(this.course.def.scrapdome?.wallBounce && this.state.opponents.includes(b))) {
    // A late cut-in or numerical overlap is not permission for an NPC to
    // damage/shove the player. Rewind only that NPC to the contact side.
    const { nx, nz } = yieldNormal;
    const correction = Math.max(0, nx ? width + .08 - end.x * nx : length + .08 - end.z * nz);
    const proposed = { s: b.s - nz * correction, lateral: b.lateral - nx * correction };
    const previous = { s: b.prevS ?? b.s, lateral: b.prevLateral ?? b.lateral };
    const previousPoint = this.course.worldAt(previous.s, previous.lateral);
    const clear = pose => {
      if (Math.abs(a.lateral - pose.lateral) < width + .04 && Math.abs(this.relativeS(pose.s, a.s) - a.s) < length + .04) return false;
      const point = this.course.worldAt(pose.s, pose.lateral), heading = this.course.at(pose.s).heading + angleB + (b.dir < 0 ? Math.PI : 0);
      return !this._obstacles(Math.min(previous.s, pose.s) - specB.halfLength, Math.max(previous.s, pose.s) + specB.halfLength).some(obstacle =>
        !(obstacle.kind === 'tree' && obstacle.theme === 'desert' && this._fallenCactusIds?.has(obstacle.id))
        && sweepObstacle(previousPoint, point, obstacle, heading, specB));
    };
    let safe = clear(proposed) ? proposed : null;
    if (!safe) {
      if (clear(previous)) safe = previous;
      else for (const back of [length + .8, 12, 24, 40]) {
        const retreat = { s: this.relativeS(a.s, b.s) - (b.dir || 1) * back, lateral: previous.lateral };
        if (clear(retreat)) { safe = retreat; break; }
      }
    }
    // If a pathological cut-in leaves no clear local retreat, hold the last
    // pre-movement pose. Do not teleport across scenery or reset near player.
    b.s = (safe || previous).s; b.lateral = (safe || previous).lateral;
    const playerAlong = a.speedMph * Math.cos(a.headingError || 0) * (b.dir || 1);
    b.speedMph = nx || !safe ? 0 : Math.min(b.speedMph, Math.max(0, playerAlong) * .9);
    b.pushVelocity = 0; b.braking = true; b.yieldingToPlayer = true;
    b.contactCooldown = Math.max(b.contactCooldown || 0, .45);
    b.prevS = b.s; b.prevLateral = b.lateral;
    b.offRoad = !this._surface(b.s, b.lateral).mainRoad;
    return true;
  }
  if (a === this.state || b === this.state) this._breakDrift('hit');
  const { nx, nz } = hit;
  const vaX = Math.sin(a.headingError || 0) * a.speedMph * (a.dir || 1) * DRIVE.mphToWorld + (a.pushVelocity || 0);
  const vbX = Math.sin(b.headingError || 0) * b.speedMph * (b.dir || 1) * DRIVE.mphToWorld + (b.pushVelocity || 0);
  const vaZ = a.speedMph * Math.cos(a.headingError || 0) * (a.dir || 1) + carAlongPush(a) / DRIVE.mphToWorld;
  const vbZ = b.speedMph * Math.cos(b.headingError || 0) * (b.dir || 1) + carAlongPush(b) / DRIVE.mphToWorld;
  const impactMph = Math.max(0, -(vaX - vbX) / DRIVE.mphToWorld * nx - (vaZ - vbZ) * nz);
  const zone = contactZone(nx, nz, angleA + (a.dir < 0 ? Math.PI : 0));
  const zoneB = contactZone(-nx, -nz, angleB + (b.dir < 0 ? Math.PI : 0));
  const bowlRules = this.course.def.scrapdome?.wallBounce;
  if (bowlRules && this.state.opponents.includes(b)) {
    if (holdBowlSawContact(this, a, b, nx, nz, start, end, width, length)) return true;
    const correction = Math.max(0, nx ? width + .04 - end.x * nx : length + .04 - end.z * nz) / 2;
    const headingA = this.course.at(a.s).heading + (a.headingError || 0);
    const headingB = this.course.at(b.s).heading + (b.headingError || 0);
    a.s += nz * correction; a.lateral += nx * correction;
    b.s -= nz * correction; b.lateral -= nx * correction;
    a.headingError = wrapBowlHeading(headingA - this.course.at(a.s).heading);
    b.headingError = wrapBowlHeading(headingB - this.course.at(b.s).heading);
    if (impactMph > 0 && !a.combatWrecking && !b.combatWrecking) {
      const ax = vaX / DRIVE.mphToWorld, bx = vbX / DRIVE.mphToWorld;
      const tangentA = ax * nz - vaZ * nx, tangentB = bx * nz - vbZ * nx;
      const kind = bowlImpact(bowlRules, impactMph, tangentA - tangentB);
      const middle = ((ax + bx) * nx + (vaZ + vbZ) * nz) / 2;
      const away = bowlReturn(bowlRules, kind, impactMph) / 2;
      bowlRebound(this, a, nx, nz, tangentA, middle + away, kind, Math.hypot(ax, vaZ));
      bowlRebound(this, b, -nx, -nz, -tangentB, away - middle, kind, Math.hypot(bx, vbZ));
      const closingA = -(ax * nx + vaZ * nz);
      const closingB = bx * nx + vbZ * nz;
      let recoil = 1;
      if (a === this.state && a.bowlNight?.cpuDifficulty === 'easy') {
        if (closingB > Math.max(0, closingA)) recoil = b.ramDamageScale ?? 1;
        else if (closingA > Math.max(0, closingB)) recoil = a.bowlNight.event?.ownRamRecoil ?? .5;
      }
      bowlWear(this, a, kind, combatOwnerId(this, b), zone, recoil);
      bowlWear(this, b, kind, combatOwnerId(this, a), zoneB);
      this.emit({bowlWall: {kind, mph: impactMph, cue: 'bowl.wall.' + kind}});
    }
    return true;
  }
  if (armoredPair) return armoredVehicleContact(this,{a,b,nx,nz,end,width,length,
    specA,specB,impactMph,zoneA:zone,zoneB,pairKey,worldFrame});
  // A solid hulk or shoved car touched below shove speed just stays in
  // contact; the older contact rules must not restart it as a live car.
  if (solidTraffic(this, b) && impactMph < COMBAT_TUNING.roadside.minimumImpactMph) return true;
  if (this.roadsideKnockAwayEnabled() && this.state.traffic.includes(b) &&
      (a === this.state || this.state.opponents.includes(a)) &&
      impactMph >= COMBAT_TUNING.roadside.minimumImpactMph) {
    const topSpeedMph = roadsideTopSpeedMph(this, a);
    const decision = roadsideTrafficDecision({impactMph, topSpeedMph});
    // The struck car leaves by its nearest shoulder. An outside clip must
    // never shove a non-collidable car across the opposite driving lane.
    const side = Math.sign(b.lateral) || Math.sign(b.lateral - a.lateral) ||
      Math.sign(nx) || 1;
    const roadHalfWidth = this.course.roadHalfWidthAt?.(b.s) ?? 7;
    const clearLateral = roadHalfWidth + specB.halfWidth + .5;
    // Under crash physics both cars are solids (CRASH-04, CRASH-05). The
    // solver pushes each by its share of the impulse: the struck car is
    // smashed ahead and the attacker loses speed but keeps control, with no
    // armor or crash cost. A smash or launch wrecks the car, and only a hit
    // over 250 km/h closing blows it up, once it has been thrown forward. A
    // lighter hit shoves it clear; a hulk hit again is shoved along.
    const M = CRASH_TUNING.madMax, now = this.state.stageTimeSec;
    const wasWreck = !!b.wrecked;
    if ((b.lastSmashAt ?? -Infinity) > now - M.rehitGapSec) return true;
    const crash = resolveCarCrash(this, a, b, {forceKnock: true,
      playerKnockMinDvMph: Infinity, attackerKeepsControl: true});
    recordBoardingCrash(this, a, b, crash);
    b.lastSmashAt = now;
    const outcome = wasWreck ? 'wreck' : b.wrecked ? 'smash' : 'knock';
    if (b.wrecked && !wasWreck &&
        impactMph * COMBAT_TUNING.armor.kphPerMph >= M.explodeClosingKph)
      b.wrecked.explodeAt = now + M.explodeDelaySec;
    if (b.knock) {
      const frame = this.course.at(b.s);
      const shoulderSpeed = Math.sqrt(2 * KNOCK.slideDecel *
        Math.max(0, clearLateral - Math.abs(b.lateral))) + 1;
      const lateralSpeed = b.knock.vx * Math.cos(frame.heading) -
        b.knock.vz * Math.sin(frame.heading);
      if (lateralSpeed * side < shoulderSpeed) {
        const delta = side * shoulderSpeed - lateralSpeed;
        b.knock.vx += Math.cos(frame.heading) * delta;
        b.knock.vz -= Math.sin(frame.heading) * delta;
      }
      b.knock.roadside = {side};
      b.roadsideMotion = {visible: true};
      b.alive = false;
    }
    const pointA = this.course.groundAt(a.s, a.lateral);
    const pointB = this.course.groundAt(b.s, b.lateral);
    emitRoadsideImpact(this, {id: `traffic-${this.state.traffic.indexOf(b)}`,
      kind: 'traffic', outcome, impactMph,
      thresholdMph: decision.thresholdMph,
      hitPosition: {x: (pointA.x + pointB.x) / 2,
        y: (pointA.y + pointB.y) / 2, z: (pointA.z + pointB.z) / 2},
      actor: b});
    const callout = {smash: 'TRAFFIC SMASHED', knock: 'TRAFFIC SHOVED CLEAR'}[outcome];
    if (a === this.state && callout) this._callout(callout, 1.8);
    return true;
  }
  if ((!armorContact || !this.state.opponents.includes(b)) && a === this.state &&
      canCrushVehicle(this.car, specB, { speedMph: a.speedMph,
        impactMph, descending: descendingCrush })) {
    this._crushVehicle(b, reason, impactMph); return true;
  }
  const armoredPlayer = a === this.state && this.state.mode === 'wasteland';
  const crashThreshold = armoredPlayer ? combatCrashThresholdMph(this.car, { targetMass: specB.mass }) : 28;
  const rearRam = armoredPlayer && this.state.opponents.includes(b) && nz < 0 && (b.dir || 1) > 0 && a.speedMph >= 0;
  if (armoredPlayer && this.state.traffic.includes(b)) {
    const wreck = trafficDestruction({ enabled: this.destructionEnabled(), mode: this.state.mode,
      impactMph, playerTopSpeedMph: this.car.topSpeed, playerMass: specA.mass, targetMass: specB.mass });
    let wreckStarted = false;
    if (wreck.wreck && !b.wrecked) {
      const crash = resolveCarCrash(this, a, b, {onlyB: true,
        wreckTrafficAt: ['nudge', 'knocked', 'smashed', 'launched']});
      recordBoardingCrash(this, a, b, crash);
      wreckStarted = !!b.wrecked;
    }
    if (wreckStarted) {
      // Wrecking the lighter car does not make an extreme head-on hit safe
      // for the attacker. Both outcomes use the same closing-speed measure.
      const crashesBefore = a.stageCrashes, penaltyBefore = a.racePenaltySec;
      if (armorContact) {
        applyRamArmorDamage(this, a, impactMph);
        if (!a.combatWrecking) {
          a.speedMph = Math.sign(a.speedMph) * Math.max(0,
            Math.abs(a.speedMph) - clamp(impactMph * .07, 4, 20));
          if (this.state.invulnerableSec <= 0)
            this._scrape(zone, Math.min(impactMph, 22));
        }
      } else if (this.state.invulnerableSec <= 0 && impactMph >= crashThreshold)
        this._crash(reason, Math.sign(a.lateral - b.lateral), impactMph, zone);
      else {
        a.speedMph = Math.sign(a.speedMph) * Math.max(0, Math.abs(a.speedMph) - clamp(impactMph * .07, 4, 20));
        if (this.state.invulnerableSec <= 0) this._scrape(zone, Math.min(impactMph, 22));
      }
      const playerCrashed = a.stageCrashes > crashesBefore;
      if (!armorContact || !a.combatWrecking) this._callout(playerCrashed
        ? `TRAFFIC WRECKED / IMPACT +${a.racePenaltySec - penaltyBefore} SECONDS`
        : 'TRAFFIC WRECKED', playerCrashed ? 2.8 : 1.5);
      this.emit({ trafficWrecked: { actor: b, impactMph, thresholdMph: wreck.thresholdMph } });
      return true;
    }
  }
  if (a !== this.state) this._dentVehicle(a, zone, impactMph);
  if (b !== this.state) this._dentVehicle(b, zoneB, impactMph);
  // Share the positional correction. Even a protected car remains solid.
  const required = nx ? width + .04 - (a.lateral - b.lateral) * nx : length + .04 - end.z * nz;
  const correction = Math.max(0, required);
  const shareA = specB.mass / (specA.mass + specB.mass), shareB = 1 - shareA;
  a.lateral += nx * correction * shareA; b.lateral -= nx * correction * shareB;
  a.s += nz * correction * shareA; b.s -= nz * correction * shareB;
  // Motion comes from the rigid-body solver (docs/CRASH_PHYSICS.md): the
  // struck car is shoved, spun or smashed aside by mass, speed and where it
  // was hit. In Rival Duel the player crashes on their own change in
  // velocity, not closing speed alone; legacy Mad Max keeps its threshold.
  const crash = resolveCarCrash(this, a, b, {playerKnockMinDvMph:
    armoredPlayer ? CRASH_TUNING.armoredPlayerKnockDvMph : 0});
  recordBoardingCrash(this, a, b, crash);
  if (rearRam) {
    b.ramRecoverySec = Math.max(b.ramRecoverySec || 0,
      clamp(.4 + impactMph / 230, .4, 1.2));
    this.emit({vehicleRam: true, victim: 'rival', impactMph,
      lateralKick: b.pushVelocity || 0, launched: crash.severityB === 'launched'});
  }
  if (a === this.state && this.state.invulnerableSec <= 0) {
    const playerDv = crash.result.a.dvMph;
    const crashes = armoredPlayer ? !armorContact && impactMph >= crashThreshold :
      playerDv >= CRASH_TUNING.playerCrashDvMph;
    if (crashes) this._crash(reason, Math.sign(a.lateral - b.lateral),
      armoredPlayer ? impactMph : playerDv, zone);
    else if (impactMph > 1) this._scrape(zone, impactMph);
  }
  emitVehicleSmash(this,{a,b,crash,zone:zoneB});
  a.offRoad = !this._surface(a.s, a.lateral).mainRoad;
  b.offRoad = !this._surface(b.s, b.lateral).mainRoad;
  b.contactCooldown = Math.max(b.contactCooldown || 0, .8);
  if (armorContact) {
    applyRamArmorDamage(this, a, impactMph);
    applyRamArmorDamage(this, b, impactMph);
  }
  return true;
}

export function _scrape(zone, impactMph) {
  const s = this.state;
  if (this.course.def.scrapdome?.wallBounce && !this.course.def.scrapdome.wallBounce.fights.includes(s.bowlNight?.event?.type)) return;
  if (s.damageCooldown > 0 || s.impactTimer > 0 || s.combat?.shield>0) return;
  s.damageZones[zone] = Math.min(5, s.damageZones[zone] + clamp(impactMph / 100, .08, .3));
  s.damageCooldown = .65;
  this.emit({ scrape: true, zone, strength: clamp(impactMph / 80, .1, .5) });
}

export function _crushVehicle(actor, reason, impactMph) {
  if (actor.crushed || combatShieldForActor(this, actor)>0) return;
  const s = this.state, point = this.course.groundAt(actor.s, actor.lateral);
  actor.crushed = true; actor.crushDamage = clamp(.65 + impactMph / 160, .65, 1);
  actor.speedMph = 0; actor.pushVelocity = 0; actor.braking = true;
  actor.airborne = false; actor.airHeight = 0; actor._jumpY = null; actor._verticalSpeed = 0; actor._jumpOrigin = null;
  actor.damageZones = { front: 5, rear: 5, left: 5, right: 5 };
  const spec = this._vehicleSpec(actor);
  (this._crushedVehicles ??= []).push({ x: point.x, y: point.y, z: point.z, heading: point.heading + (actor.headingError || 0),
    halfWidth: spec.halfWidth, halfLength: spec.halfLength, height: 1.55 - .76 * actor.crushDamage });
  this._titanCarRamp(actor);
  s.speedMph *= .84;
  const burst = { id: `vehicle-${reason}-${s.stageTimeSec}`, byPlayer: true, x: point.x, y: point.y, z: point.z,
    s: actor.s, off: actor.lateral, strength: actor.crushDamage, serial: (s.crushBurst?.serial || 0) + 1 };
  s.crushBurst = burst;
  // Wrecking an opponent is not a respawning score/credit source or an
  // authored stunt objective. Keep the wreck visible for this whole stage.
  this._callout('VEHICLE CRUSHED', 1.8);
  this.emit({ vehicleCrushed: { ...burst, actor, reason } });
}

// The Titan drives up onto a car it flattens: the car is a ramp (FUN-TITAN-LAUNCH; docs/board/decisions.md
// "Keep these"). Only the player's Titan, only at speed, only from the ground; the flight and landing are the
// ordinary jump rules in _jump, so it lands on its wheels like any other jump.
export function _titanCarRamp(wreck) {
  const s = this.state, ramp = DRIVE.titanCarRamp;
  if (this.car.kind !== 'monster' || s.airborne || s.tumble || s.onFoot || wreck === s) return;
  const speed = Math.max(0, s.speedMph);
  if (speed < ramp.minMph) return;
  const ground = this._supportAt(s.s, s.lateral, s);
  // The arc leaves from the flattened roof, or a fast truck would meet the wreck's rising edge in one step and land.
  const roof = this.course.groundAt(s.s, s.lateral).y + (this._crushedVehicles?.at(-1)?.height || 0);
  s.airborne = true; s._jumpY = Math.max(ground.y, roof); s._verticalSpeed = Math.min(ramp.maxMps, speed * ramp.climbMps);
  s._airOrigin = { x: ground.x, z: ground.z, time: s.stageTimeSec };
  s.airDistance = 0; s.airTime = 0; s.airHeight = 0;
  s._jumpOrigin = { carRamp: true, world: ground, s: s.s, lap: s.completedLaps + 1 };
}

export function _dentVehicle(actor, zone, impactMph) {
  if (this.course.def.scrapdome?.wallBounce && !this.course.def.scrapdome.wallBounce.fights.includes(this.state.bowlNight?.event?.type)) return;
  if (impactMph <= 1 || actor.damageCooldown > 0 || combatShieldForActor(this, actor)>0) return;
  actor.damageZones ??= freshDamageZones();
  const combatImpact = this.state.mode === 'wasteland';
  actor.damageZones[zone] = Math.min(5, actor.damageZones[zone] +
    clamp(impactMph / (combatImpact ? 80 : 100), .18, combatImpact ? 2.4 : 1));
  actor.damageCooldown = .65;
}

// A light car catching the outer corner of a fixed Titan wreck can slide
// across its side. A nose-first hit inside the wreck's width still stops it.
function slidePastTitanWreck(duel, actor, end, heading, spec, prop) {
  const relative = heading - prop.heading, acrossMotion = Math.abs(Math.sin(relative));
  if (acrossMotion > .25 || actor.airborne) return false;
  const cos = Math.cos(prop.heading), sin = Math.sin(prop.heading);
  const across = (end.x - prop.x) * cos - (end.z - prop.z) * sin;
  if (Math.abs(across) < prop.halfX + spec.halfWidth - .10) return false;
  const projectedWidth = spec.halfWidth * Math.abs(Math.cos(relative)) + spec.halfLength * acrossMotion;
  const shift = Math.sign(across) * (prop.halfX + projectedWidth + .04) - across;
  const stop = { x: end.x + shift * cos, z: end.z - shift * sin };
  const road = duel._roadPosition(stop, actor.s);
  actor.s = road.s;
  actor.lateral = road.lateral;
  actor.speedMph *= Math.abs(Math.cos(relative));
  return true;
}

export function _crushProps(actor) {
  if (actor.tumble || this.course.def.kind !== 'arena') return;
  const state = this.state, spec = this._vehicleSpec(actor);
  const start = this.course.groundAt(actor.prevS ?? actor.s, actor.prevLateral ?? actor.lateral);
  const end = this.course.groundAt(actor.s, actor.lateral);
  const heading = end.heading + (actor.headingError || 0) + (actor.slipAngle || 0);
  const previousBottom = start.y + (actor.prevAirHeight ?? actor.airHeight ?? 0), bottom = end.y + (actor.airHeight || 0);
  const exterior = this.course.features.bowl?.outside;
  const inParking = exterior && actor.lateral > exterior.back;
  const props = inParking ? exterior.parking : this.course.features.crushables;
  const carCrush = !inParking && state.bowlNight?.event?.type === 'carCrush' && this.course.def.bowlDressing === 'carCrush';
  for (const prop of props || []) {
    const movable = !!state.arena && prop.kind === 'junkCar' && !inParking;
    // BOWL-TOW: a car on a cable is not driven over; one that has been let go is, where it lies.
    if (state.crushedProps.includes(prop.id) || prop.bowlHooked) continue;
    const titanWreck = this.course.def.id === 'titan-arena' && prop.kind === 'junkCar';
    const collider = titanWreck ? {...prop, exactCarCorners: true} : prop;
    const hit = sweepObstacle(start, end, collider, heading, spec);
    if (!hit) {
      if (movable) contactArenaJunk(this, actor, prop, null);
      continue;
    }
    const top = prop.y + prop.height;
    let contactTime = hit.t;
    if (previousBottom + (bottom - previousBottom) * contactTime > top) {
      // An overflight counts only if descent reaches the roof while the
      // truck still overlaps it. Crossing high above a row gives no reward.
      if (bottom > top || previousBottom <= bottom) continue;
      contactTime = (previousBottom - top) / (previousBottom - bottom);
      const landing = { x: start.x + (end.x - start.x) * contactTime, z: start.z + (end.z - start.z) * contactTime };
      if (!sweepObstacle(landing, landing, collider, heading, spec)) continue;
    }
    // The truck must still overlap the footprint when its underside crosses
    // the roof. Entering the footprint later is a side impact.
    const pancake = carCrush && (actor.prevAirHeight || 0) > .1 && previousBottom > top && bottom <= top &&
      Math.abs(contactTime - (previousBottom - top) / (previousBottom - bottom)) <= 1e-8;
    if (movable) {
      contactArenaJunk(this, actor, prop, {...hit, t: contactTime}, start, end);
      if (spec.mass < (prop.crushMass || 3500)) continue;
    }
    const group = carCrush ? prop.bowlCrushGroup : null;
    const blockedPile = group && !pancake && Math.abs(actor.speedMph) < prop.bowlCrushMinMph;
    if (blockedPile || spec.mass < (prop.crushMass || 3500)) {
      if (titanWreck && !movable && slidePastTitanWreck(this, actor, end, heading, spec, prop)) break;
      if (titanWreck) actor._titanWreckContact = {id: prop.id, at: state.stageTimeSec};
      const stop = { x: start.x + (end.x - start.x) * hit.t + hit.nx * (hit.penetration + .04),
        z: start.z + (end.z - start.z) * hit.t + hit.nz * (hit.penetration + .04) };
      const road = this._roadPosition(stop, actor.s); actor.s = road.s; actor.lateral = road.lateral;
      actor.speedMph *= .35;
      break;
    }
    state.crushedProps.push(prop.id);
    const groupIds = group ? [prop.id] : null;
    if (groupIds) for (const member of props) {
      if (member.bowlCrushGroup !== group || state.crushedProps.includes(member.id)) continue;
      state.crushedProps.push(member.id);
      groupIds.push(member.id);
    }
    const byPlayer = actor === state, strength = clamp(.35 + actor.speedMph * .006 + Math.max(0, -(actor._verticalSpeed || 0)) * .04, .35, 1);
    actor.speedMph *= 1 - clamp(650 / spec.mass, .06, .18);
    if (!(actor.impactTimer > 0)) {
      if (!actor.airborne) { actor._airOrigin = { x: start.x, z: start.z, time: state.stageTimeSec }; actor.airDistance = 0; actor.airTime = 0; }
      actor.airHeight = Math.max(.08, actor.airHeight || 0); actor.airborne = true;
      actor._jumpY = end.y + actor.airHeight; actor._verticalSpeed = Math.max(actor._verticalSpeed || 0, 1.1 + strength * 1.4);
    }
    const burst = { id: prop.id, byPlayer, x: prop.x, y: prop.y, z: prop.z, s: prop.s, off: prop.off, strength,
      serial: (state.crushBurst?.serial || 0) + 1 };
    if (carCrush) {
      burst.pancake = pancake;
      burst.kind = groupIds ? 'bowlBusPile' : (prop.sourceKind ?? prop.kind);
      if (groupIds) burst.groupIds = groupIds;
    }
    state.crushBurst = burst;
    if (byPlayer && !carCrush) {
      const points = this.course.def.practice ? 0 : 150 * this.scoreMultiplier;
      state.crushCount++; state.crushScore += points; state.stageStyleScore += points; state.score += points;
      this._callout(`CAR CRUSH  /  +${points}`, 1.8);
    }
    this.emit({ propCrushed: burst });
  }
}
