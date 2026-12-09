// FAR-REGION: the Far Side, drawn. Drawing only: nothing here reads or writes a rule (the region's rules are the pure files
// beside this one). It draws from the same data the driving reads: the ground's heights (far-side-land.js), what each kind of
// ground is (far-side-ground.js's tests, here as colours), the river's and the pond's water, and WW-ART-FAR's kit placed by
// far-side-kit.js. The Scablands' scene makes it when a course has the Far Side open (src/world/scablands-scene.js), shows the
// land only while the player is in it, and keeps the portal at the Scablands' mouth in view from the Scablands side.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {FAR_JOIN} from './far-side-join.js';
import {FAR_LAND, FAR_RIVER, farSideHeightAt, farTrackDistance, inLongBottom, nearestOnLine, onTheTeeth} from './far-side-land.js';
import {FAR_SIDE_REGION, farSideWorldHeightAt, inFarSide} from './far-side-region.js';
import {FAR_KIT, PORTAL_ARCH} from './far-side-kit.js';

export const FAR_SIDE_ASSET = '/assets/models/wasteland/far-side/far-side.glb';
const ORIGIN = FAR_SIDE_REGION.origin;

// ---- Colours of the ground ------------------------------------------------------------------------------------------------
const COLOURS = {
  meadow: new THREE.Color(0x4c6a33), meadowDark: new THREE.Color(0x3a5428), meadowPale: new THREE.Color(0x6a7a3e),
  mud: new THREE.Color(0x3e3124), mudWet: new THREE.Color(0x2e261d),
  track: new THREE.Color(0x6a604f), rock: new THREE.Color(0x56544f), rockMoss: new THREE.Color(0x4a5640),
  bed: new THREE.Color(0x3a3a33), bank: new THREE.Color(0x4a4636),
};
const rand = (x, z) => {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
const scratch = new THREE.Color();

function groundColour(x, z, slope, target) {
  const river = nearestOnLine(FAR_RIVER, x, z), y = farSideHeightAt(x, z);
  const n = rand(Math.floor(x / 3), Math.floor(z / 3)), broad = .5 + .5 * Math.sin(x * .021 + z * .017) * Math.cos(z * .013 - x * .008);
  if (river.distance < FAR_LAND.riverHalfWidth && y < river.y + .05) return target.copy(COLOURS.bed).multiplyScalar(.85 + .3 * n);
  if (Math.hypot(x - -180, z - 150) < FAR_LAND.pondBasin && y < FAR_LAND.pondWater + .05) return target.copy(COLOURS.bed);
  if (onTheTeeth(x, z) || slope > .55) {
    target.copy(COLOURS.rock).lerp(COLOURS.rockMoss, smooth((.9 - slope) / .4) * (.4 + .5 * broad));
    return target.multiplyScalar(.8 + .35 * n);
  }
  const track = farTrackDistance(x, z);
  if (track < FAR_LAND.trackHalfWidth + 1) {
    target.copy(COLOURS.track).multiplyScalar(.85 + .25 * n);
    // The verge: grass creeps in at the edge.
    return target.lerp(COLOURS.meadowDark, smooth((track - FAR_LAND.trackHalfWidth + 1) / 2) * .6);
  }
  if (inLongBottom(x, z)) return target.copy(COLOURS.mud).lerp(COLOURS.mudWet, .3 + .5 * n);
  if (river.distance < FAR_LAND.riverHalfWidth + 4) return target.copy(COLOURS.bank).lerp(COLOURS.meadowDark, smooth((river.distance - FAR_LAND.riverHalfWidth) / 4));
  target.copy(COLOURS.meadow).lerp(COLOURS.meadowDark, broad * .7).lerp(COLOURS.meadowPale, n * .25 * (1 - broad));
  // Steeper ground shows more earth between the grass.
  return target.lerp(COLOURS.bank, smooth((slope - .25) / .3) * .5);
}

// ---- The terrain ------------------------------------------------------------------------------------------------------------
// A fine grid where the action is and a coarse one out to the rim, with a hole where the fine one lies. Both in the Far Side's
// frame (the group stands at its origin), with world heights.
const FINE = Object.freeze({minX: -260, maxX: 360, minZ: -452, maxZ: 252, step: 4});
const COARSE = Object.freeze({minX: FAR_SIDE_REGION.bounds.minX, maxX: FAR_SIDE_REGION.bounds.maxX,
  minZ: FAR_SIDE_REGION.bounds.minZ, maxZ: FAR_SIDE_REGION.bounds.maxZ, step: 20, drop: .35});

function terrainGeometry(grid, {skip = null, drop = 0} = {}) {
  const across = Math.round((grid.maxX - grid.minX) / grid.step) + 1, down = Math.round((grid.maxZ - grid.minZ) / grid.step) + 1;
  const positions = new Float32Array(across * down * 3), colours = new Float32Array(across * down * 3), indices = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const x = grid.minX + i * grid.step, z = grid.minZ + j * grid.step, y = farSideHeightAt(x, z), k = (j * across + i) * 3;
    const slope = Math.hypot(farSideHeightAt(x + 1, z) - farSideHeightAt(x - 1, z), farSideHeightAt(x, z + 1) - farSideHeightAt(x, z - 1)) / 2;
    positions[k] = x; positions[k + 1] = y - drop; positions[k + 2] = z;
    groundColour(x, z, slope, scratch);
    colours[k] = scratch.r; colours[k + 1] = scratch.g; colours[k + 2] = scratch.b;
  }
  for (let j = 0; j < down - 1; j++) for (let i = 0; i < across - 1; i++) {
    const x0 = grid.minX + i * grid.step, z0 = grid.minZ + j * grid.step;
    if (skip && x0 >= skip.minX && x0 + grid.step <= skip.maxX && z0 >= skip.minZ && z0 + grid.step <= skip.maxZ) continue;
    const a = j * across + i, b = a + 1, c = a + across, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// The bore's open mouth cuts the ground drawn over it, as the Scablands' ground does (src/world/scablands-ground-look.js): a
// capsule from the mouth inward, open on its outer side so that the bench in front of the mouth is never cut.
function cutsMouths(material, mouths) {
  const starts = mouths.map(m => new THREE.Vector3(m.start.x, m.start.y, m.start.z));
  const ends = mouths.map(m => new THREE.Vector3(m.end.x, m.end.y, m.end.z));
  while (starts.length < 2) { starts.push(new THREE.Vector3(0, -1e6, 0)); ends.push(new THREE.Vector3(1, -1e6, 0)); }
  const radii = [...mouths.map(m => m.radius), 0, 0].slice(0, 2);
  material.onBeforeCompile = shader => {
    shader.uniforms.uMouthStart = {value: starts.slice(0, 2)};
    shader.uniforms.uMouthEnd = {value: ends.slice(0, 2)};
    shader.uniforms.uMouthRadius = {value: radii};
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFarWorld;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFarWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vFarWorld;uniform vec3 uMouthStart[2];uniform vec3 uMouthEnd[2];uniform float uMouthRadius[2];')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for(int i=0;i<2;i++){
          vec3 a=uMouthStart[i],d=uMouthEnd[i]-a,p=vFarWorld-a;
          float t=dot(p,d)/max(dot(d,d),1e-8);
          if(t<0.0||t>1.0)continue;
          vec3 q=p-d*t;if(dot(q,q)<uMouthRadius[i]*uMouthRadius[i])discard;
        }`);
  };
  material.customProgramCacheKey = () => 'far-side-ground-mouths';
  return material;
}

// ---- Water ------------------------------------------------------------------------------------------------------------------
// The river's water: a sheet at the water's level over its channel, laid on a 2 m grid along the river's line. (A ribbon of rows
// offset from the line folded over itself at the tight bends by the ford and showed as pale slivers in the first look.) The
// sheet reaches 3 m past the channel's edge, where the banks stand above it and hide its own edge.
function riverGeometry() {
  const step = 2, reach = FAR_LAND.riverHalfWidth + 3, points = FAR_RIVER.points, cells = new Set();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    for (let gx = Math.floor((Math.min(a.x, b.x) - reach) / step); gx <= Math.ceil((Math.max(a.x, b.x) + reach) / step); gx++)
      for (let gz = Math.floor((Math.min(a.z, b.z) - reach) / step); gz <= Math.ceil((Math.max(a.z, b.z) + reach) / step); gz++)
        if (nearestOnLine(FAR_RIVER, (gx + .5) * step, (gz + .5) * step).distance < reach) cells.add(gx * 100000 + gz);
  }
  const positions = [], indices = [], vertices = new Map();
  const vertex = (gx, gz) => {
    const key = gx * 100000 + gz;
    if (!vertices.has(key)) {
      const x = gx * step, z = gz * step;
      vertices.set(key, positions.length / 3);
      positions.push(x, nearestOnLine(FAR_RIVER, x, z).y + .03, z);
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
 * says whether they are in it; `animate(seconds)` turns the mill's wheel.
 */
export function createFarSideScene({tunnels, loadAsset = path => new GLTFLoader().loadAsync(path)} = {}) {
  const group = new THREE.Group(); group.name = 'The Far Side';
  const land = new THREE.Group(); land.name = 'The Far Side land';
  land.position.set(ORIGIN.x, 0, ORIGIN.z);
  const scablandsSide = new THREE.Group(); scablandsSide.name = 'The Far Side: the Scablands mouth';
  group.add(land, scablandsSide);

  const mouths = (tunnels?.mouths ?? []).filter(mouth => inFarSide(mouth.start.x, mouth.start.z));
  const groundMaterial = cutsMouths(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .96, metalness: 0}), mouths);
  const fine = new THREE.Mesh(terrainGeometry(FINE), groundMaterial);
  const coarse = new THREE.Mesh(terrainGeometry(COARSE, {skip: FINE, drop: COARSE.drop}), groundMaterial);
  fine.name = 'Far Side ground (near)'; coarse.name = 'Far Side ground (far)';
  fine.receiveShadow = coarse.receiveShadow = true;
  land.add(fine, coarse);

  const waterMaterial = new THREE.MeshStandardMaterial({color: 0x34423f, roughness: .08, metalness: .15, transparent: true, opacity: .88});
  const river = new THREE.Mesh(riverGeometry(), waterMaterial); river.name = 'Far Side river';
  const pondShape = new THREE.CircleGeometry(FAR_LAND.pondBasin + .5, 48); pondShape.rotateX(-Math.PI / 2);
  const pond = new THREE.Mesh(pondShape, waterMaterial); pond.name = 'The Top Pond';
  pond.position.set(-180, FAR_LAND.pondWater + .03, 150);
  land.add(river, pond);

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
      copy.position.set(item.x, farSideHeightAt(item.x, item.z), item.z);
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
  }
  function dispose() {
    if (retired) return;
    retired = true;
    const geometries = new Set(), materials = new Set();
    group.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    group.clear();
    group.userData.assetStatus = 'retired';
  }
  group.userData.assetStatus = 'loading'; group.userData.loadErrors = [];
  update(NaN, NaN);
  return {group, land, scablandsSide, ready, update, animate, dispose, isInside: () => inside};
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
