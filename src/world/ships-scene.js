// The approved ship family, fitted to the open-land plates. Drawing never writes story state.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SHIPS, SHIPS_PLATES, SHIPS_LADDERS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START,
  SHIPS_BOAT_HOME, SHIPS_LOCKUP, LOCKUP_PARTS} from './ships-layout.js';
import {createScrapWear} from './scrap-look.js';

export const SHIPS_ASSET = '/assets/models/wasteland/scablands/ships.glb';
const vector = p => new THREE.Vector3(p.x, p.y ?? 0, p.z);
const plain = name => name.replaceAll('_', ' ');
function find(root, name) {
  let found;
  root.traverse(node => { if (plain(node.name) === name) found = node; });
  if (!found) throw Error(`Deck Town art is missing ${name}`);
  return found;
}

// Flatten a family's nested transforms into its own metres before fitting it.
// Keep every photo material. Each instance owns its geometry and its materials.
function model(source, name, fit = () => {}, omit = () => false) {
  const original = find(source, name), group = new THREE.Group(); group.name = name;
  source.updateMatrixWorld(true);
  const inverse = original.matrixWorld.clone().invert();
  original.traverse(node => {
    if (!node.isMesh || omit(node)) return;
    const geometry = node.geometry.clone().applyMatrix4(inverse.clone().multiply(node.matrixWorld));
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(positions, i);
      fit(p, node); positions.setXYZ(i, p.x, p.y, p.z);
    }
    geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, Array.isArray(node.material) ? node.material.map(m => m.clone()) : node.material.clone());
    mesh.name = node.name; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  });
  return group;
}
const hasAncestor = (node, text) => {
  for (let p = node; p; p = p.parent) if (p.name.includes(text)) return true;
  return false;
};
const materialName = node => [].concat(node.material).map(m => m.name).join(' ');

function plateMesh(plate, material) {
  const [first] = plate.outline, shape = new THREE.Shape();
  plate.outline.forEach((p, i) => shape[i ? 'lineTo' : 'moveTo'](p.x - first.x, first.z - p.z));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {depth: .12, bevelEnabled: false});
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'Deck plate ' + plate.id;
  mesh.position.set(first.x, plate.y - .12, first.z); mesh.receiveShadow = true;
  mesh.userData.plate = plate.id;
  return mesh;
}

function ladderMesh(row, material) {
  const level = id => SHIPS_PLATES.find(p => p.id === id)?.y ?? (row.structure.endsWith('lighthouse') ? -.5 : -2);
  const from = vector({...row.foot, y: level(row.from)}), to = vector({...row.top, y: level(row.to)});
  const group = new THREE.Group(); group.name = 'Deck ladder ' + row.id;
  const delta = to.clone().sub(from), length = delta.length();
  group.position.copy(from).lerp(to, .5);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  for (const x of [-.38, .38]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, length, 8), material);
    mesh.position.x = x; group.add(mesh);
  }
  for (let y = .2; y < length; y += .3) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .84, 8), material);
    rung.rotation.z = Math.PI / 2; rung.position.y = y - length / 2; group.add(rung);
  }
  // Ladders are reached and climbed through the existing F interaction.
  group.userData.noSolid = true;
  return group;
}

// Used by the game and by the headless outline check on the actual shipped GLB.
export function createShipsArt(source) {
  const group = new THREE.Group(); group.name = 'Deck Town';
  const wear = createScrapWear({paint: .15});
  const steel = wear.apply(new THREE.MeshStandardMaterial({color: 0x58534a, metalness: .3, roughness: .85}));
  const stone = wear.apply(new THREE.MeshStandardMaterial({color: 0x827b68, roughness: .98}));
  const mastPlate = SHIPS_PLATES.find(p => p.id === 'whites-patience-mast-top');
  for (const ship of SHIPS) {
    const angle = Math.PI / 2 - ship.heading, c = Math.cos(angle), s = Math.sin(angle);
    const mastX = (mastPlate.outline.reduce((n, p) => n + p.x, 0) / mastPlate.outline.length - ship.x);
    const mastZ = (mastPlate.outline.reduce((n, p) => n + p.z, 0) / mastPlate.outline.length - ship.z);
    const fitted = model(source, 'ship-' + ship.id, (p, node) => {
      if (node.name.includes('weather-deck')) p.y = 4;
      if (ship.id === 'patience' && hasAncestor(node, 'ship-patience:mast')) {
        p.x += mastX * c - mastZ * s + 15;
        p.z += mastX * s + mastZ * c - 6;
        p.y -= .13;
      }
    }, node => node.name.includes(':drifts'));
    fitted.position.set(ship.x, 0, ship.z); fitted.rotation.y = angle;
    group.add(fitted);
  }

  // The old art's small interior needs room for the approved 4.5 m landing plates.
  // Remap its authored landing/gallery heights, keeping the photographed masonry.
  const towerY = y => {
    const keys = [[-2, -.5], [.6, 2.1], [8.17, 8], [16, 16], [25.57, 24], [27, 26], [31, 30]];
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) {
      const [a, b] = [keys[i - 1], keys[i]], t = (y - a[0]) / (b[0] - a[0]);
      return a[1] + t * (b[1] - a[1]);
    }
    return y - 1;
  };
  const tower = model(source, 'lighthouse', (p, node) => {
    p.x *= 1.8; p.z *= 1.8; p.y = towerY(p.y);
  }, node => hasAncestor(node, 'lighthouse:beam') || /weathered door paint|deep window shadow|weathered-plank|landing boards|board gaps/.test(materialName(node)));
  tower.position.set(SHIPS_LIGHTHOUSE.x, 0, SHIPS_LIGHTHOUSE.z); tower.rotation.y = Math.PI;
  group.add(tower);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.65, 12, 8),
    new THREE.MeshBasicMaterial({color: 0xffd78b, fog: false, toneMapped: false}));
  lamp.name = 'Deck Town lighthouse lamp'; lamp.position.set(SHIPS_LIGHTHOUSE.x, 26, SHIPS_LIGHTHOUSE.z);
  lamp.userData.noSolid = true; group.add(lamp);
  const beam = new THREE.Group(); beam.name = 'Deck Town lighthouse beam'; beam.position.copy(lamp.position);
  beam.userData.noSolid = true;
  // A widening shaft with four fading lengths. This glows and moves in the view.
  for (let i = 0; i < 4; i++) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1 + i * 4, 5 + i * 4, 70, 12, 1, true),
      new THREE.MeshBasicMaterial({color: 0xffd89a, transparent: true, opacity: .085 * (1 - i / 4),
        depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false}));
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 35 + i * 70; beam.add(shaft);
  }
  group.add(beam);

  const boat = model(source, 'pilot-boat', p => { p.y += 1.2; });
  boat.position.copy(vector(SHIPS_BOAT_START)); group.add(boat);
  const lockup = new THREE.Group(); lockup.name = 'Dome lockup'; lockup.position.copy(vector(SHIPS_LOCKUP));
  for (const p of LOCKUP_PARTS) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), p.steel ? steel : stone);
    mesh.name = 'Lockup ' + p.id; mesh.position.set(p.x, p.y, p.z); mesh.castShadow = true; mesh.receiveShadow = true; lockup.add(mesh);
  }
  group.add(lockup);
  for (const plate of SHIPS_PLATES) group.add(plateMesh(plate, steel));
  for (const row of SHIPS_LADDERS) group.add(ladderMesh(row, steel));
  wear.follow(lockup);
  return {group, boat, beam};
}

export function createShipsScene({loadAsset = path => new GLTFLoader().loadAsync(path)} = {}) {
  const group = new THREE.Group(); group.name = 'Deck Town scenery';
  let retired = false, art = null, source = null, elapsed = 0;
  const ready = Promise.resolve().then(() => loadAsset(SHIPS_ASSET)).then(asset => {
    source = asset.scene;
    if (retired) { dispose(); return false; }
    art = createShipsArt(source); group.add(art.group); group.userData.ready = true;
    return true;
  }).catch(error => { group.userData.error = String(error?.message ?? error); throw error; });
  function update(state, focus, dt = 0) {
    if (!art || retired) return;
    elapsed += Math.max(0, dt);
    art.beam.rotation.y = elapsed * .22;
    art.boat.position.copy(vector(state?.boatHome ? SHIPS_BOAT_HOME : SHIPS_BOAT_START));
  }
  function dispose() {
    retired = true;
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const root of [group, source]) root?.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const m of [].concat(node.material ?? [])) materials.add(m);
    });
    for (const m of materials) for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    group.clear(); source = null; art = null;
  }
  return {group, ready, update, dispose};
}
