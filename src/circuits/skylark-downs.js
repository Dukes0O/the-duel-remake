// Skylark Downs (WHEEL-COURSES, docs/board/cards/WHEEL-COURSES.md "Design"): an original circuit made for the
// steering wheel, on rolling chalk downland. It copies no real circuit. Clockwise, 4.79 km, 15 m wide (16 m on the
// long straight), grass run-off and barriers instead of walls, so a mistake costs time and not the race.
//
// The lap: Paddock Straight up to Hilltop; four even sweeps along the ridge (the Hedgerows), the rhythm learned lap
// after lap; Skylark, one long right that tightens from 320 m to 95 m; Downs Straight over the crest the drivers call
// The Brow and down The Drop to the hard braking point, the Dew Pond hairpin at the bottom of the valley; Long Acre,
// one left that opens from 55 m to 240 m while it climbs; Mast Rise, a crest with the radio mast beyond it; Beacon, the
// fastest corner; Farm Bend onto Paddock Straight. The tightening and opening corners use the track script's `flow`
// join, so they never straighten between their radii.
//
// Scenery is made from existing kits only. Nothing stands on the road or its 12 m run-off, and nothing tall stands on
// the inside of Skylark, Dew Pond, Long Acre or Beacon, where it would hide the road ahead.
import {defineScriptedCourse, buildTrackScript} from '../track-script.js';

const script = Object.freeze([
  ['straight', 693.4, {name: 'Paddock Straight', climb: 11}],
  ['turn', 'R', 90, 42, {name: 'Hilltop', climb: 1, boards: true}],
  ['straight', 200, {climb: 2}],
  ['turn', 'R', 35, 160, {name: 'Hedgerow 1'}],
  ['turn', 'L', 35, 160, {name: 'Hedgerow 2', climb: 1}],
  ['turn', 'R', 35, 160, {name: 'Hedgerow 3'}],
  ['turn', 'L', 35, 160, {name: 'Hedgerow 4', climb: -1}],
  ['straight', 300, {climb: -3}],
  ['turn', 'R', 25, 320, {name: 'Skylark 1', climb: -3, flow: true}],
  ['turn', 'R', 30, 170, {name: 'Skylark 2', climb: -4, flow: true}],
  ['turn', 'R', 35, 95, {name: 'Skylark 3', climb: -3}],
  ['straight', 560, {name: 'Downs Straight', climb: 5, crest: 1.2, width: 16}],
  ['straight', 460, {name: 'The Drop', climb: -16}],
  ['turn', 'R', 150, 30, {name: 'Dew Pond', climb: -1, width: 15}],
  ['straight', 250, {climb: 4}],
  ['turn', 'L', 40, 55, {name: 'Long Acre 1', climb: 2, flow: true}],
  ['turn', 'L', 25, 130, {name: 'Long Acre 2', climb: 3, flow: true}],
  ['turn', 'L', 15, 240, {name: 'Long Acre 3', climb: 3}],
  ['straight', 250, {name: 'Mast Rise', climb: 6, crest: 1.2}],
  ['turn', 'R', 70, 360, {name: 'Beacon', climb: -6}],
  ['straight', 327.4, {climb: -1}],
  ['turn', 'R', 40, 60, {name: 'Farm Bend', boards: true}],
].map(piece => Object.freeze(piece.map(part => typeof part === 'object' ? Object.freeze(part) : part))));

const base = {
  id: 'skylark-downs', name: 'Skylark Downs', flag: 'skylark-downs', kind: 'circuit',
  theme: 'alpine', stage: 23, layoutVersion: 1, layoutSeed: 1989,
  closed: true, laps: 3, grandPrixLaps: 3, fieldSize: 8,
  hasRival: true, hasRadar: false, noTraffic: true, noCombat: true, speedLimitMph: 100,
  airborne: true, terrainHalfWidth: 64, markings: 'circuit',
  scriptStart: 250, script, scriptDefaults: Object.freeze({width: 15}),
  // A smooth line: across the road no faster than 8 cm a metre, so the computer cars take Skylark and Long Acre as
  // single corners and the Hedgerows as one flowing line.
  racingLine: Object.freeze({maxSlope: .08}),
  // The pit lane is drawn in the road's own surface, so its taper reads as part of the road (look only: its grip is
  // asphalt either way).
  pitLane: Object.freeze({straight: 'Paddock Straight', side: 'right', roadSurface: true}),
  // The start gantry kit carries the course's one THE DUEL board; the older red banner is not drawn over it.
  finishBanner: false,
  // Downland: the land beyond the road rolls gently. From 20 m to 140 m beyond the edge the relief eases to 0.3 of the
  // theme's, so the hills stand 10 to 22 m high within 250 m of the road and no slope is steeper than about a third.
  relief: Object.freeze({from: 20, to: 140, scale: .3}),
  // The field keeps the room a comfortable stop needs behind the car ahead (Eifel Crown's following), so the long
  // brake into Dew Pond is a place to pass, not a pile-up.
  fieldFollow: Object.freeze({reaction: .4, margin: 3.5, comfort: .5, leadBraking: 1.6, wallRoom: 1,
    firstLap: Object.freeze({margin: 5, reaction: .5, closeIn: .8, wallRoom: 1.4})}),
};
const road = buildTrackScript(base);
const named = name => road.pieces.find(piece => piece.name === name);
const wrap = s => ((s % road.length) + road.length) % road.length;
const row = (id, s, lateral, extra = {}) => Object.freeze({id, s: wrap(s), lateral, ...extra});
// A piece lying along the road faces it: -PI/2 on the left (positive lateral), PI/2 on the right.
const facing = side => side > 0 ? -Math.PI / 2 : Math.PI / 2;
const edge = (s, out) => road.halfWidthAt(wrap(s)) + out;
// A repeatable scatter: the same number gives the same value on every build.
const unit = n => { const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return v - Math.floor(v); };

const PADDOCK = named('Paddock Straight'), PIT_END = PADDOCK.s1;
const SKYLARK = [named('Skylark 1'), named('Skylark 3')], LONG_ACRE = [named('Long Acre 1'), named('Long Acre 3')];
const DROP = named('The Drop'), DEW = named('Dew Pond'), BEACON = named('Beacon'), FARM = named('Farm Bend');
const MAST_RISE = named('Mast Rise'), HEDGES = [named('Hedgerow 1'), named('Hedgerow 4')];

// Sections for the menu and the scenery, in lap order from the start line.
const sectionStarts = [0, SKYLARK[0].s0, LONG_ACRE[0].s0, road.length];
const sectionNames = ['Paddock and Hedgerows', 'Skylark and the Downs', 'Long Acre and the Mast'];

// The start: gantry on the line, garages along the pit lane on the right, stands on the left.
function paddock() {
  const out = [row('start-gantry', 0, 0, {heading: Math.PI})];
  for (let s = -72.5; s < PIT_END - 65; s += 7.5) out.push(row('pit-garage', s, -31, {heading: Math.PI / 2, solid: true}));
  for (let s = -72.5; s < PIT_END - 30; s += 15) out.push(row('grandstand', s, 31, {heading: -Math.PI / 2, solid: true, crowd: true}));
  return out;
}

// Armco on the outside of every corner, just beyond the 12 m run-off, from 16 m before the corner to 56 m past it, so
// a car that slides wide on the way out still meets the rail. Runs of neighbouring corners on one side join. Dew Pond,
// the hard braking point, has a tyre wall on its outside instead, and marshal posts stand at Hilltop and Dew Pond.
function safety() {
  const out = [], runs = {[-1]: [], 1: []};
  for (const piece of road.pieces.filter(item => item.kind === 'turn' && item !== DEW))
    runs[-piece.dir].push([piece.s0 - 16, piece.s1 + 56]);
  for (const side of [-1, 1]) {
    const merged = [];
    for (const [from, to] of runs[side].sort((a, b) => a[0] - b[0])) {
      if (merged.length && from <= merged.at(-1)[1]) merged.at(-1)[1] = Math.max(merged.at(-1)[1], to);
      else merged.push([from, to]);
    }
    for (const [from, to] of merged)
      for (let s = Math.ceil(from / 4) * 4; s < to; s += 4)
        out.push(row('armco', s, side * edge(s, 12.8), {heading: facing(side), solid: true}));
  }
  const outside = -DEW.dir;
  for (let s = DEW.s0 - 24; s < DEW.s1 + 8; s += 4)
    out.push(row('tyre-wall', s, outside * edge(s, 12.8), {heading: facing(outside), solid: true}));
  for (const at of [DEW.s0 - 30, DEW.s0 + 70])
    out.push(row('marshal-post', at, outside * edge(at, 15.5), {heading: facing(outside), solid: true}));
  const hilltop = named('Hilltop');
  out.push(row('marshal-post', hilltop.s0 - 30, -hilltop.dir * edge(hilltop.s0 - 30, 15.5), {heading: facing(-hilltop.dir), solid: true}));
  return out;
}

// Braking boards (150, 100 and 50 m) before Hilltop, Dew Pond and Farm Bend: the script's own boards, on the outside.
const boards = road.boards.map(board => row(`braking-board-${board.distance}`, board.s,
  board.side * (road.halfWidthAt(board.s) + 2.4), {heading: Math.PI}));

// Field edges, as on the downs: a drystone wall (1.2 m) or a hedge (about 1.8 m) 17 m beyond the road edge, with a
// gateway now and then, and cross walls dividing the fields. None on the inside of a corner tighter than 150 m, where
// it would hide the way out.
const FIELD_OFFSET = 17;
// A hedge is grown, not built: each 4 m piece has its own height, depth, shade of green and a little wander, and now
// and then a piece is missing, so the line has a broken top and gaps instead of reading as one long box.
function hedgeLook(n) {
  const a = unit(n), b = unit(n + .37), c = unit(n + .71), shade = .6 + .3 * a;
  return {scale: [1.08, .72 + .5 * b, .85 + .35 * c], bands: [[shade * (.92 + .1 * c), shade, shade * (.82 + .14 * b)]],
    wander: (unit(n + .13) - .5) * .7, missing: unit(n + .91) < .13};
}
function fieldLine(id, from, to, side, {out = FIELD_OFFSET, gapEvery = 0, gapLength = 8} = {}) {
  const rows = [];
  for (let s = from; s < to; s += 4) {
    if (gapEvery && (s - from) % gapEvery < gapLength) continue;
    const piece = road.pieceAt(wrap(s));
    if (piece.kind === 'turn' && side === piece.dir && piece.radius < 150) continue;
    if (id !== 'hedge-row') { rows.push(row(id, s, side * edge(s, out), {heading: facing(side), solid: true})); continue; }
    const look = hedgeLook(s * .731 + side * 17.3);
    if (look.missing) continue;
    rows.push(row(id, s, side * (edge(s, out) + look.wander), {heading: facing(side), solid: true, scale: look.scale, bands: look.bands}));
  }
  return rows;
}
function crossLine(id, at, side, {from = FIELD_OFFSET, to = 56} = {}) {
  const rows = [];
  for (let out = from + 2; out < to; out += 4) {
    if (id !== 'hedge-row') { rows.push(row(id, at, side * edge(at, out), {heading: 0, solid: true})); continue; }
    const look = hedgeLook(at * .517 + out * 3.1);
    if (look.missing) continue;
    rows.push(row(id, at + look.wander, side * edge(at, out), {heading: 0, solid: true, scale: look.scale, bands: look.bands}));
  }
  return rows;
}
// The beech hedge beside Mast Rise, grown from beech: small beeches of the Ardennes beech kit (3.4 to 4.3 m tall)
// set 2.6 m apart with their crowns touching, so the top runs ragged and leafy, over a low, dark, solid base of the
// hedge kit (1.5 to 1.7 m) that hides their stems and is the shade at the hedge's foot. Now and then a tree is missing
// and every 100 m there is a gateway. The trees are planted by the course (`scenery.mature`), each at its own size.
function beechHedge(from, to, side, {out = FIELD_OFFSET, gapEvery = 100, gapLength = 8} = {}) {
  const base = [], trees = [];
  for (let s = from + 2; s < to; s += 4) {
    if (gapEvery && (s - from) % gapEvery < gapLength + 2) continue;
    const k = s * .577 + 13.1, shade = .3 + .08 * unit(k + .23);
    base.push(row('hedge-row', s, side * edge(s, out), {heading: facing(side), solid: true,
      scale: [1.05, .84 + .12 * unit(k + .31), 1.25 + .25 * unit(k + .57)], bands: [[shade * 1.02, shade, shade * .8]]}));
  }
  for (let s = from + 1.3; s < to; s += 2.6) {
    if (gapEvery && (s - from) % gapEvery < gapLength) continue;
    const k = s * .913 + 41.7, lateral = side * (edge(s, out) + (unit(k + .13) - .5) * .9);
    if (unit(k + .91) < .12) continue;
    trees.push(Object.freeze({s: wrap(s), lateral, scale: Math.round((.45 + .12 * unit(k + .47)) * 1000) / 1000,
      angle: Math.round(unit(k + .71) * Math.PI * 2000) / 1000, clear: 12}));
  }
  return {base, trees};
}
// It runs the last 150 m of the rise, the stretch a driver looks along into Beacon; below it a drystone wall carries
// the field edge on from Long Acre.
const HEDGE_FROM = MAST_RISE.s1 - 170, MAST_HEDGE = beechHedge(HEDGE_FROM, MAST_RISE.s1 - 20, 1);

function fields() {
  const wall = 'drystone-wall', hedge = 'hedge-row', out = [];
  // The Hedgerows: a hedge on both sides along the ridge, with cross hedges between the fields.
  const ridge = [HEDGES[0].s0 - 60, HEDGES[1].s1 + 40];
  out.push(...fieldLine(hedge, ridge[0], ridge[1], 1, {gapEvery: 110}), ...fieldLine(hedge, ridge[0], ridge[1], -1, {gapEvery: 130}));
  for (const [i, at] of [ridge[0] + 120, ridge[0] + 260, ridge[0] + 420].entries()) out.push(...crossLine(hedge, at, i % 2 ? 1 : -1, {to: 50}));
  // Downs Straight: drystone walls on both sides, the long field walls of the downs.
  const downs = named('Downs Straight');
  out.push(...fieldLine(wall, downs.s0 + 30, DROP.s1 - 160, 1, {gapEvery: 140}), ...fieldLine(wall, downs.s0 + 30, DROP.s1 - 40, -1, {gapEvery: 160}));
  for (const [i, at] of [downs.s0 + 150, downs.s0 + 330, downs.s0 + 520, downs.s0 + 700].entries()) out.push(...crossLine(wall, at, i % 2 ? 1 : -1));
  // Long Acre and Mast Rise: a wall on the outside of the opening left (the right); on the left of the rise a wall,
  // then the beech hedge (its base here, its trees in the course's mature trees).
  out.push(...fieldLine(wall, LONG_ACRE[0].s0 - 30, MAST_RISE.s1, -1, {gapEvery: 120}),
    ...fieldLine(wall, LONG_ACRE[1].s1, HEDGE_FROM, 1, {gapEvery: 100}), ...MAST_HEDGE.base);
  return out;
}

// Dew Pond: the round pond of the downs, on the left of the bottom of The Drop, beyond the stands that look down on the
// braking zone. The existing circuit water lies in it.
const POND = Object.freeze({id: 'skylark-dew-pond', s: DROP.s1 - 60, lateral: 78, along: 26, across: 20, surface: -.4,
  depth: 1.6, bank: .3, blend: 14, keep: 12, colour: 0x2b4a4a, shallow: 0x4f7a6e});
function dewPondStands() {
  const out = [];
  for (let i = 0; i < 4; i++) out.push(row('grandstand', DROP.s1 - 150 + i * 15, 38, {heading: -Math.PI / 2, solid: true, crowd: true, clear: 11}));
  return out;
}

// The farm at Farm Bend: a farmhouse and its barns on the outside of the bend, inside their own walls.
const FARM_AT = Object.freeze({s: FARM.s0 - 70, lateral: 64});
function farm() {
  const houses = [
    {s: FARM_AT.s - 10, lateral: FARM_AT.lateral, heading: -Math.PI / 2, width: 9, depth: 7.5, storeys: 2},
    {s: FARM_AT.s + 14, lateral: FARM_AT.lateral + 6, heading: -Math.PI / 2 + .1, width: 12, depth: 8, storeys: 1},
    {s: FARM_AT.s - 30, lateral: FARM_AT.lateral + 14, heading: 0, width: 8, depth: 6.5, storeys: 1},
  ].map(house => Object.freeze(house));
  const walls = [];
  for (let s = FARM_AT.s - 46; s <= FARM_AT.s + 34; s += 4) walls.push(row('drystone-wall', s, FARM_AT.lateral - 16, {heading: -Math.PI / 2, solid: true}));
  return {houses: Object.freeze(houses), walls};
}
const farmLayout = farm();

// The far land: from 80 m beyond the road the open downs rise and fall in round swells, 8 to 25 m high and 300 to
// 1,500 m across, one in each 520 m square of the land the far ground covers (1,100 m beyond the circuit all round,
// world-surfaces.js), and a low ridge stands on the skyline to the west, the south and the east, so the land never
// runs flat to a straight horizon. Out there the theme's own relief eases to a quarter, so the swells shape the land.
// The road and the land within 80 m of it keep their heights (circuit-hills.js): a car is put back on the road at 78 m.
const FAR_REACH = 1100, SWELL_EVERY = 520;
function farLand() {
  const xs = road.samples.map(p => p.x), zs = road.samples.map(p => p.z);
  const x0 = Math.min(...xs) - FAR_REACH, x1 = Math.max(...xs) + FAR_REACH, z0 = Math.min(...zs) - FAR_REACH, z1 = Math.max(...zs) + FAR_REACH;
  const domes = [];
  let n = 0;
  for (let x = x0 + SWELL_EVERY / 2; x < x1; x += SWELL_EVERY) for (let z = z0 + SWELL_EVERY / 2; z < z1; z += SWELL_EVERY, n++) {
    const along = 150 + 600 * unit(n * 1.37 + .2);
    domes.push({x: Math.round(x + (unit(n * 2.11 + .5) - .5) * 340), z: Math.round(z + (unit(n * 3.07 + .8) - .5) * 340),
      along: Math.round(along), across: Math.round(Math.max(150, along * (.5 + .4 * unit(n * 4.3 + .1)))),
      turn: Math.round(unit(n * 5.9 + .3) * Math.PI * 1000) / 1000, height: Math.round((8 + 17 * unit(n * 6.7 + .9)) * 10) / 10});
  }
  // The skyline ridges, near the far ground's edge so they stand behind the swells: each a chain of seven round humps
  // of different heights (18 to 36 m), so its crest rises and dips along the horizon instead of drawing a level line.
  const middleZ = (Math.min(...zs) + Math.max(...zs)) / 2, middleX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const ridge = (x, z, turn) => {
    for (let i = 0; i < 7; i++, n++) {
      const step = (i - 3) * 380 + (unit(n * 7.3 + .4) - .5) * 100, aside = (unit(n * 8.1 + .6) - .5) * 180;
      domes.push({x: Math.round(x + step * Math.sin(turn) + aside * Math.cos(turn)), z: Math.round(z + step * Math.cos(turn) - aside * Math.sin(turn)),
        along: Math.round(170 + 110 * unit(n * 9.7 + .2)), across: Math.round(220 + 100 * unit(n * 10.3 + .7)),
        turn: Math.round((turn + (unit(n * 11.9 + .1) - .5) * .5) * 1000) / 1000, height: Math.round((18 + 18 * unit(n * 12.7 + .3)) * 10) / 10,
        ridge: true});
    }
  };
  ridge(x0 + 280, middleZ, 0);
  ridge(middleX, z0 + 300, Math.PI / 2);
  // East: square to the view from the top of Mast Rise, 900 m beyond it, past Farm Bend.
  ridge(Math.max(...xs) + 150, Math.min(...zs) - 90, .35);
  // Two swells placed by hand where the grid left level ground in view: 500 m beyond the Dew Pond hairpin, and 600 m
  // ahead from the top of Mast Rise. A wall climbs over each (FAR_WALLS).
  domes.push({x: -1150, z: -1330, along: 300, across: 220, turn: Math.PI / 2, height: 20},
    {x: -150, z: -880, along: 280, across: 200, turn: .35, height: 18});
  return Object.freeze({from: 80, to: 260, keep: .25, domes: Object.freeze(domes.map(dome => Object.freeze(dome)))});
}

// Field walls out on the far land: long straight drystone walls that run up and over the swells, each piece on the
// drawn ground, so the eye reads the rise and fall of the land along them. They stand where the four views and the
// driver look: west and south of Downs Straight and The Drop, south of Mast Rise and Beacon, east of the start and
// north of the Hedgerows. A piece is 6 m (the 4 m kit drawn half as long again), and no piece stands within 60 m of
// any road's edge or on the inside of a corner. Each piece carries that 60 m as `roadClear` (src/kit-footprints.js),
// so a road built backwards from these rows, where a place read along the road lands somewhere else, leaves out any
// piece that would stand on or beside it.
const FAR_WALLS = [
  // West of Downs Straight and The Drop: one along the field, one out across it.
  [[-1560, 150], [-1560, -1150]], [[-1330, -420], [-2050, -420]],
  // Beyond Dew Pond: one straight away from the hairpin, up and over the swell there.
  [[-1120, -960], [-1120, -1700]],
  // Ahead from the top of Mast Rise: one running away over its swell; one south of Beacon.
  [[-480, -780], [250, -1050]], [[-350, -800], [-350, -1450]],
  // East of the start, up the east ridge; north of the Hedgerows.
  [[350, -1000], [350, 0]], [[-1100, 800], [-200, 800]],
];
const FAR_PIECE = 6, FAR_CLEAR = 60;
// The road's place nearest a world point: distance along the lap, signed offset and the piece of road it lies
// beside, in Course.worldAt's terms (the same interpolated frame), so the piece stands exactly on its wall's line even
// 300 m outside a hairpin, where one sample of road swings a point that far out by 15 m.
function roadFrame(s) {
  const p = wrap(s), i = Math.min(road.samples.length - 2, Math.floor(p / road.step)), a = road.samples[i], b = road.samples[i + 1];
  const u = (p - a.s) / road.step, heading = a.heading + (b.heading - a.heading) * u;
  return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, heading};
}
function roadPlace(x, z) {
  let best = road.samples[0], bestD = Infinity;
  for (const p of road.samples) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bestD) { best = p; bestD = d; } }
  // Along the road from the frame at `s` to the point: zero where the point lies square off the road.
  const along = s => { const f = roadFrame(s); return (x - f.x) * Math.sin(f.heading) + (z - f.z) * Math.cos(f.heading); };
  let lo = best.s - 2 * road.step, hi = best.s + 2 * road.step;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (along(mid) > 0) lo = mid; else hi = mid; }
  const s = wrap((lo + hi) / 2), f = roadFrame(s);
  return {s, lateral: (x - f.x) * Math.cos(f.heading) - (z - f.z) * Math.sin(f.heading), heading: f.heading, piece: road.pieceAt(s)};
}
function farWalls() {
  const out = [];
  for (const [[ax, az], [bx, bz]] of FAR_WALLS) {
    const length = Math.hypot(bx - ax, bz - az), direction = Math.atan2(bx - ax, bz - az);
    for (let d = FAR_PIECE / 2; d < length; d += FAR_PIECE) {
      const place = roadPlace(ax + (bx - ax) * d / length, az + (bz - az) * d / length), {piece} = place;
      if (Math.abs(place.lateral) - road.halfWidthAt(place.s) < FAR_CLEAR) continue;
      if (piece.kind === 'turn' && Math.sign(place.lateral) === piece.dir) continue;
      out.push(row('drystone-wall', place.s, place.lateral, {heading: direction - place.heading + Math.PI / 2, solid: true,
        scale: [FAR_PIECE / 4, 1, 1], roadClear: FAR_CLEAR}));
    }
  }
  return out;
}

// The clear stretches: no tree stands here (track-script-course.js `scenery.clear`).
const SCENERY_CLEAR = Object.freeze([
  // The paddock, the grid and the stands.
  Object.freeze({s0: 0, s1: PIT_END, from: -60, to: 55}),
  Object.freeze({s0: road.length - 110, s1: road.length, from: -60, to: 55}),
  // The insides of the long corners, so the road ahead shows across them.
  Object.freeze({s0: SKYLARK[0].s0 - 40, s1: SKYLARK[1].s1 + 60, from: -160, to: -10}),
  Object.freeze({s0: LONG_ACRE[0].s0 - 40, s1: LONG_ACRE[1].s1 + 60, from: 10, to: 120}),
  Object.freeze({s0: BEACON.s0 - 40, s1: BEACON.s1 + 40, from: -200, to: -10}),
  // Dew Pond: the hairpin's inside, the stands and the pond.
  Object.freeze({s0: DROP.s1 - 200, s1: DEW.s1 + 80, from: -120, to: 110}),
  // The farm and its yard.
  Object.freeze({s0: FARM_AT.s - 70, s1: FARM.s1 + 20, from: 20, to: 100}),
]);

const FAR_LAND = farLand();

// Mature beeches: clumps of old beech 15 to 25 m tall on the tops of the higher swells, and a line of them along the
// far wall beyond Dew Pond, the big trees of beech country. Each tree stands 80 m or
// more beyond every road's edge (160 m on the inside of a corner), outside the clear stretches, 3 m or more from a
// far wall's line, and clear of every sight line into a braking point: from 300 m before each corner to the corner,
// the line to any place on the road through its first 150 m passes 4 m or more beyond the crown, measured from the
// road's edge, so the racing line anywhere on the road sees past it. The course plants them last
// (track-script-course.js `scenery.mature`). Each is drawn as an old beech (vegetation.js `matureBeechCrown`): a
// full, rounded dome as broad as two thirds of its height, the crown coming down low (`crown: 'low'`) on the outer
// trees of a clump and on half the wall's trees, and starting at a third of the height on a clump's middle tree.
// The distances are measured with the Ardennes beech kit's wider crown: the kit stands 7.477 m tall at scale 1 and
// its crown reaches 5.15 m from the trunk, 0.69 of its height (measured from
// public/assets/models/circuits/kits/ardennes-beech.glb); the old beech's dome reaches about a third.
const MATURE_CLEAR = 80, BEECH_TALL = 7.477, CROWN = .69;
const segmentDistance = (x, z, a, b) => {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
};
function sightLines() {
  const lines = [];
  for (const piece of road.pieces.filter(item => item.kind === 'turn')) {
    const eyes = [], marks = [];
    for (let d = 300; d >= 0; d -= 20) eyes.push(roadFrame(piece.s0 - d));
    for (let d = 0; d <= Math.min(150, piece.s1 - piece.s0); d += 15) marks.push(roadFrame(piece.s0 + d));
    for (const eye of eyes) for (const mark of marks) lines.push([eye, mark]);
  }
  return lines;
}
function matureBeeches() {
  const lines = sightLines(), widest = Math.max(...road.samples.map(p => road.halfWidthAt(p.s))), trees = [];
  const plant = (x, z, height, n, form) => {
    const place = roadPlace(x, z), out = Math.abs(place.lateral) - road.halfWidthAt(place.s), crown = CROWN * height;
    if (out < MATURE_CLEAR) return;
    if (place.piece.kind === 'turn' && Math.sign(place.lateral) === place.piece.dir && out < 2 * MATURE_CLEAR) return;
    if (SCENERY_CLEAR.some(zone => place.s >= zone.s0 && place.s <= zone.s1 && place.lateral >= zone.from - crown &&
      place.lateral <= zone.to + crown)) return;
    if (FAR_WALLS.some(([a, b]) => segmentDistance(x, z, {x: a[0], z: a[1]}, {x: b[0], z: b[1]}) < 3)) return;
    if (lines.some(([a, b]) => segmentDistance(x, z, a, b) < crown + widest + 4)) return;
    if (trees.some(tree => Math.hypot(tree.x - x, tree.z - z) < 8)) return;
    trees.push({x, z, row: Object.freeze({s: place.s, lateral: place.lateral, scale: Math.round(height / BEECH_TALL * 1000) / 1000,
      angle: Math.round(unit(n * 3.3 + .7) * Math.PI * 2000) / 1000, crown: form})});
  };
  // Clumps on the tops of the higher swells (15 m and more) that stand 120 to 600 m from the road: three or four
  // trees round the crest, the tallest near the middle.
  let n = 900;
  for (const dome of FAR_LAND.domes) {
    if (dome.ridge || dome.height < 15) continue;
    const place = roadPlace(dome.x, dome.z), out = Math.abs(place.lateral) - road.halfWidthAt(place.s);
    if (out < 120 || out > 600) continue;
    const count = 3 + Math.floor(unit(n * 1.9 + .3) * 2);
    for (let i = 0; i < count; i++, n++) {
      const radius = i ? 9 + 22 * unit(n * 2.3 + .1) : 0, turn = i * 2.4 + unit(n * 4.1 + .5);
      plant(dome.x + Math.sin(turn) * radius, dome.z + Math.cos(turn) * radius, 25 - 7 * (radius / 31) * unit(n * 5.3 + .2) - 3 * unit(n * 6.1 + .9), n,
        i ? 'low' : 'high');
    }
  }
  // Along the far wall beyond Dew Pond: a tree every 50 to 65 m, 5 m to one side or the other, some places left open.
  for (const [[ax, az], [bx, bz]] of [FAR_WALLS[2]]) {
    const length = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / length, uz = (bz - az) / length;
    for (let d = 20; d < length; d += 50 + 15 * unit(n * 7.7 + .4), n++) {
      if (unit(n * 8.9 + .6) < .25) continue;
      const aside = (unit(n * 9.1 + .2) < .5 ? -1 : 1) * (4.5 + unit(n * 2.9 + .8));
      plant(ax + ux * d + uz * aside, az + uz * d - ux * aside, 15 + 8 * unit(n * 3.7 + .5), n, unit(n * 6.7 + .3) < .5 ? 'low' : 'high');
    }
  }
  return Object.freeze(trees.map(tree => tree.row));
}
const MATURE_BEECHES = matureBeeches();

// Beech woods on the downs: every clump on the hills and every tree beyond 16 m of the road edge is a beech, with a
// fir kept among every few (vegetation.js), so the hills read as beech hangers, not pine forest. Each grove's beech is
// drawn as a beech's rounded dome (`domes`, vegetation.js `oldBeeches`), not the Ardennes kit's young beech, whose
// flat crown read as an umbrella from every camera place; the hedge beside Mast Rise keeps the kit's small beeches.
const BEECH_EVERY = 120;
export const SKYLARK_DOWNS = defineScriptedCourse({
  ...base,
  sections: Object.freeze(sectionNames.map((name, i) => Object.freeze({theme: 'alpine', name,
    share: (sectionStarts[i + 1] - sectionStarts[i]) / road.length}))),
  // A summer afternoon that turns golden over the race.
  lightPath: Object.freeze({axis: 'race-progress', keyframes: Object.freeze([
    Object.freeze({at: 0, look: 'day'}), Object.freeze({at: 1, look: 'golden'})])}),
  water: Object.freeze({glitter: false, ripple: .2}),
  farLand: FAR_LAND,
  basins: Object.freeze([POND]),
  circuitLandmarks: Object.freeze([
    // The radio mast on the ridge, beyond the Mast Rise crest and right of the road: aim at it, turn as the road appears.
    Object.freeze({id: 'downs-mast', type: 'radio-mast', s: BEACON.s0 + 90, lateral: -75, height: 34}),
    Object.freeze({id: 'downs-farm', type: 'town', s: FARM_AT.s, lateral: FARM_AT.lateral, height: 12,
      houseStyle: 'ardennes-stone', roofColours: Object.freeze([0x4a3a30, 0x553f33, 0x3f342d]),
      houses: farmLayout.houses, lamps: Object.freeze([])}),
  ]),
  beech: Object.freeze({scales: Object.freeze([.9, 1, 1.15]), setback: 16, farForest: true, domes: true,
    groves: Object.freeze(Array.from({length: Math.ceil(road.length / BEECH_EVERY)},
      (_, i) => Object.freeze({s: i * BEECH_EVERY, reach: BEECH_EVERY / 2 + 1})))}),
  kitLook: Object.freeze({'ardennes-beech': Object.freeze({leafColour: 0x5d8a3c})}),
  scenery: Object.freeze({trees: 260, rocks: 40, mountains: false,
    // Clumps and spinneys on the far hills, open grass between them: downland, not forest.
    farForest: Object.freeze({from: 70, to: 700, thin: .55, scale: Object.freeze([1.4, 2.5]), jitter: .8,
      groves: Object.freeze({every: 28, chance: .2, radius: Object.freeze([18, 40]), spacing: 7, crowd: 1.4, size: .3,
        lone: 4, minGrove: 5, rise: 6, swell: 6})}),
    // Mature beeches, 15 to 25 m, on the higher swells and along two far walls (above).
    mature: Object.freeze({clear: MATURE_CLEAR, trees: Object.freeze([...MATURE_BEECHES, ...MAST_HEDGE.trees])}),
    clear: SCENERY_CLEAR,
  }),
  // Downland grass: lighter hay and darker patches break up the fields (colour only, grip unchanged).
  groundLeaves: Object.freeze({strength: .5, reach: 70, far: .6,
    colours: Object.freeze([Object.freeze([1.14, 1.08, .8]), Object.freeze([.9, 1, .82]), Object.freeze([1.06, 1.12, .84]),
      Object.freeze([.86, .95, .78])]),
    gravel: Object.freeze({colour: Object.freeze([.8, .78, .7]), width: 12, fade: 8, ends: 24,
      grass: Object.freeze([.78, .92, .7]), to: 55})}),
  kitPlacements: Object.freeze([...paddock(), ...safety(), ...boards, ...fields(), ...dewPondStands(), ...farmLayout.walls,
    ...farWalls()]),
});

// Behind its own switch until Claude has driven it by hand (the card).
export const manifest = Object.freeze({
  id: 'skylark-downs', flag: 'skylark-downs', state: 'dev', price: 1800,
  grandPrix: true, releaseOrder: 17,
  driver: Object.freeze({car: 'stuttgart_959s', driverId: 'club', controller: 'racing-line', skill: .95}),
});
