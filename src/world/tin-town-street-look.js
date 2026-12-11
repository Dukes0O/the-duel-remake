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

  // ---- The kerb posts: timber, or a length of pipe, each with a cap.
  const posts = plan.posts.map((post, index) => {
    const y = heightAt(post.x, post.z), timber = index % 2 === 0;
    if (timber) box('frame', w.post.radius * 1.7, w.post.high, w.post.radius * 1.7, palette.plank, post.x, y + w.post.high / 2, post.z, [0, r() * .4, 0]);
    else put('frame', cylinder(w.post.radius * .8, w.post.high, 8), palette.iron, post.x, y + w.post.high / 2, post.z);
    box('frame', .26, .05, .26, palette.girder, post.x, y + w.post.high, post.z);
    return {x: post.x, z: post.z, y};
  });

  // ---- The lines: rope sagging between two posts, with washing or rag strips pinned along it.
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
    const washing = span.kind === 'washing', count = Math.floor(length / (washing ? .95 : .55));
    for (let k = 0; k < count; k++) {
      const t = (k + .75) / (count + .5), p = along(a, b, t);
      if (washing) {
        // A shirt, a sheet or a sack, pinned at its top, hanging no more than 0.36 m.
        const wide = .3 + r() * .25, high = .22 + r() * (line.up - line.sag - line.lowest - .3);
        box('cloth', wide, high, .012, pick(palette.cloth), p.x, p.y - high / 2 - .01, p.z, [0, yaw + Math.PI / 2, (r() - .5) * .2]);
      } else {
        const high = .18 + r() * .12;
        box('cloth', .1, high, .01, pick([...palette.cloth, ...palette.patch]), p.x, p.y - high / 2 - .01, p.z, [0, yaw + Math.PI / 2, (r() - .5) * .5]);
      }
    }
  }

  // ---- The stalls: four posts, a closed back of sheet, a counter of planks with sheet under it, a tin awning sloping to the back.
  const s = w.stall;
  for (const stall of plan.stalls) {
    const y0 = heightAt(stall.x, stall.z), f = frame(stall.x, stall.z, stall.heading, y0), hw = s.width / 2, hd = s.depth / 2;
    // +v is the front, to the street.
    for (const [u, v, high] of [[-hw, hd, s.awningFront], [hw, hd, s.awningFront], [-hw, -hd, s.awningBack], [hw, -hd, s.awningBack]]) boxIn(f, 'frame', .09, high, .09, palette.plank, u, high / 2, v);
    // The back: sheet from the ground to the awning, the sides half way.
    const back = stripOfSheet(s.width, s.awningBack - .05);
    putIn(f, 'sheet', back, pick(palette.sheet), 0, 0, -hd + .05);
    for (const side of [-1, 1]) putIn(f, 'sheet', stripOfSheet(s.depth - .2, 1.1), pick(palette.patch), side * (hw - .04), 0, 0, [0, Math.PI / 2, 0]);
    // The counter: planks across the front half, a sheet front under them.
    for (let k = 0; k < 4; k++) boxIn(f, 'frame', s.width - .1, .05, .19, pick([palette.plank, palette.girder]), 0, s.counter, hd - .14 - k * .2);
    putIn(f, 'sheet', stripOfSheet(s.width - .1, s.counter - .05), pick(palette.sheet), 0, 0, hd - .04);
    // The awning: one sheet over the whole stall and past its front, sloping down to the back.
    const rise = (s.awningFront - s.awningBack) / s.depth, slope = Math.atan(rise), run = Math.hypot(s.depth + s.overhang, (s.depth + s.overhang) * rise);
    boxIn(f, 'sheet', s.width + .2, .03, run, pick(palette.sheet), 0, (s.awningBack + s.awningFront + s.overhang * rise) / 2 + .03, s.overhang / 2, [-slope, 0, 0]);
    // Goods on the counter: crates, a pot or two, a pile of sacking.
    for (let k = 0; k < 3; k++) {
      const u = -hw + .5 + k * (s.width - 1) / 2 + (r() - .5) * .3;
      if (k === 1) putIn(f, 'sheet', cylinder(.14, .26, 10), pick(palette.patch), u, s.counter + .16, hd - .35);
      else boxIn(f, 'frame', .42, .26, .32, palette.plank, u, s.counter + .16, hd - .35, [0, (r() - .5) * .4, 0]);
    }
    boxIn(f, 'sheet', .5, .1, .3, pick(palette.cloth), (r() - .5) * .8, s.counter + .08, hd - .7, [0, r(), 0]);
    // A stool behind the counter.
    boxIn(f, 'frame', .32, .05, .32, palette.plank, (r() - .5) * 1.2, .55, -.3);
    for (const [u, v] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) boxIn(f, 'frame', .04, .53, .04, palette.girder, u + 0, .27, v - .3);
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
