import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {createStoryPeople} from '../../jobs/story-people.js';
import {createStoryPeopleView} from '../../story-people-view.js';
import {HOME_SNEAK} from '../content/home-ground.js';
import {lampInLand} from '../home-rule.js';

export function createHomeSneaksLook(loadAsset) {
  const group = new THREE.Group(); group.name = 'home-sneaks';
  const people = createStoryPeopleView(loadAsset); group.add(people.group);
  const steel = new THREE.MeshStandardMaterial({color: 0x463d31, roughness: .85, metalness: .28});
  const burlap = new THREE.MeshStandardMaterial({color: 0x95825b, roughness: 1});
  const glass = new THREE.MeshStandardMaterial({color: 0xe0a652, emissive: 0xff9b3b, roughness: .4});
  const box = new THREE.BoxGeometry(1, 1, 1), sackMesh = new THREE.IcosahedronGeometry(1, 2);
  const floor = (x, z, shift) => scablandsSurfaceHeightAt(x, z) + (shift?.(x, z) ?? 0);
  const lamps = new Map(), sacks = new Map();
  // Only the four nearest lanterns contribute direct light to the view.
  const lights = Array.from({length: 4}, () => new THREE.PointLight(0xffb464, 0, HOME_SNEAK.lampReach, 2));
  let cast = [], castKey = '';
  function block(parent, material, x, y, z, width, height, depth, geometry = box) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z); part.scale.set(width, height, depth);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  }
  function lamp(id) {
    if (lamps.has(id)) return lamps.get(id);
    const post = new THREE.Group(); post.name = 'home-lamp/' + id; group.add(post);
    block(post, steel, 0, 1.24, 0, .102, 2.48, .102);
    block(post, steel, 0, .068, 0, .36, .135, .36);
    block(post, steel, .16, 2.44, 0, .44, .08, .12);
    block(post, glass, .28, 2.21, 0, .23, .33, .23);
    for (const y of [2.025, 2.39]) block(post, steel, .28, y, 0, .32, .065, .32);
    for (const x of [.15, .41]) for (const z of [-.13, .13]) block(post, steel, x, 2.21, z, .026, .35, .026);
    lamps.set(id, post);
    return post;
  }
  function sack(id) {
    if (sacks.has(id)) return sacks.get(id);
    const bag = new THREE.Group(); bag.name = 'home-sack/' + id; group.add(bag);
    block(bag, burlap, 0, .21, 0, .24, .28, .19, sackMesh);
    block(bag, burlap, 0, .48, 0, .094, .075, .095, sackMesh);
    block(bag, steel, 0, .438, 0, .11, .031, .105);
    sacks.set(id, bag);
    return bag;
  }
  function clearUnused(models, ids) {
    for (const [id, mesh] of models) if (!ids.has(id)) {
      mesh.removeFromParent(); models.delete(id);
    }
  }
  const bodyAt = row => {
    const {x, z} = row.position;
    const climb = row.climb ? Math.sin(Math.PI * row.climb.elapsed / HOME_SNEAK.climb) * 1.8 : 0;
    return {x, z, y: scablandsSurfaceHeightAt(x, z) + climb};
  };
  return {group, update(home, state, viewer, seconds, shift) {
    const rows = (state.raid?.sneaks ?? []).filter(row => !row.fled);
    const key = rows.map(row => row.id).join('|');
    if (castKey !== key) {
      castKey = key;
      cast = createStoryPeople(rows.map(row => ({id: row.id, figure: 'road-rat-lookout',
        position: bodyAt(row), yaw: row.yaw})));
    }
    const fallenPeople = {}, heldBags = new Set(), litPoints = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], person = cast[i], position = bodyAt(row);
      const animation = row.health <= 0 || row.climb || row.latch || !row.legs?.length ? 'stand' :
        row.seen || row.phase === 'return' ? 'run' : 'walk';
      if (row.toppled) {
        const t = Math.min(1, Math.max(0, state.raid.seconds - row.fellAt) / .5);
        position.x = row.toppled.from.x + (position.x - row.toppled.from.x) * t;
        position.z = row.toppled.from.z + (position.z - row.toppled.from.z) * t;
        position.y = scablandsSurfaceHeightAt(position.x, position.z) + Math.sin(Math.PI * t) * .9;
      }
      Object.assign(person, {position, yaw: row.yaw, action: animation, distance: row.travelled, homeSneak: row});
      if (row.health <= 0) fallenPeople[row.id] = {knockedDown: true, fellAt: row.fellAt};
      else {
        const id = row.id + '/carried'; heldBags.add(id);
        const bag = sack(id), x = position.x + Math.cos(row.yaw) * .34, z = position.z - Math.sin(row.yaw) * .34;
        bag.position.set(x, position.y + (shift?.(x, z) ?? 0) + .57, z);
        bag.rotation.set(.19, row.yaw, -.23);
        bag.scale.setScalar(row.foods.length ? .89 : .67);
      }
    }
    people.update({storyPeople: cast, clockSec: state.raid?.seconds ?? 0, fallenPeople}, viewer, seconds, shift);
    for (const row of [...(state.raid?.sacks ?? []), ...(state.sneakSacks ?? [])]) {
      heldBags.add(row.id);
      const {x, z} = row.position, bag = sack(row.id);
      bag.position.set(x, floor(x, z, shift), z);
      bag.rotation.set(0, .3, .69); bag.scale.setScalar(1);
    }
    clearUnused(sacks, heldBags);

    const lampIds = new Set();
    glass.emissiveIntensity = state.lampsLit ? 1.65 : 0;
    for (const cell of home?.lamps ?? []) {
      const id = cell.i + '/' + cell.j, {x, z} = lampInLand(cell), y = floor(x, z, shift), post = lamp(id);
      lampIds.add(id); post.position.set(x, y, z);
      if (state.lampsLit) litPoints.push({x, y, z});
    }
    clearUnused(lamps, lampIds);
    litPoints.sort((a, b) => Math.hypot(a.x - viewer.x, a.z - viewer.z) - Math.hypot(b.x - viewer.x, b.z - viewer.z));
    lights.forEach((light, i) => {
      const point = litPoints[i];
      if (point && !light.parent) group.add(light);
      if (!point && light.parent) light.removeFromParent();
      if (point) {
        light.intensity = 96;
        light.position.set(point.x + .28, point.y + 2.21, point.z);
      }
    });
  }, dispose() {
    people.dispose(); group.clear();
    for (const resource of [steel, burlap, glass, box, sackMesh]) resource.dispose();
  }};
}
