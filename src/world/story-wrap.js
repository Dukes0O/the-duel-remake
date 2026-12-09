import * as THREE from 'three';

// NIGHT-5-COLD-ENDING: a blanket over a person's shoulders, for Tin Town's people wrapped against the cold at the dawn of
// "A cold night". The blanket is fitted once to the body as it stands when first asked for, a few centimetres outside the
// body, its shoulders and arms, and rides the chest bone from then on. It suits a person who stands still and is not speaking:
// an arm that gestures or swings would come through it. A stage asks for one with `wrap` on the person (a colour below).
export const STORY_WRAP_COLOURS = Object.freeze({grey: 0x6b665d, rust: 0x74412f, olive: 0x59573b, blue: 0x46505b});

const BINS = 40, BANDS = 12, COLUMNS = 56, MARGIN = .035;
const local = new THREE.Vector3(), inverse = new THREE.Matrix4(), toChest = new THREE.Matrix4();

function jointAt(joint, rootInverse) {
  return joint.bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInverse);
}

// Every skinned piece the person wears (the body and any clothing bound to it), as it stands, in the person's own metres
// (x across, y up from the soles, z ahead).
function wornPoints(figure, rootInverse) {
  const points = [];
  figure.model.traverse(node => {
    if (!node.isSkinnedMesh || node === figure.far) return;
    const position = node.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      node.getVertexPosition(i, local).applyMatrix4(node.matrixWorld).applyMatrix4(rootInverse);
      points.push(local.x, local.y, local.z);
    }
  });
  return points;
}

// The blanket's surface, row by row from the collar to the hem, column by column round from one front edge to the other.
export function wrapSurface(points, {neck, shoulderL, shoulderR, pelvis}) {
  const cx = (shoulderL.x + shoulderR.x) / 2, cz = (shoulderL.z + shoulderR.z) / 2;
  const shoulderY = (shoulderL.y + shoulderR.y) / 2;
  const hemY = pelvis.y - .55 * (shoulderY - pelvis.y);
  const collarY = Math.max(neck.y, shoulderY + .05);
  // The farthest the person reaches from the middle, in each direction (bins) and at each height (bands) under the collar.
  const reach = Array.from({length: BANDS}, () => new Float32Array(BINS));
  const neckReach = new Float32Array(BINS);
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] - cx, y = points[i + 1], z = points[i + 2] - cz;
    const angle = (Math.atan2(x, z) + 2 * Math.PI) % (2 * Math.PI), bin = Math.floor(angle / (2 * Math.PI) * BINS) % BINS;
    const r = Math.hypot(x, z);
    if (y > collarY - .05 && y < collarY + .04) neckReach[bin] = Math.max(neckReach[bin], r);
    if (y < hemY - .02 || y > collarY - .02) continue;
    const band = Math.min(BANDS - 1, Math.floor((collarY - y) / (collarY - hemY) * BANDS));
    reach[band][bin] = Math.max(reach[band][bin], r);
  }
  // Cloth falls: below its widest point it hangs straight. Each band keeps the widest reach above it, and each bin the
  // widest of its neighbours, so the blanket bridges the gaps between the arms and the body.
  for (let band = 1; band < BANDS; band++) for (let bin = 0; bin < BINS; bin++)
    reach[band][bin] = Math.max(reach[band][bin], reach[band - 1][bin]);
  const smooth = row => Float32Array.from(row, (_, bin) =>
    Math.max(row[(bin + BINS - 1) % BINS], row[bin], row[(bin + 1) % BINS],
      .5 * (row[(bin + BINS - 2) % BINS] + row[(bin + 2) % BINS])));
  const bands = reach.map(smooth), collar = smooth(neckReach);
  const at = (row, angle) => {
    const f = ((angle + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * BINS, bin = Math.floor(f) % BINS, t = f - Math.floor(f);
    return row[bin] * (1 - t) + row[(bin + 1) % BINS] * t;
  };
  const rows = BANDS + 2, vertices = [], shade = [];
  for (let row = 0; row < rows; row++) {
    const v = row / (rows - 1);
    // The opening at the front: a V under the chin, held closed at the chest, falling open again at the hem.
    const open = row === 0 ? .55 : .1 + .32 * Math.max(0, v - .35) + .25 * Math.max(0, .25 - v);
    for (let column = 0; column <= COLUMNS; column++) {
      const u = column / COLUMNS, angle = open + u * (2 * Math.PI - 2 * open);
      let radius, y;
      if (row === 0) {
        radius = Math.max(.075, at(collar, angle)) + .02;
        y = collarY + .015 * Math.cos(angle);
      } else {
        const band = Math.min(BANDS - 1, row - 1);
        radius = Math.max(at(bands[band], angle), at(collar, angle) + .03) + MARGIN;
        y = row === 1 ? shoulderY + .07 : collarY - (row - 1) / (rows - 2) * (collarY - hemY);
        // Folds hang from the shoulders and deepen toward the hem; the front corners hang lower than the back.
        const fold = Math.pow(v, 1.4);
        radius += .022 * fold * (1 + Math.sin(angle * 9 + 1.3)) + .012 * fold * Math.sin(angle * 4 + .4);
        if (row === rows - 1) y += .025 * Math.sin(angle * 3 + 1) - .09 * (Math.exp(-(((angle - open) / .45) ** 2)) +
          Math.exp(-(((2 * Math.PI - open - angle) / .45) ** 2)));
      }
      vertices.push(cx + Math.sin(angle) * radius, y, cz + Math.cos(angle) * radius);
      // Two stripes across the blanket near its lower edge, and a darker rolled edge at the front.
      const stripe = v > .8 && v < .85 ? .62 : v > .88 && v < .91 ? 1.35 : 1;
      const edge = column < 2 || column > COLUMNS - 2 ? .8 : 1;
      shade.push(stripe * edge * (.94 + .06 * Math.sin(column * 2.7 + row * 1.9)));
    }
  }
  const index = [];
  for (let row = 0; row < rows - 1; row++) for (let column = 0; column < COLUMNS; column++) {
    const a = row * (COLUMNS + 1) + column, b = a + 1, c = a + COLUMNS + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  return {vertices, shade, index, rows, columns: COLUMNS + 1, hemY, collarY};
}

// The blanket for this figure, fitted to how it stands now and carried by its chest bone.
export function fitStoryWrap(figure, colour) {
  const {root, joints} = figure;
  root.updateMatrixWorld(true);
  const rootInverse = inverse.copy(root.matrixWorld).invert();
  const shape = wrapSurface(wornPoints(figure, rootInverse), {
    neck: jointAt(joints.neck, rootInverse), shoulderL: jointAt(joints.upper_armL, rootInverse),
    shoulderR: jointAt(joints.upper_armR, rootInverse), pelvis: jointAt(joints.pelvis, rootInverse)});
  const chest = joints.chest.bone;
  toChest.copy(chest.matrixWorld).invert().multiply(root.matrixWorld);
  const position = new Float32Array(shape.vertices.length), colours = new Float32Array(shape.vertices.length);
  const base = new THREE.Color(STORY_WRAP_COLOURS[colour] ?? STORY_WRAP_COLOURS.grey);
  for (let i = 0; i < shape.vertices.length; i += 3) {
    local.set(shape.vertices[i], shape.vertices[i + 1], shape.vertices[i + 2]).applyMatrix4(toChest);
    position.set([local.x, local.y, local.z], i);
    const tone = shape.shade[i / 3];
    colours.set([base.r * tone, base.g * tone, base.b * tone], i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setIndex(shape.index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide});
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'story-wrap';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false; // the person's root handles distance culling
  chest.add(mesh);
  figure.owned.push(geometry, material);
  return mesh;
}

// Shows the blanket a person's stage asks for (`wrap`, a colour name), fitting it the first time.
export function showStoryWrap(figure, wrap) {
  if (wrap && !figure.wrap) figure.wrap = fitStoryWrap(figure, wrap);
  if (figure.wrap) figure.wrap.visible = !!wrap;
}
