// Junk Giant's two monsters in 3D (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look"), built in code from their parts
// and posed each frame from the rules' monster (arcade/games/junk-giant/rules.js):
// - the Junk Giant, Odessa's scrap giant: girder legs, an oil-barrel chest, tyre shoulders, plate arms, engine-block
//   fists and a bucket head with ember eyes and a scoop jaw, in The Duel's own Town materials (rusted steel,
//   galvanised tin, red oxide, iron); on his back a boiler with a firebox and two smoking stacks that rise above his
//   head (ARCADE-GAMES-LOOK), which the player sees whenever he climbs;
// - Big Henny, a Home Ground hen grown huge: a feathered body, hackles, a tail fan and wings of layered feathers, a red
//   comb and wattles, big comic eyes, and a beak that opens. Her peck plays in full: the wind-up, the dart and the bob
//   back. Her flap beats both wings; off a falling building she flutters down.
//
// A monster is built facing +z with its feet at the origin, 56 points tall (the rules' MONSTER.height), and the scene
// turns it to face along the street.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {HENNY, MONSTER} from './rules.js';
import {featherTexture, scrapTexture, sparkTexture} from './textures.js';

const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.max(0, Math.min(1, t));

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}
// Dents: a cylinder's or a box's skin pushed in and out a little, so a barrel looks beaten.
function dent(geometry, amount, seed) {
  const position = geometry.attributes.position;
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bumps = Array.from({length: 7}, () => ({x: rand() * 2 - 1, y: rand() * 2 - 1, z: rand() * 2 - 1, r: .3 + rand() * .4}));
  const v = new THREE.Vector3();
  const box = new THREE.Box3().setFromBufferAttribute(position), size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n = new THREE.Vector3((v.x - centre.x) / (size.x / 2 || 1), (v.y - centre.y) / (size.y / 2 || 1), (v.z - centre.z) / (size.z / 2 || 1));
    let push = 0;
    for (const bump of bumps) {
      const d = Math.hypot(n.x - bump.x, n.y - bump.y, n.z - bump.z);
      if (d < bump.r) push -= (1 - d / bump.r) * amount;
    }
    const out = new THREE.Vector3(v.x - centre.x, 0, v.z - centre.z).normalize().multiplyScalar(push);
    position.setXYZ(i, v.x + out.x, v.y, v.z + out.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
// A steel girder, an I-beam, running along y from 0 down to -length.
function girder(parent, length, material, width = 3.4, depth = 3) {
  const group = new THREE.Group();
  mesh(group, new THREE.BoxGeometry(width, length, .7), material, 0, -length / 2, depth / 2 - .35);
  mesh(group, new THREE.BoxGeometry(width, length, .7), material, 0, -length / 2, -depth / 2 + .35);
  mesh(group, new THREE.BoxGeometry(.7, length, depth), material, 0, -length / 2, 0);
  parent.add(group);
  return group;
}

// The Town materials, or plain stand-ins of the same colour when the files did not come.
function townMaterials(assets) {
  const scrap = scrapTexture();
  const pick = (name, colour) => {
    const town = assets?.material(name);
    return town ? town.clone() : new THREE.MeshStandardMaterial({color: colour, map: scrap, roughness: .8, metalness: .3});
  };
  return {rust: pick('rusted-steel', 0x8a5a3a), tin: pick('galvanised-tin', 0x9a9fa0), oxide: pick('red-oxide', 0x8a3a26),
    iron: pick('iron-dark', 0x34302c), plank: pick('weathered-plank', 0x8a7258)};
}

// Blink red when struck and while struck-proof, as an arcade monster does: a short red blink, with the monster's own
// colours showing between blinks (round 5: a whole-body pale wash made the Giant look like a wooden doll).
// The blink tints each part's own colour red (its texture still shows through, as a light would not let it), with a
// little red glow so it shows in shadow too.
function flashing(materials) {
  const base = materials.map(material => material.color.clone());
  for (const material of materials) material.emissive ??= new THREE.Color(0);
  return amount => materials.forEach((material, i) => {
    material.color.setRGB(base[i].r * (1 + amount * 1.6), base[i].g * (1 - amount * .7), base[i].b * (1 - amount * .7));
    material.emissive.setRGB(amount * .12, 0, 0);
  });
}
// The blink for this frame: two or three red blinks for each hit (a hit hurts for 0.3 s), a dimmer one while
// struck-proof.
const blinkFor = (monster, clock) => monster.hurt > 0 ? (Math.floor(clock * 16) % 2 === 0 ? .45 : 0)
  : monster.struckProof > 0 && Math.floor(clock * 14) % 2 === 0 ? .25 : 0;

// How far the Giant turns from side-on, in radians. On the street (and on a roof) he turns towards the camera, so his
// eyes and his figure show. On a wall he faces the wall, his back turned three quarters to the camera
// (ARCADE-JUNK-GIANT-FACE-WALL, Kyle, 10 December 2026: "this is the only way that makes any sense"): the fist that
// goes in is the one nearest the building, his right on a building's left edge and his left on its right edge.
export const GIANT_TURN = Object.freeze({street: .75, wall: 1.05});
// The Giant's turn about the upright for the way he faces (+1 right, -1 left): side-on is a quarter turn from the
// camera; on the street he turns from there towards the camera, on a wall away from it.
export const giantYaw = (facing, wall) => (facing > 0 ? 1 : -1) * (Math.PI / 2 + (wall ? GIANT_TURN.wall : -GIANT_TURN.street));
// The arm that punches: the one on the side he faces as the player sees it. Facing the camera that is arms[1] (his left)
// when he faces right; with his back to the camera on a wall it is arms[0] (his right).
export const punchingArm = (facing, wall) => (facing > 0) === !wall ? 1 : 0;
// On a wall he hangs WALL_GAP points out from the building's face, MONSTER.edge points out from its edge
// (ARCADE-JUNK-GIANT-CLIMB). The scene passes the corner's offset from him; this is what it is when the scene does not.
export const WALL_GAP = 9;
// The climb's holds (ARCADE-JUNK-GIANT-ROOF-BLOW, the climb mend; Kyle: on a wall both hands and both feet touch the
// building). He hugs the building's corner, facing it: his far hand grips the front of the corner post, above his
// shoulder, his near hand the face further in, and his near boot stands on the face, toes in. From behind, both hands
// show beside his head. A hold stays put on the building while he rises; every `stride` points of climb each limb in turn
// lets go and takes a hold a stride higher, a hand with the opposite foot. `x` is how far along the face from the corner,
// `top` the highest a hold is from his feet. The fist's middle sits `fistOut` points off the face, so the fist rests on
// it; the corner post stands `postFront` points proud of the face. Every hold is within his reach all the way through.
// ARCADE-GAMES-LOOK, the spread (the look judge: from behind, his near arm and both legs crowded together in front of
// the barrel): his far boot stands round the corner on the building's side wall, `round` points back from the face, so
// that leg hangs down under him apart from the near leg, which steps out along the face; and his near hand grips higher,
// clear of his near knee.
export const CLIMB_HOLDS = Object.freeze({stride: 12, holding: .75, lean: .1, headOut: .4, fistOut: 4, postFront: .9,
  hand: {inner: {x: 13, top: 56, phase: 0}, outer: {x: 1, top: 55, phase: .5}},
  foot: {inner: {x: 13, top: 23, phase: .5}, outer: {round: 6, top: 19, phase: 0}}});
// How high a hold is now, from his feet, `climbed` points up the wall: held still, then moved up a stride.
export const holdHeight = (climbed, {top, phase}) => {
  const {stride, holding} = CLIMB_HOLDS, p = ((climbed / stride + phase) % 1 + 1) % 1;
  return p < holding ? top - p * stride : top - holding * stride + ease((p - holding) / (1 - holding)) * holding * stride;
};

// The light given to the Giant's far leg on a building's edge: each of its materials' own glow.
const FAR_LEG_LIGHT = Object.freeze({rust: 0x5a321a, tin: 0x403c36, oxide: 0x562418, sole: 0x2a2622});

export function createGiant(assets) {
  const m = townMaterials(assets);
  // Lighter than the Town's own walls, so the giant stands out against them.
  for (const material of [m.rust, m.tin, m.oxide]) material.color.multiplyScalar(1.35);
  const rubber = new THREE.MeshStandardMaterial({color: 0x26221f, roughness: .92});
  const ember = new THREE.MeshStandardMaterial({color: 0xffb050, emissive: 0xff7010, emissiveIntensity: 2.2});
  const root = new THREE.Group(), body = pivot(root, 0, 0, 0);
  // Round 5: one upright figure of a few big pieces, its outline as clear as the hen's at the play camera: a bucket
  // head with two glowing ember eyes, tyre shoulders set wider than the barrel chest, thick arms hanging at the sides to
  // engine-block fists, and girder legs set apart. Nothing sticks out at an odd angle.
  // Hips: a heavy gear on the axle; the legs hang from it, set apart.
  const hips = pivot(body, 0, 25, 0);
  mesh(hips, new THREE.CylinderGeometry(8.6, 8.6, 4.4, 20), m.rust, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    mesh(hips, new THREE.BoxGeometry(2.6, 4.4, 2.2), m.rust, Math.cos(a) * 9.2, 0, Math.sin(a) * 9.2).rotation.y = -a;
  }
  // ARCADE-GAMES-LOOK-2: each leg has its own copies of its materials, so the leg that stands round a building's
  // corner, in the building's shadow, can be given a little light of its own (the look judge: from behind that leg was
  // nearly black, and could pass for a hanging leg). `lit` is each material with the light it is given there.
  const legs = [-1, 1].map(side => {
    const rust = m.rust.clone(), tin = m.tin.clone(), oxide = m.oxide.clone(), sole = rubber.clone();
    const hip = pivot(hips, side * 6.4, -1.4, 0);
    girder(hip, 10.6, rust, 5.4, 4.4);
    const knee = pivot(hip, 0, -10.6, 0);
    // A hubcap for a knee.
    mesh(knee, new THREE.CylinderGeometry(3.4, 3.4, 1.2, 16), tin, 0, 0, 2.6).rotation.x = Math.PI / 2;
    girder(knee, 9.6, rust, 5, 4);
    const ankle = pivot(knee, 0, -9.6, 0);
    // A boot: an oil drum cut down, its lid a sole.
    mesh(ankle, new THREE.CylinderGeometry(4, 4.6, 3.4, 16), oxide, 0, -1, 1);
    mesh(ankle, new THREE.BoxGeometry(7.6, 1.4, 10.4), sole, 0, -2.4, 1.6);
    return {hip, knee, ankle, blinks: [rust, tin, oxide], sole,
      lit: [[rust, new THREE.Color(FAR_LEG_LIGHT.rust)], [tin, new THREE.Color(FAR_LEG_LIGHT.tin)], [oxide, new THREE.Color(FAR_LEG_LIGHT.oxide)], [sole, new THREE.Color(FAR_LEG_LIGHT.sole)]]};
  });
  // The chest: an oil barrel, beaten and banded, a radiator grille on its front.
  const chest = pivot(hips, 0, 2.2, 0);
  mesh(chest, dent(new THREE.CylinderGeometry(10, 9.2, 18, 24, 4), 1, 11), m.oxide, 0, 9, 0);
  for (const y of [.6, 9, 17.4]) mesh(chest, new THREE.TorusGeometry(9.9, .75, 6, 28), m.rust, 0, y, 0).rotation.x = Math.PI / 2;
  mesh(chest, new THREE.BoxGeometry(11, 8.4, 1.4), m.tin, 0, 9.4, 9.6);
  for (let i = 0; i < 4; i++) mesh(chest, new THREE.BoxGeometry(9.4, .8, .8), m.iron, 0, 6.6 + i * 1.9, 10.4);
  // Shoulders: big tyres set wider than the chest; arms: a thick pipe, a gear for an elbow, a plated forearm and an
  // engine block for a fist, hanging at the sides.
  const arms = [-1, 1].map(side => {
    const shoulder = pivot(chest, side * 13.4, 15.8, 0);
    mesh(shoulder, new THREE.TorusGeometry(4.4, 2.7, 10, 20), rubber).rotation.y = Math.PI / 2;
    mesh(shoulder, new THREE.CylinderGeometry(3, 3, 1.6, 16), m.tin, side * .5, 0, 0).rotation.z = Math.PI / 2;
    const upper = pivot(shoulder, 0, 0, 0);
    mesh(upper, new THREE.CylinderGeometry(3.1, 2.8, 10, 12), m.tin, 0, -5.4, 0);
    const elbow = pivot(upper, 0, -10.6, 0);
    mesh(elbow, new THREE.CylinderGeometry(3.4, 3.4, 4.6, 14), m.rust).rotation.z = Math.PI / 2;
    mesh(elbow, new THREE.BoxGeometry(7.4, 9, 7), m.oxide, 0, -5.4, 0);
    const fist = pivot(elbow, 0, -10.4, 0);
    // The engine block: a big cast block, its cooling fins on top, four piston heads for knuckles.
    mesh(fist, new THREE.BoxGeometry(10, 8.6, 9.4), m.iron, 0, -3, .4);
    for (let i = 0; i < 3; i++) mesh(fist, new THREE.BoxGeometry(10.4, .9, 9.8), m.rust, 0, 1.6 - i * 1.5, .4);
    for (let i = 0; i < 4; i++) mesh(fist, new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10), m.tin, -3.6 + i * 2.4, -6.4, 4.4).rotation.x = Math.PI / 2;
    return {shoulder, upper, elbow, fist, side};
  });
  // ARCADE-GAMES-LOOK: the pack on his back, which faces the player whenever he climbs: a boiler with a domed top and
  // iron bands, a firebox door with three glowing bars, a red valve wheel, two stacks that rise above his head (Kyle,
  // 10 December 2026, on the stacks above his head: "those are fine") and a hose to each shoulder. It is joined into
  // three pieces, one for each material. The chest's barrel stands from 0 to 18 points up, its back at z = -10.
  const STACKS = [{x: 4.2, from: 18, to: 41, wide: [1.8, 2.2]}, {x: -4.4, from: 17, to: 35.5, wide: [1.35, 1.7]}], PACK_Z = -13.5;
  const packGlow = new THREE.MeshBasicMaterial({map: sparkTexture(), color: 0xff7a18, blending: THREE.AdditiveBlending, depthWrite: false,
    transparent: true, toneMapped: false, opacity: .5});
  {
    const at = (geometry, x, y, z, turn = null) => { if (turn) geometry.rotateX(turn); return geometry.translate(x, y, z); };
    const boiler = [at(new THREE.CylinderGeometry(6.6, 6.6, 16, 18), 0, 9, -12.5),
      at(new THREE.SphereGeometry(6.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 17, -12.5),
      ...STACKS.map(stack => at(new THREE.CylinderGeometry(stack.wide[1] + .5, stack.wide[1] + .5, 1.3, 12), stack.x, stack.to - .2, PACK_Z))];
    const iron = [...[2.5, 9, 15.5].map(y => at(new THREE.TorusGeometry(6.7, .55, 6, 24), 0, y, -12.5, Math.PI / 2)),
      at(new THREE.BoxGeometry(7.6, 7.4, 1.4), 0, 6.4, -18.9),
      at(new THREE.CylinderGeometry(.4, .4, 2, 6), -3.6, 14.4, -18.2, Math.PI / 2),
      ...STACKS.map(stack => at(new THREE.CylinderGeometry(stack.wide[0], stack.wide[1], stack.to - stack.from, 12), stack.x, (stack.from + stack.to) / 2, PACK_Z)),
      ...[-1, 1].map(side => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(side * 5, 13, -10),
        new THREE.Vector3(side * 11, 19.5, -7), new THREE.Vector3(side * 13, 17.5, -2)]), 10, .9, 6))];
    // The bars' own light and the valve's red paint: one unlit piece, each part in its own colour.
    const tint = (geometry, colour) => { const c = new THREE.Color(colour), n = geometry.attributes.position.count, colours = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) colours.set([c.r, c.g, c.b], i * 3);
      return geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3)); };
    const bright = [...[4.2, 6.4, 8.6].map(y => tint(at(new THREE.BoxGeometry(5.6, .85, .5), 0, y, -19.7), 0xffa030)),
      tint(at(new THREE.TorusGeometry(2.2, .45, 6, 16), -3.6, 14.4, -18.9), 0xa82418),
      // A pressure gauge: a pale dial in a dark ring, facing back.
      tint(at(new THREE.CircleGeometry(1.5, 14).rotateY(Math.PI), 3.3, 14.2, -19.35), 0xd8d0b4),
      tint(at(new THREE.TorusGeometry(1.6, .3, 5, 14), 3.3, 14.2, -19.2), 0x2a2624),
      tint(at(new THREE.BoxGeometry(.25, 1.2, .1).rotateZ(-.7), 3.55, 14.5, -19.45), 0xa82418)];
    mesh(chest, mergeGeometries(boiler), m.rust);
    mesh(chest, mergeGeometries(iron), m.iron);
    mesh(chest, mergeGeometries(bright), new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false})).castShadow = false;
    // The firebox's glow in the air just behind the door: a sheet that faces back, so it shows only from behind him.
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(19, 19).rotateY(Math.PI), packGlow);
    fire.position.set(0, 6.4, -20.4);
    chest.add(fire);
  }
  // The neck: a collar; the head: an upturned bucket, wide at the rim, with two glowing ember eyes under an iron brow,
  // and a scoop for a jaw.
  const neck = pivot(chest, 0, 18.2, .5);
  mesh(neck, new THREE.CylinderGeometry(4, 4.4, 2, 14), m.rust, 0, .6, 0);
  const head = pivot(neck, 0, 1.8, 0);
  mesh(head, dent(new THREE.CylinderGeometry(5.8, 7.2, 10, 20, 2), .5, 5), m.tin, 0, 5, 0);
  mesh(head, new THREE.CylinderGeometry(7.5, 7.5, 1, 20), m.rust, 0, .4, 0);
  mesh(head, new THREE.TorusGeometry(5.8, .45, 6, 18, Math.PI), m.rust, 0, 10, 0).rotation.y = Math.PI / 2;
  const eyes = [-2.6, 2.6].map(x => mesh(head, new THREE.BoxGeometry(3.6, 2.2, 1.4), ember, x, 5.4, 6.4));
  // A glow round each eye, always facing the camera, so the eyes show from the play camera.
  const glow = new THREE.SpriteMaterial({map: sparkTexture(), color: 0xff8a30, blending: THREE.AdditiveBlending, depthWrite: false,
    transparent: true, toneMapped: false});
  for (const eye of eyes) {
    const halo = new THREE.Sprite(glow);
    halo.scale.setScalar(7.5);
    halo.position.set(eye.position.x, eye.position.y, eye.position.z + 1.2);
    head.add(halo);
  }
  mesh(head, new THREE.BoxGeometry(10, 1, 1.4), m.iron, 0, 7.4, 6.1);
  const jaw = pivot(head, 0, .6, 1.6);
  mesh(jaw, new THREE.CylinderGeometry(6, 5.6, 3.2, 16, 1, false, -Math.PI / 2, Math.PI), m.rust, 0, -1.4, 0);
  for (let i = 0; i < 5; i++) mesh(jaw, new THREE.ConeGeometry(.75, 1.8, 5), m.tin, -3 + i * 1.5, .4, 5.4);
  const flash = flashing([...Object.values(m), ...legs.flatMap(leg => leg.blinks)]);
  const held = pivot(arms[1].fist, 0, -5, 4);
  // ARCADE-JUNK-GIANT-ROOF-BLOW: the blow down from a roof. The fist on the side he faces goes up over his head and
  // hammers down in front of him onto the roof's front edge, bent over it on bent knees, his other arm thrown up and
  // back. Two fading after-images of the fist, where it was a moment before, trace its path down.
  const ghostMaterial = new THREE.MeshBasicMaterial({color: 0x3a2c22, transparent: true, opacity: .4, depthWrite: false});
  const ghostShape = new THREE.BoxGeometry(10, 8.6, 9.4).translate(0, -3, .4);
  const ghosts = [.45, .33, .23, .15].map(opacity => {
    const ghost = new THREE.Mesh(ghostShape, ghostMaterial.clone());
    ghost.userData.opacity = opacity;
    ghost.matrixAutoUpdate = false;
    ghost.visible = false;
    root.add(ghost);
    return ghost;
  });
  const up = new THREE.Vector3(), aim = new THREE.Vector3(), relative = new THREE.Matrix4(), rootInverse = new THREE.Matrix4();
  const hanging = new THREE.Vector3(0, -1, 0), raised = new THREE.Quaternion(), swung = new THREE.Quaternion(), struck = new THREE.Quaternion();
  const balance = new THREE.Quaternion();
  // A limb of two bones reaching a point (both in the giant's own space): `node` turns at its parent, the middle joint
  // bends by `sign` about x (an elbow forward, a knee back). The middle joint goes towards `pole`.
  const reachAim = new THREE.Vector3(), reachPole = new THREE.Vector3(), restEnd = new THREE.Vector3(), restMid = new THREE.Vector3();
  const restSide = new THREE.Vector3(), aimSide = new THREE.Vector3(), restBasis = new THREE.Matrix4(), aimBasis = new THREE.Matrix4();
  const restCross = new THREE.Vector3(), aimCross = new THREE.Vector3();
  const reach = (node, upper, lower, sign, target, pole) => {
    node.parent.worldToLocal(root.localToWorld(reachAim.copy(target))).sub(node.position);
    node.parent.worldToLocal(root.localToWorld(reachPole.copy(pole))).sub(node.position);
    const d = Math.max(Math.abs(upper - lower) + .5, Math.min((upper + lower) * .985, reachAim.length()));
    const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (upper * upper + lower * lower - d * d) / (2 * upper * lower))));
    restEnd.set(0, -upper - lower * Math.cos(bend), -sign * lower * Math.sin(bend)).normalize();
    restMid.set(0, -upper, 0);
    restSide.copy(restMid).addScaledVector(restEnd, -restMid.dot(restEnd)).normalize();
    reachAim.normalize();
    aimSide.copy(reachPole).addScaledVector(reachAim, -reachPole.dot(reachAim)).normalize();
    restBasis.makeBasis(restEnd, restSide, restCross.crossVectors(restEnd, restSide)).transpose();
    aimBasis.makeBasis(reachAim, aimSide, aimCross.crossVectors(reachAim, aimSide));
    node.quaternion.setFromRotationMatrix(aimBasis.multiply(restBasis));
    return sign * bend;
  };
  // Turn an offset along the street and out of the building into the giant's own space (he is turned by `yaw`).
  const own = (out, x, y, z, yaw) => out.set(x * Math.cos(yaw) - z * Math.sin(yaw), y, x * Math.sin(yaw) + z * Math.cos(yaw));
  const hold = new THREE.Vector3(), face = new THREE.Vector3(), pole = new THREE.Vector3(), turnBack = new THREE.Quaternion();
  const toeIn = new THREE.Quaternion(), toe = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // The boot's sole block, in the ankle's space: how far forward its middle is, and its half size.
  const BOOT = {z: 1.6, half: [3.8, .7, 5.2]};
  // Put his hands and feet on their holds. `corner` is the building's corner from him in the world (x along the street,
  // z out of the face); everything is worked out in his own space, turned as he is on a wall.
  const grip = (monster, corner, punching) => {
    const f = (monster.facing ?? 1) > 0 ? 1 : -1, yaw = giantYaw(f, true), climbed = monster.h;
    const {fistOut, postFront, hand, foot} = CLIMB_HOLDS;
    const inner = punchingArm(f, true), outer = 1 - inner;
    own(face, 0, 0, 1, yaw);
    root.updateMatrixWorld(true);
    const handAt = (i, along, proud, h) => {
      // A hand holding someone to his mouth (his left) keeps them there.
      if (i === inner && punching || i === 1 && monster.heldFor > 0) return;
      const arm = arms[i];
      own(hold, corner.x + f * along, holdHeight(climbed, h), corner.z + proud, yaw).addScaledVector(face, fistOut);
      pole.set(arm.side * 26, 30, -4);
      arm.elbow.rotation.set(reach(arm.upper, 10.6, 13.4, -1, hold, pole), 0, 0);
    };
    handAt(inner, hand.inner.x, 0, hand.inner);
    handAt(outer, hand.outer.x, postFront, hand.outer);
    if (monster.jump > 0 || monster.leaping) return;
    for (const [i, h] of [[inner, foot.inner], [outer, foot.outer]]) {
      // The boot points straight in at its wall, its toe on it (the hips, and so the boot's frame, are not turned): the
      // face, or for a hold round the corner the building's side wall, behind the corner post.
      const leg = legs[i];
      if (h.round) { own(hold, corner.x - f * (BOOT.z + BOOT.half[2]), holdHeight(climbed, h), corner.z - h.round, yaw); own(toe, f, 0, 0, yaw); }
      else { own(hold, corner.x + f * h.x, holdHeight(climbed, h), corner.z, yaw).addScaledVector(face, BOOT.z + BOOT.half[2]); toe.copy(face).negate(); }
      toeIn.setFromAxisAngle(UP, Math.atan2(toe.x, toe.z));
      pole.set(leg.hip.position.x * 2.2, 22, 16);
      leg.knee.rotation.set(reach(leg.hip, 10.6, 9.6, 1, hold, pole), 0, 0);
      leg.ankle.quaternion.copy(turnBack.copy(leg.hip.quaternion).multiply(leg.knee.quaternion).invert()).multiply(toeIn);
    }
  };
  const turnTo = (quaternion, arm, x, y, z) => {
    // The arm hangs along -y from its shoulder: turn it to point from the shoulder at (x, y, z) in the giant's own
    // space. The shoulders' places are brought up to date once, by the caller, after the chest is set.
    arm.shoulder.worldToLocal(root.localToWorld(aim.set(x, y, z)));
    return quaternion.setFromUnitVectors(hanging, aim.normalize());
  };
  // Where he is at moment t (0 to 1) of the blow: the arm's turn, the elbow's bend, the lean and the crouch.
  const blowAt = (t, arm, other, facing) => {
    const rise = ease(clamp01(t / .2)), fall = clamp01((t - .2) / .3), down = fall * fall, back = ease(clamp01((t - .72) / .28)) * .45;
    const bend = (down - back) * (t < .2 ? 0 : 1);
    // Bent knees: thigh forward and shin back by the same angle, so the feet stay flat under him as the body drops by
    // what the legs lose in height (girders of 10.6 and 9.6 points).
    const knee = .7 * bend;
    body.position.y = -(10.6 + 9.6) * (1 - Math.cos(knee));
    chest.rotation.set(.85 * bend - .2 * rise * (1 - down), 0, 0);
    for (const leg of legs) { leg.hip.rotation.set(-knee, 0, 0); leg.knee.rotation.x = 2 * knee; leg.ankle.rotation.x = -knee; }
    // Raised: up and out on his own side, the elbow bent so the fist is over his head; swung: up and in front of him;
    // struck: down in front of him at the roof's front edge, the arm straight.
    root.updateMatrixWorld(true);
    turnTo(raised, arm, arm.side * 20, 88, 0);
    turnTo(swung, arm, arm.side * 9, 80, 26);
    turnTo(struck, arm, facing * 5, 2, 15);
    if (t < .2) arm.upper.quaternion.identity().slerp(raised, rise);
    else if (fall < .5) arm.upper.quaternion.copy(raised).slerp(swung, fall * 2);
    else arm.upper.quaternion.copy(swung).slerp(struck, (fall - .5) * 2);
    if (back > 0) arm.upper.quaternion.slerp(raised, back * .4);
    arm.elbow.rotation.x = t < .2 ? -1.3 * rise : -1.3 * (1 - fall) - .3 * back;
    // As the fist comes down the other arm swings up and back, away from the blow, so the two arms read apart from the
    // play camera.
    const thrown = bend;
    other.upper.quaternion.identity().slerp(turnTo(balance, other, other.side * 24, 72, -18), thrown);
    other.elbow.rotation.x = -.6 * thrown;
  };
  const showGhosts = (monster, facing, arm, other, t) => {
    for (const [i, ghost] of ghosts.entries()) {
      const then = t - .045 * (i + 1);
      ghost.visible = then > .22 && then < .55;
      if (!ghost.visible) continue;
      blowAt(then, arm, other, facing);
      root.updateMatrixWorld(true);
      ghost.matrix.copy(relative.multiplyMatrices(rootInverse.copy(root.matrixWorld).invert(), arm.fist.matrixWorld));
    }
    for (const ghost of ghosts) ghost.material.opacity = ghost.userData.opacity * (1 - clamp01((t - .5) / .3));
  };
  return {
    // Where the top of stack `i` (0 the tall one, 1 the short one) is in the world, for the scenery's smoke.
    stackTop(i, out) {
      chest.updateWorldMatrix(true, false);
      return out.set(STACKS[i].x, STACKS[i].to + 1, PACK_Z).applyMatrix4(chest.matrixWorld);
    },
    object: root, held, legs, arms, head, jaw, eyes, ember, ghosts,
    // Pose the giant for this frame. `facing` is turned by the scene; this sets the joints only.
    // On a wall, `corner` is the building's corner from him: along the street, and out of its face (negative: behind him).
    pose(monster, clock, wall, corner = null) {
      for (const ghost of ghosts) ghost.visible = false;
      for (const leg of legs) leg.ankle.rotation.set(0, 0, 0);
      arms[0].upper.quaternion.identity(); arms[1].upper.quaternion.identity();
      const walkPhase = monster.x * .16, moving = monster.moving ?? 0;
      const swing = Math.sin(walkPhase) * .55 * moving;
      body.position.y = Math.abs(Math.cos(walkPhase)) * 1.1 * moving + Math.sin(clock * 2) * .2;
      hips.rotation.set(0, Math.sin(walkPhase) * .08 * moving, 0);
      legs[0].hip.rotation.x = swing; legs[1].hip.rotation.x = -swing;
      legs[0].knee.rotation.x = Math.max(0, -swing) * 1.1 + .05; legs[1].knee.rotation.x = Math.max(0, swing) * 1.1 + .05;
      arms[0].upper.rotation.set(-swing * .8, 0, -.12); arms[1].upper.rotation.set(swing * .8, 0, .12);
      arms[0].elbow.rotation.x = -.35; arms[1].elbow.rotation.x = -.35;
      chest.rotation.set(.04, 0, 0);
      head.rotation.set(0, Math.sin(clock * .7) * .15, 0);
      if (wall) {
        // On a wall, facing it, his back to the camera: both arms raised out to the sides, his knees bent in to the wall
        // and his chest leant to it. The holds at the end of the pose put both hands and both feet on the building.
        const climb = monster.h * .22;
        arms[0].upper.rotation.set(-.25, 0, -2.45 - Math.sin(climb) * .35);
        arms[1].upper.rotation.set(-.25, 0, 2.45 - Math.sin(climb) * .35);
        arms[0].elbow.rotation.x = -.5 - Math.max(0, Math.cos(climb)) * .5; arms[1].elbow.rotation.x = -.5 - Math.max(0, -Math.cos(climb)) * .5;
        legs[0].hip.rotation.set(-.35 + Math.sin(climb) * .3, 0, -.25); legs[1].hip.rotation.set(-.35 - Math.sin(climb) * .3, 0, .25);
        legs[0].knee.rotation.x = .9; legs[1].knee.rotation.x = .9;
        chest.rotation.x = CLIMB_HOLDS.lean;
        // He looks up, his head leant out away from the building, so the hands on its corner show past it from behind.
        head.rotation.set(-.15, 0, -((monster.facing ?? 1) > 0 ? 1 : -1) * CLIMB_HOLDS.headOut);
      } else for (const leg of legs) leg.hip.rotation.z = 0;
      if (monster.jump > 0 || monster.leaping) {
        legs[0].hip.rotation.x = legs[1].hip.rotation.x = -.9;
        legs[0].knee.rotation.x = legs[1].knee.rotation.x = 1.5;
      }
      // The punch (ARCADE-JUNK-GIANT-CLIMB, ARCADE-JUNK-GIANT-FACE-WALL): the arm on the side he faces drives out, so
      // beside a building's edge it is the arm nearest the building. He turns his chest into it, so the fist drives
      // along the street, or into the wall, at the window.
      if (monster.punch > 0) {
        const t = 1 - monster.punch / MONSTER.punchSeconds, out = t < .35 ? ease(t / .35) : 1 - ease((t - .35) / .65) * .6;
        const facing = monster.facing ?? 1, side = facing > 0 ? 1 : -1, arm = arms[punchingArm(facing, wall)];
        if (monster.roof) {
          const other = arms[facing > 0 ? 0 : 1];
          showGhosts(monster, side, arm, other, t);
          blowAt(t, arm, other, side);
        } else {
          arm.upper.rotation.set(-1.55 * out, 0, arm.side * .1);
          arm.elbow.rotation.x = -.6 * (1 - out);
          // The chest turns from where he looks back to side-on, so the fist drives at the window.
          chest.rotation.y = (side * Math.PI / 2 - giantYaw(facing, wall)) * out;
        }
      }
      // Eating: the jaw drops and the free hand comes up.
      const eating = clamp01(monster.eat / .3);
      jaw.rotation.x = .9 * eating;
      if (monster.heldFor > 0) { arms[1].upper.rotation.set(-2.4, 0, -.5); arms[1].elbow.rotation.x = -1.4; jaw.rotation.x = .7; }
      // Hurt: a stagger back and a flash; stunned: the head lolls.
      chest.rotation.x += monster.hurt > 0 ? -.25 : 0;
      if (monster.stun > 0) head.rotation.z = Math.sin(clock * 9) * .3;
      if (wall) grip(monster, corner ?? {x: ((monster.facing ?? 1) > 0 ? 1 : -1) * MONSTER.edge, z: -WALL_GAP}, monster.punch > 0);
      flash(blinkFor(monster, clock));
      // On a building's edge, a little light on the leg that stands round the corner (the blink has just set each
      // material's own glow, so this is added after it).
      const far = wall && !(monster.jump > 0 || monster.leaping) ? 1 - punchingArm(monster.facing ?? 1, true) : -1;
      legs.forEach((leg, i) => { leg.sole.emissive.setScalar(0); if (i === far) for (const [material, light] of leg.lit) material.emissive.add(light); });
      ember.emissiveIntensity = 1.6 + Math.sin(clock * 6) * .5;
      packGlow.opacity = .46 + .12 * Math.sin(clock * 13) + .06 * Math.sin(clock * 29);
    },
  };
}

// Feathers laid over an egg shape: each lies on the skin, its tip pointing back and down.
function featherCoat(material, count, shape, colours, seed, size = [2.8, 6]) {
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  geometry.translate(0, -size[1] / 2, 0);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.Matrix4(), colour = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const {position, normal, along, scale} = shape(i / count, rand);
    const z = normal.clone().normalize();
    const y = along.clone().negate().addScaledVector(z, -along.clone().negate().dot(z)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    m.makeBasis(x, y, z).scale(new THREE.Vector3(scale, scale, scale)).setPosition(position.clone().addScaledVector(z, .25));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, colour.set(colours[Math.floor(rand() * colours.length)]).multiplyScalar(.85 + rand() * .3));
  }
  return mesh;
}

export function createHenny() {
  const feather = new THREE.MeshStandardMaterial({map: featherTexture(), alphaTest: .45, side: THREE.DoubleSide, roughness: .9});
  const skin = new THREE.MeshStandardMaterial({color: 0x7a3a18, roughness: .95});
  const breast = new THREE.MeshStandardMaterial({color: 0x9a5a2c, roughness: .95});
  const red = new THREE.MeshStandardMaterial({color: 0xd02a1a, roughness: .55});
  const yellow = new THREE.MeshStandardMaterial({color: 0xe0b03a, roughness: .6});
  const white = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .3});
  const black = new THREE.MeshStandardMaterial({color: 0x0a0a0a, roughness: .2});
  const root = new THREE.Group(), body = pivot(root, 0, 0, 0);
  const BODY = new THREE.Vector3(11, 12, 15), centre = new THREE.Vector3(0, 27, -1);
  // The body: an egg of skin under a coat of feathers.
  const torso = pivot(body, 0, 0, 0);
  const egg = mesh(torso, new THREE.SphereGeometry(1, 24, 18), skin, centre.x, centre.y, centre.z);
  egg.scale.copy(BODY);
  const chestBall = mesh(torso, new THREE.SphereGeometry(1, 18, 14), breast, 0, 25, 6);
  chestBall.scale.set(9, 10, 8);
  const onEgg = (u, v, r = 1) => {
    const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * BODY.x * r, Math.cos(v) * BODY.y * r, Math.sin(v) * Math.sin(u) * BODY.z * r);
    const n = new THREE.Vector3(p.x / (BODY.x * BODY.x), p.y / (BODY.y * BODY.y), p.z / (BODY.z * BODY.z)).normalize();
    return {position: p.add(centre), normal: n};
  };
  torso.add(featherCoat(feather, 340, (t, rand) => {
    const v = .25 + rand() * 2.35, u = rand() * Math.PI * 2;
    const {position, normal} = onEgg(u, v);
    return {position, normal, along: new THREE.Vector3(0, -.55, -1), scale: .85 + rand() * .5 + (v > 1.6 ? -.2 : 0)};
  }, ['#8a4422', '#7a3a1a', '#a0582a', '#6a3014', '#b06a30'], 7));
  // The tail: a fan of long dark feathers up and back.
  torso.add(featherCoat(feather, 16, (t, rand) => {
    const a = -.9 + t * 1.8;
    return {position: new THREE.Vector3(Math.sin(a) * 3, 35 + Math.cos(a) * 2, -14), normal: new THREE.Vector3(Math.sin(a), .2, -.3),
      along: new THREE.Vector3(Math.sin(a) * .6, -1, .35).negate(), scale: 1.9 + rand() * .6};
  }, ['#3a1a0c', '#2a1408', '#4a2410', '#1e2a22'], 3, [3.2, 9]));
  // Wings: layered feathers on a pivot at each shoulder, folded along the body until they beat.
  const wings = [-1, 1].map(side => {
    const shoulder = pivot(torso, side * 10, 31, 3);
    shoulder.add(featherCoat(feather, 26, (t, rand) => {
      const row = Math.floor(t * 3), k = (t * 3) % 1;
      return {position: new THREE.Vector3(side * (.6 + row * .3), -1 - row * 2.6 - k * 2, -k * 15 - row),
        normal: new THREE.Vector3(side, .1, 0), along: new THREE.Vector3(0, -.45, -1), scale: 1.2 + row * .25 + rand() * .2};
    }, ['#7a3a1a', '#5a2a10', '#8a4422', '#3a1a0c'], side > 0 ? 11 : 13, [3.4, 8]));
    return shoulder;
  });
  // The neck and head: hackles of golden feathers, a round head, a comb and wattles, big comic eyes, and the beak.
  const neck = pivot(torso, 0, 35, 8);
  const neckBall = mesh(neck, new THREE.SphereGeometry(1, 16, 12), skin, 0, 5, 2);
  neckBall.scale.set(5.5, 8, 5.5);
  neck.add(featherCoat(feather, 70, (t, rand) => {
    const u = rand() * Math.PI * 2, v = .3 + rand() * 2.2;
    const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * 5.6, 5 + Math.cos(v) * 8, 2 + Math.sin(v) * Math.sin(u) * 5.6);
    return {position: p, normal: new THREE.Vector3(Math.sin(v) * Math.cos(u), Math.cos(v) * .5, Math.sin(v) * Math.sin(u)),
      along: new THREE.Vector3(0, -1, -.4), scale: .75 + rand() * .3};
  }, ['#c08030', '#b8702a', '#d09038', '#a0602a'], 17));
  const head = pivot(neck, 0, 13, 4);
  mesh(head, new THREE.SphereGeometry(5.6, 20, 16), skin, 0, 0, 0);
  for (let i = 0; i < 5; i++) mesh(head, new THREE.SphereGeometry(1.6 - Math.abs(i - 2) * .2, 10, 8), red, 0, 5.6 + Math.sin(i / 4 * Math.PI) * 1.4, -2.4 + i * 1.3);
  for (const side of [-1, 1]) {
    const wattle = mesh(head, new THREE.SphereGeometry(1, 10, 8), red, side * 1, -5, 4.6);
    wattle.scale.set(1.1, 2.1, 1);
    mesh(head, new THREE.SphereGeometry(2.1, 14, 12), white, side * 3.8, 1.3, 2.6);
    mesh(head, new THREE.SphereGeometry(1, 10, 8), black, side * 5.1, 1.6, 3.6);
  }
  const beakTop = pivot(head, 0, -.4, 5);
  const upper = mesh(beakTop, new THREE.ConeGeometry(1.8, 4.6, 10), yellow, 0, 0, 2);
  upper.rotation.x = Math.PI / 2;
  const beakLow = pivot(head, 0, -1.4, 4.6);
  const lower = mesh(beakLow, new THREE.ConeGeometry(1.3, 3.6, 10), yellow, 0, 0, 1.6);
  lower.rotation.x = Math.PI / 2;
  // Legs: yellow shanks and three toes forward, one back.
  const legs = [-1, 1].map(side => {
    const hip = pivot(body, side * 5, 17, 1);
    const thigh = mesh(hip, new THREE.SphereGeometry(1, 12, 10), skin, 0, -1, 0);
    thigh.scale.set(3.4, 5, 3.6);
    const knee = pivot(hip, 0, -5, 1);
    mesh(knee, new THREE.CylinderGeometry(1, .9, 11, 10), yellow, 0, -5.5, 0);
    const foot = pivot(knee, 0, -11, 0);
    for (const a of [-.45, 0, .45]) {
      const toe = mesh(foot, new THREE.CylinderGeometry(.55, .4, 6, 6), yellow, Math.sin(a) * 2.6, -.4, Math.cos(a) * 2.6);
      toe.rotation.set(Math.PI / 2, 0, -a);
    }
    mesh(foot, new THREE.CylinderGeometry(.5, .35, 3.4, 6), yellow, 0, -.4, -1.6).rotation.x = -Math.PI / 2;
    return {hip, knee, foot};
  });
  const flash = flashing([skin, breast, feather]);
  const held = pivot(beakTop, 0, -1, 5);
  return {
    object: root, held, neck, head, wings, legs, beakLow,
    // Pose Big Henny for this frame. `fluttering` is set while she rides a falling building down.
    pose(monster, clock, wall, fluttering = false) {
      const walkPhase = monster.x * .21, moving = monster.moving ?? 0;
      const step = Math.sin(walkPhase) * .6 * moving;
      body.position.y = Math.abs(Math.sin(walkPhase)) * 1.2 * moving + Math.sin(clock * 2.4) * .25;
      legs[0].hip.rotation.x = step; legs[1].hip.rotation.x = -step;
      legs[0].knee.rotation.x = Math.max(0, -step) * .9; legs[1].knee.rotation.x = Math.max(0, step) * .9;
      torso.rotation.set(0, 0, 0);
      // The head bob of a walking hen: forward, then held while the body catches up.
      const bob = moving ? (walkPhase % Math.PI) / Math.PI : 0;
      neck.rotation.set(moving ? .25 - ease(bob) * .35 : Math.sin(clock * 1.3) * .06, 0, 0);
      neck.position.z = 8;
      head.rotation.set(-neck.rotation.x * .8, Math.sin(clock * .9) * .25 * (1 - moving), 0);
      beakLow.rotation.x = 0;
      for (const wing of wings) wing.rotation.set(0, 0, 0);
      if (wall) {
        // Clinging: wings out against the face, legs scrabbling as she climbs.
        const climb = monster.h * .3;
        torso.rotation.x = -.25;
        for (const [i, wing] of wings.entries()) wing.rotation.set(-.4, 0, (i ? -1 : 1) * (.9 + Math.sin(climb + i) * .25));
        legs[0].hip.rotation.x = -.6 + Math.sin(climb) * .5; legs[1].hip.rotation.x = -.6 - Math.sin(climb) * .5;
      }
      // The flap and the flutter: both wings beat, up and out.
      const flapping = monster.flap > 0 || fluttering || monster.jump > 0;
      if (flapping) {
        const beat = Math.sin(clock * (fluttering ? 26 : 18)) * .5 + .5;
        for (const [i, wing] of wings.entries()) wing.rotation.set(-.2, 0, (i ? -1 : 1) * (.4 + beat * 1.5));
      }
      // The peck, in three beats: the wind-up (neck back, head high), the dart (neck down and out to the fist, the
      // beak open), and the bob back.
      if (monster.peck > 0) {
        const t = 1 - monster.peck / HENNY.peckShow;
        let reach;
        if (t < .25) reach = -.55 * ease(t / .25);
        else if (t < .55) reach = -.55 + 2.45 * ease((t - .25) / .3);
        else reach = 1.9 * (1 - ease((t - .55) / .45)) + Math.sin((t - .55) / .45 * Math.PI * 3) * .18 * (1 - (t - .55) / .45);
        neck.rotation.x = reach;
        neck.position.z = 8 + Math.max(0, reach) * 2.2;
        head.rotation.x = -reach * .55 + (t < .25 ? -.25 : 0);
        torso.rotation.x = Math.max(0, reach) * .22;
        beakLow.rotation.x = t > .35 && t < .62 ? .55 : 0;
      }
      if (monster.eat > 0 || monster.heldFor > 0) beakLow.rotation.x = .5;
      if (monster.hurt > 0) torso.rotation.x -= .3;
      if (monster.stun > 0) head.rotation.z = Math.sin(clock * 10) * .35;
      flash(blinkFor(monster, clock));
    },
  };
}
