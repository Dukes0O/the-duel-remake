// The dry pump's spare brass valve, drawn in code (PEOPLE-CARRY-VALVE-LAMP round 2). One shape serves the shoe shop
// counter (src/world/open/looks/dry-pump-look.js) and the player's hands (src/world/valve-carried.js), so it does not
// change when it is picked up. A round body between two bolted flanges, a stem, and a spoked handwheel on top.
// The pipe axis runs along x, 31 cm flange to flange; the group's origin is the middle of that axis, the flanges' faces
// are the grips (src/hold-pose.js HOLDS.valve), and the wheel is about 22 cm across, as deep as the old 25 cm box.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const VALVE_SIZE = Object.freeze({width: .31, height: .2, depth: .25, axisAbove: .095});

const BRASS = new THREE.Color(0x77591f), DARK = new THREE.Color(0x44331a), TARNISH = new THREE.Color(0x3c4730);
const FLANGE = .095, HALF = .155;

// A cheap repeatable noise in 0..1 from a position, so the tarnish patches are the same on every build.
const noise = (x, y, z) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

// Brass worn bright on the edges and darkened with green-brown tarnish where the shape is recessed. `recess(position,
// normal)` says how far a point sits in a recess, 0 to 1.
function tint(geometry, recess) {
  const position = geometry.attributes.position, normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3), color = new THREE.Color(), at = new THREE.Vector3(), out = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    out.fromBufferAttribute(normal, i);
    const grain = noise(Math.round(at.x * 90), Math.round(at.y * 90), Math.round(at.z * 90));
    const patch = noise(Math.floor(at.x * 14), Math.floor(at.y * 14), Math.floor(at.z * 14));
    const tarnish = Math.min(1, recess(at, out) * 1.1 + patch * .4);
    color.copy(BRASS).lerp(DARK, .25 + grain * .35).lerp(TARNISH, tarnish * .85);
    colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function part(geometry, matrix, recess) {
  geometry.applyMatrix4(matrix);
  return tint(geometry, recess);
}

export function brassValveGeometry() {
  const place = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const none = () => 0;
  const parts = [];
  // The pipe between the flanges: tarnished where it meets the flange and the globe.
  parts.push(part(new THREE.CylinderGeometry(.052, .052, 2 * HALF, 20, 1, true), place(0, 0, 0, 0, 0, Math.PI / 2),
    at => Math.max(0, Math.abs(at.x) - .09) * 7));
  // The round body in the middle, a squat globe.
  parts.push(part(new THREE.SphereGeometry(.078, 20, 14), place(0, .008, 0), at => Math.max(0, .5 - at.y * 8)));
  // Two flanges: a disc with a raised rim, tarnish in the corner where the pipe meets it.
  for (const side of [-1, 1]) {
    const x = side * (HALF - .0125);
    parts.push(part(new THREE.CylinderGeometry(FLANGE, FLANGE, .025, 28), place(x, 0, 0, 0, 0, Math.PI / 2),
      (at, out) => (Math.abs(out.x) > .8 ? Math.max(0, .1 - Math.hypot(at.y, at.z)) * 6 : 0)));
    // A raised collar where the pipe leaves the flange, and the ring of bolt heads on the outer face.
    parts.push(part(new THREE.CylinderGeometry(.064, .07, .018, 20), place(side * (HALF - .03), 0, 0, 0, 0, Math.PI / 2), () => .55));
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2 + .2;
      parts.push(part(new THREE.CylinderGeometry(.0105, .0105, .011, 6), place(side * (HALF + .003), Math.cos(angle) * .076, Math.sin(angle) * .076, 0, 0, Math.PI / 2),
        (at, out) => (out.x * side > .8 ? .05 : .5)));
    }
  }
  // The neck, the stem and a small gland nut under the wheel.
  parts.push(part(new THREE.CylinderGeometry(.03, .04, .045, 14), place(0, .09, 0), () => .35));
  parts.push(part(new THREE.CylinderGeometry(.011, .011, .07, 8), place(0, .13, 0), () => .1));
  parts.push(part(new THREE.CylinderGeometry(.02, .02, .014, 8), place(0, .118, 0), () => .3));
  // The handwheel: a rim, four spokes, and a hub nut.
  parts.push(part(new THREE.TorusGeometry(.105, .0085, 8, 32), place(0, .165, 0, Math.PI / 2), (at, out) => (out.y < -.3 ? .6 : .15)));
  for (const turn of [0, Math.PI / 2]) {
    parts.push(part(new THREE.CylinderGeometry(.0065, .0065, .205, 6), place(0, .165, 0, Math.PI / 2, 0, 0).multiply(
      new THREE.Matrix4().makeRotationZ(turn)), () => .3));
  }
  parts.push(part(new THREE.CylinderGeometry(.017, .017, .02, 10), place(0, .168, 0), () => .1));
  for (const geometry of parts) { geometry.deleteAttribute('uv'); }
  const merged = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));
  for (const geometry of parts) geometry.dispose();
  return merged;
}

export function makeBrassValve(name = 'Brass valve') {
  const mesh = new THREE.Mesh(brassValveGeometry(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .62, metalness: .55, side: THREE.DoubleSide}));
  mesh.name = name;
  const group = new THREE.Group();
  group.name = name;
  group.add(mesh);
  return group;
}
