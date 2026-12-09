// RADIO-GOODS: the radio's loads drawn where they ride (docs/board/cards/RADIO-GOODS.md): the car's one load on its back,
// up to ten on the borrowed flatbed's deck, loads lying on the ground, a crack's yellow stain on a crate's sides, and the
// egg splash on the windscreen after a big jump, with the wipers smearing it. Everything is drawn in code. A riding load
// is mounted by the renderer (src/render3d.js), as the ember pot is, on the car's model or on the drawn truck, so it
// moves with the body; the renderer also draws the splash. A load on the ground belongs to the open land's view. All of
// it only reads the trade part's state (src/world/open/parts/trade.js) and changes nothing.
import * as THREE from 'three';
import {makeRng} from '../../../rng.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {TRADE} from '../content/trade-goods.js';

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

// The four jerry cans of a crate of water: x, z and a small turn for each. Riding, they stand two by two, where room is
// short; set down, they stand in a row across, so that all four show from behind the car. Gaps between them either way.
export const CAN_SPOTS = Object.freeze([[-.12, -.19, .06], [.12, -.19, -.05], [-.12, .19, -.08], [.12, .19, .04]]);
export const CAN_ROW = Object.freeze([[-.39, 0, .07], [-.13, .03, -.05], [.13, -.02, .09], [.39, .02, -.06]]);

// The bits of shell a big jump throws out of a crate, in the frame the crate rides in, from `from` (the crate's top):
// they fly up and back for the first TRADE.shellSeconds of the splash's timer, turning, and fall away. Plain numbers.
export function shellFlight(splash, from = {x: 0, y: 0, z: 0}) {
  if (!splash || !(splash.left > 0)) return [];
  const age = splash.seconds - splash.left;
  if (!(age >= 0) || age >= TRADE.shellSeconds) return [];
  const rng = makeRng((((splash.seed >>> 0) ^ 0x5bd1e995) >>> 0) || 1);
  return Array.from({length: TRADE.shells}, () => {
    const out = rng.float() * 2 * Math.PI, side = .5 + rng.float() * .9, up = 2.2 + rng.float() * 1.5, back = .7 + rng.float() * 1.3;
    const spin = 6 + rng.float() * 10;
    return {x: from.x + Math.cos(out) * side * age, y: from.y + up * age - 4.9 * age * age,
      z: from.z + (Math.sin(out) * side * .5 - back) * age, turn: spin * age};
  }).map((bit, n) => ({...bit, yolk: n % 3 === 2}));
}

// Where yolk lands on the car, as offsets from the crate's spot on its back: x across, along towards the cabin. Five
// a burst, in turn; the first ring is on the deck around the crate, the further ones run up the back window.
const YOLK_SPOTS = Object.freeze([[-.42, .1], [.4, .28], [-.15, .58], [.22, .72], [.05, -.3], [-.55, .45], [.55, -.08],
  [-.3, -.22], [.32, .52], [0, .88], [-.5, .78], [.46, .84], [-.08, .34], [.18, -.42], [-.34, 1]]);
const meetsSurface = node => node.isMesh && !!node.geometry && shown(node) && !mounted(node) &&
  ![node.material].flat().some(material => material?.blending === THREE.AdditiveBlending);
// Each mark's place on the car's own surface, in the car model's frame: a ray straight down at each spot meets the body
// (glass included, a boost flame not); `normal` is the surface's, turned to face up.
export function yolkMarks(root, back, yolk) {
  if (!yolk || !(yolk.bursts > 0)) return [];
  root.updateWorldMatrix(true, true);
  const box = bodyBox(root), rng = makeRng(((yolk.seed >>> 0) % 2147483647) || 1), inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const down = new THREE.Vector3(0, -1, 0).transformDirection(root.matrixWorld);
  const marks = [];
  for (const [across, along] of YOLK_SPOTS.slice(0, TRADE.yolkMarks * Math.min(TRADE.yolkBursts, yolk.bursts))) {
    const x = back.x + across + (rng.float() - .5) * .08, z = back.z + along + (rng.float() - .5) * .08, size = .75 + rng.float() * .5;
    const origin = new THREE.Vector3(x, box.max.y + 1, z).applyMatrix4(root.matrixWorld);
    const hit = new THREE.Raycaster(origin, down).intersectObject(root, true).find(row => meetsSurface(row.object) && row.face);
    if (!hit) continue;
    const at = hit.point.clone().applyMatrix4(inverse);
    const up = hit.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize()
      .transformDirection(inverse);
    if (up.y < 0) up.negate();
    marks.push({x: at.x, y: at.y, z: at.z, normal: {x: up.x, y: up.y, z: up.z}, size, seed: rng.int(1, 1e9)});
  }
  return marks;
}
// On the flatbed's flat deck the marks lie around its crates of eggs.
function deckYolkMarks(box, slots, yolk) {
  if (!yolk || !(yolk.bursts > 0) || !slots.length) return [];
  const rng = makeRng(((yolk.seed >>> 0) % 2147483647) || 1);
  return Array.from({length: TRADE.yolkMarks * Math.min(TRADE.yolkBursts, yolk.bursts)}, (_, n) => {
    const slot = slots[n % slots.length], a = rng.float() * 2 * Math.PI, out = .38 + rng.float() * .2;
    return {x: slot.x + Math.cos(a) * out, y: box.min.y, z: slot.z + Math.sin(a) * out, normal: {x: 0, y: 1, z: 0},
      size: .75 + rng.float() * .5, seed: rng.int(1, 1e9)};
  }).filter(mark => mark.x > box.min.x && mark.x < box.max.x && mark.z > box.min.z && mark.z < box.max.z);
}

// Each good's model: a group with its foot at y = 0, facing +z.
function makeKit() {
  const geometries = [], materials = [];
  const mat = (color, extra = {}) => { const made = new THREE.MeshStandardMaterial({color, roughness: .85, metalness: .05, ...extra}); materials.push(made); return made; };
  const M = {
    crate: mat(0x9a7a4c), slat: mat(0x7a5c36), egg: mat(0xefe3c8, {roughness: .6}), straw: mat(0xc9a95a, {roughness: 1}),
    can: mat(0x4f6f5a, {metalness: .45, roughness: .55}), canDark: mat(0x3f5a49, {metalness: .45, roughness: .6}),
    canRib: mat(0x35483b, {metalness: .4, roughness: .7}), cap: mat(0x2b2b28, {metalness: .5}),
    spring: mat(0x3b3f44, {metalness: .7, roughness: .4}), scrap: mat(0x4a3424, {metalness: .2, roughness: .95}),
    drum: mat(0xa3341f, {metalness: .5, roughness: .5}), rib: mat(0x6e2416, {metalness: .55, roughness: .45}),
    box: mat(0x5d6268, {metalness: .6, roughness: .5}), rust: mat(0x8a4b25, {metalness: .3, roughness: .9}),
    pipe: mat(0x9aa0a4, {metalness: .75, roughness: .35}),
    stain: mat(0xe0a21c, {roughness: .9, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -2}),
    yolkWhite: mat(0xece6d2, {roughness: 1, metalness: 0, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4}),
    yolkSmear: mat(0xdcb24e, {roughness: 1, metalness: 0, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5}),
    yolk: mat(0xe09a1a, {roughness: .95, metalness: 0, transparent: true, opacity: .98, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6}),
    yolkDrop: mat(0xe09a1a, {roughness: .9, metalness: 0}),
  };
  const geo = made => { geometries.push(made); return made; };
  const G = {
    crateBody: geo(new THREE.BoxGeometry(.6, .34, .48)), slat: geo(new THREE.BoxGeometry(.62, .05, .03)), post: geo(new THREE.BoxGeometry(.04, .38, .04)),
    egg: geo(new THREE.SphereGeometry(.045, 10, 8)), straw: geo(new THREE.BoxGeometry(.56, .02, .44)),
    jerry: geo(new THREE.BoxGeometry(.16, .46, .3)), cross: geo(new THREE.BoxGeometry(.012, .48, .026)),
    canCap: geo(new THREE.CylinderGeometry(.03, .03, .05, 10)), handleBar: geo(new THREE.BoxGeometry(.034, .03, .22)),
    handlePost: geo(new THREE.BoxGeometry(.03, .05, .03)),
    drum: geo(new THREE.CylinderGeometry(.29, .29, .88, 20)), drumRib: geo(new THREE.TorusGeometry(.292, .018, 6, 20)), bung: geo(new THREE.CylinderGeometry(.04, .04, .03, 8)),
    crateFloor: geo(new THREE.BoxGeometry(.56, .03, .42)), sideSlat: geo(new THREE.BoxGeometry(.58, .07, .025)),
    endSlat: geo(new THREE.BoxGeometry(.025, .07, .42)), cornerPost: geo(new THREE.BoxGeometry(.035, .23, .035)),
    heap: geo(new THREE.DodecahedronGeometry(.16).scale(1.45, .55, 1.05)),
    gearDisc: geo(new THREE.CylinderGeometry(.115, .115, .045, 20)), gearTooth: geo(new THREE.BoxGeometry(.04, .045, .036)),
    gearHub: geo(new THREE.CylinderGeometry(.035, .035, .075, 10)),
    spring: geo(new THREE.TubeGeometry(new (class extends THREE.Curve {
      getPoint(t, target = new THREE.Vector3()) { const a = t * 6 * 2 * Math.PI; return target.set(Math.cos(a) * .05, (t - .5) * .24, Math.sin(a) * .05); }
    })(), 140, .009, 5, false)),
    pipe: geo(new THREE.CylinderGeometry(.03, .03, .72, 10)),
    stain: geo(new THREE.CircleGeometry(.1, 12)),
    shell: geo(new THREE.SphereGeometry(.055, 7, 4, 0, 2 * Math.PI, 0, Math.PI / 2)),
    yolkDrop: geo(new THREE.SphereGeometry(.045, 8, 6).scale(1, .6, 1)),
    yolkWhite: geo(new THREE.CircleGeometry(.2, 16)), yolk: geo(new THREE.CircleGeometry(.09, 14)),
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
    // Four 20-litre jerry cans standing two by two with gaps between them, each with its handle on top, its cap and the
    // pressed cross on its broad sides, each turned a little so that they read as four.
    water(load) {
      const group = new THREE.Group(); group.name = 'trade-cans-of-water';
      (load?.riding ? CAN_SPOTS : CAN_ROW).forEach(([x, z, turn], n) => {
        const can = new THREE.Group(); can.name = 'jerry-can'; can.position.set(x, 0, z); can.rotation.y = turn;
        part(can, G.jerry, n % 2 ? M.canDark : M.can, 0, .23, 0);
        for (const side of [1, -1]) for (const lean of [1, -1]) part(can, G.cross, M.canRib, side * .086, .23, 0, lean * .58);
        part(can, G.handleBar, M.cap, 0, .5, -.02);
        for (const z of [-.11, -.02, .07]) part(can, G.handlePost, M.cap, 0, .47, z);
        part(can, G.canCap, M.cap, 0, .485, .115, .4);
        group.add(can);
      });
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
    // An open wooden crate of parts off a wreck: scrap heaped inside, a gear leaning out over one end, a coil spring
    // lying across the top and a length of pipe laid over the rim. Nothing stands upright out of it.
    parts() {
      const group = new THREE.Group(); group.name = 'trade-box-of-parts';
      part(group, G.crateFloor, M.slat, 0, .015, 0);
      for (const y of [.07, .17]) {
        for (const z of [-.2, .2]) part(group, G.sideSlat, M.crate, 0, y, z);
        for (const x of [-.275, .275]) part(group, G.endSlat, M.crate, x, y, 0);
      }
      for (const x of [-.275, .275]) for (const z of [-.2, .2]) part(group, G.cornerPost, M.slat, x, .115, z);
      part(group, G.heap, M.scrap, 0, .12, 0, 0, .4);
      // The gear: a toothed wheel, its face to the back, leaning out over the left end.
      const gear = new THREE.Group(); gear.name = 'gear'; gear.position.set(-.16, .25, -.03); gear.rotation.set(Math.PI / 2 - .45, .25, .3);
      part(gear, G.gearDisc, M.rust, 0, 0, 0); part(gear, G.gearHub, M.box, 0, 0, 0);
      for (let n = 0; n < 14; n++) { const a = n / 14 * 2 * Math.PI; part(gear, G.gearTooth, M.rust, Math.cos(a) * .13, 0, Math.sin(a) * .13, 0, -a); }
      group.add(gear);
      const spring = part(group, G.spring, M.spring, .1, .27, .08, 0, .5, Math.PI / 2 - .2); spring.name = 'coil-spring';
      const pipe = part(group, G.pipe, M.pipe, .07, .27, -.06, 0, .35, Math.PI / 2 - .2); pipe.name = 'pipe';
      return group;
    },
    // A bit of shell, or a drop of yolk, flying from a burst crate.
    shell(yolk = false) {
      const mesh = new THREE.Mesh(yolk ? G.yolkDrop : G.shell, yolk ? M.yolkDrop : M.egg);
      mesh.name = yolk ? 'yolk-drop' : 'egg-shell'; mesh.castShadow = true; return mesh;
    },
    // Yolk on the vehicle: egg white the paint shows through, a yellow yolk in it and a smear running back. Its local
    // +z is the surface's normal and its local +y runs towards the vehicle's back. Matte: nothing on it shines.
    yolk(rng) {
      const group = new THREE.Group(); group.name = 'yolk-mark';
      const white = new THREE.Mesh(G.yolkWhite, M.yolkWhite); white.scale.set(.8 + rng.float() * .5, .8 + rng.float() * .4, 1); white.rotation.z = rng.float() * Math.PI;
      const smear = new THREE.Mesh(G.yolkWhite, M.yolkSmear); smear.scale.set(.5, 1.6 + rng.float() * .8, 1); smear.position.set(0, .18, .001);
      const yolk = new THREE.Mesh(G.yolk, M.yolk); yolk.scale.set(.9 + rng.float() * .3, .8 + rng.float() * .3, 1); yolk.position.set((rng.float() - .5) * .05, (rng.float() - .5) * .05, .002);
      white.renderOrder = 1; smear.renderOrder = 2; yolk.renderOrder = 3;
      group.add(white, smear, yolk);
      return group;
    },
  };
  return {models, dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); }};
}

// The splash on the windscreen in the hood view at a moment: three or four eggs thrown at the glass, each egg white the
// road shows through with a yellow yolk in its middle, in flat colour with no glow. The wipers sweep three times in the
// four seconds, and each sweep smears and thins what is on the glass. Plain numbers, so a check can read it without a
// screen: positions are shares of the screen's width (x) and height (y), radii shares of its height, and `cover` is the
// share of the view the splashes cover, never more than a third. `aspect` is the view's width over its height.
export const WIPERS = Object.freeze({starts: Object.freeze([.45, 1.6, 2.75]), sweepSeconds: .8, pivots: Object.freeze([.3, .7]),
  reach: .46, maxCover: 1 / 3});
export function eggSplashFrame(splash, aspect = 16 / 10) {
  if (!splash || !(splash.left > 0)) return null;
  const rng = makeRng((splash.seed >>> 0) || 1), age = splash.seconds - splash.left;
  const count = rng.float() < .5 ? 3 : 4;
  const blobs = Array.from({length: count}, () => ({x: .22 + rng.float() * .56, y: .2 + rng.float() * .42, r: .06 + rng.float() * .045,
    turn: rng.float() * Math.PI, wobble: Array.from({length: 9}, () => .82 + rng.float() * .3)}));
  const done = WIPERS.starts.filter(start => age >= start + WIPERS.sweepSeconds).length;
  const sweeping = WIPERS.starts.find(start => age >= start && age < start + WIPERS.sweepSeconds);
  const through = sweeping === undefined ? 0 : (age - sweeping) / WIPERS.sweepSeconds;
  const smear = Math.min(1, (done + through) / WIPERS.starts.length), fade = Math.min(1, splash.left / .9);
  const stretch = 1 + smear * 1.2, squash = 1 - smear * .3;
  const cover = Math.min(1, blobs.reduce((sum, blob) => sum + Math.PI * (blob.r * 1.15) ** 2 * stretch * squash, 0) / Math.max(.5, aspect));
  // A wiper blade shows only while it sweeps: up from its rest along the bottom edge and back down.
  const swing = Math.sin(through * Math.PI);
  const wipers = sweeping === undefined ? [] : WIPERS.pivots.map(x => ({x, y: 1.02, angle: Math.PI - swing * 2.3, reach: WIPERS.reach}));
  return {age, blobs, smear, stretch, squash, fade, cover, wipers, sweeps: done};
}

// The frame to draw over the view, or null: only while an outing is driven, only in the hood view (the one that looks
// out over the bonnet) and only in the car. In the chase and wide views the eggs burst on the car itself instead.
export function windscreenSplashFor(trade, {cameraMode, status, settled = false, onFoot = false} = {}, aspect = 16 / 10) {
  if (trade?.on !== true || !trade.driving || trade.vehicle !== 'car' || cameraMode !== 'hood' || status !== 'racing' || settled || onFoot) return null;
  return eggSplashFrame(trade.splash, aspect);
}

// One egg on the glass, as a soft uneven outline.
function eggOutline(ctx, r, wobble) {
  const points = wobble.map((w, i) => { const a = i / wobble.length * 2 * Math.PI; return [Math.cos(a) * r * w, Math.sin(a) * r * w]; });
  ctx.beginPath();
  points.forEach((point, i) => {
    const after = points[(i + 1) % points.length], mid = [(point[0] + after[0]) / 2, (point[1] + after[1]) / 2];
    if (i === 0) ctx.moveTo((points.at(-1)[0] + point[0]) / 2, (points.at(-1)[1] + point[1]) / 2);
    ctx.quadraticCurveTo(point[0], point[1], mid[0], mid[1]);
  });
  ctx.closePath();
}

function drawSplash(ctx, width, height, frame) {
  ctx.clearRect(0, 0, width, height);
  if (!frame) return;
  ctx.save();
  for (const blob of frame.blobs) {
    const cx = blob.x * width, cy = blob.y * height, r = blob.r * height;
    // Smeared along the way the nearer wiper sweeps across it.
    const pivot = (Math.abs(blob.x - WIPERS.pivots[0]) < Math.abs(blob.x - WIPERS.pivots[1]) ? WIPERS.pivots[0] : WIPERS.pivots[1]) * width;
    const along = Math.atan2(cy - 1.02 * height, cx - pivot) + Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(frame.smear > 0 ? along : blob.turn);
    ctx.scale(frame.stretch, frame.squash);
    // The film the wipers leave behind it, then the white, then the yolk: flat colours the road shows through.
    if (frame.smear > 0) {
      ctx.fillStyle = `rgba(226, 214, 170, ${(.16 * frame.smear * frame.fade).toFixed(3)})`;
      ctx.save(); ctx.translate(-r * 1.1 * frame.smear, 0); eggOutline(ctx, r * 1.1, blob.wobble); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = `rgba(236, 231, 214, ${(.5 * frame.fade * (1 - .35 * frame.smear)).toFixed(3)})`;
    eggOutline(ctx, r * 1.15, blob.wobble); ctx.fill();
    ctx.fillStyle = `rgba(210, 144, 32, ${(.86 * frame.fade * (1 - .4 * frame.smear)).toFixed(3)})`;
    ctx.save(); ctx.translate(r * .08, -r * .05); eggOutline(ctx, r * .46, blob.wobble.slice(2).concat(blob.wobble.slice(0, 2))); ctx.fill(); ctx.restore();
    ctx.restore();
  }
  // The blades, short and thin, only while they sweep.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(28, 28, 28, .85)'; ctx.lineWidth = Math.max(2, .006 * height);
  for (const wiper of frame.wipers) {
    const length = wiper.reach * height, x = wiper.x * width, y = wiper.y * height;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(wiper.angle) * length, y - Math.abs(Math.sin(wiper.angle)) * length); ctx.stroke();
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

// The loads riding in the player's vehicle, mounted on its model, with the yolk a big jump left on it and, for a second
// after the jump, the bits of shell flying from the crates. `car` is the player's car model (null takes it all off),
// `part` the trade part's state and `deck` the drawn flatbed's deck, when the flatbed is drawn: the work vehicle's view
// hides the car's model while it draws the truck, so the flatbed's loads stand on the truck itself.
export function createRidingLoads() {
  const group = new THREE.Group(); group.name = 'radio-trade-riding';
  const loads = new THREE.Group(), yolkGroup = new THREE.Group(), shellGroup = new THREE.Group();
  loads.name = 'loads'; yolkGroup.name = 'yolk'; shellGroup.name = 'shells';
  group.add(loads, yolkGroup, shellGroup);
  const kit = makeKit(), drawn = new Map(), backs = new WeakMap();
  let mountedOn = null, yolkKey = '';
  const detach = () => { if (mountedOn) { mountedOn.remove(group); mountedOn = null; } };
  const basis = new THREE.Matrix4(), side = new THREE.Vector3(), toBack = new THREE.Vector3(), up = new THREE.Vector3();
  return {
    group, loads, yolk: yolkGroup, shells: shellGroup,
    update(car, part, deck = null) {
      const vehicle = part?.on === true ? part.vehicle : null;
      const mount = !car || !vehicle ? null : vehicle === 'flatbed' ? deck?.object ?? null : car;
      const riding = mount ? part.loads.filter(load => load.riding === vehicle) : [];
      const yolk = mount && part.yolk?.vehicle === vehicle ? part.yolk : null;
      if (!riding.length && !yolk) { detach(); return; }
      // The car's back is measured once for each car model, before anything of ours is on it.
      if (vehicle === 'car' && !backs.has(car)) { detach(); backs.set(car, carBack(car)); }
      if (mountedOn !== mount) { detach(); mount.add(group); mountedOn = mount; }
      const back = vehicle === 'car' ? backs.get(car) : null, seen = new Set(), eggSpots = [];
      riding.forEach((load, index) => {
        const look = load.good + '/' + (load.eggs ?? '') + '/' + (load.stained ?? 0);
        let entry = drawn.get(load.id);
        if (entry?.look !== look) {
          if (entry) loads.remove(entry.model);
          entry = {look, model: kit.models[load.good](load)};
          drawn.set(load.id, entry); loads.add(entry.model);
        }
        const at = back ?? bedSlot(index, deck.box);
        entry.model.position.set(at.x, at.y, at.z);
        if (load.good === 'eggs') eggSpots.push(at);
        seen.add(load.id);
      });
      for (const [id, entry] of drawn) if (!seen.has(id)) { loads.remove(entry.model); drawn.delete(id); }
      // The yolk: laid once for each burst, on the car's own surface or on the truck's flat deck, and kept until a wash.
      const key = yolk ? `${mount.uuid}/${yolk.seed}/${yolk.bursts}` : '';
      if (key !== yolkKey) {
        yolkGroup.clear(); yolkKey = key;
        const slots = eggSpots.length ? eggSpots : deck ? [0, 1, 2].map(n => bedSlot(n, deck.box)) : [];
        const marks = !yolk ? [] : vehicle === 'car' ? yolkMarks(car, back, yolk) : deckYolkMarks(deck.box, slots, yolk);
        for (const mark of marks) {
          const model = kit.models.yolk(makeRng(mark.seed));
          up.set(mark.normal.x, mark.normal.y, mark.normal.z).normalize();
          toBack.set(0, 0, -1).addScaledVector(up, up.z);
          if (toBack.lengthSq() < 1e-6) toBack.set(0, 1, 0);
          toBack.normalize(); side.crossVectors(toBack, up);
          model.quaternion.setFromRotationMatrix(basis.makeBasis(side, toBack, up));
          model.position.set(mark.x, mark.y, mark.z).addScaledVector(up, .004);
          model.scale.setScalar(mark.size);
          yolkGroup.add(model);
        }
      }
      // The shells, for the first second of a burst, from each crate of eggs riding.
      const flights = part.splash ? eggSpots.flatMap((spot, n) =>
        shellFlight({...part.splash, seed: (part.splash.seed + n * 977) >>> 0}, {x: spot.x, y: spot.y + .38, z: spot.z})) : [];
      // Each bit keeps its place in the pool, so a bit of shell stays shell and a drop of yolk stays yolk.
      while (shellGroup.children.length < flights.length) shellGroup.add(kit.models.shell(shellGroup.children.length % 3 === 2));
      shellGroup.children.forEach((shell, n) => {
        const flight = flights[n];
        shell.visible = !!flight;
        if (flight) { shell.position.set(flight.x, flight.y, flight.z); shell.rotation.set(flight.turn, flight.turn * .7, 0); }
      });
    },
    // Taken off before the renderer throws a car model away, so that the kit's shared shapes are not disposed with it.
    detach,
    dispose() { detach(); loads.clear(); yolkGroup.clear(); shellGroup.clear(); drawn.clear(); kit.dispose(); },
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
