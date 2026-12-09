import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {night1Job} from '../src/world/jobs/night-1.js';
import {createJobSolidGrid, createSolidGrid} from '../src/world/scablands-solids.js';

const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');
const barriers = definition.steps[0].barriers;
const [first, second] = barriers;
const around = (spot, r = 10) => [spot.x-r,spot.z-r,spot.x+r,spot.z+r,0];
const isCar = ids => row => ids.includes(row.id);
const ids = barriers.map(row => row.id);

function everburn(on) {
  const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:19,
    cpuDifficulty:'medium',opponents:[],job:{...definition,seed:19}}));
  duel.state.countdown = 0;
  stepWorldJob(duel,0);
  return duel;
}
function night1(on) {
  const duel = new Duel({featureFlags:{'hidden-road':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job:night1Job(29)}));
  const world = duel.state.arena.worldJob, step = world.job.steps.find(row => row.id === 'cross-bridge');
  return {duel,world,step,bridge:{centre:step.bridgeCentre,direction:{x:step.bridgeAsh.exitX,z:step.bridgeAsh.exitZ}}};
}

test('the Ash Men barricades have walking collision cut from their drawing, apart from the car boxes', () => {
  const duel = everburn(true), grid = duel.state.arena.worldJob.solidGrid;
  assert.deepEqual(grid.barricades.map(row => row.id),ids,'the job set the barricades for cars');
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.setBarricades(barriers);
  bare.enableWalking();
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) for (const barrier of barriers) {
    const rows = walker.near(...around(barrier.position));
    assert.ok(!rows.some(isCar(ids)),'walker still receives a barricade car box');
    assert.ok(rows.some(row => row.ownerId === barrier.id),barrier.id+' has fitted walking cells');
  }
  for (const barrier of barriers) assert.ok(grid.near(...around(barrier.position)).some(isCar(ids)),'cars still meet the boxes');
  const off = everburn(false), released = off.state.arena.worldJob.solidGrid;
  assert.equal(released.walking,undefined);
  assert.ok(released.near(...around(first.position)).some(isCar(ids)));
});

test('a burnt barricade leaves no car box but a low drawn remnant for walkers', () => {
  const grid = createJobSolidGrid(createSolidGrid([]));
  grid.setBarricades([second],{all:barriers,burnt:[first]});
  grid.enableWalking();
  assert.deepEqual(grid.barricades.map(row => row.id),[second.id]);
  const rows = grid.walking.near(...around(first.position));
  assert.ok(rows.some(row => row.ownerId === first.id),'the burnt remains are drawn');
  const tallest = Math.max(...rows.filter(row => row.ownerId === first.id).map(row => row.maxY-floor(first.position.x,first.position.z)));
  assert.ok(tallest < 1.7,'burnt remains reach '+tallest.toFixed(2)+' m, well below the standing 2 m');
  const standing = createJobSolidGrid(createSolidGrid([]));
  standing.setBarricades([first,second],{all:barriers});
  standing.enableWalking();
  const high = Math.max(...standing.walking.near(...around(first.position)).filter(row => row.ownerId === first.id).map(row => row.maxY-floor(first.position.x,first.position.z)));
  assert.ok(high > tallest+.3,'the standing drawing is taller than the burnt one');
});

function walk(duel, grid, a, b, ticks = 700) {
  const start = {...a,y:floor(a.x,a.z)}, yaw = Math.atan2(b.x-a.x,b.z-a.z), run = Math.hypot(b.x-a.x,b.z-a.z);
  const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y,yaw});
  let mover = start;
  for (let tick=0;tick<ticks;tick++) {
    stepFighter(duel.course,duel.state,fighter,{forward:true});
    const left = Math.hypot(b.x-mover.x,b.z-mover.z);
    if (left > .05) mover = stepMover(mover,{x:mover.x+(b.x-mover.x)*Math.min(1,.03/left),z:mover.z+(b.z-mover.z)*Math.min(1,.03/left)},
      {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
  }
  const along = at => ((at.x-start.x)*(b.x-a.x)+(at.z-start.z)*(b.z-a.z))/run;
  return {run,fighter:along(fighter),mover:along(mover)};
}
// A point `across` metres off a barrier's middle (its own x) and `out` metres from its line (its own z, turned a half turn as drawn).
const local = (barrier, across, out) => ({x:barrier.position.x+across*Math.cos(barrier.heading+Math.PI)+out*Math.sin(barrier.heading+Math.PI),
  z:barrier.position.z-across*Math.sin(barrier.heading+Math.PI)+out*Math.cos(barrier.heading+Math.PI)});

test('a fighter and a foot mover are stopped by the drawn barricade from both sides', () => {
  const duel = everburn(true), grid = duel.state.arena.worldJob.solidGrid;
  for (const [name,a,b] of [['from the stake side',local(first,2,6),local(first,2,-6)],['from the back',local(first,2,-6),local(first,2,6)]]) {
    const result = walk(duel,grid,a,b);
    for (const actor of ['fighter','mover']) assert.ok(result[actor] > 1 && result[actor] < result.run-3,
      name+' '+actor+' travelled '+result[actor].toFixed(2)+' of '+result.run.toFixed(2)+' m');
  }
});

test('Night 1 ash banks are drawn heaps for walkers and keep their boxes for cars', () => {
  const {duel,world,step,bridge} = night1(true), grid = world.solidGrid;
  const banks = step.barriers, bankIds = banks.map(row => row.id);
  grid.setBarricades(banks,{all:banks,bridge});
  for (const walker of [grid.walking,grid.movers.walking]) for (const bank of banks) {
    const rows = walker.near(...around(bank.position));
    assert.ok(!rows.some(isCar(bankIds)),'walker still receives an ash bank box');
    assert.ok(rows.some(row => row.ownerId === bank.id),bank.id+' has fitted walking cells');
  }
  for (const bank of banks) assert.ok(grid.near(...around(bank.position)).some(isCar(bankIds)));
  // The drum stands at the open side, toward the deck's middle line: the two banks are mirror images.
  const drum = bank => grid.walking.near(...around(bank.position,6)).filter(row => row.ownerId === bank.id &&
    row.maxY-row.minY > 1 && row.halfX < .6 && row.halfZ < .6);
  assert.ok(drum(banks[0]).length > 0 && drum(banks[1]).length > 0,'each bank has a drum');
  // Without the deck the job is not drawing banks, so a bank keeps its car box.
  const plain = createJobSolidGrid(createSolidGrid([]));
  plain.setBarricades(banks,{all:banks});
  plain.enableWalking();
  assert.ok(plain.walking.near(...around(banks[0].position)).some(isCar(bankIds)));
  assert.ok(duel);
});

test('every barrier any job stands is drawn for walkers, so no car box is left for them', async () => {
  const {day3Job} = await import('../src/world/jobs/day-3.js');
  const {newWorld} = await import('../src/world/open/open-record.js');
  const jobs = [...EVERBURN_JOBS,night1Job(29),day3Job(37,{world:newWorld({seed:37,night:3,embers:2})})];
  let seen = 0;
  for (const job of jobs) for (const step of job.steps ?? []) {
    if (!step.barriers?.length || !(step.ember || step.gasLoad || step.bridgeAsh)) continue;
    const bridge = step.bridgeCentre && step.bridgeAsh ? {centre:step.bridgeCentre,direction:{x:step.bridgeAsh.exitX,z:step.bridgeAsh.exitZ}} : null;
    const grid = createJobSolidGrid(createSolidGrid([]));
    grid.setBarricades(step.barriers,{all:step.barriers,bridge});
    grid.enableWalking();
    for (const barrier of step.barriers) {
      const rows = grid.walking.near(...around(barrier.position,8));
      assert.ok(!rows.some(isCar([barrier.id])),job.id+' '+step.id+': '+barrier.id+' is still a car box for walkers');
      assert.ok(rows.some(row => row.ownerId === barrier.id),job.id+' '+step.id+': '+barrier.id+' has no drawn walking cells');
      seen++;
    }
  }
  assert.ok(seen >= 6,'checked '+seen+' barriers');
});
