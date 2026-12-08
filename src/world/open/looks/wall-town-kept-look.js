// WALL-KEPT-LOOK: what the player wears and carries in Ratchet. The town draws these; the fighter rig draws his body.
// The apron and the armband are cut from the drawn body he walks in and follow its bones each frame. This drawing only
// reads the figure's bones and never moves them. Sizes are metres; +z is the way he faces and +x his left side, where the rig's
// bones named R lie.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGrainWear} from './dace-look-kit.js';
import {loadHold, placeHeld} from '../../../hold-pose.js';

// The canvas, leather and steel of Ratchet's works, and the paper of its guards' armbands.
const CANVAS = 0x66523b, WEBBING = 0x43372a, LEATHER = 0x3e352b, STEEL = 0x50544f, PAPER = 0xb6a37c, INK = 0x202825;
const BONES = ['pelvis', 'chest', 'neck', 'thighL', 'thighR', 'shinL', 'shinR', 'upper_armL', 'forearmL'];
const B = Object.fromEntries(BONES.map((name, i) => [name, i]));
// Rook's bones at rest. They stand in when no drawn figure is found (the plain stand-in body).
const STAND_IN = {pelvis: [0, .94, 0], chest: [0, 1.09, 0], neck: [0, 1.47, 0], thighL: [-.108, .94, 0], thighR: [.108, .94, 0],
  shinL: [-.15, .56, .033], shinR: [.15, .56, .033], upper_armL: [-.209, 1.425, .008], forearmL: [-.279, 1.18, .014]};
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
  return {trunk: new Float32Array(trunk), arm: new Float32Array(arm), rest};
}

function standInBody() {
  return {trunk: null, arm: null, rest: Object.fromEntries(BONES.map(name => [name, new THREE.Vector3(...STAND_IN[name])]))};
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
const FIRM = 0, SKIRT = 1, RIDES_SKIRT = 2;
function riggedSheet() {
  const rest = [], colour = [], rule = [], index = [];
  const point = (p, c, how) => {
    rest.push(p.x, p.y, p.z); const k = new THREE.Color(c); colour.push(k.r, k.g, k.b); rule.push(how);
    return rest.length / 3 - 1;
  };
  const grid = (rows, c, how) => {
    // rows: arrays of points, top to bottom; each row the same length.
    const start = rest.length / 3, cols = rows[0].length;
    rows.forEach((row, r) => row.forEach((p, i) => point(p, typeof c === 'function' ? c(r, i, rows.length, cols) : c, how(p, r, i))));
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < cols - 1; i++) {
      const a = start + r * cols + i, b = a + 1, d = a + cols, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  };
  const ribbon = (path, outward, width, c, how) => {
    const rows = path.map((p, i) => {
      const along = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
      const side = new THREE.Vector3().crossVectors(along, outward[i]).normalize().multiplyScalar(width / 2);
      return [p.clone().sub(side), p.clone().add(side)];
    });
    grid(rows, c, how);
  };
  const solid = (geometry, c, how) => {
    const start = rest.length / 3, p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) point(new THREE.Vector3().fromBufferAttribute(p, i), c, how(i));
    for (const i of geometry.index.array) index.push(start + i);
    geometry.dispose();
  };
  return {rest, colour, rule, index, point, grid, ribbon, solid};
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

function finishSheet(sheet) {
  const geometry = new THREE.BufferGeometry();
  const rest = new Float32Array(sheet.rest);
  geometry.setAttribute('position', new THREE.BufferAttribute(rest.slice(), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(sheet.colour, 3));
  geometry.setIndex(sheet.index);
  geometry.computeVertexNormals();
  const n = rest.length / 3, how = new Uint8Array(n), a = new Uint8Array(n), b = new Uint8Array(n), w = new Float32Array(n),
    t = new Float32Array(n), x = new Float32Array(n), ref = rest.slice();
  sheet.rule.forEach((rule, i) => {
    how[i] = rule.how; a[i] = rule.a ?? 0; b[i] = rule.b ?? 0; w[i] = rule.w ?? 0; t[i] = rule.t ?? 0; x[i] = rule.x ?? 0;
    // A firm piece on the skirt (the spanner) moves as the skirt does at one point, so that it keeps its shape.
    if (rule.ref) rule.ref.toArray(ref, i * 3);
  });
  return {geometry, rest, ref, how, a, b, w, t, x, knee: sheet.knee ?? -Infinity};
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
const delta = new THREE.Vector3(), mixed = new THREE.Vector3();
function poseShape(shape, matrices) {
  const p = shape.geometry.attributes.position, n = shape.how.length;
  for (let i = 0; i < n; i++) {
    if (shape.how[i] === FIRM) {
      v.fromArray(shape.rest, i * 3);
      mixed.copy(v).applyMatrix4(matrices[shape.a[i]]).multiplyScalar(1 - shape.w[i]);
      if (shape.w[i] > 0) mixed.add(hang.copy(v).applyMatrix4(matrices[shape.b[i]]).multiplyScalar(shape.w[i]));
      p.setXYZ(i, mixed.x, mixed.y, mixed.z);
    } else {
      pushOf(shape, matrices, i, delta);
      v.fromArray(shape.rest, i * 3).applyMatrix4(matrices[B.pelvis]);
      p.setXYZ(i, v.x + delta.x, v.y + delta.y, v.z + delta.z);
    }
  }
  p.needsUpdate = true;
  shape.geometry.computeVertexNormals();
  shape.geometry.computeBoundingSphere();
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
  for (const mesh of [apron, armband]) {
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
  // A body is measured once, the first time he wears something on it.
  const shapesFor = (key, measure) => {
    if (!shapes.has(key)) { const body = measure(); shapes.set(key, {apron: apronShape(body), armband: armbandShape(body)}); }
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

  function hide() { apron.visible = armband.visible = load.visible = false; }

  /**
   * kept/asks/worn: the town record's kept goods, asks and his dress. at: where his feet are drawn in the town's
   * own space and which way he faces. world: his feet on the map, to find the drawn figure there.
   */
  function update({kept, asks, worn, at, world}) {
    const bonnetCarried = asks?.bonnet === 'carried', cargo = kept?.cargo ?? [];
    load.visible = bonnetCarried || cargo.length > 0;
    apron.visible = worn === 'apron';
    armband.visible = worn === 'armband';
    if (!load.visible && !apron.visible && !armband.visible) return false;
    place.makeTranslation(at.x, at.y, at.z).multiply(turn.makeRotationY(at.yaw));
    const figure = findFigure(world);
    // The look scenario reads this to prove that what he wears follows his drawn figure.
    group.userData.following = figure?.root.name ?? null;
    if (figure) figureMatrices(figure, matrices);
    else for (const m of matrices) m.identity();
    if (apron.visible || armband.visible) {
      const shape = figure ? shapesFor(figure.mesh.geometry, () => measureBody(figure.mesh))
        : shapesFor(standIn ??= {}, standInBody);
      for (const [mesh, part, finishOf] of [[apron, shape.apron, cloth], [armband, shape.armband, band]]) {
        if (!mesh.visible) continue;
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
