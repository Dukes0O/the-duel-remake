// RADIO-GOODS: the radio's loads drawn where they ride (docs/board/cards/RADIO-GOODS.md): the car's one load on its back,
// up to ten on the borrowed flatbed's deck, loads lying on the ground, a crack's yellow stain on a crate's sides, and the
// egg splash on the windscreen after a big jump, with the wipers smearing it. Everything is drawn in code. A riding load
// is mounted by the renderer (src/render3d.js), as the ember pot is, on the car's model or on the drawn truck, so it
// moves with the body; the renderer also draws the splash. A load on the ground belongs to the open land's view. All of
// it only reads the trade part's state (src/world/open/parts/trade.js) and changes nothing.
import * as THREE from 'three';
import {makeRng} from '../../../rng.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

// Where a load rides, in the vehicle model's own frame (x to its right, z ahead, y up from the ground under it). The
// car's one load stands on its back, on the body itself: a ray cast straight down onto the car finds the deck behind
// the cabin, so each car carries it on its own shape. The flatbed's stand three across on the truck's deck (`bedSlot`).
export const CAR_BACK = Object.freeze({fromRear: .9});
const shown = node => { for (let at = node; at; at = at.parent) if (!at.visible) return false; return true; };
// What other code mounts on the car is not the car: these loads themselves and Cinder's ember pot (src/world/ember-pot.js).
const RIDERS = new Set(['radio-trade-riding', "Cinder's ember pot"]);
const mounted = node => { for (let at = node; at; at = at.parent) if (RIDERS.has(at.name)) return true; return false; };
const bodyMesh = node => node.isMesh && !!node.geometry && shown(node) && !mounted(node) &&
  ![node.material].flat().some(material => material?.blending === THREE.AdditiveBlending || material?.transparent);
// The visible body's box in the model's own frame: a boost flame, hidden or glowing, is not the car.
export function bodyBox(root) {
  root.updateWorldMatrix(true, true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert(), box = new THREE.Box3(), part = new THREE.Box3(), matrix = new THREE.Matrix4();
  root.traverse(node => {
    if (!bodyMesh(node)) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    box.union(part.copy(node.geometry.boundingBox).applyMatrix4(matrix.multiplyMatrices(inverse, node.matrixWorld)));
  });
  return box;
}
// Where the car's load stands: on the centre line, `fromRear` metres in from the back of the body, on top of whatever
// the ray meets first coming down.
export function carBack(root) {
  const box = bodyBox(root), z = box.min.z + CAR_BACK.fromRear;
  const origin = new THREE.Vector3(0, box.max.y + 1, z).applyMatrix4(root.matrixWorld);
  const down = new THREE.Vector3(0, -1, 0).transformDirection(root.matrixWorld);
  const hit = new THREE.Raycaster(origin, down).intersectObject(root, true).find(row => bodyMesh(row.object));
  const y = hit ? hit.point.applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert()).y : box.min.y + (box.max.y - box.min.y) * .6;
  return {x: 0, y, z};
}
// The flatbed's loads stand on the drawn truck's own deck (src/town/view/work-vehicle-view.js `deck()`), in the truck's
// turned frame, where the deck runs from just behind the cab (`box.min.z`) towards the tail: three across, row by row.
export const BED = Object.freeze({across: 3, gap: .66, first: .5, row: .74});
export function bedSlot(index, box) {
  const across = index % BED.across - (BED.across - 1) / 2, row = Math.floor(index / BED.across);
  return {x: (box.min.x + box.max.x) / 2 + across * BED.gap, y: box.min.y, z: box.min.z + BED.first + row * BED.row};
}

// Each good's model: a group with its foot at y = 0, facing +z.
function makeKit() {
  const geometries = [], materials = [];
  const mat = (color, extra = {}) => { const made = new THREE.MeshStandardMaterial({color, roughness: .85, metalness: .05, ...extra}); materials.push(made); return made; };
  const M = {
    crate: mat(0x9a7a4c), slat: mat(0x7a5c36), egg: mat(0xefe3c8, {roughness: .6}), straw: mat(0xc9a95a, {roughness: 1}),
    can: mat(0x4f6f5a, {metalness: .45, roughness: .55}), cap: mat(0x2b2b28, {metalness: .5}),
    drum: mat(0xa3341f, {metalness: .5, roughness: .5}), rib: mat(0x6e2416, {metalness: .55, roughness: .45}),
    box: mat(0x5d6268, {metalness: .6, roughness: .5}), rust: mat(0x8a4b25, {metalness: .3, roughness: .9}),
    pipe: mat(0x9aa0a4, {metalness: .75, roughness: .35}),
    stain: mat(0xe0a21c, {roughness: .9, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -2}),
  };
  const geo = made => { geometries.push(made); return made; };
  const G = {
    crateBody: geo(new THREE.BoxGeometry(.6, .34, .48)), slat: geo(new THREE.BoxGeometry(.62, .05, .03)), post: geo(new THREE.BoxGeometry(.04, .38, .04)),
    egg: geo(new THREE.SphereGeometry(.045, 10, 8)), straw: geo(new THREE.BoxGeometry(.56, .02, .44)),
    can: geo(new THREE.BoxGeometry(.17, .38, .26)), canCap: geo(new THREE.CylinderGeometry(.025, .025, .04, 8)), handle: geo(new THREE.BoxGeometry(.03, .04, .14)),
    drum: geo(new THREE.CylinderGeometry(.29, .29, .88, 20)), drumRib: geo(new THREE.TorusGeometry(.292, .018, 6, 20)), bung: geo(new THREE.CylinderGeometry(.04, .04, .03, 8)),
    box: geo(new THREE.BoxGeometry(.55, .3, .42)), lid: geo(new THREE.BoxGeometry(.57, .04, .44)), pipe: geo(new THREE.CylinderGeometry(.035, .035, .5, 8)),
    gear: geo(new THREE.CylinderGeometry(.11, .11, .04, 10)),
    stain: geo(new THREE.CircleGeometry(.1, 12)),
  };
  const part = (group, geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  };
  const models = {
    // A slatted crate in straw with the top row of its dozen showing.
    eggs(load) {
      const group = new THREE.Group(); group.name = 'trade-crate-of-eggs';
      part(group, G.crateBody, M.crate, 0, .17, 0);
      for (const y of [.06, .17, .28]) for (const z of [-.25, .25]) part(group, G.slat, M.slat, 0, y, z);
      for (const x of [-.29, .29]) for (const z of [-.23, .23]) part(group, G.post, M.slat, x, .19, z);
      part(group, G.straw, M.straw, 0, .345, 0);
      const whole = Math.max(0, Math.min(6, Math.ceil((load.eggs ?? 12) / 2)));
      for (let n = 0; n < whole; n++) part(group, G.egg, M.egg, (n % 3 - 1) * .15, .37, (Math.floor(n / 3) - .5) * .16);
      // Each crack leaves a yolk stain on both long sides, outside the slats, so the chase camera sees it from behind.
      for (let n = 0; n < Math.min(4, load.stained ?? 0); n++) {
        for (const side of [1, -1]) {
          const stain = part(group, G.stain, M.stain, side * (-.18 + n * .13), .12 + (n % 2) * .09, side * .27, 0, side > 0 ? 0 : Math.PI);
          stain.scale.set(1 + n * .15, .7 + (n % 3) * .2, 1);
        }
      }
      return group;
    },
    // Four 20-litre cans standing in a low crate.
    water() {
      const group = new THREE.Group(); group.name = 'trade-cans-of-water';
      part(group, G.slat, M.slat, 0, .03, -.25); part(group, G.slat, M.slat, 0, .03, .25);
      for (let n = 0; n < 4; n++) {
        const x = (n - 1.5) * .18;
        part(group, G.can, M.can, x, .22, 0);
        part(group, G.canCap, M.cap, x - .03, .43, .08);
        part(group, G.handle, M.cap, x, .43, -.04);
      }
      return group;
    },
    // A red 200-litre drum standing on its end, two rolling hoops and a bung.
    fuel() {
      const group = new THREE.Group(); group.name = 'trade-drum-of-fuel';
      part(group, G.drum, M.drum, 0, .44, 0);
      for (const y of [.29, .59]) part(group, G.drumRib, M.rib, 0, y, 0, Math.PI / 2);
      part(group, G.bung, M.cap, .14, .895, .08);
      return group;
    },
    // A steel box off a wreck, its lid askew, a pipe and a cog sticking out.
    parts() {
      const group = new THREE.Group(); group.name = 'trade-box-of-parts';
      part(group, G.box, M.box, 0, .15, 0);
      part(group, G.lid, M.rust, .04, .32, -.03, .08, .1, 0);
      part(group, G.pipe, M.pipe, -.1, .4, .05, .5, 0, .9);
      part(group, G.gear, M.rust, .15, .36, .1, 1.2, 0, .2);
      return group;
    },
  };
  return {models, dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); }};
}

// The splash on the glass at a moment: yolks thrown at the screen, then two wipers sweeping and smearing them, fading
// out at the end. Plain numbers, so a check can read it without a screen. `splash` is the part's {left, seconds, seed}.
// Positions are shares of the screen's width (x) and height (y); radii are shares of its height.
export function eggSplashFrame(splash) {
  if (!splash || !(splash.left > 0)) return null;
  const rng = makeRng((splash.seed >>> 0) || 1), t = 1 - splash.left / splash.seconds;
  const blobs = Array.from({length: 7}, () => ({x: .14 + rng.float() * .72, y: .12 + rng.float() * .5,
    r: .045 + rng.float() * .075, turn: rng.float() * Math.PI}));
  // The wipers start a third of a second after the splash and sweep at a beat of 1.1 seconds, there and back.
  const run = Math.max(0, t * splash.seconds - .35), beat = 1.1;
  const phase = (run % beat) / beat, swing = run > 0 ? Math.sin(phase * Math.PI) : 0;
  const smear = Math.min(1, run / 1.6), fade = Math.min(1, splash.left / .9);
  return {t, blobs, smear, fade, wipers: [{x: .3, y: 1.03, angle: Math.PI - swing * 2.2}, {x: .72, y: 1.03, angle: Math.PI - swing * 2.2}]};
}

function drawSplash(ctx, width, height, frame) {
  ctx.clearRect(0, 0, width, height);
  if (!frame) return;
  ctx.save();
  ctx.globalAlpha = frame.fade;
  // The wipers' smear: a pale yellow film over the arcs they sweep.
  for (const wiper of frame.wipers) {
    ctx.beginPath();
    ctx.arc(wiper.x * width, wiper.y * height, .42 * height, Math.PI, 2 * Math.PI);
    ctx.lineWidth = .36 * height;
    ctx.strokeStyle = `rgba(226, 178, 52, ${.1 * frame.smear})`;
    ctx.stroke();
  }
  for (const blob of frame.blobs) {
    const cx = blob.x * width, cy = blob.y * height, r = blob.r * height;
    const stretch = 1 + frame.smear * 1.1, along = Math.atan2(cy - 1.03 * height, cx - .5 * width) + Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(frame.smear > 0 ? along : blob.turn);
    ctx.scale(stretch, 1 - frame.smear * .25);
    // The white, then the yolk, each a little uneven.
    const white = ctx.createRadialGradient(0, 0, r * .2, 0, 0, r * 1.5);
    white.addColorStop(0, 'rgba(250, 238, 200, .75)'); white.addColorStop(1, 'rgba(250, 238, 200, 0)');
    ctx.fillStyle = white;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 1.15, .4, 0, 2 * Math.PI); ctx.fill();
    const yolk = ctx.createRadialGradient(-r * .2, -r * .25, r * .05, 0, 0, r * .75);
    yolk.addColorStop(0, `rgba(255, 214, 80, ${.95 - frame.smear * .3})`); yolk.addColorStop(.7, `rgba(236, 150, 20, ${.9 - frame.smear * .3})`);
    yolk.addColorStop(1, 'rgba(220, 130, 10, 0)');
    ctx.fillStyle = yolk;
    ctx.beginPath(); ctx.ellipse(0, 0, r * .75, r * .62, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.restore();
  }
  // The blades themselves while they move.
  if (frame.smear > 0) for (const wiper of frame.wipers) {
    const length = .5 * height, ex = wiper.x * width + Math.cos(wiper.angle) * length, ey = wiper.y * height - Math.abs(Math.sin(wiper.angle)) * length;
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#151515'; ctx.lineWidth = .012 * height;
    ctx.beginPath(); ctx.moveTo(wiper.x * width, wiper.y * height); ctx.lineTo(ex, ey); ctx.stroke();
  }
  ctx.restore();
}

// The splash as a layer over the 3D view. The renderer calls `update` every frame (src/render3d.js), with a frame only
// while an outing is being driven, so a splash never outlives its outing. The canvas is made the first time a splash
// is drawn, so a game that never splashes has none.
export function createWindscreenSplash() {
  let canvas = null, ctx = null, host = null;
  const make = () => {
    host = globalThis.document?.getElementById?.('view3d') ?? null;
    const made = host ? globalThis.document.createElement('canvas') : null, brush = made?.getContext?.('2d') ?? null;
    if (!made || !brush) { host = null; return false; }
    made.className = 'trade-egg-splash';
    Object.assign(made.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'none'});
    host.appendChild(made);
    canvas = made; ctx = brush;
    return true;
  };
  return {
    update(frame) {
      if (!canvas && (!frame || !make())) return;
      canvas.style.display = frame ? 'block' : 'none';
      if (!frame) return;
      const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      drawSplash(ctx, width, height, frame);
    },
    hide() { if (canvas) canvas.style.display = 'none'; },
    get canvas() { return canvas; },
    dispose() { canvas?.remove(); canvas = ctx = host = null; },
  };
}

// The loads riding in the player's vehicle, mounted on its model. `car` is the player's car model (null takes the loads
// off), `part` the trade part's state and `deck` the drawn flatbed's deck, when the flatbed is drawn: the work vehicle's
// view hides the car's model while it draws the truck, so the flatbed's loads stand on the truck itself.
export function createRidingLoads() {
  const group = new THREE.Group(); group.name = 'radio-trade-riding';
  const kit = makeKit(), drawn = new Map(), backs = new WeakMap();
  let mountedOn = null;
  const detach = () => { if (mountedOn) { mountedOn.remove(group); mountedOn = null; } };
  return {
    group,
    update(car, part, deck = null) {
      const mount = !car ? null : part?.vehicle === 'flatbed' ? deck?.object ?? null : car;
      const riding = mount && part?.on === true && part.vehicle ? part.loads.filter(load => load.riding === part.vehicle) : [];
      if (!riding.length) { detach(); return; }
      // The car's back is measured once for each car model, before anything of ours is on it.
      if (part.vehicle === 'car' && !backs.has(car)) { detach(); backs.set(car, carBack(car)); }
      if (mountedOn !== mount) { detach(); mount.add(group); mountedOn = mount; }
      const back = part.vehicle === 'car' ? backs.get(car) : null, seen = new Set();
      riding.forEach((load, index) => {
        const look = load.good + '/' + (load.eggs ?? '') + '/' + (load.stained ?? 0);
        let entry = drawn.get(load.id);
        if (entry?.look !== look) {
          if (entry) group.remove(entry.model);
          entry = {look, model: kit.models[load.good](load)};
          drawn.set(load.id, entry); group.add(entry.model);
        }
        const at = back ?? bedSlot(index, deck.box);
        entry.model.position.set(at.x, at.y, at.z);
        seen.add(load.id);
      });
      for (const [id, entry] of drawn) if (!seen.has(id)) { group.remove(entry.model); drawn.delete(id); }
    },
    // Taken off before the renderer throws a car model away, so that the kit's shared shapes are not disposed with it.
    detach,
    dispose() { detach(); group.clear(); drawn.clear(); kit.dispose(); },
  };
}

export function createTradeLoadsView() {
  const group = new THREE.Group(); group.name = 'radio-trade-loads-on-the-ground';
  const kit = makeKit();
  // Each load's model, kept while the load looks the same (its eggs and stains).
  const drawn = new Map();
  const ground = (x, z, shift) => scablandsSurfaceHeightAt(x, z) + (shift?.(x, z) ?? 0);
  return {
    group,
    update(worldJob, here, seconds, shift) {
      const part = worldJob?.open?.parts?.trade;
      group.visible = part?.on === true;
      if (!group.visible) return;
      const seen = new Set();
      for (const load of part.loads) {
        if (load.riding !== null || !load.at) continue;
        const look = load.good + '/' + (load.eggs ?? '') + '/' + (load.stained ?? 0);
        let entry = drawn.get(load.id);
        if (entry?.look !== look) {
          if (entry) group.remove(entry.model);
          const model = kit.models[load.good]?.(load);
          if (!model) continue;
          entry = {look, model};
          drawn.set(load.id, entry);
          group.add(model);
        }
        seen.add(load.id);
        entry.model.position.set(load.at.x, ground(load.at.x, load.at.z, shift), load.at.z);
        entry.model.rotation.y = load.at.yaw ?? 0;
      }
      for (const [id, entry] of drawn) if (!seen.has(id)) { group.remove(entry.model); drawn.delete(id); }
    },
    dispose() { group.clear(); drawn.clear(); kit.dispose(); },
  };
}
