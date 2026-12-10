// The Duel's own models and ground textures, loaded live from the files this server already serves (docs/ARCADE.md: a
// game may load The Duel's own model, texture and sound files from public/assets, and imports no code from src/). Raider
// Run (docs/board/cards/ARCADE-RAIDER-RUN.md, "The art") draws its cars, raiders, people and bosses with them.
//
// The model helpers are Junk Giant's (arcade/games/junk-giant/assets.js): models with many small parts are merged into
// one mesh for each material when they load, so a car is a handful of draw calls; bodies with a skeleton are cloned
// with their bones so each can move.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clone as cloneSkinned} from 'three/examples/jsm/utils/SkeletonUtils.js';

const ROOT = '/assets/';
// The models. `first` is needed before a go opens; the rest come while the first stage plays.
export const FILES = Object.freeze({
  rattler: {path: 'models/wasteland/cars/rattler.glb', first: true},
  buggy: {path: 'models/wasteland/cars/ash-raider-buggy.glb', first: true},
  truck: {path: 'models/wasteland/cars/longhaul.glb', first: true},
  turret: {path: 'models/wasteland/kits/gunn-turret.glb', first: true},
  tanker: {path: 'models/wasteland/convoy-tanker.glb', first: true},
  walker1: {path: 'models/wasteland/people/walker-1.glb', first: true},
  walker2: {path: 'models/wasteland/people/walker-2.glb', first: true},
  heli: {path: 'heli/kestrel-one.glb'},
});
// The pictures: each stage's own Scablands ground, colour only (the relief maps stay home: seen from this high the
// colour carries it), and The Duel's blast and smoke flipbooks (8 by 8 frames each).
export const GROUNDS = Object.freeze({
  pebbles: 'textures/scablands-river-pebbles-colour.jpg',
  rock: 'textures/scablands-scab-rock-colour.jpg',
  salt: 'textures/scablands-salt-crust-colour.jpg',
  hardpan: 'textures/scablands-hardpan-colour.jpg',
  road: 'textures/scablands-gravel-road-colour.jpg',
  sand: 'textures/scablands-sand-ripples-colour.jpg',
  blast: 'textures/explosion-flipbook.png',
  smoke: 'textures/smoke-flipbook.png',
});

export function createAssets() {
  const loader = new GLTFLoader(), textures = new THREE.TextureLoader(), loaded = new Map(), waiting = new Map(), pictures = new Map();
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
  const picture = name => textures.loadAsync(ROOT + GROUNDS[name]).then(texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    pictures.set(name, texture);
    return texture;
  });
  return {
    // Loads what a go needs before it opens; the rest follows in the background.
    async first() {
      await Promise.all([...Object.keys(FILES).filter(name => FILES[name].first).map(load), ...Object.keys(GROUNDS).map(picture)]);
      for (const name of Object.keys(FILES)) if (!FILES[name].first) load(name).catch(() => null);
    },
    // Every file, for a picture that must show every boss as it is (the look sheet).
    all: () => Promise.all(Object.keys(FILES).map(load)),
    has: name => loaded.has(name),
    texture: name => pictures.get(name) ?? null,
    // One part of a model by its node name (or the whole model), merged into one mesh per material and set so its
    // base sits on y = 0, centred on x and z.
    part(name, node = null) {
      const gltf = loaded.get(name);
      if (!gltf) return null;
      const subject = node ? gltf.scene.getObjectByName(node) : gltf.scene;
      return subject ? merged(subject) : null;
    },
    // A body with its skeleton and its clips, for a waving person.
    body(name) {
      const gltf = loaded.get(name);
      if (!gltf) return null;
      const object = cloneSkinned(gltf.scene);
      object.traverse(item => { if (item.isMesh) { item.frustumCulled = false; item.castShadow = true; } });
      return {object, clips: gltf.animations};
    },
  };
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
