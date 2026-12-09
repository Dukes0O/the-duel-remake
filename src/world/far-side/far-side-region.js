// FAR-REGION: the Far Side as a region of the world (docs/story/the-far-side.md, section 6). Pure: no DOM, no Three.js.
//
// A region is data: an id, where its own frame stands in the world (`origin`), how far it reaches (`bounds`, in its frame), the
// mark that opens it and its ground (`heightAt`, in its frame, world heights). src/world/regions.js lists the regions, and the
// Scablands' ground reads a region's height wherever its mark is open. The Whites were the first; the Far Side is the second, and
// a later region is another row and another folder like this one.
//
// The Far Side stands south of the Scablands' wall, outside the drawn land, where nothing of the Scablands is: a car reaches it
// only by the tunnel's join (src/world/far-side/far-side-join.js). Its mark, `far-side-open`, is set only while the switch of the
// same name is on and a job asks for the Far Side (src/game.js), so with the switch off nothing reads any of this.
import {FAR_JOIN} from './far-side-join.js';
import {FAR_LAND, FAR_PLACES, farSideHeightAt} from './far-side-land.js';
import {FAR_DRIVE, farSideDriveAt} from './far-side-ground.js';

const freeze = Object.freeze;
export const FAR_SIDE_SWITCH = 'far-side-open';
export const FAR_SIDE_MARK = 'far-side-open';

export const FAR_SIDE_REGION = freeze({
  id: 'far-side', name: 'The Far Side', origin: FAR_JOIN.origin, bounds: FAR_LAND.bounds,
  opensWith: FAR_SIDE_MARK, editable: true, heightAt: farSideHeightAt,
  join: freeze({id: 'teeth-tunnel', kind: 'tunnel', from: 'mabel-portal', to: 'far-portal', opensWith: FAR_SIDE_MARK,
    roadStatus: 'through the tunnel under the southern Ridge and The Teeth'}),
});

const ORIGIN = FAR_SIDE_REGION.origin, BOUNDS = FAR_SIDE_REGION.bounds;

/** True when a world point lies inside the Far Side's reach. */
export const inFarSide = (worldX, worldZ) => {
  const x = worldX - ORIGIN.x, z = worldZ - ORIGIN.z;
  return x >= BOUNDS.minX && x <= BOUNDS.maxX && z >= BOUNDS.minZ && z <= BOUNDS.maxZ;
};

// Under the bore's line between its far end and the Far Side's mouth: the bore's floor, not the Teeth above it.
const TUBE = FAR_JOIN.farSide;
const inFarTube = (worldX, worldZ) => Math.abs(worldX - TUBE.mouth.x) <= FAR_JOIN.radius &&
  worldZ >= TUBE.end.z && worldZ <= TUBE.mouth.z;

/** A point of the Far Side's frame in the world, and back. */
export const farToWorld = (x, z) => ({x: x + ORIGIN.x, z: z + ORIGIN.z});
export const worldToFar = (x, z) => ({x: x - ORIGIN.x, z: z - ORIGIN.z});

/** How the ground drives at a world point: a Far Side record, or null outside the Far Side. */
export function farSideWorldDriveAt(worldX, worldZ, car = null) {
  if (!inFarSide(worldX, worldZ)) return null;
  if (inFarTube(worldX, worldZ)) return FAR_DRIVE.bore;
  return farSideDriveAt(worldX - ORIGIN.x, worldZ - ORIGIN.z, car);
}

/** The Far Side's ground height at a world point (no edits, no marks: the region's own). */
export const farSideWorldHeightAt = (worldX, worldZ) => farSideHeightAt(worldX - ORIGIN.x, worldZ - ORIGIN.z);

/**
 * Section 5's places in the world, each {id, radius, region: 'far-side', position: {x, y, z}}, `y` the ground there, as the
 * job data writes a place (FAR-JOBS reads them from here).
 */
export const FAR_SIDE_PLACES = freeze(FAR_PLACES.map(row => {
  const world = farToWorld(row.x, row.z);
  return freeze({id: row.id, radius: row.radius, region: 'far-side', ...(row.water ? {water: true} : {}),
    position: freeze({x: world.x, y: farSideHeightAt(row.x, row.z), z: world.z})});
}));
export const farSidePlace = id => {
  const found = FAR_SIDE_PLACES.find(row => row.id === id);
  if (!found) throw new RangeError(`The Far Side has no place called ${JSON.stringify(id)}.`);
  return found;
};
