// PEOPLE-MOTION-HOME-SHEET. What Home Ground's two builders hold: Rook's stack of tin sheets in both hands and Wren's hammer
// in her right. They are placed from the builders' palms (the middle of each drawn hand), as every other carried thing in
// the story view is, and not from the wrist bones. docs/ART_LINE.md: "the thing is placed from the hands".
import * as THREE from 'three';

// The prop for one builder. `keep` registers each geometry for disposal; `materials` carries `tin` and `post`, and
// `buildingTin(width, height, options)` is the look's corrugated sheet (only the ground look may import the hens' file).
export function createHomeCrewProp(id, materials, keep = geometry => geometry) {
  const {buildingTin} = materials;
  const prop = new THREE.Group(); prop.name = 'home-tool-' + id;
  if (id === 'rook') {
    for (let n = 0; n < 3; n++) {
      const sheet = new THREE.Mesh(keep(buildingTin(.8, 1.2, {seed: n + 90})), materials.tin);
      sheet.position.set(0, -.6, n * .03); prop.add(sheet);
    }
  } else {
    const handle = new THREE.Mesh(keep(new THREE.BoxGeometry(.035, .32, .035)), materials.post);
    handle.position.y = .13; prop.add(handle);
    const head = new THREE.Mesh(keep(new THREE.BoxGeometry(.18, .075, .075)), materials.tin);
    head.position.y = .3; prop.add(head);
  }
  return prop;
}

const left = new THREE.Vector3(), right = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(),
  parent = new THREE.Quaternion(), place = new THREE.Vector3();

// Place the prop for builder `index` (0 carries the sheets in both palms, 1 swings the hammer in the right). `palmOf(side,
// out)` gives a palm's world position, or null while the builder is not drawn. The prop may hang under any parent.
export function placeCrewProp(prop, index, person, palmOf) {
  if (!palmOf('R', right)) return false;
  if (!index && palmOf('L', left)) place.copy(right).add(left).multiplyScalar(.5); else place.copy(right);
  const lift = Math.sin((person.workPhase ?? 0) * Math.PI);
  turn.setFromEuler(euler.set(index ? .5 - lift * 1.8 : 0, person.yaw, 0));
  prop.parent.updateWorldMatrix(true, false);
  prop.position.copy(prop.parent.worldToLocal(place));
  prop.parent.getWorldQuaternion(parent);
  prop.quaternion.copy(parent.invert().multiply(turn));
  return true;
}
