// The kerbs use the same boxes as Night 1's collision rules. Drawing never changes the job.
import * as THREE from 'three';
export function createNight1Bridge(rails) {
  const group = new THREE.Group();
  group.name = 'Night 1 bridge kerbs';
  const material = new THREE.MeshStandardMaterial({color: 0x766b50, roughness: .9, metalness: .25});
  const geometries = [];
  for (const rail of rails) {
    const geometry = new THREE.BoxGeometry(rail.halfWidth * 2, rail.height, rail.halfDepth * 2);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(rail.position.x, rail.position.y + rail.height / 2, rail.position.z);
    mesh.rotation.y = rail.heading;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return {group, dispose() {geometries.forEach(geometry => geometry.dispose()); material.dispose();}};
}
