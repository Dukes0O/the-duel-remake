import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {DAY_4_TOWER_PLACES} from './jobs/day-4-outing.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';

import {day4ViewPieces} from './day-4-tower-look.js';
import {createWatchtower} from './watchtower-look.js';

const steel = 0x555654, pale = 0xbaa381;

function makeVan(parts) {
  const van = new THREE.Group();
  van.name = "Dot's bakery van";
  parts.box(van, 0x575d54, 0, .69, 0, 1.95, .4, 4.5);
  parts.box(van, 0x9a795a, 0, 1.61, -.56, 1.98, 1.76, 3.42);
  parts.box(van, 0x907756, 0, 1.18, 1.59, 1.83, .78, 1.06);
  parts.box(van, 0x3f4b46, 0, 1.97, 1.157, 1.58, .52, .047);
  parts.box(van, 0x78614c, .92, 1.62, -.65, .17, 1.1, 2.1);
  parts.box(van, 0xc2a06c, 1.16, 1.28, -.66, .48, .083, 1.95);
  parts.box(van, steel, 0, .58, 2.13, 2, .2, .15);
  parts.box(van, steel, 0, 1.12, 2.14, .64, .29, .07);
  for (const x of [-.96, .96]) {
    parts.box(van, 0xc6bc8b, x * .78, 1.11, 2.16, .26, .2, .09);
    for (const z of [-1.38, 1.48]) {
      const wheel = new THREE.CylinderGeometry(.42, .42, .22, 18).rotateZ(Math.PI / 2);
      parts.mesh(van, wheel, 0x242625, x, .43, z);
      parts.mesh(van, new THREE.CylinderGeometry(.205, .205, .23, 18).rotateZ(Math.PI / 2), steel, x, .43, z);
    }
  }
  return van;
}

export function createDay4Look() {
  const group = new THREE.Group(), parts = day4ViewPieces(), van = makeVan(parts);
  group.name = 'Day 4 queue and towers';
  const gate = NIGHT_2_SITES.gateOutside.position;
  const ground = (object, x, z) => object.position.set(x, scablandsSurfaceHeightAt(x, z), z);
  ground(van, gate.x + 8, gate.z + 9);
  van.rotation.y = .42;
  group.add(van);
  const bedding = new THREE.Group();
  bedding.name = 'Bedding by the families';
  for (const [index, x, z] of [[0, .2, 10], [1, 3.3, 12], [2, .9, 15], [3, 4, 18]]) {
    const roll = new THREE.Group();
    parts.mesh(roll, new THREE.CylinderGeometry(.18, .18, .69, 14).rotateZ(Math.PI / 2),
      index % 2 ? pale : 0x7c6d53, 0, .19, 0);
    parts.box(roll, 0x474235, -.19, .27, 0, .043, .21, .35);
    parts.box(roll, 0x474235, .19, .27, 0, .043, .21, .35);
    ground(roll, gate.x + x, gate.z + z);
    roll.rotation.y = index * .34;
    bedding.add(roll);
  }
  group.add(bedding);
  const towers = Object.fromEntries(Object.entries(DAY_4_TOWER_PLACES).map(([id, place]) => {
    const tower = createWatchtower();
    tower.group.name = id;
    ground(tower.group, place.position.x, place.position.z);
    group.add(tower.group);
    return [id, tower];
  }));
  group.visible = false;
  // `seconds` is the scene's clock, for a tower's fire and smoke.
  return {group, update(job, enabled, seconds = 0) {
    group.visible = enabled;
    if (!enabled) return;
    const ledger = job?.chapter?.ledger ?? job?.open?.world?.ledger ?? job?.definition?.chapterWorld?.ledger;
    const step = job?.job?.steps?.[job.job.stepIndex];
    const queue = job?.chapter?.queue;
    const atGate = !!queue && ['gate', 'dot', 'dot-reply', 'school', 'school-refusal', 'odessa', 'woodpile',
      'ships-radio', 'outing', 'tower-site', 'tower-keeper', 'friend'].includes(step?.id);
    van.visible = atGate && queue.van;
    bedding.visible = atGate && queue.families;
    // NIGHTS-THINGS: a tower made stands at its place; it burns while the raid's result says the Ash Men burned it, and once
    // the ledger marks it burned it stands black (src/world/watchtower-look.js). A tower built again on its black girders
    // (`<id>/raised-again`, for the chapter that lets a burned tower be rebuilt) stands with new wood on sooted steel.
    const raid = job?.job?.stepState?.result;
    for (const [id, tower] of Object.entries(towers)) {
      const made = ledger?.made.includes(id) === true, burned = made && ledger.marks.includes(id + '/burned');
      const again = burned && ledger.marks.includes(id + '/raised-again');
      tower.group.visible = made;
      if (!made) continue;
      tower.update({fire: again ? 'none' : burned ? 'out' : raid?.towerBurned === id ? 'burning' : 'none', scorched: again});
      tower.follow();
      tower.animate(seconds);
    }
  }, dispose() {
    parts.dispose();
    for (const tower of Object.values(towers)) tower.dispose();
    group.removeFromParent();
  }};
}
