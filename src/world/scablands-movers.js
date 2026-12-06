// Raiders, Big Bess and anything else that is moved by a job and not by the sim's car rules obey the same ground and the same things a car does
// (SCABLANDS-LAND round 4, slice 2b): a step that climbs ground too steep to grip is not taken, and a mover is pushed out of every solid it would
// stand in, along the nearest face. Pure and repeatable; nothing here reads the renderer.
import {GROUND} from './scablands-ground-rules.js';
import {scablandsActorHeightAt, scablandsSurfaceHeightAt} from './scablands-ground.js';
import {nearestFreeWalkPoint, pushOutOfSolids} from './scablands-solids.js';

// A person on foot climbs up to 40 degrees (src/onfoot.js `maximumSlopeDegrees`); a truck grips what a car grips.
export const FOOT_GRADE = Math.tan(40 * Math.PI / 180);
export const TRUCK_GRADE = GROUND.gripGrade;

// A mover steps from `from` to `to` ({x, z} each). Returns {x, z, blocked}: where it ends, and why it was held ('steep', 'solid' or false).
export function stepMover(from, to, {radius = .4, grade = TRUCK_GRADE, solids = true, grid, height, moverId, walkCandidates, tunnels} = {}) {
  let x = to.x, z = to.z, blocked = false;
  const dx = to.x - from.x, dz = to.z - from.z, distance = Math.hypot(dx, dz);
  const terrain = Number.isFinite(height) ? (px, pz) => scablandsActorHeightAt(px, pz, height) : scablandsSurfaceHeightAt;
  const crossing = grade === FOOT_GRADE && grid?.walking?.crossingGroundAt;
  const surface = crossing ? (px,pz) => crossing(px,pz,height ?? from.y) ?? terrain(px,pz) : terrain;
  const ground = tunnels && Number.isFinite(height)
    ? (px, pz) => tunnels.groundAt({x: px, y: height, z: pz}, height, surface(px, pz))
    : surface;
  if (distance > 1e-6 && (ground(to.x, to.z) - ground(from.x, from.z)) / distance > grade) { x = from.x; z = from.z; blocked = 'steep'; }
  if (!solids) return {x, z, y: ground(x, z), blocked};
  if (grade === FOOT_GRADE && grid?.walking) {
    // A person uses the walking shapes. If the start is occupied, settle that
    // overlap before taking another step, even if the intended step is zero.
    const start = {...from, y: Number.isFinite(from.y) ? from.y : ground(from.x, from.z)};
    const settled = nearestFreeWalkPoint(grid.walking, start, radius, moverId, walkCandidates);
    const clear = settled === null
      ? nearestFreeWalkPoint(grid.walking, {x, y: ground(x, z), z}, radius, moverId, walkCandidates) : settled;
    if (clear === undefined) return {...start, blocked: 'solid'};
    if (clear) return {x: clear.x, z: clear.z, y: ground(clear.x, clear.z), blocked: 'solid'};
    return {x, z, y: ground(x, z), blocked};
  }
  const pushed = pushOutOfSolids(x, z, radius, grid, Number.isFinite(height) ? ground(x, z) : undefined, moverId);
  if (pushed.hit) blocked = blocked || 'solid';
  return {x: pushed.x, z: pushed.z, y: ground(pushed.x, pushed.z), blocked};
}
