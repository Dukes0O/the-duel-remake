import * as THREE from 'three';

// The plain pieces Day 4's queue is built from (src/world/day-4-look.js). The watchtower is drawn by src/world/watchtower-look.js.
export function day4ViewPieces() {
  const axis = new THREE.Vector3(0, 1, 0);
  const geometries = [], materials = new Map();
  const material = colour => {
    if (!materials.has(colour)) materials.set(colour, new THREE.MeshStandardMaterial({color: colour, roughness: .85}));
    return materials.get(colour);
  };
  const mesh = (group, geometry, col, x, y, z) => {
    const part = new THREE.Mesh(geometry, material(col));
    geometries.push(geometry);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  };
  const box = (group, colour, x, y, z, width, height, depth) =>
    mesh(group, new THREE.BoxGeometry(width, height, depth), colour, x, y, z);
  const brace = (group, colour, from, to, width) => {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const span = end.clone().sub(start), middle = start.clone().addScaledVector(span, .5);
    const part = box(group, colour, middle.x, middle.y, middle.z, width, span.length(), width);
    part.quaternion.setFromUnitVectors(axis, span.normalize());
  };
  return {mesh, box, brace, dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials.values()) material.dispose();
  }};
}
