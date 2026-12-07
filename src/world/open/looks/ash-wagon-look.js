// The ash wagon (OPEN-T-ROAD part 3) is put together from the land's handcart, jars and bundles until its own jar rack
// is drawn. It also draws the twin ruts out from the Walkers' camp while the storyline runs.
import * as THREE from 'three';
import {createHandcartView} from '../../handcart-view.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {escortPoint} from '../content/mission-kinds.js';
import {ASH_ID, ashWagonSpot} from '../content/ash-wagon-places.js';

// The wagon pulls away up its road slowly enough for a car to hang back behind it.
export const WAGON_METRES_PER_SECOND = 6;
const RUT_METRES = 150;

// Where the wagon is: waiting on its road with its escorts at dusk, or driving the jars back up to the Grey Camp while a
// car tails it. Elsewhere it is not on the land.
export function ashWagonPose(open) {
  const active = open?.parts.missions?.active;
  if (active?.thread !== ASH_ID) return null;
  if (active.mission.kind === 'rider-fight') return ashWagonSpot(open.world, 'wagon');
  if (active.mission.kind !== 'lookout') return null;
  const road = ashWagonSpot(open.world, 'road');
  return escortPoint(road, 40 + (active.state.elapsed ?? 0) * WAGON_METRES_PER_SECOND);
}

export function createAshWagonLook() {
  const root = new THREE.Group(), wagon = new THREE.Group(), ruts = new THREE.Group();
  root.name = 'The ash wagon';
  wagon.name = 'Clinker’s wagon';
  ruts.name = 'The ash wagon’s ruts';
  const clay = new THREE.MeshStandardMaterial({color: 0x8a6a4c, roughness: .95});
  const fat = new THREE.MeshStandardMaterial({color: 0xd8d0bd, roughness: .7});
  const wood = new THREE.MeshStandardMaterial({color: 0x5c4630, roughness: 1});
  const groove = new THREE.MeshStandardMaterial({color: 0x2c2722, roughness: 1});
  const cart = createHandcartView();
  cart.root.scale.set(3.2, 2.2, 3.2);
  wagon.add(cart.root);
  const jar = new THREE.CylinderGeometry(.22, .26, .55, 10), lid = new THREE.CylinderGeometry(.18, .18, .06, 10);
  const bundle = new THREE.CylinderGeometry(.24, .24, 1.6, 8);
  for (let i = 0; i < 8; i++) {
    const x = (i % 4 - 1.5) * .62, z = (Math.floor(i / 4) - .5) * .9;
    const body = new THREE.Mesh(jar, clay), top = new THREE.Mesh(lid, fat);
    body.position.set(x, 1.95, z); top.position.set(x, 2.25, z);
    body.castShadow = true;
    wagon.add(body, top);
  }
  for (const side of [-1, 1]) {
    const sticks = new THREE.Mesh(bundle, wood);
    sticks.rotation.x = Math.PI / 2; sticks.position.set(side * 1.15, 1.95, 0);
    wagon.add(sticks);
  }
  const rut = new THREE.BoxGeometry(.32, .03, 2);
  let rutKey = '';
  root.add(wagon, ruts);
  root.visible = false;
  return {root, parts: {wagon, ruts}, update(open, here, shift) {
    const record = open?.world.open.threads[ASH_ID];
    const playing = !!record && !record.end && open.parts.threads?.places?.checkpointsEnabled !== false;
    const pose = playing && ashWagonPose(open);
    wagon.visible = !!pose && Math.hypot(here.x - pose.x, here.z - pose.z) < 1400;
    if (wagon.visible) {
      wagon.position.set(pose.x, scablandsSurfaceHeightAt(pose.x, pose.z) + (shift?.(pose.x, pose.z) ?? 0), pose.z);
      wagon.rotation.y = pose.heading ?? 0;
    }
    const start = playing && ashWagonSpot(open.world, 'ruts');
    ruts.visible = !!start && Math.hypot(here.x - start.x, here.z - start.z) < 600;
    if (ruts.visible) {
      const key = start.x + '/' + start.z;
      if (key !== rutKey) {
        rutKey = key; ruts.clear();
        const dx = Math.sin(start.heading), dz = Math.cos(start.heading);
        for (let i = 0; i < RUT_METRES / 2; i++) for (const side of [-1, 1]) {
          const along = i * 2 - 8, x = start.x + dx * along + dz * side * .95, z = start.z + dz * along - dx * side * .95;
          const mesh = new THREE.Mesh(rut, groove);
          mesh.position.set(x, scablandsSurfaceHeightAt(x, z) + .02, z);
          mesh.rotation.y = start.heading;
          ruts.add(mesh);
        }
      }
    }
    root.visible = wagon.visible || ruts.visible;
  }, dispose() {
    cart.dispose();
    for (const item of [clay, fat, wood, groove, jar, lid, bundle, rut]) item.dispose();
    root.removeFromParent();
  }};
}
