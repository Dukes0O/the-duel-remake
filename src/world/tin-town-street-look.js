// West Street's market drawn (WEST-STREET-STANDING): the plan in tin-town-street.js, drawn in code with the Stacks' own kit (the
// same plank, iron, sheet and cloth colours, merged by material, with the scrap wear), so the stalls and carts look as worn as the
// shacks they stand by. One group, "Tin Town West Street", of three meshes: iron and wood, sheet, and the washing on the lines,
// which a person walks under (nothing of it hangs below 2.1 m). Everything else stands inside its solid (tin-town-street.js).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {LAND} from './scablands-names.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {nearGroundHeightAt} from './near-ground.js';
import {createScrapWear} from './scrap-look.js';
import {shackKit} from './tin-town-shacks.js';
import {WEST_STREET, westStreetStanding} from './tin-town-street.js';

const mulberry = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SEED = 0x5e1157;

export const drawnStreetGround = (x, z) => nearGroundHeightAt(x, z, scablandsSurfaceHeightAt);
export function createWestStreet({land = LAND, heightAt = drawnStreetGround} = {}) {
  const plan = westStreetStanding(land), w = WEST_STREET, r = mulberry(SEED), group = new THREE.Group();
  group.name = 'Tin Town West Street';
  const {assembly, palette, stripOfSheet} = shackKit(), kit = assembly(), {put, box, strut} = kit;
  const pick = list => list[Math.floor(r() * list.length)];
  const cylinder = (radius, length, segments = 10, open = false) => new THREE.CylinderGeometry(radius, radius, length, segments, 1, open);
  // A frame of its own for a thing: a point (u along its x, y up, v along its z) turned by its heading, and the turn to give a piece.
  const frame = (x, z, heading, y0) => {
    const c = Math.cos(heading), s = Math.sin(heading);
    return {at: (u, y, v) => [x + c * u + s * v, y0 + y, z - s * u + c * v], turn: (pitch = 0, yaw = 0, roll = 0) => [pitch, heading + yaw, roll]};
  };
  const putIn = (f, kind, geometry, colour, u, y, v, turn) => { const [px, py, pz] = f.at(u, y, v); put(kind, geometry, colour, px, py, pz, f.turn(...(turn ?? []))); };
  const boxIn = (f, kind, sx, sy, sz, colour, u, y, v, turn) => putIn(f, kind, new THREE.BoxGeometry(sx, sy, sz), colour, u, y, v, turn);
  const strutIn = (f, kind, a, b, thick, colour) => strut(kind, f.at(...a), f.at(...b), thick, colour);

  // Weathered tones, mixed from the shacks' own colours: plank darkened by soot and age, stained with rust, bleached grey.
  const mix = (a, b, t) => a.clone().lerp(b, t);
  const old = [mix(palette.plank, palette.dark, .25), mix(palette.plank, palette.dark, .45), mix(palette.girder, palette.dark, .3),
    mix(palette.plank, palette.sheet[0], .35), mix(palette.plank, palette.patch[2], .45), mix(palette.girder, palette.sheet[2], .25), palette.girder];
  const soot = [palette.dark, mix(palette.dark, palette.plank, .3), mix(palette.dark, palette.sheet[0], .25)];
  const rag = [...palette.cloth.map(colour => mix(colour, palette.dark, .15)), mix(palette.patch[5], palette.dark, .1), mix(palette.cloth[1], palette.dark, .35)];

  // A cloth hanging from its top edge: a sheet of a few cells that bellies out and hangs a little slack between its two pins; a
  // torn one has a ragged bottom edge. Made with its top at y = 0, hanging down, facing +z.
  const hanging = (wide, high, torn, belly = .05) => {
    const g = new THREE.PlaneGeometry(wide, high, 4, 3), p = g.attributes.position;
    g.translate(0, -high / 2, 0);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), down = -y / high, across = x / wide + .5;
      let ny = y - .035 * Math.sin(Math.PI * across) * (1 - down);
      if (torn && down > .99) ny += high * (.12 + .38 * r()) * (k % 2 ? 1 : .4);
      p.setXYZ(k, x, ny, belly * Math.sin(Math.PI * across) * down + .02 * Math.sin(x * 9 + down * 4));
    }
    g.computeVertexNormals();
    return g;
  };

  // ---- The kerb posts: timber, or a length of pipe, each with a cap.
  const posts = plan.posts.map((post, index) => {
    const y = heightAt(post.x, post.z), timber = index % 2 === 0;
    if (timber) box('frame', w.post.radius * 1.7, w.post.high, w.post.radius * 1.7, pick(old), post.x, y + w.post.high / 2, post.z, [0, r() * .4, 0]);
    else put('frame', cylinder(w.post.radius * .8, w.post.high, 8), palette.iron, post.x, y + w.post.high / 2, post.z);
    box('frame', .26, .05, .26, palette.girder, post.x, y + w.post.high, post.z);
    return {x: post.x, z: post.z, y};
  });

  // ---- The lines: rope sagging between two posts, with washing or rag strips pinned along it. Each piece hangs as cloth; some
  // are torn. Nothing hangs lower than the line's lowest (2.1 m).
  const line = w.line;
  const along = (a, b, t) => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: (a.y + (b.y - a.y) * t) + line.up - line.sag * 4 * t * (1 - t)});
  for (const span of plan.lines) {
    const a = posts[span.from], b = posts[span.to], length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const p = along(a, b, k / steps), q = along(a, b, (k + 1) / steps);
      strut('cloth', [p.x, p.y, p.z], [q.x, q.y, q.z], .018, palette.iron);
    }
    if (span.kind === 'bare') continue;
    const washing = span.kind === 'washing';
    let t = .07;
    while (t < .93) {
      const p = along(a, b, t), room = p.y - heightAt(p.x, p.z) - line.lowest - .04;
      if (washing) {
        // A shirt with its arms out, a sheet, a sack or a pair of trousers, as big as the line has room for.
        const kind = Math.floor(r() * 4), wide = [.62, .95, .55, .42][kind] * (.85 + r() * .3), high = Math.min(room, [.5, .6, .42, .6][kind] * (.85 + r() * .25));
        const colour = pick(rag), torn = r() < .3, turn = [0, yaw + Math.PI / 2, 0];
        put('cloth', hanging(wide, high, torn), colour, p.x, p.y - .01, p.z, [(r() - .5) * .25, turn[1], (r() - .5) * .06]);
        if (kind === 0) for (const side of [-1, 1]) {
          // The sleeves, hanging down and out from the shoulders.
          const sleeve = hanging(.16, Math.min(room - .02, .3), false, .02), dir = {x: (b.x - a.x) / length, z: (b.z - a.z) / length}, off = side * (wide / 2 + .05);
          put('cloth', sleeve, colour, p.x + dir.x * off, p.y - .04, p.z + dir.z * off, [0, turn[1], side * .5]);
        }
        t += (wide + .16 + r() * .25) / length;
      } else {
        // Rag strips: long, narrow and torn.
        const high = Math.min(room, .3 + r() * .2);
        put('cloth', hanging(.09 + r() * .06, high, true, .01), pick([...rag, ...palette.patch]), p.x, p.y - .01, p.z, [(r() - .5) * .3, yaw + Math.PI / 2, (r() - .5) * .3]);
        t += (.3 + r() * .25) / length;
      }
    }
  }

  // ---- The stalls: rough posts, walls of uneven boards stained with soot and rust and patched with sheet, a counter of odd planks,
  // and an awning of patched tin, or of canvas, sagging between its beams. Each stall sells its own trade: the tinker's crates, tins
  // and tools; the cloth seller's folded cloth and bolts; food and water, in sacks and jars, with a pot on the counter.
  const s = w.stall;
  // A wall of boards from u0 to u1 at v, `high` tall, along u (or along v when `side`): each board its own width, height and
  // colour, a few leaning or gone; a band of soot along the foot.
  const boards = (f, from, to, at, high, side, face) => {
    let u = from;
    while (u < to - .05) {
      const width = Math.min(to - u, .15 + r() * .14), mid = u + width / 2, tall = high * (.9 + r() * .1);
      u += width + .008 + r() * .02;
      if (r() < .06) continue;
      const colour = pick(old), lean = (r() - .5) * .03;
      if (side) boxIn(f, 'frame', .035, tall, width, colour, at, tall / 2, mid, [0, 0, lean]);
      else boxIn(f, 'frame', width, tall, .035, colour, mid, tall / 2, at, [lean, 0, 0]);
      // Soot and wet stains climb the board's foot on the side that faces the stall.
      const stain = .1 + r() * .3;
      if (side) boxIn(f, 'frame', .006, stain, width * .95, pick(soot), at + face * .021, stain / 2 + .01, mid);
      else boxIn(f, 'frame', width * .95, stain, .006, pick(soot), mid, stain / 2 + .01, at + face * .021);
    }
  };
  // A patch of sheet nailed over a wall, facing the stall.
  const patchOn = (f, u, v, y, wide, tall, turn) => putIn(f, 'sheet', stripOfSheet(wide, tall), pick([...palette.patch, ...palette.sheet]), u, y, v, turn);
  // A sheet of tin laid on the awning, its corrugations running down the slope: from (u, y, v) at its front edge, `length` back,
  // dipping `sag` m at its middle.
  const tin = (f, u, wide, frontY, frontV, length, angle, sag, colour) => {
    const half = length / 2, dip = Math.atan2(sag, half);
    putIn(f, 'sheet', stripOfSheet(wide, half + .02), colour, u, frontY, frontV, [-Math.PI / 2 - angle - dip, 0, 0]);
    const midY = frontY - half * Math.sin(angle + dip), midV = frontV - half * Math.cos(angle + dip);
    putIn(f, 'sheet', stripOfSheet(wide, half + .02), colour, u, midY, midV, [-Math.PI / 2 - angle + dip, 0, 0]);
  };
  for (const stall of plan.stalls) {
    const y0 = heightAt(stall.x, stall.z), f = frame(stall.x, stall.z, stall.heading, y0), hw = s.width / 2, hd = s.depth / 2, trade = stall.index % 3;
    // +v is the front, to the street. Rough posts, each leaning a little.
    for (const [u, v, high] of [[-hw, hd, s.awningFront], [hw, hd, s.awningFront], [-hw, -hd, s.awningBack], [hw, -hd, s.awningBack]])
      boxIn(f, 'frame', .1, high, .1, pick(old), u, high / 2, v, [(r() - .5) * .03, 0, (r() - .5) * .03]);
    // The back wall to the awning, the sides half way; sheet patches over the boards.
    boards(f, -hw + .06, hw - .06, -hd + .06, s.awningBack - .08, false, 1);
    for (const side of [-1, 1]) boards(f, -hd + .1, hd - .25, side * (hw - .05), 1.15, true, -side);
    patchOn(f, -hw + .5 + r() * .8, -hd + .1, .3 + r() * .5, .7 + r() * .3, .5 + r() * .3);
    patchOn(f, hw - .6, -hd + .1, 1.1 + r() * .3, .5, .45);
    // The counter: odd planks laid across the front, a front of boards under it with a sheet patched over the gap.
    let v = hd - .06;
    while (v > hd - .85) {
      const deep = .14 + r() * .1;
      boxIn(f, 'frame', s.width - .12 - r() * .2, .04 + r() * .03, deep, pick(old), (r() - .5) * .1, s.counter + (r() - .5) * .02, v - deep / 2, [0, (r() - .5) * .02, (r() - .5) * .02]);
      v -= deep + .01;
    }
    boards(f, -hw + .06, hw - .06, hd - .03, s.counter - .03, false, 1);
    patchOn(f, (r() - .5) * 1.2, hd + .01, .15 + r() * .3, .6, .4);
    // The awning: beams front and back, and tin sheets of different colours overlapping, one or two sagging; or a canvas.
    const rise = (s.awningFront - s.awningBack) / s.depth, angle = Math.atan(rise), frontV = hd + s.overhang, frontY = s.awningFront + s.overhang * rise + .02;
    const length = Math.hypot(s.depth + s.overhang, (s.depth + s.overhang) * rise);
    for (const [bv, by] of [[hd, s.awningFront], [-hd, s.awningBack]]) boxIn(f, 'frame', s.width + .05, .1, .1, pick(old), 0, by - .03, bv);
    if (trade === 1) {
      // Canvas, sagging between the beams, its front edge torn into strips.
      const g = new THREE.PlaneGeometry(s.width + .1, length, 6, 6), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), t = y / length + .5, q = x / (s.width + .1) + .5; p.setZ(k, -(.16 * Math.sin(Math.PI * t) + .05 * Math.sin(Math.PI * q)) * Math.sin(Math.PI * t)); }
      g.computeVertexNormals();
      const canvas = mix(palette.cloth[0], palette.dark, .3);
      putIn(f, 'sheet', g, canvas, 0, (frontY + s.awningBack) / 2 + .02, (frontV - hd) / 2, [-Math.PI / 2 - angle, 0, 0]);
      for (let k = 0; k < 9; k++) {
        const u = -hw + .1 + k * (s.width - .2) / 8 + (r() - .5) * .1;
        putIn(f, 'sheet', hanging(.14 + r() * .1, .1 + r() * .2, true, .01), canvas, u, frontY - .01, frontV - .02, [(r() - .5) * .3, 0, (r() - .5) * .2]);
      }
    } else {
      const sheets = 3, wide = (s.width + .1) / sheets;
      for (let k = 0; k < sheets; k++) {
        const u = -(s.width + .1) / 2 + wide * (k + .5), sag = k === (trade === 0 ? 1 : 2) ? .14 : .03 + r() * .03;
        tin(f, u, wide + .06, frontY + k * .012, frontV - r() * .08, length - r() * .1, angle, sag, k === 1 && trade === 2 ? pick(palette.patch) : pick(palette.sheet));
      }
      // A patch of grey sheet laid over a hole.
      putIn(f, 'sheet', stripOfSheet(.6, .5), palette.patch[0], (r() - .5) * 1.4, frontY - .45 * rise - .02, frontV - .6, [-Math.PI / 2 - angle, 0, 0]);
    }
    // ---- The goods, big enough to read from the street.
    const top = s.counter + .04, front = hd - .35;
    if (trade === 0) {
      // Crates, one open with dark inside, a heap of tins, and a pick and a shovel leaning on the front post.
      boxIn(f, 'frame', .56, .38, .42, pick(old), -hw + .5, top + .19, front - .05, [0, .1, 0]);
      boxIn(f, 'frame', .5, .02, .36, palette.dark, -hw + .5, top + .39, front - .05, [0, .1, 0]);
      boxIn(f, 'frame', .46, .34, .38, pick(old), -hw + .55, top + .38 + .17, front - .1, [0, -.15, 0]);
      const tins = [[0, 0], [.19, 0], [.38, 0], [.095, 1], [.285, 1], [.19, 2]];
      for (const [du, row] of tins) putIn(f, 'sheet', cylinder(.085, .15, 10), pick([palette.iron, palette.patch[0], palette.patch[3], palette.sheet[4]]), .1 + du, top + .075 + row * .155, front);
      boxIn(f, 'frame', .5, .25, .35, pick(old), hw - .45, top + .125, front, [0, .3, 0]);
      strutIn(f, 'frame', [-hw + .25, .02, hd + .3], [-hw + .1, 1.25, hd + .12], .05, palette.plank);
      boxIn(f, 'frame', .28, .34, .03, palette.iron, -hw + .26, .2, hd + .31, [-.15, 0, -.12]);
      strutIn(f, 'frame', [hw - .4, .02, hd + .3], [hw - .3, 1.2, hd + .12], .05, palette.girder);
      boxIn(f, 'frame', .44, .06, .06, palette.iron, hw - .3, 1.2, hd + .12, [0, 0, .3]);
    } else if (trade === 1) {
      // Folded cloth in stacks, two bolts lying, and a blanket hung over the counter's front.
      for (const [u, layers] of [[-hw + .45, 5], [-.1, 4], [hw - .7, 3]]) for (let k = 0; k < layers; k++)
        boxIn(f, 'sheet', .5, .085, .38, pick(rag), u + (r() - .5) * .05, top + .045 + k * .09, front, [0, (r() - .5) * .15, 0]);
      for (const [u, v] of [[.55, front + .1], [.55, front - .2]]) putIn(f, 'sheet', cylinder(.11, .7, 10), pick(rag), u, top + .11, v, [0, 0, Math.PI / 2]);
      putIn(f, 'sheet', hanging(.95, .7, true, .02), pick(rag), .3, top + .02, hd + .05, [0, 0, 0]);
    } else {
      // Sacks standing on the counter, jars, and a black pot; soot up the back wall behind the pot.
      for (const u of [-hw + .35, -hw + .75, -hw + .55]) putIn(f, 'sheet', new THREE.CylinderGeometry(.13, .19, .46, 9), pick([...palette.cloth, mix(palette.cloth[0], palette.dark, .3)]), u, top + .23, front - (u === -hw + .55 ? .3 : 0), [(r() - .5) * .2, r(), (r() - .5) * .2]);
      for (let k = 0; k < 4; k++) putIn(f, 'sheet', new THREE.CylinderGeometry(.07, .1, .24, 9), pick([palette.patch[1], palette.patch[2], palette.patch[5]]), .05 + k * .2, top + .12, front + .05);
      putIn(f, 'frame', new THREE.CylinderGeometry(.24, .2, .32, 12), palette.dark, hw - .55, top + .16, front - .15);
      boxIn(f, 'frame', .5, .03, .5, palette.iron, hw - .55, top + .33, front - .15);
      boxIn(f, 'frame', .8, 1.1, .008, palette.dark, hw - .55, s.counter + .6, -hd + .1);
    }
    // A stool behind the counter.
    boxIn(f, 'frame', .32, .05, .32, pick(old), (r() - .5) * 1.2, .55, -.3);
    for (const [u, vv] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) boxIn(f, 'frame', .04, .53, .04, palette.girder, u, .27, vv - .3);
  }

  // ---- The wagon: a plank bed on four wheels, its front left wheel off and leaning on the side, that corner on a block.
  {
    const c = plan.wagon, y0 = heightAt(c.x, c.z), f = frame(c.x, c.z, c.heading, y0), hl = c.length / 2 - .05, hw = c.width / 2 - .15;
    const wheel = (u, v, turn) => { putIn(f, 'frame', cylinder(.46, .09, 14), palette.dark, u, .46, v, turn); putIn(f, 'frame', cylinder(.1, .14, 8), palette.iron, u, .46, v, turn); };
    // The bed tips a little to the front left, where the block is lower than the wheel.
    const tip = [.04, 0, -.03];
    boxIn(f, 'frame', c.length - .3, .1, c.width - .3, palette.plank, 0, .9, 0, tip);
    for (const v of [-hw, hw]) boxIn(f, 'frame', c.length - .3, .32, .06, palette.girder, 0, 1.1, v, tip);
    for (const u of [-hl + .15, hl - .15]) boxIn(f, 'frame', .06, .32, c.width - .3, palette.girder, u, 1.1, 0, tip);
    for (const [u, v] of [[-hl + .55, -hw - .05], [-hl + .55, hw + .05], [hl - .55, -hw - .05]]) wheel(u, v, [Math.PI / 2, 0, 0]);
    // The fourth wheel leans on the wagon's side; its corner sits on a block of timber.
    putIn(f, 'frame', cylinder(.46, .09, 14), palette.dark, hl - .9, .46, hw + .12, [Math.PI / 2 - .2, 0, 0]);
    boxIn(f, 'frame', .4, .7, .45, palette.plank, hl - .55, .35, hw - .1);
    // Sacks and a crate in the bed.
    boxIn(f, 'sheet', .7, .3, .5, pick(palette.cloth), -.6, 1.1, -.2, [0, .3, 0]);
    boxIn(f, 'frame', .6, .4, .5, palette.plank, .5, 1.15, .15, [0, -.2, 0]);
  }

  // ---- The hand cart: two wheels, a shallow box, its shafts resting on the ground towards the street's east end.
  {
    const c = plan.handCart, y0 = heightAt(c.x, c.z), f = frame(c.x, c.z, c.heading, y0), a = .47, axle = .5;
    for (const v of [-c.width / 2 + .06, c.width / 2 - .06]) putIn(f, 'frame', cylinder(.48, .07, 14), palette.dark, -.15, axle, v, [Math.PI / 2, 0, 0]);
    // The box turns about the axle by `a`, its front (+u) down to the ground: a point (u, y) of the box, y from the axle.
    const lift = (u, y) => [-.15 + u * Math.cos(a) + y * Math.sin(a), axle - u * Math.sin(a) + y * Math.cos(a)];
    const piece = (sx, sy, sz, colour, u, y, v) => { const [pu, py] = lift(u, y); boxIn(f, 'frame', sx, sy, sz, colour, pu, py, v, [0, 0, -a]); };
    piece(1.3, .06, c.width - .25, palette.plank, -.1, .12, 0);
    for (const v of [-(c.width - .25) / 2, (c.width - .25) / 2]) piece(1.3, .3, .05, palette.girder, -.1, .3, v);
    piece(.05, .3, c.width - .25, palette.girder, -.75, .3, 0);
    for (const v of [-.32, .32]) { const [u0, y0s] = lift(.5, .1), [u1, y1] = lift(1.25, .1); strutIn(f, 'frame', [u0, y0s, v], [u1, Math.max(.04, y1), v], .06, palette.plank); }
  }

  // ---- The barrels: rusted drums standing in twos and threes, each with two hoops.
  for (const group of plan.barrels) for (const barrel of group.pieces) {
    const y = heightAt(barrel.x, barrel.z), b = w.barrel;
    put('sheet', cylinder(b.radius, b.high, 14), pick(palette.sheet), barrel.x, y + b.high / 2, barrel.z, [0, r() * Math.PI, 0]);
    for (const at of [.25, .7]) put('frame', cylinder(b.radius + .012, .035, 14, true), palette.iron, barrel.x, y + b.high * at, barrel.z);
    box('frame', b.radius * 1.4, .02, b.radius * 1.4, palette.dark, barrel.x, y + b.high + .005, barrel.z, [0, r(), 0]);
  }

  // ---- Merge by material, with the shacks' wear.
  const wear = createScrapWear({paint: 1}), centre = land.at('tin-town');
  wear.uniforms.uScrapInverse.value.makeTranslation(centre.x, heightAt(centre.x, centre.z), centre.z).invert();
  const materials = {
    frame: new THREE.MeshStandardMaterial({name: 'iron and wood', vertexColors: true, roughness: .92, metalness: .08}),
    sheet: new THREE.MeshStandardMaterial({name: 'sheet', vertexColors: true, roughness: .9, metalness: .1, side: THREE.DoubleSide, flatShading: true}),
    cloth: new THREE.MeshStandardMaterial({name: 'washing', vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide}),
  };
  for (const kind of ['frame', 'sheet', 'cloth']) {
    const list = kit.lists[kind];
    if (!list.length) continue;
    if (kind !== 'cloth') wear.apply(materials[kind]);
    const merged = mergeGeometries(list);
    for (const geometry of list) geometry.dispose();
    const mesh = new THREE.Mesh(merged, materials[kind]);
    mesh.name = `Tin Town West Street, ${materials[kind].name}`; mesh.castShadow = true; mesh.receiveShadow = true;
    if (kind === 'cloth') mesh.userData.walkThrough = 'washing cloth';
    group.add(mesh);
  }
  group.userData = {plan, triangles: kit.triangles, dispose() { for (const mesh of group.children) { mesh.geometry.dispose(); mesh.material.dispose(); } }};
  return group;
}
