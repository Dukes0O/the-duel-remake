import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {brazierSpotsFor} from '../src/world/ember-pot.js';
import {createJobSolidGrid, createSolidGrid} from '../src/world/scablands-solids.js';

const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');
const step = definition.steps[0];
const spots = brazierSpotsFor(step);
const isCar = row => row.id.startsWith('brazier-');
const around = spot => [spot.x-8,spot.z-8,spot.x+8,spot.z+8,0];

function outing(on) {
  const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:19,
    cpuDifficulty:'medium',opponents:[],job:{...definition,seed:19}}));
  duel.state.countdown = 0;
  // The job sets the braziers on its first frame of a carry step; do the same here.
  duel.state.arena.worldJob.solidGrid.setBraziers(spots);
  return duel;
}

test('each brazier has walking collision cut from its drawing, apart from its car post', () => {
  assert.ok(spots.length >= 2);
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.setBraziers(spots);
  bare.enableWalking();
  assert.equal(grid.braziers.length,spots.length);
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) for (const [index,spot] of spots.entries()) {
    const rows = walker.near(...around(spot));
    assert.ok(!rows.some(isCar),'walker still receives a brazier car post');
    assert.ok(rows.some(row=>row.ownerId==='brazier-'+(index+1)),'brazier '+(index+1)+' has fitted walking cells');
  }
  for (const spot of spots) assert.ok(grid.near(...around(spot)).some(isCar),'cars still meet the brazier post');
  const off = outing(false), released = off.state.arena.worldJob.solidGrid;
  assert.equal(released.walking,undefined);
  assert.ok(released.near(...around(spots[0])).some(isCar));
  // Braziers taken away leave nothing for a walker.
  grid.setBraziers([]);
  assert.ok(!grid.walking.near(...around(spots[0])).some(row=>String(row.ownerId).startsWith('brazier-')));
});

test('a fighter and a foot mover are stopped by the drawn bowl and legs', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  const spot = spots[0], y = floor(spot.x,spot.z);
  const start = {x:spot.x-4,z:spot.z,y};
  const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:y,yaw:Math.PI/2});
  let mover = start;
  for (let tick=0;tick<400;tick++) {
    stepFighter(duel.course,duel.state,fighter,{forward:true});
    mover = stepMover(mover,{x:mover.x+.03,z:mover.z},{grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
  }
  for (const [actor,at] of [['fighter',fighter],['mover',mover]]) {
    const travel = at.x-start.x;
    assert.ok(travel > 2.5 && travel < 3.4,actor+' stopped '+travel.toFixed(2)+' m along an 8 m walk at the bowl');
  }
});
