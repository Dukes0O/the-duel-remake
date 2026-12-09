// BOWL-MISSILE, insane mode only: the missile of Last Truck Rolling: its sight, the lock, the flight and what it does
// where it bursts. Fixed step, from state and inputs alone: no DOM, graphics or storage. The sight's two angles and
// the count of clicks are inputs, so a fight with missiles replays from its seed and inputs.
import {makeRng} from '../rng.js';
import {worldPose} from '../arena/arena-floor.js';
import {combatOwnerId} from '../combat-teams.js';
import {BOWL_FLOOR, BOWL_STADIUM} from './bowl-course.js';
import {truckPoint} from './bowl-hook.js';
import {outsideGateAt} from './bowl-outside.js';
import {bowlHealthLoss, showMotion} from './bowl-weapons.js';
import {queueReplay} from './bowl-replay.js';

const DEG = Math.PI / 180;
export const MISSILE_RULES = Object.freeze({
  // How far the mouse can turn the sight from the nose, and the ring, hold and reach of the lock.
  yaw: 70 * DEG, down: -5 * DEG, up: 30 * DEG, ring: 4 * DEG, hold: 8 * DEG, range: 90,
  lockSeconds: Object.freeze({easy: .5, medium: .8, hard: 1.1}),
  dodgeChance: Object.freeze({easy: 0, medium: .25, hard: .5}), dodgeAt: 20,
  speed: 40, turn: 120 * DEG, climb: 3, climbPitch: 18 * DEG, loadSeconds: 6, lifeSeconds: 3,
  hitRadius: 2.4, damage: .25, throwHeight: 2, smokeSeconds: 2, blast: 3, blastPush: 7,
  // Half of a show truck's speed on this floor while the sight is up.
  topMph: 25, dragMphPerSec: 40, roof: 2.9,
  // The sight's lens, in degrees of the screen's height.
  fov: 55,
});
// Sounds the game already has, until the Show Night sound card records the missile's own.
export const MISSILE_CUES = Object.freeze({sight: 'bowl.missile.sight', seek: 'bowl.missile.seek', lock: 'bowl.missile.lock',
  fire: 'bowl.missile.fire', fly: 'bowl.missile.fly', hit: 'bowl.missile.hit', miss: 'bowl.missile.miss',
  loaded: 'bowl.missile.loaded'});

const clamp = (value, least, most) => Math.max(least, Math.min(most, Number.isFinite(value) ? value : 0));
const newMissile = shots => ({sight: false, yaw: 0, pitch: 0, target: null, progress: 0, locked: false, load: 0, shots,
  fired: 0, range: null, tick: 0, origin: null, aim: null, flight: null, burst: null});

// The roof tube: the sight looks from here, and the missile leaves here.
export function missileMuzzle(duel) {
  const at = truckPoint(duel.course, duel.state);
  return {x: at.x, y: at.y - 1.15 + MISSILE_RULES.roof, z: at.z, heading: at.heading};
}
// Which way the sight looks: yaw to the driver's right of the nose, pitch up.
export function sightDirection(heading, yaw, pitch) {
  const turned = heading - yaw;
  return {x: Math.sin(turned) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(turned) * Math.cos(pitch)};
}

function insideProp(state, prop, point) {
  const dx = point.x - prop.x, dz = point.z - prop.z;
  if (dx * dx + dz * dz > 36) return false;
  const sin = Math.sin(prop.heading ?? 0), cos = Math.cos(prop.heading ?? 0);
  const top = prop.y + (prop.height ?? 1.3) * (state.crushedProps.includes(prop.id) ? .5 : 1);
  return Math.abs(dx * cos - dz * sin) <= prop.halfX && Math.abs(dx * sin + dz * cos) <= prop.halfZ &&
    point.y >= prop.y && point.y <= top;
}

// Whether the point is inside something that stops a missile: the ground and stands, the Spine, the stand wall, or a
// car or bus on the floor.
export function missileBlocked(duel, point, hint) {
  const course = duel.course, {s, lateral} = course.nearest(point.x, point.z, hint);
  if (lateral < -(BOWL_FLOOR.wallOffset - .5)) return point.y < BOWL_STADIUM.spineHeight;
  if (point.y <= course.groundAt(s, lateral).y) return true;
  const outside = course.features.bowl.outside;
  if (Math.abs(lateral - outside.wall) < .5 && !outsideGateAt(outside, course.phase(s)) &&
      point.y < course.groundAt(s, outside.wall - 1).y + BOWL_STADIUM.wallHeight) return true;
  return course.features.crushables.some(prop => insideProp(duel.state, prop, point));
}

// The rivals still in the fight, with where each one's body is now.
function rivals(duel) {
  const state = duel.state, entries = state.bowlNight.event.rivals ?? [];
  return state.opponents.flatMap((truck, index) => entries[index] && !entries[index].out && !truck.combatWrecking
    ? [{index, truck, id: entries[index].id, at: truckPoint(duel.course, truck)}] : []);
}

function offSight(from, direction, point) {
  const x = point.x - from.x, y = point.y - from.y, z = point.z - from.z, distance = Math.hypot(x, y, z);
  return {distance, angle: distance > 1e-6
    ? Math.acos(clamp((x * direction.x + y * direction.y + z * direction.z) / distance, -1, 1)) : 0};
}

// The distance to what is under the cross hairs: a rival, or the first solid, and the sight's reach for open sky.
export function missileRange(duel, from, direction) {
  const targets = rivals(duel);
  for (let d = 2; d <= MISSILE_RULES.range; d += 1) {
    const point = {x: from.x + direction.x * d, y: from.y + direction.y * d, z: from.z + direction.z * d};
    if (targets.some(({at}) => Math.hypot(point.x - at.x, point.y - at.y, point.z - at.z) < 2)) return d;
    if (missileBlocked(duel, point, duel.state.s)) return d;
  }
  return MISSILE_RULES.range;
}

function emit(duel, phase, facts = {}) {
  duel.emit({bowlMissile: {phase, ...facts}, bowlMissileCue: MISSILE_CUES[phase]});
}

function stepLock(duel, night, missile, from, direction, dt) {
  const targets = rivals(duel);
  const seen = target => ({...target, ...offSight(from, direction, target.at)});
  let held = targets.find(target => target.index === missile.target);
  if (held) {
    const off = seen(held);
    if (off.angle > MISSILE_RULES.hold || off.distance > MISSILE_RULES.range) held = null;
  }
  if (!held) {
    Object.assign(missile, {target: null, progress: 0, locked: false});
    held = targets.map(seen).filter(off => off.angle <= MISSILE_RULES.ring && off.distance <= MISSILE_RULES.range)
      .sort((a, b) => a.angle - b.angle)[0];
    if (!held) return;
    missile.target = held.index;
    emit(duel, 'seek', {to: held.id, at: night.clock});
  }
  if (missile.locked) return;
  missile.progress += dt;
  if (missile.progress + 1e-8 < (MISSILE_RULES.lockSeconds[night.cpuDifficulty] ?? MISSILE_RULES.lockSeconds.medium)) return;
  missile.locked = true;
  emit(duel, 'lock', {to: held.id, at: night.clock});
}

function fire(duel, night, missile, from, direction) {
  const shot = ++missile.fired, target = missile.locked ? missile.target : null;
  const rng = makeRng((night.start?.seed ?? 1989) * 31 + night.night * 997 + shot * 7919);
  const range = target == null ? missileRange(duel, from, direction) : null;
  // Locked, it leaves the tube nose up and curves onto its truck.
  const up = Math.min(MISSILE_RULES.up + MISSILE_RULES.climbPitch, Math.asin(direction.y) + MISSILE_RULES.climbPitch);
  const flat = Math.hypot(direction.x, direction.z) || 1;
  const heading = {x: direction.x / flat * Math.cos(up), y: Math.sin(up), z: direction.z / flat * Math.cos(up)};
  const start = {x: from.x, y: from.y, z: from.z};
  missile.flight = {...start, from: start, line: direction, velocity: target == null ? direction : heading, range,
    target, launchAt: night.clock, aimedAt: null, age: 0, travelled: 0, dodgeRoll: rng.float(), dodgeSide: rng.chance(.5) ? 1 : -1,
    asked: false, dodged: null, s: duel.state.s};
  Object.assign(missile, {load: MISSILE_RULES.loadSeconds, target: null, progress: 0, locked: false});
  emit(duel, 'fire', {from: start, at: night.clock, to: target == null ? null : night.event.rivals[target].id});
  duel.emit({bowlMissileCue: MISSILE_CUES.fly}); // the round's own rush through the air
}

// Turns a unit direction towards another by at most `most` radians.
function turnTowards(from, to, most) {
  const dot = clamp(from.x * to.x + from.y * to.y + from.z * to.z, -1, 1), angle = Math.acos(dot);
  if (angle <= most || angle < 1e-6) return to;
  const t = most / angle, sin = Math.sin(angle);
  const a = Math.sin((1 - t) * angle) / sin, b = Math.sin(t * angle) / sin;
  return {x: from.x * a + to.x * b, y: from.y * a + to.y * b, z: from.z * a + to.z * b};
}

function moveFlight(duel, night, flight, dt) {
  flight.age += dt;
  flight.travelled += MISSILE_RULES.speed * dt;
  const target = flight.target == null ? null : rivals(duel).find(entry => entry.index === flight.target);
  if (flight.target == null && flight.range != null) {
    // Unlocked: straight to what was under the cross hairs, arching up out of the tube and back onto that line.
    const u = Math.min(1, flight.travelled / flight.range);
    const arch = Math.min(MISSILE_RULES.climb, flight.range * .06) * Math.sin(Math.PI * u);
    flight.x = flight.from.x + flight.line.x * flight.travelled;
    flight.y = flight.from.y + flight.line.y * flight.travelled + arch;
    flight.z = flight.from.z + flight.line.z * flight.travelled;
    return;
  }
  if (target) {
    const x = target.at.x - flight.x, y = target.at.y - flight.y, z = target.at.z - flight.z, d = Math.hypot(x, y, z) || 1;
    if (!flight.asked && d <= MISSILE_RULES.dodgeAt) {
      flight.asked = true;
      if (flight.dodgeRoll < (MISSILE_RULES.dodgeChance[night.cpuDifficulty] ?? 0)) {
        // The rival swerves and the missile loses it, to fly on past.
        flight.dodged = flight.target;
        flight.target = null;
        target.truck.pushVelocity = (target.truck.pushVelocity || 0) + flight.dodgeSide * 9;
      }
    }
    if (flight.target != null) flight.velocity = turnTowards(flight.velocity, {x: x / d, y: y / d, z: z / d}, MISSILE_RULES.turn * dt);
  }
  flight.x += flight.velocity.x * MISSILE_RULES.speed * dt;
  flight.y += flight.velocity.y * MISSILE_RULES.speed * dt;
  flight.z += flight.velocity.z * MISSILE_RULES.speed * dt;
}

// A hit takes a quarter of full health and throws the truck up and round a quarter turn, smoking.
function hit(duel, night, missile, target) {
  const flight = missile.flight, truck = target.truck, at = worldPose(duel, truck);
  const to = {x: flight.x, y: flight.y, z: flight.z};
  bowlHealthLoss(duel, truck, MISSILE_RULES.damage, combatOwnerId(duel, duel.state), 'front');
  const feet = truck._jumpY ?? duel.course.groundAt(truck.s, truck.lateral).y;
  truck.bowlFlight = {x: at.x, z: at.z, y: feet, heading: at.heading, height: MISSILE_RULES.throwHeight, range: 0,
    elapsed: 0, duration: Math.sqrt(8 * MISSILE_RULES.throwHeight / 18), owner: null, side: 'front',
    turn: flight.dodgeSide * Math.PI / 2, from: truck.headingError || 0, missile: true};
  Object.assign(truck, {knock: null, _jumpOrigin: null, airTime: 0, airDistance: 0, airborne: true,
    bowlSmoke: MISSILE_RULES.smokeSeconds});
  missile.burst = {...to, at: night.clock, hit: true};
  missile.flight = null;
  emit(duel, 'hit', {from: flight.from, to, at: night.clock, target: target.id, knockout: truck.armor <= 0,
    distance: flight.travelled, seconds: flight.age});
  // BOWL-REPLAY: this hit may be shown again, a second from now.
  queueReplay(night, {launchAt: flight.launchAt, hitAt: night.clock, from: flight.from, to, target: target.index,
    knockout: truck.armor <= 0});
}

// A miss bursts where it lands: it pushes any truck close by and damages none, the driver's own included.
function miss(duel, night, missile) {
  const flight = missile.flight, to = {x: flight.x, y: flight.y, z: flight.z};
  const burst = duel.course.nearest(to.x, to.z, flight.s);
  for (const truck of [duel.state, ...duel.state.opponents]) {
    const at = truckPoint(duel.course, truck);
    if (Math.hypot(at.x - to.x, at.y - to.y, at.z - to.z) > MISSILE_RULES.blast) continue;
    truck.pushVelocity = (truck.pushVelocity || 0) + (Math.sign(truck.lateral - burst.lateral) || 1) * MISSILE_RULES.blastPush;
  }
  missile.burst = {...to, at: night.clock, hit: false};
  missile.flight = null;
  emit(duel, 'miss', {from: flight.from, to, at: night.clock, distance: flight.travelled});
}

// A truck the hit knocked out finishes its throw: the arena slides a wreck and never steps the show's flight.
function landWrecks(duel, dt) {
  for (const truck of duel.state.opponents)
    if (truck.combatWrecking && truck.bowlFlight?.missile) showMotion(duel, truck, dt, () => {});
}

// One fixed step of Last Truck Rolling, after the show weapons.
export function stepMissile(duel, night, dt) {
  const state = duel.state;
  if (!night.insane || state.bowlWeapon?.kind !== 'missile') return;
  const missile = state.bowlMissile ??= newMissile(state.input.shots ?? 0);
  for (const truck of state.opponents) if (truck.bowlSmoke > 0) truck.bowlSmoke = Math.max(0, truck.bowlSmoke - dt);
  landWrecks(duel, dt);

  const up = !!state.input.sight && !state.combatWrecking;
  if (up && !missile.sight) emit(duel, 'sight', {at: night.clock});
  missile.sight = up;
  missile.yaw = clamp(state.input.sightYaw, -MISSILE_RULES.yaw, MISSILE_RULES.yaw);
  missile.pitch = clamp(state.input.sightPitch, MISSILE_RULES.down, MISSILE_RULES.up);
  const from = missileMuzzle(duel), direction = sightDirection(from.heading, missile.yaw, missile.pitch);
  missile.origin = from;
  missile.aim = direction;

  if (missile.load > 0) {
    missile.load = Math.max(0, missile.load - dt);
    if (missile.load < 1e-8) { missile.load = 0; emit(duel, 'loaded', {at: night.clock}); }
  }
  const shots = state.input.shots ?? 0, clicked = shots > missile.shots;
  missile.shots = shots;
  if (up) {
    if (Math.abs(state.speedMph) > MISSILE_RULES.topMph)
      state.speedMph = Math.sign(state.speedMph) * Math.max(MISSILE_RULES.topMph, Math.abs(state.speedMph) - MISSILE_RULES.dragMphPerSec * dt);
    stepLock(duel, night, missile, from, direction, dt);
    // The range is for the driver's eyes, so a twentieth of a second old is fresh enough.
    if (missile.tick++ % 6 === 0) missile.range = missileRange(duel, from, direction);
    if (clicked && missile.load === 0 && !missile.flight) fire(duel, night, missile, from, direction);
  } else Object.assign(missile, {target: null, progress: 0, locked: false, range: null, tick: 0});

  const flight = missile.flight;
  if (!flight) return;
  moveFlight(duel, night, flight, dt);
  const struck = rivals(duel).find(entry => entry.index !== flight.dodged &&
    Math.hypot(entry.at.x - flight.x, entry.at.y - flight.y, entry.at.z - flight.z) <= MISSILE_RULES.hitRadius);
  if (struck) { hit(duel, night, missile, struck); return; }
  flight.s = duel.course.nearest(flight.x, flight.z, flight.s).s;
  if (missileBlocked(duel, flight, flight.s) || flight.age >= MISSILE_RULES.lifeSeconds) miss(duel, night, missile);
}
