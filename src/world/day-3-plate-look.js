import * as THREE from 'three';

// DAY-3-SCOUT: Big Bess over the plate beside Day 3's road home. At each of its six bumps (counted by Day 3's road rule,
// src/world/jobs/day-3-rule.js, which keeps the road's clock when it was met) she jolts and a cupful of gas splashes out
// of her filler; at the sixth her nose comes up and her front wheels leave the ground. Drawing only: the bumps are moments
// on her path, not new ground, so the land and its signatures are unchanged.
export const DAY_3_PLATE_LOOK = Object.freeze({
  // An ordinary bump: up and back down in this many seconds, the body lifted and rocked a little.
  seconds: .55, lift: .14, pitch: .035,
  // The sixth: her nose rises about her back wheels (2.5 m behind the rig's middle) and comes down again.
  lastSeconds: .9, lastPitch: .13, rearAxle: 2.5,
  // The splash: droplets thrown up out of the filler, falling back for this long.
  splashSeconds: .8, droplets: 12, gravity: 9.8,
});

// How Bess is jolted at this moment of her road: `state` is the step's state (roadSeconds, plateBumps, plateBumpAt).
// `splash` is how long ago the last bump was, or -1 when there is nothing to draw.
export function plateJolt(state) {
  const L = DAY_3_PLATE_LOOK;
  const age = (state?.roadSeconds ?? NaN) - (state?.plateBumpAt ?? NaN);
  if (!(age >= 0)) return {lift: 0, pitch: 0, splash: -1};
  const last = (state.plateBumps ?? 0) >= 6;
  const seconds = last ? L.lastSeconds : L.seconds;
  const splash = age <= L.splashSeconds ? age : -1;
  if (age >= seconds) return {lift: 0, pitch: 0, splash};
  const share = age / seconds, rise = Math.sin(Math.PI * share);
  if (last) {
    // Nose up (a turn about her width that lifts the front, +z), her back wheels kept on the ground.
    const pitch = -L.lastPitch * rise;
    return {lift: L.rearAxle * Math.sin(-pitch), pitch, splash};
  }
  return {lift: L.lift * rise, pitch: L.pitch * Math.sin(2 * Math.PI * share) * (1 - share), splash};
}

// The droplets, placed in Bess's own frame at her filler (the group is added to her rig at the tank's top).
export function createPlateSplash() {
  const L = DAY_3_PLATE_LOOK;
  const group = new THREE.Group();
  group.name = 'Gas splashing from Bess\'s filler';
  const shape = new THREE.SphereGeometry(.055, 6, 4);
  const material = new THREE.MeshBasicMaterial({color: 0xd4d2b2, transparent: true, opacity: .85, depthWrite: false});
  const grit = index => { const v = Math.sin(index * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const droplets = Array.from({length: L.droplets}, (_, index) => {
    const drop = new THREE.Mesh(shape, material);
    const angle = index / L.droplets * Math.PI * 2 + grit(index) * .5, out = .8 + grit(index + 9) * 1.2;
    drop.userData.velocity = {x: Math.sin(angle) * out, y: 2.4 + grit(index + 3) * 1.4, z: Math.cos(angle) * out};
    drop.visible = false;
    group.add(drop);
    return drop;
  });
  group.visible = false;
  return {group, place(age) {
    group.visible = age >= 0 && age <= L.splashSeconds;
    if (!group.visible) return;
    material.opacity = .85 * (1 - age / L.splashSeconds);
    for (const drop of droplets) {
      const v = drop.userData.velocity;
      drop.position.set(v.x * age, v.y * age - L.gravity * age * age / 2, v.z * age);
      drop.visible = drop.position.y > -1.2;
    }
  }, dispose() {
    shape.dispose();
    material.dispose();
  }};
}
