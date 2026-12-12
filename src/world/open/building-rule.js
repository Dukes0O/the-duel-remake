import {LAND} from '../scablands-names.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {BUILDINGS} from './content/buildings.js';

export function pointInBuilding(row, offset = [0, 0], land = LAND) {
  if (row.origin) return {x: row.origin.x + row.at[0] + offset[0], z: row.origin.z + row.at[1] + offset[1]};
  return land.at(row.place, row.at[0] + offset[0], row.at[1] + offset[1]);
}

const serviceSigns = {repair: {label: 'FORGE', icon: 'spanner'}, wash: {label: 'WASH', icon: 'bucket'}};
export const SERVICE_LANDMARKS = Object.freeze(BUILDINGS.flatMap(row => row.services.flatMap(service => {
  const sign = serviceSigns[service.id];
  if (!sign) return [];
  const at = pointInBuilding(row, [0, row.size[1] / 2 + .16]);
  return [Object.freeze({id: row.id, person: service.by, ...at, ...sign, height: Math.max(2.6, row.size[2] - .14)})];
})));

export function backRoomOf(row) {
  if (!row.backRoom) return null;
  const centre = pointInBuilding(row);
  return {id: row.id + '/back-room', place: row.place, origin: row.origin,
    at: [row.at[0], row.at[1] - (row.size[1] + row.backRoom.size[1]) / 2],
    size: row.backRoom.size, door: {side: 'south', width: row.backRoom.doorWidth}, cameraSide: 'south',
    cameraSetback: .3, // Above the forge, close enough to see over the shut door and lintel.
    floor: row.floor ?? scablandsSurfaceHeightAt(centre.x, centre.z), services: [], finds: [], room: {spots: {}, things: []}};
}

export function roomAt(point, rows = BUILDINGS) {
  if (!point) return null;
  return rows.flatMap(row => row.backRoom ? [row, backRoomOf(row)] : [row]).find(row => {
    const centre = pointInBuilding(row);
    if (Math.abs(point.x - centre.x) >= row.size[0] / 2 - .08 ||
        Math.abs(point.z - centre.z) >= row.size[1] / 2 - .08) return false;
    if (Number.isFinite(point.y)) {
      const floor = row.floor ?? scablandsSurfaceHeightAt(centre.x, centre.z);
      if (point.y < floor + (row.cellar ?? 0) - .6 || point.y >= floor + row.size[2]) return false;
    }
    return true;
  }) ?? null;
}

export function inBay(row, car) {
  if (!row.carBay || !car) return false;
  const bay = pointInBuilding(row, row.carBay.at);
  return Math.hypot(car.x - bay.x, car.z - bay.z) <= row.carBay.radius;
}

// The drawing and collision grid share the dimensions, including both jambs.
export function buildingWalls(row) {
  if (row.ways) return openingWalls(row);
  const [width, depth, height] = row.size;
  const sides = [['north', width, -1, false], ['south', width, 1, false],
    ['west', depth, -1, true], ['east', depth, 1, true]];
  return sides.flatMap(([side, length, sign, across]) => {
    const edge = sign * (across ? width : depth) / 2;
    const panel = (name, middle, span) => ({
      id: row.id + '/' + name, side, kind: 'wall', shape: 'box',
      ...pointInBuilding(row, across ? [edge, middle] : [middle, edge]),
      halfX: across ? .08 : span/2, halfZ: across ? span/2 : .08,
      heading: 0, height, exactCarCorners: true,
    });
    if (row.door.side !== side) return [panel(side, 0, length)];
    const jamb = (length - row.door.width) / 2, middle = (length + row.door.width) / 4;
    return [panel(side + '-left', -middle, jamb), panel(side + '-right', middle, jamb)];
  });
}

// Multiple real openings use the same wall boxes as the older service sheds. Each
// sill and lintel has a height as well as a footprint, shared by drawing and collision.
function openingWalls(row) {
  const [width, depth, height] = row.size;
  const walls = [];
  for (const [side, length, edge, across] of [
    ['north', width, -depth / 2, false], ['south', width, depth / 2, false],
    ['west', depth, -width / 2, true], ['east', depth, width / 2, true],
  ]) {
    const panel = (id, from, to, bottom, top) => {
      if (to - from < .001 || top - bottom < .001) return;
      walls.push({id: row.id + '/' + side + '/' + id, side, kind: 'wall', shape: 'box',
        ...pointInBuilding(row, across ? [edge, (from + to) / 2] : [(from + to) / 2, edge]),
        halfX: across ? .08 : (to - from) / 2, halfZ: across ? (to - from) / 2 : .08,
        base: row.floor + bottom, height: top - bottom - .015, heading: 0, exactCarCorners: true, verticalClearance: true});
    };
    let cursor = -length / 2;
    for (const way of row.ways.filter(way => way.side === side).sort((a, b) => a.offset - b.offset)) {
      const a = way.offset - way.width / 2, b = way.offset + way.width / 2;
      panel(way.id + '-jamb', cursor, a, 0, height);
      panel(way.id + '-sill', a, b, 0, Math.max(0, way.bottom - .025));
      panel(way.id + '-lintel', a, b, way.top, height);
      cursor = b;
    }
    panel('end', cursor, length / 2, 0, height);
  }
  return walls;
}
