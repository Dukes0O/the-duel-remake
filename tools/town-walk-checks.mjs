import assert from 'node:assert/strict';
import {createFighter, FIGHTER_RULES, FIGHTER_STEP_SECONDS, stepFighter} from '../src/onfoot.js';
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


// Trace the line joining the two drawn jambs through the runtime solids. Then
// hold forward across that line: no steering, snapping or route search.
export function checkWalkOpening(duel, name, left, right, distance = 1.5) {
  const width = Math.hypot(right.x - left.x, right.z - left.z);
  const tx = (right.x-left.x)/width, tz = (right.z-left.z)/width;
  const x = (left.x+right.x)/2, z = (left.z+right.z)/2;
  const ground = scablandsSurfaceHeightAt(x,z);
  const grid = duel.state.arena.worldJob.solidGrid.walking;
  let low = -Infinity, high = Infinity;
  function slab(c, step, centre, half) {
    if (Math.abs(step) < 1e-8) return Math.abs(c-centre) <= half+1e-9 ? [-Infinity, Infinity] : [Infinity,-Infinity];
    const a = (centre-half-c)/step, b = (centre+half-c)/step;
    return [Math.min(a,b), Math.max(a,b)];
  }
  for (const solid of grid.near(left.x,left.z,right.x,right.z,1)) {
    if (solid.kind !== 'walk-cell' || solid.maxY <= ground+.2 || solid.minY >= ground+2) continue;
    const cos = Math.cos(solid.heading), sin = Math.sin(solid.heading);
    const lx = x-solid.x, lz = z-solid.z;
    const a = slab(lx*cos-lz*sin,tx*cos-tz*sin,0,solid.halfX);
    const b = slab(lx*sin+lz*cos,tx*sin+tz*cos,0,solid.halfZ);
    const from = Math.max(a[0],b[0]), to = Math.min(a[1],b[1]);
    if (from > to) continue;
    if (to < 0) low = Math.max(low,to);
    else if (from > 0) high = Math.min(high,from);
    else assert.fail(name + ' is blocked by ' + solid.id);
  }
  const clear = high - low;
  assert.ok(Math.abs(clear-width) <= .1, name + ': drawn ' + width + ', clear ' + clear);
  for (const offset of [-.25,.25]) for (const direction of [-1,1]) {
    const dx = tz*direction, dz = -tx*direction;
    const start = {x:x+offset*tx-dx*distance/2, z:z+offset*tz-dz*distance/2};
    const fighter = createFighter(duel.course,duel.state,duel.course.nearest(start.x,start.z));
    fighter.yaw = Math.atan2(dx,dz);
    const steps = Math.ceil(distance/(FIGHTER_RULES.walkMetersPerSecond*FIGHTER_STEP_SECONDS));
    for (let i=0;i<steps;i++) stepFighter(duel.course,duel.state,fighter,{forward:true});
    const along = (fighter.x-x)*dx+(fighter.z-z)*dz;
    const across = (fighter.x-x)*tx+(fighter.z-z)*tz;
    assert.ok(along >= distance/2-.01 && Math.abs(across-offset) < .01,
      name + ' straight crossing at ' + offset + ' did not clear both jambs: ' + [along,across]);
  }
  console.log(name + ' doorway: drawn ' + width.toFixed(3) + ' m, clear ' + clear.toFixed(3) + ' m');
}
