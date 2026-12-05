import assert from 'node:assert/strict';
import test from 'node:test';
import {moveJobRaiders, stepWorldJob} from '../src/arena/modes/world-job.js';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {LAND} from '../src/world/scablands-names.js';
import {EVERBURN_PROPS} from '../src/world/everburn-props.js';
import {createJobSolidGrid, createSolidGrid, SCABLANDS_SOLIDS, SOLID_GRID} from '../src/world/scablands-solids.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {EVERBURN_JOBS} from '../src/world/jobs/everburn.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {savedRoamPoint} from '../src/world/open/save-point-places.js';
import {MARKET_HOME} from '../src/world/open/content/market-day-places.js';
import {clearWalk, walksFrom} from './site-path-checks.mjs';

const well = LAND.place('everburn');
const ground = ({x,z}) => ({x,z,y:floor(x,z)});
const at = (x,z) => ground({x:well.x+x,z:well.z+z});
const bounds = [well.x-6,well.z-34,well.x+20,well.z+5,0];
const carPart = s => s.placeId === 'everburn';
const fixed = SCABLANDS_SOLIDS.filter(carPart);

function outing(on, definition) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  const job = definition ?? (on ? openRoamJob({},29) : {id:'well-drive',steps:[{kind:'roam'}]});
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  return duel;
}

test('the well and its props have separate walking and car geometry', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  assert.deepEqual(grid.near(...bounds).filter(carPart),fixed);
  assert.equal(fixed.length,11); // Well and ten wheel-height props. The small fourth rock is below that cutoff.
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.enableWalking();
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) {
    assert.ok(!walker.near(...bounds).some(carPart),'walker still receives well or prop car shapes');
    const owners = new Set(walker.near(...bounds).map(s=>s.ownerId));
    assert.ok(owners.has('everburn/well'));
    for (const [i,[kind]] of EVERBURN_PROPS.entries())
      assert.ok(owners.has('everburn/'+(i+1)+'-'+kind),'missing '+kind+' at position '+(i+1));
  }
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid ?? off.course.solidGrid ?? SOLID_GRID;
  assert.equal(released.walking,undefined);
  assert.deepEqual(released.near(...bounds).filter(carPart),fixed);
});

test('the saved road, four raider approaches and defence start connect to the well and its eleven props', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid.walking;
  const defence = EVERBURN_JOBS.find(job => job.id === 'everburn-the-everburn').steps[0];
  const stop = savedRoamPoint({savePointId:'everburn'},{enabled:id=>['save-points','story-choices'].includes(id)});
  const entry = at(22,4), centre = at(8,-12);
  const reached = walksFrom(grid,entry,centre,22);
  function connected(point) {
    const end = ground(point);
    return reached.some(start => Math.hypot(start.x-end.x,start.z-end.z)<1 &&
      clearWalk(grid,start,end) && clearWalk(grid,end,start));
  }
  function join(outside,inside) {
    const start = ground(outside);
    assert.ok(clearWalk(grid,start,inside) && clearWalk(grid,inside,start),'road or entry to apron');
    assert.ok(connected(inside),'apron connects to the well');
  }
  join(stop.footStart,entry);
  join(MARKET_HOME['ash-men'],entry);
  join(defence.origin.position,at(-12,-17));
  const sides = [at(-3,8),at(27,0),at(-3,-32),at(-13,0)];
  for (const [i,spawn] of defence.raiderEntries.entries()) join(spawn.position,sides[i]);

  assert.ok(reached.some(p=>Math.hypot(p.x-well.x,p.z-well.z)<defence.place.radius),'well objective is in range');
  assert.ok(!clearWalk(grid,at(0,0),at(0,0)),'the well casing stops a walker');
  assert.ok(connected(at(1.8,-1)) && connected(at(-1.75,.75)),'both spaces inside the old car cylinder can be entered and left');
  // The spindle projects through the centre. A hand reaches the exposed rim on either side of it.
  for (const z of [-.35,.35]) {
    const rim = at(1.15,z);
    assert.ok(reached.some(p=>p.x>rim.x && canUseFrom(p,rim,1.5,grid)),'clear approach to the hand-wheel rim');
  }
  for (const [i,[kind,x,z]] of EVERBURN_PROPS.entries()) {
    const owner = 'everburn/'+(i+1)+'-'+kind, target = at(x,z);
    assert.ok(!clearWalk(grid,target,target),owner+' blocks a grounded walker');
    for (const side of [-1,1])
      assert.ok(reached.some(p => (p.z-target.z)*side>.5 && canUseFrom(p,{position:target,useSolidId:owner},3,grid)),
        owner+' has a reachable approach on each side');
  }
});

test('fighter inputs and foot movers stop at the low rock and cross the adjacent clear ground', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  const rock = EVERBURN_PROPS.find(([kind]) => kind === 'rock-4');
  for (const [offset,blocked] of [[0,true],[-2,false]]) {
    const start = at(rock[1]+offset,rock[2]+2);
    const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y,yaw:Math.PI});
    let mover = start;
    for (let tick=0; tick<120; tick++) {
      stepFighter(duel.course,duel.state,fighter,{forward:true});
      mover = stepMover(mover,{x:mover.x,z:mover.z-.025},{grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
    }
    for (const feet of [fighter,mover]) {
      const travel = start.z-feet.z;
      assert.ok(blocked ? travel>0 && travel<2 : travel>=2.99,
        (blocked?'solid rock':'open path')+' travelled '+travel+' m');
    }
  }
});

test('all four defence waves can take their actual assigned posts on the fitted ground', () => {
  const job = EVERBURN_JOBS.find(row=>row.id==='everburn-the-everburn'), defence = job.steps[0];
  for (const fitted of [true,false]) for (const entry of defence.raiderEntries) {
    const duel = outing(fitted,job), state = duel.state, world = state.arena.worldJob;
    const dx = entry.position.x-well.x, dz = entry.position.z-well.z;
    Object.assign(state,duel.course.nearest(well.x-dx,well.z-dz));
    state.countdown = 0;
    for (let tick=0;tick<360 && !world.actors?.some(actor=>actor.approachTarget);tick++) stepWorldJob(duel,1/120);
    const wave = world.actors.filter(actor=>actor.approachTarget);
    assert.ok(wave.length,'an actual defence wave spawned');
    for (const raider of wave) {
      assert.ok(Math.hypot(raider.x-entry.position.x,raider.z-entry.position.z)<2,'wave used its intended entry');
      if (!fitted) {
        assert.deepEqual(raider.approachTarget,defence.raiderHold.position);
        continue;
      }
      const goal = ground(raider.approachTarget);
      assert.ok(Math.hypot(goal.x-well.x,goal.z-well.z)<defence.raiderHold.radius);
      assert.ok(clearWalk(world.solidGrid.movers.walking,ground(raider),goal),'clear approach to the assigned hold');
      assert.ok(clearWalk(world.solidGrid.movers.walking,goal,ground(raider)),'the hold can be left');
    }
    if (fitted) {
      for(let tick=0;tick<22*60;tick++) moveJobRaiders(duel,world,1/60);
      for(const raider of wave) assert.ok(Math.hypot(raider.x-raider.approachTarget.x,raider.z-raider.approachTarget.z)<.1,
        'the real raider reached its post');
    }
  }
});
