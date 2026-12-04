import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TOWN_GATE_CHAIN} from '../wall-town-bell-rule.js';
import {TOWN_GATE_GAP} from '../content/wall-town-way-in.js';

// All positions are local to Ratchet. The only moving part is the short chain
// across the walk-through; the permanent chain joins the town's steel batch.
export function dressWayIn(town, {add, box, beam, tint, tube, tyre, ground, sign, windows}) {
  const {x, z, halfWidth} = TOWN_GATE_CHAIN;
  const outer = z - halfWidth, hut = z + halfWidth, latch = hut - TOWN_GATE_GAP;
  const eye = pos => ground(x, pos) + 1.16;
  for (const pos of [outer, latch, hut]) {
    const base = ground(x, pos);
    box('wood', x, base + .28, pos, .19, 2.62, .16);
    for (const up of [.35, 1.15, 1.53]) box('steel', x, base + up, pos, .22, .075, .19);
  }
  function links(from, to, sag) {
    const number = Math.ceil((to - from) / .178);
    return Array.from({length: number}, (_, i) => {
      const t = (i + .5) / number;
      const y = eye(from) + (eye(to) - eye(from)) * t - sag * 4 * t * (1 - t);
      return new THREE.TorusGeometry(.096, .024, 5, 12).scale(1.34, .78, 1)
        .rotateY(Math.PI / 2).rotateZ(i % 2 ? 1.05 : .13).translate(x, y, from + t * (to - from));
    });
  }
  for (const link of links(outer, latch, .29)) add('steel', link);
  const shortLinks = links(latch, hut, .075);
  const gateLatch = new THREE.Mesh(mergeGeometries(shortLinks),
    new THREE.MeshStandardMaterial({color: 0x65625c, metalness: .35, roughness: .75}));
  for (const link of shortLinks) link.dispose();
  // The existing bell camera aims at this object's origin in the cutting.
  gateLatch.position.set(x, eye(z), z);
  gateLatch.geometry.translate(-x, -eye(z), -z);
  gateLatch.name = 'Ratchet/gate-chain';
  gateLatch.castShadow = true;
  gateLatch.visible = false;

  // Chain's slate hangs to the chain side of the post, clear of the gap.
  const slateZ = latch - .33, slateY = eye(latch);
  for (const dz of [-.20, .20]) beam('rust', [x - .15, slateY + .11, slateZ + dz],
    [x - .08, slateY + .35, latch], .015);
  sign(30, x - .16, slateY - .14, slateZ, .55, -Math.PI / 2, .30);
  for (let i = 0; i < 4; i++) box('cloth', x - .235, slateY - .24, slateZ - .17 + i * .052, .012, .051, .012);

  // The cutting doglegs. Paint a second arrow where someone at the gate can
  // see it, then mark the actual doorway on the yard-facing side of its spur.
  sign(29, -30.9, ground(-31, 25.8) + 2.4, 25.8, 3.05, -.93, .78);
  const boardY = ground(18.4, -20.1) + 2.02;
  sign(28, 17.6, boardY, -20.1, 3.4, -1.39, 1.02);
  for (const dz of [-1.36, 1.36]) {
    beam('wood', [17.7, boardY, -20.1 + dz], [19.5, boardY, -20.1 + dz], .11);
  }
  function hangingLamp(ax, ay, az, lx, lz) {
    beam('rust', [ax, ay, az], [lx, ay, lz], .065);
    beam('steel', [ax, ay - .63, az], [lx, ay, lz], .04);
    beam('black', [lx, ay, lz], [lx, ay - .31, lz], .027);
    const y = ay - .55;
    add('rust', new THREE.ConeGeometry(.40, .22, 12).translate(lx, y + .27, lz));
    add('cloth', tint(new THREE.CylinderGeometry(.18, .15, .34, 10).translate(lx, y, lz), 0xffdb83));
    for (const dx of [-.19, .19]) for (const dz of [-.12, .12])
      beam('black', [lx + dx, y - .22, lz + dz], [lx + dx, y + .22, lz + dz], .018);
    tube('steel', lx, y - .20, lz, .23, .065);
    windows.push({x: lx - .16, y, z: lz, yaw: -Math.PI / 2, w: .21, h: .32, dark: true, lamp: true});
  }
  const markerY = ground(-31, 25.8) + 4.02;
  hangingLamp(-30.65, markerY, 25.58, -31.28, 26.10);
  // Bracket reaches from the north rock jamb over the opening.
  hangingLamp(18.8, town.floor + 4.8, -19.5, 18.3, -16.5);

  const y = town.floor;
  function pitch(px, pz, colour, kind, turn) {
    const blanket = new THREE.PlaneGeometry(3.6, 2.55, 12, 9).rotateX(-Math.PI / 2);
    const p = blanket.attributes.position;
    const colours = [], dyed = new THREE.Color(colour), hem = new THREE.Color(0xd5bd89);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i);
      p.setY(i, .065 + .025 * Math.sin(u * 8 + v) + .035 * Math.cos(v * 4 + u * 3));
      const c = Math.abs(u) > 1.27 && Math.abs(u) < 1.65 ? hem : dyed;
      colours.push(c.r, c.g, c.b);
    }
    blanket.computeVertexNormals(); blanket.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    add('cloth', blanket.rotateY(turn).translate(px, y, pz));
    // Tyre tubes, earthenware jars and bolts of salvage cloth give each seller a different trade.
    if (kind === 'tyres') {
      for (const [dx, dz, n] of [[-.65, .2, 2], [.55, -.25, 3]]) {
        for (let i = 0; i < n; i++) add('black', new THREE.TorusGeometry(.39, .115, 7, 16)
          .rotateX(Math.PI / 2).translate(px + dx, y + .22 + i * .22, pz + dz));
      }
    } else if (kind === 'pots') {
      for (let i = 0; i < 8; i++) {
        const dx = (i % 4 - 1.5) * .58, dz = (Math.floor(i / 4) - .5) * .65;
        const r = .19 + .043 * (i % 3), h = [.72, .91, 1.16][(i + 1) % 3];
        const profile = [[.13,0],[r,.08],[r*1.15,.30],[r*.72,.51],[.14,.54],[.16,.59]];
        add('wood', tint(new THREE.LatheGeometry(profile.map(([a,b]) => new THREE.Vector2(a,b * h)), 14)
          .translate(px + dx, y + .11, pz + dz), [0xe2af83,0xf9ce9f,0xc38568][i % 3]));
        add('cloth', tint(new THREE.TorusGeometry(.147,.018,6,14).rotateX(Math.PI / 2)
          .translate(px + dx, y + .11 + .58 * h, pz + dz), 0xc5aa7b));
        if (i % 2) add('wood', new THREE.TorusGeometry(.14,.028,5,12).scale(.78,1,1)
          .translate(px + dx + r*.82,y + .11 + .4*h,pz + dz));
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const dz = (i % 3 - 1) * .43, up = i < 3 ? .32 : .62;
        add('cloth', tint(new THREE.CylinderGeometry(.22,.22,1.7,10).rotateZ(Math.PI/2)
          .translate(px, y + up, pz + dz), [0x77989b,0xbb8054,0xbbab80][i % 3]));
        for (const dx of [-.54,.54]) add('wood', new THREE.TorusGeometry(.219,.025,5,10)
          .rotateY(Math.PI/2).translate(px + dx,y + up,pz + dz));
      }
    }
  }
  pitch(36.8, -12.4, 0x8f5543, 'pots', .09);
  pitch(54, -17.7, 0x607e85, 'tyres', -.12);
  pitch(71, -11.2, 0xb9a06a, 'cloth', .06);

  function crate(cx, base, cz) {
    for (const dx of [-.61,.61]) for (const dz of [-.44,.44])
      box('wood', cx+dx, base+.38, cz+dz, .095,.76,.095);
    for (let i = 0; i < 3; i++) {
      const level = base + .14 + i * .23;
      for (const dz of [-.48,.48]) box('wood',cx,level,cz+dz,1.32,.18,.065);
      for (const dx of [-.64,.64]) box('wood',cx+dx,level,cz,.065,.18,.95);
    }
    beam('wood',[cx-.58,base+.075,cz+.52],[cx+.58,base+.70,cz+.52],.05);
  }
  for (const [cx,cz] of [[81,-11.1],[92,-10.7],[98,-10.9]]) {
    crate(cx,y,cz); crate(cx+1.45,y,cz+.09); crate(cx+.73,y+.76,cz);
  }
  // A salvage handcart, on spokes with a rail around its cargo and two long shafts.
  const cx = 44.8, cz = -18.8;
  for (const dz of [-.82,.82]) {
    tyre(cx, y + .65, cz + dz, .64);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * i / 5, dx = .49 * Math.cos(a), dy = .49 * Math.sin(a);
      beam('steel',[cx-dx,y+.65-dy,cz+dz],[cx+dx,y+.65+dy,cz+dz],.023);
    }
    beam('wood',[cx-2.4,y+.35,cz+dz*.68],[cx+1.25,y+.78,cz+dz*.68],.071);
  }
  for (let i = 0; i < 6; i++) box('wood',cx,y+.8,cz+(i-2.5)*.22,2.45,.11,.21);
  for (const dz of [-.65,.65]) {
    for (const dx of [-1.15,0,1.15]) box('steel',cx+dx,y+1.03,cz+dz,.055,.56,.055);
    box('wood',cx,y+1.24,cz+dz,2.42,.14,.065);
  }
  crate(cx+.32,y+.87,cz);
  return gateLatch;
}
