import {GLASSHOUSE_LAYOUT} from './looks/glasshouse-look.js';
import {SITES_PEOPLE} from './content/people-sites.js';
import {residentPose} from './site-rule.js';
import {STORY_FIGURES} from '../jobs/story-people.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';

const finch = SITES_PEOPLE.find(person=>person.id==='finch');
export function glasshouseCartPose(world, state, origin) {
  const home = GLASSHOUSE_LAYOUT.things.cart;
  let x=origin.x+home.x, z=origin.z+home.z, heading=home.heading;
  if (state && state.need!=='glasshouse/cart-axle') {
    const pose=residentPose(finch,world,state,STORY_FIGURES.finch.pace);
    if (pose.action==='push-cart') {
      heading=pose.yaw;
      x=pose.position.x+Math.sin(heading)*1.3;
      z=pose.position.z+Math.cos(heading)*1.3;
    }
  }
  return {x,z,y:scablandsSurfaceHeightAt(x,z),heading};
}
