import * as THREE from 'three';
import {HOME_SIDES} from '../content/home-bounds.js';
import {deedCabinet, deedSlot, oldDeedStone} from '../home-deeds-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

// The saved stones and the rule's cabinet slots are the only placement source. Drawing changes no record.
export function createHomeDeedsLook() {
  const group = new THREE.Group(); group.name = 'home-deeds';
  const geometry = new THREE.BoxGeometry(1, 1, 1), rock = new THREE.DodecahedronGeometry(.4, 0);
  const wheel = new THREE.TorusGeometry(.18, .06, 6, 12), textures = [], materials = [];
  const mat = (color, extra = {}) => { const m = new THREE.MeshStandardMaterial({color, roughness: .9, ...extra}); materials.push(m); return m; };
  const steel = mat(0x58665e, {metalness: .45}), rust = mat(0x735441), dark = mat(0x292c28), stone = mat(0x777466),
    clean = mat(0xd9d5c4, {roughness: .25}), moss = mat(0x485337), paint = mat(0xf2e8c9);
  const box = (parent, surface, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(geometry, surface); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const sign = (parent, words, x, y, z, w = 1.6) => {
    let surface = paint;
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 160;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#e5d9b6'; ctx.fillRect(0, 0, 512, 160);
      ctx.fillStyle = '#283c32'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 34px Georgia'; words.forEach((line, n) => ctx.fillText(line, 256, 80 + (n - (words.length - 1) / 2) * 45));
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture);
      surface = mat(0xffffff, {map: texture});
    }
    return box(parent, surface, x, y, z, w, .5, .04);
  };
  const cabinet = new THREE.Group(); cabinet.name = 'tollkeeper-filing-cabinet'; group.add(cabinet);
  box(cabinet, steel, 0, .95, 0, .8, 1.5, .6);
  for (let n = 0; n < 4; n++) {
    box(cabinet, steel, 0, .4 + n * .35, .32, .73, .32, .04);
    box(cabinet, dark, 0, .45 + n * .35, .36, .22, .035, .06);
    box(cabinet, paint, 0, .34 + n * .35, .35, .18, .07, .02);
  }
  box(cabinet, rust, 0, .15, 0, 1.1, .12, .9);
  for (const x of [-.48, .48]) {
    box(cabinet, rust, x, 1, -.4, .06, 2, .06);
    const mesh = new THREE.Mesh(wheel, dark); mesh.position.set(x, .2, -.2); mesh.rotation.y = Math.PI / 2; cabinet.add(mesh);
  }
  box(cabinet, rust, 0, 2, -.4, 1, .06, .06);
  sign(cabinet, ['THE DEEDS'], 0, 1.85, .1, 1.2);
  const slots = HOME_SIDES.map(side => {
    const root = new THREE.Group(); root.name = 'deed-slot-' + side; group.add(root);
    box(root, rust, 0, .55, 0, .07, 1.1, .07); sign(root, [side.toUpperCase()], 0, 1.2, 0);
    return root;
  });
  const stones = HOME_SIDES.map(side => Array.from({length: 3}, (_, n) => {
    const root = new THREE.Group(); root.name = `deed-stone-${side}-${n + 1}`; group.add(root);
    const marker = new THREE.Mesh(rock, stone); marker.position.y = .28; marker.scale.set(.8, 1.4, .7); root.add(marker);
    const stripe = box(root, paint, 0, .55, .2, .18, .1, .04);
    if (n === 0) { const post = box(root, rust, 1, .75, 0, .12, 1.5, .12); post.rotation.z = .25; }
    if (n === 1) { const road = box(root, stone, 0, .12, -1.3, 2.4, .15, 1.7); road.rotation.x = -.12; }
    if (n === 2) { box(root, rust, 0, 1.1, -.3, .08, 2.2, .08); sign(root, ['DO NOT', 'DIG HERE'], 0, 2, -.3); }
    return {root, marker, stripe};
  }));
  const old = HOME_SIDES.map(side => {
    const root = new THREE.Group(); root.name = 'old-deed-stone-' + side; group.add(root);
    const marker = new THREE.Mesh(rock, stone); marker.rotation.z = 1.2; marker.scale.set(1.4, .7, .7); marker.position.y = .16; root.add(marker);
    box(root, moss, 0, .07, 0, .6, .06, .45); return root;
  });
  const at = (root, p, shift) => root.position.set(p.x, scablandsSurfaceHeightAt(p.x, p.z) + (shift?.(p.x, p.z) ?? 0), p.z);
  return {group,
    update(home, shift) {
      group.visible = !!home?.deeds;
      if (!group.visible) return;
      at(cabinet, deedCabinet(home), shift);
      HOME_SIDES.forEach((side, i) => {
        const r = home.deeds[side]; at(slots[i], deedSlot(home, side), shift);
        stones[i].forEach(({root, marker, stripe}, n) => {
          root.visible = r.read; at(root, r.stones[n], shift);
          marker.material = r.bad && n === 2 ? clean : stone;
          stripe.material = r.stones[n].found ? moss : paint;
        });
        old[i].visible = r.bad && r.read; at(old[i], oldDeedStone(home, side), shift);
      });
    },
    dispose() { group.removeFromParent(); geometry.dispose(); rock.dispose(); wheel.dispose(); textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose()); },
  };
}
