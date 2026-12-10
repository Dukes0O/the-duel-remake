import assert from 'node:assert/strict';
import test from 'node:test';
import {createTown} from '../src/town/town-state.js';
import {townJobDefinition, TOWN_HAUL_CHAPTER} from '../src/world/jobs/town-jobs.js';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS} from './fixtures/everburn-parts.mjs';
import {GAS_RUN_PATHS} from '../src/world/jobs/gas-run.js';
import {MULE_TWO_PLACES} from '../src/world/open/content/home-mule-jobs.js';
import {savedRoamPoint} from '../src/world/open/save-point-places.js';
import {clearWalk, walksFrom} from './site-path-checks.mjs';
import {BESS_REST, BONEYARD_WRECKS} from '../src/world/boneyard-wrecks.js';
import {LAND} from '../src/world/scablands-names.js';
import {createJobSolidGrid, createSolidGrid, SCABLANDS_SOLIDS, SOLID_GRID} from '../src/world/scablands-solids.js';
import {openRoamJob} from '../src/world/open/roam-job.js';

const yard = LAND.place('boneyard');
const bounds = [yard.x-80,yard.z-65,yard.x+75,yard.z+65,0];
const isCarWreck = solid => solid.placeId === 'boneyard' && solid.kind === 'wreck';
const carRows = SCABLANDS_SOLIDS.filter(isCarWreck);
const carIds = rows => rows.filter(isCarWreck).map(row=>row.id).sort();

const ground = ({x,z}) => ({x,z,y:floor(x,z)});
const at = (dx,dz) => ground({x:yard.x+dx,z:yard.z+dz});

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

const lanes = [
  ['north fuselage',-23,-30,-1,true], ['north nose gap',-24,-31,1,false],
  ['east engine',43,25,1,true], ['east nose gap',26,40,1,false],
  ['south grounded wing',-56,0,-1,true], ['south raised wing',-56,-10,1,false],
  ['loose scrap north of the aircraft',-23,-39,-1,true],
];

test('fighter inputs and foot movers can pass the raised metal and stop at the grounded pieces', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  for (const [name,x,z,direction,blocked] of lanes) {
    const start = at(x,z);
    const fighter = createFighter(duel.course,duel.state,
      {...duel.course.nearest(start.x,start.z),height:start.y,yaw:direction>0 ? 0 : Math.PI});
    let mover = start;
    for (let tick=0;tick<120;tick++) {
      stepFighter(duel.course,duel.state,fighter,{forward:true});
      mover = stepMover(mover,{x:mover.x,z:mover.z+.025*direction},{grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
    }
    for (const [actor,travel] of [['fighter',(fighter.z-start.z)*direction],['mover',(mover.z-start.z)*direction]])
      assert.ok(blocked ? travel>.1 && travel<2.9 : travel >= (actor==='fighter'?4.48:2.99),name+' '+actor+' travelled '+travel+' m');
  }
});

test('the saved roadside connects in both directions to all three wrecks and authored Boneyard stops', () => {
  const grid = outing(true).state.arena.worldJob.solidGrid.walking;
  const save = savedRoamPoint({savePointId:'boneyard'},{enabled:id=>['save-points','story-choices'].includes(id)});
  const reached = walksFrom(grid,ground(save.footStart),yard,67);
  function connected(target,name) {
    const end = ground(target);
    assert.ok(reached.some(p=>Math.hypot(p.x-end.x,p.z-end.z)<1 && clearWalk(grid,p,end) && clearWalk(grid,end,p)),name);
  }
  for (const [name,x,z,direction,blocked] of lanes) {
    connected(at(x,z),name+' approach');
    if (!blocked) connected(at(x,z+direction*4.5),name+' exit');
  }
  connected(GAS_RUN_PATHS.boneyard.find(p=>p.id==='boneyard-road-4').position,'gas road');
  connected(BESS_REST,'Big Bess at rest');
  const rescue = EVERBURN_SIDE_JOBS.find(job=>job.id==='everburn-lost-prospector').steps[0];
  const survey = EVERBURN_SIDE_JOBS.find(job=>job.id==='everburn-survey-flags').steps[0];
  const escort = EVERBURN_JOBS.find(job=>job.id==='everburn-slow-ride').steps[0];
  for (const place of [...rescue.people,survey.finds[0],MULE_TWO_PLACES.boneyard]) {
    connected(place.position,place.id);
    assert.ok(reached.some(p=>canUseFrom(p,place,Math.min(place.radius,2),grid)),place.id+' clear line');
  }
  connected(escort.carStart,'Slow Ride car start');
  connected(escort.meeting.position,'Moss meeting');
  for (const job of [rescue,survey]) {
    const start = ground(job.carStart), gate = at(64,-57);
    connected(gate,'northeast approach to the wreck field');
    assert.ok(clearWalk(grid,start,gate) && clearWalk(grid,gate,start),'side-job start to the field and back');
  }
  const hose = escort.hoseFrom;
  assert.ok(reached.some(p=>canUseFrom(p,hose,2,grid)),'there is an exposed approach to the plane end of the hose');
  const town = createTown(29,'Boneyard walking');
  town.story = {completed:{[TOWN_HAUL_CHAPTER]:true}};
  connected(townJobDefinition(town,'town-salvage-run').steps[0].pile.position,'repeat salvage pile');
  connected(yard,'Boneyard supply ground');
});
