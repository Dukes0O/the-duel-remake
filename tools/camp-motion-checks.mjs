import assert from 'node:assert/strict';
import {sweepObstacle} from '../src/collision.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt as ground} from '../src/world/scablands-ground.js';
import {installCampWalking} from '../src/world/sites-walking.js';
import {stepSitePeople} from '../src/world/site-people.js';
import {campPeople} from '../src/world/open/content/people-sites.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {sitePosition, siteClearings,residentStand,siteSpot} from '../src/world/open/site-rule.js';
import {glasshouseCartPose,cartHandle} from '../src/world/open/glasshouse-cart.js';
import {STORY_FIGURES} from '../src/world/jobs/story-people.js';

export function campMotion(id, seed, stage='camp') {
  const world=sampleWorld('first-night');
  world.open.landSeed=seed;
  const origin=sitePosition(id,seed),grid=createJobSolidGrid(), state={marketSites:true,partOfDay:'day',routineTime:0};
  const job={solidGrid:grid,definition:{},open:{world,parts:{sites:state}}};
  grid.siteClearings=siteClearings(world);
  installCampWalking(grid,job,id,origin,stage);
  const previous=new Map(), residents=campPeople(id);
  const visited=new Map();
  for(const person of residents) for(const [phase,plan] of Object.entries(person.routine)) {
    if(person.id==='finch' && phase==='day')continue;
    for(const at of [plan.at,plan.around,...(plan.stops??[]).map(stop=>stop.at)].filter(Boolean)){
      visited.set([person.id,phase,at[1]].join('/'),{point:residentStand(id,seed,at[1]),range:plan.radius??.5,near:Infinity});
    }
  }
  let cart, firstCart, range=0,returned=false;
  const deliveries=new Set();
  for(let i=0;i<1260;i++){
    const dt=.25;
    state.routineTime=i*dt;
    state.partOfDay=i<780?'day':i<1020?'dusk':'dark';
    stepSitePeople(job,origin,true,dt,{camps:true});
    for(const row of residents){
      const point=grid.walking.personPosition(row.id);
      assert.ok(point,row.id+' is installed');
      const from=previous.get(row.id)??point,profile=STORY_FIGURES[row.figure],r=profile.radius;
      assert.ok(Math.hypot(point.x-from.x,point.z-from.z)<=profile.pace*dt+.001,row.id+' stays within one walking step');
      const hit=grid.walking.near(from.x,from.z,point.x,point.z,r).find(s=>s.kind!=='person' &&
        sweepObstacle(s.ownerId==='glasshouse/cart'?point:from,point,s,0,{halfWidth:r,halfLength:r,height:profile.height}));
      assert.ok(!hit,row.id+' swept into '+hit?.id+' at '+state.routineTime);
      for(const [key,goal] of visited)if(key.startsWith(row.id+'/'+state.partOfDay+'/'))
        goal.near=Math.min(goal.near,Math.hypot(point.x-goal.point.x,point.z-goal.point.z));
      previous.set(row.id,{x:point.x,y:point.y,z:point.z});
    }
    if(id!=='glasshouse')continue;
    const pose=glasshouseCartPose(world,state,origin,job.campCart);
    const from=cart??pose;
    assert.ok(Math.hypot(from.x-pose.x,from.z-pose.z)<=1.5*dt+.001,'the water cart moves continuously');
    const turn=Math.atan2(Math.sin(pose.heading-from.heading),Math.cos(pose.heading-from.heading));
    assert.ok(Math.abs(turn)<=dt*1.2+.001,'the water cart turns continuously');
    const solids=grid.walking.near(from.x,from.z,pose.x,pose.z,1.6);
    const hit=solids.find(s=>s.ownerId!=='glasshouse/cart'&&s.kind!=='person' &&
      sweepObstacle({...from,y:ground(from.x,from.z)},pose,s,pose.heading,{halfWidth:.686,halfLength:1.38,height:1.232}));
    assert.ok(!hit,'water cart swept into '+hit?.id+' at '+state.routineTime);
    if(state.partOfDay==='day'){
      const finch=grid.walking.personPosition('finch'), grip=cartHandle(pose);
      assert.ok(Math.hypot(finch.x-grip.x,finch.z-grip.z)<.04,'Finch stays at the drawn moving cart');
      for(const name of ['pump','row-end']){
        const point=siteSpot(id,seed,name);
        if(Math.hypot(pose.x-point.x,pose.z-point.z)<2.5)deliveries.add(name);
      }
    }
    firstCart??=pose;
    if(range>3 && Math.hypot(pose.x-firstCart.x,pose.z-firstCart.z)<.05)returned=true;
    range=Math.max(range,Math.hypot(pose.x-firstCart.x,pose.z-firstCart.z));
    cart={...pose};
  }
  for(const [key,goal] of visited)assert.ok(goal.near<=goal.range,key+' nearest approach was '+goal.near.toFixed(2)+' m');
  if(cart) {
    assert.deepEqual([...deliveries].sort(),['pump','row-end']);
    assert.ok(returned,'the loaded cart made its return to the trough');
  }
}

export function campStages(id,seed,check) {
  const world=sampleWorld('first-night');world.open.landSeed=seed;
  const at=sitePosition(id,seed),grid=createJobSolidGrid(),job={open:{world,parts:{sites:{}}}};
  grid.siteClearings=siteClearings(world);
  for(const stage of id==='glasshouse'?['camp','burned']:id==='radio-hill'?['camp','second-set']:['camp']){
    installCampWalking(grid,job,id,at,stage);
    check(grid.walking,id,at,seed,stage,grid,world);
  }
}
