// Timber members carry grain along their length, darker cut ends and iron bolts.
// This module only makes drawings. The home record owns every level and work stage.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeRng} from '../../../rng.js';
import {HOME_BRACING} from '../content/home-ground.js';

function timberTexture(end = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 512;
  const ctx = canvas.getContext('2d'), rng = makeRng(end ? 401 : 211);
  ctx.fillStyle = end ? '#514b43' : '#77736e'; ctx.fillRect(0, 0, 128, 512);
  const pixels = ctx.getImageData(0, 0, 128, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 128; x++) {
    const wave = end ? Math.sin(Math.hypot((x - 42) * 2, (y - 228) / 2) * .65) :
      Math.sin(x * 2.3 + Math.sin(y / 87) * 1.8) + .6 * Math.sin(x * .47 + Math.sin(y / 181));
    const shade = wave * 9 + rng.range(-9, 9), i = (y * 128 + x) * 4;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += shade;
  }
  ctx.putImageData(pixels, 0, 0);
  if (!end) {
    for (let n = 0; n < 48; n++) {
      const x = rng.range(0, 128), y = rng.range(0, 512);
      ctx.strokeStyle = n % 3 ? 'rgba(36,32,25,.35)' : 'rgba(184,178,155,.3)';
      ctx.lineWidth = rng.range(.3, 1); ctx.beginPath(); ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 1, y + 30, x - 2, y + 70, x + rng.range(-2, 2), y + rng.range(80, 250)); ctx.stroke();
    }
    for (let n = 0; n < 5; n++) {
      const x = rng.range(10, 118), y = rng.range(20, 490);
      ctx.strokeStyle = 'rgba(47,42,33,.5)'; ctx.lineWidth = 1;
      for (let r = 1; r <= 4; r++) { ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 3.8, .05, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4;
  return texture;
}

export function createHomeBracingLook() {
  const textures = [timberTexture(), timberTexture(true)];
  const materials = [new THREE.MeshStandardMaterial({name: 'home-weathered-timber', color: 0xc3c2c0, map: textures[0], roughness: 1}),
    new THREE.MeshStandardMaterial({name: 'home-dark-end-grain', color: 0x8b8070, map: textures[1], roughness: 1}),
    new THREE.MeshStandardMaterial({name: 'home-brace-bolts', color: 0x403c34, roughness: .88, metalness: .25})];
  const owned = [], recipes = new Map(), up = new THREE.Vector3(0, 1, 0);
  function recipe(kind) {
    if (recipes.has(kind)) return recipes.get(kind);
    const bins = Array.from({length: 4}, () => materials.map(() => []));
    const timber = (a, b, width, depth = width, stage = 0) => {
      const start = new THREE.Vector3(...a), finish = new THREE.Vector3(...b), direction = finish.clone().sub(start);
      const matrix = new THREE.Matrix4().compose(start.clone().add(finish).multiplyScalar(.5),
        new THREE.Quaternion().setFromUnitVectors(up, direction.clone().normalize()), new THREE.Vector3(1, 1, 1));
      const box = new THREE.BoxGeometry(width, direction.length(), depth).toNonIndexed();
      // Keep the end grain on the cut faces, never stretched along a post.
      for (const group of box.groups) {
        const geometry = new THREE.BufferGeometry();
        for (const [key, attr] of Object.entries(box.attributes)) geometry.setAttribute(key,
          new THREE.BufferAttribute(attr.array.slice(group.start * attr.itemSize, (group.start + group.count) * attr.itemSize), attr.itemSize));
        geometry.applyMatrix4(matrix); bins[stage][group.materialIndex === 2 || group.materialIndex === 3 ? 1 : 0].push(geometry);
      }
      box.dispose();
    };
    const bolt = (x, y, z, turn = 0, stage = 0) => {
      const washer = new THREE.CylinderGeometry(.032, .032, .009, 8).rotateX(Math.PI / 2);
      const head = new THREE.CylinderGeometry(.019, .019, .025, 6).rotateX(Math.PI / 2).translate(0, 0, .012);
      for (const geometry of [washer, head]) bins[stage][2].push(geometry.rotateY(turn).translate(x, y, z).toNonIndexed());
      washer.dispose(); head.dispose();
    };
    if (kind === 'panel') {
      for (const x of [-.91, .91]) timber([x, 0, .1], [x, 1.99, .1], .15);
      for (const y of [.23, 1.63]) timber([-.99, y, .13], [.99, y, .13], .12, .095);
      timber([-.87, .27, .225], [.87, 1.59, .225], .125, .085);
      for (const x of [-.87, .87]) for (const y of [.27, 1.59]) bolt(x, y, .275);
    } else if (kind === 'bundle') {
      for (let n = 0; n < 6; n++) timber([-.9, .09 + Math.floor(n / 3) * .15, (n % 3 - 1) * .16],
        [.9, .09 + Math.floor(n / 3) * .15, (n % 3 - 1) * .16], .13);
      for (const x of [-.55, .55]) {
        const geometry = new THREE.BoxGeometry(.035, .32, .5).translate(x, .17, 0).toNonIndexed();
        bins[0][2].push(geometry);
      }
    } else {
      const h = HOME_BRACING.platform;
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        timber([x * 1.37, .05, z * 1.37], [x * 1.2, h, z * 1.2], .19, .19, 0);
        timber([x * 1.57, .05, z * 1.37], [x * 1.4, h, z * 1.2], .15, .17, 0);
      }
      for (let side = 0; side < 4; side++) {
        const angle = side * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
        const p = (x, y, z) => [x * c + z * s, y, -x * s + z * c];
        for (const [low, high] of [[.35, 2.65], [2.75, h - .25]]) {
          const w0 = 1.4 - low * .03, w1 = 1.4 - high * .03;
          timber(p(-w0, low, w0), p(w1, high, w1), .14, .09, 1);
          timber(p(w0, low, w0 + .1), p(-w1, high, w1 + .1), .14, .09, 1);
          for (const [x, y, z] of [p(-w0, low, w0 + .06), p(w1, high, w1 + .06), p(w0, low, w0 + .16), p(-w1, high, w1 + .16)]) bolt(x, y, z, angle, 1);
        }
        // The front rail leaves a ladder opening.
        for (const x of [-1.55, 1.55]) timber(p(x, h, 1.55), p(x, h + 1.05, 1.55), .1, .1, 3);
        for (const y of [h + .5, h + 1.05]) {
          if (side === 0) for (const sign of [-1, 1]) timber(p(sign * .55, y, 1.55), p(sign * 1.6, y, 1.55), .09, .1, 3);
          else timber(p(-1.6, y, 1.55), p(1.6, y, 1.55), .09, .1, 3);
        }
      }
      for (let n = 0; n < 14; n++) timber([-1.58, h + .025, -1.5 + n * .23], [1.58, h + .025, -1.5 + n * .23], .055, .205, 2);
    }
    const result = bins.map(bin => bin.map((parts, index) => {
      if (!parts.length) return null;
      const geometry = mergeGeometries(parts); parts.forEach(part => part.dispose()); owned.push(geometry);
      return {geometry, material: materials[index]};
    }).filter(Boolean));
    recipes.set(kind, result); return result;
  }
  function make(kind) {
    const group = new THREE.Group(); group.name = 'home-braced-' + kind;
    for (const [stage, parts] of recipe(kind).entries()) {
      const child = new THREE.Group(); child.name = 'brace-stage-' + stage;
      for (const part of parts) {
        const mesh = new THREE.Mesh(part.geometry, part.material); mesh.castShadow = mesh.receiveShadow = true; child.add(mesh);
      }
      group.add(child);
    }
    return group;
  }
  return {make, recipe, dispose() { owned.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture?.dispose()); }};
}
