import assert from 'node:assert/strict';
import {createBrandWays} from '../src/world/jobs/brand-ways.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';

// Sample actual drawing coordinates independently of the outline cutter and its packed format.
export function checkWalkSurface(grid, {x, y, z}, label, states) {
  const ground = scablandsSurfaceHeightAt((Math.floor(x*4)+.5)/4, (Math.floor(z*4)+.5)/4);
  if (y < ground + .2 || y > ground + 2) return false;
  const epsilon = .00001;
  assert.ok(grid.near(x, z, x, z, epsilon).some(solid => states.includes(solid.walkState) &&
    Math.abs(x - solid.x) <= solid.halfX + epsilon && Math.abs(z - solid.z) <= solid.halfZ + epsilon &&
    y >= solid.minY - epsilon && y <= solid.maxY + epsilon),
  `${label} has a walking solid at ${x}, ${y}, ${z} (${(y-ground).toFixed(2)} m above ground)`);
  return true;
}

const grounded = p => ({...p, y: scablandsSurfaceHeightAt(p.x, p.z)});
export function checkTownApproaches(grid, start, entries, radius) {
  const places = entries.map(([id, p]) => ({id, position: grounded(p)}));
  const usable = (p, place) => canUseFrom(grounded(p), place, radius, grid.walking);
  const ways = createBrandWays({places, around: [start], grid: grid.walking,
    reach: () => radius, canStop: usable, strict: true});
  for (const place of places) {
    let feet = start;
    const path = ways.path(feet, place.id);
    assert.ok(path, place.id + ' has a route from the entrance');
    for (const target of path) {
      const from = feet, dx = target.x - from.x, dz = target.z - from.z;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12));
      for (let i = 1; i <= steps; i++) {
        const next = {x: from.x + dx*i/steps, z: from.z + dz*i/steps};
        feet = stepMover(feet, next, {radius: .34, grade: FOOT_GRADE, grid: grid.movers});
        assert.ok(Math.hypot(feet.x-next.x, feet.z-next.z) < .001, `${place.id} path from ${from.x},${from.z} to ${target.x},${target.z} was blocked at ${next.x},${next.z} (${feet.blocked})`);
      }
    }
    assert.ok(usable(feet, place), place.id + ' has clear reach at the end of its route');
  }
}
