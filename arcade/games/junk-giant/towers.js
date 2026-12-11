// Junk Giant's buildings in 3D (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look"). A building is stacked storeys clad in
// The Duel's own Town materials (galvanised tin, rusted steel, container white, red oxide, weathered plank, read from
// homes.glb), a slab between each stack, crowned with one of Tin Town's own buildings at its true size, with a shop at
// the street. Its face is the rules' grid of windows (arcade/games/junk-giant/rules.js): a window is a frame with glass,
// smashed glass after the first punch and a torn hole after the second; steel windows are shutters that dent and tear.
// Cracks spread round the holes, and the whole face cracks when it shakes; then it sinks into the street in its dust and
// leaves a heap.
//
// Lengths are the rules' points: x along the street, y up from the street, z out of the face (the face is z = 0).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeRng} from '../../kit/seeded.js';
import {SQUARE, windowIndex} from './rules.js';
import {crackTexture, glassTexture, roomsTexture, smashedTexture} from './textures.js';

const DEPTH = 34, ROOM = 7, TILE = 12, SHOP_ROWS = 2;
// The window in a 10-point square: an opening 6 wide and 6.4 tall.
const OPEN = Object.freeze({x0: 2, x1: 8, y0: 2.2, y1: 8.6});
// How long the sinking takes, after the rules' fall begins (the picture runs on a little past the rules).
export const SINK_SECONDS = 2.4;

// Each place's stacks: which Town materials clad it, which slab sits between stacks, which buildings crown it.
const LOOKS = Object.freeze({
  'TIN TOWN': {clad: ['galvanised-tin', 'rusted-steel', 'weathered-plank', 'red-oxide', 'paint-blue'], slab: 'weathered-plank',
    crowns: ['shack-a', 'shack-b', 'stack-a', 'shack-c'], signs: ['TRADING', 'SCRAP', 'BUNKS', 'FORGE GOODS']},
  'THE DEAD MALL': {clad: ['container-white', 'sand', 'paint-blue', 'container-white'], slab: 'sand',
    crowns: ['block-a', 'block-b', 'tent-a'], signs: ['MALL', 'FOOD COURT', 'SALE', 'OPEN']},
  'RATCHETS WALL': {clad: ['rusted-steel', 'red-oxide', 'iron-dark', 'galvanised-tin'], slab: 'iron-dark',
    crowns: ['stack-b', 'shack-b', 'block-b'], signs: ['RATCHET', 'GATE', 'NO ENTRY', 'GUARDS']},
  'THE BONEYARD': {clad: ['galvanised-tin', 'container-white', 'rusted-steel', 'weathered-plank'], slab: 'sand',
    crowns: ['shack-c', 'tent-b', 'stack-a'], signs: ['PARTS', 'WINGS', 'HANGAR', 'SALVAGE']},
});
const STAND_IN = Object.freeze({'galvanised-tin': 0x8a8f90, 'rusted-steel': 0x7a4a30, 'container-white': 0xc8c2b4,
  'red-oxide': 0x8a3a26, 'paint-blue': 0x3a5a7a, 'weathered-plank': 0x8a7258, 'iron-dark': 0x2e2a28, sand: 0xb8a482});

// Geometry gathered by material, then merged: one mesh for each material of a building.
class Builder {
  constructor() { this.parts = new Map(); }
  add(key, geometry) {
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(geometry);
  }
  // A flat piece facing out of the face, at depth z, its texture laid in points.
  rect(key, x0, y0, x1, y1, z = 0, tile = TILE) {
    if (x1 - x0 <= 0 || y1 - y0 <= 0) return;
    const geometry = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
    geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
    worldUv(geometry, tile, 'xy');
    this.add(key, geometry);
  }
  box(key, x0, y0, z0, x1, y1, z1, tile = TILE) {
    const geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    worldUv(geometry, tile, 'box');
    this.add(key, geometry);
  }
  shape(key, shape, z = 0, tile = TILE) {
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.translate(0, 0, z);
    worldUv(geometry, tile, 'xy');
    this.add(key, geometry);
  }
  meshes(materialFor) {
    const group = new THREE.Group();
    for (const [key, pieces] of this.parts) {
      const geometry = mergeGeometries(pieces.map(piece => piece.index ? piece.toNonIndexed() : piece), false);
      for (const piece of pieces) piece.dispose();
      if (!geometry) continue;
      const mesh = new THREE.Mesh(geometry, materialFor(key));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

// Texture coordinates laid in points, so every surface of every building shows its material at one size.
function worldUv(geometry, tile, how) {
  const position = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    let u = x, v = y;
    if (how === 'box') {
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
      if (nx > .5) u = z; else if (ny > .5) v = z;
    }
    uv.setXY(i, u / tile, v / tile);
  }
  uv.needsUpdate = true;
}

// A torn hole: the cladding round a jagged opening almost the size of the square.
function tornShape(x, y, rand) {
  const outer = new THREE.Shape([new THREE.Vector2(x, y), new THREE.Vector2(x + SQUARE, y), new THREE.Vector2(x + SQUARE, y + SQUARE),
    new THREE.Vector2(x, y + SQUARE)]);
  const points = [], steps = 16;
  for (let i = 0; i < steps; i++) {
    const a = i / steps * Math.PI * 2, r = 4.1 + rand.float() * .9 - (i % 2) * rand.float() * 1.3;
    const px = Math.max(.4, Math.min(SQUARE - .4, SQUARE / 2 + Math.cos(a) * r * 1.15));
    const py = Math.max(.4, Math.min(SQUARE - .4, SQUARE / 2 + Math.sin(a) * r * 1.15));
    points.push(new THREE.Vector2(x + px, y + py));
  }
  outer.holes.push(new THREE.Path(points.reverse()));
  return outer;
}

function signTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8cfb8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(90,60,40,.35)';
  for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * 256, Math.random() * 64, 2 + Math.random() * 18, 1 + Math.random() * 3);
  ctx.fillStyle = '#7a2418';
  ctx.font = 'bold 40px "Arial Black", "DejaVu Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34, 236);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Shared pieces for every building: glass, smashed glass, shutters, cracks, the rooms.
const shared = {};
function sharedPieces(assets) {
  if (shared.ready) return shared;
  shared.ready = true;
  shared.pane = new THREE.PlaneGeometry(OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0);
  shared.crack = new THREE.PlaneGeometry(13, 13);
  shared.glass = new THREE.MeshStandardMaterial({map: glassTexture(), roughness: .12, metalness: .35, transparent: true, opacity: .72,
    emissive: 0x223038, emissiveIntensity: .25});
  shared.smashed = new THREE.MeshStandardMaterial({map: smashedTexture(), roughness: .2, metalness: .3, transparent: true,
    alphaTest: .05, side: THREE.DoubleSide});
  const tin = assets.material('galvanised-tin');
  shared.shutter = new THREE.MeshStandardMaterial({map: tin?.map ?? null, color: 0x9aa0a4, roughness: .55, metalness: .6,
    side: THREE.DoubleSide});
  shared.cracks = new THREE.MeshBasicMaterial({map: crackTexture(), transparent: true, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: .9});
  shared.floor = new THREE.MeshStandardMaterial({color: 0x3a322a, roughness: .95});
  shared.dark = new THREE.MeshStandardMaterial({color: 0x140f0c, roughness: 1});
  return shared;
}

const roomsMaterials = new Map();
function roomsMaterial(place) {
  if (!roomsMaterials.has(place)) {
    const map = roomsTexture(place);
    roomsMaterials.set(place, new THREE.MeshStandardMaterial({map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .42,
      roughness: 1, color: 0x8a8070}));
  }
  return roomsMaterials.get(place);
}

// One building of a day. `tower` is the rules' tower; `look` is {place, seed}.
export function createTower(tower, look, assets) {
  const parts = sharedPieces(assets);
  const style = LOOKS[look.place] ?? LOOKS['TIN TOWN'];
  const rand = makeRng((look.seed ^ (tower.id + 1) * 2654435761) >>> 0);
  const W = tower.cols * SQUARE, H = tower.rows * SQUARE, cells = tower.cols * tower.rows;
  const steel = tower.hp.map(hp => hp >= 3);
  const materials = new Map();
  const materialFor = key => {
    if (!materials.has(key)) {
      const town = assets.material(key);
      materials.set(key, town ?? new THREE.MeshStandardMaterial({color: STAND_IN[key] ?? 0x888888, roughness: .85}));
    }
    return materials.get(key);
  };

  // The stacks: from the shop up, two to four storeys each, each in a Town material.
  const stacks = [];
  for (let row = SHOP_ROWS; row < tower.rows;) {
    const size = Math.min(tower.rows - row, rand.int(2, 4));
    stacks.push({from: row, to: row + size, clad: rand.pick(style.clad)});
    row += size;
  }
  const cladAt = row => (stacks.find(stack => row >= stack.from && row < stack.to) ?? stacks[0]).clad;
  const stackEdge = row => stacks.some(stack => stack.from === row);

  const root = new THREE.Group();
  root.position.set(tower.left, 0, 0);
  const sway = new THREE.Group();
  root.add(sway);

  // What stays put: the body behind the face, the rooms, the shop, the roof and its crown.
  const body = new Builder();
  for (const stack of stacks) {
    const y0 = stack.from * SQUARE, y1 = stack.to * SQUARE;
    body.box(stack.clad, .3, y0, -DEPTH, W - .3, y1, -ROOM - .5);
  }
  body.box('rusted-steel', .3, 0, -DEPTH, W - .3, SHOP_ROWS * SQUARE, -ROOM - .5);
  // Corner posts down the face, and a slab where each stack sits on the one below.
  for (const x of [-.6, W - .6]) body.box('iron-dark', x, 0, -1.2, x + 1.2, H, .9);
  for (const stack of stacks) body.box(style.slab, -1.2, stack.from * SQUARE - .9, -DEPTH - 1, W + 1.2, stack.from * SQUARE + .7, 1.6, 8);
  // The roof, its parapet, a water tank and an aerial.
  body.box(style.slab, -1.2, H - .2, -DEPTH - 1, W + 1.2, H + 1.4, 1.6, 8);
  body.box('iron-dark', -1, H + 1.4, .4, W + 1, H + 3, 1.4);
  // The rooms behind the windows: floors at each storey, lit walls at the back.
  const rooms = new THREE.Mesh(new THREE.PlaneGeometry(W, H - SHOP_ROWS * SQUARE), roomsMaterial(look.place));
  rooms.geometry.translate(W / 2, SHOP_ROWS * SQUARE + (H - SHOP_ROWS * SQUARE) / 2, -ROOM);
  worldUv(rooms.geometry, 40, 'xy');
  const roomFloors = new Builder();
  for (let row = SHOP_ROWS; row < tower.rows; row++) roomFloors.box('floor', 0, row * SQUARE - .5, -ROOM, W, row * SQUARE + .5, -.2);
  // The shop at the street: a roller shutter, an awning and a sign.
  body.rect('iron-dark', 0, 0, W, 15, -1.8);
  body.rect(cladAt(SHOP_ROWS), 0, 15, W, SHOP_ROWS * SQUARE);
  body.rect(cladAt(SHOP_ROWS), 0, 0, 2.5, 15);
  body.rect(cladAt(SHOP_ROWS), W - 2.5, 0, W, 15);
  body.box('galvanised-tin', 2.5, .2, -1.4, W - 2.5, 13.6, -.9, 5);
  for (let y = 1.5; y < 13.5; y += 1.4) body.box('iron-dark', 2.5, y, -.95, W - 2.5, y + .25, -.75);
  body.box(rand.pick(['red-oxide', 'paint-blue']), -.5, 14.6, -1, W + .5, 15.6, 5.2);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, 3.6), new THREE.MeshStandardMaterial({map: signTexture(rand.pick(style.signs)), roughness: .9}));
  sign.position.set(W / 2, 17.8, .7);
  sway.add(body.meshes(materialFor), roomFloors.meshes(() => parts.floor), rooms, sign);

  // The crown: one of Tin Town's own buildings on the roof, at its true size (four points to the metre).
  const crownName = rand.pick(style.crowns), crown = assets.part('homes', crownName);
  if (crown) {
    const size = crown.userData.size, scale = Math.min(4, (W + 6) / Math.max(size.x, size.z * .9));
    crown.scale.setScalar(scale);
    crown.position.set(W / 2, H + 1.4, -DEPTH / 2);
    crown.rotation.y = rand.chance(.5) ? 0 : Math.PI;
    sway.add(crown);
  }

  // The face: rebuilt whenever a window is holed.
  let face = null;
  const instanced = (geometry, material) => {
    const mesh = new THREE.InstancedMesh(geometry, material, cells);
    mesh.count = 0;
    mesh.frustumCulled = false;
    sway.add(mesh);
    return mesh;
  };
  const glass = instanced(parts.pane, parts.glass), smashed = instanced(parts.pane, parts.smashed);
  const shutters = instanced(parts.pane, parts.shutter), cracks = instanced(parts.crack, parts.cracks);
  glass.renderOrder = smashed.renderOrder = 2;
  const turn = Array.from({length: cells}, () => rand.float() * Math.PI * 2);
  const tear = Array.from({length: cells}, () => ({x: rand.float() - .5, y: rand.float() - .5}));

  const isHole = (row, col) => row >= 0 && row < tower.rows && col >= 0 && col < tower.cols && tower.hp[windowIndex(tower, row, col)] <= 0;
  function buildFace() {
    if (face) { sway.remove(face); face.traverse(item => item.geometry?.dispose()); }
    const builder = new Builder();
    const holeRand = makeRng((look.seed + tower.id * 7919) >>> 0);
    for (let row = SHOP_ROWS; row < tower.rows; row++) for (let col = 0; col < tower.cols; col++) {
      const x = col * SQUARE, y = row * SQUARE, clad = cladAt(row);
      if (isHole(row, col)) {
        builder.shape(clad, tornShape(x, y, holeRand), 0);
        // Bent bars where the wall tore.
        builder.box('iron-dark', x + 1 + holeRand.float() * 7, y + .3, -.3, x + 1.6 + holeRand.float() * 7, y + 2 + holeRand.float() * 3, .6);
      } else {
        builder.rect(clad, x, y, x + SQUARE, y + OPEN.y0);
        builder.rect(clad, x, y + OPEN.y1, x + SQUARE, y + SQUARE);
        builder.rect(clad, x, y + OPEN.y0, x + OPEN.x0, y + OPEN.y1);
        builder.rect(clad, x + OPEN.x1, y + OPEN.y0, x + SQUARE, y + OPEN.y1);
        // The frame round the opening, and its sill.
        builder.box('iron-dark', x + OPEN.x0 - .5, y + OPEN.y0 - .5, -.6, x + OPEN.x1 + .5, y + OPEN.y0, .5);
        builder.box('iron-dark', x + OPEN.x0 - .5, y + OPEN.y1, -.6, x + OPEN.x1 + .5, y + OPEN.y1 + .5, .5);
        builder.box('iron-dark', x + OPEN.x0 - .5, y + OPEN.y0, -.6, x + OPEN.x0, y + OPEN.y1, .5);
        builder.box('iron-dark', x + OPEN.x1, y + OPEN.y0, -.6, x + OPEN.x1 + .5, y + OPEN.y1, .5);
        builder.box(cladAt(row) === 'iron-dark' ? 'sand' : 'iron-dark', x + OPEN.x0 - 1, y + OPEN.y0 - 1.1, -.6, x + OPEN.x1 + 1, y + OPEN.y0 - .5, 1.3);
      }
      // A ledge along each storey, broken where the holes above and below it meet.
      if (!stackEdge(row) && !(isHole(row, col) && isHole(row - 1, col))) builder.box('iron-dark', x, y - .35, -.4, x + SQUARE, y + .35, .8);
    }
    face = builder.meshes(materialFor);
    sway.add(face);
  }

  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3(),
    euler = new THREE.Euler();
  function placeAll(shaking) {
    glass.count = smashed.count = shutters.count = cracks.count = 0;
    for (let row = SHOP_ROWS; row < tower.rows; row++) for (let col = 0; col < tower.cols; col++) {
      const index = windowIndex(tower, row, col), hp = tower.hp[index];
      const cx = col * SQUARE + (OPEN.x0 + OPEN.x1) / 2, cy = row * SQUARE + (OPEN.y0 + OPEN.y1) / 2;
      if (hp > 0) {
        if (steel[index]) {
          // A shutter: whole, then dented and tilted, then torn half off.
          const hurt = 3 - hp;
          euler.set(hurt * .12 * tear[index].y, hurt * .2 * tear[index].x, hurt * .16 * tear[index].x);
          rotation.setFromEuler(euler);
          position.set(cx + hurt * tear[index].x * .8, cy - hurt * hurt * .5, -.7 + hurt * .3);
          scale.set(1, hurt === 2 ? .7 : 1, 1);
          shutters.setMatrixAt(shutters.count++, matrix.compose(position, rotation, scale));
        } else {
          rotation.identity();
          position.set(cx, cy, hp >= 2 ? -.5 : -.45);
          scale.set(1, 1, 1);
          (hp >= 2 ? glass : smashed).setMatrixAt((hp >= 2 ? glass.count++ : smashed.count++), matrix.compose(position, rotation, scale));
        }
      }
      // Cracks: round every hole, more of them as the building nears its fall, and all over when it shakes.
      const near = isHole(row - 1, col) || isHole(row + 1, col) || isHole(row, col - 1) || isHole(row, col + 1);
      const far = isHole(row - 1, col - 1) || isHole(row + 1, col + 1) || isHole(row - 1, col + 1) || isHole(row + 1, col - 1);
      const late = tower.holes >= tower.need * .6;
      if (hp > 0 && (shaking || near || (late && far))) {
        rotation.setFromEuler(euler.set(0, 0, turn[index]));
        position.set(col * SQUARE + SQUARE / 2, row * SQUARE + SQUARE / 2, .95);
        scale.setScalar(near || shaking ? 1 : .7);
        cracks.setMatrixAt(cracks.count++, matrix.compose(position, rotation, scale));
      }
    }
    for (const mesh of [glass, smashed, shutters, cracks]) mesh.instanceMatrix.needsUpdate = true;
  }

  let seen = '', fallFrom = null, holesBuilt = 0;
  buildFace();
  return {
    group: root,
    width: W,
    height: H,
    // `clock` is the go's seconds; the face is rebuilt only when a window changes.
    update(clock) {
      const signature = tower.hp.join('') + tower.state;
      if (signature !== seen) {
        const holes = tower.hp.filter(hp => hp <= 0).length;
        if (holes !== holesBuilt) { buildFace(); holesBuilt = holes; }
        seen = signature;
        placeAll(tower.state === 'shaking' || tower.state === 'falling');
      }
      // Shaking: a shudder; falling: it sinks into the street with a lean, the street hiding what has gone under.
      if (tower.state === 'shaking') {
        sway.position.set(Math.sin(clock * 61) * .7, 0, Math.sin(clock * 47) * .3);
        sway.rotation.z = Math.sin(clock * 23) * .004;
      } else if (tower.state === 'falling' || tower.state === 'down') {
        fallFrom ??= tower.state === 'down' && tower.seconds > 0 ? clock - SINK_SECONDS : clock;
        const t = Math.min(1, (clock - fallFrom) / SINK_SECONDS);
        sway.position.set(Math.sin(clock * 53) * 1.2 * (1 - t), -H * 1.05 * t * t * (1.4 - .4 * t), 0);
        sway.rotation.z = (tower.id % 2 ? 1 : -1) * .05 * t;
        sway.visible = t < 1;
      } else {
        sway.position.set(0, 0, 0);
        sway.rotation.z = 0;
        fallFrom = null;
        sway.visible = true;
      }
    },
    // When the sinking began, in the go's seconds (null while it stands).
    get fallFrom() { return fallFrom; },
    cladding: () => materialFor(stacks[0].clad),
    dispose() {
      root.traverse(item => { if (item.geometry && !Object.values(shared).includes(item.geometry)) item.geometry.dispose(); });
    },
  };
}

// The heap a fallen building leaves: chunks of its cladding, its slabs and its frames in a low mound.
export function createHeap(tower, look, assets, claddingMaterial) {
  const rand = makeRng((look.seed * 31 + tower.id * 104729) >>> 0);
  const W = tower.cols * SQUARE, pieces = new Map();
  const add = (material, geometry) => { if (!pieces.has(material)) pieces.set(material, []); pieces.get(material).push(geometry); };
  const slab = assets.material('sand') ?? new THREE.MeshStandardMaterial({color: 0xb8a482});
  const iron = assets.material('iron-dark') ?? new THREE.MeshStandardMaterial({color: 0x2e2a28});
  for (let i = 0; i < 46; i++) {
    const u = rand.float() * 2 - 1, x = W / 2 + u * (W / 2 + 6), peak = 16 * (1 - u * u);
    const w = 3 + rand.float() * 8, h = 1 + rand.float() * 4, d = 3 + rand.float() * 10;
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.rotateX((rand.float() - .5) * 1.2);
    geometry.rotateZ((rand.float() - .5) * 1.4);
    geometry.translate(x, Math.max(h / 2, rand.float() * peak), -rand.float() * DEPTH * .9 + 2);
    worldUv(geometry, TILE, 'box');
    add(i % 5 === 0 ? slab : i % 3 === 0 ? iron : claddingMaterial, geometry.toNonIndexed());
  }
  const group = new THREE.Group();
  for (const [material, list] of pieces) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.position.set(tower.left, 0, 0);
  return group;
}
