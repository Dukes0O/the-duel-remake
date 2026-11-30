// MULE-SCENE. Metres in the open land; no renderer, save writer or calendar.
import {IRON_LINE, IRON_LOOP_ARCS, IRON_RAIL_GATE_SPUR, ironLineLength, ironLineTrace, sampleIronLine, nearestIronLineDistance} from './iron-line.js';
import {LAND} from './scablands-names.js';
import {DAM_OUTLINE} from './iron-line-outlines.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
export const IRON_TRACK = Object.freeze({gauge: 1.66, railTop: .5, bedHalfWidth: 34, shoulder: 35, tileLength: 8});
export {MULE_DIMENSIONS} from './iron-line.js';
export const IRON_PATHS = Object.freeze([IRON_LINE, IRON_LOOP_ARCS.south, IRON_RAIL_GATE_SPUR]);
export const IRON_DAM = Object.freeze({...LAND.at('dry-dam', -21, -41), y: -3,
  gateWidth: 6, gateHeight: 5.2, gateDepth: .52, gateHeading: Math.atan2(-17, -23)});
// The model's old mid-wall service platform is below the raised crest. The
// upstream inspection walk belongs on the actual 55 m crown, drawn and solid
// from these same dimensions. The model's gate wheels remain in place.
// The overflow bay stays open to the sky; each walk ends at its concrete cheek.
export const IRON_CREST_PARTS = Object.freeze([
  ...[[-73, 24], [42, 73]].flatMap(([from, to]) => [
    {id: `crest-walk-${from}`, x: (from + to) / 2, y: 55, z: -72.5, width: to - from, height: .25, depth: 3},
    ...[56, 56.65].map(y => ({id: `crest-rail-${from}-${y}`, x: (from + to) / 2, y,
      z: -74, width: to - from, height: .1, depth: .1})),
    ...Array.from({length: Math.floor((to - from) / 4) + 1}, (_, i) => ({id: `crest-post-${from}-${i}`,
      x: from + i * 4, y: 55.25, z: -74, width: .12, height: 1.5, depth: .12})),
  ]),
].map(Object.freeze));

// Massive stepped pours join the entrance to the dam wall, in the rail gate's
// frame. These exact blocks feed both drawing and solids; the bore stays clear.
export const IRON_PORTAL_PARTS = Object.freeze(Array.from({length: 14}, (_, i) => {
  const depth = 5, z = .5 + i * depth, height = 11.6 + i * 2.55, halfWidth = 10.5 + i * 1.1;
  const cheekWidth = halfWidth - 4.2;
  return [
    ...[-1, 1].map(side => ({id: `portal-cheek-${i}-${side}`, x: side * (4.2 + cheekWidth / 2),
      // Recess the first cheeks behind both unchanged broken-leaf envelopes.
      z: i === 0 ? 1.75 : z, y: 0, width: cheekWidth, height, depth: i === 0 ? 2.5 : depth})),
    {id: `portal-lintel-${i}`, x: 0, z, y: 7.2, width: 8.4, height: height - 7.2, depth},
  ];
}).flat().map(Object.freeze));
const bridgeMetres = nearestIronLineDistance(IRON_LINE, IRON_LINE.find(row => row.id === 'rail-bridge')).metres;
export const IRON_BRIDGE = Object.freeze({...sampleIronLine(IRON_LINE, bridgeMetres), metres: bridgeMetres,
  halfLength: 12, halfWidth: 2, channelHalfWidth: 8, channelReach: 110, depth: 7});
export const IRON_LINE_PLACES = Object.freeze([
  ...IRON_LINE, ...IRON_LOOP_ARCS.south.filter(row => !IRON_LINE.some(p => p.id === row.id)),
  ...IRON_RAIL_GATE_SPUR.slice(1),
  Object.freeze({id: 'dam-foot', position: Object.freeze({x: IRON_DAM.x, y: IRON_DAM.y, z: IRON_DAM.z + 12})}),
  Object.freeze({id: 'dam-gatehouse', position: Object.freeze({x: IRON_DAM.x + 45, y: IRON_DAM.y + 30, z: IRON_DAM.z - 48})}),
]);

// Sample the same curves the train reads. The spatial index keeps ground queries local.
const CELL = 128, grid = new Map();
export const IRON_SEGMENTS = Object.freeze(IRON_PATHS.flatMap((path, route) => {
  const length = ironLineLength(path), count = Math.ceil(length / IRON_TRACK.tileLength), rows = [];
  for (let index = 0; index < count; index++) {
    const from = length * index / count, to = length * (index + 1) / count;
    rows.push(Object.freeze({route, from, to, a: sampleIronLine(path, from), b: sampleIronLine(path, to)}));
  }
  return rows;
}));
const groundSegments = IRON_PATHS.flatMap(path => {
  const points = ironLineTrace(path);
  return points.slice(1).map((b, i) => ({a: points[i], b}));
});
for (const segment of groundSegments) {
  const reach = IRON_TRACK.bedHalfWidth + IRON_TRACK.shoulder;
  for (let i = Math.floor((Math.min(segment.a.x, segment.b.x) - reach) / CELL); i <= Math.floor((Math.max(segment.a.x, segment.b.x) + reach) / CELL); i++)
    for (let j = Math.floor((Math.min(segment.a.z, segment.b.z) - reach) / CELL); j <= Math.floor((Math.max(segment.a.z, segment.b.z) + reach) / CELL); j++) {
      const key = `${i}:${j}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(segment);
    }
}

export function nearestSceneRail(x, z) {
  let best = null;
  for (const segment of grid.get(`${Math.floor(x / CELL)}:${Math.floor(z / CELL)}`) ?? []) {
    const {a, b} = segment, dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
    const distance = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (!best || distance < best.distance) best = {distance, y: a.y + (b.y - a.y) * t, segment, t};
  }
  return best;
}

export function ironBridgeFrame(x, z) {
  const dx = x - IRON_BRIDGE.x, dz = z - IRON_BRIDGE.z;
  const sin = Math.sin(IRON_BRIDGE.heading), cos = Math.cos(IRON_BRIDGE.heading);
  return {along: dx * sin + dz * cos, across: dx * cos - dz * sin};
}

// The terrain beneath the bridge is a real dry channel. Its deck is a second floor.
export function ironLineTerrainHeightAt(x, z, natural) {
  let height = natural;
  const dx = x - IRON_DAM.x, dz = z - IRON_DAM.z;
  if (Math.abs(dx) < 250 && Math.abs(dz + 60) < 220) {
    // Broad rock shoulders bury both ends of the approved 150 m wall.
    for (const side of [-1, 1]) {
      // Break only the dam/rock contact; the rail grading below still owns its bed.
      const rough = 1.8 * Math.sin(dx * .23 + dz * .11) + 1.1 * Math.sin(dx * .61 - dz * .29);
      const d = Math.hypot((dx - side * 100 + rough) / 75, (dz + 65) / 125);
      const top = IRON_DAM.y + 70 * (1 - smooth((d - .25) / .75));
      if (d < 1) height = Math.max(height, top);
    }
    const foot = Math.max(Math.abs(dx + 17) / 42, Math.abs(dz + 16) / 35);
    height += (IRON_DAM.y - height) * (1 - smooth((foot - 1) / .65));
  }
  const rail = nearestSceneRail(x, z);
  if (rail) height += (rail.y - IRON_TRACK.railTop - height) *
    (1 - smooth((rail.distance - IRON_TRACK.bedHalfWidth) / IRON_TRACK.shoulder));
  const gatehouse = Math.hypot(dx - 45, dz + 48);
  if (gatehouse < 31) height += (IRON_DAM.y + 29.5 - height) * (1 - smooth((gatehouse - 7) / 24));
  const bridge = ironBridgeFrame(x, z);
  const channel = (1 - smooth((Math.abs(bridge.along) - 8) / 3)) *
    (1 - smooth((Math.abs(bridge.across) - 55) / 55));
  height += (IRON_BRIDGE.y - IRON_BRIDGE.depth - height) * channel;
  return height;
}

// Fine patches replace the coarse terrain here, using its own material and height rule.
export const IRON_GROUND_PATCHES = Object.freeze([
  Object.freeze({id: 'dam', x: IRON_DAM.x, z: IRON_DAM.z - 30, halfX: 256, halfZ: 224, cell: 2}),
  Object.freeze({id: 'bridge', x: IRON_BRIDGE.x, z: IRON_BRIDGE.z, halfX: 128, halfZ: 128, cell: 1}),
  Object.freeze({id: 'deck-town-loop', ...LAND.at('ships-in-sand', 0, 100), halfX: 192, halfZ: 160, cell: 2}),
]);

export function ironBridgeDeckAt(x, z) {
  const {along, across} = ironBridgeFrame(x, z);
  return Math.abs(along) <= IRON_BRIDGE.halfLength && Math.abs(across) <= 1.42 ? IRON_BRIDGE.y - .14 : null;
}

export function ironLineSceneState(world) {
  const marks = world?.ledger?.marks ?? [];
  return {owned: marks.includes('iron/mule-owned'), gateBroken: marks.includes('iron/rail-gate-broken')};
}

// The entrance plates and posts are drawn directly from these boxes. Broken
// leaves lie outside the opening; the way through is physically clear.
export function ironGateParts(broken = false) {
  const parts = [-1, 1].map(side => ({id: `rail-gate-post-${side}`, x: side * 3.5, z: 0, y: 0,
    width: .65, depth: .8, height: 5.8, heading: 0, material: 'steel'}));
  parts.push({id: 'rail-gate-header', x: 0, z: 0, y: 5.2, width: 7.65, depth: .8, height: .6, heading: 0, material: 'steel'});
  for (const side of [-1, 1]) parts.push(broken ?
    side < 0 ? {id: `rail-gate-leaf-${side}`, x: -5.3, z: -3.2, y: .12, width: 3, depth: 5.1, height: .52,
      heading: -.36, material: 'steel', leaf: true, fallen: true} :
    {id: `rail-gate-leaf-${side}`, x: 3.5 + 1.5 * Math.cos(1.1), z: -1.5 * Math.sin(1.1), y: .25,
      width: 3, depth: .52, height: 5.1, heading: 1.1, material: 'steel', leaf: true} :
    {id: `rail-gate-leaf-${side}`, x: side * 1.5, z: 0, y: .1, width: 3, depth: .52, height: 5.1,
      heading: 0, material: 'steel', leaf: true});
  return parts;
}

function solid(id, x, z, base, halfX, halfZ, height, heading = 0, placeId = 'dry-dam') {
  return {id, kind: 'building', shape: 'box', placeId, x, z, base, halfX, halfZ, height, heading, verticalClearance: true};
}

export function ironLineSolids({gateBroken = false} = {}) {
  const rows = DAM_OUTLINE.map(([name, x0, y0, z0, x1, y1, z1]) => solid(`iron-${name}`,
    IRON_DAM.x + (x0 + x1) / 2, IRON_DAM.z + (z0 + z1) / 2, IRON_DAM.y + y0,
    (x1 - x0) / 2, (z1 - z0) / 2, y1 - y0));
  const cos = Math.cos(IRON_DAM.gateHeading), sin = Math.sin(IRON_DAM.gateHeading);
  for (const part of IRON_CREST_PARTS) rows.push(solid(part.id, IRON_DAM.x + part.x, IRON_DAM.z + part.z,
    IRON_DAM.y + part.y, part.width / 2, part.depth / 2, part.height));
  for (const part of [...IRON_PORTAL_PARTS, ...ironGateParts(gateBroken)]) rows.push(solid(part.id,
    IRON_DAM.x + part.x * cos + part.z * sin, IRON_DAM.z - part.x * sin + part.z * cos,
    IRON_DAM.y + part.y, part.width / 2, part.depth / 2, part.height, IRON_DAM.gateHeading + (part.heading ?? 0)));
  const c = Math.cos(IRON_BRIDGE.heading), s = Math.sin(IRON_BRIDGE.heading);
  const bridgePart = (id, along, across, halfAlong, halfAcross, bottom, height) => solid(id,
    IRON_BRIDGE.x + s * along + c * across, IRON_BRIDGE.z + c * along - s * across,
    IRON_BRIDGE.y + bottom, halfAcross, halfAlong, height, IRON_BRIDGE.heading, 'rail-bridge');
  for (const side of [-1, 1]) {
    rows.push(bridgePart(`rail-bridge-bearing-${side}`, side * 11.3, 0, 1.12, 2, -6.06, 1.81));
    rows.push(bridgePart(`rail-bridge-truss-${side}`, 0, side * 1.3, 12, .13, -4.28, 3.94));
  }
  return rows;
}

export function ironLineReservedGround() {
  const sentence = 'The railway and the dam need this ground kept clear.';
  return [
    ...groundSegments.map(({a, b}, i) => ({id: `iron-track-${i}`, type: 'strip', ax: a.x, az: a.z, bx: b.x, bz: b.z,
      halfWidth: 8, sentence})),
    {id: 'dry-dam-ground', type: 'rectangle', x: IRON_DAM.x, z: IRON_DAM.z - 30, halfWidth: 85, halfDepth: 55, sentence},
    {id: 'rail-bridge-channel', type: 'ellipse', x: IRON_BRIDGE.x, z: IRON_BRIDGE.z, halfWidth: 115, halfDepth: 115, sentence},
  ];
}
