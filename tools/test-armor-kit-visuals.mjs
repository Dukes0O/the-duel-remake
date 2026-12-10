import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createVehicleAttachmentRegistry} from '../src/vehicle-attachments.js';
import {createArmorKitMeshes} from '../src/armor-kit-meshes.js';
import {createCombatEffects} from '../src/combat-effects.js';

function vehicle(key = 'falcone_f42') {
  const mesh = new THREE.Group();
  mesh.userData.vehicleKey = key;
  mesh.userData.size = {width: 2.6, length: 4.8, height: 1.55};
  return mesh;
}

const course = {groundAt(s, lateral) {
  return {x: s, y: 0, z: lateral};
}};

function fixture() {
  const actors = Array.from({length: 4}, () => ({
    s: 100, lateral: 0, armor: 100, maxArmor: 100, crushed: false,
  }));
  const vehicles = Array.from({length: 4}, () => vehicle());
  const state = {...actors[0], mode: 'wasteland', wastelandGateDiscovered: true, status: 'racing',
    stageTimeSec: 1, opponents: actors.slice(1),
    combat: {bursts: [], projectiles: [], pickups: []}};
  const duel = {state, course};
  const meshes = {player: vehicles[0], rival: vehicles[1],
    extraOpponents: vehicles.slice(2).map(mesh => ({mesh}))};
  return {actors, vehicles, duel, meshes};
}

// A stand-in for a fitted kit file: the groups the game switches, with one surface in each plate.
function fittedKit() {
  const scene = new THREE.Group();
  const add = (parent, name, node = new THREE.Group()) => { node.name = name; parent.add(node); return node; };
  const scrapper = add(scene, 'kit-scrapper');
  add(scrapper, 'kit-bull-bar');
  for (let part = 0; part < 4; part++)
    add(add(scrapper, `kit-plate-${part}`), 'plating', new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  const raider = add(scene, 'kit-raider');
  for (const name of ['kit-cage', 'kit-saw-0', 'kit-saw-1', 'kit-turret-mount']) add(raider, name);
  const warlord = add(scene, 'kit-warlord');
  for (const name of ['kit-crown', 'kit-full-plating', 'kit-warlord-mount']) add(warlord, name);
  return {scene};
}
const tick = () => new Promise(done => setImmediate(done));
// A piece shows only when it and every parent are visible.
const seen = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return !!node; };
const drawn = root => { let count = 0; root.traverse(node => { if (node.isMesh && seen(node)) count++; }); return count; };
async function warningsWhile(work) {
  const original = console.warn, said = [];
  console.warn = message => said.push(String(message));
  try { await work(); } finally { console.warn = original; }
  return said;
}
async function loaded(kits, duel, meshes) {
  kits.update(duel, meshes);
  await tick();
  kits.update(duel, meshes);
}

test('the Ash Men vehicles wear no generic kit and ask for no kit file (ASH-VEHICLES-FIXES)', async () => {
  const registry = createVehicleAttachmentRegistry(), asked = [];
  const kits = createArmorKitMeshes(registry, {loadKitAsset: async car => { asked.push(car); return fittedKit(); }});
  const {actors, vehicles, duel, meshes} = fixture();
  try {
    vehicles[1].userData.vehicleKey = 'ash-raider-buggy';
    vehicles[2].userData.vehicleKey = 'ash-ember-hauler';
    actors[1].combatArmorKit = 'raider';
    await loaded(kits, duel, meshes);
    for (const index of [1, 2])
      assert.equal(vehicles[index].getObjectByName('authored-kit'), undefined, 'no kit on an Ash vehicle');
    assert.deepEqual(asked.filter(car => car.startsWith('ash-')), [], 'no kit file is asked for an Ash vehicle');
    assert.ok(seen(vehicles[3].getObjectByName('kit-plate-0')), 'an ordinary car keeps its kit');
  } finally {
    kits.dispose();
  }
});

test('a kit that is still loading draws nothing on the car and drops no plate', () => {
  const registry = createVehicleAttachmentRegistry();
  const kits = createArmorKitMeshes(registry, {loadKitAsset: () => new Promise(() => {})});
  const {actors, vehicles, duel, meshes} = fixture();
  try {
    duel.state.combatArmorKit = 'warlord';
    kits.update(duel, meshes);
    actors[1].armor = duel.state.armor = 5;
    kits.update(duel, meshes);
    for (const car of vehicles) assert.equal(drawn(car), 0);
    assert.equal(drawn(kits.group), 0);
    assert.equal(registry.size, 0);
  } finally {
    kits.dispose();
  }
});

test('kit loads start before the countdown ends, from the car names alone (ARMOR-KIT-COUNTDOWN-LOAD)', async () => {
  const asked = [];
  const registry = createVehicleAttachmentRegistry();
  const kits = createArmorKitMeshes(registry, {loadKitAsset: car => { asked.push(car); return Promise.resolve(fittedKit()); }});
  const {duel, meshes, vehicles} = fixture();
  try {
    duel.state.status = 'countdown';
    duel.state.countdown = 3;
    duel.state.combatArmorKit = 'warlord';
    // Before any car exists, and before the countdown has begun to run.
    kits.preload(duel, ['falcone_f42', 'falcone_f42', 'falcone_f42', 'falcone_f42']);
    assert.deepEqual(asked, ['falcone_f42'], 'one request, shared by the four cars');
    for (const car of vehicles) assert.equal(drawn(car), 0);
    await tick();
    // The first frame that has the cars: the file is already in hand, so the kit fits on the next turn, not a load later.
    kits.update(duel, meshes);
    assert.deepEqual(asked, ['falcone_f42'], 'the cars ask for no second copy');
    await tick();
    kits.update(duel, meshes);
    assert.ok(vehicles.every(car => drawn(car) > 0), 'every car wears its kit while the countdown still shows 3');
    assert.equal(duel.state.countdown, 3);
    // It asks only what the cars would ask: nothing in a menu, an ordinary race, or for the Ash Men's vehicles.
    for (const [change, cars] of [[state => { state.status = 'menu'; }, ['falcone_f42']],
      [state => { state.wastelandGateDiscovered = false; }, ['falcone_f42']], [() => {}, ['ash-ember-hauler', 'ash-scout-bike', null]]]) {
      const before = asked.length, other = fixture(), probe = createArmorKitMeshes(createVehicleAttachmentRegistry(),
        {loadKitAsset: car => { asked.push(car); return Promise.resolve(fittedKit()); }});
      try { change(other.duel.state); probe.preload(other.duel, cars); assert.equal(asked.length, before, `asked for ${cars}`); }
      finally { probe.dispose(); }
    }
  } finally {
    kits.dispose();
  }
});

test('a kit file that fails draws nothing and is reported once', async () => {
  for (const [load, words] of [[async () => { throw Error('404 Not Found'); }, /falcone_f42\.glb did not load: 404 Not Found/],
    [async () => ({}), /falcone_f42\.glb could not be fitted: the file holds no model/]]) {
    const registry = createVehicleAttachmentRegistry(), kits = createArmorKitMeshes(registry, {loadKitAsset: load});
    const {vehicles, duel, meshes} = fixture();
    try {
      duel.state.combatArmorKit = 'warlord';
      const said = await warningsWhile(async () => {
        await loaded(kits, duel, meshes);
        duel.state.armor = 5;
        await loaded(kits, duel, meshes);
      });
      for (const car of vehicles) assert.equal(drawn(car), 0);
      assert.equal(drawn(kits.group), 0);
      assert.equal(registry.size, 0);
      assert.equal(said.length, 1, 'four cars share one file, so one report: ' + said.join(' | '));
      assert.match(said[0], words);
    } finally {
      kits.dispose();
    }
  }
});

test('four fitted kits lose plates and show tiers without changing armor', async () => {
  const registry = createVehicleAttachmentRegistry();
  const kits = createArmorKitMeshes(registry, {loadKitAsset: async () => fittedKit()});
  const {actors, vehicles, duel, meshes} = fixture();
  try {
    duel.state.combatArmorKit = 'scrapper';
    await loaded(kits, duel, meshes);
    assert.equal(registry.size, 4);
    vehicles.forEach((car, index) => {
      assert.equal(car.getObjectByName('authored-kit')?.userData.kitActor, index);
      assert.ok(seen(car.getObjectByName('kit-plate-0')));
    });
    assert.equal(duel.state.armor, 100);
    actors[0].armor = 70;
    duel.state.armor = 70;
    kits.update(duel, meshes);
    assert.equal(seen(vehicles[0].getObjectByName('kit-plate-0')), false);
    assert.equal(drawn(kits.group.getObjectByName('armor-kit-0-loose-0')), 1, 'the fitted plate itself flies off');
    assert.equal(duel.state.armor, 70);
    actors[1].combatArmorKit = 'raider';
    actors[2].combatArmorKit = 'warlord';
    kits.update(duel, meshes);
    assert.ok(seen(vehicles[1].getObjectByName('kit-cage')));
    assert.ok(seen(vehicles[2].getObjectByName('kit-crown')));
    assert.equal(seen(vehicles[0].getObjectByName('kit-crown')), false);
    duel.state.stageTimeSec = 3;
    kits.update(duel, meshes);
    assert.equal(kits.group.getObjectByName('armor-kit-0-loose-0').visible, false);
  } finally {
    kits.dispose();
  }
  assert.equal(registry.size, 0);
});

test('stock player has no kit plates while CPU cars keep their authored Scrapper look', async () => {
  const registry = createVehicleAttachmentRegistry();
  const kits = createArmorKitMeshes(registry, {loadKitAsset: async () => fittedKit()});
  const {vehicles, duel, meshes} = fixture();
  try {
    await loaded(kits, duel, meshes);
    assert.equal(seen(vehicles[0].getObjectByName('authored-kit')), false);
    assert.equal(seen(vehicles[1].getObjectByName('kit-plate-0')), true);
    duel.state.combatArmorKit = 'raider';
    kits.update(duel, meshes);
    assert.equal(seen(vehicles[0].getObjectByName('kit-plate-0')), true);
    assert.equal(seen(vehicles[0].getObjectByName('kit-cage')), true);
  } finally {
    kits.dispose();
  }
});

test('undiscovered and ordinary races leave kits unmounted and ask for no file', async () => {
  const registry = createVehicleAttachmentRegistry(), asked = [];
  const kits = createArmorKitMeshes(registry, {loadKitAsset: async car => { asked.push(car); return fittedKit(); }});
  const {vehicles, duel, meshes} = fixture();
  try {
    duel.state.wastelandGateDiscovered = false;
    await loaded(kits, duel, meshes);
    assert.equal(registry.size, 0);
    assert.equal(vehicles[0].getObjectByName('authored-kit'), undefined);
    duel.state.wastelandGateDiscovered = true;
    duel.state.mode = 'duel';
    await loaded(kits, duel, meshes);
    assert.equal(registry.size, 0);
    assert.deepEqual(asked, []);
  } finally {
    kits.dispose();
  }
});

test('shared damage sheets show smoke below 30% and fire below 10% on any car', () => {
  const effects = createCombatEffects({loadTexture: () => new THREE.Texture()});
  const {duel} = fixture();
  try {
    const smoke = effects.group.getObjectByName('combat-vfx-damage-3-smoke');
    const fire = effects.group.getObjectByName('combat-vfx-damage-3-fire');
    const firstGeometry = smoke.geometry;
    const actor = duel.state.opponents[2];
    actor.armor = 25;
    effects.update({state: duel.state, course, dt: 1 / 60});
    assert.equal(smoke.visible, true);
    assert.equal(fire.visible, false);
    actor.armor = 8;
    effects.update({state: duel.state, course, dt: 1 / 60});
    assert.equal(smoke.visible, true);
    assert.equal(fire.visible, true);
    actor.combatWrecking = true;
    effects.update({state: duel.state, course, dt: 0});
    assert.equal(smoke.visible, false);
    assert.equal(fire.visible, false);
    actor.combatWrecking = false;
    actor.armor = 60;
    effects.update({state: duel.state, course, dt: 0});
    assert.equal(smoke.visible, false);
    assert.equal(smoke.geometry, firstGeometry);
  } finally {
    effects.dispose();
  }
});
