import assert from 'node:assert/strict';
import test from 'node:test';
import {FOOT_GRADE, stepMover} from '../src/world/scablands-movers.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as floor} from '../src/world/scablands-ground.js';
import {installHomeWalking} from '../src/world/home-walking.js';
import {newVane} from '../src/world/open/content/home-vane.js';
import {vanePlace, vaneSolids} from '../src/world/open/home-vane-rule.js';
import {groundPoint, homeSolids, newHome} from '../src/world/open/home-rule.js';

// A home with the white kiosk standing at its gate and one cell of the trench dug.
function homeWith({kiosk = true, torn = null} = {}) {
  let home = newHome('Kiosk test');
  home = {...home,ditch:[{i:-1,j:6}]};
  if (kiosk) home = {...home,vane:{...newVane(),note:{tank:0,posted:2},kiosk:vanePlace(home),torn}};
  return home;
}
function gridFor(home) {
  const grid = createJobSolidGrid();
  grid.setOpenSolids('home-ground',[...homeSolids(home,{heightAt:floor}),...vaneSolids(home,floor)]);
  installHomeWalking(grid,home,{});
  return grid;
}
const around = (spot, r = 8) => [spot.x-r,spot.z-r,spot.x+r,spot.z+r,0];
const local = (kiosk, across, out) => ({x:kiosk.x+across*Math.cos(kiosk.yaw)+out*Math.sin(kiosk.yaw),
  z:kiosk.z-across*Math.sin(kiosk.yaw)+out*Math.cos(kiosk.yaw)});

test('the kiosk has walking collision cut from its drawing and the trench gives a walker no hand-cut slab', () => {
  const home = homeWith(), grid = gridFor(home), kiosk = home.vane.kiosk, ditch = groundPoint(-1+.5,6+.5);
  const rows = grid.walking.near(...around(kiosk));
  assert.ok(!rows.some(row => row.id === 'home/vane-kiosk'),'a walker still receives the kiosk car box');
  assert.ok(rows.some(row => row.ownerId === 'home/vane-kiosk'),'the kiosk has fitted walking cells');
  assert.ok(!grid.walking.near(...around(ditch)).some(row => row.kind === 'ditch'),'a walker still receives a trench car row');
  // Cars keep both.
  assert.ok(grid.near(...around(kiosk)).some(row => row.id === 'home/vane-kiosk'));
  assert.ok(grid.near(...around(ditch)).some(row => row.kind === 'ditch'));
});

test('a kiosk that has been torn down leaves nothing for a walker, and one that stands again is cut', () => {
  const standing = homeWith(), kiosk = standing.vane.kiosk;
  const grid = gridFor(standing);
  assert.ok(grid.walking.near(...around(kiosk)).some(row => row.ownerId === 'home/vane-kiosk'));
  installHomeWalking(grid,homeWith({torn:3}),{});
  assert.ok(!grid.walking.near(...around(kiosk)).some(row => row.ownerId === 'home/vane-kiosk'),'torn down, nothing is left to walk into');
  installHomeWalking(grid,standing,{});
  assert.ok(grid.walking.near(...around(kiosk)).some(row => row.ownerId === 'home/vane-kiosk'));
});

function walk(grid, a, b) {
  const start = {...a,y:floor(a.x,a.z)}, run = Math.hypot(b.x-a.x,b.z-a.z);
  let mover = start;
  for (let tick = 0; tick < run/.025+60; tick++) {
    const left = Math.hypot(b.x-mover.x,b.z-mover.z);
    if (left > .05) mover = stepMover(mover,{x:mover.x+(b.x-mover.x)*Math.min(1,.03/left),z:mover.z+(b.z-mover.z)*Math.min(1,.03/left)},
      {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
  }
  return {run,travelled:((mover.x-start.x)*(b.x-a.x)+(mover.z-start.z)*(b.z-a.z))/run};
}

test('a foot mover stops at the drawn counter, the back and the side of the kiosk', () => {
  const home = homeWith(), grid = gridFor(home), kiosk = home.vane.kiosk;
  for (const [name,a,b] of [['the counter',local(kiosk,0,7),local(kiosk,0,-7)],['the back',local(kiosk,0,-7),local(kiosk,0,7)],
    ['the side',local(kiosk,7,0),local(kiosk,-7,0)]]) {
    const result = walk(grid,a,b);
    assert.ok(result.travelled > 3 && result.travelled < result.run-3,name+' stopped after '+result.travelled.toFixed(2)+' of '+result.run.toFixed(2)+' m');
  }
});
