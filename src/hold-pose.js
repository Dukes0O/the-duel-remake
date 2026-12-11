// Holding a thing: the arms on its grips, and the thing placed from the hands (PEOPLE-MOTION-CREW, Kyle 8 December 2026).
//
// The crew figure (src/rigged-fighter.js) poses the movement first, then puts each holding hand's palm on its grip, so
// the arms stop swinging and the thing rides with the chest. It then writes down where the thing goes, in the figure's
// own frame (from the figure's feet, turned with it). The code that draws the thing reads that each frame through
// heldPlacement(): wall-town-kept-look.js (crates, panels, whistler, bonnet), brand-carried.js (the town brand) and
// first-person-night-1.js (Night 1's tools). Without a figure it keeps its old place in front of the person.
import * as THREE from 'three';

// For a 1.83 m body, in the figure's frame at rest: x towards the rig's R side, y up from the ground, z forward.
// at: where the thing's own origin sits (y and z grow with the body). turn: the thing's turn there (radians, XYZ).
// grips: each holding hand's palm, in the thing's own frame. Each side's hand is the rig's bone of that side.
// palms (where given): the hand lies along the thing's side. Its grip is then the point of that side the hand's
// middle comes over, and palms says which way is into the thing from that hand. band (where given): the side is
// lower than a hand, and only the hand's skin between these heights (the thing's own y) rests on it.
// elbow: the way the elbows point, for the R arm (the L arm's is mirrored): down, out and a little back unless a
// wide load needs them further out.
const ELBOW = [.7, -1, -.35];
const CRATE = {at: [0, .94, .47], turn: [0, 0, 0], grips: {L: [-.31, .16, -.15], R: [.31, .16, -.15]},
  palms: {L: [1, 0, 0], R: [-1, 0, 0]}, elbow: [.5, -1, -.2]};
export const HOLDS = Object.freeze({
  // Ratchet's carried load (src/world/open/looks/wall-town-kept-look.js): the group's origin is on the base of the
  // lowest crate, which is .62 m across and .36 m tall to its lid; the whistler and the bonnet sit .19 m above it.
  // A crate is held up against the belly by its sides, the hands on them near the back and the forearms along them.
  // The tin panels are held the same way by their ends, the hands at the height a crate's would be. The whistler
  // lies across the forearms at the chest. The bonnet is held under its back edge, like a tray.
  crate: CRATE,
  crates: CRATE,
  panels: {...CRATE, at: [0, 1.05, .47], grips: {L: [-.37, .05, -.15], R: [.37, .05, -.15]}, band: [-.005, .105]},
  whistler: {at: [0, 1.27, .43], turn: [0, 0, 0], grips: {L: [-.24, -.053, -.02], R: [.24, -.073, -.02]}},
  bonnet: {at: [0, .97, .58], turn: [0, 0, 0], grips: {L: [-.3, -.01, -.37], R: [.3, -.01, -.37]}},
  // The town brand (src/world/brand-carried.js): the stick stands up from the group's origin; the hand closes on it.
  // It is held out from the hip: at .3 m the running knee rose into the stick's foot.
  // The dry pump's spare valve (src/world/valve-carried.js): .31 m across its ends, held against the belly by them like
  // a tray, the hands along its two ends.
  valve: {at: [0, 1.22, .5], turn: [0, 0, 0], grips: {L: [-.155, 0, 0], R: [.155, 0, 0]},
    palms: {L: [1, 0, 0], R: [-1, 0, 0]}, elbow: [.5, -1, -.2]},
  brand: {at: [.35, .86, .33], turn: [0, 0, 0], grips: {R: [0, .14, -.022]}},
  // Night 1's tools (src/first-person-night-1.js): each tool's origin is its grip. The tongs and the burning brand
  // point forward out of the fist; the pot hangs clear of the leg.
  'ember-tongs': {at: [.29, .98, .32], turn: [.9, 0, -.1], grips: {R: [0, 0, 0]}},
  'burning-brand': {at: [.29, .98, .32], turn: [.9, 0, -.1], grips: {R: [0, 0, 0]}},
  'ember-pot': {at: [.45, 1.0, .33], turn: [0, 0, 0], grips: {R: [0, 0, 0]}},
});

// Which hold Ratchet's carried load takes: the hands go on the lowest thing in the stack, as it is drawn.
export function loadHold(asks, cargo = []) {
  if (asks?.bonnet === 'carried') return 'bonnet';
  if (!cargo.length) return null;
  if (cargo[0] === 'whistler' || cargo[0] === 'panels') return cargo[0];
  return cargo.length > 1 ? 'crates' : 'crate';
}

let placed = null;

// Where the figure put the thing this frame, in the figure's frame, or null when no figure holds it.
export function heldPlacement(kind) {
  return placed && placed.kind === kind ? placed : null;
}

// Place `object` (whose parent sits at `parentAt`, unturned) from the figure that holds it. Returns false when no
// figure holds it, so the caller keeps its own place.
export function placeHeld(object, kind, feet, yaw, parentAt = {x: 0, y: 0, z: 0}) {
  const held = heldPlacement(kind);
  if (!held) return false;
  const turn = HELD_TURN.setFromAxisAngle(UP, yaw);
  object.position.copy(held.position).applyQuaternion(turn);
  object.position.x += feet.x - parentAt.x; object.position.y += feet.y - parentAt.y; object.position.z += feet.z - parentAt.z;
  object.quaternion.copy(turn).multiply(held.quaternion);
  return true;
}
const UP = new THREE.Vector3(0, 1, 0), HELD_TURN = new THREE.Quaternion();

// A figure set forgets what it wrote last frame before it poses again (owner is the figure set).
export function clearHeld(owner) { if (placed?.owner === owner) placed = null; }

// The arm bones and palms of one figure, measured once on its model at rest.
export function holdRig(model) {
  model.updateMatrixWorld(true);
  const bones = {};
  model.traverse(node => { if (node.isBone) bones[node.name.replace(/[._]/g, '')] = node; });
  const chest = bones.chest, thigh = bones.thighR ?? bones.thighL;
  if (!chest || !thigh) return null;
  const toModel = model.matrixWorld.clone().invert();
  const rig = {chest, chestRest: toModel.clone().multiply(chest.matrixWorld).invert(),
    scale: thigh.getWorldPosition(new THREE.Vector3()).applyMatrix4(toModel).y / .94, arms: {}};
  let mesh = null;
  model.traverse(node => { if (node.isSkinnedMesh && /(^|[-_ ])near($|[-_ ])/i.test(String(node.userData?.lod || node.name))) mesh = node; });
  model.traverse(node => { if (!mesh && node.isSkinnedMesh) mesh = node; });
  for (const side of ['L', 'R']) {
    const upper = bones['upperarm' + side], lower = bones['forearm' + side], hand = bones['hand' + side];
    if (!upper || !lower || !hand || !mesh) return null;
    // The palm: the middle of the points that follow the hand most (as tools/test-crew-motion.mjs finds it).
    const slot = mesh.skeleton.bones.indexOf(hand), sum = new THREE.Vector3(), point = new THREE.Vector3();
    const index = mesh.geometry.attributes.skinIndex, weight = mesh.geometry.attributes.skinWeight;
    // `wrist` is the skin round the hand and wrist, in the hand's frame at rest: every point the hand carries most
    // (over .3 of it) and every point the forearm carries most that the hand carries some of or that lies within
    // 12 cm of the wrist, cuffs included. With the wrist kept straight that skin keeps its rest shape exactly.
    const lowerSlot = mesh.skeleton.bones.indexOf(lower), wrist = [];
    let count = 0;
    for (let i = 0; i < index.count; i++) {
      let top = 0, owner = -1, share = 0;
      for (let k = 0; k < 4; k++) {
        const amount = weight.getComponent(i, k);
        if (index.getComponent(i, k) === slot) share += amount;
        if (amount > top) { top = amount; owner = index.getComponent(i, k); }
      }
      if (owner !== slot && owner !== lowerSlot) continue;
      const at = hand.worldToLocal(mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld));
      if (owner === slot ? share > .3 : share > 0 || at.length() < .12) wrist.push(at.clone());
      if (owner === slot && share > .6) { sum.add(at); count++; }
    }
    if (!count) return null;
    rig.arms[side] = {upper, lower, hand, palm: sum.divideScalar(count), rest: hand.quaternion.clone(), wrist};
  }
  return rig;
}

const v = Array.from({length: 8}, () => new THREE.Vector3());
const q = Array.from({length: 4}, () => new THREE.Quaternion());
const m = Array.from({length: 3}, () => new THREE.Matrix4());
const ORIGIN = new THREE.Vector3();

// Turn `bone` in the world so the direction `from` becomes `to`.
function turnBone(bone, from, to) {
  const swing = q[0].setFromUnitVectors(from.normalize(), to.normalize());
  const world = bone.getWorldQuaternion(q[1]);
  const parent = bone.parent.getWorldQuaternion(q[2]).invert();
  bone.quaternion.copy(parent.multiply(swing.multiply(world)));
  bone.updateMatrixWorld(true);
}

// Put one arm's palm on `target` (world), the elbow bent towards `pole` (a world direction). The palm is the arm's
// end: it keeps its place on the forearm while the arm turns, so the elbow-to-palm reach is fixed and one pass is exact.
function reach(arm, target, pole) {
  const {upper, lower, hand, palm} = arm;
  const shoulder = upper.getWorldPosition(v[0]), elbow = lower.getWorldPosition(v[1]);
  const first = elbow.distanceTo(shoulder), second = hand.localToWorld(v[2].copy(palm)).distanceTo(elbow);
  const line = v[5].copy(target).sub(shoulder);
  const distance = Math.max(Math.abs(first - second) + 1e-4, Math.min(line.length(), first + second - 1e-4));
  line.normalize();
  const side = v[6].copy(pole).addScaledVector(line, -pole.dot(line)).normalize();
  const along = (first * first - second * second + distance * distance) / (2 * distance);
  const bend = v[7].copy(shoulder).addScaledVector(line, along).addScaledVector(side, Math.sqrt(Math.max(0, first * first - along * along)));
  turnBone(upper, v[3].copy(elbow).sub(shoulder), v[4].copy(bend).sub(shoulder));
  const elbowNow = lower.getWorldPosition(v[1]), palmNow = hand.localToWorld(v[2].copy(palm));
  turnBone(lower, palmNow.sub(elbowNow), v[4].copy(shoulder).addScaledVector(line, distance).sub(elbowNow));
}

// The way to bend the elbow (for reach) that puts it as far off the surface as the wrist, the surface square to
// `inward`: as near the `prefer` way as that allows, or as near level as the arm's length allows.
function elbowLevel(arm, wrist, inward, prefer) {
  const shoulder = arm.upper.getWorldPosition(new THREE.Vector3());
  const first = arm.lower.getWorldPosition(new THREE.Vector3()).distanceTo(shoulder);
  const second = arm.hand.getWorldPosition(new THREE.Vector3()).distanceTo(arm.lower.getWorldPosition(new THREE.Vector3()));
  const line = wrist.clone().sub(shoulder);
  const distance = Math.max(Math.abs(first - second) + 1e-4, Math.min(line.length(), first + second - 1e-4));
  line.normalize();
  const along = (first * first - second * second + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, first * first - along * along));
  const across = inward.clone().addScaledVector(line, -inward.dot(line));
  const spread = across.length();
  const rest = prefer.clone().addScaledVector(line, -prefer.dot(line));
  if (height < 1e-4 || spread < 1e-4) return prefer.clone();
  across.divideScalar(spread);
  rest.addScaledVector(across, -rest.dot(across));
  if (rest.lengthSq() < 1e-8) return prefer.clone();
  rest.normalize();
  const level = THREE.MathUtils.clamp(-(shoulder.sub(wrist).dot(inward) + along * line.dot(inward)) / height / spread, -1, 1);
  return across.multiplyScalar(level).addScaledVector(rest, Math.sqrt(1 - level * level));
}

// After the movement is posed: hands on the thing's grips, and the thing's place written down. `root` is the figure's
// group at the feet; `model` the posed body inside it.
export function holdThing(rig, kind, root, model, owner) {
  const hold = HOLDS[kind];
  if (!rig || !hold) return;
  root.updateMatrixWorld(true);
  const toModel = m[0].copy(model.matrixWorld).invert();
  // The chest's move since rest, in the model's frame: the thing rides with it.
  const ride = m[1].copy(toModel).multiply(rig.chest.matrixWorld).multiply(rig.chestRest);
  const thing = m[2].compose(v[0].set(hold.at[0], hold.at[1] * rig.scale, hold.at[2] * rig.scale),
    q[3].setFromEuler(new THREE.Euler(...hold.turn)), v[1].set(1, 1, 1));
  thing.premultiply(ride).premultiply(model.matrixWorld);
  const thingTurn = new THREE.Quaternion().setFromRotationMatrix(thing);
  const base = new THREE.Vector3().setFromMatrixPosition(thing), up = new THREE.Vector3(0, 1, 0).applyQuaternion(thingTurn);
  const sides = Object.keys(hold.grips);
  const out = new THREE.Vector3(), down = new THREE.Vector3(), offsets = {};
  for (const side of sides) {
    const arm = rig.arms[side];
    const target = new THREE.Vector3(...hold.grips[side]).applyMatrix4(thing);
    const sign = side === 'R' ? 1 : -1, [x, y, z] = hold.elbow ?? ELBOW;
    const pole = out.set(sign * x, y, z).transformDirection(model.matrixWorld);
    offsets[side] = new THREE.Vector3(...hold.grips[side]).applyQuaternion(thingTurn);
    if (!hold.palms) { reach(arm, target, pole.clone()); continue; }
    // The hand laid along the thing's side: the wrist kept straight, so the skin round it keeps its rest shape, and
    // the elbow level with the wrist off the side, so the forearm runs along the thing. The wrist moves until the
    // hand's middle is over the grip and the nearest skin of hand, wrist or cuff rests on the side.
    const inward = new THREE.Vector3(...hold.palms[side]).applyQuaternion(thingTurn).normalize();
    const wrist = target.clone().addScaledVector(inward, -.06);
    for (let pass = 0; pass < 4; pass++) {
      reach({...arm, palm: ORIGIN}, wrist, elbowLevel(arm, wrist, inward, pole));
      arm.hand.quaternion.copy(arm.rest);
      arm.hand.updateMatrixWorld(true);
      if (pass === 3) break;
      let sink = -Infinity;
      for (const p of arm.wrist) {
        const at = v[0].copy(p).applyMatrix4(arm.hand.matrixWorld);
        // A side lower than the hand (band): only the skin level with it rests on it.
        if (hold.band) { const h = v[7].copy(at).sub(base).dot(up); if (h < hold.band[0] || h > hold.band[1]) continue; }
        sink = Math.max(sink, at.sub(target).dot(inward));
      }
      if (sink === -Infinity) sink = 0;
      const slide = v[1].copy(target).sub(arm.hand.localToWorld(v[2].copy(arm.palm)));
      slide.addScaledVector(inward, -slide.dot(inward));
      wrist.add(slide).addScaledVector(inward, -sink);
    }
    offsets[side] = arm.hand.localToWorld(new THREE.Vector3().copy(arm.palm)).sub(v[3].setFromMatrixPosition(thing));
  }
  // The thing goes where the hands now are.
  const position = new THREE.Vector3();
  for (const side of sides) {
    const palm = rig.arms[side].hand.localToWorld(down.copy(rig.arms[side].palm));
    position.add(palm.sub(offsets[side]));
  }
  position.divideScalar(sides.length);
  const rootInverse = root.matrixWorld.clone().invert();
  placed = {owner, kind, position: position.applyMatrix4(rootInverse),
    quaternion: root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(thingTurn)};
}
