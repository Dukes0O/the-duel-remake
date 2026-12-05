import {sweepObstacle} from '../collision.js';
import {scablandsSurfaceHeightAt as ground} from './scablands-ground.js';
import {FOOT_GRADE} from './scablands-movers.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
export function clearCampStep(grid,a,b,profile) {
  const r=profile.radius;
  return Math.abs(a.y-b.y)<=FOOT_GRADE*gap(a,b)+.00001 &&
    !grid.near(a.x,a.z,b.x,b.z,r).some(s=>sweepObstacle(a,b,s,0,{halfWidth:r,halfLength:r,height:profile.height}));
}

// Half-metre nodes aligned to the site include the Radio Hill door's centre.
// Every link uses this resident's actual shoulders. Yield between expansions
// so the first visit never constructs the entire camp grid on a game tick.
function* campRoute(grid,origin,from,goal,profile) {
  const open=[],cost=new Map(),closed=new Set(),step=.5;
  const point=(x,z)=>({x,z,y:ground(x,z)});
  const offer=(at,parent,d)=>{
    const key=at.x+','+at.z;
    if(closed.has(key) || (cost.get(key)??Infinity)<=d) return;
    cost.set(key,d);
    const h=gap(at,goal);open.push({at,parent,key,d,h,score:d+h});
  };
  const sx=origin.x+Math.round((from.x-origin.x)/step)*step,sz=origin.z+Math.round((from.z-origin.z)/step)*step;
  for(const [dx,dz] of [[0,0],...offsets]){
    const at=point(sx+dx*step,sz+dz*step);
    if(clearCampStep(grid,from,at,profile)) offer(at,null,gap(from,at));
  }
  let best;
  while(open.length){
    yield;
    let pick=0;
    for(let i=1;i<open.length;i++) if(open[i].score<open[pick].score)pick=i;
    const [node]=open.splice(pick,1);
    if(closed.has(node.key))continue;
    closed.add(node.key);
    if(!best || node.h<best.h)best=node;
    if(node.h<3 && clearCampStep(grid,node.at,goal,profile)){best={at:goal,parent:node};break;}
    for(const [dx,dz] of offsets){
      const at=point(node.at.x+dx*step,node.at.z+dz*step);
      if(Math.abs(at.x-origin.x)>22 || Math.abs(at.z-origin.z)>24 || closed.has(at.x+','+at.z))continue;
      if(clearCampStep(grid,node.at,at,profile))offer(at,node,node.d+gap(node.at,at));
    }
  }
  const path=[];
  for(let n=best;n;n=n.parent)path.push(n.at);
  return path.reverse();
}

export function campWaypoint(actor,goal,grid,origin,profile,budget) {
  const from=actor.position;
  if(clearCampStep(grid,from,goal,profile)){actor.route=null;return goal;}
  if(!actor.route || gap(actor.route.goal,goal)>.4)
    actor.route={goal,search:campRoute(grid,origin,from,goal,profile)};
  const route=actor.route;
  while(route.search && budget.left>0){
    budget.left--;
    const next=route.search.next();
    if(next.done){route.search=null;route.path=next.value;}
  }
  if(!route.path) return from;
  while(route.path.length && gap(from,route.path[0])<.025)route.path.shift();
  const waypoint=route.path[0];
  if(waypoint && !clearCampStep(grid,from,waypoint,profile)) {
    actor.route=null;
    return from;
  }
  return waypoint??from;
}
