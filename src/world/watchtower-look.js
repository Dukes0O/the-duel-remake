// The watchtower of Day 4 (NIGHTS-THINGS; docs/story/five-cold-nights.md section 8, "Watchtowers: burn the wood, or build
// with it", and Day 4's "The tower, by truck and crane"). Claude's drawing, shaped in code: no model files.
//
// Four girders hauled from the Boneyard stand splayed on old concrete pads, each foot pinned between two lugs, and angle iron
// braces them. On top stand a deck, a breastwork and a tin roof made from the kiln's own woodpile and the yard's scrap. The one
// drawing serves every moment of a tower's life: the bare steel frame stood up on the forge crane, turning on the pins of two
// of its feet until the other two come down and their pins go in; the tower standing at its place; burning; black, its wood
// burned away and its steel sooted; and raised again on the same blackened girders with new wood.
//
// Metres from the middle of the four feet, y up from the ground, the ladder on the +z side. The caller places and turns the
// group and passes the state as data (`update`) and the clock (`animate`); nothing here reads the job or the ledger.
import * as THREE from 'three';
import {ironKit} from './furnace-open-look.js';
import {createFlameMaterial, createGroundGlowMaterial, createScrapWear, createSmokeMaterial, createSparks} from './scrap-look.js';

export const WATCHTOWER = Object.freeze({
  // The girders' feet stand 1.5 m out from the middle each way and lean in to 1.0 m at their heads, 6 m up.
  foot: 1.5, head: 1.0, footY: .34, headY: 6.0,
  // The deck's top, its half width, the breastwork's height and the roof's height over the deck.
  deck: 6.12, half: 1.34, rail: 1.05, roof: 2.15,
  // The pins the frame turns on while the crane stands it up: through the lugs of the two feet on the -z side, .45 m up. Lying,
  // the frame's top points to -z (the crane stands that way when it lifts it).
  hinge: Object.freeze({y: .45, z: -1.5}),
  // How far over the frame lies before the crane lifts it, in radians from standing.
  lying: 1.42,
  // The ring at the top of the bare frame that the crane's hook takes.
  eye: Object.freeze({y: 6.5, z: 0}),
  light: Object.freeze({colour: 0xff6a24, intensity: 120, distance: 55, decay: 1.25}),
});

// The three directions are made when the first tower is drawn, not when this file is loaded: the rules load forge-look.js for
// the forge's solids, it imports this file, and a vector made at load would carry Three.js into every bundle of the rules
// (QA-NIGHT-18-NOV; tools/test-manifest-await.mjs).
let AXES = null;
const axes = () => AXES ??= {UP: new THREE.Vector3(0, 1, 0), OUT_Z: new THREE.Vector3(0, 0, -1), ONE: new THREE.Vector3(1, 1, 1)};
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = (list, key) => list[Math.floor(hash(key, 3) * list.length) % list.length];
const STEEL = [0x4b3626, 0x553b27, 0x41312a, 0x5a4030, 0x3d2c22], DARK = [0x2e2724, 0x332a24, 0x29231f];
const CONCRETE = [0x7a7366, 0x6e675b, 0x857c6c];
const WOOD = [0x6b5a44, 0x5e4f3c, 0x7a6750, 0x54473a, 0x6f5d48, 0x625240, 0x4e4234];
const CHAR = [0x110e0c, 0x161210, 0x1c1714, 0x0d0b0a], ASH = [0x3b3733, 0x4a4540];
const TIN = [0x6a5440, 0x5b4a3a, 0x74604a, 0x4f4136], BURNED_TIN = [0x171310, 0x1d1713];

// A piece laid from one point to another: `at(x, y, z)` places a part in the piece's own metres (y along it). `face` is the
// outward normal of the plane the piece lies in, so that a flat bar lies flat in it.
function member(from, to, face = null) {
  const {UP, ONE} = axes();
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), axis = b.clone().sub(a), length = axis.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, axis.clone().normalize());
  if (face) {
    const x = new THREE.Vector3(1, 0, 0).applyQuaternion(turn), z = new THREE.Vector3(0, 0, 1).applyQuaternion(turn);
    turn.multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(face.dot(x), face.dot(z))));
  }
  const base = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), turn, ONE);
  const at = (x, y, z, ry = 0) => base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE));
  return {length, at};
}
// A flat part facing `normal`, at `point`.
const facing = (point, normal, spin = 0, {OUT_Z, ONE} = axes()) => new THREE.Matrix4().compose(point,
  new THREE.Quaternion().setFromUnitVectors(OUT_Z, normal).multiply(new THREE.Quaternion().setFromAxisAngle(OUT_Z, spin)), ONE);

const { foot: FOOT, head: HEAD, footY: FOOT_Y, headY: HEAD_Y } = WATCHTOWER;
const legAt = (sx, sz, y) => {
  const k = (y - FOOT_Y) / (HEAD_Y - FOOT_Y), r = FOOT + (HEAD - FOOT) * k;
  return new THREE.Vector3(sx * r, y, sz * r);
};
// The four faces of the frame: the outward normal (leaning out as the legs lean in) and the two legs it spans.
const lean = (FOOT - HEAD) / (HEAD_Y - FOOT_Y);
// Made when the first tower is drawn, as the three directions above are.
let FACES = null;
const faces = () => FACES ??= [
  {normal: new THREE.Vector3(1, lean, 0).normalize(), legs: [[1, -1], [1, 1]], out: .11},
  {normal: new THREE.Vector3(-1, lean, 0).normalize(), legs: [[-1, 1], [-1, -1]], out: .11},
  {normal: new THREE.Vector3(0, lean, 1).normalize(), legs: [[1, 1], [-1, 1]], out: .13},
  {normal: new THREE.Vector3(0, lean, -1).normalize(), legs: [[-1, -1], [1, -1]], out: .13},
];
const GIRTS = [.95, 3.35, 5.78];

// One girder: an I-section with its web across the tower (flanges facing +z and -z), a fish plate where two lengths were
// joined and a row of rivets down each flange.
function girder(kit, from, to, key) {
  const g = member(from, to), L = g.length, hex = pick(STEEL, key);
  kit.add(new THREE.BoxGeometry(.026, L, .2), hex, g.at(0, 0, 0), {bend: .004, seed: key});
  for (const s of [-1, 1]) {
    kit.add(new THREE.BoxGeometry(.19, L, .028), hex, g.at(0, 0, s * .1), {bend: .006, seed: key + s});
    kit.box(.17, .52, .018, pick(STEEL, key + 7), g.at(0, -L * .17, s * .123));
    for (let y = -L / 2 + .25; y < L / 2 - .15; y += .42) for (const x of [-.058, .058])
      kit.rivet(g.at(x, y, s * .115, s > 0 ? Math.PI : 0), 0x3a2a20);
  }
}

// One length of angle iron lying in a face of the frame.
function angle(kit, from, to, normal, key) {
  const g = member(from, to, normal), L = g.length, hex = pick(STEEL, key + 3);
  kit.add(new THREE.BoxGeometry(.075, L, .011), hex, g.at(0, 0, 0), {bend: .012, seed: key});
  kit.add(new THREE.BoxGeometry(.011, L, .075), hex, g.at(-.032, 0, -.032), {bend: .012, seed: key + 1});
}

// A gusset plate on a leg where braces meet it, riveted.
function gusset(kit, point, normal, key) {
  const {OUT_Z} = axes();
  kit.box(.26, .26, .012, pick(DARK, key), facing(point, normal, hash(key, 9) * .3 - .15));
  for (const [x, y] of [[-.07, -.07], [.07, -.07], [0, .07]])
    kit.rivet(facing(point.clone().add(new THREE.Vector3(x, y, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(OUT_Z, normal))).addScaledVector(normal, .007), normal), 0x2a2420);
}

// The steel that tilts up on the crane: girders, bracing, bearers, ladder.
function frameShape(kit) {
  let key = 1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    girder(kit, legAt(sx, sz, FOOT_Y).toArray(), legAt(sx, sz, HEAD_Y).toArray(), key++ * 11);
    kit.box(.34, .03, .34, pick(DARK, key), new THREE.Matrix4().makeTranslation(...legAt(sx, sz, HEAD_Y + .015).toArray()));
  }
  for (const face of faces()) {
    const offset = (sx, sz, y) => legAt(sx, sz, y).addScaledVector(face.normal, face.out);
    const [[ax, az], [bx, bz]] = face.legs;
    GIRTS.forEach((y, row) => {
      angle(kit, offset(ax, az, y).toArray(), offset(bx, bz, y).toArray(), face.normal, key++ * 7);
      for (const [sx, sz] of face.legs) gusset(kit, offset(sx, sz, y).addScaledVector(face.normal, .02), face.normal, key++ * 5 + row);
    });
    for (let bay = 0; bay < GIRTS.length - 1; bay++) {
      const low = GIRTS[bay] + .08, high = GIRTS[bay + 1] - .08;
      angle(kit, offset(ax, az, low).toArray(), offset(bx, bz, high).toArray(), face.normal, key++ * 7);
      angle(kit, offset(bx, bz, low).addScaledVector(face.normal, .013).toArray(), offset(ax, az, high).addScaledVector(face.normal, .013).toArray(), face.normal, key++ * 7);
    }
  }
  // Two channel bearers across the girders' heads, for the deck, and two across them.
  for (const x of [-.92, .92]) kit.box(.1, .16, 2.66, pick(DARK, x * 3), new THREE.Matrix4().makeTranslation(x, HEAD_Y + .1, 0));
  for (const z of [-.92, .92]) kit.box(2.4, .1, .09, pick(DARK, z * 5), new THREE.Matrix4().makeTranslation(0, HEAD_Y + .05, z));
  // The ladder up the +z face, standing off it on brackets at each girt.
  const ladderFoot = 1.86, ladderTop = 1.3;
  const zAt = y => ladderFoot + (ladderTop - ladderFoot) * y / WATCHTOWER.deck;
  for (const x of [-.27, .27]) angle(kit, [x, .02, ladderFoot], [x, WATCHTOWER.deck + .9, zAt(WATCHTOWER.deck + .9)], new THREE.Vector3(x > 0 ? 1 : -1, 0, 0), 900 + x * 10);
  for (let y = .3; y < WATCHTOWER.deck + .1; y += .3) kit.bar([-.27, y, zAt(y)], [.27, y, zAt(y)], .03, .03, 0x3b3029, {bend: .004});
  for (const y of GIRTS) for (const x of [-.27, .27]) kit.bar([x, y, zAt(y)], [x * 1.3, y, legAt(1, 1, y).z - .02], .03, .05, pick(DARK, y));
  // A grab rail over the deck's edge at the ladder's head.
  for (const x of [-.27, .27]) kit.bar([x, WATCHTOWER.deck + .9, zAt(WATCHTOWER.deck + .9)], [x, WATCHTOWER.deck + .9, 1.12], .03, .03, 0x3b3029);
}

// The ring and slings the crane lifts the bare frame by: shown only while the frame has no wood on it.
function eyeShape(kit) {
  const ring = new THREE.Vector3(0, WATCHTOWER.eye.y, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.bar(legAt(sx, sz, HEAD_Y + .03).toArray(), ring.toArray(), .03, .03, 0x26221f, {bend: 0});
  kit.add(new THREE.TorusGeometry(.12, .026, 6, 14), 0x2f2822, new THREE.Matrix4().makeTranslation(0, WATCHTOWER.eye.y + .1, 0), {bend: 0});
}

// What stays on the ground: the four pads, their base plates and lugs, and the pins the frame turns on.
function groundShape(kit, pins) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * FOOT, z = sz * FOOT, key = sx * 3 + sz * 7;
    kit.box(.92, .5, .92, pick(CONCRETE, key), new THREE.Matrix4().makeTranslation(x, .05, z).multiply(new THREE.Matrix4().makeRotationY(hash(key, 2) * .5 - .25)), {bend: .05, seed: key});
    kit.box(.62, .04, .62, pick(DARK, key), new THREE.Matrix4().makeTranslation(x, .32, z));
    for (const side of [-1, 1]) kit.box(.03, .3, .3, pick(DARK, key + side), new THREE.Matrix4().makeTranslation(x + side * .045, .48, z));
    for (const side of [-1, 1]) for (const dz of [-.22, .22]) kit.add(new THREE.CylinderGeometry(.025, .025, .05, 6), 0x2a2420, new THREE.Matrix4().makeTranslation(x + side * .24, .355, z + dz), {bend: 0});
    if (sz < 0) pinShape(kit, x, z, sx);
  }
  if (pins) for (const sx of [-1, 1]) pinShape(pins[sx > 0 ? 1 : 0], 0, 0, sx);
}
// A foot's pin, along x through the lugs: a head on the outer side and a cotter on the inner.
function pinShape(kit, x, z, sx) {
  const y = WATCHTOWER.hinge.y;
  kit.add(new THREE.CylinderGeometry(.036, .036, .3, 10).rotateZ(Math.PI / 2), 0x3a332c, new THREE.Matrix4().makeTranslation(x, y, z), {bend: 0});
  kit.add(new THREE.CylinderGeometry(.064, .064, .028, 12).rotateZ(Math.PI / 2), 0x2c2622, new THREE.Matrix4().makeTranslation(x + sx * .15, y, z), {bend: 0});
  kit.add(new THREE.TorusGeometry(.03, .007, 4, 8).rotateY(Math.PI / 2), 0x4a4038, new THREE.Matrix4().makeTranslation(x - sx * .14, y, z), {bend: 0});
}

// The kiln's wood: the deck, the breastwork round it with a gap at the ladder, and the posts and beams of the roof.
function woodShape(kit, {charred = false} = {}) {
  const {deck, half, rail, roof} = WATCHTOWER, colours = charred ? CHAR : WOOD;
  const keep = (key, share) => !charred || hash(key, 41) < share;
  // Planks across the bearers, of odd widths and lengths.
  for (let z = -half + .1, key = 0; z < half - .05; key++) {
    const width = .17 + .08 * hash(key, 1), length = 2.62 + .16 * hash(key, 2), shift = (hash(key, 3) - .5) * .1;
    if (keep(key, .55)) {
      const short = charred ? .55 + .7 * hash(key, 4) : 1, end = charred ? (hash(key, 5) - .5) * (1 - short) * length : 0;
      const drop = charred && hash(key, 6) > .8 ? (hash(key, 7) - .5) * 1.2 : 0;
      kit.add(new THREE.BoxGeometry(length * short, .045, width), pick(colours, key * 3), new THREE.Matrix4().makeTranslation(shift + end, deck - .022, z + width / 2)
        .multiply(new THREE.Matrix4().makeRotationZ(drop)), {bend: charred ? .03 : .012, seed: key});
    }
    z += width + .016;
  }
  // Posts at the corners, beside the ladder's gap and in the middle of the other sides; the front posts stand taller for the roof's fall.
  const posts = [[-1, -1], [1, -1], [-1, 1], [1, 1], [-.3, 1], [.3, 1], [-1, 0], [1, 0], [0, -1]];
  posts.forEach(([px, pz], key) => {
    const corner = Math.abs(px) === 1 && Math.abs(pz) === 1, tall = corner ? roof + (pz < 0 ? .12 : -.12) : rail;
    const height = charred ? tall * (.15 + .5 * hash(key, 8)) : tall;
    kit.add(new THREE.BoxGeometry(charred ? .07 : .1, height, charred ? .07 : .1), pick(colours, key + 20),
      new THREE.Matrix4().makeTranslation(px * (half - .05), deck + height / 2, pz * (half - .05)), {bend: charred ? .03 : .01, seed: key + 50});
  });
  // Boards up the outside of three sides, and either side of the ladder's gap.
  const sides = [
    {normal: [1, 0], from: -half, to: half}, {normal: [-1, 0], from: -half, to: half}, {normal: [0, -1], from: -half, to: half},
    {normal: [0, 1], from: -half, to: -.38}, {normal: [0, 1], from: .38, to: half}];
  sides.forEach(({normal: [nx, nz], from, to}, side) => {
    for (let u = from, key = side * 40; u < to - .05; key++) {
      const width = Math.min(to - u, .14 + .09 * hash(key, 10));
      if (keep(key, .3)) {
        const tall = charred ? .12 + .45 * hash(key, 11) : rail + (hash(key, 12) - .5) * .14;
        const along = u + width / 2, x = nx ? nx * (half + .03) : along, z = nz ? nz * (half + .03) : along;
        const tilt = (hash(key, 13) - .5) * .05;
        kit.add(new THREE.BoxGeometry(nx ? .028 : width - .012, tall, nz ? .028 : width - .012), pick(colours, key + 7),
          new THREE.Matrix4().makeTranslation(x, deck + tall / 2 - .04, z).multiply(nx ? new THREE.Matrix4().makeRotationX(tilt) : new THREE.Matrix4().makeRotationZ(tilt)), {bend: .012, seed: key});
      }
      u += width;
    }
    if (!charred) {
      const [a, b] = [from, to], mid = (a + b) / 2, span = b - a;
      for (const y of [deck + rail - .04, deck + .38]) kit.add(new THREE.BoxGeometry(nx ? .08 : span, .07, nz ? .08 : span), pick(WOOD, side + y),
        new THREE.Matrix4().makeTranslation(nx ? nx * (half - .03) : mid, y, nz ? nz * (half - .03) : mid), {bend: .01, seed: side + 90});
    }
  });
  // The roof's two beams, front and back, on the corner posts.
  if (!charred) for (const pz of [-1, 1]) kit.add(new THREE.BoxGeometry(2 * half + .2, .12, .1), pick(WOOD, pz + 60),
    new THREE.Matrix4().makeTranslation(0, deck + roof + (pz < 0 ? .12 : -.12) + .06, pz * (half - .05)), {bend: .01, seed: pz + 70});
}

// Corrugated tin, in two sheets falling from front to back; burned, one sheet hangs off the side and the other is gone.
function roofShape(kit, {burned = false} = {}) {
  const {deck, half, roof} = WATCHTOWER, fall = Math.atan2(.24, 2 * half), pitch = .15;
  const sheet = (width, depth, key) => {
    const columns = Math.round(width / (pitch / 2)), geometry = new THREE.PlaneGeometry(width, depth, columns, 2).rotateX(-Math.PI / 2);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .022 * Math.sin(p.getX(i) / pitch * Math.PI * 2) + (hash(key, Math.round(p.getX(i) * 9)) - .5) * .02);
    return geometry;
  };
  if (!burned) {
    for (const [x, width, key] of [[-.78, 1.74, 1], [.8, 1.8, 2]]) {
      kit.add(sheet(width, 2 * half + .34, key), pick(TIN, key), new THREE.Matrix4().makeTranslation(x, deck + roof + .14 + (key - 1.5) * .02, 0)
        .multiply(new THREE.Matrix4().makeRotationX(fall)), {bend: .02, seed: key});
    }
  } else {
    kit.add(sheet(1.6, 2 * half + .2, 3), pick(BURNED_TIN, 3), new THREE.Matrix4().makeTranslation(half + .42, deck - .62, .1)
      .multiply(new THREE.Matrix4().makeRotationZ(-1.25)).multiply(new THREE.Matrix4().makeRotationX(.12)), {bend: .06, seed: 3});
  }
}

// Fire on the deck and the breastwork, and two lumps of burning board fallen at the foot: [x, y, z, width, height].
const FLAMES = Object.freeze([
  [0, 6.0, 0, 3.2, 6.4], [-1.1, 5.9, -1.2, 2.2, 4.4], [1.2, 5.9, -1.0, 2.0, 3.9], [-1.2, 5.9, 1.1, 2.3, 4.8], [1.1, 5.9, 1.2, 2.0, 4.1],
  [-1.45, 6.3, 0, 1.6, 3.2], [1.5, 6.3, .2, 1.5, 2.9], [.1, 6.3, 1.5, 1.8, 3.4], [0, 6.3, -1.5, 1.4, 2.6], [-.3, 8.1, -.2, 2.4, 3.6],
  [.6, 8.0, .5, 1.8, 2.8], [1.9, 0, -.6, .8, 1.1], [-1.2, 0, 2.2, .7, .9],
]);

export function createWatchtower() {
  const group = new THREE.Group();
  group.name = 'Watchtower';
  const wear = createScrapWear({paint: 1, dust: 0x6a5a45, dustTop: 1.1});
  const steel = wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .84, metalness: .36}));
  const tin = wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .72, metalness: .42, side: THREE.DoubleSide}));
  const wood = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, metalness: 0, emissive: 0x000000});
  const char = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0});
  const kit = ironKit();
  const mesh = (name, material, parent) => {
    const part = new THREE.Mesh(kit.build(), material);
    part.name = name; part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  };
  // The frame turns on the pins of its -z feet: its pivot stands on their line, and everything on it is drawn from the feet's middle.
  const pivot = new THREE.Group();
  pivot.name = 'Watchtower frame on its pins';
  pivot.position.set(0, WATCHTOWER.hinge.y, WATCHTOWER.hinge.z);
  group.add(pivot);
  const frame = new THREE.Group();
  frame.position.set(0, -WATCHTOWER.hinge.y, -WATCHTOWER.hinge.z);
  pivot.add(frame);
  frameShape(kit); const girders = mesh('Watchtower girders', steel, frame);
  eyeShape(kit); const eye = mesh('Watchtower lifting eye', steel, frame);
  woodShape(kit); const timber = mesh('Watchtower deck and breastwork', wood, frame);
  roofShape(kit); const roof = mesh('Watchtower roof', tin, frame);
  woodShape(kit, {charred: true}); const charred = mesh('Watchtower burned wood', char, frame);
  roofShape(kit, {burned: true}); const fallenRoof = mesh('Watchtower roof, fallen', tin, frame);
  const pinKits = [ironKit(), ironKit()];
  groundShape(kit, pinKits);
  mesh('Watchtower pads and far pins', steel, group);
  const pins = pinKits.map((pinKit, index) => {
    const pin = new THREE.Mesh(pinKit.build(), steel);
    pin.name = 'Watchtower pin, +z foot';
    pin.userData.side = index ? 1 : -1;
    pin.position.set(pin.userData.side * WATCHTOWER.foot, 0, WATCHTOWER.foot);
    group.add(pin);
    return pin;
  });

  // The fire, the smoke over it, its light and its glow on the ground.
  const fire = new THREE.Group();
  fire.name = 'Watchtower burning';
  group.add(fire);
  const flame = createFlameMaterial(), standing = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  const flames = FLAMES.map(([x, y, z, w, h], index) => {
    const tongue = new THREE.Mesh(standing, flame);
    tongue.name = 'Fire on the watchtower';
    tongue.position.set(x, y, z); tongue.scale.set(w, h, 1); tongue.userData.tall = h; tongue.renderOrder = 4;
    tongue.onBeforeRender = () => { flame.uniforms.uSeed.value = .13 + index * .37; flame.uniformsNeedUpdate = true; };
    fire.add(tongue);
    return tongue;
  });
  const sparks = createSparks(80);
  sparks.name = 'Sparks off the burning watchtower';
  fire.add(sparks);
  const card = new THREE.PlaneGeometry(1, 1), glowMaterial = createGroundGlowMaterial();
  const glow = new THREE.Mesh(card, glowMaterial);
  glow.name = 'Firelight under the watchtower';
  glow.rotation.x = -Math.PI / 2; glow.position.y = .2; glow.scale.set(26, 26, 1); glow.renderOrder = 3;
  fire.add(glow);
  const lamp = new THREE.PointLight(WATCHTOWER.light.colour, 0, WATCHTOWER.light.distance, WATCHTOWER.light.decay);
  lamp.name = 'Light of the burning watchtower';
  lamp.position.set(0, 7.2, 0);
  fire.add(lamp);
  const smokeMaterial = createSmokeMaterial(0x241e1a), SMOKE = new THREE.Color(0x241e1a), SMOULDER = new THREE.Color(0x6e6862);
  const smoke = [];
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(card, smokeMaterial);
    puff.name = 'Smoke off the watchtower'; puff.renderOrder = 2; puff.userData.fade = 0;
    puff.onBeforeRender = () => { smokeMaterial.uniforms.uFade.value = puff.userData.fade; smokeMaterial.uniforms.uSeed.value = i * .31; smokeMaterial.uniformsNeedUpdate = true; };
    group.add(puff); smoke.push(puff);
  }

  const SOOT = [[0, 6.6, 0, 3.8], [0, 3.6, 0, 3.4], [0, 8.4, 0, 3], [0, 6, 0, 2.4]], CLEAN = [0, -99, 0, .01];
  let state = {}, pinsIn = 1;
  const look = {
    group,
    // `lift` 0 (lying on its far feet's pins) to 1 (standing); `pinned` whether the near feet's pins are in; `timber` whether the
    // deck, breastwork and roof are on it (the crane stands up the bare frame); `fire` 'none', 'burning' or 'out' (black: the
    // wood burned away); `scorched` whether the girders carry the soot of an old fire (a tower raised again on them).
    update(next = {}) {
      state = {lift: Math.max(0, Math.min(1, next.lift ?? 1)), pinned: next.pinned !== false, timber: next.timber !== false,
        fire: ['burning', 'out'].includes(next.fire) ? next.fire : 'none', scorched: next.scorched === true};
      pivot.rotation.x = -(1 - state.lift) * WATCHTOWER.lying;
      const burned = state.fire === 'out';
      timber.visible = roof.visible = state.timber && !burned;
      charred.visible = fallenRoof.visible = state.timber && burned;
      eye.visible = !state.timber;
      fire.visible = state.fire === 'burning';
      for (const puff of smoke) puff.visible = state.fire !== 'none';
      smokeMaterial.color.copy(state.fire === 'burning' ? SMOKE : SMOULDER);
      const sooted = state.scorched || state.fire !== 'none';
      wear.uniforms.uScrapSoot.value.forEach((stain, index) => stain.set(...(sooted ? SOOT[index] : CLEAN)));
      // New wood on a tower raised again is paler than wood that has stood a while; burning wood goes dark and glows.
      wood.color.setScalar(state.fire === 'burning' ? .22 : state.scorched ? 1.18 : 1);
      wood.emissive.setHex(state.fire === 'burning' ? 0x3c0d02 : 0x000000);
    },
    // Where the crane's hook takes the bare frame, in the tower's metres, for the frame's lift now.
    lifting() {
      const a = -(1 - (state.lift ?? 1)) * WATCHTOWER.lying, y = WATCHTOWER.eye.y + .2 - WATCHTOWER.hinge.y, z = WATCHTOWER.eye.z - WATCHTOWER.hinge.z;
      return {y: WATCHTOWER.hinge.y + y * Math.cos(a) - z * Math.sin(a), z: WATCHTOWER.hinge.z + y * Math.sin(a) + z * Math.cos(a)};
    },
    // The scene's clock: the pins of the +z feet slide home once the frame stands, and the fire and smoke move.
    animate(seconds, dt = 1 / 60) {
      if (!group.visible) return;
      const target = state.pinned && state.lift > .995 ? 1 : 0;
      pinsIn += (target - pinsIn) * Math.min(1, dt * 2.5);
      if (Math.abs(target - pinsIn) < .002) pinsIn = target;
      for (const pin of pins) pin.position.x = pin.userData.side * (WATCHTOWER.foot + (1 - pinsIn) * .34);
      flame.uniforms.uTime.value = glowMaterial.uniforms.uTime.value = seconds;
      if (fire.visible) {
        const breath = .8 + .14 * Math.sin(seconds * 6.1) * Math.sin(seconds * 2.7 + 1) + .06 * Math.sin(seconds * 15.3);
        lamp.intensity = WATCHTOWER.light.intensity * breath;
        wood.emissiveIntensity = .6 + .4 * breath;
        flames.forEach((tongue, index) => { tongue.scale.y = tongue.userData.tall * (.8 + .32 * Math.abs(Math.sin(seconds * (3.3 + index * .6) + index * 1.9))); });
        sparks.userData.place(seconds, {x: 0, y: 7.4, z: 0}, {x: .45, z: .25}, 0);
      }
      const burning = state.fire === 'burning';
      smoke.forEach((puff, index) => {
        if (!puff.visible) return;
        const age = (seconds * (burning ? .09 : .05) + index / smoke.length) % 1;
        puff.position.set(Math.sin(seconds * .3 + index * 2.3) * .8 * age + age * (burning ? 9 : 4), WATCHTOWER.deck + (burning ? 2.6 : .4) + age * (burning ? 30 : 12),
          Math.cos(seconds * .27 + index) * .6 * age + age * (burning ? 4 : 2));
        puff.scale.setScalar((burning ? 2.6 : 1.1) + age * (burning ? 11 : 4.5));
        puff.userData.fade = Math.min(1, age / .08) * Math.pow(1 - age, 1.3) * (burning ? .8 : .45);
      });
    },
    // Call after the tower moves, so the soot and rust stay on the steel.
    follow() { wear.follow(group); },
    dispose() {
      const geometries = new Set(), materials = new Set();
      group.traverse(node => { if (node.geometry) geometries.add(node.geometry); for (const material of [].concat(node.material || [])) materials.add(material); });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      group.removeFromParent();
    },
  };
  look.update({});
  return look;
}
