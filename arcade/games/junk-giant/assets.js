// The Duel's own models, loaded live from the files this server already serves (docs/ARCADE.md: a game may load The
// Duel's own model, texture and sound files from public/assets, and imports no code from src/). Round 4 of Junk Giant
// (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look") draws its buildings, cars, people and helicopter with them.
//
// Models with many small parts are merged into one mesh for each material when they load, so a car is a handful of draw
// calls rather than hundreds. Bodies with a skeleton (the crew, the hen) are cloned with their bones so each can walk.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';

const ROOT = '/assets/';
// What each part of the picture is made from. `first` is needed before a go opens (day 1 is Tin Town, so its town hall
// and forge come too); the other places' landmarks come while day 1 plays.
export const FILES = Object.freeze({
  homes: {path: 'models/wasteland/town/homes.glb', first: true},
  cars: {path: 'models/wasteland/cars/rattler.glb', first: true},
  scarab: {path: 'models/wasteland/cars/scarab.glb', first: true},
  buggy: {path: 'models/wasteland/cars/ash-raider-buggy.glb', first: true},
  truck: {path: 'models/wasteland/cars/longhaul.glb', first: true},
  heli: {path: 'heli/kestrel-one.glb', first: true},
  jax: {path: 'models/wasteland/crew/jax.glb', first: true},
  wren: {path: 'models/wasteland/crew/wren.glb', first: true},
  rook: {path: 'models/wasteland/crew/rook.glb', first: true},
  nell: {path: 'models/wasteland/crew/nell.glb', first: true},
  hen: {path: 'models/wasteland/home-ground/laying-hen.glb', first: true},
  services: {path: 'models/wasteland/town/services.glb', first: true},
  mall: {path: 'models/wasteland/scablands/mall.glb'},
  wall: {path: 'models/wasteland/rustwall/wall.glb'},
  boneyard: {path: 'models/wasteland/scablands/boneyard.glb'},
});

// The Town materials of The Duel's buildings, read from homes.glb by name.
export const TOWN_MATERIALS = Object.freeze(['galvanised-tin', 'rusted-steel', 'container-white', 'red-oxide', 'paint-blue',
  'weathered-plank', 'iron-dark', 'dirty-glass', 'sand']);

export function createAssets() {
  const loader = new GLTFLoader(), loaded = new Map(), waiting = new Map();
  const load = name => {
    if (!waiting.has(name)) {
      waiting.set(name, loader.loadAsync(ROOT + FILES[name].path).then(gltf => {
        gltf.scene.updateMatrixWorld(true);
        loaded.set(name, gltf);
        return gltf;
      }));
    }
    return waiting.get(name);
  };
  const materials = new Map();
  return {
    // Loads what the first day needs; the rest follows in the background.
    async first() {
      await Promise.all(Object.keys(FILES).filter(name => FILES[name].first).map(load));
      readMaterials(loaded.get('homes').scene, materials);
      for (const name of Object.keys(FILES)) if (!FILES[name].first) load(name).catch(() => null);
    },
    // Every file, for a picture that must show each place as it is once all have arrived (the look sheet).
    all: () => Promise.all(Object.keys(FILES).map(load)),
    has: name => loaded.has(name),
    gltf: name => loaded.get(name) ?? null,
    // A Town material by its short name (galvanised-tin, rusted-steel, ...), its texture set to repeat.
    material: name => materials.get(name) ?? null,
    // One part of a model by its node name (or the whole model), merged into one mesh per material and set so its
    // base sits on y = 0, centred on x and z.
    // With `keep`, the part stays where it is in the model's own frame instead.
    part(name, node = null, keep = false) {
      const gltf = loaded.get(name);
      if (!gltf) return null;
      const subject = node ? gltf.scene.getObjectByName(node) : gltf.scene;
      return subject ? merged(subject, keep) : null;
    },
    // Only the parts of a model whose node name passes `test`, merged as `part` does (the boneyard's wrecks without
    // its ground, say). Not remembered: each place asks once.
    pieces(name, test) {
      const gltf = loaded.get(name);
      return gltf ? merged(gltf.scene, false, false, test) : null;
    },
    // Many still models placed in a group, baked into one mesh for each material (a backdrop: a few draw calls).
    bake(object) {
      object.updateMatrixWorld(true);
      return merged(object, true, false);
    },
    // A body with its skeleton and its clips, for a crew member or the hen.
    body(name) {
      const gltf = loaded.get(name);
      if (!gltf) return null;
      const object = cloneSkinned(gltf.scene);
      object.traverse(item => { if (item.isMesh) { item.frustumCulled = false; item.castShadow = true; } });
      return {object, clips: gltf.animations};
    },
  };
}

function readMaterials(scene, into) {
  scene.traverse(item => {
    if (!item.isMesh) return;
    for (const material of [item.material].flat()) {
      const short = String(material.name).replace(/^Town \/ /, '');
      if (!TOWN_MATERIALS.includes(short) || into.has(short)) continue;
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
        const texture = material[key];
        if (texture) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.needsUpdate = true; }
      }
      into.set(short, material);
    }
  });
}

// A model's meshes, baked into its own frame and merged by material: a group of a few meshes, base on y = 0.
const mergedCache = new WeakMap(), keptCache = new WeakMap();
function merged(subject, keep = false, remember = true, test = null) {
  const cache = keep ? keptCache : mergedCache;
  if (remember && cache.has(subject)) return cache.get(subject).clone();
  subject.updateMatrixWorld(true);
  const chosen = item => !test || test(item.name) || (item.parent && item.parent !== subject && test(item.parent.name));
  const box = new THREE.Box3();
  subject.traverse(item => { if (item.isMesh && chosen(item)) box.expandByObject(item); });
  const centre = box.getCenter(new THREE.Vector3());
  const shift = keep ? new THREE.Matrix4() : new THREE.Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z);
  const byMaterial = new Map();
  subject.traverse(item => {
    if (!item.isMesh || item.isSkinnedMesh || !item.visible || !chosen(item)) return;
    const materials = [item.material].flat();
    // Each piece is copied into plain numbers (a file may pack them small or interleave them), keeping only position,
    // normal, the first UVs and colours, so pieces from different files merge; then baked into the model's frame.
    let source = item.geometry;
    if (source.index) source = source.toNonIndexed();
    const geometry = new THREE.BufferGeometry();
    for (const [key, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const attribute = source.attributes[key];
      if (attribute) geometry.setAttribute(key, plain(attribute, size));
    }
    geometry.groups = source.groups;
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(shift, item.matrixWorld));
    if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2));
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const groups = geometry.groups.length && materials.length > 1 ? geometry.groups : [{start: 0, count: geometry.attributes.position.count, materialIndex: 0}];
    for (const group of groups) {
      const material = materials[group.materialIndex ?? 0];
      const piece = groups.length === 1 ? geometry : slice(geometry, group.start, group.count);
      if (!byMaterial.has(material)) byMaterial.set(material, []);
      byMaterial.get(material).push(piece);
    }
  });
  const group = new THREE.Group();
  for (const [material, pieces] of byMaterial) {
    // Pieces of one material merge only with the same attributes: a piece without colours is white.
    if (pieces.some(piece => piece.attributes.color)) for (const piece of pieces) if (!piece.attributes.color)
      piece.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(piece.attributes.position.count * 3).fill(1), 3));
    const geometry = mergeGeometries(pieces, false);
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.userData.size = box.getSize(new THREE.Vector3());
  group.userData.centre = centre;
  if (!remember) return group;
  cache.set(subject, group);
  return group.clone();
}

function plain(attribute, size) {
  const values = new Float32Array(attribute.count * size), getters = ['getX', 'getY', 'getZ'];
  for (let i = 0; i < attribute.count; i++) for (let k = 0; k < size; k++) values[i * size + k] = attribute[getters[k]](i);
  return new THREE.BufferAttribute(values, size);
}

function slice(geometry, start, count) {
  const part = new THREE.BufferGeometry();
  for (const [key, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    part.setAttribute(key, new THREE.BufferAttribute(attribute.array.slice(start * size, (start + count) * size), size));
  }
  return part;
}
