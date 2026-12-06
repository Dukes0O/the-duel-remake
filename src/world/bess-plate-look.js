// Odessa's plate on Big Bess's tank (NIGHTS-THINGS; docs/story/five-cold-nights.md, Day 4: "I'll put steel plate on
// Bess's tank"). Claude's drawing, shaped in code: no model files.
//
// Three dark steel plates down each side of the tank, bent to its shape, each with a raised edge, a weld bead along its top
// and a double row of rivets, so that from the player's car the plated tank reads at a glance as darker, newer iron over the
// rust. A plate knocked off is simply gone.
//
// Everything is in Bess's rig metres (+z forward, +x her left, y up from the road). The tank of the carved model
// (big-bess.glb) runs from z -3.65 to 1.45 with the same section all the way; its half width was measured with rays in the game:
// TANK_SIDE is [height, half width] up her left side, over the band the plate covers (the tank's rusty crown shows above
// it). Her right side is 0.94 of that.
import * as THREE from 'three';
import {ironKit} from './furnace-open-look.js';
import {createScrapWear} from './scrap-look.js';

const TANK_SIDE = Object.freeze([[1.58, 1.278], [1.8, 1.298], [2.0, 1.31], [2.15, 1.29], [2.3, 1.25], [2.45, 1.185], [2.56, 1.12]]);
const RIGHT = .94;
export const BESS_PLATE = Object.freeze({
  // The plates along the tank, front to back, in metres of z; the same on both sides.
  bays: Object.freeze([[.02, 1.36], [-1.72, -.06], [-3.56, -1.8]]),
  stand: .03, thick: .022,
  // The order plates come off when they are knocked off: the rear ones first, then the middle, then the front.
  order: Object.freeze(['left-2', 'right-2', 'left-1', 'right-1', 'left-0', 'right-0']),
});

const PLATE = [0x8c8c84, 0x84867e, 0x929088, 0x878a83], EDGE = [0x6e6c64, 0x74706a], WELD = 0x7a5e44, RIVET = 0x9a948a;

// One plate on one side (`side` 1 her left, -1 her right) between two z, following the tank's side from the bottom row to the top.
function plateShape(kit, side, from, to, key) {
  const {stand, thick} = BESS_PLATE, scale = side > 0 ? 1 : RIGHT, length = to - from, mid = (from + to) / 2;
  const at = TANK_SIDE.map(([y, half]) => new THREE.Vector2(side * half * scale, y));
  const colour = PLATE[key % PLATE.length];
  for (let i = 0; i < at.length - 1; i++) {
    const a = at[i], b = at[i + 1], along = b.clone().sub(a), normal = new THREE.Vector2(along.y, -along.x).normalize().multiplyScalar(side);
    const centre = a.clone().add(b).multiplyScalar(.5).addScaledVector(normal, stand);
    const turn = Math.atan2(-along.x, along.y);
    const matrix = kit.at(centre.x, centre.y, mid, 0, 0, turn);
    kit.box(thick, along.length() + .012, length, colour, matrix, {bend: .006, seed: key * 13 + i});
    // The raised edge at each end of the plate, and the rivets down it.
    for (const end of [-1, 1]) {
      kit.box(thick + .012, along.length() + .012, .05, EDGE[(key + i) % EDGE.length], kit.at(centre.x + normal.x * .006, centre.y + normal.y * .006, mid + end * (length / 2 - .025), 0, 0, turn), {bend: .004});
      kit.rivet(rivetAt(kit, centre, normal, mid + end * (length / 2 - .025)), RIVET);
    }
  }
  // A rivet row along the bottom and the top, and a weld bead along the top edge where it was tacked to the tank.
  for (const [row, lift] of [[0, .06], [at.length - 1, -.06]]) {
    const base = at[row], next = at[row === 0 ? 1 : row - 1], toward = next.clone().sub(base).normalize();
    const normal = new THREE.Vector2(toward.y, -toward.x).normalize().multiplyScalar(side * (row === 0 ? 1 : -1));
    const point = base.clone().addScaledVector(toward, Math.abs(lift)).addScaledVector(normal, stand);
    for (let z = from + .09; z < to - .06; z += .16) kit.rivet(rivetAt(kit, point, normal, z), RIVET);
    if (row) kit.box(.03, .03, length - .04, WELD, kit.at(base.x + normal.x * (stand - .01), base.y + .01, mid, 0, 0, 0), {bend: .01, seed: key + 5});
  }
}
// A rivet's dome faces -z in its own metres: turn it to face out along `normal` (a direction in x and y).
function rivetAt(kit, point, normal, z) {
  const out = new THREE.Vector3(normal.x, normal.y, 0).normalize();
  const position = new THREE.Vector3(point.x + normal.x * (BESS_PLATE.thick / 2 + .004), point.y + normal.y * (BESS_PLATE.thick / 2 + .004), z);
  return new THREE.Matrix4().compose(position, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), out), new THREE.Vector3(1, 1, 1));
}

export function createBessPlate() {
  const group = new THREE.Group();
  group.name = "Odessa's plate on Bess's tank";
  group.visible = false;
  const wear = createScrapWear({paint: .7, dust: 0x6b5a44, dustTop: 1.9});
  const steel = wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8, metalness: .12}));
  const kit = ironKit();
  const plates = new Map();
  for (const side of [1, -1]) BESS_PLATE.bays.forEach(([from, to], bay) => {
    plateShape(kit, side, from, to, bay * 2 + (side > 0 ? 0 : 1));
    const plate = new THREE.Mesh(kit.build(), steel);
    const id = (side > 0 ? 'left-' : 'right-') + bay;
    plate.name = 'Plate on Bess, ' + id;
    plate.castShadow = plate.receiveShadow = true;
    group.add(plate);
    plates.set(id, plate);
  });
  const look = {
    group,
    // `plated` whether Odessa plated the tank; `lost` how many plates have been knocked off (they go in BESS_PLATE.order).
    update({plated = false, lost = 0} = {}) {
      group.visible = plated === true;
      const gone = new Set(BESS_PLATE.order.slice(0, Math.max(0, Math.min(BESS_PLATE.order.length, Math.floor(lost) || 0))));
      for (const [id, plate] of plates) plate.visible = !gone.has(id);
    },
    // Call after Bess moves, so the wear stays on the plate.
    follow(rig) { wear.follow(rig); },
    dispose() {
      for (const plate of plates.values()) plate.geometry.dispose();
      steel.dispose();
      group.removeFromParent();
    },
  };
  return look;
}
