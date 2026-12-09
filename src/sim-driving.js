// RFX-02: extracted from Duel without changing fixed-step race rules.
import { DRIVE, BOOST, launchScale, boostLaunch, steeringYawAuthority, TYRE_SLIP, tyreSlipSteering, stepTyreSlip, tyreSlipGrip, tyreSlipScrub, tyreSlipAngle } from './config.js';
import { stepDrift, breakDrift } from './drift-scoring.js';
import {homeFlatbedYawAuthority} from './config.js';
import { ENGINE_CURVE, enginePull, engineFitFor, autoShiftGear } from './engine-curve.js';
import { offroadCapability, QUARRY_ROAD_CAR, wrapHeading, limitClimb, slopeSpeedDelta, terrainAttitude } from './offroad-physics.js';
import { sampleMountainSupport } from './mountain-support.js';
import { clamp } from './sim-common.js';
import { onHiddenRoad } from './hidden-road.js';
import { arenaFloorSpeed } from './arena/venues.js';
import { scablandsDriveAt } from './world/scablands-regions.js';
import { farSideWorldDriveAt } from './world/far-side/far-side-region.js';
import { scablandsDeckRoofAt } from './world/scablands-ground.js';
import { stepKnock } from './vehicle-knock.js';
import {arsenalEnabled,hazardsActive} from './combat-weapons.js';
import { gripFor, normalizeTyre } from './race-surfaces.js';
import { LAB_TUNE, tunedGrip } from './lab/lab-tune.js'; // LAB-TUNE
import {carEffect,carGrip,carTopSpeed,carAcceleration,carAlongPush,dampCarAlongPush,carMortarHop,setCarMortarHop} from './arsenal/car-effects.js';
import {FIELD, nitroLocked} from './race-field.js';
import {avalancheDriftAt} from './summit-avalanche.js';
import {stepPitService,limitPitSpeed} from './pit-lane.js';
import {bowlGroundTricksAllowed, carriedSteer, landBowlTricks, stepBowlTricks, tricksEnabled} from './bowl/bowl-tricks.js';

const AUTO_UP_REVS = .96;
const AUTO_SHIFT_PAUSE = .5;

// Only track the audible gear while it differs from the transmission.
const audibleGears = new WeakMap();
// The gear the player hears and reads on the screen; the rev counter already follows it.
export const heardGear = s => audibleGears.get(s)?.driveGear === s.gear ? audibleGears.get(s).gear : s.gear;

function baseAutoGear(car, gear, revs, engineCurve) {
  if (engineCurve) return autoShiftGear({ gears: car.gears, gear, revs });
  if (revs > AUTO_UP_REVS && gear < car.gears.length - 1) return gear + 1;
  if (revs < 0.55 && gear > 0) return gear - 1;
  return gear;
}

export function _surface(distance, lateral) {
  const halfWidth = this.course.roadHalfWidthAt?.(distance) ?? DRIVE.roadHalfWidth;
  const surface = this.course.surfaceAt?.(distance, lateral) || { road: Math.abs(lateral) <= halfWidth, shortcutId: null, roadHalfWidth: halfWidth };
  return { ...surface, mainRoad: surface.mainRoad ?? surface.road };
}

// What the road under a car does to its grip (docs/CIRCUITS.md 3.4). Asphalt on
// summer tyres is the shared neutral answer, so ordinary courses are untouched.
export function _roadGrip(distance, lateral, car = this.car, tyre) {
  const readKind = avalancheDriftAt(this,distance,lateral) ? 'deep-snow' : this.course.gripKindAt?.(distance, lateral) ?? 'asphalt';
  const kind = readKind === 'sea-floor' && this.featureFlags?.enabled('the-deep') !== true ? 'asphalt' : readKind;
  return gripFor(kind, normalizeTyre(tyre ?? (car === this.car ? this.state.tyre : undefined)), car);
}

export function _drivingSurface(distance, lateral, car = this.car, hasContact = true, tyre) {
  // The Bowl's floor drives the same in every show event, arena or not (BOWL-EXPAND): its grip and its top speed.
  const floor = (this.state.arena || this.course.def.bowl === true) && this.course.def.scrapdome;
  if (floor) {
    const surface = { ...this._surface(distance, lateral), road: true, mainRoad: false, preparedGravel: true,
      boostAllowed: true, traction: floor.floorTraction, speedLimit: arenaFloorSpeed(floor, car.topSpeed),
      scrub: floor.floorScrub, roughness: floor.floorRoughness };
    if (!this.course.def.scablands) return surface;
    // The Scablands floor drives by region (SCABLANDS-LAND round 4, slice 2a, src/world/scablands-regions.js): the region's share
    // of the floor's top speed (the salt pan's is above 1, up to the car's own top speed), its grip, drag and shake. Every other
    // venue keeps the one floor it has.
    const at = this.course.worldAt(distance, lateral);
    // FAR-REGION: with the Far Side open its ground drives by its own records, the same shape, and its mud and water carry how
    // deep they are (src/world/far-side/far-side-ground.js); mud is by the car's tyre width.
    const far = this.course.farSide === true ? farSideWorldDriveAt(at.x, at.z, car === this.car ? this.state.car : car) : null, ground = far ?? scablandsDriveAt(at.x, at.z);
    surface.traction = ground.grip; surface.speedLimit = Math.min(car.topSpeed, surface.speedLimit * ground.top);
    surface.scrub = ground.scrub; surface.roughness = ground.roughness; surface.region = ground;
    if (far && hasContact) { surface.mud = far.mud ?? 0; surface.waterDepth = far.waterDepth ?? 0; }
    return surface;
  }
  const hidden = car === this.car && onHiddenRoad(this.course, { s: distance, lateral });
  const surface = hidden ? { ...this._surface(distance, lateral), road: true, mainRoad: false } : this._surface(distance, lateral);
  const preparedGravel = hidden || surface.road && !surface.mainRoad && (this.course.def.offroad || !!surface.shortcutId);
  const rally = car.kind === 'rally', roughnessScale = car.roughnessScale ?? 1;
  const road = this._roadGrip(distance, lateral, car, tyre);
  const avalancheSnow = avalancheDriftAt(this,distance,lateral);
  if (road.kind === 'sea-floor') return { ...surface, road: true, mainRoad: true, preparedGravel: false,
    boostAllowed: !surface.pitLane, mud: 0, waterDepth: 0, gripKind: road.kind, grip: road.grip,
    gripTopSpeedMph: null, gripTopShare: road.topShare, traction: road.grip,
    speedLimit: car.topSpeed * road.topShare, scrub: 0, roughness: null };
  const mud = hasContact ? clamp(Number(surface.mud) || 0, 0, 1) : 0;
  const waterDepth = hasContact ? clamp(Number(surface.waterDepth) || 0, 0, 1) : 0;
  const traction = surface.mainRoad ? 1 : preparedGravel ? clamp(.6 + .4 * (car.offRoadGrip ?? DRIVE.offRoadGrip), .82, .995) : car.offRoadGrip ?? DRIVE.offRoadGrip;
  const speedLimit = surface.mainRoad ? car.topSpeed : preparedGravel ? car.topSpeed * (rally ? .98 : .95) : car.offRoadSpeed ?? 68;
  const scrub = surface.mainRoad ? 0 : (preparedGravel ? rally ? .014 : .035 : car.offRoadScrub ?? DRIVE.offRoadScrub) * roughnessScale;
  return { ...surface, preparedGravel, boostAllowed: !surface.pitLane && (surface.road || this.course.def.practice),
    mud, waterDepth,
    ...(road.active ? { gripKind: road.kind, grip: road.grip, gripTopSpeedMph: road.topSpeedMph, gripTopShare: road.topShare } : {}),
    traction: (road.active && (surface.mainRoad || avalancheSnow) ? traction * road.grip : traction) * (1 - mud * .45),
    speedLimit: avalancheSnow ? Math.min(speedLimit,road.topSpeedMph) : mud > 0 ? Math.min(speedLimit, 42 + (1 - mud) * 32) : speedLimit,
    scrub: scrub + mud * .42,
    roughness: preparedGravel ? (rally ? .14 : .2) * roughnessScale : null };
}

export function _commitDrift(next) {
  const s = this.state;
  const gained = Math.max(0, Math.round(next.bankedScore) - Math.round(s.drift.bankedScore));
  // Challenge targets retain raw drift points; the general race score earns Pro 2x.
  s.drift = next; s.score += gained * this.scoreMultiplier; s.stageStyleScore += gained * this.scoreMultiplier;
  if (next.lastEvent?.type === 'banked') this.emit({ driftBanked: { points: Math.round(next.lastEvent.points), total: Math.round(next.bankedScore) } });
  else if (next.lastEvent?.type === 'lost') this.emit({ driftChainLost: { reason: next.lastEvent.reason, points: Math.round(next.lastEvent.points) } });
}

export function _breakDrift(reason = 'hit') {
  if (!this.state.drift) return;
  if (reason === 'reset') this._driftReset = true; else this._driftHit = true;
  this._commitDrift(breakDrift(this.state.drift, reason));
}

export function _tickDrift(dt) {
  const s = this.state, start = this._driftStepStart;
  if (!s.drift || !start) return;
  const surface = this._drivingSurface(s.s, s.lateral);
  this._commitDrift(stepDrift(s.drift, { prevS: start.s, s: s.s, from: start.world, to: this.course.worldAt(s.s, s.lateral),
    speedMph: s.speedMph, slipAngle: s.slipAngle, headingError: s.headingError, yawVelocity: s.yawVelocity,
    mainRoad: surface.mainRoad, preparedRoute: surface.road && surface.preparedGravel,
    status: s.status, impactTimer: s.impactTimer, airborne: s.airborne, airHeight: s.airHeight,
    hit: this._driftHit, reset: this._driftReset }, dt));
}

export function _drive(dt) {
  const s = this.state, car = this.car, d = this.diff;
  s.autoShiftCooldown = Math.max(0, s.autoShiftCooldown - dt);
  const crawl = car.homeFlatbedCrawl;
  const crawlShare = crawl ? Math.max(0,Math.min(1,(crawl.untilMph-Math.abs(s.speedMph))/(crawl.untilMph-crawl.fullMph))) : 0;
  const braking = crawlShare ? car.braking * (1+(crawl.brakeScale-1)*crawlShare) : car.braking;
  if (stepPitService(this, s, dt)) {
    if (Object.hasOwn(s, 'tyreSlip')) s.tyreSlip = 0;
    return;
  }
  // A Grand Prix slipstream lifts top speed and push; it is exactly 1 elsewhere.
  const towTop = s.field ? 1 + FIELD.towTopSpeed * s.field.tow : 1, towPush = s.field ? 1 + FIELD.towAccel * s.field.tow : 1;
  let accelerationShare = (arsenalEnabled(this) ? carAcceleration(s) : 1) * towPush;
  if (s.fuel?.dry) accelerationShare *= LAB_TUNE.fuel.dryPower; // LAB-TUNE: an empty tank is 40% power until the pit stop
  if (s.tradePull) accelerationShare *= s.tradePull; // RADIO-GOODS: cans of water in the car (set only in the open land)
  const nitroSpeedShare = (arsenalEnabled(this) ? carEffect(s, 'nitro')?.topSpeed || 1 : 1) * towTop;
  // A crash that knocked the car loose: it slides and spins until the tyres
  // bite, and the driver has no control meanwhile (docs/CRASH_PHYSICS.md).
  if (s.knock) {
    if (Object.hasOwn(s, 'tyreSlip')) s.tyreSlip = 0;
    // The Pipe's shove uses the Scablands floor and flight rules, including
    // the landing hit. The knock still supplies the sideways motion.
    const groundFlight = s.knock.scablandsFlight && this.course.def.scablands;
    const airborne = s.airborne, airHeight = s.airHeight;
    stepKnock(this, s, dt);
    if (groundFlight) { s.airborne = airborne; s.airHeight = airHeight; }
    s.revs = Math.abs(s.speedMph) / (s.gear < 0 ? DRIVE.reverseMaxMph : car.gears[Math.max(0, s.gear)]);
    s.boosting = false; s.steerVisual = 0; s.yawVelocity = 0;
    this._boundary(s);
    return;
  }
  // recorded up front (not at the integration line) so the swept collision
  // test stays valid on frames where a crash bails out of _drive early
  s.prevS = s.s;
  s.prevLateral = s.lateral;
  s.prevAirHeight = s.airHeight || 0;
  s.prevGroundHeight = s.groundHeight;
  const tricks = tricksEnabled(this, s);
  const showFlight = tricks && s.airborne;
  const exitFlightSpeed = showFlight && s._jumpOrigin?.exitNitro ? s.speedMph : null;
  const showGround = tricks && bowlGroundTricksAllowed(s) && s.input.boost && (s.input.brake || s.input.throttle && (s.bowlGroundTrick || s.speedMph < 15));
  // Balancing on one axle uses a gentle pull so there is time to hold the pose.
  const balancing = showGround && Math.abs(s.input.steer) <= .5 && (s.speedMph < 10 || s.bowlGroundTrick === 'wheelie');
  const throttle = showFlight ? 0 : balancing ? s.input.throttle * .12 : s.input.throttle;
  const brake = showFlight ? 0 : showGround ? s.input.brake * .22 : s.input.brake;
  const steer = showFlight ? carriedSteer(s) : s.input.steer;
  const audible = audibleGears.get(s);
  const previousGear = s.gear;
  const previousAudibleGear = d.autoShift && audible?.driveGear === previousGear ? audible.gear : previousGear;
  let audibleGear = previousAudibleGear;
  const wasBoosting = s.boosting;
  // S / Down / LT brakes first, then backs up after a deliberate hold at
  // rest. This works in both transmissions; Q/E still shift forward gears.
  // Signed speed preserves the chassis heading while travelling backwards.
  if (s.speedMph < 0) { s.gear = -1; s.autoShiftCooldown = 0; }
  else if (s.speedMph > 0 && s.gear < 0) { s.gear = 0; s.autoShiftCooldown = 0; }
  if (s.gear >= 0 && s.speedMph === 0 && brake > .1 && throttle === 0) {
    s.reverseHoldSec += dt;
    if (s.reverseHoldSec + 1e-9 >= DRIVE.reverseHoldSec) s.gear = -1;
  } else s.reverseHoldSec = 0;
  const reversing = s.gear < 0;
  const road = this._roadGrip(s.s, s.lateral, car);
  const seaFloor = road.kind === 'sea-floor';
  if (seaFloor) accelerationShare *= road.accelerationShare;
  if (this._gripCourse !== this.course) {
    this._gripCourse = this.course;
    this._gripKind = 'asphalt';
  }
  if (road.kind !== this._gripKind) { this._gripKind = road.kind; this.emit({ surfaceChanged: { kind: road.kind, cue: road.cue } }); }
  // Sample the same surface used by the speed rules, before choosing a gear.
  const surface = this._drivingSurface(s.s, s.lateral, car, !s.airborne);
  if (nitroSpeedShare > 1) surface.speedLimit *= nitroSpeedShare;
  const gmax = reversing ? DRIVE.reverseMaxMph : car.gears[s.gear] * nitroSpeedShare;
  s.revs = gmax ? Math.abs(s.speedMph) / gmax : 0;
  if (!reversing && d.autoShift) {
    s.gear = baseAutoGear(car, s.gear, s.revs, s.engineCurve === true);
    audibleGear = previousAudibleGear === previousGear || previousAudibleGear < 0 ? s.gear :
      baseAutoGear(car, previousAudibleGear, s.speedMph / (car.gears[previousAudibleGear] * nitroSpeedShare),
        s.engineCurve === true);
    const nitroWillBurn = !showFlight && !showGround && !(hazardsActive(this) && carEffect(s, 'disabled')) &&
      s.input.boost && (s.practice || s.boost > 0) && s.speedMph >= (s.practice ? 0 : BOOST.minSpeedMph) &&
      surface.boostAllowed && brake === 0 && !nitroLocked(s, s.field);
    const groundLimit = Math.min(car.topSpeed * (arsenalEnabled(this) ? carTopSpeed(s) : 1) * road.topShare * towTop,
      road.topSpeedMph ?? Infinity, surface.mainRoad ? Infinity : surface.speedLimit);
    const downLimit = s.engineCurve === true ? ENGINE_CURVE.autoDownMaxRevs : AUTO_UP_REVS;
    // Ground can hold the speed between the base shift points. Choose a lower
    // gear without remembering how the car arrived here. The pause keeps a
    // near-redline landing from answering a recent automatic shift.
    if (audibleGear === previousAudibleGear && audibleGear > 0 && throttle > 0 && brake === 0 && !nitroWillBurn &&
        s.autoShiftCooldown <= 1e-9 && s.speedMph >= groundLimit &&
        s.speedMph / car.gears[audibleGear - 1] <= downLimit) audibleGear--;
  } else if (!reversing) {
    if (s.input.shiftUp && s.gear < car.gears.length - 1) s.gear++;
    if (s.input.shiftDown && s.gear > 0) s.gear--;
  }
  s.input.shiftUp = s.input.shiftDown = false;

  // After a crash recovery the car pulls away with the old launch until 60 mph or crashLaunchSec seconds,
  // so a crash costs what it did; everyday starts keep the gentle launch (FIX-LAUNCH).
  if (s.crashLaunchSec > 0) { s.crashLaunchSec -= dt; if (s.crashLaunchSec <= 0 || s.speedMph >= 60) delete s.crashLaunchSec; }
  // acceleration limited by the current gear's max speed
  const gearMax = reversing ? DRIVE.reverseMaxMph : car.gears[s.gear] * nitroSpeedShare;
  const accelFactor = Math.max(0.15, 1 - Math.max(0, s.revs - 0.5)); // falls off near redline
  if (reversing) {
    if (throttle > 0) {
      s.speedMph = Math.min(0, s.speedMph + DRIVE.brakeAccel * braking * throttle * road.grip * dt);
      if (s.speedMph === 0) { s.gear = 0; s.reverseHoldSec = 0; s.autoShiftCooldown = 0; }
    } else if (brake > 0) s.speedMph -= seaFloor
      ? DRIVE.reverseAccel * brake * dt * road.accelerationShare
      : DRIVE.reverseAccel * brake * dt;
    s.speedMph = Math.min(0, s.speedMph + DRIVE.dragCoeff * dt * (brake > 0 && throttle === 0 ? .2 : 1));
  } else {
    if (throttle > 0) {
      const ceil = Math.min(car.topSpeed * nitroSpeedShare * road.topShare, gearMax * DRIVE.gearCeilFrac, road.topSpeedMph ?? Infinity);
      if (s.speedMph < ceil) {
        const launch = launchScale(this.course, s.crashLaunchSec > 0, s.tyreSlipRules === true);
        // ENGINE-CURVE (dev switch, latched per race): the pull is the engine's at these revs times the gear's multiplication.
        if (s.engineCurve === true && car.electric !== true) s.speedMph += enginePull({ a0: car.accel * launch, ...engineFitFor(s.car, car.factoryMaxed ? 0 : s.upgrades?.engine | 0), gears: car.gears, gear: s.gear, revs: s.revs }) * throttle * dt * accelerationShare;
        else s.speedMph += car.accel * accelFactor * throttle * dt * launch * accelerationShare;
      }
    }
    if (brake > 0) s.speedMph -= DRIVE.brakeAccel * braking * brake * road.grip * dt;
    s.speedMph = Math.max(0, s.speedMph - DRIVE.dragCoeff * dt * (throttle > 0 ? 0.2 : 1));
  }
  if (seaFloor) {
    const turnDrag = DRIVE.dragCoeff * (road.turningDragShare - 1) * Math.min(1, Math.abs(steer)) * dt
      * (reversing ? brake > 0 && throttle === 0 ? .2 : 1 : throttle > 0 ? .2 : 1);
    s.speedMph = Math.sign(s.speedMph) * Math.max(0, Math.abs(s.speedMph) - turnDrag);
  }
  if (reversing || !d.autoShift) audibleGear = s.gear;
  if (audibleGear !== s.gear) audibleGears.set(s, { driveGear: s.gear, gear: audibleGear });
  else audibleGears.delete(s);
  if (audibleGear !== previousAudibleGear) {
    if (d.autoShift) s.autoShiftCooldown = AUTO_SHIFT_PAUSE;
    this.emit({ shift: audibleGear });
  }
  // Terrain can be below an airborne vehicle without touching it. Delay mud,
  // water and their entry latch until the tyres have ground contact.
  if (surface.region) {
    // The ground a Scablands car is on: the camera shakes with it and the dust takes its colour (the renderer reads these), and a
    // change of ground is a sound cue (src/audio.js), at most one in half a second so that an edge never chatters.
    const ground = surface.region;
    s.groundShake = ground.shake; s.groundDust = ground.dust; s.groundRegion = ground.id;
    if (this._ground?.course !== this.course) this._ground = { course: this.course, cue: null, at: -Infinity };
    if (this._ground.cue !== ground.cue && s.stageTimeSec - this._ground.at >= .5) {
      if (this._ground.cue !== null) this.emit({ groundChanged: { id: ground.id, soft: ground.soft, cue: ground.cue, speedMph: s.speedMph } });
      this._ground.cue = ground.cue; this._ground.at = s.stageTimeSec;
    }
  }
  const mud = surface.mud || 0, waterDepth = surface.waterDepth || 0;
  const surfaceEntrySpeed = Math.abs(s.speedMph);
  const wasInWater = (s.waterDepth || 0) >= .05;
  s.surfaceMud = mud;
  s.waterDepth = waterDepth;
  s.mudWheelSpin = mud * clamp(throttle || 0, 0, 1) *
    clamp(1 - Math.abs(s.speedMph) / (car.offRoadSpeed ?? 68), 0, 1);
  if(waterDepth >= .05 && !wasInWater){
    const position = this.course.groundAt(s.s, s.lateral);
    this.emit({muddyHollowSplash:{depth:waterDepth,speedMph:s.speedMph,
      position:{x:position.x,y:position.y,z:position.z},cue:'world.muddy-hollow-splash'}});
  }
  const nitro = s.upgrades.nitro, boostDrain = BOOST.drainPerSec / ((1 + nitro * .14) * car.boostCapacity);
  const boostTopSpeed = BOOST.topSpeedMult + nitro * .025 + (car.nitroSpeedBonus ?? 0);
  if(s.practice)s.boost=1;
  s.boosting = !showFlight && !showGround && !(hazardsActive(this) && carEffect(s, 'disabled')) && !!s.input.boost && s.boost > 0 && s.gear>=0 && s.speedMph >= (s.practice?0:BOOST.minSpeedMph) && surface.boostAllowed && brake === 0 && !nitroLocked(s, s.field);
  if (s.boosting) {
    const available = Math.min(1, s.boost / (boostDrain * dt));
    s.boost = s.practice?1:Math.max(0, s.boost - boostDrain * dt);
    const boostCeiling = d.autoShift ? car.topSpeed * boostTopSpeed * nitroSpeedShare : Math.min(car.topSpeed * boostTopSpeed * nitroSpeedShare, gearMax * DRIVE.gearCeilFrac);
    s.speedMph += Math.max(0, Math.min(boostCeiling - s.speedMph, boostLaunch(this.course) * (1 + nitro * .15) * (car.nitroAcceleration ?? 1) * dt * available * accelerationShare));
  } else if (!s.input.boost) {
    s.boost = Math.min(1, s.boost + BOOST.refillPerSec * dt);
  }
  if (s.boosting && !wasBoosting) this.emit({ boostStarted: true });

  // engine blow if you ride the limiter on a Pro manual — the threshold sits
  // below the gear ceiling so holding throttle without upshifting gets there
  if (s.status === 'exploring' &&
      (s.hiddenRoadJourney?.departed || s.muddyHollowDeparture?.departed)) {
    s.overrevSec = 0;
  } else if (!reversing && !d.autoShift && d.engineBlow && s.revs > DRIVE.overRevFrac && throttle > 0) {
    s.overrevSec += dt;
    if (s.overrevSec > DRIVE.overRevBlowSec) { this._crash('engine_blew'); return; }
  } else {
    s.overrevSec = Math.max(0, s.overrevSec - dt);
  }

  // A released steering wheel keeps a physical world heading. The road can
  // bend away underneath the car; it never supplies free steering.
  const frame = this.course.at(s.s);
  s.offRoad = !surface.mainRoad;
  s.preparedGravel = surface.preparedGravel;
  s.shortcutId = surface.shortcutId || null;
  s.offRoadTime = s.offRoad ? s.offRoadTime + dt : Math.max(0, s.offRoadTime - dt * 3);
  const shoulderDepth = Math.max(0, Math.abs(s.lateral) - surface.roadHalfWidth);
  const roughTarget = surface.preparedGravel ? surface.roughness : s.offRoad ? Math.min(1, .32 + shoulderDepth * .12 + s.offRoadTime * .2) * car.roughnessScale : 0;
  s.roughness += (roughTarget - s.roughness) * (1 - Math.exp(-8 * dt));
  const traction = surface.traction;
  const steerResponse = crawlShare ? DRIVE.steerResponse + (crawl.steerResponse-DRIVE.steerResponse)*crawlShare : DRIVE.steerResponse;
  s.steerVisual += (steer - s.steerVisual) * (1 - Math.exp(-steerResponse * dt));
  const fan = car.fanGrip && this.featureFlags?.enabled('lab') === true;
  const gripNow = car.tune || fan ? tunedGrip(car, s.speedMph, brake, {fan: !!fan}) : car.grip;
  const normalYaw = steeringYawAuthority(Math.abs(s.speedMph), gripNow * (hazardsActive(this) ? carGrip(s) : 1), traction, car, this.course);
  const yawAuthority = homeFlatbedYawAuthority(Math.abs(s.speedMph), normalYaw, car);
  let targetYaw = -s.steerVisual * yawAuthority * (s.speedMph < 0 ? -1 : 1);
  const tyreRules = s.tyreSlipRules === true && this.course.def.arena !== true && !s.onFoot;
  if (tyreRules) {
    const {peakYaw, steerGain} = tyreSlipSteering({speedMph: Math.abs(s.speedMph),
      grip: gripNow * (hazardsActive(this) ? carGrip(s) : 1), traction, car, brake: brake});
    const demand = Math.abs(s.steerVisual) * steerGain;
    s.tyreSlip = stepTyreSlip(s.tyreSlip, peakYaw > 0 ? demand / peakYaw : 0, dt,
      {reversing, airborne: s.airborne, knock: !!s.knock, speedMph: s.speedMph});
    if (!reversing && !s.airborne)
      targetYaw = -Math.sign(s.steerVisual) * Math.min(demand, tyreSlipGrip(s.tyreSlip, s.difficulty) * peakYaw);
  } else if (s.tyreSlip) s.tyreSlip = 0;
  const yawResponse = crawlShare ? DRIVE.yawResponse + (crawl.yawResponse-DRIVE.yawResponse)*crawlShare : DRIVE.yawResponse;
  s.yawVelocity += (targetYaw - s.yawVelocity) * (1 - Math.exp(-yawResponse * dt));
  // The nose turns first while momentum carries the rear outward. A short
  // release or counter-steer settles the slide without steering toward the road.
  const driftSpeed=Math.max(0,Math.min(1,(s.speedMph-38)/85));
  const slipTarget=tyreRules ? tyreSlipAngle(s.tyreSlip, s.steerVisual, surface.preparedGravel?'gravel':s.offRoad?'offroad':'road')
    : -s.steerVisual*driftSpeed*(surface.preparedGravel?.25:s.offRoad?.31:.21)*(1+brake*.6);
  s.slipAngle+=(slipTarget-s.slipAngle)*(1-Math.exp(-(steer*s.slipAngle>0?13:7)*dt));
  s.drifting=Math.abs(s.slipAngle)>.075&&s.speedMph>40;
  if (tyreRules && !reversing && !s.airborne && s.speedMph > TYRE_SLIP.minSpeedMph && (surface.mainRoad || surface.preparedGravel))
    s.speedMph = Math.max(0, s.speedMph - tyreSlipScrub(s.tyreSlip, s.difficulty) * dt);
  if (s.offRoad) {
    const offRoadLimit = surface.speedLimit * (s.boosting ? boostTopSpeed : 1);
    const scrub = surface.scrub;
    s.speedMph *= Math.exp(-scrub * dt * (s.speedMph > offRoadLimit ? 1 : .25));
    // A car at full throttle settles a little over the limit (the pull against it is 1.4 a second). On the Scablands' regions the pull is
    // 4 a second, so that a region's share of the top speed is the speed a car settles at, give or take a few percent; but it never takes
    // more than 40 mph in a second, so that a car leaving a road at speed is dragged down over a second or two and is not stopped as if by
    // a wall (at 4 a second alone a car coming off the salt pan onto rock shed 9 km/h in one step, which the ember's rule read as a hit).
    if (s.speedMph > offRoadLimit) {
      const over = s.speedMph - offRoadLimit;
      s.speedMph -= surface.region ? Math.min(over * (1 - Math.exp(-4 * dt)), 40 * dt) : over * (1 - Math.exp(-1.4 * dt));
    }
    if (!surface.boostAllowed) s.boosting = false;
  }
  if(mud>0)s.speedMph*=Math.exp(-mud*.36*dt);
  // Deep snow holds any car to its speed limit: no throttle above it, and a car that arrives faster eases down quickly.
  if (road.topSpeedMph !== null && s.speedMph > road.topSpeedMph) s.speedMph -= (s.speedMph - road.topSpeedMph) * (1 - Math.exp(-8 * dt));

  const effectScale = (arsenalEnabled(this) ? carTopSpeed(s) : 1) * road.topShare * towTop;
  const speedCap = (s.boosting ? car.topSpeed * boostTopSpeed : car.topSpeed) * effectScale;
  if (!s.boosting && s.speedMph > speedCap) s.speedMph -= 22 * dt;
  if (effectScale < 1) s.speedMph = Math.min(s.speedMph, speedCap);
  s.speedMph = Math.max(-DRIVE.reverseMaxMph, Math.min(car.topSpeed * boostTopSpeed * effectScale, s.speedMph));
  if(waterDepth>0){
    const waterDrag=waterDepth*(.18+surfaceEntrySpeed*.008);
    const waterLoss=surfaceEntrySpeed*(1-Math.exp(-waterDrag*dt));
    s.speedMph=Math.sign(s.speedMph)*Math.max(0,Math.abs(s.speedMph)-waterLoss);
  }
  if (seaFloor) s.speedMph = Math.sign(s.speedMph) * Math.min(Math.abs(s.speedMph), car.topSpeed * road.topShare);
  s.revs = Math.abs(s.speedMph) / (audibleGear < 0 ? DRIVE.reverseMaxMph : car.gears[audibleGear]);
  limitPitSpeed(this.course,s);
  // Once this outward nitro jump has left the lip, ground drag below it
  // cannot slow it. Trick keys stay free and releasing nitro costs no range.
  if (exitFlightSpeed !== null) s.speedMph = exitFlightSpeed;
  const metresPerSec = s.speedMph * DRIVE.mphToWorld, alongPush = carAlongPush(s);
  if (onHiddenRoad(this.course, s)) s.hiddenRoadDriving = true;
  else if (s.hiddenRoadDriving && surface.mainRoad && Math.abs(s.headingError) < 1.3) s.hiddenRoadDriving = false;
  // A returning road car may join the asphalt facing back along the circuit.
  // Keep its physical heading until the driver has steered into the race lane.
  // The Bowl's floor is free like the Freestyle Playground's: a truck turns any way it likes there, for donuts and to go back
  // to a jump (BOWL-EXPAND). Elsewhere outside an arena a car keeps within 1.45 rad of the line of the lap.
  const freeHeading = this._deepProtected?.() === true || !!s.arena || this.course.hiddenRoad && s.hiddenRoadDriving || this.course.def.practice || this.course.def.bowl === true || offroadCapability(car) && (!surface.road || Math.abs(s.headingError) > 1.45);
  if (freeHeading) {
    const heading = frame.heading + s.headingError + s.yawVelocity * dt;
    const old = this.course.worldAt(s.s, s.lateral);
    const pose = this._roadPosition({ x: old.x + Math.sin(heading) * metresPerSec * dt + Math.cos(frame.heading) * s.pushVelocity * dt + Math.sin(frame.heading) * alongPush * dt,
      z: old.z + Math.cos(heading) * metresPerSec * dt - Math.sin(frame.heading) * s.pushVelocity * dt + Math.cos(frame.heading) * alongPush * dt }, s.s);
    s.s = pose.s; s.lateral = pose.lateral;
    s.headingError = wrapHeading(heading - this.course.at(s.s).heading);
  } else {
    const forward = (Math.max(0, Math.cos(s.headingError)) * metresPerSec + alongPush) * dt;
    // Inside a bend, a metre of physical travel covers more centreline progress.
    // This makes a real dirt shortcut quicker without a scripted progress jump.
    const progress = forward / Math.max(.25, 1 - frame.curvature * s.lateral);
    s.headingError += s.yawVelocity * dt - frame.curvature * progress;
    s.headingError = Math.max(-1.45, Math.min(1.45, s.headingError));
    s.lateral += (Math.sin(s.headingError) * metresPerSec + s.pushVelocity) * dt;
    s.s += progress;
  }
  if (s.fuel) { s.fuel.leftM = Math.max(0, s.fuel.leftM - Math.abs(metresPerSec) * dt); s.fuel.dry = s.fuel.leftM <= 0; } // LAB-TUNE: the petrol burns with the metres driven
  limitPitSpeed(this.course,s);
  s.pushVelocity *= Math.exp(-2.4 * dt);
  dampCarAlongPush(s, Math.exp(-2.4 * dt));
  this._offroadStep(dt, !surface.road);
  s.offRoad = !this._surface(s.s, s.lateral).mainRoad;
  // Dirt alone never consumes a life or structural hit. Only contact does.
  this._boundary(s);
}

// FREESTYLE-MOUNTAINS: a road car on the practice course standing on a quarry mountain (not on its ramps or flat ground).
function onQuarryMountain(game, s) {
  if (game.course.def?.practice !== true || offroadCapability(game.car) || !game.course.features?.mountains?.length) return false;
  const p = game.course.worldAt(s.s, s.lateral);
  return sampleMountainSupport(game.course, p.x, p.z) != null;
}

export function _terrainPose(actor = this.state) {
  if (actor !== this.state) return;
  if (!offroadCapability(this.car)) {
    // Off the mountain a road car is drawn as it always was: the pose the mountain gave it is dropped, anything else kept.
    if (!onQuarryMountain(this, actor)) {
      if (actor._quarryPose) { actor._quarryPose = false; actor.groundHeight = null; actor.terrainPitch = null; actor.terrainRoll = null; }
      return;
    }
    actor._quarryPose = true;
  }
  const point = this._supportAt(actor.s, actor.lateral), spec = this._vehicleSpec(actor);
  const heading = this.course.at(actor.s).heading + actor.headingError;
  const sample = (forward, side) => {
    const pose = this._roadPosition({ x: point.x + Math.sin(heading) * forward + Math.cos(heading) * side,
      z: point.z + Math.cos(heading) * forward - Math.sin(heading) * side }, actor.s);
    return this._supportAt(pose.s, pose.lateral).y;
  };
  const attitude = terrainAttitude(sample(spec.halfLength, 0), sample(-spec.halfLength, 0), sample(0, spec.halfWidth), sample(0, -spec.halfWidth), spec.halfLength, spec.halfWidth);
  actor.groundHeight = point.y;
  actor.terrainPitch = attitude.pitch; actor.terrainRoll = attitude.roll;
}

export function _offroadStep(dt, offPreparedRoute) {
  const s = this.state;
  // FREESTYLE-MOUNTAINS: on the practice course a road car drives the quarry's slopes with QUARRY_ROAD_CAR's rules.
  const quarry = !offroadCapability(this.car) && this.course.def?.practice === true;
  const capability = offroadCapability(this.car, { titanClimb: true }) ?? (quarry && (onQuarryMountain(this, s) ||
    onQuarryMountain(this, { s: s.prevS, lateral: s.prevLateral })) ? QUARRY_ROAD_CAR : null);
  if (!capability || s.tumble) { if (quarry && !s.tumble) this._terrainPose(); return; }
  const before = this._supportAt(s.prevS, s.prevLateral), after = this._supportAt(s.s, s.lateral);
  if (![before.y, after.y, s.s, s.lateral].every(Number.isFinite)) {
    s.s = Number.isFinite(s.prevS) ? s.prevS : 0; s.lateral = Number.isFinite(s.prevLateral) ? s.prevLateral : 0;
    this._safeReset(s); this._callout('TERRAIN RESCUE  /  INVALID POSITION', 2); this.emit({ terrainRescue: true }); return;
  }
  if ((!s.airborne || after.y > (s._jumpY ?? after.y)) && offPreparedRoute) {
    const gain = after.y - before.y, distance = Math.hypot(after.x - before.x, after.z - before.z);
    const limit = limitClimb({ gain, distance, dt, capability, accumulated: s._climbGain || 0 });
    if (limit.tipped) {
      s.s = s.prevS; s.lateral = s.prevLateral;
      this._terrainPose(); this._startTumble('climb_limit'); return;
    }
    if (limit.fraction < 1) {
      // Re-sample the shortened path rather than setting a free-floating Y.
      // Bisection also bounds a nonlinear or abrupt support surface.
      let low = 0, high = 1;
      for (let i = 0; i < 12; i++) {
        const t = (low + high) * .5;
        const pose = this._roadPosition({ x: before.x + (after.x - before.x) * t, z: before.z + (after.z - before.z) * t }, s.prevS);
        if (this._supportAt(pose.s, pose.lateral).y - before.y <= capability.risePerSec * dt) low = t; else high = t;
      }
      const pose = this._roadPosition({ x: before.x + (after.x - before.x) * low, z: before.z + (after.z - before.z) * low }, s.prevS);
      s.s = pose.s; s.lateral = pose.lateral; s.speedMph *= low;
    }
    const actualAfter = this._supportAt(s.s, s.lateral);
    const actualGain = actualAfter.y - before.y;
    const actualDistance = Math.hypot(actualAfter.x - before.x, actualAfter.z - before.z);
    const slopeDelta = slopeSpeedDelta({ gain: actualGain, distance: actualDistance, dt, capability });
    if (s.speedMph && slopeDelta) {
      const travelSign = Math.sign(s.speedMph);
      s.speedMph = travelSign * Math.max(0, Math.abs(s.speedMph) + slopeDelta);
    }
    s._climbGain = (s._climbGain || 0) + Math.max(0, actualGain);
    // Traversing sideways across a steep face is not a fresh climb. Reset
    // only on genuinely gentle support, not just a zero-rise driving vector.
    const supportGrade = Math.hypot(Math.tan(s.terrainPitch || 0), Math.tan(s.terrainRoll || 0));
    s._climbRest = gain <= distance * .06 && supportGrade < .25 ? (s._climbRest || 0) + dt : 0;
    if (s._climbRest > .7) s._climbGain = 0;
    if (Math.abs(gain) <= distance * .25 && s._climbGain < 1) s._offroadSafe = { s: s.prevS, lateral: s.prevLateral };
  } else if (!s.airborne) {
    s._climbGain = 0; s._climbRest = 0; s._offroadSafe = { s: s.prevS, lateral: s.prevLateral };
  }
  this._terrainPose();
}

const RAMP_GRADES = new WeakMap();
// Steepest slope of a course's authored ramps (height times sin squared over
// the ramp length peaks at pi times height over length), with 10% margin.
function rampLaunchGrade(course) {
  if (!RAMP_GRADES.has(course)) RAMP_GRADES.set(course, 1.1 * Math.max(0,
    ...(course.features?.ramps || []).map(ramp => Math.PI * ramp.height / Math.max(1, ramp.end - ramp.start))));
  return RAMP_GRADES.get(course);
}

export function _jump(actor, dt, simulationTime = this.state.stageTimeSec) {
  stepBowlTricks(this, actor, dt);
  // Idle ram speed can be zero on arena cars; only Mortar owns this delegation.
  if (carMortarHop(actor)) {
    if (actor._ramVerticalSpeed != null && (actor._ramVerticalSpeed > 0 || actor.airHeight > 0)) {
      this._ramFlight(actor, dt);
      return;
    }
    setCarMortarHop(actor, false);
  }
  // The Scablands is an arena only for who is in it: its ground has its own shape, so a car there leaves it and lands by the natural-terrain
  // rules (a crest, a lip, a bank), with no authored ramp to cap it (SCABLANDS-LAND round 4, slice 2b; src/sim-scablands.js sizes the landing).
  const scablands = !!this.course.def.scablands;
  const arena = this.course.def.kind === 'arena' && !scablands;
  const road = actor === this.state && this.featureFlags?.enabled('the-deep') === true
    ? this._roadGrip(actor.s, actor.lateral) : null;
  const seaFloor = road?.kind === 'sea-floor';
  const diveHop = seaFloor && actor.deepJourney?.phase === 'underwater';
  const allTerrain = actor === this.state && offroadCapability(this.car) && (actor.airborne || !this._surface(actor.s, actor.lateral).road);
  if (actor.tumble || (!arena && !scablands && this.course.def.airborne !== true && !allTerrain && !seaFloor) || !Number.isFinite(dt) || dt <= 0) {
    // On the prepared road or a shortcut the all-terrain rules sleep. Forget
    // the height they last tracked, or the next step off the road measures
    // from a stale height and drops the car from the air (DUSTHAWK-AIR).
    if (!actor.tumble && !actor.airborne && actor._jumpY != null) { actor._jumpY = null; actor._verticalSpeed = 0; }
    return;
  }
  const groundPoint = this._supportAt(actor.s, actor.lateral, actor), previousPoint = this._supportAt(actor.prevS ?? actor.s, actor.prevLateral ?? actor.lateral, actor);
  const ground = groundPoint.y, previousGround = previousPoint.y;
  if (!Number.isFinite(ground) || !Number.isFinite(previousGround)) return;
  // An arena ramp's full height starts abruptly at its sides. Give a car only
  // the vertical speed the steepest authored ramp slope gives at its actual
  // travel speed, so mounting a side is a bump, never a launch (Kyle,
  // 30 September 2026: 600 to 2,200 m flights). Straight jumps stay exact.
  const rise = (ground - previousGround) / dt, limit = arena
    ? Math.hypot(groundPoint.x - previousPoint.x, groundPoint.z - previousPoint.z) / dt * rampLaunchGrade(this.course) : Infinity;
  const groundVelocity = Math.max(-limit, Math.min(diveHop ? 2.4 : limit, rise));
  if (actor._jumpY == null) { actor._jumpY = previousGround; actor._verticalSpeed = arena ? 0 : groundVelocity; }
  // Consecutive terrain velocities are interval averages. Their midpoint
  // estimates the tangent velocity at the start of this step. Extrapolating
  // only the older average would detach at half gravity and create repeated
  // tiny hops on ordinary rolling crests. Keep authored arena timing exact.
  const verticalSpeed = !arena && !actor.airborne ? (actor._verticalSpeed + groundVelocity) * .5 : actor._verticalSpeed;
  const gravity = seaFloor ? 18 * road.gravityShare : 18;
  let predicted = actor._jumpY + verticalSpeed * dt - gravity * dt * dt * .5;
  if (!actor.airborne) {
    // A descending convex crest can leave the road too: the car keeps its
    // signed tangent velocity while the road falls away faster. The arena
    // retains its authored upward-ramp threshold and exact existing timing.
    const fastEnough = (arena ? actor.speedMph : Math.abs(actor.speedMph)) > 28;
    // On the Scablands a car also leaves the ground, at any speed, over a lip: where the ground falls away more than 15 cm further in a step than the
    // car's own free fall from the speed it had (a ledge, the edge of a deck). It falls, it does not follow the edge down (the averaged speed above
    // follows any slope, however steep, so it never lets go of a lip).
    const outside = this.course.features?.bowl?.outside;
    const overBack = outside && actor.prevLateral <= outside.back && actor.lateral > outside.back &&
      previousGround - ground > outside.top / 2;
    const offSpine = previousPoint.bowlSpine && !groundPoint.bowlSpine && previousGround - ground > 1;
    const lipped = overBack || offSpine || scablands && actor._jumpY + actor._verticalSpeed * dt - gravity * dt * dt * .5 > ground + .15;
    if (lipped || predicted > ground + .0001 && (!arena || verticalSpeed > 1) && fastEnough) {
      actor.airborne = true;
      // On the Scablands a car leaves with the upward or downward speed it had on the ground before the step, not the average with the ground's own speed over the
      // step (which, off a lip or a wall of ground, is hundreds of metres a second and made the fall hit the ground at that).
      actor._verticalSpeed = scablands ? actor._verticalSpeed : verticalSpeed;
      if (scablands) predicted = actor._jumpY + actor._verticalSpeed * dt - gravity * dt * dt * .5;
      actor._airOrigin = { x: previousPoint.x, z: previousPoint.z,
        time: simulationTime - dt };
      actor.airDistance = 0; actor.airTime = 0;
      // Natural crests share flight/landing physics, but only authored arena
      // ramps can create a scored jump token. Resets still clear that token.
      const phase = this.course.phase(actor.s), index = arena ? this.course.features.ramps.findIndex(ramp => phase >= ramp.start && phase <= ramp.end + 8) : -1;
      const launch = this.course.features?.ramps?.[index];
      const exitNitro = launch?.exitNitroRise && actor === this.state && actor.boosting &&
        Math.abs((actor.prevLateral ?? actor.lateral) - launch.off) < launch.halfWidth + launch.flank &&
        Math.sin(actor.headingError || 0) > launch.exitMinSine;
      if (exitNitro) {
        // The outward nitro line has enough lift to reach the stands across
        // the width of the ramp. A straight jump keeps its usual trajectory.
        actor.speedMph = Math.max(actor.speedMph, launch.exitNitroMph);
        actor._verticalSpeed = Math.max(actor._verticalSpeed, launch.exitNitroRise);
        predicted = actor._jumpY + actor._verticalSpeed * dt - gravity * dt * dt * .5;
      }
      actor._jumpOrigin = index >= 0 ? { ...(exitNitro ? {exitNitro:true} : {}), s: actor.s, world: this.course.worldAt(actor.s, actor.lateral), rampId: `ramp-${index}`, lap: Math.floor(actor.s / this.course.length) + 1 } : null;
    } else {
      actor._verticalSpeed = groundVelocity;
      actor._jumpY = ground; actor.airHeight = 0;
      if (scablands) actor.groundHeight = ground;
      return;
    }
  }
  // A reef lip must stay a small hop even when the seabed drops away below it.
  // This ceiling ends upward motion, then leaves the slow fall and landing alone.
  if (diveHop && predicted > ground + 1.5) {
    predicted = ground + 1.5;
    actor._verticalSpeed = Math.min(0, actor._verticalSpeed);
  }
  if (scablands && actor._verticalSpeed > 0) {
    const tube = this.course.groundTunnels?.tubeAt(groundPoint, actor._jumpY);
    // A covered surface can be selected even while the feet overlap the
    // bore. Its floor has no tunnel roof above it.
    const tunnelRoof = tube && Math.abs(ground - tube.floor) < 1e-6 ? tube.ceiling : Infinity;
    const roof = Math.min(scablandsDeckRoofAt(groundPoint.x, groundPoint.z, actor._jumpY), tunnelRoof);
    const highestFeet = Math.max(ground, roof - this._vehicleSpec(actor).height);
    if (predicted > highestFeet) {
      predicted = highestFeet;
      actor._verticalSpeed = 0;
    }
  }
  actor._jumpY = predicted;
  actor._verticalSpeed -= gravity * dt;
  actor.airHeight = Math.max(0, actor._jumpY - ground);
  if (actor._airOrigin) {
    actor.airDistance = Math.hypot(groundPoint.x - actor._airOrigin.x, groundPoint.z - actor._airOrigin.z);
    actor.airTime = Math.max(0, simulationTime - actor._airOrigin.time);
  }
  if (actor._jumpY > ground) return;
  // Rejoin a descending road at its tangent speed. Zeroing this for natural
  // roads would manufacture a second hop on the next downhill step.
  // The speed the Scablands' car fell at when it met the ground, for the landing's hit (src/sim-scablands.js). Only its own fall counts: the ground's rise or fall under
  // it is not added (against a wall of ground it would be hundreds of metres a second).
  if (scablands) actor._scablandsLanding = Math.max(0, -actor._verticalSpeed);
  actor._jumpY = ground; actor._verticalSpeed = arena ? 0 : groundVelocity; actor.airborne = false; actor.airHeight = 0;
  if (scablands) actor.groundHeight = ground;
  const origin = actor._jumpOrigin; actor._jumpOrigin = null;
  landBowlTricks(this, actor);
  if (actor.bowlLanding === 'slam' && tricksEnabled(this, actor)) return;
  if (seaFloor) {
    this.emit({ deepLanded: { speed: Math.abs(actor.speedMph), cue: road.landingCue } });
    return;
  }
  if (origin?.carRamp && actor === this.state) {
    // Landing off a car: the existing landing cue and a callout, no score (only authored arena ramps score).
    const landing = this.course.worldAt(actor.s, actor.lateral), metres = Math.hypot(landing.x - origin.world.x, landing.z - origin.world.z);
    this._callout(`BIG AIR  /  ${Math.round(metres)} m`, 2);
    this.emit({ jumpLanded: { rampId: 'car', lap: origin.lap, distance: +metres.toFixed(1), points: 0 } });
    return;
  }
  if (!arena || actor !== this.state || !origin || origin.lap !== actor.completedLaps + 1 || origin.s < actor.completedLaps * this.course.length) return;
  const key = `${origin.rampId}:lap-${origin.lap}`;
  if (actor.collectedJumps.includes(key)) return;
  const landing = this.course.worldAt(actor.s, actor.lateral), distance = Math.hypot(landing.x - origin.world.x, landing.z - origin.world.z);
  if (distance < 4) return;
  const points = this.course.def.practice ? 0 : Math.min(400, Math.round(distance * 4)) * this.scoreMultiplier;
  actor.collectedJumps.push(key); actor.jumpScore += points; actor.stageStyleScore += points; actor.score += points;
  actor.jumps++; actor.bestJumpMeters = Math.max(actor.bestJumpMeters, +distance.toFixed(1));
  this._callout(`BIG AIR  /  ${Math.round(distance)} m  /  +${points}`, 2.4);
  this.emit({ jumpLanded: { rampId: origin.rampId, lap: origin.lap, distance: +distance.toFixed(1), points } });
}
