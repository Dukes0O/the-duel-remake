import {campWaypoint,clearCampStep} from './camp-route.js';
import {nearestFreeWalkPoint} from './scablands-solids.js';
import {STORY_FIGURES} from './jobs/story-people.js';
import {followRoutine} from './open/routine-rule.js';
import {residentPose,residentStand,siteSpot} from './open/site-rule.js';
import {cartHandle,glasshouseCartPose,rollGlasshouseCart} from './open/glasshouse-cart.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function advanceCampCast(job,site,origin,people,dt) {
  const {world,parts}=job.open,state=parts.sites,grid=job.solidGrid.walking;
  const fixed={near:(...args)=>grid.near(...args).filter(s=>s.kind!=='person')};
  job.campCast??=new Map();
  const budget={left:48};
  if(site==='glasshouse')job.campCart??={...glasshouseCartPose(world,state,origin,null),wait:4};
  const frozen=job.campTimes?.get(site)===state.routineTime;
  (job.campTimes??=new Map()).set(site,state.routineTime);
  return people.map(row=>{
    const profile=STORY_FIGURES[row.figure],pose=residentPose(row,world,state,profile.pace,true);
    const cartWork=row.id==='finch' && state.need!=='glasshouse/cart-axle' && (state.partOfDay??'day')==='day' &&
      (state.site!=='glasshouse' || world.ledger.marks.includes('open/met/glasshouse'));
    let target=cartWork ? cartHandle(job.campCart) : pose.goal??pose.position;
    let actor=job.campCast.get(row.id);
    if(!actor) {
      const initial=cartWork?target:pose.position;
      const clear=nearestFreeWalkPoint(fixed,initial,profile.radius,row.id);
      actor={id:row.id,radius:profile.radius,height:profile.height,position:clear===undefined?siteSpot(site,world.open.landSeed,'car-stop'):clear??initial,yaw:pose.yaw,distance:0,action:pose.action};
    }
    if(pose.track && !cartWork) {
      const phase=row.routine[state.partOfDay] ? state.partOfDay : 'day';
      const plan=row.routine[phase];
      if (actor.track?.phase!==phase) actor.track={phase,index:0,wait:0};
      const track=actor.track;
      const stop=plan.stops[track.index];
      target=residentStand(site,world.open.landSeed,stop.at[1]);
      if(gap(actor.position,target)<.05) {
        pose.action=stop.action??'stand';
        if(!frozen)track.wait+=dt;
        if(track.wait>=stop.seconds){
          track.index=(track.index+1)%plan.stops.length;track.wait=0;
          target=residentStand(site,world.open.landSeed,plan.stops[track.index].at[1]);
        }
      } else {
        const prior=plan.stops[(track.index+plan.stops.length-1)%plan.stops.length];
        pose.action=prior.move??plan.action;
      }
    } else actor.track=null;
    const yielded=job.solidGrid.walkPose(row.id);
    if(!frozen && !yielded && dt>0){
      if(cartWork && gap(actor.position,target)<.04) {
        const next=rollGlasshouseCart(job.campCart,origin,dt,grid,profile);
        const to=cartHandle(next),distance=gap(actor.position,to);
        actor={...actor,position:to,yaw:Math.atan2(next.x-to.x,next.z-to.z),distance:actor.distance+distance,
          action:distance>.001?'push-cart':'stand'};
        job.campCart=next;
      } else {
        const goal=campWaypoint(actor,target,fixed,origin,profile,budget);
        const moved=followRoutine(actor,{...goal,yaw:pose.yaw,task:pose.action,travelTask:pose.action==='carry-frame'?'carry-frame':'walk'},dt,
          {pace:profile.pace,radius:profile.radius,grid:{walking:fixed}});
        actor=clearCampStep(fixed,actor.position,moved.position,profile)?moved:
          {...actor,route:null,task:'stand'};
        actor.action=actor.task;
      }
    }
    job.campCast.set(row.id,actor);
    return actor;
  });
}
