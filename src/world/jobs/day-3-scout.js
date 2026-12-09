// DAY-3-SCOUT: the Ash scout on Day 3's well road, the second rider who comes at Bess's tank while the car is away, and
// the bumps on the plate beside the road home (docs/board/cards/DAY-3-SCOUT.md; the design is docs/story/day-3-pace.md,
// "The answer"). Rules and numbers only: the job mode (src/arena/modes/world-job.js) moves the bike and throws its rider,
// and Day 3's road rule (src/world/jobs/day-3-rule.js) counts the second rider and the bumps. Nothing here is saved:
// whether the scout was stopped lives in the day's own state.
import {pathLength, sliceLine} from '../scablands-ways.js';

export const DAY_3_SCOUT = Object.freeze({
  // His post: this far off the well road, level with this many metres of Bess's road from where she starts.
  aside: 220, postAlong: 150,
  // The most he rides to stay level with her (she does 30 km/h).
  paceKmh: 45,
  // The car this close sends him off for the Ash Men's ground, weaving to either side of his line.
  boltMetres: 120, speedKmh: 70, easySpeedKmh: 55, weaveMetres: 12, weaveSeconds: 3,
  // He gets away this far from the car, or once Bess is this close to the turn (about seven seconds, so that Moss's
  // line is heard before the day cuts to the crossing).
  awayMetres: 500, turnMetres: 60,
  // A hit: the car's middle this close and this level with his, the two closing, and the car itself coming at him at
  // this speed or more (a car standing still, or touched by a bike riding into it, does not stop him).
  hitMetres: 3, hitHeight: 3, carClosingMps: 1,
  // A stopped scout's bike rolls on for this long, slowing, then falls on its side.
  rollSeconds: 2.5, fallSeconds: .45, fallLean: 1.35,
  // A scout who got away is taken off the land once this far from the car.
  goneMetres: 700,
  // The second rider: the car more than this far from Bess for this long sends him in at her tank, once. Moss warns as
  // the car first passes the warning distance.
  leaveMetres: 250, leaveSeconds: 5, easyLeaveSeconds: 10, warnMetres: 150,
  // He comes out of the plain this far off her other side, a little ahead of her.
  riderAside: 165, riderAhead: 40,
});

export const DAY_3_PLATE = Object.freeze({bumps: 6});

const mps = kmh => kmh / 3.6;

// Where `path` is `metres` along, and which way it runs there (the game's heading: travel is (sin, cos)).
export function roadPoint(points, metres) {
  const piece = sliceLine(points, Math.max(0, metres), Math.max(0, metres) + 1);
  const a = piece[0], b = piece.at(-1);
  return {x: a.x, z: a.z, heading: Math.atan2(b.x - a.x, b.z - a.z)};
}

// The side a scout or rider stands on: 1 is the right hand of a driver going along the road ((-cos, sin), as
// src/world/jobs/steps/escort.js takes it), -1 the left.
export const sideVector = (heading, side) => ({x: -Math.cos(heading) * side, z: Math.sin(heading) * side});

// The point `aside` metres off the road on `side`, level with `metres` along it.
export function besideRoad(points, metres, side, aside) {
  const at = roadPoint(points, metres), out = sideVector(at.heading, side);
  return {x: at.x + out.x * aside, z: at.z + out.z * aside, heading: at.heading};
}

// He waits on the side of the road that faces the Ash Men's ground (`home`), so that he bolts away from the road and
// not across it. Both sides of the well road are open plain; tools/test-day-3.mjs checks his whole line is clear.
export function scoutSide(points, startAlong, home) {
  const at = roadPoint(points, startAlong + DAY_3_SCOUT.postAlong), right = sideVector(at.heading, 1);
  return (home.x - at.x) * right.x + (home.z - at.z) * right.z >= 0 ? 1 : -1;
}

// The scout's definition on the well road: `points` is Bess's road, `startAlong` where on it she starts, `home` the
// Ash Men's ground he bolts for.
export function day3Scout(points, startAlong, home) {
  const side = scoutSide(points, startAlong, home);
  const post = besideRoad(points, startAlong + DAY_3_SCOUT.postAlong, side, DAY_3_SCOUT.aside);
  return Object.freeze({id: 'day-3-scout', renderCar: 'dusthawk_rally', vehicleLook: 'ash-scout-bike',
    physicsCar: 'falcone_sirena', health: 100, heading: post.heading, side, startAlong,
    start: Object.freeze({id: 'day-3-scout-post', position: Object.freeze({x: post.x, y: 0, z: post.z})}),
    home: Object.freeze({x: home.x, z: home.z}), turnAlong: pathLength(points)});
}

// The second rider, made as src/world/jobs/day-3.js's day3Riders makes the ships road's riders: a gas raid of one that
// no share of the road sets off. Day 3's road rule starts it, and the job mode places him when it does. He is one of Day
// 3's own riders (DAY-3-BRIDGE-FIGHT): hit by the car, he turns on it (src/world/jobs/day-3-riders.js).
export function day3SecondRider(scout) {
  const id = 'day-3-second-rider';
  return {gasRaids: [{id, share: Infinity, side: -scout.side, place: {position: scout.start.position}}],
    gasRaiders: [{id: `${id}-1`, gasRaid: true, raidId: id, raidIndex: 0,
      start: {position: scout.start.position}, stationSide: -scout.side,
      renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 100, turnsOnCar: true}],
    gasRaidCount: 1, secondRider: id};
}

// One tick of the scout's mind. `state` is his last ({phase, clock, line}); `scout` his actor; `bessAlong` how far Bess is
// along her road; `car` the player's car (null when it cannot be seen as near); `easy` the difficulty. Returns his next
// state, where he rides for (`target` and `speed`, or none while he waits), and Moss's lines to say.
export function stepScout(def, state, {scout, bessAlong, car, points, dt, easy}) {
  const S = DAY_3_SCOUT, said = [];
  let next = {phase: 'waiting', clock: 0, ...state};
  if (next.phase === 'stopped') return {state: next, target: null, speed: 0, said};
  const here = scout.position, toCar = car ? Math.hypot(car.x - here.x, car.z - here.z) : Infinity;
  const atTurn = bessAlong >= def.turnAlong - S.turnMetres;
  const boltSpeed = mps(easy ? S.easySpeedKmh : S.speedKmh);
  if (next.phase === 'waiting' && bessAlong >= def.startAlong + S.postAlong) {
    next = {...next, phase: 'pacing'};
    said.push(def.side > 0 ? 'day-3-scout.right' : 'day-3-scout.left', 'day-3-scout.home');
  }
  if ((next.phase === 'waiting' || next.phase === 'pacing') && toCar <= S.boltMetres && !atTurn) {
    const dx = def.home.x - here.x, dz = def.home.z - here.z, length = Math.hypot(dx, dz) || 1;
    next = {...next, phase: 'bolting', clock: 0, chased: true,
      line: {x: here.x, z: here.z, dx: dx / length, dz: dz / length}};
  }
  if ((next.phase === 'bolting' && (toCar >= S.awayMetres || atTurn)) ||
      ((next.phase === 'waiting' || next.phase === 'pacing') && atTurn)) {
    const dx = def.home.x - here.x, dz = def.home.z - here.z, length = Math.hypot(dx, dz) || 1;
    next = {...next, phase: 'away', line: next.line ?? {x: here.x, z: here.z, dx: dx / length, dz: dz / length}};
    said.push('day-3-scout.away');
  }
  if (next.phase === 'waiting') return {state: next, target: null, speed: 0, said};
  if (next.phase === 'pacing') {
    const target = besideRoad(points, Math.max(bessAlong, def.startAlong + S.postAlong), def.side, S.aside);
    return {state: next, target, speed: mps(S.paceKmh), said};
  }
  const line = next.line;
  if (next.phase === 'away') {
    return {state: next, target: {x: here.x + line.dx * 40, z: here.z + line.dz * 40}, speed: boltSpeed, said};
  }
  // Bolting: along his line for the Ash Men's ground, 12 m to one side and then the other, crossing it every 3 s.
  const clock = next.clock + Math.max(0, dt);
  next = {...next, clock};
  const along = (here.x - line.x) * line.dx + (here.z - line.z) * line.dz + boltSpeed * .6;
  const offset = S.weaveMetres * Math.sin(Math.PI * clock / S.weaveSeconds);
  return {state: next, target: {x: line.x + line.dx * along - line.dz * offset, z: line.z + line.dz * along + line.dx * offset},
    speed: boltSpeed, said};
}

// The rule the Everburn job's scout uses (src/arena/modes/world-job.js, step.scout): the car's middle within 3 m of his
// and level with it, the two closing. On Day 3 the car must also be coming at him itself, so that a bike ridden into a
// car standing still is not stopped by it. Velocities are in metres a second, {x, z}. `reach` is how near the middles
// must be.
export function scoutHitByCar({car, carVelocity, scout, scoutVelocity = {x: 0, z: 0}, reach = DAY_3_SCOUT.hitMetres}) {
  const S = DAY_3_SCOUT;
  const dx = car.x - scout.x, dz = car.z - scout.z, distance = Math.hypot(dx, dz);
  if (!(distance > 0) || distance > reach || Math.abs((car.y ?? 0) - (scout.y ?? 0)) >= S.hitHeight) return false;
  const carToward = -(carVelocity.x * dx + carVelocity.z * dz) / distance;
  const closing = -((carVelocity.x - scoutVelocity.x) * dx + (carVelocity.z - scoutVelocity.z) * dz) / distance;
  return carToward >= S.carClosingMps && closing > 0;
}

// The same rule for a meeting the car's own sweep found (src/sim-contacts.js), which has already slowed the car by the
// time the job reads it: `closingKmh` is how fast the two were closing along the face they met on, as the sweep measured
// it before the knock, and `scoutToward` the bike's own part of that, in metres a second.
export function scoutContactHit({closingKmh, scoutToward}) {
  const closing = closingKmh / 3.6;
  return closing > 0 && closing - scoutToward >= DAY_3_SCOUT.carClosingMps;
}

// A stopped scout's bike, `seconds` after he left it: its speed as a share of the speed it had, and how far it leans.
export function bikeRoll(seconds) {
  const S = DAY_3_SCOUT;
  const speedShare = Math.max(0, 1 - seconds / S.rollSeconds);
  const fall = Math.max(0, Math.min(1, (seconds - S.rollSeconds) / S.fallSeconds));
  return {speedShare, lean: S.fallLean * fall * fall};
}

// The second rider's clock. `state` keeps how long the car has been far from Bess and whether Moss has warned. Returns
// the clock's own part of the next state, whether the rider comes now, and the lines to say.
export function stepSecondRider(state, {carToBess, dt, easy}) {
  const S = DAY_3_SCOUT, said = [];
  if (state.secondRiderCame) return {state: {}, comes: false, said};
  let warned = state.leaveWarned ?? false;
  if (!warned && carToBess > S.warnMetres) { warned = true; said.push('day-3-scout.leaving'); }
  const away = carToBess > S.leaveMetres ? (state.leaveSeconds ?? 0) + Math.max(0, dt) : 0;
  const comes = away >= (easy ? S.easyLeaveSeconds : S.leaveSeconds);
  if (comes) said.push('day-3-scout.second-rider');
  return {state: {leaveWarned: warned, leaveSeconds: away, secondRiderCame: comes}, comes, said};
}

// Where the second rider comes out of the plain when he comes: off Bess's other side from the scout, a little ahead.
export function secondRiderStart(points, bessAlong, side) {
  const S = DAY_3_SCOUT;
  const at = besideRoad(points, bessAlong + S.riderAhead, side, S.riderAside);
  return {x: at.x, z: at.z};
}

// The plate: six bumps spaced evenly along its line, none at either end. A bump takes one unit and never the last one.
export const plateBumpMetres = length => Array.from({length: DAY_3_PLATE.bumps}, (_, index) => length * (index + 1) / (DAY_3_PLATE.bumps + 1));
export const plateBump = gas => gas >= 2 ? gas - 1 : gas;
// The units she comes home with over the plate, from the whole units she carries (Moss's sum).
export const unitsOverPlate = units => units >= 1 ? Math.max(1, units - DAY_3_PLATE.bumps) : units;
