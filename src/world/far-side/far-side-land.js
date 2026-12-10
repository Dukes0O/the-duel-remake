// FAR-REGION: the Far Side's land (docs/story/the-far-side.md, sections 5 and 6), in its own frame. Pure: no DOM, no Three.js,
// nothing from src/app.js, and repeatable from the same point.
//
// The frame is the story's: x east and z south in metres, with the tunnel's mouth (`far-portal`) at (0, -420), the mill at
// (40, -120) and the Top Pond at (-180, 150), as the job data in section 5 gives them. Heights are world heights: the mouth's
// floor stands at 90 m and the Top Pond's water at 120 m, so that the pond really is 120 m above your town (section 2's "The
// real numbers"; the town stands at about 0). Where the frame sits in the world is the region's business
// (src/world/far-side/far-side-region.js), not the land's.
//
// What is here, from north to south: the Teeth's north face with the mouth at its foot and a bench in front of it; the river,
// which comes out of the foot of the face beside the mouth, runs south past the mill's wheel and turns east along the Long
// Bottom; the gravel track from the mouth down the river's west bank, over the ford to the mill, and on to the low road; the
// Long Bottom's mud on the river's south bank; the Top Pond on its shelf on the south-west hill, its bank facing the valley;
// and the Teeth all round, too steep to drive.
import {FAR_KIT, FAR_KIT_PADS} from './far-side-kit.js';

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = value => { value = clamp(value); return value * value * (3 - 2 * value); };
const freeze = Object.freeze;

// The places, as section 5 names them, with the radius the job data gives each one. `water` marks a place that is meant to
// stand in water (none yet); every other place stands on dry ground.
const place = (id, x, z, radius = 12, extra = {}) => freeze({id, x, z, radius, ...extra});
export const FAR_PLACES = freeze([
  place('far-portal', 0, -420, 16),
  place('highwater-mill', 40, -120, 16),
  place('long-bottom', 180, -60, 16, {mud: true}),
  place('top-pond', -180, 150, 18, {water: true}),
  place('low-road', 120, 40, 12),
  place('spill-flag-1', -150, 118, 6), place('spill-flag-2', -118, 112, 6),
  place('spill-flag-3', -92, 88, 6), place('spill-flag-4', -80, 56, 6),
  place('low-road-family-1', 120, 40, 10), place('low-road-family-2', 170, 20, 10),
]);
export const farPlace = id => {
  const found = FAR_PLACES.find(row => row.id === id);
  if (!found) throw new RangeError(`The Far Side has no place called ${JSON.stringify(id)}.`);
  return found;
};
const POND = farPlace('top-pond');

// The numbers of the land. `mouthFloor` is the tunnel's floor at its mouth; `pondWater` the Top Pond's level.
export const FAR_LAND = freeze({
  mouthFloor: 90, pondWater: 120, pondShelf: 121, pondBasin: 24, pondShelfRadius: 40,
  // The north face: the ground climbs `faceRise` metres in the first `faceRun` behind `faceZ`, then on up the Teeth.
  runOutFrom: -400, runOutGrade: 1 / 12, faceZ: -426, faceRise: 45, faceRun: 9, teethHeight: 300,
  // The rim of the valley to east, west and south: an ellipse round `rimCentre`, climbing from `rimStart` of its size.
  rimCentre: freeze({x: 40, z: 40}), rimX: 780, rimZ: 600, rimStart: .78, rimRun: .3,
  bounds: freeze({minX: -900, maxX: 900, minZ: -900, maxZ: 900}),
  // The river: half its width, its depth in the middle, and the ford's.
  riverHalfWidth: 6, riverDepth: .85, fordDepth: .25, fordReach: 9, bankFoot: 1.2,
  trackHalfWidth: 3.5,
});

// The river's line, from the spring at the foot of the face to where it leaves the valley in the south-east, with the
// water's level at each point. It passes west of the mill, far enough that the mill's whole footprint (9.6 by 16 m with its
// wheel's race, which is the kit's own water) stands on level ground, and the ford is just south of it.
const RIVER_POINTS = freeze([
  [40, -432, 86.2], [36, -400, 85.4], [33, -320, 82.6], [31, -240, 79.6], [27, -180, 77.2], [23, -120, 75.0],
  [24, -100, 74.5], [40, -86, 74.1], [70, -98, 73.6], [130, -106, 73.1], [190, -108, 72.7], [250, -96, 72.2], [330, -40, 71.0],
  [420, 60, 69.4], [520, 200, 67.6], [640, 380, 65.4], [780, 560, 63.0],
].map(([x, z, y]) => freeze({x, z, y})));
// The ford, where the track crosses to the mill.
export const FAR_FORD = freeze({x: 23.8, z: -104});

// The track: from the bench in front of the mouth down the west bank, across the ford into the mill's yard, then south and
// east to the low road and on along the valley.
const TRACK_POINTS = freeze([
  [0, -412], [-4, -340], [-8, -260], [-11, -190], [-12, -140], [-4, -110], [16, -104], [31, -104], [48, -100],
  [58, -84], [62, -50], [78, -6], [100, 26], [120, 40], [170, 46], [230, 40], [300, 20], [360, 40],
].map(([x, z]) => freeze({x, z})));

// The Long Bottom: low flat meadow on the river's south bank, all mud. An ellipse round the place, along the river.
export const LONG_BOTTOM = freeze({x: 180, z: -60, along: 88, across: 38, angle: -.06});

// ---- Lines ----------------------------------------------------------------------------------------------------------------
function lineIndex(points) {
  const along = [0];
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  return freeze({points, along: freeze(along), length: along.at(-1)});
}
export const FAR_RIVER = lineIndex(RIVER_POINTS);
export const FAR_TRACK = lineIndex(TRACK_POINTS);

// The nearest point of a line to (x, z): {distance, along, index, t, y} (y only for the river: the water's level there).
export function nearestOnLine(line, x, z) {
  let best = null;
  const points = line.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z, lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared > 0 ? clamp(((x - a.x) * dx + (z - a.z) * dz) / lengthSquared) : 0;
    const distance = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (!best || distance < best.distance) best = {distance, index: i, t, along: line.along[i - 1] + t * Math.sqrt(lengthSquared),
      y: a.y === undefined ? undefined : a.y + (b.y - a.y) * t};
  }
  return best;
}

// ---- The ground ---------------------------------------------------------------------------------------------------------
// Small hummocks so the meadow is not a table, the same everywhere for the same point.
const hummocks = (x, z) => .55 * Math.sin(x * .043 + z * .021) * Math.cos(z * .037 - x * .012) + .3 * Math.sin(x * .11 - z * .083 + 1.7);

// How far into the rim (0 in the valley, 1 well up the Teeth). The north is the face's.
function rimShare(x, z) {
  const c = FAR_LAND.rimCentre, nx = (x - c.x) / FAR_LAND.rimX, nz = z > c.z ? (z - c.z) / FAR_LAND.rimZ : 0;
  return smooth((Math.hypot(nx, nz) - FAR_LAND.rimStart) / FAR_LAND.rimRun);
}
// The north face, which is nothing south of `faceZ`, and the rim, which is little near the mouth.
function faceAt(z) {
  const behind = FAR_LAND.faceZ - z;
  return FAR_LAND.faceRise * smooth(behind / FAR_LAND.faceRun) + (FAR_LAND.teethHeight - FAR_LAND.faceRise) * smooth((behind - 9) / 360);
}
function teethAt(x, z, face) {
  // Broken rock on the slopes: ribs and gullies, larger as the slope climbs.
  const rim = rimShare(x, z), broken = 14 * Math.sin(x * .021 + z * .013) * Math.sin(z * .027 - x * .009);
  return Math.max(face, FAR_LAND.teethHeight * rim) - face + (rim + smooth((FAR_LAND.faceZ - z) / 120)) * broken;
}

// The valley floor without the river's channel: the river's level, a little above it beside it, climbing gently away from it.
function floorAt(x, z, river) {
  const d = river.distance;
  return river.y + .8 + .03 * Math.min(d, 300) + .06 * Math.max(0, d - 300) + hummocks(x, z) * smooth(d / 40);
}
// The south-west hill the Top Pond sits on.
const POND_HILL = freeze({x: -210, z: 175, radius: 300, height: 38});
const pondHillAt = (x, z) => POND_HILL.height * (1 - smooth(Math.hypot(x - POND_HILL.x, z - POND_HILL.z) / POND_HILL.radius));

const longBottomShare = (x, z) => {
  const lb = LONG_BOTTOM, dx = x - lb.x, dz = z - lb.z, c = Math.cos(lb.angle), s = Math.sin(lb.angle);
  const u = (dx * c + dz * s) / lb.along, v = (-dx * s + dz * c) / lb.across;
  return Math.hypot(u, v);
};

// The Top Pond's shore (slice 4: the director saw a perfect ellipse with a clean edge, a grey disc laid on the grass). The
// margin is at least 1.8 m wide, because the ground's mesh is a 2 m grid and cannot draw a narrower band. Away
// from its stone bank the shore wanders in and out by up to a fifth of the pond's width, in long bays and small points; its
// bank climbs from the water at a slope that changes round the pond, gentle where a muddy margin lies along the water and
// steeper where the bank stands close; and a low crest stands a few metres back from the water, so that the ground dips down
// to it. Along the built stone bank (the kit's `top-pond-bank`, on the downhill side) the shore keeps its line as built.
// `pondShoreAt(angle)` gives, for a direction from the pond's middle (radians, x east and z south): the shore's `radius`, the
// bank's `slope`, the basin's `depth` under it, the muddy `margin`'s width in metres and the crest's height (`crest`).
const POND_DAM = FAR_KIT.find(item => item.part === 'top-pond-bank');
const DAM_ANGLE = Math.atan2(POND_DAM.z - POND.z, POND_DAM.x - POND.x);
const DAM_SLOPE = 2 * 2.6 / FAR_LAND.pondBasin;
export const POND_SHAPE = freeze({wander: freeze([[3, .095, .7], [5, .06, 2.1], [9, .035, 4.2], [15, .028, 1.9], [23, .02, 5.3]]), damReach: .5,
  slopes: freeze([.13, .26]), margins: freeze([1.8, 4.2]), crest: freeze({height: .9, back: 7, width: 6})});
const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
export function pondShoreAt(angle) {
  // 0 along the stone bank, 1 away from it.
  const natural = 1 - Math.exp(-((wrapAngle(angle - DAM_ANGLE) / POND_SHAPE.damReach) ** 2));
  const wander = POND_SHAPE.wander.reduce((sum, [times, share, phase]) => sum + share * Math.sin(times * angle + phase), 0);
  const steep = .5 + .5 * Math.sin(2 * angle + 1.3), patchy = .6 + .4 * Math.sin(5 * angle + .4);
  const [gentle, steepest] = POND_SHAPE.slopes, [narrow, wide] = POND_SHAPE.margins;
  const radius = FAR_LAND.pondBasin * (1 + natural * wander), slope = DAM_SLOPE + natural * (gentle + (steepest - gentle) * steep - DAM_SLOPE);
  return freeze({radius, slope, depth: slope * radius / 2, margin: natural * (narrow + (wide - narrow) * (1 - steep) * patchy),
    crest: natural * POND_SHAPE.crest.height * (.45 + .55 * steep), natural});
}
const pondShoreAtPoint = (x, z) => pondShoreAt(Math.atan2(z - POND.z, x - POND.x));
/**
 * How much of (x, z) is the Top Pond's muddy margin, 0 to 1: from a little under the water to its width up the shore, with an
 * edge that comes and goes along the shore (the ground's drawing and its driving both read it; over a half it drives as mud).
 */
export function pondMarginAt(x, z) {
  const fromPond = Math.hypot(x - POND.x, z - POND.z);
  if (fromPond > FAR_LAND.pondShelfRadius) return 0;
  const shore = pondShoreAtPoint(x, z), fromShore = fromPond - shore.radius;
  if (!(shore.margin > 0)) return 0;
  const ragged = .5 + .5 * Math.sin(x * .061 - z * .047 + 1.3) * Math.sin(z * .053 + x * .029);
  return (1 - smooth((fromShore - shore.margin * (.75 + .5 * ragged)) / 1.2)) * smooth((fromShore + 1.2) / .8);
}

// Ground before the places are flattened.
function naturalAt(x, z) {
  const river = nearestOnLine(FAR_RIVER, x, z);
  const face = faceAt(z);
  let height = floorAt(x, z, river) + pondHillAt(x, z) + teethAt(x, z, face);
  // The Long Bottom lies low and flat, a hand above the river.
  const lb = longBottomShare(x, z);
  if (lb < 1.25) height += (river.y + .32 - height) * (1 - smooth((lb - .85) / .4));
  // The bench before the mouth: level with the tunnel's floor, up to the foot of the face. The face stands on it. Its front is
  // no edge: a run-out falls from it at 1 in 12, easing in over its first 10 m, until it meets the ground, so that a car out of
  // the tunnel at speed keeps its wheels down (a 3.6 m lip here threw a monster truck at 50 mph in the first drive).
  const bench = Math.hypot(x / 28, Math.min(0, z + 408) / 22);
  if (bench < 1.4) {
    const along = Math.max(0, z - FAR_LAND.runOutFrom), drop = FAR_LAND.runOutGrade * (along > 10 ? along - 5 : along * along / 20);
    const target = FAR_LAND.mouthFloor - drop, share = 1 - smooth((bench - .9) / .5);
    if (z <= FAR_LAND.runOutFrom || target > height) height += (target - height) * share;
  }
  // The Top Pond's shelf.
  const fromPond = Math.hypot(x - POND.x, z - POND.z);
  if (fromPond < FAR_LAND.pondShelfRadius + 30) height += (FAR_LAND.pondShelf - height) * (1 - smooth((fromPond - FAR_LAND.pondShelfRadius) / 30));
  // Its crest, a few metres back from the water (the basin cuts the slope down from it to the water).
  if (fromPond < FAR_LAND.pondShelfRadius + 10) {
    const shore = pondShoreAtPoint(x, z), {back, width} = POND_SHAPE.crest;
    height += shore.crest * (1 - smooth(Math.abs(fromPond - shore.radius - back) / width));
  }
  return {height: height + face, river};
}

// The places' own ground: flat over most of their radius, so that a marker, a figure or a building stands level.
// The mouth's place is the bench's, and the face behind it must stay a face.
// The kit's buildings ask for pads of their own (src/world/far-side/far-side-kit.js).
const PADS = freeze([...FAR_PLACES.filter(row => !row.id.startsWith('spill-flag') && !['far-portal', 'long-bottom', 'top-pond'].includes(row.id)),
  ...FAR_KIT_PADS].map(row => freeze({...row, height: naturalAt(row.x, row.z).height})));

// The river's channel and its banks, cut last, so that no pad fills it. Near the ford the bed comes up to a shallow crossing.
function channel(height, x, z, river) {
  const w = FAR_LAND.riverHalfWidth, d = river.distance;
  if (d > w + 30) return height;
  const fromFord = Math.hypot(x - FAR_FORD.x, z - FAR_FORD.z);
  const depth = FAR_LAND.riverDepth + (FAR_LAND.fordDepth - FAR_LAND.riverDepth) * (1 - smooth((fromFord - FAR_LAND.fordReach) / 8));
  // The bank climbs .3 in 1 from a hand above the water. In its first `bankFoot` metres it comes down to meet the bed, so that
  // the shore is one slope through the water's edge (slice 1 left a 0.26 m step there, which the water showed as a hard line).
  if (d < w) return river.y - .04 - depth * (1 - (d / w) ** 2);
  const bank = river.y + .22 + .3 * (d - w) - .26 * (1 - smooth((d - w) / FAR_LAND.bankFoot));
  return Math.min(height, bank);
}

// The Top Pond's basin: dished under its water, and its shore going on at the dish's own slope until it meets the shelf, so
// that the shore is one smooth slope (slice 1 stepped a metre from the dish's rim up to the shelf). The dish's depth goes
// with the bank's slope round the pond, so that dish and bank meet at the same slope at the water's edge.
const POND_RIM = FAR_LAND.pondWater - .05;
function basin(height, x, z) {
  const r = Math.hypot(x - POND.x, z - POND.z);
  if (r > FAR_LAND.pondShelfRadius) return height;
  const shore = pondShoreAtPoint(x, z);
  if (r >= shore.radius) return Math.min(height, POND_RIM + shore.slope * (r - shore.radius));
  return Math.min(height, POND_RIM - shore.depth * (1 - (r / shore.radius) ** 2));
}

/** The Far Side's ground height (world metres) at (x, z) in its own frame. */
export function farSideHeightAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new TypeError('Far Side ground coordinates must be finite.');
  const {height: natural, river} = naturalAt(x, z);
  let height = natural;
  for (const pad of PADS) {
    const distance = Math.hypot(x - pad.x, z - pad.z), flat = pad.radius * .85;
    if (distance < flat + 14) height += (pad.height - height) * (1 - smooth((distance - flat) / 14));
  }
  return basin(channel(height, x, z, river), x, z);
}

/** Water at (x, z), or null: {kind: 'river' or 'pond', surface (world y), depth (m)}. */
export function farSideWaterAt(x, z) {
  if (Math.hypot(x - POND.x, z - POND.z) < pondShoreAtPoint(x, z).radius + 1) {
    const ground = farSideHeightAt(x, z);
    return ground < FAR_LAND.pondWater ? freeze({kind: 'pond', surface: FAR_LAND.pondWater, depth: FAR_LAND.pondWater - ground}) : null;
  }
  const river = nearestOnLine(FAR_RIVER, x, z);
  if (river.distance >= FAR_LAND.riverHalfWidth) return null;
  const ground = farSideHeightAt(x, z);
  return ground < river.y ? freeze({kind: 'river', surface: river.y, depth: river.y - ground}) : null;
}

/**
 * Where reeds and stones stand at the Top Pond's edge (slice 4), the same every time: reeds in patches along the gentle,
 * muddy stretches of the shore, from a metre or so out in the shallows to a metre up the margin; stones in a few small
 * groups where the bank is steep, half in the water. None along the stone bank. Each is {x, z, y (the ground under it),
 * yaw, size}; `y` is the ground's height, under water where the reed or stone stands in it.
 */
let pondEdge = null;
export function farPondEdge() {
  if (pondEdge) return pondEdge;
  let n = 41;
  const next = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  const at = (angle, out, yaw, size) => {
    const shore = pondShoreAt(angle), r = shore.radius + out, x = POND.x + r * Math.cos(angle), z = POND.z + r * Math.sin(angle);
    return freeze({x, z, y: farSideHeightAt(x, z), yaw, size, angle});
  };
  const reeds = [], stones = [];
  for (let tries = 0; reeds.length < 90 && tries < 4000; tries++) {
    const angle = next() * Math.PI * 2, out = -1.4 + next() * 2.4, yaw = next() * Math.PI * 2, size = .8 + next() * .45;
    const shore = pondShoreAt(angle), patch = Math.sin(6 * angle + .9);
    if (shore.natural < .7 || shore.slope > .2 || patch < .1) continue;
    const reed = at(angle, out, yaw, size);
    if (reed.y < FAR_LAND.pondWater - .55) continue;
    reeds.push(reed);
  }
  for (let tries = 0; stones.length < 12 && tries < 400; tries++) {
    const angle = next() * Math.PI * 2, shore = pondShoreAt(angle);
    if (shore.natural < .6 || shore.slope < .19 || stones.some(stone => Math.abs(Math.atan2(Math.sin(stone.angle - angle), Math.cos(stone.angle - angle))) < 1)) continue;
    // A group of two to four, along a few metres of the shore.
    for (let k = 2 + Math.floor(next() * 3), i = 0; i < k && stones.length < 12; i++)
      stones.push(at(angle + (next() - .5) * .16, -.6 + next() * 1.8, next() * Math.PI * 2, .35 + next() * .45));
  }
  return (pondEdge = freeze({reeds: freeze(reeds), stones: freeze(stones)}));
}

/** True inside the Long Bottom's mud (its edge is a little ragged, as mud's is). */
export function inLongBottom(x, z) {
  return longBottomShare(x, z) + .07 * Math.sin(x * .19 + z * .07) + .05 * Math.sin(z * .23 - x * .11) < 1;
}

/** True on the Teeth: up the rim's slope, or behind the north face. */
export const onTheTeeth = (x, z) => z < FAR_LAND.faceZ - 2 || rimShare(x, z) > .2;

/** Distance in metres to the middle of the track. */
export const farTrackDistance = (x, z) => nearestOnLine(FAR_TRACK, x, z).distance;

/** Every place with its position on the ground: {id, radius, position: {x, y, z}} in the Far Side's own frame. */
export const farPlacesOnGround = () => freeze(FAR_PLACES.map(row => freeze({id: row.id, radius: row.radius,
  position: freeze({x: row.x, y: farSideHeightAt(row.x, row.z), z: row.z})})));
