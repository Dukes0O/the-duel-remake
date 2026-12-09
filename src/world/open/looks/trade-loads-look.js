// RADIO-GOODS: the radio's loads drawn where they ride (docs/board/cards/RADIO-GOODS.md): a load on the car's roof,
// up to ten on the borrowed flatbed's bed, loads lying on the ground, a crack's yellow stain on a crate's side, and the
// egg splash on the windscreen after a big jump, with the wipers smearing it. Everything is drawn in code. The view only
// reads the trade part's state (src/world/open/parts/trade.js) and changes nothing.
import * as THREE from 'three';
import {makeRng} from '../../../rng.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

// Where a load rides, in the vehicle's own frame (x to its right, z ahead, y up from the ground under it). The car's
// load is strapped to its roof; the flatbed's stand three across and four deep on its bed, as the Timber Road's crates.
export const CAR_ROOF = Object.freeze({x: 0, y: 1.42, z: -.25});
export const BED = Object.freeze({y: 1.64, across: 3, gap: .66, first: -.4, row: .74});
export function bedSlot(index) {
  return {x: (index % BED.across - (BED.across - 1) / 2) * BED.gap, y: BED.y, z: BED.first - Math.floor(index / BED.across) * BED.row};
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
      for (let n = 0; n < Math.min(4, load.stained ?? 0); n++) {
        const stain = part(group, G.stain, M.stain, -.18 + n * .13, .12 + (n % 2) * .09, .256);
        stain.scale.set(1 + n * .15, .7 + (n % 3) * .2, 1);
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
    ctx.strokeStyle = `rgba(226, 178, 52, ${.22 * frame.smear})`;
    ctx.stroke();
  }
  for (const blob of frame.blobs) {
    const cx = blob.x * width, cy = blob.y * height, r = blob.r * height;
    const stretch = 1 + frame.smear * 2.4, along = Math.atan2(cy - 1.03 * height, cx - .5 * width) + Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(frame.smear > 0 ? along : blob.turn);
    ctx.scale(stretch, 1 - frame.smear * .45);
    // The white, then the yolk, each a little uneven.
    const white = ctx.createRadialGradient(0, 0, r * .2, 0, 0, r * 1.5);
    white.addColorStop(0, 'rgba(250, 238, 200, .75)'); white.addColorStop(1, 'rgba(250, 238, 200, 0)');
    ctx.fillStyle = white;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 1.15, .4, 0, 2 * Math.PI); ctx.fill();
    const yolk = ctx.createRadialGradient(-r * .2, -r * .25, r * .05, 0, 0, r * .75);
    yolk.addColorStop(0, `rgba(255, 214, 80, ${.95 - frame.smear * .45})`); yolk.addColorStop(.7, `rgba(236, 150, 20, ${.9 - frame.smear * .45})`);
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

function createSplashLayer() {
  const host = globalThis.document?.getElementById?.('view3d');
  const canvas = host ? globalThis.document.createElement('canvas') : null;
  const ctx = canvas?.getContext?.('2d') ?? null;
  if (!canvas || !ctx) return {update() {}, dispose() {}};
  canvas.className = 'trade-egg-splash';
  Object.assign(canvas.style, {position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'none'});
  host.appendChild(canvas);
  return {
    update(frame) {
      canvas.style.display = frame ? 'block' : 'none';
      if (!frame) return;
      const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      drawSplash(ctx, width, height, frame);
    },
    dispose() { canvas.remove(); },
  };
}

export function createTradeLoadsView() {
  const group = new THREE.Group(); group.name = 'radio-trade-loads';
  const kit = makeKit(), splash = createSplashLayer();
  // Each load's model, kept while the load looks the same (its eggs and stains); moved every frame.
  const drawn = new Map();
  const ground = (x, z, shift) => scablandsSurfaceHeightAt(x, z) + (shift?.(x, z) ?? 0);
  function place(model, frame, local, shift) {
    const cos = Math.cos(frame.yaw), sin = Math.sin(frame.yaw);
    model.position.set(frame.x + local.x * cos + local.z * sin, ground(frame.x, frame.z, shift) + local.y, frame.z - local.x * sin + local.z * cos);
    model.rotation.y = frame.yaw;
  }
  return {
    group,
    update(worldJob, here, seconds, shift) {
      const part = worldJob?.open?.parts?.trade;
      group.visible = part?.on === true;
      splash.update(part?.on && part.driving ? eggSplashFrame(part.splash) : null);
      if (!group.visible) return;
      const seen = new Set(), counts = {car: 0, flatbed: 0};
      for (const load of part.loads) {
        const riding = load.riding !== null;
        if (riding && (load.riding !== part.vehicle || !part.pose)) continue;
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
        if (!riding) place(entry.model, {x: load.at.x, z: load.at.z, yaw: load.at.yaw ?? 0}, {x: 0, y: 0, z: 0}, shift);
        else place(entry.model, part.pose, load.riding === 'car' ? CAR_ROOF : bedSlot(counts[load.riding]++), shift);
      }
      for (const [id, entry] of drawn) if (!seen.has(id)) { group.remove(entry.model); drawn.delete(id); }
    },
    dispose() { group.clear(); drawn.clear(); kit.dispose(); splash.dispose(); },
  };
}
