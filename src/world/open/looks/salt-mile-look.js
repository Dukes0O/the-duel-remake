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
// RAID-AND-RACE-SIGNALS: the finish gate stands over the line, its posts outside the last pair of drums (7 m either side
// of the strip's middle), its banner's middle 10 m up, so a driver sees it coming from the bend 800 m off. The banner's
// foot is 8.6 m up, above every driving camera (render3d.js: the chase camera stands 3.65 m above the car's feet, the
// wide one 5.6 m, and 5.8 m and 7.5 m behind a tall truck), so no camera passes through it at the line. A chequered
// band of 0.6 m squares lies across the salt between the drums.
export const FINISH_GATE = Object.freeze({postSide: 9.5, postHeight: 11.6, bannerHeight: 10, bannerScale: 2.6,
  band: Object.freeze({half: 7.5, depth: 1.2, square: .6})});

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

  group.add(finishGate(paintedSign));
  const gate = group.getObjectByName('Salt Mile finish gate');
  const finish = saltMilePlace(['salt-course', 'finish']);
  gate.rotation.y = finish.heading;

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
      gate.visible = drums.visible;
      if (!drums.visible || placedShift === shift) return;
      placedShift = shift;
      gate.position.set(finish.x, ground(finish.x, finish.z, shift), finish.z);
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

// The gate in its own frame: +z is the way the race runs, so the car comes at it from -z. The banner reads FINISH on
// both faces, one for the driver coming in and one for a look back from where Lug pulls up.
function finishGate(paintedSign) {
  const {postSide, postHeight, bannerHeight, bannerScale, band} = FINISH_GATE;
  const gate = new THREE.Group();
  gate.name = 'Salt Mile finish gate';
  const rust = new THREE.MeshStandardMaterial({color: 0x7a2a1a, roughness: .85, metalness: .25});
  const wood = new THREE.MeshStandardMaterial({color: 0x4d3a29, roughness: 1});
  for (const x of [-postSide, postSide]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.14, .17, postHeight, 8), rust);
    post.position.set(x, postHeight / 2, 0);
    gate.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(postSide * 2 + .4, .3, .3), rust);
  beam.position.set(0, postHeight - .25, 0);
  gate.add(beam);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.4 * bannerScale, 1.05 * bannerScale, .08), wood);
  back.position.set(0, bannerHeight, 0);
  gate.add(back);
  for (const [z, turn] of [[-.05, Math.PI], [.05, 0]]) {
    const plank = paintedSign({label: 'FINISH'});
    plank.visible = true;
    plank.scale.setScalar(bannerScale);
    plank.position.set(0, bannerHeight, z);
    plank.rotation.y = turn;
    gate.add(plank);
  }
  for (const x of [-4, 4]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, postHeight - .25 - bannerHeight - .5 * bannerScale + .1, 4), wood);
    rope.position.set(x, (postHeight - .25 + bannerHeight + .5 * bannerScale) / 2, 0);
    gate.add(rope);
  }
  const lay = mesh => { mesh.rotation.x = -Math.PI / 2; return mesh; };
  const light = lay(new THREE.Mesh(new THREE.PlaneGeometry(band.half * 2, band.depth),
    new THREE.MeshStandardMaterial({color: 0xe8e2d4, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1})));
  light.name = 'Salt Mile finish band';
  light.position.y = .03;
  gate.add(light);
  const across = Math.round(band.half * 2 / band.square), down = Math.round(band.depth / band.square);
  const squares = new THREE.InstancedMesh(new THREE.PlaneGeometry(band.square, band.square),
    new THREE.MeshStandardMaterial({color: 0x161514, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2}),
    Math.ceil(across * down / 2));
  squares.name = 'Salt Mile finish squares';
  squares.frustumCulled = false;
  const matrix = new THREE.Matrix4(), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  let index = 0;
  for (let row = 0; row < down; row++) for (let column = row % 2; column < across; column += 2) {
    at.set(-band.half + (column + .5) * band.square, .035, -band.depth / 2 + (row + .5) * band.square);
    squares.setMatrixAt(index++, matrix.compose(at, flat, one));
  }
  squares.count = index;
  gate.add(squares);
  return gate;
}
