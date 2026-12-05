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

// Use a horizontal index to sample the small set of triangles under the feet.
function supportTriangles(packed, origin, base, heading = 0) {
  const c = Math.cos(heading), s = Math.sin(heading), triangles = [];
  for (let i = 0; i < packed.length; i += 9) {
    const points = [];
    for (let j = i; j < i+9; j += 3) {
      const x = packed[j]/1000, z = packed[j+2]/1000;
      points.push({x:origin.x+c*x+s*z, z:origin.z-s*x+c*z, y:base+packed[j+1]/1000});
    }
    const [a,b,d] = points;
    const west = Math.min(a.x,b.x,d.x), north = Math.min(a.z,b.z,d.z);
    const east = Math.max(a.x,b.x,d.x), south = Math.max(a.z,b.z,d.z);
    triangles.push({heading:0,x:(west+east)/2,z:(north+south)/2,halfX:(east-west)/2,halfZ:(south-north)/2,a,b,d});
  }
  return triangles;
}

function triangleHeight({a,b,d}, x,z) {
  const det = (b.x-a.x)*(d.z-a.z)-(d.x-a.x)*(b.z-a.z);
  if (Math.abs(det)<1e-8) return null;
  const u = ((x-a.x)*(d.z-a.z)-(d.x-a.x)*(z-a.z))/det;
  const v = ((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/det;
  if (u < -1e-6 || v < -1e-6 || u+v > 1+1e-6) return null;
  return a.y+u*(b.y-a.y)+v*(d.y-a.y);
}

export function installOutpostWalking(grid,layout) {
  const cells = [];
  for (const post of layout.outposts) {
    cells.push(...placed('outposts','outpost/'+post.id,{...post,y:post.base},{heading:post.heading}));
    for (const piece of post.fence) cells.push(...placed('outposts','outpost/fence',{...piece,y:piece.base},
      {heading:piece.heading,scaleX:piece.length/OUTPOST_FENCE.length,owner:'outpost/'+piece.id}));
  }
  const triangles = layout.outposts.flatMap(post => supportTriangles(
    siteWalkData.outposts['support/'+post.id] ?? [],post,post.base,post.heading));
  grid.setOpenWalking('town-outposts',supportedGrid(cells,triangles));
}

function supportedGrid(cells,triangles) {
  const walls = createSolidGrid(cells,null,3);
  const floors = createSolidGrid(triangles,null,3);
  walls.floorAt = (x,z,feetY) => {
    let floor = null;
    for (const triangle of floors.near(x,z,x,z,0)) {
      const y = triangleHeight(triangle,x,z);
      if (y !== null && y <= feetY + .26) floor = Math.max(floor ?? -Infinity,y);
    }
    return floor;
  };
  return walls;
}

export function installDamWalking(grid,{gateBroken}) {
  const keys = ['dam','portal',gateBroken?'gate-broken':'gate-whole','bridge'];
  const cells = keys.flatMap(key=>placed('iron',key,key==='bridge'?IRON_BRIDGE:IRON_DAM));
  grid.setOpenWalking('iron-line',supportedGrid(cells,[
    ...supportTriangles(siteWalkData.iron['support/dam'],IRON_DAM,IRON_DAM.y),
    ...supportTriangles(siteWalkData.iron['support/bridge'],IRON_BRIDGE,IRON_BRIDGE.y),
  ]));
}

export function installShipsWalking(grid,{boatHome}) {
  const cells = SHIPS.flatMap(ship=>placed('ships','ship-'+ship.id,{...ship,y:0}));
  cells.push(...placed('ships','lighthouse',{...SHIPS_LIGHTHOUSE,y:0}),
    ...placed('ships','Dome lockup',SHIPS_LOCKUP),
    ...placed('ships',boatHome ? 'pilot-boat/home' : 'pilot-boat',
      boatHome ? SHIPS_BOAT_HOME : SHIPS_BOAT_START,{owner:'pilot-boat'}));
  grid.setOpenWalking('deck-town',createSolidGrid(cells,null,3));
}

export function installCampWalking(grid,job,id,at,stage) {
  if (id==='glasshouse' && stage!=='camp') {
    job.campCart=undefined;
    if(grid.walking) delete grid.walking.cartPosition;
  }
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
    const pose = glasshouseCartPose(job.open.world,job.open.parts.sites,at,job.campCart??null);
    if (!previous || previous.x!==pose.x || previous.z!==pose.z || previous.heading!==pose.heading) {
      cart = createSolidGrid(placed('camps','glasshouse/cart',pose,{heading:pose.heading}),null,2);
      previous = pose;
    }
    return [...cells,...cart.near(ax,az,bx,bz,pad)];
  }});
  grid.walking.cartPosition = () => glasshouseCartPose(job.open.world,job.open.parts.sites,at,job.campCart??null);
}
