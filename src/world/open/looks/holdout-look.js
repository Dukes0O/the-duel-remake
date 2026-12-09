// RADIO-HOLDOUT-HOME: what a raid in waves adds to Home Ground's look. The pick-ups the riders drop lie in the yard,
// each a small thing of its kind turning above a glowing ring so a child sees it from the car; and while the heart is
// hurt, smoke rises from the coop and the shed, thicker as the bar runs down. Nothing here is drawn for a raid of one
// wave. The car's crooked plate, the bumper's spikes and a strapped-on crate are a card of their own.
import * as THREE from 'three';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

const GLOW = Object.freeze({plate: 0x9fd3ff, spikes: 0xffd36b, rockets: 0xff7a4d, pie: 0xffe39a, oil: 0xffa24a,
  whistle: 0xb6ff9a});
const SMOKE_PUFFS = 6;

export function holdoutLookRows(raid) {
  const h = raid?.holdout;
  if (!h || raid.outcome) return {items: [], smoke: []};
  const share = h.bar > 0 ? h.heart / h.bar : 1;
  // A third of the puffs at two thirds of the bar, all of them when it is nearly gone.
  const puffs = share >= 2 / 3 ? 0 : Math.max(1, Math.min(SMOKE_PUFFS, Math.ceil(SMOKE_PUFFS * (1 - share * 1.5))));
  const hearts = h.place.hearts ?? [h.place.heart];
  return {items: h.ground.map(item => ({id: item.id, kind: item.kind, x: item.x, z: item.z})),
    smoke: puffs ? hearts.filter(part => part.kind !== 'ground').map(part => ({x: part.x, z: part.z, radius: part.radius, puffs})) : []};
}

export function createHoldoutLook() {
  const group = new THREE.Group(); group.name = 'home-holdout';
  const steel = new THREE.MeshStandardMaterial({color: 0x8c8f8a, roughness: .45, metalness: .65});
  const rust = new THREE.MeshStandardMaterial({color: 0x7a4a2c, roughness: .8, metalness: .3});
  const wood = new THREE.MeshStandardMaterial({color: 0x8a6b44, roughness: .9});
  const red = new THREE.MeshStandardMaterial({color: 0xb9372c, roughness: .6});
  const crust = new THREE.MeshStandardMaterial({color: 0xd6a35c, roughness: .8});
  const green = new THREE.MeshStandardMaterial({color: 0x5f8f4a, roughness: .6});
  const smokeMaterial = new THREE.MeshBasicMaterial({color: 0x4d4843, transparent: true, opacity: .45, depthWrite: false});
  const box = new THREE.BoxGeometry(1, 1, 1), cylinder = new THREE.CylinderGeometry(1, 1, 1, 14);
  const cone = new THREE.ConeGeometry(1, 1, 8), ring = new THREE.RingGeometry(.55, .8, 32), puff = new THREE.IcosahedronGeometry(1, 1);
  const glows = new Map(Object.entries(GLOW).map(([kind, colour]) => [kind, new THREE.MeshBasicMaterial({color: colour,
    transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending})]));
  const items = new Map(), smoke = new Map();
  const part = (parent, geometry, material, x, y, z, sx, sy, sz, rx = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.rotation.x = rx; mesh.castShadow = true;
    parent.add(mesh); return mesh;
  };
  function model(kind) {
    const root = new THREE.Group(), thing = new THREE.Group(); root.add(thing);
    if (kind === 'plate') {
      part(thing, box, steel, 0, 0, 0, .9, .06, .6, .35);
      for (const x of [-.35, .35]) part(thing, cylinder, rust, x, .02, .2, .04, .04, .04, .35);
    } else if (kind === 'spikes') {
      part(thing, box, rust, 0, 0, 0, .9, .1, .12);
      for (const x of [-.36, -.12, .12, .36]) part(thing, cone, steel, x, .15, 0, .06, .26, .06);
    } else if (kind === 'rockets') {
      part(thing, box, wood, 0, 0, 0, .8, .42, .5);
      part(thing, box, red, 0, .01, 0, .82, .1, .52);
    } else if (kind === 'pie') {
      part(thing, cylinder, steel, 0, -.04, 0, .34, .06, .34);
      part(thing, cylinder, crust, 0, .03, 0, .31, .1, .31);
    } else if (kind === 'whistle') {
      part(thing, cylinder, steel, 0, 0, 0, .06, .3, .06, Math.PI / 2);
    } else {
      part(thing, cylinder, green, 0, 0, 0, .16, .4, .16);
    }
    const halo = new THREE.Mesh(ring, glows.get(kind) ?? glows.get('plate'));
    halo.rotation.x = -Math.PI / 2; halo.position.y = .04; root.add(halo);
    group.add(root);
    return {root, thing, halo};
  }
  return {
    group,
    update(raid, seconds, shift) {
      const rows = holdoutLookRows(raid);
      group.visible = rows.items.length > 0 || rows.smoke.length > 0;
      const seen = new Set();
      for (const row of rows.items) {
        seen.add(row.id);
        let drawn = items.get(row.id);
        if (!drawn) items.set(row.id, drawn = model(row.kind));
        const y = scablandsSurfaceHeightAt(row.x, row.z) + (shift?.(row.x, row.z) ?? 0);
        drawn.root.position.set(row.x, y, row.z);
        drawn.thing.position.y = .55 + Math.sin(seconds * 2.4) * .08;
        drawn.thing.rotation.y = seconds * 1.3;
        drawn.halo.material.opacity = .45 + .3 * (.5 + .5 * Math.sin(seconds * 4));
        drawn.halo.scale.setScalar(1 + .12 * Math.sin(seconds * 4));
      }
      for (const [id, drawn] of items) if (!seen.has(id)) { group.remove(drawn.root); items.delete(id); }
      const smoked = new Set();
      rows.smoke.forEach((row, partIndex) => {
        for (let n = 0; n < SMOKE_PUFFS; n++) {
          const id = partIndex + '/' + n;
          let mesh = smoke.get(id);
          // Each puff has its own material, so it can thin out as it rises.
          if (!mesh) { mesh = new THREE.Mesh(puff, smokeMaterial.clone()); group.add(mesh); smoke.set(id, mesh); }
          mesh.visible = n < row.puffs;
          if (!mesh.visible) continue;
          smoked.add(id);
          const t = (seconds * .35 + n / SMOKE_PUFFS) % 1, angle = n * 2.39;
          const x = row.x + Math.sin(angle) * row.radius * .5, z = row.z + Math.cos(angle) * row.radius * .5;
          mesh.position.set(x + t * .8, scablandsSurfaceHeightAt(x, z) + (shift?.(x, z) ?? 0) + 2.4 + t * 4, z);
          mesh.scale.setScalar(.5 + t * 1.3);
          mesh.material.opacity = .62 * (1 - t) + .06;
        }
      });
      for (const [id, mesh] of smoke) if (!smoked.has(id)) mesh.visible = false;
    },
    dispose() {
      for (const geometry of [box, cylinder, cone, ring, puff]) geometry.dispose();
      for (const material of [steel, rust, wood, red, crust, green, smokeMaterial, ...glows.values()]) material.dispose();
      for (const mesh of smoke.values()) mesh.material.dispose();
      group.clear(); items.clear(); smoke.clear();
    },
  };
}
