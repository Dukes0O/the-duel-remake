// DAY-3-LOOKS: the tow at dawn (docs/board/cards/DAY-3-LOOKS.md, settled 9 December 2026). When Bess runs dry on Day 3
// she is towed in at dawn, and what tows her is seen: the town's tow rig (the work vehicle of
// src/town/content/work-vehicles.js, drawn from trucks-1.glb as the town's work vehicles are) drives ahead of her on her
// road, facing the way she goes, with a tow bar from its hook to her front. The step moves Bess (`towRig` on the step marks
// the tow); the rig and the bar are placed from her drawn rig each frame. Drawing only: nothing here changes the job.
import * as THREE from 'three';

export const TOW_RIG_ASSET = '/assets/models/wasteland/town/trucks-1.glb';
export const DAY_3_TOW = Object.freeze({
  // The gap between Bess's front and the rig's tail, the bar's thickness and its height above the road at both ends.
  gap: 2.2, barRadius: .07, barHeight: .85,
});

// Whether the tow is drawn this frame: on a step marked `towRig` while Bess's rig is drawn.
export function day3TowFrame(worldJob, bess) {
  const job = worldJob?.job, step = job?.steps?.[job.stepIndex];
  return step?.towRig && !job.done && bess?.visible ? {bess} : null;
}

const modelName = node => node.userData?.name ?? node.name.replaceAll('_', ':');
// A model's reach along its own z (its front and its back) from its meshes, in the frame of `root`.
function reachAlong(root, model) {
  const box = new THREE.Box3(), part = new THREE.Box3(), back = new THREE.Matrix4();
  root.updateWorldMatrix(true, true);
  back.copy(root.matrixWorld).invert();
  model.traverse(node => {
    if (!node.isMesh || !node.visible) return;
    node.geometry.computeBoundingBox();
    part.copy(node.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, node.matrixWorld));
    box.union(part);
  });
  return box.isEmpty() ? null : {front: box.max.z, back: box.min.z};
}

export function createDay3Tow(loadAsset) {
  const group = new THREE.Group();
  group.name = 'Day 3 tow at dawn'; group.visible = false;
  // The rig faces +z, as the game's cars do (the work vehicles' models face -z and are turned, src/town/view/work-vehicle-view.js).
  const rig = new THREE.Group(); rig.name = 'Day 3 tow rig'; group.add(rig);
  const steel = new THREE.MeshStandardMaterial({color: 0x3e3a34, roughness: .8, metalness: .45});
  const barShape = new THREE.CylinderGeometry(DAY_3_TOW.barRadius, DAY_3_TOW.barRadius, 1, 8);
  const bar = new THREE.Mesh(barShape, steel); bar.name = 'Day 3 tow bar'; bar.castShadow = true; group.add(bar);
  let retired = false, rigReach = null, bessReach = null, bessSeen = null;
  const ready = Promise.resolve(typeof loadAsset === 'function' ? loadAsset(TOW_RIG_ASSET) : null).then(asset => {
    if (retired || !asset) return false;
    let node = null;
    (asset.scene ?? asset).traverse(item => { if (!node && modelName(item) === 'tow-rig') node = item; });
    if (!node) return false;
    const body = node.clone(true); body.position.set(0, 0, 0);
    body.traverse(item => { if (item.isMesh) { item.castShadow = true; item.receiveShadow = true; } });
    const turned = new THREE.Group(); turned.rotation.y = Math.PI; turned.add(body); rig.add(turned);
    rigReach = reachAlong(rig, turned);
    return true;
  }).catch(() => false);
  const ahead = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {group, rig, bar, ready,
    update(frame) {
      group.visible = !!frame && !!rigReach;
      if (!group.visible) return;
      const bess = frame.bess;
      if (bessSeen !== bess) { bessSeen = bess; bessReach = reachAlong(bess, bess); }
      bess.updateWorldMatrix(true, false);
      // The rig stands on her line ahead of her: its tail `gap` metres beyond her front, turned as she is.
      const front = bessReach?.front ?? 4.5, tail = front + DAY_3_TOW.gap, middle = tail - rigReach.back;
      ahead.set(0, 0, middle).applyMatrix4(bess.matrixWorld);
      group.parent?.worldToLocal(ahead);
      rig.position.copy(ahead);
      rig.quaternion.copy(bess.quaternion);
      // The bar runs from her front to the rig's tail at the hitch's height.
      from.set(0, DAY_3_TOW.barHeight, front).applyMatrix4(bess.matrixWorld);
      to.set(0, DAY_3_TOW.barHeight, tail).applyMatrix4(bess.matrixWorld);
      group.parent?.worldToLocal(from); group.parent?.worldToLocal(to);
      bar.position.copy(from).lerp(to, .5);
      bar.scale.set(1, Math.max(.01, from.distanceTo(to)), 1);
      bar.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
    },
    dispose() {
      // The rig's meshes are a clone sharing the loaded model's geometry and materials, which stay with the asset.
      retired = true;
      barShape.dispose(); steel.dispose();
      group.clear(); group.visible = false;
    }};
}
