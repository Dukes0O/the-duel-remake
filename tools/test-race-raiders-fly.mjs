import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {launchRaider, stepRaiderFlights} from '../src/raider-flight.js';
import {damageRaider, stepRaiders} from '../src/raiders.js';
import {runDownRaiders} from '../src/arena/modes/world-job.js';
import {stepRiderCrew} from '../src/arena/modes/road-riders.js';
import {syncHomeGround} from '../src/arena/modes/home-ground.js';
import {startHomeRaid, stepHomeRaid} from '../src/world/open/home-raid-rule.js';
import {newHome, groundCentre} from '../src/world/open/home-rule.js';
import {createCombatScene} from '../src/combat-scene.js';
import {facingChaseView} from '../src/world-job-camera.js';
import * as THREE from 'three';
import {createRiggedFighterFigures} from '../src/rigged-fighter.js';

function race(seed = 1989, featureFlags) {
  const duel = new Duel({seed, featureFlags});
  duel.startCampaign({mode: 'wasteland', startStage: 0, opponentCount: 1, discoveredGate: true});
  Object.assign(duel.state, {status: 'racing', countdown: 0, traffic: [], opponents: []});
  return duel;
}

test('a 60 km/h strike flies at least 40 m, bounces, rests and counts once', () => {
  const duel = race(), state = duel.state, raider = state.raids.zones[0].raiders[0];
  // Pick a landing from the real seed stream, without overriding its ending.
  while (true) {
    const flight = launchRaider(duel, raider, {impact: {x: 1, z: 0}, speedMps: 60 / 3.6});
    if (!flight.fireworks) break;
    delete raider.launch;
  }
  const flight = raider.launch;
  damageRaider(duel, raider, raider.health, {source: 'car'});
  stepRaiderFlights(duel, flight.duration / 2);
  assert.ok(flight.figure.y > raider.y + 10);
  stepRaiderFlights(duel, flight.duration / 2 + .25);
  assert.ok(flight.figure.y > flight.figure.groundY, 'landing bounces');
  stepRaiderFlights(duel, .25);
  assert.ok(Math.hypot(flight.figure.x - raider.x, flight.figure.z - raider.z) >= 40);
  assert.equal(flight.figure.y, flight.figure.groundY);
  stepRaiders(duel, 180);
  assert.equal(raider.outForRace, true);
  assert.equal(raider.knockedDown, true);
  assert.equal(state.combat.scoring.knockdowns, 1);
  assert.equal(damageRaider(duel, raider, 100), false);
});

test('independent seeded endings have the specified mix and do not consume game RNG', () => {
  const duel = race(), counts = {rpg: 0, crossbow: 0};
  for (const weapon of Object.keys(counts)) for (let seed = 1; seed <= 1200; seed++) {
    duel.course.seed = seed;
    const raider = {...duel.state.raids.zones[0].raiders[0], weapon};
    const flight = launchRaider(duel, raider);
    counts[weapon] += Number(flight.fireworks);
    const repeat = launchRaider(duel, {...raider, launch: undefined, launchCount: 0});
    assert.deepEqual(flight, repeat);
  }
  assert.ok(counts.rpg > 720 && counts.rpg < 880, JSON.stringify(counts));
  assert.ok(counts.crossbow > 240 && counts.crossbow < 360, JSON.stringify(counts));
});

test('seen car hits give both weapons two seeded fireworks in three', () => {
  const duel = race(1989, {'raider-flight-seen': true});
  for (const weapon of ['rpg', 'crossbow']) {
    let shells = 0;
    for (let seed = 1; seed <= 1200; seed++) {
      duel.course.seed = seed;
      const actor = {...duel.state.raids.zones[0].raiders[0], weapon};
      shells += Number(launchRaider(duel, actor).fireworks);
    }
    assert.ok(shells > 720 && shells < 880, weapon);
  }
});

test('moving chase camera sees every flight and each timed burst', () => {
  const duel = race(1989, {'raider-flight-seen': true}), state = duel.state;
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .15, 2400);
  const events = [];
  duel.onChange((_, event) => { if (event.arenaTell) events.push(event.arenaTell); });
  for (const night of [false, true]) for (const speed of [7, 60 / 3.6, 70]) {
    state.arena = night ? {worldJob: {night2: {night}}} : null;
    const ground = duel.course.groundAt(state.s, state.lateral);
    const heading = ground.heading + .4;
    state.headingError = .4;
    state.speedMph = speed / .44704;
    const sin = Math.sin(heading), cos = Math.cos(heading);
    function inPicture(at, age) {
      const view = facingChaseView({x: ground.x + age * speed * sin, y: ground.y,
        z: ground.z + age * speed * cos}, heading, {back: 8.7, height: 3.65});
      camera.position.copy(view.position);
      camera.lookAt(view.target.x, view.target.y, view.target.z);
      camera.updateMatrixWorld();
      const ndc = new THREE.Vector3(at.x, at.y, at.z).project(camera);
      assert.ok([ndc.x, ndc.y, ndc.z].every(n => Math.abs(n) <= 1), JSON.stringify({ndc, age, speed}));
    }
    for (const weapon of ['rpg', 'crossbow']) {
      const endings = new Set();
      for (let n = 0; n < 32 && endings.size < 2; n++) {
        events.length = 0;
        const actor = {...ground, x: ground.x + 2 * sin, z: ground.z + 2 * cos, id: n, weapon};
        const flight = launchRaider(duel, actor);
        assert.equal(launchRaider(duel, actor), flight);
        assert.equal(events.filter(e => e.cue === 'raider.thump').length, 1);
        assert.deepEqual(state.combat.bursts.slice(-2).map(b => [b.kind, b.x, b.z]),
          [['raider-dust', ground.x, ground.z], ['raider-smoke', ground.x, ground.z]]);
        endings.add(flight.fireworks);
        for (let tick = 1; tick <= 240 && state.combat.raiderFlights.includes(flight); tick++) {
          events.length = 0;
          stepRaiderFlights(duel, 1 / 60);
          if (!flight.hidden) inPicture(flight.figure, flight.age);
          if (!flight.fireworks && tick <= 60) assert.equal(flight.hidden, false);
          for (const e of events.filter(e => e.cue === 'raider.fireworks')) {
            inPicture(e.position, flight.age);
            if (weapon === 'rpg') {
              const along = (e.position.x - actor.x) * sin + (e.position.z - actor.z) * cos;
              assert.ok(along >= 25 && along <= 40);
            }
          }
        }
        assert.ok(flight.hidden);
        assert.equal(flight.fired, flight.shells.length);
        if (!flight.fireworks) {
          // He does not vanish from clear air: dust at the landing, inside the picture.
          const dust = state.combat.bursts.at(-1);
          assert.equal(dust.kind, 'raider-dust');
          inPicture(dust, flight.duration);
        }
      }
      assert.equal(endings.size, 2);
    }
  }
});

test('night rockets vanish into three to five timed shells, even after their wave is removed', () => {
  const duel = race();
  duel.state.arena = {mode: 'world-job', worldJob: {night2: {night: true}}};
  let raider, flight;
  for (let n = 0; !flight?.fireworks; n++) {
    raider = {...duel.state.raids.zones[0].raiders[0], id: `rocket-${n}`, weapon: 'rpg'};
    flight = launchRaider(duel, raider);
  }
  const events = [];
  duel.onChange((_, event) => events.push(event));
  duel.state.raids.zones = [];
  stepRaiders(duel, flight.duration / 2 - .01);
  assert.equal(flight.hidden, false);
  stepRaiders(duel, .02);
  assert.equal(flight.hidden, true);
  assert.equal(flight.fired, 1);
  assert.equal(flight.figure.x, raider.x, 'rocket fireworks rise vertically');
  assert.equal(flight.figure.z, raider.z);
  stepRaiders(duel, 2);
  assert.ok(flight.fired >= 3 && flight.fired <= 5);
  assert.equal(events.filter(e => e.arenaTell?.cue === 'raider.fireworks').length, flight.fired);
  assert.ok(duel.state.combat.bursts.filter(b => b.kind === 'raider-fireworks').every(b => b.stars.length === 24));
});

test('world-job run-overs and open-land crews share the effect without changing their score or wave rules', () => {
  for (const open of [false, true]) {
    const duel = race(), state = duel.state, actor = state.raids.zones[0].raiders[0];
    const world = {actors: [actor], ...(open ? {open: {partOfDay: 'dark'}} : {})};
    state.arena = {mode: 'world-job', worldJob: world};
    Object.assign(state, {s: actor.s, lateral: actor.lateral, speedMph: 60 / 1.609344});
    actor.ambushKey = 'story-raid';
    if (open) {
      actor.riderCrew = true;
      // Use the native crew contact path. No crew goal is needed in open land.
      stepRiderCrew(duel, world, {}, 1 / 60);
    } else runDownRaiders(duel, world, actor);
    assert.ok(actor.launch);
    assert.equal(actor.knockedDown, true);
    assert.equal(actor.health, 0);
    assert.equal(actor.outForRace, undefined);
    assert.equal(state.combat.scoring.knockdowns, open ? 0 : 1);
    assert.equal(state.combat.notorietyEvents?.length ?? 0, 0);
    assert.equal(actor.launch.night, open);
    stepRaiders(duel, 20);
    assert.equal(actor.knockedDown, true);
    assert.equal(world.actors.length, 1, 'the effect cannot remove wave actors');
  }
});

test('Home Ground resyncs cannot reset flight, and raids keep identical rewards, outcome and timing', () => {
  const results = [];
  for (const enabled of [false, true]) {
    const duel = race(), state = duel.state;
    duel.featureFlags = {enabled: name => name === 'raider-flight' ? enabled : true};
    const home = newHome('Flight test'), raid = startHomeRaid(home, 51, false);
    const live = {on: true, raid};
    const world = {actors: [], job: {steps: [{kind: 'roam'}], stepIndex: 0},
      open: {partOfDay: 'dark', world: {seed: 51}, parts: {home: live}}};
    state.arena = {mode: 'world-job', worldJob: world};
    state.speedMph = 60 / 1.609344;
    syncHomeGround(duel, world);
    for (const actor of world.actors) runDownRaiders(duel, world, actor);
    const flight = world.actors[0].launch;
    assert.equal(!!flight, enabled);
    assert.equal(state.combat.scoring.knockdowns, 0, 'home owns its rewards');
    const result = stepHomeRaid(home, raid, {onFoot: false, carPosition: groundCentre(home),
      actors: world.actors, difficulty: 'medium'}, 1 / 60, 51);
    results.push(result);
    live.raid = result.raid;
    if (enabled) {
      stepRaiders(duel, .5);
      const pose = {...flight.figure};
      syncHomeGround(duel, world);
      assert.deepEqual(flight.figure, pose);
      assert.equal(world.actors[0].launch, flight);
      live.raid = {...live.raid, riders: [...live.raid.riders,
        {...live.raid.riders[0], id: 'fresh-chaser', health: 50, fled: false}]};
      syncHomeGround(duel, world);
      const chaser = world.actors.at(-1);
      assert.equal(chaser.launch, undefined, 'a reinforcement cannot inherit the first guard’s flight');
      runDownRaiders(duel, world, chaser);
      assert.ok(chaser.launch && chaser.launch !== flight);
      live.raid = null;
      syncHomeGround(duel, world);
      stepRaiders(duel, .5);
      assert.equal(world.actors.length, 0);
      assert.ok(flight.age >= 1, 'flight survives removal of the home raid');
    }
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1].raid.outcome, 'won');
});

test('old resting flights cannot hide a live raider and drawing cannot change the simulation', () => {
  const duel = race(), state = duel.state, actor = state.raids.zones[0].raiders[0];
  state.raids.zones = [{...state.raids.zones[0], raiders: [actor]}];
  state.combat.raiderFlights = Array.from({length: 24}, (_, n) => ({finished: true,
    figure: {x: actor.x + n + 1, y: actor.y, z: actor.z, yaw: 0, crewId: 'tusk', knockedDown: true}}));
  const scene = createCombatScene(undefined, {loadFighterAsset: () => new Promise(() => {})});
  const before = JSON.stringify({raids: state.raids, combat: state.combat});
  scene.update(duel);
  scene.update(duel);
  assert.equal(JSON.stringify({raids: state.raids, combat: state.combat}), before);
  const plates = scene.group.getObjectByName('fighter-plates');
  assert.ok(plates?.visible);
  // Each fallback figure's first plate is its torso, so its translation proves
  // the standing fighter got the first slot rather than a historic landing.
  const matrix = plates.instanceMatrix.array;
  assert.ok(Math.abs(matrix[12] - actor.x) < .001);
  assert.ok(Math.abs(matrix[14] - actor.z) < .001);
  scene.dispose();
});

test('rigged flailing and ordinary knockdowns keep identical bones when a snapshot is rendered twice', async () => {
  const scene = new THREE.Group(), geometry = new THREE.BoxGeometry(.5, 1, .3);
  const count = geometry.attributes.position.count, weights = new Float32Array(count * 4);
  for (let n = 0; n < count; n++) weights[n * 4] = 1;
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial());
  const bone = new THREE.Bone(); bone.name = 'upper_arm_L';
  mesh.add(bone); mesh.bind(new THREE.Skeleton([bone])); scene.add(mesh);
  const animations = ['idle', 'walk', 'jump', 'knockdown'].map(name => new THREE.AnimationClip(name, 2,
    [new THREE.QuaternionKeyframeTrack('upper_arm_L.quaternion', [0, 1, 2],
      [0, 0, 0, 1, .47942554, 0, 0, .87758256, .47942554, 0, 0, .87758256])]));
  const view = createRiggedFighterFigures({loadAsset: async () => ({scene, animations})});
  const figure = {x: 0, y: 3, z: 0, yaw: 0, crewId: 'tusk', knockedDown: true};
  const options = {active: true, enabled: true, time: 4};
  view.update([figure], options);
  await new Promise(resolve => setImmediate(resolve));
  for (const flightPose of [undefined, {pitch: 1, roll: .2, flail: .8}, undefined]) {
    figure.flightPose = flightPose;
    view.update([figure], options);
    const drawn = view.group.getObjectByName('rigged-fighter-0').getObjectByName('upper_arm_L');
    const first = drawn.quaternion.toArray();
    view.update([figure], options);
    assert.deepEqual(drawn.quaternion.toArray(), first);
    if (!flightPose) assert.ok(Math.abs(first[0]) > .4, 'the held knockdown cannot return to rest');
  }
  view.dispose();
});

test('30, 60 and 144 Hz agree on night arc, shells and falling stars at the same elapsed time', () => {
  const poses = [];
  for (const hz of [30, 60, 144]) {
    const duel = race(), actor = duel.state.raids.zones[2].raiders[1];
    duel.state.arena = {worldJob: {night2: {night: true}}};
    const flight = launchRaider(duel, actor, {impact: {x: 1, z: 0}, speedMps: 60 / 3.6});
    assert.equal(flight.fireworks, true);
    for (let n = 0; n < hz * 2; n++) {
      for (const burst of duel.state.combat.bursts) burst.age += 1 / hz;
      stepRaiderFlights(duel, 1 / hz);
    }
    const shell = duel.state.combat.bursts.find(b => b.kind === 'raider-fireworks');
    poses.push([flight.figure.x, flight.figure.y, flight.figure.z, flight.fired,
      ...shell.stars.flatMap(star => [star.x, star.y, star.z, star.fade])]);
  }
  for (const pose of poses.slice(1)) pose.forEach((value, n) => assert.ok(Math.abs(value - poses[0][n]) < 1e-8));
});


test('round two shares the old 768-point ceiling at eight cars and only draws from state', () => {
  const duel = new Duel({seed: 1989});
  duel.startCampaign({mode: 'wasteland', startStage: 0, opponentCount: 7, discoveredGate: true});
  const state = duel.state;
  state.status = 'racing';
  // The campaign caps its field at three rivals. Saturate the drawing fixture
  // with seven distinct car records without changing that game rule.
  state.opponents = Array.from({length: 7}, (_, index) => ({...state.opponents[index % state.opponents.length], id: `view-car-${index}`}));
  assert.equal(state.opponents.length, 7);
  const actor = state.raids.zones[2].raiders[1];
  const flight = launchRaider(duel, actor);
  assert.ok(flight.fireworks);
  stepRaiderFlights(duel, 1.64);
  const shell = state.combat.bursts.find(b => b.kind === 'raider-fireworks');
  const scene = createCombatScene(undefined, {loadFighterAsset: () => new Promise(() => {})});
  const fresh = createCombatScene(undefined, {loadFighterAsset: () => new Promise(() => {})});
  const stars = scene.group.getObjectByName('raider-firework-stars');
  assert.equal(stars.geometry.attributes.position.count, 768, 'same reserved point budget as round one');
  const shapes = [];
  for (const id of [3, 4, 5]) {
    state.combat.bursts = [{...shell, id}];
    const before = JSON.stringify(state.combat);
    scene.update(duel);
    const first = Array.from(stars.geometry.attributes.position.array);
    assert.ok(stars.geometry.drawRange.count > 24, 'one shell has more drawn stars than round one');
    scene.update(duel);
    fresh.update(duel);
    assert.deepEqual(Array.from(stars.geometry.attributes.position.array), first, 'held drawing is stable');
    assert.deepEqual(Array.from(fresh.group.getObjectByName('raider-firework-stars').geometry.attributes.position.array), first,
      'a fresh renderer draws the same shell without flight history');
    assert.equal(JSON.stringify(state.combat), before, 'drawing never writes simulation effects or score');
    shapes.push(first);
  }
  assert.notDeepEqual(shapes[0], shapes[1]);
  assert.notDeepEqual(shapes[1], shapes[2]);
  const light = scene.group.getObjectByName('raider-firework-light');
  assert.ok(light.intensity > 1000 && light.distance > 60, 'the flash reaches ground below the night apex');
  for (const count of [4, 8, 32]) {
    state.combat.bursts = Array.from({length: count}, (_, id) => ({...shell, id}));
    scene.update(duel);
    assert.ok(stars.geometry.drawRange.count <= 768, 'crowded shells share the fixed ceiling');
    assert.ok(Array.from(stars.geometry.attributes.position.array).every(Number.isFinite));
  }
  state.combat.bursts = [];
  scene.update(duel);
  assert.equal(stars.visible, false);
  assert.equal(light.intensity, 0);
  scene.dispose(); fresh.dispose();
});
