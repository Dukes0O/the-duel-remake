// A town lamp smothered by the Ash Men (NIGHTS-THINGS: "the mast's and the west fence's, the same lamp, each with its circle
// of light and its smothered state"). Claude's drawing, shaped in code: no model files. The circle of light is the town
// lamp's own pool (src/world/town-lamp-look.js), which every lamp of the raid already throws.
//
// Smothered by a sack of the Ash Men's ash, a lamp stands dark with grey ash heaped on its lantern and spilled in a pale patch
// on the ground below, and a thread of ash smoke rises from it for half a minute.
//
// Metres in the lamp's own group (y up from the lamp's foot); `lantern` is the lantern's middle there. src/world/brand-lamps.js
// makes one for each of Tin Town's five lamps and passes the state; nothing here reads the job.
import * as THREE from 'three';
import {createSmokeMaterial} from './scrap-look.js';

export const LAMP_NIGHT = Object.freeze({ash: 1.5, smokeSeconds: 32});
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// The spilled ash on the ground: a pale patch with a ragged edge, lit by the scene like the ground it lies on.
function ashPatchAlpha(seed) {
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1, angle = Math.atan2(v, u);
    const edge = .62 + .16 * Math.sin(angle * 3 + seed) + .1 * Math.sin(angle * 7 + seed * 2.3) + .06 * (hash(x * 3 + seed, y) - .5);
    const a = Math.max(0, Math.min(1, (edge - Math.hypot(u, v)) / .18)) * (.7 + .3 * hash(x, y + seed * 7)), index = (y * size + x) * 4;
    data[index] = data[index + 1] = data[index + 2] = Math.round(a * 255); data[index + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return map;
}

// A heap of lumps, squashed, in ash greys.
function ashHeap(radius, height, count, seed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = hash(seed, i) * Math.PI * 2, r = Math.sqrt(hash(seed + 1, i)) * radius, size = radius * (.18 + .22 * hash(seed + 2, i));
    const lump = new THREE.IcosahedronGeometry(size, 0);
    lump.scale(1, height / radius * (1.2 - r / radius * .8), 1).translate(Math.cos(a) * r, size * .3 * (1 - r / radius), Math.sin(a) * r);
    parts.push(lump);
  }
  const merged = new THREE.BufferGeometry();
  const positions = parts.flatMap(part => Array.from((part.index ? part.toNonIndexed() : part).attributes.position.array));
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.computeVertexNormals();
  for (const part of parts) part.dispose();
  return merged;
}

export function createLampNightLook({lantern = {x: 0, y: 3, z: 0}, seed = 1} = {}) {
  const group = new THREE.Group();
  group.name = 'Smothered town lamp';
  const ash = new THREE.Group();
  ash.name = 'Ash on the smothered lamp';
  ash.visible = false;
  group.add(ash);
  const grey = new THREE.MeshStandardMaterial({color: 0x67625c, roughness: 1, metalness: 0, flatShading: true});
  const cap = new THREE.Mesh(ashHeap(.2, .12, 9, seed * 7), grey);
  cap.name = 'Ash heaped on the lantern';
  cap.position.set(lantern.x, lantern.y + .2, lantern.z);
  ash.add(cap);
  const heap = new THREE.Mesh(ashHeap(.55, .16, 16, seed * 11), grey);
  heap.name = 'Ash spilled under the lantern';
  heap.position.set(lantern.x, 0, lantern.z);
  ash.add(heap);
  const patchMaterial = new THREE.MeshStandardMaterial({color: 0x423e3a, roughness: 1, metalness: 0, transparent: true, alphaMap: ashPatchAlpha(seed),
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(LAMP_NIGHT.ash * 2, LAMP_NIGHT.ash * 2).rotateX(-Math.PI / 2), patchMaterial);
  patch.name = 'Ash patch under the smothered lamp';
  patch.position.set(lantern.x, .03, lantern.z);
  ash.add(patch);
  const smokeMaterial = createSmokeMaterial(0x34302c), card = new THREE.PlaneGeometry(1, 1), smoke = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(card, smokeMaterial);
    puff.userData.walkThrough = 'smoke';
    puff.name = 'Ash smoke off the smothered lamp'; puff.renderOrder = 2; puff.userData.fade = 0;
    puff.onBeforeRender = () => { smokeMaterial.uniforms.uFade.value = puff.userData.fade; smokeMaterial.uniforms.uSeed.value = i * .37 + seed; smokeMaterial.uniformsNeedUpdate = true; };
    ash.add(puff); smoke.push(puff);
  }
  let state = {lit: false, smothered: false, brightness: 1, since: 0};
  return {
    group,
    // `lit` whether the lamp burns; `smothered` once the Ash Men have put it out, `since` how many seconds ago.
    update(next = {}) {
      state = {lit: next.lit === true, smothered: next.smothered === true && next.lit !== true, brightness: Math.max(0, Math.min(1, next.brightness ?? 1)),
        since: Math.max(0, next.since ?? 0)};
      ash.visible = state.smothered;
    },
    animate(seconds) {
      if (!ash.visible) return;
      const left = 1 - Math.min(1, state.since / LAMP_NIGHT.smokeSeconds);
      smoke.forEach((puff, index) => {
        const age = (seconds * .16 + index / smoke.length) % 1;
        puff.visible = left > 0;
        puff.position.set(lantern.x + Math.sin(seconds * .5 + index * 2.1) * .25 * age + age * .8, lantern.y + .25 + age * 4.5, lantern.z + age * .4);
        puff.scale.setScalar(.35 + age * 1.8);
        puff.userData.fade = Math.min(1, age / .12) * Math.pow(1 - age, 1.5) * .55 * left;
      });
    },
    dispose() {
      const geometries = new Set(), materials = new Set();
      group.traverse(node => { if (node.geometry) geometries.add(node.geometry); for (const material of [].concat(node.material || [])) materials.add(material); });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) { material.alphaMap?.dispose(); material.dispose(); }
      group.removeFromParent();
    },
  };
}
