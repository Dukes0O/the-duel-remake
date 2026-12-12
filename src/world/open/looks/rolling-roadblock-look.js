// The rolling roadblock's gap (OPEN-T-ROAD-SECOND-DRIVE): the four wreck stacks across the East Road are drawn as wrecked
// cars, the Rats' Nest's stripped shells (wreckShellGeometry), not as the lookouts' scrap heaps squashed flat. Each stack is
// a car lying along the road with a second, crushed car dropped on top of it and turned a little, inside the stack's solid
// (3.7 m across, 6 m along the road, rolling-roadblock-places.js). The whole gap is three meshes: sheet metal, frames
// and rubber, each with its colours in its corners.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wreckShellGeometry} from './rats-nest-look.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

// Each stack's two cars: the style, how far across the road from the stack's middle (m), how far along it, the turn off
// the road's heading (radians), how high its sills sit (m) and its tip (pitch, roll). The upper car rests on the roof of
// the lower one (a sedan's or wagon's roof is about 1.4 m up).
export const GAP_STACKS = Object.freeze([
  Object.freeze([['sedan', -.15, .2, .05, 0, 0, 0], ['wagon', .2, -.3, -.22, 1.3, .04, -.08]]),
  Object.freeze([['pickup', .1, -.4, Math.PI - .04, 0, 0, 0], ['sedan', -.25, .1, .3, 1.38, -.05, .07]]),
  Object.freeze([['wagon', 0, .3, Math.PI + .06, 0, 0, 0], ['sedan', .2, -.2, Math.PI - .35, 1.35, .05, .06]]),
  Object.freeze([['sedan', .15, -.1, -.08, 0, 0, 0], ['pickup', -.1, .35, .18, 1.32, -.04, -.1]]),
]);

export function createGapWrecks(wrecks, drawnShift) {
  const root = new THREE.Group();
  root.name = 'The rolling roadblock gap wrecks';
  const parts = {sheet: [], frame: [], rubber: []};
  const place = new THREE.Matrix4(), turn = new THREE.Euler(), quaternion = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  for (const [index, wreck] of wrecks.entries()) {
    const across = {x: Math.cos(wreck.heading), z: -Math.sin(wreck.heading)};
    const along = {x: Math.sin(wreck.heading), z: Math.cos(wreck.heading)};
    const ground = scablandsSurfaceHeightAt(wreck.x, wreck.z) + (drawnShift?.(wreck.x, wreck.z) ?? 0);
    for (const [car, [style, side, ahead, heading, lift, pitch, roll]] of GAP_STACKS[index % GAP_STACKS.length].entries()) {
      const shell = wreckShellGeometry(style, 0x6a9 + index * 31 + car * 7);
      at.set(wreck.x + across.x * side + along.x * ahead, ground + lift, wreck.z + across.z * side + along.z * ahead);
      quaternion.setFromEuler(turn.set(pitch, wreck.heading + heading, roll, 'YXZ'));
      place.compose(at, quaternion, one);
      for (const [name, geometry] of Object.entries(shell)) {
        if (!geometry) continue;
        geometry.applyMatrix4(place);
        parts[name].push(geometry);
      }
    }
  }
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .92, metalness: .18, side: THREE.DoubleSide});
  for (const [name, list] of Object.entries(parts)) {
    if (!list.length) continue;
    const merged = mergeGeometries(list);
    for (const geometry of list) geometry.dispose();
    const mesh = new THREE.Mesh(merged, name === 'sheet' ? material : material.clone());
    mesh.name = 'Gap wrecks ' + name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
