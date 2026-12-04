import {carFightEnabled, fightImpact} from './fight-stop.js';
import {makeRng} from './rng.js';
import {burst, point} from './combat-weapons.js';
import {actorBody} from './vehicle-knock.js';
import {scablandsSurfaceHeightAt} from './world/scablands-ground.js';

const COLOURS = [0xffcf46, 0x55eaff, 0xff65c8, 0x99ff66, 0xff864d];
const FLIGHT_LIMIT = 24;

export function raiderFlightNight(state) {
  const world = state.arena?.worldJob;
  const day = world?.open?.partOfDay ?? world?.definition?.open?.partOfDay;
  return !!world?.night2?.night || day === 'dark' || day === 'dusk';
}

function effectRng(duel, raider, number) {
  // A separate stream: a firework cannot change aim, waves, drops or car physics.
  const identity = JSON.stringify([duel.course.seed ?? duel.seed, duel.state.stageIndex,
    raider.ambushKey, raider.id, number]);
  let seed = 0x666c7961;
  for (let n = 0; n < identity.length; n++) seed = Math.imul(seed ^ identity.charCodeAt(n), 16777619);
  return makeRng(seed >>> 0);
}

function tell(duel, cue, at) {
  duel.emit({arenaTell: {id: cue, cue, position: {x: at.x, y: at.y, z: at.z}}});
}

export function raiderImpact(duel) {
  const car = point(duel, duel.state);
  burst(duel.state.combat, {x: car.x, y: car.y, z: car.z}, 'raider-dust');
  burst(duel.state.combat, {x: car.x, y: car.y, z: car.z}, 'raider-smoke');
  tell(duel, 'raider.thump', car);
}

// The mode has already decided defeat and score. This owns only a detached
// figure and effects: removing a wave or resyncing Home Ground cannot reset it.
export function launchRaider(duel, raider, {impact, speedMps, carHit = true} = {}) {
  if (!duel.featureFlags?.enabled('raider-flight')) return null;
  if (raider.launch) return raider.launch;
  const combat = duel.state.combat;
  if (!combat) return null;
  if (carHit && carFightEnabled(duel)) {
    const body = actorBody(duel, duel.state);
    const speed = Math.abs(speedMps ?? Math.hypot(body.vx, body.vz));
    const yaw = Math.hypot(body.vx, body.vz) > .01 ? Math.atan2(body.vx, body.vz) : body.heading;
    const duration = Math.min(1.25, .68 + speed * .024);
    // The initial vertical component is at most 6 m/s; together with the forward motion it stays under 14.
    const forward = Math.min(12.6, speed * 1.5), distance = forward * duration;
    const figure = {id: raider.id, x: raider.x, y: raider.y, z: raider.z, groundY: raider.y,
      yaw, crewId: raider.crewId || 'tusk', brandAsh: !!(raider.brandAsh || raider.riderCrew || raider.footFightKind),
      knockedDown: true, airHeight: 0, flightPose: {pitch: 0, roll: 0, flail: 0}};
    const flight = {bounded: true, ash: figure.brandAsh, figure, x: raider.x, y: raider.y, z: raider.z, yaw,
      dx: Math.sin(yaw) * distance, dz: Math.cos(yaw) * distance, height: duration * Math.min(6, speed * .7) / 4,
      duration, age: 0, landed: false, hidden: false};
    raider.launch = flight;
    const flights = combat.raiderFlights ??= [];
    flights.push(flight);
    if (flights.length > FLIGHT_LIMIT) flights.shift();
    duel.emit({fightImpact: fightImpact({type: 'carEnemyHit', id: raider.id,
      position: {x: raider.x, y: raider.y, z: raider.z}})});
    return flight;
  }
  const rng = effectRng(duel, raider, raider.launchCount ?? 0);
  const rocket = raider.weapon === 'rpg' || raider.weapon === 'rocket' || raider.rocketLauncher === true;
  const seen = carHit && duel.featureFlags.enabled('raider-flight-seen');
  const fireworks = rng.chance(seen || rocket ? 2 / 3 : 1 / 4);
  const night = raiderFlightNight(duel.state);
  const body = actorBody(duel, duel.state);
  const car = point(duel, duel.state);
  const dx = impact?.x ?? body.vx ?? raider.x - car.x;
  const dz = impact?.z ?? body.vz ?? raider.z - car.z;
  const yaw = seen ? body.heading : Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, dz) : raider.yaw || 0;
  const speed = speedMps ?? Math.hypot(body.vx, body.vz);
  let distance = Math.min(80, 40 + Math.max(0, speed) * .8) * (night ? 1.45 : 1);
  let duration = night ? 3.6 : 2.6;
  let shellInterval = .38;
  if (seen) {
    // A moving driver must still be behind the last shell. Bound the metres
    // the car travels before the apex and between the five night shells.
    duration = fireworks ? 2 * Math.min(.95, 12 / Math.max(1, speed)) : 1.65;
    distance = fireworks ? (rocket ? 68 : 82) : (speed + 24) * duration;
    shellInterval = Math.min(.26, 2 / Math.max(1, speed));
    raiderImpact(duel);
  }
  const figure = {x: raider.x, y: raider.y, z: raider.z, yaw, groundY: raider.y,
    crewId: raider.crewId || 'tusk', knockedDown: true, airHeight: 0,
    flightPose: {pitch: 0, roll: 0, flail: 0}};
  const shells = Array.from({length: fireworks ? night ? rng.int(3, 5) : 1 : 0}, (_, index) => ({
    time: duration / 2 + index * shellInterval, dx: index ? rng.range(-4, 4) : 0,
    dy: index ? rng.range(-1, 4) : 0, dz: index ? rng.range(-4, 4) : 0,
    stars: Array.from({length: 24}, () => {
      const angle = rng.range(0, Math.PI * 2), up = rng.range(-.8, .95), velocity = rng.range(7, 14);
      const horizontal = Math.sqrt(1 - up * up) * velocity;
      return {vx: Math.sin(angle) * horizontal, vy: up * velocity, vz: Math.cos(angle) * horizontal,
        colour: rng.pick(COLOURS), x: 0, y: 0, z: 0, fade: 1};
    }),
  }));
  const flight = {figure, x: raider.x, y: raider.y, z: raider.z, yaw,
    dx: !seen && fireworks && rocket ? 0 : Math.sin(yaw) * distance,
    dz: !seen && fireworks && rocket ? 0 : Math.cos(yaw) * distance,
    ...(seen ? {seen: true} : {}),
    height: seen ? (fireworks && rocket ? 7 : 3) + rng.range(0, 1) : (night ? 30 : 20) + rng.range(0, 6), duration, age: 0,
    fireworks, night, shells, fired: 0, smokeAt: .12, landed: false, hidden: false};
  raider.launch = flight;
  raider.launchCount = (raider.launchCount ?? 0) + 1;
  const flights = combat.raiderFlights ??= [];
  flights.push(flight);
  if (flights.length > FLIGHT_LIMIT) flights.shift();
  tell(duel, 'raider.launch', figure);
  duel._callout?.('RAIDER DOWN / +STYLE', 1.2);
  return flight;
}

function poseAt(duel, flight, age) {
  const t = Math.min(1, age / flight.duration);
  const x = flight.x + flight.dx * t, z = flight.z + flight.dz * t;
  const ground = duel.course.def.scablands ? scablandsSurfaceHeightAt(x, z)
    : (() => { const at = duel.course.nearest(x, z); return duel.course.groundAt(at.s, at.lateral).y; })();
  // Interpolate the two ground levels, so a hillside landing is still grounded.
  const endX = flight.x + flight.dx, endZ = flight.z + flight.dz;
  const end = duel.course.def.scablands ? scablandsSurfaceHeightAt(endX, endZ)
    : (() => { const at = duel.course.nearest(endX, endZ); return duel.course.groundAt(at.s, at.lateral).y; })();
  const bounce = age > flight.duration ? Math.max(0, 1 - (age - flight.duration) / .5) : 0;
  const lift = age > flight.duration ? Math.sin(bounce * Math.PI) * 1.6 : 4 * flight.height * t * (1 - t);
  return {x, y: flight.y + (end - flight.y) * t + lift, z, groundY: ground,
    airHeight: Math.max(0, lift)};
}

export function stepRaiderFlights(duel, dt) {
  if (!(dt > 0)) return;
  const combat = duel.state.combat;
  // A race in which no raider has flown keeps the state it had before raider-flight (the replay fingerprints).
  if (!combat?.raiderFlights) return;
  for (const flight of combat.raiderFlights) {
    if (flight.finished) continue;
    if (flight.bounded) {
      flight.age = Math.min(flight.duration, flight.age + dt);
      Object.assign(flight.figure, poseAt(duel, flight, flight.age));
      const share = flight.age / flight.duration;
      Object.assign(flight.figure.flightPose, {pitch: -1.45 * share, roll: .32 * Math.sin(share * Math.PI),
        flail: .55 * Math.sin(share * Math.PI)});
      if (share >= 1) {
        flight.hidden = flight.ash;
        flight.finished = flight.landed = true;
        flight.landedAt = duel.state.arena?.worldJob?.clockSec ?? duel.state.stageTimeSec;
        burst(combat, {x: flight.figure.x, y: flight.figure.y, z: flight.figure.z}, flight.ash ? 'fight-ash' : 'raider-dust');
      }
      continue;
    }
    const end = flight.fireworks ? flight.duration / 2 : flight.duration + (flight.seen ? 0 : .5);
    flight.age += dt;
    Object.assign(flight.figure, poseAt(duel, flight, Math.min(flight.age, end)));
    const pose = flight.figure.flightPose;
    pose.pitch = flight.age < flight.duration ? flight.age * 8 : -Math.PI / 2;
    pose.roll = flight.age < flight.duration ? Math.sin(flight.age * 6) * .7 : 0;
    pose.flail = flight.age < flight.duration ? Math.sin(flight.age * 19) : 0;
    while (flight.smokeAt <= Math.min(flight.age, end) && !flight.hidden) {
      const at = poseAt(duel, flight, flight.smokeAt);
      // Skip expired trail samples when a headless caller advances a large dt.
      if (flight.age - flight.smokeAt < 1.4) burst(combat, {...at, age: 0}, 'raider-smoke');
      flight.smokeAt += .12;
    }
    while (flight.fired < flight.shells.length && flight.age >= flight.shells[flight.fired].time) {
      const shell = flight.shells[flight.fired++], apex = poseAt(duel, flight, flight.duration / 2);
      const at = {x: apex.x + shell.dx, y: apex.y + shell.dy, z: apex.z + shell.dz};
      burst(combat, {...at, stars: shell.stars}, 'raider-fireworks');
      combat.bursts.at(-1).age = flight.age - shell.time;
      tell(duel, 'raider.fireworks', at);
      flight.hidden = true;
    }
    // A seen tumble lands in the same dust and thud, which covers the figure leaving the picture.
    if (!flight.fireworks && flight.age >= flight.duration && !flight.landed) {
      flight.landed = true;
      const at = poseAt(duel, flight, flight.duration);
      burst(combat, at, 'raider-dust');
      tell(duel, 'raider.down', at);
    }
    if (!flight.fireworks && flight.age >= end) {
      flight.finished = true;
      if (flight.seen) flight.hidden = true;
      delete flight.figure.flightPose;
    }
  }
  combat.raiderFlights = combat.raiderFlights.filter(flight => flight.fireworks
    ? flight.fired < flight.shells.length : !flight.hidden);
  // All particle positions and fading are simulation-owned, including on replay.
  for (const b of combat.bursts ?? []) if (b.kind === 'raider-fireworks') for (const star of b.stars) {
    star.x = star.vx * b.age; star.y = star.vy * b.age - 3 * b.age * b.age;
    star.z = star.vz * b.age; star.fade = Math.max(0, 1 - b.age / 1.4);
  }
}
