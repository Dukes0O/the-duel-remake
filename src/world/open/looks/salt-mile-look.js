// The Salt Mile's look (OPEN-T-SALT-MILE), built from pieces the game already has: Lug's board is two planks of the
// painted shed sign on a pair of posts, and the drums are the Rats' Nest oil drum, one instanced mesh for the mile.
// It draws while the storyline lasts, with story-choices on. The drums mark the strip; they are not solid.
import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {saltMileDrums, saltMilePlace} from '../content/salt-mile-places.js';

const ID = 'salt-mile';
// The Rats' Nest drum's outline, turned on a lathe: a body 0.87 m tall with two rolled ribs.
const DRUM = [[0, 0], [.28, 0], [.29, .03], [.29, .28], [.305, .3], [.29, .32], [.29, .57], [.305, .59], [.29, .61],
  [.29, .86], [.27, .88], [.2, .87], [0, .87]].map(([radius, height]) => new THREE.Vector2(radius, height));
const PAINT = [0x8b3a22, 0x2f4f6b, 0x8c7a2c];

export const saltMileLookActive = open => !!open?.parts?.threads?.places?.checkpointsEnabled &&
  !!open.world.open.threads[ID];

export function createSaltMileLook(paintedSign) {
  const group = new THREE.Group();
  group.name = 'The Salt Mile';
  const board = new THREE.Group();
  board.name = "Lug's board";
  const wood = new THREE.MeshStandardMaterial({color: 0x4d3a29, roughness: 1});
  for (const x of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 2.4, 6), wood);
    post.position.set(x, 1.2, -.06);
    board.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.35, 2.02, .05), wood);
  back.position.set(0, 1.45, -.04);
  board.add(back);
  ['SALT MILE AT DUSK.', 'BRING A CAR YOU CAN LOSE.'].forEach((label, row) => {
    const plank = paintedSign({label});
    plank.visible = true;
    plank.position.set(0, 1.92 - row * 1, 0);
    board.add(plank);
  });
  const placedBoard = saltMilePlace(['salt-course', 'board']);
  // The board faces along its heading, west to a car coming out from the ships.
  board.rotation.y = placedBoard.heading;
  group.add(board);

  const spots = saltMileDrums();
  const drums = new THREE.InstancedMesh(new THREE.LatheGeometry(DRUM, 9),
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .75, metalness: .3}), spots.length);
  drums.name = 'Salt Mile oil drums';
  drums.frustumCulled = false;
  const colour = new THREE.Color();
  spots.forEach((_, index) => drums.setColorAt(index, colour.setHex(PAINT[index % PAINT.length])));
  group.add(drums);
  const centre = saltMilePlace(['salt-course', 'drum-two']);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const scale = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  let placedShift = null;
  const ground = (x, z, shift) => scablandsSurfaceHeightAt(x, z) + (shift?.(x, z) ?? 0);
  return {
    group,
    update(open, viewer, shift) {
      const record = saltMileLookActive(open) && open.world.open.threads[ID];
      const live = !!record && !record.end;
      board.visible = live && distanceBetween(viewer, placedBoard) < 400;
      if (board.visible) board.position.set(placedBoard.x, ground(placedBoard.x, placedBoard.z, shift), placedBoard.z);
      drums.visible = live && distanceBetween(viewer, centre) < 2400;
      if (!drums.visible || placedShift === shift) return;
      placedShift = shift;
      spots.forEach((spot, index) => {
        turn.setFromAxisAngle(up, index * 1.7);
        at.set(spot.x, ground(spot.x, spot.z, shift), spot.z);
        drums.setMatrixAt(index, matrix.compose(at, turn, scale));
      });
      drums.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      const materials = new Set();
      group.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        materials.add(mesh.material);
      });
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      group.removeFromParent();
    },
  };
}
