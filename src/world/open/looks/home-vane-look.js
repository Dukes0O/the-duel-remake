// Reads the saved story and the people part's poses. No story, motion or payment is decided here.
import * as THREE from 'three';
import {vaneStanding} from '../content/home-vane.js';
import {vanePlace} from '../home-vane-rule.js';
import {gateOf, newsBoardSpot} from '../home-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

export function createHomeVaneLook() {
  const group = new THREE.Group(); group.name = 'home-vane';
  const geometries = [], materials = [], textures = [];
  const material = (color, extra = {}) => { const m = new THREE.MeshStandardMaterial({color, roughness: .6, ...extra}); materials.push(m); return m; };
  const white = material(0xf6f2e6), trim = material(0x356461), cream = material(0xfff0cd), ink = material(0x252e30);
  const glass = material(0xd8f1f4, {transparent: true, opacity: .42, roughness: .1, metalness: .1});
  const water = material(0xc6e7ec, {transparent: true, opacity: .72, roughness: .15});
  function mesh(parent, geometry, surface, x, y, z, name) {
    geometries.push(geometry);
    const m = new THREE.Mesh(geometry, surface); m.name = name; m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (parent, w, h, d, surface, x, y, z, name) => mesh(parent, new THREE.BoxGeometry(w, h, d), surface, x, y, z, name);
  function lettering(lines, color, background) {
    if (typeof document === 'undefined') return white;
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 512;
    const context = canvas.getContext('2d');
    context.fillStyle = background; context.fillRect(0, 0, 768, 512);
    context.fillStyle = color; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.font = `bold ${Math.min(68, 390 / lines.length)}px Georgia, serif`;
    lines.forEach((line, index) => context.fillText(line, 384, 256 + (index - (lines.length - 1) / 2) * 85, 720));
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture);
    const surface = material(0xffffff, {map: texture});
    return surface;
  }
  const kiosk = new THREE.Group(); kiosk.name = 'home-vane-kiosk'; group.add(kiosk);
  box(kiosk, 3.2, .18, 2.4, trim, 0, .09, 0, 'kiosk-floor');
  box(kiosk, 3.2, 1, 2.4, white, 0, .65, 0, 'kiosk-counter-base');
  box(kiosk, 3.4, .12, 2.6, trim, 0, 1.18, 0, 'kiosk-counter');
  box(kiosk, 3.2, 1.25, .12, white, 0, 1.8, -1.15, 'kiosk-back');
  for (const side of [-1, 1]) box(kiosk, .13, 2.4, 2.4, white, side * 1.53, 1.3, 0, 'kiosk-side');
  box(kiosk, 3.5, .22, 2.7, white, 0, 2.55, 0, 'kiosk-roof');
  box(kiosk, 2.8, .55, .08, lettering(['PURE. SAFE. YOURS.', 'VANE WATER'], '#284e4a', '#faf7ed'), 0, 2.2, 1.24, 'kiosk-sign');
  function bottle(parent, x, y, z) {
    const root = new THREE.Group(); root.name = 'vane-clear-bottle'; root.position.set(x, y, z); parent.add(root);
    mesh(root, new THREE.CylinderGeometry(.075, .075, .25, 12), glass, 0, .125, 0, 'bottle-glass');
    mesh(root, new THREE.CylinderGeometry(.061, .061, .18, 12), water, 0, .105, 0, 'clear-water');
    mesh(root, new THREE.CylinderGeometry(.033, .07, .065, 12), glass, 0, .28, 0, 'bottle-shoulder');
    mesh(root, new THREE.CylinderGeometry(.033, .033, .065, 12), trim, 0, .34, 0, 'bottle-cap');
    return root;
  }
  for (const x of [-.75, -.45, -.15, .15, .45, .75]) bottle(kiosk, x, 1.25, 1);
  const carried = bottle(group, 0, 0, 0);
  const paper = new THREE.Group(); paper.name = 'vane-note'; group.add(paper);
  const note = box(paper, .55, .7, .02, lettering(['What a capable little ground.', 'I expect we shall be neighbours.', 'V.'], '#31303a', '#fff0cd'), 0, 1.5, .06, 'cream-card');
  const letter = box(paper, .55, .7, .02, lettering(['How unfortunate about the kiosk.', 'Accidents happen to everybody.', 'V.'], '#31303a', '#fff0cd'), 0, 1.5, .065, 'vane-letter');
  box(paper, .025, .025, .025, ink, 0, 1.81, .09, 'card-pin');
  const notice = box(paper, .32, .18, .02, lettering(['Do not buy', 'her water.'], '#31303a', '#fff0cd'), .72, 1.2, .06, 'no-buying-notice');
  const crisp = new THREE.Group(); crisp.name = 'crisp-clipboard-and-tape'; group.add(crisp);
  box(crisp, .23, .3, .035, trim, .22, 1.05, .2, 'crisp-clipboard');
  box(crisp, .19, .25, .012, cream, .22, 1.05, .225, 'crisp-paper');
  box(crisp, .12, .09, .08, ink, -.22, .95, .18, 'measuring-tape-case');
  box(crisp, .3, .015, .012, cream, -.36, .95, .18, 'measuring-tape');
  return {group, update(home, state, people, shift) {
    group.visible = !!home?.vane;
    if (!group.visible) return;
    const at = vanePlace(home);
    kiosk.visible = vaneStanding(home);
    kiosk.position.set(at.x, scablandsSurfaceHeightAt(at.x, at.z) + (shift?.(at.x, at.z) ?? 0), at.z); kiosk.rotation.y = at.yaw;
    const board = newsBoardSpot(gateOf(home));
    paper.visible = !!board && home.vane.note.posted !== null;
    if (board) { paper.position.set(board.x, scablandsSurfaceHeightAt(board.x, board.z) + (shift?.(board.x, board.z) ?? 0), board.z); paper.rotation.y = board.yaw; }
    note.visible = !home.vane.land; letter.visible = !!home.vane.land;
    notice.visible = vaneStanding(home) && !home.vane.noBuying;
    const person = people?.find(row => row.id === 'mr-crisp'); crisp.visible = !!person;
    if (person) { crisp.position.set(person.position.x, person.position.y + (shift?.(person.position.x, person.position.z) ?? 0), person.position.z); crisp.rotation.y = person.yaw; }
    carried.visible = home.vane.bottle === 'carried' && !!state.vaneBottleAt;
    if (carried.visible) { const p = state.vaneBottleAt; carried.position.set(p.x + .3, (p.y ?? scablandsSurfaceHeightAt(p.x, p.z)) + .9 + (shift?.(p.x, p.z) ?? 0), p.z + .3); }
  }, dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); }};
}
