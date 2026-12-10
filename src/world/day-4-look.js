import * as THREE from 'three';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {DAY_4_TOWER_PLACES} from './jobs/day-4-outing.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';

import {day4ViewPieces} from './day-4-tower-look.js';
import {createWatchtower} from './watchtower-look.js';

export function createDay4Look(loadAsset) {
  const group = new THREE.Group(), parts = day4ViewPieces(), van = new THREE.Group();
  van.name = "Dot's bakery van";
  let disposed = false, vanAsset = null;
  group.name = 'Day 4 queue and towers';
  const gate = NIGHT_2_SITES.gateOutside.position;
  const ground = (object, x, z) => object.position.set(x, scablandsSurfaceHeightAt(x, z), z);
  ground(van, gate.x + 3.45, gate.z + 2.9);
  van.rotation.y = .42;
  group.add(van);
  const bedding = new THREE.Group();
  bedding.name = 'Bedding by the families';
  // Bedrolls as the families carry them: a blanket rolled up and tied at two places with leather, fatter between the ties than
  // under them, in dusty cloth colours (none of them pale: the cream rolls read as cream blocks in the lamp light). Each end
  // shows the cloth's spiral, and the blanket's outer edge lies loose along the top. All matte: nothing here shines.
  const cloth = [[0x66573f, 0x4f4331], [0x535840, 0x40432f], [0x7a5d46, 0x5f4636], [0x66584a, 0x4f443a]];
  const grain = value => { const n = Math.sin(value * 12.9898) * 43758.5453; return n - Math.floor(n); };
  const matte = new Map(), own = [];
  const flat = colour => {
    if (!matte.has(colour)) matte.set(colour, new THREE.MeshStandardMaterial({color: colour, roughness: 1, metalness: 0, side: THREE.DoubleSide}));
    return matte.get(colour);
  };
  const add = (roll, geometry, colour, x = 0, y = .19, z = 0) => {
    const mesh = new THREE.Mesh(geometry, flat(colour));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    own.push(geometry);
    roll.add(mesh);
    return mesh;
  };
  const HALF = .34, TIE = .14;
  const radiusAt = x => {
    const along = Math.abs(x);
    return along < TIE ? .19 - .04 * (along / TIE) ** 2 : .15 + .02 * Math.sin(Math.PI * (along - TIE) / (HALF - TIE));
  };
  const body = index => {
    const profile = [new THREE.Vector2(0, -HALF)];
    for (let i = 0; i <= 24; i++) { const x = -HALF + 2 * HALF * i / 24; profile.push(new THREE.Vector2(radiusAt(x), x)); }
    profile.push(new THREE.Vector2(0, HALF));
    const geometry = new THREE.LatheGeometry(profile, 18), position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const lump = 1 + (grain(Math.round(x * 300) * 7.3 + Math.round(y * 300) * 3.1 + Math.round(z * 300) * 5.7 + index * 11) - .5) * .09;
      position.setXYZ(i, x * lump, y, z * lump * .94);
    }
    geometry.computeVertexNormals();
    return geometry.rotateZ(Math.PI / 2);
  };
  // The cloth's spiral on an end face: a flat ribbon wound out from the middle, two and a half turns.
  const spiral = side => {
    const steps = 60, turns = 2.5, width = .02, vertices = [], indices = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, angle = turns * 2 * Math.PI * t, radius = .025 + .12 * t;
      for (const edge of [-1, 1]) {
        const r = radius + edge * width / 2;
        vertices.push(side * (HALF + .004), Math.sin(angle) * r, Math.cos(angle) * r);
      }
      if (i) { const k = i * 2; indices.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };
  for (const [index, x, z] of [[0, .2, 10], [1, 3.3, 12], [2, .9, 15], [3, 4, 18]]) {
    const roll = new THREE.Group(), [light, dark] = cloth[index];
    add(roll, body(index), light);
    for (const side of [-1, 1]) {
      add(roll, spiral(side), dark);
      add(roll, new THREE.TorusGeometry(radiusAt(side * TIE) + .004, .013, 6, 18).rotateY(Math.PI / 2), 0x372e25, side * TIE);
    }
    // The blanket's outer edge, lying loose along the top and a little proud of the roll.
    add(roll, new THREE.CylinderGeometry(.196, .196, .2, 12, 1, true, -.5, 1.1).rotateZ(Math.PI / 2), dark, .02, .19, 0).rotation.x = -.35;
    add(roll, new THREE.BoxGeometry(.95, .02, .62), 0x4b4235, 0, .01, .02);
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
    for (const geometry of own) geometry.dispose();
    for (const material of matte.values()) material.dispose();
    for (const tower of Object.values(towers)) tower.dispose();
    group.removeFromParent();
  }};
}
