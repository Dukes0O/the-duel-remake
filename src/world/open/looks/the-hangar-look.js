import * as THREE from 'three';
import {createTownLamp} from '../../town-lamp-look.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {HANGAR_ENGINES, HANGAR_ID, HANGAR_PLACES, hangarStands} from '../content/the-hangar-places.js';

// The ruin itself is Dace's lattice-ribbed hangar, drawn by `dace-goes-looking-look.js` while this storyline stands there.
// This look adds what the family brought into it: the beds in the east bay, the engines under their tarpaulins and the lamp.
export function createHangarLook(positionAt) {
  const group = new THREE.Group();
  group.name = 'The Hangar ruin';
  const bay = new THREE.Group(), engines = new THREE.Group(), spill = new THREE.Group(), load = new THREE.Group();
  bay.name = 'The Hangar east bay';
  const lamp = createTownLamp({seed: 42});
  lamp.group.name = 'The Hangar east bay lamp';
  lamp.group.scale.setScalar(.7);
  const frame = new THREE.MeshStandardMaterial({color: 0x4e423b, roughness: .88});
  const cloth = new THREE.MeshStandardMaterial({color: 0x6c7156, roughness: .96});
  const ember = new THREE.MeshBasicMaterial({color: 0xffa643, transparent: true, opacity: .72, depthWrite: false});
  const mesh = (parent, geometry, material, x, y, z) => {
    const shape = new THREE.Mesh(geometry, material);
    shape.position.set(x, y, z);
    parent.add(shape);
    return shape;
  };
  const box = (parent, material, width, height, length, x, y, z) =>
    mesh(parent, new THREE.BoxGeometry(width, height, length), material, x, y, z);
  // The family's two beds, either side of the ruin's standing drum.
  for (const x of [3.2, 6.6]) box(bay, cloth, 1.65, .32, 2.5, x, .16, -11);
  const covered = (parent, count) => {
    for (let i = 0; i < count; i++) {
      const x = (i % 3 - 1) * 2.25, z = Math.floor(i / 3) * 2.1;
      box(parent, frame, 2, .18, 1.6, x, .09, z);
      const cover = mesh(parent, new THREE.CylinderGeometry(.69, .97, 1.45, 4).rotateY(Math.PI / 4),
        cloth, x, .85, z);
      cover.scale.set(1.24, .88, 1);
    }
  };
  covered(engines, 9);
  covered(spill, 6);
  covered(load, 2);
  load.scale.setScalar(.44);
  const glow = mesh(lamp.group, new THREE.SphereGeometry(.15, 10, 8), ember,
    lamp.lantern.x, lamp.lantern.y, lamp.lantern.z);
  group.add(bay, engines, spill, load, lamp.group);
  return {
    group,
    update(open, sign, here, seconds, shift) {
      const record = open?.world.open.threads[HANGAR_ID];
      const stand = hangarStands(open?.world, here);
      group.visible = !!(stand || record && !record.end);
      bay.visible = !!stand;
      const marks = open?.world.ledger.marks ?? [];
      const marked = id => marks.includes(HANGAR_ID + '/' + id);
      engines.visible = !!stand && !marked('bought-them-out');
      spill.visible = !!record && !record.end && ['spill-at-the-yard', 'spill-pickup'].includes(record.beat) &&
        distanceBetween(here, HANGAR_PLACES['spill-culvert']) < 200;
      lamp.group.visible = !!stand;
      const lit = !!sign || !!stand && open.parts.threads?.places?.partOfDay === 'dark';
      lamp.setLit(lit, seconds);
      glow.visible = lit;
      glow.scale.setScalar(1 + Math.min(8, distanceBetween(here, HANGAR_PLACES['east-lamp']) / 180));
      if (stand) {
        positionAt(bay, HANGAR_PLACES.roof, shift);
        positionAt(engines, {x: HANGAR_PLACES.roof.x + HANGAR_ENGINES.x, z: HANGAR_PLACES.roof.z + HANGAR_ENGINES.z}, shift);
        positionAt(lamp.group, HANGAR_PLACES['east-lamp'], shift);
      }
      if (spill.visible) positionAt(spill, HANGAR_PLACES['spill-culvert'], shift);
      const cargo = open?.parts.threads?.finds?.[HANGAR_ID]?.cargo;
      load.visible = !!cargo && distanceBetween(here, cargo) < 200;
      if (load.visible) {
        positionAt(load, cargo, shift);
        load.position.y += .95;
        load.rotation.y = cargo.heading ?? 0;
      }
    },
    dispose() {
      lamp.dispose();
      group.remove(lamp.group);
      group.traverse(node => node.geometry?.dispose());
      glow.geometry.dispose();
      [frame, cloth, ember].forEach(material => material.dispose());
    },
  };
}
