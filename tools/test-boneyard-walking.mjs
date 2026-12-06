import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {BONEYARD_WRECKS} from '../src/world/boneyard-wrecks.js';
import {LAND} from '../src/world/scablands-names.js';
import {createJobSolidGrid, createSolidGrid, SCABLANDS_SOLIDS, SOLID_GRID} from '../src/world/scablands-solids.js';
import {openRoamJob} from '../src/world/open/roam-job.js';

const yard = LAND.place('boneyard');
const bounds = [yard.x-80,yard.z-65,yard.x+75,yard.z+65,0];
const isCarWreck = solid => solid.placeId === 'boneyard' && solid.kind === 'wreck';
const carRows = SCABLANDS_SOLIDS.filter(isCarWreck);
const carIds = rows => rows.filter(isCarWreck).map(row=>row.id).sort();

function outing(fitted, job = fitted ? openRoamJob({},29) : {id:'boneyard-drive',steps:[{kind:'roam'}]}) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':fitted}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  return duel;
}

test('the three drawn wrecks and loose scrap supply walking collision independently of vehicle rows', () => {
  const world = outing(true).state.arena.worldJob;
  const grid = world.solidGrid, bare = createJobSolidGrid(createSolidGrid([]));
  bare.enableWalking();
  assert.equal(carRows.length,15);
  assert.deepEqual(carIds(grid.near(...bounds)),carIds(carRows));
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) {
    const rows = walker.near(...bounds);
    assert.ok(!rows.some(isCarWreck),'walker still receives the legacy wreck boxes');
    const owners = new Set(rows.map(row=>row.ownerId));
    for (const wreck of BONEYARD_WRECKS) assert.ok(owners.has('boneyard/'+wreck.id),wreck.id+' has fitted walking geometry');
    assert.ok(owners.has('boneyard/scrap'),'field scrap has fitted walking geometry');
  }
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid ?? off.course.solidGrid ?? SOLID_GRID;
  assert.equal(released.walking,undefined);
  assert.deepEqual(carIds(released.near(...bounds)),carIds(carRows));
});
