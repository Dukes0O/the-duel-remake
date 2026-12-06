// Drawing the animals beside the road and under the helicopter
// (docs/HELI_WILDLIFE.md sections 3.3 and 3.4, card WILD-VIEW).
//
// The rules of where animals stand are src/wildlife.js's, and which species
// have a model is src/wildlife-models.js's. This file only draws: it reads the
// race (where the cars are) and never writes to it, so no race rule, replay,
// timing, pay or world signature can change. Everything lives in one group of
// its own beside the cars, never inside the world, and the world builder never
// sees it. The animals' own seed is the course id, the play day and the race
// number of that day (wildlifeSeed), never the race's generator.
//
// What an animal does: it idles until a car comes within 35 m (the helicopter,
// when it flies low, within 100 m, the distance the count scares at), turns
// away from the road and trots or bounds 10 to 20 m into cover with its Walk
// clip played faster, then idles again. A bird takes off and flies away and
// does not come back that race. Beyond 250 m in a race (400 m from the air) an
// animal fades out, and at most 12 are drawn at once, nearest first.
//
// Hitting one (switch `wildlife-hits`, docs/HELI_WILDLIFE.md section 3.5): a car
// whose middle comes within 2.4 m of an animal on the ground knocks it down
// (the monster truck, wider and heavier, within 3.4 m). It is thrown a little
// way on, lies on its side as a small heap and stays for the race, with a dark
// red stain on the ground under it; under the monster truck it is flattened and
// the stain is wider. Drawing only, like everything here: the car feels nothing
// and no race rule, replay or pay changes.
//
// Round 2 (WILDLIFE-HITS-2, Kyle's try of 20 November 2026): each kind falls by its
// size (src/wildlife.js `size`): a small one is flung on, tumbling end over end; a
// medium one is knocked onto its side; a large one (a moose, an elk, a bear) stops
// the car and slumps where it stood. With the switch on the race also has roadside
// herds, 3 to 12 m from the road edge, that bolt only when a car is 10 m away, and a
// bird can be hit while it is still on the ground (in the air it is out of reach).
// A hit by the player's own car plays the splat (`wildlife.hit`, as loud as a crash
// between cars) and, for a large animal, the heavy thump under it (`wildlife.hit.heavy`),
// through the `onHit(strength, size)` the renderer hands in.
//
// WILD-PLENTY (switch wildlife-plenty, docs/HELI_WILDLIFE.md 3.6): more herds, up to 24 drawn within 300 m from the
// road, and the animal that crosses the road. That one is the race's (src/wildlife-crossing.js): this file only draws it
// where the race puts it, from the moment it comes out of cover, and knocks it down where the race says it fell, with a
// pool half again as wide as a roadside hit's and the splat with the heavy thump (`onHit(strength, size, {heavy: true})`).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {placeWildlife, createPlacementChecker, wildlifeRng, speciesSize} from './wildlife.js';
import {referenceLap} from './reference-laps.js';
import {renderedGroundHeight} from './rendered-ground.js';
import {WILDLIFE_MODELS, APPROVED_MODEL_IDS, wildlifeModelUrl} from './wildlife-models.js';
import {calendarPlayDay, viewPlayDay} from './wildlife-day.js';
import {CROSSING, crossingRace} from './wildlife-crossing.js';
import {ROAD_SHOULDER_WIDTH} from './config.js';

// Every number of the drawing, once. Metres, seconds, radians.
export const WILDLIFE_VIEW = Object.freeze({
  startle: 35,             // a car this close startles an animal
  heliReach: 100,          // the helicopter, below heliLow, startles at this reach (the count's scare reach)
  heliLow: 60,             // ...and "low" is below this height above the ground (the count's scare height)
  fadeRace: 250,           // animals fade out beyond this in a race...
  fadeHeli: 400,           // ...and beyond this from the helicopter
  fadeBand: 30,            // the fade runs over this last stretch
  maxDrawn: 12,            // animals drawn at once, nearest first
  maxDrawnPlenty: 24,      // ...and from the road with the switch wildlife-plenty (WILD-PLENTY)
  fadePlenty: 300,         // ...which fades them out beyond this instead
  fleeMin: 10, fleeMax: 20,// how far a startled animal goes
  turnRate: 7,             // radians a second
  blendRate: 6,            // idle to move and back, per second
  shadowReach: 120,        // animals nearer than this cast shadows
  birdSpeed: 9,            // a startled bird's ground speed, metres a second
  birdClimb: 5,            // and its climb, metres a second
  birdLift: .35,           // the climb quickens by this much each second
  birdGone: 12,            // seconds after take-off a bird is out of sight for the rest of the race
  ringInner: 3.3, ringOuter: 4, // the pale ring on the ground around an animal that was counted (metres)
  ringPulse: .9,           // it swells and settles once over this many seconds...
  ringStay: .3,            // ...and then stays at this opacity until the count ends
  hitReach: 2.4,           // a car's middle this close knocks an animal down
  crushReach: 3.4,         // ...the monster truck's, this close
  // How far a knocked-down animal is thrown and how flat it lies are FALLS, below, by its size.
  bloodColor: 0x6e0a0a,    // the stain under it: a bit of deep red, matte so it never mirrors the sky
  bloodOpacity: .85,
  bloodSize: .22,          // the stain's radius as a share of the heap's longest side (times its fall's `blood`)...
  bloodMin: .3,            // ...but at least this, metres
  bloodSmear: 1.3,         // and every stain is drawn out this much along the way the car pushed
  roadsideStartle: 10,     // a roadside herd (switch wildlife-hits) bolts only when a car is this close
  crossingBlood: 1.5,      // the pool under an animal that crossed the road and was hit: half again as wide (WILD-PLENTY)
  crossingAppear: .4,      // it fades in over this many seconds as it steps out of cover...
  crossingGone: 8,         // ...and, across, runs on this many metres into cover, fading as it goes
  // The road and its shoulder as src/world.js draws them: strips this far above the road's line, which itself lies
  // above the ground under it (checked against world.js in tools/test-wildlife-crossing.mjs). A heap and its pool on
  // the road lie on the road, not on the ground under it (WILD-PLENTY round 2).
  roadDeck: .035,
  shoulderDeck: .018,
  bloodLift: .04,          // the pool lies this far above whatever is drawn under it, over the painted lines too
  birdOnGround: .8,        // a bird that has risen less than this since take-off can still be hit
});

// How each size falls (WILDLIFE-HITS-2). throw: metres it ends up on from where it was hit, away from the car;
// time: seconds the fall takes; hop: how high it is thrown on the way (metres); spins: turns end over end;
// heap: its height on its side as a share of its width; blood: the stain's size against a medium one's.
// Under the monster truck any animal is crushed: flattened where it was, with the wider stain.
export const FALLS = Object.freeze({
  small: Object.freeze({throw: 4.5, time: .55, hop: 1.1, spins: 1.5, heap: .5, blood: .8}),
  medium: Object.freeze({throw: 1.2, time: .3, hop: .25, spins: 0, heap: .6, blood: 1}),
  large: Object.freeze({throw: .3, time: .45, hop: 0, spins: 0, heap: .7, blood: 1.3}),
  crushed: Object.freeze({throw: 1.2, time: .15, hop: 0, spins: 0, heap: .2, blood: 1.6}),
});
export const fallFor = (size, crusher = false) => crusher ? FALLS.crushed : FALLS[size] ?? FALLS.medium;

// Where a falling animal is `age` seconds after the hit: how far on (metres), how high above where it comes to rest,
// how far over onto its side (0 standing, 1 on its side) and how far round end over end (radians, 0 at rest).
export function fallPose(fall, age) {
  const t = Math.min(1, Math.max(0, age / fall.time)), ease = 1 - (1 - t) * (1 - t);
  return {along: fall.throw * ease, height: fall.hop * 4 * t * (1 - t), over: ease, spin: fall.spins * Math.PI * 2 * (1 - ease), done: t >= 1};
}

// Can a car knock this animal down now? Not one already down or gone, and a bird only while it is still on the
// ground (`risen`: metres it has climbed since take-off).
export function canBeHit(mood, {bird = false, risen = 0} = {}) {
  if (mood === DOWN || mood === GONE) return false;
  if (mood === FLY) return bird && risen < WILDLIFE_VIEW.birdOnGround;
  return true;
}

// How near a car's middle must come to knock an animal down.
export const hitReach = crusher => crusher ? WILDLIFE_VIEW.crushReach : WILDLIFE_VIEW.hitReach;

// The stain's outline: `count` radii (shares of its radius) around it, ragged but
// the same every time for the same animal (`unit` from 0 to 1).
export function bloodOutline(unit, count = 28) {
  const radii = [];
  for (let i = 0; i < count; i++) {
    // Two gentle waves and a little grain: ragged, not jagged.
    const angle = i / count * Math.PI * 2, n = Math.sin((unit * 97.31 + i * 1.7) * 12.9898) * 43758.5453;
    radii.push(.85 + .12 * Math.sin(angle * 3 + unit * 6.3) + .08 * Math.sin(angle * 5 + unit * 11) + .1 * (n - Math.floor(n)));
  }
  return radii;
}

// The ring of a counted animal: opacity and size `age` seconds after the count. One pulse, then faint for good.
export function ringLook(age) {
  const t = Math.min(1, Math.max(0, age / WILDLIFE_VIEW.ringPulse));
  return {opacity: .95 + (WILDLIFE_VIEW.ringStay - .95) * t, scale: 1 + .5 * Math.sin(Math.PI * t)};
}

// ---------------------------------------------------------------------------
// The pure decisions (tested without graphics)
// ---------------------------------------------------------------------------
export const IDLE = 0, FLEE = 1, FLY = 2, GONE = 3, DOWN = 4;   // DOWN: knocked down by a car, a heap for the rest of the race

// How near a threat must come to startle an animal. A car startles at 35 m. The
// helicopter startles only while it is low, and then at the count's reach;
// `agl` is its height above the ground, or null for a car.
export function startleReach(agl = null) {
  if (agl === null || agl === undefined) return WILDLIFE_VIEW.startle;
  return agl < WILDLIFE_VIEW.heliLow ? WILDLIFE_VIEW.heliReach : 0;
}

// The idle or flee decision: an idle animal startles when a threat is nearer
// than its reach; a fleeing one is idle again once it has arrived. Birds that
// have flown off stay gone.
export function nextMood(mood, distance, {arrived = false, reach = WILDLIFE_VIEW.startle, bird = false} = {}) {
  if (mood === GONE || mood === DOWN) return mood;
  if (mood === IDLE) return distance < reach ? (bird ? FLY : FLEE) : IDLE;
  if (mood === FLEE) return arrived ? IDLE : FLEE;
  return FLY;
}

// 10 to 20 m for a unit number from 0 to 1.
export const fleeLength = unit => WILDLIFE_VIEW.fleeMin + Math.min(1, Math.max(0, unit)) * (WILDLIFE_VIEW.fleeMax - WILDLIFE_VIEW.fleeMin);

// How many animals are drawn at once and how far they are seen: from the road 12 within 250 m, or with the switch
// wildlife-plenty 24 within 300 m; from the air 12 within 400 m, with the switch or without it.
export function drawLimits({heli = false, plenty = false} = {}) {
  if (heli) return {max: WILDLIFE_VIEW.maxDrawn, fade: WILDLIFE_VIEW.fadeHeli};
  return plenty ? {max: WILDLIFE_VIEW.maxDrawnPlenty, fade: WILDLIFE_VIEW.fadePlenty} : {max: WILDLIFE_VIEW.maxDrawn, fade: WILDLIFE_VIEW.fadeRace};
}

// 1 near, 0 at and beyond the limit, falling over the last `fadeBand` metres.
export function fadeAlpha(distance, limit, band = WILDLIFE_VIEW.fadeBand) {
  if (!(distance < limit)) return 0;
  return Math.min(1, (limit - distance) / band);
}

// The indices of the nearest animals within `limit` metres, nearest first, at
// most `max` of them, written into `out` (no allocation); returns how many.
// `distances` holds one number per animal, Infinity for one that cannot be drawn.
export function pickNearest(distances, limit, max, out) {
  let count = 0;
  for (let i = 0; i < distances.length; i++) {
    const d = distances[i];
    if (!(d < limit)) continue;
    let at = count < max ? count++ : (d < distances[out[max - 1]] ? max - 1 : -1);
    if (at < 0) continue;
    while (at > 0 && distances[out[at - 1]] > d) { out[at] = out[at - 1]; at--; }
    out[at] = i;
  }
  return count;
}

// The way to turn: `current` moved toward `target` by at most `step` radians, by the short way round.
export function turnToward(current, target, step) {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-step, Math.min(step, difference));
}

// Facing for a model whose nose points along +X: the yaw that looks toward (dx, dz).
export const yawToward = (dx, dz) => Math.atan2(-dz, dx);

// Where a startled bird is `age` seconds after take-off: away along (dirX, dirZ), climbing faster as it goes.
export function birdFlight(start, dirX, dirZ, age) {
  const run = WILDLIFE_VIEW.birdSpeed * age;
  return {x: start.x + dirX * run, z: start.z + dirZ * run,
    y: start.y + WILDLIFE_VIEW.birdClimb * age + WILDLIFE_VIEW.birdLift * age * age};
}

// The play day (calendarPlayDay) and the day the animals are planned for (viewPlayDay) live in src/wildlife-day.js,
// which the app reads too (WILD-PLENTY).
export {calendarPlayDay, viewPlayDay};

// The top of what is drawn at (x, z): the road deck on the road, its shoulder beside it, else the rendered ground;
// `fallback` where there is none. `s` and `lateral` may be given when known (its place on the lap and across the road).
export function drawnSurfaceHeight(course, {x, z, s = null, lateral = null}, fallback = 0) {
  if (s === null || lateral === null) { const near = course.nearest(x, z); s = near.s; lateral = near.lateral; }
  const ground = renderedGroundHeight(course, {x, z, s, off: lateral});
  let top = Number.isFinite(ground) ? ground : -Infinity;
  const half = course.roadHalfWidthAt(s), across = Math.abs(lateral), followsGround = course.def.arena || course.def.offroad;
  if (across <= half) top = Math.max(top, (followsGround ? course.groundAt(s, lateral) : course.worldAt(s, lateral)).y + WILDLIFE_VIEW.roadDeck);
  else if (!followsGround && across <= half + ROAD_SHOULDER_WIDTH) top = Math.max(top, course.worldAt(s, lateral).y + WILDLIFE_VIEW.shoulderDeck);
  return Number.isFinite(top) ? top : fallback;
}

// ---------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------
const defaultLoad = url => new GLTFLoader().loadAsync(url);
const MAX_THREATS = 24;
const CROSSING_SHOWN = new Set(['out', 'looking', 'crossing', 'cover']);   // a crossing animal is drawn in these, and down

function disposeModel(scene) {
  const things = new Set();
  scene?.traverse(node => {
    if (node.geometry) things.add(node.geometry);
    for (const material of [node.material].flat().filter(Boolean)) {
      things.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) things.add(value);
    }
  });
  for (const thing of things) thing.dispose();
}

// options: scene (the parent the animals' group joins), host (an element that
// shows the view's state in data-wildlife, for the browser checks), loadModel(url)
// -> a glTF (tests give their own), playDay() -> a whole number, onHit(strength, size, options)
// -> called when the player's own car knocks an animal down (the sound; size is small, medium or large;
// options.heavy for an animal that crossed the road, which always lands with the heavy thump).
export function createWildlifeView({scene, host = null, loadModel = defaultLoad, playDay = viewPlayDay, onHit = null} = {}) {
  const group = new THREE.Group();
  group.name = 'Wildlife';
  group.visible = false;
  scene.add(group);

  const models = new Map();           // species -> {status, gltf, idle, move}
  const checkers = new WeakMap();     // course -> placement checker, made when an animal first flees
  const herds = new Map();            // herd key -> Group
  let entities = [];
  let distances = new Float64Array(0), picked = new Int32Array(WILDLIFE_VIEW.maxDrawnPlenty);
  const threats = new Float64Array(MAX_THREATS * 2);
  const crushers = new Uint8Array(MAX_THREATS);   // 1 where that car is the monster truck
  const heliNow = {x: 0, y: 0, z: 0, agl: 0};
  let threatCount = 0, playerThreat = -1, nearestIndex = -1, hitCount = 0;
  const heapBox = new THREE.Box3(), heapSize = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion(), turn = new THREE.Quaternion(), slope = new THREE.Vector3();

  const countIndex = new Map();       // the count's animal id -> its entity
  let ringGeometry = null;
  let planKey = null, countKey = null, planCourse = null;
  let crossers = [], crossingState = null, crossingCourse = null;   // the animals that cross the road (WILD-PLENTY), drawn from the race's own state
  let lastRun = null, raceCount = 0, countDay = null;
  let revision = 0, retired = false, shown = false, lastStatus = '';
  let drawnCount = 0;

  const shownState = () => `${planKey ? entities.length : 0} animals, ${drawnCount} drawn${hitCount ? `, ${hitCount} hit` : ''}`;
  function report(text) {
    if (host && text !== lastStatus) { lastStatus = text; host.dataset.wildlife = text; }
  }

  // ---- models ---------------------------------------------------------------
  function ensureModel(species) {
    let model = models.get(species);
    if (!model) { model = {status: 'idle'}; models.set(species, model); }
    if (model.status !== 'idle' || !WILDLIFE_MODELS[species]) return model;
    model.status = 'loading';
    Promise.resolve().then(() => loadModel(wildlifeModelUrl(species))).then(gltf => {
      const entry = WILDLIFE_MODELS[species];
      const idle = THREE.AnimationClip.findByName(gltf.animations, entry.idle), move = THREE.AnimationClip.findByName(gltf.animations, entry.fly ?? entry.move);   // a bird flies in its Fly loop
      if (retired || !idle || !move) { disposeModel(gltf.scene); model.status = 'failed'; return; }
      Object.assign(model, {gltf, idle, move, status: 'ready'});
      revision++;
    }).catch(() => { model.status = 'failed'; });
    return model;
  }

  // ---- entities ---------------------------------------------------------------
  function makeEntity(source, id, herd, animal, unit) {
    return {
      source, id, herd, species: animal.species, cub: animal.cub === true, bird: animal.kind === 'bird', roadside: animal.roadside === true,
      size: speciesSize(animal.species, {cub: animal.cub === true}), fall: null, fallAge: 0, fallX: 0, fallY: 0, fallZ: 0, restX: 0, restY: 0, restZ: 0, lift: 0,
      x: animal.x, y: animal.y, z: animal.z, s: animal.s ?? null, lateral: animal.lateral ?? null,
      yaw: unit * Math.PI * 2, yawTarget: null, mood: IDLE, drawn: false, picked: false, blend: 0, alpha: -1, shadow: null, flees: 0,
      fromX: 0, fromY: 0, fromZ: 0, toX: 0, toY: 0, toZ: 0, travel: 0, length: 0, speed: 0, age: 0, dirX: 0, dirZ: 0, startY: 0,
      root: null, mixer: null, idleAction: null, moveAction: null, materials: null, meshes: null,
      scale: 1, unit, ring: null, ringAge: 0, blood: null, crushed: false,
    };
  }

  // ---- the ring round a counted animal -----------------------------------------
  function addRing(entity) {
    ringGeometry ??= new THREE.RingGeometry(WILDLIFE_VIEW.ringInner, WILDLIFE_VIEW.ringOuter, 48).rotateX(-Math.PI / 2);
    // Seen through grass and trees on purpose: it is the pilot's mark, not part of the scenery.
    const material = new THREE.MeshBasicMaterial({color: 0xf3eedc, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide});
    const ring = new THREE.Mesh(ringGeometry, material);
    ring.name = 'Counted ring'; ring.renderOrder = 5;
    ring.position.set(entity.x, entity.y + .15, entity.z);
    entity.herd.add(ring);
    entity.ring = ring; entity.ringAge = 0;
    revision++;
  }

  function stepRing(entity, dt, distance, limit) {
    entity.ringAge += dt;
    const look = ringLook(entity.ringAge), ring = entity.ring;
    ring.material.opacity = look.opacity * fadeAlpha(distance, limit);
    ring.scale.setScalar(look.scale);
    ring.visible = ring.material.opacity > .01;
  }

  function clearEntities(source) {
    for (const entity of entities) if (entity.source === source) release(entity);
    entities = entities.filter(entity => entity.source !== source);
    for (const [key, herd] of herds) {
      if (!key.startsWith(source + '|')) continue;
      group.remove(herd); herds.delete(key);
    }
    distances = new Float64Array(entities.length);
    revision++;
  }

  function herdGroup(source, herdId) {
    const key = source + '|' + herdId;
    let herd = herds.get(key);
    if (!herd) { herd = new THREE.Group(); herd.name = `Wildlife herd ${herdId}`; group.add(herd); herds.set(key, herd); }
    return herd;
  }

  function groundHeight(course, entity) {
    const near = course.nearest(entity.x, entity.z);
    entity.s = near.s; entity.lateral = near.lateral;
    const y = renderedGroundHeight(course, {x: entity.x, z: entity.z, s: near.s, off: near.lateral});
    return Number.isFinite(y) ? y : entity.y;
  }

  function planRace(course, raceNumber, day, roadside = false, plenty = false) {
    clearEntities('race');
    hitCount = 0;
    const id = course.def.id;
    let placed = null;
    try {
      placed = placeWildlife({courseId: id, playDay: day, raceNumber, course, roadside, plenty,
        referenceLap: referenceLap(id, 'fixed') ?? referenceLap(id, 'route_a'), approvedModels: APPROVED_MODEL_IDS});
    } catch { placed = null; }   // an animal never stops a race
    if (!placed) return;
    const rng = wildlifeRng(id, day, raceNumber, 'view');
    for (const spot of placed.spots) {
      const herd = herdGroup('race', spot.index);
      spot.animals.forEach((animal, k) => {
        const entity = makeEntity('race', `${spot.index}.${k}`, herd, animal, rng.float());
        entity.y = groundHeight(course, entity);
        entities.push(entity);
        ensureModel(animal.species);
      });
    }
    distances = new Float64Array(entities.length);
    revision++;
  }

  function planCount(course, survey) {
    clearEntities('count');
    countIndex.clear();
    const rng = wildlifeRng(course.def.id, 0, 0, 'count-view|' + survey.jobId);
    for (const animal of survey.animals) {
      if (!WILDLIFE_MODELS[animal.species]) continue;   // no model, nothing to draw (and the count's numbers never depend on it)
      const herdId = animal.id.split('-')[0];
      const entity = makeEntity('count', 'c' + animal.id, herdGroup('count', herdId), {species: animal.species, kind: 'ground', x: animal.x, y: 0, z: animal.z}, rng.float());
      entity.y = groundHeight(course, entity);
      entities.push(entity);
      countIndex.set(animal.id, entity);
      ensureModel(animal.species);
    }
    distances = new Float64Array(entities.length);
    revision++;
  }

  // ---- the animal that crosses the road (WILD-PLENTY) ----------------------------
  // One entity for each of the race's crossings, kept apart from the herds: the race moves it, this only draws it.
  function clearCrossers() {
    for (const entity of crossers) release(entity);
    crossers = [];
    const herd = herds.get('crossing|crossing');
    if (herd) { group.remove(herd); herds.delete('crossing|crossing'); }
  }

  function makeCrosser(course, crossing, row, unit) {
    const entity = makeEntity('crossing', `x${row.index}`, herdGroup('crossing', 'crossing'), {species: row.species, kind: 'ground', x: 0, y: 0, z: 0, s: row.s, lateral: 0}, unit);
    entity.crossingIndex = row.index; entity.seen = false; entity.shownAge = 0; entity.coverRun = 0;
    return entity;
  }

  function planCrossers(course, crossing) {
    clearCrossers();
    crossingState = crossing; crossingCourse = course;
    if (!crossing?.crossings?.length) return;
    const rng = wildlifeRng(course.def.id, crossing.playDay, crossing.raceNumber, 'crossing-view');
    for (const row of crossing.crossings) {
      const unit = rng.float();
      if (!WILDLIFE_MODELS[row.species]) continue;
      crossers.push(makeCrosser(course, crossing, row, unit));
      ensureModel(row.species);
    }
    revision++;
  }

  // Where the race has it: its place on the lap and its lateral, on whatever is drawn there (the road deck on the road).
  function crosserAt(course, row, raceS, lateral) {
    const s = row.s + (raceS - row.raceS), at = course.worldAt(s, lateral);
    return {x: at.x, y: drawnSurfaceHeight(course, {x: at.x, z: at.z, s: course.phase(s), lateral}, at.y), z: at.z, heading: at.heading};
  }

  function stepCrossers(frame, course, dt, vx, vy, vz, limit) {
    const crossing = crossingState;
    for (let i = 0; i < crossers.length; i++) {
      let entity = crossers[i];
      const row = crossing.crossings.find(item => item.index === entity.crossingIndex), model = models.get(entity.species);
      const down = row?.phase === 'down', active = row && (CROSSING_SHOWN.has(row.phase) || down);
      // The race went back (a restart from the same state): a fresh animal in cover.
      if (entity.mood === DOWN && !down && row) { release(entity); entity = crossers[i] = makeCrosser(course, crossing, row, entity.unit); }
      if (!active || model?.status !== 'ready') { if (entity.drawn) hide(entity); if (entity.blood) entity.blood.visible = false; continue; }
      if (!entity.root) dress(entity);
      const across = -row.side;   // the way it crosses, along the lateral
      if (down && entity.mood !== DOWN) {
        // Knocked down where the race says, onto its side, with the wider pool; the splat with the heavy thump once,
        // for the player's own car, if it was seen standing first (never for a heap met later).
        const at = crosserAt(course, row, row.raceS, row.lateral), rest = crosserAt(course, row, row.restS ?? row.raceS, row.restLateral ?? row.lateral);
        entity.x = at.x; entity.y = at.y; entity.z = at.z;
        let dx = rest.x - at.x, dz = rest.z - at.z;
        const length = Math.hypot(dx, dz);
        if (length > .01) { dx /= length; dz /= length; } else { dx = Math.sin(at.heading); dz = Math.cos(at.heading); }
        fell(entity, course, dx, dz, row.crushed === true, {blood: WILDLIFE_VIEW.crossingBlood, rest});
        if (row.hitBy === 'player' && entity.seen) onHit?.(row.crushed ? 1 : .7, entity.size, {heavy: true});
      }
      const away = () => Math.hypot(entity.x - vx, entity.y - vy, entity.z - vz);
      if (entity.mood === DOWN) {
        const distance = away();
        if (entity.fall) poseFall(entity, dt); else entity.root.position.set(entity.restX, entity.restY, entity.restZ);
        fade(entity, distance, limit);
        entity.root.visible = true; entity.drawn = true;
        if (entity.blood) {
          entity.blood.material.opacity = WILDLIFE_VIEW.bloodOpacity * fadeAlpha(distance, limit);
          entity.blood.visible = !entity.fall && entity.blood.material.opacity > .01;
        }
        continue;
      }
      // Out, looking, crossing; then on into cover, fading as it goes.
      let lateral = row.lateral, appear = 1;
      if (row.phase === 'cover') {
        entity.coverRun += CROSSING.speed * dt;
        lateral -= row.side * entity.coverRun;
        appear = Math.max(0, 1 - entity.coverRun / WILDLIFE_VIEW.crossingGone);
        if (appear <= 0) { hide(entity); continue; }
      } else {
        entity.shownAge += dt;
        appear = Math.min(1, entity.shownAge / WILDLIFE_VIEW.crossingAppear);
      }
      const at = crosserAt(course, row, row.raceS, lateral);
      entity.x = at.x; entity.y = at.y; entity.z = at.z;
      const distance = away(), looking = row.phase === 'looking';
      if (looking && frame.player?.position) entity.yawTarget = yawToward(frame.player.position.x - at.x, frame.player.position.z - at.z);
      else entity.yawTarget = yawToward(Math.cos(at.heading) * across, -Math.sin(at.heading) * across);
      if (!entity.seen) entity.yaw = entity.yawTarget;   // it steps out already facing the road
      entity.yaw = turnToward(entity.yaw, entity.yawTarget, WILDLIFE_VIEW.turnRate * dt);
      const moving = looking ? 0 : 1, entry = WILDLIFE_MODELS[entity.species];
      entity.blend += (moving - entity.blend) * Math.min(1, WILDLIFE_VIEW.blendRate * dt);
      entity.idleAction.weight = 1 - entity.blend; entity.moveAction.weight = entity.blend;
      entity.moveAction.timeScale = entry.run.rate * (row.phase === 'out' ? CROSSING.emerge : CROSSING.speed) / entry.run.speed;
      entity.mixer.update(dt);
      entity.root.position.set(entity.x, entity.y, entity.z);
      entity.root.rotation.y = entity.yaw;
      fade(entity, distance, limit, appear);
      entity.root.visible = distance < limit; entity.drawn = entity.root.visible;
      entity.seen ||= entity.drawn;
    }
  }

  // ---- the clone each drawn animal wears -------------------------------------
  function dress(entity) {
    const model = models.get(entity.species), entry = WILDLIFE_MODELS[entity.species];
    const root = cloneSkeleton(model.gltf.scene);
    const materials = [], meshes = [];
    root.traverse(node => {
      if (!node.isMesh) return;
      // Its own material, so one animal can fade without the others, drawn in the see-through pass for good so a fade never changes the shader.
      node.material = node.material.clone();
      node.material.transparent = true; node.material.depthWrite = true;
      materials.push(node.material); meshes.push(node);
      node.castShadow = false; node.receiveShadow = false;
    });
    const mixer = new THREE.AnimationMixer(root);
    entity.idleAction = mixer.clipAction(model.idle).play();
    entity.moveAction = mixer.clipAction(model.move).play();
    entity.idleAction.time = entity.unit * model.idle.duration;
    entity.idleAction.weight = 1; entity.moveAction.weight = 0;
    entity.moveAction.timeScale = entry.run.rate;
    entity.scale = entry.scale * (entity.cub ? entry.cubScale ?? .5 : 1);
    root.scale.setScalar(entity.scale);
    if (entity.source === 'crossing') root.name = `Wildlife crossing ${entity.crossingIndex}`;
    entity.root = root; entity.mixer = mixer; entity.materials = materials; entity.meshes = meshes;
    entity.herd.add(root);
    revision++;
  }

  function release(entity) {
    if (entity.ring) { entity.herd?.remove(entity.ring); entity.ring.material.dispose(); entity.ring = null; }
    if (entity.blood) { entity.herd?.remove(entity.blood); entity.blood.geometry.dispose(); entity.blood.material.dispose(); entity.blood = null; }
    if (!entity.root) return;
    entity.herd?.remove(entity.root);
    entity.root.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
    for (const material of entity.materials) material.dispose();
    entity.mixer.stopAllAction();
    entity.root = entity.mixer = entity.materials = entity.meshes = null;
  }

  // ---- what startles an animal ---------------------------------------------
  function gatherThreats(frame) {
    threatCount = 0; playerThreat = -1;
    const add = (object, crusher = false) => {
      if (!object || object.visible === false || threatCount >= MAX_THREATS) return false;
      threats[threatCount * 2] = object.position.x; threats[threatCount * 2 + 1] = object.position.z;
      crushers[threatCount] = crusher ? 1 : 0; threatCount++;
      return true;
    };
    if (add(frame.player, frame.crusher === true)) playerThreat = 0;
    add(frame.rival);
    const extras = frame.extras, traffic = frame.traffic;
    if (extras) for (let i = 0; i < extras.length; i++) add(extras[i].mesh);
    if (traffic) for (let i = 0; i < traffic.length; i++) add(traffic[i]);
  }

  // The distance to the nearest car; which car it is is left in nearestIndex.
  function nearestThreat(entity) {
    let best = Infinity; nearestIndex = -1;
    for (let i = 0; i < threatCount; i++) {
      const dx = threats[i * 2] - entity.x, dz = threats[i * 2 + 1] - entity.z, d = dx * dx + dz * dz;
      if (d < best) { best = d; nearestIndex = i; }
    }
    return Math.sqrt(best);
  }

  // ---- knocked down ---------------------------------------------------------
  // The height of what is drawn where (x, z) is (the road deck on the road, else the ground), or `fallback` off the
  // course's ground. A heap and its pool lie on it.
  function groundAt(course, x, z, fallback) {
    return drawnSurfaceHeight(course, {x, z}, fallback);
  }

  // Car `index` has hit this animal: it falls by its size (thrown on and tumbling, onto its side, or slumped where
  // it stood; crushed under the monster truck) and a stain spreads where it comes to rest. The rest pose is worked
  // out now, so the heap and the stain are right; the fall to it is drawn over the next few frames.
  function knockDown(entity, course, index) {
    const crusher = crushers[index] === 1;
    let dx = entity.x - threats[index * 2], dz = entity.z - threats[index * 2 + 1];
    const length = Math.hypot(dx, dz);
    if (length > .01) { dx /= length; dz /= length; } else { dx = Math.cos(entity.yaw); dz = -Math.sin(entity.yaw); }
    fell(entity, course, dx, dz, crusher);
    if (index === playerThreat) onHit?.(crusher ? 1 : .7, entity.size);
  }

  // The fall itself: pushed along (dx, dz), thrown as its size is thrown (or to `rest`, where the race says it lies),
  // onto its side as a heap, with a stain `blood` times the ordinary size.
  function fell(entity, course, dx, dz, crusher, {blood = 1, rest = null} = {}) {
    const fall = fallFor(entity.size, crusher);
    entity.fallX = entity.x; entity.fallY = entity.y; entity.fallZ = entity.z;
    if (rest) { entity.x = rest.x; entity.z = rest.z; } else { entity.x += dx * fall.throw; entity.z += dz * fall.throw; }
    entity.y = groundAt(course, entity.x, entity.z, entity.y);
    entity.mood = DOWN; entity.crushed = crusher; entity.yawTarget = null; entity.blend = 0;
    entity.fall = fall; entity.fallAge = 0;
    entity.yaw = yawToward(dx, dz);   // it lies along the way it was pushed
    // Still, in the model's rest pose (stopping the clips restores it); then onto its side (a roll about its own nose).
    entity.mixer.stopAllAction();
    const root = entity.root, s = entity.scale;
    root.rotation.set(0, 0, 0); root.rotation.order = 'YXZ';
    root.rotation.y = entity.yaw; root.rotation.x = Math.PI / 2;
    root.scale.set(s * (crusher ? 1.2 : 1), s * (crusher ? 1.1 : .9), s * fall.heap);
    root.position.set(entity.x, entity.y, entity.z);
    root.updateMatrixWorld(true);
    heapBox.setFromObject(root);
    // Rest it on the ground (its feet were the origin, so on its side it would sink half in).
    entity.lift = Number.isFinite(heapBox.min.y) ? entity.y + .02 - heapBox.min.y : 0;
    heapBox.getSize(heapSize);
    // The roll swings the body off its feet line, so the stain goes under the body itself.
    const centreX = Number.isFinite(heapBox.min.x) ? (heapBox.min.x + heapBox.max.x) / 2 : entity.x;
    const centreZ = Number.isFinite(heapBox.min.z) ? (heapBox.min.z + heapBox.max.z) / 2 : entity.z;
    addBlood(entity, course, fall, Math.max(heapSize.x, heapSize.z) || 1, centreX, centreZ, blood);
    entity.blood.visible = false;   // it spreads once the animal is down
    entity.restX = entity.x; entity.restY = entity.y + entity.lift; entity.restZ = entity.z;
    poseFall(entity, 0);
    hitCount++; revision++;
  }

  // The fall itself, from where it was hit to its rest pose.
  function poseFall(entity, dt) {
    entity.fallAge += dt;
    const root = entity.root, fall = entity.fall, pose = fallPose(fall, entity.fallAge), s = entity.scale;
    if (pose.done) {
      root.position.set(entity.restX, entity.restY, entity.restZ);
      root.rotation.x = Math.PI / 2; root.rotation.z = 0;
      root.scale.set(s * (entity.crushed ? 1.2 : 1), s * (entity.crushed ? 1.1 : .9), s * fall.heap);
      entity.fall = null;
      if (entity.blood) entity.blood.visible = true;
      return;
    }
    const share = fall.throw > 0 ? pose.along / fall.throw : 1;
    root.position.set(entity.fallX + (entity.restX - entity.fallX) * share, entity.fallY + (entity.restY - entity.fallY) * pose.over + pose.height,
      entity.fallZ + (entity.restZ - entity.fallZ) * share);
    root.rotation.x = Math.PI / 2 * pose.over; root.rotation.z = pose.spin;
    root.scale.set(s * (1 + ((entity.crushed ? 1.2 : 1) - 1) * pose.over), s * (1 + ((entity.crushed ? 1.1 : .9) - 1) * pose.over), s * (1 + (fall.heap - 1) * pose.over));
  }

  function addBlood(entity, course, fall, size, x, z, scale = 1) {
    const radius = Math.max(WILDLIFE_VIEW.bloodMin, size * WILDLIFE_VIEW.bloodSize) * fall.blood * scale;
    const outline = bloodOutline(entity.unit), shape = new THREE.Shape();
    outline.forEach((share, i) => {
      const angle = i / outline.length * Math.PI * 2, x = Math.cos(angle) * radius * share, y = Math.sin(angle) * radius * share;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
    const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({color: WILDLIFE_VIEW.bloodColor, roughness: .85, metalness: 0, envMapIntensity: 0, transparent: true,
      opacity: WILDLIFE_VIEW.bloodOpacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    const blood = new THREE.Mesh(geometry, material);
    blood.name = 'Wildlife blood'; blood.renderOrder = 2; blood.receiveShadow = true;
    blood.userData.radius = radius;
    // Lie on the ground's own slope, drawn out along the way the car pushed.
    const step = .8, here = groundAt(course, x, z, entity.y);
    slope.set(-(groundAt(course, x + step, z, here) - here) / step, 1,
      -(groundAt(course, x, z + step, here) - here) / step).normalize();
    tilt.setFromUnitVectors(up, slope);
    turn.setFromAxisAngle(up, entity.yaw);
    blood.quaternion.copy(tilt).multiply(turn);
    blood.scale.set(WILDLIFE_VIEW.bloodSmear, 1, 1);
    blood.position.set(x, here + WILDLIFE_VIEW.bloodLift, z);
    entity.herd.add(blood);
    entity.blood = blood;
  }

  // ---- fleeing ---------------------------------------------------------------
  // Away from the road in a race (along the lateral axis, outward), away from the
  // helicopter from the air. The first spot that is standable, not a road, wall or
  // lake, wins; an animal with no such spot just turns and stays.
  function checkerFor(course) {
    let checker = checkers.get(course);
    if (!checker) { checker = createPlacementChecker(course); checkers.set(course, checker); }
    return checker;
  }

  function startFlee(entity, course, awayX, awayZ) {
    const checker = checkerFor(course);
    const near = course.nearest(entity.x, entity.z);
    const side = Math.sign(near.lateral) || 1;
    const here = course.worldAt(near.s, near.lateral), out = course.worldAt(near.s, near.lateral + side * 5);
    let outX = out.x - here.x, outZ = out.z - here.z;
    const outLength = Math.hypot(outX, outZ) || 1;
    outX /= outLength; outZ /= outLength;
    let dirX = outX, dirZ = outZ;
    if (awayX !== null) {
      const length = Math.hypot(awayX, awayZ);
      if (length > .5) { dirX = awayX / length; dirZ = awayZ / length; }
    }
    if (entity.bird) { takeOff(entity, dirX, dirZ); return; }
    const full = fleeLength((entity.unit * 7.31 + entity.flees++ * .37) % 1);
    const base = Math.atan2(dirZ, dirX), outAngle = Math.atan2(outZ, outX);
    let found = null;
    search: for (const turn of [0, .6, -.6, 1.2, -1.2, null]) {
      const angle = turn === null ? outAngle : base + turn;
      for (const share of [1, .7, .45]) {
        const x = entity.x + Math.cos(angle) * full * share, z = entity.z + Math.sin(angle) * full * share;
        const spot = checker.inspect(x, z, {minEdge: 6, maxEdge: Infinity});
        if (spot) { found = {spot, angle, length: full * share}; break search; }
      }
    }
    if (!found) {
      entity.yawTarget = yawToward(dirX, dirZ);  // nowhere to go: it turns away and stays
      return;
    }
    const ground = renderedGroundHeight(course, {x: found.spot.x, z: found.spot.z, s: found.spot.s, off: found.spot.lateral});
    entity.fromX = entity.x; entity.fromY = entity.y; entity.fromZ = entity.z;
    entity.toX = found.spot.x; entity.toY = Number.isFinite(ground) ? ground : found.spot.y; entity.toZ = found.spot.z;
    entity.length = found.length; entity.travel = 0; entity.speed = WILDLIFE_MODELS[entity.species].run.speed;
    entity.yawTarget = yawToward(Math.cos(found.angle), Math.sin(found.angle));
    entity.mood = FLEE;
  }

  function takeOff(entity, dirX, dirZ) {
    entity.dirX = dirX; entity.dirZ = dirZ; entity.age = 0; entity.startY = entity.y;
    entity.fromX = entity.x; entity.fromY = entity.y; entity.fromZ = entity.z;
    entity.yawTarget = yawToward(dirX, dirZ);
    entity.mood = FLY;
  }

  function hide(entity) {
    if (entity.root) entity.root.visible = false;
    entity.drawn = false;
  }

  function step(entity, dt, course, heli, limit, distance, hits) {
    if (!entity.root) dress(entity);
    // A car on top of an animal on the ground knocks it down (a bird in the air is out of reach).
    if (hits && !heli && canBeHit(entity.mood, {bird: entity.bird, risen: entity.mood === FLY ? entity.y - entity.startY : 0})) {
      const near = nearestThreat(entity);
      if (nearestIndex >= 0 && near < hitReach(crushers[nearestIndex] === 1)) knockDown(entity, course, nearestIndex);
    }
    if (entity.mood === DOWN) {
      // Falling, then a heap: it stays where it fell and only fades with distance.
      if (entity.fall) poseFall(entity, dt);
      else entity.root.position.set(entity.restX, entity.restY, entity.restZ);
      fade(entity, distance, limit);
      entity.root.visible = true; entity.drawn = true;
      return;
    }
    // Startle: the nearest threat decides, by the pure rule above. A car is the
    // nearest of the cars; the helicopter counts only while it is low.
    if (entity.mood === IDLE) {
      const reach = heli ? startleReach(heli.agl) : hits && entity.roadside ? WILDLIFE_VIEW.roadsideStartle : WILDLIFE_VIEW.startle;
      const dx = heli ? entity.x - heli.x : 0, dz = heli ? entity.z - heli.z : 0;
      const near = !heli ? nearestThreat(entity) : reach > 0 ? Math.hypot(dx, dz) : Infinity;
      if (nextMood(IDLE, near, {reach, bird: entity.bird}) !== IDLE) startFlee(entity, course, heli ? dx : null, heli ? dz : null);
    }
    if (entity.mood === FLEE) {
      entity.travel += entity.speed * dt;
      const t = Math.min(1, entity.travel / entity.length);
      entity.x = entity.fromX + (entity.toX - entity.fromX) * t;
      entity.z = entity.fromZ + (entity.toZ - entity.fromZ) * t;
      entity.y = entity.fromY + (entity.toY - entity.fromY) * t;
      entity.mood = nextMood(FLEE, 0, {arrived: t >= 1});
    } else if (entity.mood === FLY) {
      entity.age += dt;
      const at = birdFlight({x: entity.fromX, y: entity.startY, z: entity.fromZ}, entity.dirX, entity.dirZ, entity.age);
      entity.x = at.x; entity.y = at.y; entity.z = at.z;
      if (entity.age > WILDLIFE_VIEW.birdGone) { entity.mood = GONE; hide(entity); return; }
    }
    // Turning and the idle-to-move blend.
    if (entity.yawTarget !== null) entity.yaw = turnToward(entity.yaw, entity.yawTarget, WILDLIFE_VIEW.turnRate * dt);
    const moving = entity.mood === FLEE || entity.mood === FLY ? 1 : 0;
    entity.blend += (moving - entity.blend) * Math.min(1, WILDLIFE_VIEW.blendRate * dt);
    entity.idleAction.weight = 1 - entity.blend; entity.moveAction.weight = entity.blend;
    entity.mixer.update(dt);
    const root = entity.root;
    root.position.set(entity.x, entity.y, entity.z);
    root.rotation.y = entity.yaw;
    fade(entity, distance, limit);
    root.visible = true; entity.drawn = true;
  }

  // Fade and shadows.
  function fade(entity, distance, limit, extra = 1) {
    const alpha = fadeAlpha(distance, limit) * extra;
    if (Math.abs(alpha - entity.alpha) > .01) {
      entity.alpha = alpha;
      for (let i = 0; i < entity.materials.length; i++) entity.materials[i].opacity = alpha;
    }
    const shadow = distance < WILDLIFE_VIEW.shadowReach;
    if (shadow !== entity.shadow) { entity.shadow = shadow; for (let i = 0; i < entity.meshes.length; i++) entity.meshes[i].castShadow = shadow; }
  }

  function hideAll() {
    if (shown) {
      group.visible = false; shown = false;
      for (let i = 0; i < entities.length; i++) hide(entities[i]);
      for (let i = 0; i < crossers.length; i++) hide(crossers[i]);
      drawnCount = 0;
    }
  }

  // ---- once a frame -----------------------------------------------------------
  // frame: enabled (the switch), hidden (menus and the Deep), course, runId (the
  // app's id for the race in hand), dt (0 while paused), worldVisible, heli (the
  // helicopter's view while flying, else null), and the cars: player, rival,
  // extras (the extra opponents, each {mesh}) and traffic; hits (the switch
  // wildlife-hits) and crusher (the player drives the monster truck); plenty (the
  // switch wildlife-plenty: more herds, more drawn, seen further; never from the air) and crossing (the race's
  // state.wildCrossing, or null: the animals that cross the road, drawn where the race has them). Reads only.
  function update(frame) {
    if (retired) return;
    const course = frame.course;
    if (!frame.enabled || frame.hidden || !course?.def) { hideAll(); report(frame.enabled ? 'hidden' : 'off'); return; }
    let heli = null;
    if (frame.heli?.heli) {
      const pose = frame.heli.heli;
      heliNow.x = pose.x; heliNow.y = pose.y; heliNow.z = pose.z; heliNow.agl = pose.y - (pose.groundY ?? 0);
      heli = heliNow;
    }
    if (frame.runId && frame.runId !== lastRun) {
      lastRun = frame.runId;
      const today = playDay();
      if (today !== countDay) { countDay = today; raceCount = 0; }
      raceCount++;
    }
    // The animals of the race in hand; from the air, the race there would be next.
    // With crossings (WILD-PLENTY), the race's own day and race number, so its herds and its crossing are of one race.
    const roadside = frame.hits === true, plenty = frame.plenty === true && !heli;
    const race = plenty ? crossingRace(frame.crossing) : null, crossing = race ? frame.crossing : null;
    const key = `${course.def.id}|${race ? `${race.playDay}.${race.raceNumber}` : heli ? raceCount + 1 : Math.max(1, raceCount)}|${heli ? 'air' : 'road'}|${roadside ? 'roadside' : ''}${plenty ? '|plenty' : ''}`;
    if (key !== planKey || planCourse !== course) {
      planKey = key; planCourse = course;
      const today = race?.playDay ?? playDay(), raceNumber = race?.raceNumber ?? (heli ? (today === countDay ? raceCount : 0) + 1 : Math.max(1, raceCount));
      planRace(course, raceNumber, today, roadside, plenty);
      // Leaving the helicopter or the course ends the count's animals too, so they
      // never stand in a race; planCount rebuilds them below if a count is still on.
      clearEntities('count'); countIndex.clear(); countKey = null;
    }
    if (crossing !== crossingState || (crossing && crossingCourse !== course)) planCrossers(course, crossing);
    const survey = heli && frame.heli.survey?.active && frame.heli.survey.courseId === course.def.id ? frame.heli.survey : null;
    const wantCount = survey ? `${survey.jobId}|${survey.animals.length}` : null;
    if (wantCount !== countKey) {
      countKey = wantCount;
      if (survey) planCount(course, survey); else { clearEntities('count'); countIndex.clear(); }
    }
    // The shutter click: an animal just counted gets its ring, where it stood.
    if (survey) for (let i = 0; i < survey.animals.length; i++) {
      const row = survey.animals[i];
      if (!row.counted) continue;
      const entity = countIndex.get(row.id);
      if (entity && !entity.ring) addRing(entity);
    }

    group.visible = frame.worldVisible !== false;
    shown = true;
    if (!entities.length && !crossers.length) { drawnCount = 0; report('no animals'); return; }

    // How far each animal is from the viewer: the player's car, or the helicopter.
    const viewer = heli ?? frame.player?.position;
    if (!viewer) { hideAll(); return; }
    const vx = viewer.x, vy = viewer.y ?? 0, vz = viewer.z;
    const {max, fade: limit} = drawLimits({heli: !!heli, plenty});
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i], model = models.get(e.species);
      if (e.mood === GONE || model?.status !== 'ready') { distances[i] = Infinity; continue; }
      const dx = e.x - vx, dy = e.y - vy, dz = e.z - vz;
      distances[i] = Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    const count = pickNearest(distances, limit, max, picked);
    for (let i = 0; i < entities.length; i++) entities[i].picked = false;
    for (let i = 0; i < count; i++) entities[picked[i]].picked = true;
    for (let i = 0; i < entities.length; i++) if (entities[i].drawn && !entities[i].picked) hide(entities[i]);
    if (!heli) gatherThreats(frame);
    const dt = Math.max(0, frame.dt ?? 0), hits = frame.hits === true;
    for (let i = 0; i < count; i++) {
      const e = entities[picked[i]];
      step(e, dt, course, heli, limit, distances[picked[i]], hits);
    }
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.ring && !e.blood) continue;
      const dx = e.x - vx, dy = e.y - vy, dz = e.z - vz, distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (e.ring) stepRing(e, dt, distance, limit);
      if (e.blood) {
        e.blood.material.opacity = WILDLIFE_VIEW.bloodOpacity * fadeAlpha(distance, limit);
        e.blood.visible = !e.fall && e.blood.material.opacity > .01;   // it spreads once the animal is down
      }
    }
    if (crossers.length) stepCrossers(frame, course, dt, vx, vy, vz, limit);
    drawnCount = count;
    report(shownState());
  }

  function dispose() {
    if (retired) return;
    retired = true;
    for (const entity of entities) release(entity);
    for (const entity of crossers) release(entity);
    entities = []; crossers = []; crossingState = null;
    for (const model of models.values()) if (model.gltf) disposeModel(model.gltf.scene);
    models.clear(); herds.clear(); countIndex.clear();
    ringGeometry?.dispose();
    scene.remove(group);
    group.clear();
  }

  return {
    group, update, dispose,
    get revision() { return revision; },
  };
}
