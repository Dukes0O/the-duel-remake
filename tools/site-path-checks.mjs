import assert from 'node:assert/strict';
import {sweepObstacle} from '../src/collision.js';
import {FIGHTER_RULES} from '../src/onfoot.js';
import {FOOT_GRADE} from '../src/world/scablands-movers.js';
import {scablandsSurfaceHeightAt as surface} from '../src/world/scablands-ground.js';
import {canTalkFrom,canUseFrom} from '../src/world/jobs/steps/reach.js';
import {campPeople} from '../src/world/open/content/people-sites.js';
import {SITE_NEEDS} from '../src/world/open/content/needs.js';
import {siteSpot,residentStand} from '../src/world/open/site-rule.js';

const radius=FIGHTER_RULES.radius;
const body={halfWidth:radius,halfLength:radius,height:2};
export function clearWalk(grid,a,b) {
  return Math.abs(a.y-b.y)<=FOOT_GRADE*Math.hypot(a.x-b.x,a.z-b.z)+1e-7 &&
    !grid.near(a.x,a.z,b.x,b.z,radius).some(s=>sweepObstacle(a,b,s,0,body));
}
// Only add a cell that can be entered and left along the same edge. A nearby point across
// a sheet, or a step reachable by falling, cannot silently become an entrance.
export function walksFrom(grid,entry,origin,reach,floor=surface,supported=()=>true) {
  const queue=[entry], step=.5, seen=new Map();
  for(let i=0;i<queue.length;i++) {
    const here=queue[i];
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      const ix=Math.round((here.x-entry.x)/step)+dx, iz=Math.round((here.z-entry.z)/step)+dz;
      const key=ix+','+iz;
      if(seen.has(key)) continue;
      const x=entry.x+ix*step,z=entry.z+iz*step;
      if(Math.abs(x-origin.x)>reach || Math.abs(z-origin.z)>reach) continue;
      if (!supported(x,z)) continue;
      const point={x,z,y:floor(x,z)};
      if(clearWalk(grid,here,point) && clearWalk(grid,point,here)) {seen.set(key,point);queue.push(point);}
    }
  }
  return queue;
}
export function checkCampApproaches(grid,id,origin,seed,stage='camp') {
  const entry=siteSpot(id,seed,'car-stop'), points=walksFrom(grid,entry,origin,34);
  assert.ok(points.length>1,id+' road-side entry is free');
  const misses=[];
  const handTargets=new Set(SITE_NEEDS.filter(need=>need.site===id).flatMap(need=>need.targets??[]));
  if(id==='radio-hill') for(const name of ['hut','set','truck']) handTargets.add(name);
  if(id==='bus-ring') for(const name of ['pump','door','workbench']) handTargets.add(name);
  if(stage==='burned') {
    handTargets.clear();
    for(const name of ['stove','pump','tent'])handTargets.add(name);
  }
  for(const name of handTargets) {
    const target=siteSpot(id,seed,name);
    const cart=name==='cart' && grid.cartPosition?.();
    if(!points.some(p=>canUseFrom(p,cart?{position:cart,useSolidId:'glasshouse/cart'}:target,2.25,grid))) misses.push('hand '+name);
  }
  const stands=new Set();
  if(stage!=='burned') for(const person of campPeople(id)) for(const plan of Object.values(person.routine))
    for(const at of [plan.at,plan.around,...(plan.stops??[]).map(s=>s.at)].filter(Boolean)) stands.add(at[1]);
  for(const name of stands){
    const target=residentStand(id,seed,name);
    if(!points.some(p=>Math.hypot(p.x-target.x,p.z-target.z)<1 &&
      clearWalk(grid,p,target) && clearWalk(grid,target,p))) misses.push('stand '+name);
    if(!points.some(p=>canTalkFrom(p,target,2.5,grid))) misses.push('speech '+name);
  }
  assert.deepEqual(misses,[],id+'/'+seed+'/'+stage+' unreachable from car-stop and back');
  return stands.size+handTargets.size;
}

import {SHIPS_LADDERS,SHIPS_PLATES,SHIPS_LIGHTHOUSE,SHIPS} from '../src/world/ships-layout.js';
import {insideOutline} from '../src/world/deck-plates.js';
import {stepRoam} from '../src/world/open/roam-step.js';

export function checkOutpostApproaches(grid,post) {
  const gap=Math.hypot(post.x-post.faces.x,post.z-post.faces.z);
  const x=post.x+(post.faces.x-post.x)*post.reach/gap,z=post.z+(post.faces.z-post.z)*post.reach/gap;
  const floor = (x,z) => Math.max(surface(x,z), grid.floorAt?.(x,z,post.base+2) ?? -Infinity);
  const queue=walksFrom(grid,{x,z,y:floor(x,z)},post,post.reach+3,floor);
  for(const person of post.people){

    for(const p of [person.home,person.aside,...person.wander??[]].filter(Boolean))
      assert.ok(queue.some(q=>Math.abs(q.y-p.y)<.36 && Math.hypot(q.x-p.x,q.z-p.z)<=1 && canTalkFrom(q,p,1.1,grid)),post.id+' route to '+person.who);
  }
}

export function checkShipApproaches(grid) {
  const reports=[];
  for(const structure of [...SHIPS.map(s=>'whites-'+s.id),'whites-lighthouse']){
    const ladders=SHIPS_LADDERS.filter(l=>l.structure===structure);
    let level='ground',prior;
    for(const ladder of ladders){
      const floor=SHIPS_PLATES.find(p=>p.id===level);
      const y=floor?.y??surface(ladder.foot.x,ladder.foot.z);
      const base=floor??(structure==='whites-lighthouse'?SHIPS_LIGHTHOUSE:SHIPS.find(s=>'whites-'+s.id===structure));
      const gap=Math.hypot(ladder.foot.x-base.x,ladder.foot.z-base.z);
      const x=prior?.x??ladder.foot.x+6*(ladder.foot.x-base.x)/gap;
      const z=prior?.z??ladder.foot.z+6*(ladder.foot.z-base.z)/gap;
      const from={x,z,y:floor?.y??surface(x,z)};
      const points=walksFrom(grid,from,ladder.foot,floor?34:15,
        floor?()=>floor.y:surface,floor?(x,z)=>insideOutline(floor.outline,x,z):()=>true);
      const climb=(point,plate)=>stepRoam({}, {plate}, {open:{deckTown:true},onFoot:true,interact:true,fighter:point,walkingGrid:grid}).events;
      const start=points.find(p=>Math.hypot(p.x-ladder.foot.x,p.z-ladder.foot.z)<=ladder.radius &&
        climb(p,level==='ground'?null:level).some(e=>e.type==='climbed'&&e.ladderId===ladder.id));
      const top={...ladder.top,y:SHIPS_PLATES.find(p=>p.id===ladder.to).y};
      const foot={...ladder.foot,y};
      if(!start) reports.push(ladder.id+' approach');
      if(!clearWalk(grid,top,top)) reports.push(ladder.id+' top inside solid');
      if(!clearWalk(grid,foot,foot)) reports.push(ladder.id+' foot inside solid');
      if(!climb(top,ladder.to).some(e=>e.type==='climbedDown'&&e.ladderId===ladder.id)) reports.push(ladder.id+' down');
      prior=top;level=ladder.to;
    }
  }
  assert.deepEqual(reports,[],'ship ladders must be reached and left through the measured geometry');
}
