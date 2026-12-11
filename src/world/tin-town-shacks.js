// Tin Town's shacks (SCABLANDS-LAND follow-up), drawn in code around the town's own model: tin shacks stacked one, two or
// three high on scaffold legs with plank walkways, rails and ladders, in six clusters on a rough ring; a water tower; a
// radio pole with a lamp; washing lines; warm lamps by some doors; and a tin fence along the outside of the ring.
// The layout is a fixed list (a fixed seeded sequence picks each shack's little differences), so it is the same on every
// run and the solids can be listed before anything is drawn. Nothing here changes race state.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {createScrapWear,createSmokeMaterial} from './scrap-look.js';

import {LAND} from './scablands-names.js';

// The town's centre, the roads that run into it and the layout of its shacks all come from a land (src/world/scablands-names.js),
// so they move with Tin Town. Every other number below is an offset from the centre or a size.
export const TIN_TOWN_CENTRE=Object.freeze({x:LAND.at('tin-town').x,z:LAND.at('tin-town').z});
// The places where jobs arrive and the roads they use keep clear of everything drawn here: a circle of 24 m round the
// town's centre and 10 m either side of these lines (the furnace's path, both gas-run roads, job 4's safe road, the line
// from the yard, and the line from the gate to the town's centre). They are the same places as in tools/fixtures/everburn-parts.mjs
// and gas-run.js; tools/test-scablands-scene.mjs reads the real paths and checks the drawing against them.
export const TIN_TOWN_CLEAR_RADIUS=24,TIN_TOWN_CLEAR_ROAD=10;
// The roads that matter to the layout lie within a few hundred metres of the town; each line is cut to the circle of this
// radius round the centre (a road has no use for a shack 200 m away, and the long lines from the yard cost time to measure).
const ROAD_REACH=200;
export function tinTownRoads(land){
  const {at,between,yard}=land,centre=at('tin-town'),gate=at('tin-town',-25,62),approach=at('tin-town',10,170),front=at('tin-town',-25,82);
  const lines=[
    [yard,centre],[gate,centre],
    [at('boneyard',121,-52),approach],[approach,front],[front,between('yard','tin-town',.717,0,70)],
    [at('ridge',-74,104),at('tin-town',-120,-90)],[at('tin-town',-120,-90),centre],
    [between('dead-mall','boneyard',.551,16.19,54.48),at('boneyard',23,4)],[at('boneyard',23,4),at('tin-town',-25,112)],[at('tin-town',-25,112),gate],
    [at('safe-road'),centre],
  ];
  return Object.freeze(lines.map(line=>clipToCircle(line,centre,ROAD_REACH)).filter(Boolean).map(line=>Object.freeze(line.map(point=>Object.freeze([point.x,point.z])))));
}
// The part of a line inside a circle, or null when none of it is.
function clipToCircle([a,b],centre,radius){
  const dx=b.x-a.x,dz=b.z-a.z,fx=a.x-centre.x,fz=a.z-centre.z,quad=dx*dx+dz*dz;
  if(quad===0)return Math.hypot(fx,fz)<=radius?[a,b]:null;
  const half=(fx*dx+fz*dz)/quad,under=half*half-(fx*fx+fz*fz-radius*radius)/quad;
  if(under<0)return null;
  const root=Math.sqrt(under),t0=Math.max(0,-half-root),t1=Math.min(1,-half+root);
  if(t0>t1)return null;
  return [{x:a.x+dx*t0,z:a.z+dz*t0},{x:a.x+dx*t1,z:a.z+dz*t1}];
}
export const TIN_TOWN_ROADS=tinTownRoads(LAND);
// The existing Tin Town model's footprint and the gate with its fence (src/world/tin-town-gate.js: 6.6 to 20.6 m each side of
// the gate, 25 m west and 62 m south of the centre, along x): kept off, with a margin. The middle rectangle is where the model's
// solid box (SCABLANDS_SOLIDS 'tin-town-shell') stood until the fourth round of EVERBURN-PLAY-FIXES moved it onto the model; it
// stays in the list so that the clusters keep their places. Offsets from the centre.
const OFF_LIMITS=Object.freeze([
  {x0:-30,x1:34,z0:-30,z1:30},{x0:-61.5,x1:-30.5,z0:-11.5,z1:11.5},{x0:-47,x1:-3,z0:58,z1:66},
]);

// Shack sizes, in metres: width, depth, wall height.
const SIZES=Object.freeze({S:[3,3,2.6],M:[4,3,2.6],L:[5,4,3]});
const CELL=Object.freeze({x:7.5,z:6.5});     // five by four metre bays with alleys 2.5 m wide between them
const LEVEL=3.3,DECK_LIFT=.3,MARGIN=1.2;
// Six clusters. Each has six slots (three along, two across): the number of shacks stacked in each (0 is open ground,
// T the water tower, P the radio pole, W the watchtower) and their sizes. 45 shacks in all.
const CLUSTERS=Object.freeze([
  {angle:-108,stack:[3,2,1,1,'T',1],size:'LMSMSL'},
  {angle:-72,stack:[2,1,2,1,1,0],size:'MSLSML'},
  {angle:-36,stack:[3,1,1,2,1,'P'],size:'SLMLSM'},
  {angle:-2,stack:[2,2,1,1,1,0],size:'LSMMLS'},
  {angle:34,stack:[3,1,2,1,1,0],size:'MLSLMS'},
  {angle:68,stack:[2,1,1,2,1,'W'],size:'SMLMLS'},
]);
const FENCE_RADIUS=88,FENCE_FROM=114,FENCE_TO=-110;

const mulberry=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const height=(x,z)=>scablandsSurfaceHeightAt(x,z);
const rectDistance=(rect,x,z)=>Math.hypot(Math.max(rect.x0-x,0,x-rect.x1),Math.max(rect.z0-z,0,z-rect.z1));
const segmentDistance=(x,z,[[ax,az],[bx,bz]])=>{
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
};
export const nearestTinTownRoad=(x,z)=>Math.min(...TIN_TOWN_ROADS.map(line=>segmentDistance(x,z,line)));
// The smallest distance from a rectangle to a line, found along the line.
function rectRoadDistance(rect,line){
  const [[ax,az],[bx,bz]]=line,length=Math.hypot(bx-ax,bz-az);let closest=Infinity;
  for(let metres=0;metres<=length;metres+=.5)closest=Math.min(closest,rectDistance(rect,ax+(bx-ax)*metres/length,az+(bz-az)*metres/length));
  return closest;
}
const overlap=(a,b,gap)=>a.x0-gap<b.x1&&a.x1+gap>b.x0&&a.z0-gap<b.z1&&a.z1+gap>b.z0;
const groundSpread=rect=>{
  let low=Infinity,high=-Infinity;
  for(let x=rect.x0;x<=rect.x1+.01;x+=Math.max(1,(rect.x1-rect.x0)/6))for(let z=rect.z0;z<=rect.z1+.01;z+=Math.max(1,(rect.z1-rect.z0)/4)){const h=height(x,z);low=Math.min(low,h);high=Math.max(high,h);}
  return high-low;
};

const layouts=new WeakMap();
// The clusters' places, found once: the first spot near each cluster's angle that keeps every rule (35 to 80 m from the
// centre, clear of the circle, the roads and the existing model, 10 m of clear ground between clusters, flat ground).
export function tinTownLayout(land=LAND){
  if(layouts.has(land))return layouts.get(land);
  const centre=land.at('tin-town'),roads=land===LAND?TIN_TOWN_ROADS:tinTownRoads(land);
  const keepOff=OFF_LIMITS.map(box=>({x0:box.x0+centre.x,x1:box.x1+centre.x,z0:box.z0+centre.z,z1:box.z1+centre.z}));
  const clusters=[];
  for(const [index,spec] of CLUSTERS.entries()){
    let placed=null;
    search:for(const radius of [50,56,44,62,40,68,36]){
      for(const turnAngle of [0,5,-5,10,-10,15,-15,20,-20,25,-25,30,-30,35,-35,40,-40]){
        const angle=(spec.angle+turnAngle)*Math.PI/180,cx=Math.round(centre.x+Math.cos(angle)*radius),cz=Math.round(centre.z+Math.sin(angle)*radius);
        // Clusters that stand east or west of the town are turned, so that their long side runs round the ring.
        const turned=Math.abs(Math.cos(angle))>.72,long=CELL.x+2.5+MARGIN,short=CELL.z/2+2+MARGIN,halfX=turned?short:long,halfZ=turned?long:short;
        const rect={x0:cx-halfX,x1:cx+halfX,z0:cz-halfZ,z1:cz+halfZ};
        const ring=Math.hypot(cx-centre.x,cz-centre.z);
        if(ring<35||ring>80)continue;
        if(rectDistance(rect,centre.x,centre.z)<TIN_TOWN_CLEAR_RADIUS+3)continue;
        if(roads.some(line=>rectRoadDistance(rect,line)<TIN_TOWN_CLEAR_ROAD+1))continue;
        if(keepOff.some(box=>overlap(rect,box,3)))continue;
        if(clusters.some(other=>overlap(rect,other.rect,10)))continue;
        if(groundSpread(rect)>1.5)continue;
        placed={index,centre:{x:cx,z:cz},turned,rect};break search;
      }
    }
    if(!placed)throw Error(`Tin Town's cluster ${index+1} has no place that keeps the rules.`);
    clusters.push(placed);
  }
  // Each slot's centre in the world, its stack, its size, and whether the ground under it lets a shack stand.
  for(const cluster of clusters){
    const spec=CLUSTERS[cluster.index];cluster.slots=spec.stack.map((stack,slot)=>{
      const column=slot%3,row=Math.floor(slot/3),along=(column-1)*CELL.x,across=(row-.5)*CELL.z;
      const x=cluster.centre.x+(cluster.turned?across:along),z=cluster.centre.z+(cluster.turned?along:across);
      const kind=typeof stack==='string'?stack:stack>0?'shack':'open',size=SIZES[spec.size[slot]];
      const cell=cluster.turned?{w:size[1],d:size[0]}:{w:size[0],d:size[1]};
      const footprint={x0:x-cell.w/2-.4,x1:x+cell.w/2+.4,z0:z-cell.d/2-.4,z1:z+cell.d/2+.4};
      const flat=kind==='open'||kind==='T'||kind==='P'||kind==='W'||groundSpread(footprint)<=1.5;
      return {slot,x,z,kind,levels:flat&&kind==='shack'?stack:0,sizeName:spec.size[slot],size,cell,flat,facing:row===0?1:-1};
    });
    cluster.shacks=cluster.slots.reduce((sum,slot)=>sum+slot.levels,0);
  }
  const built=Object.freeze({clusters:Object.freeze(clusters),shacks:clusters.reduce((sum,cluster)=>sum+cluster.shacks,0)});
  layouts.set(land,built);return built;
}

// The fence's sheets, for a land: 2 m sheets on posts along the outside of the ring, beginning where the gate's own fence ends and running
// round, with a gap wherever a road comes in or the ground is not flat. Each is {x, z, radians (its place on the ring), yaw (its own turn:
// its width runs along the ring), high (its height)}. The drawing below and the solids list (tinTownSolids) both read this list.
export function tinTownFence(land=LAND){
  const centre=land.at('tin-town'),plan=tinTownLayout(land),roads=land===LAND?TIN_TOWN_ROADS:tinTownRoads(land),sheets=[];
  const step=2/FENCE_RADIUS*180/Math.PI;
  for(let angle=FENCE_FROM;angle>=FENCE_TO;angle-=step){
    const radians=angle*Math.PI/180,x=centre.x+Math.cos(radians)*FENCE_RADIUS,z=centre.z+Math.sin(radians)*FENCE_RADIUS;
    if(Math.min(...roads.map(line=>segmentDistance(x,z,line)))<TIN_TOWN_CLEAR_ROAD+2.5)continue;
    if(Math.abs(height(x,z))>1.6||Math.abs(height(x,z)-height(x+2,z))>.8||Math.abs(height(x,z)-height(x,z+2))>.8)continue;
    if(plan.clusters.some(cluster=>rectDistance(cluster.rect,x,z)<4))continue;
    sheets.push({x,z,radians,yaw:Math.atan2(-Math.cos(radians),-Math.sin(radians)),high:2.4+(sheets.length%4)*.18});
  }
  return sheets;
}

// ---- The West End (SCABLANDS-LAND-REST, 10 December 2026) ------------------------------------------------------------------------
// Tin Town at a town's size: the design is on the card (docs/board/cards/SCABLANDS-LAND-REST.md). The six blocks above stand on the
// east arc; three more stand in the west half, in the open ground between the streets: the Gate Stacks beside Gate Street inside
// the gate, the West Row on the north side of West Street, and the Ridge Row on the north side of Ridge Lane. Their places are fixed
// offsets from the town's centre (tools/test-tin-town-size.mjs checks every rule they keep against the real files: clear of the job
// lines, the East Road, every spot the story names in the town, every townsperson's route and every other solid, on level ground).
// A block is `cols` bays along and `rows` across; `turned` runs its bays north and south; `faces` is the way each row's fronts look
// (+1 south, or east when turned). `stack` and `size` are as in CLUSTERS, a slot each, row by row. No block holds a tower or a mast.
export const WEST_END=Object.freeze([
  Object.freeze({name:'The Gate Stacks',at:Object.freeze([-51,45.5]),turned:true,cols:3,rows:2,faces:Object.freeze([-1,1]),stack:Object.freeze([2,1,3,1,3,2]),size:'SMSSMS'}),
  Object.freeze({name:'The West Row',at:Object.freeze([-67.5,-22]),turned:false,cols:2,rows:2,faces:Object.freeze([-1,1]),stack:Object.freeze([1,2,3,2]),size:'SMLM'}),
  Object.freeze({name:'The Ridge Row',at:Object.freeze([-44,-58]),turned:false,cols:2,rows:1,faces:Object.freeze([1]),stack:Object.freeze([2,3]),size:'ML'}),
]);
// A front walkway and its rail reach 1.25 m out from a bay; a ladder stands 0.55 m past its end.
const WALKWAY=1.35,LADDER=.7;
// One slot's footprint with everything drawn on it (legs, decks, walkways on upper levels, the ladder), for the block's outline.
function slotReach(slot,turned){
  const halfW=slot.cell.w/2+.4,halfD=slot.cell.d/2+.4,climb=slot.levels>1;
  const front=climb?WALKWAY:0,ladder=climb?LADDER:0,f=slot.facing;
  // n runs across the row (x when turned), t along it.
  const acrossLow=turned?halfW+(f<0?front:0):halfD+(f<0?front:0),acrossHigh=turned?halfW+(f>0?front:0):halfD+(f>0?front:0);
  const alongHalf=(turned?halfD:halfW)+ladder;
  return turned?{x0:slot.x-acrossLow,x1:slot.x+acrossHigh,z0:slot.z-alongHalf,z1:slot.z+alongHalf}
    :{x0:slot.x-alongHalf,x1:slot.x+alongHalf,z0:slot.z-acrossLow,z1:slot.z+acrossHigh};
}
const westEnds=new WeakMap();
// The West End's blocks for a land, in the same shape as tinTownLayout's clusters (their index runs on from the six: 6, 7 and 8), each
// with `name`, `cols`, `rows` and the `rect` that holds every slot's reach with MARGIN to spare.
export function tinTownWestEnd(land=LAND){
  if(westEnds.has(land))return westEnds.get(land);
  const centre=land.at('tin-town'),first=CLUSTERS.length;
  const clusters=WEST_END.map((spec,offset)=>{
    const cx=centre.x+spec.at[0],cz=centre.z+spec.at[1];
    const slots=spec.stack.map((stack,slot)=>{
      const column=slot%spec.cols,row=Math.floor(slot/spec.cols),along=(column-(spec.cols-1)/2)*CELL.x,across=(row-(spec.rows-1)/2)*CELL.z;
      const x=cx+(spec.turned?across:along),z=cz+(spec.turned?along:across),size=SIZES[spec.size[slot]];
      const cell=spec.turned?{w:size[1],d:size[0]}:{w:size[0],d:size[1]};
      return {slot,x,z,kind:stack>0?'shack':'open',levels:stack,sizeName:spec.size[slot],size,cell,flat:true,facing:spec.faces[row]};
    });
    const reach=slots.filter(slot=>slot.levels>0).map(slot=>slotReach(slot,spec.turned));
    const rect={x0:Math.min(...reach.map(r=>r.x0))-MARGIN,x1:Math.max(...reach.map(r=>r.x1))+MARGIN,z0:Math.min(...reach.map(r=>r.z0))-MARGIN,z1:Math.max(...reach.map(r=>r.z1))+MARGIN};
    return {index:first+offset,name:spec.name,centre:{x:cx,z:cz},turned:spec.turned,cols:spec.cols,rows:spec.rows,rect,slots,
      shacks:slots.reduce((sum,slot)=>sum+slot.levels,0)};
  });
  const built=Object.freeze({clusters:Object.freeze(clusters),shacks:clusters.reduce((sum,cluster)=>sum+cluster.shacks,0)});
  westEnds.set(land,built);return built;
}

// The open west fence (the story's "open west fence": Day 4's tower site, the raid's west landings "inside the sheet fence", the west
// fence lamp). It runs round the west, 91 m from the centre, from 135 degrees (19 m short of the gate's west wing, so that a car can
// still go round the outside of the wing, as it could before the West End was built) to the last sheet of the ring fence:
// 3 m outside the line the exile's scrap barricades take (tin-town-exile-places.js), so those still close it from inside. It is open:
// no sheet stands within 12.5 m of a job line (the ring fence's own rule), which leaves the west gap on West Street, Ridge Lane's gap and
// the West Yard's way; none stands within 8 m of the way from the Ridge Road's end straight down to the gate's front (`way`, east and
// south of the centre), which crosses the West Yard, so a car coming off the Ridge Road can still drive through the west to the gate;
// and no run shorter than three sheets stands alone between two gaps. Along the runs a seeded share of sheets has
// fallen flat or leans out, and here and there two to four are gone. Each sheet is {x, z, yaw (its width runs along the line, its face
// to the town), high, state: 'standing' | 'leaning' | 'fallen' | 'gone', lean (radians, out from the town)}. Its sheets are not the
// ring fence's list (tinTownFence), so the Ash Men's wall entries, which come from that list, do not move.
export const WEST_FENCE=Object.freeze({radius:91,from:135,to:250,sheet:2,roadClear:12.5,shortestRun:3,seed:0x3e57f3,
  way:Object.freeze([Object.freeze({east:-120,south:-90}),Object.freeze({east:-25,south:112})]),wayClear:8});
const westFences=new WeakMap();
export function tinTownWestFence(land=LAND){
  if(westFences.has(land))return westFences.get(land);
  const centre=land.at('tin-town'),roads=land===LAND?TIN_TOWN_ROADS:tinTownRoads(land),random=mulberry(WEST_FENCE.seed);
  const ring=tinTownFence(land).at(-1),way=WEST_FENCE.way.map(({east,south})=>{const at=land.at('tin-town',east,south);return [at.x,at.z];});
  const arc=degrees=>({x:centre.x+Math.cos(degrees*Math.PI/180)*WEST_FENCE.radius,z:centre.z+Math.sin(degrees*Math.PI/180)*WEST_FENCE.radius});
  const line=[];
  for(let degrees=WEST_FENCE.from;degrees<WEST_FENCE.to;degrees+=1)line.push(arc(degrees));
  line.push(arc(WEST_FENCE.to),ring?{x:ring.x,z:ring.z}:arc(WEST_FENCE.to+1));
  // Sheets every 2 m along the line, each centred on its own 2 m of it: the first 1 m from its start.
  const pieces=line.slice(1).map((b,index)=>{const a=line[index];return {a,b,length:Math.hypot(b.x-a.x,b.z-a.z)};});
  const total=pieces.reduce((sum,piece)=>sum+piece.length,0),sheets=[];
  for(let along=WEST_FENCE.sheet/2,piece=0,start=0;along<total;along+=WEST_FENCE.sheet){
    while(along>start+pieces[piece].length){start+=pieces[piece].length;piece++;}
    const {a,b,length}=pieces[piece],t=(along-start)/length,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
    // Its width runs along the line; its face (+z of the sheet) looks to the town's side of the line.
    const yaw=Math.atan2(b.x-a.x,b.z-a.z)-Math.PI/2;
    sheets.push({x,z,yaw,road:Math.min(...roads.map(road=>segmentDistance(x,z,road))),way:segmentDistance(x,z,way)});
  }
  // The gaps where roads come in, then runs too short to stand alone.
  const kept=sheets.map(sheet=>sheet.road>=WEST_FENCE.roadClear&&sheet.way>=WEST_FENCE.wayClear);
  for(let start=0;start<kept.length;){
    if(!kept[start]){start++;continue;}
    let end=start;while(end+1<kept.length&&kept[end+1])end++;
    if(end-start+1<WEST_FENCE.shortestRun)for(let index=start;index<=end;index++)kept[index]=false;
    start=end+1;
  }
  // The seeded wear of a fence nobody mends, drawn in the order of the line so it is the same on every run.
  const out=[];let gone=0;
  sheets.forEach((sheet,index)=>{
    const roll=random(),lean=(.14+random()*.1),high=2.3+random()*.4;
    if(!kept[index]){gone=0;return;}
    let state='standing';
    if(gone>0){state='gone';gone--;}
    else if(roll<.05&&index>2&&index<sheets.length-3){state='gone';gone=1+Math.floor(random()*3);}
    else if(roll<.15)state='fallen';
    else if(roll<.27)state='leaning';
    out.push(Object.freeze({x:sheet.x,z:sheet.z,yaw:sheet.yaw,high,state,lean:state==='leaning'?lean:state==='fallen'?Math.PI/2:0}));
  });
  const built=Object.freeze(out);westFences.set(land,built);return built;
}
// The west fence's solids: runs of up to four standing or leaning sheets side by side, one box each, as the ring fence's runs are.
// A leaning sheet's top stands out from the line, so a run that holds one is as deep as its lean. A fallen sheet lies flat under a
// wheel's height and is driven over; a sheet that is gone is not there.
function westFenceSolids(land){
  const sheets=tinTownWestFence(land),out=[],up=sheet=>sheet.state==='standing'||sheet.state==='leaning';
  for(let first=0;first<sheets.length;){
    if(!up(sheets[first])){first++;continue;}
    let last=first;
    while(last+1<sheets.length&&last-first<3&&up(sheets[last+1])&&Math.hypot(sheets[last+1].x-sheets[last].x,sheets[last+1].z-sheets[last].z)<2.2)last++;
    const run=sheets.slice(first,last+1),a=run[0],b=run.at(-1),dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)+WEST_FENCE.sheet;
    const lean=Math.max(...run.map(sheet=>Math.sin(sheet.lean)*sheet.high)),heading=last>first?Math.atan2(-dz,dx):a.yaw;
    // (nx, nz) is the way the sheets face, into the town. A run that leans is widened by its lean and pushed out by half of it.
    const nx=Math.sin(a.yaw),nz=Math.cos(a.yaw),push=lean/2;
    out.push({id:`tin-town-fence-west-${first+1}`,kind:'wall',shape:'box',x:(a.x+b.x)/2-nx*push,z:(a.z+b.z)/2-nz*push,halfX:length/2,halfZ:.15+push,heading,
      height:3.2,base:Math.min(...run.map(sheet=>height(sheet.x,sheet.z)))});
    first=last+1;
  }
  return out;
}

// What a car, a raider or a person on foot cannot pass in Tin Town's shack ring (SCABLANDS-LAND round 4, slice 2b), for a land: each
// standing shack stack (its deck and legs, as the drawing builds them), the water tower, the radio pole, the watchtower and the fence. Each
// is {id, kind, shape, x, z, halfX, halfZ, heading, height, base} with `base` the ground it stands on (its lowest corner).
// SCABLANDS-LAND-REST adds the West End's stacks (their boxes take in the ladder at a stack's end too) and the open west fence.
export function tinTownSolids(land=LAND){
  const plan=tinTownLayout(land),out=[];
  for(const cluster of [...plan.clusters,...tinTownWestEnd(land).clusters])for(const slot of cluster.slots){
    const {x,z,cell,size,levels}=slot,name=`tin-town-cluster-${cluster.index+1}-slot-${slot.slot+1}`;
    if(slot.kind==='shack'&&levels>0){
      const halfW=cell.w/2+.3,halfD=cell.d/2+.3,corners=[[-halfW,-halfD],[halfW,-halfD],[-halfW,halfD],[halfW,halfD]].map(([cx,cz])=>height(x+cx,z+cz));
      const low=Math.min(...corners),base=Math.max(...corners)+DECK_LIFT,top=base+(levels-1)*LEVEL+size[2]+.4;
      // A West End stack's box reaches its ladder; the six old blocks keep their boxes as they were.
      const ladder=cluster.index>=CLUSTERS.length&&levels>1?LADDER:0,turned=cluster.turned;
      out.push({id:name,kind:'building',shape:'box',x,z,halfX:(cell.w+.8)/2+(turned?0:ladder),halfZ:(cell.d+.8)/2+(turned?ladder:0),heading:0,height:top-low,base:low});
    }else if(slot.kind==='T'||slot.kind==='W'){
      const half=slot.kind==='T'?1.6:1.5,legs=[[-half,-half],[half,-half],[-half,half],[half,half]].map(([lx,lz])=>height(x+lx,z+lz)),low=Math.min(...legs),base=Math.max(...legs);
      // The tower's tank is 11.7 m above its foot; the watchtower's roof 16.4 m. Both are braced on every side between their legs.
      out.push({id:`${name}-${slot.kind==='T'?'water-tower':'watchtower'}`,kind:'building',shape:'box',x,z,halfX:half+.35,halfZ:half+.35,heading:0,
        height:base-low+(slot.kind==='T'?11.7:16.4),base:low});
    }else if(slot.kind==='P'){
      out.push({id:`${name}-radio-pole`,kind:'post',shape:'ellipse',x,z,halfX:.3,halfZ:.3,heading:0,height:13.6,base:height(x,z)});
    }
  }
  // The ring fence, in runs of up to four sheets (a chord of 8 m on a ring of 88 m is within 9 cm of the arc): one box for each run.
  const sheets=tinTownFence(land);
  for(let first=0;first<sheets.length;){
    let last=first;
    while(last+1<sheets.length&&last-first<3&&Math.hypot(sheets[last+1].x-sheets[last].x,sheets[last+1].z-sheets[last].z)<2.2)last++;
    const a=sheets[first],b=sheets[last],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)+2;
    // The run's own turn: its x runs along the chord (the heading a mesh turned about the vertical has: x goes to (cos h, -sin h)).
    out.push({id:`tin-town-fence-${first+1}`,kind:'wall',shape:'box',x:(a.x+b.x)/2,z:(a.z+b.z)/2,halfX:length/2,halfZ:.15,heading:last>first?Math.atan2(-dz,dx):a.yaw,
      height:3.2,base:Math.min(...sheets.slice(first,last+1).map(sheet=>height(sheet.x,sheet.z)))});
    first=last+1;
  }
  out.push(...westFenceSolids(land));
  return out;
}

// ---- Drawing ----------------------------------------------------------------------------------------------------------
// Colours from tintown.glb's own materials (linear values, as the file stores them), so that the new shacks match the old.
// The table is made when the shacks are first drawn, not when this file is loaded: the rules load this file for the shacks' places
// (scablands-solids.js), and a colour made at load would carry Three.js into every bundle of the rules (QA-NIGHT-18-NOV).
const color=(r,g,b,k=.84)=>new THREE.Color().setRGB(r*k,g*k,b*k);
let PALETTE=null;
const makePalette=()=>({
  // Rust and orange sheet, like the old Tin Town model's oxide scale, with one steel sheet in six.
  sheet:[color(.31,.105,.045),color(.44,.17,.055),color(.36,.13,.05),color(.3,.18,.08),color(.24,.22,.18),color(.4,.15,.05)],
  // Patches: one in four is grey-blue sheet.
  patch:[color(.15,.19,.21),color(.24,.19,.13),color(.36,.31,.22),color(.14,.18,.2),color(.31,.105,.045),color(.46,.36,.22),color(.44,.17,.055),color(.3,.18,.08)],
  iron:color(.075,.078,.07,1),girder:color(.17,.15,.13),plank:color(.24,.19,.13),dark:color(.018,.016,.014,1),
  tank:color(.26,.1,.05),cloth:[color(.46,.36,.22),color(.5,.14,.07),color(.16,.2,.22),color(.36,.31,.22),color(.34,.4,.28)],
});

export function stripOfSheet(width,high){
  // A zig-zag strip standing up: a rib every 0.2 m, 3.5 cm out and in. Faces +Z.
  const ribs=Math.max(2,Math.round(width/.2)),positions=[],indices=[];
  for(let rib=0;rib<=ribs;rib++){const x=-width/2+width*rib/ribs,z=rib%2?.035:-.035;positions.push(x,0,z,x,high,z);}
  for(let rib=0;rib<ribs;rib++){const a=rib*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);
  geometry.computeVertexNormals();return geometry;
}

// Collects pieces by material, each with its own colour in its vertices, and merges them: one mesh a material.
function assembly(){
  const lists={sheet:[],frame:[],cloth:[],lamp:[]},matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),euler=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
  let triangles=0;
  const keep=(kind,geometry,colour)=>{
    if(geometry.hasAttribute('uv'))geometry.deleteAttribute('uv');
    const count=geometry.attributes.position.count,colours=new Float32Array(count*3);
    for(let index=0;index<count;index++){colours[index*3]=colour.r;colours[index*3+1]=colour.g;colours[index*3+2]=colour.b;}
    geometry.setAttribute('color',new THREE.BufferAttribute(colours,3));triangles+=geometry.index.count/3;lists[kind].push(geometry);
  };
  const put=(kind,geometry,colour,x,y,z,turn=[0,0,0])=>{
    matrix.compose(new THREE.Vector3(x,y,z),quaternion.setFromEuler(euler.set(turn[0],turn[1],turn[2],'YXZ')),one);geometry.applyMatrix4(matrix);keep(kind,geometry,colour);
  };
  const box=(kind,w,h,d,colour,x,y,z,turn)=>put(kind,new THREE.BoxGeometry(w,h,d),colour,x,y,z,turn);
  // A bar from one point to another.
  const direction=new THREE.Vector3(),forward=new THREE.Vector3(0,0,1);
  const strut=(kind,a,b,thick,colour)=>{
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const length=direction.length();direction.normalize();
    const geometry=new THREE.BoxGeometry(thick,thick,length);
    matrix.compose(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),quaternion.setFromUnitVectors(forward,direction),one);geometry.applyMatrix4(matrix);keep(kind,geometry,colour);
  };
  return {put,box,strut,lists,get triangles(){return triangles;}};
}

// The tools the shacks are drawn with, for the yards' scrap (tin-town-yards.js): the same colours, sheet and merging, so the scrap
// matches the shacks it lies against.
export function shackKit(){PALETTE??=makePalette();return {assembly,palette:PALETTE,stripOfSheet};}
// Where a ground-floor shack's door is: on its front, at the offset drawStacks gives it (the shack sits square in its slot, so its
// door follows from the slot alone). Each row is {cluster, slot, x, z (the doorway's foot on the front wall), out ({x, z}, the way
// the front faces), deck ({x, z}, the deck's edge in front of the door)}. drawStacks records the same points as it draws.
const doorOf=(cluster,slot)=>{
  const n=cluster.turned?{x:slot.facing,z:0}:{x:0,z:slot.facing},t={x:Math.abs(n.z),z:Math.abs(n.x)};
  const sizeX=cluster.turned?slot.size[1]:slot.size[0],sizeZ=cluster.turned?slot.size[0]:slot.size[1],front=n.x?sizeZ:sizeX;
  const variant=cluster.index*7+slot.slot*3,doorAt=(variant%3-1)*Math.max(0,Math.min(.9,front/2-1));
  const x=slot.x+n.x*sizeX/2+t.x*doorAt,z=slot.z+n.z*sizeZ/2+t.z*doorAt,deckX=slot.cell.w/2+.4,deckZ=slot.cell.d/2+.4;
  return {cluster:cluster.index,slot:slot.slot,x,z,out:n,deck:{x:n.x?slot.x+n.x*deckX:x,z:n.z?slot.z+n.z*deckZ:z}};
};
export function tinTownDoors(land=LAND){
  return [...tinTownLayout(land).clusters,...tinTownWestEnd(land).clusters].flatMap(cluster=>cluster.slots
    .filter(slot=>slot.kind==='shack'&&slot.levels>0).map(slot=>doorOf(cluster,slot)));
}

export const TOWN_WINDOWS=Object.freeze({clusterGapSeconds:.55,riseSeconds:.5,glowWidth:1.9,glowHeight:1.5});
export function createTinTownShacks(serviceShells = []){
  return drawStacks({name:'Tin Town shacks',clusters:tinTownLayout().clusters,seed:0x7157a9,serviceShells,fence:tinTownFence()});
}
// The West End's three blocks and the open west fence (SCABLANDS-LAND-REST): a group of their own, drawn by the same code from their
// own seeded sequence, so the six old blocks keep every draw they had. Their windows light after the old blocks' at the town's waking.
export function createTinTownWestEnd(){
  return drawStacks({name:'Tin Town west end',clusters:tinTownWestEnd().clusters,seed:0x5e57e4,serviceShells:[],westFence:tinTownWestFence(),windowsFrom:CLUSTERS.length});
}
function drawStacks({name,clusters,seed,serviceShells,fence=null,westFence=null,windowsFrom=0}){
  PALETTE??=makePalette();
  const group=new THREE.Group();group.name=name;
  const out=assembly(),{put,box,strut}=out,random=mulberry(seed);
  const pick=list=>list[Math.floor(random()*list.length)];
  const shacks=[],feet=[],specials={},chimneys=[];
  // The panes behind the shutters, one list for each cluster: they light when the town wakes (see `lightWindows` below).
  const panes=clusters.map(()=>[]);let paneCluster=0;
  const landAt=(x,z)=>height(x,z);
  const foot=(x,z)=>{const y=landAt(x,z)-.05;feet.push({x,y,z});return y;};

  // One shack on its deck: four walls of corrugated sheet, a sloping roof that overhangs, a doorway, one or two shuttered
  // windows, a patch or two of other sheet, and sometimes a lamp by the door. `n` is the way the front faces (a unit
  // step along x or z); `sx` and `sz` are its size along x and z; (x, y, z) is the middle of its floor.
  const shack=(x,y,z,sx,sz,h,n,variant)=>{
    const sheet=PALETTE.sheet[variant%PALETTE.sheet.length],wall=(width,wx,wz,turn)=>put('sheet',stripOfSheet(width,h),sheet,wx,y,wz,[0,turn,0]);
    wall(sz,x+sx/2,z,Math.PI/2);wall(sz,x-sx/2,z,-Math.PI/2);wall(sx,x,z+sz/2,0);wall(sx,x,z-sz/2,Math.PI);
    // The roof lies flat as a strip with its ribs running down the slope, then leans 9 to 14 degrees one way or the other.
    const lean=(9+random()*5)*Math.PI/180*(random()<.5?1:-1),roof=stripOfSheet(sx+.8,sz+.8);
    roof.rotateX(-Math.PI/2);roof.translate(0,0,(sz+.8)/2);roof.rotateX(lean);
    put('sheet',roof,PALETTE.sheet[(variant+2)%PALETTE.sheet.length],x,y+h+.2,z);
    box('frame',sx+.5,.12,sz+.5,PALETTE.girder,x,y+h+.04,z);
    // The front: a doorway and windows laid out along the front wall (t runs along it).
    const front=n.x?sz:sx,turn=[0,Math.atan2(n.x,n.z),0],t={x:Math.abs(n.z),z:Math.abs(n.x)};
    const at=(offset,lift,push)=>[x+n.x*(sx/2+push)+t.x*offset,y+lift,z+n.z*(sz/2+push)+t.z*offset];
    const doorAt=(variant%3-1)*Math.max(0,Math.min(.9,front/2-1));
    let [dx,dy,dz]=at(doorAt,1.05,.03);box('frame',.95,2.1,.1,PALETTE.dark,dx,dy,dz,turn);
    [dx,dy,dz]=at(doorAt,2.16,.06);box('frame',1.2,.12,.14,PALETTE.girder,dx,dy,dz,turn);
    for(const side of [-.55,.55]){[dx,dy,dz]=at(doorAt+side,1.05,.06);box('frame',.1,2.1,.14,PALETTE.girder,dx,dy,dz,turn);}
    const windows=1+((variant>>1)%2);
    for(let window=0;window<windows;window++){
      const offset=doorAt>=0?-front/2+.75+window*front*.4:front/2-.75-window*front*.4;
      if(Math.abs(offset-doorAt)<1.2)continue;
      let [wx,wy,wz]=at(offset,1.55,.03);box('frame',.7,.55,.1,PALETTE.dark,wx,wy,wz,turn);
      {const pane=new THREE.PlaneGeometry(TOWN_WINDOWS.glowWidth,TOWN_WINDOWS.glowHeight),[gx,gy,gz]=at(offset,1.55,.13);
        pane.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(gx,gy,gz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,turn[1],0)),new THREE.Vector3(1,1,1)));
        pane.deleteAttribute('normal');panes[paneCluster].push(pane);}
      [wx,wy,wz]=at(offset,1.95,.09);box('frame',.78,.26,.05,PALETTE.plank,wx,wy,wz,[0,turn[1],(variant+window)%2?.6:0]);
    }
    // One shuttered window in the back wall as well, so that a shack shows a window, and at dusk a light, from the side
    // away from its door too (the town's fronts all face south or east; from the north and west it showed bare sheet).
    {const backTurn=[0,Math.atan2(-n.x,-n.z),0],offset=(variant%2?1:-1)*Math.max(0,front/2-1.1);
      const atBack=(lift,push)=>[x-n.x*(sx/2+push)+t.x*offset,y+lift,z-n.z*(sz/2+push)+t.z*offset];
      let [wx,wy,wz]=atBack(1.55,.03);box('frame',.7,.55,.1,PALETTE.dark,wx,wy,wz,backTurn);
      [wx,wy,wz]=atBack(1.95,.09);box('frame',.78,.26,.05,PALETTE.plank,wx,wy,wz,[0,backTurn[1],variant%2?.6:0]);
      const pane=new THREE.PlaneGeometry(TOWN_WINDOWS.glowWidth,TOWN_WINDOWS.glowHeight),[gx,gy,gz]=atBack(1.55,.13);
      pane.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(gx,gy,gz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,backTurn[1],0)),new THREE.Vector3(1,1,1)));
      pane.deleteAttribute('normal');panes[paneCluster].push(pane);}
    for(let patch=0;patch<1+variant%2;patch++){
      const offset=(patch?-1:1)*(front/2-.7)*(doorAt>0?-1:1),[px,py,pz]=at(offset,.7+patch*1.1+random()*.3,.045);
      box('sheet',.9+random()*.4,.7+random()*.4,.05,pick(PALETTE.patch),px,py,pz,turn);
    }
    // A patch on a side wall.
    box('sheet',.05,.8,.9+random()*.5,pick(PALETTE.patch),x+(variant%2?1:-1)*(sx/2+.045),y+1.3,z+(random()-.5)*sz*.5);
    if((variant+3)%5<2){
      const [lx,ly,lz]=at(doorAt+(doorAt>0?-1:1)*.95,1.95,.2);
      box('frame',.08,.08,.3,PALETTE.iron,lx,ly+.2,lz,turn);box('lamp',.2,.28,.2,PALETTE.iron,lx,ly,lz);
    }
    const [doorX,,doorZ]=at(doorAt,0,0);return {x:doorX,z:doorZ};
  };

  // One slot: a stack of shacks on four scaffold legs, each leg standing on the ground at its own point.
  const buildSlot=(cluster,slot)=>{
    paneCluster=clusters.indexOf(cluster);
    const {x,z,levels,size,cell,facing}=slot,h=size[2],n=cluster.turned?{x:facing,z:0}:{x:0,z:facing};
    const halfW=cell.w/2+.3,halfD=cell.d/2+.3,corners=[[-halfW,-halfD],[halfW,-halfD],[-halfW,halfD],[halfW,halfD]];
    const heights=corners.map(([cx,cz])=>landAt(x+cx,z+cz)),base=Math.max(...heights)+DECK_LIFT,top=base+(levels-1)*LEVEL+h+.4;
    corners.forEach(([cx,cz])=>{const low=foot(x+cx,z+cz);box('frame',.24,top-low,.24,PALETTE.girder,x+cx,(low+top)/2,z+cz);});
    const t={x:Math.abs(n.z),z:Math.abs(n.x)},along=cluster.turned?cell.d:cell.w;
    for(let level=0;level<levels;level++){
      const y=base+level*LEVEL;
      box('frame',cell.w+.8,.22,cell.d+.8,PALETTE.plank,x,y-.11,z);
      if(level>0){
        // A walkway on the front with a rail along its outer edge.
        box('frame',n.x?.9:cell.w+.8,.12,n.z?.9:cell.d+.8,PALETTE.plank,x+n.x*(cell.w/2+.85),y-.05,z+n.z*(cell.d/2+.85));
        const rx=x+n.x*(cell.w/2+1.25),rz=z+n.z*(cell.d/2+1.25),span=along+.8,posts=Math.max(1,Math.round(span/1.6));
        box('frame',n.x?.06:span,.07,n.z?.06:span,PALETTE.iron,rx,y+.95,rz);
        for(let post=0;post<=posts;post++){const offset=-span/2+post*span/posts;box('frame',.07,.95,.07,PALETTE.iron,rx+t.x*offset,y+.48,rz+t.z*offset);}
      }
      if(level<levels-1){
        // A ladder at one end of the front, two rails and rungs, up to the next deck; a brace across the back.
        const lx=x+t.x*(along/2+.55),lz=z+t.z*(along/2+.55);
        for(const side of [-.22,.22])box('frame',.06,LEVEL+.2,.06,PALETTE.iron,lx+n.x*side,y+LEVEL/2,lz+n.z*side);
        for(let rung=0;rung<6;rung++)box('frame',n.x?.5:.06,.05,n.z?.5:.06,PALETTE.iron,lx,y+.4+rung*.5,lz);
        const bx=x-n.x*halfW,bz=z-n.z*halfD;
        strut('frame',[bx-t.x*along/2,y,bz-t.z*along/2],[bx+t.x*along/2,y+LEVEL,bz+t.z*along/2],.1,PALETTE.girder);
      }
      const variant=cluster.index*7+slot.slot*3+level*5,sizeX=cluster.turned?size[1]:size[0],sizeZ=cluster.turned?size[0]:size[1];
      const sx=x+(random()-.5)*(cell.w-sizeX)*.5,sz=z+(random()-.5)*(cell.d-sizeZ)*.5;
      const door=shack(sx,y,sz,sizeX,sizeZ,h,n,variant);
      // Three shacks in different clusters (the top of slot 1 in clusters 1, 3 and 5) have a stovepipe, and smoke.
      if(slot.slot===1&&level===levels-1&&cluster.index%2===0){
        const px=sx+sizeX*.25,pz=sz-n.z*sizeZ*.25-n.x*0,top=y+h+1.9;
        box('frame',.26,1.7,.26,PALETTE.iron,px,y+h+1.05,pz);box('frame',.4,.1,.4,PALETTE.iron,px,top+.02,pz);
        chimneys.push({x:px,y:top,z:pz,cluster:cluster.index});
      }
      shacks.push({cluster:cluster.index,slot:slot.slot,level,size:slot.sizeName,x:sx,z:sz,y,door});
    }
  };

  // The water tower: a tank on four girder legs, about 11 m tall, with braces, a ladder, bands and a lid.
  const tower=slot=>{
    const {x,z}=slot,legsAt=[[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]],heights=legsAt.map(([lx,lz])=>landAt(x+lx,z+lz)),base=Math.max(...heights),tankBottom=base+7.6;
    legsAt.forEach(([lx,lz])=>{const low=foot(x+lx,z+lz);box('frame',.34,tankBottom+.2-low,.34,PALETTE.girder,x+lx,(low+tankBottom+.2)/2,z+lz);});
    for(const [level,next] of [[.4,3],[3.4,6.2]]){
      for(const [ax,az,bx,bz] of [[-1.6,-1.6,1.6,-1.6],[1.6,-1.6,1.6,1.6],[1.6,1.6,-1.6,1.6],[-1.6,1.6,-1.6,-1.6]]){
        strut('frame',[x+ax,base+level,z+az],[x+bx,base+next,z+bz],.1,PALETTE.iron);
        strut('frame',[x+ax,base+next,z+az],[x+bx,base+level,z+bz],.1,PALETTE.iron);
      }
    }
    put('frame',new THREE.CylinderGeometry(2.2,2.2,3.2,18),PALETTE.tank,x,tankBottom+1.8,z);
    put('frame',new THREE.CylinderGeometry(.1,2.35,.7,18),PALETTE.iron,x,tankBottom+3.75,z);
    for(const band of [.8,2.4])put('frame',new THREE.CylinderGeometry(2.26,2.26,.12,18),PALETTE.iron,x,tankBottom+.2+band,z);
    for(let rung=0;rung<14;rung++)box('frame',.5,.05,.06,PALETTE.iron,x,base+.6+rung*.55,z+2.0);
    for(const side of [-.25,.25])box('frame',.06,tankBottom-base+.6,.06,PALETTE.iron,x+side,base+(tankBottom-base+.6)/2,z+2.0);
    put('frame',new THREE.CylinderGeometry(.12,.12,tankBottom-base,8),PALETTE.iron,x-1.0,(base+tankBottom)/2,z+2.4);
    specials.tower={x,z,height:tankBottom+4.1-base,base};
  };

  // The radio pole: a thin mast with cross bars, four guy wires and a glowing lamp on top.
  // The watchtower: 16 m of girders, braced every 3 m, with a plank platform and rail, a roof and a warm lamp under it.
  const watchtower=slot=>{
    const {x,z}=slot,half=1.5,legsAt=[[-half,-half],[half,-half],[-half,half],[half,half]],heights=legsAt.map(([lx,lz])=>landAt(x+lx,z+lz)),base=Math.max(...heights),deck=base+12;
    legsAt.forEach(([lx,lz])=>{const low=foot(x+lx,z+lz);box('frame',.3,deck+2.4-low,.3,PALETTE.girder,x+lx,(low+deck+2.4)/2,z+lz);});
    for(const [from,to] of [[.3,3.2],[3.2,6.1],[6.1,9],[9,12]]){
      for(const [ax,az,bx,bz] of [[-half,-half,half,-half],[half,-half,half,half],[half,half,-half,half],[-half,half,-half,-half]]){
        strut('frame',[x+ax,base+from,z+az],[x+bx,base+to,z+bz],.12,PALETTE.iron);
        strut('frame',[x+ax,base+to,z+az],[x+bx,base+from,z+bz],.12,PALETTE.iron);
      }
    }
    box('frame',4.0,.22,4.0,PALETTE.plank,x,deck-.11,z);
    for(const [rx,rz,w,d] of [[0,-1.95,4.0,.07],[0,1.95,4.0,.07],[-1.95,0,.07,4.0],[1.95,0,.07,4.0]])box('frame',w,.07,d,PALETTE.iron,x+rx,deck+.95,z+rz);
    for(const [px,pz] of [[-1.95,-1.95],[1.95,-1.95],[-1.95,1.95],[1.95,1.95],[0,-1.95],[0,1.95],[-1.95,0],[1.95,0]])box('frame',.07,.95,.07,PALETTE.iron,x+px,deck+.48,z+pz);
    put('sheet',new THREE.ConeGeometry(3.3,1.6,4),PALETTE.sheet[0],x,deck+2.4+.8,z,[0,Math.PI/4,0]);
    box('frame',.12,.1,.12,PALETTE.iron,x,deck+2.4,z);
    box('frame',.3,.34,.3,PALETTE.iron,x,deck+1.95,z);box('lamp',.24,.3,.24,PALETTE.iron,x,deck+1.65,z);
    for(let rung=0;rung<22;rung++)box('frame',.5,.05,.06,PALETTE.iron,x,base+.6+rung*.55,z+half+.2);
    for(const side of [-.25,.25])box('frame',.06,deck-base+.2,.06,PALETTE.iron,x+side,base+(deck-base+.2)/2,z+half+.2);
    specials.watchtower={x,z,height:deck+4-base,base};
  };

  const pole=slot=>{
    const {x,z}=slot,low=foot(x,z),tallest=13,base=low+.05;
    put('frame',new THREE.CylinderGeometry(.12,.2,tallest,8),PALETTE.girder,x,low+tallest/2,z);
    for(const [y,span] of [[6,2.2],[9,1.6],[11.8,1.0]]){box('frame',span,.1,.1,PALETTE.iron,x,base+y,z);box('frame',.1,.1,span,PALETTE.iron,x,base+y+.5,z);}
    for(const [gx,gz] of [[1,0],[-1,0],[0,1],[0,-1]])strut('frame',[x+gx*5,landAt(x+gx*5,z+gz*5),z+gz*5],[x,base+tallest-1.5,z],.04,PALETTE.iron);
    box('frame',.3,.36,.3,PALETTE.iron,x,base+tallest+.1,z);box('lamp',.26,.3,.26,PALETTE.iron,x,base+tallest+.45,z);
    specials.pole={x,z,height:tallest+.6,base};
  };

  // Washing lines between neighbouring stacks of a row, with small coloured cloths hung from them.
  const washing=cluster=>{
    const cols=cluster.cols??3,rows=cluster.rows??2,pairs=[];
    for(let row=0;row<rows;row++)for(let column=0;column<cols-1;column++)pairs.push([row*cols+column,row*cols+column+1]);
    for(const [a,b] of pairs){
      if((a+cluster.index)%2)continue;
      const first=cluster.slots[a],second=cluster.slots[b];
      if(first.levels<1||second.levels<1)continue;
      const y=Math.max(landAt(first.x,first.z),landAt(second.x,second.z))+DECK_LIFT+2.4,r=first.cell,s=second.cell,turned=cluster.turned;
      const p0=[first.x+(turned?0:r.w/2+.55),first.z+(turned?r.d/2+.55:0)],p1=[second.x-(turned?0:s.w/2+.55),second.z-(turned?s.d/2+.55:0)];
      const dx=p1[0]-p0[0],dz=p1[1]-p0[1],length=Math.hypot(dx,dz);if(length<1)continue;
      const yaw=Math.atan2(dx,dz);
      box('cloth',.012,.012,length,PALETTE.iron,(p0[0]+p1[0])/2,y,(p0[1]+p1[1])/2,[0,yaw,0]);
      const cloths=Math.max(1,Math.floor(length/.9));
      for(let cloth=0;cloth<cloths;cloth++){
        const u=(cloth+.7)/(cloths+.4);
        box('cloth',.42,.6,.012,PALETTE.cloth[(cloth+cluster.index)%PALETTE.cloth.length],p0[0]+dx*u,y-.3,p0[1]+dz*u,[0,yaw+Math.PI/2,cloth%2?.12:-.1]);
      }
    }
  };

  // The two occupied shells can be hidden independently. Keep building them in the usual order
  // so every other shack gets exactly the same draws for its roof, patches and shutters.
  const occupied = new THREE.Group(), pieces = {sheet: [], frame: [], cloth: [], lamp: []};
  for(const cluster of clusters){
    for(const slot of cluster.slots){
      if (serviceShells.includes(`tin-town-cluster-${cluster.index+1}-slot-${slot.slot+1}`)) {
        const starts = Object.fromEntries(Object.entries(out.lists).map(([kind, list]) => [kind, list.length]));
        buildSlot(cluster,slot);
        for (const [kind, list] of Object.entries(out.lists)) pieces[kind].push(...list.splice(starts[kind]));
      }
      else if(slot.kind==='shack'&&slot.levels>0)buildSlot(cluster,slot);
      else if(slot.kind==='T')tower(slot);
      else if(slot.kind==='P')pole(slot);
      else if(slot.kind==='W')watchtower(slot);
    }
    washing(cluster);
  }

  // The fence: 2 m sheets on posts along the outside of the ring, beginning where the gate's own fence ends and running
  // round, with a gap wherever a road comes in or the ground is not flat.
  const fenceSheets=[];
  for(const {x,z,radians,yaw,high} of fence??[]){
    // The sheet runs along the ring and faces the town.
    const low=foot(x,z);
    put('sheet',stripOfSheet(2,high),PALETTE.sheet[fenceSheets.length%PALETTE.sheet.length],x,low,z,[0,yaw,0]);
    box('frame',.12,high+.3,.12,PALETTE.girder,x-Math.sin(radians),low+(high+.3)/2,z+Math.cos(radians));
    fenceSheets.push({x,z});
  }
  // The open west fence: a standing sheet on its post; a leaning one tipped out from the town about its foot, post and all; a fallen
  // one flat on the ground outside the line with its post beside it; nothing where a sheet is gone.
  for(const [index,{x,z,yaw,high,state,lean}] of (westFence??[]).entries()){
    if(state==='gone')continue;
    const colour=PALETTE.sheet[(index*5+3)%PALETTE.sheet.length],nx=Math.sin(yaw),nz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
    if(state==='fallen'){
      const low=landAt(x,z);
      put('sheet',stripOfSheet(2,high),colour,x,low+.06,z,[-Math.PI/2,yaw,0]);
      strut('frame',[x+ex,low+.07,z+ez],[x+ex-nx*(high+.3),low+.07,z+ez-nz*(high+.3)],.12,PALETTE.girder);
    }else{
      const low=foot(x,z);
      put('sheet',stripOfSheet(2,high),colour,x,low,z,[-lean,yaw,0]);
      const post=foot(x+ex,z+ez),reach=high+.3;
      strut('frame',[x+ex,post,z+ez],[x+ex-nx*Math.sin(lean)*reach,post+Math.cos(lean)*reach,z+ez-nz*Math.sin(lean)*reach],.12,PALETTE.girder);
    }
    fenceSheets.push({x,z,state});
  }

  // Merge each material's pieces, put the wear over everything that does not glow, and report.
  const materials={
    sheet:new THREE.MeshStandardMaterial({name:'shack sheet',vertexColors:true,roughness:.88,metalness:.1,side:THREE.DoubleSide,flatShading:true}),
    frame:new THREE.MeshStandardMaterial({name:'scaffold and planks',vertexColors:true,roughness:.9,metalness:.1}),
    cloth:new THREE.MeshStandardMaterial({name:'washing',vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide}),
    lamp:new THREE.MeshStandardMaterial({name:'warm lamps',color:0x2a1a0a,roughness:.5,emissive:0xff9a38,emissiveIntensity:.8}),
  };
  const wear=createScrapWear({paint:1});
  wear.uniforms.uScrapInverse.value.makeTranslation(TIN_TOWN_CENTRE.x,landAt(TIN_TOWN_CENTRE.x,TIN_TOWN_CENTRE.z),TIN_TOWN_CENTRE.z).invert();
  for(const [kind,list] of Object.entries(out.lists)){
    if(!list.length)continue;
    if(kind!=='lamp')wear.apply(materials[kind]);
    const merged=mergeGeometries(list);for(const geometry of list)geometry.dispose();
    if(kind==='lamp')merged.deleteAttribute('color');
    const mesh=new THREE.Mesh(merged,materials[kind]);mesh.name=`${name}, ${materials[kind].name}`;mesh.castShadow=kind!=='cloth';mesh.receiveShadow=true;group.add(mesh);
  }
  for (const [kind, list] of Object.entries(pieces)) {
    if (!list.length) continue;
    const geometry = mergeGeometries(list);
    for (const piece of list) piece.dispose();
    if (kind === 'lamp') geometry.deleteAttribute('color');
    const mesh = new THREE.Mesh(geometry, materials[kind]);
    mesh.castShadow = mesh.receiveShadow = true;
    occupied.add(mesh);
  }
  occupied.userData.walkState = 'service-shells';
  for (const mesh of [...group.children, ...occupied.children]) {
    if (mesh.material === materials.cloth) {
      mesh.name ||= 'Shack washing';
      mesh.userData.walkThrough = 'washing cloth';
    }
  }
  if (occupied.children.length) group.add(occupied);
  // The windows of the town, dark until it wakes. `lightWindows(seconds)` is given the seconds since the third lamp was lit
  // (null before): the clusters light one after another, 0.55 s apart, each coming up in half a second.
  // Each window's light is one soft patch on the wall: the pane bright in its middle (the size of the window), fading to
  // nothing at the patch's edge, added to what is behind it, so that it reads as lamplight through a shutter from across
  // the town and does not look like a painted square close by.
  const glowMap=(()=>{
    const size=32,data=new Uint8Array(size*size*4),paneU=.58/TOWN_WINDOWS.glowWidth,paneV=.43/TOWN_WINDOWS.glowHeight;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=Math.abs((x+.5)/size*2-1),v=Math.abs((y+.5)/size*2-1);
      const out=Math.max(0,Math.max((u-paneU)/(1-paneU),(v-paneV)/(1-paneV))),soft=Math.hypot(Math.max(0,u-paneU)/(1-paneU),Math.max(0,v-paneV)/(1-paneV));
      const value=out<=0?1:Math.pow(Math.max(0,1-soft),2.2)*.5,index=(y*size+x)*4;
      data[index]=data[index+1]=data[index+2]=Math.round(value*255);data[index+3]=255;
    }
    const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
  })();
  const windowGlow=panes.map((list,index)=>{
    if(!list.length)return null;
    const merged=mergeGeometries(list);for(const geometry of list)geometry.dispose();
    const mesh=new THREE.Mesh(merged,new THREE.MeshBasicMaterial({name:'lit windows',map:glowMap,color:new THREE.Color(1.7,.82,.26),transparent:true,opacity:0,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}));
    mesh.userData.walkThrough='light';mesh.name=`Tin Town lit windows, cluster ${index+windowsFrom+1}`;mesh.visible=false;group.add(mesh);return mesh;
  });
  const lightWindows=seconds=>windowGlow.forEach((mesh,index)=>{
    if(!mesh)return;
    const t=seconds==null?0:Math.max(0,Math.min(1,(seconds-(index+windowsFrom)*TOWN_WINDOWS.clusterGapSeconds)/TOWN_WINDOWS.riseSeconds)),amount=t*t*(3-2*t);
    mesh.visible=amount>0;mesh.material.opacity=amount;
  });
  group.userData={occupied,lightWindows,windowGlow,dispose:()=>glowMap.dispose(),shacks,feet,fence:fenceSheets,clusters:clusters.map(cluster=>({index:cluster.index,rect:cluster.rect,shacks:cluster.shacks})),tower:specials.tower,pole:specials.pole,watchtower:specials.watchtower,chimneys,triangles:out.triangles};
  return group;
}

// Chimney smoke for the shacks that have a stovepipe: a small plume each, eight soft puffs rising about 14 m and all
// drifting the same way (towards +x and +z, a light wind). The puffs are placed from the clock by `animate(seconds)`, the way
// the gate's smoke is; nothing is stored between frames.
const PLUME_PUFFS=8,PLUME_METRES=14,WIND=Object.freeze({x:4.5,z:1.8});
export function createTinTownChimneySmoke(chimneys){
  const group=new THREE.Group();group.name='Tin Town chimney smoke';
  const smoke=createSmokeMaterial(0x6a655e),card=new THREE.PlaneGeometry(1,1),puffs=[];
  chimneys.forEach((chimney,plume)=>{
    for(let index=0;index<PLUME_PUFFS;index++){
      const puff=new THREE.Mesh(card,smoke);puff.name='Chimney smoke of a shack';puff.userData={fade:0,plume,index};puff.renderOrder=2;puff.frustumCulled=false;
      puff.onBeforeRender=()=>{smoke.uniforms.uFade.value=puff.userData.fade;smoke.uniforms.uSeed.value=plume*.57+index*.23;smoke.uniformsNeedUpdate=true;};
      group.add(puff);puffs.push(puff);
    }
  });
  return {group,puffs,animate(seconds){
    for(const puff of puffs){
      const {plume,index}=puff.userData,at=chimneys[plume],age=(seconds*.1+index/PLUME_PUFFS+plume*.37)%1;
      puff.position.set(at.x+WIND.x*age+Math.sin(seconds*.4+index*2.1+plume)*.35*age,at.y+age*PLUME_METRES,at.z+WIND.z*age);
      puff.scale.setScalar(.8+age*3.4);
      puff.userData.fade=Math.min(1,age/.08)*Math.pow(1-age,1.4)*.55;
    }
  }};
}
