import {canUseFrom} from '../jobs/steps/reach.js';
import {KEPT_BUILDINGS} from './wall-town-kept-rule.js';
import {buggyLineRoof, CHAIN_STEPS, DUNK_LAMP, WALL_TOWN as T, WALL_TOWN_ROOMS, WALL_TOWN_SOLID_BUILDINGS, WALL_TOWN_SPOTS} from './content/wall-town.js';
import {PEN_WIRE_TOP, RATS_NEST_LAYOUT, ratsNestGround} from './looks/rats-nest-look.js';
import {buildingWalls, roomAt} from './building-rule.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
const rect = (id, x, z, halfX, halfZ, y, more = {}) => ({id, x, z, halfX, halfZ, y, ...more});
const contains = (row, x, z, pad = 0) => Math.abs(x - row.x) <= row.halfX + pad && Math.abs(z - row.z) <= row.halfZ + pad;
const lerp = (a, b, t) => a + (b - a) * t;

export function wallTownSupportHeight(plate,z) {
  return plate.ridge === undefined ? plate.y :
    lerp(plate.ridge,plate.y,Math.min(1,Math.abs(z-plate.z)/plate.halfZ));
}

export const wallTownEnabled = flags => flags?.enabled('under-the-wall') === true && flags?.enabled('home-ground') === true;

// An outing owns one instance; it is never put in a player record. Heights are
// absolute, so the level quarry floor is not bent to follow the old rolling land.
export function createWallTown(origin, naturalAt) {
  const natural = (x, z) => naturalAt(origin.x + x, origin.z + z);
  const oldFloor = (x, z) => natural(x, z) - ratsNestGround(x, z);
  const floor = natural(0, 0) - T.depth;
  const rooms = WALL_TOWN_ROOMS.map(row => ({...row, id: 'ratchet/' + row.id, origin,
    floor: row.existingGround ? oldFloor(...row.at) : floor + (row.rise ?? 0)}));
  const buildings = [...rooms, ...WALL_TOWN_SOLID_BUILDINGS.map(row => ({...row, id: 'ratchet/' + row.id, origin, floor}))];
  const byId = id => buildings.find(row => row.id === 'ratchet/' + id);
  const world = p => ({x: origin.x + p.x, z: origin.z + p.z, ...(Number.isFinite(p.y) ? {y: p.y} : {})});
  const platforms = [], ramps = [], climbs = [], ways = [], pipes = [], keptFrames = [];
  const addRamp = (id, from, to, width, kind = 'ramp') => {
    const row = {id, from: world(from), to: world(to), width, kind}; ramps.push(row); return row;
  };
  const addClimb = (id, from, to, kind = 'ladder') => climbs.push({id, from: world(from), to: world(to), kind});
  const addPlate = (id, x, z, halfX, halfZ, y, more) => platforms.push(rect(id, origin.x + x, origin.z + z, halfX, halfZ, y, more));
  const solid = (id, x, z, halfX, halfZ, base, height, kind = 'wall') => ({id: 'ratchet/' + id,
    ...world({x, z}), halfX, halfZ, base, height: height - .025, kind, shape: 'box', heading: 0, verticalClearance: true, exactCarCorners: true});
  const solids = [];

  for (const row of buildings) {
    const [x, z] = row.at, [w, d, h] = row.size;
    if (row.existing) {
      const y = oldFloor(x, z) + h;
      addPlate(row.id + '/roof', x, z, w / 2, d / 2, y, {roof: true});
      addClimb(row.id + '/ladder', {x: x - w / 2 - 2, z, y: oldFloor(x - w / 2 - 2, z)},
        {x: x - w / 2 + 1.4, z, y});
      continue;
    }
    if (row.room) solids.push(...buildingWalls(row));
    else solids.push(solid(row.id.slice(8), x, z, w / 2, d / 2, row.floor, h, 'building'));
    // Roof hatches are holes in both the roof mesh and the support plate.
    const holes = (KEPT_BUILDINGS.includes(row.id.slice(8)) ? [] : row.ways)?.filter(way => way.side === 'roof').map(way => rect(way.id,
      origin.x + x + way.x, origin.z + z + way.z, way.width / 2, way.depth / 2, row.floor + h)) ?? [];
    if (row.id === 'ratchet/buggy-line') {
      const {west,east,halfZ,eave,ridge} = buggyLineRoof(row);
      addPlate(row.id+'/roof',(west+east)/2,z,(east-west)/2,halfZ,eave,{roof:true,ridge});
    } else addPlate(row.id + '/roof', x, z, w / 2, d / 2, row.floor + h, {holes, roof: true});
    if (row.room) addPlate(row.id + '/floor', x, z, w / 2, d / 2, row.floor);
    // The ordinary F ladder reaches each closed roof without blocking the
    // neighbouring home's alley with a long ramp.
    if (!row.room) addClimb(row.id + '/ladder', {x, z: z + d / 2 + 1.4, y: floor},
      {x, z: z + d / 2 - 1.4, y: floor + h});
    if (row.id === 'ratchet/magpie-shed' || row.id === 'ratchet/house-of-doors') {
      // Magpie's sleeping post and the Whistler both have a roof appointment.
      addClimb(row.id + '/roof-ladder', {x: x + w / 2 + 1.6, z, y: row.floor},
        {x: x + w / 2 - 1.6, z, y: row.floor + h});
    }
    for (const way of row.ways ?? []) {
      const id = row.id + '/' + way.id;
      if (way.side === 'roof') {
        const p = {x: x + way.x, z: z + way.z, y: row.floor + h};
        // The descent lands one metre inside the room, clear of the hatch rim.
        addClimb(id + '/inside', {...p, y: row.floor}, {...p, x: p.x + 1.85}, 'hatch');
        const side = {x: x + w / 2 + 1.4, z, y: floor};
        addClimb(id + '/outside', side, {x: x + w / 2 - 1.4, z, y: row.floor + h});
        ways.push({id, building: row.id, kind: way.kind, side: way.side, at: world(p),
          outside: world(side), inside: world({...p, y: row.floor}), climb: id + '/inside'});
        continue;
      }
      if (way.side === 'cellar') {
        const p = {x: x + way.x, z: z + way.z, y: floor};
        const down = {...p, y: floor - 3};
        const lip = {...p, x: p.x + 1.8};
        addClimb(id, lip, down, 'hatch');
        addPlate(id + '/lip', lip.x, lip.z, .65, 1, floor);
        addPlate(id + '/landing', p.x, p.z, 2, 2, floor - 3);
        addPlate(row.id + '/cellar', x, z, w / 2, d / 2, floor - 3);
        addPlate(id + '/passage', p.x, z + d / 2 + 2, 2, 4, floor - 3);
        ways.push({id, building: row.id, kind: 'hatch', side: 'cellar', at: world(p), outside: world(lip),
          inside: world({...down, z: z + d / 2 - 2}), climb: id});
        continue;
      }
      const across = way.side === 'west' || way.side === 'east';
      const sign = way.side === 'west' || way.side === 'north' ? -1 : 1;
      const px = x + (across ? sign * w / 2 : way.offset), pz = z + (across ? way.offset : sign * d / 2);
      const normal = {x: across ? sign : 0, z: across ? 0 : sign};
      const p = {x: px, z: pz, y: row.floor + way.bottom};
      const exterior = {x: px + normal.x * 3, z: pz + normal.z * 3, y: row.floor};
      const insideDistance = row.id === 'ratchet/chain-hut' && way.id === 'door' ? 1.2 :
        row.id === 'ratchet/flat-tyre' && way.id === 'yard-door' ? 1.8 : 3;
      const interior = {x: px - normal.x * insideDistance, z: pz - normal.z * insideDistance, y: row.floor};
      if (row.id === 'ratchet/flat-tyre' && way.id === 'loft-window') {
        exterior.y = interior.y = row.floor + row.loft;
        addPlate(id + '/balcony', px - 4, pz - 2, 7, 2, exterior.y);
      } else if (row.rise) exterior.y = row.floor;
      if (row.existingGround) {
        addPlate(id + '/apron', px + normal.x * 1.5, pz + normal.z * 1.5,
          across ? 1.5 : way.width / 2, across ? way.width / 2 : 1.5, row.floor);
        if (row.id === 'ratchet/chain-hut' && way.id === 'door') {
          addRamp(id + '/approach', {x: -28.5, z: 23, y: oldFloor(-28.5, 23)}, {x: -28.5, z: 32, y: row.floor}, way.width);
          addPlate(id + '/porch', -29.25, 34, 2.25, 2, row.floor);
          // RATCHET-WALKS-LEFT: both ramps above start on the north bank, which nobody reaches from inside the gate. Steps
          // cut into the gate yard's south bank climb from the yard floor to the porch's east edge (CHAIN_STEPS).
          const [foot, head] = CHAIN_STEPS;
          addRamp(id + '/steps', {x: foot[0], z: foot[1], y: oldFloor(...foot)}, {x: head[0], z: head[1], y: row.floor},
            way.width, 'steps');
        } else {
          const foot = {x: px + normal.x * 18, z: pz + normal.z * 18};
          addRamp(id + '/approach', {...foot, y: oldFloor(foot.x, foot.z)}, exterior, way.width);
        }
      }
      if (way.bottom && way.id !== 'loft-window') {
        addRamp(id + '/outside-sill', exterior, {...p, x: px + normal.x * .65, z: pz + normal.z * .65}, way.width);
        addRamp(id + '/inside-sill', interior, {...p, x: px - normal.x * .65, z: pz - normal.z * .65}, way.width);
        addPlate(id + '/sill', px, pz, across ? .65 : way.width / 2, across ? way.width / 2 : .65, p.y);
      }
      if (KEPT_BUILDINGS.includes(row.id.slice(8))) keptFrames.push(solid(row.id.slice(8) + '/' + way.id, px, pz,
        across ? .14 : way.width / 2, across ? way.width / 2 : .14, row.floor + way.bottom, way.top - way.bottom));
      ways.push({id, building: row.id, kind: way.kind ?? 'door', side: way.side, at: world(p),
        outside: world(exterior), inside: world(interior), width: way.width, normal});
    }
    if (row.loft) {
      addPlate(row.id + '/loft', x, z, w / 2, d / 2, floor + row.loft);
      addClimb(row.id + '/loft-ladder', {x: x - 5, z: z + 4, y: floor}, {x: x - 5, z: z + 4, y: floor + row.loft});
    }
  }

  // A bridge above the pen's descending drain leaves the back door's walk whole.
  addRamp('back-door', {x: 14, z: -16, y: oldFloor(14, -16)}, {x: 30, z: -16, y: floor}, 4);
  const ledge = T.ledge;
  addPlate('ledge', ledge.x, ledge.z, ledge.halfX, ledge.halfZ, floor + ledge.rise);
  // Recess at the stair head: the foot capsule reaches the shelf before touching
  // its vertical face. The walking plate above the recess is continuous.
  solids.push(solid('ledge-rock-west', 113.5, 71, 1.5, 7, floor, 8, 'rock'),
    solid('ledge-rock-east', 142.5, 71, 21.5, 7, floor, 8, 'rock'),
    solid('ledge-rock-stair', 118, 72.5, 3, 5.5, floor, 8, 'rock'));
  addRamp('ledge-stair-low', {x: 98, z: 48, y: floor}, {x: 98, z: 56.5, y: floor + 3.6}, 3, 'steps');
  addRamp('ledge-stair-high', {x: 99.5, z: 58, y: floor + 3.6}, {x: 118, z: 64, y: floor + 8}, 3, 'steps');
  addPlate('stair-turn', 98, 58, 1.5, 1.5, floor + 3.6);
  addPlate('house-porch', 138, 64, 11, 2, floor + 8);
  addPlate('stair-foot', 98, 48, 2, 2, floor);
  addPlate('stair-head', 118, 64, 2, 2, floor + 8);
  addClimb('bar-ledge-rope', {x: 150, z: -27, y: floor + 4}, {x: 118, z: 65, y: floor + 8}, 'rope');

  // The children's road is broad enough for the foot capsule. Each span joins
  // a real roof; the north/south spine crosses the otherwise separate Rows.
  const homes = buildings.filter(row => row.home);
  for (const row of homes) {
    const [x, z] = row.at;
    const roadZ = row.id === 'ratchet/nan-bus' ? z - 4.5 : z;
    if (roadZ !== z) addPlate(row.id + '/roof-link', x, (z + roadZ) / 2, .85, Math.abs(roadZ - z) / 2, floor + 3.6);
    addPlate(row.id + '/plank', (x + 97) / 2, roadZ, Math.abs(97 - x) / 2, .85, floor + 3.6);
  }
  addPlate('rows-spine', 97, -46.5, .85, 18.5, floor + 3.6);
  addRamp('loft-road', {x: 97, z: -28, y: floor + 3.6}, {x: 160, z: -28, y: floor + 4}, 1.7, 'plank');
  addClimb('children-ladder', {x: 59, z: -35, y: floor}, {x: 59, z: -39, y: floor + 3.6});
  addPlate('den-porch', 59, -36, 2, 2, floor + 3.6);

  // Four 1.8 m bores, with open approaches rather than teleports. Their crown is
  // 1.2 m below the town floor. The old Nest drain is installed separately.
  const drainFloor = floor - 4;
  const pipe = (id, from, to, approach = [0, 0]) => pipes.push({id: 'ratchet/' + id, inner: .9, floor: drainFloor, surfaceApproach: true,
    from: world({x: from[0], z: from[1]}), to: world({x: to[0], z: to[1]}), approach});
  pipe('pen-drain', [10, -8], [36, -8]);
  pipe('pen-approach', [10, -8], [10, -7.5], [8, 0]);
  pipe('south-drain', [36, -8], [36, 88], [0, 24]);
  pipe('stores-drain', [36, 28], [48, 28], [0, 12]);
  const cellar = byId('flat-tyre'), [barX, barZ] = cellar.at;
  pipes.push({id: 'ratchet/cellar-mouth', visualOnly: true, start: world({x: barX + 6, z: barZ + 13, y: floor - 3}),
    end: world({x: barX + 6, z: barZ + 13, y: floor + .5}), inner: 1.1});
  solids.push(solid('cellar-west', barX - 8, barZ, .08, 9, floor - 3, 3),
    solid('cellar-east', barX + 8, barZ, .08, 9, floor - 3, 3),
    solid('cellar-north', barX, barZ - 9, 8, .08, floor - 3, 3),
    solid('cellar-south', barX - 2, barZ + 9, 6, .08, floor - 3, 3),
    solid('cellar-passage-west', barX + 4, barZ + 12, .08, 3, floor - 3, 3),
    solid('cellar-passage-east', barX + 8, barZ + 12, .08, 3, floor - 3, 3),
    solid('cellar-passage-end', barX + 6, barZ + 15, 2, .08, floor - 3, 3));

  // The Stores have one 6 m gate. No invisible admission rule is attached.
  const s = T.stores;
  solids.push(solid('stores-west', s.west, (s.north + s.south) / 2, .12, (s.south - s.north) / 2, floor, 3),
    solid('stores-east', s.east, (s.north + s.south) / 2, .12, (s.south - s.north) / 2, floor, 3),
    solid('stores-south', (s.west + s.east) / 2, s.south, (s.east - s.west) / 2, .12, floor, 3));
  for (const [a, b] of [[s.west, s.gate - s.width / 2], [s.gate + s.width / 2, s.east]])
    solids.push(solid('stores-north-' + a, (a + b) / 2, s.north, (b - a) / 2, .12, floor, 3));
  // Dunk's lamp on its crate on its stand, as a car meets it (RATCHET-WALKS-OUTLINES). People meet the drawn stand,
  // crate and cage in the walking outlines.
  solids.push(solid('dunk-lamp', DUNK_LAMP.x, DUNK_LAMP.z, DUNK_LAMP.half, DUNK_LAMP.half, floor, DUNK_LAMP.height, 'post'));
  for (let z = -76; z <= 76; z += 4.5) for (let layer = 0; layer < 4; layer++)
    solids.push(solid('east-wreck-' + z + '-' + layer, 179, z, 1.1, 2.2, natural(179, z) + layer * 1.3, 1.3, 'wreck'));

  // Height query for a ramp, including its end landings. The endpoints, mesh and
  // collision support share the same slope, below the fighter's 40 degree limit.
  function rampAt(row, x, z) {
    const dx = row.to.x - row.from.x, dz = row.to.z - row.from.z, length = Math.hypot(dx, dz);
    const t = ((x - row.from.x) * dx + (z - row.from.z) * dz) / (length * length);
    const across = Math.abs((x - row.from.x) * dz - (z - row.from.z) * dx) / length;
    return t >= -1e-9 && t <= 1 + 1e-9 && across <= row.width / 2 ? lerp(row.from.y, row.to.y, clamp(t)) : null;
  }

  function depthAt(x, z) {
    const edge = Math.min(x - T.west, T.east - x, z - T.north, T.south - z);
    let depth = 0;
    // The west cutting, ramp and hollow keep their original authored shape.
    // The new shoulders are north and south of that protected rectangle.
    const join = Math.max(smooth((x - 25) / 5), smooth((Math.abs(z) - 48) / 8));
    if (edge > 0) depth = Math.max(0, natural(x, z) - floor) * smooth(edge / (x > 168 ? 10 : 5)) * join;
    // The back wall gains a doorway, not a displaced yard.
    if (x >= 14 && x <= 32 && Math.abs(z + 16) <= 3) {
      const y = lerp(oldFloor(14, -16), floor, clamp((x - 14) / 16));
      depth = Math.max(depth, (natural(x, z) - y) * smooth(3 - Math.abs(z + 16)));
    }
    // A one-person apron behind the existing shack, where its loose board opens.
    const shack = byId('sump-shack');
    if (x > -20 && x < -14 && Math.abs(z + 6) < 2)
      depth = Math.max(depth, (natural(x, z) - shack.floor) * smooth(2 - Math.abs(z + 6)) * smooth((x + 20) / 2));
    for (const row of rooms.filter(row => row.existingGround)) {
      if (Math.abs(x - row.at[0]) <= row.size[0] / 2 + .5 && Math.abs(z - row.at[1]) <= row.size[1] / 2 + .5)
        depth = Math.max(depth, natural(x, z) - row.floor);
    }
    for (const way of ways.filter(way => byId(way.building.slice(8))?.existingGround && way.normal)) {
      const a = way.at, b = way.outside;
      if (Math.abs(x + origin.x - (a.x + b.x) / 2) < Math.abs(a.x - b.x) / 2 + way.width / 2 &&
          Math.abs(z + origin.z - (a.z + b.z) / 2) < Math.abs(a.z - b.z) / 2 + way.width / 2)
        depth = Math.max(depth, natural(x, z) - b.y);
    }
    for (const ramp of ramps) {
      const y = rampAt(ramp, origin.x + x, origin.z + z);
      if (y !== null) depth = Math.max(depth, natural(x, z) - y);
    }
    for (const row of pipes) {
      if (row.visualOnly) continue;
      const ax = row.from.x - origin.x, az = row.from.z - origin.z;
      const dx = row.to.x - row.from.x, dz = row.to.z - row.from.z, length = Math.hypot(dx, dz);
      const along = ((x - ax) * dx + (z - az) * dz) / length;
      const across = Math.abs((x - ax) * dz - (z - az) * dx) / length;
      const t = along <= 0 && row.approach[0] ? 1 + along / row.approach[0]
        : along >= length && row.approach[1] ? 1 - (along - length) / row.approach[1] : -1;
      if (t >= 0 && t <= 1 && across < 2.5) {
        const surface = natural(x, z) - Math.max(depth, ratsNestGround(x, z));
        const y = lerp(surface, drainFloor, smooth(t) * smooth(2.5 - across));
        depth = Math.max(depth, natural(x, z) - y);
      }
    }
    return Math.max(0, depth);
  }

  const spots = Object.fromEntries(Object.entries(WALL_TOWN_SPOTS).map(([id, p]) => [id, {...world(p), y: floor}]));
  spots['guard-gate'].y = oldFloor(-39, 29);
  spots['guard-back-door'].y = lerp(oldFloor(14, -16), floor, 12 / 16);
  const floorAt = (x, z, feet, surface) => {
    const levels = [];
    for (const row of platforms) if (contains(row, x, z) && !row.holes?.some(hole => contains(hole, x, z))) levels.push(wallTownSupportHeight(row,z));
    const slopes = ramps.map(row => rampAt(row, x, z)).filter(y => y !== null && (!Number.isFinite(feet) || y <= feet + .6));
    // The cellar is excavated beneath the room; the top floor remains intact.
    const cx = origin.x + cellar.at[0], cz = origin.z + cellar.at[1];
    const inCellar = Math.abs(x - cx) < 8 && Math.abs(z - cz) < 9 || Math.abs(x - cx - 6) < 2 && z >= cz + 7 && z <= cz + 15;
    if (inCellar && Number.isFinite(feet) && feet < floor - .6) return floor - 3;
    if (slopes.length) return slopes.sort((a, b) => Math.abs(a - feet) - Math.abs(b - feet))[0];
    // The authored support owns its footprint where an apron crosses the old hillside.
    return levels.filter(y => !Number.isFinite(feet) || y <= feet + .6).sort((a, b) => b - a)[0] ?? surface;
  };
  const interiorAt = (x, z, feet) => {
    const [cx, cz] = cellar.at;
    if (feet < floor - .6 && feet >= floor - 3.6 &&
        (Math.abs(x - origin.x - cx) < 8 && Math.abs(z - origin.z - cz) < 9 ||
         Math.abs(x - origin.x - cx - 6) < 2 && z >= origin.z + cz + 7 && z <= origin.z + cz + 15))
      return {floor: floor - 3, ceiling: floor - .15};
    return null;
  };
  return {origin, floor, rooms, buildings, solids, platforms, ramps, climbs, ways, pipes, keptFrames, spots, depthAt, floorAt, interiorAt, rampAt,
    roomAt: point => roomAt(point, rooms),
    clearing: {x: origin.x + 60, z: origin.z, radius: 165},
    replacedSolids: new Set(['rats-nest-sump-shack']),
    // Under the wall the pen's stakes and barbed wire stand within its wrecks and tyre plugs, 3.13 m above the ground at
    // the most: those solids reach that high, so a car in the air meets the wire too (RATCHET-WALKS-OUTLINES).
    nestSolids: RATS_NEST_LAYOUT.solids.filter(row => row.id !== 'rats-nest-sump-shack').map(row => ({...row,
      ...world(row), base: oldFloor(row.x, row.z), verticalClearance: true,
      ...(/^rats-nest-pen-(wreck|plug)-/.test(row.id) ? {height: Math.max(row.height, PEN_WIRE_TOP)} : {})})),
  };
}

// The game's existing F climb convention, with a height check so a person below
// a roof cannot use its rope. The adapter plays the existing landing cue.
export function wallTownClimb(town, point, {keptDoors = false, walkingGrid} = {}) {
  if (!town || !point) return null;
  for (const link of town.climbs.filter(row => !keptDoors || !row.id.endsWith('/inside') ||
    !KEPT_BUILDINGS.includes(row.id.split('/')[1]))) for (const [a, b] of [[link.from, link.to], [link.to, link.from]])
    if (Math.hypot(point.x - a.x, point.z - a.z) <= 1.5 && Math.abs(point.y - a.y) <= .65 &&
        canUseFrom(point, a, Infinity, walkingGrid))
      return {id: link.id, position: b, cue: 'vehicle.landing'};
  return null;
}
