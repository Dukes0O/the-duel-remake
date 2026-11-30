// The ground slice: built surfaces and openings, shared with the walking model.
// WALL-TOWN-LOOK owns the later material and art rounds.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const COLORS = {tin: 0x817767, steel: 0x58646a, block: 0x8b8677, wood: 0x735238,
  rust: 0x92543b, rock: 0x675347, black: 0x282a27, glass: 0x495b59, cloth: 0x8d8560};

export function buildWallTown(town) {
  const group = new THREE.Group(); group.name = 'Ratchet';
  const batches = Object.fromEntries(Object.keys(COLORS).map(id => [id, []]));
  const {origin, floor} = town;
  const add = (kind, geometry) => batches[kind].push(geometry);
  const box = (kind, x, y, z, w, h, d) => add(kind, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const beam = (kind, a, b, wide = .07) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
    const geo = new THREE.CylinderGeometry(wide, wide, direction.length(), 6);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    geo.translate(...start.add(end).multiplyScalar(.5).toArray()); add(kind, geo);
  };
  const local = p => [p.x - origin.x, p.y, p.z - origin.z];
  const plate = row => {
    const x = row.x - origin.x, z = row.z - origin.z;
    const xs = [x - row.halfX, x + row.halfX], zs = [z - row.halfZ, z + row.halfZ];
    for (const hole of row.holes ?? []) {
      xs.push(hole.x - origin.x - hole.halfX, hole.x - origin.x + hole.halfX);
      zs.push(hole.z - origin.z - hole.halfZ, hole.z - origin.z + hole.halfZ);
    }
    xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const mx = (xs[i - 1] + xs[i]) / 2, mz = (zs[j - 1] + zs[j]) / 2;
      if (row.holes?.some(hole => Math.abs(mx + origin.x - hole.x) < hole.halfX && Math.abs(mz + origin.z - hole.z) < hole.halfZ)) continue;
      box(row.roof ? 'tin' : 'wood', mx, row.y - .06, mz, xs[i] - xs[i - 1], .12, zs[j] - zs[j - 1]);
    }
  };
  for (const row of town.platforms) plate(row);
  for (const row of town.solids) {
    const x = row.x - origin.x, z = row.z - origin.z;
    if (row.kind === 'wreck') {
      box('rust', x, row.base + .42, z, row.halfX * 2, .72, row.halfZ * 2);
      box('steel', x, row.base + .95, z - .2, row.halfX * 1.6, .55, row.halfZ * 1.1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const wheel = new THREE.CylinderGeometry(.34, .34, .2, 8).rotateZ(Math.PI / 2);
        wheel.translate(x + sx * 1.04, row.base + .32, z + sz * 1.35); add('black', wheel);
      }
      continue;
    }
    const kind = row.kind === 'rock' ? 'rock' : row.id.includes('armoury') ? 'block'
      : row.id.includes('show-night') ? 'steel' : row.id.includes('house-of-doors') ? 'wood' : 'tin';
    box(kind, x, row.base + row.height / 2, z, row.halfX * 2, row.height, row.halfZ * 2);
  }
  // A sloping walking plane under treads keeps the existing foot mover smooth.
  for (const row of town.ramps) {
    const a = local(row.from), b = local(row.to), dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
    const nx = dz / length * row.width / 2, nz = -dx / length * row.width / 2;
    const points = [[a[0] - nx, a[1], a[2] - nz], [a[0] + nx, a[1], a[2] + nz],
      [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz]];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    geometry.setIndex([0, 2, 1, 1, 2, 3]); geometry.computeVertexNormals(); add('wood', geometry);
    if (row.kind === 'steps') for (let metre = .3; metre < length; metre += .6) {
      const t = metre / length, x = a[0] + dx * t, z = a[2] + dz * t, y = a[1] + (b[1] - a[1]) * t;
      beam('wood', [x - nx, y + .025, z - nz], [x + nx, y + .025, z + nz], .04);
    }
    if (row.id.startsWith('ledge-stair')) for (const side of [-1, 1]) {
      beam('rust', [a[0] + side * nx, a[1] + 1, a[2] + side * nz], [b[0] + side * nx, b[1] + 1, b[2] + side * nz], .04);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = a[0] + dx * t + side * nx, z = a[2] + dz * t + side * nz, y = a[1] + (b[1] - a[1]) * t;
        beam('rust', [x, y, z], [x, y + 1.05, z], .04);
      }
    }
  }
  for (const row of town.climbs) {
    const a = local(row.from), b = local(row.to);
    if (row.kind === 'rope') {
      // A taut hauling rope between the loft and the south shelf.
      beam('wood', [a[0], a[1] + 1.6, a[2]], [b[0], b[1] + 1.6, b[2]], .055);
      for (const p of [a, b]) beam('wood', p, [p[0], p[1] + 2.2, p[2]], .1);
    } else {
      for (const side of [-1, 1]) beam('wood', [a[0] + side * .45, a[1], a[2]], [b[0] + side * .45, b[1] + .7, b[2]], .06);
      const count = Math.ceil(Math.abs(b[1] - a[1]) / .3);
      for (let i = 0; i <= count; i++) {
        const t = i / Math.max(1, count), p = a.map((v, axis) => v + (b[axis] - v) * t);
        beam('wood', [p[0] - .45, p[1], p[2]], [p[0] + .45, p[1], p[2]], .045);
      }
    }
  }
  // Pipes use the same radii, floors and centres as the terrain's bore shader.
  for (const pipe of town.pipes) {
    if (pipe.visualOnly) continue;
    const a = local({...pipe.from, y: pipe.floor + pipe.inner}), b = local({...pipe.to, y: pipe.floor + pipe.inner});
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const tube = new THREE.CylinderGeometry(pipe.inner, pipe.inner, delta.length(), 16, 1, true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    tube.translate(...start.add(end).multiplyScalar(.5).toArray()); add('block', tube);
  }
  for (const way of town.ways) {
    const [x, y, z] = local(way.at);
    if (['roof', 'cellar'].includes(way.side)) {
      box('rust', x + 1.1, y + .2, z, .14, .4, 1.9);
      continue;
    }
    if (['board', 'sheet', 'bars'].includes(way.kind)) {
      const p = local(way.outside), side = way.normal;
      box(way.kind === 'board' ? 'wood' : 'rust', p[0] + (side.z ? 1 : 0), y + .8, p[2] + (side.x ? 1 : 0), .16, 1.6, .28);
    }
  }
  // Distinct silhouettes without a new art asset: bus windows, patched roofs,
  // tin market awnings, open door frames and the forty-one reused front doors.
  for (const row of town.buildings) {
    if (row.existing) continue;
    const [x, z] = row.at, [w, d, h] = row.size, y = row.floor;
    if (row.style === 'bus') {
      for (let i = 0; i < 5; i++) for (const side of [-1, 1])
        box('glass', x - w / 2 + 1 + i * 1.7, y + 2, z + side * (d / 2 + .02), 1.1, .8, .05);
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        box('black', x + sx * (w / 2 - 1.4), y + .5, z + sz * d / 2, .9, .9, .25);
    }
    if (row.style === 'stalls') for (let i = 0; i < 8; i++) {
      const sx = x - w / 2 + 3 + i * 6;
      box('cloth', sx, y + 2.9, z - 4, 5.7, .1, 3.2);
      box('wood', sx, y + .8, z - 4, 5.5, 1.6, 1);
      for (const side of [-1, 1]) beam('wood', [sx + side * 2.75, y, z - 5.3], [sx + side * 2.75, y + 3, z - 5.3]);
    }
    if (row.style === 'doors') {
      // Three openings in the north wall; thirty-eight closed doors around the other faces.
      for (let i = 0; i < 38; i++) {
        const face = i < 19 ? 'south' : i < 28 ? 'west' : 'east', n = face === 'south' ? i : face === 'west' ? i - 19 : i - 28;
        const px = face === 'south' ? x - 9 + n : x + (face === 'west' ? -9.55 : 9.55);
        const pz = face === 'south' ? z + 5.05 : z - 4.5 + n;
        box(i % 2 ? 'wood' : 'rust', px, y + 1.35, pz, face === 'south' ? .85 : .08, 2.7, face === 'south' ? .08 : .85);
      }
      for (const dx of [-6, 0, 6]) box('wood', x + dx + 1.05, y + 1.35, z - 5.6, .08, 2.7, 1.4);
    }
    if (row.room) {
      // A bench and table establish an actual room without supplying any loot or trade rule.
      box('wood', x - w / 2 + 1.3, y + .7, z - d / 2 + 1.3, 1.6, .15, .9);
      for (const dx of [-.6, .6]) box('rust', x - w / 2 + 1.3 + dx, y + .35, z - d / 2 + 1.3, .06, .7, .7);
    }
  }
  // Bell post, empty trader pitches, hen run, the scrap heap and Hook crane.
  beam('wood', [103, floor, -10], [103, floor + 6, -10], .16);
  for (let i = 0; i < 3; i++) box('steel', 103 + (i - 1) * .5, floor + 5.4, -10, .3, .6, .3);
  add('rust', new THREE.CylinderGeometry(.65, .65, .3, 12).rotateX(Math.PI / 2).translate(103, floor + 4, -10));
  for (const x of [38, 49, 60]) for (const side of [-1, 1]) box('wood', x + side * 3, floor + .04, -7, .1, .08, 5);
  for (let x = 60; x <= 69; x += 3) for (const z of [-67, -58]) beam('wood', [x, floor, z], [x, floor + 1.5, z], .05);
  for (const z of [-67, -58]) for (const y of [.5, 1, 1.5]) beam('rust', [60, floor + y, z], [69, floor + y, z], .015);
  for (let i = 0; i < 9; i++) box(i % 2 ? 'rust' : 'steel', 99 + i % 3 * 1.5, floor + .5 + Math.floor(i / 3) * .6, -54 + i % 2, 2, .6, 1.5);
  beam('rust', [167, floor, -59], [167, floor + 12, -59], .3);
  beam('rust', [167, floor + 12, -59], [157, floor + 11, -59], .2);
  beam('black', [158, floor + 11, -59], [158, floor + 4, -59], .05);
  box('rust', 158, floor + 3.3, -59, 2, 1.4, 4.4);
  // The back doorway is an opening in rock, with a steel frame at the old rim.
  for (const z of [-18, -14]) box('steel', 24, floor + 1.6, z, .25, 3.2, .25);
  box('steel', 24, floor + 3.2, -16, .3, .3, 4.25);

  for (const [kind, parts] of Object.entries(batches)) if (parts.length) {
    // Keep normals and positions only: all these pieces use one solid material.
    for (const part of parts) { part.deleteAttribute('uv'); }
    const geometry = mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part));
    const material = new THREE.MeshStandardMaterial({color: COLORS[kind], roughness: .94, side: THREE.DoubleSide});
    const mesh = new THREE.Mesh(geometry, material); mesh.name = 'Ratchet/' + kind;
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    for (const part of parts) part.dispose();
  }
  group.position.set(origin.x, .015, origin.z);
  group.userData.dispose = () => group.traverse(node => { node.geometry?.dispose(); node.material?.dispose(); });
  return group;
}
