// RFX-02: extracted from Duel without changing fixed-step race rules.
import {waterEasy} from './story/water-easy.js';
import { CARS, CPU_DIFFICULTY, COURSE, DRIVE, TRAFFIC, BOOST, steeringYawAuthority } from './config.js';
import {arsenalEnabled} from './combat-weapons.js';
import {carEffect,carGrip,carTopSpeed,carAcceleration,setCarSteering,carAlongPush,dampCarAlongPush,setCarMortarHop} from './arsenal/car-effects.js';
import {oilThreat} from './arsenal/oil.js';
import { makeRng } from './rng.js';
import { NpcRoutePlanner } from './npc-route.js';
import {titanWreckDetourLane} from './demo-unstuck.js';
import {observeSummitRoute,avalancheEnabled} from './summit-avalanche.js';
import {RACERS,FIELD_TUNING} from './race-field.js';
import { vehicleContactEnvelope, planNpcYield } from './npc-yielding.js';
import { clamp, freshDamageZones } from './sim-common.js';
import {completeCombatRecovery} from './combat-armor.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {stepKnock, stepPhysicalWreck, stepWreckSlide} from './vehicle-knock.js';
import {explodeTrafficWreck} from './sim-contacts.js';
import {trafficSpeedNearFighter, opponentFighterIntent} from './onfoot-race.js';
import {targetIdentity} from './arsenal/targeting.js';
import {stepCpuCrew, cpuCrewStopped, cpuCrewPullAwayAcceleration} from './crew-gear/cpu-crews.js';
import {stepFieldRacer} from './race-field-driver.js';
import {crossingDodge} from './wildlife-crossing.js';

export function _npcYield(actor, targetMph, plannedHeading = actor.headingError || 0) {
  const player = this.state, playerSpec = this._vehicleSpec(player), actorSpec = this._vehicleSpec(actor);
  if (player.airborne || actor.airborne) {
    const playerY = (player.groundHeight ?? this.course.groundAt(player.s, player.lateral).y) + (player.airHeight || 0);
    const actorY = (actor.groundHeight ?? this.course.groundAt(actor.s, actor.lateral).y) + (actor.airHeight || 0);
    if (playerY > actorY + actorSpec.height || actorY > playerY + playerSpec.height) {
      actor.yieldingToPlayer = false;
      return { yielding: false, targetMph, braking: 110 };
    }
  }
  const envelope = vehicleContactEnvelope(player, actor, playerSpec, actorSpec);
  const plan = planNpcYield({ player, npc: actor, lead: this.relativeS(player.s, actor.s) - actor.s, envelope, targetMph, plannedHeading });
  actor.yieldingToPlayer = plan.yielding;
  return plan;
}

export function _spawnTraffic(idx) {
  const def = COURSE[idx];
  // A circuit with `noTraffic` is a pure race on a closed road (docs/CIRCUITS.md section 2).
  if (def.practice || def.noTraffic || ['arena','drift','checkpoint'].includes(def.kind)) return [];
  const rng = makeRng(this.seed ^ (idx * 0x51ed) ^ 0x7a17);
  const density = this.diff.trafficDensity
    * (this.course.theme.fogDensity > TRAFFIC.fogDensityThreshold ? TRAFFIC.fogSpawnMult : 1);
  const gap = TRAFFIC.baseGapU / Math.max(0.4, density);
  const cars = [];
  for (let s = 320; s < this.course.length - 120; s += gap * rng.range(0.7, 1.3)) {
    const oncoming = rng.chance(TRAFFIC.oncomingShare);
    cars.push({
      s, dir: oncoming ? -1 : 1,
      lateral: oncoming ? DRIVE.laneOffset : -DRIVE.laneOffset,
      speedMph: TRAFFIC.carSpeedMph * rng.range(0.8, 1.15),
      alive: true, damageZones: freshDamageZones(), damageCooldown: 0,
    });
  }
  return cars;
}

export function _traffic(dt) {
  const s = this.state;
  for (const c of s.traffic) {
    // A knocked car slides and spins until its tyres bite (docs/CRASH_PHYSICS.md).
    if (c.knock) {
      stepKnock(this, c, dt);
      this._staticContacts(c, false); this._boundary(c);
      continue;
    }
    if (c.wrecked) {
      stepPhysicalWreck(this, c, dt);
      if (c.wrecked.explodeAt != null && !c.wrecked.exploded &&
          s.stageTimeSec >= c.wrecked.explodeAt) explodeTrafficWreck(this, c);
      continue;
    }
    if (!c.alive || c.crushed) continue;
    c.prevS = c.s;
    c.prevLateral = c.lateral;
    c.prevAirHeight = c.airHeight || 0;
    c.cruiseSpeedMph ??= Math.max(0, c.speedMph);
    const fighterPace = trafficSpeedNearFighter(this, c, c.cruiseSpeedMph);
    const yieldPlan = this._npcYield(c, fighterPace);
    c.braking = c.speedMph > yieldPlan.targetMph;
    c.speedMph += clamp(yieldPlan.targetMph - c.speedMph, -yieldPlan.braking * dt, 18 * dt);
    if (Number.isFinite(c.lateral)) {
      c.lateral += (c.pushVelocity || 0) * dt;
      c.pushVelocity = (c.pushVelocity || 0) * Math.exp(-1.5 * dt);
      const lane = c.dir < 0 ? DRIVE.laneOffset : -DRIVE.laneOffset;
      const laneStep = c.yieldingToPlayer && c.speedMph < .1 ? 0 : clamp(lane - c.lateral, -dt * .7, dt * .7);
      c.lateral += laneStep;
      // Traffic follows a road-relative lane path, unlike the free-steering
      // rival. A contact yaw must recover toward that path instead of leaving
      // a permanently diagonal collision shell travelling straight ahead.
      // Include direction for oncoming lane recovery; don't pivot a stopped
      // shell into a player while waiting for the road to clear.
      const along = (c.dir || 1) * Math.max(1, c.speedMph * DRIVE.mphToWorld);
      const headingTarget = Math.atan((dt > 0 ? laneStep / dt : 0) / along);
      const turn = .95 * Math.min(1, c.speedMph / 12) * dt;
      c.headingError = (c.headingError || 0) + clamp(headingTarget - (c.headingError || 0), -turn, turn);
      if (!this._surface(c.s, c.lateral).road) c.speedMph *= Math.exp(-DRIVE.offRoadScrub * dt);
    }
    c.s += c.dir * c.speedMph * DRIVE.mphToWorld * dt;
    c.contactCooldown = Math.max(0, (c.contactCooldown || 0) - dt);
    if (Number.isFinite(c.lateral)) { this._jump(c, dt); this._staticContacts(c, false); this._boundary(c); }
  }
}

export function _rival(dt, opponent = this.state.rival) {
  const s = this.state, r = opponent;
  if (!r) return;
  const bowlDrive = r.bowlRaceDrive && this.course.def.bowl &&
    this.featureFlags?.enabled('titan-bowl') === true ? r.bowlRaceDrive : null;
  // A Grand Prix racer drives by the field rules (src/race-field-driver.js).
  if (s.field) return stepFieldRacer(this, r, dt);
  const summitAggression=avalancheEnabled(this)
    ? (RACERS.find(row=>row.id===r.driverId)?.traits ?? RACERS.find(row=>row.id==='club').traits).aggression*
      (FIELD_TUNING[s.cpuDifficulty]?.aggression??1)*(this.course.def.fieldAggression??1) : 0;
  if (r.combatWrecking) {
    // A wreck made at speed skids to rest first, and recovers where it
    // stopped (CRASH-04).
    if (r.knock) {
      stepWreckSlide(this, r, dt);
      this._boundary(r);
      r.combatWreckSite = {s: r.s, lateral: r.lateral, headingError: r.headingError || 0};
    }
    r.combatWreckTimer = Math.max(0, r.combatWreckTimer - dt);
    r.impactTimer = r.combatWreckTimer;
    if (r.combatWreckTimer === 0) completeCombatRecovery(this, r);
    return;
  }
  if (r.crushed || r.drone) return;
  if (r.knock) {
    stepKnock(this, r, dt);
    observeSummitRoute(this,r,summitAggression);
    this._staticContacts(r, false); this._boundary(r);
    if (!r.finished) this._advanceLaps(r, dt);
    return;
  }
  r.prevS = r.s; r.prevLateral = r.lateral;
  r.prevAirHeight = r.airHeight || 0;
  if (r.finished) {
    r.braking = r.speedMph > 0;
    const nextSpeed = Math.max(0, r.speedMph - DRIVE.brakeAccel * dt), plan = this._npcYield(r, nextSpeed);
    r.speedMph = plan.yielding ? Math.max(plan.targetMph, r.speedMph - plan.braking * dt) : nextSpeed;
    r.s += r.speedMph * DRIVE.mphToWorld * dt;
    if (!this._ramFlight(r, dt)) this._jump(r, dt);
    this._staticContacts(r, false); this._boundary(r); this._crushProps(r);
    return;
  }
  r.pushVelocity ||= 0; r.headingError ||= 0;
  r.contactCooldown = Math.max(0, (r.contactCooldown || 0) - dt);
  r.ramRecoverySec = Math.max(0, (r.ramRecoverySec || 0) - dt);
  r.braking = false; r.yieldingToPlayer = false;
  const crewControlled = stepCpuCrew(this, r, dt,
    {enabled: this.featureFlags?.enabled('cpu-crews') === true});
  if (crewControlled || cpuCrewStopped(r)) {
    // The stop owns powered motion; contacts and recovery still own the car.
    if (!crewControlled) {r.speedMph = 0; r.braking = true; r.boosting = false;}
    r.lateral += r.pushVelocity * dt;
    r.s += carAlongPush(r) * dt /
      Math.max(.25, 1 - this.course.at(r.s).curvature * r.lateral);
    const pushDamping = Math.exp(-1.5 * dt);
    r.pushVelocity *= pushDamping;
    dampCarAlongPush(r, pushDamping);
    if (!this._ramFlight(r, dt)) this._jump(r, dt);
    this._staticContacts(r, false);
    if (r.combatWrecking) return;
    this._boundary(r); this._crushProps(r); this._advanceLaps(r, dt);
    if (r.completedLaps >= s.lapsTotal) {
      r.finished = true; r.finishTime = s.stageTimeSec;
      const index = s.opponents.indexOf(r);
      this.emit(index <= 0 ? {rivalFinished: true} : {opponentFinished: index});
    }
    return;
  }
  // CPU pace is independent of the player's manual/automatic gearbox.
  const skill = CPU_DIFFICULTY[s.cpuDifficulty], car = this.rivalSpec || CARS[s.car];
  // On Wasteland's long circuit, Easy needs enough road speed to stay in
  // combat range. Ordinary Easy stays below Medium; Story races have their
  // own seeded pace range, leaving every other course and event unchanged.
  const easyWasteland = s.mode === 'wasteland' && s.cpuDifficulty === 'easy';
  const storyPace = waterEasy(this) ? this.waterRoadPace ?? 1 : 1;
  const cruiseSkill = (easyWasteland ? .875 : skill.skill) * storyPace;
  const cornerSkill = (easyWasteland ? .895 : skill.cornerSkill) * storyPace;
  const summitChoice=observeSummitRoute(this,r,summitAggression);
  if (!bowlDrive && (s.cpuDifficulty !== 'easy' || summitChoice!==undefined) &&
      (this._npcRoutePlanner?.course !== this.course || this._npcRoutePlanner?.car !== car)) {
    this._npcRoutePlanner = new NpcRoutePlanner(this.course, { car, surfaceAt: (distance, lateral) => this._drivingSurface(distance, lateral, car) });
  }
  const route = bowlDrive || (s.cpuDifficulty === 'easy' && summitChoice === undefined) ? null : this._npcRoutePlanner.update(r, { difficulty: s.cpuDifficulty, lapsTotal: s.lapsTotal, player: s, traffic: s.traffic, opponents: s.opponents, ...(summitChoice!==undefined?{summitChoice}:{}) });
  r.routeId = route?.routeId || null; r.routeLap = route?.routeLap || null;
  const rivalSurface = this._drivingSurface(r.s, r.lateral, car);
  const mediumCatchup = s.mode === 'wasteland' && s.cpuDifficulty === 'medium' ?
    20 * clamp((s.s - r.s - 120) / 180, 0, 1) : 0;
  let roadsidePace = 0;
  if (!this.stageDef.arena && this.roadsideKnockAwayEnabled()) {
    if (s.cpuDifficulty === 'easy')
      roadsidePace = COMBAT_TUNING.roadside.easyRivalPaceBonusMph;
    else if (s.cpuDifficulty === 'medium')
      roadsidePace = COMBAT_TUNING.roadside.mediumRivalPaceBonusMph;
  }
  const targetPace = car.topSpeed * cruiseSkill + mediumCatchup + roadsidePace -
    (s.mode === 'wasteland' && s.cpuDifficulty === 'hard' ? 14 : 0);
  const rubber = clamp((s.s - r.s) * .012, -8, 8);
  let target = targetPace + rubber;
  if (mediumCatchup) target = Math.min(target, car.topSpeed);
  if (s.mode === 'wasteland' && s.cpuDifficulty === 'hard' && !s.onFoot) {
    // A Wasteland rival stays near enough to fight instead of driving away
    // after an impact. A parked player is an ambush, not a pace target:
    // slowing to match the stopped car would make every on-foot stop a free win.
    const attackLead = clamp((r.s - s.s - 90) / 90, 0, 1);
    target = Math.min(target, target * (1 - attackLead) + 140 * attackLead);
  }
  // Custom rivals spend their chosen nitro build on clear straights. The
  // legacy default rival keeps its original pace and does not gain boost.
  r.boosting=!(arsenalEnabled(this)&&carEffect(r,'disabled'))&&!!s.rivalSettings&&r.boost>.05&&r.speedMph>=BOOST.minSpeedMph&&rivalSurface.boostAllowed&&r.contactCooldown<=0&&[0,40,80,120].every(ahead=>Math.abs(this.course.at(r.s+ahead).curvature)<.0012);
  if(r.boosting){
    r.boost=Math.max(0,r.boost-BOOST.drainPerSec/((1+r.upgrades.nitro*.14)*car.boostCapacity)*dt);
    // `nitroScale` (rival settings, optional, story rivals only) keeps that share of the nitro's speed gain and push; absent, nothing changes.
    const nitroGain=BOOST.topSpeedMult+r.upgrades.nitro*.025+(car.nitroSpeedBonus||0),nitroScale=s.rivalSettings.nitroScale;
    target*=nitroScale==null?nitroGain:1+(nitroGain-1)*nitroScale;
  }else r.boost=Math.min(1,r.boost+BOOST.refillPerSec*dt);
  if (route) target = Math.min(target, route.targetSpeedMph);
  else {
    let curve = 0;
    for (let look = 0; look <= 140; look += 28) curve = Math.max(curve, Math.abs(this.course.at(r.s + look).curvature));
    if (curve > .0001) target = Math.min(target, Math.sqrt(DRIVE.maxLateralAccel * car.grip * rivalSurface.traction / curve) / DRIVE.mphToWorld * cornerSkill);
  }
  // occasional "mistake": brief slow patch keyed deterministically to distance
  if (Math.sin(r.s * 0.01) > 0.96) target *= 0.6;
  r.offRoad = !rivalSurface.mainRoad; r.preparedGravel = rivalSurface.preparedGravel;
  if (r.offRoad) target = Math.min(target * (rivalSurface.preparedGravel ? 1 : .7), rivalSurface.speedLimit);
  if (r.contactCooldown > 0) target *= .55;
  if (bowlDrive) target = bowlDrive.speedMph;
  let lane = bowlDrive?.lane ?? route?.targetLateral ?? -DRIVE.laneOffset + Math.sin(r.s * .007) * 1.05;
  // A committed shortcut has its own corridor. Its planner brakes for traffic
  // on that path; ordinary main-road lane changes would cut across the gap.
  const laneBlockers=s.opponents.length>1?[...s.traffic,...s.opponents.filter(opponent=>opponent!==r)]:s.traffic;
  const activeBlocker=actor=>actor.alive || s.opponents.length>1 && s.opponents.includes(actor);
  if (!route && !bowlDrive) for (const traffic of laneBlockers) {
    if (!activeBlocker(traffic)) continue;
    const ahead = this.relativeS(traffic.s, r.s) - r.s;
    if (ahead > -8 && ahead < 85 && Math.abs(traffic.lateral - lane) < 2.8) {
      const otherLane = traffic.lateral > 0 ? -DRIVE.laneOffset : DRIVE.laneOffset;
      const blocked = laneBlockers.some(other => other !== traffic && activeBlocker(other) && Math.abs(this.relativeS(other.s, r.s) - r.s) < 75 && Math.abs(other.lateral - otherLane) < 2.8);
      if (!blocked) lane = otherLane;
      else target = Math.min(target, traffic.dir < 0 ? 18 : Math.max(12, traffic.speedMph - 8));
    }
  }
  const ramGap = this.relativeS(s.s, r.s) - r.s;
  const ramAttack = wastelandRulesActive(s) &&
    s.mode === 'wasteland' && s.cpuDifficulty !== 'easy' &&
    !s.onFoot &&
    !s.combatWrecking && r.ramRecoverySec <= 0 &&
    ramGap > COMBAT_TUNING.cpu.ramMinimumGap &&
    ramGap < COMBAT_TUNING.cpu.ramApproachDistance &&
    Math.abs(s.lateral - r.lateral) < COMBAT_TUNING.cpu.ramLateralReach &&
    s.speedMph >= COMBAT_TUNING.cpu.ramMinimumSpeedMph &&
    Math.abs(this.course.at(r.s).curvature) < COMBAT_TUNING.cpu.ramMaximumCurvature &&
    this._surface(r.s, s.lateral).road;
  if (ramAttack) {
    lane = s.lateral;
    target = Math.max(target, Math.min(car.topSpeed,
      s.speedMph + COMBAT_TUNING.cpu.ramSpeedMarginMph));
  }
  const fighterIntent = opponentFighterIntent(this, r, target, lane);
  if (fighterIntent) {
    lane = fighterIntent.lane;
    target = fighterIntent.targetMph;
  }
  const boarded = s.boarding?.phase === 'roof' &&
    s.boarding.targetId === targetIdentity(this, r);
  if (boarded) {
    // Use the normal steering solver. Alternating lane goals makes the
    // boarded driver turn; the fixed roof timer still decides any throw.
    const side = Math.floor(s.boarding.roofSeconds / .75) % 2
      ? -s.boarding.escapeSide : s.boarding.escapeSide;
    const limit = Math.max(0, (rivalSurface.roadHalfWidth ||
      DRIVE.roadHalfWidth) - this._vehicleSpec(r).halfWidth);
    lane = clamp(side * DRIVE.laneOffset, -limit, limit);
  }
  const oil=arsenalEnabled(this) ? oilThreat(this,r,s.cpuDifficulty) : null;
  if(oil){
    const pool=this.course.nearest(oil.x,oil.z,r.s);
    const side=r.lateral>=pool.lateral ? 1 : -1;
    const halfWidth=this._vehicleSpec(r).halfWidth;
    const clearance=oil.radius+halfWidth+1;
    const limit=(rivalSurface.roadHalfWidth||DRIVE.roadHalfWidth)-halfWidth;
    lane=clamp(pool.lateral+side*clearance,-limit,limit);
  }
  // WILD-PLENTY: round an animal crossing the road, when there is room (null with the switch off).
  const dodge = crossingDodge(this, r, rivalSurface.roadHalfWidth || DRIVE.roadHalfWidth);
  if (dodge) lane = dodge.lane;
  const wreckLane = titanWreckDetourLane(this, r);
  if (wreckLane != null) { lane = wreckLane; target = Math.min(target, 28); }
  const grip=arsenalEnabled(this) ? carGrip(r) : 1;
  const deliberateAttack = ramAttack || fighterIntent?.attack || boarded;
  const laneHeading = clamp((lane - r.lateral) * (wreckLane == null ? .095 : .22), -.55, .55);
  const plannedHeading = deliberateAttack || oil || dodge || wreckLane != null ? laneHeading : route?.headingTarget ?? laneHeading;
  const yieldPlan = (deliberateAttack || bowlDrive)
    ? {yielding:false,targetMph:Math.max(0,target),braking:DRIVE.brakeAccel}
    : this._npcYield(r, Math.max(0, target), plannedHeading);
  target = yieldPlan.targetMph;
  if (route?.mustYield) { r.yieldingToPlayer = route.yieldingToPlayer; r.braking = r.speedMph > target; }
  if (bowlDrive) r.braking = r.speedMph > target + 1;
  if (yieldPlan.yielding) {
    r.yieldingToPlayer = true;
    r.braking = r.speedMph > target;
  }
  if (arsenalEnabled(this) && carEffect(r, 'nitro')) target *= carEffect(r, 'nitro').topSpeed;
  if (arsenalEnabled(this)) target = Math.min(target, car.topSpeed *
    (r.boosting ? BOOST.topSpeedMult + r.upgrades.nitro * .025 + (car.nitroSpeedBonus || 0) : 1) * carTopSpeed(r));
  const effectScale = arsenalEnabled(this) ? carTopSpeed(r) : 1;
  target = Math.max(0, target);
  if (r.braking) r.speedMph = Math.max(target, r.speedMph - yieldPlan.braking * dt);
  else {
    const acceleration = car.accel * DRIVE.accelScale * (skill.launch ?? 1) * .85 +
      (r.boosting ? BOOST.accelMphPerSec * (1 + r.upgrades.nitro * .15) *
        (car.nitroAcceleration || 1) * (s.rivalSettings.nitroScale ?? 1) : 0);
    r.speedMph += clamp(target - r.speedMph, -DRIVE.brakeAccel * car.braking * dt,
      Math.max(acceleration, cpuCrewPullAwayAcceleration(this, r)) * dt *
        (arsenalEnabled(this) ? carAcceleration(r) : 1));
  }
  if (effectScale < 1) r.speedMph = Math.min(r.speedMph, car.topSpeed * effectScale *
    (r.boosting ? BOOST.topSpeedMult + r.upgrades.nitro * .025 + (car.nitroSpeedBonus || 0) : 1));
  if (r.offRoad) r.speedMph *= Math.exp(-rivalSurface.scrub * dt * (rivalSurface.preparedGravel ? .25 : 1));
  if (r.ramRecoverySec > 0) {
    // Let the ram carry the car before the route planner tries to recenter it.
    r.headingError *= Math.exp(-.35 * dt);
  } else if (route && !ramAttack && wreckLane == null) {
    // Follow the physical tangent with the same tire-limited yaw authority
    // as the player. Subtract road-frame rotation to retain relative heading.
    const speed = r.speedMph * DRIVE.mphToWorld, frame = this.course.at(r.s);
    const authority = steeringYawAuthority(r.speedMph, car.grip * grip, rivalSurface.traction, car);
    const error = Math.atan2(Math.sin((oil ? plannedHeading : route.headingTarget) - r.headingError), Math.cos((oil ? plannedHeading : route.headingTarget) - r.headingError));
    const yaw = clamp(route.curvature * speed + error * 6, -authority, authority);
    if (arsenalEnabled(this)) setCarSteering(r, authority > 0 ? -yaw / authority : 0);
    const progress = Math.cos(r.headingError) * speed / Math.max(.25, 1 - frame.curvature * r.lateral);
    r.headingError += (yaw - frame.curvature * progress) * dt;
  } else {
    const desiredHeading = laneHeading;
    // Recovery is a steering manoeuvre with limited grip, never a lane snap.
    const rivalTurnRate = (rivalSurface.preparedGravel ? .95 * rivalSurface.traction : r.offRoad ? .48 : .95) * grip;
    if (arsenalEnabled(this)) setCarSteering(r, rivalTurnRate > 0
      ? -(desiredHeading - r.headingError) / (rivalTurnRate * dt) : 0);
    r.headingError += clamp(desiredHeading - r.headingError, -dt * rivalTurnRate, dt * rivalTurnRate);
  }
  if (arsenalEnabled(this) && carEffect(r,'slick')) {
    r.headingError += (r.yawVelocity || 0) * dt;
    r.yawVelocity *= Math.exp(-2*dt);
  }
  r.lateral += (Math.sin(r.headingError) * r.speedMph * DRIVE.mphToWorld + r.pushVelocity) * dt;
  r.s += (Math.cos(r.headingError) * r.speedMph * DRIVE.mphToWorld + carAlongPush(r)) * dt / Math.max(.25, 1 - this.course.at(r.s).curvature * r.lateral);
  observeSummitRoute(this,r,summitAggression);
  const pushDamping = Math.exp(-(r.offRoad ? .9 : 1.5) * dt);
  r.pushVelocity *= pushDamping;
  dampCarAlongPush(r, pushDamping);
  if (!this._ramFlight(r, dt)) this._jump(r, dt);
  this._staticContacts(r, false);
  if (r.combatWrecking) return;
  this._boundary(r);
  this._crushProps(r);
  this._advanceLaps(r, dt);
  if (r.completedLaps >= s.lapsTotal) {
    r.finished = true; r.finishTime = s.stageTimeSec;
    const index = s.opponents.indexOf(r);
    this.emit(index <= 0 ? { rivalFinished: true } : { opponentFinished: index });
  }
}

export function _ramFlight(actor, dt) {
  if (actor._ramVerticalSpeed == null) return false;
  actor.airHeight = Math.max(0, (actor.airHeight || 0) + actor._ramVerticalSpeed * dt - 9 * dt * dt);
  actor._ramVerticalSpeed -= 18 * dt;
  actor.airborne = actor.airHeight > 0;
  if (!actor.airborne && actor._ramVerticalSpeed < 0) {
    actor._ramVerticalSpeed = null; actor.airHeight = 0;
    actor._jumpY = null; actor._verticalSpeed = 0;
    setCarMortarHop(actor, false);
  }
  return true;
}
