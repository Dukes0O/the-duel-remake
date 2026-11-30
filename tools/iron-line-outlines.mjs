// Rebuild the runtime dam collision outlines from the approved GLB, without loading textures.
// node tools/iron-line-outlines.mjs --write
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Matrix4, Quaternion, Vector3} from 'three';

export function readModelParts(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength), output = [];
  function readAccessor(id) {
    const accessor = gltf.accessors[id], buffer = gltf.bufferViews[accessor.bufferView];
    const channels = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}[accessor.type];
    const types = {5121: ['getUint8', 1], 5123: ['getUint16', 2], 5125: ['getUint32', 4], 5126: ['getFloat32', 4]};
    const [method, size] = types[accessor.componentType];
    const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
    const start = (buffer.byteOffset ?? 0) + (accessor.byteOffset ?? 0), stride = buffer.byteStride ?? channels * size;
    return Array.from({length: accessor.count}, (_, i) => Array.from({length: channels}, (_, c) => view[method](start + i * stride + c * size, true)));
  }
  function visit(index, parent, ancestors) {
    const node = gltf.nodes[index];
    const local = node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(
      new Vector3().fromArray(node.translation ?? [0, 0, 0]), new Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]),
      new Vector3().fromArray(node.scale ?? [1, 1, 1]));
    const matrix = parent.clone().multiply(local), names = [...ancestors, node.name];
    for (const [primitive, row] of (gltf.meshes?.[node.mesh]?.primitives ?? []).entries()) {
      const positions = readAccessor(row.attributes.POSITION).map(p => new Vector3().fromArray(p).applyMatrix4(matrix).toArray());
      const indices = row.indices === undefined ? positions.map((_, i) => i) : readAccessor(row.indices).flat();
      const triangles = [];
      for (let i = 0; i < indices.length; i += 3) triangles.push(indices.slice(i, i + 3).map(n => positions[n]));
      output.push({name: node.name, primitive, ancestors: names, triangles});
    }
    for (const child of node.children ?? []) visit(child, matrix, names);
  }
  for (const node of gltf.scenes[gltf.scene ?? 0].nodes) visit(node, new Matrix4(), []);
  return output;
}

const bounds = points => [0, 1, 2].map(axis => Math.min(...points.map(p => p[axis])))
  .concat([0, 1, 2].map(axis => Math.max(...points.map(p => p[axis]))));
function clipAt(points, y, above) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const insideA = above ? a[1] >= y : a[1] <= y, insideB = above ? b[1] >= y : b[1] <= y;
    if (insideA) result.push(a);
    if (insideA !== insideB) {
      const t = (y - a[1]) / (b[1] - a[1]);
      result.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return result;
}

export function damOutline(parts) {
  const rows = [];
  for (const part of parts) {
    if (part.ancestors.some(name => /spillway-wreck/.test(name))) continue;
    const box = bounds(part.triangles.flat());
    if (box[4] <= .9 || box[3] - box[0] < .02 || box[5] - box[2] < .02) continue;
    // Two-metre bands follow the leaning wall and piers instead of a tall invisible box at their foot.
    const bands = /^dam:face$|^dam-buttress-/.test(part.name) ? Math.ceil((box[4] - box[1]) / 2) : 1;
    for (let i = 0; i < bands; i++) {
      const low = box[1] + (box[4] - box[1]) * i / bands, high = box[1] + (box[4] - box[1]) * (i + 1) / bands;
      const points = part.triangles.flatMap(t => clipAt(clipAt(t, low, true), high, false));
      if (!points.length) continue;
      const outline = bounds(points).map((v, axis) => (axis < 3 ? Math.floor(v * 1000) : Math.ceil(v * 1000)) / 1000);
      rows.push([`${part.name}/${part.primitive}/${i}`, ...outline]);
    }
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')) {
  const rows = damOutline(readModelParts(new URL('../public/assets/models/wasteland/scablands/dam.glb', import.meta.url)));
  const text = '// Runtime outlines from dam.glb. Rebuild: node tools/iron-line-outlines.mjs --write\n' +
    '// Each row is [part, west, bottom, north, east, top, south], in model metres.\n' +
    'export const DAM_OUTLINE = Object.freeze([\n' + rows.map(row => `  Object.freeze(${JSON.stringify(row)}),`).join('\n') + '\n]);\n';
  writeFileSync(new URL('../src/world/iron-line-outlines.js', import.meta.url), text);
  console.log(`Dam: ${rows.length} collision outlines; spillway wrecks omitted.`);
}
