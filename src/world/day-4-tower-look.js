import * as THREE from 'three';

const steel = 0x555654, timber = 0x544431;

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

export function createDay4TowerFrame() {
  const parts = day4ViewPieces(), group = new THREE.Group();
  group.name = 'Day 4 watchtower frame';
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    parts.brace(group, steel, [x * 1.5, .12, z * 1.5], [x, 6.2, z], .22);
    parts.box(group, 0x747268, x * 1.5, .12, z * 1.5, .55, .24, .55);
  }
  for (const side of [-1, 1]) {
    parts.brace(group, steel, [side * 1.4, .8, -1.4], [side, 5.8, 1], .12);
    parts.brace(group, steel, [side * 1.4, .8, 1.4], [side, 5.8, -1], .12);
    parts.brace(group, steel, [-1.4, .8, side * 1.4], [1, 5.8, side], .12);
  }
  parts.box(group, timber, 0, 6.04, 0, 2.7, .24, 2.7);
  parts.box(group, 0x68655b, 0, 7.35, .08, 3, .14, 2.7);
  for (const x of [-1.22, 1.22]) {
    parts.brace(group, timber, [x, 6.12, -1.12], [x, 7.33, -1.12], .11);
    parts.brace(group, timber, [x, 6.12, 1.12], [x, 7.33, 1.12], .11);
    parts.box(group, timber, x, 6.56, 0, .10, .61, 2.5);
  }
  parts.box(group, timber, 0, 6.56, -1.2, 2.5, .61, .1);
  for (const x of [-.38, .38]) parts.brace(group, steel, [x, .18, 1.71], [x, 6.1, 1.23], .09);
  for (let y = .52; y < 6.1; y += .34) parts.box(group, steel, 0, y, 1.71 - y * .08, .78, .07, .09);
  return {group, dispose: parts.dispose};
}
