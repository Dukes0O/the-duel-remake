// Tin Town's yards (SCABLANDS-LAND-REST, round 2; the card's "The ground inside the fence"): the ground inside the fence, so that
// it reads as the inside of a town and not the same cracked mud as the open land. Two things, both drawn in code:
//
// Trodden paths, where the town already walks: the job lines inside the fence (the streets), every leg of the townspeople's walks,
// a path from each ground-floor door along its block's front and on to the nearest street or walk, and from each block to the
// town's well, the pump under the water tower. A path is paint on the ground: packed earth, darker and smoother than the mud, with
// soft edges. It blocks nothing and hides no marker.
//
// Low scrap: drums on their side, tyres, crates, planks, pipe, buckets, sheet leant against a deck and small heaps, from one seeded
// sequence, round the decks of the stacks (never on a street front) and at the inside foot of the open west fence's runs. Every
// piece is under 0.6 m high, below a wheel's height (WHEEL_HEIGHT, 0.9 m), so by the solid rule a wheel climbs it and it is not in
// the cars' solids; on foot it is in Tin Town's walking outlines. Every piece keeps clear of what the story uses (KEEP_CLEAR below,
// the townspeople's walks, the job lines and the way from the Ridge Road's end to the gate); tools/test-tin-town-size.mjs checks
// the same rules against the game's own files.
//
// tinTownYards() is the plan as plain data; createTinTownYards() draws it. Nothing here changes race state.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {LAND} from './scablands-names.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {createScrapWear} from './scrap-look.js';
import {nearGroundHeightAt} from './near-ground.js';
import {tinTownLayout, tinTownWestEnd, tinTownWestFence, tinTownDoors, tinTownSolids, shackKit, TIN_TOWN_ROADS, WEST_FENCE} from './tin-town-shacks.js';
import {TOWN_PEOPLE, TOWN_BACKGROUND, WALKER_COMPANIONS} from './open/content/people-town.js';

export const YARDS = Object.freeze({
  seed: 0x7a4d5,
  // The fence's inside: paths stop here (the ring fence stands at 88 m, the open west fence at 91 m).
  inside: 86,
  // The old block (tintown.glb) fills the middle; streets begin at its edge.
  middle: 18,
  street: 5, walk: 1.8, door: 1.3, lane: 1.6, wellPath: 1.6,
  // The pump under the water tower (Night 2's pump), east and south of the centre.
  well: Object.freeze({east: -15, south: -39.75, apron: 4}),
  tallest: .6,
  clear: Object.freeze({spot: 3.5, walk: 2.5, jobLine: 9, fenceJobLine: 12.5, way: 8, alley: 1.4}),
});

// The spots the story, the jobs and the arcade name within reach of where scrap may lie (round the blocks and along the open west
// fence), east and south of the centre, read from the files named. tools/test-tin-town-size.mjs reads every such spot from the files
// themselves and fails if a piece of scrap stands within 3.5 m of one, so a spot that moves is caught there and written here again.
const KEEP_CLEAR = Object.freeze([
  // jobs/night-2-sites.js: the west gap, the pump, the lamps, the Ash Men's south-west entries
  [-86, 0], [-15, -39.75], [26.5, 70.25], [50.95, -13.5], [-20.26, -84.61], [-22.17, -84.13], [-24.08, -83.6], [-25.97, -83.03],
  [-27.85, -82.42], [-29.72, -81.77], [-21.45, -85.29], [-28.17, -83.35],
  // jobs/night-2.js: the west landing, the scout
  [-91, 8], [-13.5, -39.75],
  // jobs/town-raid.js
  [-63, 38], [40, 18],
  // open/arcade-place.js: the cabinets
  [-5.45, -43.4], [-6.2, -43.4], [-5.45, -45], [-5.45, -45.75], [-6.05, -44.2], [-5.3, -44.2],
  // open/building-rule.js: the forge shed and the wash shed
  [-7.5, -42.59], [26, 47.91],
  // open/content/dace-goes-looking-places.js
  [-4, -40], [-1.7, -40], [-7.8, -37.8], [-2.65, -37.9], [-2.65, -42], [-2.65, -39.8], [-6.3, -41.75],
  // open/content/trade-places.js: the trading spot
  [26, 39],
  // open/content/home-mule-jobs.js, market-day-places.js
  [42, 14], [22, 35],
  // open/content/people-town.js: stops
  [5, -54], [16.25, -53], [6, -54], [-17, -36], [-19, -36], [-7, -36],
  // open/content/runaway-places.js: the hiding places and the gate riders
  [26.7, 49], [25.5, 48.5], [24.7, 45.3], [-7.5, -42], [-47, 30], [6, 70], [11, 75], [16, 70], [21, 75], [26, 70],
  // tin-town-exile-places.js: the exile's barricades
  [-1, 77], [-85, 2], [-49.76, 62.06], [-58.07, 62.17], [-64.5, 58.92], [-69.04, 52.31], [-73.58, 45.71], [-78.12, 39.1],
  [-81.34, 31.32], [-83.25, 22.37], [-85.15, 13.42], [-87.05, 4.47], [-87.05, -4.47], [-85.15, -13.42], [-83.25, -22.37],
  [-81.34, -31.32], [-77.7, -39.49], [-72.33, -46.89], [-66.95, -54.3], [-61.57, -61.7], [-55.28, -67.56], [-48.07, -71.89],
  [-40.87, -76.22], [-33.66, -80.54],
].map(pair => Object.freeze(pair)));

// The pieces of scrap: each one's footprint radius and its height above the ground.
export const SCRAP_PIECES = Object.freeze({
  drum: Object.freeze({radius: .5, high: .58}), cutDrum: Object.freeze({radius: .32, high: .5}), tyre: Object.freeze({radius: .45, high: .24}),
  tyres: Object.freeze({radius: .45, high: .48}), crate: Object.freeze({radius: .45, high: .5}), crates: Object.freeze({radius: .75, high: .5}),
  lean: Object.freeze({radius: .65, high: .6}), pipes: Object.freeze({radius: 1.2, high: .17}), planks: Object.freeze({radius: 1, high: .12}),
  bucket: Object.freeze({radius: .18, high: .3}), heap: Object.freeze({radius: .65, high: .38}),
});
const WALL_KINDS = ['drum', 'drum', 'cutDrum', 'tyre', 'tyres', 'crate', 'crates', 'lean', 'lean', 'pipes', 'planks', 'bucket', 'heap', 'heap'];
const FENCE_KINDS = ['heap', 'heap', 'heap', 'tyre', 'tyres', 'drum', 'pipes', 'planks', 'lean', 'crate'];

const mulberry = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const segment = (x, z, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz, t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
  return {distance: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), x: a.x + dx * t, z: a.z + dz * t};
};
const rectToPoint = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

// The townspeople's walks, as legs: each track's stops in order, the last back to the first.
export function townWalks(land = LAND) {
  const legs = [];
  for (const person of [...TOWN_PEOPLE, ...TOWN_BACKGROUND, ...WALKER_COMPANIONS]) for (const routine of Object.values(person.routine)) {
    if (routine?.kind !== 'track') continue;
    const stops = routine.stops.map(stop => land.at(stop.at[0], stop.at[1], stop.at[2]));
    stops.forEach((stop, index) => { const next = stops[(index + 1) % stops.length]; if (Math.hypot(next.x - stop.x, next.z - stop.z) > .5) legs.push([stop, next]); });
  }
  return legs;
}

const yards = new WeakMap();
// The plan, for a land: {paths: [{kind, width, wear, points: [{x, z}]}], patches: [{kind, x, z, radius, wear}], scrap: [{kind, x, z,
// yaw, radius, high, along: 'wall' | 'fence', variant}]}.
export function tinTownYards(land = LAND) {
  if (yards.has(land)) return yards.get(land);
  const centre = land.at('tin-town'), random = mulberry(YARDS.seed), town = (east, south) => ({x: centre.x + east, z: centre.z + south});
  const fromCentre = (x, z) => Math.hypot(x - centre.x, z - centre.z);
  const roads = TIN_TOWN_ROADS.map(([[ax, az], [bx, bz]]) => [{x: ax, z: az}, {x: bx, z: bz}]);
  const way = WEST_FENCE.way.map(({east, south}) => town(east, south));
  const walks = townWalks(land), doors = tinTownDoors(land);
  const blocks = [...tinTownLayout(land).clusters, ...tinTownWestEnd(land).clusters];
  // Every stack's deck (and the water tower's and watchtower's legs), as rectangles: the scrap keeps off them and the paths go round.
  // Each is its solid's box (tinTownSolids: the deck, and on a West End stack the ladder too), or the deck where no solid stands.
  const townSolids = tinTownSolids(land);
  const solids = new Map(townSolids.map(solid => [solid.id.replace(/-(water-tower|watchtower|radio-pole)$/, ''), solid]));
  const decks = blocks.flatMap(block => block.slots.filter(slot => slot.kind !== 'open' && (slot.levels > 0 || slot.kind !== 'shack')).map(slot => {
    const solid = solids.get(`tin-town-cluster-${block.index + 1}-slot-${slot.slot + 1}`);
    const halfX = solid ? Math.max(solid.halfX, slot.cell.w / 2 + .4) : slot.kind === 'shack' ? slot.cell.w / 2 + .4 : 2;
    const halfZ = solid ? Math.max(solid.halfZ, slot.cell.d / 2 + .4) : slot.kind === 'shack' ? slot.cell.d / 2 + .4 : 2;
    return {block, slot, x0: slot.x - halfX, x1: slot.x + halfX, z0: slot.z - halfZ, z1: slot.z + halfZ};
  }));
  const well = town(YARDS.well.east, YARDS.well.south);

  // ---- The paths ----
  const paths = [], patches = [];
  // A line inside the fence and outside the old block's middle, as points a metre or so apart.
  const clipped = (a, b) => {
    const out = [], length = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(1, Math.ceil(length));
    let run = [];
    for (let step = 0; step <= steps; step++) {
      const x = a.x + (b.x - a.x) * step / steps, z = a.z + (b.z - a.z) * step / steps, r = fromCentre(x, z);
      if (r <= YARDS.inside && r >= YARDS.middle) run.push({x, z});
      else if (run.length) { out.push(run); run = []; }
    }
    if (run.length) out.push(run);
    return out.filter(points => points.length > 2);
  };
  for (const [a, b] of roads) for (const points of clipped(a, b)) paths.push({kind: 'street', width: YARDS.street, wear: .65, points});
  for (const [a, b] of walks) for (const points of clipped(a, b)) paths.push({kind: 'walk', width: YARDS.walk, wear: .8, points});
  const network = () => paths.filter(path => path.kind === 'street' || path.kind === 'walk').flatMap(path => path.points.slice(1).map((point, index) => [path.points[index], point]));
  // A straight leg is clear when it runs over no deck (a metre of slack) and not through the old block's middle.
  const clearLeg = (a, b, skip = null) => {
    const length = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(1, Math.ceil(length / .5));
    for (let step = 1; step < steps; step++) {
      const x = a.x + (b.x - a.x) * step / steps, z = a.z + (b.z - a.z) * step / steps;
      if (fromCentre(x, z) < YARDS.middle || fromCentre(x, z) > YARDS.inside) return false;
      if (decks.some(deck => deck !== skip && rectToPoint(deck, x, z) < .8)) return false;
    }
    return true;
  };
  // The nearest point of the network from a point that a clear straight leg reaches, within reach.
  const join = (from, reach) => {
    let best = null;
    for (const [a, b] of network()) {
      const near = segment(from.x, from.z, a, b);
      if (near.distance < .5 || near.distance > reach || (best && near.distance >= best.distance)) continue;
      if (clearLeg(from, near)) best = near;
    }
    return best;
  };
  // Each row of a block, on its front: a lane along the front edge of its decks, from its first door to its last, with a short
  // path from each door to it; then a path from the lane's middle to the nearest street or walk.
  const lanes = [];
  for (const block of blocks) {
    const rows = new Map();
    for (const door of doors.filter(door => door.cluster === block.index)) {
      const key = door.out.x + ',' + door.out.z;
      (rows.get(key) ?? rows.set(key, []).get(key)).push(door);
    }
    for (const row of rows.values()) {
      const out = row[0].out, lift = 1.1;
      // The lane runs 1.1 m in front of the decks' edge.
      const front = row.map(door => ({x: door.deck.x + out.x * lift, z: door.deck.z + out.z * lift, door}));
      const along = out.x ? 'z' : 'x';
      front.sort((a, b) => a[along] - b[along]);
      const line = out.x ? front.map(point => ({x: front.reduce((sum, p) => sum + p.x, 0) / front.length, z: point.z})) : front.map(point => ({x: point.x, z: front.reduce((sum, p) => sum + p.z, 0) / front.length}));
      // The lane runs on past the row's decks at either end, a metre and a half, out of the block's alleys.
      const rowDecks = decks.filter(deck => deck.block === block && row.some(door => door.slot === deck.slot.slot));
      const low = Math.min(...rowDecks.map(deck => along === 'x' ? deck.x0 : deck.z0)), high = Math.max(...rowDecks.map(deck => along === 'x' ? deck.x1 : deck.z1));
      const first = {...line[0]}, last = {...line.at(-1)};
      first[along] = low - 1.5; last[along] = high + 1.5;
      const lane = [first, ...line, last];
      paths.push({kind: 'lane', width: YARDS.lane, wear: .8, points: lane});
      for (const point of front) {
        const foot = {x: point.door.deck.x + out.x * .2, z: point.door.deck.z + out.z * .2}, onLane = out.x ? {x: line[0].x, z: point.z} : {x: point.x, z: line[0].z};
        paths.push({kind: 'door', width: YARDS.door, wear: .85, points: [foot, onLane]});
        patches.push({kind: 'door', x: foot.x + out.x * .4, z: foot.z + out.z * .4, radius: 1.3, wear: .7});
      }
      lanes.push({block, ends: [first, last], out});
    }
  }
  // A lane goes on from whichever end has the nearer street or walk.
  for (const lane of lanes) {
    const joins = lane.ends.map(end => ({end, near: join(end, 40)})).filter(row => row.near).sort((a, b) => a.near.distance - b.near.distance);
    if (joins.length) paths.push({kind: 'lane', width: YARDS.lane, wear: .8, points: [joins[0].end, {x: joins[0].near.x, z: joins[0].near.z}]});
  }
  // The well: from each block's lane to the pump, round the decks. The way is found on a grid of points 3 m apart over the town,
  // joined where a straight leg between them is clear, then pulled straight wherever a longer leg is clear.
  const STEP = 3, SPAN = Math.ceil(YARDS.inside / STEP), WIDE = SPAN * 2 + 1, nodes = new Map();
  for (let i = -SPAN; i <= SPAN; i++) for (let j = -SPAN; j <= SPAN; j++) {
    const x = centre.x + i * STEP, z = centre.z + j * STEP, r = fromCentre(x, z);
    if (r < YARDS.middle + 1 || r > YARDS.inside - 2 || decks.some(deck => rectToPoint(deck, x, z) < 1.2)) continue;
    nodes.set((i + SPAN) * WIDE + j + SPAN, {x, z, i, j});
  }
  const near = point => [...nodes.values()].filter(node => Math.hypot(node.x - point.x, node.z - point.z) < STEP * 1.5 && clearLeg(point, node));
  const route = (from, to) => {
    // Dijkstra over the grid's eight neighbours, from the nodes the start reaches to the nodes that reach the end.
    const cost = new Map(), back = new Map(), open = [], ends = new Set(near(to).map(node => node));
    for (const node of near(from)) { const d = Math.hypot(node.x - from.x, node.z - from.z); cost.set(node, d); back.set(node, null); open.push([d, node]); }
    let goal = null;
    while (open.length) {
      let best = 0;
      for (let k = 1; k < open.length; k++) if (open[k][0] < open[best][0]) best = k;
      const [d, node] = open[best]; open[best] = open.at(-1); open.pop();
      if (d > cost.get(node)) continue;
      if (ends.has(node)) { goal = node; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const next = nodes.get((node.i + di + SPAN) * WIDE + node.j + dj + SPAN);
        if (!next) continue;
        const step = d + Math.hypot(next.x - node.x, next.z - node.z);
        if (step >= (cost.get(next) ?? Infinity) || !clearLeg(node, next)) continue;
        cost.set(next, step); back.set(next, node); open.push([step, next]);
      }
    }
    if (!goal) return null;
    const chain = [to];
    for (let node = goal; node; node = back.get(node)) chain.unshift(node);
    chain.unshift(from);
    const pulled = [chain[0]];
    for (let i = 0; i < chain.length - 1;) {
      let j = chain.length - 1;
      while (j > i + 1 && !clearLeg(chain[i], chain[j])) j--;
      pulled.push(chain[j]); i = j;
    }
    return pulled.map(({x, z}) => ({x, z}));
  };
  const wellEdge = (from) => {
    const d = Math.hypot(from.x - well.x, from.z - well.z);
    return {x: well.x + (from.x - well.x) / d * YARDS.well.apron, z: well.z + (from.z - well.z) / d * YARDS.well.apron};
  };
  for (const block of blocks) {
    const ends = lanes.filter(lane => lane.block === block).flatMap(lane => lane.ends)
      .sort((a, b) => Math.hypot(a.x - well.x, a.z - well.z) - Math.hypot(b.x - well.x, b.z - well.z));
    if (!ends.length || Math.hypot(ends[0].x - well.x, ends[0].z - well.z) < YARDS.well.apron + 2) continue;
    for (const end of ends) {
      const points = route(end, wellEdge(end));
      if (points) { paths.push({kind: 'well', width: YARDS.wellPath, wear: .8, points: bend(points, random)}); break; }
    }
  }
  patches.push({kind: 'well', x: well.x, z: well.z, radius: YARDS.well.apron * 1.1, wear: .9});

  // ---- The scrap ----
  const scrap = [];
  const spots = KEEP_CLEAR.map(([east, south]) => town(east, south));
  const fits = (x, z, piece, {jobLine, block = null, own = null, fence = false}) => {
    const r = piece.radius;
    if (spots.some(spot => Math.hypot(spot.x - x, spot.z - z) < YARDS.clear.spot + r)) return false;
    if (walks.some(([a, b]) => segment(x, z, a, b).distance < YARDS.clear.walk + r)) return false;
    if (roads.some(([a, b]) => segment(x, z, a, b).distance < jobLine + r)) return false;
    if (fence && segment(x, z, way[0], way[1]).distance < YARDS.clear.way + r) return false;
    if (scrap.some(other => Math.hypot(other.x - x, other.z - z) < other.radius + r + .15)) return false;
    if (block && rectToPoint(block.rect, x, z) > 0) return false;
    // Off every solid of the town (the fences' runs, turned as they stand), every deck, and an alley left open between this deck
    // and the next.
    for (const solid of townSolids) {
      const dx = x - solid.x, dz = z - solid.z, c = Math.cos(solid.heading || 0), si = Math.sin(solid.heading || 0);
      const u = dx * c - dz * si, v = dx * si + dz * c;
      if (Math.hypot(Math.max(Math.abs(u) - solid.halfX, 0), Math.max(Math.abs(v) - solid.halfZ, 0)) < r + .05) return false;
    }
    for (const deck of decks) {
      const gap = rectToPoint(deck, x, z) - r;
      if (gap < .05) return false;
      if (deck !== own && gap < YARDS.clear.alley) return false;
    }
    return true;
  };
  const pick = list => list[Math.floor(random() * list.length)];
  // Along the decks: their backs and their alley sides. The front (doors, walkways, ladders' feet) stays clear, and a ladder's side
  // keeps a metre and a half clear round the ladder.
  for (const deck of decks) {
    const {slot, block} = deck;
    if (slot.kind !== 'shack') continue;
    const n = block.turned ? {x: slot.facing, z: 0} : {x: 0, z: slot.facing}, t = {x: Math.abs(n.z), z: Math.abs(n.x)};
    const halfN = n.x ? (deck.x1 - deck.x0) / 2 : (deck.z1 - deck.z0) / 2, halfT = t.x ? (deck.x1 - deck.x0) / 2 : (deck.z1 - deck.z0) / 2;
    // The ladder stands 0.55 m past the end of the shack's floor (tin-town-shacks.js buildSlot).
    const alongHalf = (block.turned ? slot.cell.d : slot.cell.w) / 2, ladder = slot.levels > 1 ? {x: slot.x + t.x * (alongHalf + .55), z: slot.z + t.z * (alongHalf + .55)} : null;
    const sides = [{out: {x: -n.x, z: -n.z}, run: t, half: halfN, length: halfT}, {out: t, run: n, half: halfT, length: halfN}, {out: {x: -t.x, z: -t.z}, run: n, half: halfT, length: halfN}];
    for (const side of sides) for (let along = -side.length + .6; along <= side.length - .3; along += 1.05) {
      if (random() > .68) continue;
      const kind = pick(WALL_KINDS), piece = SCRAP_PIECES[kind], gap = .08 + random() * .25;
      // On a side, keep off the front half-metre of the deck, where the door path and the walkway are.
      const front = side.run === n ? along : -Infinity;
      if (front > side.length - 1) continue;
      const x = slot.x + side.out.x * (side.half + gap + piece.radius) + side.run.x * along, z = slot.z + side.out.z * (side.half + gap + piece.radius) + side.run.z * along;
      if (ladder && Math.hypot(ladder.x - x, ladder.z - z) < 1.5 + piece.radius) continue;
      if (!fits(x, z, piece, {jobLine: YARDS.clear.jobLine, block, own: deck})) continue;
      // A long piece lies along the wall; a sheet leans against it, its foot out from the deck.
      const yaw = Math.atan2(side.run.x, side.run.z) + (random() - .5) * .5;
      scrap.push({kind, x, z, yaw, radius: piece.radius, high: piece.high, along: 'wall', out: side.out, variant: Math.floor(random() * 997)});
    }
  }
  // At the inside foot of the open west fence's standing and leaning runs, where scrap blows up against a fence.
  for (const sheet of tinTownWestFence(land)) {
    if (sheet.state !== 'standing' && sheet.state !== 'leaning') continue;
    // Three tries a sheet: what blows up against a fence lies thick where it can.
    for (let attempt = 0; attempt < 3; attempt++) {
      const kind = pick(FENCE_KINDS), piece = SCRAP_PIECES[kind], inward = .35 + piece.radius + random() * .5;
      const toCentre = Math.hypot(centre.x - sheet.x, centre.z - sheet.z), ux = (centre.x - sheet.x) / toCentre, uz = (centre.z - sheet.z) / toCentre;
      const shift = (random() - .5) * 1.6, x = sheet.x + ux * inward + uz * shift, z = sheet.z + uz * inward - ux * shift;
      if (!fits(x, z, piece, {jobLine: YARDS.clear.fenceJobLine, fence: true})) continue;
      scrap.push({kind, x, z, yaw: sheet.yaw + (random() - .5) * .6, radius: piece.radius, high: piece.high, along: 'fence', out: {x: -ux, z: -uz}, variant: Math.floor(random() * 997)});
    }
  }
  const built = Object.freeze({paths: Object.freeze(paths), patches: Object.freeze(patches), scrap: Object.freeze(scrap)});
  yards.set(land, built);
  return built;
}

// A path that bends a little at each corner (each corner cut once), so a trodden way does not turn on a point.
function bend(points, random) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1], k = .25 + random() * .1;
    out.push({x: b.x + (a.x - b.x) * k, z: b.z + (a.z - b.z) * k}, {x: b.x + (c.x - b.x) * k, z: b.z + (c.z - b.z) * k});
  }
  out.push(points.at(-1));
  return out;
}

// ---- Drawing ---------------------------------------------------------------------------------------------------------------
const LIFT = .05;
// Trodden earth: the crust walked to dust, paler and smoother than the cracked mud round it, varied along its length (linear values).
const EARTH = Object.freeze([[.112, .088, .064], [.096, .077, .058], [.128, .099, .072]]);

// Trodden earth in the shader. Where feet have worn it, the mud's crust is gone: the cracks under it are covered and the dust is
// smooth, with a fine grain and a few small stones. The worn ground's edge is where the wear gives out, pushed in and out by
// noise at three sizes (a couple of metres, a stride, a footstep), so it breaks into scuffs and leaves islands of crust behind.
function wearTheGround(shader, centre) {
  shader.uniforms.uYardCentre = {value: new THREE.Vector2(centre.x, centre.z)};
  shader.vertexShader = 'attribute float side;varying float vYardSide;varying vec2 vYardAt;uniform vec2 uYardCentre;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYardSide = side; vYardAt = position.xz - uYardCentre;');
  shader.fragmentShader = `varying float vYardSide;varying vec2 vYardAt;
    float yardHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float yardNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(yardHash(i), yardHash(i + vec2(1.0, 0.0)), f.x), mix(yardHash(i + vec2(0.0, 1.0)), yardHash(i + vec2(1.0, 1.0)), f.x), f.y);
    }\n` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float yardWide = yardNoise(vYardAt * .45), yardStride = yardNoise(vYardAt * 1.4 + 17.0), yardStep = yardNoise(vYardAt * 4.3 + 41.0);
      float yardOut = abs(vYardSide) + (yardStep - .5) * .26;
      float yardReach = .52 + .26 * yardWide + .26 * (yardStride - .5);
      float yardWorn = 1.0 - smoothstep(yardReach - .34, yardReach + .04, yardOut);
      // Islands of crust left standing near the edge, where the feet went round.
      yardWorn *= 1.0 - .75 * smoothstep(.68, .86, yardStride * .75 + abs(vYardSide) * .45 + (yardStep - .5) * .2);
      diffuseColor.a *= yardWorn;
      // Smooth dust: a fine grain, much softer than the cracks it covers, and a scatter of small stones.
      float yardGrain = yardNoise(vYardAt * 11.0 + 5.0), yardStone = yardHash(floor(vYardAt * 7.0 + 3.0));
      diffuseColor.rgb *= .95 + .1 * yardGrain;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.72, .7, .68), step(.965, yardStone) * smoothstep(.35, .15, length(fract(vYardAt * 7.0 + 3.0) - .5)));`);
}

// The ground as it is drawn near the player (src/world/near-ground.js): the paths and the scrap lie on it, not on the finer
// height the land is worked out from. The scene passes its own, with the river's depth, which is nothing in the town.
export const drawnTownGround = (x, z) => nearGroundHeightAt(x, z, scablandsSurfaceHeightAt);
export function createTinTownYards({land = LAND, heightAt = drawnTownGround} = {}) {
  const plan = tinTownYards(land), group = new THREE.Group();
  group.name = 'Tin Town yards';
  const height = heightAt;
  const noise = (x, z) => .5 + .25 * Math.sin(x * .73 + z * .31) * Math.sin(z * .57 - x * .23) + .25 * Math.sin(x * 1.9 + z * 2.3);

  // The ground: one ribbon a path, five strips across, on the ground. Each vertex carries its wear (alpha) and how far across the
  // path it lies (side, -1 to 1); the shader below works out from those where the worn ground ends, so its edge breaks up at the
  // size of a footstep without more triangles.
  const positions = [], colours = [], sides = [], indices = [];
  const vertex = (x, z, alpha, side) => {
    const m = noise(x * .4, z * .4), k = .92 + noise(x, z) * .16, [a, b] = m < .5 ? [EARTH[0], EARTH[1]] : [EARTH[1], EARTH[2]], f = m < .5 ? m * 2 : m * 2 - 1;
    positions.push(x, height(x, z) + LIFT, z); colours.push((a[0] + (b[0] - a[0]) * f) * k, (a[1] + (b[1] - a[1]) * f) * k, (a[2] + (b[2] - a[2]) * f) * k, alpha);
    sides.push(side);
    return positions.length / 3 - 1;
  };
  const across = [-1, -.55, 0, .55, 1];
  plan.paths.forEach((path, which) => {
    const dense = [];
    for (let i = 0; i < path.points.length - 1; i++) {
      const a = path.points[i], b = path.points[i + 1], steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.2));
      for (let step = 0; step < steps; step++) dense.push({x: a.x + (b.x - a.x) * step / steps, z: a.z + (b.z - a.z) * step / steps});
    }
    dense.push(path.points.at(-1));
    if (dense.length < 2) return;
    let previous = null, along = 0;
    dense.forEach((point, index) => {
      if (index) along += Math.hypot(point.x - dense[index - 1].x, point.z - dense[index - 1].z);
      const a = dense[Math.max(0, index - 1)], b = dense[Math.min(dense.length - 1, index + 1)], length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length, ends = Math.min(1, index / 2, (dense.length - 1 - index) / 2);
      // Each side swells and pinches on its own along the path, as feet spread where there is room and bunch where there is not,
      // and wanders a little more at the size of a stride. The drawn ribbon is a fifth wider than the path: the shader keeps the
      // worn ground inside it.
      const swell = phase => 1.2 * (1 + .2 * Math.sin(along * .31 + phase) + .16 * Math.sin(along * .83 + phase * 2.3));
      // And the line the feet take wanders off the path's own line and back, a little, every few strides.
      const wander = path.width * .16 * Math.sin(along * .57 + which * 1.3) * ends;
      const left = swell(which * 1.7) + (noise(point.x * 2.1, point.z * 1.7) - .5) * .3, right = swell(which * 2.9 + 4) + (noise(point.z * 1.9 + 7, point.x * 2.3) - .5) * .3;
      const wear = Math.min(.95, path.wear * (.95 + noise(point.z, point.x) * .25)) * (.35 + .65 * ends);
      const row = across.map(side => { const spread = side < 0 ? left : right; const off = side * path.width / 2 * spread + wander; return vertex(point.x + nx * off, point.z + nz * off, wear, side); });
      if (previous) for (let k = 0; k < across.length - 1; k++) indices.push(previous[k], row[k], previous[k + 1], previous[k + 1], row[k], row[k + 1]);
      previous = row;
    });
  });
  // Worn patches: a ring of 14 round a middle, their wear falling to nothing at the edge.
  for (const patch of plan.patches) {
    const middle = vertex(patch.x, patch.z, patch.wear, 0), rim = [], inner = [];
    for (let k = 0; k < 14; k++) {
      const angle = k / 14 * Math.PI * 2, r = patch.radius * 1.2 * (.85 + noise(patch.x + k, patch.z) * .3);
      inner.push(vertex(patch.x + Math.cos(angle) * r * .55, patch.z + Math.sin(angle) * r * .55, patch.wear, .55));
      rim.push(vertex(patch.x + Math.cos(angle) * r, patch.z + Math.sin(angle) * r, patch.wear, 1));
    }
    for (let k = 0; k < 14; k++) {
      const next = (k + 1) % 14;
      indices.push(middle, inner[next], inner[k], inner[k], inner[next], rim[k], rim[k], inner[next], rim[next]);
    }
  }
  // Every triangle faces up, whichever way its path runs (a face turned down is not drawn from above).
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map(index => index * 3);
    const ux = positions[b] - positions[a], uz = positions[b + 2] - positions[a + 2], vx = positions[c] - positions[a], vz = positions[c + 2] - positions[a + 2];
    if (uz * vx - ux * vz < 0) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
  }
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
  ground.setAttribute('side', new THREE.Float32BufferAttribute(sides, 1));
  ground.setIndex(indices); ground.computeVertexNormals();
  const earth = new THREE.MeshStandardMaterial({name: 'trodden earth', vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  earth.onBeforeCompile = shader => wearTheGround(shader, land.at('tin-town'));
  earth.customProgramCacheKey = () => 'tin-town-trodden-earth-v1';
  const paths = new THREE.Mesh(ground, earth);
  paths.name = 'Tin Town trodden paths'; paths.receiveShadow = true; paths.renderOrder = 1;
  paths.userData.walkThrough = 'paint on the ground';
  group.add(paths);

  // The scrap, merged by material with the shacks' colours and wear.
  const {assembly, palette, stripOfSheet} = shackKit(), kit = assembly(), {put, box, strut} = kit;
  const rust = palette.sheet, patchColours = palette.patch;
  const cylinder = (radius, length, segments = 10) => new THREE.CylinderGeometry(radius, radius, length, segments, 1, false);
  for (const piece of plan.scrap) {
    const r = mulberry(piece.variant + 1), y = height(piece.x, piece.z), {x, z, yaw} = piece, c = Math.cos(yaw), s = Math.sin(yaw);
    // A point along (u) and across (v) the piece's own turn.
    const p = (u, v) => [x + s * u + c * v, z + c * u - s * v];
    const colour = list => list[Math.floor(r() * list.length)];
    switch (piece.kind) {
      case 'drum': { const [dx, dz] = p(0, 0); put('sheet', cylinder(.29, .86, 12), colour(rust), dx, y + .29, dz, [Math.PI / 2, yaw, 0]); break; }
      case 'cutDrum': { const [dx, dz] = p(0, 0); put('sheet', new THREE.CylinderGeometry(.29, .29, .5, 12, 1, true), colour(rust), dx, y + .25, dz); put('frame', cylinder(.27, .03, 12), palette.dark, dx, y + .42, dz); break; }
      case 'tyre': case 'tyres': {
        const count = piece.kind === 'tyres' ? 2 : 1;
        for (let k = 0; k < count; k++) { const [dx, dz] = p((r() - .5) * .12, (r() - .5) * .12); put('frame', new THREE.TorusGeometry(.31, .11, 6, 12), palette.dark, dx, y + .11 + k * .23, dz, [Math.PI / 2, 0, 0]); }
        break;
      }
      case 'crate': case 'crates': {
        const count = piece.kind === 'crates' ? 2 : 1;
        for (let k = 0; k < count; k++) { const [dx, dz] = p((k - (count - 1) / 2) * .78, 0); box('frame', .7, .46, .52, palette.plank, dx, y + .23, dz, [0, yaw + (r() - .5) * .3, 0]); }
        break;
      }
      case 'lean': {
        // A sheet with its foot out on the ground and its top against the deck's edge (on a wall), or against the fence.
        const sheet = stripOfSheet(1.1, .82), tip = -.82;
        const [dx, dz] = [x + piece.out.x * .05, z + piece.out.z * .05];
        put('sheet', sheet, colour(patchColours), dx, y, dz, [tip, Math.atan2(piece.out.x, piece.out.z), 0]);
        break;
      }
      case 'pipes': {
        const count = 2 + Math.floor(r() * 3);
        for (let k = 0; k < count; k++) { const radius = .045 + r() * .035, [dx, dz] = p((r() - .5) * .3, (k - (count - 1) / 2) * .17); put('frame', cylinder(radius, 1.6 + r() * .8, 6), palette.iron, dx, y + radius + (k % 2) * .06, dz, [Math.PI / 2, yaw, 0]); }
        break;
      }
      case 'planks': {
        for (let k = 0; k < 3; k++) { const [dx, dz] = p((r() - .5) * .3, (k - 1) * .24); box('frame', .22, .045, 1.7 + r() * .3, palette.plank, dx, y + .025 + k * .03, dz, [0, yaw + (r() - .5) * .2, 0]); }
        break;
      }
      case 'bucket': { const [dx, dz] = p(0, 0); put('sheet', new THREE.CylinderGeometry(.15, .12, .3, 9, 1, true), colour(patchColours), dx, y + .15, dz); break; }
      case 'heap': {
        // Odd bits of sheet and iron, tipped every way, the tallest in the middle.
        for (let k = 0; k < 6; k++) {
          const a = r() * Math.PI * 2, d = r() * .45, [dx, dz] = [x + Math.cos(a) * d, z + Math.sin(a) * d], tall = .12 + (.45 - d) * .5 * r();
          if (k % 3 === 2) strut('frame', [dx, y + .03, dz], [dx + Math.cos(a + 1.3) * .7, y + tall, dz + Math.sin(a + 1.3) * .7], .06, palette.iron);
          else box('sheet', .3 + r() * .35, .04, .25 + r() * .3, colour(k % 2 ? rust : patchColours), dx, y + tall * .6, dz, [(r() - .5) * 1.1, r() * Math.PI, (r() - .5) * 1.1]);
        }
        break;
      }
    }
  }
  const wear = createScrapWear({paint: 1});
  wear.uniforms.uScrapInverse.value.makeTranslation(LAND.at('tin-town').x, height(LAND.at('tin-town').x, LAND.at('tin-town').z), LAND.at('tin-town').z).invert();
  const materials = {
    sheet: new THREE.MeshStandardMaterial({name: 'yard scrap sheet', vertexColors: true, roughness: .9, metalness: .1, side: THREE.DoubleSide, flatShading: true}),
    frame: new THREE.MeshStandardMaterial({name: 'yard scrap iron and wood', vertexColors: true, roughness: .92, metalness: .08}),
  };
  for (const kind of ['sheet', 'frame']) {
    const list = kit.lists[kind];
    if (!list.length) continue;
    wear.apply(materials[kind]);
    const merged = mergeGeometries(list);
    for (const geometry of list) geometry.dispose();
    const mesh = new THREE.Mesh(merged, materials[kind]);
    mesh.name = `Tin Town yards, ${materials[kind].name}`; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.userData = {plan, triangles: kit.triangles + indices.length / 3, dispose() { for (const mesh of group.children) { mesh.geometry.dispose(); mesh.material.dispose(); } }};
  return group;
}
