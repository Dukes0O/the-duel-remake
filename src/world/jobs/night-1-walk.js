import {sweepObstacle} from '../../collision.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {FOOT_GRADE} from '../scablands-movers.js';

const YIELD_REACH = 1.15;
const RETURN_CLEARANCE = YIELD_REACH + .25;
const SIDE_SPEED = 2.7;
const ENEMIES = new Set(['clinker', 'tin-town-folk-5', 'tin-town-folk-6']);
export const isTownEnemy = id => ENEMIES.has(id);
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function footHeight(grid,x,z,feetY) {
  return Math.max(scablandsActorHeightAt(x,z,feetY), grid.floorAt?.(x,z,feetY) ?? -Infinity);
}

function clearStep(grid, from, to, person) {
  const length = gap(from, to);
  if (Math.abs(from.y - to.y) > length * FOOT_GRADE) return false;
  const body = {halfWidth: person.halfX, halfLength: person.halfZ, height: person.height};
  return !grid.near(from.x, from.z, to.x, to.z, person.halfX).some(solid =>
    solid.id !== person.id && !(solid.ownerId === person.id && solid.walkState === 'ladle') && sweepObstacle(from, to, solid, 0, body));
}

// Search outward from the villager's place in quarter-metre steps. The side
// clearance includes the walker so their bodies can pass without touching.
function nearestSideStep(grid, player, direction, person, radius, cross) {
  const clearance = radius + person.halfX + .10;
  const side = {x: -direction.z, z: direction.x};
  const candidates = [];
  for (const sign of [1, -1]) {
    const across = sign * clearance - cross;
    for (const extra of [0, .25, .5, .75]) {
      for (const along of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) {
        const lateral = across + sign * extra;
        const x = person.x + lateral * side.x + along * direction.x;
        const z = person.z + lateral * side.z + along * direction.z;
        candidates.push({x, z, distance: Math.hypot(lateral, along)});
      }
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  for (const {x, z} of candidates) {
    const at = {x, z, y: footHeight(grid,x,z,person.y)};
    if (gap(at, player) >= clearance && clearStep(grid, person, at, person)) return at;
  }
  return null;
}

export function stepNight1WalkPeople(grid, player, direction, radius, dt, cast, stunnedId) {
  for (const home of grid.walkPeople) {
    if (isTownEnemy(home.id) || home.id === stunnedId) continue;
    const pose = grid.walkPose(home.id);
    if (!pose && (gap(home, player) > YIELD_REACH || Math.abs(home.y - player.y) > 1)) continue;
    const person = cast && cast.find(actor => actor.id === home.id);
    if (person && (person.holdsRatchetPost || !['stand', 'weld', 'scrub'].includes(person.action))) continue;
    const at = pose?.position ?? home;
    let goal = pose?.goal;
    if (!pose) {
      const dx = home.x - player.x, dz = home.z - player.z;
      const ahead = dx * direction.x + dz * direction.z;
      const across = dz * direction.x - dx * direction.z;
      if (ahead <= 0 || Math.abs(across) >= radius + home.halfX) continue;
      goal = nearestSideStep(grid.walking, player, direction, home, radius, across);
      if (!goal) continue;
    } else if (gap(home, player) > RETURN_CLEARANCE && gap(at, player) > RETURN_CLEARANCE &&
        clearStep(grid.walking, at, home, home)) goal = home;
    else if (goal === home) continue;

    const length = gap(at, goal);
    if (length === 0) continue;
    if (goal === home && length <= SIDE_SPEED * dt) {
      grid.setWalkPose(home, home);
      continue;
    }
    const distance = Math.min(length, SIDE_SPEED * dt);
    const x = at.x + (goal.x - at.x) * distance / length;
    const z = at.z + (goal.z - at.z) * distance / length;
    const next = {x, z, y: footHeight(grid.walking,x,z,at.y)};
    if (!clearStep(grid.walking, at, next, home)) continue;
    grid.setWalkPose(home, next, goal, (pose?.distance ?? 0) + distance);
  }
}
