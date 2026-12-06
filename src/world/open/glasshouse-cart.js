import {GLASSHOUSE_LAYOUT} from './looks/glasshouse-look.js';
import {scablandsSurfaceHeightAt as ground} from '../scablands-ground.js';
import {sweepObstacle} from '../../collision.js';
import {residentPose} from './site-rule.js';
import {SITES_PEOPLE} from './content/people-sites.js';
import {STORY_FIGURES} from '../jobs/story-people.js';

const finch=SITES_PEOPLE.find(row=>row.id==='finch');

// The tiller and wheels follow one rigid pose. Stop beside the trough and the
// row end, leaving enough space beside the frames to steer the loaded cart.
const stops = [[9.2,-6.2,4],[5,-5.45,5],[2.7,-2.1,8],[5,-5.45,0]];
const speed = .78;
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const angle = a => Math.atan2(Math.sin(a),Math.cos(a));
export const cartHandle = cart => {
  const x=cart.x+1.8*Math.sin(cart.heading),z=cart.z+1.8*Math.cos(cart.heading);
  return {x,z,y:ground(x,z)};
};
export function glasshouseCartPose(world, state, origin, live) {
  if (live) return live;
  const home=GLASSHOUSE_LAYOUT.things.cart;
  let x=origin.x+home.x,z=origin.z+home.z,heading=home.heading;
  // An outing with walking solids switched off retains its clock-driven drawing.
  if(live===undefined && state && state.need!=='glasshouse/cart-axle'){
    const pose=residentPose(finch,world,state,STORY_FIGURES.finch.pace);
    if(pose.action==='push-cart'){
      heading=pose.yaw;x=pose.position.x+Math.sin(heading)*1.3;z=pose.position.z+Math.cos(heading)*1.3;
    }
  }
  return {x,z,y:ground(x,z),heading};
}
export function rollGlasshouseCart(cart, origin, dt, grid, profile) {
  if (cart.wait>0) return {...cart,wait:Math.max(0,cart.wait-dt)};
  const index=cart.next??1,[dx,dz,wait]=stops[index],goal={x:origin.x+dx,z:origin.z+dz};
  const distance=gap(cart,goal);
  if(distance<.005)return {...cart,next:(index+1)%stops.length,wait};
  const direction=Math.atan2(goal.x-cart.x,goal.z-cart.z);
  // Finch can push or pull the tiller. Reverse the wheels on the return leg.
  let turn=angle(direction-cart.heading);
  if(Math.abs(turn)>Math.PI/2)turn=angle(turn+Math.PI);
  const delta=Math.max(-dt*.34,Math.min(dt*.34,turn));
  const share=Math.min(1,speed*dt/distance);
  const x=cart.x+(goal.x-cart.x)*share,z=cart.z+(goal.z-cart.z)*share;
  const next={...cart,x,z,y:ground(x,z),heading:cart.heading+delta};
  const a=cartHandle(cart),b=cartHandle(next),margin=1.55*Math.abs(delta);
  const collision=(from,to,pad,yaw,body)=>grid.near(from.x,from.z,to.x,to.z,pad).some(s=>
    s.ownerId!=='glasshouse/cart' && s.id!=='finch' && sweepObstacle(from,to,s,yaw,body));
  if(collision(cart,next,1.6+margin,cart.heading,{halfWidth:.686+margin,halfLength:1.38+margin,height:1.232}) ||
     collision(a,b,profile.radius,0,{halfWidth:profile.radius,halfLength:profile.radius,height:profile.height}))return cart;
  return next;
}
