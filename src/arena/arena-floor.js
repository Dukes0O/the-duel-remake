import {DRIVE} from '../config.js';
import {wrapHeading} from '../offroad-physics.js';
import {applySceneryArmorDamage} from '../combat-armor.js';

// Floor rules shared by every car in an arena event (docs/SCRAPDOME.md 2).
// The walls are a smooth solid boundary: a glancing touch slides along the
// wall, a steep hit stops the car, and only a hard hit costs armor.
export const FLOOR_RULES = Object.freeze({
  steepSine: .7, steepSpeedKeep: .2, damageNormalMph: 30, damageCooldownSec: .6,
});

export function worldPose(duel, actor) {
  const frame = duel.course.at(actor.s), at = duel.course.worldAt(actor.s, actor.lateral);
  return {x: at.x, z: at.z, heading: frame.heading + (actor.headingError || 0)};
}

export function floorLimit(duel) {
  return duel.course.def.scrapdome?.floorHalfWidth ?? duel.course.roadHalfWidthAt(0);
}

// A car at the solid boundary cannot receive an outward contact impulse.
// Use the same floor limit and local world normal as native containment.
export function arenaWallNormal(duel, actor) {
  if (!duel.state.arena || Math.abs(actor.lateral) < floorLimit(duel) - 1e-8) return null;
  const side = Math.sign(actor.lateral), heading = duel.course.at(actor.s).heading;
  return {x: side * Math.cos(heading), z: -side * Math.sin(heading)};
}

// BOWL-TOW (insane mode): a thing on the cable, or lying in the stands, is not pulled back onto the floor.
export const liesInStands = (duel, actor) => !!duel.state.bowlTow && !!duel.course.features.bowl &&
  (!!actor.bowlTowed || actor.lateral > duel.course.features.bowl.outside.wall);

// Returns the speed into the wall in mph, or 0 when the car stayed on the floor.
export function containInArena(duel, actor, dt) {
  // The Bowl's trucks meet the physical walls in the subsequent contact sweep.
  if (duel.course.def.scrapdome?.wallBounce && !actor.combatWrecking && actor.kind !== 'junkCar') return 0;
  if (liesInStands(duel, actor)) return 0;
  actor._arenaWallCooldown = Math.max(0, (actor._arenaWallCooldown || 0) - (dt || 0));
  const limit = floorLimit(duel);
  if (!(Math.abs(actor.lateral) > limit)) return 0;
  const outward = Math.sign(actor.lateral);
  const heading = actor.headingError || 0, speed = actor.speedMph || 0;
  const normalMph = Math.max(0, outward * (Math.sin(heading) * speed +
    (actor.pushVelocity || 0) / DRIVE.mphToWorld));
  actor.lateral = outward * limit;
  if (actor.knock && (actor.knock.arenaShove || actor.combatWrecking)) {
    // The solid floor removes an outward free-body velocity too. Keep its
    // tangential component; minimum shove never grants passage through a wall.
    const frame = duel.course.at(actor.s), c = Math.cos(frame.heading), s = Math.sin(frame.heading);
    const normalSpeed = actor.knock.vx * c - actor.knock.vz * s;
    if (outward * normalSpeed > 0) {
      actor.knock.vx -= c * normalSpeed; actor.knock.vz += s * normalSpeed;
    }
  }
  if (outward * (actor.pushVelocity || 0) > 0) actor.pushVelocity = 0;
  if (Math.abs(Math.sin(heading)) > FLOOR_RULES.steepSine) {
    actor.speedMph = speed * FLOOR_RULES.steepSpeedKeep;
  } else if (outward * Math.sin(heading) * Math.sign(speed || 1) > 0) {
    // Slide: keep the along-wall part of the motion and line up with the wall.
    actor.speedMph = speed * Math.abs(Math.cos(heading));
    actor.headingError = wrapHeading(Math.cos(heading) >= 0 ? 0 : Math.PI);
    actor.yawVelocity = 0;
  }
  // An already waiting wreck is contained quietly, without a second hit cue.
  if (actor.kind !== 'junkCar' && !actor.combatWrecking && normalMph > FLOOR_RULES.damageNormalMph && actor._arenaWallCooldown === 0) {
    actor._arenaWallCooldown = FLOOR_RULES.damageCooldownSec;
    applySceneryArmorDamage(duel, actor);
    duel.emit({arenaWallHit: {id: actor === duel.state ? 'player' : actor.arenaId,
      normalMph: Math.round(normalMph)}});
  }
  return normalMph;
}
