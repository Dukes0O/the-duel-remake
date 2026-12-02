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

export function createDeckAshWarning(groundAt) {
  const geometry = new THREE.PlaneGeometry(2, 2, 4, 10);
  const material = new THREE.MeshBasicMaterial({color: 0xe9ad63, side: THREE.DoubleSide,
    transparent: true, opacity: .5, depthWrite: false});
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Night 1 ash warning on the deck';
  mesh.visible = false;
  const {position, uv} = geometry.attributes;
  let lastX, lastZ;
  return {mesh, dispose() {geometry.dispose(); material.dispose();}, update(ash) {
    mesh.visible = ash?.warning === true;
    if (!mesh.visible || ash.x === lastX && ash.z === lastZ) return;
    lastX = ash.x; lastZ = ash.z;
    for (let i = 0; i < position.count; i++) {
      const across = (uv.getX(i) * 2 - 1) * (ash.halfWidth - .3);
      const along = (uv.getY(i) * 2 - 1) * ash.halfLength;
      const x = ash.x + ash.tx * along + ash.tz * across;
      const z = ash.z + ash.tz * along - ash.tx * across;
      const centreX = ash.x + ash.tx * along, centreZ = ash.z + ash.tz * along;
      position.setXYZ(i, x, groundAt(centreX, centreZ) + .12, z);
    }
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
  }};
}
