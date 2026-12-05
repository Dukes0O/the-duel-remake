import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import * as THREE from 'three';
import {Matrix4, Quaternion, Vector3} from 'three';
import {createNight1Look} from '../src/world/night-1-look.js';
import {createNight2Look} from '../src/world/night-2-look.js';
import {night2Cast} from '../src/world/jobs/night-2-sites.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {createStoryPeopleView} from '../src/world/story-people-view.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createShipsArt, SHIPS_ASSET} from '../src/world/ships-scene.js';

export async function loadGeometry(url) {
  globalThis.self ??= globalThis;
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'headless-geometry', loadTexture: () => Promise.resolve(null)}));
  const bytes = readFileSync(new URL('../public' + url, import.meta.url));
  const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  return asset;
}

export async function loadShipsArt() {
  return createShipsArt((await loadGeometry(SHIPS_ASSET)).scene);
}

function clip(points, axis, value, above) {
  const output = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const ai = above ? a[axis] >= value : a[axis] <= value, bi = above ? b[axis] >= value : b[axis] <= value;
    if (ai) output.push(a);
    if (ai !== bi) {
      const t = (value - a[axis]) / (b[axis] - a[axis]);
      output.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return output;
}

// Clip the actual skin into cells. A long hull or a hollow tower is
// never replaced with one large invisible box. Thin faces keep their thickness.
function* outlineRoots(art) {
  art.group.updateMatrixWorld(true);
  for (const root of art.group.children) {
    if (root.userData.noSolid || root.userData.plate) continue;
    const cells = new Map(), origin = root.position, cell = root.name === 'lighthouse' ? .5 : 1;
    let part = 0;
    root.traverse(mesh => {
      if (!mesh.isMesh || mesh.material?.transparent || mesh.material?.opacity < .5) return;
      part++;
      const geometry = mesh.geometry, position = geometry.attributes.position, index = geometry.index;
      const count = index?.count ?? position.count;
      for (let k = 0; k < count; k += 3) {
        const triangle = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(position,
          index ? index.getX(k + j) : k + j).applyMatrix4(mesh.matrixWorld).sub(origin).toArray());
        const low = [0, 1, 2].map(a => Math.min(...triangle.map(p => p[a])));
        const high = [0, 1, 2].map(a => Math.max(...triangle.map(p => p[a])));
        // A floor sharing a cell with a thin rail must not fill the space from
        // that rail to the cell edge. Floors are supplied by the plate table.
        if (high[1] - low[1] < .015) continue;
        for (let x = Math.floor(low[0] / cell); x <= Math.floor(high[0] / cell); x++)
          for (let y = Math.floor(low[1] / cell); y <= Math.floor(high[1] / cell); y++)
            for (let z = Math.floor(low[2] / cell); z <= Math.floor(high[2] / cell); z++) {
              let points = triangle;
              for (const [axis, n] of [x, y, z].entries()) {
                points = clip(clip(points, axis, n * cell, true), axis, (n + 1) * cell, false);
                if (!points.length) break;
              }
              if (!points.length) continue;
              const key = `${part}/${x},${y},${z}`;
              if (!cells.has(key)) cells.set(key, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
              const box = cells.get(key);
              for (const p of points) for (let axis = 0; axis < 3; axis++) {
                box[axis] = Math.min(box[axis], p[axis]); box[axis + 3] = Math.max(box[axis + 3], p[axis]);
              }
            }
      }
    });
    const rows = [];
    for (const [key, b] of [...cells].sort(([a], [b]) => a.localeCompare(b))) {
      if (b[4] - b[1] < .015) continue; // Horizontal deck skins are floors, not walls.
      rows.push([root.name, key, ...b.map((v, i) => (i < 3 ? Math.floor(v * 1000) : Math.ceil(v * 1000)) / 1000 || 0)]);
    }
    yield {name: root.name, cell, rows};
  }
}

export function shipsOutline(art) {
  return Array.from(outlineRoots(art)).flatMap(root => root.rows);
}

function packBox([, key, ...bounds], cellMm) {
  const [part, x, y, z] = key.split(/[/,]/).map(Number);
  const corner = [x * cellMm, y * cellMm, z * cellMm];
  // Keep the millimetres from outward rounding, including offsets past a cell edge.
  const offsets = bounds.map((metres, i) => Math.round(metres * 1000) - corner[i % 3]);
  return [part, x, y, z, ...offsets];
}

// This function is emitted into the generated module.
function decodeOutlines(roots) {
  const rows = [];
  for (const [name, cell, boxes] of roots) {
    const cellMm = cell * 1000;
    for (let i = 0; i < boxes.length; i += 10) {
      const part = boxes[i];
      const x = boxes[i + 1], y = boxes[i + 2], z = boxes[i + 3];
      const xMm = x * cellMm, yMm = y * cellMm, zMm = z * cellMm;
      rows.push([name, `${part}/${x},${y},${z}`,
        (xMm + boxes[i + 4]) / 1000, (yMm + boxes[i + 5]) / 1000, (zMm + boxes[i + 6]) / 1000,
        (xMm + boxes[i + 7]) / 1000, (yMm + boxes[i + 8]) / 1000, (zMm + boxes[i + 9]) / 1000]);
    }
  }
  return Object.freeze(rows);
}

function outlinesSource(roots) {
  const lines = [
    '// Collision skin from ships.glb and ships-scene.js. Rebuild: node tools/ships-outlines.mjs --write',
    '// Each root stores its name, cell size in metres, and a flat list of boxes.',
    '// Box: part, cell x/y/z, then west/bottom/north/east/top/south in mm from the cell corner.',
    decodeOutlines.toString(),
    '',
    'export const SHIPS_OUTLINES = decodeOutlines([',
  ];
  const boxesPerLine = 5;
  for (const {name, cell, rows} of roots) {
    const cellMm = cell * 1000;
    lines.push(`  [${JSON.stringify(name)}, ${cell}, [`);
    for (let i = 0; i < rows.length; i += boxesPerLine) {
      const boxes = rows.slice(i, i + boxesPerLine).map(row => packBox(row, cellMm).join(','));
      lines.push(`    ${boxes.join(', ')},`);
    }
    lines.push('  ]],');
  }
  lines.push(']);', '');
  return lines.join('\n');
}

export async function writeShips() {
  const roots = Array.from(outlineRoots(await loadShipsArt()));
  const rows = roots.flatMap(root => root.rows);
  const source = outlinesSource(roots);
  const decoded = await import('data:text/javascript,' + encodeURIComponent(source));
  if (!isDeepStrictEqual(decoded.SHIPS_OUTLINES, rows)) {
    throw new Error('Packed Deck Town collision cells differ from the fitted GLB skin');
  }
  writeFileSync(new URL('../src/world/ships-outlines.js', import.meta.url), source);
  console.log(`Deck Town: ${rows.length} model-derived collision cells.`);
}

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
      const points = part.triangles.flatMap(t => clip(clip(t, 1, low, true), 1, high, false));
      if (!points.length) continue;
      const outline = bounds(points).map((v, axis) => (axis < 3 ? Math.floor(v * 1000) : Math.ceil(v * 1000)) / 1000);
      rows.push([`${part.name}/${part.primitive}/${i}`, ...outline]);
    }
  }
  return rows;
}

export function writeDam() {
  const rows = damOutline(readModelParts(new URL('../public/assets/models/wasteland/scablands/dam.glb', import.meta.url)));
  const text = '// Runtime outlines from dam.glb. Rebuild: node tools/iron-line-outlines.mjs --write\n' +
    '// Each row is [part, west, bottom, north, east, top, south], in model metres.\n' +
    'export const DAM_OUTLINE = Object.freeze([\n' + rows.map(row => `  Object.freeze(${JSON.stringify(row)}),`).join('\n') + '\n]);\n';
  writeFileSync(new URL('../src/world/iron-line-outlines.js', import.meta.url), text);
  console.log(`Dam: ${rows.length} collision outlines; spillway wrecks omitted.`);
}

// A surface cell is occupied when a triangle actually touches it. To include the
// inside of a closed part, intersect a vertical line through each column with
// its oriented faces. Opposite faces enclose material; open sheets keep just
// their skin. Work per mesh so neighbouring pieces cannot fill the gap between them.
const WALK_CELL = .25;
const ankle = .2, head = 2;
const cellIndex = metres => Math.floor(metres / WALK_CELL);


function cutWalkingMesh(mesh, groundAt, occupied, divisions, include, band, fillInterior) {
  const horizontal = WALK_CELL / divisions;
  const columnIndex = metres => Math.floor(metres / horizontal);
  const centre = index => (index + .5) * horizontal;
  const groundSample = index => (Math.floor(index / divisions) + .5) * WALK_CELL;
  const pos = mesh.geometry.attributes.position, index = mesh.geometry.index;
  const vertices = Array.from({length: pos.count}, (_, i) =>
    new Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).toArray());
  const crossings = new Map();
  function column(x, z) {
    const key = x + ',' + z;
    if (!crossings.has(key)) crossings.set(key, {x, z, hits: [],
      floor: groundAt(groundSample(x), groundSample(z))});
    return crossings.get(key);
  }
  function occupy(x, z, low, high, floor) {
    // Ratchet stacks streets, rooms, lofts and roof walks at the same X/Z.
    if (Array.isArray(floor)) {
      for (const level of floor) occupy(x, z, low, high, level);
      return;
    }
    low = Math.max(low, floor + band[0]);
    high = Math.min(high, floor + band[1]);
    if (low > high) return;
    for (let y = cellIndex(low); y <= cellIndex(high); y++) occupied.add([z, y, x].join(','));
  }
  for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
    const tri = [0, 1, 2].map(j => vertices[index ? index.getX(i + j) : i + j]);
    const b = bounds(tri), [a, v, w] = tri;
    const ux = v[0] - a[0], uz = v[2] - a[2], vx = w[0] - a[0], vz = w[2] - a[2];
    const det = ux * vz - uz * vx;
    for (let x = columnIndex(b[0]); x <= columnIndex(b[3]); x++) {
      const strip = clip(clip(tri, 0, x * horizontal, true), 0, (x + 1) * horizontal, false);
      if (!strip.length) continue;
      for (let z = columnIndex(b[2]); z <= columnIndex(b[5]); z++) {
        if (include && !include(groundSample(x), groundSample(z))) continue;
        const points = clip(clip(strip, 2, z * horizontal, true), 2, (z + 1) * horizontal, false);
        if (!points.length) continue;
        const col = column(x, z);
        occupy(x, z, Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[1])), col.floor);
        if (!fillInterior || Math.abs(det) < 1e-12) continue;
        const dx = centre(x) - a[0], dz = centre(z) - a[2];
        const u = (dx * vz - dz * vx) / det, t = (ux * dz - uz * dx) / det;
        if (u >= 0 && t >= 0 && u + t <= 1)
          col.hits.push([a[1] + u * (v[1] - a[1]) + t * (w[1] - a[1]), Math.sign(det)]);
      }
    }
  }
  for (const {x, z, floor, hits} of crossings.values()) {
    hits.sort((a, b) => a[0] - b[0]);
    // Coincident triangles on a shared diagonal are one face crossing.
    let depth = 0, start;
    for (let i = 0; i < hits.length;) {
      const y = hits[i][0];
      let winding = 0;
      do { winding += hits[i++][1]; } while (i < hits.length && hits[i][0] - y < 1e-8);
      const next = Math.max(0, depth + Math.sign(winding));
      if (!depth && next) start = y;
      if (depth && !next) occupy(x, z, start, y, floor);
      depth = next;
    }
  }
}

export function walkingOutline(group, groundAt, {visibleOnly = false, fitJamb = () => false, band = [ankle, head], fillInterior = true, jambDivisions = 8} = {}) {
  const states = new Map(), jambs = new Map(), resolution = new Map(), exceptions = [];
  group.updateMatrixWorld(true);
  function visit(node, state) {
    if (visibleOnly && !node.visible) return;
    state = node.userData.walkState ?? state;
    if (node.isMesh || node.isPoints) {
      if (Object.hasOwn(node.userData, 'walkThrough')) {
        const reason = node.userData.walkThrough;
        if (typeof reason !== 'string' || !reason.trim()) throw Error('Missing walk-through reason on ' + node.name);
        exceptions.push([node.name, reason]);
      } else if (node.isMesh) {
        // An eighth of a walking cell leaves at most 6.25 cm error across two jambs.
        const fitted = fitJamb(node, state);
        const divisions = typeof fitted === 'number' ? fitted : jambDivisions;
        if (fitted) resolution.set(state, divisions);
        function cut(map, divisions, include) {
          if (!map.has(state)) map.set(state, new Set());
          cutWalkingMesh(node, groundAt, map.get(state), divisions, include, band, fillInterior);
        }
        if (typeof fitted === 'function') {
          cut(jambs, divisions, fitted);
          cut(states, 1, (x,z) => !fitted(x,z));
        } else if (fitted) cut(jambs, divisions);
        else cut(states, 1);
      }
    }
    for (const child of node.children) visit(child, state);
  }
  visit(group, 'always');
  const rows = [];
  for (const [state, cells] of [...states].sort(([a], [b]) => a.localeCompare(b))) {
    const ordered = [...cells].map(key => key.split(',').map(Number)).sort((a, b) =>
      a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    // Store consecutive cells as one box. Its occupied volume is identical.
    let last;
    for (const [z, y, x] of ordered) {
      if (last && last[1] === z && last[2] === y && last[4] === x) last[4]++;
      else { last = [state, z, y, x, x + 1]; rows.push(last); }
    }
  }
  // For fitted edges, join identical x spans along z before storing them. These
  // narrow columns still use the same quarter-metre vertical slices as the room.
  for (const [state, cells] of [...jambs].sort(([a], [b]) => a.localeCompare(b))) {
    const divisions = resolution.get(state);
    const sorted = [...cells].map(key => key.split(',').map(Number))
      .sort((a,b) => a[1]-b[1] || a[0]-b[0] || a[2]-b[2]);
    const spans = new Map();
    for (let i = 0; i < sorted.length;) {
      const [z, y, left] = sorted[i++];
      let right = left + 1;
      while (i < sorted.length && sorted[i][0] === z && sorted[i][1] === y && sorted[i][2] === right) { right++; i++; }
      const key = [y, left, right].join(',');
      const last = spans.get(key);
      if (last && last[5] === z / divisions) last[5] = (z + 1) / divisions;
      else {
        const row = [state, z / divisions, y, left / divisions, right / divisions, (z + 1) / divisions];
        rows.push(row);
        spans.set(key, row);
      }
    }
  }
  const merged = [], columns = new Map();
  for (const row of rows) {
    if (row.length === 5) { merged.push(row); continue; }
    const [state, z, y, west, east, south] = row;
    const key = [state,z,west,east,south].join(',');
    const last = columns.get(key);
    if (last && (last[6] ?? last[2]+1) === y) last[6] = y+1;
    else { merged.push(row); columns.set(key,row); }
  }
  return {rows: merged, exceptions};
}

export async function night1Outline() {
  const look = createNight1Look(loadGeometry, scablandsSurfaceHeightAt);
  try {
    await look.group.userData.ready;
    look.group.traverse(node => {
      const errors = [node.userData.loadError, ...(node.userData.loadErrors ?? [])].filter(Boolean);
      if (errors.length) throw Error(errors.join(', '));
    });
    return walkingOutline(look.group, scablandsSurfaceHeightAt);
  } finally { look.dispose(); }
}

// Ask the drawing to stage each placement. Moving props are measured in their
// owner's frame, so a cart's outline turns and travels with its axle.
export async function night2Outline() {
  const look = createNight2Look();
  const people = createStoryPeopleView(loadGeometry);
  const origin = {x: 0, y: 0, z: 0};
  const cast = createStoryPeople(night2Cast('gate'));
  const world = {night2: {set: 'camp', props: {salt: true, campLights: true, shelter: true, shawl: true}},
    storyPeople: cast, actors: [{id: 'wash-rider-1', position: origin, heading: 0}]};
  const exceptions = new Map();
  const collect = (root, floor) => {
    const cut = walkingOutline(root, floor, {visibleOnly: true, fitJamb: (node, state) => {
      if (state === 'campLights') return 16; // The second brazier splits an opening at the Wash.
      if (!state.endsWith('-shelters')) return false;
      // Only the corner posts and the rake on the front post frame the open sides.
      const centre = node.getWorldPosition(new Vector3());
      return (x,z) => Math.abs(Math.abs(x-centre.x)-4) <= 1 && Math.abs(Math.abs(z-centre.z)-3) <= .8;
    }});
    for (const entry of cut.exceptions) exceptions.set(entry[0], entry);
    return cut.rows;
  };
  try {
    look.update(world, 0, () => 0, []);
    const rows = collect(look.group, scablandsSurfaceHeightAt);
    world.night2.set = 'pump';
    world.night2.props = {shelter: true};
    look.update(world, 0, () => 0, []);
    rows.push(...collect(look.group, scablandsSurfaceHeightAt).filter(([state]) => state === 'pump-shelters'));

    const dace = cast.find(person => person.id === 'dace');
    Object.assign(dace, {position: origin, yaw: 0});
    world.night2.props = {ladle: true};
    look.update(world, 0, () => 0, []);
    const attachments = {ladle: collect(look.group.getObjectByName('Auntie Solder’s ladle'), () => 0)};
    world.storyPeople = cast.filter(person => person.cart);
    for (const person of world.storyPeople) Object.assign(person.cart, origin, {yaw: 0});
    people.update(world, origin, 0);
    await people.group.userData.ready;
    if (people.group.userData.loadError) throw Error(people.group.userData.loadError);
    people.update(world, origin, 0);
    for (const person of world.storyPeople) {
      const cart = people.group.getObjectByName('story-handcart-' + person.id);
      cart.userData.walkState = 'cart';
      attachments[person.id] = collect(cart, () => 0);
    }
    return {rows, attachments, exceptions: [...exceptions.values()]};
  } finally { people.dispose(); look.dispose(); }
}

export {cutTinTown as tinTownOutline} from './tin-town-outlines.mjs';
import {writeTinTown} from './tin-town-outlines.mjs';
import {writeRatchet} from './ratchet-outlines.mjs';
import {writeSites} from './sites-outlines.mjs';
import {writeHomeGround} from './home-ground-outlines.mjs';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!process.argv.includes('--write')) throw Error('Usage: node tools/world-outlines.mjs sites|ships|dam|night-1|night-2|tin-town|home-ground|ratchet --write');
  if (target === 'sites') await writeSites();
  else if (target === 'ratchet') writeRatchet();
  else if (target === 'home-ground') await writeHomeGround();
  else if (target === 'ships') await writeShips();
  else if (target === 'dam') writeDam();
  else if (target === 'tin-town') {
    await writeTinTown();
  }
  else if (target === 'night-1' || target === 'night-2') {
    const {rows, exceptions, attachments} = target === 'night-1' ? await night1Outline() : await night2Outline();
    const name = target === 'night-1' ? 'NIGHT_1_WALK' : 'NIGHT_2_WALK';
    const source = '// Generated by node tools/world-outlines.mjs ' + target + ' --write. Units are quarter metres.\n' +
      '// Each row stores the visible state, z, y and the first and past-last x cell. Fitted rows also store their past-last z and, for taller spans, past-last y.\n' +
      'export const ' + name + ' = [\n' + rows.map(row => '  ' + JSON.stringify(row) + ',').join('\n') + '\n];\n';
    const local = attachments ? '\nexport const ' + name + '_ATTACHMENTS = {\n' +
      Object.entries(attachments).map(([key, spans]) => '  ' + JSON.stringify(key) + ': [\n' +
        spans.map(row => '    ' + JSON.stringify(row) + ',').join('\n') + '\n  ],').join('\n') + '\n};\n' : '';
    writeFileSync(new URL('../src/world/' + target + '-walk-outlines.js', import.meta.url), source + local);
    console.log(rows.length + ' walking spans; ' + exceptions.length + ' marked exceptions.');
  } else throw Error('Unknown outline target: ' + target);
}
