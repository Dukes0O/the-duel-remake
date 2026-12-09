import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {cleanupWorldJobLoan} from '../src/arena/modes/world-job.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as floor, setScablandsTownLayout, clearScablandsTownLayout} from '../src/world/scablands-ground.js';
import {TOWN_DEEDS} from '../src/machines/work/content/deeds.js';
import {createTown} from '../src/town/town-state.js';
import {createTownWorld} from '../src/town/town-world.js';
import {thingPoint} from '../src/world/neighbours/town-world-things.js';

// A town where Mrs Vane holds every deed and has a kiosk on each of two brown streets.
function vaneTown() {
  const town = createTown(1405, 'Vane town');
  town.utilities ??= {};
  town.utilities.taps = [{id:'street-1',x:60,z:-112},{id:'street-2',x:-30,z:-60}];
  town.vane = {kiosks:[1,2].map(n => ({id:'vane-kiosk-'+n,streetId:'street-'+n,openedMonth:80,open:true}))};
  town.deeds = {version:1,items:Object.fromEntries(TOWN_DEEDS.map(deed => [deed.id,{ownerId:'vane'}]))};
  return town;
}

const layout = createTownWorld(vaneTown());
const vane = layout.vane;
const parts = [...vane.kiosks,...vane.sites.flatMap(site => site.pieces),vane.reach];
const kinds = new Set(parts.map(part => part.piece));
const near = (part, r = 30) => [part.x-r,part.z-r,part.x+r,part.z+r,0];
const isCar = part => row => row.id.startsWith(part.id+'-');

function drive(on) {
  const duel = new Duel({seed:1989,featureFlags:{'hidden-road':true,'wasteland-town':on}});
  duel.state.wastelandGateDiscovered = true;
  setScablandsTownLayout(layout);
  assert.equal(duel.startArenaEvent({venueId:'scablands',mode:'world-job',
    job:{id:'town-drive',kind:'town-drive',steps:[],seed:1989,layout}}),true);
  return duel;
}
const finish = duel => { cleanupWorldJobLoan(duel); clearScablandsTownLayout(); };

test('Mrs Vane\'s kiosks, site things and tower have walking collision cut from their drawings, apart from the car boxes', () => {
  for (const name of ['kiosk','billboard','depot','tank','fence','tower'])
    assert.ok(kinds.has(name),'the test town stands a '+name);
  const duel = drive(true);
  try {
    const grid = duel.state.arena.worldJob.solidGrid;
    for (const part of parts) {
      for (const walker of [grid.walking,grid.movers.walking]) {
        const rows = walker.near(...near(part));
        assert.ok(!rows.some(isCar(part)),part.id+' still gives a walker its car boxes');
        assert.ok(rows.some(row => row.ownerId === part.id),part.id+' has fitted walking cells');
      }
      assert.ok(grid.near(...near(part)).some(isCar(part)),part.id+' still gives cars its boxes');
    }
  } finally {finish(duel);}
  const off = drive(false);
  try {
    const grid = off.state.arena.worldJob.solidGrid;
    assert.equal(grid.walking,undefined,'with the town switch off nothing is cut for walkers');
    for (const part of parts) assert.ok(grid.near(...near(part)).some(isCar(part)),part.id+' keeps its boxes with the switch off');
  } finally {finish(off);}
});

function walk(duel, grid, a, b) {
  const start = {...a,y:floor(a.x,a.z)}, run = Math.hypot(b.x-a.x,b.z-a.z), yaw = Math.atan2(b.x-a.x,b.z-a.z);
  const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y,yaw});
  let mover = start;
  for (let tick = 0; tick < run/.025+60; tick++) {
    stepFighter(duel.course,duel.state,fighter,{forward:true});
    const left = Math.hypot(b.x-mover.x,b.z-mover.z);
    if (left > .05) mover = stepMover(mover,{x:mover.x+(b.x-mover.x)*Math.min(1,.03/left),z:mover.z+(b.z-mover.z)*Math.min(1,.03/left)},
      {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
  }
  const along = at => ((at.x-start.x)*(b.x-a.x)+(at.z-start.z)*(b.z-a.z))/run;
  return {run,fighter:along(fighter),mover:along(mover)};
}

test('fighter inputs and foot movers stop at the drawn kiosk and tower and pass the kiosk\'s open corner', () => {
  const duel = drive(true);
  try {
    const grid = duel.state.arena.worldJob.solidGrid, kiosk = vane.kiosks[0], reach = vane.reach;
    const at = (part, x, z) => thingPoint(part,x,z);
    const lanes = [
      ['the kiosk from its back',at(kiosk,0,8),at(kiosk,0,-8),true],
      ['the kiosk from its front',at(kiosk,0,-8),at(kiosk,0,8),true],
      ['the tower\'s shaft',at(reach,0,-12),at(reach,0,12),true],
      // The old kiosk box reached 4.3 m from the middle; the drawn front stops at 3.5 m with only a thin leg at 3.4 m.
      ['past the kiosk\'s front corners',at(kiosk,-7,-3.9),at(kiosk,7,-3.9),false],
    ];
    for (const [name,a,b,blocked] of lanes) {
      const result = walk(duel,grid,a,b);
      for (const actor of ['fighter','mover']) assert.ok(blocked ? result[actor] < result.run-3 : result[actor] > result.run-1.2,
        name+' '+actor+' travelled '+result[actor].toFixed(2)+' of '+result.run.toFixed(2)+' m');
    }
  } finally {finish(duel);}
});
