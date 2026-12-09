// RADIO-HOME-KEEPERS: what the keepers add to Home Ground's look while a raid is on with the radio's switch on. Mr Penny's water
// cannon stands by the tank, a barrel on a post that turns to the nearest rider and sprays for a moment after a shot; the growers'
// egg thrower stands by the greenhouse, an arm on a post with the basket beside it that thins as the eggs go. The keepers
// themselves are the people's figures (home-folk-rule.js), standing at these posts, sitting when winded and ringing the
// player in the carry, so this look draws only the two pieces they work with.
import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {keeperPosts} from '../home-keepers-rule.js';
import {HOME_KEEPERS as K} from '../content/home-folk.js';

const SPRAY_SECONDS = .7;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const aimAt = (at, row) => Math.atan2(row.position.x - at.x, row.position.z - at.z);

// The pieces to draw: {cannon: {x, z, yaw, spray} | null, thrower: {x, z, yaw, eggs} | null}. Nothing is drawn outside a real raid
// the keepers are working in (`raid.keepers` is set by their rule), and nothing for a post nobody keeps.
export function keepersLookRows(home, raid) {
  const none = {cannon: null, thrower: null};
  if (!home || !raid?.keepers || raid.outcome) return none;
  const posts = keeperPosts(home), live = raid.riders.filter(row => row.health > 0 && !row.fled);
  const toward = (post, rows) => {
    const near = [...rows].sort((a, b) => gap(post.at, a.position) - gap(post.at, b.position))[0];
    return near ? aimAt(post.at, near) : Math.atan2(-post.at.x, -post.at.z);
  };
  const penny = posts.find(post => post.id === 'mr-penny' && post.at), growers = posts.find(post => post.id === 'growers' && post.at);
  const shotAt = raid.keepers.nextCannon > 0 ? raid.keepers.nextCannon - K.cannon.seconds : -Infinity;
  return {
    cannon: penny ? {x: penny.at.x, z: penny.at.z, yaw: toward(penny, live.filter(row => row.kind === 'bike' || row.foot === true)),
      spray: raid.seconds - shotAt >= 0 && raid.seconds - shotAt < SPRAY_SECONDS} : null,
    thrower: growers ? {x: growers.at.x, z: growers.at.z, yaw: toward(growers, live.filter(row => row.kind !== 'bike' && row.foot !== true)),
      eggs: Math.max(0, raid.keepers.basket ?? K.thrower.basket)} : null,
  };
}

export function createKeepersLook() {
  const group = new THREE.Group(); group.name = 'home-keepers';
  const steel = new THREE.MeshStandardMaterial({color: 0x8c8f8a, roughness: .45, metalness: .65});
  const wood = new THREE.MeshStandardMaterial({color: 0x8a6b44, roughness: .9});
  const water = new THREE.MeshBasicMaterial({color: 0x9fd3ff, transparent: true, opacity: .6, depthWrite: false});
  const egg = new THREE.MeshStandardMaterial({color: 0xf0e6cc, roughness: .6});
  const box = new THREE.BoxGeometry(1, 1, 1), cylinder = new THREE.CylinderGeometry(1, 1, 1, 12), ball = new THREE.SphereGeometry(1, 8, 6);
  const part = (parent, geometry, material, x, y, z, sx, sy, sz) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
  };
  // The cannon: a post, a barrel along +z that the whole turret turns, and a spray the length of the stream.
  const cannon = new THREE.Group(); group.add(cannon);
  part(cannon, cylinder, wood, 0, .6, 0, .12, .6, .12);
  const turret = new THREE.Group(); turret.position.y = 1.25; cannon.add(turret);
  const barrel = part(turret, cylinder, steel, 0, 0, .55, .09, .6, .09); barrel.rotation.x = Math.PI / 2;
  part(turret, box, steel, 0, -.05, 0, .26, .2, .3);
  const spray = part(turret, cylinder, water, 0, 0, 3.4, .07, 2.5, .07); spray.rotation.x = Math.PI / 2;
  // The thrower: a post, an arm that swings up and over, and a basket of eggs at its foot.
  const thrower = new THREE.Group(); group.add(thrower);
  part(thrower, cylinder, wood, 0, .7, 0, .1, .7, .1);
  const arm = new THREE.Group(); arm.position.y = 1.35; thrower.add(arm);
  part(arm, box, wood, 0, 0, .5, .08, .08, 1.1);
  part(arm, ball, egg, 0, .06, 1.05, .12, .15, .12);
  const basket = new THREE.Group(); basket.position.set(.7, 0, 0); thrower.add(basket);
  part(basket, cylinder, wood, 0, .17, 0, .3, .17, .3);
  const eggs = Array.from({length: K.thrower.basket}, (_, n) => part(basket, ball, egg, Math.sin(n * 2.4) * .14, .36 + Math.floor(n / 6) * .1, Math.cos(n * 2.4) * .14, .08, .1, .08));
  return {
    group,
    update(home, raid, seconds, shift) {
      const rows = keepersLookRows(home, raid);
      group.visible = !!(rows.cannon || rows.thrower);
      const place = (piece, row) => {
        piece.visible = !!row;
        if (row) piece.position.set(row.x, scablandsSurfaceHeightAt(row.x, row.z) + (shift?.(row.x, row.z) ?? 0), row.z);
      };
      place(cannon, rows.cannon); place(thrower, rows.thrower);
      if (rows.cannon) { turret.rotation.y = rows.cannon.yaw; spray.visible = rows.cannon.spray; }
      if (rows.thrower) {
        arm.rotation.y = rows.thrower.yaw;
        arm.rotation.x = -.5 + .25 * Math.sin(seconds * 3);
        eggs.forEach((mesh, n) => { mesh.visible = n < rows.thrower.eggs; });
      }
    },
    dispose() {
      for (const geometry of [box, cylinder, ball]) geometry.dispose();
      for (const material of [steel, wood, water, egg]) material.dispose();
      group.clear();
    },
  };
}
