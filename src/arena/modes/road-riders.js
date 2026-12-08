import {CARS, DRIVE} from '../../config.js';
import {launchRaider} from '../../raider-flight.js';
import {ARSENAL_WEAPONS, WEAPON_IDS} from '../../weapon-upgrades.js';
import {arenaActor, arenaParticipant, outOfPlay} from '../../combat-teams.js';
import {wrapHeading} from '../../offroad-physics.js';
import {worldPose} from '../arena-floor.js';
import {armorKitBonus} from '../../armor-kits.js';
import {completeCombatRecovery, maxArmorForMass} from '../../combat-armor.js';
import {createFighter} from '../../onfoot.js';
import {footItemRaised} from '../../onfoot-weapons.js';
import {freshDamageZones} from '../../sim-common.js';
import {COMBAT_TUNING} from '../../wasteland-tuning.js';
import {ROAD_GROUPS} from '../../world/open/content/checkpoints.js';
import {ROAD_REQUEST, nearestRoadPoint} from '../../world/open/encounter-rule.js';
import {nameOf} from '../../world/open/register.js';
import {SOUND_BANK} from '../../sound-bank.js';
import {point, predictedPoint} from '../../combat-actors.js';
import {thinkBrain} from '../arena-brains.js';
import {addHazard} from '../../arsenal/hazards.js';
import {carEffect, setCarEffect} from '../../arsenal/car-effects.js';
import {targetFor} from '../../arsenal/targeting.js';
import {scablandsActorHeightAt} from '../../world/scablands-ground.js';
import {stepMover, TRUCK_GRADE} from '../../world/scablands-movers.js';
import {MPH_TO_KMH} from '../../world/jobs/ember-rule.js';
import {RIDER_RULE as R} from '../../world/jobs/rider-rule.js';
import {NIGHT_1_ROAD_RISK} from '../../world/jobs/night-1-rule.js';
import {eastRiderAtStation, eastRiderBraked, eastRiderMayWarn, finishNight1RiderAttack, night1BridgeLaneGoal,
  night1RiderRamReady, noteNight1BrakeSuccess, warnNight1RiderAttack, NIGHT_1_RIDER_WARNING_SECONDS} from '../../world/jobs/night-1-combat.js';
import {AMBUSH_RUN_DOWN_METRES, AMBUSH_RUN_DOWN_MPS} from '../../world/jobs/steps/escort.js';
import {fightBoxed} from '../../world/open/content/mission-kinds.js';

const sides = ['front', 'back', 'left', 'right'];
const diff = duel => R.difficulty[duel.state.cpuDifficulty] ?? R.difficulty.medium;
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const validPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const RIDER_PREFIX = 'road-rider/';
const key = (stepIndex, id) => RIDER_PREFIX + stepIndex + '/' + id;
const fightCue = (duel, cue) => duel.state.arena?.worldJob?.night1 ? 'night.one.' + cue : cue;

// Each enemy is built by the native arena roster, with its normal car, armour, weapons and contact pipeline.
// Reserve future-step cars out of the physical field until the job reaches them.
export function riderOpponentSpecs(job, original, maxAllies) {
  const authored = job.riderAllies ?? [];
  if (!Array.isArray(authored) || original.length + authored.length > maxAllies) return null;
  const originalIds = original.map(car=>car.jobId).filter(Boolean);
  const taken = new Set(originalIds);
  if (taken.size !== originalIds.length || originalIds.some(id=>typeof id !== 'string' || id.startsWith(RIDER_PREFIX))) return null;
  for (const ally of authored) {
    if (typeof ally?.jobId !== 'string' || !ally.jobId || ally.jobId.startsWith(RIDER_PREFIX) || taken.has(ally.jobId) || !Object.hasOwn(CARS,ally.car) || !validPoint(ally.start)) return null;
    taken.add(ally.jobId);
  }
  const allies = [...original,...authored], specs = [...allies];
  const steps = job.steps;
  for (const [index, step] of steps.entries()) {
    if (step.kind !== 'rider-fight') continue;
    if (step.targetId && step.targetId !== 'player' && !allies.some((car,i) => car.jobId === step.targetId || `cpu-${i+1}` === step.targetId)) return null;
    if (!Array.isArray(step.riders) || !step.riders.length || step.riders.length > R.maximumField) return null;
    const ids = new Set();
    for (const rider of step.riders) {
      if (typeof rider?.id !== 'string' || !rider.id || ids.has(rider.id) || !Object.hasOwn(CARS,rider.car) ||
          !(rider.weapon === 'ash-sack' || WEAPON_IDS.includes(rider.weapon) || Object.hasOwn(ARSENAL_WEAPONS,rider.weapon)) ||
          !validPoint(rider.start) || !validPoint(rider.home)) return null;
      ids.add(rider.id);
      specs.push({jobId:key(index,rider.id), car:rider.car, brain:'rammer'});
    }
  }
  return specs;
}

function placeJobCar(duel, car, at, heading) {
  const near = duel.course.nearest(at.x,at.z);
  car.s = car.prevS = near.s;
  car.lateral = car.prevLateral = near.lateral;
  car.headingError = (at.heading ?? heading) - duel.course.at(near.s).heading;
  car.groundHeight = car.prevGroundHeight = scablandsActorHeightAt(at.x,at.z,at.y);
  car.speedMph = at.speedMph || 0;
}

export function reserveRoadRiders(duel, world) {
  const state = duel.state, arena = state.arena;
  const reserved = state.opponents.filter(car => car.jobId?.startsWith(RIDER_PREFIX));
  if (!reserved.length) return;
  for (const ally of world.definition.riderAllies ?? []) {
    const car=state.opponents.find(car=>car.jobId===ally.jobId);
    placeJobCar(duel,car,ally.start,0);
    arenaParticipant(duel,car).team='player';
  }
  world.riderReserve = reserved.map(car => ({car, participant:arenaParticipant(duel,car)}));
  state.opponents = state.opponents.filter(car => !reserved.includes(car));
  arena.participants = arena.participants.filter(p => !world.riderReserve.some(entry => entry.participant === p));
  state.opponentCount = state.opponents.length;
  startRoadFight(duel, world);
}

export function startRoadFight(duel, world, checkpoint = null) {
  // OPEN-CHECKPOINTS: a fight can start within the current step at the encounter's own car poses.
  if (checkpoint) return startCheckpointFight(duel, world, checkpoint);
  const index = world.job.stepIndex, step = world.job.steps[index];
  if (step?.kind !== 'rider-fight' || world.riderFight?.index === index) return;
  const state = duel.state;
  if (world.riderFight) {
    removeRoadCars(duel, world.riderFight.riders);
    world.actors = world.actors.filter(actor => !actor.riderCrew);
  }
  state.opponentCount = state.opponents.length;
  const completed = world.completedRiderFights?.[index];
  if (completed) {
    world.riderFight = {...completed, riders:[], ash:[], elapsed:completed.endedAt + R.aftermathSec};
    return;
  }
  const target = step.targetId && step.targetId !== 'player' ? state.opponents.find(car => car.jobId === step.targetId || car.arenaId === step.targetId) : state;
  const targetId = target === state ? 'player' : target?.arenaId ?? step.targetId;
  const fight = world.riderFight = {index, targetId, riders:[], ash:[], smothered:[], heldSec:0, elapsed:0, outcome:null};
  // A previous step may have removed the protected car. The next tick records a normal loss.
  if (!target) return;
  if (index === 0 && Number.isFinite(step.carStart?.speedMph)) state.speedMph=step.carStart.speedMph;
  if (target !== state) arenaParticipant(duel,target).team = 'player';
  let slot = 0;
  for (const definition of step.riders) {
    const entry = world.riderReserve.find(entry => entry.car.jobId === key(index,definition.id));
    const {car, participant} = entry, at = definition.start;
    const targetAt = worldPose(duel,target);
    placeJobCar(duel,car,at,Math.atan2(targetAt.x-at.x,targetAt.z-at.z));
    car.armor = car.maxArmor *= diff(duel).armor;
    car.weaponLoadout = [definition.weapon];
    if (definition.vehicleLook) car.vehicleLook = definition.vehicleLook;
    car.roadRider = {id:definition.id, weapon:definition.weapon, home:definition.home,
      fightToEnd:definition.fightToEnd === true, slot:definition.boxIn ? slot++ : null,
      targetId, phase:'fighting', ashWait:0, approach:definition.approach === true,
      circle:definition.circle ?? null, getawayMetres:step.getawayMetres ?? 0};
    Object.assign(participant,{name:definition.name || definition.id, team:'road-riders', targetId});
    state.opponents.push(car); state.arena.participants.push(participant); fight.riders.push(car.arenaId);
  }
  world.riderReserve = world.riderReserve.filter(entry => !fight.riders.includes(entry.car.arenaId));
  state.opponentCount = state.opponents.length;
}

function boxAssignment(slot) {
  switch (slot) {
    case 0: return [0,R.boxHalfLength];
    case 1: return [0,-R.boxHalfLength];
    case 2: return [-R.boxHalfWidth,0];
    case 3: return [R.boxHalfWidth,0];
    default: return [slot % 2 ? -R.boxFifthOffset : R.boxFifthOffset,R.boxHalfLength];
  }
}

function boxGoal(duel, car, target) {
  const me=worldPose(duel,car), at=worldPose(duel,target), rider=car.roadRider;
  const [side,ahead]=boxAssignment(rider.slot), sin=Math.sin(at.heading), cos=Math.cos(at.heading);
  const spot={x:at.x+cos*side+sin*ahead,z:at.z-sin*side+cos*ahead};
  const gap=dist(me,spot), targetSpeed=Math.max(0,target.speedMph || 0);
  const forward=(spot.x-me.x)*sin+(spot.z-me.z)*cos;
  if (gap > R.boxJoinMetres) {
    const lead=Math.min(R.boxInterceptSec,gap/(R.boxPaceMph*DRIVE.mphToWorld));
    return {x:spot.x+sin*targetSpeed*DRIVE.mphToWorld*lead,z:spot.z+cos*targetSpeed*DRIVE.mphToWorld*lead,
      speedMph:Math.min(R.boxPaceMph,targetSpeed+gap*R.boxChaseGain),boost:false};
  }
  // Follow a parallel line. A rider ahead eases off and lets the player reach the roadblock.
  // Steering at a point behind its own bumper makes an arena car turn round instead.
  const sideError=(spot.x-me.x)*cos-(spot.z-me.z)*sin;
  const look=R.boxLook;
  const frontBrake = rider.slot === 0 && gap < R.boxStopMetres && forward < 0;
  return {x:me.x+sin*look+cos*sideError,z:me.z+cos*look-sin*sideError,
    speedMph: frontBrake ? 0 : Math.max(0,Math.min(R.boxPaceMph,targetSpeed+forward*R.boxBrakeGain)),boost:false};
}

function reachableGoal(duel, car, goal) {
  const me=worldPose(duel,car), deltaX=goal.x-me.x, deltaZ=goal.z-me.z;
  const distance=Math.hypot(deltaX,deltaZ);
  if (distance < R.probeRadius) return goal;
  const direction=Math.atan2(deltaX,deltaZ), reach=Math.min(R.probeMetres,distance);
  const probe=angle=>{
    const to={x:me.x+Math.sin(angle)*reach,z:me.z+Math.cos(angle)*reach};
    return stepMover(me,to,{radius:R.probeRadius,grade:TRUCK_GRADE,grid:duel.state.arena.worldJob.solidGrid?.movers ?? duel.course.solidGrid,height:car.groundHeight});
  };
  if (!probe(direction).blocked) return goal;
  for (const angle of [direction+R.swerveRadians,direction-R.swerveRadians]) {
    const side=probe(angle);
    if (!side.blocked) return {x:side.x,z:side.z,speedMph:Math.min(goal.speedMph,R.swerveMph),boost:false};
  }
  return {...me,speedMph:0,boost:false};
}

function openingGoal(duel, car, target, me, participant) {
  const rider=car.roadRider, at=worldPose(duel,target), elapsed=duel.state.arena.worldJob.riderFight.elapsed;
  const gap=dist(me,at), bearing=wrapHeading(Math.atan2(at.x-me.x,at.z-me.z)-me.heading);
  if (elapsed < R.openingSafeSec && rider.chargeAt === undefined) {
    const outward=Math.atan2(me.x-at.x,me.z-at.z), offNose=wrapHeading(outward-at.heading);
    // If the driver charges down an approach lane, skirt their nose before committing to the ram.
    if (rider.openingPass === undefined && target.speedMph*Math.cos(offNose) > R.openingAvoidMph)
      rider.openingPass=outward+Math.sign(offNose || 1)*R.openingAvoidTurn;
    if (rider.openingPass !== undefined) {
      return {x:me.x+Math.sin(rider.openingPass)*R.openingAvoidLook,
        z:me.z+Math.cos(rider.openingPass)*R.openingAvoidLook,speedMph:diff(duel).approachMph,boost:false};
    }
  }
  if (rider.chargeAt === undefined && gap <= R.openingTellMetres && Math.abs(bearing) <= R.openingAlignRadians) {
    rider.chargeAt=elapsed+R.openingTellSec;
    car.arenaTellSec=R.openingTellSec;
    duel.emit({arenaTell:{id:participant.id,targetId:rider.targetId,
      cue:'arena.tell', seconds:R.openingTellSec,position:point(duel,car)}});
  }
  car.arenaTellSec=Math.max(0,(rider.chargeAt ?? elapsed)-elapsed);
  if (rider.chargeAt !== undefined && elapsed >= rider.chargeAt) {
    rider.approach=false;
    participant.chargeReady=true;
    return null;
  }
  const speed=Math.min(diff(duel).approachMph,Math.max(0,(gap-R.openingBrakeMetres)*R.openingBrakeGain));
  return {...at,speedMph:car.arenaTellSec > 0 ? Math.min(speed,R.openingTellMph) : speed,boost:false};
}

function eastRiderFirstPass(duel, rider, target, me) {
  if (!rider.approach) return null;
  const line = rider.eastMeetingLine;
  const travelX = Math.sin(line.heading), travelZ = Math.cos(line.heading);
  const player = worldPose(duel, target);
  const clearBehind = (player.x - me.x) * travelX + (player.z - me.z) * travelZ;
  if (clearBehind <= -NIGHT_1_ROAD_RISK.pursuit.passClearanceMetres) {
    rider.approach = false;
    return null;
  }
  // Keep the authored sideways offset until both bumpers are safely past.
  const lateral = (line.x - me.x) * travelZ - (line.z - me.z) * travelX;
  return {x: me.x + travelX * R.openingAvoidLook + travelZ * lateral,
    z: me.z + travelZ * R.openingAvoidLook - travelX * lateral, speedMph: diff(duel).approachMph, boost: false};
}

function eastRiderStationGoal(duel, car, target, me, goal, elapsed) {
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  const player = worldPose(duel, target);
  const forwardX = Math.sin(player.heading), forwardZ = Math.cos(player.heading);
  const behind = pursuit.stationMetres * .5;
  const side = car.roadRider.stationSide * pursuit.stationMetres * .8;
  const station = {x: player.x - forwardX * behind + forwardZ * side,
    z: player.z - forwardZ * behind - forwardX * side};
  const forwardGap = (station.x - me.x) * forwardX + (station.z - me.z) * forwardZ;
  const look = predictedPoint(duel, target, .6);
  const inStation = eastRiderAtStation(duel, car, target);
  const playerMph = Math.abs(target.speedMph);
  const early = elapsed < pursuit.closingSeconds;
  // On Hard, the open-road pace carries the rider past a moving station.
  // Keep tracking the station while respecting the normal chase pace after closing.
  const trackStation = early || duel.state.cpuDifficulty === 'hard';
  const aim = {...goal, x: station.x + (look.x - player.x), z: station.z + (look.z - player.z), boost: false};
  if (!trackStation) return aim;
  // When we face the wrong way, cover the distance before trying to pace beside the car.
  const sameDirection = Math.cos(me.heading - player.heading) > 0;
  const closingMph = pursuit.closingGainKmh / MPH_TO_KMH;
  const gain = inStation ? 0 : closingMph;
  const stationSpeed = Math.max(0, playerMph + Math.max(-closingMph,
    Math.min(gain, sameDirection ? forwardGap * R.boxChaseGain : gain)));
  const speedMph = early ? stationSpeed : Math.min(goal.speedMph, stationSpeed);
  return {...aim, speedMph};
}

function eastRiderFixedLine(me, point, heading, speedMph) {
  const tx = Math.sin(heading), tz = Math.cos(heading);
  const look = (me.x - point.x) * tx + (me.z - point.z) * tz + R.probeMetres;
  return {x: point.x + tx * look, z: point.z + tz * look, speedMph, boost: false, fixedLine: true};
}

function eastRiderPassingGoal(duel, car, target, me, goal) {
  const {passClearanceMetres} = NIGHT_1_ROAD_RISK.pursuit;
  const player = worldPose(duel, target);
  const tx = Math.sin(player.heading), tz = Math.cos(player.heading);
  const along = p => (p.x - player.x) * tx + (p.z - player.z) * tz;
  const across = p => (p.x - player.x) * tz - (p.z - player.z) * tx;
  const laneGap = across(me), lead = along(me);
  const side = Math.sign(laneGap) || car.roadRider.stationSide;
  const clearance = duel._vehicleSpec(car).halfLength + duel._vehicleSpec(target).halfLength + R.probeRadius;
  const facing = Math.cos(me.heading - player.heading);
  const closing = (target.speedMph - car.speedMph * facing) * DRIVE.mphToWorld;
  const reachesCar = Math.abs(lead) < clearance ||
    lead * closing > 0 && Math.abs(lead) - Math.abs(closing) * .6 < clearance;
  // Keep the forward line until there is room for the turn and the driver's travel during it.
  const turnSeconds = Math.PI / DRIVE.yawRate;
  const turnSpeed = Math.min(R.turnMph, Math.abs(car.speedMph));
  const turnRoom = clearance + (turnSpeed + Math.max(0, target.speedMph)) * DRIVE.mphToWorld * turnSeconds;
  const turningBack = lead > 0 && lead < turnRoom && facing >= 0 && along(goal) < lead;
  if (Math.abs(laneGap) > passClearanceMetres ||
      !turningBack && (!reachesCar || Math.abs(laneGap) > clearance && across(goal) * side > clearance)) return goal;
  // Hold the rider's side and direction until a turn back will clear the car.
  const direction = facing >= 0 ? 1 : -1;
  const ahead = lead + direction * R.probeMetres;
  return {...goal, x: player.x + tx * ahead + tz * side * passClearanceMetres,
    z: player.z + tz * ahead - tx * side * passClearanceMetres, fixedLine: true};
}

function eastRiderRamApproach(duel, car, target, me, attack, remaining) {
  const riderBody = duel._vehicleSpec(car), targetBody = duel._vehicleSpec(target);
  const clearance = Math.hypot(riderBody.halfLength, riderBody.halfWidth) +
    Math.hypot(targetBody.halfLength, targetBody.halfWidth) + R.probeRadius * 1.5;
  const player = worldPose(duel, target);
  const tx = Math.sin(attack.ramHeading), tz = Math.cos(attack.ramHeading);
  const dx = player.x - me.x, dz = player.z - me.z;
  const ahead = dx * tx + dz * tz, across = dx * tz - dz * tx;
  const carRoom = eastRiderBraked(target, attack) && ahead >= 0 && Math.abs(across) < clearance
    ? ahead - Math.sqrt(clearance ** 2 - across ** 2) : Infinity;
  const room = Math.min(dist(me, attack.aim) - clearance, carRoom);
  return Math.max(0, room / remaining / DRIVE.mphToWorld);
}

function eastRiderAttackGoal(duel, car, target, me, goal, elapsed) {
  const rider = car.roadRider, now = duel.state.stageTimeSec;
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  // Do not lock the next ram to the sideways motion from the previous hit.
  const playerShoved = Math.abs(target.pushVelocity || 0) > R.probeRadius;
  if (!rider.attack && !target.onFoot && !playerShoved && rider.weapon !== 'crossbow' && eastRiderMayWarn(duel, car, target)) {
    const aim = predictedPoint(duel, target, NIGHT_1_RIDER_WARNING_SECONDS);
    warnNight1RiderAttack(duel, car, 'ram', point(duel, car), rider.stationSide, aim);
  }
  const stationGoal = eastRiderStationGoal(duel, car, target, me, goal, elapsed);
  const attack = rider.attack;
  car.arenaTellSec = Math.max(0, (attack?.releaseAt ?? now) - now);
  if (rider.ramPass) {
    const {aim, ramHeading, speedMph, endAt} = rider.ramPass;
    const past = (me.x - aim.x) * Math.sin(ramHeading) + (me.z - aim.z) * Math.cos(ramHeading);
    if (now < endAt && past < pursuit.ramPastMetres)
      return eastRiderPassingGoal(duel, car, target, me, eastRiderFixedLine(me, aim, ramHeading, speedMph));
    delete rider.ramPass;
  }
  if (attack?.kind === 'ram') {
    const {aim, windup} = attack;
    const remaining = car.arenaTellSec;
    if (remaining > NIGHT_1_RIDER_WARNING_SECONDS / 2)
      return eastRiderFixedLine(me, windup, windup.heading, attack.speedMph);
    attack.ramHeading ??= Math.atan2(aim.x - me.x, aim.z - me.z);
    const chargeMph = Math.max(diff(duel).openingChargeMph, attack.speedMph + pursuit.closingGainKmh / MPH_TO_KMH);
    if (remaining > 0) {
      const approachMph = eastRiderRamApproach(duel, car, target, me, attack, remaining);
      return eastRiderFixedLine(me, aim, attack.ramHeading, Math.min(chargeMph, approachMph));
    }
    if (!attack.released) {
      attack.released = true;
      if (eastRiderBraked(target, attack)) {
        rider.ramPass = {aim, ramHeading: attack.ramHeading, speedMph: chargeMph, endAt: attack.endAt};
        finishNight1RiderAttack(duel, car);
        noteNight1BrakeSuccess(duel, 'ram');
        return eastRiderPassingGoal(duel, car, target, me, eastRiderFixedLine(me, aim, attack.ramHeading, chargeMph));
      }
    }
    if (night1RiderRamReady(duel, car, now))
      return eastRiderFixedLine(me, aim, attack.ramHeading, chargeMph);
    finishNight1RiderAttack(duel, car);
  } else if (car.arenaTellSec > 0) {
    const heading = attack.heading;
    return {...stationGoal, speedMph: elapsed < pursuit.closingSeconds ? Math.abs(target.speedMph) : goal.speedMph,
      x: me.x + Math.sin(heading) * R.openingAvoidLook, z: me.z + Math.cos(heading) * R.openingAvoidLook};
  }
  // Returning to station can cross the car's line even after the rider's rest.
  return eastRiderPassingGoal(duel, car, target, me, stationGoal);
}

export function roadRiderGoal(duel,car,dt) {
  const rider=car.roadRider, me=worldPose(duel,car);
  // OPEN-CHECKPOINTS: neutral cars have a road goal and never get an attack turn.
  if (rider.checkpoint && rider.phase === 'passing') return checkpointRouteGoal(duel, car, me);
  if (rider.phase === 'withdrawing') {
    if (dist(me,rider.home) <= R.homeRadius) {
      if (rider.checkpoint) return {...me, speedMph:0, boost:false};
      // NIGHT-2-TRY-FIXES item 3: a rider that gets away is seen leaving. A car at 'home' is no longer drawn, so on a fight
      // that names a getaway distance it keeps driving away from the player until it is that far off, and only then is gone.
      const state=duel.state, you=state.onFoot && state.fighter ? state.fighter : worldPose(duel,state);
      if (rider.getawayMetres && dist(me,you) < rider.getawayMetres) {
        const away=Math.atan2(me.x-you.x,me.z-you.z);
        rider.home={x:me.x+Math.sin(away)*R.getawayLegMetres,z:me.z+Math.cos(away)*R.getawayLegMetres};
        return reachableGoal(duel,car,{...rider.home,speedMph:R.retreatMph,boost:false});
      }
      rider.phase='home'; car.finished=true; car.contactExempt=true; car.speedMph=0;
    } else return reachableGoal(duel,car,{...rider.home,speedMph:R.retreatMph,boost:false});
  }
  if (rider.phase !== 'fighting') return {...me,speedMph:0,boost:false};
  // Open escort riders want the load. The native car still takes rams and shots from the player.
  const escort = rider.escort && duel.state.arena.worldJob.open?.parts.missions?.active;
  if (escort && escort.id === rider.escort) {
    // LONG-HAUL-ESCORT-STAKES: a shadowing Rat keeps his place behind a guarded cart, on whichever side of the convoy he
    // already rides so that he never cuts across it. While he keeps his distance he holds his fire (an armed one, after a
    // refusal), until the player hits him first.
    const {truck, speed} = escort.state, holdOff = rider.shadow && escort.state.holdOff !== false;
    const sin = Math.sin(truck.heading), cos = Math.cos(truck.heading);
    if (holdOff && arenaParticipant(duel, car)?.lastHitBy !== 'player')
      car.weaponsDisabledUntil = Math.max(car.weaponsDisabledUntil || 0, duel.state.stageTimeSec + .25);
    const across = (me.x - truck.x) * cos - (me.z - truck.z) * sin;
    if (holdOff && Math.abs(across) > 6) rider.shadowSign = Math.sign(across);
    const side = holdOff ? (rider.shadowSign ?? Math.sign(rider.escortSide)) * R.shadowSide : rider.escortSide;
    const back = holdOff ? R.shadowBack : 8;
    const goal = {x: truck.x - sin * back + cos * side, z: truck.z - cos * back - sin * side};
    const forward = (goal.x - me.x) * sin + (goal.z - me.z) * cos;
    const sideways = (goal.x - me.x) * cos - (goal.z - me.z) * sin;
    // A shadowing Rat who is ahead of his place waits facing the way the convoy goes, so that he falls in as it passes
    // instead of turning round twice in front of it.
    const chase = rider.shadow ? forward > 35 : dist(me, goal) > 35;
    const aim = chase ? goal : {x: me.x + sin * 30 + cos * sideways, z: me.z + cos * 30 - sin * sideways};
    return reachableGoal(duel, car, {...aim, speedMph: Math.max(0, Math.min(42, speed * 2.236936 + forward * .8)), boost: false});
  }
  if (rider.standingArmor !== undefined) {
    if (car.armor >= rider.standingArmor) return {...me, speedMph: 0, boost: false};
    delete rider.standingArmor;
  }
  // STORY-NIGHT-2-FLOW: a rider laying siege drives its circle round the camp until the others are beaten.
  if (rider.circle) {
    const c=rider.circle, angle=Math.atan2(me.z-c.z,me.x-c.x)+R.circleLeadRadians;
    return reachableGoal(duel,car,{x:c.x+Math.cos(angle)*c.radius,z:c.z+Math.sin(angle)*c.radius,speedMph:R.circleMph,boost:false});
  }
  const target=arenaActor(duel,rider.targetId);
  if (!target || outOfPlay(duel,target)) return {...me,speedMph:0,boost:false};
  if (rider.slot !== null) {
    const goal = reachableGoal(duel,car,boxGoal(duel,car,target));
    return rider.missionPace ? {...goal, speedMph: Math.min(goal.speedMph, rider.missionPace), boost: false} : goal;
  }
  const participant=arenaParticipant(duel,car);
  // The ordinary driver can pursue for us, but the East Road owns its own attack tell.
  if (rider.eastPursuit) {
    participant.chargeReady = true;
    const firstPass = eastRiderFirstPass(duel, rider, target, me);
    if (firstPass) return reachableGoal(duel, car, firstPass);
  }
  const opening=!rider.eastPursuit && rider.approach && openingGoal(duel,car,target,me,participant);
  const brain=opening || thinkBrain(duel,participant,car,dt);
  const tune=diff(duel);
  let speedMph=opening ? brain.speedMph : brain.speedMph*tune.pace, boost=brain.boost;
  if (!opening && rider.chargeAt !== undefined && duel.state.arena.worldJob.riderFight.elapsed < rider.chargeAt+R.openingChargeSec) {
    speedMph=Math.min(speedMph,tune.openingChargeMph);
    boost=false;
  }
  if (rider.pursuitMph) {
    const fight = duel.state.arena.worldJob.riderFight, pursuit = NIGHT_1_ROAD_RISK.pursuit;
    const matching = rider.eastPursuit && (duel.state.cpuDifficulty === 'easy'
      ? fight.elapsed < pursuit.matchSeconds : fight.cleanRun < pursuit.cleanSeconds);
    const pace = matching
      ? Math.max(rider.pursuitMph, Math.abs(target.speedMph)) : rider.pursuitMph;
    speedMph = rider.eastPursuit && !opening ? pace : Math.min(speedMph, pace);
    boost = false;
  }
  const chaseGoal = {...brain,speedMph,boost};
  const world = duel.state.arena.worldJob;
  const authored = rider.eastPursuit
    ? eastRiderAttackGoal(duel, car, target, me, chaseGoal, world.riderFight.elapsed) : chaseGoal;
  const lane = world.checkpointRoad?.id === 'night-1-breakout'
    ? night1BridgeLaneGoal(world.job.steps[world.riderFight.index], me, authored) : authored;
  if (lane !== authored) {lane.speedMph = Math.min(speedMph, R.swerveMph); lane.boost = false;}
  if (lane.fixedLine) return lane;
  const goal=reachableGoal(duel,car,lane);
  const turn=wrapHeading(Math.atan2(goal.x-me.x,goal.z-me.z)-me.heading);
  if (!car._arenaUTurn && Math.abs(turn) < R.turnRadians) return goal;
  // The arena pilot normally takes its U-turn speed from the floor limit.
  // Brake into the turn so an open-land rider can recover from an overshoot.
  const brakingMph=Math.abs(car.speedMph)-DRIVE.brakeAccel*dt;
  return {...goal,boost:false,speedCapMph:Math.max(R.turnMph,brakingMph)};
}

// Check actual cars in the player's own four directions. Merely assigning a rider to a slot confers no hold.
function boxPressure(duel, cars, dt, minimum = R.minimumBoxRiders) {
  const target=duel.state, at=worldPose(duel,target), sin=Math.sin(at.heading), cos=Math.cos(at.heading), occupied=new Set();
  if (target.onFoot || cars.filter(car=>car.roadRider.slot !== null && car.roadRider.phase==='fighting').length<minimum) return false;
  for (const car of cars) {
    if (car.roadRider.slot === null || car.roadRider.phase !== 'fighting') continue;
    const me=worldPose(duel,car), dx=me.x-at.x, dz=me.z-at.z;
    if (Math.hypot(dx,dz)>R.boxRange || Math.abs((car.groundHeight??0)-(target.groundHeight??0))>R.verticalReach) continue;
    const ahead=dx*sin+dz*cos, side=dx*cos-dz*sin;
    if (ahead>0 && ahead<R.bumperLength && Math.abs(side)<R.bumperHalfWidth) {
      const leadSpeed=Math.max(0,car.speedMph*Math.cos(me.heading-at.heading));
      if(target.speedMph>leadSpeed) target.speedMph=Math.max(leadSpeed,target.speedMph-R.boxBrakeMphSec*dt);
    }
    if (Math.abs(side)<Math.abs(ahead)*R.axisShare) occupied.add(ahead>0?'front':'back');
    if (Math.abs(ahead)<Math.abs(side)*R.axisShare) occupied.add(side>0?'right':'left');
  }
  return minimum === 2 ? (occupied.has('front') && occupied.has('back') ||
    occupied.has('left') && occupied.has('right')) : sides.every(side=>occupied.has(side));
}

// A door that opens onto the player's car puts its man on the ground beside it, never standing in it (STORY-NIGHT-2-FLOW,
// Kyle's picture of 19 November 2026): the point is moved out of the car's box, the short way.
function inCarBox(x, z, carAt) {
  const sin=Math.sin(carAt.heading), cos=Math.cos(carAt.heading), dx=x-carAt.x, dz=z-carAt.z;
  return Math.abs(dx*cos-dz*sin)<R.crewClearHalfWidth && Math.abs(dx*sin+dz*cos)<R.crewClearHalfLength;
}
function besideCar(x, z, carAt) {
  const sin=Math.sin(carAt.heading), cos=Math.cos(carAt.heading), dx=x-carAt.x, dz=z-carAt.z;
  const side=dx*cos-dz*sin, ahead=dx*sin+dz*cos;
  const outSide=R.crewClearHalfWidth-Math.abs(side), outAhead=R.crewClearHalfLength-Math.abs(ahead);
  if (outSide<=0 || outAhead<=0) return {x,z};
  const lateral=outSide<=outAhead, push=lateral ? (Math.sign(side)||1)*outSide : (Math.sign(ahead)||1)*outAhead;
  return lateral ? {x:x+cos*push,z:z-sin*push} : {x:x+sin*push,z:z+cos*push};
}

// ASH-RIDERS-CLIMB-OUT: a wrecked rider's crew climb out of their seats, each by his own door. The seats are those of the
// vehicle as it is drawn (src/world/jobs/rider-rule.js). Positions on a vehicle are in its own metres: across it (+ to
// the right-hand door) and ahead of its centre.
function crewSeats(duel, car) {
  return duel.featureFlags?.enabled('ash-vehicles') && R.crewSeats[car.vehicleLook] || R.crewSeats.car;
}
export const carPoint=(pose, across, ahead) => ({x:pose.x+Math.cos(pose.heading)*across+Math.sin(pose.heading)*ahead,
  z:pose.z-Math.sin(pose.heading)*across+Math.cos(pose.heading)*ahead});
export function carLocal(pose, at) {
  const dx=at.x-pose.x, dz=at.z-pose.z, sin=Math.sin(pose.heading), cos=Math.cos(pose.heading);
  return {across:dx*cos-dz*sin, ahead:dx*sin+dz*cos};
}

export function crewBail(duel, world, car, goal) {
  const at=worldPose(duel,car), target=worldPose(duel,duel.state), layout=crewSeats(duel,car);
  const away=Math.atan2(at.x-target.x,at.z-target.z);
  // A door with the player's car against it, or in the way of the man walking clear, is shut (STORY-NIGHT-2-FLOW): its man
  // crosses the cabin once his mate is out and leaves by the far door. A middle seat is left on the side away from the player.
  const shut=door => [layout.stand, layout.stand+R.crewWalkMetres].some(across => {
    const p=carPoint(at,door*across,layout.ahead); return inCarBox(p.x,p.z,target);
  });
  const men=layout.seats.map((seat,index) => {
    let door=Math.sign(seat) || (carLocal(at,target).across>0 ? -1 : 1), cross=false;
    if (shut(door) && !shut(-door)) { door=-door; cross=seat!==0; }
    return {index, seat, door, cross};
  });
  // The man at the wheel (the right-hand seat, or the middle one) goes first, his mate after him.
  const first=men.find(man => !man.cross && man.seat>=0) ?? men.find(man => !man.cross) ?? men[0];
  first.start=R.crewSitSec;
  let next=first.start+R.crewNextSec;
  for (const man of men) if (man!==first) {
    man.start=man.cross ? first.start+R.crewTurnSec+R.crewStandSec : next;
    next+=R.crewNextSec;
  }
  for (const man of men) {
    // At the Wash they run for the Walkers' camp; elsewhere they scatter away from the player.
    const out=carPoint(at,man.door*(layout.stand+R.crewWalkMetres),layout.ahead);
    const yaw=goal ? Math.atan2(goal.x-out.x,goal.z-out.z) : away+man.door*R.swerveRadians;
    const run=goal ? {x:goal.x,z:goal.z} : {x:out.x+Math.sin(yaw)*R.crewRunMetres,z:out.z+Math.cos(yaw)*R.crewRunMetres};
    // The man at the wheel keeps the grey coat he is drawn in there (src/world/ash-bodies.js); his mate wears charcoal.
    const crew={id:car.jobId+'/crew/'+man.index, riderCrew:true, steps:0, health:1, approachSpeed:0, approachTarget:null,
      ashShade:man===first ? 'grey' : 'charcoal',
      crewGoal:goal ? {x:goal.x,z:goal.z} : null, crewRun:run,
      leaving:{car:car.arenaId, layout, seat:man.seat, door:man.door, cross:man.cross, start:man.start, age:0, pose:at}};
    placeLeavingCrew(duel, crew);
    world.actors.push(crew);
  }
  duel.emit({arenaTell:{id:car.arenaId,cue:fightCue(duel, 'rider.crew-bail'),position:point(duel,car)}});
}

const ease=k => k*k*(3-2*k);
const share=(age, from, to) => to>from ? Math.max(0,Math.min(1,(age-from)/(to-from))) : age>=from ? 1 : 0;
// Where a man leaving his seat is at his age on the way out: across the vehicle, his hips above the ground, how far he
// has stood up (the drawn figure blends its seated pose into its standing one by this share), how far he has turned
// to his door, and whether he is out.
export function crewLeavingPose(leave) {
  const {layout, seat, door, cross, start, age}=leave;
  const from=cross ? -seat : seat, turnAt=start+(cross ? R.crewCrossSec : 0);
  const standAt=turnAt+R.crewTurnSec, outAt=standAt+R.crewStandSec;
  if (age<turnAt) return {across:seat+(from-seat)*ease(share(age,start,turnAt)), hips:layout.hips, stand:0, turn:0, out:false};
  if (age<standAt) {
    const k=ease(share(age,turnAt,standAt));
    return {across:from+(door*layout.sill-from)*k, hips:layout.hips, stand:0, turn:k, out:false};
  }
  const k=ease(share(age,standAt,outAt));
  return {across:door*(layout.sill+(layout.stand-layout.sill)*k), hips:layout.hips+(R.crewStandHips-layout.hips)*k,
    stand:k, turn:1, out:age>=outAt};
}

// Puts a man leaving his seat where his age says, on his vehicle as it stands now (or where it last stood). Once out,
// he walks clear of his door and then runs, first round the nearer end of his vehicle if the run would cross it.
function placeLeavingCrew(duel, crew) {
  const leave=crew.leaving, car=duel.state.opponents.find(other => other.arenaId===leave.car);
  if (car && !car.finished && !car.crushed) leave.pose=worldPose(duel,car);
  const pose=leave.pose, player=worldPose(duel,duel.state);
  leave.ground ??= car?.groundHeight ?? scablandsActorHeightAt(pose.x,pose.z);
  const at=crewLeavingPose(leave), seated=carPoint(pose,at.across,leave.layout.ahead);
  // Standing, he is never put inside the player's car.
  const {x,z}=at.stand>0 ? besideCar(seated.x,seated.z,player) : seated;
  Object.assign(crew,{x, z, y:scablandsActorHeightAt(x,z,leave.ground), yaw:pose.heading+leave.door*Math.PI/2*at.turn});
  leave.stand=at.stand; leave.hips=leave.ground+at.hips;
  if (!at.out) return;
  const clear=leave.door*(leave.layout.stand+R.crewWalkMetres), walk=carPoint(pose,clear,leave.layout.ahead);
  const route=[], end=carLocal(pose,crew.crewRun);
  if (Math.sign(end.across)!==leave.door) {
    const crossing=leave.layout.ahead+(end.ahead-leave.layout.ahead)*clear/(clear-end.across);
    if (Math.abs(crossing)<R.crewClearHalfLength)
      route.push(carPoint(pose,clear,(Math.sign(crossing) || 1)*(R.crewClearHalfLength+R.crewRoundMetres)));
  }
  route.push(crew.crewRun);
  Object.assign(crew,{leaving:null, approachTarget:besideCar(walk.x,walk.z,player), approachSpeed:R.crewWalkMps, crewRoute:route});
}

// Each step: a man leaving his seat follows his way out; a man walking off takes the next point of his route as he reaches
// the last, and runs from there. A man knocked down or drawn into the fight on foot is done with both.
function stepCrewLeaving(duel, world, dt) {
  for (const crew of world.actors) {
    if (!crew.riderCrew || !crew.leaving && !crew.crewRoute) continue;
    if (crew.knockedDown || crew.footFightKind) { crew.leaving=null; crew.crewRoute=null; continue; }
    if (crew.leaving) { crew.leaving.age+=dt; placeLeavingCrew(duel, crew); continue; }
    if (!crew.approachTarget || dist(crew,crew.approachTarget)>.05) continue;
    if (crew.crewRoute.length) Object.assign(crew,{approachTarget:crew.crewRoute.shift(), approachSpeed:R.crewMps});
    else crew.crewRoute=null;
  }
}

// STORY-NIGHT-2-FLOW: on a step with a crew goal, the crews run for it. A hit from the player's car (the ambush rule: its middle
// within 2.2 m while it moves at 4 m/s or more) knocks one flat for good; the first to reach the goal takes it. A man who has
// come no nearer the goal (by crewProgressMetres) in crewStuckSec has given up the run, even if he slides about in a corner.
export function stepRiderCrew(duel, world, step, dt) {
  stepCrewLeaving(duel, world, dt);
  const goal=step?.crewGoal;
  if (!goal && !duel.featureFlags?.enabled('raider-flight')) return;
  const state=duel.state, car=worldPose(duel,state);
  const moving=!state.onFoot && !state.combatWrecking && Math.abs(state.speedMph || 0)*DRIVE.mphToWorld >= AMBUSH_RUN_DOWN_MPS;
  for (const crew of world.actors) {
    if (!crew.riderCrew || crew.knockedDown || crew.atGoal || crew.gaveUp) continue;
    if (moving && dist(car,crew) <= AMBUSH_RUN_DOWN_METRES) {
      Object.assign(crew,{knockedDown:true,health:0,approachSpeed:0,approachTarget:null,leaving:null,crewRoute:null});
      launchRaider(duel, crew);
      duel.emit({arenaTell:{id:crew.id,targetId:'player',seconds:0,cue:'night.ash-man.down',position:{x:crew.x,y:crew.y,z:crew.z}}});
      continue;
    }
    if (!goal) continue;
    if (dist(crew,goal) <= goal.radius) {
      Object.assign(crew,{atGoal:true,approachSpeed:0,approachTarget:null});
      world.crewGoalTaken=true;
      continue;
    }
    // He has not given up while he is still climbing out or walking clear of his car (ASH-RIDERS-CLIMB-OUT).
    if (crew.leaving || crew.crewRoute?.length) { crew.bestGoalGap=undefined; crew.stuckSec=0; continue; }
    const gap=dist(crew,goal);
    if (!(crew.bestGoalGap-gap<R.crewProgressMetres)) { crew.bestGoalGap=gap; crew.stuckSec=0; }
    else crew.stuckSec=(crew.stuckSec ?? 0)+dt;
    if (crew.stuckSec>=R.crewStuckSec) Object.assign(crew,{gaveUp:true,approachSpeed:0,approachTarget:null});
  }
}
const crewLoose=(world, step) => !!step?.crewGoal && !world.crewGoalTaken &&
  world.actors.some(crew => crew.riderCrew && !crew.knockedDown && !crew.atGoal && !crew.gaveUp);

function stepAsh(duel,world,step,dt) {
  const fight=world.riderFight;
  if (!fight.ash.length) return;
  for (const sack of fight.ash) {
    sack.remaining-=dt;
    if (sack.remaining>0) continue;
    const at=sack.position, owner=arenaActor(duel,sack.ownerId);
    addHazard(duel,{kind:'smoke',shape:'circle',...at,radius:R.ashRadius,lifetime:R.ashLifetime,owner});
    const smothered=[];
    for (const car of [duel.state,...duel.state.opponents]) {
      if (dist(worldPose(duel,car),at)>R.ashRadius) continue;
      // OPEN-DOORS: a sack coats the outing car where it lands.
      if (car === duel.state && world.serviceSheds) world.ashHit = true;
      const id=car===duel.state?'player':car.arenaId;
      if(duel.state.combat.flameBurns?.[id]) {
        delete duel.state.combat.flameBurns[id]; setCarEffect(car,'burning',{duration:0}); smothered.push(id);
      }
    }
    for (const fire of step?.fires ?? []) {
      if (!fight.smothered.includes(fire.id) && dist(fire.position,at)<=R.ashRadius) {fight.smothered.push(fire.id);smothered.push(fire.id);}
    }
    duel.emit({riderAsh:{ownerId:sack.ownerId,position:at,smothered}});
  }
  fight.ash=fight.ash.filter(sack=>sack.remaining>0);
}

// The arena's scheduled CPU attack calls this only on its allotted turn. Ash is aimed at a point, so a moving car can dodge it.
export function throwRiderAsh(duel,car, warnedAttack = null) {
  const rider=car.roadRider, fight=duel.state.arena?.worldJob?.riderFight;
  if (car.impactTimer>0 || car.weaponsDisabledUntil>duel.state.stageTimeSec || carEffect(car,'disabled') ||
      rider?.weapon!=='ash-sack' || rider.phase!=='fighting' || rider.ashWait>0 || !fight || fight.outcome) return false;
  const target=warnedAttack ? arenaActor(duel,rider.targetId) : targetFor(duel,car,{range:R.ashRange}), at=worldPose(duel,car);
  if (!target) return false;
  const aim=predictedPoint(duel,target,R.ashFlightSec*diff(duel).lead);
  if (warnedAttack && (warnedAttack !== rider.attack || warnedAttack.releaseAt > duel.state.stageTimeSec)) return false;
  const bearing=Math.atan2(aim.x-at.x,aim.z-at.z)-at.heading;
  if (!warnedAttack && (dist(at,aim)>R.ashRange || Math.abs(wrapHeading(bearing))>diff(duel).aim)) return false;
  if (rider.eastPursuit && !warnedAttack) {
    const landing = predictedPoint(duel, target, NIGHT_1_RIDER_WARNING_SECONDS + R.ashFlightSec * diff(duel).lead);
    return warnNight1RiderAttack(duel, car, 'ash-sack', point(duel, car), wrapHeading(bearing) > 0 ? -1 : 1, landing);
  }
  const landing = warnedAttack?.aim ?? aim;
  const position={x:landing.x,y:scablandsActorHeightAt(landing.x,landing.z,target.groundHeight),z:landing.z};
  fight.ash.push({ownerId:car.arenaId,from:{x:at.x,y:car.groundHeight,z:at.z},position,remaining:R.ashFlightSec});
  rider.ashWait=R.ashCooldownSec;
  duel.emit({arenaTell:{id:rider.id,targetId:rider.targetId,seconds:R.ashFlightSec,cue:fightCue(duel, 'world.ash.throw'),position:point(duel,car)}});
  return true;
}

export function updateRoadFight(duel, world, dt) {
  const fight=world.riderFight;
  if (!fight) return;
  fight.elapsed+=dt;
  const step=fight.checkpointStep ?? world.job.steps[fight.index];
  stepAsh(duel,world,step,dt);
  const cars=fight.riders.map(id=>arenaActor(duel,id)).filter(Boolean);
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  if (world.checkpointRoad?.id === 'night-1-east-pursuit') {
    const player = duel.state;
    const clean = !player.onFoot && !player.impactTimer && !player.combatWrecking &&
      player.speedMph * 1.609344 >= pursuit.cleanAboveKmh;
    fight.cleanRun = clean ? (fight.cleanRun ?? 0) + dt : 0;
    const slow = !player.onFoot && !player.combatWrecking && Math.abs(player.speedMph) * MPH_TO_KMH < pursuit.slowBelowKmh;
    fight.slowSeconds = slow ? (fight.slowSeconds ?? 0) + dt : 0;
  }
  stepRiderCrew(duel,world,step,dt);
  for (const car of cars) {
    const rider=car.roadRider;
    rider.ashWait=Math.max(0,rider.ashWait-dt);
    if (rider.pursuitMph && rider.phase === 'fighting') {
      const target = arenaActor(duel, rider.targetId);
      const outsidePursuit = target && (!rider.eastPursuit || fight.cleanRun >= pursuit.cleanSeconds) && dist(worldPose(duel, car), worldPose(duel, target)) > pursuit.outrunMetres;
      rider.outpacedSeconds = outsidePursuit ? (rider.outpacedSeconds ?? 0) + dt : 0;
    }
    if (car.combatWrecking && rider.phase!=='wrecked') {
      rider.phase='wrecked'; crewBail(duel,world,car,step?.crewGoal);
      car.arenaTellSec=0;
    } else if (!fight.outcome && rider.phase==='fighting' && !rider.fightToEnd &&
        (car.armor<=car.maxArmor*R.retreatFraction || rider.outpacedSeconds >= pursuit.outrunSeconds)) {
      rider.phase='withdrawing';
      car.arenaTellSec=0;
      duel.emit({arenaTell:{id:rider.id,targetId:rider.targetId,seconds:0,cue:fightCue(duel, 'rider.breaks-off'),sourceId:car.arenaId,position:point(duel,car)}});
    }
    // A withdrawn rider cannot start or finish a charge. A shot already in flight still runs.
    if (rider.eastPursuit && rider.phase !== 'fighting' && rider.attack &&
        (rider.attack.kind === 'ram' || !rider.attack.released)) finishNight1RiderAttack(duel, car);
  }
  // The rider laying siege breaks off last, once every other rider is wrecked or gone.
  if (!fight.outcome && !crewLoose(world,step) && cars.every(car => car.roadRider.circle || car.roadRider.phase!=='fighting')) {
    for (const car of cars) {
      const rider=car.roadRider;
      if (!rider.circle || rider.phase!=='fighting') continue;
      rider.phase='withdrawing';
      car.arenaTellSec=0;
      duel.emit({arenaTell:{id:rider.id,targetId:rider.targetId,seconds:0,cue:fightCue(duel, 'rider.breaks-off'),sourceId:car.arenaId,position:point(duel,car)}});
    }
  }
  if (fight.outcome) return;
  const boxed = fight.targetId === 'player' && (step.missionRule ? fightBoxed(
    {...worldPose(duel,duel.state), y: duel.state.groundHeight, speedMph: duel.state.speedMph}, cars.map(car => ({...worldPose(duel,car), y: car.groundHeight,
      wrecked: car.combatWrecking})), worldPose(duel,duel.state).heading) : boxPressure(duel,cars,dt,step.box?.cars));
  if (boxed) {
    // Opposing tyres resist the drivetrain only while four actual bodies hold the car.
    const speed=duel.state.speedMph;
    duel.state.speedMph=Math.sign(speed)*Math.max(0,Math.abs(speed)-R.boxBrakeMphSec*dt);
  }
  fight.heldSec = boxed && Math.abs(duel.state.speedMph)<R.boxMph ? fight.heldSec+dt : 0;
  const target=arenaActor(duel,fight.targetId);
  const outcome=duel.state.combatWrecking || !target || target.combatWrecking || target.finished || target.crushed
    ? 'lost' : fight.heldSec >= (step.missionRule?.boxedInSeconds ?? step.box?.seconds ?? R.boxSeconds) ? 'surrounded' :
    step.missionRule?.winWrecks && cars.filter(car => car.combatWrecking).length >= step.missionRule.winWrecks ? 'won' :
    cars.every(car=>car.roadRider.phase!=='fighting') && !crewLoose(world,step) ? 'won' : null;
  if (!outcome) return;
  fight.outcome=outcome; fight.endedAt=fight.elapsed;
  if (!fight.checkpointStep) (world.completedRiderFights ??= {})[fight.index]=fight;
  for (const car of cars) if (car.roadRider.phase==='fighting') {
    car.roadRider.phase='holding';
    car.arenaTellSec=0;
  }
  duel.emit({riderFight:{id:step.id,outcome,smothered:[...fight.smothered]}});
  const cue=outcome==='won' ? 'rider.won' : outcome==='surrounded' ? 'rider.surrounded' : null;
  if (cue) duel.emit({arenaTell:{id:step.id,cue:fightCue(duel, cue),position:point(duel,duel.state)}});
  if (fight.checkpointStep) return {type:'riderFight', id:step.id, outcome,
    wrecks:cars.filter(car => car.combatWrecking && arenaParticipant(duel,car)?.lastHitBy === 'player').length};
}

// OPEN-CHECKPOINTS: the adapter between the open land's requests and the existing arena cars.
const TRACK_PREFIX = 'open-checkpoint-track/';
const RIVAL_DRAW_RANGE = 650;
const REMOVAL_MARGIN = 40;

function addCheckpointCars(duel, world, vehicles, group, phase, checkpoint = false) {
  const state = duel.state, encounter = world.checkpointRoad, tune = ROAD_GROUPS[group];
  // The arena has already scaled the player's native armor, including their fitted kit.
  const playerBase = maxArmorForMass(CARS[state.car].mass) +
    armorKitBonus(state.combatArmorKit, {carbonPlates:state.combatCarbonPlates === true});
  const maxArmor = maxArmorForMass(CARS[tune.car].mass) * (state.maxArmor / playerBase);
  return vehicles.map(({start, home, route}, index) => {
    const id = encounter.id + '/car-' + (encounter.cars.length + index + 1);
    const lead = checkpoint && encounter.cars.length + index === 0 && tune.leadLook && duel.featureFlags?.enabled('ash-vehicles');
    const car = {arenaId:id, jobId:id, car:lead ? tune.leadPhysicsCar : tune.car,
      ...(lead && {vehicleLook:tune.leadLook}), maxArmor, armor:maxArmor, damageZones:freshDamageZones(),
      boost:1, damageCooldown:0, contactCooldown:0, yawVelocity:0, pushVelocity:0, airHeight:0, prevAirHeight:0,
      paint:{color:tune.color, accent:tune.accent}, weaponLoadout:[],
      roadRider:{id, checkpoint:true, phase, home, route, routeIndex:0, pace:tune.pace,
        scout:encounter.scout, ashWait:0, slot:null}};
    placeJobCar(duel, car, start, start.heading);
    state.opponents.push(car);
    state.arena.participants.push({id, name:nameOf(group), team:encounter.id, kind:'cpu', brain:'rammer',
      wrecks:0, wrecked:0, damageDealt:0, lastHitBy:null, lastHitAt:-Infinity, protectedSec:0, targetId:null,
      targetHeldSec:0, reactionSec:0, goal:null, wreckCounted:false});
    if (phase === 'stopped') {
      const {x, z, heading} = start;
      const at = {x:x - Math.cos(heading) * 2.8, z:z + Math.sin(heading) * 2.8};
      encounter.driver = id + '/driver';
      world.actors.push({...at, y:scablandsActorHeightAt(at.x, at.z), id:encounter.driver, riderCrew:true,
        steps:0, yaw:heading, health:1});
    }
    return id;
  });
}

// NIGHT-1-BRIDGE-CHOICE: borrow the native road roster without requiring the
// separate road-riders switch. Night 1 itself requires story-choices.
export function startNight1BridgeFight(duel, world, step) {
  if (!world.night1 || !step?.escape || world.riderFight?.index === world.job.stepIndex) return;
  endNight1RoadFight(duel, world);
  const car = worldPose(duel, duel.state), plan = step.bridgeAsh;
  const vehicles = [-65, -35, 40, 75].map((ahead, i) => {
    const side = i % 2 ? -4 : 4;
    const x = car.x + plan.tx * ahead + plan.tz * side;
    const z = car.z + plan.tz * ahead - plan.tx * side;
    return {start: {x, z, y: scablandsActorHeightAt(x, z, duel.state.groundHeight),
      heading: Math.atan2(car.x - x, car.z - z)},
    home: {x: step.bridgeCentre.x + plan.tx * 450, z: step.bridgeCentre.z + plan.tz * 450}};
  });
  startNight1Riders(duel, world, 'night-1-breakout', vehicles);
}

export function startNight1Pursuit(duel, world, id, vehicles) {
  if (world.checkpointRoad || !vehicles?.length) return;
  // On the open road a clean drive can pull away. The bridge breakout has
  // its own four-car fight and keeps the unrestricted rammer pace.
  const {mph, shotRange, easyEastShotRange} = NIGHT_1_ROAD_RISK.pursuit;
  const level = duel.state.cpuDifficulty;
  startNight1Riders(duel, world, id, vehicles, {pursuitMph: mph[level] ?? mph.medium,
    shotRange: id === 'night-1-east-pursuit' && level === 'easy' ? easyEastShotRange : shotRange[level] ?? shotRange.medium,
    eastPursuit: id === 'night-1-east-pursuit'});
  duel.emit({arenaTell: {id, cue: 'arena.tell', position: point(duel, duel.state)}});
}

function startNight1Riders(duel, world, id, vehicles, pursuit = {}) {
  world.checkpointRoad = {id, cars: []};
  const ids = addCheckpointCars(duel, world, vehicles, 'ash-men', 'fighting');
  world.checkpointRoad.cars = ids;
  world.riderFight = {index: world.job.stepIndex, targetId: 'player', riders: ids,
    ash: [], smothered: [], heldSec: 0, elapsed: 0, outcome: null};
  // The Easy breakout leaves time to steer around both solid banks after the fight.
  const armorScale = id === 'night-1-breakout' && duel.state.cpuDifficulty === 'easy' ? .30 : .65;
  for (const [index, riderId] of ids.entries()) {
    const riderCar = arenaActor(duel, riderId);
    riderCar.maxArmor *= diff(duel).armor * armorScale;
    riderCar.armor = riderCar.maxArmor;
    const weapon = index % 2 ? 'ash-sack' : 'crossbow';
    riderCar.weaponLoadout = [weapon];
    riderCar.openMissionRamDamageScale = {easy: .04, medium: .12, hard: .25}[duel.state.cpuDifficulty] ?? .12;
    Object.assign(riderCar.roadRider, {targetId: 'player', weapon, approach: true, ...pursuit});
    if (pursuit.eastPursuit) {
      riderCar.roadRider.stationSide = index % 2 ? 1 : -1;
      riderCar.roadRider.eastMeetingLine = vehicles[index].start;
    }
    arenaParticipant(duel, riderCar).targetId = 'player';
  }
  duel.state.opponentCount = duel.state.opponents.length;
}

export function endNight1RoadFight(duel, world) {
  if (!world.checkpointRoad?.id.startsWith('night-1-')) return;
  clearCheckpointRoad(duel, world);
  delete world.riderFight;
}

function startCheckpointFight(duel, world, request) {
  const active = world.checkpointRoad;
  const added = addCheckpointCars(duel, world, request.vehicles, request.group, 'fighting', !!request.checkpoint);
  const ids = added.length ? added : active.cars;
  active.cars.push(...added);
  const target = worldPose(duel, duel.state), tune = ROAD_GROUPS[request.group];
  world.riderFight = {index:world.job.stepIndex, checkpointStep:{id:request.id, box:request.box, missionRule: request.missionRule}, targetId:'player',
    riders:[...ids], ash:[], smothered:[], heldSec:0, elapsed:0, outcome:null};
  for (const id of ids) {
    const car = arenaActor(duel,id), rider = car.roadRider, at = worldPose(duel,car);
    car.maxArmor *= diff(duel).armor;
    car.armor = Math.min(car.armor, car.maxArmor);
    car.weaponLoadout = [tune.weapon];
    Object.assign(rider, {phase:'fighting', approach:true, targetId:'player', weapon:tune.weapon});
    rider.fightToEnd = request.fightToEnd === true;
    if (request.escort) {
      Object.assign(rider, {escort: request.escort, escortSide: ids.indexOf(id) % 2 ? -3.5 : 3.5, approach: false,
        shadow: request.shadow === true});
      if (request.unarmed) { rider.weapon = null; car.weaponLoadout = []; car.weaponsDisabledUntil = Infinity; }
      car.weaponLoadout = [];
    }
    if (request.firstCarStanding && id === ids[0]) {
      car.armor = 1;
      rider.standingArmor = car.armor;
    }
    if (request.missionRule) {
      const rule = request.missionRule;
      rider.mass = rule.mass;
      if (rule.ramDamageScale !== undefined) car.openMissionRamDamageScale = rule.ramDamageScale;
      rider.fightToEnd = true;
      rider.slot = 2 + ids.indexOf(id) % 2;
      rider.missionPace = Math.min(tune.pace, (CARS[duel.state.car].offRoadSpeed ?? 52) * .75);
      if (rule.shoot === false) { rider.weapon = null; car.weaponLoadout = []; car.weaponsDisabledUntil = Infinity; }
    }
    if (!rider.home) {
      // A provoked passer retreats in the direction it was already driving.
      const distance = Math.max(1300, dist(at,target) + 900);
      rider.home = {x:at.x + Math.sin(at.heading) * distance, z:at.z + Math.cos(at.heading) * distance};
    }
    arenaParticipant(duel,car).targetId = 'player';
  }
  duel.state.opponentCount = duel.state.opponents.length;
}

function checkpointRouteGoal(duel, car, at) {
  const rider = car.roadRider, route = rider.route;
  let next = route[rider.routeIndex];
  while (next && dist(at, next) < 14) next = route[++rider.routeIndex];
  if (!next) return {...at, speedMph:0, boost:false};
  const nearPlayer = rider.scout && dist(at, worldPose(duel,duel.state)) < 60;
  return reachableGoal(duel, car, {...next, speedMph:nearPlayer ? 14 : rider.pace, boost:false});
}

function leaveCheckpointRoad(duel, world) {
  const encounter = world.checkpointRoad, fight = world.riderFight;
  if (fight?.checkpointStep && !fight.outcome) fight.outcome = 'left';
  for (const id of encounter.cars) {
    const car = arenaActor(duel,id);
    if (car.combatWrecking) continue;
    const rider = car.roadRider;
    if (rider.phase === 'passing') continue;
    rider.phase = rider.route && rider.phase === 'stopped' ? 'passing' : 'withdrawing';
    car.arenaTellSec = 0;
    arenaParticipant(duel,car).targetId = null;
  }
  if (encounter.driver) {
    const driver = world.actors.find(actor => actor.id === encounter.driver);
    const car = arenaActor(duel,encounter.cars[0]), home = car?.roadRider.route?.at(-1) ?? car?.roadRider.home;
    if (driver && home) Object.assign(driver, {approachTarget:home, approachSpeed:R.crewMps});
  }
}

function removeRoadCars(duel, ids) {
  const state = duel.state, removed = new Set(ids), former = state.opponents;
  state.opponents = former.filter(car => !removed.has(car.arenaId));
  // Native contact latches use field indices. An arriving car cannot inherit a departed car's ram.
  for (const key of duel._combatRamIncidents ?? []) {
    if (key.split(':').some(slot => slot >= 0 && former[slot] !== state.opponents[slot])) duel._combatRamIncidents.delete(key);
  }
  state.opponentCount = state.opponents.length;
  state.arena.participants = state.arena.participants.filter(participant => !removed.has(participant.id));
}

function clearCheckpointRoad(duel, world) {
  const state = duel.state, encounter = world.checkpointRoad;
  removeRoadCars(duel, encounter.cars);
  world.actors = world.actors.filter(actor => !encounter.cars.some(id => actor.id?.startsWith(id + '/')));
  state.arena.markers = (state.arena.markers ?? []).filter(marker => !marker.id?.startsWith(TRACK_PREFIX));
  if (world.riderFight?.checkpointStep) delete world.riderFight;
  delete world.checkpointRoad;
}

function placeCheckpointFighter(duel, at) {
  const state = duel.state, fighter = state.fighter;
  const {s, lateral} = duel.course.nearest(at.x, at.z, fighter.s);
  const y = scablandsActorHeightAt(at.x, at.z);
  Object.assign(fighter, {x:at.x, y, z:at.z, groundY:y, s, lateral, airHeight:0, verticalSpeed:0, speed:0});
}

function walkFromWreck(duel, world) {
  const state = duel.state;
  world.checkpointRecovery = true;
  state.combatWreckTimer = state.impactTimer = 1;
  if (state.onFoot) return;
  let fighter;
  try {
    fighter = createFighter(duel.course, state);
  } catch {
    // Try a dry roadside shoulder if the wreck lies in water or against a solid.
    const at = worldPose(duel,state);
    const road = nearestRoadPoint(at).position;
    const candidates = [at, road].flatMap(point => [8, -8, 18, -18, 32, -32].flatMap(offset =>
      [{x:point.x + offset, z:point.z}, {x:point.x, z:point.z + offset}]));
    for (const point of candidates) {
      const near = duel.course.nearest(point.x, point.z, state.s);
      try { fighter = createFighter(duel.course, state, near); break; } catch { /* Try the next shoulder. */ }
    }
    if (!fighter) {
      // The route can still continue if no local ground supports a fighter.
      const near = duel.course.nearest(road.x, road.z, state.s);
      completeCombatRecovery(duel,state,{alreadyReset:true});
      placeJobCar(duel,state,road,duel.course.at(near.s).heading);
      delete world.checkpointRecovery;
      return;
    }
  }
  Object.assign(fighter, {crewId:state.crewId});
  Object.assign(state, {onFoot:true, fighter, fighterInput:{}, boarding:null, footPresentation:null});
  state.footTransition.needsRelease = true;
  state.footTransition.heldSeconds = 0;
}

export function checkpointRoadView(duel, world) {
  const state = duel.state, road = world.checkpointRoad;
  if (world.checkpointRecovery) state.combatWreckTimer = state.impactTimer = 1;
  // The mending wrench works like every held item: once it is raised, and on a press made after that (BELT-ACTS-WHEN-RAISED).
  const weapons = state.footWeapons;
  const wrench = weapons?.selected === 'wrench' && state.fighterInput?.fire === true && !state.fighter?.knockedDown &&
    footItemRaised(weapons, state.stageTimeSec) && !weapons.belt?.waitForRelease;
  const player = state.onFoot ? state.fighter : worldPose(duel,state);
  const driver = road?.driver && world.actors.find(actor => actor.id === road.driver);
  if (driver && !driver.approachTarget) driver.yaw = Math.atan2(player.x - driver.x, player.z - driver.z);
  const cars = road?.cars.map(id => {
    const car = arenaActor(duel,id), at = worldPose(duel,car), rider = car.roadRider;
    const inDrawRange = Math.abs(duel.relativeS(car.s) - state.s) < RIVAL_DRAW_RANGE + REMOVAL_MARGIN;
    rider.flagVisible = dist(at,player) <= 60 && !car.combatWrecking;
    return {...at, id, y: car.groundHeight, wrecked: car.combatWrecking === true, fighting: rider.phase === 'fighting',
      speed: Math.abs(car.speedMph) * DRIVE.mphToWorld, hitByPlayer:arenaParticipant(duel,car)?.lastHitBy === 'player',
      routeDone:rider.route && rider.routeIndex === rider.route.length,
      visible:dist(at,player) < RIVAL_DRAW_RANGE || inDrawRange && dist(at,player) < 2600};
  });
  return {checkpointsEnabled:true, wrench, carSpeedMph: state.speedMph, recoveryPaid: world.missionRecoveryPaid === true,
    checkpointHeading:worldPose(duel,state).heading,
    road:road && {id:road.id, cars, external:road.external,
      ...(world.riderFight?.checkpointStep?.box ? {outcome:world.riderFight.outcome} : {})}};
}

export function applyCheckpointRoadRequest(duel, world, request) {
  const state = duel.state, {action, id} = request;
  let active = world.checkpointRoad;
  // The shared riders request carries the id, group and vehicles with their own start and home.
  if (request.type === 'riders') {
    if (active && request.replaceSurround && world.riderFight?.checkpointStep?.box &&
        world.riderFight.outcome === 'surrounded') {
      clearCheckpointRoad(duel, world);
      active = null;
    }
    if (active && active.id !== id || world.riderFight || !Array.isArray(request.vehicles) ||
        !Object.hasOwn(ROAD_GROUPS, request.group) || !active && !request.vehicles.length) return true;
    if (!active) {
      const external = request.checkpoint ? null :
        {id, group:request.group, phase:'fight', at:request.vehicles[0].start, external:true};
      world.checkpointRoad = {id, cars:[], external};
    }
    startRoadFight(duel,world,request);
    return true;
  }
  if (request.type !== ROAD_REQUEST) return false;
  if (action === 'cue') {
    // A cue that OPEN-SOUND has not registered yet is not played: the sound system refuses an unknown cue by throwing.
    if (!Object.hasOwn(SOUND_BANK, request.cue)) return true;
    const at = request.position;
    duel.emit({arenaTell:{id:request.cue, cue:request.cue, position:{...at, y:scablandsActorHeightAt(at.x,at.z)}}});
  } else if (action === 'mission-loss') {
    world.missionRecoveryPaid = true;
    state.combatWrecking = true;
    state.armor = 0;
    placeJobCar(duel,state,nearestRoadPoint(worldPose(duel,state)).position,0);
  } else if (action === 'walk') walkFromWreck(duel,world);
  else if (action === 'lift') placeCheckpointFighter(duel,request.at);
  else if (action === 'recover-car') {
    completeCombatRecovery(duel,state,{alreadyReset:true});
    placeJobCar(duel,state,request.at,0);
    if (state.onFoot && !world.checkpointRecovery) placeCheckpointFighter(duel,request.at);
    delete world.checkpointRecovery;
    delete world.missionRecoveryPaid;
  } else if (action === 'start' && !active) {
    const encounter = world.checkpointRoad = {id, cars:[], scout:request.scout};
    const phase = request.phase === 'trouble' ? 'stopped' : 'passing';
    encounter.cars.push(...addCheckpointCars(duel,world,request.vehicles,request.displayGroup,phase,true));
    state.opponentCount = state.opponents.length;
    if (request.tracks.length) {
      const tracks = request.tracks.map((at,index) => ({...at, kind:'tyre', id:TRACK_PREFIX + index,
        y:scablandsActorHeightAt(at.x,at.z)}));
      state.arena.markers = [...(state.arena.markers ?? []), ...tracks];
    }
  } else if (active?.id === id) {
    if (action === 'leave') leaveCheckpointRoad(duel,world);
    else if (action === 'clear') clearCheckpointRoad(duel,world);
  }
  return true;
}
