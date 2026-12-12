// DAY-3-LOOKS: the girder sack's lob and its burst, the ships on Day 3's ships way, the tow at dawn and its light, and
// Bess in the forge yard (docs/story/day-3-looks.md, settled 9 December 2026). Memory-only saves.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {App} from '../src/app.js';
import {beginLedger} from '../src/story/ledger-save.js';
import {applyChoice} from '../src/story/ledger.js';
import {newWorld} from '../src/world/open/open-record.js';
import {DAY_3_YARD_BESS, day3Job} from '../src/world/jobs/day-3.js';
import {GAS_RUN_PATHS} from '../src/world/jobs/gas-run.js';
import {night2Point} from '../src/world/jobs/night-2-sites.js';
import {LAND} from '../src/world/scablands-names.js';
import {SCABLANDS_SOLIDS} from '../src/world/scablands-scene.js';
import {getScablandsShipsDrawn, resetScablandsGroundEdit} from '../src/world/scablands-ground.js';
import {SHIPS} from '../src/world/ships-layout.js';
import {SHIPS_ASSET, createShipsScene} from '../src/world/ships-scene.js';
import {prepareShipsSolids, shipsHullSolids, shipsSolidsReady} from '../src/world/ships-solids.js';
import {pushOutOfSolids} from '../src/world/scablands-solids.js';
import {DAY_3_TOW, createDay3Tow, day3TowFrame} from '../src/world/day-3-tow-look.js';
import {createSceneLighting} from '../src/scene-lighting.js';
import {GIRDER_MEN, createGirderMen, girderMenFrame, lobSeconds} from '../src/world/girder-men-look.js';

const flags = new Set(['hidden-road', 'story-choices', 'warlord-cards', 'story-day-3']);
const night3 = () => {
  const world = newWorld({seed: 37, night: 3, embers: 2});
  return {...world, ledger: applyChoice(world.ledger, {id: 'fixture/0', effects: [{type: 'word', person: 'walkers', set: 'Friendly'},
    {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch on the fence.'}]}).ledger};
};

function withDay3(run) {
  const memory = new Map();
  const saved = {localStorage: globalThis.localStorage, cancelAnimationFrame: globalThis.cancelAnimationFrame};
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    app.audio.unlock = () => {};
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const world = night3();
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    const started = beginLedger(profile, {seed: 37, night: 3, embers: 2}).profile;
    app.profile = {...started, story: {...started.story, ledger: {...world.ledger, version: 1}, open: world.open}};
    assert(app._saveProfile());
    assert(app.visitWasteland());
    const worldJob = () => app.duel.state.arena.worldJob;
    const tick = (seconds = .08) => app.advance(seconds);
    const stepId = () => worldJob().job.steps[worldJob().job.stepIndex]?.id;
    const tell = n => { tick(); for (let i = 0; i < n; i++) { worldJob().talkAction = {type: 'advance'}; tick(); } };
    const choose = words => {
      const index = worldJob().job.stepState.screen.options.findIndex(option => option.words.startsWith(words));
      assert(index >= 0, words);
      worldJob().talkAction = {type: 'select', index};
      tick();
    };
    assert(app.startChapter('story-day-3'));
    run({app, worldJob, tick, stepId, tell, choose});
  } finally {
    globalThis.localStorage = saved.localStorage;
    globalThis.cancelAnimationFrame = saved.cancelAnimationFrame;
    resetScablandsGroundEdit();
  }
}

// The hull solids as boxes on the ground plan, standing above the sand.
const hullBoxes = () => shipsHullSolids().filter(row => row.base + row.height > .3)
  .map(row => [row.x - row.halfX, row.z - row.halfZ, row.x + row.halfX, row.z + row.halfZ]);
function clearance(points, boxes) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const steps = Math.max(1, Math.ceil(Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z)));
    for (let k = 0; k <= steps; k++) {
    const t = k / steps, x = points[i].x + (points[i + 1].x - points[i].x) * t, z = points[i].z + (points[i + 1].z - points[i].z) * t;
    for (const [a, b, c, d] of boxes) {
      if (Math.abs(x - (a + c) / 2) > 90 || Math.abs(z - (b + d) / 2) > 90) continue;
      best = Math.min(best, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)));
    }
    }
  }
  return best;
}

// The fought bridge of Day 3 drawn along +z from the world's middle, Bess's road running through it, Bess 525 m along it
// and standing (she waits at a block), and a sack counted there at 10 s on the road's clock.
function girderSackAt(since) {
  const bridge = new THREE.Object3D(), bess = new THREE.Object3D();
  bridge.updateMatrixWorld(true);
  bess.position.set(0, 0, 25);
  const path = [-500, 700].map((z, index) => ({id: 'day-3-road-' + index, position: {x: 0, z}}));
  const step = girderSackAt.step ??= {id: 'road-bridge', kind: 'day-3-road', ashOnBridge: {}, path, speed: 0};
  const job = {steps: [step], stepIndex: 0, done: false, stepState: {sack: girderSackAt.sack ??= {seconds: 10, metres: 525},
    roadSeconds: 10 + since}};
  const tank = {x: 0, y: GIRDER_MEN.tank.crown, z: 25 + GIRDER_MEN.tank.middle};
  return {frame: girderMenFrame({job}, {bridge, bess, deckAt: () => 0}), tank};
}

test('the girder sack is lobbed over the truss onto her tank, and bursts there in a larger, paler, longer puff', () => {
  const {frame: counted, tank} = girderSackAt(0);
  assert.equal(counted.thrower, 2, 'the man nearest ahead of her throws');
  const flight = counted.ashLands - GIRDER_MEN.release;
  // LOOK-GIRDER-MEN-SACK: the three limits below were re-pinned with the lower arc (a 0.25 m climb, so the sack flies below the rear-view mirror
  // from the driver's seat), with the old margins kept and Kyle's approval (docs/changes/LOOK-GIRDER-MEN-SACK.md). Measured: 1.18 s, 1.81 m over the chords, 0.84 s over the truss.
  assert(flight >= .98 && flight <= 1.48, 'the lob lasts about 1.2 s, long enough to follow: ' + flight);
  // Its flight, a hundredth of a second at a time: it climbs `lob` metres over his hand and spends most of its flight
  // above the truss's top chords, against the open sky.
  let from = null, top = -Infinity, overTruss = 0, last = null;
  for (let since = GIRDER_MEN.release; since < counted.ashLands; since += .01) {
    const {frame} = girderSackAt(since);
    assert(frame.sack && !frame.burst, 'the sack is in flight at ' + since.toFixed(2));
    from ??= frame.sack;
    top = Math.max(top, frame.sack.y);
    if (frame.sack.y > GIRDER_MEN.chordTop) overTruss += .01;
    last = frame.sack;
  }
  assert(Math.abs(top - from.y - GIRDER_MEN.lob) < .05, `it climbs ${GIRDER_MEN.lob} m over his hand: ${top - from.y}`);
  assert(top > GIRDER_MEN.chordTop + 1.25, 'its top is above the truss: ' + top);
  assert(overTruss >= flight * .6, 'it is above the truss for most of its flight: ' + overTruss);
  assert.equal(lobSeconds(from.y, tank.y).toFixed(3), flight.toFixed(3));
  assert(Math.hypot(last.x - tank.x, last.y - tank.y, last.z - tank.z) < .3, 'it comes down on her tank: ' + JSON.stringify(last));
  // The burst on her tank: larger, paler and longer than the lamp fight's puff, which Night 1 keeps.
  const burst = girderSackAt(counted.ashLands + .05).frame.burst;
  assert(burst && GIRDER_MEN.tankPuff >= 2.4 && burst.scale === GIRDER_MEN.tankPuff && burst.ash === GIRDER_MEN.tankAsh);
  assert(Math.hypot(burst.x - tank.x, burst.y - tank.y, burst.z - tank.z) < .01, 'it bursts on her tank');
  assert(girderSackAt(counted.ashLands + GIRDER_MEN.tankPuffSeconds - .05).frame.burst, 'the burst lasts');
  assert(!girderSackAt(counted.ashLands + GIRDER_MEN.tankPuffSeconds + .05).frame.burst, 'and then it is gone');
  const men = createGirderMen(null), puff = men.group.getObjectByName('Girder ash sack puff');
  const ash = () => puff.children[0].material.uniforms.uColor.value.getHex();
  try {
    const lamp = ash();
    men.update(girderSackAt(counted.ashLands + .05).frame);
    assert(puff.visible && puff.scale.x === GIRDER_MEN.tankPuff && ash() === GIRDER_MEN.tankAsh);
    const pale = new THREE.Color(GIRDER_MEN.tankAsh), lampColour = new THREE.Color(lamp);
    assert(pale.r + pale.g + pale.b > lampColour.r + lampColour.g + lampColour.b + .6, 'the tank\'s puff is paler');
    men.update(girderSackAt(counted.ashLands + GIRDER_MEN.tankPuffSeconds - .1).frame);
    assert(puff.visible, 'the slower puff still shows near its end');
    men.update({...girderSackAt(counted.ashLands + .05).frame, kind: 'night-1',
      burst: {...tank, age: .1, scale: GIRDER_MEN.night1Puff, seconds: GIRDER_MEN.puffSeconds}});
    assert(puff.visible && puff.scale.x === GIRDER_MEN.night1Puff && ash() === lamp, 'Night 1 keeps the lamp fight\'s puff');
  } finally { men.update(null); men.dispose(); }
});

test('the ships stand on Day 3 with their solids, beside a ships way that clears every hull', async () => {
  assert.equal(await prepareShipsSolids({enabled: id => id === 'story-day-3'}), true, 'story-day-3 loads the ships\' collision data');
  assert(shipsSolidsReady());
  const roots = new Set(shipsHullSolids().map(row => row.placeId));
  assert.deepEqual([...roots].sort(), SHIPS.map(ship => 'ship-' + ship.id).sort(), 'the hulls alone, none of Deck Town\'s works');

  const definition = day3Job(37, {world: night3()});
  const shipsRoad = definition.steps.find(step => step.id === 'road-ships').path.map(place => place.position);
  const longRoad = GAS_RUN_PATHS.long.map(place => place.position);
  assert(clearance(shipsRoad, hullBoxes()) >= 14, 'Day 3\'s ships way passes 14 m or more from every hull');
  for (const step of definition.steps.filter(row => row.path?.length > 1))
    assert(clearance(step.path.map(place => place.position), hullBoxes()) >= 14, step.id + ' runs clear of the hulls');
  assert(clearance(longRoad, hullBoxes()) === 0, 'the gas run\'s own long road still turns inside the Good Hope (left as it was)');
  // Imre's radio talk at the ships way's start looks at the ships, which stand above the radio's panel (whose top is at
  // 35% of the screen's height): every hull's middle, 6 m up, lies in the band between 12% and 33% from the top.
  for (const id of ['meet-ships', 'ships-refused']) {
    const view = definition.steps.find(step => step.id === id).sceneCamera, camera = new THREE.PerspectiveCamera(view.fov, 16 / 9, .5, 2400);
    camera.position.set(view.position.x, view.position.y, view.position.z);
    camera.lookAt(view.target.x, view.target.y, view.target.z);
    camera.updateMatrixWorld();
    for (const ship of SHIPS) {
      const at = new THREE.Vector3(ship.x, 6, ship.z).project(camera), down = (1 - at.y) / 2, across = (at.x + 1) / 2;
      assert(at.z < 1 && down > .12 && down < .33 && across > .15 && across < .85, `${id}: ${ship.id} stands above the panel (${down}, ${across})`);
    }
  }
  const bent = LAND.at('ships-in-sand', -60, 70);
  assert(shipsRoad.some(point => Math.hypot(point.x - bent.x, point.z - bent.z) < 40), 'the ships way still turns by the ships');

  withDay3(({worldJob, tick}) => {
    tick();
    assert.equal(getScablandsShipsDrawn(), true, 'the scenery carries the ships while story-day-3 is on');
    assert.deepEqual(worldJob().day3Ships, {solidsReady: true}, 'Day 3 stands them');
    assert.equal(worldJob().deckTown, undefined, 'Deck Town stays off');
    const hull = shipsHullSolids().filter(row => row.placeId === 'ship-good-hope' && row.base < 2)
      .reduce((best, row) => row.halfX * row.halfZ * row.height > best.halfX * best.halfZ * best.height ? row : best);
    assert(pushOutOfSolids(hull.x, hull.z, .5, worldJob().solidGrid, hull.base + hull.height / 2).hit, 'a car cannot pass through the Good Hope');
  });
});

test('without Deck Town the ships scene draws the three hulls and none of the town', async () => {
  const loader = new GLTFLoader(); loader.register(() => ({name: 'no-images', loadTexture: () => Promise.resolve(null)}));
  const scene = createShipsScene({town: false, loadAsset: async path => {
    assert.equal(path, SHIPS_ASSET);
    const bytes = readFileSync(new URL('../public' + path, import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  }});
  await scene.ready;
  const names = [];
  scene.group.traverse(node => names.push(node.name));
  for (const ship of SHIPS) assert(names.includes('ship-' + ship.id), ship.id + ' is drawn');
  assert(names.some(name => name.startsWith('Working deck rail')), 'with its working deck\'s rails');
  for (const part of ['Deck plate', 'Deck ladder', 'Deck Town lighthouse beam', 'lighthouse', 'pilot-boat'])
    assert(!names.some(name => name.startsWith(part)), part + ' stays with Deck Town');
  scene.update({}, null, 1);
  scene.dispose();
});

test('Bess is towed in at dawn by the town\'s tow rig, and the light is dawn from the first frame', async () => {
  // The rig stands ahead of her on her line, turned as she is, with the bar from her front to its tail.
  const rigModel = new THREE.Group(); rigModel.name = 'tow-rig';
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, 7)); rigModel.add(box);
  const asset = new THREE.Group(); asset.add(rigModel);
  const parent = new THREE.Group(), bess = new THREE.Group();
  bess.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.5, 9).translate(0, 1.75, .25)));
  bess.position.set(40, 1, -20); bess.rotation.y = .6; parent.add(bess);
  const tow = createDay3Tow(async () => ({scene: asset}));
  parent.add(tow.group);
  assert.equal(await tow.ready, true);
  const step = {id: 'towed-at-dawn', towRig: true};
  const job = {job: {done: false, stepIndex: 0, steps: [step]}};
  assert.equal(day3TowFrame({job: {...job.job, steps: [{id: 'kiln-count'}]}}, bess), null, 'no tow on any other step');
  tow.update(day3TowFrame(job, bess));
  assert(tow.group.visible);
  parent.updateMatrixWorld(true);
  const rigAt = bess.worldToLocal(tow.rig.getWorldPosition(new THREE.Vector3()));
  assert(Math.abs(rigAt.x) < 1e-6 && Math.abs(rigAt.z - (4.75 + DAY_3_TOW.gap + 3.5)) < 1e-6, 'the rig stands on her line, its tail beyond her front');
  assert(tow.rig.quaternion.angleTo(bess.quaternion) < 1e-9, 'facing the way she faces');
  assert(Math.abs(tow.bar.scale.y - DAY_3_TOW.gap) < 1e-6, 'the bar spans the gap');
  tow.dispose();

  const definition = day3Job(37, {world: night3()});
  const towed = definition.steps.find(row => row.id === 'towed-at-dawn');
  assert.equal(towed.towRig, true);
  assert.equal(towed.lightCut, true, 'the tow is a cut to dawn');
  // The player watches it from beside her road, turned up it: clear of the road and the town's solids, facing the tow.
  const watch = towed.chapterStage.footStart, road = towed.path.map(place => place.position);
  assert(clearance(road, [[watch.x, watch.z, watch.x, watch.z]]) >= 8, 'the tow passes beside the player, not through');
  for (const solid of SCABLANDS_SOLIDS)
    assert(Math.abs(solid.x - watch.x) > (solid.halfX ?? solid.radius ?? 0) + 1 || Math.abs(solid.z - watch.z) > (solid.halfZ ?? solid.radius ?? 0) + 1,
      'the player stands clear of ' + solid.id);
  const turn = towStart => Math.abs(Math.atan2(Math.sin(Math.atan2(towStart.x - watch.x, towStart.z - watch.z) - watch.heading),
    Math.cos(Math.atan2(towStart.x - watch.x, towStart.z - watch.z) - watch.heading)));
  assert(turn(road[0]) < .5, 'the player looks up the road at where the tow comes from');
  const render = readFileSync(new URL('../src/render3d.js', import.meta.url), 'utf8');
  assert.match(render, /chapter\?\.dawnLight \? \.25/, 'a day that ends at dawn has The Long Cold\'s dawn light');
  assert.match(render, /blend: lightCutNow \? 1 :/, 'the cut is whole on its first frame');

  withDay3(({worldJob, tick, stepId, tell, choose}) => {
    tell(4);
    choose('The Girder Bridge');
    worldJob().job.stepState.gas = 0;
    tick(.2);
    assert.equal(stepId(), 'towed-at-dawn');
    assert.equal(worldJob().chapter.dawnLight, true, 'a run that stops ends at dawn');
    assert.equal(worldJob().chapter.night, false);
  });

  // When a chapter's night is cut to 0 the sky is the day's at once, with no stars or moon.
  const originalLoader = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = () => new THREE.Texture();
  try {
    const scene = new THREE.Scene();
    const lighting = createSceneLighting({scene, renderer: {toneMappingExposure: 1}, bloom: {strength: .2}, host: {dataset: {}}}, {
      createPMREM: () => ({fromScene: () => new THREE.WebGLRenderTarget(1, 1), fromEquirectangular: () => new THREE.WebGLRenderTarget(1, 1), dispose() {}}),
      createRoom: () => ({dispose() {}}), loadEnvironment() {},
    });
    const course = {def: {theme: 'arena', timeOfDay: 'day'}, features: {poles: []}, themeAt: () => 'arena', tunnelAt: () => false,
      worldAt: (s, off) => ({x: off, y: 0, z: s})};
    const sky = scene.getObjectByName('Atmosphere and cloud deck');
    lighting.apply({course, blend: 1, chapterNight: 1});
    assert.equal(sky.material.name, 'Authored day-night sky');
    assert.equal(sky.material.uniforms.stars.value, 1, 'the night has its stars');
    // The tow's first frame: the night share cut to 0 and the light whole at once.
    lighting.apply({course, blend: 1, chapterNight: 0, evening: .25});
    assert.notEqual(sky.material.name, 'Authored day-night sky', 'the dawn sky has no stars or moon');
  } finally {
    THREE.TextureLoader.prototype.load = originalLoader;
  }
});

test('Bess stands in the forge yard for the morning talk, clear of the people and the buildings', () => {
  withDay3(({worldJob, tick, stepId, tell, choose}) => {
    tick();
    assert.equal(stepId(), 'forge');
    const forge = night2Point(5980, 12);
    const bess = () => worldJob().actors.find(actor => actor.id === 'big-bess');
    assert(bess(), 'Bess is in the yard');
    const at = {x: forge.x + DAY_3_YARD_BESS.x, z: forge.z + DAY_3_YARD_BESS.z};
    assert(Math.hypot(bess().position.x - at.x, bess().position.z - at.z) < .01, 'where the talk looks');
    assert.equal(bess().heading, DAY_3_YARD_BESS.heading, 'side on');
    for (const person of worldJob().storyPeople)
      assert(Math.hypot(person.position.x - at.x, person.position.z - at.z) > 8, person.id + ' stands well clear of her');
    for (const solid of SCABLANDS_SOLIDS)
      assert(Math.abs(solid.x - at.x) > (solid.halfX ?? solid.radius ?? 0) + 7 || Math.abs(solid.z - at.z) > (solid.halfZ ?? solid.radius ?? 0) + 7,
        'she stands clear of ' + solid.id);
    tell(4);
    tick(1);
    assert(Math.hypot(bess().position.x - at.x, bess().position.z - at.z) < .01, 'and stays still through the talk');
    choose('The Girder Bridge');
    tick(.2);
    assert.equal(stepId(), 'road-well');
    const start = worldJob().job.steps[worldJob().job.stepIndex].actor.start.position;
    assert(Math.hypot(bess().position.x - start.x, bess().position.z - start.z) < 30, 'and the road starts her at the well as before');
  });
});
