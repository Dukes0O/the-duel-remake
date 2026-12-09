import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {night1Job} from '../src/world/jobs/night-1.js';
import {tinTownDoorPose} from '../src/world/tin-town-gate.js';

const hotDelivery = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');
const around = (spot, r = 14) => [spot.x-r,spot.z-r,spot.x+r,spot.z+r,0];

function night1(on) {
  const duel = new Duel({featureFlags:{'hidden-road':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job:night1Job(29)}));
  const world = duel.state.arena.worldJob;
  return {duel,world,rails:world.job.steps.find(step => step.id === 'cross-bridge').rails};
}
function hot(on) {
  const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:19,
    cpuDifficulty:'medium',opponents:[],job:{...hotDelivery,seed:19}}));
  duel.state.countdown = 0;
  stepWorldJob(duel,0);
  return duel;
}

test('Night 1\'s bridge kerbs are drawn boxes for walkers and keep their boxes for cars', () => {
  const {world,rails} = night1(true), grid = world.solidGrid, ids = rails.map(rail => rail.id);
  assert.equal(rails.length,16);
  for (const walker of [grid.walking,grid.movers.walking]) for (const rail of rails) {
    const rows = walker.near(...around(rail.position));
    assert.ok(!rows.some(row => row.id === rail.id),rail.id+' is still a car box for a walker');
    assert.ok(rows.some(row => row.ownerId === rail.id),rail.id+' has drawn walking cells');
  }
  for (const rail of rails) assert.ok(grid.near(...around(rail.position)).some(row => ids.includes(row.id)),'cars still meet '+rail.id);
});

test('the town gate\'s door leaf is cut from its drawn box and follows the door as it swings', () => {
  const duel = hot(true), grid = duel.state.arena.worldJob.solidGrid, gate = hotDelivery.steps[0].riderSafeWall;
  for (const progress of [0,.5,1]) {
    grid.setTownGate(gate,progress);
    const pose = tinTownDoorPose(gate,progress), rows = grid.walking.near(...around(pose));
    assert.ok(!rows.some(row => row.id === 'hot-delivery-town-door'),'a walker still receives the door\'s car box at '+progress);
    const cells = rows.filter(row => row.ownerId === 'hot-delivery-town-door');
    assert.ok(cells.length > 0,'the door has drawn cells at '+progress);
    assert.ok(cells.every(row => Math.abs(row.heading-pose.heading) < 1e-9),'the cells turn with the door at '+progress);
    assert.ok(grid.near(...around(pose)).some(row => row.id === 'hot-delivery-town-door'),'cars still meet the door at '+progress);
  }
});

test('a drawn kerb stands where its old box stood: the same footprint and the same top', () => {
  const {world,rails} = night1(true), grid = world.solidGrid;
  for (const rail of rails) {
    const cells = grid.walking.near(...around(rail.position)).filter(row => row.ownerId === rail.id);
    const along = {x:Math.sin(rail.heading),z:Math.cos(rail.heading)}, across = {x:Math.cos(rail.heading),z:-Math.sin(rail.heading)};
    const lengthwise = cells.map(row => (row.x-rail.position.x)*along.x+(row.z-rail.position.z)*along.z);
    const widthwise = cells.map(row => (row.x-rail.position.x)*across.x+(row.z-rail.position.z)*across.z);
    assert.ok(Math.max(...lengthwise) < rail.halfDepth+.01 && Math.min(...lengthwise) > -rail.halfDepth-.01,rail.id+' stays within its length');
    assert.ok(Math.max(...widthwise) < rail.halfWidth+.01 && Math.min(...widthwise) > -rail.halfWidth-.01,rail.id+' stays within its width');
    const top = Math.max(...cells.map(row => row.maxY));
    assert.ok(Math.abs(top-(rail.position.y+rail.height)) < .02,rail.id+' tops out at '+top.toFixed(2)+' not '+(rail.position.y+rail.height).toFixed(2));
  }
});
