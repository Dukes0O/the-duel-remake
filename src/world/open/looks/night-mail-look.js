import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {nightMailPlace} from '../content/night-mail-places.js';

export const mailLookActive = open => open?.parts?.threads?.places?.checkpointsEnabled &&
  !!open.world.open.threads['night-mail'];

export function createMailLook(makeStall) {
  const group = new THREE.Group();
  const shelter = makeStall('shelter', 1, false);
  shelter.name = "Rell's salt shelter";
  shelter.scale.set(1.5, .85, 1.65);
  const valve = new THREE.Group();
  valve.name = 'Spare valve in a sock';
  const wool = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .16, 4, 8),
    new THREE.MeshStandardMaterial({color:0x514647,roughness:1}));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.041,.038,.12,8),
    new THREE.MeshStandardMaterial({color:0x87a794,roughness:.26,transparent:true,opacity:.67}));
  glass.position.y = .075;
  valve.add(wool, glass);
  valve.rotation.z = Math.PI / 2;
  group.add(valve, shelter);
  const setAt = (mesh, at, shift, height = 0) => mesh.position.set(at.x,
    (at.y ?? scablandsSurfaceHeightAt(at.x, at.z)) + (shift?.(at.x, at.z) ?? 0) + height, at.z);
  return {
    group,
    update(open, viewer, shift) {
      const world = mailLookActive(open) && open.world;
      const mail = world && world.open.threads['night-mail'];
      const beat = mail && !mail.end && mail.beat;
      const at = key => nightMailPlace(['night-mail',key],world);
      const camp = beat === 'walkers' && at('shelter');
      shelter.visible = !!camp && distanceBetween(viewer, camp) < 200;
      if (shelter.visible) setAt(shelter, camp, shift);
      const rell = open?.parts.people?.cast?.find(person => person.id === 'rell')?.position;
      let parcel = null;
      if (beat === 'the-spare') parcel = at('hut');
      if (beat === 'walkers' || beat === 'walk-in-at-dawn') parcel = rell ?? (camp || at('ladder'));
      if (['before-dawn','late-with-valve','broken-valve'].includes(beat)) parcel = at('ladder');
      valve.visible = !!parcel && distanceBetween(viewer, parcel) < 45;
      if (valve.visible) setAt(valve, {...parcel,x:parcel.x + .25}, shift, .82);
    },
    dispose() {
      const materials = new Set();
      group.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        materials.add(mesh.material);
      });
      for (const material of materials) material.dispose();
      group.removeFromParent();
    },
  };
}
