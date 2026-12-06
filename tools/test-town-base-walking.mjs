import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {cleanupWorldJobLoan} from '../src/arena/modes/world-job.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createJobSolidGrid, SCABLANDS_SOLIDS} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as floor, setScablandsTownLayout, clearScablandsTownLayout} from '../src/world/scablands-ground.js';
import {createTown} from '../src/town/town-state.js';
import {createTownWorld} from '../src/town/town-world.js';

// The hand-cut Tin Town and Dead Mall boxes that cars meet.
const handBuilt = row => (row.placeId === 'tin-town' || row.placeId === 'dead-mall') && row.kind !== 'walk-cell';
const tin = SCABLANDS_SOLIDS.filter(row => row.placeId === 'tin-town' && row.kind === 'building');
const mall = SCABLANDS_SOLIDS.filter(row => row.placeId === 'dead-mall' && row.kind === 'building');
const around = (row, r = 40) => [row.x-r,row.z-r,row.x+r,row.z+r,0];

function checkTown(grid, label) {
  for (const [name,rows] of [['Tin Town',tin],['the Dead Mall',mall]]) {
    const spot = rows[0], found = grid.walking.near(...around(spot));
    assert.ok(!found.some(handBuilt),label+': a walker still receives the hand-cut boxes of '+name);
    assert.ok(found.some(row => row.kind === 'walk-cell'),label+': '+name+' has drawn walking cells');
    assert.ok(grid.near(...around(spot)).some(row => row.id === spot.id),label+': cars still meet the boxes of '+name);
  }
}

test('a walker meets Tin Town and the Dead Mall as drawn, even when the story switch is off', () => {
  const grid = createJobSolidGrid();
  grid.enableWalking();
  checkTown(grid,'a bare grid');
});

test('a town drive with only the town switch on gives a walker the drawn town too', () => {
  const town = createTown(1405,'Town base');
  const layout = createTownWorld(town);
  const duel = new Duel({seed:1989,featureFlags:{'hidden-road':true,'wasteland-town':true}});
  duel.state.wastelandGateDiscovered = true;
  setScablandsTownLayout(layout);
  try {
    assert.equal(duel.startArenaEvent({venueId:'scablands',mode:'world-job',
      job:{id:'town-drive',kind:'town-drive',steps:[],seed:1989,layout}}),true);
    const grid = duel.state.arena.worldJob.solidGrid;
    grid.enableWalking();
    checkTown(grid,'a town drive');
  } finally {cleanupWorldJobLoan(duel);clearScablandsTownLayout();}
});

test('a foot mover is stopped by a drawn Tin Town building', () => {
  const grid = createJobSolidGrid();
  grid.enableWalking();
  const house = tin.reduce((best,row) => row.halfX*row.halfZ > best.halfX*best.halfZ ? row : best), reach = house.halfX+8;
  const cos = Math.cos(house.heading), sin = Math.sin(house.heading);
  const a = {x:house.x-reach*cos,z:house.z+reach*sin}, b = {x:house.x+reach*cos,z:house.z-reach*sin};
  let mover = {...a,y:floor(a.x,a.z)};
  for (let tick = 0; tick < reach*2/.025+60; tick++) {
    const left = Math.hypot(b.x-mover.x,b.z-mover.z);
    if (left > .05) mover = stepMover(mover,{x:mover.x+(b.x-mover.x)*Math.min(1,.03/left),z:mover.z+(b.z-mover.z)*Math.min(1,.03/left)},
      {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
  }
  const travelled = ((mover.x-a.x)*(b.x-a.x)+(mover.z-a.z)*(b.z-a.z))/(reach*2);
  assert.ok(travelled < reach*2-3,'the mover crossed the building: '+travelled.toFixed(1)+' of '+(reach*2).toFixed(1)+' m');
});
