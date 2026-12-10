// The Dead Mall shoe shop's furnishings drawn in code (DRY-PUMP-SHOP-LOOK): worn plaster walls, a shop counter, slumped
// sacks and rolled blankets, and the shop's own marks (shelves with left-behind boots, a faded sign). Same level of
// detail as the brass valve (src/world/brass-valve.js): shapes with parts, colour worn into the surfaces, nothing a
// plain box. Everything is built inside the footprints the walking outlines already hold.
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// A repeatable noise in 0..1 from a position, so every build wears the same way.
const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const flat = geometry => (geometry.index ? geometry.toNonIndexed() : geometry);
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---- walls: plaster with cracks, stains and patches fallen away to brick and lath --------------------------------

const PLASTER_FRAGMENT = /* glsl */`
  varying vec3 vLocal; varying vec3 vNormalLocal;
  uniform float uSeed; uniform float uHeight;
  float wh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float wn(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(wh(i), wh(i + vec3(1,0,0)), f.x), mix(wh(i + vec3(0,1,0)), wh(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(wh(i + vec3(0,0,1)), wh(i + vec3(1,0,1)), f.x), mix(wh(i + vec3(0,1,1)), wh(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float wf(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * wn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

const PLASTER_COLOUR = /* glsl */`
  {
    vec3 p = vLocal + uSeed;
    float up = abs(vNormalLocal.y);
    float above = vLocal.y + uHeight * .5;
    vec3 plaster = diffuseColor.rgb * (.86 + .26 * wf(p * 20.));
    // Stains: long streaks run down from the top, damp darkens the foot.
    float streak = wf(vec3(p.x * 2.6 + p.z * 2.6, p.y * .55, 3.1 + uSeed));
    plaster *= mix(1., .74, smoothstep(.5, .78, streak) * smoothstep(0., 1., above / max(uHeight, .5) + .15));
    plaster *= mix(.62, 1., smoothstep(0., .9, above));
    plaster *= mix(1., .9, smoothstep(.55, .85, wf(p * 1.7 + 11.)));
    // Cracks: thin dark lines where a slowly turning noise crosses one value, a fine pair and a few big ones.
    float widen = .35 + 1.3 * wn(p * 4.3 + 2.);
    float crack = min(abs(wf(p * vec3(3.1, 2.3, 3.1)) - .5), abs(wf(p * vec3(7.3, 5.1, 7.3) + 5.) - .5) * 1.9) / widen;
    plaster *= mix(.72, 1., smoothstep(.0015, .0085, crack));
    // Patches where the plaster has come away: lath over the largest, brick over the rest.
    float fall = wf(p * 1.35 + 3.7) + (1. - smoothstep(0., 1.1, above)) * .1;
    float hole = smoothstep(.6, .63, fall);
    float u = vLocal.x + vLocal.z, row = floor(above / .075);
    float brickU = u + mod(row, 2.) * .11;
    float brickId = floor(brickU / .22) + row * 7.3;
    float mortar = step(.012, mod(above, .075)) * step(.012, mod(brickU, .22));
    vec3 brick = mix(vec3(.28, .13, .09), vec3(.42, .21, .14), wh(vec3(brickId, row, uSeed))) * (.75 + .5 * wn(p * 40.));
    brick = mix(vec3(.5, .47, .42), brick, mortar);
    float lathBand = step(.38, fract(above / .052));
    vec3 lath = mix(vec3(.12, .09, .06), vec3(.28, .2, .12), lathBand) * (.7 + .6 * wn(p * vec3(2., 60., 2.)));
    vec3 below = mix(brick, lath, smoothstep(.66, .68, fall));
    float rim = smoothstep(.6, .62, fall) - smoothstep(.63, .66, fall);
    vec3 wall = mix(plaster, below, hole) * mix(1., .55, rim);
    // The top of a broken wall is dusty and pale, and the sky face carries none of the stains.
    wall = mix(wall, diffuseColor.rgb * vec3(1.05, 1.0, .92) * (.8 + .3 * wf(p * 9.)), smoothstep(.7, .9, up) * .85);
    diffuseColor.rgb = wall;
  }
`;

// A plaster wall material for one wall: `height` is its drawn height, `seed` keeps neighbouring walls from matching.
export function wornPlaster(height, seed, colour = 0x8b806f) {
  const material = new THREE.MeshStandardMaterial({color: colour, roughness: .96, metalness: 0});
  material.onBeforeCompile = shader => {
    shader.uniforms.uSeed = {value: seed};
    shader.uniforms.uHeight = {value: height};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vNormalLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vNormalLocal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PLASTER_FRAGMENT)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + PLASTER_COLOUR);
  };
  material.customProgramCacheKey = () => 'dry-pump-plaster';
  return material;
}

// ---- small helpers for coloured parts ----------------------------------------------------------------------------

// Per-vertex colour: a base wood or cloth colour worn by grain and by `wear(position, normal)` toward `worn`.
function tinted(geometry, base, worn, wear = () => 0, grain = .25) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = g.attributes.position, normal = g.attributes.normal;
  const colors = new Float32Array(position.count * 3), colour = new THREE.Color();
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i); n.fromBufferAttribute(normal, i);
    const noise = hash(Math.round(p.x * 70), Math.round(p.y * 70), Math.round(p.z * 70));
    const patch = hash(Math.floor(p.x * 9), Math.floor(p.y * 9), Math.floor(p.z * 9));
    colour.copy(base).multiplyScalar(1 - grain * .5 + noise * grain).lerp(worn, Math.min(1, wear(p, n) * .9 + patch * .35));
    colors[i * 3] = colour.r; colors[i * 3 + 1] = colour.g; colors[i * 3 + 2] = colour.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  if (g !== geometry) geometry.dispose();
  return g;
}

const matrix = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const put = (geometry, m) => { geometry.applyMatrix4(m); return geometry; };
const mesh = (name, geometry, roughness = .9, metalness = 0) => {
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({vertexColors: true, roughness, metalness}));
  m.name = name;
  return m;
};

// ---- the counter ---------------------------------------------------------------------------------------------------

const WOOD = new THREE.Color(0x6b4a32), WOOD_WORN = new THREE.Color(0x3a2a1d), PAINT = new THREE.Color(0x4f372b), PAINT_WORN = new THREE.Color(0x6e5a46);
const RUST = new THREE.Color(0x6a3a22);

// A shop counter 2.0 m long, 0.6 m deep and 1.08 m to the top of its slab: a slab that overhangs a little, a front of
// panels each in a frame, a toe board, side panels, and a till with a drawer on top. Origin at the middle of its foot.
export function shopCounter(name = 'Shoe shop counter') {
  const parts = [];
  const long = 2, deep = .6, top = 1.08, slab = .05;
  // Carcass behind the front, so the counter is solid from the sides and the back.
  parts.push(tinted(put(new THREE.BoxGeometry(long - .06, top - slab - .1, deep - .08), matrix(0, .1 + (top - slab - .1) / 2, 0)),
    PAINT, PAINT_WORN, (p, n) => Math.max(0, .5 - p.y * .4) + (n.z > .5 ? .3 : 0)));
  // The slab: a top that overhangs the front and ends, with a worn front edge and a darker ring where cups stood.
  parts.push(tinted(put(new THREE.BoxGeometry(long + .08, slab, deep + .08), matrix(0, top - slab / 2, 0)), WOOD, WOOD_WORN,
    (p, n) => (Math.abs(n.y) < .5 ? .55 : 0) + Math.max(0, .12 - Math.hypot(p.x - .35, p.z - .02)) * 3, .35));
  // A lip of beading under the slab.
  parts.push(tinted(put(new THREE.BoxGeometry(long + .02, .025, deep + .02), matrix(0, top - slab - .0125, 0)), WOOD_WORN, WOOD_WORN, () => .2));
  // The front: five panels, each a frame with a sunk panel, a wedge of worn paint at the bottom.
  const panels = 5, pw = (long - .12) / panels;
  for (let i = 0; i < panels; i++) {
    const x = -long / 2 + .06 + pw * (i + .5), frame = (new THREE.Color().copy(PAINT).multiplyScalar(.9 + hash(i, 1, 2) * .2));
    parts.push(tinted(put(new THREE.BoxGeometry(pw - .012, top - slab - .12, .03), matrix(x, .1 + (top - slab - .12) / 2 + .01, -deep / 2 - .005)),
      frame, PAINT_WORN, (p, n) => Math.max(0, .45 - p.y * .5) + hash(i, Math.floor(p.y * 10), 1) * .2));
    parts.push(tinted(put(new THREE.BoxGeometry(pw - .1, top - slab - .3, .02), matrix(x, .1 + (top - slab - .12) / 2 + .01, -deep / 2 - .024)),
      frame.clone().multiplyScalar(.82), PAINT_WORN, (p) => Math.max(0, .35 - p.y * .4) + hash(i, 4, Math.floor(p.y * 8)) * .25));
  }
  // The shopkeeper's side: a bank of four drawers with brass pulls and label slots above two cupboard doors, in the same
  // dark wood. The overhead walking camera often sees this side, so it is drawn as carefully as the front.
  const back = deep / 2 + .005, bodyTop = top - slab - .04;
  const drawer = (x, y, w, h, i) => {
    const wood = new THREE.Color().copy(PAINT).multiplyScalar(.92 + hash(i, 7, 3) * .22);
    parts.push(tinted(put(new THREE.BoxGeometry(w, h, .03), matrix(x, y, back)), wood, PAINT_WORN, (p) => Math.max(0, .3 - (p.y - (y - h / 2)) * 2) + hash(i, Math.floor(p.x * 9), 2) * .2));
    parts.push(tinted(put(new THREE.BoxGeometry(w - .08, h - .08, .012), matrix(x, y, back + .018)), wood.clone().multiplyScalar(.8), PAINT_WORN, () => .25 + hash(i, 5, 5) * .2));
    return wood;
  };
  for (let i = 0; i < 4; i++) {
    const x = -long / 2 + .06 + (long - .12) * (i + .5) / 4, w = (long - .12) / 4 - .012;
    drawer(x, bodyTop - .12, w, .22, i);
    parts.push(tinted(put(new THREE.CylinderGeometry(.015, .015, .03, 10), matrix(x, bodyTop - .12, back + .035, Math.PI / 2)), new THREE.Color(0x8a6a2a), RUST, () => .45, .3));
    parts.push(tinted(put(new THREE.BoxGeometry(.09, .03, .008), matrix(x, bodyTop - .03, back + .022)), new THREE.Color(0x9b8a62), PAINT_WORN, () => .5, .3));
  }
  for (let i = 0; i < 2; i++) {
    const x = -long / 4 + i * long / 2, w = long / 2 - .09;
    drawer(x, .1 + (bodyTop - .26 - .1) / 2 + .03, w, bodyTop - .26 - .1 - .02, i + 4);
    parts.push(tinted(put(new THREE.BoxGeometry(.02, .16, .02), matrix(x + (i ? -1 : 1) * (w / 2 - .06), .1 + (bodyTop - .26 - .1) / 2 + .1, back + .035)), new THREE.Color(0x6b5a3a), RUST, () => .4, .3));
  }
  // The ends: a frame and a sunk panel each.
  for (const side of [-1, 1]) {
    parts.push(tinted(put(new THREE.BoxGeometry(.03, top - slab - .12, deep - .06), matrix(side * (long / 2 - .02), .1 + (top - slab - .12) / 2 + .01, 0)), PAINT, PAINT_WORN, (p) => Math.max(0, .4 - p.y * .5) + hash(side, Math.floor(p.z * 9), 3) * .2));
    parts.push(tinted(put(new THREE.BoxGeometry(.02, top - slab - .3, deep - .22), matrix(side * (long / 2 - .005), .1 + (top - slab - .12) / 2 + .01, 0)), PAINT.clone().multiplyScalar(.8), PAINT_WORN, () => .3));
  }
  // The toe board, and a rail of rust-brown iron along the front foot.
  parts.push(tinted(put(new THREE.BoxGeometry(long, .1, deep + .02), matrix(0, .05, 0)), WOOD_WORN, WOOD_WORN, () => .3));
  parts.push(tinted(put(new THREE.CylinderGeometry(.014, .014, long - .1, 8), matrix(0, .17, -deep / 2 - .05, 0, 0, Math.PI / 2)), RUST, WOOD_WORN, () => .4));
  // A till on the slab, at the right-hand end: a body, a stepped top with key rows, and a bell.
  const till = [];
  till.push(put(new THREE.BoxGeometry(.3, .16, .24), matrix(.72, top + .08, -.05)));
  till.push(put(new THREE.BoxGeometry(.3, .08, .2), matrix(.72, top + .2, -.08, -.35)));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++)
    till.push(put(new THREE.CylinderGeometry(.011, .011, .01, 8), matrix(.72 + (c - 2.5) * .042, top + .205 + r * .017, -.115 + r * .035, -.35)));
  till.push(put(new THREE.CylinderGeometry(.026, .03, .035, 10), matrix(.72, top + .17, .09)));
  parts.push(tinted(mergeGeometries(till.map(flat)), new THREE.Color(0x3d3a33), RUST, (p) => Math.max(0, .3 - p.y + top) * 2, .4));
  const merged = mergeGeometries(parts.map(flat));
  const counter = mesh(name, merged, .85);
  const group = new THREE.Group();
  group.name = name;
  group.add(counter);
  return group;
}

// ---- sacks and blanket rolls -----------------------------------------------------------------------------------------

const SACK = new THREE.Color(0x6e6753), SACK_ASH = new THREE.Color(0x8d8a80), SACK_STAIN = new THREE.Color(0x40382c);

// One sack: a boxy slumped body creased by folds, pinched only at the shoulder to a short gathered neck with a frill.
function sackGeometry(random, w, h, d) {
  const sphere = mergeVertices(new THREE.SphereGeometry(1, 34, 26).deleteAttribute('uv'));
  const position = sphere.attributes.position;
  const lean = (random() - .5) * .3, wob = random() * 10;
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const angle = Math.atan2(z, x);
    // A sack is nearer a pillow than a ball: push the round body toward a box.
    const box = Math.pow(1 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z), .001), .26);
    x *= box; y *= box; z *= box;
    // Folds run down the cloth and one slump crease goes round the middle.
    const fold = 1 + .085 * Math.sin(angle * 5 + y * 2 + wob) + .055 * Math.sin(angle * 9 - y * 3 + wob * 2) + .05 * Math.exp(-Math.pow((y - .15) * 5, 2));
    const lumps = 1 + (hash(Math.round(x * 4), Math.round(y * 4), Math.round(z * 4) + wob) - .5) * .14;
    const shoulder = THREE.MathUtils.smoothstep(y, .62, 1.1);
    const pinch = THREE.MathUtils.lerp(1, .2, shoulder);
    x = x * w * fold * lumps * pinch; z = z * d * fold * lumps * pinch;
    y = Math.max(y, -.7);
    y = y * h + shoulder * h * .22;
    x += y * lean + Math.sin(y * 5 + wob) * .01;
    position.setXYZ(i, x, y, z);
  }
  sphere.computeVertexNormals();
  const body = tinted(sphere, SACK, SACK_STAIN, (p, n) => {
    const crease = Math.max(0, Math.sin((Math.atan2(p.z, p.x) * 5 + p.y * 2 / h)) - .55) * .8;
    return Math.max(0, p.y < -.1 ? .25 : 0) + crease + Math.max(0, hash(Math.round(p.x * 6), Math.round(p.y * 6), 5) - .8) * 2;
  }, .38);
  // The neck: a frilled cone above the shoulder, and a cord wound twice round it.
  const top = h * (1 + .22) * .93;
  const neck = tinted(put(new THREE.CylinderGeometry(.09 * w / .3, .055 * w / .3, .08, 10, 1, true), matrix(lean * top, top + .01, 0)), SACK, SACK_STAIN, () => .3, .35);
  const frill = tinted(put(new THREE.ConeGeometry(.07 * w / .3, .05, 10, 1, true), matrix(lean * top, top + .045, 0)), SACK, SACK_STAIN, () => .35, .4);
  const cord = [0, .022].map(dy => tinted(put(new THREE.TorusGeometry(.058 * w / .3, .007, 6, 14), matrix(lean * top, top - .02 + dy, 0, Math.PI / 2)),
    new THREE.Color(0x3b2a1c), new THREE.Color(0x24190f), () => .2, .2));
  return mergeGeometries([body, neck, frill, ...cord].map(flat));
}

// One rolled blanket on its side: a rolled body, a spiral showing at each end, and two leather straps.
function blanketRoll(random, length, radius, colour) {
  const parts = [];
  const body = new THREE.CylinderGeometry(radius, radius, length, 20, 1, true);
  parts.push(tinted(put(body, matrix(0, 0, 0, 0, 0, Math.PI / 2)), colour, SACK_STAIN, (p) => Math.abs(p.x) > length * .46 ? .3 : 0, .3));
  // The ends: rings of the wound cloth, darker where the fold shows.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const outer = radius * (1 - i * .22), inner = radius * (1 - (i + 1) * .22);
      const ring = new THREE.RingGeometry(Math.max(inner, .001), outer, 20, 1);
      ring.deleteAttribute('uv');
      const shade = new THREE.Color().copy(colour).multiplyScalar(.72 + (i % 2) * .22);
      parts.push(tinted(put(ring, matrix(side * (length / 2 + .001 * i), 0, 0, 0, side * Math.PI / 2, 0)), shade, SACK_STAIN, () => i * .08, .15));
    }
  }
  // Two straps buckled round the roll.
  for (const at of [-.27, .27]) {
    parts.push(tinted(put(new THREE.CylinderGeometry(radius + .008, radius + .008, .035, 20, 1, true), matrix(at * length, 0, 0, 0, 0, Math.PI / 2)),
      new THREE.Color(0x3b2a1c), new THREE.Color(0x24190f), () => .2, .2));
    parts.push(tinted(put(new THREE.BoxGeometry(.03, .016, .03), matrix(at * length, radius + .012, 0)), new THREE.Color(0x77705f), RUST, () => .5, .2));
  }
  void random;
  return mergeGeometries(parts.map(flat));
}

// A heap of ash sacks against the wall with blanket rolls laid on top: all inside 1.05 x 2.1 m, 1.3 m high, the old box.
export function sacksAndBlankets() {
  const random = rng(31);
  const group = new THREE.Group();
  group.name = 'Ash sacks and blanket rolls';
  const sackParts = [];
  // [x, y of its base, z, width, height, depth, turn]: two courses of sacks along the length, one on top.
  const plan = [
    [-.2, 0, -.82, .3, .46, .24, .2], [.2, 0, -.78, .3, .44, .25, -.15], [-.2, 0, -.3, .3, .47, .25, -.1], [.22, 0, -.26, .29, .45, .24, .3],
    [-.2, 0, .24, .3, .45, .25, .15], [.2, 0, .3, .3, .46, .24, -.25], [-.18, 0, .8, .29, .44, .24, -.2], [.22, 0, .82, .3, .45, .25, .1],
    [-.1, .5, -.55, .3, .43, .24, .4], [.12, .5, .05, .3, .44, .24, -.3], [-.08, .5, .58, .29, .43, .24, .2],
  ];
  for (const [x, y, z, w, h, d, turn] of plan) {
    const g = sackGeometry(random, w, h, d);
    g.applyMatrix4(matrix(x, y + h * .6, z, (random() - .5) * .12, turn, (random() - .5) * .12));
    // A dusting of ash on the shoulders.
    sackParts.push(g);
  }
  const sacks = mesh('Ash sacks', mergeGeometries(sackParts), .98);
  group.add(sacks);
  const rolls = [
    {at: [.0, 1.2, -.5], colour: new THREE.Color(0x5b6a52), length: .62, radius: .12, turn: 1.4},
    {at: [.05, 1.22, .15], colour: new THREE.Color(0x735a46), length: .58, radius: .12, turn: 1.7},
    {at: [-.02, 1.2, .72], colour: new THREE.Color(0x4f5b66), length: .6, radius: .11, turn: 1.55},
  ];
  const rollParts = rolls.map(({at, colour, length, radius, turn}) => {
    const g = blanketRoll(random, length, radius, colour);
    g.applyMatrix4(matrix(at[0], at[1], at[2], 0, turn, 0));
    return g;
  });
  group.add(mesh('Blanket rolls', mergeGeometries(rollParts), .95));
  return group;
}

// ---- the shop's marks ------------------------------------------------------------------------------------------------

const BOOT = new THREE.Color(0x2c2018), BOOT_WORN = new THREE.Color(0x5a4630), BOOT_PALE = new THREE.Color(0x4a3a28);

// The side outline of a boot, toe to the right, 28 cm long, 20 cm tall: a flat sole with a heel step, a toe that turns up,
// a low vamp, an instep and a shaft narrower than the foot. Metres.
function bootShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-.14, 0); shape.lineTo(-.072, 0); shape.lineTo(-.07, .022); shape.lineTo(.035, .022);
  shape.quadraticCurveTo(.06, .0, .085, .004); shape.lineTo(.125, .012); shape.quadraticCurveTo(.15, .02, .15, .048);
  shape.quadraticCurveTo(.145, .075, .1, .082); shape.lineTo(.05, .092); shape.quadraticCurveTo(.025, .11, .02, .14);
  shape.lineTo(.016, .2); shape.lineTo(-.085, .2); shape.lineTo(-.092, .15); shape.quadraticCurveTo(-.12, .08, -.14, .045);
  shape.lineTo(-.14, 0);
  return shape;
}

// A left-behind boot from that outline. It stands, leans against its neighbour, or lies on its side; `turn` swings it
// about the vertical so the toe points either way along the shelf.
function boot(random, turn, x, y, z, pose) {
  const g = new THREE.ExtrudeGeometry(bootShape(), {depth: .075, bevelEnabled: true, bevelThickness: .008, bevelSize: .007, bevelSegments: 2, curveSegments: 6});
  g.translate(0, 0, -.0375);
  // The shaft is narrower than the foot: squeeze it in across the width above the ankle.
  const position = g.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const squeeze = THREE.MathUtils.lerp(1, .72, THREE.MathUtils.smoothstep(position.getY(i), .09, .14));
    position.setZ(i, position.getZ(i) * squeeze);
  }
  g.computeVertexNormals();
  const lean = pose === 'lean' ? .32 : 0, side = pose === 'lying' ? Math.PI / 2 : 0;
  g.applyMatrix4(matrix(x, y + (pose === 'lying' ? .04 : 0), z, side, turn, lean));
  return g;
}

// Shelves along a wall: two boards on brackets with a row of boots and a shoe box or two. `length` metres long; origin
// at the middle of the back of the lower board, boards face +z (out of the wall), the lower one at the origin height.
export function shoeShelves(length = 4) {
  const random = rng(17);
  const group = new THREE.Group();
  group.name = 'Shoe shop shelves';
  const wood = [], boots = [], boxes = [];
  for (const y of [0, .55]) {
    wood.push(tinted(put(new THREE.BoxGeometry(length, .03, .26), matrix(0, y, .13)), WOOD, WOOD_WORN, (p, n) => (n.y < .5 ? .3 : 0), .3));
    for (let i = 0; i <= 3; i++) {
      const bx = -length / 2 + .2 + (length - .4) * i / 3;
      wood.push(tinted(put(new THREE.BoxGeometry(.03, .22, .025), matrix(bx, y - .115, .11, .62)), WOOD_WORN, WOOD_WORN, () => .3));
      wood.push(tinted(put(new THREE.BoxGeometry(.04, .1, .02), matrix(bx, y - .04, .01)), WOOD_WORN, WOOD_WORN, () => .3));
    }
  }
  const slots = Math.floor(length / .36);
  for (let i = 0; i < slots; i++) {
    const x = -length / 2 + .24 + i * (length - .48) / (slots - 1);
    if (random() < .25) continue;
    const toe = random() < .5 ? 0 : Math.PI;
    const pose = ['stand', 'stand', 'lean', 'lying'][Math.floor(random() * 4)];
    const colour = random() < .5 ? BOOT : BOOT_PALE;
    boots.push(tinted(boot(random, toe + (random() - .5) * .3, x, .015, .13, pose), colour, BOOT_WORN, (p) => Math.max(0, .06 - p.y) * 7 + Math.max(0, hash(Math.round(p.x * 30), Math.round(p.y * 30), 2) - .7) * 1.5, .3));
    if (random() < .5) boots.push(tinted(boot(random, toe + Math.PI + (random() - .5) * .3, x + .2, .565, .13, 'stand'), BOOT_PALE, BOOT_WORN, () => .25, .3));
  }
  for (let i = 0; i < 3; i++) {
    const x = -length / 2 + .5 + random() * (length - 1);
    boxes.push(tinted(put(new THREE.BoxGeometry(.32, .12, .2), matrix(x, .585, .13, 0, (random() - .5) * .2, 0)), new THREE.Color(0x8a7556), SACK_STAIN, () => .25, .3));
    boxes.push(tinted(put(new THREE.BoxGeometry(.33, .035, .21), matrix(x, .65, .13, 0, (random() - .5) * .2, 0)), new THREE.Color(0x6e5a3c), SACK_STAIN, () => .3, .3));
  }
  group.add(mesh('Shelf boards and brackets', mergeGeometries(wood.map(flat)), .88));
  group.add(mesh('Left-behind boots', mergeGeometries(boots.map(flat)), .8));
  group.add(mesh('Shoe boxes', mergeGeometries(boxes.map(flat)), .95));
  return group;
}

// A faded painted sign hung on two chains: a board, a pale panel of old paint flaking away, a boot in dark paint, and the
// word SHOES in big block letters, some strokes flaked off. 1.5 m wide, 0.5 m high; origin at the middle of the board,
// facing +z.
export function fadedSign() {
  const random = rng(5);
  const ink = [], parts = [];
  const post = (w, h, x, y) => put(new THREE.BoxGeometry(w, h, .004), matrix(x, y, .026));
  parts.push(tinted(put(new THREE.BoxGeometry(1.5, .5, .04), matrix(0, 0, 0)), WOOD_WORN, new THREE.Color(0x24190f), (p) => Math.abs(p.x) > .7 || Math.abs(p.y) > .22 ? .6 : 0, .3));
  parts.push(tinted(put(new THREE.BoxGeometry(1.4, .4, .006), matrix(0, 0, .022)), new THREE.Color(0xb4a886), new THREE.Color(0x7d7458), (p) => hash(Math.round(p.x * 12), Math.round(p.y * 12), 3) * 1.3, .3));
  // A painted border inside the panel.
  for (const [w, h, x, y] of [[1.34, .018, 0, .18], [1.34, .018, 0, -.18], [.018, .36, -.67, 0], [.018, .36, .67, 0]])
    ink.push(tinted(post(w, h, x, y), new THREE.Color(0x4a4130), new THREE.Color(0x8a7f62), () => .4, .3));
  // The boot, from the same outline as the shelf boots, painted thick: sole line, toe and shaft all read.
  const painted = new THREE.ShapeGeometry(bootShape(), 8);
  painted.applyMatrix4(matrix(-.5, -.16, .027, 0, 0, 0, 1.55, 1.5, 1));
  ink.push(tinted(painted, new THREE.Color(0x2a251d), new THREE.Color(0x6a604d), (p) => hash(Math.round(p.x * 40), Math.round(p.y * 40), 5) * 1.1, .3));
  const sole = put(new THREE.BoxGeometry(.46, .02, .004), matrix(-.5 + .02, -.165, .027));
  ink.push(tinted(sole, new THREE.Color(0x1f1b15), new THREE.Color(0x5a5140), () => .3, .2));
  // S H O E S: block letters from strokes, 18 cm wide and 24 cm tall, a few strokes flaked away.
  const stroke = .032, LH = .26, LW = .15;
  const letter = (ch, cx) => {
    const bars = [];
    const hz = (y, a = 0, b = 1) => bars.push([LW * (b - a), stroke, cx - LW / 2 + LW * (a + b) / 2, y]);
    const vt = (x, y0, y1) => bars.push([stroke, LH * (y1 - y0), cx + x, -LH / 2 + LH * (y0 + y1) / 2 + .02]);
    const top = LH / 2 - stroke / 2 + .02, mid = .02, bot = -LH / 2 + stroke / 2 + .02, l = -LW / 2 + stroke / 2, r = LW / 2 - stroke / 2;
    if (ch === 'S') { hz(top); hz(mid); hz(bot); vt(l, .5, 1); vt(r, 0, .5); }
    if (ch === 'H') { vt(l, 0, 1); vt(r, 0, 1); hz(mid); }
    if (ch === 'O') { hz(top); hz(bot); vt(l, 0, 1); vt(r, 0, 1); }
    if (ch === 'E') { vt(l, 0, 1); hz(top); hz(mid, 0, .8); hz(bot); }
    for (const [w, h, x, y] of bars) if (random() > .12) ink.push(tinted(put(new THREE.BoxGeometry(w, h, .004), matrix(x, y, .026)), new THREE.Color(0x30261c), new THREE.Color(0x7a6e55), () => .4 + random() * .3, .35));
  };
  'SHOES'.split('').forEach((ch, i) => letter(ch, -.1 + i * .17));
  const group = new THREE.Group();
  group.name = 'Faded shoe shop sign';
  group.add(mesh('Sign board', mergeGeometries(parts.map(flat)), .9));
  const paint = mesh('Sign paint', mergeGeometries(ink.map(flat)), .95);
  paint.material.side = THREE.DoubleSide;
  group.add(paint);
  const chains = [];
  for (const sx of [-.62, .62]) chains.push(tinted(put(new THREE.CylinderGeometry(.008, .008, .34, 6), matrix(sx, .4, -.03, .1, 0, 0)), RUST, RUST, () => .3));
  group.add(mesh('Sign chains', mergeGeometries(chains.map(flat)), .7, .4));
  return group;
}
