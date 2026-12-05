import test from 'node:test';
import assert from 'node:assert/strict';
import {clearWalk} from './site-path-checks.mjs';
import {IRON_BRIDGE, IRON_DAM, ironBridgeDeckAt} from '../src/world/iron-line-layout.js';
import {installDamWalking} from '../src/world/sites-walking.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt, setScablandsIronLine, getScablandsIronLine} from '../src/world/scablands-ground.js';

test('the inspection walks on each side of the spillway and the rail bridge carry a returning walker',()=>{
  const prior = getScablandsIronLine();
  setScablandsIronLine(true);
  try {
    const grid = createJobSolidGrid();
    installDamWalking(grid,{gateBroken:true});
    const walking = grid.walking;
    function bothWays(points) {
      for (let i=1;i<points.length;i++) {
        assert.ok(clearWalk(walking,points[i-1],points[i]) && clearWalk(walking,points[i],points[i-1]),
          'blocked walk at '+JSON.stringify(points[i]));
      }
    }
    for (const [from,to] of [[-64,22],[43,63]]) {
      const points = [];
      for (let offset=from;offset<=to;offset+=.25) {
        const x = IRON_DAM.x+offset, z = IRON_DAM.z-72;
        const y = walking.floorAt(x,z,IRON_DAM.y+55.25);
        assert.ok(y !== null && Math.abs(y-IRON_DAM.y-55.25)<.002,'the drawn inspection walk supports the feet');
        points.push({x,z,y:Math.max(y,scablandsSurfaceHeightAt(x,z))});
      }
      bothWays(points);
    }
    const points = [];
    for (let along=-15;along<=15;along+=.25) {
      const x=IRON_BRIDGE.x+along*Math.sin(IRON_BRIDGE.heading), z=IRON_BRIDGE.z+along*Math.cos(IRON_BRIDGE.heading);
      const support = walking.floorAt(x,z,IRON_BRIDGE.y);
      const floor = Math.max(support ?? -Infinity,ironBridgeDeckAt(x,z) ?? -Infinity);
      points.push({x,z,y:Math.max(floor,scablandsSurfaceHeightAt(x,z))});
    }
    bothWays(points);
  } finally {setScablandsIronLine(prior);}
});
