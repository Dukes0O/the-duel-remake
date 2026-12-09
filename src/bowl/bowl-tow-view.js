// BOWL-TOW and BOWL-SHOW-3-LOOK: the cable and hook of an insane night, the ring over the thing the hook would take,
// and the crowd ramp: the same clay as the floor, drawn from the shape the truck drives on, with the tyre marks of a
// truck that has been up it. Nothing points at the ramp. It reads the race state and never writes it.
import * as THREE from 'three';
import {createSteelCable} from './bowl-fx.js';
import {BOWL_STADIUM} from './bowl-course.js';
import {crowdRampHeight} from './bowl-crowd-ramp.js';
import {outsideGateAt} from './bowl-outside.js';
import {towMark} from './bowl-tow.js';

const CABLE_STEPS = 16;
const MARKS = 120, TRACK = 1.2, MARK_EVERY = .6;

// Two dark ruts, laid a piece at a time where the driver's wheels went up the ramp.
function tyreMarks(course, ramp) {
  const positions = new Float32Array(MARKS * 2 * 6 * 3), geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color: 0x241a12, transparent: true, opacity: .5,
    depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}));
  mesh.name = 'Bowl crowd ramp tyre marks'; mesh.frustumCulled = false;
  let count = 0, next = 0, last = null;
  const corner = (s, off) => { const p = course.worldAt(s, off); return [p.x, course.groundAt(s, off).y + .09, p.z]; };
  return {mesh, update(state) {
    const phase = course.phase(state.s), off = state.lateral;
    const on = Math.abs(phase - ramp.s) <= ramp.halfWidth + ramp.flank && off > ramp.from + .5 && off <= ramp.to &&
      !state.airborne;
    if (!on) { last = null; return; }
    if (!last) { last = {s: phase, off}; return; }
    if (Math.hypot(phase - last.s, off - last.off) < MARK_EVERY) return;
    const ds = phase - last.s, dOff = off - last.off, length = Math.hypot(ds, dOff);
    for (const side of [-1, 1]) {
      // Each wheel's rut, .45 m wide, to one side of the truck's way.
      const middle = side * TRACK, half = .22;
      const point = (at, edge) => corner(at.s - dOff / length * (middle + edge * half), at.off + ds / length * (middle + edge * half));
      const quad = [point(last, -1), point(last, 1), point({s: phase, off}, -1),
        point({s: phase, off}, -1), point(last, 1), point({s: phase, off}, 1)];
      positions.set(quad.flat(), next * 18);
      next = (next + 1) % (MARKS * 2);
      count = Math.min(MARKS * 2, count + 1);
    }
    geometry.setDrawRange(0, count * 6);
    geometry.attributes.position.needsUpdate = true;
    last = {s: phase, off};
  }};
}

// The least height the cable may be drawn at over a place: on the ground, and over the top of the stand wall.
function clearOf(course, point, hint) {
  const {s, lateral} = course.nearest(point.x, point.z, hint);
  const outside = course.features.bowl.outside, ground = course.groundAt(s, lateral).y;
  if (Math.abs(lateral - outside.wall) > .7 || outsideGateAt(outside, course.phase(s))) return ground + .12;
  return Math.max(ground, course.groundAt(s, outside.wall - 1).y + BOWL_STADIUM.wallHeight) + .12;
}

function rampDirt(course, ramp, material) {
  const across = ramp.halfWidth + ramp.flank, columns = 18, rows = 14;
  const positions = [], uvs = [], indices = [];
  for (let row = 0; row <= rows; row++) {
    const off = ramp.from + (ramp.to - ramp.from) * row / rows;
    for (let column = 0; column <= columns; column++) {
      const s = ramp.s - across + 2 * across * column / columns, p = course.worldAt(s, off);
      positions.push(p.x, crowdRampHeight(ramp, s, off) + .05, p.z);
      uvs.push(off / 4, s / 4); // the floor's own texture scale, so the clay runs on up the ramp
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
  const clay = photo('/assets/textures/rally-gravel.png');
  group.add(rampDirt(course, ramp, new THREE.MeshStandardMaterial({color: 0x8f6c4e, map: clay, bumpMap: clay,
    bumpScale: .035, roughness: 1, side: THREE.DoubleSide})));
  const marks = tyreMarks(course, ramp);
  group.add(marks.mesh);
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
    if (live) marks.update(state);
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
    points.forEach((point, index) => {
      const u = index / CABLE_STEPS;
      point.set(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u - 4 * sag * u * (1 - u), from.z + (to.z - from.z) * u);
      if (index && index < CABLE_STEPS) point.y = Math.max(point.y, clearOf(course, point, state.s));
    });
    rope.lay(points, .09, sag === 0);
    hook.position.set(to.x, to.y, to.z);
  }};
}
