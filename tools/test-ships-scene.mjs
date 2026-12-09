// SHIPS-SCENE: check the actual fitted art, collision skin, plates and switch boundary.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {loadShipsArt, shipsOutline} from './ships-outlines.mjs';
import {SHIPS_OUTLINES} from '../src/world/ships-outlines.js';
import {shipsSolids, prepareShipsSolids, shipsSolidsReady} from '../src/world/ships-solids.js';
import {SHIPS, SHIPS_PLATES, SHIPS_LADDERS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START, SHIPS_BOAT_HOME,
  shipsSceneState} from '../src/world/ships-layout.js';
import {SHIPS_ASSET, createShipsScene} from '../src/world/ships-scene.js';
import {FEATURE_STATES} from '../src/feature-flags.js';
import {LAND} from '../src/world/scablands-names.js';
import {RUNAWAY_PLACES} from '../src/world/open/content/runaway-places.js';
import {IRON_PATHS} from '../src/world/iron-line-layout.js';
import {ironLineLength, sampleIronLine} from '../src/world/iron-line.js';
import {resetScablandsGroundEdit, setScablandsDeckTown, setScablandsIronLine, scablandsSurfaceHeightAt,
  scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {SCABLANDS_TOWN_REGION, cellIsReserved} from '../src/machines/work/town-world-data.js';
import {createJobSolidGrid, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {stepRoam} from '../src/world/open/roam-step.js';
import {sweepObstacle} from '../src/collision.js';
import {FIGHTER_RULES} from '../src/onfoot.js';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

assert.equal(FEATURE_STATES['deck-town'], 'dev');
assert.equal(shipsSolidsReady(), false, 'the disabled switch does not load collision data');
assert.equal(await prepareShipsSolids({enabled: () => false}), false);
assert.equal(shipsSolidsReady(), false, 'an off preload keeps collision data unloaded');
assert.throws(() => shipsSolids(), /Await prepareShipsSolids/, 'missing collision data never becomes empty solids');
const enabled = {enabled: name => name === 'deck-town'};
const loading = prepareShipsSolids(enabled);
assert.equal(prepareShipsSolids(enabled), loading, 'concurrent enabled preloads share one import');
await loading;
assert.equal(shipsSolidsReady(), true, 'collision data is ready before synchronous simulation');
assert.deepEqual(shipsSceneState({ledger: {marks: ['pilot-boat-at-gate']}}), {boatHome: false},
  'only the approved ledger mark moves the boat');
resetScablandsGroundEdit();
const fixed = [LAND.at('ships-in-sand', 180, -220), RUNAWAY_PLACES['deck-folk']];
const before = fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z));
const reservations = SCABLANDS_TOWN_REGION.reservedShapes;
const samples = [...SHIPS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START];
const natural = samples.map(p => scablandsSurfaceHeightAt(p.x, p.z));
setScablandsDeckTown(true);
for (const p of SHIPS) assert.equal(scablandsSurfaceHeightAt(p.x, p.z), -2, `${p.id}: six metres below its deck`);
assert.deepEqual(fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z)), before, 'shore and Imre keep their heights');
for (const p of samples) assert.ok(cellIsReserved('scablands', Math.floor(p.x / 8), Math.floor(p.z / 8)));

setScablandsIronLine(true);
for (const p of SHIPS) assert.equal(scablandsSurfaceHeightAt(p.x, p.z), -2, `${p.id}: rail shoulder does not cut the pad`);
for (const path of IRON_PATHS) for (let distance = 0; distance <= ironLineLength(path); distance += 5) {
  const p = sampleIronLine(path, distance);
  if (Math.hypot(p.x - SHIPS[0].x, p.z - SHIPS[0].z) > 300) continue;
  assert.ok(Math.abs(scablandsSurfaceHeightAt(p.x, p.z) - (p.y - .5)) < .01, 'Deck Town rail support stays fixed');
}
setScablandsIronLine(false);

const art = await loadShipsArt();
assert.deepEqual(shipsOutline(art), SHIPS_OUTLINES, 'collision cells match the actual fitted GLB skin');
assert.ok(readFileSync(new URL('../src/world/ships-outlines.js', import.meta.url)).byteLength < 900_000, 'packed collision file is under 900,000 bytes');
const grid = createJobSolidGrid({near: () => []}); grid.setOpenSolids('deck-town', shipsSolids());
assert.ok(pushOutOfSolids(SHIPS_LIGHTHOUSE.x, SHIPS_LIGHTHOUSE.z + 1.2, .35, grid, 24).hit,
  'the drawn lamp pedestal is solid');
assert.ok(pushOutOfSolids(SHIPS_LIGHTHOUSE.x + 1, SHIPS_LIGHTHOUSE.z + 1.2, .35, grid, 24).hit,
  'the fixed guard prevents walking into the rotating lens');
assert.ok(pushOutOfSolids(SHIPS_LIGHTHOUSE.x + 3.15, SHIPS_LIGHTHOUSE.z, .35, grid, 24).hit,
  'the new glazing bars and gallery rail are solid');
let plateChecks = 0;
for (const p of SHIPS_PLATES) {
  const mesh = art.group.getObjectByName('Deck plate ' + p.id);
  const bounds = new THREE.Box3().setFromObject(mesh);
  assert.ok(Math.abs(bounds.max.y - p.y) < 1e-6, `${p.id}: visible plate top matches the walk`);
  for (const point of p.outline) {
    assert.ok(bounds.min.x <= point.x + 1e-5 && bounds.max.x >= point.x - 1e-5);
    assert.ok(bounds.min.z <= point.z + 1e-5 && bounds.max.z >= point.z - 1e-5);
  }
  const centre = p.outline.reduce((a, b) => ({x: a.x + b.x / p.outline.length, z: a.z + b.z / p.outline.length}), {x: 0, z: 0});
  const floors = []; scablandsFloorsAt(centre.x, centre.z, floors);
  assert.ok(floors.includes(p.y), `${p.id}: actor floor uses the same height`);
  plateChecks++;
}
for (const ship of SHIPS) {
  const model = art.group.getObjectByName('ship-' + ship.id);
  const deck = model.children.find(node => node.name.includes('weather-deck'));
  const b = new THREE.Box3().setFromObject(deck);
  assert.ok(Math.abs(b.min.y - 4) < 1e-6 && Math.abs(b.max.y - 4) < 1e-6, 'the photo deck is level at four metres too');
  if (ship.id !== 'patience') assert.ok(pushOutOfSolids(ship.x, ship.z + 3.85, .5, grid, 0).hit, 'fitted broadside is solid');
  const plate = SHIPS_PLATES.find(p => p.id === `whites-${ship.id}-deck`);
  const body = {halfWidth: FIGHTER_RULES.radius, halfLength: FIGHTER_RULES.radius, height: 2.5};
  for (let i = 0; i < plate.outline.length; i++) {
    const a = plate.outline[i], b = plate.outline[(i + 1) % plate.outline.length];
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    const length = Math.hypot(x - ship.x, z - ship.z), nx = (x - ship.x) / length, nz = (z - ship.z) / length;
    const from = {x: x - nx, z: z - nz, y: plate.y}, to = {x: x + nx, z: z + nz, y: plate.y};
    assert.ok(grid.near(from.x, from.z, to.x, to.z, 3).some(solid => sweepObstacle(from, to, solid, 0, body)),
      `${ship.id}: visible rail stops walking off edge ${i}`);
  }
}
for (const ladder of SHIPS_LADDERS) {
  const fromHeight = SHIPS_PLATES.find(p => p.id === ladder.from)?.y ?? (ladder.structure.endsWith('lighthouse') ? -.5 : -2);
  // Each ladder is usable from its own level, including upper lighthouse landings.
  const withLevel = stepRoam({}, {plate: ladder.from === 'ground' ? null : ladder.from},
    {open: {deckTown: true}, onFoot: true, interact: true, fighter: {...ladder.foot, y: fromHeight}});
  assert.equal(withLevel.state.plate, ladder.to, `${ladder.id}: one F press reaches the drawn plate`);
  const landing = withLevel.events.find(event => event.type === 'roofBoard').position;
  assert.equal(pushOutOfSolids(landing.x, landing.z, FIGHTER_RULES.radius, grid, landing.y).hit, null,
    `${ladder.id}: landing is clear of the visible scenery`);
  assert.ok(art.group.getObjectByName('Deck ladder ' + ladder.id));
}
const loader = new GLTFLoader(); loader.register(() => ({name: 'no-images', loadTexture: () => Promise.resolve(null)}));
const scene = createShipsScene({loadAsset: async path => {
  assert.equal(path, SHIPS_ASSET); const b = readFileSync(new URL('../public' + path, import.meta.url));
  return loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
}});
await scene.ready;
const beam = scene.group.getObjectByName('Deck Town lighthouse beam');
const spotlight = scene.group.getObjectByName('Deck Town airborne spotlight');
assert.ok(spotlight.isSpotLight && spotlight.intensity > 0, 'the shaft actually lights crossing meshes');
assert.equal(spotlight.parent, beam, 'the light follows the same rotating shaft');
assert.equal(spotlight.target.parent, beam, 'the light target turns with the optic');
const lens = scene.group.getObjectByName('Fresnel lens and brass carriage');
assert.equal(lens.parent, beam);
assert.equal(lens.children.filter(p => p.name.startsWith('Stepped glass prism')).length, 11);
assert.ok(scene.group.getObjectByName('Dust on glazing'));
scene.update({}, null, 1); assert.ok(beam.rotation.y > 0, 'light turns from the beginning without a job or year');
const world = {ledger: {marks: ['ships/pilot-boat-at-gate']}};
const untouched = JSON.stringify(world); scene.update(shipsSceneState(world), null, 1);
assert.deepEqual(scene.group.getObjectByName('pilot-boat').position.toArray(), [SHIPS_BOAT_HOME.x, SHIPS_BOAT_HOME.y, SHIPS_BOAT_HOME.z]);
assert.equal(JSON.stringify(world), untouched, 'the view never writes progress');
const startSolid = shipsSolids().find(p => p.placeId === 'pilot-boat');
const homeSolid = shipsSolids({boatHome: true}).find(p => p.id === startSolid.id);
assert.ok(Math.abs(homeSolid.z - startSolid.z - SHIPS_BOAT_HOME.z + SHIPS_BOAT_START.z) < 1e-6, 'boat art and collision relocate together');
scene.dispose(); assert.equal(scene.group.children.length, 0);
setScablandsDeckTown(false);
assert.equal(SCABLANDS_TOWN_REGION.reservedShapes, reservations);
assert.deepEqual(samples.map(p => scablandsSurfaceHeightAt(p.x, p.z)), natural, 'switch off restores the natural ground exactly');
assert.deepEqual(fixed.map(p => scablandsSurfaceHeightAt(p.x, p.z)), before);
console.log(`PASS SHIPS-SCENE: ${SHIPS_OUTLINES.length} art outline cells, ${plateChecks} plate heights, fixed places, rails, climb, beam and boat.`);

// The boat changes pads with its ledger mark. Reinstalling the current state must clear the old hull.
const {installShipsWalking}=await import('../src/world/sites-walking.js');
const {siteWalkData}=await import('../src/world/sites-walk-data.js');
const footGrid=createJobSolidGrid();
for(const boatHome of [false,true,false]){
  installShipsWalking(footGrid,{boatHome});
  const at=boatHome?SHIPS_BOAT_HOME:SHIPS_BOAT_START, away=boatHome?SHIPS_BOAT_START:SHIPS_BOAT_HOME;
  const boatCells=point=>footGrid.walking.near(point.x-18,point.z-18,point.x+18,point.z+18,0)
    .filter(cell=>cell.ownerId==='pilot-boat');
  const key=boatHome?'pilot-boat/home':'pilot-boat';
  assert.ok(siteWalkData.ships[key]?.length,'the pilot boat was measured on this pad');
  assert.equal(boatCells(at).length,siteWalkData.ships[key].length/6);
  assert.equal(boatCells(away).length,0);
}
