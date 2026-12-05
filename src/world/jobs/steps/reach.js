import {sweepObstacle} from '../../../collision.js';

// A hand line on the shared face of two occupied cells still crosses material.
const CELL_LINE = {halfWidth: .00001, halfLength: .00001, height: .00001};
const LINE = {halfWidth: 0, halfLength: 0, height: 0};

export function canUseFrom(from, place, radius, walkingGrid) {
  return clearLine(from, place, radius, walkingGrid, 1.15);
}

export function canTalkFrom(from, place, radius, walkingGrid) {
  return clearLine(from, place, radius, walkingGrid, 1.5);
}

function clearLine(from, place, radius, walkingGrid, height) {
  const to = place?.position ?? place;
  if (!from || !to || !(Math.hypot(from.x - to.x, (from.y ?? 0) - (to.y ?? 0), from.z - to.z) <= radius))
    return false;
  if (!walkingGrid) return true;
  const start = {...from, y: (from.y ?? 0) + height};
  const target = {...to, y: (to.y ?? 0) + height};
  return clearToolLine(start, target, walkingGrid, place.useSolidId);
}

// Tool endpoints already carry their working heights (the excavator's pivots and cutting edge).
export function clearToolLine(start, target, walkingGrid, targetSolid) {
  return !walkingGrid.near(start.x, start.z, target.x, target.z, 0).some(solid =>
    solid.id !== targetSolid && (!targetSolid || solid.ownerId !== targetSolid) && sweepObstacle(start, target, solid, 0, solid.kind === 'walk-cell' ? CELL_LINE : LINE));
}

export function stepReach(step, state, view) {
  const reached = (!step.onFoot || view.onFoot) && (!step.inCar || !view.onFoot) &&
    canUseFrom(view.player?.position, step.place ?? step.position, step.radius ?? 5, view.walkingGrid);
  return {state, complete: reached, requests: [{type: 'marker', place: step.place ?? step.position}]};
}
