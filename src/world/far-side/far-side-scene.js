// FAR-REGION: the Far Side, drawn. Drawing only: nothing here reads or writes a rule (the region's rules are the pure files
// beside this one). It draws from the same data the driving reads: the ground's heights (far-side-land.js), what each kind of
// ground is (far-side-ground.js's tests, here as the mesh's colours and kinds, which far-side-look.js photographs), the river's
// and the pond's water, and WW-ART-FAR's kit placed by far-side-kit.js. The Scablands' scene makes it when a course has the Far Side open (src/world/scablands-scene.js), shows the
// land only while the player is in it, and keeps the portal at the Scablands' mouth in view from the Scablands side.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FAR_JOIN} from './far-side-join.js';
import {FAR_LAND, FAR_RIVER, FAR_TRACK, farPondEdge, farSideHeightAt, farTrackDistance, inLongBottom, nearestOnLine, onTheTeeth, pondMarginAt, pondShoreAt} from './far-side-land.js';
import {createFarGroundMaterial, createFarWaterMaterial, createMouthVeil, createReeds, FAR_WATER, loadFarGroundPhotos, mouthVeilOpacity} from './far-side-look.js';
import {FAR_SIDE_REGION, farSideWorldHeightAt, inFarSide} from './far-side-region.js';
import {FAR_KIT, PORTAL_ARCH} from './far-side-kit.js';

export const FAR_SIDE_ASSET = '/assets/models/wasteland/far-side/far-side.glb';
const ORIGIN = FAR_SIDE_REGION.origin;

// ---- What the ground is, corner by corner -------------------------------------------------------------------------------------
// The mesh's corners carry the code's broad colour of the ground and how much of each kind it is (mud, rock, bank, and the
// bench's gravel; the rest is grass), and the track's own measure. The look (far-side-look.js) lays the photographs, the ruts
// and the wet over them, finer than the corners.
const COLOURS = {
  meadow: new THREE.Color(0x4c6a33), meadowDark: new THREE.Color(0x3a5428), meadowPale: new THREE.Color(0x6a7a3e),
  mud: new THREE.Color(0x3e3124), mudWet: new THREE.Color(0x2e261d),
  gravel: new THREE.Color(0x6a604f), rock: new THREE.Color(0x56544f), rockMoss: new THREE.Color(0x4a5640),
  bed: new THREE.Color(0x3a3a33), bank: new THREE.Color(0x4a4636),
};
const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
const POND = {x: -180, z: 150};

function groundCorner(x, z, y, slope, river, colour, kinds, k) {
  const broad = .5 + .5 * Math.sin(x * .021 + z * .017) * Math.cos(z * .013 - x * .008);
  const patch = .5 + .5 * Math.sin(x * .061 - z * .047 + 1.3) * Math.sin(z * .053 + x * .029);
  // The Top Pond's shore wanders (far-side-land.js pondShoreAt): how far this corner stands from it, out from the water.
  const fromPond = Math.hypot(x - POND.x, z - POND.z), shore = fromPond < 60 ? pondShoreAt(Math.atan2(z - POND.z, x - POND.x)) : null;
  const fromShore = shore ? fromPond - shore.radius : Infinity;
  const underWater = river.distance < FAR_LAND.riverHalfWidth + 1 && y < river.y + .05 || fromShore < 1 && y < FAR_LAND.pondWater + .05;
  // Wet earth and pebbles at the water's edge, out past the pond's muddy margin.
  const bank = Math.max(1 - smooth((river.distance - FAR_LAND.riverHalfWidth) / 4.5), shore ? 1 - smooth((fromShore - shore.margin - .5 - 1.5 * patch) / 2.5) : 0);
  const teeth = onTheTeeth(x, z);
  const rock = teeth ? 1 : smooth((slope - .45) / .2);
  // The Long Bottom's mud, and the pond's muddy margin (far-side-land.js pondMarginAt).
  const margin = shore ? pondMarginAt(x, z) : 0;
  const mud = Math.max(inLongBottom(x, z) ? 1 : 0, margin);
  const bench = Math.hypot(x / 28, Math.min(0, z + 408) / 22);
  const apron = teeth ? 0 : (1 - smooth((bench - .7) / .3)) * (1 - smooth((z + 400) / 8));
  // The broad colour: the meadow's, darker and paler in wide patches, with more earth on steeper ground.
  colour.copy(COLOURS.meadow).lerp(COLOURS.meadowDark, broad * .7).lerp(COLOURS.meadowPale, patch * .22 * (1 - broad));
  colour.lerp(COLOURS.bank, smooth((slope - .25) / .3) * .5);
  colour.lerp(underWater ? COLOURS.bed : COLOURS.bank, bank);
  colour.lerp(scratch.copy(COLOURS.mud).lerp(COLOURS.mudWet, .3 + .5 * patch), mud);
  colour.lerp(scratch.copy(COLOURS.rock).lerp(COLOURS.rockMoss, smooth((.9 - slope) / .4) * (.4 + .5 * broad)), rock);
  colour.lerp(COLOURS.gravel, apron);
  kinds[k] = mud; kinds[k + 1] = rock; kinds[k + 2] = bank; kinds[k + 3] = apron;
}
const scratch = new THREE.Color();

// The track's own measure at a corner: the signed metres across it (so that its middle falls between corners where it truly
// is, not on one), the metres along it, and the direction across it. Before its start and past its end it runs on straight,
// so that the measure never flips sign away from the track; the look ends the track's drawing a little way out.
function trackCorner(x, z, out, k) {
  const near = nearestOnLine(FAR_TRACK, x, z), points = FAR_TRACK.points;
  const a = points[near.index - 1], b = points[near.index], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
  const across = (dx * (z - a.z) - dz * (x - a.x)) / length, along = ((x - a.x) * dx + (z - a.z) * dz) / length;
  const first = near.index === 1 && along < 0, last = near.index === points.length - 1 && along > length;
  out[k] = first || last ? across : Math.sign(across || 1) * near.distance;
  out[k + 1] = FAR_TRACK.along[near.index - 1] + (first || last ? along : near.t * length);
  out[k + 2] = -dz / length; out[k + 3] = dx / length;
}

// ---- The terrain ------------------------------------------------------------------------------------------------------------
// A fine grid where the action is and a coarse one out to the rim, with a hole where the fine one lies. Both in the Far Side's
// frame (the group stands at its origin), with world heights. The fine grid's 2 m lets the banks and the shores follow the
// ground (slice 1's 4 m showed the pond's shore as straight edges).
const FINE = Object.freeze({minX: -260, maxX: 360, minZ: -452, maxZ: 252, step: 2});
// Slice 5: the 2 m grid is drawn only where the ground shows its detail (round 2 counted half a million more triangles a frame
// for it); on the open meadow each 4 m block of four cells is two triangles, as slice 1's grid was. A block is fine where
// its middle is within 16 m of the river's channel, 14 m of the track or 30 m of a building, in the Long Bottom, or within
// 70 m of the Top Pond's middle or of the tunnel's mouth.
export const FAR_FINE_GROUND = Object.freeze({block: 4, river: 16, track: 14, kit: 30, pond: 70, mouth: 70});
export function needsFineGround(x, z) {
  const near = FAR_FINE_GROUND;
  return nearestOnLine(FAR_RIVER, x, z).distance < FAR_LAND.riverHalfWidth + near.river || farTrackDistance(x, z) < FAR_LAND.trackHalfWidth + near.track
    || inLongBottom(x, z) || Math.hypot(x - POND.x, z - POND.z) < near.pond || Math.hypot(x, z + 420) < near.mouth
    || FAR_KIT.some(item => Math.hypot(x - item.x, z - item.z) < near.kit);
}
const COARSE = Object.freeze({minX: FAR_SIDE_REGION.bounds.minX, maxX: FAR_SIDE_REGION.bounds.maxX,
  minZ: FAR_SIDE_REGION.bounds.minZ, maxZ: FAR_SIDE_REGION.bounds.maxZ, step: 20, drop: .35});

function terrainGeometry(grid, {skip = null, drop = 0, fineWhere = null} = {}) {
  const across = Math.round((grid.maxX - grid.minX) / grid.step) + 1, down = Math.round((grid.maxZ - grid.minZ) / grid.step) + 1;
  const count = across * down, heights = new Float64Array(count);
  const positions = new Float32Array(count * 3), colours = new Float32Array(count * 3), kinds = new Float32Array(count * 4);
  const track = new Float32Array(count * 4), indices = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) heights[j * across + i] = farSideHeightAt(grid.minX + i * grid.step, grid.minZ + j * grid.step);
  const at = (i, j) => heights[Math.min(down - 1, Math.max(0, j)) * across + Math.min(across - 1, Math.max(0, i))];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const x = grid.minX + i * grid.step, z = grid.minZ + j * grid.step, index = j * across + i, y = heights[index], k = index * 3;
    const slope = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * grid.step);
    positions[k] = x; positions[k + 1] = y - drop; positions[k + 2] = z;
    groundCorner(x, z, y, slope, nearestOnLine(FAR_RIVER, x, z), scratchCorner, kinds, index * 4);
    colours[k] = scratchCorner.r; colours[k + 1] = scratchCorner.g; colours[k + 2] = scratchCorner.b;
    trackCorner(x, z, track, index * 4);
  }
  const cell = (i, j) => { const a = j * across + i, b = a + 1, c = a + across, d = c + 1; indices.push(a, c, b, b, c, d); };
  if (fineWhere) {
    // Blocks of two by two cells: fine blocks keep their four cells; a coarse block is two triangles, or, where it borders a
    // fine block, a fan from its middle that takes in the middle of each edge it shares with one, so that no crack opens.
    const blocksX = Math.floor((across - 1) / 2), blocksZ = Math.floor((down - 1) / 2), fine = new Uint8Array(blocksX * blocksZ);
    for (let bj = 0; bj < blocksZ; bj++) for (let bi = 0; bi < blocksX; bi++)
      fine[bj * blocksX + bi] = fineWhere(grid.minX + (bi * 2 + 1) * grid.step, grid.minZ + (bj * 2 + 1) * grid.step) ? 1 : 0;
    const isFine = (bi, bj) => bi < 0 || bj < 0 || bi >= blocksX || bj >= blocksZ ? false : fine[bj * blocksX + bi] === 1;
    const v = (i, j) => j * across + i;
    for (let bj = 0; bj < blocksZ; bj++) for (let bi = 0; bi < blocksX; bi++) {
      const i = bi * 2, j = bj * 2;
      if (isFine(bi, bj)) { cell(i, j); cell(i + 1, j); cell(i, j + 1); cell(i + 1, j + 1); continue; }
      const sides = [[bi, bj - 1, v(i, j), v(i + 1, j), v(i + 2, j)], [bi + 1, bj, v(i + 2, j), v(i + 2, j + 1), v(i + 2, j + 2)],
        [bi, bj + 1, v(i + 2, j + 2), v(i + 1, j + 2), v(i, j + 2)], [bi - 1, bj, v(i, j + 2), v(i, j + 1), v(i, j)]];
      if (!sides.some(([ni, nj]) => isFine(ni, nj))) { const a = v(i, j), b = v(i + 2, j), c = v(i, j + 2), d = v(i + 2, j + 2); indices.push(a, c, b, b, c, d); continue; }
      const middle = v(i + 1, j + 1);
      for (const [ni, nj, from, half, to] of sides) {
        if (isFine(ni, nj)) indices.push(middle, half, from, middle, to, half);
        else indices.push(middle, to, from);
      }
    }
    // A row or column of cells left over past the last whole block stays fine.
    for (let j = 0; j < down - 1; j++) for (let i = blocksX * 2; i < across - 1; i++) cell(i, j);
    for (let j = blocksZ * 2; j < down - 1; j++) for (let i = 0; i < blocksX * 2; i++) cell(i, j);
  } else for (let j = 0; j < down - 1; j++) for (let i = 0; i < across - 1; i++) {
    const x0 = grid.minX + i * grid.step, z0 = grid.minZ + j * grid.step;
    if (skip && x0 >= skip.minX && x0 + grid.step <= skip.maxX && z0 >= skip.minZ && z0 + grid.step <= skip.maxZ) continue;
    cell(i, j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setAttribute('aFarKind', new THREE.BufferAttribute(kinds, 4));
  geometry.setAttribute('aFarTrack', new THREE.BufferAttribute(track, 4));
  geometry.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(indices, 1) : new THREE.Uint16BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}
const scratchCorner = new THREE.Color();

// ---- Water ------------------------------------------------------------------------------------------------------------------
// The river's water: a sheet at the water's level over its channel, laid on a 2 m grid along the river's line. (A ribbon of rows
// offset from the line folded over itself at the tight bends by the ford and showed as pale slivers in the first look.) The
// sheet reaches 3 m past the channel's edge; each corner carries the water's depth there, and the look fades the water out
// where the depth comes to nothing, so that the shore is where the ground meets the water.
function riverGeometry() {
  const step = 2, reach = FAR_LAND.riverHalfWidth + 3, points = FAR_RIVER.points, cells = new Set();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    for (let gx = Math.floor((Math.min(a.x, b.x) - reach) / step); gx <= Math.ceil((Math.max(a.x, b.x) + reach) / step); gx++)
      for (let gz = Math.floor((Math.min(a.z, b.z) - reach) / step); gz <= Math.ceil((Math.max(a.z, b.z) + reach) / step); gz++)
        if (nearestOnLine(FAR_RIVER, (gx + .5) * step, (gz + .5) * step).distance < reach) cells.add(gx * 100000 + gz);
  }
  const positions = [], depths = [], indices = [], vertices = new Map();
  const vertex = (gx, gz) => {
    const key = gx * 100000 + gz;
    if (!vertices.has(key)) {
      const x = gx * step, z = gz * step;
      vertices.set(key, positions.length / 3);
      const surface = nearestOnLine(FAR_RIVER, x, z).y + .03;
      positions.push(x, surface, z); depths.push(surface - farSideHeightAt(x, z));
    }
    return vertices.get(key);
  };
  for (const key of cells) {
    const gx = Math.round(key / 100000), gz = key - gx * 100000;
    const a = vertex(gx, gz), b = vertex(gx + 1, gz), c = vertex(gx, gz + 1), d = vertex(gx + 1, gz + 1);
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  geometry.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setIndex(indices); geometry.computeBoundingSphere();
  return geometry;
}

// The Top Pond's water: rings round its middle, close together at its shore, out past the shore to where the bank stands
// above it, each corner with its depth, as the river's.
function pondGeometry() {
  // The rings are shares of the shore's radius in each direction, so that they follow its bays and points out past the water.
  const surface = FAR_LAND.pondWater + .03, segments = 192, rings = [0, .17, .33, .5, .67, .79, .875, .94, .98, 1, 1.02, 1.04, 1.065, 1.1];
  const positions = [], depths = [], indices = [];
  for (const [ring, r] of rings.entries()) {
    const around = ring === 0 ? 1 : segments;
    for (let i = 0; i < around; i++) {
      const angle = i / segments * Math.PI * 2, reach = r * pondShoreAt(angle).radius;
      const x = POND.x + reach * Math.cos(angle), z = POND.z + reach * Math.sin(angle);
      positions.push(x, surface, z); depths.push(surface - farSideHeightAt(x, z));
    }
  }
  const start = ring => ring === 0 ? 0 : 1 + (ring - 1) * segments;
  for (let i = 0; i < segments; i++) indices.push(0, start(1) + (i + 1) % segments, start(1) + i);
  for (let ring = 1; ring < rings.length - 1; ring++) for (let i = 0; i < segments; i++) {
    const a = start(ring) + i, b = start(ring) + (i + 1) % segments, c = start(ring + 1) + i, d = start(ring + 1) + (i + 1) % segments;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  geometry.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setIndex(indices); geometry.computeBoundingSphere();
  return geometry;
}

// ---- The kit ----------------------------------------------------------------------------------------------------------------
// Many copies of one part as instanced meshes, one per piece of the part (a glTF node with several materials is several meshes).
function instanced(source, transforms, name) {
  const group = new THREE.Group(); group.name = name;
  source.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(source.matrixWorld).invert();
  source.traverse(node => {
    if (!node.isMesh) return;
    const local = new THREE.Matrix4().multiplyMatrices(inverse, node.matrixWorld);
    const mesh = new THREE.InstancedMesh(node.geometry, node.material, transforms.length);
    transforms.forEach((matrix, index) => mesh.setMatrixAt(index, new THREE.Matrix4().multiplyMatrices(matrix, local)));
    mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  });
  return group;
}
const place = (x, y, z, yaw, scale = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(scale, scale, scale));

// Where trees, grass, rocks and sheep stand: the same places every time, never on the track, in water, in the mud, on the
// Teeth, or near a place or a building.
function scatter(count, seed, {minX, maxX, minZ, maxZ, keepOff = 12, near = null, slopeMax = .45}) {
  const found = [];
  let n = seed;
  const next = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  for (let tries = 0; found.length < count && tries < count * 60; tries++) {
    const x = minX + (maxX - minX) * next(), z = minZ + (maxZ - minZ) * next(), yaw = next() * Math.PI * 2, size = .8 + next() * .45;
    if (near && !near(x, z)) continue;
    if (onTheTeeth(x, z) || inLongBottom(x, z) || farTrackDistance(x, z) < FAR_LAND.trackHalfWidth + keepOff) continue;
    if (nearestOnLine(FAR_RIVER, x, z).distance < FAR_LAND.riverHalfWidth + 3) continue;
    if (Math.hypot(x + 180, z - 150) < 50 || Math.hypot(x, z + 420) < 40) continue;
    if (FAR_KIT.some(item => Math.hypot(x - item.x, z - item.z) < 16)) continue;
    const y = farSideHeightAt(x, z), slope = Math.hypot(farSideHeightAt(x + 2, z) - farSideHeightAt(x - 2, z), farSideHeightAt(x, z + 2) - farSideHeightAt(x, z - 2)) / 4;
    if (slope > slopeMax) continue;
    found.push({x, y, z, yaw, size});
  }
  return found;
}

function litLamps(root) {
  const lit = new Map();
  root.traverse(node => {
    if (!node.isMesh) return;
    node.material = Array.isArray(node.material) ? node.material.map(m => light(m)) : light(node.material);
  });
  function light(material) {
    if (material?.name !== 'far-side-lamp') return material;
    if (!lit.has(material)) {
      const warm = material.clone();
      warm.emissive = new THREE.Color(0xffc477); warm.emissiveIntensity = 2.2;
      lit.set(material, warm);
    }
    return lit.get(material);
  }
}

/**
 * The Far Side's drawing for a course with it open. `land` is the region (shown while the player is in it); `scablandsSide`
 * is the portal at the Scablands' mouth, in world space. `update(x, z)` shows or hides the land for where the player is and
 * says whether they are in it; `animate(seconds)` turns the mill's wheel, ripples the water and sways the reeds.
 */
export function createFarSideScene({tunnels, loadAsset = path => new GLTFLoader().loadAsync(path), groundPhotos} = {}) {
  const group = new THREE.Group(); group.name = 'The Far Side';
  const land = new THREE.Group(); land.name = 'The Far Side land';
  land.position.set(ORIGIN.x, 0, ORIGIN.z);
  const scablandsSide = new THREE.Group(); scablandsSide.name = 'The Far Side: the Scablands mouth';
  group.add(land, scablandsSide);

  const mouths = (tunnels?.mouths ?? []).filter(mouth => inFarSide(mouth.start.x, mouth.start.z));
  // The photographs load where there is a page to load them in; elsewhere (the checks in Node) the same layers are flat colour.
  const photos = groundPhotos === undefined ? (typeof document !== 'undefined' ? loadFarGroundPhotos() : null) : groundPhotos;
  const groundMaterial = createFarGroundMaterial({mouths, photos});
  const fine = new THREE.Mesh(terrainGeometry(FINE, {fineWhere: needsFineGround}), groundMaterial);
  const coarse = new THREE.Mesh(terrainGeometry(COARSE, {skip: FINE, drop: COARSE.drop}), groundMaterial);
  fine.name = 'Far Side ground (near)'; coarse.name = 'Far Side ground (far)';
  fine.receiveShadow = coarse.receiveShadow = true;
  land.add(fine, coarse);

  const water = createFarWaterMaterial();
  const river = new THREE.Mesh(riverGeometry(), water.material); river.name = 'Far Side river';
  const pond = new THREE.Mesh(pondGeometry(), water.material); pond.name = 'The Top Pond';
  river.renderOrder = pond.renderOrder = FAR_WATER.renderOrder;
  land.add(river, pond);
  // Reeds in patches along the pond's gentle, muddy shore (drawn in code, so they stand before the kit arrives).
  const reeds = createReeds(farPondEdge().reeds.map(r => place(r.x, r.y - .05, r.z, r.yaw, r.size)));
  land.add(reeds);

  // The veils at the bore's two mouths, a few metres in, across the bore (which falls 1 in 10 going south).
  const veils = {'far-side': createMouthVeil('Far Side mouth veil'), scablands: createMouthVeil('Scablands mouth veil')};
  const inward = 3, centre = FAR_JOIN.radius * .55;
  const farMouth = FAR_JOIN.farSide.mouth, homeMouth = FAR_JOIN.scablands.mouth;
  veils['far-side'].position.set(farMouth.x, farMouth.y + centre + inward * FAR_JOIN.grade, farMouth.z - inward);
  veils.scablands.position.set(homeMouth.x, homeMouth.y + centre - inward * FAR_JOIN.grade, homeMouth.z + inward);
  for (const veil of Object.values(veils)) { veil.rotation.x = Math.atan(FAR_JOIN.grade); group.add(veil); }

  let wheel = null, retired = false;
  const ready = Promise.resolve().then(() => loadAsset(FAR_SIDE_ASSET)).then(asset => {
    if (retired) return false;
    if (!asset?.scene) throw Error('The Far Side art has no scene.');
    const part = name => {
      const source = asset.scene.getObjectByName(name);
      if (!source) throw Error(`The Far Side art is missing ${name}.`);
      return source;
    };
    for (const item of FAR_KIT) {
      const copy = part(item.part).clone(true);
      copy.position.set(item.x, Number.isFinite(item.inWater) ? FAR_LAND.pondWater - item.inWater : farSideHeightAt(item.x, item.z), item.z);
      copy.rotation.set(0, item.yaw, 0);
      copy.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
      land.add(copy);
      if (item.part === 'highwater-mill') wheel = copy.getObjectByName('highwater-mill:wheel');
    }
    // The portal at each mouth, sized to the bore: its arch's centre on the bore's centre.
    const scale = FAR_JOIN.radius / PORTAL_ARCH.radius, drop = FAR_JOIN.radius * .55 - PORTAL_ARCH.centre * scale;
    const far = FAR_JOIN.farSide.mouth, home = FAR_JOIN.scablands.mouth;
    const farPortal = part('tunnel-portal').clone(true);
    farPortal.scale.setScalar(scale); farPortal.rotation.y = Math.PI;
    farPortal.position.set(far.x - ORIGIN.x, far.y + drop, far.z - ORIGIN.z - 2.6 * scale);
    const homePortal = part('tunnel-portal').clone(true);
    homePortal.scale.setScalar(scale);
    homePortal.position.set(home.x, home.y + drop, home.z + 3.1 * scale);
    for (const portal of [farPortal, homePortal]) litLamps(portal);
    land.add(farPortal); scablandsSide.add(homePortal);
    // Trees on the valley's sides, sheep and grass on the meadow by the low road, wet rocks along the river.
    const trees = scatter(46, 7, {minX: -420, maxX: 520, minZ: -400, maxZ: 320, keepOff: 14});
    const tall = trees.filter((_, i) => i % 2 === 0), small = trees.filter((_, i) => i % 2 === 1);
    land.add(instanced(part('conifer-tall'), tall.map(t => place(t.x, t.y - .1, t.z, t.yaw, t.size)), 'Far Side tall conifers'));
    land.add(instanced(part('conifer-small'), small.map(t => place(t.x, t.y - .1, t.z, t.yaw, t.size)), 'Far Side small conifers'));
    const grass = scatter(260, 11, {minX: -60, maxX: 320, minZ: -400, maxZ: 120, keepOff: .6, slopeMax: .6});
    land.add(instanced(part('grass-clump'), grass.map(g => place(g.x, g.y, g.z, g.yaw, g.size * 1.2)), 'Far Side grass'));
    const rocks = scatter(26, 23, {minX: -20, maxX: 420, minZ: -430, maxZ: 120, keepOff: 4,
      near: (x, z) => nearestOnLine(FAR_RIVER, x, z).distance < FAR_LAND.riverHalfWidth + 10});
    land.add(instanced(part('wet-rock'), rocks.map(r => place(r.x, r.y - .15, r.z, r.yaw, r.size)), 'Far Side wet rocks'));
    // The Top Pond's edge: a few groups of wet stones, half in the water, where its bank is steep.
    land.add(instanced(part('wet-rock'), farPondEdge().stones.map(r => place(r.x, r.y - .12 * r.size, r.z, r.yaw, r.size)), 'Top Pond stones'));
    const sheep = scatter(6, 31, {minX: 90, maxX: 260, minZ: 0, maxZ: 90, keepOff: 10});
    for (const one of sheep) {
      const copy = part('sheep').clone(true);
      copy.position.set(one.x, one.y, one.z); copy.rotation.y = one.yaw; land.add(copy);
    }
    group.userData.assetStatus = 'ready';
    return true;
  }).catch(error => {
    if (!retired) { group.userData.assetStatus = 'failed'; group.userData.loadErrors.push(String(error?.message || error)); }
    return false;
  });

  let inside = false;
  function update(x, z) {
    inside = Number.isFinite(x) && Number.isFinite(z) && inFarSide(x, z);
    land.visible = inside;
    return inside;
  }
  function animate(seconds) {
    // The wheel turns on X at its own origin, slowly, as the race drives it.
    if (wheel && land.visible) wheel.rotation.x = -seconds * .55;
    if (land.visible) { water.animate(seconds); reeds.userData.farReeds.animate(seconds); }
  }
  // After a join the mouth ahead is veiled, and the veil clears (`record` is the state's `farSideJoin`). A scene made after a
  // join, or a race started again, shows no veil.
  let joinSeen = null, joinTo = null, sinceJoin = Infinity;
  function join(record, dt = 0) {
    const count = record?.count ?? 0;
    if (joinSeen === null || count < joinSeen) joinSeen = count;
    else if (count > joinSeen) { joinSeen = count; joinTo = record.to; sinceJoin = 0; }
    else sinceJoin += Math.max(0, Number(dt) || 0);
    for (const [to, veil] of Object.entries(veils)) {
      veil.material.opacity = to === joinTo ? mouthVeilOpacity(sinceJoin) : 0;
      veil.visible = veil.material.opacity > .002;
    }
    return veils[joinTo]?.material.opacity ?? 0;
  }
  function dispose() {
    if (retired) return;
    retired = true;
    const geometries = new Set(), materials = new Set();
    group.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) materials.add(material);
      if (node.customDepthMaterial) materials.add(node.customDepthMaterial); // the reeds' shadows
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    group.clear();
    photos?.dispose?.();
    group.userData.assetStatus = 'retired';
  }
  group.userData.assetStatus = 'loading'; group.userData.loadErrors = [];
  update(NaN, NaN);
  // How hard rain falls (0 to 1), from the rain view each frame: the rings spread on the water and the reeds sway harder
  // only while it rains.
  const rain = level => { reeds.userData.farReeds.rain(level); return water.rain(level); };
  return {group, land, scablandsSide, ready, update, animate, join, rain, dispose, isInside: () => inside,
    veilOpacity: () => veils[joinTo]?.material.opacity ?? 0};
}

// The Scablands' drawn feet stand a car or a person on the Scablands' near ground as it is drawn (src/world/scablands-drawn-
// feet.js). In the Far Side that ground is hidden, and the Far Side's own is drawn at the ground's true heights, so there is
// nothing to shift by: in the first look a car at the Top Pond was drawn 1.2 m down, in the grass, to meet the hidden mesh.
export function farSideDrawnFeet(feet) {
  const still = (object, seconds) => {
    const data = object.userData ?? (object.userData = {});
    data.scablandsFeet = {blocked: true, value: 0, offset: 0, start: seconds};
    return 0;
  };
  return {...feet,
    groundAt: (x, z) => inFarSide(x, z) ? farSideWorldHeightAt(x, z) : feet.groundAt(x, z),
    standingAt: (x, z) => inFarSide(x, z) ? farSideWorldHeightAt(x, z) : feet.standingAt(x, z),
    shift: (x, z, ...rest) => inFarSide(x, z) ? 0 : feet.shift(x, z, ...rest),
    shiftFor: (object, seconds, x, z, ...rest) => inFarSide(x, z) ? still(object, seconds) : feet.shiftFor(object, seconds, x, z, ...rest)};
}
