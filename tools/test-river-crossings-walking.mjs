import assert from 'node:assert/strict';
import test from 'node:test';
import {createFighter,stepFighter} from '../src/onfoot.js';
import {stepMover,FOOT_GRADE} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as surface} from '../src/world/scablands-ground.js';
import {RIVER,RIVER_LAND,stepsWayFor,riverDepthAt,riverGorgeDepthAt} from '../src/world/scablands-regions.js';
import {createCrossings} from '../src/world/scablands-draw.js';
import {newWorld} from '../src/world/open/open-record.js';
import {NIGHT_5_PLACES,night5Job} from '../src/world/jobs/night-5.js';
import {canTalkFrom,canUseFrom} from '../src/world/jobs/steps/reach.js';
import {clearWalk} from './site-path-checks.mjs';
import {Duel} from '../src/game.js';
import {LAND} from '../src/world/scablands-names.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {createJobSolidGrid,createSolidGrid,SOLID_GRID} from '../src/world/scablands-solids.js';

const places = ['girder-bridge','the-pipe','the-steps'];
const counts = [5,12,4];
const carRow = (id,row) => row.id.startsWith(id+'-');
function outing(enabled) {
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'story-choices':enabled}});
  duel.state.wastelandGateDiscovered = true;
  const job = enabled ? openRoamJob({},29) : {id:'crossings-drive',steps:[{kind:'roam'}]};
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  return duel;
}

test('both walking grids use the drawn crossings independently of the 21 vehicle rows', () => {
  const grid = outing(true).state.arena.worldJob.solidGrid;
  const bare = createJobSolidGrid(createSolidGrid([]));
  bare.enableWalking();
  const off = outing(false);
  const released = off.state.arena.worldJob.solidGrid ?? off.course.solidGrid ?? SOLID_GRID;
  assert.equal(released.walking,undefined);
  for(const [i,id] of places.entries()) {
    const {x,z} = LAND.at(id), bounds = [x-110,z-110,x+110,z+110,0];
    const original = SOLID_GRID.near(...bounds).filter(row=>carRow(id,row));
    assert.equal(original.length,counts[i]);
    for(const cars of [grid,released]) assert.deepEqual(cars.near(...bounds).filter(row=>carRow(id,row)),original);
    for(const walker of [grid.walking,grid.movers.walking,bare.walking]) {
      const rows = walker.near(...bounds);
      assert.ok(!rows.some(row=>carRow(id,row)),id+' still returns vehicle solids to walkers');
      assert.ok(rows.some(row=>row.ownerId===id),id+' has fitted walking collision');
    }
  }
});

const plain = (x,z) => surface(x,z)+riverDepthAt(x,z);
const bed = (x,z) => plain(x,z)-riverGorgeDepthAt(x,z);
const art = createCrossings({plainAt:plain});
function crossingPoint(mesh,across,along,floor) {
  const {x:cx,z:cz} = mesh.position, h = mesh.rotation.y;
  const x = cx+across*Math.cos(h)+along*Math.sin(h), z = cz-across*Math.sin(h)+along*Math.cos(h);
  return {x,z,y:floor ? floor(x,z) : mesh.position.y-Math.tan(mesh.rotation.x)*along};
}
function travelPath(duel,points,blocked = false) {
  const grid = duel.state.arena.worldJob.solidGrid, start = points[0];
  const fighter = createFighter(duel.course,duel.state,{...duel.course.nearest(start.x,start.z),height:start.y});
  let mover = start;
  for (const end of points.slice(1)) {
    for (const name of ['fighter','foot mover']) {
      const from = name==='fighter' ? fighter : mover;
      const dx=end.x-from.x, dz=end.z-from.z, length=Math.hypot(dx,dz), stride=name==='fighter' ? .0375 : .05;
      const heading=Math.atan2(dx,dz), ux=dx/length, uz=dz/length;
      for (let tick=0;tick<Math.ceil(length/stride);tick++) {
        if (name==='fighter') {
          fighter.yaw = heading;
          stepFighter(duel.course,duel.state,fighter,{forward:true});
        } else mover = stepMover(mover,{x:mover.x+ux*stride,z:mover.z+uz*stride},
          {grade:FOOT_GRADE,grid:grid.movers,radius:.34,height:mover.y});
      }
      const p=name==='fighter' ? fighter : mover, gap=Math.hypot(p.x-end.x,p.z-end.z);
      assert.ok(blocked ? gap>.4 && gap<=length+.05 : gap<.12,name+' ended '+gap.toFixed(2)+' m from target on a '+length.toFixed(2)+' m leg');
      if (!blocked) assert.ok(Math.abs(p.y-end.y)<.10,name+' stood at '+p.y+' instead of '+end.y);
    }
  }
}
const travel = (duel,start,end,blocked) => travelPath(duel,[start,end],blocked);

for(const {mesh,crossing} of art.made) test(crossing.name+' deck, bed and piers work independently in both directions', () => {
  const duel=outing(true), grid=duel.state.arena.worldJob.solidGrid.walking;
  const point=(u,v,floor)=>crossingPoint(mesh,u,v,floor);
  for(const dir of [-1,1]) {
    // Start on the plain at one end, meet the drawn slope at midspan and leave it at the other bank.
    const bank1=point(0,-90*dir,surface), mid=point(0,0), bank2=point(0,90*dir,surface);
    travelPath(duel,[bank1,mid,bank2]);
    travel(duel,point(-12*dir,-20,bed),point(12*dir,-20,bed));
    travel(duel,point(-9*dir,0,bed),point(0,0,bed),true);
  }
  const underLip = point(0,-77,bed);
  assert.ok(!clearWalk(grid,underLip,underLip),'the narrowing underside meets a walker on the rising bed');
  if(crossing.kind==='bridge') {
    assert.ok(!canUseFrom(point(6.1,0),point(8.8,0),3,grid),'upright blocks a hand line');
    assert.ok(canUseFrom(point(6.1,5.5),point(8.8,5.5),3,grid),'open truss bay clears a hand line');
    travel(duel,point(4,10),point(7,10),true); // the 35 cm timber kerb
    const at = p=>({...p,y:grid.crossingGroundAt(p.x,p.z,p.y) ?? surface(p.x,p.z)});
    const night = night5Job(29,{world:newWorld({seed:29,night:5,embers:2})});
    const stage = id => night.steps.find(s=>s.id===id).chapterStage;
    const meeting = stage('bridge-talk'), parley = stage('furnace-arrives');
    const centre=at(NIGHT_5_PLACES.bridgeside.position),clinker=at(meeting.positions[0].position);
    const listener=at(meeting.footStart);
    for (const p of [clinker,listener,at(parley.footStart)]) assert.ok(clearWalk(grid,p,p),'authored bridge pose is free');
    assert.ok(clearWalk(grid,centre,listener) && clearWalk(grid,listener,centre));
    assert.ok(canTalkFrom(listener,clinker,6,grid),'authored listener can speak to Clinker');
    const smoke = stage('smoke-walks').positions[0], path=[smoke.position,...smoke.path].map(at);
    for(let i=1;i<path.length;i++) assert.ok(clearWalk(grid,path[i-1],path[i]) && clearWalk(grid,path[i],path[i-1]),'Old Smoke’s parley walk');
    assert.ok(canTalkFrom(at(parley.footStart),at(NIGHT_5_PLACES.smokeStops),7,grid),'parley listener has a clear line');
    const route=['girder-bed-approach','girder-bed-passage','girder-bed-exit'].map(id=>LAND.at(id));
    for (let i=1;i<route.length;i++) {
      const a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5);
      let last={...a,y:bed(a.x,a.z)};
      for(let j=1;j<=n;j++) {
        const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n,p={x,z,y:bed(x,z)};
        assert.ok(clearWalk(grid,last,p) && clearWalk(grid,p,last),'the authored ember route clears the piers both ways');
        last=p;
      }
    }
  } else {
    travel(duel,point(2,0),point(3.8,0)); // actual deck edge extends past the vehicle terrain
    travel(duel,point(9,-86,bed),point(6.4,-86,bed),true);
    for (const [along,clear] of [[-82,false],[-80,true]])
      assert.equal(canUseFrom(point(5.15,along-.3),point(5.15,along+.3),1,grid),clear,
        'the raised flange protrudes beyond the barrel');
    const near=point(6.4,-13,bed);
    assert.ok(!clearWalk(grid,near,near),'pipeline post at bed level');
  }
});

test('the Steps lane connects both banks past every stone stack and painted end post', () => {
  const duel=outing(true),grid=duel.state.arena.worldJob.solidGrid.walking;
  const way=stepsWayFor(RIVER_LAND);
  const at=(across,side)=>{
    const x=way.x+way.nx*across+way.tx*side,z=way.z+way.nz*across+way.tz*side;
    return {x,z,y:surface(x,z)};
  };
  // Cross the two steepest ledges diagonally within the painted lane, keeping the normal foot grade.
  const route=[[-104,0],[-66,-1.4],[-62,1.4],[0,0],[62,-1.4],[66,1.4],[104,0]].map(([v,u])=>at(v,u));
  travelPath(duel,[...route,...route.slice(0,-1).reverse()]);
  for(const side of [-1,1]) {
    for(const across of [-88,88]) {
      const post=at(across,side*3.5);
      assert.ok(!clearWalk(grid,post,post),'solid painted end post');
    }
    const reach=RIVER.rampLipHalfWidth+10;
    for(let v=-reach+8;v<reach;v+=16) {
      const stack=at(v,side*3.4), near=at(v,side*2);
      assert.ok(!clearWalk(grid,stack,stack),'stone stack at '+v);
      assert.ok(clearWalk(grid,at(v,0),near) && clearWalk(grid,near,at(v,0)),'both-way approach to stack at '+v);
    }
    travel(duel,at(2,0),at(2,3.4*side),true);
  }
});
