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
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), cols = Math.ceil(length / 1.5), rows = 12;
    const positions = [], colours = [], indices = [];
    for (let c = 0; c <= cols; c++) for (let r = 0; r <= rows; r++) {
      const t = c / cols, across = r / rows * 5;
      const x = a[0] + (b[0] - a[0]) * t + inward[0] * across;
      const z = a[1] + (b[1] - a[1]) * t + inward[1] * across;
      const y = Math.max(ground(x, z), scablandsSurfaceHeightAt(origin.x + x, origin.z + z)), n = noise(c, r, 19);
      // Each thin bed ends at a different column. No regular brick-sized blocks.
      const seam = r === 3 || r === 7 || r === 10;
      positions.push(x, y + .12 + (seam ? .1 : n * .44), z);
      const colour = new THREE.Color(seam ? 0x5b4234 : 0xa48a70).multiplyScalar(.76 + n * .36);
      colours.push(colour.r, colour.g, colour.b);
    }
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const i = c * (rows + 1) + r, j = i + rows + 1;
      indices.push(i, j, i + 1, j, j + 1, i + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(indices); g.computeVertexNormals(); add('rock', g);
    for (let c = 0; c < cols; c++) {
      const t = (c + .4) / cols, x = a[0] + (b[0] - a[0]) * t + inward[0] * 4.9;
      const z = a[1] + (b[1] - a[1]) * t + inward[1] * 4.9;
      const radius = .12 + noise(c, 8) * .28;
      const stone = new THREE.IcosahedronGeometry(radius, 0).scale(1.4, .35, .9);
      stone.rotateY(c * 1.7).translate(x, ground(x, z) + .025, z); add('rock', stone);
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
    // Roof patches are clipped away from the authored hatches.
    for (let i = 0; i < Math.floor(w / 3); i++) {
      const dx = -w / 2 + 1.4 + i * 3;
      if (row.ways?.some(way => way.side === 'roof' && Math.abs(dx - way.x) < way.width / 2 + 1.2)) continue;
      const patch = new THREE.PlaneGeometry(1.4 + noise(i, x), Math.min(d - .5, 3.5));
      patch.rotateX(-Math.PI / 2).rotateY(.025 * Math.sin(i * 9)).translate(x + dx, y + h + .025, z);
      add('tin', tint(patch, i % 3 === 0 ? 0x817669 : 0xb2b8b5));
    }
    if (row.style === 'bus') {
      // The roof cap is a shallow curved extrusion above the existing flat roof.
      const shape = new THREE.Shape();
      shape.moveTo(-d / 2, 0); shape.quadraticCurveTo(0, .65, d / 2, 0); shape.lineTo(-d / 2, 0);
      const cap = new THREE.ExtrudeGeometry(shape, {depth: w, bevelEnabled: false, curveSegments: 12});
      cap.rotateY(Math.PI / 2).translate(x - w / 2, y + h, z);
      add('steel', cap);
      for (const side of [-1, 1]) {
        const face = side < 0 ? 'north' : 'south';
        for (let i = 0; i < 5; i++) {
          const dx = -w / 2 + 1 + i * 1.7;
          if (obstructs(face, dx, .63)) continue;
          for (const edge of [-1, 1]) box('steel', x + dx + edge * .59, y + 2, z + side * (d / 2 + .065), .055, .98, .07);
          for (const dy of [-.46, .46]) box('steel', x + dx, y + 2 + dy, z + side * (d / 2 + .065), 1.22, .055, .07);
          panel('cloth', x + dx + .37, y + 2, z + side * (d / 2 + .075), .25, .76, 0, 0xb4a695);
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
      // The original 38 closed panels and three swung leaves remain in place.
      // Raised mouldings and differing paint make them recognisably reused doors.
      for (let i = 0; i < 38; i++) {
        const south = i < 19, west = i >= 19 && i < 28;
        const n = south ? i : west ? i - 19 : i - 28;
        const px = south ? x - 9 + n : x + (west ? -9.61 : 9.61);
        const pz = south ? z + 5.11 : z - 4.5 + n;
        const yaw = south ? 0 : Math.PI / 2;
        const colours = [0x76796b, 0x8e7053, 0x73827d, 0xaaa38a, 0x635848];
        panel('wood', px, y + 1.38, pz, .81, 2.64, yaw, colours[i % 5]);
        for (const level of [.68, 1.86]) {
          const g = new THREE.BoxGeometry(.64, .87, .035).rotateY(yaw).translate(px, y + level, pz);
          add('wood', tint(g, 0xc8b99f));
        }
        const knob = new THREE.SphereGeometry(.045, 6, 4).translate(px + (south ? .27 : 0), y + 1.1, pz + (south ? .035 : .27));
        add('steel', knob);
      }
      // Whistler: steel turntable, fork, breech, ribbed air receiver and long horn.
      tube('steel', x, y + h + .16, z, 1.08, .25);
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
  const labels = ['THE FLAT TYRE', 'MAGPIE', 'BUGGY LINE', 'TYRES', 'TAPPET', 'COUNTING HOUSE', 'SHOW NIGHT', 'WASH HOUSE'];
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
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
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (index + 1 - uv.getY(i)) / 8);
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
  return {signs};
}
