import assert from 'node:assert/strict';
import {Box3,DoubleSide,Raycaster,Vector3} from 'three';
import {syncHomeGround} from '../src/arena/modes/home-ground.js';
import {homeGroundOutline} from './home-ground-outlines.mjs';
import {HOME_WALK} from '../src/world/home-walk-outlines.js';
import {checkWalkOpening} from './town-walk-checks.mjs';
import {createJobSolidGrid, nearestFreeWalkPoint, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {newHome, homeSolids, buildInLand, pieceInLand, wellInLand, groundPoint} from '../src/world/open/home-rule.js';

export async function checkHomeWalking(duel) {
  const jambs = new Map(), bareFrames = new Map();
  // Read the actual jamb and wire geometry in local coordinates, independently
  // of the walking cutter. Measure front jambs at the sheet's drawing plane.
  const fresh = await homeGroundOutline(scene => {
    for (const kind of ['hut','shed','greenhouse','gate','coop']) {
      const model = scene.getObjectByName('home-'+kind).clone(true);
      model.position.set(0,0,0); model.rotation.set(0,0,0); model.updateMatrixWorld(true);
      if (['hut','shed','coop'].includes(kind)) {
        const frame = model.children[1];
        const front = kind==='coop' ? model.getObjectByName('home-coop-wire').geometry.attributes.position.getZ(0)
          : model.getObjectByName('front-left-jamb').position.z;
        frame.traverse(node => { if(node.isMesh) node.material.side=DoubleSide; });
        const edges = [-1,1].map(side => {
          const ray = new Raycaster(new Vector3(0,1,front),new Vector3(side,0,0));
          return ray.intersectObject(frame,true)[0].point.x;
        });
        bareFrames.set(kind,[...edges,front]);
      }
      if (kind === 'coop') {
        const points = model.getObjectByName('home-coop-wire').geometry.attributes.position;
        const xs = Array.from({length:points.count},(_,i)=>points.getX(i));
        jambs.set(kind,[Math.max(...xs.filter(x=>x<0)),Math.min(...xs.filter(x=>x>0)),points.getZ(0)]);
      } else {
        const left = new Box3().setFromObject(model.getObjectByName('front-left-jamb'),true);
        const right = new Box3().setFromObject(model.getObjectByName('front-right-jamb'),true);
        const front = model.getObjectByName('front-left-jamb').position.z;
        jambs.set(kind,[left.max.x,right.min.x,front]);
      }
    }
  });
  assert.deepEqual(Object.fromEntries(Object.entries(fresh).map(([id, rows]) => [id,rows.flat()])), HOME_WALK,
    'each installed Home Ground part matches a fresh cut of its drawn stage');
  const home = newHome('The Measure'), world = duel.state.arena.worldJob;
  const previous = world.solidGrid, previousOpen = world.open;
  const grid = createJobSolidGrid();
  world.solidGrid = grid;
  const place = (at,x,z) => ({x:at.x+x*Math.cos(at.heading)+z*Math.sin(at.heading),
    z:at.z-x*Math.sin(at.heading)+z*Math.cos(at.heading)});
  const nearby = at => grid.walking.near(at.x,at.z,at.x,at.z,10);
  const occupied = (at,radius=.05) => nearestFreeWalkPoint(grid.walking,{...at,y:ground(at.x,at.z)},radius) !== null;
  function install(state={}) {
    grid.setOpenSolids('home-ground',homeSolids(home,{heightAt:ground,gateOpen:state.gateOpen}));
    // Install through the same adapter the arena calls after an open-job step.
    world.open={world:{open:{home}},parts:{home:{on:true,...state}}};
    syncHomeGround(duel,world);
  }
  try {
    for (const turn of [0,1]) for (const [kind,finished] of jambs) {
      const stages = kind === 'gate' ? [4] : [2,3,4];
      for (const stage of stages) {
        const [left,right,front] = (stage===2 && bareFrames.get(kind)) || finished;
        const row = kind==='gate' ? {kind,i:5,j:5,axis:turn?'z':'x'} : {kind,i:5,j:5,turn,stage};
        home.pieces = kind==='gate'?[row]:[]; home.builds=kind==='gate'?[]:[row];
        install({gateOpen:true});
        const at = kind==='gate'?pieceInLand(row):buildInLand(row);
        checkWalkOpening(duel,'Home '+kind+' stage '+stage+' turn '+turn,place(at,left,front),place(at,right,front));
        if (kind==='gate') {
          install(); assert(occupied(at,.34),'closed gate stops a fighter');
          install({gateSwing:.5});
          const a=Math.PI*.45/2;
          assert(occupied(place(at,-3.7+2*Math.cos(a),2*Math.sin(a))), 'partly swung gate blocks where its left leaf stands');
        } else {
          const beside = place(at,stage===2?left-.04:-1.3,front);
          assert(occupied(beside,.12),kind+' has material beside the opening');
          if (stage === 4) assert(occupied(beside,.34),kind+' stops the full fighter radius beside the finished doorway');
        }
      }
    }
    // The fighter fits a two-metre doorway. Shared placement queries still
    // reserve 2.5 m, including when the candidate is a measured walking cell.
    const shed = {kind:'shed',i:5,j:5,turn:0,stage:4};
    home.pieces=[]; home.builds=[shed]; install();
    const [left,right,front] = jambs.get('shed');
    const door = place(buildInLand(shed),(left+right)/2,front);
    const feet = {...door,y:ground(door.x,door.z)};
    assert.equal(nearestFreeWalkPoint(grid.walking,feet,.34),null,'the fighter fits beneath the shed lintel');
    const lintel = pushOutOfSolids(feet.x,feet.z,.34,grid.walking,feet.y).hit;
    assert.equal(lintel?.ownerId,'home/shed/5/5','the shared 2.5 m placement rule sees the overhead shed');
    assert(lintel.minY-feet.y > 2 && lintel.minY-feet.y <= 2.5,'the shed opening exercises the 2–2.5 m interval');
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
    home.builds=[{...tank,stage:4}]; install();
    assert(nearby(well).some(s=>s.walkState==='tank-pipe'),'finished connected tank has the drawn pipe');
    home.well=null; home.builds=[];
    home.hens=[{name:'Henrietta',i:5,j:8}]; install();
    assert(!occupied(groundPoint(5,8),.34),'the walking grid leaves a hen passable');
    home.hens=[];
    const panel={kind:'panel',i:5,j:3,axis:'z',level:2}; home.pieces=[panel];
    const edge=pieceInLand(panel); install(); assert(occupied(edge,.34),'upright braced panel');
    panel.down=true; install(); assert(!occupied(edge,.34),'the fallen sheet and its brace lie below the ankles');
    home.pieces=[]; home.builds=[{kind:'tower',i:5,j:5,turn:1,stage:4,level:2}];
    install(); assert(nearby(at).some(s=>s.walkState==='tower2/4' && s.minY>ground(at.x,at.z)+2),
      'high roofs remain visible to raised digger reach');
    home.filter.plan=true;
    home.builds=[{kind:'filter',i:5,j:5,turn:0,stage:4}];
    install(); assert(nearby(at).some(s=>s.walkState==='filter/2'));
    home.filter.bags=2; home.filter.salt=true; home.filter.skin=0; install();
    assert(nearby(at).some(s=>s.walkState==='filter-sand/2'));
    assert(nearby(at).some(s=>s.walkState==='filter-salt'));
    const tap=groundPoint(10.5,10.5);
    home.filter.pipe=6;
    home.filter.route=[{i:10,j:10}];
    home.builds[0].stage=2; install();
    assert(nearby(tap).some(s=>s.walkState==='filter-tap'),'the drawn step-six tap survives losing upper filter stages');
    home.builds[0].stage=4;
    home.collection={target:'filter',where:'road'}; install();
    assert(!nearby(at).some(s=>s.walkState==='filter/2'),'the stolen settling tank disappears from walking');
  } finally { world.solidGrid=previous; world.open=previousOpen; }
}
