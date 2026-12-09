// BOWL-TOW: the cable and hook of an insane night, the ring over the thing the hook would take, and the dirt of the
// crowd ramp, drawn from the same shape the truck drives on. It reads the race state and never writes it.
// BOWL-SHOW-3-LOOK dresses the ramp.
import * as THREE from 'three';
import {createSteelCable} from './bowl-fx.js';
import {crowdRampHeight} from './bowl-crowd-ramp.js';
import {towMark} from './bowl-tow.js';

const CABLE_STEPS = 16;

function rampDirt(course, ramp, material) {
  const across = ramp.halfWidth + ramp.flank, columns = 18, rows = 14;
  const positions = [], uvs = [], indices = [];
  for (let row = 0; row <= rows; row++) {
    const off = ramp.from + (ramp.to - ramp.from) * row / rows;
    for (let column = 0; column <= columns; column++) {
      const s = ramp.s - across + 2 * across * column / columns, p = course.worldAt(s, off);
      positions.push(p.x, crowdRampHeight(ramp, s, off) + .05, p.z);
      uvs.push(2 * across * column / columns / 4, (off - ramp.from) / 4);
    }
  }
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const a = row * (columns + 1) + column, b = a + 1, c = a + columns + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  // The back of the heap, closed down to the floor, so nobody sees under it from the walkway.
  const first = positions.length / 3;
  for (let column = 0; column <= columns; column++) {
    const s = ramp.s - across + 2 * across * column / columns, p = course.worldAt(s, ramp.to);
    positions.push(p.x, crowdRampHeight(ramp, s, ramp.to) + .05, p.z, p.x, -.05, p.z);
    uvs.push(column / 4, .8, column / 4, 0);
  }
  for (let column = 0; column < columns; column++) {
    const a = first + column * 2;
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Bowl crowd ramp';
  mesh.receiveShadow = true;
  return mesh;
}

export function createBowlTowView(course, {photo}) {
  const ramp = course.features.bowl.crowdRamp;
  const group = new THREE.Group();
  group.name = 'Bowl tow';
  group.add(rampDirt(course, ramp, new THREE.MeshStandardMaterial({color: 0x8a6448,
    map: photo('/assets/textures/scrapyard-dirt.png'), roughness: 1, side: THREE.DoubleSide})));
  const rope = createSteelCable(CABLE_STEPS, 'Bowl tow cable');
  const points = Array.from({length: CABLE_STEPS + 1}, () => new THREE.Vector3());
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.2, .055, 6, 14),
    new THREE.MeshStandardMaterial({color: 0x7a4a2c, metalness: .7, roughness: .55}));
  hook.name = 'Bowl tow hook';
  const mark = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 28),
    new THREE.MeshBasicMaterial({color: 0x99ff77, transparent: true, opacity: .9, toneMapped: false}));
  mark.name = 'Bowl tow mark';
  rope.group.visible = hook.visible = mark.visible = false;
  group.add(rope.group, hook, mark);

  return {group, update(now, state) {
    const tow = state?.bowlTow, live = !!tow && !String(state.status).startsWith('bowl_');
    const target = live && tow.phase === 'idle' ? towMark({course, state}) : null;
    mark.visible = !!target;
    if (target) {
      mark.position.set(target.x, target.y + (target.kind === 'car' ? 2.2 : 3.6) + Math.sin(now * .006) * .12, target.z);
      mark.rotation.y = now * .0028;
    }
    const from = live && tow.phase !== 'idle' ? tow.origin : null, to = tow?.tip;
    rope.group.visible = hook.visible = !!from && !!to;
    if (!hook.visible) return;
    // Slack, it hangs as a rope of its length would; tight, it is straight.
    const span = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    const sag = tow.phase === 'towing' && tow.length > span ? Math.sqrt(3 * span * (tow.length - span) / 8) : 0;
    const floor = Math.min(from.y, to.y) - 1.1;
    points.forEach((point, index) => {
      const u = index / CABLE_STEPS;
      point.set(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u - 4 * sag * u * (1 - u), from.z + (to.z - from.z) * u);
      point.y = Math.max(point.y, floor);
    });
    rope.lay(points, .09, sag === 0);
    hook.position.set(to.x, to.y, to.z);
  }};
}
