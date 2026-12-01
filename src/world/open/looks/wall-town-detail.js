// Surface dress only. Never add these pieces to a collision or walking list.
import * as THREE from 'three';
import wrecks from './rats-nest-wrecks.json' with {type: 'json'};
import {scablandsNaturalHeightAt, scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {ratsNestGround} from './rats-nest-look.js';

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

export function dressTown(town, {add, box, beam}) {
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
    add('cloth', tint(g, [0xd6d1ba, 0x777b75, 0x7d6858, 0xa3a99a][seed % 4]));
    beam('wood', [x - w / 2, y + h / 2, z], [x - w / 2, y + h / 2 - .11, z], .025);
    beam('wood', [x + w / 2, y + h / 2, z], [x + w / 2, y + h / 2 - .11, z], .025);
  };

  // Follow the *same* cut surface. Small ledges and drill seams change its skin,
  // never its support height. Do not cover the old Nest cutting or the south drain.
  const ground = (x, z) => scablandsNaturalHeightAt(origin.x + x, origin.z + z) -
    Math.max(town.depthAt(x, z), ratsNestGround(x, z));
  function quarry(a, b, inward) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cols = Math.ceil(length / 1.6);
    // Three faces with ledges between them. Each face stands above the installed
    // smooth ground, so its horizontal bench cannot disappear into that ground.
    const point = (c, across) => [a[0] + (b[0] - a[0]) * c / cols + inward[0] * across,
      a[1] + (b[1] - a[1]) * c / cols + inward[1] * across];
    const height = (c, across) => {
      const [x, z] = point(c, across);
      return Math.max(ground(x, z), scablandsSurfaceHeightAt(origin.x + x, origin.z + z));
    };
    for (let bench = 0; bench < 3; bench++) {
      const start = bench * 1.8, end = start + 1.8;
      const positions = [], colours = [], indices = [];
      for (let c = 0; c <= cols; c++) {
        const jag = noise(c, bench, 51), top = height(c, start) + .2;
        const bottom = height(c, end) + .18;
        for (let r = 0; r < 7; r++) {
          const across = [start, start + .3, start + .8, end - .72, end - .6, end - .3, end][r] + (r === 0 || r === 6 ? 0 : (jag - .5) * .72);
          const [x, z] = point(c, across + 1.1 + .23 * Math.sin(c * .79));
          const y = [top, top - .18, top * .53 + bottom * .47, bottom + .35, bottom + .13, bottom + .08, bottom][r]
            + (r > 0 && r < 5 ? (noise(c, r, bench) - .5) * .36 : 0);
          positions.push(x, y, z);
          const seam = r === 1 || r === 3;
          const colour = new THREE.Color(seam ? 0x514c44 : [0x8f8a7c, 0x716c61, 0x9a907b][bench]);
          colour.multiplyScalar(.86 + .12 * Math.sin(c * .31 + bench));
          colours.push(colour.r, colour.g, colour.b);
        }
      }
      for (let c = 0; c < cols; c++) for (let r = 0; r < 6; r++) {
        const i = c * 7 + r, j = i + 7;
        indices.push(i, j, i + 1, j, j + 1, i + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
      g.setIndex(indices); g.computeVertexNormals(); add('rock', g);
    }
    for (let c = 1; c < cols; c += 4) {
      const reach = 1 + noise(c, 9) * 1.6;
      for (let i = 0; i < 11; i++) {
        const [x, z] = point(c + (noise(c, i) - .5) * reach, 6.3 + noise(i, c) * reach);
        const radius = .14 + noise(c, i, 4) * .45;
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

  // Door panels, patched window frames, roof seams and end returns give each
  // home a construction history. Keep all of the ground card's ways clear.
  for (const row of town.buildings) {
    if (row.existing) continue;
    const [x, z] = row.at, [w, d, h] = row.size, y = row.floor;
    const obstructs = (side, offset, half = .15) => row.ways?.some(way => way.side === side && Math.abs(way.offset - offset) < way.width / 2 + half);
    for (const side of [-1, 1]) {
      const face = side < 0 ? 'north' : 'south';
      for (let dx = -w / 2 + .15; dx < w / 2; dx += 3.1) {
        if (obstructs(face, dx)) continue;
        box('rust', x + dx, y + h / 2, z + side * (d / 2 + .025), .045, h - .12, .045);
      }
    }
    // Separate lapped sheets, with torn lower edges and old paint, sit over
    // the unchanged shell. Keep every authored doorway and window clear.
    if (!['bus', 'doors', 'fence'].includes(row.style)) {
      for (const side of [-1, 1]) {
        const face = side < 0 ? 'north' : 'south';
        for (let dx = -w / 2 + .65, i = 0; dx < w / 2; dx += 1.28, i++) {
          if (obstructs(face, dx, .7)) continue;
          const tall = h - .18 - noise(i, x) * .23;
          const sheet = new THREE.PlaneGeometry(1.25, tall, 2, 3);
          const p = sheet.attributes.position;
          for (let j = 0; j < p.count; j++) p.setZ(j, .035 * Math.sin(j * 5 + i));
          sheet.rotateY(side < 0 ? Math.PI : 0).translate(x + dx, y + h - tall / 2, z + side * (d / 2 + .075));
          add('tin', tint(sheet, [0xc0b9a6, 0x817b6c, 0xabb2ac, 0x9e7961][i % 4]));
          if (i % 3 === 0) {
            panel('rust', x + dx + .2, y + h * .55, z + side * (d / 2 + .12), .14, h * .7, 0, 0x827361);
            panel('tin', x + dx, y + 1.2, z + side * (d / 2 + .15), .77, .82, 0, 0x67594b);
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
    if (!['bus', 'doors', 'fence', 'stalls'].includes(row.style)) {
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
    for (let i = 0; i < Math.floor(w / 3); i++) {
      const dx = -w / 2 + 1.4 + i * 3;
      if (row.ways?.some(way => way.side === 'roof' && Math.abs(dx - way.x) < way.width / 2 + 1.2)) continue;
      const patch = new THREE.PlaneGeometry(1.4 + noise(i, x), Math.min(d - .5, 3.5));
      patch.rotateX(-Math.PI / 2).rotateY(.025 * Math.sin(i * 9)).translate(x + dx, y + h + .025, z);
      add('tin', tint(patch, i % 3 === 0 ? 0x817669 : 0xb2b8b5));
    }
    if (row.style === 'bus') {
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
        const cap = new THREE.PlaneGeometry(w + .12, .85, 8, 4), p = cap.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const t = p.getY(i) / .85 + .5;
          p.setXYZ(i, p.getX(i) + x, y + h + .2 * Math.sin(t * Math.PI), z + side * (d / 2 - .85 + t * .95));
        }
        cap.computeVertexNormals(); add('steel', cap);
      }
      drum(x - w / 2 + 1.1, y + h + .04, z - .8, 'steel');
      tube('rust', x + w / 2 - 1.2, y + h + .65, z - .8, .12, 1.3);
      add('rust', new THREE.ConeGeometry(.23, .12, 10).translate(x + w / 2 - 1.2, y + h + 1.35, z - .8));
      const tarp = new THREE.PlaneGeometry(2.2, 2, 8, 6), tp = tarp.attributes.position;
      for (let i = 0; i < tp.count; i++) tp.setZ(i, .16 * Math.sin(tp.getX(i) * 2) + .04 * Math.sin(tp.getY(i) * 18));
      tarp.rotateX(-Math.PI / 2).translate(x - 2, y + h + .2, z + .3); add('cloth', tint(tarp, 0x63694f));
      // A patched awning on the closed north side; no authored opening here.
      const awning = new THREE.PlaneGeometry(w - 1.2, 2.1, 12, 3);
      awning.rotateX(-Math.PI / 2 - .19).translate(x, y + 2.96, z - d / 2 - .95); add('cloth', tint(awning, 0xbab093));
      for (const dx of [-w / 2 + .6, w / 2 - .6]) beam('rust', [x + dx, y, z - d / 2 - 1.95], [x + dx, y + 2.8, z - d / 2 - 1.95], .035);
      for (const side of [-1, 1]) {
        const face = side < 0 ? 'north' : 'south';
        for (let i = 0; i < 5; i++) {
          const dx = -w / 2 + 1 + i * 1.7;
          if (obstructs(face, dx, .63)) continue;
          for (const edge of [-1, 1]) box('steel', x + dx + edge * .59, y + 2.4, z + side * (d / 2 + .065), .055, 1.32, .07);
          for (const dy of [-.65, .65]) box('steel', x + dx, y + 2.4 + dy, z + side * (d / 2 + .065), 1.22, .055, .07);
          panel('cloth', x + dx + .37, y + 2.4, z + side * (d / 2 + .075), .25, .76, 0, 0xb4a695);
          if (i === 1 || (i === 3 && x < 0)) for (const dy of [-.3, .1, .45])
            panel('wood', x + dx, y + 2.4 + dy, z + side * (d / 2 + .1), 1.16, .24, 0, 0xb4a797);

        }
        for (const dx of [-w / 2 + 1.4, w / 2 - 1.4]) tyre(x + dx, y + .53, z + side * (d / 2 + .16), .51);
        // Broken paint belt in sections, never across the open door.
        for (let dx = -w / 2 + .45; dx < w / 2; dx += .8)
          if (!obstructs(face, dx, .4)) panel('steel', x + dx, y + 1.25, z + side * (d / 2 + .04), .78, .22, 0, 0x7b8177);
      }
      box('steel', x - w / 2 - .04, y + .55, z, .12, .18, d - .4);
    }
    if (row.style === 'lean-to') {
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
      // Whistler: steel turntable, fork, breech, ribbed air receiver and long horn.
      add('steel', new THREE.CylinderGeometry(1.25, 1.25, .22, 24).translate(x, y + h + .18, z));
      add('rust', new THREE.TorusGeometry(1.15, .07, 6, 24).rotateX(Math.PI / 2).translate(x, y + h + .31, z));
      for (const dx of [-.48, .48]) box('rust', x + dx, y + h + .75, z, .16, 1.15, .6);
      const horn = new THREE.CylinderGeometry(.48, .13, 3.1, 16, 1, true).rotateX(Math.PI / 2).translate(x, y + h + 1.2, z - 1.15);
      add('steel', horn);
      add('black', new THREE.CircleGeometry(.43, 16).translate(x, y + h + 1.2, z - 2.69));
      tube('rust', x + .9, y + h + .6, z + .8, .32, 1.1);
      for (let dy = .18; dy < 1; dy += .14) tube('steel', x + .9, y + h + dy, z + .8, .35, .035);
    }
  }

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
    tube('steel', x, floor + .38, -63, .58, .68, .67);
    add('black', new THREE.CircleGeometry(.52, 12).rotateX(-Math.PI / 2).translate(x, floor + .13, -63));
  }
  for (let x = 60; x <= 69; x += .45) for (const z of [-67, -58]) beam('rust', [x, floor + .05, z], [x, floor + 1.5, z], .009);
  for (const x of [60, 69]) for (let z = -67; z < -58; z += .45) beam('rust', [x, floor + .05, z], [x, floor + 1.5, z], .009);

  // Six half-built buggies sit *inside* the line, between its three doors.
  for (let i = 0; i < 6; i++) {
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
  for (const x of [146.3, 149, 153, 155]) for (let i = 0; i < 4; i++) {
    const g = new THREE.TorusGeometry(.38, .13, 5, 12).rotateX(Math.PI / 2).translate(x, floor + .15 + i * .25, -39);
    add('black', g);
  }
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
  for (const x of [156, 160, 164]) {box('wood', x, floor + 4.32, -20, 1.7, .55, 3); cloth(x, floor + 4.62, -18.6, 1.45, .4, 1);}
  panel('steel', 55.05, floor + 1.35, 40.3, 1.5, 2.65, Math.PI / 2, 0x665f51);
  box('steel', 55.04, floor + 1.2, 39.65, .13, .17, .2);
  for (const x of [52.98, 55.02]) box('steel', x, floor + 3.77, 47, .12, .35, 2.1);
  for (const z of [45.98, 48.02]) box('steel', 54, floor + 3.77, z, 2.1, .35, .12);

  // One atlas, one draw for hand-painted signs. No new downloaded asset.
  let signs = null;
  const labels = ['THE FLAT TYRE', 'MAGPIE', 'BUGGY LINE', 'TYRES', 'TAPPET', 'COUNTING HOUSE', 'SHOW NIGHT', 'WASH HOUSE',
    '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', 'NAN', 'DEN', 'STORES', 'SUMP', 'CHAIN', 'TOOLS', 'FUEL', 'HENS', 'SCRAP'];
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
      ctx.fillStyle = '#d4c8aa'; ctx.fillText(labels[i], 512, y + 33);
    }
    signs = new THREE.CanvasTexture(canvas); signs.colorSpace = THREE.SRGBColorSpace;
  }
  function sign(index, x, y, z, w, yaw = 0) {
    add('wood', new THREE.BoxGeometry(w + .12, .68, .12).rotateY(yaw).translate(x, y, z));
    const g = new THREE.PlaneGeometry(w, .56), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (index + 1 - uv.getY(i)) / labels.length);
    g.rotateY(yaw).translate(x + Math.sin(yaw) * .067, y, z + Math.cos(yaw) * .067); add('sign', g);
  }
  sign(0, 151.85, floor + 3.1, -16, 5.8, -Math.PI / 2);
  sign(1, 72, floor + 3.12, -7.12, 4.5, Math.PI);
  sign(2, 135, floor + 4.4, -49.85, 5.7);
  sign(3, 151, floor + 3.12, -30.85, 3.8);
  sign(4, 113, floor + 3.12, -31.85, 3.1);
  sign(5, 87.85, floor + 3.12, 29, 4, -Math.PI / 2);
  sign(6, 81, floor + 3.15, 44.35, 5, Math.PI);
  sign(7, 50, floor + 3.12, -55.35, 4.6);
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
  const fires = [{x: -30, y: ground(-30, 27), z: 27}, {x: 143, y: floor, z: -10}];
  for (const fire of fires) {
    tube('rust', fire.x, fire.y + .48, fire.z, .38, .95);
    for (const dy of [.08, .25, .76, .94]) tube('black', fire.x, fire.y + dy, fire.z, .395, .045);
    add('black', new THREE.CircleGeometry(.36, 12).rotateX(-Math.PI / 2).translate(fire.x, fire.y + .8, fire.z));
  }
  // Faux panes lie on closed wall portions, never across a traversable window.
  const windows = [{x: 151.82, y: floor + 2, z: -21.5, yaw: -Math.PI / 2},
    {x: 151.82, y: floor + 2, z: -11, yaw: -Math.PI / 2},
    {x: 33, y: floor + 2.4, z: -37.4, yaw: 0},
    {x: 64, y: floor + 2.4, z: -25.4, yaw: 0},
    {x: -40, y: floor + 2.4, z: -62.4, yaw: 0}];
  for (const pane of windows) {
    panel('black', pane.x, pane.y, pane.z, 1.2, 1.05, pane.yaw);
    for (const side of [-1, 1]) {
      const dx = Math.cos(pane.yaw) * side * .6, dz = -Math.sin(pane.yaw) * side * .6;
      beam('wood', [pane.x + dx, pane.y - .55, pane.z + dz], [pane.x + dx, pane.y + .55, pane.z + dz], .04);
    }
  }
  return {signs, fires, windows};
}
