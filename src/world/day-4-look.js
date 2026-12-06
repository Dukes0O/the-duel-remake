import * as THREE from 'three';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {DAY_4_TOWER_PLACES} from './jobs/day-4-outing.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';

import {day4ViewPieces} from './day-4-tower-look.js';
import {createWatchtower} from './watchtower-look.js';

const pale = 0xbaa381;

export function createDay4Look(loadAsset) {
  const group = new THREE.Group(), parts = day4ViewPieces(), van = new THREE.Group();
  van.name = "Dot's bakery van";
  let disposed = false, vanAsset = null;
  group.name = 'Day 4 queue and towers';
  const gate = NIGHT_2_SITES.gateOutside.position;
  const ground = (object, x, z) => object.position.set(x, scablandsSurfaceHeightAt(x, z), z);
  ground(van, gate.x + 4.15, gate.z + 3.55);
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
    if (van.visible && !van.userData.ready) {
      van.userData.ready = Promise.resolve().then(() => loadAsset('/assets/models/wasteland/day-4/bakery-van.glb'))
        .then(asset => {
          if (disposed) { disposeFigureAsset(asset); return; }
          vanAsset = asset;
          asset.scene.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
          van.add(asset.scene);
        }).catch(error => { van.userData.loadError = String(error.message || error); });
    }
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
    disposed = true;
    if (vanAsset) disposeFigureAsset(vanAsset);
    parts.dispose();
    for (const tower of Object.values(towers)) tower.dispose();
    group.removeFromParent();
  }};
}
