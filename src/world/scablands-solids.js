// What a car, a raider or a person on foot cannot pass in the Scablands (SCABLANDS-LAND round 4, slice 2b): everything drawn that stands
// taller than a wheel (0.9 m) is a box or a round post, built from the same data that draws it, and found by a grid by world position, so
// that the cost of asking does not grow with the land. `SCABLANDS_SOLIDS` is the real list. Each solid is
//   {id, placeId, kind, shape ('box' or 'ellipse'), x, z, y (the ground under it), halfX, halfZ, heading, height,
//    center, size, collision}
// where `heading` is the solid's own turn (its x runs the way a three.js mesh turned by `heading` about the vertical has its x: to
// (cos h, -sin h)), and `center`, `size` and `collision` are the older shape the tests read. The sim reads a solid exactly as it reads an
// arena wall: `sweepObstacle` (src/collision.js) takes the box or the round post and gives the face the car met.
//
// The job grid supplies standing people while story-choices is on. Big Bess and the furnace move and are targets. Other non-solids: the gate's beam and lamps and the
// bridge's cross ties (they hang more than 5 m up, over any car), and the places that draw nothing (the Dry Dam, the Ships and the Iron
// Line's station: the three boxes the old table held there stood in the air).
import {openLandWalking} from './open-land-walking.js';
import {siteWalkData} from '#sites-walk-data';
import {riverWalkFloors} from './river-walking.js';
import {placeWalkCells} from './site-walk-cells.js';
import {sweepObstacle} from '../collision.js';
import {SALT_RIDERS} from './jobs/ember-rule.js';
import {LAND} from './scablands-names.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {boneyardWrecks, wreckSolidParts} from './boneyard-wrecks.js';
import {tinTownGateSolids, tinTownDoorPose} from './tin-town-gate.js';
import {tinTownSolids} from './tin-town-shacks.js';
import {westStreetSolids} from './tin-town-street.js';
import {forgePlan} from './forge-look.js';
import {everburnPropSolids} from './everburn-props.js';
import {riverFor, stepsWayFor} from './scablands-regions.js';
import {ROAD_NET, roadNet} from './scablands-road.js';
import {BRAND_RULE} from './jobs/brand-rule.js';
import {busRingSolids, inSiteClearing, radioHillSolids, siteLookStage} from './open/site-rule.js';
import {glasshouseSolids} from './open/looks/glasshouse-look.js';

// A wheel's height: anything this tall or less is driven over, anything taller is solid.
export const WHEEL_HEIGHT = .9;

// ---- Boxes cut from the models ----------------------------------------------------------------------------------------------------------
// The mall's four sand drifts are not drawn (scablands-scene.js removes them), so they are not cut.
// A place's model is drawn at the place with a turn that is a whole number of quarter turns (`SCABLANDS_PLACES.indexOf(place) % 4`, in
// scablands-scene.js). These are the model's own parts taller than a wheel, cut into boxes from where they stand in the model: each is
// [west, north, east, south, height] in the model's own metres (x east, z south at no turn). Every table was cut at a cell of 1 m from the real model file, and tools/test-scablands-solid.mjs reads the file again and checks
// that every part taller than a wheel lies inside a box, and that every box holds some of it.
const TIN_TOWN_BOXES = Object.freeze([
  [-3, -14, 3, -12, 3.4], [-9, -12, -1, -6, 5.1], [1, -12, 9, -6, 4.5], [-4, -7, 4, -5, 7.1], [-8, -5, -2, 0, 6.8], [1, -5, 9, 1, 7.6],
  [-10, 1, -2, 4, 3.9], [-9, 4, -1, 6, 4.6], [-9, 6, -1, 12, 6.8], [1, 1, 8, 6, 4.3], [1, 6, 9, 12, 4.2], [-4, 13, -3, 14, 2.1], [7, 13, 8, 14, 2.1],
]);
const MALL_BOXES = Object.freeze([
  [-15, -11, -6, -10, 8.6], [-3, -11, -2, -10, 7.4], [-1, -11, 1, -10, 7.4], [2, -11, 3, -10, 7.4], [6, -11, 15, -10, 8.6], [-15, -10, -12, -9, 8.6],
  [-1, -10, 2, -9, 7.7], [6, -10, 9, -9, 8.6], [-15, -9, -11, -8, 8.4], [-8, -10, -6, -8, 8.6], [0, -9, 2, -8, 7.9], [7, -9, 9, -8, 7.9],
  [12, -10, 15, -8, 8.6], [-15, -8, -6, -6, 8.4], [14, -8, 15, -6, 8], [-14, -6, 11, -5, 8.4], [-15, -5, -14, -4, 7.9], [-13, -5, -6, -4, 5.2],
  [-5, -5, 3, -4, 5.2], [4, -5, 11, -4, 5.2], [-15, -4, -13, -3, 8], [-7, -4, -6, -3, 7.2], [7, -4, 8, -3, 7.2], [14, -5, 15, -3, 8],
  [-15, -3, -12, -2, 7.9], [-8, -3, -6, -2, 7.7], [7, -3, 9, -2, 7.7], [12, -3, 15, -2, 7.9], [-15, -2, -14, -1, 7.9], [6, -2, 8, -1, 4.9],
  [14, -2, 15, -1, 7.9], [-8, -1, -6, 0, 7.3], [6, -1, 9, 0, 7.3], [-15, -1, -12, 1, 8], [-8, 0, -4, 1, 7.6], [7, 0, 9, 1, 7.6], [12, -1, 15, 1, 8],
  [-6, 1, -4, 2, 4.9], [14, 1, 15, 2, 7.9], [-15, 1, -14, 3, 7.9], [-13, 2, -12, 3, 7.5], [-2, -4, -1, 3, 4], [0, -4, 2, 3, 7.7], [8, 2, 9, 3, 7.5],
  [13, 2, 15, 3, 7.9], [-15, 3, -13, 4, 8], [-7, 2, -6, 4, 7.5], [0, 3, 1, 4, 7.1], [7, 3, 8, 4, 7.1], [-15, 4, -14, 5, 7.9], [-13, 4, -6, 5, 5.2],
  [5, 4, 12, 5, 5.2], [14, 3, 15, 5, 8], [-14, 5, -6, 6, 6.2], [4, 5, 13, 6, 8.4], [6, 6, 15, 7, 8.4], [7, 7, 15, 8, 8.4], [-15, 6, -14, 9, 8],
  [-13, 8, -12, 9, 7.2], [-8, 8, -5, 9, 8.4], [-4, 8, -2, 9, 8.4], [1, 8, 2, 9, 7.2], [7, 8, 11, 9, 8.4], [-15, 9, -12, 10, 8.6],
  [-8, 9, -6, 10, 8.6], [-5, 9, -2, 10, 8.4], [-1, 9, 2, 10, 8.6], [6, 9, 9, 10, 8.6], [12, 8, 15, 10, 8.6], [-15, 10, -9, 11, 8.6],
  [-8, 10, 8, 11, 8.6], [9, 10, 15, 11, 8.6],
]);
const RIDGE_CAR_BOXES = Object.freeze([[-8, -4, -3, -2, 3.3], [-7, -2, -4, -1, 2.6], [-4, -1, 10, 1, 5.7]]);
// The well: one flare stack 8.5 m tall with its braces, cap and hand wheel, in a footprint of 4 by 2 m round the place's middle (a round post 2.3 m across
// its radius holds all of it).
const WELL_POST = Object.freeze({radius: 2.3, height: 8.5});
// The radio mast at the Iron Line: 76 m tall, 0.95 m in radius at its foot, stands 1 m west of the place.
const MAST_POST = Object.freeze({dx: -1, dz: 0, radius: 1, height: 76});

// Where a model's box lands in the world, for a place drawn with `turns` quarter turns about the vertical: a point (x, z) of the model goes to
// (x cos t + z sin t, -x sin t + z cos t), which is a whole number of quarter turns, so a box stays a box with its sides along x and z.
function turnBox([x0, z0, x1, z1, height], turns) {
  const cos = [1, 0, -1, 0][turns], sin = [0, 1, 0, -1][turns], corner = (x, z) => [x * cos + z * sin, -x * sin + z * cos];
  const [ax, az] = corner(x0, z0), [bx, bz] = corner(x1, z1);
  return {west: Math.min(ax, bx), east: Math.max(ax, bx), north: Math.min(az, bz), south: Math.max(az, bz), height};
}

// `slides` (NIGHT-5-BRIDGE-WEDGE): a long rail a car glances off and runs along at any speed instead of stopping against it
// (the bridge's trusses; src/sim-contacts.js turns a shallow touch along the rail and sheds little speed).
// ---- One solid ----------------------------------------------------------------------------------------------------------------------------
function make({id, placeId = null, kind, shape = 'box', x, z, halfX, halfZ, heading = 0, height, base, verticalClearance = false, exactCarCorners = false, slides = false}) {
  const y = base ?? scablandsSurfaceHeightAt(x, z);
  const center = Object.freeze([x, y + height / 2, z]), size = Object.freeze([halfX * 2, height, halfZ * 2]);
  // `verticalClearance`: a thing under a deck (the bridge's piers), which a car on the deck passes over, or on it (the trusses), which a car in the bed passes under: its height is read for a car on the ground too
  // (src/sim-contacts.js reads it for the overhead roofs of other courses the same way).
  return Object.freeze({id, placeId, kind, shape, x, z, y, halfX, halfZ, heading, height, minY: y, maxY: y + height, center, size, ...(verticalClearance ? {verticalClearance: true} : {}),
    ...(exactCarCorners ? {exactCarCorners: true} : {}), ...(slides ? {slides: true} : {}), collision: Object.freeze({center, halfExtents: Object.freeze([halfX, height / 2, halfZ]), heading})});
}

// The Girder Bridge's two trusses and the Pipe's pipeline, for a land: along the road that crosses at each, in the road's own frame
// (src/world/scablands-draw.js draws them the same: a truss .4 m wide at 7.8 m from the middle of a deck 15 m wide, 5.7 m high with its top
// chord, and a pipeline 2.3 m across with flanges 2.74 m across, its middle 1.5 m up, 6.4 m from the middle of a deck 8.4 m wide; both 176 m long).
// The piers stand on the bed: 8 m below the deck, up to its underside (the bridge's are 12 m by 3.4 m, 7.7 m of them above the bed; the pipe's 6.4 m by 2.6 m).
const RIVER_DEPTH = 8;
const BRIDGE = Object.freeze({length: 176, rail: 7.8, truss: .4, height: 5.7, pier: Object.freeze({halfX: 6, halfZ: 1.7, height: 7.7})});
// The pipeline is 2.3 m across, with a flange 2.74 m across every 11 m; the solid is as wide as its flanges (its middle stands 1.5 m up).
const PIPE = Object.freeze({length: 176, offset: 6.4, radius: 1.37, base: .13, height: 2.74, pier: Object.freeze({halfX: 3.2, halfZ: 1.3, height: 7.6}), postHeight: 8.4});
function crossingSolids(land) {
  const river = riverFor(land), net = land === LAND ? ROAD_NET : roadNet(land), out = [];
  for (const crossing of river.crossings) {
    if (crossing.kind !== 'bridge' && crossing.kind !== 'pipe') continue;
    const hit = net.nearest(crossing.x, crossing.z);
    if (!hit) continue;
    const a = hit.road.points[hit.index], b = hit.road.points[hit.index + 1], heading = Math.atan2(b.x - a.x, b.z - a.z);
    const along = (offset, lift = 0) => ({x: crossing.x + offset * Math.cos(heading), z: crossing.z - offset * Math.sin(heading), lift});
    // The deck is level with the plain: its height is the ground's own at the crossing's two ends, averaged (as the drawing tips it).
    const dx = Math.sin(heading) * 88, dz = Math.cos(heading) * 88;
    const deck = (scablandsSurfaceHeightAt(crossing.x + dx, crossing.z + dz) + scablandsSurfaceHeightAt(crossing.x - dx, crossing.z - dz)) / 2;
    const placeId = null;
    // A point `lengthwise` metres along the road from the crossing's middle and `offset` across it (the road's own frame, as the drawing builds them).
    // The bed under a point of the deck: the deck is level with the plain there (the ground a car on it drives on), 8 m above the bed.
    const underDeck = spot => scablandsSurfaceHeightAt(spot.x, spot.z) - RIVER_DEPTH;
    const at = (offset, lengthwise) => ({x: crossing.x + offset * Math.cos(heading) + lengthwise * Math.sin(heading), z: crossing.z - offset * Math.sin(heading) + lengthwise * Math.cos(heading)});
    if (crossing.kind === 'bridge') {
      for (const side of [-1, 1]) out.push({id: `girder-bridge-truss-${side < 0 ? 'left' : 'right'}`, placeId, kind: 'girder', ...along(side * BRIDGE.rail),
        halfX: BRIDGE.truss, halfZ: BRIDGE.length / 2, heading, height: BRIDGE.height, base: deck, verticalClearance: true, slides: true});
      // The three concrete piers down to the bed: slabs 12 m long along the river and 3.4 m across it, at the middle and 62 percent of the way to each end.
      [-.62, 0, .62].forEach((share, index) => { const spot = at(0, share * BRIDGE.length / 2); out.push({id: `girder-bridge-pier-${index + 1}`, placeId, kind: 'girder', ...spot,
        halfX: BRIDGE.pier.halfX, halfZ: BRIDGE.pier.halfZ, heading, height: BRIDGE.pier.height, base: underDeck(spot), verticalClearance: true}); });
    } else {
      out.push({id: 'the-pipe-pipeline', placeId, kind: 'girder', ...along(PIPE.offset), halfX: PIPE.radius, halfZ: PIPE.length / 2, heading,
        height: PIPE.height, base: deck + PIPE.base, verticalClearance: true});
      // Three concrete piers under its deck (6.4 m by 2.6 m) and the posts that carry the pipeline every 22 m from 9 m in from its first end.
      [-.6, 0, .6].forEach((share, index) => { const spot = at(0, share * PIPE.length / 2); out.push({id: `the-pipe-pier-${index + 1}`, placeId, kind: 'girder', ...spot,
        halfX: PIPE.pier.halfX, halfZ: PIPE.pier.halfZ, heading, height: PIPE.pier.height, base: underDeck(spot), verticalClearance: true}); });
      for (let lengthwise = -PIPE.length / 2 + 9, index = 1; lengthwise < PIPE.length / 2; lengthwise += 22, index++) { const spot = at(PIPE.offset, lengthwise); out.push({id: `the-pipe-post-${index}`, placeId, kind: 'post',
        shape: 'box', ...spot, halfX: .55, halfZ: .55, heading, height: PIPE.postHeight, base: underDeck(spot), verticalClearance: true}); }
    }
  }
  return out;
}

// ---- The list ----------------------------------------------------------------------------------------------------------------------------
export function scablandsSolids(land = LAND) {
  const rows = [];
  const model = (placeId, turns, table, name) => {
    const place = land.place(placeId);
    table.forEach((row, index) => {
      const box = turnBox(row, turns);
      rows.push({id: `${name}-${index + 1}`, placeId, kind: 'building', x: place.x + (box.west + box.east) / 2, z: place.z + (box.north + box.south) / 2,
        // 0.3 m is added on every side: the cells the boxes were cut from are 1 and 2 m, and a drawn part may stand just past a cell's edge.
        halfX: (box.east - box.west) / 2 + .3, halfZ: (box.south - box.north) / 2 + .3, heading: 0, height: box.height, base: place.height});
    });
  };
  // The places draw their models turned by SCABLANDS_PLACES.indexOf(place) % 4 quarter turns (scablands-scene.js).
  const turns = id => land.table.findIndex(place => place.id === id) % 4;
  model('tin-town', turns('tin-town'), TIN_TOWN_BOXES, 'tin-town-block');
  model('dead-mall', turns('dead-mall'), MALL_BOXES, 'dead-mall-wall');
  model('ridge', turns('ridge'), RIDGE_CAR_BOXES, 'ridge-kit');
  const well = land.place('everburn');
  rows.push({id: 'everburn-well', placeId: 'everburn', kind: 'post', shape: 'ellipse', x: well.x, z: well.z, halfX: WELL_POST.radius, halfZ: WELL_POST.radius,
    heading: 0, height: WELL_POST.height, base: well.height});
  const boneyard = land.place('boneyard');
  // A wreck is solid where it is drawn at car height, in turned boxes that follow its fuselage and wings (src/world/boneyard-wrecks.js).
  for (const wreck of boneyardWrecks(land)) for (const part of wreckSolidParts(wreck))
    rows.push({...part, placeId: 'boneyard', kind: 'wreck', base: boneyard.height});
  for (const part of tinTownGateSolids(land)) rows.push({...part, placeId: 'tin-town'});
  for (const part of tinTownSolids(land)) rows.push({...part, placeId: 'tin-town'});
  // West Street's market: kerb posts, stalls, a wagon, a hand cart and barrels (src/world/tin-town-street.js).
  for (const part of westStreetSolids(land)) rows.push({...part, placeId: 'tin-town'});
  // The forge's hearth, its anvil and the crane's tower (src/world/forge-look.js).
  for (const part of forgePlan(land).solids) rows.push({...part, placeId: 'tin-town'});
  for (const part of everburnPropSolids(land, WHEEL_HEIGHT)) rows.push({...part, placeId: 'everburn'});
  const mast = land.at('iron-line', MAST_POST.dx, MAST_POST.dz);
  rows.push({id: 'iron-line-radio-mast', placeId: 'iron-line', kind: 'post', shape: 'ellipse', x: mast.x, z: mast.z, halfX: MAST_POST.radius, halfZ: MAST_POST.radius,
    heading: 0, height: MAST_POST.height});
  rows.push(...crossingSolids(land));
  // The four marker posts at the ends of the Steps' marked way (src/world/scablands-draw.js): 2.2 m, 0.16 m across, 3.5 m either side of the
  // way's line and 88 m either side of the river's middle, where the ledges meet the plain.
  const way = stepsWayFor(riverFor(land));
  if (way) for (const across of [-1, 1]) for (const lane of [-1, 1]) rows.push({id: `the-steps-marker-${across < 0 ? 'near' : 'far'}-${lane < 0 ? 'left' : 'right'}`,
    placeId: null, kind: 'post', shape: 'ellipse', x: way.x + way.nx * across * 88 + way.tx * lane * 3.5, z: way.z + way.nz * across * 88 + way.tz * lane * 3.5,
    halfX: .1, halfZ: .1, heading: 0, height: 2.2});
  return Object.freeze(rows.map(make));
}
export const SCABLANDS_SOLIDS = scablandsSolids();

// ---- The grid --------------------------------------------------------------------------------------------------------------------------------
// Cells of 32 m by world position. A solid is listed in every cell its (turned) box touches. `near` returns the solids in the cells a segment
// touches, widened by `pad` metres on every side, each once. The list it returns is reused by the next call: read it before asking again.
const CELL = 32;
const key = (i, j) => i * 100003 + j;

export function createSolidGrid(solids, removedIds = null, cellSize = CELL) {
  const cellOf = value => Math.floor(value / cellSize);
  const cells = new Map(), stamp = new Uint32Array(solids.length);
  let query = 0;
  const found = [];
  solids.forEach((solid, index) => {
    const cos = Math.abs(Math.cos(solid.heading)), sin = Math.abs(Math.sin(solid.heading));
    const reachX = solid.halfX * cos + solid.halfZ * sin, reachZ = solid.halfX * sin + solid.halfZ * cos;
    for (let i = cellOf(solid.x - reachX); i <= cellOf(solid.x + reachX); i++) for (let j = cellOf(solid.z - reachZ); j <= cellOf(solid.z + reachZ); j++) {
      const k = key(i, j);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(index);
    }
  });
  return {
    solids,
    near(ax, az, bx, bz, pad = 6) {
      found.length = 0; query++;
      const i0 = cellOf(Math.min(ax, bx) - pad), i1 = cellOf(Math.max(ax, bx) + pad), j0 = cellOf(Math.min(az, bz) - pad), j1 = cellOf(Math.max(az, bz) + pad);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const list = cells.get(key(i, j));
        if (!list) continue;
        for (const index of list) if (stamp[index] !== query) { stamp[index] = query; if (!removedIds?.has(solids[index].id)) found.push(solids[index]); }
      }
      return found;
    },
    get cells() { return cells.size; },
  };
}
export const SOLID_GRID = createSolidGrid(SCABLANDS_SOLIDS);
export const solidsNear = (ax, az, bx, bz, pad) => SOLID_GRID.near(ax, az, bx, bz, pad);

// Solids that are only there for a while (src/world/ember-pot.js: the braziers). Each is the same record `scablandsSolids` makes.
export function brazierSolid(spot, index) {
  return make({id: `brazier-${index + 1}`, placeId: null, kind: 'prop', shape: 'ellipse', x: spot.x, z: spot.z, halfX: .65, halfZ: .65, height: 1.15});
}

// Raw solid rows for the open-land request. The job grid adds their floor and collision data.
export function siteSolidRows(id, at, stage) {
  if (!siteLookStage(id, stage)) return [];
  const local = id === 'glasshouse' ? glasshouseSolids(stage === 'burned' ? stage : 'camp')
    : id === 'radio-hill' ? radioHillSolids(stage) : id === 'bus-ring' ? busRingSolids() : [];
  return local.map(row => ({...row, x: at.x + row.x, z: at.z + row.z, placeId: id}));
}

// Tin Town and the Dead Mall as drawn, always standing, for a walker when no job has installed the town's full walking cut (story-choices
// does that, with the shifting parts). Shared across outings, like the landmarks.
let drawnTownGrid;
function drawnTownBase() {
  const rows = siteWalkData.townWalk;
  if (!rows) throw Error('Await prepareSitesWalking(flags) before starting walking in Tin Town.');
  return drawnTownGrid ??= createSolidGrid(rows.filter(([state]) => state === 'town' || state === 'mall').map(([walkState,x0,y0,z0,x1,y1,z1], i) => ({
    id: 'town-base-walk-' + i, kind: 'walk-cell', walkState, shape: 'box', heading: 0,
    x: (x0+x1)/8, z: (z0+z1)/8, y: y0/4, halfX: (x1-x0)/8, halfZ: (z1-z0)/8,
    height: (y1-y0)/4, minY: y0/4, maxY: y1/4, verticalClearance: true,
  })), null, 2);
}

// Fixed landmarks share their measured grids across walking outings.
const landmarkSkins = new Map();
function landmarkWalkingGrid(id, placeId = id, fixedY, groups = siteWalkData[id], heading = 0) {
  if (landmarkSkins.has(id)) return landmarkSkins.get(id);
  if (!groups) throw Error('Await prepareSitesWalking(flags) before starting walking at '+id+'.');
  const at = LAND.place(placeId), origin = {...at,y:fixedY ?? scablandsSurfaceHeightAt(at.x,at.z)};
  const cells = Object.entries(groups).flatMap(([owner,packed]) => placeWalkCells(packed,origin,owner,{heading}));
  const grid = createSolidGrid(cells,null,2);
  const cs = Math.abs(Math.cos(heading)), sn = Math.abs(Math.sin(heading));
  const rx = s => s.halfX*cs+s.halfZ*sn, rz = s => s.halfX*sn+s.halfZ*cs;
  const west = Math.min(...cells.map(s=>s.x-rx(s))), east = Math.max(...cells.map(s=>s.x+rx(s)));
  const north = Math.min(...cells.map(s=>s.z-rz(s))), south = Math.max(...cells.map(s=>s.z+rz(s)));
  // Sight lines can cross the whole land. Only visit the part that overlaps the landmark.
  const skin = {near(ax,az,bx,bz,pad=6) {
    const left = Math.max(west, Math.min(ax,bx)-pad), right = Math.min(east, Math.max(ax,bx)+pad);
    const front = Math.max(north, Math.min(az,bz)-pad), back = Math.min(south, Math.max(az,bz)+pad);
    return left <= right && front <= back ? grid.near(left,front,right,back,0) : [];
  }};
  landmarkSkins.set(id,skin);
  return skin;
}

// Each job owns its temporary solids and its query result. The fixed grid never changes.
export function createJobSolidGrid(baseGrid = SOLID_GRID) {
  const found = [];
  const missionWalking = new Map();
  const openSolids = new Map(), openWalking = new Map(), walkingFloors = new Map();
  const walkPoses = new Map();
  // Every story person is present until a job with a walking grid says otherwise: the game state is written out as
  // text in places (the HUD check does it), and that reads `walkPeople` in jobs that never set a walking camp.
  let sitePeople = new Map();
  let landmarkGrids, riverFloors, townBase, townGateWalk, yardGrid, shelterAt, shelterGrid, brazierSpots, brazierGrid, barricadeWalk, barricadeGrid, walkProps, townJob, townGrid, townVisible;
  const townRooms = new Set(['forge-shed', 'bess-shed', 'dry-pump', 'sumps-gate']);
  let roomShells, roomGrid, walkCamp, walkRows, visibleState, presentOnFoot = () => true;
  function walkingShelter() {
    if (!shelterGrid) {
      const packed = siteWalkData.shelter?.shelter;
      if (!packed) throw Error('Await prepareSitesWalking(flags) before starting walking at the salt lean-to.');
      shelterGrid = createSolidGrid(placeWalkCells(packed,{...shelterAt,y:scablandsSurfaceHeightAt(shelterAt.x,shelterAt.z)},'shelter'),null,2);
    }
    return shelterGrid;
  }
  function walkingBraziers() {
    if (!brazierGrid) {
      const packed = siteWalkData.braziers?.brazier;
      if (!packed) throw Error('Await prepareSitesWalking(flags) before starting walking at the braziers.');
      brazierGrid = createSolidGrid(brazierSpots.flatMap((spot,index) => placeWalkCells(packed,
        {x:spot.x,z:spot.z,y:scablandsSurfaceHeightAt(spot.x,spot.z)},'brazier-'+(index+1))),null,2);
    }
    return brazierGrid;
  }
  // Which drawing a barrier is, and where it stands. The scene hangs the first two barriers of a step on its two scrap rigs (turned a
  // half turn), draws Night 1's banks as heaps with a drum at the open side, and scales a rig to the barrier's own size.
  function barricadePlacement(barrier, burnt, {all, bridge}) {
    const width = barrier.halfWidth ?? 6, depth = barrier.halfDepth ?? .7, height = barrier.height ?? 2;
    const size = width === 6 && depth === .7 && height === 2 ? 'scrap' : width === 4 && depth === 2 && height === 1.5 ? 'scrap-low' : null;
    if (barrier.burnable === false) {
      if (!bridge || size !== 'scrap-low') return null;
      const along = (barrier.position.x - bridge.centre.x) * bridge.direction.x + (barrier.position.z - bridge.centre.z) * bridge.direction.z;
      const line = {x: bridge.centre.x + bridge.direction.x * along, z: bridge.centre.z + bridge.direction.z * along};
      const toward = (line.x - barrier.position.x) * Math.cos(barrier.heading) - (line.z - barrier.position.z) * Math.sin(barrier.heading);
      return {key: 'bank/toward-x-' + (toward < 0 ? 'minus' : 'plus'), heading: barrier.heading};
    }
    const seed = all.findIndex(row => row.id === barrier.id) + 1;
    if (!size || seed < 1 || seed > 2) return null;
    return {key: (burnt ? 'burnt' : 'standing') + '/' + size + '/' + seed, heading: barrier.heading + Math.PI};
  }
  function walkingBarricades() {
    if (!barricadeGrid) {
      const data = siteWalkData.barricades;
      if (!data) throw Error('Await prepareSitesWalking(flags) before starting walking at the barricades.');
      const {barriers, burnt, all, bridge} = barricadeWalk, cells = [];
      const add = (barrier, isBurnt, fallback) => {
        const place = barricadePlacement(barrier, isBurnt, {all, bridge});
        if (!place) { if (fallback) cells.push(fallback); return; }
        cells.push(...placeWalkCells(data[place.key],{x:barrier.position.x,z:barrier.position.z,
          y:barrier.position.y ?? scablandsSurfaceHeightAt(barrier.position.x,barrier.position.z)},barrier.id,{heading:place.heading}));
      };
      barriers.forEach((barrier, index) => add(barrier,false,grid.barricades[index]));
      for (const barrier of burnt) add(barrier,true,null);
      barricadeGrid = createSolidGrid(cells,null,2);
    }
    return barricadeGrid;
  }
  function walkingTownGate() {
    if (!townGateWalk) {
      const [door] = grid.townGate, packed = siteWalkData.night?.['town-door'];
      if (!packed) throw Error('Await prepareSitesWalking(flags) before walking through the town gate.');
      townGateWalk = placeWalkCells(packed,{x:door.x,z:door.z,y:door.y},'hot-delivery-town-door',{heading:door.heading});
    }
    return townGateWalk;
  }
  const grid = {
    people: [],
    storyPeople: [],
    townPeople: [],
    brandLamps: [],
    cars: [],
    braziers: [],
    barricades: [],
    yard: [],
    shelter: [],
    camp: [],
    townGate: [],
    town: [],
    near(ax, az, bx, bz, pad, includeCars = true, walking = false) {
      found.length = 0;
      const measured = walking && townJob;
      const drawnTown = measured || (walking && townBase);
      for (const solid of baseGrid.near(ax, az, bx, bz, pad)) {
        if (solid.kind === 'boulder' && inSiteClearing(this.siteClearings, solid.x, solid.z, solid.halfX)) continue;
        if (walking && landmarkGrids && (solid.placeId === 'ridge' && solid.id.startsWith('ridge-kit-') ||
            (solid.kind === 'girder' || solid.kind === 'post') &&
              (solid.id.startsWith('girder-bridge-') || solid.id.startsWith('the-pipe-') || solid.id.startsWith('the-steps-marker-')) ||
            solid.id === 'iron-line-radio-mast' || solid.placeId === 'boneyard' && solid.kind === 'wreck' ||
            solid.placeId === 'everburn' && (solid.id === 'everburn-well' || solid.id.startsWith('everburn-prop-')))) continue;
        if (drawnTown && (solid.placeId === 'tin-town' || solid.placeId === 'dead-mall')) continue;
        if (!roomShells?.has(solid.id)) found.push(solid);
      }
      if (walking && landmarkGrids) for (const skin of landmarkGrids) found.push(...skin.near(ax,az,bx,bz,pad));
      // A walker meets each brazier's drawn legs and bowl. Cars keep the one round post.
      if (walking && landmarkGrids && brazierSpots?.length) found.push(...walkingBraziers().near(ax,az,bx,bz,pad));
      else for (const solid of this.braziers) found.push(solid);
      // A walker meets the barricades as the scene draws them (standing or burnt, and Night 1's ash banks). Cars keep the boxes.
      if (walking && landmarkGrids && barricadeWalk) found.push(...walkingBarricades().near(ax,az,bx,bz,pad));
      else for (const solid of this.barricades) found.push(solid);
      // A walker meets the salt lean-to's drawing where the job stands it. Cars keep its four posts and the windbreak.
      if (walking && landmarkGrids && shelterAt) found.push(...walkingShelter().near(ax,az,bx,bz,pad));
      else for (const solid of this.shelter) found.push(solid);
      if (walking && walkCamp) {
        for (const solid of walkCamp.near(ax, az, bx, bz, pad))
          if (solid.walkState === 'always' || visibleState(solid.walkState)) found.push(solid);
        if (walkProps) found.push(...walkProps.near(ax, az, bx, bz, pad));
      } else for (const solid of this.camp) found.push(solid);
      if (measured) {
        for (const solid of townGrid.near(ax, az, bx, bz, pad))
          if (townVisible(solid.walkState)) found.push(solid);
      } else if (walking && townBase) found.push(...townBase.near(ax, az, bx, bz, pad));
      if (walking) for (const {grid} of openWalking.values()) found.push(...grid.near(ax,az,bx,bz,pad));
      for (const [id, grid] of openSolids) {
        if (measured && townRooms.has(id)) continue;
        if (walking && siteWalkData.openland && missionWalking.has(id)) {
          missionWalking.get(id).append(found,ax,az,bx,bz,pad,townJob,openWalking.has('ratchet'));
          continue;
        }
        for (const solid of grid.near(ax, az, bx, bz, pad))
          if (!this.replacedSiteSolids?.has(solid.id) && (!walking || !openWalking.has(id) || openWalking.get(id).keep(solid))) found.push(solid);
      }
      // A walker meets the yard's drawing. Cars keep its boxes, rings and round posts.
      if (walking && yardGrid) {
        if (this.yard.length) found.push(...yardGrid.near(ax,az,bx,bz,pad));
      } else for (const solid of this.yard) found.push(solid);
      // The gate's door leaf is a plain box in the drawing; a walker meets it cut from that box, turned as the door is.
      if (!measured || townJob.night1 || townJob.night2) {
        if (walking && landmarkGrids && this.townGate.length) found.push(...walkingTownGate());
        else for (const solid of this.townGate) found.push(solid);
      }
      // The town's things in the land (the neighbours' outposts, TOWN-OUTPOST-SCENE): many, so asked of their own grid.
      if (this.townGrid) for (const solid of this.townGrid.near(ax, az, bx, bz, pad))
        if (!walking || !this.measuredOutposts?.has(solid.id)) found.push(solid);
      for (const solid of this.people) found.push(solid);
      for (const solid of this.storyPeople) {
        if (!walking) found.push(solid);
        else if (presentOnFoot(solid.id)) found.push(walkPoses.get(solid.id)?.solid ?? solid);
      }
      if (walking) for (const home of sitePeople.values()) found.push(walkPoses.get(home.id)?.solid ?? home);
      if (walking) for (const solid of this.townPeople) found.push(walkPoses.get(solid.id)?.solid ?? solid);
      if (!measured) for (const solid of this.brandLamps) found.push(solid);
      if (includeCars) for (const solid of this.cars) found.push(solid);
      // OPEN-DOORS: use a wall from the shared solids handler when it is present.
      // These two fixed shack shells also have to work before OPEN-SITES joins.
      if (roomGrid && !measured) for (const wall of roomGrid.near(ax, az, bx, bz, pad))
        if (!found.some(solid => solid.id === wall.id)) found.push(wall);
      return found;
    },
    get walkPeople() { return [...this.storyPeople.filter(solid => presentOnFoot(solid.id)), ...this.townPeople, ...sitePeople.values()]; },
    setSitePeople(actors) {
      const next = new Map();
      for (const {id,position,radius,height} of actors) {
        const home = sitePeople.get(id);
        if (home && home.x === position.x && home.y === position.y && home.z === position.z) next.set(id,home);
        else {
          walkPoses.delete(id);
          next.set(id,make({id,kind:"person",shape:"ellipse",x:position.x,z:position.z,base:position.y,
            halfX:radius,halfZ:radius,height,verticalClearance:true}));
        }
      }
      for (const id of sitePeople.keys()) if (!next.has(id)) walkPoses.delete(id);
      sitePeople = next;
      if (next.size) this.enableWalking();
    },
    walkPose(id) { return walkPoses.get(id); },
    setWalkPose(home, position, goal, distance) {
      if (position === home) { walkPoses.delete(home.id); return; }
      const solid = {...home, ...position, minY: position.y, maxY: position.y + home.height};
      walkPoses.set(home.id, {home, solid, position, goal, distance});
    },
    inWalkingTown(point) {
      return sitePeople.size > 0 || !!openWalking.get('ratchet')?.grid.contains?.(point) ||
        !!townJob && townGrid.near(point.x, point.z, point.x, point.z, 14).length > 0;
    },
    setWalkingTown(job, measuredGrid, visible) {
      townJob = job;
      townGrid = measuredGrid;
      townVisible = visible;
      this.enableWalking();
    },
    enableWalking() {
      if (!this.walking) {
        landmarkGrids = [landmarkWalkingGrid('ridge'),landmarkWalkingGrid('everburn'),landmarkWalkingGrid('boneyard'),
          landmarkWalkingGrid('mast','iron-line',0)];
        const data = siteWalkData.crossings;
        if (!data) throw Error('Await prepareSitesWalking(flags) before starting walking at the river crossings.');
        for (const id of ['girder-bridge','the-pipe','the-steps']) {
          const deck = data['support/'+id];
          const heading = deck ? Math.atan2(deck[3]-deck[0],deck[5]-deck[2]) : 0;
          landmarkGrids.push(landmarkWalkingGrid(id,id,0,{[id]:data[id]},heading));
        }
        riverFloors = riverWalkFloors(data);
        yardGrid = landmarkWalkingGrid('yard','yard',0);
        townBase = drawnTownBase();
      }
      this.walking ??= {crossingGroundAt:riverFloors.groundAt, personPosition: id => walkPoses.get(id)?.position ?? sitePeople.get(id), floorAt(x,z,y) {
        let top = riverFloors.floorAt(x,z,y);
        for (const grid of walkingFloors.values()) {
          const floor = grid.floorAt(x,z,y);
          if (floor != null) top = Math.max(top ?? -Infinity,floor);
        }
        return top;
      }, near: (ax, az, bx, bz, pad) => this.near(ax, az, bx, bz, pad, true, true)};
      this.movers.walking ??= {crossingGroundAt:riverFloors.groundAt, near: (ax, az, bx, bz, pad) => this.near(ax, az, bx, bz, pad, false, true)};
    },
    setWalkingProps(grid) { walkProps = grid; },
    setWalkingCamp(rows, isVisible, isPersonPresent = () => true, prefix = 'night-1-walk-') {
      visibleState = isVisible;
      presentOnFoot = isPersonPresent;
      if (rows === walkRows) return;
      walkRows = rows;
      walkCamp = createSolidGrid(rows.map(([walkState, z, y, west, east, south = z + 1, top = y + 1], index) => ({
        id: prefix + index, kind: 'walk-cell', shape: 'box', heading: 0, walkState,
        x: (west + east) / 8, z: (z + south) / 8, halfX: (east - west) / 8, halfZ: (south - z) / 8,
        y: y / 4, height: (top - y) / 4, minY: y / 4, maxY: top / 4, verticalClearance: true,
      })), null, 2);
      this.enableWalking();
    },
    setOpenWalking(id, grid, keep = () => false) {
      if (grid?.floorAt) walkingFloors.set(id,grid);
      else walkingFloors.delete(id);
      if (grid) { openWalking.set(id,{grid,keep}); this.enableWalking(); }
      else openWalking.delete(id);
    },
    setOpenSolids(id, solids, course, readHaulerPose) {
      const walker = openLandWalking(id,solids,course,createSolidGrid,readHaulerPose);
      if (walker) missionWalking.set(id,walker);
      else missionWalking.delete(id);
      if (solids.length) openSolids.set(id, createSolidGrid(solids.map(solid => make(solid))));
      else openSolids.delete(id);
    },
    openBuildingShells(rows, walls) {
      roomShells = new Set(rows.map(row => row.shell));
      roomGrid = createSolidGrid(walls.map(make));
    },
    setPeople(people) {
      this.people = people.map(({id, position, floorHeight}) => make({id, kind:'person', shape:'ellipse',
        x:position.x, z:position.z, halfX:.45, halfZ:.45, height:1.8,
        base:floorHeight, verticalClearance:Number.isFinite(floorHeight)}));
    },
    setStoryPeople(people) {
      const previous = this.storyPeople;
      this.storyPeople = people.map(({id, position, height, radius}) => make({
        id, kind:'person', shape:'ellipse', x:position.x, z:position.z, base:position.y,
        halfX:radius, halfZ:radius, height, verticalClearance:true,
      }));
      for (const home of previous) {
        const pose = walkPoses.get(home.id);
        if (!pose) continue;
        const replacement = this.storyPeople.find(solid => solid.id === home.id);
        if (replacement && replacement.x === home.x && replacement.y === home.y && replacement.z === home.z)
          this.setWalkPose(replacement, pose.position, pose.goal === home ? replacement : pose.goal, pose.distance);
        else walkPoses.delete(home.id);
      }
    },
    // scablands-folk.py: seven roots at (index - 3) * 1.65 m.
    // The town is place 0 (no turn), and the folk kit is its second asset,
    // drawn 18 m east of its centre. Cars read these original poses;
    // a Night 1 walker reads the same bodies with any active yield pose.
    setTownPeople(enabled, auntieVisible = true, keepFrom = 0) {
      const town = LAND.at('tin-town');
      const people = enabled ? Array.from({length: 7}, (_, i) => make({
        id: 'tin-town-folk-' + i, kind: 'person', shape: 'ellipse',
        x: town.x + 18 + (i - 3) * 1.65, z: town.z,
        base: scablandsSurfaceHeightAt(town.x, town.z),
        halfX: .5, halfZ: .5, height: 2.2, verticalClearance: true,
      })).filter((_, i) => i >= keepFrom && (i !== 0 || auntieVisible)) : [];
      for (const home of this.townPeople) {
        const pose = walkPoses.get(home.id), replacement = people.find(solid => solid.id === home.id);
        if (pose && replacement)
          this.setWalkPose(replacement, pose.position, pose.goal === home ? replacement : pose.goal, pose.distance);
        else if (pose) walkPoses.delete(home.id);
      }
      this.townPeople = people;
    },
    setBrandLamps(places) {
      this.brandLamps = places.map(({id, position}) => make({id: `town-lamp-${id}`,
        kind:'prop', shape:'ellipse', x:position.x, z:position.z, base:position.y,
        halfX:BRAND_RULE.postRadius, halfZ:BRAND_RULE.postRadius,
        height:BRAND_RULE.postHeight + BRAND_RULE.lanternHeight / 2}));
    },
    // Every job actor with a body (src/world/jobs/job-bodies.js): `bodies` is [{actor, body}]; a box centred `centreZ` metres along the actor's heading.
    setCars(bodies) {
      this.cars = bodies.map(({actor, body}) => {
        const heading = actor.heading ?? 0, centre = body.centreZ ?? 0;
        return {...make({id:`job-car-${actor.id}`, kind:'vehicle',
          x:actor.position.x + Math.sin(heading) * centre, z:actor.position.z + Math.cos(heading) * centre, base:actor.position.y,
          halfX:body.halfX, halfZ:body.halfZ, heading, height:body.height, verticalClearance:true}), jobActor:actor, ...(body.machine ? {machine:true} : {})};
      });
    },
    setShelter(point) {
      shelterAt = point; shelterGrid = null;
      const {shelterHalfX:x, shelterHalfZ:z, shelterPostWidth:width, shelterHeight:height} = SALT_RIDERS;
      this.shelter = [-x, x].flatMap(dx => [-z, z].map(dz => make({id:`salt-post-${dx}-${dz}`, kind:'post',
        x:point.x + dx, z:point.z + dz, halfX:width / 2, halfZ:width / 2, height})));
      this.shelter.push(make({id:'salt-windbreak', kind:'wall', x:point.x, z:point.z - z - .15,
        halfX:x - .3, halfZ:.25, height:1.26}));
    },
    setYard(solids) { this.yard = solids.map(solid => make(solid)); },
    // A town drive's own solids (src/town/town-world.js gives them in its layout). Each row is {id, kind, shape, x, z, halfX, halfZ,
    // heading, height, base}; `base` is the ground it stands on.
    setTown(solids, measuredOutposts = null) { this.measuredOutposts = measuredOutposts; this.town = solids.map(solid => make(solid)); this.townGrid = this.town.length ? createSolidGrid(this.town) : null; },
    // STORY-NIGHT-2-FLOW: the Walkers' camp at the Wash (its lean-tos, carts and lit fires) stops a car. Walkers use the drawing's outlines.
    setCamp(solids) { this.camp = solids.map(solid => make(solid)); },
    setTownGate(gate, progress = 0) {
      const pose = gate && tinTownDoorPose(gate, progress);
      townGateWalk = null;
      this.townGate = gate ? [make({id:'hot-delivery-town-door', kind:'wall', x:pose.x, z:pose.z,
        heading:pose.heading, base:scablandsSurfaceHeightAt(gate.x, gate.z),
        halfX:gate.opening / 2, halfZ:.25, height:3})] : [];
    },
    setBraziers(spots) { brazierSpots = spots; brazierGrid = null; this.braziers = spots.map(brazierSolid); },
    // `all` is the step's whole list in its own order (a drawing is picked by its place in it), `burnt` the barriers lying burnt, and
    // `bridge` {centre, direction} the deck Night 1's banks stand on.
    setBarricades(barriers, {all = barriers, burnt = [], bridge = null} = {}) {
      barricadeWalk = barriers.length || burnt.length ? {barriers, burnt, all, bridge} : null; barricadeGrid = null;
      this.barricades = barriers.map(({id, position, heading, halfWidth = 6, halfDepth = .7, height = 2}) => make({id, kind:'barricade',
        x:position.x, z:position.z, base:position.y, halfX:halfWidth, halfZ:halfDepth, heading, height, verticalClearance:true}));
    },
  };
  // Job movers must not collide with their own car. Player sweeps read the full list.
  grid.movers = {near:(ax, az, bx, bz, pad) => grid.near(ax, az, bx, bz, pad, false)};
  return grid;
}

// Resolve an overlap against the whole walking grid. Leaving the nearest face
// of one cell can land inside its neighbour. Try the faces in order of total
// distance from the start. Null means clear; undefined means enclosed. Local
// recovery never crosses a different wall to reach an otherwise empty endpoint.
const LOCAL_ESCAPE_METRES = 8;
const LOCAL_ESCAPE_CANDIDATES = 1024;
export function nearestFreeWalkPoint(grid, start, radius, moverId, maxCandidates = LOCAL_ESCAPE_CANDIDATES, approach) {
  const body = {halfWidth: radius, halfLength: radius, height: 2};
  function overlap(point) {
    for (const solid of grid.near(point.x, point.z, point.x, point.z, radius)) {
      if (moverId && solid.id === moverId) continue;
      body.height = solid.kind === 'walk-cell' ? 2 : solid.verticalClearance ? 2.5 : 1.7;
      const hit = sweepObstacle(point, point, solid, 0, body);
      if (hit?.inside) return hit;
    }
    return null;
  }
  const first = overlap(start);
  if (!first) return null;
  const queue = [], seen = new Set(), clearance = .00001;
  const initial = new Set();
  for (const solid of grid.near(start.x,start.z,start.x,start.z,radius)) {
    if (moverId && solid.id === moverId) continue;
    body.height = solid.kind === 'walk-cell' ? 2 : solid.verticalClearance ? 2.5 : 1.7;
    if (sweepObstacle(start,start,solid,0,body)?.inside) initial.add(solid.id);
  }
  function canExit(to) {
    for (const solid of grid.near(start.x,start.z,to.x,to.z,radius)) {
      if (moverId && solid.id === moverId) continue;
      body.height = solid.kind === 'walk-cell' ? 2 : solid.verticalClearance ? 2.5 : 1.7;
      const hit = sweepObstacle(start,to,solid,0,body);
      if (!hit) continue;
      if (!initial.has(solid.id)) return false;
      // When just a shoulder overlaps a thin wall, keep the centre on its
      // original side. Only an actual centre inside material may leave either face.
      if ((to.x-start.x)*hit.nx+(to.z-start.z)*hit.nz < -1e-8 &&
          !sweepObstacle(start,start,solid,0,{halfWidth:0,halfLength:0,height:body.height})?.inside) return false;
    }
    return true;
  }
  function add(x, z) {
    const key = Math.round(x * 1e6) + ',' + Math.round(z * 1e6);
    if (seen.has(key) || Math.hypot(x-start.x,z-start.z)>LOCAL_ESCAPE_METRES) return;
    seen.add(key);
    queue.push({x, y: start.y, z, distance: Math.hypot(x - start.x, z - start.z)});
  }
  function exits(point, hit) {
    const solid = hit.obstacle;
    if (solid.shape === 'ellipse') {
      add(point.x + hit.nx * (hit.penetration + clearance), point.z + hit.nz * (hit.penetration + clearance));
      // A neighbour may block the radial way out.
    }
    const c = Math.cos(solid.heading), s = Math.sin(solid.heading);
    const dx = point.x - solid.x, dz = point.z - solid.z;
    const u = dx * c - dz * s, v = dx * s + dz * c;
    const pad = (solid.shape === 'ellipse' ? 1 : Math.abs(c) + Math.abs(s)) * radius + clearance;
    for (const side of [-1, 1]) {
      const across = side * (solid.halfX + pad) - u;
      const along = side * (solid.halfZ + pad) - v;
      add(point.x + c * across, point.z - s * across);
      add(point.x + s * along, point.z + c * along);
    }
  }
  exits(start, first);
  let nearest;
  const limit = Math.min(maxCandidates, LOCAL_ESCAPE_CANDIDATES);
  for (let attempts = 0; queue.length && attempts < limit; attempts++) {
    queue.sort((a, b) => b.distance - a.distance);
    const point = queue.pop();
    // A closing sheet prefers the clear side from which the fighter walked
    // in, within one body width of the shortest escape.
    if (nearest && point.distance > nearest.distance + 2*radius) return nearest;
    const hit = overlap(point);
    if (!hit) {
      if (canExit(point)) {
        if (!approach || (point.x-start.x)*approach.dx+(point.z-start.z)*approach.dz < -1e-7) return point;
        nearest ??= point;
      }
    } else exits(point, hit);
  }
  return nearest;
}

// ---- A round thing against the solids ----------------------------------------------------------------------------------------------------------
// Moves a point out of every solid it overlaps by a circle of `radius`, along the nearest face, as a raider on foot or a truck steps. Returns
// {x, z, hit} (the solid it was last pushed from, or null). Cheap: it asks the grid once.
export function pushOutOfSolids(x, z, radius = .4, grid = SOLID_GRID, actorHeight, moverId) {
  let hit = null;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const solid of grid.near(x, z, x, z, radius + 2)) {
      if (moverId && solid.id === moverId) continue;
      // A mover on a deck passes over what stands under it (the bridge's piers), and a mover down in the bed passes under the deck's trusses and pipeline.
      if (solid.verticalClearance) {
        const ground = Number.isFinite(actorHeight) ? actorHeight : scablandsSurfaceHeightAt(x, z);
        if (ground > solid.maxY - .01 || ground + 2.5 < solid.minY) continue;
      }
      const cos = Math.cos(solid.heading), sin = Math.sin(solid.heading), dx = x - solid.x, dz = z - solid.z;
      const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      let nx, nz, depth;
      if (solid.shape === 'ellipse') {
        const rx = solid.halfX + radius, rz = solid.halfZ + radius, r = Math.hypot(lx / rx, lz / rz);
        if (r >= 1) continue;
        // Out along the line from the middle: close enough for a round post.
        const length = Math.hypot(lx, lz) || 1; nx = lx / length; nz = lz / length; depth = (1 - r) * Math.min(rx, rz);
      } else {
        const ox = solid.halfX + radius - Math.abs(lx), oz = solid.halfZ + radius - Math.abs(lz);
        if (ox <= 0 || oz <= 0) continue;
        if (ox < oz) { nx = Math.sign(lx) || 1; nz = 0; depth = ox; } else { nx = 0; nz = Math.sign(lz) || 1; depth = oz; }
      }
      // Back to the world: the solid's x axis is (cos h, -sin h) and its z axis (sin h, cos h).
      x += (nx * cos + nz * sin) * depth; z += (-nx * sin + nz * cos) * depth;
      hit = solid; moved = true;
    }
    if (!moved) break;
  }
  return {x, z, hit};
}
