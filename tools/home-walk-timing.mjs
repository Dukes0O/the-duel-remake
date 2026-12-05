import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {installHomeWalking} from '../src/world/home-walking.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {newHome, buildInLand} from '../src/world/open/home-rule.js';
import {homeFenceRing} from './scenarios/home-fence-ring.mjs';

const median = samples => samples.sort((a,b) => a-b)[Math.floor(samples.length/2)];

export function checkContinuousHammer(install=installHomeWalking) {
  const home=newHome('Hammer contact'), grid=createJobSolidGrid();
  const row={kind:'tank',i:6,j:8,turn:0,stage:2};
  const at=buildInLand(row), state={outline:{mode:'build',piece:row,progress:.5}};
  home.builds=[row];
  function drum() {
    install(grid,home,state);
    return grid.walking.near(at.x,at.z,at.x,at.z,1).find(cell=>cell.walkState==='tank/3');
  }
  const first=drum(), firstTop=first.maxY;
  state.outline.progress+=.0001;
  const next=drum();
  assert.equal(next===first,true,'a hammer tick reuses the indexed cell');
  assert(next.maxY>firstTop,'the reused cell follows the exact drawn height');
  state.outline.progress=.01;
  assert.equal(drum(),undefined,'the rising drum below the ankles is clear');
  state.outline.progress=0;
  assert.equal(drum(),undefined,'releasing the hammer removes the unfinished stage');
}

export function checkHomeWalkTiming() {
  const home = newHome('The fence and buildings');
  home.pieces = [{kind:'gate',i:8,j:0,axis:'x'}, ...homeFenceRing.map(entry => entry.piece)];
  home.builds = [['hut',1,2],['coop',1,8],['shed',5,4],['tower',14,12],['tank',13,5],['greenhouse',14,15]]
    .map(([kind,i,j]) => ({kind,i,j,turn:0,stage:4,level:1}));
  const shed = home.builds[2], at = buildInLand(shed);
  shed.stage = 2;
  const pose = {solidsKey:'fixed',gateSwing:1,outline:{mode:'build',piece:shed,progress:0}};
  const assemblies = [], strokes = [];
  for (let repeat=0; repeat<9; repeat++) {
    const grid = createJobSolidGrid(), start = performance.now();
    installHomeWalking(grid,home,pose);
    assemblies.push(performance.now()-start);
    const began = performance.now();
    // One six-second stroke at the game's 120 Hz, with a local foot query each tick.
    for (let tick=1; tick<=720; tick++) {
      pose.outline.progress = tick/720;
      installHomeWalking(grid,home,pose);
      grid.walking.near(at.x,at.z-3,at.x,at.z-3,.34);
    }
    strokes.push((performance.now()-began)/720);
    pose.outline.progress = 0;
  }
  const assembly = median(assemblies), hammer = median(strokes);
  console.log('Home walking median of nine runs: '+assembly.toFixed(3)+' ms to assemble, '+hammer.toFixed(4)+' ms per hammer tick');
  assert(hammer < 1,'hammer and local foot query take under 1 ms per tick, median of nine six-second strokes');
  assert(assembly < 100,'complete fenced settlement assembles in under 100 ms, median of nine cold grids');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) checkHomeWalkTiming();
