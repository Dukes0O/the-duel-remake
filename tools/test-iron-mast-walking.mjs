import assert from 'node:assert/strict';
import test from 'node:test';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {getScablandsIronLine, scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {canTalkFrom, canUseFrom} from '../src/world/jobs/steps/reach.js';
import {stepOnFoot} from '../src/world/jobs/steps/onfoot.js';
import {savedRoamPoint} from '../src/world/open/save-point-places.js';
import {newHome} from '../src/world/open/home-rule.js';
import {mulePeopleRows, stepHomeMule} from '../src/world/open/home-mule-rule.js';
import {MULE_HALT, MULE_POINTS_JOB, MULE_PLACES} from '../src/world/open/content/home-mule.js';
import {clearWalk, walksFrom} from './site-path-checks.mjs';
import {Duel} from '../src/game.js';
import {LAND} from '../src/world/scablands-names.js';
import {createJobSolidGrid, createSolidGrid, SOLID_GRID} from '../src/world/scablands-solids.js';
import {openRoamJob} from '../src/world/open/roam-job.js';

const halt = LAND.place('iron-line');
const mast = LAND.at('iron-line',-1,0);
const ground = ({x,z}) => ({x,z,y:floor(x,z)});
const at = (dx,dz) => ground({x:mast.x+dx,z:mast.z+dz});
const bounds = [halt.x-4,halt.z-4,halt.x+4,halt.z+4,0];
const mastCar = row => row.id === 'iron-line-radio-mast';
const mastWalk = row => row.ownerId === 'iron-line/mast';

function outing(story,railway) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':story,'iron-line':railway,'home-ground':railway}});
  duel.state.wastelandGateDiscovered = true;
  const job = story ? openRoamJob({},29) : {id:'iron-mast-drive',steps:[{kind:'roam'}]};
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  duel.state.countdown = 0;
  for (let tick=0;tick<3;tick++) duel.step(1/60);
  return duel;
}

test('walkers use the drawn Iron Line pole with either rail terrain and an empty vehicle grid', () => {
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

test('a fighter and a foot mover stop at the mast and pass its narrow east and west edges', () => {
  for (const railway of [true,false]) {
    const duel = outing(true,railway), grid = duel.state.arena.worldJob.solidGrid;
    assert.equal(getScablandsIronLine(),railway);
    for (const dx of [0,-1.31,1.31]) for (const dir of [-1,1]) {
      const start = at(dx,-2*dir), end = at(dx,2*dir);
      assert.equal(clearWalk(grid.walking,start,end),dx!==0);
      const fighter = createFighter(duel.course,duel.state,
        {...duel.course.nearest(start.x,start.z),height:start.y,yaw:dir===1?0:Math.PI});
      let mover = start;
      for (let tick=0;tick<160;tick++) {
        stepFighter(duel.course,duel.state,fighter,{forward:true});
        mover = stepMover(mover,{x:mover.x,z:mover.z+dir*.025},{grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
      }
      for (const feet of [fighter,mover]) {
        const travel = dir*(feet.z-start.z);
        assert.ok(dx===0 ? travel>.55 && travel<.8 : travel>=3.99,'offset '+dx+' travel '+travel+' m');
      }
    }
    assert.ok(!canUseFrom(at(0,-1.35),at(0,1.35),3,grid.walking),'the metal interrupts a hand line');
    assert.ok(canUseFrom(at(.97,-1),at(.97,1),2.1,grid.walking),'the hand line outside the drawn face is clear');
  }
});

test('walk from the saved road past the mast to Pim, work the three switches and return to the car', () => {
  const duel = outing(true,true), grid = duel.state.arena.worldJob.solidGrid.walking;
  const save = savedRoamPoint({savePointId:'iron-line'},{enabled:id=>['save-points','story-choices','iron-line'].includes(id)});
  const reached = walksFrom(grid,ground(save.footStart),halt,94);
  function connected(point) {
    const end = ground(point);
    return reached.some(p=>Math.hypot(p.x-end.x,p.z-end.z)<1 && clearWalk(grid,p,end) && clearWalk(grid,end,p));
  }
  for (const side of [-1,1]) {
    const near = at(1.31*side,0);
    assert.ok(connected(near),'road reaches the clear ground beside each drawn face');
  }
  for (const place of [MULE_HALT,MULE_PLACES.siding,MULE_PLACES.pell])
    assert.ok(connected(place.position),place.id+' can be reached and left');

  const home = newHome('Rail Halt');
  home.mule.opened = 1;
  const view = {homeGround:true,ironLine:true,onFoot:true,partOfDay:'day',carPosition:MULE_HALT.position};
  const pim = mulePeopleRows(home,view,[]).find(p=>p.id==='pim');
  const posts = [...pim.routine.day.stops,pim.routine.dusk,pim.routine.dark].map(s=>ground(LAND.at(...s.at)));
  for (const post of posts) assert.ok(connected(post),'Pim’s platform post connects to the road');
  const approach = reached.find(p=>Math.hypot(p.x-MULE_HALT.position.x,p.z-MULE_HALT.position.z)<7 &&
    canTalkFrom(p,posts[0],2,grid));
  assert.ok(approach,'a reachable speaking position at the platform');
  const talk = stepHomeMule(home,{}, {...view,fighter:{position:approach}},0,{tap:true,seed:29,night:3,moment:1000});
  assert.ok(talk.home.mule.met,'the actual interaction introduces Pim');

  const step = MULE_POINTS_JOB.steps[0];
  let state = {};
  for (const lever of step.places) {
    const point = reached.find(p=>canUseFrom(p,lever,lever.radius,grid));
    assert.ok(point,lever.id+' has a reachable working position');
    const result = stepOnFoot(step,state,{...view,fighter:{position:point}});
    assert.deepEqual(result.events,[{type:'used',id:lever.id}]);
    state = result.state;
  }
  assert.ok(connected(step.returnToCar.position),'the switches connect back to the parked car');
  assert.ok(stepOnFoot(step,state,{...view,onFoot:false}).complete);
});
