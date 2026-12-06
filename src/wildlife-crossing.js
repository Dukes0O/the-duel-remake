// An animal that crosses the road (card WILD-PLENTY part 2, docs/HELI_WILDLIFE.md section 3.6, Kyle 6 December
// 2026: "We can even periodically have a deer or other animal cross the road requiring us to dodge or hit it").
//
// Unlike every other animal this is a race rule, behind the switch `wildlife-plenty`. A race has one crossing for
// every two minutes of its expected race time (one to three), drawn from the wildlife seed (the course, the play day
// and the race number of that day, src/wildlife.js), never from the race's own generator. Each crossing has its place
// on the road from the plan; it waits there in cover for the player's car, comes out to the verge when the car is
// about 3.6 seconds away, stops a moment and looks at the car, then crosses at a trot or in bounds and runs on into
// cover. A driver who keeps on hits it; one who brakes or steers misses it. A hit knocks it into a heap and costs the
// car speed: about 15% for a medium animal, 35% for a large one. No damage, nothing else in the race changes.
//
// Everything is in the race state (`state.wildCrossing`) and stepped with the race, from its seed and its own
// progress, so a race replayed from its recording (its start options and inputs) meets the same crossing. With the
// switch off the state has no `wildCrossing` and nothing here runs. Pure: no graphics, no storage, no clock.
import {SPECIES, availableSpecies, speciesSize, wildlifeRng, wildlifeSeed, lapClock, createPlacementChecker} from './wildlife.js';
import {APPROVED_MODEL_IDS} from './wildlife-models.js';
import {referenceLap} from './reference-laps.js';
import {CARS, DRIVE} from './config.js';

// Every number of the crossing, once. Metres, seconds, metres a second.
export const CROSSING = Object.freeze({
  secondsEach: 120,          // one crossing for every two minutes of expected race time...
  fewest: 1, most: 3,        // ...at least one, at most three
  quietStart: 15,            // never in the first 15 s of a race...
  quietEnd: 10,              // ...or its last 10 s
  sight: 3,                  // the driver sees it for at least this long, at the car's speed
  lead: 3.6,                 // it comes out when the car is this many seconds away (less only where the straight is shorter)
  paceMargin: 1,             // a place gives 3.6 s of sight at the reference lap's speed there, so 3 s to a car a fifth faster
  minPace: 20,               // and at least at this speed
  cover: 6,                  // it waits in cover this far beyond the road edge, and runs on to as far on the other side
  verge: .8,                 // it stops this far beyond the road edge, looking at the car
  emerge: 5,                 // it comes out of cover at this speed
  speed: 6,                  // it crosses at a trot or in bounds
  look: Object.freeze([.5, 1.5]),  // it looks at the car at least, and at most, this long
  reach: 2.4, crushReach: 3.4,     // a car's middle this close knocks it down (the monster truck's, this close): section 3.5's reach
  jumpClear: 1.2,            // a car this high in the air passes over it
  minSpeed: 10,              // a car slower than this does not bring it out
  loss: Object.freeze({small: .15, medium: .15, large: .35}),   // the share of the car's speed a hit costs (a small one never crosses)
  // How far a hit throws it, as section 3.5 throws each size (src/wildlife-view.js FALLS; a test keeps them equal).
  throw: Object.freeze({small: 4.5, medium: 1.2, large: .3, crushed: 1.2}),
  jolt: Object.freeze({time: .35, medium: .12, large: .24}),  // the camera's jolt for the player's own hit, metres
  eye: 1.2, chest: .9,       // the heights the line of sight runs between
  sightStep: 5, sightMax: 420, sightRoom: 1.5,   // the sight is measured back in 5 m steps; the line may pass 1.5 m beyond the road edge
  startRoom: 60, pitRoom: 60,  // never this close to the start line or a pit lane
  searchStep: .25,           // seconds of reference lap between places tried
  dodgeLook: 90,             // a computer racer plans round an animal this far ahead
  dodgeRoom: .4,             // and keeps this much more than the reach from it
});
// The deer of the species table. A course with deer sends a deer across.
export const CROSSING_DEER = Object.freeze(['white-tailed-deer', 'mule-deer', 'roe-deer', 'red-deer']);
const ACTIVE = new Set(['out', 'looking', 'crossing']);

// The animals that may cross a course: its deer, or else its largest common ground animals. Never a bird, a lake
// animal, a small one or the rare one (only common animals are asked), and only those with an approved model.
export function crossingSpecies(courseId, {approved = APPROVED_MODEL_IDS, night = false} = {}) {
  const rows = availableSpecies(courseId, approved, {night}).common.filter(row => {
    const info = SPECIES[row.species];
    return info?.kind === 'ground' && !info.lake && (info.size === 'medium' || info.size === 'large');
  });
  const deer = rows.filter(row => CROSSING_DEER.includes(row.species));
  if (deer.length) return deer;
  const large = rows.filter(row => SPECIES[row.species].size === 'large');
  return large.length ? large : rows;
}

export const crossingCount = expectedSeconds =>
  Math.max(CROSSING.fewest, Math.min(CROSSING.most, Math.round(expectedSeconds / CROSSING.secondsEach)));

// ---------------------------------------------------------------------------
// Where: a place the driver sees from far enough back, with open ground across
// ---------------------------------------------------------------------------
// Can the driver, at eye height in the middle of the road `back` metres before `s`, see the animal standing on the
// verge on `side`? Every 4 m of the line must pass over the road or its first 1.5 m beyond the edge (trees and walls
// stand further out) and above the ground.
function lineClear(course, s, side, back) {
  const half = course.roadHalfWidthAt(s), lateral = side * (half + CROSSING.verge);
  const target = course.worldAt(s, lateral), eye = course.worldAt(s - back, 0);
  const ty = course.groundAt(s, lateral).y + CROSSING.chest, ey = course.groundAt(s - back, 0).y + CROSSING.eye;
  const length = Math.hypot(target.x - eye.x, target.z - eye.z);
  if (!Number.isFinite(length) || !Number.isFinite(ty) || !Number.isFinite(ey)) return false;
  for (let m = 2; m < length - 1; m += 4) {
    const t = m / length, x = eye.x + (target.x - eye.x) * t, z = eye.z + (target.z - eye.z) * t;
    const n = course.nearest(x, z, s - back + back * t);
    if (Math.abs(n.lateral) > course.roadHalfWidthAt(n.s) + CROSSING.sightRoom) return false;
    if (course.groundAt(n.s, n.lateral).y > ey + (ty - ey) * t - .25) return false;
  }
  return true;
}

// How far back, in metres, the driver can see the animal on the verge at `s` on `side`: the line holds from every
// 5 m step back up to this. At most CROSSING.sightMax (420 m); an open road ends at its start.
export function crossingSight(course, s, side, limit = CROSSING.sightMax) {
  let clear = 0;
  for (let back = CROSSING.sightStep; back <= limit; back += CROSSING.sightStep) {
    if (!course.closed && s - back < 0) break;
    if (!lineClear(course, s, side, back)) break;
    clear = back;
  }
  return clear;
}

// Open ground across the road at `s`: cover an animal may stand in on both sides, and nothing solid (a wall, a rail,
// a building), no water, tunnel, escape road, pit lane or paddock on the way across.
function openAcross(course, checker, s) {
  const lane = course.pitLane;
  if (course.tunnelAt(s) || !course.surfaceAt(s, 0).road) return false;
  if (course.closed && (s < CROSSING.startRoom || s > course.length - CROSSING.startRoom)) return false;
  if (lane && s > lane.entry - CROSSING.pitRoom && s < lane.exit + CROSSING.pitRoom) return false;
  const half = course.roadHalfWidthAt(s);
  for (const sign of [1, -1]) {
    const cover = course.worldAt(s, sign * (half + CROSSING.cover));
    if (!checker.inspect(cover.x, cover.z, {minEdge: CROSSING.cover - 2, maxEdge: CROSSING.cover + 3, verge: true})) return false;
  }
  for (let lateral = -(half + CROSSING.cover); lateral <= half + CROSSING.cover; lateral += .5) {
    if (course.surfaceAt(s, lateral).road) continue;
    const at = course.worldAt(s, lateral);
    if (!checker.inspect(at.x, at.z, {minEdge: -Infinity, maxEdge: Infinity, verge: true})) return false;
  }
  return true;
}

// The reference lap's speed at `s`, metres a second (never below CROSSING.minPace).
function paceAt(clock, s) {
  return Math.max(CROSSING.minPace, 30 / Math.max(.05, clock.timeAt(s + 15) - clock.timeAt(s - 15)));
}

function pickWeighted(rng, rows) {
  let roll = rng.float() * rows.reduce((sum, row) => sum + row.weight, 0);
  for (const row of rows) { roll -= row.weight; if (roll < 0) return row; }
  return rows.at(-1);
}

// ---------------------------------------------------------------------------
// The plan for one race
// ---------------------------------------------------------------------------
// The race's expected time is the reference lap times its laps. Its time from 15 s (and the 3.6 s lead) to 10 s
// before the end is shared out, one share for each crossing; each crossing aims at a seeded moment in the middle of
// its share and takes the nearest place, within the share, where it can be seen in time and has open ground across.
// A share with no such place has no crossing. Never touches the race's generator.
export function planCrossings({course, courseId = course.def.id, playDay, raceNumber, laps = course.def.laps || 1, referenceLap: reference = undefined, approved = APPROVED_MODEL_IDS}) {
  reference ??= referenceLap(courseId, 'fixed') ?? referenceLap(courseId, 'route_a');
  const clock = lapClock(reference, course.length, course.closed);
  const lapsRun = course.closed ? Math.max(1, laps) : 1, expected = clock.lapSeconds * lapsRun;
  const plan = {courseId, playDay, raceNumber, seed: wildlifeSeed(courseId, playDay, raceNumber), expectedSeconds: expected, count: 0, crossings: []};
  const rows = crossingSpecies(courseId, {approved, night: course.def.timeOfDay === 'night'});
  const def = course.def;
  if (!rows.length || def.arena || def.pit || def.bowl || def.saltFlats || def.scablands || def.practice || !course.samples) return plan;
  plan.count = crossingCount(expected);
  const from = CROSSING.quietStart + CROSSING.lead + 1, to = expected - CROSSING.quietEnd - 2;
  if (to <= from) return plan;
  const rng = wildlifeRng(courseId, playDay, raceNumber, 'crossing'), checker = createPlacementChecker(course);
  const share = (to - from) / plan.count;
  // Every crossing draws its numbers first, so one that finds no place never moves the next.
  const draws = Array.from({length: plan.count}, () => ({row: pickWeighted(rng, rows), side: rng.chance(.5) ? 1 : -1, unit: rng.float()}));
  draws.forEach(({row, side, unit}, index) => {
    const low = from + share * index, high = low + share, aim = low + share * (.2 + .6 * unit);
    const at = time => {
      const lap = course.closed ? Math.floor(time / clock.lapSeconds) : 0, s = clock.distanceAt(time - lap * clock.lapSeconds);
      return {s, raceS: lap * course.length + s};
    };
    for (let k = 0; ; k++) {
      const time = aim + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * CROSSING.searchStep;
      if (Math.abs(time - aim) > share / 2) break;
      if (time < low || time > high) continue;
      const place = at(time), need = CROSSING.paceMargin * paceAt(clock, place.s) * CROSSING.lead;
      let found = null, open = null;
      for (const sign of [side, -side]) {
        if (!lineClear(course, place.s, sign, need) || !lineClear(course, place.s, sign, need / 2)) continue;
        open ??= openAcross(course, checker, place.s);   // the same ground for either side
        if (!open) break;
        const clear = crossingSight(course, place.s, sign);
        if (clear < need) continue;
        found = {side: sign, clear};
        break;
      }
      if (!found) continue;
      plan.crossings.push({index, species: row.species, size: speciesSize(row.species), side: found.side, raceS: place.raceS, s: place.s, clear: found.clear});
      break;
    }
  });
  return plan;
}

// ---------------------------------------------------------------------------
// The race: set up, stepped, hit
// ---------------------------------------------------------------------------
export const crossingEnabled = duel => duel.featureFlags?.enabled('wildlife') === true && duel.featureFlags?.enabled('wildlife-plenty') === true;

// The start option `wildlife: {playDay, raceNumber}` (the app gives the day and the race number of that day), or null.
export function crossingRace(option) {
  if (!option || typeof option !== 'object') return null;
  const {playDay, raceNumber} = option;
  return Number.isSafeInteger(playDay) && Number.isSafeInteger(raceNumber) && raceNumber >= 1 ? {playDay, raceNumber} : null;
}

// Called as a stage loads. Only with the switch on, a day and race given, and an ordinary race on a course: never a
// lesson, a practice, an objective event, a Grand Prix weekend with qualifying, Show Night, an arena or a visit.
export function initializeWildCrossing(duel) {
  const s = duel.state;
  delete s.wildCrossing;
  const race = duel._wildlifeRace;
  if (!race || !crossingEnabled(duel) || duel.drivingLesson || s.practice || s.objective || s.qualifying || s.bowlNight || s.arena || s.hiddenRoadVisit) return;
  const plan = planCrossings({course: duel.course, playDay: race.playDay, raceNumber: race.raceNumber, laps: s.lapsTotal});
  s.wildCrossing = {playDay: race.playDay, raceNumber: race.raceNumber, seed: plan.seed, crossings: plan.crossings.map(crossing => ({
    ...crossing, phase: 'waiting', lateral: null, aim: null, look: 0, outAt: null,
    hitBy: null, hitter: null, hitAt: null, crushed: false, restS: null, restLateral: null, push: null,
  }))};
}

const toward = (value, goal, step) => value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);
const circular = (a, b, length) => ((a - b) % length + length * 1.5) % length - length / 2;

// Its place along the road against a car's: race distance for the player and the racers, place on the lap for traffic.
function along(duel, animal, car, lapped) {
  if (!lapped) return car.s - animal.raceS;
  const course = duel.course;
  return course.closed ? circular(course.phase(car.s), animal.s, course.length) : car.s - animal.s;
}

function hitBy(duel, animal, car, {who, index = null, racer = true, crusher = false, lapped = false}) {
  if (!car || !Number.isFinite(car.s) || !Number.isFinite(car.lateral) || (car.airHeight ?? 0) > CROSSING.jumpClear) return false;
  const ds = along(duel, animal, car, lapped), dl = animal.lateral - car.lateral;
  if (Math.hypot(ds, dl) >= (crusher ? CROSSING.crushReach : CROSSING.reach)) return false;
  const s = duel.state, size = animal.size, length = Math.hypot(ds, dl);
  if (racer) car.speedMph *= 1 - (CROSSING.loss[size] ?? CROSSING.loss.medium);
  // Knocked on the way the car pushed it, as far as section 3.5 throws its size.
  const push = length > .01 ? [-ds / length, dl / length] : [1, 0], thrown = crusher ? CROSSING.throw.crushed : CROSSING.throw[size];
  Object.assign(animal, {phase: 'down', hitBy: who, hitter: index, hitAt: s.stageTimeSec, crushed: crusher, push,
    restS: animal.raceS + push[0] * thrown, restLateral: animal.lateral + push[1] * thrown});
  duel.emit({wildlifeCrossingHit: {index: animal.index, species: animal.species, size, by: who, crushed: crusher}});
  return true;
}

function bringOut(duel, animal) {
  const s = duel.state, v = s.speedMph * DRIVE.mphToWorld, ahead = animal.raceS - s.s;
  if (ahead < 0) { animal.phase = 'passed'; return; }
  if (s.onFoot || s.impactTimer > 0 || v < CROSSING.minSpeed) return;
  const half = duel.course.roadHalfWidthAt(animal.s), verge = animal.side * (half + CROSSING.verge);
  const lead = Math.max(CROSSING.lead, (CROSSING.cover - CROSSING.verge) / CROSSING.emerge + CROSSING.look[0] + Math.abs(verge - s.lateral) / CROSSING.speed + .2);
  if (ahead > Math.min(animal.clear, v * lead)) return;
  // From here it comes out now or not at all: not too early in the race, not near its end, not for a car too fast to see it in time.
  const end = duel.course.raceLength ?? duel.course.length;
  if (s.stageTimeSec < CROSSING.quietStart || ahead < v * CROSSING.sight || (end - animal.raceS) / v < CROSSING.quietEnd) { animal.phase = 'skipped'; return; }
  Object.assign(animal, {phase: 'out', lateral: animal.side * (half + CROSSING.cover), aim: s.lateral, look: 0, outAt: s.stageTimeSec});
}

// Once a race step, after the cars have moved. Nothing happens without `state.wildCrossing`.
export function stepWildCrossing(duel, dt) {
  const s = duel.state, crossing = s.wildCrossing;
  if (!crossing?.crossings.length || s.status !== 'racing') return;
  for (const animal of crossing.crossings) {
    if (animal.phase === 'waiting') bringOut(duel, animal);
    if (!ACTIVE.has(animal.phase)) continue;
    const half = duel.course.roadHalfWidthAt(animal.s);
    if (animal.phase === 'out') {
      animal.lateral = toward(animal.lateral, animal.side * (half + CROSSING.verge), CROSSING.emerge * dt);
      if (animal.lateral === animal.side * (half + CROSSING.verge)) animal.phase = 'looking';
    } else if (animal.phase === 'looking') {
      // It looks at the car, and goes when it would meet the car where the car was when it came out (or has looked long enough).
      animal.look += dt;
      const v = Math.max(.1, s.speedMph * DRIVE.mphToWorld), carTime = Math.max(0, animal.raceS - s.s) / v;
      const ownTime = Math.abs(animal.aim - animal.lateral) / CROSSING.speed;
      if (animal.look >= CROSSING.look[0] && (carTime <= ownTime + dt || animal.look >= CROSSING.look[1])) animal.phase = 'crossing';
    } else {
      const goal = -animal.side * (half + CROSSING.cover);
      animal.lateral = toward(animal.lateral, goal, CROSSING.speed * dt);
      if (animal.lateral === goal) { animal.phase = 'cover'; continue; }
    }
    // Who hits it: the player, then the computer racers, then traffic (which only knocks it down).
    if (!s.onFoot && hitBy(duel, animal, s, {who: 'player', crusher: CARS[s.car]?.kind === 'monster'})) continue;
    let hit = false;
    s.opponents.forEach((racer, index) => {
      if (!hit && !racer.crushed && !racer.drone) hit = hitBy(duel, animal, racer, {who: 'opponent', index, crusher: CARS[racer.car]?.kind === 'monster'});
    });
    if (hit) continue;
    s.traffic.forEach((car, index) => {
      if (!hit && car.alive !== false) hit = hitBy(duel, animal, car, {who: 'traffic', index, racer: false, lapped: true});
    });
  }
}

// A computer racer's lane round an animal on or by the road ahead, as it steers round an oil slick: where the animal
// will be when the racer gets there, and the racer's own side of it (behind it once it is crossing), or the other side
// if the road runs out. Null when there is none within CROSSING.dodgeLook metres.
export function crossingDodge(duel, actor, roadHalfWidth = DRIVE.roadHalfWidth) {
  const crossing = duel.state.wildCrossing;
  if (!crossing?.crossings.length) return null;
  let best = null;
  for (const animal of crossing.crossings) {
    if (!ACTIVE.has(animal.phase)) continue;
    const ahead = animal.raceS - actor.s;
    if (ahead < -2 || ahead > CROSSING.dodgeLook) continue;
    if (best && ahead >= best.ahead) continue;
    const v = Math.max(5, (actor.speedMph ?? 0) * DRIVE.mphToWorld), time = Math.max(0, ahead) / v;
    const half = duel.course.roadHalfWidthAt(animal.s);
    const at = animal.phase === 'crossing' ? toward(animal.lateral, -animal.side * (half + CROSSING.cover), CROSSING.speed * time) : animal.lateral;
    const width = duel._vehicleSpec?.(actor)?.halfWidth ?? 1, limit = Math.max(0, roadHalfWidth - width);
    // Standing, it is passed on the racer's own side of it; crossing, behind it (the side it came from), as a driver would.
    const clearance = CROSSING.reach + CROSSING.dodgeRoom, sign = animal.phase === 'crossing' ? animal.side : actor.lateral >= at ? 1 : -1;
    let lane = at + sign * clearance;
    if (Math.abs(lane) > limit && Math.abs(at - sign * clearance) <= limit) lane = at - sign * clearance;
    best = {lane: Math.max(-limit, Math.min(limit, lane)), ahead, index: animal.index};
  }
  return best;
}

// The camera's jolt for the player's own hit, metres: strongest at the hit and gone after CROSSING.jolt.time.
export function crossingJolt(state) {
  let jolt = 0;
  for (const animal of state?.wildCrossing?.crossings ?? []) {
    if (animal.hitBy !== 'player' || !Number.isFinite(animal.hitAt)) continue;
    const age = state.stageTimeSec - animal.hitAt;
    if (age >= 0 && age < CROSSING.jolt.time) jolt = Math.max(jolt, (CROSSING.jolt[animal.size] ?? CROSSING.jolt.medium) * (1 - age / CROSSING.jolt.time));
  }
  return jolt;
}
