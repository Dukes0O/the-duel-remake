// West Street's market (WEST-STREET-STANDING, 11 December 2026): what stands along Tin Town's West Street, so that it reads as a
// street and not open flats. The design is on the card (docs/board/cards/WEST-STREET-STANDING.md). West Street is the line from the
// yard (z = 0 through the centre); it is the furnace's road and the gas runs' road and keeps 10 m either side clear, as the shacks
// do. Its south side has no room (job 4's safe road keeps its own 10 m through the West Yard, which stays open), so everything
// stands on the north side, in the open ground between the West Row and the old block (the West End's blocks keep 4 m from any
// other solid, so the West Row's own front stays as it is): kerb posts with lines strung between them, three stalls facing the
// street, a wagon, a hand cart and barrels.
//
// Every thing standing here is taller than a wheel and solid (westStreetSolids, in SCABLANDS_SOLIDS); the lines and the washing
// hang 2.1 m up or more, and a person walks under them as under the Stacks' washing. Places are fixed offsets east and south of
// the town's centre (north is negative), so they move with Tin Town. tools/test-west-street.mjs checks every rule they keep
// against the real files. This module holds the plan only; tin-town-street-look.js draws it. Nothing here changes race state.
import {LAND} from './scablands-names.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';

export const WEST_STREET = Object.freeze({
  // The kerb: posts 11 m north of the street's line, a lamp-less line of rope between each two.
  kerb: -11,
  posts: Object.freeze([-55.1, -51.2, -46.4, -41.2, -33.8]),
  post: Object.freeze({radius: .11, high: 3.1}),
  // A line is tied 2.98 m up and sags 0.28 m at its middle; what hangs from it reaches no lower than 2.1 m.
  line: Object.freeze({up: 2.98, sag: .28, lowest: 2.1}),
  // Each span carries washing or rag strips, or hangs bare.
  spans: Object.freeze(['washing', 'rags', 'washing', 'rags']),
  // Three stalls, their fronts to the street 13.6 m north of its line: a plank counter on four posts, a tin awning over it.
  stalls: Object.freeze([-53.6, -48.8, -44]),
  stall: Object.freeze({front: -13.6, width: 3.2, depth: 2, counter: 1.0, awningFront: 2.6, awningBack: 2.2, overhang: .4}),
  // A wagon behind the stalls, along the street, a wheel off and that corner on a block; a hand cart near the street, shafts down.
  wagon: Object.freeze({at: Object.freeze([-50, -21]), length: 4, width: 2.1, high: 1.35, heading: 0}),
  handCart: Object.freeze({at: Object.freeze([-36.8, -13]), length: 2.4, width: 1.2, high: 1.3, heading: .1}),
  // Barrels stand in twos and threes, 0.95 m tall (above a wheel), inside a ring of this radius.
  barrels: Object.freeze([
    Object.freeze({at: Object.freeze([-53.8, -18]), count: 3}),
    Object.freeze({at: Object.freeze([-48.2, -17.8]), count: 2}),
    Object.freeze({at: Object.freeze([-40.3, -15.9]), count: 2}),
  ]),
  barrel: Object.freeze({radius: .29, high: .95, ring: .62}),
});

// The plan for a land: every thing's place in the world, with its footprint as a solid (a turned box or a round post).
// {posts: [{x, z, ground}], lines: [{from, to, kind}], stalls: [{x, z, heading, ...}], wagon, handCart, barrels: [{x, z, pieces}]}
export function westStreetStanding(land = LAND) {
  const at = (east, south) => land.at('tin-town', east, south), w = WEST_STREET, ground = scablandsSurfaceHeightAt;
  const posts = w.posts.map(east => { const p = at(east, w.kerb); return {x: p.x, z: p.z, ground: ground(p.x, p.z)}; });
  const lines = w.spans.map((kind, index) => ({from: index, to: index + 1, kind}));
  const s = w.stall;
  const stalls = w.stalls.map((east, index) => { const p = at(east, s.front - s.depth / 2); return {index, x: p.x, z: p.z, heading: 0, ground: ground(p.x, p.z)}; });
  const wagonAt = at(...w.wagon.at), cartAt = at(...w.handCart.at);
  const barrels = w.barrels.map(({at: [east, south], count}, group) => {
    const middle = at(east, south);
    // Two stand side by side; a third stands behind them.
    const offsets = count === 3 ? [[-.31, .18], [.31, .18], [0, -.34]] : [[-.31, 0], [.31, 0]];
    return {group, x: middle.x, z: middle.z, pieces: offsets.map(([dx, dz]) => ({x: middle.x + dx, z: middle.z + dz}))};
  });
  return {posts, lines, stalls, wagon: {...w.wagon, x: wagonAt.x, z: wagonAt.z}, handCart: {...w.handCart, x: cartAt.x, z: cartAt.z}, barrels};
}

// The solids: one row a thing, as SCABLANDS_SOLIDS keeps them ({id, kind, shape, x, z, halfX, halfZ, heading, height, base}).
// A stall's box holds its awning; a cart's holds its wheels and shafts.
export function westStreetSolids(land = LAND) {
  const plan = westStreetStanding(land), w = WEST_STREET, s = w.stall, ground = scablandsSurfaceHeightAt, out = [];
  const lowest = (x, z, halfX, halfZ, heading = 0) => {
    const c = Math.cos(heading), n = Math.sin(heading);
    return Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => ground(x + c * u * halfX + n * v * halfZ, z - n * u * halfX + c * v * halfZ)));
  };
  plan.posts.forEach((post, index) => out.push({id: `tin-town-west-street-post-${index + 1}`, kind: 'post', shape: 'ellipse', x: post.x, z: post.z,
    halfX: w.post.radius + .03, halfZ: w.post.radius + .03, heading: 0, height: w.post.high, base: post.ground}));
  for (const stall of plan.stalls) {
    // The awning reaches past the front (south, towards the street) by its overhang.
    // Placed from the town's centre in one step, so the box moves with Tin Town exactly.
    const halfX = s.width / 2 + .05, halfZ = (s.depth + s.overhang) / 2 + .1, {x, z} = land.at('tin-town', w.stalls[stall.index], s.front - s.depth / 2 + s.overhang / 2);
    out.push({id: `tin-town-west-street-stall-${stall.index + 1}`, kind: 'building', shape: 'box', x, z, halfX, halfZ, heading: 0,
      height: s.awningFront + .15, base: lowest(x, z, halfX, halfZ)});
  }
  for (const [name, cart] of [['wagon', plan.wagon], ['hand-cart', plan.handCart]]) {
    const halfX = cart.length / 2 + .05, halfZ = cart.width / 2 + .05;
    out.push({id: `tin-town-west-street-${name}`, kind: 'vehicle', shape: 'box', x: cart.x, z: cart.z, halfX, halfZ, heading: cart.heading,
      height: cart.high, base: lowest(cart.x, cart.z, halfX, halfZ, cart.heading)});
  }
  for (const group of plan.barrels) out.push({id: `tin-town-west-street-barrels-${group.group + 1}`, kind: 'prop', shape: 'ellipse', x: group.x, z: group.z,
    halfX: w.barrel.ring, halfZ: w.barrel.ring, heading: 0, height: w.barrel.high, base: ground(group.x, group.z)});
  return out;
}
