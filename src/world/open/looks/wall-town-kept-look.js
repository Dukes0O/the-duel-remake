// WALL-KEPT-LOOK: what the player wears and carries in Ratchet. The town draws these; the fighter rig draws his body.
// The apron, the armband, the jacket with its goggles and the trader's tag (WALL-DRESS-LOOK) are cut from the drawn body
// he walks in and follow its bones each frame. This drawing only reads the figure's bones and never moves them. Sizes are metres; +z is the way he faces and +x his left side, where the rig's
// bones named R lie.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGrainWear} from './dace-look-kit.js';
import {loadHold, placeHeld} from '../../../hold-pose.js';

// The canvas, leather and steel of Ratchet's works, and the paper of its guards' armbands.
const CANVAS = 0x66523b, WEBBING = 0x43372a, LEATHER = 0x3e352b, STEEL = 0x50544f, PAPER = 0xb6a37c, INK = 0x202825;
// The Rats' riding jackets: heavy canvas gone dark with oil and dust. The tags are tin, like those on Chain's tally board.
const DUCK = 0x645a4c, RUBBER = 0x24211d, LENS = 0x3b4744, TIN = 0x8a877d, STRING = 0x3b3125, RUST = 0x6a3f26;
// The jacket's cloth: the town's own patched tent canvas, made grey so that the jacket's colours tint it
// (public/assets/textures/CREDITS.md). Its long repair seams lie outside the window the jacket's pieces are cut from.
const JACKET_CANVAS = '/assets/textures/rat-jacket-canvas.jpg';
const CANVAS_TEXELS = 512, CLOTH_WINDOW = {x0: 136, x1: 560, y0: 318, y1: 780}, TEXELS_PER_METRE = 880;
const BONES = ['pelvis', 'chest', 'neck', 'thighL', 'thighR', 'shinL', 'shinR', 'upper_armL', 'forearmL', 'upper_armR', 'forearmR', 'handL', 'handR'];
const B = Object.fromEntries(BONES.map((name, i) => [name, i]));
// Rook's bones at rest. They stand in when no drawn figure is found (the plain stand-in body).
const STAND_IN = {pelvis: [0, .94, 0], chest: [0, 1.09, 0], neck: [0, 1.47, 0], thighL: [-.108, .94, 0], thighR: [.108, .94, 0],
  shinL: [-.15, .56, .033], shinR: [.15, .56, .033], upper_armL: [-.209, 1.425, .008], forearmL: [-.279, 1.18, .014],
  upper_armR: [.235, 1.425, .008], forearmR: [.279, 1.18, .014], handL: [-.293, .95, .043], handR: [.293, .95, .043]};
// Rook's front by height, for the stand-in body.
const STAND_IN_FRONT = [[.4, .09], [.6, .13], [.8, .15], [.95, .16], [1.05, .19], [1.3, .18], [1.45, .15], [1.6, .14]];
const clean = name => name.replace(/_\d+$/, '').replace(/\./g, '');
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// --- The body he walks in ------------------------------------------------------------------------------------------

/** Points of a drawn body in its bind space: the trunk and legs, and the upper arm named L (the armband's). */
function measureBody(mesh) {
  const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const names = mesh.skeleton.bones.map(bone => clean(bone.name));
  const trunk = [], arm = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const weights = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], indices = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)];
    const name = names[indices[weights.indexOf(Math.max(...weights))]] ?? '';
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.bindMatrix);
    if (name === 'upper_armL') arm.push(v.x, v.y, v.z);
    else if (!/^(upper_arm|forearm|hand|head)/.test(name)) trunk.push(v.x, v.y, v.z);
  }
  const rest = {};
  for (const name of BONES) {
    const index = names.indexOf(name);
    rest[name] = index < 0 ? new THREE.Vector3(...STAND_IN[name])
      : new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[index].clone().invert());
  }
  let skin = null;
  return {trunk: new Float32Array(trunk), arm: new Float32Array(arm), rest, skin: () => skin ??= sampleSkin(mesh)};
}

function standInBody() {
  return {trunk: null, arm: null, rest: Object.fromEntries(BONES.map(name => [name, new THREE.Vector3(...STAND_IN[name])])),
    skin: () => ({trunk: null, neck: null})};
}

/**
 * Points spread over the drawn body's skin about a centimetre apart, in its bind space, by the bone that carries them
 * most: the trunk (with the neck), the neck alone, and each upper arm and forearm. A body's corners lie far apart on
 * its broad faces (Rook's chest), so the jacket is cut from these rather than from the corners alone.
 */
function sampleSkin(mesh, spacing = .013) {
  const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const names = mesh.skeleton.bones.map(bone => clean(bone.name));
  const boneOf = i => {
    let most = -1, bone = 0;
    for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > most) { most = sw.getComponent(i, k); bone = si.getComponent(i, k); }
    return names[bone] ?? '';
  };
  const groups = {trunk: [], neck: [], upper_armL: [], forearmL: [], upper_armR: [], forearmR: []};
  const index = g.index ? g.index.array : Array.from({length: p.count}, (_, i) => i);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(), e = new THREE.Vector3();
  for (let t = 0; t < index.length; t += 3) {
    const ia = index[t], ib = index[t + 1], ic = index[t + 2];
    a.fromBufferAttribute(p, ia).applyMatrix4(mesh.bindMatrix);
    b.fromBufferAttribute(p, ib).applyMatrix4(mesh.bindMatrix);
    c.fromBufferAttribute(p, ic).applyMatrix4(mesh.bindMatrix);
    const area = e.subVectors(b, a).cross(q.subVectors(c, a)).length() / 2;
    const steps = Math.min(40, Math.max(1, Math.ceil(Math.sqrt(2 * area) / spacing)));
    const corners = [boneOf(ia), boneOf(ib), boneOf(ic)];
    for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps - i; j++) {
      const u = i / steps, v = j / steps, w = 1 - u - v;
      const name = corners[w >= u && w >= v ? 0 : u >= v ? 1 : 2];
      q.set(0, 0, 0).addScaledVector(a, w).addScaledVector(b, u).addScaledVector(c, v);
      if (groups[name]) groups[name].push(q.x, q.y, q.z);
      if (!/^(upper_arm|forearm|hand|head)/.test(name)) groups.trunk.push(q.x, q.y, q.z);
    }
  }
  return Object.fromEntries(Object.entries(groups).map(([name, list]) => [name, list.length ? new Float32Array(list) : null]));
}

/** How far from `p` along `d` the body's surface lies, within `reach` of that line; null where nothing is near it. */
function surfaceAlong(cloud, p, d, reach = .03) {
  if (!cloud) return null;
  let far = -Infinity;
  for (let i = 0; i < cloud.length; i += 3) {
    const wx = cloud[i] - p.x, wy = cloud[i + 1] - p.y, wz = cloud[i + 2] - p.z;
    const s = wx * d.x + wy * d.y + wz * d.z;
    if (s <= far) continue;
    const ex = wx - s * d.x, ey = wy - s * d.y, ez = wz - s * d.z;
    if (ex * ex + ey * ey + ez * ez < reach * reach) far = s;
  }
  return far > -Infinity ? far : null;
}

function frontAt(body, x, y) {
  const hit = surfaceAlong(body.trunk, new THREE.Vector3(x, y, -.4), new THREE.Vector3(0, 0, 1), .028);
  if (hit !== null) return hit - .4;
  const row = STAND_IN_FRONT.findIndex(([h]) => h >= y);
  const [h0, z0] = STAND_IN_FRONT[Math.max(0, row - 1)], [h1, z1] = STAND_IN_FRONT[row < 0 ? STAND_IN_FRONT.length - 1 : row];
  return lerp(z0, z1, h1 === h0 ? 0 : (y - h0) / (h1 - h0)) - x * x * 1.2;
}

// --- Points that ride on bones -------------------------------------------------------------------------------------

// Each point keeps its place on the body at rest and how it follows the bones: firmly on one or two bones, as part of
// the skirt (hanging from the hips, pushed out by the forward knee), or firmly on the hips with the skirt's push.
// A jacket's lower edge (HEM) rides the hips, and the thigh that swings into it pushes it out of the way.
const FIRM = 0, SKIRT = 1, RIDES_SKIRT = 2, HEM = 3;
function riggedSheet() {
  const rest = [], colour = [], rule = [], index = [], uv = [];
  const point = (p, c, how, at = null) => {
    rest.push(p.x, p.y, p.z); const k = new THREE.Color(c); colour.push(k.r, k.g, k.b); rule.push(how);
    uv.push(at?.[0] ?? 0, at?.[1] ?? 0);
    return rest.length / 3 - 1;
  };
  // `cloth`, where given, places each point on the cloth's picture (texture coordinates).
  const grid = (rows, c, how, cloth = null) => {
    // rows: arrays of points, top to bottom; each row the same length.
    const start = rest.length / 3, cols = rows[0].length;
    rows.forEach((row, r) => row.forEach((p, i) => point(p, typeof c === 'function' ? c(r, i, rows.length, cols) : c, how(p, r, i),
      cloth?.(r, i))));
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < cols - 1; i++) {
      const a = start + r * cols + i, b = a + 1, d = a + cols, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  };
  const ribbon = (path, outward, width, c, how, cloth = null) => {
    const rows = path.map((p, i) => {
      const along = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
      const side = new THREE.Vector3().crossVectors(along, outward[i]).normalize().multiplyScalar(width / 2);
      return [p.clone().sub(side), p.clone().add(side)];
    });
    grid(rows, c, how, cloth);
  };
  const solid = (geometry, c, how) => {
    const start = rest.length / 3, p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) point(new THREE.Vector3().fromBufferAttribute(p, i), c, how(i));
    for (const i of geometry.index.array) index.push(start + i);
    geometry.dispose();
  };
  return {rest, colour, rule, index, uv, point, grid, ribbon, solid};
}

// --- The apron -----------------------------------------------------------------------------------------------------

function apronShape(body) {
  const r = body.rest, sheet = riggedSheet();
  const span = Math.min(1.3, Math.max(.85, Math.abs(r.upper_armL.x) / .209));
  const neck = r.neck.y, waist = r.pelvis.y + .06, knee = Math.min(r.shinL.y, r.shinR.y), hem = knee - .08;
  const bibTop = neck - .085, gap = .015;
  // Bib: under the collar to the waist, lying on the chest and bridging the pockets and folds of what he wears.
  const bibRows = 8, bibCols = 7, bib = [];
  for (let row = 0; row < bibRows; row++) {
    const s = row / (bibRows - 1), y = lerp(bibTop, waist, s), half = lerp(.115, .155, s) * span;
    bib.push(Array.from({length: bibCols}, (_, i) => {
      const x = (i / (bibCols - 1) * 2 - 1) * half;
      return new THREE.Vector3(x, y, frontAt(body, x, y) + gap);
    }));
  }
  // Skirt: the waist to a hand below the knee. It wraps round the front of both legs to their sides, and runs straight
  // across the gap between them, as cloth does: each row is the outer hull of the body seen along rays from its middle.
  const skirtRows = 10, skirtCols = 11, skirt = [], wrap = 1.2;
  for (let row = 0; row < skirtRows; row++) {
    const t = row / (skirtRows - 1), y = lerp(waist, hem, t), centre = new THREE.Vector3(0, y, .01);
    const rays = Array.from({length: skirtCols}, (_, i) => {
      const angle = (i / (skirtCols - 1) * 2 - 1) * wrap;
      return new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    });
    const hits = rays.map(d => {
      const s = surfaceAlong(body.trunk, centre, d, .028);
      return s === null ? null : centre.clone().addScaledVector(d, s);
    });
    skirt.push(rays.map((d, k) => {
      let reach = hits[k] ? hits[k].distanceTo(centre) : 0;
      for (let i = 0; i < k; i++) for (let j = k + 1; j < rays.length; j++) {
        if (!hits[i] || !hits[j]) continue;
        // Where this ray crosses the straight line between two points of the body on either side of it.
        const a = hits[i], b = hits[j], ex = b.x - a.x, ez = b.z - a.z;
        const den = d.x * ez - d.z * ex;
        if (Math.abs(den) < 1e-6) continue;
        const along = ((a.x - centre.x) * ez - (a.z - centre.z) * ex) / den;
        const between = -(d.x * (a.z - centre.z) - d.z * (a.x - centre.x)) / den;
        if (between >= 0 && between <= 1 && along > reach) reach = along;
      }
      if (!reach) {
        // No body near this ray (the stand-in body): Rook's front, wrapped to his sides.
        const x = d.x * .2;
        reach = Math.hypot(x, frontAt(body, x, y) * d.z);
      }
      return centre.clone().addScaledVector(d, reach + gap + .025 * t);
    }));
  }
  // The bib bridges hollows across a row. Both hang from what is above them rather than tucking in under it.
  for (const row of bib) {
    const top = Math.max(...row.map(p => p.z));
    for (const p of row) p.z = Math.max(p.z, top - 1.4 * p.x * p.x);
  }
  for (const rows of [bib, skirt]) for (let k = 1; k < rows.length; k++) rows[k].forEach((p, i) => {
    const above = rows[k - 1][i], fall = above.y - p.y;
    p.z = Math.max(p.z, above.z - .3 * fall);
  });
  // The bib's last row meets the skirt's first row at the waist.
  bib.at(-1).forEach(p => {
    const row = skirt[0], u = (p.x - row[0].x) / (row.at(-1).x - row[0].x) * (row.length - 1);
    const i = Math.min(row.length - 2, Math.max(0, Math.floor(u)));
    p.z = Math.max(p.z, lerp(row[i].z, row[i + 1].z, u - i));
  });
  const bibFront = Math.max(...bib.at(-1).map(q => q.z));
  skirt[0].forEach(p => { if (Math.abs(p.x) < bib.at(-1).at(-1).x) p.z = Math.max(p.z, bibFront - 1.4 * p.x * p.x); });

  // Paler hems and a darker oil-soaked middle, so that the canvas has a shape in sun and in shade (docs/ART_LINE.md).
  // Darker than Tappet's: a borrowed apron soaked in a season of the works' oil.
  // The skirt darkens toward the hem, where he kneels and wipes his hands.
  const canvas = new THREE.Color(CANVAS).multiplyScalar(.7), pale = canvas.clone().multiplyScalar(1.25), oiled = canvas.clone().multiplyScalar(.7);
  const tone = (r, i, rows, cols, lowEdge) => {
    const down = lowEdge ? r / (rows - 1) : 0, edge = r === 0 && !lowEdge || r === rows - 1 || i === 0 || i === cols - 1;
    const base = edge ? pale : Math.abs(i - (cols - 1) / 2) < 1.2 && r > rows * .4 ? oiled : canvas;
    return base.clone().multiplyScalar(1 - .3 * down * down);
  };
  const skirtRule = p => ({how: SKIRT, t: (waist - p.y) / (waist - hem), x: p.x});
  sheet.grid(bib, (r, i, rows, cols) => tone(r, i, rows, cols, false).getHex(), p => ({how: FIRM, a: B.chest, b: B.pelvis, w: 1 - smooth(waist, waist + .18, p.y)}));
  sheet.grid(skirt, (r, i, rows, cols) => tone(r, i, rows, cols, true).getHex(), skirtRule);

  // A sewn patch low on his left, and the pocket on his right hip with the spanner standing out of it.
  const onSkirt = (x, y, lift) => {
    const t = (waist - y) / (waist - hem) * (skirtRows - 1), row = Math.min(skirtRows - 2, Math.max(0, Math.floor(t)));
    const zAt = cells => {
      const i = Math.max(0, Math.min(cells.length - 2, cells.findIndex((p, k) => k < cells.length - 1 && cells[k + 1].x >= x)));
      return lerp(cells[i].z, cells[i + 1].z, Math.min(1, Math.max(0, (x - cells[i].x) / (cells[i + 1].x - cells[i].x))));
    };
    return new THREE.Vector3(x, y, lerp(zAt(skirt[row]), zAt(skirt[row + 1]), t - row) + lift);
  };
  const patch = (x0, x1, y0, y1, c, lift) => sheet.grid([0, 1, 2].map(r => [0, 1, 2].map(i =>
    onSkirt(lerp(x0, x1, i / 2), lerp(y0, y1, r / 2), lift))), c, skirtRule);
  patch(.05 * span, .14 * span, hem + .2, hem + .08, 0x5b4a37, .004);
  const pocket = {x: -.1 * span, y: waist - .15};
  patch(-.16 * span, -.04 * span, waist - .07, waist - .23, LEATHER, .006);
  const pocketFace = onSkirt(pocket.x, pocket.y, .006);
  const tool = new THREE.Group();
  // Only the handle's top and the open jaw stand out of the pocket.
  const shaft = new THREE.BoxGeometry(.024, .15, .011).translate(0, .04, 0);
  const jaw = new THREE.TorusGeometry(.026, .011, 4, 9, Math.PI * 1.3).rotateZ(-Math.PI * .15).translate(0, .125, 0);
  tool.rotation.z = .2;
  tool.position.set(pocket.x - .015, pocket.y, pocketFace.z + .009);
  tool.updateMatrix();
  const toolRule = () => ({how: RIDES_SKIRT, t: (waist - pocket.y) / (waist - hem), x: pocket.x, ref: pocketFace});
  for (const g of [shaft, jaw]) sheet.solid(g.applyMatrix4(tool.matrix), STEEL, toolRule);

  // The neck strap: from the bib's top corners up over the collarbone, over the shoulder beside the neck, and down
  // round the back of the neck.
  const lie = (x, y, z, d, pad = .008) => {
    const start = new THREE.Vector3(x, y, z).addScaledVector(d, -.5);
    const s = surfaceAlong(body.trunk, start, d, .022);
    return s === null ? new THREE.Vector3(x, y, z) : start.addScaledVector(d, s + pad);
  };
  const ahead = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), behind = new THREE.Vector3(0, 0, -1);
  const strap = [], strapOut = [];
  for (const side of [-1, 1]) {
    const corner = bib[0][side < 0 ? 0 : bib[0].length - 1];
    const half = [[corner.clone(), ahead],
      [lie(side * .09 * span, neck - .045, .1, ahead), ahead],
      [lie(side * .082 * span, neck + .05, .02, up), up],
      [lie(side * .065 * span, neck - .025, -.06, behind), behind]];
    if (side > 0) half.reverse();
    else half.push([lie(0, neck - .035, -.06, behind), behind]);
    for (const [p, d] of half) { strap.push(p); strapOut.push(d); }
  }
  sheet.ribbon(strap, strapOut, .026, WEBBING, () => ({how: FIRM, a: B.chest, b: B.chest, w: 0}));

  // The waist tie: a sewn band across the front, then round his back to a knot with two tails.
  // The tie lies over what he wears at his belt (pouches, a holster), so it clears the body a little above and below.
  const around = (y, angle, cloud, centreZ = 0, pad = .008) => {
    const d = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)), c = new THREE.Vector3(0, y, centreZ);
    let s = null;
    for (const dy of [-.07, -.045, -.02, 0, .02]) {
      const hit = surfaceAlong(cloud, c.clone().setY(y + dy), d, .025);
      if (hit !== null && (s === null || hit > s)) s = hit;
    }
    return {p: c.clone().addScaledVector(d, (s ?? .13) + pad), d};
  };
  const tie = [], tieOut = [];
  const left = skirt[0][0], right = skirt[0].at(-1);
  const leftAngle = Math.atan2(left.x, left.z), rightAngle = Math.atan2(right.x, right.z);
  const steps = 12;
  for (let k = 0; k <= steps; k++) {
    // From the right corner round the back (through pi) to the left corner.
    const angle = lerp(rightAngle, leftAngle + Math.PI * 2 * (leftAngle < 0 ? 1 : 0), k / steps);
    const q = k === 0 ? {p: right.clone().add(new THREE.Vector3(0, 0, .003)), d: new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))}
      : k === steps ? {p: left.clone().add(new THREE.Vector3(0, 0, .003)), d: new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))}
        : around(waist, angle, body.trunk, .02, .007);
    tie.push(q.p); tieOut.push(q.d);
  }
  const front = skirt[0].map(p => p.clone().add(new THREE.Vector3(0, -.012, .004)));
  sheet.ribbon(front, front.map(p => new THREE.Vector3(p.x, 0, p.z - .01).normalize()), .034, WEBBING, p => ({how: FIRM, a: B.pelvis, b: B.pelvis, w: 0}));
  sheet.ribbon(tie, tieOut, .028, WEBBING, () => ({how: FIRM, a: B.pelvis, b: B.pelvis, w: 0}));
  const back = around(waist, Math.PI, body.trunk, .02, .016).p;
  const knot = new THREE.BoxGeometry(.05, .036, .026).translate(back.x, back.y, back.z - .004);
  sheet.solid(knot, WEBBING, () => ({how: FIRM, a: B.pelvis, b: B.pelvis, w: 0}));
  for (const side of [-1, 1]) {
    const tail = [0, 1, 2, 3].map(k => new THREE.Vector3(back.x + side * (.012 + k * .014), back.y - .01 - k * .065, back.z - .006 - k * .004));
    sheet.ribbon(tail, tail.map(() => new THREE.Vector3(0, 0, -1)), .026, WEBBING, () => ({how: FIRM, a: B.pelvis, b: B.pelvis, w: 0}));
  }
  sheet.knee = knee;
  return finishSheet(sheet);
}

function indexed(g) {
  if (g.index) return g;
  g.setIndex(Array.from({length: g.attributes.position.count}, (_, i) => i));
  return g;
}

// --- The armband ---------------------------------------------------------------------------------------------------

function armbandShape(body) {
  const sheet = riggedSheet(), r = body.rest;
  const axis = r.forearmL.clone().sub(r.upper_armL).normalize();
  const centre = r.upper_armL.clone().lerp(r.forearmL, .42);
  const across = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 0, 1)).normalize();
  const forward = new THREE.Vector3().crossVectors(across, axis).normalize();
  const segments = 14, rows = [];
  for (const along of [-.048, .048]) {
    const c = centre.clone().addScaledVector(axis, along);
    rows.push(Array.from({length: segments + 1}, (_, k) => {
      const angle = k / segments * Math.PI * 2;
      const d = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(forward, Math.sin(angle));
      const s = surfaceAlong(body.arm, c, d, .02);
      return c.clone().addScaledVector(d, (s ?? .055) + .007);
    }));
  }
  sheet.grid(rows, PAPER, () => ({how: FIRM, a: B.upper_armL, b: B.upper_armL, w: 0}));
  // The guard's mark, on the outer front of the band where it is seen from behind and beside him.
  // `across` already points away from his body on the rig's L arm.
  const outward = across.clone().addScaledVector(forward, .55).normalize();
  const reach = surfaceAlong(body.arm, centre, outward, .02);
  const at = centre.clone().addScaledVector(outward, (reach ?? .055) + .011);
  const mark = new THREE.BoxGeometry(.042, .05, .004);
  mark.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(outward, axis).normalize(), axis.clone().multiplyScalar(-1), outward));
  mark.translate(at.x, at.y, at.z);
  sheet.solid(mark, INK, () => ({how: FIRM, a: B.upper_armL, b: B.upper_armL, w: 0}));
  return finishSheet(sheet);
}

// --- The jacket and its goggles (WALL-DRESS-LOOK) ------------------------------------------------------------------

// The jacket is cut round a line through the trunk's middle, this far in front of the hips' bone.
const MIDDLE = .03;
const round = angle => new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));

/** The points of a cloud within `half` of a height. */
function slab(cloud, y, half) {
  if (!cloud) return null;
  const out = [];
  for (let i = 0; i < cloud.length; i += 3) if (Math.abs(cloud[i + 1] - y) < half) out.push(cloud[i], cloud[i + 1], cloud[i + 2]);
  return out.length ? out : null;
}

/**
 * The outer hull of the body at one height: its distance from `centre` along `count` rays, round from straight ahead
 * through his left. Like the apron's skirt, it runs straight across a hollow between two points of the body.
 */
function hullRound(cloud, centre, count, fallback) {
  const near = slab(cloud, centre.y, .02), rays = Array.from({length: count}, (_, k) => round(k / count * Math.PI * 2));
  const hits = rays.map(d => {
    const s = surfaceAlong(near, centre, d, .016);
    return s === null || s <= 0 ? null : centre.clone().addScaledVector(d, s);
  });
  const span = Math.floor(count / 3);
  return rays.map((d, k) => {
    let reach = hits[k] ? hits[k].distanceTo(centre) : 0;
    for (let i = 1; i <= span; i++) for (let j = 1; j <= span; j++) {
      const a = hits[(k - i + count) % count], b = hits[(k + j) % count];
      if (!a || !b) continue;
      const ex = b.x - a.x, ez = b.z - a.z, den = d.x * ez - d.z * ex;
      if (Math.abs(den) < 1e-6) continue;
      const along = ((a.x - centre.x) * ez - (a.z - centre.z) * ex) / den;
      const between = -(d.x * (a.z - centre.z) - d.z * (a.x - centre.x)) / den;
      if (between >= 0 && between <= 1 && along > reach) reach = along;
    }
    return reach || fallback(d);
  });
}
const radiusAt = (hull, angle) => {
  const u = ((angle / (Math.PI * 2)) % 1 + 1) % 1 * hull.length, i = Math.floor(u) % hull.length;
  return lerp(hull[i], hull[(i + 1) % hull.length], u - Math.floor(u));
};
// The stand-in body's trunk, an ellipse a little deeper in front than behind.
const ellipse = (wide, front, back) => d => 1 / Math.hypot(d.x / wide, d.z / (d.z > 0 ? front : back));

/** A cloth's colour, darker or paler `by`. The cloth's own picture gives it its unevenness. */
const shade = (colour, by) => new THREE.Color(colour).multiplyScalar(by).getHex();

/**
 * Where each point of a piece of cloth lies on the piece, in metres: across from its middle column, and down from its
 * top row, each measured along the cloth itself, so that the weave keeps its size over the shoulders and round the hips.
 */
function pieceMetres(rows) {
  const cols = rows[0].length, middle = Math.floor(cols / 2);
  const across = rows.map(row => {
    const out = new Array(cols).fill(0);
    for (let i = middle + 1; i < cols; i++) out[i] = out[i - 1] + row[i].distanceTo(row[i - 1]);
    for (let i = middle - 1; i >= 0; i--) out[i] = out[i + 1] - row[i].distanceTo(row[i + 1]);
    return out;
  });
  const down = [];
  rows.forEach((row, r) => down.push(row.map((p, i) => r ? down[r - 1][i] + p.distanceTo(rows[r - 1][i]) : 0)));
  return (r, i) => [across[r][i], down[r][i]];
}

/**
 * Lays a piece on the cloth's picture, inside the window clear of its long repair seams, at `offset` (0 to 1 each way)
 * of the room the window leaves. Each piece lies somewhere else on it, so the weave does not run on across a seam.
 */
function clothPlacer(rows, offset) {
  const metres = pieceMetres(rows), all = rows.flatMap((row, r) => row.map((_, i) => metres(r, i)));
  const us = all.map(m => m[0]), vs = all.map(m => m[1]);
  const minU = Math.min(...us), minV = Math.min(...vs), wide = Math.max(...us) - minU, tall = Math.max(...vs) - minV;
  const W = CLOTH_WINDOW, scale = Math.min(TEXELS_PER_METRE, (W.x1 - W.x0) / (wide || 1), (W.y1 - W.y0) / (tall || 1));
  const x0 = W.x0 + (W.x1 - W.x0 - wide * scale) * offset[0], y0 = W.y0 + (W.y1 - W.y0 - tall * scale) * offset[1];
  return (r, i) => {
    const [u, v] = metres(r, i);
    return [(x0 + (u - minU) * scale) / CANVAS_TEXELS, 1 - (y0 + (v - minV) * scale) / CANVAS_TEXELS];
  };
}

/** A strip of cloth along a path (a welt, a hem's turned edge), on the picture at `x` texels across. */
function stripCloth(path, x, width = 12) {
  const along = [0];
  for (let k = 1; k < path.length; k++) along.push(along[k - 1] + path[k].distanceTo(path[k - 1]));
  return (r, i) => [(x + i * width) / CANVAS_TEXELS, 1 - (CLOTH_WINDOW.y0 + along[r] * TEXELS_PER_METRE) / CANVAS_TEXELS];
}

function jacketShape(body) {
  const r = body.rest, skin = body.skin(), sheet = riggedSheet();
  const span = Math.min(1.3, Math.max(.85, Math.abs(r.upper_armL.x) / .209));
  // A rider's jacket ends at his belt, clear of his hands where his arms hang.
  const waist = r.pelvis.y + .06, hem = r.pelvis.y - .03, shoulder = Math.min(r.upper_armL.y, r.upper_armR.y) - .02;
  const collar = r.neck.y + .065, pad = .02;
  const trunk = ellipse(.2 * span, .15, .11);
  // The body of the jacket: rows round the trunk from the shoulders to the belt, open at the front. `gap` is half the
  // opening between the fronts: a hand's width at the chest, a little wider where it hangs at the hem. The rows lie a
  // little over a centimetre apart, fine enough for the cloth's folds.
  const rows = 40, cols = 45, gap = s => lerp(.055, .085, s) * span, panel = [], angles = [];
  for (let k = 0; k < rows; k++) {
    const s = k / (rows - 1), y = lerp(shoulder, hem, s), centre = new THREE.Vector3(0, y, MIDDLE);
    const hull = hullRound(skin.trunk, centre, 48, trunk);
    const edge = side => {
      let angle = .04;
      while (angle < 1.2 && (radiusAt(hull, side * angle) + pad) * Math.sin(angle) < gap(s)) angle += .01;
      return angle;
    };
    const from = edge(1), to = Math.PI * 2 - edge(-1);
    angles.push([]);
    panel.push(Array.from({length: cols}, (_, i) => {
      const angle = lerp(from, to, i / (cols - 1)), d = round(angle);
      angles[k].push(angle);
      // The back hangs a little looser than the front.
      return centre.clone().addScaledVector(d, radiusAt(hull, angle) + pad + .008 * Math.max(0, -d.z));
    }));
  }
  // Cloth hangs from what is above it rather than tucking in under it, and heavy cloth stands out above whatever
  // it is pushed out over (the pouch on the back of his belt), as a tent does.
  const reach = p => Math.hypot(p.x, p.z - MIDDLE);
  const atLeast = (p, from, slope) => {
    const least = reach(from) - slope * Math.abs(from.y - p.y), now = reach(p);
    if (now < least) { p.x *= least / now; p.z = MIDDLE + (p.z - MIDDLE) * least / now; }
  };
  for (let k = 1; k < rows; k++) panel[k].forEach((p, i) => atLeast(p, panel[k - 1][i], .3));
  for (let k = rows - 2; k >= 0; k--) panel[k].forEach((p, i) => atLeast(p, panel[k + 1][i], .45));

  // The cloth's folds, each a rise or fall of a few millimetres. `fold` runs from -1 (the bottom of a fold, in its own
  // shadow) to 1 (its crest, where it is rubbed paler).
  const folds = (angle, y) => {
    let lift = 0, fold = 0;
    // Across his back above the belt the cloth gathers in three soft folds, fading out toward his sides.
    const back = 1 - smooth(.7, 1.25, Math.abs(angle - Math.PI));
    const band = smooth(waist - .05, waist - .01, y) * (1 - smooth(waist + .085, waist + .15, y));
    if (back * band > 0) {
      // No two folds alike: each rises and falls along its length.
      const f = Math.sin((y - waist) / .042 * Math.PI * 2 + .7 * Math.cos(angle * 3)) * back * band *
        (.7 + .3 * Math.sin(angle * 4 + y * 55));
      lift += .008 * f; fold += f;
    }
    // Down each front below the pocket the cloth hangs in long soft folds, deeper toward the hem; the two fronts do
    // not mirror each other.
    const fromFront = Math.min(angle, Math.PI * 2 - angle), front = 1 - smooth(.55, .95, fromFront);
    const drape = smooth(shoulder - .22, shoulder - .42, y);
    if (front * drape > 0) {
      const f = Math.sin(fromFront * .16 / .06 * Math.PI * 2 + (angle > Math.PI ? 1.4 : .2)) * front * drape;
      lift += .0035 * f; fold += .8 * f;
    }
    // Under each arm the cloth falls in folds that fan out from the armpit, down and across to his chest and back.
    for (const pit of [Math.PI / 2, Math.PI * 1.5]) {
      const across = (angle - pit) * .16, below = shoulder - .035 - y, far = Math.hypot(across, below);
      const near = smooth(.012, .045, far) * (1 - smooth(.09, .2, far)) * smooth(-.02, .02, below);
      if (near > 0) {
        const f = Math.sin(Math.atan2(across, below) * 5.5 + .4) * near;
        lift += .0045 * f; fold += f;
      }
    }
    return {lift, fold: Math.max(-1, Math.min(1, fold))};
  };
  const panelFold = panel.map((row, k) => row.map((p, i) => {
    const {lift, fold} = folds(angles[k][i], p.y), d = round(angles[k][i]);
    p.x += d.x * lift; p.z += d.z * lift;
    return fold;
  }));

  // The yoke: from the shoulders' row up over the shoulders to the neckline. The neckline rises round the back of his
  // neck and comes down in front to where the fronts begin; each point clears the body and the tops of his arms.
  const shoulderTops = [skin.trunk, skin.upper_armL, skin.upper_armR].filter(Boolean)
    .map(cloud => slab(cloud, shoulder + .1, .14)).filter(Boolean).flat();
  const necks = [shoulder + .05, (shoulder + .05 + collar) / 2, collar].map(y =>
    ({y, hull: hullRound(skin.trunk, new THREE.Vector3(0, y, MIDDLE), 48, ellipse(.075, .09, .07))}));
  const neckAt = (angle, y) => {
    const t = Math.min(1, Math.max(0, (y - necks[0].y) / (collar - necks[0].y))) * 2, k = Math.min(1, Math.floor(t));
    return lerp(radiusAt(necks[k].hull, angle), radiusAt(necks[k + 1].hull, angle), t - k);
  };
  const top = panel[0], neckOpen = .78, yokeRows = 4, yoke = [];
  const neckline = top.map((p, i) => {
    const angle = lerp(neckOpen, Math.PI * 2 - neckOpen, i / (cols - 1));
    const y = lerp(collar, shoulder + .06, smooth(.3, .9, Math.cos(angle)));
    return new THREE.Vector3(0, y, MIDDLE).addScaledVector(round(angle), neckAt(angle, y) + .012);
  });
  const inner = new THREE.Vector3(0, shoulder - .06, MIDDLE);
  for (let k = 1; k <= yokeRows; k++) yoke.push(top.map((p, i) => {
    const q = p.clone().lerp(neckline[i], k / yokeRows);
    if (k === yokeRows) return q;
    const d = q.clone().sub(inner), length = d.length();
    d.divideScalar(length);
    const s = surfaceAlong(shoulderTops, inner, d, .016);
    return s !== null && s + pad > length ? inner.clone().addScaledVector(d, s + pad) : q;
  }));
  // Every row of the jacket, from the neckline down to the hem.
  const coat = [...yoke.slice().reverse(), ...panel], coatFold = [...yoke.map(row => row.map(() => 0)), ...panelFold];
  const last = coat.length - 1;
  // Which way the cloth faces at each point: out from him. Down the rows and round the columns gives it.
  const normalAt = (k, i) => {
    const down = coat[Math.min(last, k + 1)][i].clone().sub(coat[Math.max(0, k - 1)][i]);
    const aside = coat[k][Math.min(cols - 1, i + 1)].clone().sub(coat[k][Math.max(0, i - 1)]);
    return down.cross(aside).normalize();
  };

  // The jacket is sewn from four pieces: a front each side, from the hem up over the shoulder to the collar; a yoke
  // across his back; and the back below it. The side seams lie a little behind his sides and run on over his
  // shoulders; the yoke's seam crosses his back a hand below his collar.
  const yokeSeam = panel.reduce((k, row, j) => Math.abs(row[0].y - (shoulder - .1)) < Math.abs(panel[k][0].y - (shoulder - .1)) ? j : k, 0);
  const across = yokeRows + yokeSeam, left = Math.round((cols - 1) / 4), right = Math.round(3 * (cols - 1) / 4);
  const pieces = [
    {rows: [0, last], cols: [0, left], offset: [.2, .3]},
    {rows: [0, last], cols: [right, cols - 1], offset: [.75, .6]},
    {rows: [0, across], cols: [left, right], offset: [.5, .1]},
    {rows: [across, last], cols: [left, right], offset: [.35, .85]},
  ];
  // Paler over the tops of his shoulders where the sun falls and on the crests of the folds, darker in their hollows,
  // in the shadow of each seam and down toward the hem.
  const tone = (k, i, piece) => {
    const y = coat[k][i].y, n = normalAt(k, i);
    const seam = (i === piece.cols[0] && i !== 0) || (i === piece.cols[1] && i !== cols - 1) ||
      (k === piece.rows[0] && k !== 0) || (k === piece.rows[1] && k !== last);
    const by = (1 + .22 * smooth(.25, .8, n.y)) * (1 + .28 * coatFold[k][i]) * (seam ? .8 : 1) * (1 - .14 * smooth(waist, hem, y));
    return shade(DUCK, by);
  };
  // Low on the jacket his forearms and hands hang against it; there it gives way behind them, as far in as his body.
  const dodge = p => p.y < waist + .2 ? {least: Math.max(.06, reach(p) - pad + .004)} : {};
  const ride = p => p.y >= waist ? {how: FIRM, a: B.chest, b: B.pelvis, w: 1 - smooth(waist, waist + .18, p.y), ...dodge(p)}
    : {how: HEM, t: smooth(0, 1, (waist - p.y) / (waist - hem)), ...dodge(p)};
  for (const piece of pieces) {
    const part = coat.slice(piece.rows[0], piece.rows[1] + 1).map(row => row.slice(piece.cols[0], piece.cols[1] + 1));
    sheet.grid(part, (k, i) => tone(k + piece.rows[0], i + piece.cols[0], piece), ride, clothPlacer(part, piece.offset));
  }
  // Each seam stands a little proud of the cloth, as two edges sewn together and pressed to one side do.
  const welt = (path, normals, x) => sheet.ribbon(path.map((p, k) => p.clone().addScaledVector(normals[k], .0022)), normals,
    .009, (k, i) => shade(DUCK, i ? 1.06 : .9), ride, stripCloth(path, x, 6));
  for (const [i, x] of [[left, 150], [right, 210]]) welt(coat.map(row => row[i]), coat.map((row, k) => normalAt(k, i)), x);
  const seamRow = coat[across].slice(left, right + 1);
  welt(seamRow, seamRow.map((p, i) => normalAt(across, i + left)), 270);

  // The fronts and the hem are turned and sewn, so the cloth shows its thickness at the edge: a rolled lip, worn paler,
  // with a stitched band beside it.
  const lip = (path, normals, into, x) => {
    const profile = [[.022, -.0016], [.004, -.0036], [-.003, .0006], [.003, .0048], [.022, .0038], [.028, .0012]];
    const shades = [.55, .7, 1.18, 1.1, 1, .8];
    const rowsOf = path.map((p, k) => profile.map(([t, n]) => p.clone().addScaledVector(into[k], t).addScaledVector(normals[k], n)));
    sheet.grid(rowsOf, (k, i) => shade(DUCK, shades[i]), ride, stripCloth(path, x, 5));
  };
  for (const [i, next] of [[0, 1], [cols - 1, cols - 2]]) {
    const path = coat.map(row => row[i]);
    lip(path, path.map((p, k) => normalAt(k, i)), path.map((p, k) => coat[k][next].clone().sub(p).normalize()), i ? 330 : 390);
  }
  const hemPath = coat[last];
  lip(hemPath, hemPath.map((p, i) => normalAt(last, i)), hemPath.map((p, i) => coat[last - 1][i].clone().sub(p).normalize()), 450);

  // The collar, turned down round the back of his neck: up from the neckline to a fold, then down onto the yoke.
  const out = p => new THREE.Vector3(p.x, 0, p.z - MIDDLE).normalize();
  // It is lowest at its two ends, where the fronts begin.
  const stand = i => lerp(.3, 1, smooth(0, .22, Math.min(i, cols - 1 - i) / (cols - 1)));
  const fold = neckline.map((p, i) => p.clone().add(new THREE.Vector3(0, .036 * stand(i), 0)).addScaledVector(out(p), .01));
  const lies = neckline.map((p, i) => p.clone().lerp(yoke[yokeRows - 2][i], .65 * stand(i)).addScaledVector(out(p), .012));
  const collarRows = [neckline, fold, lies];
  sheet.grid(collarRows, (row, i) => shade(DUCK, row === 2 ? .85 : row === 1 ? 1.16 : 1), () => ({how: FIRM, a: B.chest, b: B.chest, w: 0}),
    clothPlacer(collarRows, [.6, .5]));

  // A point on the jacket's front, by its height and how far it lies to one side.
  const onFront = (x, y, lift) => {
    const t = Math.min(rows - 1, Math.max(0, (shoulder - y) / (shoulder - hem) * (rows - 1))), k = Math.min(rows - 2, Math.floor(t));
    const zAt = row => {
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i], b = row[i + 1];
        if (a.z > MIDDLE && b.z > MIDDLE && (a.x - x) * (b.x - x) <= 0) return lerp(a.z, b.z, (x - a.x) / (b.x - a.x || 1));
      }
      return Math.max(...row.map(p => p.z));
    };
    return new THREE.Vector3(x, y, lerp(zAt(panel[k]), zAt(panel[k + 1]), t - k) + lift);
  };
  const patch = (x0, x1, y0, y1, colour, lift, at = 300) => {
    const grid = [0, 1, 2].map(row => [0, 1, 2].map(i => onFront(lerp(x0, x1, i / 2), lerp(y0, y1, row / 2), lift)));
    sheet.grid(grid, () => colour, ride, (row, i) => [(at + i / 2 * Math.abs(x1 - x0) * TEXELS_PER_METRE) / CANVAS_TEXELS,
      1 - (CLOTH_WINDOW.y0 + 40 + row / 2 * Math.abs(y1 - y0) * TEXELS_PER_METRE) / CANVAS_TEXELS]);
  };
  // A flapped pocket on each side of his chest, the flap's shadow under it, and buttons down his right front with
  // their holes down his left.
  for (const side of [-1, 1]) {
    const high = shoulder - .1, low = high - .12, inside = gap((shoulder - low) / (shoulder - hem)) + .03, outside = inside + .1 * span;
    patch(side * inside, side * outside, high, low, shade(DUCK, .9), .005, side < 0 ? 180 : 360);
    patch(side * (inside - .004), side * (outside + .004), high - .03, high - .04, shade(DUCK, .5), .0062);
    patch(side * (inside - .006), side * (outside + .006), high + .012, high - .032, shade(DUCK, 1.1), .009, side < 0 ? 240 : 420);
  }
  for (let y = shoulder - .05; y > hem + .04; y -= .1) {
    const s = (shoulder - y) / (shoulder - hem), at = onFront(-(gap(s) + .022), y, .006), hole = onFront(gap(s) + .022, y, .004);
    sheet.solid(new THREE.CylinderGeometry(.009, .009, .006, 8).rotateX(Math.PI / 2).translate(at.x, at.y, at.z), 0x2b2823, () => ride(at));
    sheet.solid(new THREE.BoxGeometry(.024, .005, .002).translate(hole.x, hole.y, hole.z), 0x1d1b17, () => ride(hole));
  }

  for (const side of ['L', 'R']) sleeve(sheet, body, skin, side);
  // His forearm and hand at rest, each side, for the jacket to give way behind them.
  sheet.thighs = ['L', 'R'].map(side => ({bone: B['thigh' + side], hip: r['thigh' + side], knee: r['shin' + side]}));
  sheet.hands = ['L', 'R'].map(side => {
    const elbow = r['forearm' + side], wrist = r['hand' + side];
    return {forearm: B['forearm' + side], hand: B['hand' + side], elbow, wrist,
      tip: wrist.clone().add(wrist.clone().sub(elbow).setLength(.1))};
  });
  sheet.knee = -Infinity;
  return finishSheet(sheet);
}

/**
 * A sleeve: a tube cut round the arm's own drawn points, from over the shoulder to the wrist, with a turned cuff. Its
 * seam runs under the arm. The cloth folds across the inside of the elbow and gathers above the cuff.
 */
function sleeve(sheet, body, skin, side) {
  const r = body.rest, top = r['upper_arm' + side], elbow = r['forearm' + side], wrist = r['hand' + side];
  const upper = elbow.clone().sub(top), lower = wrist.clone().sub(elbow);
  const upperLength = upper.length(), lowerLength = lower.length();
  upper.normalize(); lower.normalize();
  const clouds = [skin['upper_arm' + side], skin['forearm' + side]].filter(Boolean);
  const arm = clouds.length ? clouds.flatMap(cloud => Array.from(cloud)) : null;
  const start = -.035, end = upperLength + lowerLength - .028, stations = 30, around = 18, radii = [], rings = [];
  // The first point of each ring lies under the arm, against his side: on the rig's L arm that is toward -x.
  const turn = side === 'L' ? 0 : Math.PI, angleOf = i => i / around * Math.PI * 2 + turn;
  for (let k = 0; k < stations; k++) {
    const u = lerp(start, end, k / (stations - 1)), bend = smooth(upperLength - .05, upperLength + .05, u);
    const centre = u <= upperLength ? top.clone().addScaledVector(upper, u) : elbow.clone().addScaledVector(lower, u - upperLength);
    const axis = upper.clone().lerp(lower, bend).normalize();
    const across = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 0, 1)).normalize();
    const ahead = new THREE.Vector3().crossVectors(across, axis).normalize();
    const ring = Array.from({length: around}, (_, i) => across.clone().multiplyScalar(Math.cos(angleOf(i))).addScaledVector(ahead, Math.sin(angleOf(i))));
    radii.push(ring.map(d => surfaceAlong(arm, centre, d, .013)));
    rings.push({u, centre, ring, bend});
  }
  // Where nothing of the arm was found, and to smooth the folds, each radius takes its neighbours' along the arm.
  const fallback = u => lerp(.05, .04, u / end);
  const smoothRadius = (k, i) => {
    const near = [k - 2, k - 1, k, k + 1, k + 2].filter(j => j >= 0 && j < stations).map(j => radii[j][i]).filter(x => x !== null && x > 0);
    return near.length ? near.reduce((a, b) => a + b) / near.length : fallback(rings[k].u);
  };
  const rule = u => u < .07 ? {how: FIRM, a: B['upper_arm' + side], b: B.chest, w: .4 * (1 - smooth(start, .07, u))}
    : {how: FIRM, a: B['upper_arm' + side], b: B['forearm' + side], w: smooth(upperLength - .05, upperLength + .05, u)};
  // Folds: across the inside of the elbow, where the sleeve is gathered when the arm bends, and in rings above the cuff.
  const folds = (u, i) => {
    const a = angleOf(i), front = smooth(-.1, .7, Math.sin(a)), fromElbow = u - upperLength, fromCuff = end - u;
    const atElbow = Math.sin(fromElbow / .03 * Math.PI * 2 + .9 * Math.cos(a)) * front * (1 - smooth(.04, .095, Math.abs(fromElbow)));
    const atCuff = Math.sin(fromCuff / .045 * Math.PI * 2 + .5 * Math.sin(a * 2)) * smooth(.035, .06, fromCuff) * (1 - smooth(.1, .16, fromCuff));
    return {lift: .0065 * atElbow + .0035 * atCuff, fold: Math.max(-1, Math.min(1, atElbow + .8 * atCuff))};
  };
  const foldOf = [];
  const tube = rings.map(({u, centre, ring}, k) => {
    // Heavy cloth stands off the arm, more at the cuff, where it is turned back.
    const cuff = k >= stations - 3 ? .007 : 0;
    foldOf.push([]);
    const points = ring.map((d, i) => {
      const {lift, fold} = folds(u, i);
      foldOf[k].push(fold);
      return centre.clone().addScaledVector(d, Math.max(smoothRadius(k, i) + .013 + cuff + lift, fallback(u) * .8));
    });
    foldOf[k].push(foldOf[k][0]);
    return [...points, points[0].clone()];
  });
  // Paler where it is rubbed (the back of the elbow, the top of the shoulder, the crests of the folds), darker at the
  // shoulder's seam, in the folds' hollows and on the turned cuff.
  const worn = (row, i) => {
    const {u, ring} = rings[row], a = angleOf(i % around), d = ring[i % around];
    const elbowBack = Math.abs(u - upperLength) < .06 && Math.sin(a) < -.3;
    const by = row === 0 ? .82 : row >= stations - 3 ? .84 : (elbowBack ? 1.16 : 1) * (1 + .18 * smooth(.2, .8, d.y) * (1 - smooth(.05, .2, u)));
    return shade(DUCK, by * (1 + .28 * foldOf[row][i]));
  };
  sheet.grid(tube, worn, (p, row) => rule(rings[row].u), clothPlacer(tube, [side === 'L' ? .2 : .8, .4]));
  // The cuff's turned edge, inside the opening.
  const end1 = rings.at(-1), edge = tube.at(-1).map(p => p.clone().lerp(end1.centre, .22));
  sheet.grid([tube.at(-1), edge], () => shade(DUCK, .55), () => rule(end1.u), stripCloth([tube.at(-1)[0], edge[0]], 480, 8));
}

/** Riding goggles on their strap round his neck, the lenses lying at his throat between the open fronts. */
function gogglesShape(body) {
  const r = body.rest, skin = body.skin(), sheet = riggedSheet();
  const shoulder = Math.min(r.upper_armL.y, r.upper_armR.y) - .02, y = shoulder + .005;
  const chest = slab(skin.trunk, y, .03);
  const front = x => {
    const s = surfaceAlong(chest, new THREE.Vector3(x, y, -.4), new THREE.Vector3(0, 0, 1), .014);
    return s === null ? frontAt(body, x, y) : s - .4;
  };
  const firm = () => ({how: FIRM, a: B.chest, b: B.chest, w: 0});
  const z = Math.max(front(-.045), front(0), front(.045)) + .012;
  const cups = [];
  for (const side of [-1, 1]) {
    const x = side * .043, tilt = new THREE.Matrix4().makeRotationX(-.35);
    // Each cup lies with its lens tipped up a little, as goggles lie on a chest.
    const place = g => g.applyMatrix4(tilt).translate(x, y, z);
    sheet.solid(place(new THREE.CylinderGeometry(.03, .026, .022, 14).rotateX(Math.PI / 2).translate(0, 0, .011)), RUBBER, firm);
    sheet.solid(place(new THREE.CylinderGeometry(.023, .023, .003, 14).rotateX(Math.PI / 2).translate(0, 0, .0225)), LENS, firm);
    sheet.solid(place(new THREE.TorusGeometry(.0245, .0035, 5, 14).translate(0, 0, .022)), 0x4a4a44, firm);
    cups.push(new THREE.Vector3(x + side * .03, y, z + .008));
  }
  sheet.solid(new THREE.BoxGeometry(.03, .009, .01).translate(0, y + .004, z + .012), RUBBER, firm);
  // The strap: from each cup's outer side up beside his neck and round behind it.
  const neckY = r.neck.y + .03, hull = hullRound(skin.trunk, new THREE.Vector3(0, neckY, MIDDLE), 36, ellipse(.075, .09, .07));
  const onNeck = angle => new THREE.Vector3(0, neckY, MIDDLE).addScaledVector(round(angle), radiusAt(hull, angle) + .008);
  const behind = [.9, 1.6, 2.4, Math.PI, Math.PI * 2 - 2.4, Math.PI * 2 - 1.6, Math.PI * 2 - .9].map(onNeck);
  const between = (cup, neck) => cup.clone().lerp(neck, .5).setZ(Math.max(cup.z, neck.z) + .004);
  // cups[1] lies on his left (+x), where the strap's first point beside his neck is.
  const path = [cups[1], between(cups[1], behind[0]), ...behind, between(cups[0], behind.at(-1)), cups[0]];
  const outward = path.map(p => new THREE.Vector3(p.x, 0, p.z - MIDDLE).normalize());
  sheet.ribbon(path, outward, .02, 0x2e2b26, firm);
  return finishSheet(sheet);
}

// --- The trader's tag (WALL-DRESS-LOOK) ----------------------------------------------------------------------------

// Chain's stamped numbers, as strokes in a cell one unit high and half a unit wide.
const DIGITS = {1: [[.25, 0, .25, 1], [.1, .8, .25, 1]], 7: [[0, 1, .5, 1], [.5, 1, .15, 0]]};

/** A tin tag of the kind on Chain's tally board, on a string round his neck, lying on his breastbone. */
function tagShape(body) {
  const r = body.rest, skin = body.skin(), sheet = riggedSheet();
  const firm = () => ({how: FIRM, a: B.chest, b: B.chest, w: 0});
  const span = Math.min(1.3, Math.max(.85, Math.abs(r.upper_armL.x) / .209));
  const y = r.neck.y - .2, x = .012, high = .094, wide = .066;
  const chest = slab(skin.trunk, y, .08);
  const front = (px, py) => {
    const s = surfaceAlong(chest, new THREE.Vector3(px, py, -.4), new THREE.Vector3(0, 0, 1), .014);
    return new THREE.Vector3(px, py, (s === null ? frontAt(body, px, py) + .4 : s) - .4);
  };
  // The tag lies on the chest's slope, held off it by the cloth he wears.
  const upper = front(x, y + high / 2), lower = front(x, y - high / 2);
  const up = upper.clone().sub(lower).normalize(), across = new THREE.Vector3(1, 0, 0);
  const normal = new THREE.Vector3().crossVectors(across, up).normalize();
  const centre = upper.clone().lerp(lower, .5).addScaledVector(normal, .006);
  const basis = new THREE.Matrix4().makeBasis(across, up, normal);
  const onTag = (g, u, v, lift) => g.applyMatrix4(basis).translate(...centre.clone().addScaledVector(across, u).addScaledVector(up, v).addScaledVector(normal, lift).toArray());
  sheet.solid(onTag(new THREE.BoxGeometry(wide + .005, high + .005, .0016), 0, 0, -.0006), 0x5d5a52, firm);
  sheet.solid(onTag(new THREE.BoxGeometry(wide, high, .0022), 0, 0, 0), TIN, firm);
  // The punched hole with a ring of rust round it, and Chain's number stamped below.
  sheet.solid(onTag(new THREE.TorusGeometry(.0065, .0022, 5, 10), 0, high / 2 - .012, .0013), RUST, firm);
  sheet.solid(onTag(new THREE.CircleGeometry(.0045, 10), 0, high / 2 - .012, .00125), 0x15130f, firm);
  [1, 7].forEach((digit, k) => {
    for (const [x0, y0, x1, y1] of DIGITS[digit]) {
      const size = .036, left = -.017 + k * .022, base = -.03;
      const from = new THREE.Vector2(left + x0 * size, base + y0 * size), to = new THREE.Vector2(left + x1 * size, base + y1 * size);
      const length = from.distanceTo(to), mid = from.clone().add(to).multiplyScalar(.5);
      const g = new THREE.BoxGeometry(length + .004, .0045, .0008).rotateZ(Math.atan2(to.y - from.y, to.x - from.x));
      sheet.solid(onTag(g, mid.x, mid.y, .0013), INK, firm);
    }
  });
  sheet.solid(onTag(new THREE.BoxGeometry(.04, .003, .0008), 0, high / 2 - .026, .0013), INK, firm);
  // The string: through the hole, up both sides of his chest to beside his neck, and round behind it, loose on a
  // bare neck and under a scarf where he wears one.
  const hole = centre.clone().addScaledVector(up, high / 2 - .012).addScaledVector(normal, .002);
  const neckY = r.neck.y + .03, rising = slab(skin.trunk, (hole.y + neckY) / 2, (neckY - hole.y) / 2 + .02);
  const onChest = (px, py) => {
    const s = surfaceAlong(rising, new THREE.Vector3(px, py, -.4), new THREE.Vector3(0, 0, 1), .014);
    return new THREE.Vector3(px, py, (s === null ? frontAt(body, px, py) + .4 : s) - .4 + .006);
  };
  const rise = side => [[.035, .3], [.058, .62]].map(([dx, f]) => onChest(x + side * dx, lerp(hole.y, neckY - .04, f)));
  const behind = [.5, 1.3, 2.2, Math.PI, Math.PI * 2 - 2.2, Math.PI * 2 - 1.3, Math.PI * 2 - .5]
    .map(angle => new THREE.Vector3(0, neckY, MIDDLE).addScaledVector(round(angle), .085 * span));
  const points = [hole, ...rise(1), ...behind, ...rise(-1).reverse()];
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  sheet.solid(new THREE.TubeGeometry(curve, 64, .0014, 4, true), STRING, firm);
  return finishSheet(sheet);
}

function finishSheet(sheet) {
  const geometry = new THREE.BufferGeometry();
  const rest = new Float32Array(sheet.rest);
  geometry.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(sheet.colour, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(sheet.uv, 2));
  geometry.setIndex(sheet.index);
  geometry.computeVertexNormals();
  const n = rest.length / 3, how = new Uint8Array(n), a = new Uint8Array(n), b = new Uint8Array(n), w = new Float32Array(n),
    t = new Float32Array(n), x = new Float32Array(n), ref = rest.slice(), least = new Float32Array(n);
  sheet.rule.forEach((rule, i) => {
    how[i] = rule.how; a[i] = rule.a ?? 0; b[i] = rule.b ?? 0; w[i] = rule.w ?? 0; t[i] = rule.t ?? 0; x[i] = rule.x ?? 0;
    least[i] = rule.least ?? 0;
    // A firm piece on the skirt (the spanner) moves as the skirt does at one point, so that it keeps its shape.
    if (rule.ref) rule.ref.toArray(ref, i * 3);
  });
  return {geometry, rest, ref, how, a, b, w, t, x, least, hands: sheet.hands ?? null, thighs: sheet.thighs ?? [],
    knee: sheet.knee ?? -Infinity};
}

// --- Following the drawn figure ------------------------------------------------------------------------------------

const v = new THREE.Vector3(), hang = new THREE.Vector3(), leg = new THREE.Vector3(), best = new THREE.Vector3();
function pushOf(shape, matrices, i, out) {
  const t = shape.t[i], x = shape.x[i];
  // Below the knee the cloth hangs straight down from the knee's front, so it moves as the skirt does at the knee.
  v.fromArray(shape.ref, i * 3);
  v.y = Math.max(v.y, shape.knee);
  hang.copy(v).applyMatrix4(matrices[B.pelvis]);
  let most = 0;
  best.set(0, 0, 0);
  // The forward knee tents the whole sheet, most on its own side; a trailing leg leaves the skirt hanging from the hips.
  for (const [bone, side] of [[B.thighL, -1], [B.thighR, 1]]) {
    leg.copy(v).applyMatrix4(matrices[bone]).sub(hang);
    const reach = lerp(.7, 1, smooth(-.2, .05, side * x)) * smooth(-.01, .03, leg.z);
    if (reach * leg.z > most) { most = reach * leg.z; best.copy(leg).multiplyScalar(reach); }
  }
  return out.copy(best).multiplyScalar(smooth(0, .35, t));
}
const delta = new THREE.Vector3(), mixed = new THREE.Vector3(), towards = new THREE.Vector3(), from = new THREE.Vector3();
/** How far a point lies from the segment between `a` and `b`. */
function toSegment(point, a, b) {
  towards.subVectors(b, a);
  const u = Math.min(1, Math.max(0, from.subVectors(point, a).dot(towards) / (towards.lengthSq() || 1)));
  return from.addScaledVector(towards, -u).length();
}
// His forearms and hands as they hang this frame: each a segment and how far round it the cloth keeps away.
const limbs = Array.from({length: 4}, () => ({a: new THREE.Vector3(), b: new THREE.Vector3(), radius: 0}));
const inward = new THREE.Vector3(), along = new THREE.Vector3(), off = new THREE.Vector3(), slide = new THREE.Vector3(), here = new THREE.Vector3();
function placeLimbs(shape, matrices) {
  shape.hands.forEach((arm, k) => {
    const forearm = limbs[k * 2], hand = limbs[k * 2 + 1];
    forearm.a.copy(arm.elbow).applyMatrix4(matrices[arm.forearm]);
    forearm.b.copy(arm.wrist).applyMatrix4(matrices[arm.hand]);
    hand.a.copy(forearm.b);
    hand.b.copy(arm.tip).applyMatrix4(matrices[arm.hand]);
    forearm.radius = .05; hand.radius = .058;
  });
}
/** Moves the cloth at `point` in toward his middle until it lies behind each limb, but never deeper than `least`. */
function dodgeLimbs(point, restY, least, pelvis) {
  here.set(0, restY, MIDDLE).applyMatrix4(pelvis);
  inward.set(here.x - point.x, 0, here.z - point.z);
  const room = inward.length() - least;
  if (room <= 0) return;
  inward.normalize();
  let move = 0;
  for (const {a, b, radius} of limbs) {
    along.subVectors(b, a);
    const length = along.length();
    if (length < 1e-5) continue;
    along.divideScalar(length);
    const u = Math.min(length, Math.max(0, off.subVectors(point, a).dot(along)));
    off.subVectors(point, a).addScaledVector(along, -u);
    if (off.lengthSq() >= radius * radius) continue;
    // Across the limb, the cloth's distance from its middle line grows as it moves in; it is clear at `radius`.
    slide.copy(inward).addScaledVector(along, -inward.dot(along));
    const A = slide.lengthSq(), B = 2 * off.dot(slide), C = off.lengthSq() - radius * radius;
    if (A < 1e-4) continue;
    move = Math.max(move, (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A));
  }
  if (move > 0) point.addScaledVector(inward, Math.min(move, room));
}
// Each thigh's hip and knee as they stand this frame.
const thighsNow = [0, 1].map(() => ({hip: new THREE.Vector3(), knee: new THREE.Vector3()}));
function poseShape(shape, matrices) {
  const p = shape.geometry.attributes.position, n = shape.how.length;
  if (shape.hands) placeLimbs(shape, matrices);
  shape.thighs.forEach((thigh, k) => {
    thighsNow[k].hip.copy(thigh.hip).applyMatrix4(matrices[thigh.bone]);
    thighsNow[k].knee.copy(thigh.knee).applyMatrix4(matrices[thigh.bone]);
  });
  for (let i = 0; i < n; i++) {
    if (shape.how[i] === FIRM) {
      v.fromArray(shape.rest, i * 3);
      mixed.copy(v).applyMatrix4(matrices[shape.a[i]]).multiplyScalar(1 - shape.w[i]);
      if (shape.w[i] > 0) mixed.add(hang.copy(v).applyMatrix4(matrices[shape.b[i]]).multiplyScalar(shape.w[i]));
      p.setXYZ(i, mixed.x, mixed.y, mixed.z);
    } else if (shape.how[i] === HEM) {
      // The jacket below the belt rides the hips, and keeps at least as far from each thigh's bone as it lies at rest:
      // a thigh that swings into its cloth, front or back, pushes it out.
      v.fromArray(shape.rest, i * 3);
      hang.copy(v).applyMatrix4(matrices[B.pelvis]);
      const ox = v.x, oz = v.z - MIDDLE, length = Math.hypot(ox, oz) || 1;
      let most = 0;
      shape.thighs.forEach((thigh, k) => {
        const atRest = toSegment(v, thigh.hip, thigh.knee);
        most = Math.max(most, atRest - toSegment(hang, thighsNow[k].hip, thighsNow[k].knee));
      });
      const push = most * shape.t[i] / length;
      p.setXYZ(i, hang.x + ox * push, hang.y, hang.z + oz * push);
    } else {
      pushOf(shape, matrices, i, delta);
      v.fromArray(shape.rest, i * 3).applyMatrix4(matrices[B.pelvis]);
      p.setXYZ(i, v.x + delta.x, v.y + delta.y, v.z + delta.z);
    }
    if (shape.hands && shape.least[i] > 0) {
      mixed.fromBufferAttribute(p, i);
      dodgeLimbs(mixed, shape.rest[i * 3 + 1], shape.least[i], matrices[B.pelvis]);
      p.setXYZ(i, mixed.x, mixed.y, mixed.z);
    }
  }
  p.needsUpdate = true;
  clothNormals(shape.geometry);
  shape.geometry.computeBoundingSphere();
}

/**
 * The normals three.js's computeVertexNormals finds (each corner sums its triangles' unscaled normals), worked on the
 * arrays themselves: they are found again every frame, for some five thousand points of the jacket.
 */
function clothNormals(geometry) {
  const p = geometry.attributes.position.array, index = geometry.index.array;
  let attribute = geometry.attributes.normal;
  if (!attribute || attribute.array.length !== p.length) {
    attribute = new THREE.BufferAttribute(new Float32Array(p.length), 3);
    geometry.setAttribute('normal', attribute);
  }
  const n = attribute.array;
  n.fill(0);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
    const cx = p[c] - p[b], cy = p[c + 1] - p[b + 1], cz = p[c + 2] - p[b + 2];
    const ax = p[a] - p[b], ay = p[a + 1] - p[b + 1], az = p[a + 2] - p[b + 2];
    const x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax;
    n[a] += x; n[a + 1] += y; n[a + 2] += z;
    n[b] += x; n[b + 1] += y; n[b + 2] += z;
    n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const length = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1;
    n[i] /= length; n[i + 1] /= length; n[i + 2] /= length;
  }
  attribute.needsUpdate = true;
}

/** The figure's skinning for each named bone, relative to the figure's own root. */
const rootInverse = new THREE.Matrix4();
function figureMatrices(figure, out) {
  rootInverse.copy(figure.root.matrixWorld).invert();
  const {mesh, bones} = figure;
  for (const name of BONES) {
    const index = bones[name];
    if (index === undefined) out[B[name]].identity();
    else out[B[name]].multiplyMatrices(rootInverse, mesh.skeleton.bones[index].matrixWorld)
      .multiply(mesh.skeleton.boneInverses[index]);
  }
  return out;
}

// --- The crates ----------------------------------------------------------------------------------------------------

const W = .62, H = .36, D = .42, LID = .02;
// Marks in a square of one unit: strokes as [x0, y0, x1, y1]. The two camp marks are those burnt into the loot store's
// crates (wall-town-detail.js); the burst and the rocket answer the Show Night box's and the armoury's stencils.
const MARKS = {
  fireworks: [...Array.from({length: 8}, (_, k) => {
    const a = k * Math.PI / 4; return [Math.cos(a) * .1, Math.sin(a) * .1, Math.cos(a) * .46, Math.sin(a) * .46];
  }), ...Array.from({length: 8}, (_, k) => {
    const a = (k + .5) * Math.PI / 4; return [Math.cos(a) * .2, Math.sin(a) * .2, Math.cos(a) * .32, Math.sin(a) * .32];
  })],
  rockets: [[-.07, -.28, -.07, .18], [.07, -.28, .07, .18], [-.07, .18, 0, .44], [0, .44, .07, .18],
    [-.07, -.04, -.22, -.4], [-.22, -.4, -.07, -.28], [.07, -.04, .22, -.4], [.22, -.4, .07, -.28],
    [-.03, -.34, -.04, -.46], [.03, -.34, .04, -.46]],
  glasshouse: [[-.36, -.23, -.36, .23], [-.36, .23, .36, .23], [.36, .23, .36, -.23], [-.36, -.23, .36, -.23]],
  'mall-road': [[-.36, -.42, 0, .42], [0, .42, .36, -.42], [-.4, -.12, .4, -.12]],
};
const PAINT = {fireworks: 0xd9d0b4, rockets: 0x1d1f1b};
const BURNT = {core: 0x1c120b, scorch: 0x4d3727};

function seeded(text) {
  let n = [...text].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7);
  return () => { n = Math.imul(n ^ n >>> 15, 2246822507) ^ Math.imul(n ^ n >>> 13, 3266489909); return ((n ^= n >>> 16) >>> 0) / 4294967296; };
}

function tinted(geometry, colour) {
  const g = geometry.index ? geometry : indexed(geometry);
  g.deleteAttribute('uv');
  const c = new THREE.Color(colour), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return g;
}

function stroke(parts, origin, right, up, normal, a, b, size, width, colour) {
  const from = origin.clone().addScaledVector(right, a[0] * size).addScaledVector(up, a[1] * size);
  const to = origin.clone().addScaledVector(right, b[0] * size).addScaledVector(up, b[1] * size);
  const along = to.clone().sub(from), length = along.length();
  if (length < 1e-4) return;
  along.normalize();
  const g = new THREE.BoxGeometry(length + width * .6, width, .003);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(along, new THREE.Vector3().crossVectors(normal, along), normal));
  const mid = from.add(to).multiplyScalar(.5);
  parts.push(tinted(g.translate(mid.x, mid.y, mid.z), colour));
}

function markFace(parts, kind, origin, right, up, normal, size, random) {
  const strokes = MARKS[kind];
  if (!strokes) return;
  if (PAINT[kind]) {
    // A stencil leaves a bridge in each long stroke.
    for (const [x0, y0, x1, y1] of strokes) {
      const long = Math.hypot(x1 - x0, y1 - y0) > .2, gap = .38 + random() * .2;
      const at = f => [lerp(x0, x1, f), lerp(y0, y1, f)];
      if (!long) { stroke(parts, origin, right, up, normal, [x0, y0], [x1, y1], size, .018, PAINT[kind]); continue; }
      stroke(parts, origin, right, up, normal, [x0, y0], at(gap), size, .018, PAINT[kind]);
      stroke(parts, origin, right, up, normal, at(gap + .12), [x1, y1], size, .018, PAINT[kind]);
    }
  } else {
    // A mark burnt in with a hot iron: a dark core inside a browner scorch.
    const under = origin.clone().addScaledVector(normal, -.0012);
    for (const [x0, y0, x1, y1] of strokes) {
      stroke(parts, under, right, up, normal, [x0, y0], [x1, y1], size, .036, BURNT.scorch);
      stroke(parts, origin, right, up, normal, [x0, y0], [x1, y1], size, .017, BURNT.core);
    }
  }
}

function crateGeometry(kind) {
  const random = seeded('ratchet-carried-' + kind), parts = [];
  const woods = [0x6b604f, 0x7a6d5a, 0x5f5546, 0x736654, 0x564c40], wood = () => woods[Math.floor(random() * woods.length)];
  const box = (x, y, z, w, h, d, colour) => parts.push(tinted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour));
  // The dark inside, seen through the gaps between the boards.
  box(0, H / 2, 0, W - .03, H - .02, D - .03, 0x2a231b);
  const boards = 3, tall = (H - .01) / boards;
  for (let i = 0; i < boards; i++) {
    const y = .005 + tall * (i + .5), sag = (random() - .5) * .004;
    for (const side of [-1, 1]) {
      box(sag, y, side * (D / 2 - .009), W - .004, tall - .01, .018, wood());
      box(side * (W / 2 - .009), y + sag, 0, .018, tall - .01, D - .036, wood());
    }
  }
  // Corner battens on the long faces, nailed top and bottom.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(sx * (W / 2 - .032), H / 2, sz * (D / 2 + .004), .05, H - .006, .012, 0x5a4a39);
    for (const y of [.035, H - .035]) box(sx * (W / 2 - .032), y, sz * (D / 2 + .011), .009, .009, .003, 0x1e1b17);
  }
  // The lid: four boards, a batten across each end, sitting a little proud of the box.
  for (let i = 0; i < 4; i++) box((random() - .5) * .006, H + LID / 2, -D / 2 + (i + .5) * D / 4, W + .016, LID, D / 4 - .007, wood());
  for (const side of [-1, 1]) box(side * (W / 2 - .045), H + LID + .006, 0, .05, .012, D + .012, 0x5a4a39);
  // A rope handle at each end, knotted through two holes.
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + .004), curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, H * .66, -.1), new THREE.Vector3(x + side * .03, H * .55, -.075),
      new THREE.Vector3(x + side * .045, H * .5, 0), new THREE.Vector3(x + side * .03, H * .55, .075), new THREE.Vector3(x, H * .66, .1)]);
    parts.push(tinted(new THREE.TubeGeometry(curve, 14, .011, 5, false), 0x7f6f52));
    for (const z of [-.1, .1]) parts.push(tinted(new THREE.SphereGeometry(.019, 6, 4).translate(x + side * .006, H * .66, z), 0x6f6048));
  }
  // The mark: on the lid, read from behind him, and on both long faces.
  const lid = new THREE.Vector3(0, H + LID + .0016, 0);
  markFace(parts, kind, lid, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), .36, random);
  markFace(parts, kind, new THREE.Vector3(0, H * .5, D / 2 + .0016), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), .26, random);
  markFace(parts, kind, new THREE.Vector3(0, H * .5, -D / 2 - .0016), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), .26, random);
  const merged = mergeGeometries(parts);
  parts.forEach(g => g.dispose());
  merged.userData.height = H + LID + .012;
  return merged;
}

/** His own tin panels from the loot store: a tied bundle of corrugated sheets. */
function panelsGeometry() {
  const random = seeded('ratchet-carried-panels'), parts = [], tins = [0x66625a, 0x716a5d, 0x5b5750, 0x6b5546];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(.74, .006, .52, 30, 1, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + .011 * Math.sin(p.getX(k) * Math.PI * 2 / .076) + .006 * Math.sin(p.getZ(k) * 4 + i));
    g.computeVertexNormals();
    parts.push(tinted(g.translate((random() - .5) * .03, .014 + i * .02, (random() - .5) * .03), tins[i]));
  }
  for (const x of [-.22, .22]) {
    parts.push(tinted(new THREE.BoxGeometry(.03, .006, .56).translate(x, .1, 0), 0x7f6f52));
    parts.push(tinted(new THREE.BoxGeometry(.03, .006, .56).translate(x, -.002, 0), 0x7f6f52));
    for (const z of [-.28, .28]) parts.push(tinted(new THREE.BoxGeometry(.03, .104, .006).translate(x, .049, z), 0x7f6f52));
  }
  const merged = mergeGeometries(parts);
  parts.forEach(g => g.dispose());
  merged.userData.height = .1;
  return merged;
}

// A load of no known kind is drawn as a crate with no mark.
export const CARRIED_KINDS = Object.freeze(['fireworks', 'rockets', 'glasshouse', 'mall-road', 'panels', 'plain']);

// --- The drawing ---------------------------------------------------------------------------------------------------

/** What the player wears and carries in Ratchet. `update` places it each frame on his drawn figure. */
export function createKeptCarry() {
  const group = new THREE.Group();
  group.name = 'Ratchet/kept carry';
  const matrices = BONES.map(() => new THREE.Matrix4());
  const steel = new THREE.MeshStandardMaterial({color: 0x626767, roughness: .8});
  // Each moving thing has its own grain, so that the grain rides on it and does not swim.
  const finish = (settings, options = {}) => {
    const wear = createGrainWear(settings);
    return {wear, material: wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, metalness: 0, ...options}))};
  };
  const cloth = finish({bleach: .12, blotch: .28, dusty: .12}, {side: THREE.DoubleSide});
  const band = finish({bleach: .12, blotch: .28, dusty: .12}, {side: THREE.DoubleSide});
  // The jacket's cloth is its own picture of canvas, which rides on the cloth as it moves; its colours tint it.
  const canvas = typeof document === 'undefined' ? null : new THREE.TextureLoader().load(JACKET_CANVAS);
  if (canvas) { canvas.wrapS = canvas.wrapT = THREE.RepeatWrapping; canvas.colorSpace = THREE.SRGBColorSpace; canvas.anisotropy = 4; }
  const coat = {wear: {follow() {}}, material: new THREE.MeshStandardMaterial({vertexColors: true, map: canvas, bumpMap: canvas,
    bumpScale: .8, roughness: .93, metalness: 0, side: THREE.DoubleSide})};
  // The goggles and the tin tag: rubber, glass and tin, a little glossier than cloth.
  const kit = finish({bleach: .08, blotch: .22, dusty: .1}, {roughness: .55, metalness: .25, side: THREE.DoubleSide});
  const eye = new THREE.Vector3();
  // In the first-person view the body is not drawn, and neither is what he wears.
  const hiddenNearEye = mesh => {
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      eye.set(0, 1.62, 0).applyMatrix4(mesh.matrixWorld);
      if (camera.position.distanceToSquared(eye) < .7 ** 2) mesh.geometry.setDrawRange(0, 0);
    };
    mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, Infinity);
  };
  const apron = new THREE.Mesh(new THREE.BufferGeometry(), cloth.material);
  apron.name = 'Ratchet/worn apron';
  const armband = new THREE.Mesh(new THREE.BufferGeometry(), band.material);
  armband.name = 'Ratchet/worn armband';
  const jacket = new THREE.Mesh(new THREE.BufferGeometry(), coat.material);
  jacket.name = 'Ratchet/worn jacket';
  const goggles = new THREE.Mesh(new THREE.BufferGeometry(), kit.material);
  goggles.name = 'Ratchet/worn goggles';
  const tag = new THREE.Mesh(new THREE.BufferGeometry(), kit.material);
  tag.name = 'Ratchet/worn tag';
  const worn = [[apron, 'apron', cloth, apronShape], [armband, 'armband', band, armbandShape], [jacket, 'jacket', coat, jacketShape],
    [goggles, 'goggles', kit, gogglesShape], [tag, 'tag', kit, tagShape]];
  for (const [mesh] of worn) {
    mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false; hiddenNearEye(mesh); group.add(mesh);
  }

  const load = new THREE.Group();
  load.name = 'Ratchet/carried load';
  load.visible = false;
  const kinds = Object.fromEntries(CARRIED_KINDS.map(kind => [kind, kind === 'panels' ? panelsGeometry() : crateGeometry(kind)]));
  const slots = [0, 1].map(i => {
    const slot = finish({bleach: .45, blotch: .5, dusty: .25});
    const meshes = Object.fromEntries(CARRIED_KINDS.map(kind => {
      const mesh = new THREE.Mesh(kinds[kind], slot.material);
      mesh.name = 'Ratchet/carried ' + kind + ' ' + (i + 1);
      mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
      load.add(mesh);
      return [kind, mesh];
    }));
    return {...slot, meshes};
  });
  // The Whistler and a carried bonnet stay as they were drawn before this card.
  const whistler = new THREE.Mesh(new THREE.CylinderGeometry(.15, .22, 1.6, 10).rotateZ(Math.PI / 2), steel);
  whistler.position.y = .19;
  const bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.18, .12, .73, 4, 1, 3), steel);
  bonnet.rotation.x = -.24; bonnet.position.y = .19;
  load.add(whistler, bonnet);
  group.add(load);

  const shapes = new WeakMap(), figures = new WeakMap();
  let standIn = null, fighters = null, lookedFor = 0;
  // A body is measured once, the first time he wears something on it, and each thing he wears is cut from it the
  // first time he wears that.
  const shapesFor = (key, measure) => {
    if (!shapes.has(key)) shapes.set(key, {body: measure()});
    return shapes.get(key);
  };
  const figureOf = root => {
    if (figures.has(root)) return figures.get(root);
    let mesh = null;
    root.traverse(node => { if (node.isSkinnedMesh && (!mesh || /near/i.test(node.name))) mesh = node; });
    const bones = {};
    mesh?.skeleton.bones.forEach((bone, index) => { const name = clean(bone.name); if (B[name] !== undefined) bones[name] = index; });
    const chest = bones.chest === undefined ? new THREE.Vector3(...STAND_IN.chest)
      : new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[bones.chest].clone().invert());
    const figure = mesh && bones.pelvis !== undefined ? {root, mesh, bones, chest} : null;
    figures.set(root, figure);
    return figure;
  };
  // The player's drawn figure is the rigged fighter standing where he stands.
  const findFigure = at => {
    if (!fighters?.parent && lookedFor-- <= 0) {
      let top = group; while (top.parent) top = top.parent;
      fighters = top.getObjectByName('Rigged on-foot fighters') ?? null;
      lookedFor = 120;
    }
    let best = null, bestDistance = .35 ** 2;
    for (const root of fighters?.children ?? []) {
      if (!root.visible || root.userData.clip === undefined) continue;
      const d = (root.position.x - at.x) ** 2 + (root.position.z - at.z) ** 2;
      if (d < bestDistance) { best = root; bestDistance = d; }
    }
    return best && figureOf(best);
  };
  const place = new THREE.Matrix4(), turn = new THREE.Matrix4(), chestAt = new THREE.Vector3();

  function hide() { for (const [mesh] of worn) mesh.visible = false; load.visible = false; }

  /**
   * kept/asks/worn: the town record's kept goods, asks and his dress. at: where his feet are drawn in the town's
   * own space and which way he faces. world: his feet on the map, to find the drawn figure there.
   */
  function update({kept, asks, worn: dress, at, world}) {
    const bonnetCarried = asks?.bonnet === 'carried', cargo = kept?.cargo ?? [];
    load.visible = bonnetCarried || cargo.length > 0;
    apron.visible = dress === 'apron';
    armband.visible = dress === 'armband';
    jacket.visible = goggles.visible = dress === 'jacket';
    tag.visible = dress === 'tag';
    const dressed = worn.some(([mesh]) => mesh.visible);
    if (!load.visible && !dressed) return false;
    place.makeTranslation(at.x, at.y, at.z).multiply(turn.makeRotationY(at.yaw));
    const figure = findFigure(world);
    // The look scenario reads this to prove that what he wears follows his drawn figure.
    group.userData.following = figure?.root.name ?? null;
    if (figure) figureMatrices(figure, matrices);
    else for (const m of matrices) m.identity();
    if (dressed) {
      const shape = figure ? shapesFor(figure.mesh.geometry, () => measureBody(figure.mesh))
        : shapesFor(standIn ??= {}, standInBody);
      for (const [mesh, name, finishOf, cut] of worn) {
        if (!mesh.visible) continue;
        const part = shape[name] ??= cut(shape.body);
        if (mesh.geometry !== part.geometry) mesh.geometry = part.geometry;
        poseShape(part, matrices);
        mesh.matrix.copy(place); mesh.matrixWorldNeedsUpdate = true;
        mesh.updateMatrixWorld(true); finishOf.wear.follow(mesh);
      }
    }
    if (load.visible) {
      // When his figure holds the load, it sits where his hands put it (PEOPLE-MOTION-CREW, src/hold-pose.js).
      // Otherwise the load rides at his chest's height as it bobs with his stride.
      if (!placeHeld(load, loadHold(asks, cargo), at, at.yaw)) {
        const rest = figure?.chest ?? chestAt.set(...STAND_IN.chest);
        const bob = (v.copy(rest).applyMatrix4(matrices[B.chest]).y - rest.y) * .8;
        load.position.set(at.x, at.y + .84 + bob, at.z);
        load.position.add(v.set(Math.sin(at.yaw) * .47, 0, Math.cos(at.yaw) * .47));
        load.rotation.set(0, at.yaw, 0);
      }
      load.updateMatrixWorld(true);
      bonnet.visible = bonnetCarried;
      whistler.visible = !bonnetCarried && cargo[0] === 'whistler';
      let height = 0;
      slots.forEach((slot, i) => {
        const carried = !bonnetCarried && !whistler.visible ? cargo[i] : null;
        const kind = carried && (slot.meshes[carried] ? carried : 'plain');
        for (const [name, mesh] of Object.entries(slot.meshes)) {
          mesh.visible = name === kind;
          if (mesh.visible) { mesh.position.y = height; height += mesh.geometry.userData.height; }
        }
        slot.wear.follow(load);
      });
    }
    return true;
  }

  return {group, update, hide};
}
