import assert from 'node:assert/strict';
import {installHomeWalking} from '#scablands-story';
import {homeGroundOutline} from './home-ground-outlines.mjs';
import {HOME_WALK} from '../src/world/home-walk-outlines.js';
import {checkWalkOpening} from './town-walk-checks.mjs';
import {createJobSolidGrid, nearestFreeWalkPoint} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {HOME_BUILDS} from '../src/world/open/content/home-ground.js';
import {newHome, homeSolids, buildInLand, pieceInLand, wellInLand} from '../src/world/open/home-rule.js';

export async function checkHomeWalking(duel) {
  const fresh = await homeGroundOutline();
  assert.deepEqual(Object.fromEntries(Object.entries(fresh).map(([id, rows]) => [id,rows.flat()])), HOME_WALK,
    'each installed Home Ground part matches a fresh cut of its drawn stage');
  const home = newHome('The Measure'), world = duel.state.arena.worldJob;
  const previous = world.solidGrid;
  const grid = createJobSolidGrid();
  world.solidGrid = grid;
  const place = (at,x,z) => ({x:at.x+x*Math.cos(at.heading)+z*Math.sin(at.heading),
    z:at.z-x*Math.sin(at.heading)+z*Math.cos(at.heading)});
  const nearby = at => grid.walking.near(at.x,at.z,at.x,at.z,10);
  const occupied = (at,radius=.05) => !!nearestFreeWalkPoint(grid.walking,{...at,y:ground(at.x,at.z)},radius);
  function install(state={}) {
    grid.setOpenSolids('home-ground',homeSolids(home,{heightAt:ground,gateOpen:state.gateOpen}));
    installHomeWalking(grid,home,state);
  }
  try {
    for (const turn of [0,1]) for (const [kind,width] of [['hut',1.4],['shed',1.4],['coop',1.3],['greenhouse',1.33],['gate',7.4]]) {
      const row = kind==='gate' ? {kind,i:5,j:5,axis:turn?'z':'x'} : {kind,i:5,j:5,turn,stage:4};
      home.pieces = kind==='gate'?[row]:[]; home.builds=kind==='gate'?[]:[row];
      install({gateOpen:true});
      const at = kind==='gate'?pieceInLand(row):buildInLand(row), front=HOME_BUILDS[kind]?.depth??0;
      checkWalkOpening(duel,'Home '+kind+' '+turn,place(at,-width/2,front),place(at,width/2,front));
      if (kind==='gate') {
        install(); assert(occupied(at,.34),'closed gate stops a fighter');
        install({gateSwing:.5});
        const a=Math.PI*.45/2;
        assert(occupied(place(at,-3.7+2*Math.cos(a),2*Math.sin(a))), 'partly swung gate blocks where its left leaf stands');
      } else {
        assert(occupied(place(at,-1.3,front),.34),kind+' has solid wall or wire beside the opening');
      }
    }
    home.pieces=[];
    const tank={kind:'tank',turn:1,i:6,j:5,stage:0,level:1};
    home.builds=[tank]; const at=buildInLand(tank);
    for(let stage=0;stage<=4;stage++) {
      tank.stage=stage; install();
      assert.equal(occupied(at),stage>=3,'the drum fills the centre only when raised');
      assert.equal(occupied(place(at,.6,.6),.18),stage>=2,'the four legs stand at stage two');
      if(stage===2) assert(grid.near(at.x,at.z,at.x,at.z,.01).some(s=>s.id.endsWith('/tank')),
        'vehicles still see the original hull between the stand legs');
    }
    tank.stage=2; install({outline:{piece:tank,progress:.8}});
    assert(occupied(at),'the new drum stops feet while the builder is raising it');
    install(); assert(!occupied(at),'an abandoned hammer stroke leaves the centre free');
    home.builds=[]; home.well={i:8,j:8,pump:false}; const well=wellInLand(home.well);
    install(); assert(!occupied(well,.34));
    home.well.pump=true; install(); assert(occupied(well,.34),'the fitted hand pump stops the walker');
    home.well=null;
    const panel={kind:'panel',i:5,j:3,axis:'z',level:2}; home.pieces=[panel];
    const edge=pieceInLand(panel); install(); assert(occupied(edge,.34),'upright braced panel');
    panel.down=true; install(); assert(!occupied(edge,.34),'the fallen sheet and its brace lie below the ankles');
    home.pieces=[]; home.builds=[{kind:'tower',i:5,j:5,turn:1,stage:4,level:2}];
    install(); assert(nearby(at).some(s=>s.walkState==='tower2/4' && s.minY>ground(at.x,at.z)+2),
      'high roofs remain visible to raised digger reach');
    home.filter.plan=true;
    home.builds=[{kind:'filter',i:5,j:5,turn:0,stage:4}];
    install(); assert(nearby(at).some(s=>s.walkState==='filter/2'));
    home.collection={target:'filter',where:'road'}; install();
    assert(!nearby(at).some(s=>s.walkState==='filter/2'),'the stolen settling tank disappears from walking');
  } finally { world.solidGrid=previous; }
}
