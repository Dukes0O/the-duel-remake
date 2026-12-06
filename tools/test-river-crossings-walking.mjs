import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {LAND} from '../src/world/scablands-names.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {createJobSolidGrid,createSolidGrid,SOLID_GRID} from '../src/world/scablands-solids.js';

const places = ['girder-bridge','the-pipe','the-steps'];
const counts = [5,12,4];
const carRow = (id,row) => row.id.startsWith(id+'-');
function outing(enabled) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':enabled}});
  duel.state.wastelandGateDiscovered = true;
  const job = enabled ? openRoamJob({},29) : {id:'crossings-drive',steps:[{kind:'roam'}]};
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  return duel;
}

test('both walking grids use the drawn crossings independently of the 21 vehicle rows', () => {
  const grid = outing(true).state.arena.worldJob.solidGrid;
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.enableWalking();
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid ?? off.course.solidGrid ?? SOLID_GRID;
  assert.equal(released.walking,undefined);
  for(const [i,id] of places.entries()) {
    const {x,z} = LAND.at(id), bounds = [x-110,z-110,x+110,z+110,0];
    const original = SOLID_GRID.near(...bounds).filter(row=>carRow(id,row));
    assert.equal(original.length,counts[i]);
    for(const cars of [grid,released]) assert.deepEqual(cars.near(...bounds).filter(row=>carRow(id,row)),original);
    for(const walker of [grid.walking,grid.movers.walking,bare.walking]) {
      const rows = walker.near(...bounds);
      assert.ok(!rows.some(row=>carRow(id,row)),id+' still returns vehicle solids to walkers');
      assert.ok(rows.some(row=>row.ownerId===id),id+' has fitted walking collision');
    }
  }
});
