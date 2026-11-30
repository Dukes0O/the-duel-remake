// The Iron Line is a view of the shared layout. It never writes a job or a save.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {IRON_LINE, ironLineLength, sampleIronLine} from './iron-line.js';
import {IRON_SEGMENTS, IRON_BRIDGE, IRON_DAM, IRON_GROUND_PATCHES, MULE_DIMENSIONS, ironGateParts} from './iron-line-layout.js';
import {createScrapWear} from './scrap-look.js';

export const IRON_ASSETS = Object.freeze({mule: '/assets/models/wasteland/scablands/mule.glb',
  dam: '/assets/models/wasteland/scablands/dam.glb'});
const plain = name => name.replaceAll('_', ' ');
function named(root, name) {
  let found;
  root.traverse(node => { if (plain(node.name) === name) found = node; });
  if (!found) throw Error(`Iron Line art is missing ${name}.`);
  return found;
}

// Parts in the family file stand beside each other. Bring their authored rail
// origin to zero, keeping their local body and moving-part transforms intact.
function piece(source, name, x = 0, z = 0) {
  const group = new THREE.Group(), model = named(source, name).clone(true);
  model.position.x -= x; model.position.z -= z;
  group.add(model); group.name = name;
  return group;
}

function railTiles(source) {
  const root = new THREE.Group(); root.name = 'Iron Line rails and sleepers';
  const tile = piece(source, 'mule-rail', -4, 9);
  tile.updateMatrixWorld(true);
  const surfaces = [];
  tile.traverse(node => {
    if (node.isMesh) surfaces.push({geometry: node.geometry.clone().applyMatrix4(node.matrixWorld), material: node.material});
  });
  const buckets = new Map();
  for (const row of IRON_SEGMENTS) {
    const intervals = [[row.from, row.to]];
    if (row.route === 0) {
      const low = IRON_BRIDGE.metres - 12, high = IRON_BRIDGE.metres + 12;
      if (row.to > low && row.from < high) {
        intervals.length = 0;
        if (row.from < low) intervals.push([row.from, low]);
        if (row.to > high) intervals.push([high, row.to]);
      }
    }
    for (const [from, to] of intervals) {
      const t0 = (from - row.from) / (row.to - row.from), t1 = (to - row.from) / (row.to - row.from);
      const start = new THREE.Vector3(row.a.x, row.a.y, row.a.z).lerp(new THREE.Vector3(row.b.x, row.b.y, row.b.z), t0);
      const end = new THREE.Vector3(row.a.x, row.a.y, row.a.z).lerp(new THREE.Vector3(row.b.x, row.b.y, row.b.z), t1);
      const centre = start.clone().add(end).multiplyScalar(.5), direction = end.clone().sub(start), length = direction.length();
      direction.normalize();
      const across = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
      const up = across.clone().cross(direction).normalize();
      const matrix = new THREE.Matrix4().makeBasis(direction, up, across)
        .scale(new THREE.Vector3(length / 8, 1, 1)).setPosition(centre);
      const key = `${Math.floor(centre.x / 128)}:${Math.floor(centre.z / 128)}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(matrix);
    }
  }
  for (const [key, matrices] of buckets) for (const surface of surfaces) {
    const mesh = new THREE.InstancedMesh(surface.geometry, surface.material, matrices.length);
    mesh.name = `Iron Line track ${key}`;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.receiveShadow = true; root.add(mesh);
  }
  return root;
}

function terrainPatches(material, backingMaterials, heightAt) {
  const root = new THREE.Group(); root.name = 'Iron Line prepared ground';
  const restore = [];
  // This material already knows the land's world position. Give the detailed
  // terrain sole ownership of these rectangles, including the channel floor.
  for (const backing of backingMaterials) {
    const before = backing.onBeforeCompile, key = backing.customProgramCacheKey.bind(backing);
    restore.push(() => { backing.onBeforeCompile = before; backing.customProgramCacheKey = key; backing.needsUpdate = true; });
    backing.customProgramCacheKey = () => key() + '-iron-line-patches';
    backing.onBeforeCompile = (shader, renderer) => {
      before?.call(backing, shader, renderer);
      const holes = IRON_GROUND_PATCHES.map(p =>
        `if(abs(vGroundPos.x-(${p.x.toFixed(5)}))<${p.halfX.toFixed(1)}&&abs(vGroundPos.z-(${p.z.toFixed(5)}))<${p.halfZ.toFixed(1)})discard;`).join('\n');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `void main() {\n${holes}`);
    };
    backing.needsUpdate = true;
  }
  for (const p of IRON_GROUND_PATCHES) {
    const columns = p.halfX * 2 / p.cell, rows = p.halfZ * 2 / p.cell, vertices = [], indices = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
      const x = p.x - p.halfX + i * p.cell, z = p.z - p.halfZ + j * p.cell;
      vertices.push(x, heightAt(x, z) + .025, z);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i, b = a + columns + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.name = `Iron Line ${p.id} terrain`;
    mesh.receiveShadow = true; root.add(mesh);
  }
  root.userData.restore = () => restore.forEach(fn => fn());
  return root;
}

function makeGate(concrete) {
  const root = new THREE.Group(); root.name = 'Iron Line rail gate';
  root.position.set(IRON_DAM.x, IRON_DAM.y, IRON_DAM.z); root.rotation.y = IRON_DAM.gateHeading;
  const wear = createScrapWear({paint: .2});
  const steel = wear.apply(new THREE.MeshStandardMaterial({color: 0x57534b, metalness: .18, roughness: .88}));
  const states = [false, true].map(broken => {
    const group = new THREE.Group(); group.name = broken ? 'Rail gate broken' : 'Rail gate whole';
    for (const part of ironGateParts(broken)) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(part.width, part.height, part.depth), part.material === 'steel' ? steel : concrete);
      mesh.name = part.id; mesh.position.set(part.x, part.y + part.height / 2, part.z); mesh.rotation.y = part.heading;
      mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
      if (part.material !== 'steel') continue;
      // Riveted rails on both faces give the plate its thickness and fabrication.
      for (const sign of [-1, 1]) for (const band of [-.32, .32]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(part.width * .94, broken ? .11 : .16, broken ? .16 : .11), steel);
        rib.position.set(0, broken ? part.height / 2 + .055 : band * part.height,
          broken ? band * part.depth : sign * (part.depth / 2 + .055));
        if (broken && sign === -1) continue;
        mesh.add(rib);
      }
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .035, 6), steel);
        if (!broken) bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (part.width / 2 - .18), broken ? part.height / 2 + .03 : (i - 1.5) * 1.35,
          broken ? (i - 1.5) * 1.35 : part.depth / 2 + .025);
        mesh.add(bolt);
      }
    }
    root.add(group); return group;
  });
  wear.follow(root);
  return {root, setBroken(value) { states[0].visible = !value; states[1].visible = value; }};
}

export function createIronLineScene({loadAsset = path => new GLTFLoader().loadAsync(path), heightAt,
  groundMaterial, backingMaterials = []} = {}) {
  const group = new THREE.Group(); group.name = 'The Iron Line';
  let retired = false, elapsed = 0, gate, train, ground;
  const sources = [], cars = [];
  const ready = Promise.all(Object.values(IRON_ASSETS).map(loadAsset)).then(([mule, dam]) => {
    sources.push(mule.scene, dam.scene);
    if (retired) { dispose(); return false; }
    for (const source of sources) source.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    const damModel = dam.scene.clone(true);
    const hidden = [];
    damModel.traverse(node => { if (/spillway-wreck/.test(node.name)) hidden.push(node); });
    for (const node of hidden) node.removeFromParent();
    damModel.name = 'Dry Dam'; damModel.position.set(IRON_DAM.x, IRON_DAM.y, IRON_DAM.z); group.add(damModel);
    const concrete = named(dam.scene, 'dam-filling-shed-side--1').material;
    gate = makeGate(concrete); gate.setBroken(false); group.add(gate.root);
    group.add(railTiles(mule.scene));
    const bridge = piece(mule.scene, 'mule-bridge-span', -30, 16);
    bridge.name = 'Iron Line bridge'; bridge.position.set(IRON_BRIDGE.x, IRON_BRIDGE.y, IRON_BRIDGE.z);
    bridge.rotation.y = IRON_BRIDGE.heading - Math.PI / 2; group.add(bridge);
    train = new THREE.Group(); train.name = 'Iron Mule scenery'; train.visible = false; group.add(train);
    const rows = [['mule-cab', 6], ['cab-coupling', 12], ['mule-tank-wagon-1', MULE_DIMENSIONS.roofBehind['tank-wagon-1']],
      ['tank-wagon-1-coupling', 24.75], ['mule-tank-wagon-2', MULE_DIMENSIONS.roofBehind['tank-wagon-2']],
      ['tank-wagon-2-coupling', 37.75], ['mule-guard-wagon', 42.1], ['guard-wagon-coupling', 46.2],
      ['mule-box-wagon', 50.06]];
    for (const [name, behind] of rows) {
      const model = piece(mule.scene, name, -behind); train.add(model); cars.push({model, behind});
    }
    if (groundMaterial && heightAt) { ground = terrainPatches(groundMaterial, backingMaterials, heightAt); group.add(ground); }
    group.userData.ready = true;
    return true;
  }).catch(error => { group.userData.error = String(error?.message ?? error); throw error; });

  function update(state, focus, dt = 0) {
    if (!group.userData.ready || retired) return;
    gate.setBroken(state?.gateBroken === true);
    train.visible = state?.owned === true;
    if (!train.visible) return;
    elapsed += Math.max(0, dt);
    const length = ironLineLength(IRON_LINE), travel = length - 140, cycle = elapsed * 8 % (2 * travel);
    const reverse = cycle > travel, front = 70 + (reverse ? 2 * travel - cycle : cycle);
    for (const {model, behind} of cars) {
      const p = sampleIronLine(IRON_LINE, front - behind);
      model.position.set(p.x, p.y, p.z); model.rotation.y = p.heading - Math.PI / 2;
    }
    const frontCar = cars[0].model.position;
    train.visible = !focus || Math.hypot(focus.x - frontCar.x, focus.z - frontCar.z) < 2200;
  }

  function dispose() {
    retired = true; ground?.userData.restore();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const root of [group, ...sources]) root.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material ?? [])) materials.add(material);
    });
    for (const material of materials) for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    geometries.forEach(value => value.dispose()); materials.forEach(value => value.dispose()); textures.forEach(value => value.dispose());
    group.clear(); sources.length = 0;
  }
  return {group, ready, update, dispose};
}
