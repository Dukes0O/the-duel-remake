// The store robbed (NIGHTS-THINGS: "an ember lifted out with tongs and carried: a small warm light that moves away over the
// wall"). Claude's drawing, shaped in code: no model files.
//
// Each Ash Man carrying an ember out of Tin Town's store holds it out in front of him in a pair of long iron tongs, and the
// coal lights his way: a small warm light, a glow round it that shows across the dark town, and a few sparks shed behind as
// he goes. When he reaches the fence and goes over it, the light goes on without him: up over the wall and away into the
// dark, fading, so the player sees the ember leave the town.
//
// The scene passes the carriers each frame (`update`: id, x, y, z, yaw in the land's metres, y at their feet) and its clock;
// nothing here reads the job. A carrier missing from the list has gone over the wall.
import * as THREE from 'three';
import {createSparks} from './scrap-look.js';

export const EMBER_THEFT = Object.freeze({
  // Where the tongs' jaws are held, from the carrier's feet: ahead of him, to his right, and up.
  hold: Object.freeze({ahead: .55, right: .2, up: 1.05}),
  light: Object.freeze({colour: 0xff8a3a, intensity: 7, distance: 9, decay: 1.6}),
  // Over the wall: how long the light climbs, how high, how long it is carried across the top and dropped down the far side,
  // and how long it takes to fade as it is run away beyond.
  away: Object.freeze({climb: 1.4, rise: 1.7, across: .6, drop: .5, seconds: 7, speed: 3.2}),
});

// Where the light is `t` seconds after its carrier went over the wall, from where he was: `run` metres on along his way and
// `lift` metres up. He climbs the fence with it, carries it across the top, drops down the far side and runs.
function overTheWall(t) {
  const {climb, rise, across, drop, speed} = EMBER_THEFT.away, ease = k => k * k * (3 - 2 * Math.min(1, Math.max(0, k)));
  if (t < climb) return {run: .8 * t, lift: rise * ease(t / climb)};
  const top = .8 * climb;
  if (t < climb + across) return {run: top + 2 * (t - climb), lift: rise};
  const over = top + 2 * across;
  if (t < climb + across + drop) return {run: over + 2 * (t - climb - across), lift: rise * (1 - ease((t - climb - across) / drop))};
  return {run: over + 2 * drop + speed * (t - climb - across - drop), lift: 0};
}

function tongsShape() {
  // Two long arms crossing at a rivet, their jaws curled round the coal; the arms lie along +z, the jaws at z 0.
  const parts = [];
  for (const side of [-1, 1]) {
    const points = [[side * .03, .0, .02], [side * .016, -.01, -.12], [side * .05, -.02, -.4], [side * .062, -.03, -.62], [side * .04, -.03, -.66]]
      .map(([x, y, z]) => new THREE.Vector3(x, y, z));
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 14, .009, 5, false));
  }
  parts.push(new THREE.CylinderGeometry(.016, .016, .05, 8).rotateZ(Math.PI / 2).translate(0, -.01, -.12));
  const positions = parts.flatMap(part => Array.from((part.index ? part.toNonIndexed() : part).attributes.position.array));
  for (const part of parts) part.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function glowTexture() {
  const size = 32, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const away = Math.min(1, Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1)), value = Math.pow(1 - away, 2.2), index = (y * size + x) * 4;
    data[index] = data[index + 1] = data[index + 2] = Math.round(value * 255); data[index + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return map;
}

// Three compiles every material again whenever the number of lights in view changes, and that stood the town raid still for
// seconds each time a thief lifted an ember or the ember went away (DAY-4-RAID-STALLS). So the lights are a fixed set that
// stays in the scene, at nothing, for as long as a raid is on, and only their strength and place change. The first three
// carriers hold a light; a fourth carries the glow alone.
export const EMBER_LIGHTS = 3;

export function createEmberTheft({capacity = 6} = {}) {
  const group = new THREE.Group();
  let raided = false;
  group.name = 'Embers carried off from the store';
  const tongs = tongsShape(), iron = new THREE.MeshStandardMaterial({color: 0x2b2522, roughness: .7, metalness: .5});
  const coalShape = new THREE.DodecahedronGeometry(.06, 0).scale(1, .8, .9);
  const map = glowTexture();
  const slots = Array.from({length: capacity}, (_, index) => {
    const holder = new THREE.Group();
    holder.name = 'Ember in the tongs';
    holder.visible = false;
    const arms = new THREE.Mesh(tongs, iron);
    arms.name = 'Tongs';
    holder.add(arms);
    const coal = new THREE.Mesh(coalShape, new THREE.MeshStandardMaterial({color: 0x3a1f14, emissive: 0xff5a12, emissiveIntensity: 1.6, roughness: 1, flatShading: true}));
    coal.name = 'Stolen ember';
    holder.add(coal);
    const light = index < EMBER_LIGHTS ? new THREE.PointLight(EMBER_THEFT.light.colour, 0, EMBER_THEFT.light.distance, EMBER_THEFT.light.decay) : null;
    if (light) {
      light.name = 'Light of the stolen ember';
      group.add(light);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({map, color: 0xff8a3c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false}));
    halo.name = 'Glow of the stolen ember';
    halo.scale.setScalar(1.1);
    holder.add(halo);
    const sparks = createSparks(8);
    sparks.name = 'Sparks off the stolen ember';
    group.add(holder, sparks);
    sparks.visible = false;
    return {index, holder, arms, coal, light, halo, sparks, id: null, last: null, heading: 0, goneAt: null};
  });
  const hold = EMBER_THEFT.hold, away = EMBER_THEFT.away;
  const place = (slot, x, y, z, yaw, fade, seconds) => {
    slot.holder.visible = fade > 0;
    slot.holder.position.set(x, y, z);
    slot.holder.rotation.set(0, yaw, 0);
    const breath = .85 + .15 * Math.sin(seconds * 6.3 + slot.index) * Math.sin(seconds * 2.9 + slot.index * 2);
    if (slot.light) {
      slot.light.position.set(x, y + .12, z);
      slot.light.intensity = EMBER_THEFT.light.intensity * breath * fade;
    }
    slot.coal.material.emissiveIntensity = 1.6 * breath * Math.max(.3, fade);
    slot.halo.material.opacity = .75 * breath * fade;
    slot.sparks.visible = fade > .2;
    if (slot.sparks.visible) slot.sparks.userData.place(seconds, {x, y, z}, {x: -Math.sin(yaw) * .3, z: -Math.cos(yaw) * .3}, 0);
  };
  return {
    group,
    // `carriers`: [{id, x, y, z, yaw}] for each man carrying an ember now; `seconds` the scene's clock.
    // `active`: whether a raid is on. The lights come into the scene with the first raid and stay at nothing after it: taking
    // them out again would be one more change of the lights in view, which is the stall this set exists to avoid.
    update(carriers = [], seconds = 0, active = true) {
      raided ||= active || carriers.length > 0;
      group.visible = raided;
      const now = new Set();
      for (const carrier of carriers.slice(0, capacity)) {
        let slot = slots.find(item => item.id === carrier.id) ?? slots.find(item => item.id === null) ?? slots.find(item => item.goneAt !== null);
        if (!slot) continue;
        if (slot.id !== carrier.id) Object.assign(slot, {id: carrier.id, last: null, goneAt: null});
        now.add(carrier.id);
        const yaw = carrier.yaw ?? 0, sin = Math.sin(yaw), cos = Math.cos(yaw);
        const x = carrier.x + sin * hold.ahead - cos * hold.right, z = carrier.z + cos * hold.ahead + sin * hold.right, y = (carrier.y ?? 0) + hold.up;
        slot.last = {x, y, z, yaw, at: seconds};
        slot.goneAt = null;
        place(slot, x, y, z, yaw, 1, seconds);
      }
      for (const slot of slots) {
        if (slot.id === null || now.has(slot.id)) continue;
        if (!slot.last) { slot.id = null; slot.holder.visible = slot.sparks.visible = false; if (slot.light) slot.light.intensity = 0; continue; }
        // Gone over the wall: the light climbs over it and goes away beyond, fading.
        if (slot.goneAt === null) slot.goneAt = seconds;
        const t = seconds - slot.goneAt, fade = 1 - Math.min(1, t / away.seconds);
        if (fade <= 0) { Object.assign(slot, {id: null, last: null, goneAt: null}); slot.holder.visible = slot.sparks.visible = false; if (slot.light) slot.light.intensity = 0; continue; }
        const {x, y, z, yaw} = slot.last, {run, lift} = overTheWall(t);
        place(slot, x + Math.sin(yaw) * run, y + lift, z + Math.cos(yaw) * run, yaw, fade * fade, seconds);
      }
    },
    dispose() {
      tongs.dispose(); iron.dispose(); coalShape.dispose(); map.dispose();
      for (const slot of slots) { slot.coal.material.dispose(); slot.halo.material.dispose(); slot.sparks.geometry.dispose(); slot.sparks.material.dispose(); }
      group.removeFromParent();
    },
  };
}
