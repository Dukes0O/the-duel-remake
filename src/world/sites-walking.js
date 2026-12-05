import {siteWalkData} from '#sites-walk-data';
import {createSolidGrid} from './scablands-solids.js';
import {scablandsSurfaceHeightAt as heightAt} from './scablands-ground.js';
import {IRON_BRIDGE, IRON_DAM} from './iron-line-layout.js';
import {SHIPS, SHIPS_LIGHTHOUSE, SHIPS_LOCKUP, SHIPS_BOAT_START, SHIPS_BOAT_HOME} from './ships-layout.js';
import {OUTPOST_FENCE} from '../town/content/outposts-world.js';
import {landSite} from './open/content/sites.js';
import {LAND} from './scablands-names.js';
import {glasshouseCartPose} from './open/glasshouse-cart.js';

function placed(family, key, at, {heading = 0, scaleX = 1, owner = key} = {}) {
  const packed = siteWalkData[family]?.[key];
  if (!packed) throw Error('Missing prepared walking geometry for ' + key);
  const cells = [], c = Math.cos(heading), s = Math.sin(heading);
  for (let i = 0; i < packed.length; i += 6) {
    const [x0,y0,z0,x1,y1,z1] = packed.slice(i,i+6);
    const x = (x0+x1)*scaleX/2000, z = (z0+z1)/2000;
    const minY = at.y+y0/1000, maxY = at.y+y1/1000;
    cells.push({id:'site-walk/'+owner+'/'+i/6,ownerId:owner,kind:'walk-cell',shape:'box',heading,
      x:at.x+c*x+s*z,z:at.z-s*x+c*z,halfX:Math.max(.001,(x1-x0)*scaleX/2000),
      halfZ:Math.max(.001,(z1-z0)/2000),y:minY,minY,maxY,height:maxY-minY,verticalClearance:true});
  }
  return cells;
}

export function installOutpostWalking(grid,layout) {
  const cells = [];
  for (const post of layout.outposts) {
    cells.push(...placed('outposts','outpost/'+post.id,{...post,y:post.base},{heading:post.heading}));
    for (const piece of post.fence) cells.push(...placed('outposts','outpost/fence',{...piece,y:piece.base},
      {heading:piece.heading,scaleX:piece.length/OUTPOST_FENCE.length,owner:'outpost/'+piece.id}));
  }
  grid.setOpenWalking('town-outposts',createSolidGrid(cells,null,3));
}

export function installDamWalking(grid,{gateBroken}) {
  const keys = ['dam','portal',gateBroken?'gate-broken':'gate-whole','bridge'];
  const cells = keys.flatMap(key=>placed('iron',key,key==='bridge'?IRON_BRIDGE:IRON_DAM));
  grid.setOpenWalking('iron-line',createSolidGrid(cells,null,3));
}

export function installShipsWalking(grid,{boatHome}) {
  const cells = SHIPS.flatMap(ship=>placed('ships','ship-'+ship.id,{...ship,y:0}));
  cells.push(...placed('ships','lighthouse',{...SHIPS_LIGHTHOUSE,y:0}),
    ...placed('ships','Dome lockup',SHIPS_LOCKUP),
    ...placed('ships','pilot-boat',boatHome?SHIPS_BOAT_HOME:SHIPS_BOAT_START));
  grid.setOpenWalking('deck-town',createSolidGrid(cells,null,3));
}

export function installCampWalking(grid,job,id,at,stage) {
  if (!stage) { grid.setOpenWalking(id,null); return; }
  const index = landSite(id).where.findIndex(where=>{
    const point = LAND.at(...where.at);
    return point.x===at.x && point.z===at.z;
  });
  const fixed = createSolidGrid(placed('camps',id+'/'+index+'/'+stage,{...at,y:heightAt(at.x,at.z)},{owner:id}),null,2);
  if (id!=='glasshouse' || stage!=='camp') {grid.setOpenWalking(id,fixed);return;}
  let previous, cart;
  grid.setOpenWalking(id,{near(ax,az,bx,bz,pad) {
    const cells = fixed.near(ax,az,bx,bz,pad);
    if (Math.min(ax,bx)-pad>at.x+32 || Math.max(ax,bx)+pad<at.x-32 ||
        Math.min(az,bz)-pad>at.z+32 || Math.max(az,bz)+pad<at.z-32) return cells;
    const pose = glasshouseCartPose(job.open.world,job.open.parts.sites,at);
    if (!previous || previous.x!==pose.x || previous.z!==pose.z || previous.heading!==pose.heading) {
      cart = createSolidGrid(placed('camps','glasshouse/cart',pose,{heading:pose.heading}),null,2);
      previous = pose;
    }
    return [...cells,...cart.near(ax,az,bx,bz,pad)];
  }});
}
