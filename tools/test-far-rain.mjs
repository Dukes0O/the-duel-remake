// FAR-RAIN: the rain is drawing and sound only. A world job driven with the rain falling (and the rain handed a state it
// cannot write to) replays exactly as it does dry, and no released course ever enables the rain, whatever the switches
// say. Then the arrival: one drop on the glass first, then more, then wet ground and puddles, with the sound coming in
// slowly behind it.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {App} from '../src/app.js';
import {COURSE} from '../src/config.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {Duel} from '../src/game.js';
import {createRainArrival} from '../src/render/rain-arrival.js';
import {createRainGlass} from '../src/render/rain-glass.js';
import {RAIN_LOOK} from '../src/render/rain-look.js';
import {RAIN_REGIONS, rainPlace, rainWanted} from '../src/render/rain-regions.js';
import {createRainSky} from '../src/render/rain-sky.js';
import {createRainView, inGroundBore} from '../src/render/rain-view.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {FAR_JOIN} from '../src/world/far-side/far-side-join.js';
import {FAR_SIDE_VISIT} from '../src/world/far-side/far-side-visit.js';
import {farToWorld} from '../src/world/far-side/far-side-region.js';
import {farSideHeightAt} from '../src/world/far-side/far-side-land.js';

const values = new Map();
globalThis.localStorage = {
  getItem: key => values.get(String(key)) ?? null,
  setItem: (key, value) => values.set(String(key), String(value)),
  removeItem: key => values.delete(String(key)),
};
globalThis.cancelAnimationFrame ??= () => {};
let checks = 0;
const check = (fn, label) => { fn(); checks++; if (process.env.VERBOSE) console.log('ok', label); };

// A view of the state that throws on any write, however deep.
function readOnly(target, path = 'state') {
  const seen = new WeakMap();
  const wrap = (value, where) => {
    if (value === null || typeof value !== 'object') return value;
    if (seen.has(value)) return seen.get(value);
    const proxy = new Proxy(value, {
      get(object, key) {
        const found = Reflect.get(object, key);
        return typeof found === 'function' ? found : wrap(found, `${where}.${String(key)}`);
      },
      set(_object, key) { throw Error(`The rain wrote ${where}.${String(key)}`); },
      deleteProperty(_object, key) { throw Error(`The rain deleted ${where}.${String(key)}`); },
      defineProperty(_object, key) { throw Error(`The rain defined ${where}.${String(key)}`); },
    });
    seen.set(value, proxy);
    return proxy;
  };
  return wrap(target, path);
}

function fingerprint(state) {
  const seen = new WeakSet();
  const text = JSON.stringify(state, (key, value) => {
    if (typeof value === 'function') return undefined;
    if (value && typeof value === 'object') { if (seen.has(value)) return '[seen]'; seen.add(value); }
    return typeof value === 'number' && !Number.isFinite(value) ? String(value) : value;
  });
  return createHash('sha256').update(text).digest('hex');
}

const FLAGS = {'hidden-road': true, 'scablands-runs': true, arsenal: true, 'arsenal-wave3': true, 'far-rain': true};
function hotDelivery() {
  values.clear();
  const app = new App(); app.audio.unlock = () => {};
  app.duel.featureFlags = createFeatureFlags({storage: null, overrides: FLAGS});
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
  assert.equal(app._saveProfile(), true);
  const state = app.duel.state;
  state.status = 'exploring'; state.playerId = app.player.id;
  state.hiddenRoadJourney = {id: 'test-yard', phase: 'arrived', departed: true}; state.wastelandGateDiscovered = true;
  assert.ok(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: EVERBURN_JOBS[0]}));
  assert.equal(app.duel.state.arena.mode, 'world-job');
  return app;
}

// Drive the same job twice with the same inputs: once dry, once with the rain drawn every frame.
function drive({rain}) {
  const app = hotDelivery(), scene = new THREE.Scene(), host = {};
  scene.fog = new THREE.Fog(0xb5bcbd, 200, 1500);
  const camera = new THREE.PerspectiveCamera(54, 16 / 9, .15, 2400);
  const view = rain ? createRainView({scene, qa: true, host}) : null;
  if (rain) host.__rain.start('far-side'), host.__rain.hold(false);
  const prints = [], dt = 1 / 60;
  let wantedFrames = 0, beads = 0, added = 0;
  for (let frame = 0; frame < 900; frame++) {
    const phase = Math.floor(frame / 150);
    app.duel.setInput({throttle: phase % 3 === 2 ? 0 : 1, brake: phase % 3 === 2 ? .6 : 0, steer: [0, .35, -.25, 0, .5, -.4][phase]});
    app.advance(dt);
    if (view) {
      const state = app.duel.state, course = app.duel.course;
      const p = course.worldAt(state.s, state.lateral);
      camera.position.set(p.x - Math.sin(p.heading) * 8.7, p.y + 3.6, p.z - Math.cos(p.heading) * 8.7);
      camera.lookAt(p.x, p.y + 1, p.z); camera.updateMatrixWorld();
      app.cameraMode = frame < 450 ? 'hood' : 'chase';
      if (view.update({app, state: readOnly(state), course, camera, dt})) added++;
      if (host.__rain.status().wanted) wantedFrames++;
      beads = Math.max(beads, host.__rain.status().beads);
    }
    if (frame % 30 === 29) prints.push(fingerprint(app.duel.state));
  }
  return {prints, wantedFrames, beads, added, status: host.__rain?.status(), scene};
}

check(() => {
  const dry = drive({rain: false}), wet = drive({rain: true});
  assert.ok(wet.wantedFrames > 850, 'the rain really fell on the wet run');
  assert.ok(wet.beads > 1, 'and more beads than the first drop were on the glass');
  assert.ok(wet.status.wet > 0, 'and the ground was wetting');
  assert.ok(wet.status.tilesReady > 0, 'and wet ground was laid on the real ground');
  assert.equal(wet.added, 1, 'the rain adds its meshes once');
  assert.equal(dry.prints.length, 30);
  assert.deepEqual(wet.prints, dry.prints, 'a world job replays exactly with the rain drawn');
}, 'a replay with rain on matches one with it off');

// The wet ground lies on the ground as the place draws it (the Scablands' coarse lattice stands above the land's own height
// in a hollow), and on the course's own ground where a place draws none. Round 1's near ground stayed dry for want of this.
check(() => {
  const app = hotDelivery(), state = app.duel.state, course = app.duel.course, lift = RAIN_LOOK.ground.lift;
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .15, 2400);
  const p = course.worldAt(state.s, state.lateral);
  camera.position.set(p.x, p.y + 3.6, p.z); camera.lookAt(p.x + 10, p.y, p.z); camera.updateMatrixWorld();
  const laid = drawnAt => {
    const scene = new THREE.Scene(), host = {};
    scene.fog = new THREE.Fog(0xb5bcbd, 200, 1500);
    if (drawnAt) { const place = new THREE.Group(), world = new THREE.Group(); place.userData.drawnGroundHeightAt = drawnAt; world.add(place); scene.add(world); }
    const view = createRainView({scene, qa: true, host});
    host.__rain.start('far-side'); host.__rain.advance(RAIN_LOOK.arrival.wetFullAt);
    for (let frame = 0; frame < 400 && host.__rain.status().tilesReady < 4; frame++) view.update({app, state: readOnly(state), course, camera, dt: 0});
    assert.ok(host.__rain.status().tilesReady >= 4, 'wet ground was laid');
    const position = scene.getObjectByName('Rain wet ground').geometry.attributes.position, points = [];
    for (let i = 0; i < position.count; i++) if (position.getX(i) !== 0 || position.getZ(i) !== 0) points.push([position.getX(i), position.getY(i), position.getZ(i)]);
    view.dispose();
    return points;
  };
  const drawn = (x, z) => 40 + x * .01 - z * .02;
  const onDrawn = laid(drawn);
  assert.ok(onDrawn.length > 100);
  for (const [x, y, z] of onDrawn) assert.ok(Math.abs(y - (drawn(x, z) + lift)) < 1e-3, 'on the drawn ground, just above it');
  const onCourse = laid(null);
  for (const [x, y, z] of onCourse.slice(0, 40)) {
    const near = course.nearest(x, z, state.s);
    assert.ok(Math.abs(y - (course.groundAt(near.s, near.lateral).y + lift)) < 1e-3, 'on the course ground where nothing is drawn');
  }
}, 'the wet ground lies on the ground as drawn');

// No released course rains: not with the switch on, not with every region forced, not with a step asking for rain.
check(() => {
  const released = new Set(COURSE.map(event => event.id));
  for (const id of Object.keys(RAIN_REGIONS)) assert.ok(!released.has(id), `${id} is a region, not a course`);
  const all = () => true, scene = new THREE.Scene(), host = {};
  const view = createRainView({scene, qa: true, host}), camera = new THREE.PerspectiveCamera();
  const lit = {fog: 0xdec1a0, top: '#466d86', horizon: '#f6bc82', ground: 0x714226, sun: 3.3, hemi: 1.65, env: .85};
  for (const [index, event] of COURSE.entries()) {
    const duel = new Duel({seed: 7});
    duel.featureFlags = createFeatureFlags({storage: null, overrides: Object.fromEntries(Object.keys(FEATURE_STATES).map(name => [name, true]))});
    duel.startCampaign({startStage: index, seed: 7, mode: 'duel'});
    const state = duel.state, course = duel.course;
    assert.equal(course.def.id, event.id);
    for (const regionId of [null, ...Object.keys(RAIN_REGIONS)]) for (const weather of [null, 'rain', 'rain-night']) {
      const place = {...(rainPlace(state, course) ?? {courseId: course.def.id}), regionId, weather};
      assert.equal(rainWanted(place, {enabled: all, released, forcedRegion: regionId}), false, `${event.id} never rains`);
    }
    host.__rain.start('far-side'); host.__rain.hold(false);
    for (let frame = 0; frame < 3; frame++) assert.equal(view.update({app: {duel}, state: readOnly(state), course, camera, dt: 1 / 60}), false);
    assert.equal(host.__rain.status().wanted, false, `${event.id}: forced rain is refused`);
    assert.equal(view.lighting(lit), lit, `${event.id}: the light is the course's own, the same object`);
  }
  assert.equal(scene.getObjectByName('Rain (FAR-RAIN)').children.length, 0, 'nothing was built for any released course');
  // And for players the switch is off.
  assert.equal(createFeatureFlags({storage: null, qa: false}).enabled('far-rain'), false);
  assert.equal(FEATURE_STATES['far-rain'], 'dev');
}, 'a released course never enables it');

// FAR-REGION: no rain falls in a bored tube. The Far Side's bore is a ground tube (src/world/ground-tunnels.js), not one of the
// oval's tunnels, and in the first look the rain fell inside it. In the bore, at its floor, the player is sheltered (in the
// car or on foot); out in the valley, and on the Teeth right above the bore, they are not.
check(() => {
  const duel = new Duel({seed: 7, featureFlags: createFeatureFlags({storage: null, overrides: {...FLAGS, 'far-side-open': true}})});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'titan_monster', seed: 7, opponents: [], job: FAR_SIDE_VISIT}));
  duel.state.status = 'racing';
  const {state, course} = duel, mouth = FAR_JOIN.farSide.mouth;
  assert.ok(course.groundTunnels, 'the course has the bore');
  const put = (x, z, feet) => {
    const at = course.nearest(x, z, state.s);
    Object.assign(state, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral, groundHeight: feet, prevGroundHeight: feet,
      _jumpY: feet, airborne: false, airHeight: 0, onFoot: false});
  };
  const scene = new THREE.Scene(), host = {}, camera = new THREE.PerspectiveCamera(54, 16 / 9, .15, 2400);
  scene.fog = new THREE.Fog(0xb5bcbd, 200, 1500);
  const view = createRainView({scene, qa: true, host});
  host.__rain.start('far-side'); host.__rain.hold(false);
  const sheltered = () => { view.update({app: {duel}, state: readOnly(state), course, camera, dt: 1 / 60}); return host.__rain.status().sheltered; };
  // In the Far Side's tube, 60 m in from its mouth, on its floor.
  put(mouth.x, mouth.z - 60, mouth.y + 60 * FAR_JOIN.grade);
  assert.equal(inGroundBore(state, course), true, 'in the bore');
  assert.equal(sheltered(), true, 'the rain knows it is sheltered in the bore');
  // In the Scablands' tube too.
  const home = FAR_JOIN.scablands.mouth;
  put(home.x, home.z + 50, home.y - 50 * FAR_JOIN.grade);
  assert.equal(sheltered(), true, 'and in the Scablands tube');
  // Out of the mouth, in the valley.
  const valley = farToWorld(0, -380);
  put(valley.x, valley.z, farSideHeightAt(0, -380));
  assert.equal(sheltered(), false, 'out in the valley it rains');
  // On the Teeth above the bore: the same x and z as in the bore, the feet on the hill.
  put(mouth.x, mouth.z - 60, mouth.y + 60 * FAR_JOIN.grade + 40);
  assert.equal(inGroundBore(state, course), false, 'above the bore is not in it');
  assert.equal(sheltered(), false, 'and it rains there');
  // On foot in the bore.
  Object.assign(state, {onFoot: true, fighter: {x: mouth.x, y: mouth.y + 30 * FAR_JOIN.grade, z: mouth.z - 30}});
  assert.equal(sheltered(), true, 'on foot in the bore');
  view.dispose();
}, 'no rain in a bored tube');

// The arrival, on the rain's own clock.
check(() => {
  const look = RAIN_LOOK.arrival, arrival = createRainArrival(look);
  const glass = createRainGlass({kind: 'windscreen', capacity: RAIN_LOOK.glass.beads});
  const window = {width: 760, height: 430};
  let soundBefore = -1, wetAt = null, puddlesAt = null, ones = 0, seenMore = false;
  for (let t = 0; t < 200; t += 1 / 30) {
    const before = arrival.levels.elapsed, levels = arrival.step(1 / 30, {raining: true});
    if (arrival.firstDropBetween(before, levels.elapsed)) glass.drop(0, 0, RAIN_LOOK.glass.firstDropRadiusMm, {sits: true});
    glass.step(1 / 30, {rate: levels.drops * RAIN_LOOK.glass.hitsPerSecond, ...window});
    if (levels.elapsed < look.firstDropAt) assert.equal(glass.count, 0, 'nothing on the glass before the first drop');
    else if (levels.elapsed < look.secondDropAt) { assert.equal(glass.count, 1, 'a single drop, alone'); ones++; }
    if (levels.elapsed > look.dropsFullAt) seenMore ||= glass.count > 20;
    assert.ok(levels.sound >= soundBefore - 1e-9, 'the sound only comes in'); soundBefore = levels.sound;
    if (levels.elapsed < look.firstDropAt) assert.equal(levels.sound, 0, 'silence before the first drop');
    if (wetAt === null && levels.wet > .05) wetAt = levels.elapsed;
    if (puddlesAt === null && levels.puddles > .05) puddlesAt = levels.elapsed;
  }
  assert.ok(ones > 30, 'the first drop sits alone on the glass for a while');
  assert.ok(seenMore, 'then many');
  assert.ok(wetAt > look.firstDropAt && puddlesAt > wetAt, 'the ground wets after the first drop, and the puddles after that');
  const sound = createRainArrival(look);
  sound.step(look.firstDropAt + 4, {raining: true});
  assert.ok(sound.levels.sound < .05, 'the sound comes in slowly');
  // Once it stops, the ground stays wet a long while.
  const wet = arrival.levels.wet;
  arrival.step(30, {raining: false});
  assert.ok(arrival.levels.wet > wet * .8 && arrival.levels.drops === 0, 'the ground dries slowly after the rain');
}, 'one drop first, then more, then wet ground and puddles, the sound slowly');

// The first drop is plain to see from either seat: 25 to 35 pixels across on a 1080-line screen at the game's field of
// view, near the middle third of the view (round 1's verdict). Most beads on the windscreen are 8 to 16 pixels across.
check(() => {
  const lines = 1080, glassHeightMm = 2 * Math.tan(THREE.MathUtils.degToRad(55) / 2) * RAIN_LOOK.glass.distance * 1000;
  const acrossOnGlass = radiusMm => 2 * radiusMm / glassHeightMm * lines;
  const first = [acrossOnGlass(RAIN_LOOK.glass.firstDropRadiusMm), 2 * RAIN_LOOK.lens.firstDropRadius * lines];
  for (const size of first) assert.ok(size >= 25 && size <= 35, `the first drop is ${size.toFixed(1)} px across`);
  const [x, y] = RAIN_LOOK.glass.firstDropAt;
  assert.ok(Math.abs(x) < 16 / 9 / 6 && Math.abs(y) < 1 / 6, 'in the middle third of the view');
  const glass = createRainGlass({kind: 'windscreen', capacity: 400, look: {...RAIN_LOOK.glass, runRadiusMm: 1e3}});
  glass.step(1, {rate: 300, width: glassHeightMm * 16 / 9, height: glassHeightMm});
  const sizes = glass.snapshot().map(bead => acrossOnGlass(bead.r)).sort((a, b) => a - b);
  const within = sizes.filter(size => size >= 8 && size <= 16).length / sizes.length;
  assert.ok(sizes.length > 100 && within > .7, `most beads are 8 to 16 px across (${(within * 100).toFixed(0)}%)`);
}, 'the first drop is seen, and the beads are the size of beads');

// The sky closes over in proportion, and returns the very same settings when there is no rain.
check(() => {
  const sky = createRainSky(), day = {fog: 0xdec1a0, top: '#466d86', horizon: '#f6bc82', ground: 0x714226, sunColor: 0xffddac,
    cloudTint: [.88, .89, .86], sun: 3.3, hemi: 1.65, env: .85, exposure: 1.04, bloom: .18, fogNear: 260, fogFar: 1650, sunStrength: 1, cloudCover: 1};
  assert.equal(sky.apply(day), day);
  sky.amount = 1;
  const grey = sky.apply(day);
  assert.ok(grey.sun < day.sun * .2 && grey.fogFar < day.fogFar, 'the sun goes in and the distance closes');
  const fog = new THREE.Color().setRGB(...grey.fog), saturation = 1 - Math.min(fog.r, fog.g, fog.b) / Math.max(fog.r, fog.g, fog.b);
  assert.ok(saturation < .25, 'the sky is grey, a little cool, not the desert colour');
  const night = sky.apply({...day, fog: 0x101820}), nightFog = new THREE.Color().setRGB(...night.fog);
  assert.ok(nightFog.r + nightFog.g + nightFog.b < fog.r + fog.g + fog.b, 'rain never lights up a night');
}, 'the grey sky');

console.log(`FAR-RAIN: ${checks} checks passed.`);
