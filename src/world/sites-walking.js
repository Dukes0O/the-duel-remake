import {placeWalkCells,supportTriangles,triangleHeight} from './site-walk-cells.js';
import {siteWalkData} from '#sites-walk-data';
import {createSolidGrid} from './scablands-solids.js';
import {scablandsSurfaceHeightAt as heightAt} from './scablands-ground.js';
import {IRON_BRIDGE, IRON_DAM} from './iron-line-layout.js';
import {SHIPS, SHIPS_LIGHTHOUSE, SHIPS_LOCKUP, SHIPS_BOAT_START, SHIPS_BOAT_HOME} from './ships-layout.js';
import {OUTPOST_FENCE} from './neighbours/content/outposts-world.js';
import {landSite} from './open/content/sites.js';
import {LAND} from './scablands-names.js';
import {glasshouseCartPose} from './open/glasshouse-cart.js';

function placed(family, key, at, options) {
  const packed = siteWalkData[family]?.[key];
  if (!packed) throw Error('Missing prepared walking geometry for ' + key);
  return placeWalkCells(packed, at, options?.owner ?? key, options);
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

// Night 1's sixteen kerbs along the Girder Bridge, each cut from the one drawn kerb and set down where the job stands it.
export function installKerbWalking(grid,rails) {
  grid.setOpenWalking('night-1-bridge',createSolidGrid(rails.flatMap(rail=>
    placed('night','night-1-kerb',{...rail.position},{heading:rail.heading,owner:rail.id})),null,3));
}

// Mrs Vane's kiosks, what she has put up at her sites and Vane Reach, each cut from its drawing and set down where the town drive put it.
export function installVaneWalking(grid,vane) {
  const pieces = [...vane.kiosks,...vane.sites.flatMap(site=>site.pieces),vane.reach];
  grid.setOpenWalking('town-vane',createSolidGrid(pieces.flatMap(piece=>
    placed('vane','vane/'+piece.piece,{...piece,y:piece.base},{heading:piece.heading,owner:piece.id})),null,3));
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
