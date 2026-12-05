import * as THREE from 'three';
import {createGroundView} from './ground-view.js';
import {mesaMouth} from './jobs/day-3-mesa-rule.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';

const MODEL = '/assets/models/wasteland/town/borer.glb';

const {x, z, heading} = mesaMouth, dx = Math.sin(heading), dz = Math.cos(heading);
const parked = {x: x - dx * 9 + dz * 10, z: z - dz * 9 - dx * 10, heading};
parked.y = scablandsSurfaceHeightAt(parked.x, parked.z) + .9;

// The trailer parks on the level ground beside the cut. The cutting view looks into the face.
export function mesaCamera(cutter, staged) {
  const at = staged ? parked : mesaMouth;
  const floor = staged ? parked.y : scablandsSurfaceHeightAt(x, z);
  const look = staged ? -6 : Math.min(cutter?.distanceM ?? 0, 12) - 4;
  const side = staged ? 20 : 18;
  const eyeX = at.x - dx * 24 + dz * side, eyeZ = at.z - dz * 24 - dx * side;
  return {position: {x: eyeX, y: Math.max(floor + (staged ? 8 : 12), scablandsSurfaceHeightAt(eyeX, eyeZ) + 2), z: eyeZ},
    target: {x: at.x + dx * look, y: floor + 2, z: at.z + dz * look}, fov: 48};
}

export function createMesaLook(parent, loadAsset, editedMaterial) {
  const root = new THREE.Group();
  root.name = 'Mabel at the mesa';
  parent.add(root);
  let disposed = false, body, head, clods, trailer, earth, edit, nextEarthUpdate = 0;
  const material = new THREE.MeshStandardMaterial({color: 0x4a4137, roughness: .86});
  const trailerMaterial = new THREE.MeshStandardMaterial({color: 0x575247, metalness: .42, roughness: .57});
  loadAsset(MODEL).then(asset => {
    if (disposed) return;
    const model = asset.scene.getObjectByName('borer');
    if (!model) throw new Error('Mabel’s model is missing its borer node.');
    body = new THREE.Group();
    model.scale.setScalar(.6);
    model.rotation.y = Math.PI;
    model.position.set(0, 0, -15.45 * .6);
    model.traverse(node => {if (node.isMesh) {node.castShadow = true; node.receiveShadow = true;}});
    body.add(model);
    root.add(body);
    head = model.getObjectByName('borerhead');
    const belt = model.getObjectByName('borerbelt');
    if (belt) {
      clods = new THREE.Group();
      clods.name = 'Muck on Mabel’s conveyor';
      const geometry = new THREE.IcosahedronGeometry(.37, 0);
      for (let i = 0; i < 10; i++) clods.add(new THREE.Mesh(geometry, material));
      belt.add(clods);
    }

    trailer = new THREE.Group();
    trailer.name = 'Mabel’s trailer';
    const bed = new THREE.Mesh(new THREE.BoxGeometry(5.5, .5, 13), trailerMaterial);
    bed.position.set(0, -.28, -8);
    trailer.add(bed);
    const tyre = new THREE.CylinderGeometry(.53, .53, .4, 12).rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) for (const axle of [-9.5, -11]) {
      const wheel = new THREE.Mesh(tyre, material);
      wheel.position.set(side * 2.5, -.55, axle);
      trailer.add(wheel);
    }
    trailer.position.set(parked.x, parked.y, parked.z);
    trailer.rotation.y = parked.heading;
    root.add(trailer);
  }).catch(error => {
    if (!disposed) root.userData.loadError = error.message;
  });

  return {
    update(worldJob, step, clock, dt) {
      root.visible = step?.showMesa === true;
      if (!root.visible) return;
      if (edit !== worldJob.mesaGround) {
        earth?.dispose();
        edit = worldJob.mesaGround;
        earth = edit && createGroundView({group: root, groundEdit: edit, material: editedMaterial});
        nextEarthUpdate = 0;
      }
      if (earth && clock >= nextEarthUpdate) {
        earth.update();
        nextEarthUpdate = clock + .3;
      }
      if (!body) return;
      const cutter = worldJob.job.stepState.borer ?? worldJob.mesaCutter;
      const at = step.id === 'mesa-arrive' ? parked : cutter ?? mesaMouth;
      body.position.set(at.x, at.y ?? scablandsSurfaceHeightAt(at.x, at.z), at.z);
      body.rotation.y = at.heading;
      trailer.visible = step.id === 'mesa-arrive';
      const turning = step.kind === 'mesa-bore' ? cutter?.headSpeed ?? 0 : 0;
      if (head) head.rotateZ(dt * turning * 2);
      root.userData.headSpeed = turning;
      root.userData.headAngle = head?.rotation.z ?? 0;
      root.userData.spoilChunks = earth?.chunkCount ?? 0;
      if (clods) {
        clods.visible = turning > 0 && cutter?.lever > 0;
        clods.children.forEach((clod, index) => {
          const share = (clock * .85 + index / clods.children.length) % 1;
          clod.position.set(Math.sin(index * 3.2) * .38, .25, -share * 5);
        });
      }
    },
    dispose() {
      disposed = true;
      earth?.dispose();
      const geometries = new Set(), materials = new Set([material, trailerMaterial]);
      root.traverse(node => {
        if (node.geometry) geometries.add(node.geometry);
        if (node.material) for (const mat of [].concat(node.material)) materials.add(mat);
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(mat => mat.dispose());
      root.removeFromParent();
    },
  };
}
