import * as THREE from 'three';
import {createTownLamp} from '../../town-lamp-look.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {HANGAR_ID, HANGAR_PLACES} from '../content/the-hangar-places.js';

export function createHangarLook(positionAt) {
  const group = new THREE.Group();
  group.name = 'The Hangar ruin';
  const roof = new THREE.Group(), engines = new THREE.Group(), spill = new THREE.Group(), load = new THREE.Group();
  const lamp = createTownLamp({seed: 42});
  lamp.group.name = 'The Hangar east bay lamp';
  lamp.group.scale.setScalar(.7);
  const steel = new THREE.MeshStandardMaterial({color: 0x726761, roughness: .88, side: THREE.DoubleSide});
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
  const arch = (parent, material, length, z) => mesh(parent,
    new THREE.CylinderGeometry(15, 15, length, 26, 1, true, Math.PI / 2, Math.PI)
      .rotateX(Math.PI / 2).scale(1, .36, 1), material, 0, 3.65, z);
  arch(roof, steel, 22, 0);
  for (const z of [-10.9, -5, 0, 5, 10.9]) arch(roof, frame, .12, z);
  for (const x of [-15, 15]) box(roof, steel, .65, 3.7, 22, x, 1.85, 0);
  box(roof, steel, 30, 4.2, .65, 0, 2.1, 11);
  for (const x of [7, 11]) box(roof, cloth, 1.65, .32, 2.5, x, .16, 3);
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
  group.add(roof, engines, spill, load, lamp.group);
  return {
    group,
    update(open, sign, here, seconds, shift) {
      const record = open?.world.open.threads[HANGAR_ID];
      const stand = record && record.end !== 'missed' && distanceBetween(here, HANGAR_PLACES.roof) <= 1800;
      group.visible = !!(stand || record && !record.end);
      roof.visible = !!stand;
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
        positionAt(roof, HANGAR_PLACES.roof, shift);
        positionAt(engines, {x: HANGAR_PLACES.roof.x, z: HANGAR_PLACES.roof.z + 5}, shift);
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
      [steel, frame, cloth, ember].forEach(material => material.dispose());
    },
  };
}
