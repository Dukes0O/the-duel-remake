import {greenhouseLatchSolid} from './open/home-sneak-rule.js';
import {HOME_WALK} from './home-walk-outlines.js';
import {createSolidGrid} from './scablands-solids.js';
import {scablandsSurfaceHeightAt as ground} from './scablands-ground.js';
import {filterPipeRoute} from './open/home-filter-rule.js';
import {vaneStanding} from './open/content/home-vane.js';
import {vanePlace} from './open/home-vane-rule.js';
import {growthStakes, outerLine} from './open/content/home-bounds.js';
import {boxInLand, buildInLand, gateOf, groundPoint, homeWalkOwner, pieceInLand, wellInLand, tankConnected,
  GATE_POST, sameBraceTarget} from './open/home-rule.js';
import {filterStageVisible, homeGateAngle, homeHammerScale, HOME_PIPE_RADIUS, homeTankPipe} from './open/home-walk-stage.js';

const caches = new WeakMap();
const offset = (at,x,z) => ({x:at.x+x*Math.cos(at.heading)+z*Math.sin(at.heading),
  z:at.z-x*Math.sin(at.heading)+z*Math.cos(at.heading),heading:at.heading});

function put(rows, key, ownerId, at, rise) {
  const boxes = HOME_WALK[key], heading = at.heading ?? 0, base = at.y ?? ground(at.x,at.z);
  const cos = Math.cos(heading), sin = Math.sin(heading);
  for (let i=0;i<boxes.length;i+=6) {
    const dx=(boxes[i]+boxes[i+3])/2000, dz=(boxes[i+2]+boxes[i+5])/2000;
    const x=at.x+dx*cos+dz*sin, z=at.z-dx*sin+dz*cos, floor=ground(x,z);
    const minY=base+boxes[i+1]/1000, maxY=base+boxes[i+4]/1000;
    if (maxY <= floor+.2) continue;
    rows.push({id:ownerId+'/'+key+'/'+i, ownerId, kind:'walk-cell', walkState:key, shape:'box', x,z,heading,
      halfX:Math.max(.0005,(boxes[i+3]-boxes[i])/2000), halfZ:Math.max(.0005,(boxes[i+5]-boxes[i+2])/2000),
      y:minY,minY,maxY,height:maxY-minY,verticalClearance:true,
      ...(rise && {rise:{key:rise,base,bottom:boxes[i+1]/1000,top:boxes[i+4]/1000,floor}})});
  }
}

function addPanel(rows,row,lift=0,rising=false) {
  const at=pieceInLand(row), owner=homeWalkOwner(row);
  put(rows,'panel',owner,{...at,y:ground(at.x,at.z)+lift},rising && 'scale');
  for (const side of [-1,1]) {
    const p=offset(at,side*at.length/2,0);
    put(rows,'panel-post',owner,{...p,y:ground(p.x,p.z)+lift},rising && 'postScale');
  }
}

function addPipe(rows,home,row) {
  const [a,b]=homeTankPipe(wellInLand(home.well),buildInLand(row),ground);
  const lo=a.y, hi=b.y, dx=b.x-a.x, dz=b.z-a.z;
  // The drawn pipe is a 9 cm tube, rising from the pump to the tank. Cut it
  // into short spans so hands above it and feet below its high end remain free.
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25)), ownerId=homeWalkOwner(row);
  for (let i=0;i<steps;i++) {
    const t=(i+.5)/steps, x=a.x+dx*t, z=a.z+dz*t;
    const y0=lo+(hi-lo)*i/steps, y1=lo+(hi-lo)*(i+1)/steps;
    const minY=Math.min(y0,y1)-HOME_PIPE_RADIUS, maxY=Math.max(y0,y1)+HOME_PIPE_RADIUS;
    if(maxY<=ground(x,z)+.2)continue;
    rows.push({id:ownerId+'/pipe/'+i,ownerId,walkState:'tank-pipe',kind:'walk-cell',shape:'box',x,z,
      heading:Math.atan2(-dz,dx),halfX:Math.hypot(dx,dz)/steps/2,halfZ:HOME_PIPE_RADIUS,y:minY,minY,maxY,height:maxY-minY,verticalClearance:true});
  }
}

function fixedParts(home) {
  const rows=[];
  for (const row of home.pieces ?? []) {
    const at=pieceInLand(row), owner=homeWalkOwner(row);
    if (row.down) {
      put(rows,'fallen-panel',owner,at);
      if (row.level === 2) put(rows,'fallen-brace',owner,at);
      continue;
    }
    if (row.kind==='gate') { put(rows,'gate-posts',owner,at); continue; }
    addPanel(rows,row);
    if (row.level===2 || sameBraceTarget(row,home.bracing?.target) && home.bracing.stage)
      put(rows,'panel-brace',owner,at);
  }
  if (home.growth?.job) {
    const job=home.growth.job, [a,b]=outerLine(home);
    for (const [i,marked] of job.marked.entries()) if (marked) {
      const t=i/(job.marked.length-1);
      put(rows,'growth-stake','home/growth-mark/'+i,groundPoint(a.i+(b.i-a.i)*t,a.j+(b.j-a.j)*t));
    }
  }
  for (const stake of growthStakes(home)) {
    const at=pieceInLand(stake);
    put(rows,'growth-stake',homeWalkOwner(stake),at);
  }
  if (home.well?.pump) put(rows,'well','home/well',wellInLand(home.well));
  // Mrs Vane's kiosk, as the look draws it. The digger's bucket line knows it by this owner id.
  if (vaneStanding(home)) {
    const at=vanePlace(home);
    put(rows,'vane-kiosk','home/vane-kiosk',{x:at.x,z:at.z,heading:at.yaw});
  }
  for (const box of home.boxes ?? []) put(rows,'box',homeWalkOwner({...box,kind:'box'}),boxInLand(box));
  for (const row of home.builds ?? []) {
    const at=buildInLand(row), owner=homeWalkOwner(row), kind=row.kind;
    const key=kind==='tower' && row.level===2 ? 'tower2' : kind;
    for (let i=0;i<row.stage;i++) {
      if (kind==='filter' && (!home.filter?.plan || !filterStageVisible(home,row,i))) continue;
      put(rows,key+'/'+(i+1),owner,kind==='filter'?{...at,heading:0}:at);
    }
    if (kind==='filter' && home.filter?.plan) {
      const f=home.filter, pos={...at,heading:0};
      if (row.stage>=2 && f.skin!==null && filterStageVisible(home,row,1)) put(rows,'filter-water',owner,pos);
      if (row.stage>=3) {
        if(f.bags) put(rows,'filter-sand/'+f.bags,owner,pos);
        if(f.skin!==null) put(rows,'filter-skin/'+f.bags,owner,pos);
      }
      if (row.stage===4) {
        put(rows,'filter-cell',owner,pos);
        if (f.salt) put(rows,'filter-salt',owner,pos);
      }
      const end=f.pipe===6 && filterPipeRoute(home).at(-1);
      if (end) put(rows,'filter-tap',owner,groundPoint(end.i+.5,end.j+.5));
    }
    if(kind==='tank' && tankConnected(home,row)) addPipe(rows,home,row);
    if(kind==='tower') {
      const stages=row.level===2?row.stage:sameBraceTarget(row,home.bracing?.target)?home.bracing.stage:0;
      for(let i=0;i<stages;i++)put(rows,'tower-brace/'+(i+1),owner,at);
    }
  }
  return createSolidGrid(rows,null,2);
}

function movingParts(home,state,pose) {
  const rows=[], gate=gateOf(home);
  for (const row of home.builds) if (row.kind === 'greenhouse' && row.stage === 4 && row.latch) {
    const solid = greenhouseLatchSolid(row);
    if (!state.sneakDoors?.includes(solid.id)) rows.push({...solid, ownerId: homeWalkOwner(row)});
  }
  if(gate) {
    const at=pieceInLand(gate), angle=homeGateAngle(state.gateSwing ?? Number(!!state.gateOpen));
    for (const [index,sign] of [-1,1].entries()) {
      const hinge=offset(at,sign*(at.length/2-GATE_POST),0);
      put(rows,'gate-leaf/'+index,homeWalkOwner(gate),{...hinge,y:ground(at.x,at.z),heading:at.heading+sign*angle});
    }
  }
  const shape=state.outline, piece=shape?.piece;
  if(shape?.progress>0 && piece) {
    const row=home.builds.find(r=>r.kind===piece.kind && r.i===piece.i && r.j===piece.j);
    if(row && row.kind!=='filter' && row.stage<4) {
      const key=row.kind==='tower'&&row.level===2?'tower2':row.kind;
      put(rows,key+'/'+(row.stage+1),homeWalkOwner(row),buildInLand(row),'scale');
    } else if(!state.above && shape.mode==='build' && ['panel','gate','box'].includes(piece.kind)) {
      const owner=homeWalkOwner(piece);
      if(piece.kind==='panel')addPanel(rows,piece,.045,true);
      else {
        const at=piece.kind==='box'?boxInLand(piece):pieceInLand(piece);
        put(rows,piece.kind==='box'?'box':'rising-gate',owner,{...at,y:ground(at.x,at.z)+.045},'scale');
      }
    }
  }
  const spatial = createSolidGrid(rows,null,2);
  return {near(...query) {
    const result=[];
    for (const cell of spatial.near(...query)) {
      const rise=cell.rise;
      if (rise) {
        const scale=pose[rise.key];
        if (rise.lastScale!==scale) {
          cell.y=cell.minY=rise.base+scale*rise.bottom;
          cell.maxY=rise.base+scale*rise.top;
          cell.height=cell.maxY-cell.minY;
          rise.lastScale=scale;
        }
        if (cell.maxY<=rise.floor+.2) continue;
      }
      result.push(cell);
    }
    return result;
  }};
}

export function installHomeWalking(grid,home,state={}) {
  if(!grid?.setOpenWalking)return;
  if(!home) {grid.setOpenWalking('home-ground',null);caches.delete(grid);return;}
  // The open part already computes a structural signature for its car hulls.
  // Eggs, clocks and other tick-only changes never trigger a walking-grid cut.
  const key=state.solidsKey ?? JSON.stringify([home.builds,home.pieces,home.boxes,home.growth,home.well]);
  const brace=home.bracing, filter=home.filter, taken=home.collection;
  const extra=[brace?.stage,brace?.target?.kind,brace?.target?.i,brace?.target?.j,brace?.target?.axis,
    filter?.plan,filter?.bags,filter?.skin!==null,filter?.salt,filter?.pipe,taken?.target,taken?.where,home.well?.i,home.well?.j,
    vaneStanding(home) && JSON.stringify(vanePlace(home))].join('/');
  let cache=caches.get(grid);
  if(!cache || cache.key!==key || cache.extra!==extra) {
    cache={key,extra,fixed:fixedParts(home),moving:null,pose:{}};
    caches.set(grid,cache);
    grid.setOpenWalking('home-ground',{near(...query) {return [...cache.fixed.near(...query),...cache.moving.near(...query)];}});
  }
  const shape=state.outline;
  // Hammering changes only Y. Index the horizontal footprint on the two
  // structural steps (absent/present); keep exact heights for hands and feet.
  const progress=shape?.progress ?? 0;
  const built=shape?.piece && !['panel','gate','box'].includes(shape.piece.kind);
  cache.pose.scale=homeHammerScale(progress,built);
  cache.pose.postScale=Math.min(1,cache.pose.scale*3);
  const movingKey=[state.gateSwing??Number(!!state.gateOpen),shape?.piece?.kind,shape?.piece?.axis,shape?.piece?.turn,
    shape?.piece?.i,shape?.piece?.j,shape?.mode,Number(progress>0),state.above,state.sneakDoors?.join(',') ?? '',
    home.builds.filter(row => row.latch).map(row => homeWalkOwner(row)).join(',')].join('/');
  if(cache.movingKey!==movingKey) {cache.moving=movingParts(home,state,cache.pose);cache.movingKey=movingKey;}
}
