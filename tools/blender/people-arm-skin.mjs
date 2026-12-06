// PEOPLE-ARMS-SKIN: paint the skin, the glove and the wrist leather of a first-person hand file at the atlas size.
//
//   node tools/blender/people-arm-skin.mjs first-person/hands/rook
//
// people-arms.py runs this on each hand file it exports. It reads the person's rebuilt crew body for the skin's
// colour, keeps the colour of the glove and the wrist leather that was matched to that body before, and draws
// everything else in code: one even skin tone with soft darkening where skin meets glove, leather or sleeve, at the
// finger joints and between the fingers, faint nails and a fine grain; plain worn leather for the glove; leather for
// the wrist guard, or Rook's linen wrap. The sleeve's cloth rows and the shape, joints, grips and movements of the hand
// stay as they are.
// The fingertips are given their own place in the picture, so no texel is shared by a fingertip and the forearm.
import {readFileSync, writeFileSync} from 'node:fs';
import {inflateSync, deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join, resolve} from 'node:path';

export const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const SIZE = 1024;
// The atlas the arm builder lays out (people-arms.py PLACES): skin patches for both hands and forearms, the wrist
// leather or bare forearm, the glove, and the sleeve's cloth below row 640.
export const AREAS = {skinRight: 768, wrapBottom: 384, gloveBottom: 640, gloveLeft: 768};
const MARK = 'PEOPLE-ARMS-SKIN';
// Rook wears a cream linen wrap at the wrist, between his rolled sleeve and the glove; every other crew member wears
// a leather guard there.
const LINEN_WRAP = new Set(['rook']);
// The fingertips are packed into the bottom of each skin patch; the forearm keeps the rows above.
const TIP_BAND = 472;

// ---------------------------------------------------------------------------- files

export function readGlb(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw Error('not a GLB file');
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const binStart = 20 + jsonLength;
  const binLength = bytes.readUInt32LE(binStart);
  const bin = Buffer.from(bytes.subarray(binStart + 8, binStart + 8 + binLength));
  return {json, bin};
}

export function writeGlb({json, bin}, replaced = new Map()) {
  // Lay every buffer view out again in its old order; replaced views (pictures) take their new bytes.
  const order = json.bufferViews.map((view, index) => ({view, index}))
    .sort((a, b) => (a.view.byteOffset || 0) - (b.view.byteOffset || 0));
  const parts = [];
  let offset = 0;
  for (const {view, index} of order) {
    const data = replaced.get(index) ?? bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const pad = (4 - offset % 4) % 4;
    if (pad) { parts.push(Buffer.alloc(pad)); offset += pad; }
    view.byteOffset = offset;
    view.byteLength = data.length;
    parts.push(Buffer.from(data));
    offset += data.length;
  }
  const pad = (4 - offset % 4) % 4;
  if (pad) parts.push(Buffer.alloc(pad));
  const binary = Buffer.concat(parts);
  json.buffers[0].byteLength = binary.length;
  let text = Buffer.from(JSON.stringify(json), 'utf8');
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 0x20)]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + text.length + 8 + binary.length, 8);
  const chunk = (data, type) => { const head = Buffer.alloc(8); head.writeUInt32LE(data.length, 0); head.write(type, 4, 'ascii'); return head; };
  return Buffer.concat([header, chunk(text, 'JSON'), text, chunk(binary, 'BIN\0'), binary]);
}

const COMPONENTS = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};
const TYPES = {5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array};
export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  if (view.byteStride) throw Error('interleaved accessors are not expected in a hand file');
  const Type = TYPES[a.componentType], n = COMPONENTS[a.type];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0);
  const copy = new Type(a.count * n);
  new Uint8Array(copy.buffer).set(glb.bin.subarray(start, start + copy.byteLength));
  let values = copy;
  if (a.normalized && Type !== Float32Array) {
    const max = Type === Uint8Array ? 255 : 65535;
    values = Float32Array.from(copy, v => v / max);
  }
  return {values, n, count: a.count, start, Type};
}

export function imageBytes(glb, image) {
  const view = glb.json.bufferViews[image.bufferView];
  return glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
}

export function decodePng(png) {
  if (png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('not a PNG picture');
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20), depth = png[24], colour = png[25];
  const channels = {0: 1, 2: 3, 4: 2, 6: 4}[colour];
  if (depth !== 8 || !channels || png[28] !== 0) throw Error(`unsupported PNG (depth ${depth}, colour ${colour})`);
  const parts = [];
  for (let offset = 8; offset < png.length;) {
    const size = png.readUInt32BE(offset), type = png.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') parts.push(png.subarray(offset + 8, offset + 8 + size));
    offset += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = width * channels;
  const pixels = new Uint8Array(height * stride);
  let input = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[input++], row = y * stride, above = row - stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? pixels[row + x - channels] : 0;
      const up = y ? pixels[above + x] : 0;
      const upLeft = y && x >= channels ? pixels[above + x - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - upLeft);
        predictor = a <= b && a <= c ? left : b <= c ? up : upLeft;
      } else if (filter !== 0) throw Error('unsupported PNG filter ' + filter);
      pixels[row + x] = (raw[input++] + predictor) & 255;
    }
  }
  // Always hand back three channels.
  if (channels === 3) return {width, height, rgb: pixels};
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++)
    rgb[i * 3 + c] = pixels[i * channels + (channels >= 3 ? c : 0)];
  return {width, height, rgb};
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function encodePng(width, height, rgb) {
  // Each row takes whichever of the five filters leaves the smallest sum, as most encoders do.
  const stride = width * 3, raw = Buffer.alloc(height * (stride + 1)), trial = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const row = y * stride, above = row - stride;
    let best = null, bestSum = Infinity, bestFilter = 0;
    for (let filter = 0; filter <= 4; filter++) {
      let sum = 0;
      for (let x = 0; x < stride; x++) {
        const v = rgb[row + x], left = x >= 3 ? rgb[row + x - 3] : 0, up = y ? rgb[above + x] : 0;
        const upLeft = y && x >= 3 ? rgb[above + x - 3] : 0;
        let p = 0;
        if (filter === 1) p = left; else if (filter === 2) p = up; else if (filter === 3) p = (left + up) >> 1;
        else if (filter === 4) { const q = left + up - upLeft, a = Math.abs(q - left), b = Math.abs(q - up), c = Math.abs(q - upLeft); p = a <= b && a <= c ? left : b <= c ? up : upLeft; }
        const d = (v - p) & 255; trial[x] = d; sum += d < 128 ? d : 256 - d;
      }
      if (sum < bestSum) { bestSum = sum; bestFilter = filter; best = Uint8Array.from(trial); }
    }
    raw[y * (stride + 1)] = bestFilter;
    raw.set(best, y * (stride + 1) + 1);
  }
  const chunk = (type, data) => {
    const head = Buffer.alloc(8); head.writeUInt32LE(0); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'ascii');
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])));
    return Buffer.concat([head, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------- small maths

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => mul(a, 1 / Math.max(len(a), 1e-12));
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function invert4(m) {
  // Column-major 4 by 4, as glTF stores it.
  const inv = new Float64Array(16);
  inv[0] = m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10];
  inv[4] = -m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10];
  inv[8] = m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9];
  inv[12] = -m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9];
  inv[1] = -m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10];
  inv[5] = m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10];
  inv[9] = -m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9];
  inv[13] = m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9];
  inv[2] = m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6];
  inv[6] = -m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6];
  inv[10] = m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5];
  inv[14] = -m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5];
  inv[3] = -m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6];
  inv[7] = m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6];
  inv[11] = -m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5];
  inv[15] = m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  return inv.map(v => v / det);
}

// Value noise from a fixed hash: the same file gives the same picture on every run.
function hash3(x, y, z, seed) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise3(p, cell, seed) {
  const x = p[0] / cell, y = p[1] / cell, z = p[2] / cell;
  const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
  const fx = x - x0, fy = y - y0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
  let total = 0;
  for (let k = 0; k < 8; k++) {
    const dx = k & 1, dy = (k >> 1) & 1, dz = (k >> 2) & 1;
    total += hash3(x0 + dx, y0 + dy, z0 + dz, seed) * (dx ? sx : 1 - sx) * (dy ? sy : 1 - sy) * (dz ? sz : 1 - sz);
  }
  return total * 2 - 1;
}
const noise2 = (x, y, cell, seed) => noise3([x, y, 0], cell, seed);

// ---------------------------------------------------------------------------- the hand file

export function handMesh(glb) {
  const nodeIndex = glb.json.nodes.findIndex(node => node.skin !== undefined && node.mesh !== undefined);
  if (nodeIndex < 0) throw Error('the hand file has no skinned mesh');
  const node = glb.json.nodes[nodeIndex], mesh = glb.json.meshes[node.mesh];
  if (mesh.primitives.length !== 1) throw Error('a hand file draws one primitive');
  const prim = mesh.primitives[0], at = name => accessor(glb, prim.attributes[name]);
  const skin = glb.json.skins[node.skin];
  const names = skin.joints.map(j => glb.json.nodes[j].name);
  const ibm = accessor(glb, skin.inverseBindMatrices).values;
  const joints = {};
  names.forEach((name, i) => { const inv = invert4(ibm.subarray(i * 16, i * 16 + 16)); joints[name] = [inv[12], inv[13], inv[14]]; });
  return {node, nodeIndex, prim, person: node.extras?.crewPhoto, joints, names,
    P: at('POSITION'), N: at('NORMAL'), UV: at('TEXCOORD_0'), J: at('JOINTS_0'), W: at('WEIGHTS_0'),
    I: accessor(glb, prim.indices).values, material: glb.json.materials[prim.material]};
}

const DIGITS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
// Which surface a triangle wears, read from where its picture lies.
export function surfaceOf(u, v) {
  const x = u * SIZE, y = v * SIZE;
  if (y >= AREAS.gloveBottom) return 'cloth';
  if (x < AREAS.skinRight) return 'skin';
  if (y < AREAS.wrapBottom) return 'wrap';
  return 'glove';
}

// Per triangle: its surface, its side and whether it lies on the fingers or the forearm.
export function triangles(hand) {
  const {P, UV, I, joints} = hand, count = I.length / 3, out = [];
  const knuckles = side => ['index', 'middle', 'ring', 'pinky'].map(d => joints[`finger_${d}_0_${side}`]);
  const frames = {};
  for (const side of ['L', 'R']) {
    const wrist = joints['wrist_' + side];
    const k = knuckles(side).reduce((s, p) => add(s, mul(p, .25)), [0, 0, 0]);
    frames[side] = {wrist, ahead: unit(sub(k, wrist))};
  }
  for (let t = 0; t < count; t++) {
    const ids = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
    const c = ids.reduce((s, i) => add(s, [P.values[i * 3], P.values[i * 3 + 1], P.values[i * 3 + 2]]), [0, 0, 0]).map(v => v / 3);
    const u = (UV.values[ids[0] * 2] + UV.values[ids[1] * 2] + UV.values[ids[2] * 2]) / 3;
    const v = (UV.values[ids[0] * 2 + 1] + UV.values[ids[1] * 2 + 1] + UV.values[ids[2] * 2 + 1]) / 3;
    const side = len(sub(c, joints.wrist_R)) < len(sub(c, joints.wrist_L)) ? 'R' : 'L';
    const along = dot(sub(c, frames[side].wrist), frames[side].ahead);
    out.push({ids, side, surface: surfaceOf(u, v), part: along < -.025 ? 'forearm' : 'hand'});
  }
  return out;
}

// Pieces of skin in the picture: triangles joined by a shared corner. A piece with any triangle on the forearm
// is forearm skin (the skin just short of the wrist belongs to the forearm's piece); the rest are fingertips.
// Returns each skin corner's piece ('forearm' or 'hand') and the root that names its piece.
export function skinPieces(tris) {
  const parent = new Map(), find = i => { while (parent.get(i) !== i) { parent.set(i, parent.get(parent.get(i))); i = parent.get(i); } return i; };
  const unite = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  const skin = tris.filter(tri => tri.surface === 'skin');
  for (const tri of skin) for (const i of tri.ids) if (!parent.has(i)) parent.set(i, i);
  for (const tri of skin) { unite(tri.ids[0], tri.ids[1]); unite(tri.ids[1], tri.ids[2]); }
  const votes = new Map();
  for (const tri of skin) { const r = find(tri.ids[0]), v = votes.get(r) ?? [0, 0]; v[tri.part === 'forearm' ? 1 : 0]++; votes.set(r, v); }
  const role = new Map();
  for (const i of parent.keys()) { const v = votes.get(find(i)); role.set(i, v[1] > 0 ? 'forearm' : 'hand'); }
  return {role, find};
}

// Give the fingertip skin its own rows at the bottom of each skin patch and keep the forearm skin above them.
export function separateFingertips(hand, tris) {
  const {UV} = hand, uv = UV.values;
  const {role, find} = skinPieces(tris);
  const islands = new Map();
  for (const i of role.keys()) {
    if (role.get(i) !== 'hand') continue;
    const r = find(i);
    if (!islands.has(r)) islands.set(r, {members: [], box: [Infinity, Infinity, -Infinity, -Infinity]});
    const island = islands.get(r), x = uv[i * 2] * SIZE, y = uv[i * 2 + 1] * SIZE;
    island.members.push(i);
    island.box = [Math.min(island.box[0], x), Math.min(island.box[1], y), Math.max(island.box[2], x), Math.max(island.box[3], y)];
  }
  // Fingertips: shelf-pack each patch's islands below the forearm, six texels apart. The forearm keeps as many
  // rows as the fingertips leave.
  const patches = [[0, 384], [384, AREAS.skinRight]], gutter = 6;
  const pack = band => {
    const moves = [];
    for (const [left, right] of patches) {
      const mine = [...islands.values()].filter(is => (is.box[0] + is.box[2]) / 2 >= left && (is.box[0] + is.box[2]) / 2 < right)
        .sort((a, b) => (b.box[3] - b.box[1]) - (a.box[3] - a.box[1]));
      let x = left + gutter, y = band + gutter, shelf = 0;
      for (const island of mine) {
        const w = island.box[2] - island.box[0], h = island.box[3] - island.box[1];
        if (x + w > right - gutter) { x = left + gutter; y += shelf + gutter; shelf = 0; }
        if (y + h > AREAS.gloveBottom - gutter) return null;
        moves.push([island, x - island.box[0], y - island.box[1]]);
        x += Math.ceil(w) + gutter; shelf = Math.max(shelf, Math.ceil(h));
      }
    }
    return moves;
  };
  let band = TIP_BAND, moves = pack(band);
  while (!moves && band > 320) moves = pack(band -= 16);
  if (!moves) throw Error('the fingertips do not fit below the forearm');
  const squeeze = band / AREAS.gloveBottom;
  for (const [i, part] of role) if (part === 'forearm') uv[i * 2 + 1] *= squeeze;
  for (const [island, dx, dy] of moves) for (const i of island.members) { uv[i * 2] += dx / SIZE; uv[i * 2 + 1] += dy / SIZE; }
  return {islands: islands.size, band};
}

// Where each texel lies on the arm: the triangle that owns it and its place inside that triangle.
export function rasterize(hand, tris, keep) {
  const {UV, P, N} = hand, uv = UV.values;
  const owner = new Int32Array(SIZE * SIZE).fill(-1), bary = new Float32Array(SIZE * SIZE * 3);
  const passes = [0, 1.6];   // inside first, then a margin of 1.6 texels round every triangle
  for (const margin of passes) {
    tris.forEach((tri, t) => {
      if (!keep(tri)) return;
      const q = tri.ids.map(i => [uv[i * 2] * SIZE - .5, uv[i * 2 + 1] * SIZE - .5]);
      const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      if (Math.abs(area) < 1e-9) return;
      const edges = [[1, 2], [2, 0], [0, 1]].map(([a, b]) => ({a: q[a], b: q[b], l: Math.hypot(q[b][0] - q[a][0], q[b][1] - q[a][1])}));
      const x0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]) - margin)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]) + margin));
      const y0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]) - margin)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1]) + margin));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = y * SIZE + x;
        if (margin && owner[k] >= 0) continue;
        const w = edges.map(({a, b}) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area);
        if (margin) { if (edges.some((e, i) => w[i] * Math.abs(area) / e.l < -margin)) continue; }
        else if (w.some(v => v < 0)) continue;
        owner[k] = t;
        bary[k * 3] = w[0]; bary[k * 3 + 1] = w[1]; bary[k * 3 + 2] = w[2];
      }
    });
  }
  const point = k => {
    const tri = tris[owner[k]], w = [bary[k * 3], bary[k * 3 + 1], bary[k * 3 + 2]];
    const p = [0, 0, 0], n = [0, 0, 0];
    tri.ids.forEach((i, j) => { for (let c = 0; c < 3; c++) { p[c] += P.values[i * 3 + c] * w[j]; n[c] += N.values[i * 3 + c] * w[j]; } });
    return {p, n: unit(n), tri};
  };
  return {owner, point};
}

// The fingers' last bones: where each fingertip ends, how thick it is and which way its nail faces.
function fingertips(hand) {
  const {P, J, W, joints, names} = hand, out = {};
  for (const side of ['L', 'R']) {
    const dorsals = [];
    for (const digit of DIGITS) {
      const j1 = joints[`finger_${digit}_1_${side}`], j2 = joints[`finger_${digit}_2_${side}`];
      const bone = names.indexOf(`finger_${digit}_2_${side}`);
      const pts = [];
      for (let i = 0; i < P.count; i++) for (let s = 0; s < 4; s++)
        if (J.values[i * 4 + s] === bone && W.values[i * 4 + s] > .5) pts.push([P.values[i * 3], P.values[i * 3 + 1], P.values[i * 3 + 2]]);
      const a = unit(sub(j2, j1));
      const reach = pts.map(p => dot(sub(p, j2), a)), far = Math.max(...reach);
      const tipPts = pts.filter((p, i) => reach[i] >= far - .002);
      const tip = tipPts.reduce((s, p) => add(s, mul(p, 1 / tipPts.length)), [0, 0, 0]);
      const b = unit(sub(tip, j2)), length = len(sub(tip, j2));
      const radial = pts.map(p => { const d = sub(p, j2); return len(sub(d, mul(b, dot(d, b)))); }).sort((x, y) => x - y);
      const radius = radial[Math.floor(radial.length * .6)] || .007;
      const bend = sub(a, mul(b, dot(a, b)));
      out[digit + side] = {digit, side, j2, tip, b, length, radius, dorsal: len(bend) > .06 ? unit(bend) : null};
      if (out[digit + side].dorsal) dorsals.push(out[digit + side].dorsal);
    }
    const mean = unit(dorsals.reduce((s, d) => add(s, d), [0, 0, 0]));
    for (const digit of DIGITS) { const f = out[digit + side]; f.dorsal ??= unit(sub(mean, mul(f.b, dot(mean, f.b)))); f.dorsal = unit(sub(f.dorsal, mul(f.b, dot(f.dorsal, f.b)))); }
  }
  return out;
}

// The nearest fingertip to a place on the hand, within reach of its last bone.
function nearestFinger(tips, p, side) {
  let finger = null, best = Infinity;
  for (const digit of DIGITS) {
    const f = tips[digit + side], s = segment(p, f.j2, f.tip);
    if (s.d < best && s.d < f.radius * 2.4) { best = s.d; finger = {f, ...s}; }
  }
  return finger;
}

// Each fingerless glove ends in one clean ring round each finger. The model's glove and skin faces meet in a
// zigzag across the last bone; the ring sits just past the furthest corner of the glove's own faces on that finger
// (as a fraction of the last bone, from its joint to the tip), and the skin faces short of it are drawn as leather.
export function gloveCuffs(hand, tris) {
  const {P, J, W, names} = hand, tips = fingertips(hand), most = {};
  const finger = new Map();
  for (const digit of DIGITS) for (const side of ['L', 'R']) for (const bone of [1, 2])
    finger.set(names.indexOf(`finger_${digit}_${bone}_${side}`), digit + side);
  const dominant = i => { let best = -1, weight = 0; for (let s = 0; s < 4; s++) if (W.values[i * 4 + s] > weight) { weight = W.values[i * 4 + s]; best = J.values[i * 4 + s]; } return best; };
  for (const tri of tris) if (tri.surface === 'glove') for (const i of tri.ids) {
    const key = finger.get(dominant(i));
    if (!key) continue;
    const f = tips[key], t = dot(sub([P.values[i * 3], P.values[i * 3 + 1], P.values[i * 3 + 2]], f.j2), f.b) / f.length;
    most[key] = Math.max(most[key] ?? -Infinity, t);
  }
  const cuff = {};
  for (const key of Object.keys(tips)) cuff[key] = clamp((most[key] ?? 0) + .02, -.2, .7);
  return {tips, cuff};
}

// How far past its glove's ring a place on a fingertip lies, in metres along the finger (below zero: under the
// glove). A fingertip face that lies on no finger is all glove.
function pastCuff(tips, cuff, p, side) {
  const finger = nearestFinger(tips, p, side);
  if (!finger) return {finger: null, past: -Infinity};
  const {f} = finger, t = dot(sub(p, f.j2), f.b) / f.length;
  return {finger, t, past: (t - cuff[f.digit + f.side]) * f.length};
}
const leatherOf = past => 1 - smooth(past, -.0003, .0009);

// For every texel of a skin face: how much of it the glove's leather covers (0 bare skin, 1 leather). Only the
// fingertip pieces are covered; the forearm skin stays bare.
export function fingertipLeather(hand, tris, raster) {
  const {role} = skinPieces(tris), {tips, cuff} = gloveCuffs(hand, tris), out = new Float32Array(SIZE * SIZE);
  for (let k = 0; k < out.length; k++) {
    if (raster.owner[k] < 0) continue;
    const {p, tri} = raster.point(k);
    if (tri.surface !== 'skin' || role.get(tri.ids[0]) !== 'hand') continue;
    out[k] = leatherOf(pastCuff(tips, cuff, p, tri.side).past);
  }
  return out;
}

function segment(p, a, b) {
  const ab = sub(b, a), t = clamp(dot(sub(p, a), ab) / Math.max(dot(ab, ab), 1e-12));
  return {t, d: len(sub(p, add(a, mul(ab, t))))};
}

// ---------------------------------------------------------------------------- colours

const srgbToLinear = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
const linearToSrgb = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);

export function registration(person) {
  return JSON.parse(readFileSync(join(ROOT, 'tools/blender/people-arm-colours.json'), 'utf8')).people[person];
}

export function crewBody(person, reg, root = ROOT) {
  const path = `public/assets/models/wasteland/crew/${person}.glb`;
  let bytes = readFileSync(join(root, path));
  const sha = b => createHash('sha256').update(b).digest('hex');
  if (sha(bytes) !== reg.bodySha256) {
    const source = JSON.parse(readFileSync(join(root, 'tools/blender/people-arm-colours.json'), 'utf8')).bodySource;
    bytes = execFileSync('git', ['show', `${source}:${path}`], {cwd: root, maxBuffer: 64e6});
    if (sha(bytes) !== reg.bodySha256) throw Error(`${person}: the crew body differs from the reviewed body`);
  }
  return bytes;
}

// The rebuilt body's skin: the mean colour its own picture shows over the photographed bare skin
// (the `skin` box on the crew photograph), on the faces of the near body that look towards the camera.
export function bodySkin(person, reg = registration(person), root = ROOT) {
  const glb = readGlb(crewBody(person, reg, root));
  const scale = reg.height / (reg.sole - reg.crown), [left, top, right, bottom] = reg.regions.skin;
  const near = glb.json.nodes.find(n => n.mesh !== undefined && n.extras?.lod === 'near');
  if (!near) throw Error(person + ': no near body');
  const sum = [0, 0, 0]; let weight = 0;
  for (const prim of glb.json.meshes[near.mesh].primitives) {
    const material = glb.json.materials[prim.material], texture = material.pbrMetallicRoughness?.baseColorTexture;
    if (!texture) continue;
    const picture = decodePng(imageBytes(glb, glb.json.images[glb.json.textures[texture.index].source]));
    const P = accessor(glb, prim.attributes.POSITION).values, N = accessor(glb, prim.attributes.NORMAL).values;
    const UV = accessor(glb, prim.attributes.TEXCOORD_0).values, I = accessor(glb, prim.indices).values;
    for (let t = 0; t < I.length; t += 3) {
      const ids = [I[t], I[t + 1], I[t + 2]];
      if (ids.some(i => N[i * 3 + 2] <= .1)) continue;
      const cx = ids.reduce((s, i) => s + P[i * 3], 0) / 3, cy = ids.reduce((s, i) => s + P[i * 3 + 1], 0) / 3;
      const px = reg.center + cx / scale, py = reg.sole - cy / scale;
      if (px < left || px >= right || py < top || py >= bottom) continue;
      const area = Math.abs((P[ids[1]*3]-P[ids[0]*3])*(P[ids[2]*3+1]-P[ids[0]*3+1])-(P[ids[2]*3]-P[ids[0]*3])*(P[ids[1]*3+1]-P[ids[0]*3+1]));
      // Read the picture at nine places inside the triangle.
      for (const [a, b] of [[1/3,1/3],[.6,.2],[.2,.6],[.2,.2],[.45,.45],[.1,.45],[.45,.1],[.7,.15],[.15,.7]]) {
        const w = [1 - a - b, a, b];
        const u = ids.reduce((s, i, j) => s + UV[i * 2] * w[j], 0), v = ids.reduce((s, i, j) => s + UV[i * 2 + 1] * w[j], 0);
        const x = clamp(Math.floor(u * picture.width), 0, picture.width - 1), y = clamp(Math.floor(v * picture.height), 0, picture.height - 1);
        for (let c = 0; c < 3; c++) sum[c] += picture.rgb[(y * picture.width + x) * 3 + c] * area;
        weight += area;
      }
    }
  }
  if (!weight) throw Error(person + ': no body faces inside the photographed skin box');
  return sum.map(v => v / weight);
}

// The skin colour the hand's picture should hold so that it matches the body in the same game light.
export function skinTarget(person, reg = registration(person), root = ROOT) {
  const body = bodySkin(person, reg, root), offset = reg.sameLightOffset?.skin ?? [0, 0, 0];
  return body.map((v, c) => clamp(v + offset[c], 0, 255));
}

// ---------------------------------------------------------------------------- painting

function meanOver(rgb, mask) {
  const sum = [0, 0, 0]; let n = 0;
  for (let k = 0; k < mask.length; k++) if (mask[k]) { for (let c = 0; c < 3; c++) sum[c] += rgb[k * 3 + c]; n++; }
  return n ? sum.map(v => v / n) : null;
}

export function paint(bytes, {root = ROOT, log = () => {}} = {}) {
  const glb = readGlb(bytes), hand = handMesh(glb), person = hand.person;
  if (!person) throw Error('the hand file does not name its crew member');
  if (hand.material.extras?.armSkin === MARK) throw Error(person + ': this hand file is already painted');
  const reg = registration(person);
  const images = hand.material;
  const textureImage = info => glb.json.images[glb.json.textures[info.index].source];
  const colourImage = textureImage(images.pbrMetallicRoughness.baseColorTexture);
  const reliefImage = textureImage(images.normalTexture), finishImage = textureImage(images.pbrMetallicRoughness.metallicRoughnessTexture);
  const picture = decodePng(imageBytes(glb, colourImage)).rgb, before = Uint8Array.from(picture);
  const relief = decodePng(imageBytes(glb, reliefImage)).rgb, finish = decodePng(imageBytes(glb, finishImage)).rgb;
  let tris = triangles(hand);
  // The colours matched to the body before: the visible mean of the glove and of each wrist piece today.
  const own = surface => { const m = rasterize(hand, tris, tri => tri.surface === surface); return m.owner; };
  const keepMean = (owner, x0, x1, y0, y1) => {
    const mask = new Uint8Array(SIZE * SIZE);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (owner[y * SIZE + x] >= 0) mask[y * SIZE + x] = 1;
    return meanOver(before, mask);
  };
  const gloveOwner = own('glove'), wrapOwner = own('wrap');
  const gloveMask = gloveOwner.map(t => t >= 0 ? 1 : 0), wrapMask = wrapOwner.map(t => t >= 0 ? 1 : 0);
  const gloveMean = keepMean(gloveOwner, 768, 1024, 384, 640);
  const wrapMeans = {L: keepMean(wrapOwner, 768, 1024, 0, 192), R: keepMean(wrapOwner, 768, 1024, 192, 384)};
  const islands = separateFingertips(hand, tris).islands;
  // Write the moved picture places back into the file.
  const uvStart = hand.UV.start;
  Buffer.from(hand.UV.values.buffer).copy(glb.bin, uvStart);
  const uvAccessor = glb.json.accessors[hand.prim.attributes.TEXCOORD_0];
  if (uvAccessor.min || uvAccessor.max) {
    const u = hand.UV.values; let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
    for (let i = 0; i < u.length; i += 2) { mn = [Math.min(mn[0], u[i]), Math.min(mn[1], u[i + 1])]; mx = [Math.max(mx[0], u[i]), Math.max(mx[1], u[i + 1])]; }
    uvAccessor.min = mn; uvAccessor.max = mx;
  }
  tris = triangles(hand);
  const isSkin = tri => tri.surface === 'skin';
  const raster = rasterize(hand, tris, isSkin);
  const {tips, cuff} = gloveCuffs(hand, tris), {role} = skinPieces(tris);
  const onFingertip = tri => tri.surface === 'skin' && role.get(tri.ids[0]) === 'hand';
  // Where skin meets glove, leather or sleeve: the outline of the skin, an edge that only one skin triangle uses
  // (corners split for the picture count as one by their place), for the soft contact shade.
  const borders = {L: [], R: []};
  const place = i => [hand.P.values[i * 3], hand.P.values[i * 3 + 1], hand.P.values[i * 3 + 2]];
  const key = i => place(i).map(v => Math.round(v * 1e5)).join(',');
  const edgeUse = new Map();
  for (const tri of tris) if (isSkin(tri)) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const ka = key(tri.ids[a]), kb = key(tri.ids[b]), k = ka < kb ? ka + '|' + kb : kb + '|' + ka;
    const e = edgeUse.get(k) ?? {n: 0, a: place(tri.ids[a]), b: place(tri.ids[b]), side: tri.side};
    e.n++; edgeUse.set(k, e);
  }
  for (const e of edgeUse.values()) if (e.n === 1) borders[e.side].push(e);
  const target = skinTarget(person, reg, root).map(srgbToLinear);
  const skinMask = new Uint8Array(SIZE * SIZE);
  const linear = new Float32Array(SIZE * SIZE * 3);
  const isNail = new Float32Array(SIZE * SIZE);
  // The glove's leather over the skin faces short of each finger's ring: how much, and its own light and dark.
  const leather = new Float32Array(SIZE * SIZE), leatherLight = new Float32Array(SIZE * SIZE);
  // Pores and fine lines: a small height for the light to catch, so the skin does not read as plastic.
  const pores = new Float32Array(SIZE * SIZE).fill(NaN);
  const area = (x, y) => x < AREAS.skinRight && y < AREAS.gloveBottom;
  for (let y = 0; y < AREAS.gloveBottom; y++) for (let x = 0; x < SIZE; x++) {
    const k = y * SIZE + x;
    if (!area(x, y) || raster.owner[k] < 0) continue;
    const {p, n, tri} = raster.point(k);
    let shade = 1, nail = 0, warm = 0;
    // A broad, faint warmth that comes and goes over the skin, as blood does under it.
    const flush = noise3(p, .028, 15);
    // Soft darkening where the skin goes under glove, leather or cloth. On a fingertip the glove ends at its ring.
    const tip = onFingertip(tri), cuffPlace = tip ? pastCuff(tips, cuff, p, tri.side) : null;
    let near = tip ? Math.max(0, cuffPlace.past) : Infinity;
    if (!tip) for (const e of borders[tri.side]) {
      const da = e.a[0] - p[0], db = e.b[0] - p[0];
      if ((da > .03 && db > .03) || (da < -.03 && db < -.03)) continue;
      const d = segment(p, e.a, e.b).d;
      if (d < near) near = d;
    }
    shade *= 1 - .17 * Math.exp(-((near / .0065) ** 2));
    // Fingertips: the crease at the last joint, the shade between fingers, the nail and the warmer pad.
    const finger = nearestFinger(tips, p, tri.side);
    if (finger) {
      const {f, t} = finger, d = sub(p, add(f.j2, mul(f.b, t * f.length)));
      const across = unit(cross(f.b, f.dorsal)), lateral = dot(d, across) / f.radius, up = dot(n, f.dorsal);
      shade *= 1 - .11 * Math.exp(-(((t * f.length) / .0018) ** 2));
      for (const digit of DIGITS) {
        const g = tips[digit + tri.side];
        if (g === f) continue;
        const other = segment(p, g.j2, g.tip).d - g.radius;
        shade *= 1 - .13 * Math.exp(-((Math.max(0, other) / .0035) ** 2));
      }
      const ring = cuff[f.digit + f.side], nailFrom = Math.max(.40, ring + .06);
      nail = smooth(t, nailFrom, nailFrom + .10) * (1 - smooth(t, .92, 1.0)) * (1 - smooth(Math.abs(lateral), .45, .68)) * smooth(up, .30, .62);
      warm = smooth(-up, .1, .6) * smooth(t, .45, .85);
    }
    // Skin grain: fine and faint, with a broader, gentler unevenness.
    const grain = .022 * noise3(p, .0006, 11) + .012 * noise3(p, .0021, 12) + .028 * noise3(p, .007, 13) +
      .014 * (hash3(x, y, 0, 14) * 2 - 1);
    for (let c = 0; c < 3; c++) {
      let v = target[c] * shade * (1 + grain);
      v *= 1 + warm * [.05, -.01, -.03][c] + flush * [.04, -.01, -.02][c];
      const nailColour = target[c] * (1 + grain * .4) * [1.16, 1.07, 1.06][c];
      v = v * (1 - .5 * nail) + nailColour * .5 * nail;
      linear[k * 3 + c] = v;
    }
    if (tip) {
      const past = cuffPlace.past;
      leather[k] = leatherOf(past);
      // Pebble grain and wear like the glove's fingers, a dark clean edge at the ring and a paler worn band below it.
      leatherLight[k] = 1 + .05 * noise3(p, .0012, 41) + .03 * noise3(p, .004, 42) + .012 * (hash3(x, y, 0, 43) * 2 - 1) -
        .30 * Math.exp(-(((past + .0005) / .00045) ** 2)) + .10 * Math.exp(-(((past + .0016) / .0006) ** 2));
      nail *= 1 - leather[k];
    }
    isNail[k] = nail;
    pores[k] = (.6 * noise3(p, .00045, 16) + .4 * (hash3(x, y, 0, 17) * 2 - 1)) * (1 - nail);
    skinMask[k] = 1;
  }
  // Hold the skin's mean at the body's colour.
  const mean = [0, 0, 0]; let count = 0;
  for (let k = 0; k < skinMask.length; k++) if (skinMask[k]) { const bare = 1 - leather[k]; for (let c = 0; c < 3; c++) mean[c] += linear[k * 3 + c] * bare; count += bare; }
  const gain = mean.map((v, c) => target[c] / (v / count));
  const out = Uint8Array.from(before);
  for (let y = 0; y < AREAS.gloveBottom; y++) for (let x = 0; x < SIZE; x++) {
    const k = y * SIZE + x;
    if (!area(x, y)) continue;
    for (let c = 0; c < 3; c++) {
      const v = skinMask[k] ? linear[k * 3 + c] * gain[c] : target[c];
      out[k * 3 + c] = Math.round(clamp(linearToSrgb(v), 0, 255));
    }
  }
  paintGlove(out, gloveMean, gloveMask);
  if (LINEN_WRAP.has(person)) paintLinen(out, hand, tris, tips, wrapMeans, wrapMask);
  else paintWrap(out, wrapMeans, person, wrapMask, before);
  // The leather at the fingertips takes the colour the glove's own fingers show in its picture.
  const onFingerBone = tris.map(tri => tri.surface === 'glove' && tri.ids.some(i => {
    for (let s = 0; s < 4; s++) if (hand.W.values[i * 4 + s] > .5 && /^finger_[a-z]+_[12]_/.test(hand.names[hand.J.values[i * 4 + s]])) return true;
    return false;
  }));
  const fingerGlove = meanOver(out, gloveOwner.map(t => t >= 0 && onFingerBone[t] ? 1 : 0)) ?? gloveMean;
  const fingerLeather = fingerGlove.map(srgbToLinear);
  for (let y = 0; y < AREAS.gloveBottom; y++) for (let x = 0; x < AREAS.skinRight; x++) {
    const k = y * SIZE + x, l = leather[k];
    if (!l) continue;
    for (let c = 0; c < 3; c++) {
      const v = linear[k * 3 + c] * gain[c] * (1 - l) + fingerLeather[c] * leatherLight[k] * l;
      out[k * 3 + c] = Math.round(clamp(linearToSrgb(v), 0, 255));
    }
  }
  // Relief and finish from the new picture, as the arm builder derives them, for the rows above the cloth.
  const newRelief = Uint8Array.from(relief), newFinish = Uint8Array.from(finish);
  deriveRelief(out, newRelief, pores);
  for (let y = 0; y < AREAS.gloveBottom; y++) for (let x = 0; x < SIZE; x++) {
    const k = y * SIZE + x;
    if (area(x, y)) {
      const r = Math.round(255 * (.80 - .18 * isNail[k] - .10 * leather[k]));
      if (person === 'jax') { newFinish[k * 3] = r; newFinish[k * 3 + 1] = r; newFinish[k * 3 + 2] = 0; }
      else newFinish[k * 3] = newFinish[k * 3 + 1] = newFinish[k * 3 + 2] = r;
    }
  }
  deriveGloveFinish(out, newFinish, person);
  const replaced = new Map([[colourImage.bufferView, encodePng(SIZE, SIZE, out)],
    [reliefImage.bufferView, encodePng(SIZE, SIZE, newRelief)], [finishImage.bufferView, encodePng(SIZE, SIZE, newFinish)]]);
  hand.material.extras = {...(hand.material.extras || {}), armSkin: MARK};
  log(`${person}: ${islands} fingertip islands moved; skin ${target.map(v => Math.round(linearToSrgb(v))).join(',')}; ` +
    `glove ${gloveMean.map(Math.round).join(',')} (fingers ${fingerGlove.map(Math.round).join(',')}); ` +
    `rings ${DIGITS.map(d => cuff[d + 'R'].toFixed(2)).join(',')}; ` +
    `wrap L ${wrapMeans.L?.map(Math.round).join(',')} R ${wrapMeans.R?.map(Math.round).join(',')}`);
  return writeGlb(glb, replaced);
}

// Plain worn leather: pebble grain, creases over the knuckles and at the wrist, paler wear on the palm, the knuckle
// tops and the fingers, a turned hem and a row of stitches at the cuff. Left half: back of the hand; right: palm.
function paintGlove(out, mean, mask) {
  const x0 = AREAS.gloveLeft, y0 = AREAS.wrapBottom, w = SIZE - x0, h = AREAS.gloveBottom - y0;
  const values = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const half = x < w / 2 ? 0 : 1, u = (x % (w / 2)) / (w / 2 - 1), v = y / (h - 1);
    // The fingers all read the top rows of the patch (v near .97): keep those rows even across.
    const fingerRows = smooth(v, .90, .95);
    const pebble = .07 * noise2(x, y, 1.6, 21) + .05 * noise2(x, y, 4, 22);
    const mottle = .14 * noise2(x, y, 13, 23) + .10 * noise2(x, y, 34, 24);
    let L = 1 + (pebble + mottle) * (1 - .8 * fingerRows) + .03 * noise2(x, 0, 9, 25) * fingerRows;
    // Older, darker leather towards the sides of the hand.
    L -= .20 * (1 - smooth(Math.min(u, 1 - u), .0, .16)) * (1 - fingerRows);
    if (!half) {
      // Wear on the knuckle tops and the creases just behind them.
      for (const k of [.26, .44, .60, .76]) {
        L += .20 * Math.exp(-(((u - k) / .065) ** 2) - (((v - .875) / .03) ** 2));
        const wobble = .008 * noise2(x, y, 7, 26);
        for (const row of [.815, .845, .905]) L -= .30 * Math.exp(-(((v - row - wobble) / .006) ** 2)) * Math.exp(-(((u - k) / .085) ** 2));
      }
      // Creases where the back of the hand folds as it grips.
      const wobble = .01 * noise2(x, y, 11, 28);
      for (const row of [.46, .62]) L -= .18 * Math.exp(-(((v - row - .05 * Math.sin(u * 5) - wobble) / .007) ** 2)) * smooth(u, .2, .35) * (1 - smooth(u, .75, .9));
      // A back seam with its stitches.
      const seamAt = .14 + .07 * Math.cos((v - .10) * Math.PI);
      L -= .22 * Math.exp(-(((u - seamAt) / .012) ** 2)) * (1 - fingerRows);
      L += .14 * Math.exp(-(((u - seamAt - .024) / .008) ** 2)) * (Math.cos(y * .55) > .2) * (1 - fingerRows);
    } else {
      // Palm: paler where it grips, with the creases of a flexed hand.
      L += .18 * Math.exp(-(((u - .5) / .28) ** 2) - (((v - .62) / .18) ** 2));
      const wobble = .01 * noise2(x, y, 9, 27);
      L -= .26 * Math.exp(-(((v - .55 - .12 * Math.sin(u * 2.4) - wobble) / .007) ** 2));
      L -= .22 * Math.exp(-(((v - .72 + .05 * u - wobble) / .007) ** 2));
    }
    // Worn, paler fingers.
    L += .12 * fingerRows;
    // The cuff: a turned hem, a dark clean edge and a row of stitches.
    L -= .20 * (1 - smooth(v, .055, .075));
    L -= .25 * Math.exp(-(((v - .075) / .006) ** 2));
    L += .14 * Math.exp(-(((v - .095) / .005) ** 2)) * (Math.cos(x * .62) > .1);
    L -= .14 * Math.exp(-(((v - .20 - .04 * Math.cos(u * 3)) / .010) ** 2));
    values[y * w + x] = L;
  }
  fillWithMean(out, values, x0, y0, w, h, mean, mask);
}

// Leather on the wrist and forearm guard: grain and broad wear, a stitched seam and rivets near each edge,
// and on Jax's right guard the three brass rims of the photograph. The broad light and dark across the tile stay
// as the earlier picture had them (blurred until no enlarged dot remains), so the part of the guard that a camera
// sees keeps the colour that was matched to the body before; the leather is drawn over that.
function paintWrap(out, means, person, mask, before) {
  for (const [side, top] of [['L', 0], ['R', 192]]) {
    if (!means[side]) continue;
    const x0 = AREAS.gloveLeft, w = SIZE - x0, h = 192, values = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = Math.min(x, w - 1 - x);
      let L = 1 + .05 * noise2(x, y + top, 1.7, 31) + .04 * noise2(x, y + top, 5, 32) + .09 * noise2(x, y + top, 16, 33) +
        .06 * noise2(x, y + top, 45, 35);
      L -= .18 * Math.exp(-(((edge - 12) / 2.2) ** 2));
      L += .07 * Math.exp(-(((edge - 15) / 1.4) ** 2)) * (Math.cos(y * .6) > .2);
      L += .30 * Math.exp(-(((edge - 24) / 3) ** 2) - ((((y + 20) % 79 - 39) / 3) ** 2));
      if (person === 'jax' && side === 'R') {
        const row = 275 + (327 - 275) * y / (h - 1);
        const brass = Math.max(...[282, 301, 321].map(r => Math.exp(-(((row - r) / 2.1) ** 2))));
        L = L * (1 - brass) + brass * (1.45 + .04 * noise2(x, y, 3, 34));
      }
      values[y * w + x] = L;
    }
    // The earlier picture's broad colour: a blur over the guard's own texels (three passes of a box 25 texels wide).
    const broad = new Float32Array(w * h * 3), weight = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (top + y) * SIZE + x0 + x;
      if (!mask[k]) continue;
      weight[y * w + x] = 1;
      for (let c = 0; c < 3; c++) broad[(y * w + x) * 3 + c] = srgbToLinear(before[k * 3 + c]);
    }
    const blur = (data, stride) => {
      for (let pass = 0; pass < 3; pass++) for (const across of [true, false]) {
        const copy = Float32Array.from(data), n = across ? w : h, lines = across ? h : w;
        for (let line = 0; line < lines; line++) for (let c = 0; c < stride; c++) {
          let sum = 0;
          const at = i => (across ? line * w + i : i * w + line) * stride + c;
          for (let i = -12; i <= 12; i++) sum += copy[at(clamp(i, 0, n - 1))];
          for (let i = 0; i < n; i++) {
            data[at(i)] = sum / 25;
            sum += copy[at(clamp(i + 13, 0, n - 1))] - copy[at(clamp(i - 12, 0, n - 1))];
          }
        }
      }
    };
    blur(broad, 3); blur(weight, 1);
    const lin = means[side].map(srgbToLinear);
    let total = 0, count = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[(top + y) * SIZE + x0 + x]) { total += values[y * w + x]; count++; }
    const scale = count ? count / total : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, k = (top + y) * SIZE + x0 + x, near = weight[i] > .02;
      for (let c = 0; c < 3; c++) {
        const base = near ? broad[i * 3 + c] / weight[i] : lin[c];
        out[k * 3 + c] = Math.round(clamp(linearToSrgb(base * values[i] * scale), 0, 255));
      }
    }
  }
}

// The line through the middle of the wrap on each side, found as a tube: its direction is the one most nearly at right
// angles to every corner's normal, and its centre the middle of the circle that best fits the corners seen end on.
// It points at the hand, starts level with the wrist, and takes the back of the hand as the first direction round it.
function det3(m) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}
export function forearmFrames(hand, tris, tips) {
  const frames = {}, P = hand.P.values, N = hand.N.values;
  for (const side of ['L', 'R']) {
    const ids = [];
    for (const tri of tris) if (tri.side === side && tri.surface === 'wrap') ids.push(...tri.ids);
    if (ids.length < 12) continue;
    const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const i of ids) { const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) M[a][b] += n[a] * n[b]; }
    const trace = M[0][0] + M[1][1] + M[2][2];
    let axis = [1, .3, .2];
    for (let pass = 0; pass < 200; pass++) axis = unit([0, 1, 2].map(a => trace * axis[a] - dot(M[a], axis)));
    const e1 = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(axis, e1);
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
    for (const i of ids) {
      const q = at(i), r = [dot(q, e1), dot(q, e2), 1], z = -(r[0] ** 2 + r[1] ** 2);
      for (let a = 0; a < 3; a++) { B[a] += r[a] * z; for (let b = 0; b < 3; b++) A[a][b] += r[a] * r[b]; }
    }
    const d = det3(A), solution = [0, 1, 2].map(c => det3(A.map((row, r) => row.map((v, j) => j === c ? B[r] : v))) / d);
    const centre = add(mul(e1, -solution[0] / 2), mul(e2, -solution[1] / 2));
    const knuckles = ['index', 'middle', 'ring', 'pinky'].map(dg => hand.joints[`finger_${dg}_0_${side}`]);
    const k = mul(knuckles.reduce((a, q) => add(a, q), [0, 0, 0]), .25);
    if (dot(sub(k, centre), axis) < 0) axis = mul(axis, -1);
    const wrist = hand.joints['wrist_' + side], origin = add(centre, mul(axis, dot(sub(wrist, centre), axis)));
    const back = tips['middle' + side].dorsal, first = unit(sub(back, mul(axis, dot(back, axis))));
    frames[side] = {origin, axis, first, second: cross(axis, first)};
  }
  return frames;
}

// Rook's cream linen wrap, drawn from where each texel lies on the forearm: turns of a strip about 24 mm wide wound
// round the arm at a slant, each overlapping the one below with a thin dark edge and a soft shade beneath it, a
// slightly lighter raised edge, the streaky weave of the cloth, a little dirt (most near the hand),
// and the tucked end of the last turn with a few loose threads. Its texels average to the colour that was matched to
// his body's forearm before.
function paintLinen(out, hand, tris, tips, means, mask) {
  const frames = forearmFrames(hand, tris, tips);
  const raster = rasterize(hand, tris, tri => tri.surface === 'wrap');
  const PITCH = .024, STRANDS = 3;
  for (const [side, top] of [['L', 0], ['R', 192]]) {
    const frame = frames[side];
    if (!means[side] || !frame) continue;
    const x0 = AREAS.gloveLeft, w = SIZE - x0, h = 192;
    const values = new Float32Array(w * h).fill(1), dirt = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (top + y) * SIZE + x0 + x;
      if (raster.owner[k] < 0) continue;
      const {p} = raster.point(k);
      const q = sub(p, frame.origin), along = dot(q, frame.axis);
      const r = sub(q, mul(frame.axis, along)), radius = Math.max(len(r), .01);
      const angle = Math.atan2(dot(r, frame.second), dot(r, frame.first));
      // Place on the strip: phase across the turns, and the distance along the strip round the arm.
      const phase = along / PITCH + STRANDS * angle / (2 * Math.PI), f = phase - Math.floor(phase), turn = Math.floor(phase);
      const across = f * PITCH, round = angle * radius;
      let L = 1;
      // The free edge of the turn above lies at f = 0: a thin dark line, the shade it casts on this turn, and a
      // slightly raised, lighter band just inside the edge of the turn above.
      const edge = Math.min(across, PITCH - across);
      L -= .26 * Math.exp(-((edge / .0007) ** 2));
      L -= .20 * Math.exp(-((across / .0045) ** 2));
      L += .08 * Math.exp(-((((PITCH - across) - .0016) / .0012) ** 2));
      // Gentle rounding of each turn across its width.
      L += .04 * Math.sin(Math.PI * f);
      // Weave: streaks along the strip, a finer grain, and threads that wander.
      const strip = [round / .006, across / .0009, turn * 7.1];
      L += .05 * noise3(strip, 1, 52) + .03 * (hash3(x, y + top, 0, 53) * 2 - 1);
      L += .025 * noise3([round / .0016, across / .0016, turn], 1, 54);
      // The tucked end of the last turn near the top of the arm, about 45 mm short of the wrist.
      const endTurn = Math.round(-.045 / PITCH);
      if (turn === endTurn && Math.abs(angle) < 1.2) {
        const endAt = .10 * radius + .45 * (across - PITCH / 2), past = round - endAt;
        L -= .30 * Math.exp(-((past / .0014) ** 2));
        const lane = Math.floor(across / .0012), length = .0015 + .0045 * hash3(lane, endTurn, side === 'L' ? 1 : 2, 55);
        if (past > 0 && past < length && hash3(lane, 0, side === 'L' ? 1 : 2, 56) > .4 && (across / .0012) % 1 < .55) L += .20;
        else if (past > 0) L -= .14 * Math.exp(-((past / .005) ** 2));
      }
      // A little dirt: broad patches, more towards the hand and in the shade under each edge.
      const near = smooth(along, -.09, -.01);
      dirt[y * w + x] = clamp(.45 * smooth(noise3(p, .022, 57), -.1, .8) + .35 * near * smooth(noise3(p, .008, 58), -.3, .6) +
        .25 * Math.exp(-((across / .003) ** 2)));
      values[y * w + x] = L * (1 - .30 * dirt[y * w + x]);
    }
    // Hold the cloth's texels at the measured colour, with the dirt a little browner than the linen.
    const lin = means[side].map(srgbToLinear), gain = [1, 1, 1], tint = [1, .94, .84];
    for (let pass = 0; pass < 3; pass++) {
      const sum = [0, 0, 0]; let n = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, k = (top + y) * SIZE + x0 + x;
        for (let c = 0; c < 3; c++) {
          const brown = 1 - dirt[i] * (1 - tint[c]);
          out[k * 3 + c] = Math.round(clamp(linearToSrgb(lin[c] * gain[c] * values[i] * brown), 0, 255));
          if (mask[k]) sum[c] += out[k * 3 + c];
        }
        if (mask[k]) n++;
      }
      if (!n) break;
      for (let c = 0; c < 3; c++) gain[c] *= srgbToLinear(means[side][c]) / Math.max(1e-6, srgbToLinear(sum[c] / n));
    }
  }
}

// Write a pattern in a measured colour: the texels the arm shows (mask) average to that colour again.
function fillWithMean(out, values, x0, y0, w, h, mean, mask) {
  const lin = mean.map(srgbToLinear), gain = [1, 1, 1];
  for (let pass = 0; pass < 3; pass++) {
    const sum = [0, 0, 0]; let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y0 + y) * SIZE + x0 + x;
      for (let c = 0; c < 3; c++) {
        out[k * 3 + c] = Math.round(clamp(linearToSrgb(lin[c] * gain[c] * values[y * w + x]), 0, 255));
        if (mask[k]) sum[c] += out[k * 3 + c];
      }
      if (mask[k]) n++;
    }
    if (!n) return;
    for (let c = 0; c < 3; c++) gain[c] *= srgbToLinear(mean[c]) / Math.max(1e-6, srgbToLinear(sum[c] / n));
  }
}

function luminanceHeight(rgb) {
  const height = new Float32Array(SIZE * SIZE);
  for (let k = 0; k < height.length; k++)
    height[k] = Math.sqrt(clamp((.2126 * rgb[k * 3] + .7152 * rgb[k * 3 + 1] + .0722 * rgb[k * 3 + 2]) / 255));
  let smoothH = Float32Array.from(height);
  const at = (a, x, y) => a[((y + SIZE) % SIZE) * SIZE + (x + SIZE) % SIZE];
  for (let pass = 0; pass < 3; pass++) {
    const next = new Float32Array(smoothH.length);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++)
      next[y * SIZE + x] = (at(smoothH, x, y) * 4 + at(smoothH, x, y - 3) + at(smoothH, x, y + 3) + at(smoothH, x - 3, y) + at(smoothH, x + 3, y)) / 8;
    smoothH = next;
  }
  const detail = height.map((v, k) => v - smoothH[k]);
  return {detail};
}

function deriveRelief(rgb, relief, pores) {
  const {detail} = luminanceHeight(rgb);
  const at = (x, y) => detail[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)];
  for (let y = 0; y < AREAS.gloveBottom; y++) for (let x = 0; x < SIZE; x++) {
    const gx = (x === 0 || x === SIZE - 1 ? 2 : 1) * (at(x + 1, y) - at(x - 1, y)) / 2;
    const gy = (y === 0 ? 2 : 1) * (at(x, y + 1) - at(x, y - 1)) / 2;
    const k0 = y * SIZE + x, here = pores[k0];
    const px = Number.isNaN(here) || x === SIZE - 1 || Number.isNaN(pores[k0 + 1]) ? 0 : pores[k0 + 1] - here;
    const py = Number.isNaN(here) || Number.isNaN(pores[k0 + SIZE]) ? 0 : pores[k0 + SIZE] - here;
    const n = unit([-gx * 2 - .05 * px, gy * 2 + .05 * py, 1]);
    const k = y * SIZE + x;
    for (let c = 0; c < 3; c++) relief[k * 3 + c] = Math.round(255 * clamp(.5 + .5 * n[c]));
  }
}

function deriveGloveFinish(rgb, finish, person) {
  const {detail} = luminanceHeight(rgb);
  for (let y = AREAS.wrapBottom; y < AREAS.gloveBottom; y++) for (let x = AREAS.gloveLeft; x < SIZE; x++) {
    const k = y * SIZE + x, r = Math.round(255 * clamp(.70 - detail[k] * 1.4, .53, .83));
    finish[k * 3] = r; finish[k * 3 + 1] = r; finish[k * 3 + 2] = person === 'jax' ? 0 : r;
  }
}

// ---------------------------------------------------------------------------- command line

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const relative = process.argv[2];
  if (!relative || !/^first-person\/hands\/[a-z]+(\.fitting)?$/.test(relative))
    throw Error('usage: node tools/blender/people-arm-skin.mjs first-person/hands/<person>');
  const path = join(ROOT, 'public/assets/models/wasteland', relative + '.glb');
  const painted = paint(readFileSync(path), {log: line => console.log(line)});
  writeFileSync(path, painted);
  console.log(`${relative}: ${painted.length} bytes`);
}
