// Clinker's blanket of sacks (PEOPLE-REBUILD-LATER-NIGHTS, "Clinker, sitting"): grain sacks sewn together, laid over
// him as he sits against the Girder Bridge's side girder on Night 5. It is draped here, in code, over his own body as
// he sits: its top edge lies against his chest, it runs over his lap to his drawn-up knees, sags between them, falls
// in folds over his shins and at both sides, and lies on the deck in a ragged hem. His right forearm and hand lie on
// top of it and his head and shoulders are clear of it. One shape, one sack picture and one height picture drawn in
// code; no model file and no stock picture.
import * as THREE from 'three';
import {band, cloud, clothMaterial, mix, shade} from './family-bedding.js';

// Sizes in metres, in his own frame (x across him, y up from the deck he sits on, z ahead of him).
// `wide`, `back`, `front`: the most the blanket may cover. `below`: how far under his shoulders its top edge lies.
// `clear`: how far off his body it lies. `floor`: how far off the deck it lies. `reach`: how far round each point of
// his body the cloth is held up. `fall`: how steeply it hangs (drop for each metre out). `flute`: how much that
// steepness changes from fold to fold. `slack`: how far it sags between two things that hold it up, for each metre
// between them. `hem`: how far it lies out on the deck past where it lands. `picture`: the sack picture's width and
// length on the cloth. `size`: the picture's width in dots. `most`: the most triangles the blanket may draw.
export const SACK_BLANKET = Object.freeze({wide: 1.56, back: -.46, front: .86, columns: 33, rows: 29, below: .1, clear: .028,
  floor: .014, reach: .06, fall: 2.5, flute: .3, slack: .16, hem: .12, picture: [2.4, 2], size: 384, most: 1450,
  jute: [[.42, .34, .21], [.34, .3, .23], [.3, .245, .17], [.36, .28, .17], [.47, .41, .27], [.4, .35, .26]],
  seam: [.12, .095, .07], thread: [.52, .46, .34], stripe: [.5, .15, .1], stain: [.09, .08, .07]});

// The sacks' picture: u runs across him, v from behind him (0) to the deck in front of his boots (1). Six sacks of
// coarse jute in two rows, each its own faded brown, sewn edge to edge with twine; a rough open weave; two faded red
// stripes down the sack between his knees and a stamped ring on the sack over his right knee; soot and damp stains;
// a few holes.
export function sackPicture(u, v) {
  const {jute, seam, thread, stripe, stain} = SACK_BLANKET;
  const along = .34 + .02 * Math.sin(u * 11 + 2), row = v > along ? 1 : 0;
  const seams = row ? [.3, .62, .9] : [.43, .76], wave = .014 * Math.sin(v * 17 + row * 2);
  const column = seams.filter(at => u > at + wave).length, sack = (row * 3 + column) % jute.length;
  const grain = cloud(u, v, 150), fine = cloud(u, v, 61), mottle = cloud(u, v, 9), crumple = cloud(u + .4, v + .1, 13);
  let colour = shade(jute[sack], .7 + .22 * mottle + .14 * fine + .12 * (grain - .5) + .1 * (crumple - .5));
  let height = .3 + .3 * crumple + .16 * fine + .2 * grain;
  // The red stripes of a grain sack, worn thin, and a stamped ring.
  if (sack === 4) colour = mix(colour, stripe, .7 * (band(u, .46, .013, 1) + band(u, .505, .006, 1)) * (.45 + .55 * fine));
  if (sack === 1) {
    const ring = Math.abs(Math.hypot((u - .6) * 1.2, v - .19) - .06);
    colour = mix(colour, stain, .5 * Math.max(0, 1 - ring / .008) * (.3 + .7 * fine));
  }
  // Seams: a dark ridge where two sacks overlap, crossed by short twine stitches.
  const gapU = Math.min(...seams.map(at => Math.abs(u - at - wave))), gapV = Math.abs(v - along);
  const gap = Math.min(gapU, gapV * .83), onSeam = Math.max(0, 1 - gap / .006);
  const stitch = gap < .0065 && ((gapU < gapV * .83 ? v : u) * 96 + .3 * fine) % 1 < .34 ? 1 : 0;
  colour = mix(colour, seam, onSeam * .75);
  colour = mix(colour, thread, stitch * .55);
  height = Math.max(height, onSeam * .85, stitch * .95);
  // Soot and damp, and holes worn through.
  colour = mix(colour, stain, Math.max(0, cloud(u + .3, v + .6, 5) - .6) * 1.5);
  for (const [hu, hv, size] of [[.36, .52, .012], [.7, .3, .009]]) {
    const far = Math.hypot((u - hu) * 1.7, (v - hv) * .83) / (size * (.5 + 1.1 * cloud(u, v, 40)));
    if (far < 1) { colour = mix(shade(stain, 1.6), colour, far * far * .7); height = .05; }
  }
  return [...colour, Math.min(1, Math.max(0, height))];
}

// Reads his body as he is posed now, for the blanket's grid (rows from behind him to in front, columns from his -x
// side to his +x side): `height`, how high his body stands under each place below the blanket's top edge; `chest`,
// for each column, how far forward his chest and left shoulder come at the top edge's height; and `top`, that height.
// His right arm is left out, so it lies on top of the cloth.
const ON_TOP = /^(forearmR|handR|upper_armR)$/, TRUNK = /^(pelvis|chest|neck|head|upper_armL)$/, point = new THREE.Vector3();
export function bodyUnderSacks({root, body, joints}) {
  const {wide, back, front, columns, rows, below, reach} = SACK_BLANKET;
  const dx = wide / (columns - 1), dz = (front - back) / (rows - 1);
  const height = new Float32Array(rows * columns), chest = new Float32Array(columns).fill(-Infinity);
  root.updateMatrixWorld(true);
  const top = Math.min(...['upper_armL', 'upper_armR'].map(name => root.worldToLocal(joints[name].bone.getWorldPosition(point)).y)) - below;
  const names = body.skeleton.bones.map(bone => bone.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const {skinIndex, skinWeight} = body.geometry.attributes, spread = Math.ceil(reach / Math.min(dx, dz));
  for (let i = 0; i < skinIndex.count; i++) {
    let slot = 0;
    for (let n = 1; n < 4; n++) if (skinWeight.getComponent(i, n) > skinWeight.getComponent(i, slot)) slot = n;
    const bone = names[skinIndex.getComponent(i, slot)];
    if (ON_TOP.test(bone)) continue;
    root.worldToLocal(body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld));
    const column = (point.x + wide / 2) / dx, row = (point.z - back) / dz;
    // His trunk above the top edge is not under the blanket: its front is where the top edge lies.
    if (TRUNK.test(bone) && point.y >= top - .02) {
      if (point.y <= top + .1) for (let c = Math.max(0, Math.ceil(column - .7)); c <= Math.min(columns - 1, column + .7); c++) chest[c] = Math.max(chest[c], point.z);
      continue;
    }
    for (let r = Math.max(0, Math.ceil(row - spread)); r <= Math.min(rows - 1, row + spread); r++)
      for (let c = Math.max(0, Math.ceil(column - spread)); c <= Math.min(columns - 1, column + spread); c++) {
        const far = Math.hypot((c - column) * dx, (r - row) * dz);
        // A body is round: a little lower at the edge of its reach.
        if (far <= reach) height[r * columns + c] = Math.max(height[r * columns + c], point.y - .3 * Math.max(0, far - reach / 2));
      }
  }
  return {height, chest, top};
}

// Drapes the blanket over what `bodyUnderSacks` read. Cloth falls steeply from whatever holds it up, in folds that
// run out from his lap; it hangs in a shallow curve between two things that hold it up; and where it lands it lies
// out on the deck in a ragged hem.
export function drapeSacks({height, chest, top}) {
  const {wide, back, front, columns, rows, clear, floor, fall, flute, slack, hem, picture} = SACK_BLANKET;
  const dx = wide / (columns - 1), dz = (front - back) / (rows - 1), count = rows * columns, at = (row, column) => row * columns + column;
  const X = column => -wide / 2 + column * dx, Z = row => back + row * dz;
  // The row at which each column's cloth meets his chest (-1 where his chest is not in the way).
  const edge = Int16Array.from(chest, z => z > -Infinity ? Math.min(rows - 1, Math.max(0, Math.ceil((z + .014 - back) / dz) - 1)) : -1);
  const cloth = (row, column) => row >= edge[column];
  // What holds the cloth up at each place: his body, or his chest at the top edge. -1 where nothing does.
  const hold = new Float32Array(count).fill(-1), held = [];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    if (!cloth(row, column)) continue;
    const i = at(row, column);
    if (row === edge[column]) hold[i] = top;
    else if (height[i] > 0) hold[i] = height[i] + clear;
    if (hold[i] >= 0) held.push([X(column), Z(row), hold[i]]);
  }
  const middle = held.reduce((sum, [, z]) => sum + z, 0) / Math.max(1, held.length);
  // Falling: from each thing that holds it, the cloth drops `fall` for each metre out, more in one fold than the next.
  const lie = new Float32Array(count).fill(floor);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    if (!cloth(row, column)) continue;
    const i = at(row, column), x = X(column), z = Z(row), turn = Math.atan2(x, z - middle);
    const steep = fall * (1 + flute * (.65 * Math.sin(7 * turn + 1.3) + .35 * Math.sin(12 * turn + .4)));
    let high = Math.max(floor, hold[i]);
    for (const [hx, hz, hy] of held) high = Math.max(high, hy - steep * Math.hypot(x - hx, z - hz));
    lie[i] = high;
  }
  // Hanging between: along each row and each column, a line pulled over the things that hold the cloth, less its sag.
  const hang = line => {
    const points = line.filter(([i]) => hold[i] >= 0).map(([i, far]) => [far, hold[i]]), hull = [];
    for (const next of points) {
      while (hull.length > 1) {
        const [a, b] = hull.slice(-2);
        if ((b[0] - a[0]) * (next[1] - a[1]) - (b[1] - a[1]) * (next[0] - a[0]) >= 0) hull.pop(); else break;
      }
      hull.push(next);
    }
    for (let k = 0; k + 1 < hull.length; k++) {
      const [a, b] = [hull[k], hull[k + 1]], width = b[0] - a[0];
      for (const [i, far] of line) {
        const t = (far - a[0]) / width;
        if (t > 0 && t < 1) lie[i] = Math.max(lie[i], a[1] + t * (b[1] - a[1]) - slack * width * 4 * t * (1 - t));
      }
    }
  };
  for (let row = 0; row < rows; row++) {
    let run = [];
    for (let column = 0; column <= columns; column++) {
      if (column < columns && cloth(row, column)) run.push([at(row, column), X(column)]);
      else { if (run.length > 2) hang(run); run = []; }
    }
  }
  for (let column = 0; column < columns; column++) {
    const run = [];
    for (let row = Math.max(0, edge[column]); row < rows; row++) run.push([at(row, column), Z(row)]);
    hang(run);
  }
  // Soften the creases, never lower than what holds the cloth.
  for (let pass = 0; pass < 2; pass++) {
    const before = Float32Array.from(lie);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      if (!cloth(row, column) || row === edge[column]) continue;
      let sum = 0, near = 0;
      for (const [r, c] of [[row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]])
        if (r >= 0 && r < rows && c >= 0 && c < columns && cloth(r, c)) { sum += before[at(r, c)]; near++; }
      const i = at(row, column);
      if (near) lie[i] = Math.max(hold[i], floor, .5 * before[i] + .5 * sum / near);
    }
  }
  // The outline: the cloth that is off the deck, and a ragged hem lying out from where it lands.
  const lifted = [];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++)
    if (cloth(row, column) && lie[at(row, column)] > floor + .03) lifted.push([X(column), Z(row)]);
  const inside = new Uint8Array(count), rim = new Float32Array(count);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    if (!cloth(row, column)) continue;
    const i = at(row, column), x = X(column), z = Z(row), u = column / (columns - 1), v = row / (rows - 1);
    let out = Infinity;
    for (const [lx, lz] of lifted) out = Math.min(out, Math.hypot(x - lx, z - lz));
    const reachOut = hem * (.3 + 1.5 * cloud(u * 5 + .2, v * 5 + .7, 11) * cloud(u, v, 29));
    inside[i] = out <= reachOut ? 1 : 0;
    rim[i] = Math.min(1, Math.max(0, out / Math.max(.02, reachOut)));
  }
  const position = new Float32Array(count * 3);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const i = at(row, column), u = column / (columns - 1), v = row / (rows - 1);
    if (row === edge[column]) { position.set([X(column), top, chest[column] + .014], i * 3); continue; }
    // The cloth on the deck is wrinkled; so the hem's outline is not a row of squares, it is pulled about a little.
    const down = lie[i] <= floor + .03 ? 1 : 0, pull = down * .018;
    position.set([X(column) + pull * (cloud(u, v, 37) - .5) * 2, lie[i] + down * .024 * cloud(u * 2 + .1, v * 2, 15),
      Z(row) + pull * (cloud(u + .5, v, 37) - .5) * 2], i * 3);
  }
  // The picture is laid on by the cloth's own length out from the middle of his lap, so it does not stretch where the
  // cloth falls: each place takes the picture's dot as far out as the cloth is long from the middle to that place.
  const uv = new Float32Array(count * 2);
  const high = (x, z) => {
    const c = Math.min(columns - 1.001, Math.max(0, (x + wide / 2) / dx)), r = Math.min(rows - 1.001, Math.max(0, (z - back) / dz));
    const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0, h = (row, column) => cloth(row, column) ? lie[at(row, column)] : top;
    return (h(r0, c0) * (1 - fc) + h(r0, c0 + 1) * fc) * (1 - fr) + (h(r0 + 1, c0) * (1 - fc) + h(r0 + 1, c0 + 1) * fc) * fr;
  };
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const i = at(row, column), x = position[i * 3], z = position[i * 3 + 2], flat = Math.hypot(x, z - middle);
    const steps = Math.max(1, Math.ceil(flat / (dx / 2)));
    let far = 0, last = high(0, middle);
    for (let k = 1; k <= steps; k++) {
      const next = high(x * k / steps, middle + (z - middle) * k / steps);
      far += Math.hypot(flat / steps, next - last);
      last = next;
    }
    const out = flat > 1e-6 ? far / flat : 1;
    uv.set([.5 + x * out / picture[0], .27 + (z - middle) * out / picture[1]], i * 2);
  }
  const index = [];
  for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) {
    const a = at(row, column), b = at(row, column + 1), c = at(row + 1, column), d = at(row + 1, column + 1);
    const corners = inside[a] + inside[b] + inside[c] + inside[d];
    if (corners === 4) index.push(a, c, b, b, c, d);
    // A torn corner: three of four corners make a single triangle, so the outline is not a stair.
    else if (corners === 3) index.push(...(!inside[a] ? [b, c, d] : !inside[b] ? [a, c, d] : !inside[c] ? [a, d, b] : [a, c, b]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  // Shading: darker in the hollows between what holds the cloth up, and along the frayed hem.
  const colour = new Float32Array(count * 3);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const i = at(row, column);
    let sum = 0, near = 0;
    for (const [r, c] of [[row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]])
      if (r >= 0 && r < rows && c >= 0 && c < columns && cloth(r, c)) { sum += lie[at(r, c)]; near++; }
    const hollow = near ? Math.max(-1, Math.min(1, (lie[i] - sum / near) / .025)) : 0;
    colour.fill(((.82 + .18 * hollow) * (1 - .4 * rim[i] ** 3)) ** 2.2, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  return geometry;
}

// Lays the blanket over Clinker once he sits, and shows it only while he does. `figure` has his root, his drawn body,
// his joints and the list of things it owns (disposed with it); `sitting` is how far he has sat down, 0 to 1.
export function wearSackBlanket(figure, sitting) {
  if (!figure.sacks) {
    if (sitting < .999) return;
    const geometry = drapeSacks(bodyUnderSacks(figure));
    const node = new THREE.Mesh(geometry, clothMaterial(figure, sackPicture, SACK_BLANKET.size, false, {bumpScale: 2.4}));
    node.name = "Clinker's sack blanket";
    node.castShadow = true;
    node.receiveShadow = true;
    figure.root.add(node);
    figure.owned.push(geometry);
    figure.sacks = node;
  }
  figure.sacks.visible = sitting > .5;
}
