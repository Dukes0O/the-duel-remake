import {buggyLineRoof} from '../content/wall-town.js';
import {dressWayIn} from './wall-town-way-in-look.js';
import {WALL_TOWN_FIRES} from '../content/wall-town.js';
import {CAMP_CRATES} from '../wall-town-kept-rule.js';
// Surface dress only. Never add these pieces to a collision or walking list.
import * as THREE from 'three';
import wrecks from './rats-nest-wrecks.json' with {type: 'json'};
import {scablandsNaturalHeightAt, scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {ratsNestGround} from './rats-nest-look.js';

// Visual identity only: the ground record and every support keep their old shape.
export const isTownBus = row => row.style === 'bus' || ['ratchet/home-2', 'ratchet/home-6'].includes(row.id);

const noise = (x, z, seed = 0) => {
  let n = Math.imul(Math.round(x * 103) + seed, 374761393) ^ Math.imul(Math.round(z * 107), 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
};

export function townWreck(x, y, z, width, height, depth, seed = 0) {
  const data = wrecks[Math.abs(seed) % 2 ? 'red' : 'brown'];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  geometry.setIndex(data.indices);
  geometry.computeBoundingBox();
  const b = geometry.boundingBox, size = b.getSize(new THREE.Vector3()), centre = b.getCenter(new THREE.Vector3());
  geometry.translate(-centre.x, -b.min.y, -centre.z);
  geometry.scale(width / size.x, height / size.y, depth / size.z);
  geometry.translate(x, y, z); geometry.computeVertexNormals();
  return geometry;
}

export function dressTown(town, {add, box, beam, setRoom, setThing}) {
  const {floor, origin} = town;
  const tint = (geometry, colour) => {
    const c = new THREE.Color(colour), data = [];
    for (let i = 0; i < geometry.attributes.position.count; i++) data.push(c.r, c.g, c.b);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data, 3));
    return geometry;
  };
  const panel = (kind, x, y, z, w, h, yaw = 0, colour = 0xffffff) => {
    const g = new THREE.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
    return add(kind, tint(g, colour));
  };
  const tube = (kind, x, y, z, r, h, rt = r) =>
    add(kind, new THREE.CylinderGeometry(rt, r, h, 12, 1, true).translate(x, y, z));
  const tyre = (x, y, z, radius = .47, yaw = 0) => {
    add('black', new THREE.TorusGeometry(radius * .76, radius * .24, 5, 12).rotateY(yaw).translate(x, y, z));
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const g = new THREE.BoxGeometry(.075, .12, .25).rotateZ(-a);
      g.translate(Math.sin(a) * radius, Math.cos(a) * radius, 0).rotateY(yaw).translate(x, y, z);
      add('black', g);
    }
  };
  const drum = (x, y, z, colour = 'rust') => {
    tube(colour, x, y + .46, z, .32, .92);
    for (const dy of [.08, .27, .7, .9]) tube('steel', x, y + dy, z, .335, .035);
    add(colour, new THREE.CircleGeometry(.32, 12).rotateX(-Math.PI / 2).translate(x, y + .92, z));
    tube('black', x + .18, y + .94, z, .05, .035);
  };
  const cloth = (x, y, z, w, h, seed) => {
    const g = new THREE.PlaneGeometry(w, h, 8, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), drop = .5 - py / h;
      p.setXYZ(i, px, py - .08 * Math.sin((px / w + .5) * Math.PI),
        .035 * Math.sin(px * 24 + seed) + .13 * Math.sin(px * 5 + seed) * drop);
    }
    g.computeVertexNormals(); g.translate(x, y, z);
    g.userData.walkThrough = 'hanging washing cloth';
    add('cloth', tint(g, [0xd6d1ba, 0x777b75, 0x7d6858, 0xa3a99a][seed % 4]));
    beam('wood', [x - w / 2, y + h / 2, z], [x - w / 2, y + h / 2 - .11, z], .025);
    beam('wood', [x + w / 2, y + h / 2, z], [x + w / 2, y + h / 2 - .11, z], .025);
  };

  // The cut and rim stay put. A fractured skin projects into the empty rock-foot
  // margin, with horizontal shelves and recessed faces instead of painted bands.
  const ground = (x, z) => scablandsNaturalHeightAt(origin.x + x, origin.z + z) -
    Math.max(town.depthAt(x, z), ratsNestGround(x, z));
  function quarry(a, b, inward) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cols = Math.ceil(length / 2.3);
    const point = (c, across) => [a[0] + (b[0] - a[0]) * c / cols + inward[0] * across,
      a[1] + (b[1] - a[1]) * c / cols + inward[1] * across];
    const height = (c, across) => {
      const [x, z] = point(c, across);
      return Math.max(ground(x, z), scablandsSurfaceHeightAt(origin.x + x, origin.z + z));
    };
    const positions = [], colours = [], indices = [], rings = 14;
    for (let c = 0; c <= cols; c++) {
      const top = height(c, 0), foot = height(c, 8) + .04;
      const upper = foot + (top - foot) * .67 + (noise(c, 2) - .5) * .65;
      const lower = foot + (top - foot) * .32 + (noise(c, 3) - .5) * .55;
      const profile = [[0, top], [1.5, top - .18], [2.15, top - .42],
        [1.86, upper + .35], [2.45, upper], [3.9, upper - .08], [4.25, upper - .34],
        [3.95, lower + .34], [4.5, lower], [6.1, lower - .1], [6.5, lower - .35],
        [6.14, foot + .4], [6.8, foot + .08], [8, foot]];
      for (let r = 0; r < rings; r++) {
        const [across, level] = profile[r];
        const broken = r === 0 || r === rings - 1 ? 0 : (noise(c, Math.floor(r / 4), 51) - .5) * .7;
        const [x, z] = point(c, across + broken);
        positions.push(x, Math.max(level, height(c, across + broken) + (r ? .04 : 0)), z);
        const shade = [3, 7, 11].includes(r) ? .68 : .91 + noise(c, r, 7) * .14;
        const colour = new THREE.Color(0x999284).multiplyScalar(shade);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
    for (let c = 0; c < cols; c++) for (let r = 0; r < rings - 1; r++) {
      const i = c * rings + r, j = i + rings;
      indices.push(i, j, i + 1, j, j + 1, i + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(indices); g.computeVertexNormals(); add('rock', g);
    for (let c = 1; c < cols; c += 4) {
      const reach = 1.2 + noise(c, 9) * 1.5;
      // A broad low fan, then scattered angular blocks, not a necklace of stones.
      const [fx, fz] = point(c, 7.8);
      const fan = new THREE.ConeGeometry(reach, .7, 7).scale(1.6, 1, 1);
      fan.rotateY(Math.atan2(inward[0], inward[1])).translate(fx, ground(fx, fz) + .12, fz);
      add('rock', tint(fan, 0x837b69));
      for (let i = 0; i < 15; i++) {
        const [x, z] = point(c + (noise(c, i) - .5) * reach, 7 + noise(i, c) * 2);
        const radius = .13 + noise(c, i, 4) ** 3 * .92;
        const stone = new THREE.IcosahedronGeometry(radius, 0).scale(1.5, .65, 1.1);
        stone.rotateY(i * 1.7).translate(x, ground(x, z) + radius * .25, z);
        add('rock', tint(stone, [0x8c8778, 0x666258, 0xaaa18d][i % 3]));
      }
    }
  }
  quarry([-55, -80], [175, -80], [0, 1]);
  quarry([-55, 80], [32, 80], [0, -1]);
  quarry([40, 80], [175, 80], [0, -1]);
  quarry([-60, -79], [-60, -55], [1, 0]);
  quarry([-60, 55], [-60, 79], [1, 0]);

  // The Stores are a fence, not a blue building. Lap individual salvaged sheets
  // over the original solids and pin them to visibly separate posts and rails.
  for (const wall of town.solids.filter(row => row.id.startsWith('ratchet/stores-'))) {
    const x = wall.x - origin.x, z = wall.z - origin.z, alongX = wall.halfX > wall.halfZ;
    const length = 2 * (alongX ? wall.halfX : wall.halfZ), bays = Math.ceil(length / 2);
    for (let i = 0; i < bays; i++) {
      const offset = -length / 2 + (i + .5) * length / bays;
      for (const side of [-1, 1]) {
        const px = x + (alongX ? offset : side * .16), pz = z + (alongX ? side * .16 : offset);
        const g = new THREE.PlaneGeometry(length / bays - .035, 2.86 - noise(i, x + z) * .16)
          .rotateY(alongX ? 0 : Math.PI / 2).translate(px, floor + 1.5, pz);
        add('tin', tint(g, [0xa69d86, 0x8c8e83, 0x9a7961, 0xb3b0a2][i % 4]));
      }
    }
    for (let offset = -length / 2; offset <= length / 2 + .01; offset += length / Math.ceil(length / 4)) {
      box('rust', x + (alongX ? offset : 0), floor + 1.64, z + (alongX ? 0 : offset), .18, 3.28, .18);
    }
    for (const up of [.65, 2.55, 3.02]) box('steel', x, floor + up, z,
      alongX ? length : .35, .09, alongX ? .35 : length);
  }
  for (const x of [80.8, 87.2]) box('rust', x, floor + 1.85, 16, .24, 3.7, .32);
  box('rust', 84, floor + 3.65, 16, 6.65, .24, .32);
  // Both leaves are folded back and padlocked to the fence: the six-metre
  // ground opening remains open all the way through.
  for (const x of [79.35, 88.65]) {
    box('steel', x, floor + 1.45, 15.66, 2.75, 2.85, .09);
    for (const dx of [-1.3, 1.3]) box('rust', x + dx, floor + 1.45, 15.57, .09, 2.85, .09);
    for (const dy of [.12, 2.78]) box('rust', x, floor + dy, 15.57, 2.75, .09, .09);
    beam('rust', [x - 1.25, floor + .15, 15.54], [x + 1.25, floor + 2.75, 15.54], .045);
    const chain = new THREE.TorusGeometry(.13, .023, 5, 10).translate(x, floor + 1.4, 15.48);
    add('steel', chain); box('rust', x, floor + 1.24, 15.44, .18, .22, .1);
  }

  // Door panels, patched window frames, roof seams and end returns give each
  // home a construction history. Keep all of the ground card's ways clear.
  for (const row of town.buildings) {
    if (row.existing) continue;
    setRoom(row);
    const [x, z] = row.at, [w, d, h] = row.size, y = row.floor, bus = isTownBus(row);
    const obstructs = (side, offset, half = .15) => row.ways?.some(way => way.side === side && Math.abs(way.offset - offset) < way.width / 2 + half);
    // Frame the actual holes, including the shed's broad open end. The lintel
    // is above the hole, and the jambs sit beyond its sides.
    for (const way of row.ways ?? []) {
      if (!['north', 'south', 'east', 'west'].includes(way.side)) continue;
      const across = ['east', 'west'].includes(way.side), sign = ['north', 'west'].includes(way.side) ? -1 : 1;
      const at = (offset, up) => [x + (across ? sign * (w / 2 + .16) : offset), y + up,
        z + (across ? offset : sign * (d / 2 + .16))];
      for (const edge of [-1, 1]) beam('rust', at(way.offset + edge * (way.width / 2 + .1), way.bottom),
        at(way.offset + edge * (way.width / 2 + .1), way.top + .15), .065);
      beam('steel', at(way.offset - way.width / 2 - .2, way.top + .15), at(way.offset + way.width / 2 + .2, way.top + .15), .08);
    }
    // Continuous folded fascia makes the old roof edge readable; no raised
    // parapet or geometry over the roof walks, hatches or bridge mouths.
    for (const side of row.id === 'ratchet/buggy-line' ? [] : [-1, 1]) {
      box('rust', x, y + h - .12, z + side * (d / 2 + .12), w + .22, .2, .1);
      box('steel', x + side * (w / 2 + .1), y + h - .12, z, .1, .2, d + .22);
    }
    if (row.style === 'block') {
      // Individual concrete courses cover only closed wall portions. Each small
      // block is inset from its neighbours, leaving dark mortar joints visible.
      for (const face of ['north', 'south', 'west', 'east']) {
        const across = face === 'west' || face === 'east', sign = ['north', 'west'].includes(face) ? -1 : 1;
        const length = across ? d : w;
        for (let course = 0; course < 8; course++) for (let at = -length / 2 + .4 + (course % 2) * .42; at < length / 2 - .25; at += .84) {
          if (obstructs(face, at, .44)) continue;
          const g = new THREE.BoxGeometry(.8, .4, .1).rotateY(across ? Math.PI / 2 : 0)
            .translate(x + (across ? sign * (w / 2 + .07) : at), y + .24 + course * .43,
              z + (across ? at : sign * (d / 2 + .07)));
          add('block', tint(g, [0xc5bda9, 0xa39d90, 0xb6b0a1][Math.floor(noise(at, course) * 3)]));
        }
      }
      // Louvered vent cheeks leave the original central hatch unobstructed.
      for (const dx of [-1.16, 1.16]) for (let i = 0; i < 4; i++)
        box('steel', x + dx, y + h + .18 + i * .16, z, .14, .06, 2.3);
    }
    if (row.id === 'ratchet/show-night-box') {
      // Container corner castings, ribs and two door leaves parked beside the
      // north opening. Lock rods and hinges read as steel container fittings.
      for (const dx of [-w / 2 + .15, w / 2 - .15]) for (const dz of [-d / 2, d / 2]) {
        box('steel', x + dx, y + h / 2, z + dz, .25, h, .28);
        for (const up of [.2, h - .2]) box('black', x + dx, y + up, z + dz - .15, .1, .12, .03);
      }
      for (const side of [-1, 1]) {
        const dx = side * 2.4;
        box('steel', x + dx, y + 1.37, z - d / 2 - .2, 1.55, 2.68, .1);
        for (const rod of [-.48, .48]) {
          beam('rust', [x + dx + rod, y + .14, z - d / 2 - .31], [x + dx + rod, y + 2.62, z - d / 2 - .31], .025);
          box('steel', x + dx + rod - .09, y + 1.15, z - d / 2 - .35, .22, .06, .09);
        }
      }
    }
    if (row.id === 'ratchet/buggy-line') {
      setRoom(row, 'roof');
      // One continuous pitch, including the entrance overhang. There is no
      // authored hatch or roof bridge here. All four wall openings stay clear.
      const {ridge, eave, west:startX, east:endX, halfZ:reach} = buggyLineRoof(row);
      for (const side of [-1, 1]) {
        const count = Math.ceil((endX - startX) / 1.8), step = (endX - startX) / count;
        for (let i = 0; i < count; i++) {
          const a = startX + i * step, b = a + step;
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute([
            a, ridge, z, b, ridge, z, a, eave, z + side * reach, b, eave, z + side * reach], 3));
          g.setIndex(side > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]);
          g.computeVertexNormals(); add('tin', tint(g, [0x9d9e8f, 0x8c8e80, 0xa6a394][i % 3]));
          beam('rust', [a, ridge + .02, z], [a, eave + .02, z + side * reach], .025);
        }
        beam('rust', [startX, eave, z + side * reach], [endX, eave, z + side * reach], .09);
      }
      beam('steel', [startX, ridge + .03, z], [endX, ridge + .03, z], .09);
      for (const px of [startX + .3, x - 8, x, x + 8, endX - .1]) {
        beam('rust', [px, eave - .12, z - d / 2 - 1], [px, eave - .12, z + d / 2 + 1], .085);
        for (const side of [-1, 1]) {
          beam('rust', [px, ridge - .1, z], [px, eave - .12, z + side * (d / 2 + 1)], .075);
          beam('steel', [px, eave - .12, z], [px, (ridge + eave) / 2 - .1, z + side * d / 4], .055);
        }
        beam('steel', [px, eave - .12, z], [px, ridge - .1, z], .065);
      }
    }
    setRoom(row);
    for (const side of [-1, 1]) {
      const face = side < 0 ? 'north' : 'south';
      for (let dx = -w / 2 + .15; dx < w / 2; dx += 3.1) {
        if (obstructs(face, dx)) continue;
        box('rust', x + dx, y + h / 2, z + side * (d / 2 + .18), .045, h - .12, .045);
      }
    }
    // Separate lapped sheets, with torn lower edges and old paint, sit over
    // the unchanged shell. Keep every authored doorway and window clear.
    if (!bus && !['block', 'doors', 'fence'].includes(row.style)) {
      for (const side of [-1, 1]) {
        const face = side < 0 ? 'north' : 'south';
        for (let dx = -w / 2 + .65, i = 0; dx < w / 2; dx += 1.28, i++) {
          if (obstructs(face, dx, .7)) continue;
          const tall = h - .18 - noise(i, x) * .23;
          const sheet = new THREE.PlaneGeometry(1.25, tall, 2, 3);
          const p = sheet.attributes.position;
          for (let j = 0; j < p.count; j++) p.setZ(j, .035 * Math.sin(j * 5 + i));
          sheet.rotateY(side < 0 ? Math.PI : 0).translate(x + dx, y + h - tall / 2, z + side * (d / 2 + .16));
          add('tin', tint(sheet, [0xc0b9a6, 0x817b6c, 0xabb2ac, 0x9e7961][i % 4]));
          if (i % 3 === 0) {
            panel('rust', x + dx + .2, y + h * .55, z + side * (d / 2 + .22), .14, h * .7, 0, 0x827361);
            panel('tin', x + dx, y + 1.2, z + side * (d / 2 + .24), .77, .82, 0, 0x67594b);
          }
        }
        // Falling roofs at the perimeter: the original roof remains the walk.
        // Segment the eaves at doors and ladder approaches instead of hiding them.
        for (let dx = -w / 2 + 1; dx < w / 2; dx += 2) {
          if (obstructs(face, dx, 1.1) || (!row.room && side > 0 && Math.abs(dx) < 2)) continue;
          const reach = row.style === 'lean-to' ? 2.2 : 1.35;
          const roof = new THREE.PlaneGeometry(2.06, reach, 2, 2);
          roof.rotateX(-Math.PI / 2 + side * .28).translate(x + dx, y + h - .19, z + side * (d / 2 + reach / 2 - .1));
          add('tin', tint(roof, noise(dx, z) > .5 ? 0xb2ac9e : 0x7d7162));
          if (Math.round(dx) % 3 === 0) beam('wood', [x + dx, y, z + side * (d / 2 + reach - .25)],
            [x + dx, y + h - .35, z + side * (d / 2 + reach - .25)], .065);
        }
      }
    }
    if (!bus && !['block', 'doors', 'fence', 'stalls'].includes(row.style) && row.id !== 'ratchet/buggy-line') {
      // A pitched, patched north roof wing. The centre and south edge remain
      // open for the original roof walk and ladders. End bays stop at openings.
      const ridgeZ = z - d / 2 + .55, ridgeY = y + h + .72;
      for (let dx = -w / 2 + .9, i = 0; dx < w / 2 - .4; dx += 1.75, i++) {
        if (row.ways?.some(way => way.side === 'roof' && Math.abs(dx - way.x) < way.width / 2 + 1.2)) continue;
        if (town.platforms.some(p => !p.roof && Math.abs(p.y - y - h) < 1
          && Math.abs(p.x - origin.x - x - dx) < p.halfX + .92
          && p.z - origin.z + p.halfZ > z - d / 2 - .8
          && p.z - origin.z - p.halfZ < z - d / 2 + 1.65)) continue;
        for (const end of [[z - d / 2 - .8, y + h - .18], [z - d / 2 + 1.65, y + h + .02]]) {
          const points = [[x + dx - .89, end[1], end[0]], [x + dx + .85, end[1] + .025 * Math.sin(i), end[0]],
            [x + dx - .89, ridgeY, ridgeZ], [x + dx + .85, ridgeY, ridgeZ]];
          const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
          roof.setIndex([0, 1, 2, 1, 3, 2]); roof.computeVertexNormals();
          add('tin', tint(roof, [0xaaa99e, 0x898578, 0xb4ada0][i % 3]));
        }
      }
    }
    // Roof patches are clipped away from the authored hatches.
    for (let i = 0; row.id !== 'ratchet/buggy-line' && i < Math.floor(w / 3); i++) {
      const dx = -w / 2 + 1.4 + i * 3;
      if (row.ways?.some(way => way.side === 'roof' && Math.abs(dx - way.x) < way.width / 2 + 1.2)) continue;
      const patch = new THREE.PlaneGeometry(1.4 + noise(i, x), Math.min(d - .5, 3.5));
      patch.rotateX(-Math.PI / 2).rotateY(.025 * Math.sin(i * 9)).translate(x + dx, y + h + .025, z);
      add('tin', tint(patch, i % 3 === 0 ? 0x817669 : 0xb2b8b5));
    }
    if (bus) {
      // A rounded cab is at the east end, away from Nan's west opening.
      // Its lower apron, windscreen, grille and lamps make the bus readable.
      const front = x + w / 2;
      const cab = new THREE.Shape();
      cab.moveTo(-d / 2 + .2, .25); cab.lineTo(d / 2 - .2, .25);
      cab.quadraticCurveTo(d / 2 + .05, .6, d / 2 - .05, 1.5);
      cab.lineTo(d / 2 - .25, 2.95); cab.quadraticCurveTo(0, 3.5, -d / 2 + .25, 2.95);
      cab.lineTo(-d / 2 + .05, 1.5); cab.quadraticCurveTo(-d / 2 - .05, .6, -d / 2 + .2, .25);
      const nose = new THREE.ExtrudeGeometry(cab, {depth: .62, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 2, curveSegments: 6});
      nose.rotateY(Math.PI / 2).translate(front + .05, y, z); add('steel', tint(nose, 0xb7b6a0));
      // Windscreen rubber and the battered lower nose give the cab depth.
      for (const dy of [1.92, 3.08]) box('black', front + .83, y + dy, z, .055, .07, d * .91);
      box('black', front + .84, y + 2.5, z, .06, 1.15, .07);
      for (const side of [-1, 1]) {
        panel('glass', front + .81, y + 2.5, z + side * d * .23, d * .4, 1.04, Math.PI / 2);
        beam('black', [front + .84, y + 2.03, z + side * .2], [front + .84, y + 2.45, z + side * .85], .018);
        add('glass', new THREE.CircleGeometry(.15, 12).rotateY(Math.PI / 2).translate(front + .82, y + .85, z + side * d * .34));
        beam('rust', [front + .35, y + 2.6, z + side * d / 2], [front + .45, y + 2.65, z + side * (d / 2 + .4)], .025);
        box('black', front + .45, y + 2.65, z + side * (d / 2 + .4), .12, .3, .2);
      }
      for (let i = 0; i < 6; i++) box('black', front + .82, y + .58 + i * .12, z, .04, .04, 1.5);
      box('rust', front + .85, y + .37, z, .2, .16, d - .1);
      // The curved roof shoulders leave the central roof walk uncovered.
      for (const side of [-1, 1]) {
        for (let dx = -w / 2; dx < w / 2; dx += 1) {
          const capZ = z + side * (d / 2 - .38);
          if (town.platforms.some(p => !p.roof && Math.abs(p.y - y - h) < .75
            && Math.abs(p.x - origin.x - x - dx - .5) < p.halfX + .55
            && Math.abs(p.z - origin.z - capZ) < p.halfZ + .5)) continue;
          const cap = new THREE.PlaneGeometry(1.02, .85, 1, 4), p = cap.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const t = p.getY(i) / .85 + .5;
            p.setXYZ(i, p.getX(i) + x + dx + .5, y + h + .2 * Math.sin(t * Math.PI), z + side * (d / 2 - .85 + t * .95));
          }
          cap.computeVertexNormals(); add('steel', cap);
        }
      }
      drum(x - w / 2 + 1.1, y + h + .04, z - 1.7, 'steel');
      tube('rust', x + w / 2 - 1.2, y + h + .65, z - 1.7, .12, 1.3);
      add('rust', new THREE.ConeGeometry(.23, .12, 10).translate(x + w / 2 - 1.2, y + h + 1.35, z - 1.7));
      const tarp = new THREE.PlaneGeometry(2.2, .9, 8, 4), tp = tarp.attributes.position;
      for (let i = 0; i < tp.count; i++) tp.setZ(i, .16 * Math.sin(tp.getX(i) * 2) + .04 * Math.sin(tp.getY(i) * 18));
      tarp.rotateX(-Math.PI / 2).translate(x - 2, y + h + .2, z + 1.65); add('cloth', tint(tarp, 0x63694f));
      // A patched awning on the closed north side; no authored opening here.
      const awning = new THREE.PlaneGeometry(w - 1.2, 2.1, 12, 3);
      awning.rotateX(-Math.PI / 2 - .19).translate(x, y + 2.96, z - d / 2 - .95); add('cloth', tint(awning, 0xbab093));
      for (const dx of [-w / 2 + .6, w / 2 - .6]) beam('rust', [x + dx, y, z - d / 2 - 1.95], [x + dx, y + 2.8, z - d / 2 - 1.95], .035);
      for (const side of [-1, 1]) {
        const face = side < 0 ? 'north' : 'south';
        for (let i = 0; i < 5; i++) {
          const dx = -w / 2 + 1 + i * 1.7;
          if (obstructs(face, dx, .63)) continue;
          panel('glass', x + dx, y + 2.4, z + side * (d / 2 + .125), 1.12, 1.18);
          for (const edge of [-1, 1]) box('steel', x + dx + edge * .59, y + 2.4, z + side * (d / 2 + .165), .055, 1.32, .07);
          for (const dy of [-.65, .65]) box('steel', x + dx, y + 2.4 + dy, z + side * (d / 2 + .165), 1.22, .055, .07);
          panel('cloth', x + dx + .37, y + 2.4, z + side * (d / 2 + .18), .25, .76, 0, 0xb4a695);
          if (i === 1 || (i === 3 && x < 0)) for (const dy of [-.3, .1, .45])
            panel('wood', x + dx, y + 2.4 + dy, z + side * (d / 2 + .2), 1.16, .24, 0, 0xb4a797);

        }
        for (const dx of [-w / 2 + 1.4, w / 2 - 1.4]) {
          // Dark wheel well and raised half-arch; the opaque body stays behind it.
          add('black', new THREE.CircleGeometry(.75, 16, 0, Math.PI).translate(x + dx, y + .53, z + side * (d / 2 + .1)));
          add('rust', new THREE.TorusGeometry(.75, .055, 5, 16, Math.PI).translate(x + dx, y + .53, z + side * (d / 2 + .17)));
          tyre(x + dx, y + .53, z + side * (d / 2 + .19), .57);
          add('steel', new THREE.CircleGeometry(.24, 12).translate(x + dx, y + .53, z + side * (d / 2 + .36)));
        }
        // Broken paint belt in sections, never across the open door.
        for (let dx = -w / 2 + .45; dx < w / 2; dx += .8)
          if (!obstructs(face, dx, .4)) panel('steel', x + dx, y + 1.25, z + side * (d / 2 + .13), .78, .22, 0, 0x7b8177);
      }
      const rearWindow = row.ways?.find(way => way.side === 'west' && way.kind === 'window');
      // The steel strip below Nan's window ends level with its walking sill.
      box('steel', x - w / 2 - .04, y + (rearWindow ? rearWindow.bottom - .12 : .55), z, .12, .18, d - .4);
    }
    if (row.style === 'lean-to' && !bus) {
      for (const side of [-1, 1]) beam('wood', [x - w / 2, y + .15, z + side * d / 2], [x + w / 2, y + h - .15, z + side * d / 2], .055);
    }
    if (row.style === 'doors') {
      // Thirty-eight salvaged doors, plus the three leaves already swung
      // beside the north openings. Paint, dimensions and lean differ per leaf.
      const paint = [0x8a9b8a, 0xbaa681, 0x6b8d91, 0xc2baa3, 0x875f4e, 0x65765b, 0x9b9692];
      function doorLeaf(px, pz, yaw, i, open = false) {
        const width = .72 + noise(i, 2) * .24, height = 2.25 + noise(i, 3) * .52;
        const lean = (noise(i, 5) - .5) * .1;
        const put = (kind, g, colour) => {
          g.rotateZ(lean).rotateY(yaw).translate(px, y + .08, pz);
          add(kind, tint(g, colour));
        };
        put('wood', new THREE.BoxGeometry(width, height, .075).translate(0, height / 2, 0), paint[i % paint.length]);
        for (const level of [.65, 1.7]) {
          put('wood', new THREE.BoxGeometry(width - .18, .7, .025).translate(0, level, .055), paint[(i + 2) % paint.length]);
          for (const dx of [-width / 2 + .06, width / 2 - .06])
            put('wood', new THREE.BoxGeometry(.045, height - .08, .045).translate(dx, height / 2, .06), 0xb3a88e);
        }
        for (let chip = 0; chip < 9; chip++) {
          const dx = (noise(chip, i, 9) - .5) * width;
          put('wood', new THREE.PlaneGeometry(.03 + noise(chip, i) * .14, .07 + noise(i, chip) * .35)
            .translate(dx, .15 + noise(chip, i, 5) * (height - .3), .075), 0x514639);
        }
        put('steel', new THREE.SphereGeometry(.045, 6, 4).translate(width * .34, 1.1, .11), 0xb7ab87);
      }
      for (let i = 0; i < 38; i++) {
        const south = i < 19, west = i >= 19 && i < 28, n = south ? i : west ? i - 19 : i - 28;
        doorLeaf(south ? x - 9 + n : x + (west ? -9.61 : 9.61), south ? z + 5.13 : z - 4.5 + n,
          south ? 0 : west ? -Math.PI / 2 : Math.PI / 2, i);
      }
      for (const [i, dx] of [-6, 0, 6].entries()) doorLeaf(x + dx + 1.1, z - 5.65, Math.PI / 2, i + 38, true);
      // Porch canopy and posts stand between, never in front of, the entrances.
      const porch = new THREE.PlaneGeometry(w + .6, 2.4, 10, 2).rotateX(-Math.PI / 2 - .13).translate(x, y + 3.15, z - d / 2 - 1);
      add('tin', tint(porch, 0x7d867c));
      for (const dx of [-9.6, -3, 3, 9.6]) beam('wood', [x + dx, y, z - d / 2 - 2], [x + dx, y + 3, z - d / 2 - 2], .08);
      setThing(row, 'whistler');
      // Whistler: steel turntable, fork, breech, ribbed air receiver and long horn.
      add('steel', new THREE.CylinderGeometry(1.25, 1.25, .22, 24).translate(x, y + h + .18, z));
      add('rust', new THREE.TorusGeometry(1.15, .07, 6, 24).rotateX(Math.PI / 2).translate(x, y + h + .31, z));
      for (const dx of [-.48, .48]) box('rust', x + dx, y + h + .75, z, .16, 1.15, .6);
      const horn = new THREE.CylinderGeometry(.48, .13, 3.1, 16, 1, true).rotateX(Math.PI / 2).translate(x, y + h + 1.2, z - 1.15);
      add('steel', horn);
      add('black', new THREE.CircleGeometry(.43, 16).translate(x, y + h + 1.2, z - 2.69));
      tube('rust', x + .9, y + h + .6, z + .8, .32, 1.1);
      for (let dy = .18; dy < 1; dy += .14) tube('steel', x + .9, y + h + dy, z + .8, .35, .035);
      setThing(null);
    }
  }

  setRoom(null);
  // Washing lines sag between real posts; cloth carries folds, hems and pegs.
  for (const [ax, az, bx, bz] of [[27, -53, 40, -53], [64, -48, 85, -48], [-38, -58, -14, -58]]) {
    for (const [x, z] of [[ax, az], [bx, bz]]) beam('wood', [x, floor, z], [x, floor + 2.6, z], .065);
    let previous = [ax, floor + 2.5, az];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, next = [ax + (bx - ax) * t, floor + 2.5 - .3 * Math.sin(t * Math.PI), az + (bz - az) * t];
      beam('black', previous, next, .012); previous = next;
    }
    for (let i = 0; i < 5; i++) {
      const t = (i + 1) / 6;
      cloth(ax + (bx - ax) * t, floor + 1.85 - .3 * Math.sin(t * Math.PI), az, .85 + .12 * (i % 2), 1.2, i);
    }
  }
  // Tubs and baskets stand against the wash-house's unbroken north wall.
  for (const x of [46, 49, 52]) {
    setThing(town.rooms.find(row => row.id === 'ratchet/wash-house'), 'tub-' + (1 + (x - 46) / 3));
    tube('steel', x, floor + .38, -63, .58, .68, .67);
    add('black', new THREE.CircleGeometry(.52, 12).rotateX(-Math.PI / 2).translate(x, floor + .13, -63));
  }
  setThing(null);
  for (let x = 60; x <= 69; x += .45) for (const z of [-67, -58]) beam('rust', [x, floor + .05, z], [x, floor + 1.5, z], .009);
  for (const x of [60, 69]) for (let z = -67; z < -58; z += .45) {
    // The west gate stands open against its post so the keeper can enter.
    const gate = x === 60 && z >= -63.5 && z < -61.5;
    const px = gate ? x - (z + 63.5) : x, pz = gate ? -63.5 : z;
    beam('rust', [px, floor + .05, pz], [px, floor + 1.5, pz], .009);
    if (gate) for (const up of [.15, 1.4]) beam('rust', [px, floor + up, pz], [x, floor + up, pz], .012);
  }

  // Six half-built buggies sit *inside* the line, between its three doors.
  for (let i = 0; i < 6; i++) {
    setThing(town.rooms.find(row => row.id === 'ratchet/buggy-line'), 'buggy-' + (i + 1));
    const x = 122 + i * 5.1, z = -60, y = floor + .65;
    for (const side of [-1, 1]) {
      beam('steel', [x + side * .67, y, z - 1.6], [x + side * .67, y, z + 1.6], .065);
      beam('rust', [x + side * .67, y, z - .8], [x + side * .6, y + 1.25, z - .6], .055);
      beam('rust', [x + side * .6, y + 1.25, z - .6], [x + side * .67, y + .45, z + 1], .055);
      if (i % 3 !== 2) for (const dz of [-1.1, 1.1]) tyre(x + side * .84, floor + .45, z + dz, .45, Math.PI / 2);
    }
    for (const dz of [-1.15, 1.15]) beam('steel', [x - .9, y, z + dz], [x + .9, y, z + dz], .07);
    beam('rust', [x - .6, y + 1.25, z - .6], [x + .6, y + 1.25, z - .6], .055);
    box('black', x, y + .2, z - .5, .65, .3, .65);
    if (i % 2 === 0) {
      box('steel', x, y + .35, z + 1, .67, .5, .5);
      for (let j = 0; j < 4; j++) box('black', x, y + .55, z + .8 + j * .12, .73, .035, .05);
    }
  }
  setThing(null);
  for (const x of [146.3, 149, 153, 155]) for (let i = 0; i < 4; i++) {
    setThing(town.rooms.find(row => row.id === 'ratchet/tyre-shop'), 'tyre-stack-' + [146.3, 149, 153, 155].indexOf(x));
    const g = new THREE.TorusGeometry(.38, .13, 5, 12).rotateX(Math.PI / 2).translate(x, floor + .15 + i * .25, -39);
    add('black', g);
  }
  setThing(null);
  for (let i = 0; i < 10; i++) drum(154 + i % 5 * 2.3, floor, -72 + Math.floor(i / 5) * 2);
  for (let i = 0; i < 26; i++) {
    const x = 98 + noise(i, 1) * 7, z = -56 + noise(i, 2) * 5;
    const g = new THREE.BoxGeometry(.25 + noise(i, 5) * 1.8, .05, .5 + noise(i, 8));
    g.rotateX(noise(i, 3) * .7).rotateZ(noise(i, 4) * .8).rotateY(i * .7).translate(x, floor + .4 + noise(i, 7) * 1.5, z);
    add(i % 2 ? 'rust' : 'steel', g);
  }
  // Lattice braces and counterweight replace the Hook's bare pole silhouette.
  for (const side of [-1, 1]) {
    beam('rust', [167 + side * .55, floor, -59], [167 + side * .42, floor + 11.8, -59], .08);
    for (let i = 0; i < 8; i++) beam('steel', [166.45, floor + i * 1.4, -59 + side * .28], [167.55, floor + i * 1.4 + 1.4, -59 + side * .28], .045);
    beam('steel', [167, floor + 11.8, -59 + side * .3], [157, floor + 10.8, -59 + side * .3], .065);
    beam('steel', [167, floor + 10.8, -59 + side * .3], [157, floor + 10.8, -59 + side * .3], .065);
  }
  for (let i = 0; i < 10; i++) beam('rust', [157 + i, floor + 10.8, -59], [158 + i, floor + 10.8 + (i + 1) / 10, -59], .045);
  box('block', 169, floor + 10.5, -59, 2.2, 1.6, 1.8);
  for (const dz of [-1.1, 1.1]) beam('black', [158, floor + 4.3, -59], [158, floor + 3.2, -59 + dz], .025);

  // Three lamp cages on the post. Opaque glass, no emissive or point light.
  for (let i = -1; i <= 1; i++) {
    const x = 103 + i * .5;
    panel('glass', x, floor + 5.4, -10.17, .22, .4);
    for (const dx of [-.13, .13]) beam('rust', [x + dx, floor + 5.1, -10.18], [x + dx, floor + 5.7, -10.18], .018);
    box('rust', x, floor + 5.74, -10, .42, .08, .42);
  }
  beam('black', [103.45, floor + .9, -10], [103.45, floor + 4.2, -10], .016);
  // Market stock is illustrative only: no inventory or trade is created here.
  for (let i = 0; i < 8; i++) {
    const x = 83 + i * 6;
    for (let j = 0; j < 4; j++) {
      if (i % 3 === 0) tube('glass', x - 1.5 + j * .5, floor + 1.8, -9, .09, .35, .035);
      else if (i % 3 === 1) box('wood', x - 1.7 + j * .8, floor + 1.75, -9, .66, .25, .6);
      else beam('steel', [x - 1.7 + j * .7, floor + 1.7, -9.3], [x - 1.3 + j * .7, floor + 1.74, -8.7], .035);
    }
  }
  for (const x of [38, 49, 60]) {
    drum(x + 2.2, floor, -7);
    box('wood', x - 1, floor + .35, -6, 1.2, .7, .8);
    for (let i = 0; i < 4; i++) box('rust', x - 1, floor + .15 + i * .15, -6.41, 1.24, .025, .03);
  }
  // Bar yard, iron door leaves parked to the side, and powder-house vent lip.
  for (const z of [-10, -20]) {
    box('wood', 163, floor + .85, z, 3, .12, 1.2);
    for (const dx of [-1.15, 1.15]) box('steel', 163 + dx, floor + .43, z, .07, .8, .9);
  }
  setRoom(town.rooms.find(row => row.id === 'ratchet/flat-tyre'), 'ceiling', floor + 4);
  for (const x of [156, 160, 164]) {
    const cot = (x - 156) / 4, deck = floor + 4;
    setThing(town.rooms.find(row => row.id === 'ratchet/flat-tyre'), 'cot-' + (1 + cot));
    for (const dx of [-.78, .78]) {
      beam('steel', [x + dx, deck + .36, -21.45], [x + dx, deck + .36, -18.55], .045);
      for (const z of [-21.4, -18.6]) beam('rust', [x + dx, deck + .04, z], [x + dx, deck + (z < -20 ? .88 : .58), z], .04);
    }
    for (const z of [-21.4, -18.6]) beam('steel', [x - .78, deck + .57, z], [x + .78, deck + .57, z], .04);
    beam('steel', [x - .78, deck + .86, -21.4], [x + .78, deck + .86, -21.4], .04);
    add('cloth', tint(new THREE.BoxGeometry(1.47, .17, 2.75).translate(x, deck + .43, -20), 0xb3aa91));
    add('cloth', tint(new THREE.SphereGeometry(1, 12, 8).scale(.53, .12, .3).translate(x, deck + .59, -21), 0xc5beab));
    const blanket = new THREE.PlaneGeometry(1.85, 1.98, 16, 14), p = blanket.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), edge = Math.max(0, Math.abs(u) - .69);
      p.setXYZ(i, x + u, deck + .54 - edge * 1.6 + .022 * Math.sin(v * 15 + cot) + .014 * Math.sin(u * 17), -19.57 + v);
    }
    blanket.computeVertexNormals(); add('cloth', tint(blanket, [0x718179, 0xa29470, 0x817384][cot]));
    for (const dz of [-.78, -.68]) beam('cloth', [x - .66, deck + .565, -19.57 + dz], [x + .66, deck + .565, -19.57 + dz], .017);
  }
  setThing(null);
  setRoom(null);
  panel('steel', 55.05, floor + 1.35, 40.3, 1.5, 2.65, Math.PI / 2, 0x665f51);
  box('steel', 55.04, floor + 1.2, 39.65, .13, .17, .2);
  setRoom(town.rooms.find(row => row.id === 'ratchet/armoury'), 'roof');
  for (const x of [52.98, 55.02]) box('steel', x, floor + 3.77, 47, .12, .35, 2.1);
  for (const z of [45.98, 48.02]) box('steel', 54, floor + 3.77, z, 2.1, .35, .12);

  setRoom(null);

  // One atlas, one draw for hand-painted signs. No new downloaded asset.
  let signs = null;
  const labels = ['THE FLAT TYRE', 'MAGPIE', 'BUGGY LINE', 'TYRES', 'TAPPET', 'COUNTING HOUSE', 'SHOW NIGHT', 'WASH HOUSE',
    '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', 'NAN', 'DEN', 'STORES', 'SUMP', 'CHAIN', 'TOOLS', 'FUEL', 'HENS', 'SCRAP',
    'DO NOT RAID. IT BITES', 'MARKET', 'MARKET  ➜', 'TAGS'];
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = labels.length * 64;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < labels.length; i++) {
      const y = i * 64; ctx.fillStyle = i === 6 ? '#515b59' : '#726455'; ctx.fillRect(0, y, 1024, 64);
      for (let j = 0; j < 420; j++) {
        ctx.fillStyle = j % 2 ? 'rgba(18,17,15,.16)' : 'rgba(191,178,150,.11)';
        ctx.fillRect(noise(j, i) * 1024, y + noise(j, i + 21) * 64, 1 + noise(j, 13) * 30, 1.5);
      }
      ctx.font = 'bold 41px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (i >= 28) {
        ctx.fillStyle = i === 30 ? '#363c38' : '#39544e'; ctx.fillRect(0, y + 3, 1024, 58);
        ctx.fillStyle = '#e5d3a7'; ctx.font = 'bold 49px sans-serif';
        ctx.save(); ctx.translate(512, y + 32);
        ctx.scale(885 / ctx.measureText(labels[i]).width, 1); ctx.fillText(labels[i], 0, 0); ctx.restore();
        for (let chip = 0; chip < 140; chip++) {
          ctx.fillStyle = 'rgba(58,42,32,.42)';
          ctx.fillRect(1024 * noise(chip, i), y + 64 * noise(chip, 26), 2 + 10 * noise(chip, 45), 1.3);
        }
      } else {ctx.fillStyle = '#d4c8aa'; ctx.fillText(labels[i], 512, y + 33);}
    }
    signs = new THREE.CanvasTexture(canvas); signs.colorSpace = THREE.SRGBColorSpace;
    signs.anisotropy = 8;
  }
  function sign(index, x, y, z, w, yaw = 0, h = .56) {
    setRoom(town.rooms.find(row => Math.abs(x - row.at[0]) <= row.size[0] / 2 + .5 &&
      Math.abs(z - row.at[1]) <= row.size[1] / 2 + .5));
    add('wood', new THREE.BoxGeometry(w + .12, h + .12, .12).rotateY(yaw).translate(x, y, z));
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (index + 1 - uv.getY(i)) / labels.length);
    g.rotateY(yaw).translate(x + Math.sin(yaw) * .067, y, z + Math.cos(yaw) * .067); add('sign', g);
    setRoom(null);
  }
  sign(0, 151.85, floor + 3.1, -16, 5.8, -Math.PI / 2);
  sign(1, 72, floor + 3.12, -7.12, 4.5, Math.PI);
  sign(2, 135, floor + 4.4, -49.85, 5.7);
  sign(3, 151, floor + 3.12, -30.85, 3.8);
  sign(4, 113, floor + 3.12, -31.85, 3.1);
  sign(5, 87.85, floor + 3.12, 29, 4, -Math.PI / 2);
  sign(6, 81, floor + 3.15, 44.35, 5, Math.PI);
  sign(7, 50, floor + 3.12, -55.35, 4.6);
  setThing(town.rooms.find(row => row.id === 'ratchet/rattlings-den'), 'tower-warning');
  sign(27, 58.5, floor + 4.05, -42.27, 3.8);
  setThing(null);
  for (const row of town.buildings) {
    let index = -1;
    const id = row.id.slice(8), home = /^home-(\d+)$/.exec(id);
    if (home) index = 7 + Number(home[1]);
    else index = {'nan-bus': 18, 'rattlings-den': 19, 'loot-store': 20, 'sump-shack': 21,
      'chain-hut': 22, 'tool-lean-to': 23, 'fuel-dump': 24, 'hen-house': 25, 'scrap-shed': 26}[id] ?? -1;
    if (index < 0) continue;
    const [x, z] = row.at, [w, d, h] = row.size;
    sign(index, x - w / 2 + 1.2, row.floor + h - .55, z + d / 2 + .19, 1.1);
  }
  // Fire barrels reuse the same metal batches. Flames and local lighting are
  // added by the look builder; these locations never become world objects.
  const fires = WALL_TOWN_FIRES.map(({x, z, naturalGround}) => ({x, z, y: naturalGround ? ground(x, z) : floor}));
  for (const fire of fires) {
    tube('rust', fire.x, fire.y + .48, fire.z, .38, .95);
    for (const dy of [.08, .25, .76, .94]) tube('black', fire.x, fire.y + dy, fire.z, .395, .045);
    add('black', new THREE.CircleGeometry(.36, 12).rotateX(-Math.PI / 2).translate(fire.x, fire.y + .8, fire.z));
  }
  // Faux panes lie on closed wall portions, never across a traversable window.
  const windows = [{x: 151.82, y: floor + 2, z: -21.5, yaw: -Math.PI / 2, band: true},
    {x: 151.82, y: floor + 2, z: -11, yaw: -Math.PI / 2, band: true},
    // The Rows camera sees the north faces. Round 2 put these on the far side.
    {x: 32.7, y: floor + 2.4, z: -42.72, yaw: Math.PI, dark: true},
    {x: 35.7, y: floor + 2.4, z: -30.72, yaw: Math.PI},
    {x: 63.7, y: floor + 2.4, z: -30.72, yaw: Math.PI},
    {x: 135, y: floor + 10.1, z: 65.82, yaw: Math.PI}];
  for (const pane of windows) {
    panel('black', pane.x, pane.y, pane.z, 1.2, 1.05, pane.yaw);
    for (const side of [-1, 1]) {
      const dx = Math.cos(pane.yaw) * side * .6, dz = -Math.sin(pane.yaw) * side * .6;
      beam('wood', [pane.x + dx, pane.y - .55, pane.z + dz], [pane.x + dx, pane.y + .55, pane.z + dz], .04);
    }
    // A mullion and hanging curtain break the blank luminous rectangle.
    box('wood', pane.x + Math.sin(pane.yaw) * .08, pane.y, pane.z + Math.cos(pane.yaw) * .08, .045, 1.1, .045);
  }
  // Dunk's fixed lamp stands beside his authored chair spot, leaving his body
  // and hand-held lamp to PEOPLE. Cage joins existing batches; bulb joins panes.
  const lamp = {x: 52.6, y: floor + 1.25, z: 39, yaw: Math.PI, dark: true, w: .14, h: .25, lamp: true};
  box('wood', lamp.x, floor + .75, lamp.z, .45, .07, .45);
  for (const dx of [-.17, .17]) box('wood', lamp.x + dx, floor + .37, lamp.z, .06, .74, .3);
  for (const up of [-.18, .19]) add('rust', new THREE.CylinderGeometry(.18, .2, .065, 10).translate(lamp.x, lamp.y + up, lamp.z));
  for (const dx of [-.14, .14]) beam('steel', [lamp.x + dx, lamp.y - .18, lamp.z], [lamp.x + dx, lamp.y + .22, lamp.z], .018);
  add('rust', new THREE.TorusGeometry(.13, .015, 5, 12, Math.PI).translate(lamp.x, lamp.y + .26, lamp.z));
  // WALL-ASKS-LOOK: the lamp stands on a small slatted crate on its stand, its foot on the crate's lid. The stand and
  // the cage above are walking outlines and keep their places; the crate is walked through (walk-solids is not here).
  {
    const low = floor + .785, high = lamp.y - .2125, crate = [];
    const slat = (cx, cy, cz, w, h, d, colour) => crate.push(tint(new THREE.BoxGeometry(w, h, d).translate(cx, cy, cz), colour));
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      const y = low + .02 + (i + .5) * (high - low - .04) / 3;
      slat(lamp.x, y, lamp.z + side * .155, .32, .06, .02, i % 2 ? 0x8a7458 : 0x9c8664);
      slat(lamp.x + side * .155, y, lamp.z, .02, .06, .28, i % 2 ? 0x9c8664 : 0x8a7458);
    }
    for (const dx of [-.15, .15]) for (const dz of [-.15, .15]) slat(lamp.x + dx, (low + high) / 2, lamp.z + dz, .035, high - low, .035, 0x6f5a44);
    for (let i = 0; i < 4; i++) slat(lamp.x - .12 + i * .08, high - .01, lamp.z, .072, .02, .34, i % 2 ? 0xa18b6a : 0x8f7a5c);
    slat(lamp.x, low + .01, lamp.z, .32, .02, .32, 0x6f5a44);
    for (const geometry of crate) {
      geometry.userData.walkThrough = 'the lamp\'s crate on its stand';
      add('wood', geometry);
    }
  }
  windows.push(lamp);
  const gateLatch = dressWayIn(town, {add, box, beam, tint, tube, tyre, ground, sign, windows});
  dressRooms(town, {add, box, beam, setRoom, setThing, tint, panel, tube, tyre, cloth});
  return {signs, fires, windows, gateLatch};
}

// These names belong to the drawing, not to inventory. WALL-KEPT can later
// address the merged ranges without guessing a mesh index or a world position.
function dressRooms(town, {add, box, beam, setRoom, setThing, tint, panel, tube, tyre, cloth}) {
  let room, x, y, z;
  const object = (name, draw) => { setThing(room, name); draw(); setThing(null); };
  const cuboid = (kind, px, py, pz, w, h, d, colour = 0xffffff) =>
    add(kind, tint(new THREE.BoxGeometry(w, h, d).translate(x + px, y + py, z + pz), colour));
  const line = (kind, a, b, r = .025) => beam(kind, [x + a[0], y + a[1], z + a[2]], [x + b[0], y + b[1], z + b[2]], r);
  const ring = (kind, px, py, pz, r, thick = .025, flat = false) => {
    const g = new THREE.TorusGeometry(r, thick, 5, 16);
    if (flat) g.rotateX(Math.PI / 2);
    add(kind, g.translate(x + px, y + py, z + pz));
  };
  const table = (px, pz, w = 2, d = 1, h = .9) => {
    for (let i = 0; i < 4; i++) cuboid('wood', px, h, pz - d / 2 + (i + .5) * d / 4, w, .09, d / 4 - .015, 0xb9aa91);
    for (const dx of [-w / 2 + .12, w / 2 - .12]) for (const dz of [-d / 2 + .1, d / 2 - .1]) {
      line('rust', [px + dx, .05, pz + dz], [px + dx * .9, h, pz + dz], .035);
    }
    line('rust', [px - w / 2 + .12, .3, pz], [px + w / 2 - .12, .3, pz], .035);
  };
  const key = (px, py, pz) => {
    line('rust', [px, py + .14, pz - .11], [px, py + .14, pz + .06], .02);
    ring('steel', px, py, pz + .03, .09, .022);
    line('steel', [px, py - .08, pz + .03], [px, py - .33, pz + .03], .024);
    for (const dy of [-.25, -.32]) line('steel', [px, py + dy, pz + .03], [px + .1, py + dy, pz + .03], .022);
  };
  const book = (px, py, pz, colour = 0x69736a, open = false) => {
    cuboid('cloth', px, py, pz, open ? .92 : .52, .07, .68, colour);
    cuboid('cloth', px, py + .055, pz, open ? .85 : .47, .055, .62, 0xd4c9a8);
    for (let i = 0; i < 7; i++) for (const side of open ? [-1, 1] : [0])
      cuboid('black', px + side * .22, py + .085, pz - .24 + i * .075, open ? .27 : .32, .003, .008);
    if (open) cuboid('wood', px, py + .09, pz, .022, .01, .61);
  };
  const crate = (name, px, py, pz, mark = 0, w = 1.15, d = .85) => object(name, () => {
    // Stable object identity varies wear even within one four-crate stack.
    const seed = [...room.id + '/' + name].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0) | 0, 7);
    const wear = i => noise(i, mark, seed);
    const wood = [0xa2947b, 0xc3b59b, 0x94866f, 0xb2a48c, 0x887c68];
    for (let i = 0; i < 4; i++) {
      const h = py + .09 + i * .16;
      for (const side of [-1, 1]) {
        cuboid('wood', px, h, pz + side * d / 2, w, .145, .055, wood[Math.floor(wear(i + side * 13) * wood.length)]);
        cuboid('wood', px + side * w / 2, h, pz, .055, .145, d, wood[Math.floor(wear(i + side * 23) * wood.length)]);
      }
      cuboid('wood', px - w / 2 + (i + .5) * w / 4, py + .66, pz, w / 4 - .018, .055, d, wood[Math.floor(wear(i + 37) * wood.length)]);
    }
    for (const dx of [-w * .35, w * .35]) {
      cuboid('wood', px + dx, py + .34, pz + d / 2 + .04, .1, .68, .04, 0x8a7d67);
      for (const dy of [.08, .57]) cuboid('black', px + dx, py + dy, pz + d / 2 + .065, .022, .022, .008);
    }
    const face = pz + d / 2 + .035;
    const ink = mark === 3 ? 'cloth' : 'black', mx = px + (wear(49) - .5) * .18;
    // The production room camera sees the long aisle-facing sides of stacks.
    // Stamp that side as well as the end; a front-only stencil is hidden there.
    const stamp = (a, b, radius = .016) => {
      line(ink, a, b, radius);
      const sideX = px + (px < 0 ? 1 : -1) * (w / 2 + .035);
      line(ink, [sideX, a[1], pz + a[0] - px], [sideX, b[1], pz + b[0] - px], radius);
    };
    // Rockets keep an arrow, fireworks a burst, friendly camps distinct signs.
    const strokes = mark >= 4 ? [[-.18, .31, 0, .52], [0, .52, .18, .31], [0, .46, 0, .25]]
      : mark === 3 ? [[-.18, .27, .18, .5], [-.18, .5, .18, .27], [0, .23, 0, .54]]
      : mark === 0 ? [[-.18, .26, -.18, .49], [-.18, .49, .18, .49], [.18, .49, .18, .26], [-.18, .26, .18, .26]]
      : mark === 1 ? [[-.18, .26, 0, .51], [0, .51, .18, .26], [-.2, .35, .2, .35]]
      : [[-.18, .36, 0, .52], [0, .52, .18, .36], [.18, .36, 0, .24], [0, .24, -.18, .36]];
    for (const [i, [ax, ay, bx, by]] of strokes.entries()) {
      const gap = .42 + wear(60 + i) * .15;
      stamp([mx + ax, py + ay, face], [mx + ax + (bx - ax) * gap, py + ay + (by - ay) * gap, face]);
      stamp([mx + ax + (bx - ax) * (gap + .11), py + ay + (by - ay) * (gap + .11), face], [mx + bx, py + by, face]);
    }
    for (let i = 0; i < 1 + Math.floor(wear(78) * 4); i++)
      stamp([mx - .15 + i * .1, py + .12, face], [mx - .15 + i * .1, py + .21, face], .012);
    // Short grain splits, rubbed edges and a displaced repair strip break copies.
    for (let i = 0; i < 6; i++) {
      const ax = px + (wear(90 + i) - .5) * w * .8, ay = py + .06 + wear(110 + i) * .53;
      line(i % 2 ? 'wood' : 'black', [ax, ay, face], [ax + .04 + wear(130 + i) * .1, ay + .008, face], .006);
    }
    if (wear(151) > .45) cuboid('wood', px + (wear(152) - .5) * w * .3, py + .6, face, w * .34, .065, .025, 0xd3c4a6);
  });
  const bonnet = (px, pz, width = 1.7, depth = 1.25) => {
    const g = new THREE.PlaneGeometry(width, depth, 10, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i);
      p.setXYZ(i, u * (1 - .13 * (v / depth + .5)), .99 + .12 * (1 - (u * 2 / width) ** 2) + .018 * Math.sin(v * 21), v);
    }
    g.computeVertexNormals(); add('steel', tint(g.translate(x + px, y, z + pz), 0x9caa9e));
    for (const side of [-1, 1]) line('rust', [px + side * width * .4, .06, pz - depth * .3], [px + side * width * .4, .99, pz - depth * .3], .035);
    line('steel', [px, 1.13, pz - depth / 2], [px, 1.13, pz + depth / 2], .018);
  };
  const drawing = (name, px, py, pz, type, w = 2.5, h = 1.5) => object(name, () => {
    cuboid(type === 'chalk' ? 'black' : 'cloth', px, py, pz, w, h, .035, type === 'chalk' ? 0x67716a : 0xbdb798);
    const ink = type === 'chalk' ? 'cloth' : 'black', face = pz + .025;
    if (type === 'map') {
      for (let i = 0; i < 3; i++) {
        line(ink, [px - w * .4, py - .4 + i * .3, face], [px + w * .4, py + .2 - i * .25, face], .012);
        ring('rust', px - .55 + i * .55, py + .13 - i * .12, face + .01, .18, .018);
      }
    } else if (type === 'buggy') {
      for (const dx of [-.65, .65]) ring(ink, px + dx, py - .25, face, .24, .015);
      for (const [a, b] of [[[-.9, -.15], [.9, -.15]], [[-.45, -.15], [-.3, .42]], [[-.3, .42], [.3, .42]], [[.3, .42], [.8, -.15]]])
        line(ink, [px + a[0], py + a[1], face], [px + b[0], py + b[1], face], .014);
    } else {
      // The children's tower and its fence; crooked chalk streets surround it.
      for (const side of [-1, 1]) line(ink, [px + side * .32, py - .5, face], [px + side * .26, py + .52, face], .023);
      for (const dy of [-.3, .02, .36, .53]) line(ink, [px - .32, py + dy, face], [px + .32, py + dy, face], .023);
      for (let i = 0; i < 5; i++) line(ink, [px - 1 + i * .47, py - .65, face], [px - .85 + i * .47, py - .45, face], .02);
      line(ink, [px - w * .43, py - .1, face], [px - .55, py + .35, face], .02);
      line(ink, [px + .55, py + .35, face], [px + w * .43, py - .1, face], .02);
    }
    for (const dx of [-w / 2 + .07, w / 2 - .07]) cuboid('rust', px + dx, py + h / 2 - .06, pz + .03, .035, .035, .02);
  });

  for (room of town.rooms) {
    [x, z] = room.at; y = room.floor;
    const [w, d] = room.size, id = room.id.slice(8);
    setRoom(room, 'ceiling', y);
    object('floor-finish', () => {
      const concrete = ['buggy-line', 'tyre-shop', 'armoury', 'show-night-box', 'wash-house'].includes(id);
      const count = Math.ceil(w / (concrete ? 3 : .28)), step = (w - .18) / count;
      for (let i = 0; i < count; i++) cuboid(concrete ? 'block' : 'wood', -w / 2 + .09 + (i + .5) * step, .025, 0,
        step - (concrete ? .015 : .009), .04, d - .18, concrete ? 0x9a988d : i % 3 ? 0xa69a87 : 0x847b6b);
    });
    setRoom(room);
    if (id === 'chain-hut') {
      object('tag-tally', () => {
        cuboid('wood', -1.5, 1.5, -1.8, .9, 1.3, .08);
        cuboid('black', -1.5, 1.5, -1.74, .8, 1.17, .025);
        for (let i = 0; i < 15; i++) line('cloth', [-1.8 + i % 5 * .13, 1.8 - Math.floor(i / 5) * .27, -1.72], [-1.79 + i % 5 * .13, 1.64 - Math.floor(i / 5) * .27, -1.72], .012);
        for (let i = 0; i < 4; i++) { ring('rust', -1.8 + i * .2, .89, -1.73, .05, .01); cuboid('steel', -1.8 + i * .2, .75, -1.73, .12, .2, .025); }
      });
      object('pen-key', () => {cuboid('wood', 1.45, 1.6, -1.8, .5, .7, .08); key(1.45, 1.8, -1.71);});
    }
    if (id === 'sump-shack') {
      object('bonnet-desk', () => bonnet(0, -1.55));
      drawing('road-map', 0, 2, -d / 2 + .18, 'map', 2.5, 1.25);
    }
    if (id === 'flat-tyre') {
      object('bar-counter', () => {
        table(-2.8, -6.7, 7.6, 1.2, 1.15);
        for (let i = 0; i < 16; i++) cuboid('wood', -6.35 + i * .47, .58, -6.08, .45, 1.08, .08, i % 2 ? 0x8d826d : 0xb3a58d);
        line('rust', [-6.6, .25, -5.85], [.9, .25, -5.85], .045);
      });
      object('fizz', () => {
        for (let i = 0; i < 8; i++) {
          tube('glass', x - 5.7 + i * .37, y + 1.42, z - 6.7, .095, .42, .07);
          tube('glass', x - 5.7 + i * .37, y + 1.68, z - 6.7, .036, .15);
        }
      });
      object('pies', () => {
        cuboid('steel', -.9, 1.22, -6.7, 1.35, .035, .75);
        for (let i = 0; i < 4; i++) {
          const px = -.9 + (i % 2 - .5) * .55, pz = -6.7 + (Math.floor(i / 2) - .5) * .32;
          add('cloth', tint(new THREE.SphereGeometry(.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .45, .7).translate(x + px, y + 1.25, z + pz), 0xc3975e));
          line('wood', [px - .07, 1.34, pz], [px + .07, 1.34, pz], .012);
        }
      });
      for (const [i, px, pz] of [[1, -4.5, -2.8], [2, 4.7, -2.8], [3, -3.5, 4.4]]) object('table-' + i, () => {
        table(px, pz, 2.3, 1.3); for (const dz of [-1.1, 1.1]) table(px, pz + dz, 2, .38, .47);
      });
      // Rim and propped lid are outside the existing open cellar throat.
      object('cellar-hatch', () => {
        for (const dx of [-1.05, 1.05]) cuboid('wood', 6 + dx, .1, 13, .13, .18, 2.05);
        cuboid('wood', 6, .1, 14.05, 2.2, .18, .13);
        cuboid('wood', 4.82, .8, 13, .1, 1.6, 1.8);
      });
    }
    if (id === 'magpie-shed') {
      object('bought-stock', () => {
        for (const dx of [-4.3, 4.3]) {
          for (const level of [.35, 1.15, 1.95]) {table(dx, -1.8, 2.3, .8, level); book(dx - .6, level + .1, -1.8);}
          tyre(x + dx, y + .55, z + 1.5, .5);
          ring('steel', dx + .5, .7, 1.5, .35, .06);
        }
        // A full-sized salvaged bonnet, cut from the existing photographed kit.
        // Scaling a whole wreck to shelf size would make it read as a toy car.
        const hood = townWreck(0, 0, 0, 1.7, 1.1, 3.8, 2), p = hood.attributes.position;
        const indices = [];
        for (let i = 0; i < hood.index.count; i += 3) {
          const face = [hood.index.getX(i), hood.index.getX(i + 1), hood.index.getX(i + 2)];
          if (face.reduce((n, v) => n + p.getZ(v), 0) / 3 > .9 && face.reduce((n, v) => n + p.getY(v), 0) / 3 > .45) indices.push(...face);
        }
        hood.setIndex(indices);
        const cut = hood.toNonIndexed(); hood.dispose();
        cut.translate(0, -.45, -1.4).rotateX(-.8).translate(x - 4.1, y + .65, z + .4);
        add('wreck', cut);
      });
      object('seller-book', () => {table(3.9, 2.2); book(3.9, 1, 2.2, 0x7b6858, true);});
    }
    if (id === 'wash-house') {
      for (let i = 0; i < 3; i++) object('basket-' + (i + 1), () => {
        const px = -4 + i * 1.35;
        for (let h = .12; h < .7; h += .09) ring('wood', px, h, 1.7, .43 + h * .13, .025, true);
        for (let j = 0; j < 12; j++) {const a = j / 12 * Math.PI * 2; line('wood', [px + Math.cos(a) * .44, .08, 1.7 + Math.sin(a) * .44], [px + Math.cos(a) * .52, .72, 1.7 + Math.sin(a) * .52], .018);}
      });
      object('washing-jacket', () => {
        line('black', [-4.8, 2.5, -3.6], [4.7, 2.5, -3.6], .012);
        cloth(x + 3, y + 1.9, z - 3.6, .8, 1.1, 1);
        for (const dx of [2.48, 3.52]) cloth(x + dx, y + 1.91, z - 3.6, .25, .8, 1);
        cloth(x + 1.7, y + 1.8, z - 3.6, .85, 1.3, 0);
      });
    }
    if (id === 'nan-bus') {
      object('stove', () => {
        const profile = [[.33, .16], [.42, .24], [.47, .5], [.45, .78], [.34, 1.05], [.37, 1.12]];
        add('steel', tint(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 16).translate(x + 3.6, y, z - .9), 0x5c645d));
        for (const up of [.24, .78]) ring('rust', 3.6, up, -.9, up === .24 ? .42 : .45, .025, true);
        add('black', new THREE.CylinderGeometry(.38, .38, .06, 16).translate(x + 3.6, y + 1.13, z - .9));
        cuboid('black', 3.6, .58, -.43, .44, .4, .04);
        for (const dx of [-.24, .24]) cuboid('rust', 3.6 + dx, .58, -.39, .035, .45, .025);
        for (const up of [.36, .8]) cuboid('steel', 3.6, up, -.39, .5, .035, .025);
        line('steel', [3.7, .61, -.35], [3.86, .61, -.35], .025);
        for (const dx of [-.3, .3]) for (const dz of [-.3, .3]) line('black', [3.6 + dx * 1.3, .04, -.9 + dz * 1.3], [3.6 + dx, .3, -.9 + dz], .04);
        tube('rust', x + 3.85, y + 2.1, z - 1.2, .1, 1.8);
        for (const up of [1.35, 2.2, 2.9]) tube('steel', x + 3.85, y + up, z - 1.2, .115, .06);
      });
      object('soup-pot', () => {
        tube('steel', x + 3.5, y + 1.42, z - .85, .29, .45, .33);
        add('wood', tint(new THREE.CircleGeometry(.3, 16).rotateX(-Math.PI / 2).translate(x + 3.5, y + 1.59, z - .85), 0xc2aa72));
        for (const side of [-1, 1]) ring('black', 3.5 + side * .38, 1.47, -.85, .1, .025);
        line('wood', [3.5, 1.5, -.85], [3.8, 1.9, -.75], .018);
      });
      object('supper-table', () => {table(-1.6, -1.2, 2.3, .8); ring('cloth', -1.7, .98, -1.2, .2, .035, true);});
    }
    if (id === 'rattlings-den') {
      drawing('town-chalk', -.5, 1.5, -2.3, 'chalk', 5.3, 2.3);
      object('chalk-stubs', () => {for (let i = 0; i < 4; i++) cuboid('cloth', -2 + i * .13, .08, -1.8, .055, .05, .19, 0xd2cbb1);});
    }
    if (id === 'buggy-line') {
      object('tools', () => {
        table(-11, -6.7, 6, 1, .95);
        for (let i = 0; i < 7; i++) {
          const px = -13 + i * .65;
          line('steel', [px, 1.05, -6.8], [px + .16, 1.05, -6.3], .025);
          ring('steel', px, 1.05, -6.8, .09, .025, true);
        }
      });
      for (let i = 0; i < 4; i++) object('apron-' + (i + 1), () => {
        const px = -3 + i * 1.2;
        key(px, 2.9, -7.65); cloth(x + px, y + 2, z - 7.6, .75, 1.35, 2);
        cuboid('cloth', px, 2.65, -7.6, .38, .3, .03, 0xa3987f);
      });
    }
    if (id === 'tappet-office') {
      drawing('buggy-drawings', -.5, 2, -3.75, 'buggy', 3.2, 1.6);
      object('ram-truck-keys', () => {cuboid('wood', 2.7, 1.9, -3.7, .65, .7, .08); key(2.7, 2.05, -3.61);});
      object('drawing-desk', () => {table(-1.5, -2.4, 2.8, 1.2); book(-1.5, 1, -2.4, 0x657781, true);});
    }
    if (id === 'armoury') {
      for (let i = 0; i < 8; i++) crate('rocket-crate-' + (i + 1), -5.3 + i % 2 * 1.4, Math.floor(i / 4) * .74 + .05, -3.5 + Math.floor(i % 4 / 2) * 1.25, 6);
      object('launchers', () => {
        for (let i = 0; i < 3; i++) {
          const px = 3.2 + i * .7;
          line('steel', [px, .4, -4.8], [px, 2.2, -4.8], .1);
          ring('black', px, 2.25, -4.8, .095, .025, true);
          line('wood', [px, .9, -4.8], [px + .15, .65, -4.65], .06);
        }
        cuboid('wood', 3.9, .25, -4.8, 2.5, .13, .55);
      });
      object('crossbows', () => {
        for (let i = 0; i < 3; i++) {
          const px = 3 + i * .95;
          line('wood', [px, .8, 1.8], [px, 1.7, 1.8], .045);
          line('steel', [px - .4, 1.45, 1.8], [px, 1.55, 1.7], .025);
          line('steel', [px, 1.55, 1.7], [px + .4, 1.45, 1.8], .025);
          line('black', [px - .4, 1.45, 1.8], [px + .4, 1.45, 1.8], .01);
        }
        table(3.9, 1.8, 3, .7, .7);
      });
      setRoom(room, 'roof');
      object('jinx-kite', () => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([x + 3, y + 3.66, z + 1.8, x + 3.6, y + 3.72, z + 2.7, x + 3, y + 3.68, z + 3.6, x + 2.4, y + 3.72, z + 2.7], 3));
        g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); add('cloth', tint(g, 0xa8a18c));
        line('wood', [3, 3.74, 1.8], [3, 3.74, 3.6], .015);
        line('black', [3, 3.72, 3.6], [4.5, 3.72, 4.5], .014);
      });
      setRoom(room);
    }
    if (id === 'show-night-box') {
      // Ten stacks, four individually named crates each. Leave the north door,
      // central roof hatch and its landing as one uninterrupted aisle.
      for (let stack = 0; stack < 10; stack++) for (let level = 0; level < 4; level++)
        crate('firework-crate-' + (stack * 4 + level + 1), (stack < 5 ? -4.5 : 4.5), .06 + level * .72, -3 + stack % 5 * 1.5, 3, 1.6, 1.1);
    }
    if (id === 'loot-store') {
      object('marigold-cart', () => {
        for (let i = 0; i < 6; i++) cuboid('wood', -4, .67, -2.5 + i * .24, 2, .1, .22, 0xaa9c81);
        for (const dx of [-1.15, 1.15]) {
          tyre(x - 4 + dx, y + .5, z - 1.8, .48, Math.PI / 2);
          line('wood', [-4 + dx * .7, .63, -1.8], [-4 + dx * .7, 1, .6], .045);
        }
      });
      object('marigold-glass', () => {
        for (let i = 0; i < 4; i++) {
          cuboid('glass', -4 + i * .1, 1.45, -2.1, 1.5, 1.25, .03, 0xadc2b5);
          for (const dx of [-.8, .8]) cuboid('wood', -4 + dx, 1.45, -2.1, .055, 1.4, .14);
        }
      });
      object('own-tin-panels', () => {for (let i = 0; i < 4; i++) cuboid('tin', -4.5 + i * .15, 1.05, 3.7, 2.4, 1.9, .06);});
      // Only the raids named for this slice have marked crates.
      for (const [i, camp] of CAMP_CRATES.entries())
        crate('camp-crate-' + camp, 4, .05, -3.2 + i * 2.6, i, 1.5, 1.1);
    }
    if (id === 'counting-house') {
      object('accounts-desk', () => table(-1.8, -3.5, 3.8, 1.3));
      object('account-book', () => book(-1.5, 1, -3.5, 0x554b3c, true));
      object('scrap-box', () => {
        cuboid('steel', 3, .45, -3.3, 1.3, .75, 1); cuboid('rust', 3, .86, -3.3, 1.4, .09, 1.08);
        cuboid('black', 3, .72, -2.74, .18, .26, .06); ring('steel', 3, .76, -2.69, .07, .02);
        for (const dx of [-.5, .5]) cuboid('steel', 3 + dx, .45, -2.78, .08, .8, .07);
      });
      object('spanner-ledgers', () => {
        table(1.4, 3.5, 4.4, .85, 1.05);
        for (let i = 0; i < 7; i++) book(-.2 + i * .53, 1.15 + i % 2 * .05, 3.5, i % 2 ? 0x6a7367 : 0x8b7059);
      });
    }
    if (id === 'house-of-doors') {
      object('spare-keys', () => {cuboid('wood', -3, 1.9, -4.7, 1.7, .8, .07); for (let i = 0; i < 5; i++) key(-3.6 + i * .3, 2.1, -4.6);});
      object('best-bonnet', () => bonnet(3.5, 2.4, 2.2, 1.6));
    }
    setRoom(null);
  }
}
