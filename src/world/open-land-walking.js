import {siteWalkData} from '#sites-walk-data';
import {placeWalkCells} from './site-walk-cells.js';
import {scablandsSurfaceHeightAt as surface} from './scablands-ground.js';
import {sitePosition} from './open/site-rule.js';
import {stageOf} from './open/open-record.js';
import {TIMBER} from './open/content/home-timber.js';

const families = new Map([
  ['the-pocket','heap'],['burned-camp/scout/lookouts','heap'],
  ['burned-camp/price-drive/convoy','bess'],['burned-camp/rescue/convoy','bess'],
  ['somebody-elses-flag','flag'],['mall-road-toll/stand','toll'],
  ['stranded-hauler/stopped','hauler'],['stranded-hauler/escort/truck','hauler'],
  ['mule-halt-cover','cover'],['home-raidout-wire','wire'],['home-raidout-yard','nest'],['home-sawpit','sawpit']
]);

// Index each drawing once in its own axes. Moving trucks turn the query into those
// axes and place only the nearby cells; moving a vehicle never rebuilds the model's grid.
const drawings = new Map();
function drawing(key,createGrid) {
  if(drawings.has(key))return drawings.get(key);
  const packed=siteWalkData.openland?.[key];
  if(!packed)throw Error('Walking geometry is missing for '+key);
  const cells=placeWalkCells(packed,{x:0,y:0,z:0},key);
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
  for(const cell of cells){
    west=Math.min(west,cell.x-cell.halfX);east=Math.max(east,cell.x+cell.halfX);
    north=Math.min(north,cell.z-cell.halfZ);south=Math.max(south,cell.z+cell.halfZ);
  }
  const result={grid:createGrid(cells,null,2),west,east,north,south};
  drawings.set(key,result);
  return result;
}

export function openLandWalking(id,solids,course,createGrid,readHaulerPose) {
  const kind=families.get(id);
  if(!kind || !solids.length)return null;
  return {append(found,ax,az,bx,bz,pad=6,job,ratchet) {
    const cx=(ax+bx)/2, cz=(az+bz)/2, dx=Math.abs(ax-bx)/2+pad, dz=Math.abs(az-bz)/2+pad;
    function add(key,owner,x,y,z,heading=0) {
      const cut=drawing(key,createGrid);
      const c=Math.cos(heading), s=Math.sin(heading), px=cx-x, pz=cz-z;
      const lx=c*px-s*pz, lz=s*px+c*pz;
      const hx=Math.abs(c)*dx+Math.abs(s)*dz, hz=Math.abs(s)*dx+Math.abs(c)*dz;
      const left=Math.max(cut.west,lx-hx), right=Math.min(cut.east,lx+hx);
      const top=Math.max(cut.north,lz-hz), bottom=Math.min(cut.south,lz+hz);
      if(left>right || top>bottom)return;
      for(const cell of cut.grid.near(left,top,right,bottom,0)){
        found.push({...cell,id:'site-walk/'+id+'/'+owner+'/'+cell.id.slice('site-walk/'.length),ownerId:owner,heading,x:x+c*cell.x+s*cell.z,z:z-s*cell.x+c*cell.z,
          minY:y+cell.minY,y:y+cell.y,maxY:y+cell.maxY});
      }
    }
    const open=job?.open;
    if(kind==='nest' || kind==='sawpit') {
      if(kind==='nest' && (ratchet || open && (!open.parts.sites?.marketSites || stageOf(open.world,'rats-nest')!=='den')))return;
      const at=kind==='nest'?sitePosition('rats-nest',open?.world.open.landSeed??0):TIMBER.sawpit;
      add(kind,id,at.x,surface(at.x,at.z),at.z);
      return;
    }
    for(let index=0;index<solids.length;index++){
      const solid=solids[index], {x,z}=solid;
      // The longest rig is Patience with her cart. No other single prop extends 16 m from its pivot.
      if(Math.abs(cx-x)>dx+16 || Math.abs(cz-z)>dz+16)continue;
      const owner=solid.id, heading=solid.heading??0, ground=surface(x,z);
      if(kind==='hauler'){
        const escort=id.endsWith('/escort/truck') ? open?.parts.missions?.active?.state??{} : null;
        const pose=readHaulerPose?.(open,escort) ?? {raised:!escort,trap:false,tyres:40,shaftHeight:.4};
        const part=(key,lift=0)=>add('hauler/'+key,owner,x,ground+lift,z,heading);
        part('body');part(pose.raised?'raised':'bonnet');part('shaft',pose.shaftHeight-.4);
        if(pose.trap)part('patch');
        else {
          part('cart');
          for(let i=0;i<pose.tyres && siteWalkData.openland['hauler/tyre/'+i];i++)part('tyre/'+i);
        }
      } else if(kind==='toll'){
        const actor=job?.actors?.find(row=>row.id===id+'/lookout/'+index);
        if(job && !actor)continue;
        let y=solid.base??ground;
        if(actor && course){
          const near=course.nearest(x,z);
          y=actor.hasFloorHeight ? actor.position.y : course.groundAt(near.s,near.lateral).y+(actor.position.y??0);
        }
        add(actor?.renderCar??'dusthawk_rally',owner,x,y,z,heading);
      } else {
        add(kind==='flag'?solid.id:kind,owner,x,kind==='bess'?solid.base??ground:ground,z,kind==='cover'?0:heading);
      }
    }
  }};
}
