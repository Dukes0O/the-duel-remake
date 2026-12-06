import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {LAND} from '../src/world/scablands-names.js';
import {createJobSolidGrid, createSolidGrid, SOLID_GRID} from '../src/world/scablands-solids.js';
import {openRoamJob} from '../src/world/open/roam-job.js';

const halt = LAND.place('iron-line');
const bounds = [halt.x-4,halt.z-4,halt.x+4,halt.z+4,0];
const mastCar = row => row.id === 'iron-line-radio-mast';
const mastWalk = row => row.ownerId === 'iron-line/mast';

function outing(story,railway) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':story,'iron-line':railway,'home-ground':railway}});
  duel.state.wastelandGateDiscovered = true;
  const job = story ? openRoamJob({},29) : {id:'iron-mast-drive',steps:[{kind:'roam'}]};
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  return duel;
}

test('walkers use the drawn Iron Line pole with either rail terrain and no vehicle rows', () => {
  const car = SOLID_GRID.near(...bounds).filter(mastCar);
  assert.equal(car.length,1);
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.enableWalking();
  for (const railway of [false,true]) {
    const grid = outing(true,railway).state.arena.worldJob.solidGrid;
    assert.deepEqual(grid.near(...bounds).filter(mastCar),car);
    for (const walker of [grid.walking,grid.movers.walking,bare.walking]) {
      const rows = walker.near(...bounds);
      assert.ok(!rows.some(mastCar),'the walking query still returns the vehicle mast cylinder');
      assert.ok(rows.some(mastWalk),'the mast comes from the drawing');
    }
  }
  const released = outing(false,false);
  const grid = released.state.arena.worldJob.solidGrid ?? released.course.solidGrid ?? SOLID_GRID;
  assert.equal(grid.walking,undefined);
  assert.deepEqual(grid.near(...bounds).filter(mastCar),car);
});
