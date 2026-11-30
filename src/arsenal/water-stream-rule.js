// Pure stream geometry shared by the cannon and Home Ground defences.
export const WATER_RULES = Object.freeze({
  // A burst from the car's cannon, in seconds. The truck's stream lasts for as long as H is held and the tank has water.
  duration: 2,
  // The stream starts at the nose (`noseMetres` ahead of the car's middle) and reaches `range` metres further.
  noseMetres: 2.2, range: 14,
  // Metres either side of the stream's line, and the half width of a car's body, so a car whose side is in the water is hit.
  halfWidth: .6, bodyHalfWidth: 1,
  // The shove: metres a second added each second a car is in the water, and the most one stream adds to one car.
  pushPerSecond: 7, pushLimit: 4,
});

const EPS = 1e-9;
/** The stream's start (at the nose) and its direction, from a car's pose. */
export function waterStreamStart(at, heading) {
  return {x: at.x + Math.sin(heading) * WATER_RULES.noseMetres, y: at.y,
    z: at.z + Math.cos(heading) * WATER_RULES.noseMetres, heading};
}

/** How far along the stream a point is, or null when the point is not in the water. */
export function waterStreamReach(start, target) {
  const dx = target.x - start.x, dz = target.z - start.z;
  const sin = Math.sin(start.heading), cos = Math.cos(start.heading);
  const along = dx * sin + dz * cos, side = dx * cos - dz * sin;
  const body = WATER_RULES.bodyHalfWidth;
  if (along < -body - EPS || along > WATER_RULES.range + body + EPS) return null;
  if (Math.abs(side) > WATER_RULES.halfWidth + body + EPS) return null;
  return Math.max(0, along);
}

