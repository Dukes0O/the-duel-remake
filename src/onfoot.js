import {sweepObstacle} from './collision.js';
import {nearestFreeWalkPoint, SOLID_GRID} from './world/scablands-solids.js';
import {deckFloorHeightAt} from './world/deck-plates.js';
import {scablandsInteriorAt} from './world/scablands-ground.js';
import {stepNight1WalkPeople} from './world/jobs/night-1-walk.js';

export const FIGHTER_STEP_SECONDS = 1 / 120;
export const FIGHTER_RULES = Object.freeze({
  walkMetersPerSecond: 4.5,
  sprintMetersPerSecond: 7.5,
  // HOME-GROUND-1: the third speed, far too fast, that a burst gives for three seconds (src/world/open/parts/home.js).
  burstMetersPerSecond: 15,
  // Keyboard turning, like steering a car: A/D and the left and right arrows.
  turnRadiansPerSecond: 2.4,
  jumpMeters: 1.1,
  gravity: 9.8,
  maximumSlopeDegrees: 40,
  carRangeMeters: 150,
  maximumHealth: 100,
  knockdownSeconds: 3,
  carKnockdownKph: 30,
  radius: .34,
  height: 1.7,
  seaLevel: -15,
  arenaLateralLimit: 21.15,
});

const T = FIGHTER_RULES;
const MAX_GRADE = Math.tan(T.maximumSlopeDegrees * Math.PI / 180);
const JUMP_SPEED = Math.sqrt(2 * T.gravity * T.jumpMeters);
const BODY = {halfWidth: T.radius, halfLength: T.radius, height: T.height};
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

function carPoint(course, car) {
  if (!car || !Number.isFinite(car.s) || !Number.isFinite(car.lateral))
    throw new Error('Fighter needs a car with finite course coordinates.');
  return course.groundAt(car.s, car.lateral, course.def?.scablands ? car.groundHeight : undefined);
}

function fighterGroundAt(course,car,s,lateral,feet) {
  const point = course.groundAt(s,lateral,feet);
  const y = car?.arena?.worldJob?.solidGrid?.walking?.crossingGroundAt?.(point.x,point.z,feet);
  return y == null ? point : {...point,y};
}

function nearbyObstacles(course, car, fromS, toS, from, to) {
  const obstacles = course.obstaclesNear(fromS, toS);
  // The Scablands' solids are found by a grid by world position (SCABLANDS-LAND round 4, slice 2b): a person cannot walk through a building.
  if (!course.def?.scablands) return obstacles;
  const grid = car.arena?.worldJob?.solidGrid ?? course.solidGrid ?? SOLID_GRID;
  return [...obstacles, ...(grid.walking ?? grid).near(from.x, from.z, to.x, to.z, 3)];
}

function blockedByScenery(course, car, from, to, fromS, toS, walkingOut = false) {
  let earliest = null;
  for (const obstacle of nearbyObstacles(course, car, fromS, toS, from, to)) {
    const body = course.def?.scablands && obstacle.verticalClearance
      ? {...BODY, height: obstacle.kind === 'walk-cell' ? 2 : 2.5} : BODY;
    const hit = sweepObstacle(from, to, obstacle, 0, body);
    if (walkingOut && hit?.inside) {
      const before = sweepObstacle(from,from,obstacle,0,body);
      const after = sweepObstacle(to,to,obstacle,0,body);
      // Only reduce overlap with the material already around the fighter.
      // Contacts with newly reached obstacles still block on their near face.
      if (!before) {
        if (!earliest || hit.t < earliest.t) earliest = hit;
        continue;
      }
      const away = (to.x-from.x)*before.nx + (to.z-from.z)*before.nz >= 0;
      const centreInside = !away && sweepObstacle(from,from,obstacle,0,{halfWidth:0,halfLength:0,height:body.height})?.inside;
      if ((away || centreInside) && (!after || after.penetration < before.penetration-1e-8)) continue;
    }
    if (hit && (!earliest || hit.t < earliest.t)) earliest = hit;
  }
  return earliest;
}

function allowedGround(course, point, car, {arena = course.def?.arena === true} = {}) {
  if (point.y <= T.seaLevel) return false;
  if (course.def?.scablands) return Math.abs(point.x) <= course.def.scablands.halfWidth && Math.abs(point.z) <= course.def.scablands.halfDepth;
  if (arena) return Math.abs(point.lateral) <= (course.def?.venue === true
    ? course.def.scrapdome.wallOffset - T.radius : T.arenaLateralLimit);
  const anchor = carPoint(course, car);
  if (Math.hypot(point.x - anchor.x, point.z - anchor.z) <=
      T.carRangeMeters + 1e-8) return true;
  // Boarding may carry the fighter beyond the parked car's walking range.
  // The landing anchors a second bounded area that overlaps the route home.
  const landing = car.fighter?.boardingAnchor;
  return !!landing && Math.hypot(point.x - landing.x,
    point.z - landing.z) <= T.carRangeMeters + 1e-8;
}

function besideCar(course, car, requireClear = false) {
  // Every candidate is a fixed course-relative position. The first free,
  // dry position wins, so respawn never depends on frame order or randomness.
  const offsets = [[0,3],[0,-3],[-3,0],[3,0],[-2.2,2.2],[-2.2,-2.2],[2.2,2.2],[2.2,-2.2]];
  if (requireClear) for (const r of [6,12,24,48,96]) offsets.push([0,r],[0,-r],[-r,0],[r,0],[-r,r],[r,-r],[-r,-r],[r,r]);
  for (const [ds, dl] of offsets) {
    const s = car.s + ds, lateral = car.lateral + dl;
    const point = fighterGroundAt(course,car,s, lateral, course.def?.scablands ? car.groundHeight : undefined);
    const projected = {...point, s, lateral};
    if (!allowedGround(course, projected, car)) continue;
    if (!blockedByScenery(course, car, point, point, s, s)) return projected;
  }
  if (requireClear) return null;
  // A car can be parked in a dense obstacle field. FOOT-02 can choose a
  // broader safe-reset site; this local fallback still stays by that car.
  const point = carPoint(course, car);
  return {...point, s: car.s, lateral: car.lateral};
}

export function createFighter(course, car, options = {}) {
  const initial = Number.isFinite(options.s) && Number.isFinite(options.lateral)
    ? {...fighterGroundAt(course,car,options.s, options.lateral, options.height),
      s: options.s, lateral: options.lateral}
    : besideCar(course, car);
  if (!allowedGround(course, initial, car))
    throw new Error('Fighter must start on dry ground inside the car or arena boundary.');
  if (blockedByScenery(course, car, initial, initial, initial.s, initial.s))
    throw new Error('Fighter cannot start inside solid scenery.');
  return {
    x: initial.x, y: initial.y, z: initial.z,
    s: initial.s, lateral: initial.lateral, groundY: initial.y,
    yaw: options.yaw ?? initial.heading, pitch: 0,
    airHeight: 0, verticalSpeed: 0, jumpHeld: false,
    health: T.maximumHealth, maxHealth: T.maximumHealth,
    knockedDown: false, knockdownRemaining: 0,
    respawns: 0, contacts: 0, slopeStops: 0, boundaryStops: 0,
    steps: 0, speed: 0,
  };
}

export function knockdownFighter(fighter) {
  fighter.speed = 0;
  fighter.locomotion = 'idle';
  if (fighter.knockedDown) return false;
  fighter.health = 0;
  fighter.knockedDown = true;
  fighter.knockdownRemaining = T.knockdownSeconds;
  fighter.knockdownDuration = T.knockdownSeconds;
  fighter.verticalSpeed = 0;
  fighter.airHeight = 0;
  fighter.y = fighter.groundY;
  return true;
}

export function damageFighter(fighter, amount) {
  if (fighter.knockedDown || !Number.isFinite(amount) || amount <= 0) return false;
  amount *= 1 - .5 * clamp(fighter.homeIronStrength || 0, 0, 1);
  fighter.health = Math.max(0, fighter.health - amount);
  if (fighter.health === 0) knockdownFighter(fighter);
  return true;
}

export function strikeFighterWithCar(fighter, speedKph) {
  return Number.isFinite(speedKph) && Math.abs(speedKph) > T.carKnockdownKph
    ? fighter.homeIronStrength > 0 ? damageFighter(fighter, fighter.maxHealth || T.maximumHealth) : knockdownFighter(fighter) : false;
}

export function respawnFighter(course, car, fighter, point = besideCar(course, car)) {
  Object.assign(fighter, {x: point.x, y: point.y, z: point.z,
    s: point.s, lateral: point.lateral, groundY: point.y,
    yaw: point.heading, pitch: 0, airHeight: 0, verticalSpeed: 0,
    jumpHeld: false, health: fighter.maxHealth || T.maximumHealth,
    knockedDown: false,
    knockdownRemaining: 0, speed: 0});
  delete fighter.boardingAnchor;
  fighter.respawns++;
  return fighter;
}

function attemptMovement(course, car, fighter, dx, dz, feetY, airborne, platforms, walkingOut) {
  if (!dx && !dz) return {moved: false};
  const x = fighter.x + dx, z = fighter.z + dz;
  const nearest = course.nearest(x, z, fighter.s);
  const ground = fighterGroundAt(course,car,nearest.s, nearest.lateral,
    course.def?.scablands || course.groundTunnels ? feetY : undefined);
  if (course.def?.scablands) {
    const interior = scablandsInteriorAt(x, z, fighter.groundY);
    if (interior) {
      const body = scablandsInteriorAt(x, z, fighter.groundY, T.radius);
      if (!body || body.floor + T.height > body.ceiling ||
          (airborne && feetY + T.height > body.ceiling)) {
        fighter.contacts++;
        return {moved: false};
      }
      ground.y = body.floor;
    }
  }
  // SHIPS-DECKS: a fighter on a still plate (src/world/deck-plates.js) walks on its floor, and a step off its edge drops to the
  // ground, which the job turns into a fall beside the ship. Without `deckPlate` nothing here changes.
  const deckY = fighter.deckPlate ? deckFloorHeightAt(fighter.deckPlate, x, z) : null;
  if (deckY !== null) ground.y = deckY;
  const platformY = deckY === null ? homeFloorAt(platforms, x, z, Math.max(fighter.y, feetY)) : null;
  if (platformY !== null) ground.y = Math.max(ground.y, platformY);
  const floorAt = car.arena?.worldJob?.solidGrid?.walking?.floorAt;
  const siteFloor = floorAt?.(x,z,feetY);
  const previousSiteFloor = floorAt?.(fighter.x,fighter.z,fighter.y);
  if (siteFloor != null) ground.y = Math.max(siteFloor,ground.y);
  // A kerb or the join of two deck planks is a step. Ordinary terrain
  // keeps its grade limit. Stepping off the raised structure is a drop.
  const onStep = (siteFloor != null || previousSiteFloor != null) && Math.abs(ground.y-fighter.groundY) <= .26;
  const offDeck = !!fighter.deckPlate && deckY === null ||
    homeFloorAt(platforms, fighter.x, fighter.z, fighter.y) !== null && platformY === null ||
    previousSiteFloor != null && siteFloor == null && ground.y < previousSiteFloor;
  const candidate = {...ground, s: nearest.s, lateral: nearest.lateral};
  if (!allowedGround(course, candidate, car)) {
    fighter.boundaryStops++;
    return {moved: false};
  }
  const distance = Math.hypot(dx, dz);
  if (!offDeck && ((!airborne && !onStep && Math.abs(ground.y - fighter.groundY) / distance > MAX_GRADE) ||
      (airborne && ground.y > feetY + 1e-8))) {
    fighter.slopeStops++;
    return {moved: false};
  }
  const from = {x: fighter.x, y: fighter.y, z: fighter.z};
  const to = {x, y: airborne ? feetY : ground.y, z};
  const hit = blockedByScenery(course, car, from, to, fighter.s, nearest.s, walkingOut);
  if (hit) {
    fighter.contacts++;
    return {moved: false, hit};
  }
  Object.assign(fighter, {x, z, s: nearest.s, lateral: nearest.lateral,
    groundY: ground.y});
  return {moved: true};
}

// Look and move directions as the player sees them through the camera, which
// faces (sin yaw, cos yaw). Kept separate so a test can check them on screen.
export function applyFootLook(fighter, input) {
  // Mouse right turns right: the camera's right is (-cos yaw, sin yaw).
  fighter.yaw -= (Number(input.lookX) || 0) * .0022;
  fighter.pitch = clamp(fighter.pitch - (Number(input.lookY) || 0) * .0022,
    -1.25, 1.25);
}

function footMovement(yaw, input) {
  const forward = (Number(input.forward) || 0) - (Number(input.back) || 0);
  const right = (Number(input.right) || 0) - (Number(input.left) || 0);
  const length = Math.hypot(forward, right);
  if (!length) return {x: 0, z: 0, length: 0};
  return {x: (Math.sin(yaw) * forward - Math.cos(yaw) * right) / length,
    z: (Math.cos(yaw) * forward + Math.sin(yaw) * right) / length, length};
}

// Unit ground direction, also used to predict where a moving fighter will be.
export function footMoveDirection(yaw, input) {
  const {x, z} = footMovement(yaw, input);
  return {x, z};
}

function footPace(input, length) {
  const walking = T.walkMetersPerSecond;
  // Opposing digital keys cancel. A held key keeps its original walking
  // speed while a stick or pedal can ask for anything up to running pace.
  const hasDigitalMove = (input.forward === true) !== (input.back === true) ||
    (input.left === true) !== (input.right === true);
  if (hasDigitalMove) return walking;
  const amount = Math.min(length, 1);
  if (amount <= .5) return walking * amount * 2;
  if (input.analogRun === false) return walking;
  return walking + (T.sprintMetersPerSecond - walking) * (amount - .5) * 2;
}

function homeFloorAt(platforms, x, z, feetY) {
  let y = null;
  for (const row of platforms ?? []) {
    const dx = x - row.x, dz = z - row.z, c = Math.cos(row.heading), s = Math.sin(row.heading);
    if (Math.abs(dx * c - dz * s) <= row.halfX && Math.abs(dx * s + dz * c) <= row.halfZ &&
        row.y <= feetY + .03) y = Math.max(y ?? -Infinity, row.y);
  }
  return y;
}

const lastClearWalk = new WeakMap();

export function stepFighter(course, car, fighter, input = {}, dt = FIGHTER_STEP_SECONDS) {
  if (!Number.isFinite(dt) || Math.abs(dt - FIGHTER_STEP_SECONDS) > 1e-10)
    throw new Error('Fighter movement needs the fixed 120 Hz simulation step.');
  fighter.steps++;
  fighter.speed = 0;
  fighter.locomotion = 'idle';
  if (fighter.knockedDown) {
    fighter.knockdownRemaining = fighter.knockdownRemaining <= dt + 1e-9
      ? 0 : fighter.knockdownRemaining - dt;
    if (fighter.knockdownRemaining === 0) respawnFighter(course, car, fighter);
    return fighter;
  }

  const walking = car.arena?.worldJob?.solidGrid?.walking;
  let walkingOut = false;
  if (walking) {
    const prior = lastClearWalk.get(fighter);
    const approach = prior && Math.hypot(fighter.x-prior.x,fighter.z-prior.z)<.5 && (prior.dx || prior.dz) ? prior : null;
    const free = nearestFreeWalkPoint(walking, fighter, T.radius, undefined, undefined, approach);
    if (free !== null) {
      let point;
      if (free) {
        const at = course.nearest(free.x,free.z,fighter.s);
        const ground = fighterGroundAt(course,car,at.s,at.lateral,fighter.groundY);
        const proposed = {...ground, x:free.x, z:free.z, s:at.s, lateral:at.lateral};
        if (allowedGround(course,proposed,car) && nearestFreeWalkPoint(walking,proposed,T.radius) === null) point = proposed;
      }
      if (!point) {
        walkingOut = !!(input.forward || input.back || input.left || input.right);
        if (!walkingOut && prior) {
          const ground = fighterGroundAt(course,car,prior.s,prior.lateral,prior.y);
          const previous = {...prior,y:ground.y};
          if (Math.abs(previous.y-prior.y)<.6 && allowedGround(course,previous,car) &&
              nearestFreeWalkPoint(walking,previous,T.radius)===null) point = previous;
        }
        if (!point && !walkingOut) {
          const byCar = besideCar(course,car,true);
          if (byCar) return respawnFighter(course,car,fighter,byCar);
          // No known safe destination: keep ordinary input active and retry
          // next tick (a temporary obstacle may have opened by then).
        }
      }
      if (point) Object.assign(fighter,{x:point.x,y:point.y,z:point.z,s:point.s,lateral:point.lateral,
        groundY:point.y,airHeight:0,verticalSpeed:0});
    }
    if (free === null && !fighter.airHeight && !fighter.verticalSpeed) {
      const record = prior ?? {dx:0,dz:0};
      if (prior && (fighter.x!==prior.x || fighter.z!==prior.z)) {
        record.dx = fighter.x-prior.x; record.dz = fighter.z-prior.z;
      }
      Object.assign(record,{x:fighter.x,y:fighter.y,z:fighter.z,s:fighter.s,lateral:fighter.lateral});
      lastClearWalk.set(fighter,record);
    }
  }
  const startX = fighter.x, startZ = fighter.z;
  applyFootLook(fighter, input);
  // Keyboard turn: right lowers yaw, the same way as mouse right.
  fighter.yaw += ((input.turnLeft ? 1 : 0) - (input.turnRight ? 1 : 0)) *
    T.turnRadiansPerSecond * dt;
  if (input.jump && !fighter.jumpHeld && fighter.airHeight === 0) {
    fighter.verticalSpeed = input.homeJumpMeters > T.jumpMeters ? Math.sqrt(2 * T.gravity * input.homeJumpMeters) : JUMP_SPEED;
    if (input.homeLeapStrength > 0 && input.forward) fighter.homeLeap = input.homeLeapStrength;
    else delete fighter.homeLeap;
  }
  fighter.jumpHeld = !!input.jump;

  const homeFloor = !fighter.deckPlate ? homeFloorAt(input.homePlatforms, fighter.x, fighter.z, fighter.y) : null;
  if (homeFloor !== null) {
    const surface = fighterGroundAt(course,car,fighter.s, fighter.lateral, fighter.y).y;
    fighter.groundY = Math.max(surface, homeFloor);
    fighter.airHeight = Math.max(0, fighter.y - fighter.groundY);
  }
  let airborne = fighter.verticalSpeed !== 0 || fighter.airHeight > 0;
  let feetY = fighter.y;
  if (airborne) {
    feetY += fighter.verticalSpeed * dt;
    fighter.verticalSpeed -= T.gravity * dt;
    const interior = course.def?.scablands && scablandsInteriorAt(fighter.x, fighter.z, fighter.groundY, T.radius);
    if (interior && feetY + T.height > interior.ceiling) {
      feetY = Math.max(fighter.groundY, interior.ceiling - T.height);
      fighter.verticalSpeed = Math.min(0, fighter.verticalSpeed);
    }
  }

  const move = footMovement(fighter.yaw, input);
  const pace = footPace(input, move.length);
  const job = car.arena?.worldJob;
  if (walking && fighter === car.fighter && (job.night1 || job.night2 || job.solidGrid.inWalkingTown?.(fighter)))
    stepNight1WalkPeople(job.solidGrid, fighter, move, T.radius, dt, !job.night1 && job.storyPeople,
      job.taserStun?.until > car.stageTimeSec ? job.taserStun.id : undefined);
  if (move.length) {
    const longLeap = airborne && input.homeLeapStrength > 0 ? Math.min(fighter.homeLeap || 0, input.homeLeapStrength) : 0;
    let speed = pace * (input.walkScale ?? 1);
    if (longLeap) speed = T.burstMetersPerSecond + 5 * longLeap;
    else if (input.burst) speed = T.sprintMetersPerSecond +
      (T.burstMetersPerSecond - T.sprintMetersPerSecond) * (input.burstStrength ?? 1);
    else if (input.sprint) speed = T.sprintMetersPerSecond * (fighter.sprintMultiplier || 1);
    const fuelRun = car.arena?.mode === 'fuel-run' &&
      car.arena.participants.find(p => p.id === 'player')?.fuelCanisterId;
    const distance = speed * (fuelRun ? .7 : 1) * dt;
    const dx = move.x * distance, dz = move.z * distance;
    const result = attemptMovement(course, car, fighter, dx, dz, feetY, airborne, input.homePlatforms, walkingOut);
    if (result.hit) {
      const into = dx * result.hit.nx + dz * result.hit.nz;
      if (into < 0) attemptMovement(course, car, fighter,
        dx - into * result.hit.nx, dz - into * result.hit.nz, feetY, airborne, input.homePlatforms, walkingOut);
    }
  }

  if (airborne && feetY > fighter.groundY) {
    fighter.y = feetY;
    fighter.airHeight = feetY - fighter.groundY;
  } else {
    fighter.y = fighter.groundY;
    fighter.airHeight = 0;
    fighter.verticalSpeed = 0;
  }
  // Observed planar movement from this fixed step, including collision sliding.
  fighter.speed = Math.hypot(fighter.x - startX, fighter.z - startZ) / dt;
  const running = input.sprint || input.burst || pace > T.walkMetersPerSecond;
  fighter.locomotion = fighter.speed > .01 ? (running ? 'sprint' : 'walk') : 'idle';
  return fighter;
}
