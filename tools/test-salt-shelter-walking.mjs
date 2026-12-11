import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {createJobSolidGrid, createSolidGrid} from '../src/world/scablands-solids.js';

const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');
const post = definition.steps[0].saltPost.position;
const bounds = [post.x-12,post.z-12,post.x+12,post.z+12,0];
const isCar = row => row.id.startsWith('salt-');
const ground = ({x,z}) => ({x,z,y:floor(x,z)});
const at = (dx,dz) => ground({x:post.x+dx,z:post.z+dz});

function outing(on) {
  const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:19,
    cpuDifficulty:'medium',opponents:[],job:{...definition,seed:19}}));
  duel.state.countdown = 0;
  // Nothing stands the lean-to for a job now (the Hot Delivery that did is gone); the grid's own lean-to is what is checked here.
  duel.state.arena.worldJob.solidGrid.setShelter(post);
  return duel;
}

test('the salt lean-to has walking collision cut from its drawing, apart from its car rows', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.setShelter(post);
  bare.enableWalking();
  assert.equal(grid.shelter.length,5,'four posts and the windbreak for cars');
  assert.equal(grid.near(...bounds).filter(isCar).length,5);
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) {
    const rows = walker.near(...bounds);
    assert.ok(!rows.some(isCar),'walker still receives the lean-to car boxes');
    assert.ok(rows.some(row=>row.ownerId==='shelter'),'the lean-to has fitted walking cells');
  }
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid;
  assert.equal(released.walking,undefined);
  assert.equal(released.near(...bounds).filter(isCar).length,5);
  const none = createJobSolidGrid(createSolidGrid([]));
  none.enableWalking();
  assert.ok(!none.walking.near(...bounds).some(row=>row.ownerId==='shelter'),'no lean-to is walkable where none is drawn');
});

// [name, start, end, blocked] in the lean-to's own metres, east and south of the post.
const lanes = [
  ['the stack of salt sacks',[-2,-.2],[-2,-2.6],true],
  ['the brine pan on its stones',[1.1,-.9],[1.1,2.2],true],
  ['the horn pole at the front corner',[-6.5,3.4],[-3,3.4],true],
  ['the open front between the sacks and the pan',[-.4,6],[-.4,-1.5],false],
  ['the cut salt windbreak',[0,-1.8],[0,-5],true],
];

test('fighter inputs and foot movers stop at the drawn sacks, pan, horn and windbreak and pass the open front', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  for (const [name,a,b,blocked] of lanes) {
    const start = at(...a), end = at(...b);
    const run = Math.hypot(end.x-start.x,end.z-start.z), yaw = Math.atan2(end.x-start.x,end.z-start.z);
    const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y,yaw});
    let mover = start;
    for (let tick=0;tick<run/.025+30;tick++) {
      stepFighter(duel.course,duel.state,fighter,{forward:true});
      const left = Math.hypot(end.x-mover.x,end.z-mover.z);
      if (left > .05) mover = stepMover(mover,{x:mover.x+(end.x-mover.x)*Math.min(1,.03/left),
        z:mover.z+(end.z-mover.z)*Math.min(1,.03/left)},{grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
    }
    for (const [actor,position] of [['fighter',fighter],['mover',mover]]) {
      const travel = ((position.x-start.x)*(end.x-start.x)+(position.z-start.z)*(end.z-start.z))/run;
      assert.ok(blocked ? travel < run-.9 : travel > run-1.2,name+' '+actor+' travelled '+travel.toFixed(2)+' of '+run.toFixed(2)+' m');
    }
  }
});
