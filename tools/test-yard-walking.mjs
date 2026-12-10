import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {LAND} from '../src/world/scablands-names.js';
import {YARD, yardPlan} from '../src/world/scablands-yard-look.js';
import {createJobSolidGrid, createSolidGrid, SOLID_GRID} from '../src/world/scablands-solids.js';
import {clearWalk} from './site-path-checks.mjs';

const plan = yardPlan();
const yardIds = plan.solids.map(row => row.id).sort();
const isYard = row => row.id.startsWith('yard-');
const ground = ({x,z}) => ({x,z,y:floor(x,z)});
const bounds = [-YARD.radius-10,-YARD.radius-10,YARD.radius+10,YARD.radius+10,0];
const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-hot-delivery');

function outing(on) {
  const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true,'story-choices':on}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',seed:19,
    cpuDifficulty:'medium',opponents:[],job:{...definition,seed:19}}));
  duel.state.countdown = 0;
  return duel;
}
// A point in a drawn piece's own frame (x along the piece, z out of the yard), turned to `heading`.
const framed = (piece, heading, lx, lz) => ground({
  x:LAND.yard.x+piece.x+lx*Math.cos(heading)+lz*Math.sin(heading),
  z:LAND.yard.z+piece.z-lx*Math.sin(heading)+lz*Math.cos(heading)});

test('the yard has walking collision cut from its drawing, apart from the car rows', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.setYard(plan.solids);
  bare.enableWalking();
  assert.ok(plan.solids.length > 100);
  assert.deepEqual(grid.near(...bounds).filter(isYard).map(row=>row.id).sort(),yardIds);
  for (const walker of [grid.walking,grid.movers.walking,bare.walking]) {
    const rows = walker.near(...bounds);
    assert.ok(!rows.some(isYard),'walker still receives the legacy yard boxes');
    assert.ok(rows.some(row=>row.ownerId==='yard'),'the yard has fitted walking cells');
  }
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid;
  assert.equal(released.walking,undefined);
  assert.deepEqual(released.near(...bounds).filter(isYard).map(row=>row.id).sort(),yardIds);
  // Without a yard in the job nothing of it is walkable, as nothing of it is drawn.
  const none = createJobSolidGrid(createSolidGrid([]));
  none.enableWalking();
  assert.ok(!none.walking.near(...bounds).some(row=>row.ownerId==='yard'),'the yard is solid with no yard drawn');
});

const dome = plan.dome, domeTurn = dome.bearing+Math.PI;
const doorAt = (distance,round) => framed(dome,domeTurn,Math.sin(round)*distance,Math.cos(round)*distance);
const mast = plan.mast, g = plan.gate;
// The drawing hangs a panel between two ribs when its own hash says so (src/world/scablands-yard-look.js, dome()).
const hash = (a, b = 0) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
const hung = [3,4,5,6,7,8,9,10].find(i => hash(i * 5.1, 100) < .76);
const panelRound = (hung+.5)*2*Math.PI/14;
const lanes = [
  // [name, start, end, blocked]
  ['the dome doorway into the dome',doorAt(30,Math.PI/14),doorAt(6,Math.PI/14),false],
  ['the dome doorway, the other panel',doorAt(30,-Math.PI/14),doorAt(6,-Math.PI/14),false],
  ['a hung panel of the dome',doorAt(30,panelRound),doorAt(6,panelRound),true],
  ['between the mast legs',framed(mast,mast.bearing,-8,0),framed(mast,mast.bearing,1.2,0),false],
  ['the middle of the gate',framed(g,g.bearing,0,-10),framed(g,g.bearing,0,10),false],
  ['across an open leaf of the gate',framed(g,g.bearing,3,4),framed(g,g.bearing,10,4),true],
  ['straight into the wall between the openings',framed({x:0,z:0},0,0,0),framed({x:0,z:0},0,0,0),true],
];
// The wall's own piece: a sheet where the plan has one, walked at from inside.
const sheet = plan.pieces.find(piece => piece.kind === 'sheet' && Math.hypot(piece.x-g.x,piece.z-g.z) > 40);
lanes[6] = ['straight into a wall sheet',framed(sheet,sheet.heading,0,-5),framed(sheet,sheet.heading,0,4),true];

test('fighter inputs and foot movers pass the drawn openings and stop at drawn metal', () => {
  const duel = outing(true), grid = duel.state.arena.worldJob.solidGrid;
  for (const [name,start,end,blocked] of lanes) {
    const run = Math.hypot(end.x-start.x,end.z-start.z), yaw = Math.atan2(end.x-start.x,end.z-start.z);
    const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y,yaw});
    let mover = start;
    for (let tick=0;tick<run/.025+30;tick++) {
      stepFighter(duel.course,duel.state,fighter,{forward:true});
      const left = Math.hypot(end.x-mover.x,end.z-mover.z);
      if (left > .05) mover = stepMover(mover,{x:mover.x+(end.x-mover.x)*Math.min(1,.03/left),z:mover.z+(end.z-mover.z)*Math.min(1,.03/left)},
        {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
    }
    for (const [actor,at] of [['fighter',fighter],['mover',mover]]) {
      const travel = ((at.x-start.x)*(end.x-start.x)+(at.z-start.z)*(end.z-start.z))/run;
      assert.ok(blocked ? travel < run-1 : travel > run-1.2,name+' '+actor+' travelled '+travel.toFixed(2)+' of '+run.toFixed(2)+' m');
    }
  }
});

test('the dome, the mast and the gate keep their car shapes while the walker enters them', () => {
  const grid = outing(true).state.arena.worldJob.solidGrid;
  const inside = ground({x:LAND.yard.x+dome.x+Math.sin(domeTurn)*3,z:LAND.yard.z+dome.z+Math.cos(domeTurn)*3});
  const road = doorAt(30,Math.PI/14);
  assert.ok(clearWalk(grid.walking,road,inside),'a person walks from the road into the dome');
  assert.ok(grid.near(inside.x,inside.z,inside.x,inside.z,1).some(row=>row.id==='yard-dome'),'a car still meets the dome as one round shape');
});
