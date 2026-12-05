import assert from 'node:assert/strict';
import {sweepObstacle} from '../src/collision.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {newTownRecord} from '../src/world/open/wall-town-notice-rule.js';
import {TALK_RANGE} from '../src/world/open/parts/people.js';
import {FIGHTER_RULES, createFighter, stepFighter} from '../src/onfoot.js';
import {createSolidGrid} from '../src/world/scablands-solids.js';
import {FOOT_GRADE} from '../src/world/scablands-movers.js';
import {scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {canTalkFrom, canUseFrom} from '../src/world/jobs/steps/reach.js';
import {TOWN_KEPT_FIXTURES, townFixtureOwner, CAMP_CRATES, KEPT_BUILDINGS, stepWallTownKept} from '../src/world/open/wall-town-kept-rule.js';
import {TOWN_SHOPS, TOWN_HEARD} from '../src/world/open/content/wall-town-trade.js';
import {TOWN_MARKET_TRACK} from '../src/world/open/content/wall-town-way-in.js';
import {DUSK_START} from '../src/world/open/day-rule.js';
import {wallTownSupportHeight, wallTownClimb} from '../src/world/open/wall-town-ground.js';
import {wallTownSchedule} from '../src/world/open/wall-town-people-rule.js';

// Exact authored footprints reached in this card's one admitted outing. The
// expected exceptions are grouped by local coordinate. A trailing ! records a
// missing interaction approach as well as a missed stand; unmarked objects
// still have an approach. A changed result calls for checking the saved note.
const expectedMisses = [
  ['103,-10',
    'place/bell fixture/wrench'],
  ['101,-54',
    'place/scrap-heap'],
  ['167,-59',
    'place/hook-crane fixture/hook'],
  ['164,-18',
    'shop/flat-tyre person/ma-clutch/flat-tyre'],
  ['123,-9',
    'heard/pie person/ratchet-stallholder-6/market!'],
  ['83,-9',
    'heard/porch person/ratchet-stallholder-1/market!'],
  ['122,-59',
    'fixture/lead/1 fixture/pin/1'],
  ['127.1,-59',
    'fixture/lead/2 fixture/pin/2'],
  ['132.2,-59',
    'fixture/lead/3 fixture/pin/3'],
  ['137.3,-59',
    'fixture/lead/4 fixture/pin/4'],
  ['142.4,-59',
    'fixture/lead/5 fixture/pin/5'],
  ['147.5,-59',
    'fixture/lead/6 fixture/pin/6'],
  ['49.5,44',
    'fixture/rockets'],
  ['65,30.7',
    'fixture/panels'],
  ['138,71',
    'fixture/whistler'],
  ['54,47',
    'fixture/kite'],
  ['91.5,25.5',
    'fixture/book'],
  ['96,25.7',
    'fixture/scrap'],
  ['73,23.8',
    'fixture/crate/glasshouse'],
  ['73,26.4',
    'fixture/crate/mall-road'],
  ['76.5,46',
    'fixture/stack/1'],
  ['76.5,47.5',
    'fixture/stack/2'],
  ['76.5,49',
    'fixture/stack/3'],
  ['76.5,50.5',
    'fixture/stack/4'],
  ['76.5,52',
    'fixture/stack/5'],
  ['85.5,46',
    'fixture/stack/6'],
  ['85.5,47.5',
    'fixture/stack/7'],
  ['85.5,49',
    'fixture/stack/8'],
  ['85.5,50.5',
    'fixture/stack/9'],
  ['85.5,52',
    'fixture/stack/10'],
  ['123,-60',
    'person/ratchet-worker-1/buggy-line'],
  ['137,-60',
    'person/ratchet-worker-3/buggy-line'],
  ['91,-9',
    'person/ratchet-stallholder-2/market!'],
  ['99,-9',
    'person/ratchet-stallholder-3/market!'],
  ['107,-9',
    'person/ratchet-stallholder-4/market!'],
  ['115,-9',
    'person/ratchet-stallholder-5/market!'],
  ['38,-28',
    'person/ratchet-stallholder-1/home-6! person/ratchet-stallholder-6/home-6! person/rattling-1/home-6! person/spanner/home-6! person/ratchet-worker-1/home-6! person/ratchet-worker-6/home-6!'],
  ['52,-28',
    'person/ratchet-stallholder-2/home-7! person/rattling-2/home-7! person/tappet/home-7! person/ratchet-worker-2/home-7! person/ratchet-worker-7/home-7!'],
  ['66,-28',
    'person/ratchet-stallholder-3/home-8! person/rattling-3/home-8! person/bonnet-bill/home-8! person/ratchet-worker-3/home-8! person/ratchet-worker-8/home-8!'],
  ['80,-28',
    'person/ratchet-stallholder-4/home-9! person/rattling-4/home-9! person/lug/home-9! person/ratchet-worker-4/home-9!'],
  ['94,-28',
    'person/ratchet-stallholder-5/home-10! person/rattling-5/home-10! person/ratchet-back-guard/home-10! person/ratchet-worker-5/home-10!'],
  ['-42,-65',
    'person/ratchet-mother-1/home-1!'],
  ['-26,-65',
    'person/ratchet-mother-2/home-2!'],
  ['-10,-65',
    'person/ratchet-mother-3/home-3!'],
  ['-33,35',
    'person/chain/chain-hut person/ratchet-relief-guard/chain-hut'],
  ['157,-13',
    'person/bonnet-bill/band person/ratchet-stallholder-6/flat-tyre'],
  ['14,18',
    'person/ratchet-stores-guard/round person/ratchet-lamp-guard/round'],
  ['-28.8,29',
    'person/ratchet-lamp-guard/round'],
  ['13.2,29',
    'person/ratchet-lamp-guard/round'],
  ['15.2,18',
    'person/ratchet-lamp-guard/round'],
  ['54.2,20',
    'person/ratchet-lamp-guard/round'],
];

function checkExpectedMisses(misses) {
  const expected = expectedMisses.flatMap(([at, ids]) =>
    ids.split(' ').map(id => at + ' ' + id)).sort();
  const found = misses.map(row =>
    [row.x, row.z].join(',') + ' ' + row.id + (row.use ? '' : '!')).sort();
  assert.deepEqual(found, expected, 'Ratchet named reach exceptions changed');
}

function posts(town) {
  const rows = new Map();
  const local = ([x, z, rise]) => {
    x += town.origin.x; z += town.origin.z;
    return {x, z, y: rise ? town.floor + rise : scablandsActorHeightAt(x, z, town.floor)};
  };
  function add(id, position, phase, mode, range, owner) {
    const key = [id, position.x, position.z, position.y, mode].join('/');
    if (!rows.has(key)) rows.set(key, {id, position, phase: new Set(), mode, range, owner});
    rows.get(key).phase.add(phase);
  }
  for (const [id, at] of Object.entries(town.spots)) add('place/' + id, at, 'all', 'hand', 3, 'ratchet/' + id);
  for (const row of TOWN_SHOPS) add('shop/' + row.id, local(row.at), 'open', 'speech', 3);
  for (const row of TOWN_HEARD) add('heard/' + row.id, local(row.at), 'available', 'listen', 5);
  for (const [id, ,x,z,rise] of TOWN_KEPT_FIXTURES)
    add('fixture/' + id, {x:town.origin.x+x,z:town.origin.z+z,y:town.floor+(rise ?? 0)}, 'available', 'hand', 2, townFixtureOwner(id));
  const objects = [
    ['keys',135,67,8,3,'ratchet/house-of-doors/spare-keys'], ['slide',144,68,8,3],
    ['loot-ladder-bottom',36,27,-4,2], ['loot-ladder-top',66,28,0,2],
    ['rockets',49.5,44,0,3], ['panels',65,30.7,0,3,'ratchet/loot-store/own-tin-panels'],
    ['whistler',138,71,11,5,'ratchet/house-of-doors/whistler'], ['kite',54,47,3.6,6,'ratchet/armoury/jinx-kite'], ['book',91.5,25.5,0,2.8,'ratchet/counting-house/account-book'],
    ['scrap',96,25.7,0,2.8,'ratchet/counting-house/scrap-box'], ['drain',36,79,-4,2.5],
    ...CAMP_CRATES.map((camp,i)=>['crate/'+camp,73,23.8+i*2.6,0,2.6]),
    ...Array.from({length:10},(_,i)=>['stack/'+(i+1),i<5?76.5:85.5,46+i%5*1.5,0,2.7,'ratchet/show-night-box/firework-stack-'+i]),
  ];
  for(const [id,x,z,rise,range,owner] of objects)
    add('fixture/'+id,{x:town.origin.x+x,z:town.origin.z+z,y:town.floor+rise},'available','hand',range,owner);
  const phases = [
    ['dawn', {partOfDay:'dawn'}], ['day', {partOfDay:'day'}],
    ['day/inspection', {partOfDay:'day', clockSec: 9*60}],
    ['day/early-close', {partOfDay:'day', clockSec:DUSK_START-60, lamps:2}],
    ['day/bell', {partOfDay:'day', bell:true}], ['dusk', {partOfDay:'dusk'}],
    ['dark/band', {partOfDay:'dark', darkSeconds:10}], ['dark/late', {partOfDay:'dark', darkSeconds:600}],
    ['day/three-lamps', {partOfDay:'day', lamps:3}], ['dark/three-lamps', {partOfDay:'dark', lamps:3, darkSeconds:600}],
    ['day/broom', {partOfDay:'day', asks:{dunkPlace:'broom'}}],
    ['dusk/chair', {partOfDay:'dusk', night:2, asks:{dunkDuty:{night:2,until:600}}}],
  ];
  for (const [phase, options] of phases) for (const person of wallTownSchedule(town, options)) {
    const plan = person.plan;
    for (const stop of plan.stops ?? [plan]) {
      const position = local(stop.at);
      if (options.lamps === 3 && options.partOfDay === 'dark' && person.id === 'ratchet-lamp-guard') position.x += 1.2;
      add('person/' + person.id + '/' + plan.place, position, phase, 'speech', TALK_RANGE, person.id);
    }
  }
  return [...rows.values()];
}

const radius = FIGHTER_RULES.radius;
const body = height => ({halfWidth:radius, halfLength:radius, height});
const measured = body(2), legacy = body(2.5), ordinary = body(FIGHTER_RULES.height);
function obstruction(grid, from, to) {
  return grid.near(from.x, from.z, to.x, to.z, radius).find(s =>
    sweepObstacle(from,to,s,0,s.kind === 'walk-cell' ? measured : s.verticalClearance ? legacy : ordinary));
}

function flood(town, grid) {
  const {origin} = town;
  const cells = new Map(), queue = [];
  const key = (i,j) => 1000*i + j;
  // Record the direction actually traversed. A return edge at an off-grid
  // connector is added only after checking the opposite sweep and support.
  const incoming = new Map();
  function edge(from,to) {
    if (from===to) return;
    if (!incoming.has(to)) incoming.set(to,[]);
    incoming.get(to).push(from);
  }
  function walkEdge(from,to,checkReturn=false) {
    edge(from,to);
    if (checkReturn && Math.abs(scablandsActorHeightAt(from.x,from.z,to.y)-from.y)<.02 &&
        !obstruction(grid,to,from)) edge(to,from);
  }
  const climbAt = new Map(), usedClimbs = new Set();
  const world = sampleWorld('first-night');
  const openRecord = world.open.wallTown = newTownRecord();
  const keptHatches = new Map();
  for (const way of town.ways) {
    openRecord.kept.openings[way.id] = 'open';
    if (way.side === 'roof' && KEPT_BUILDINGS.includes(way.building.slice(8))) keptHatches.set(way.climb,way);
  }
  function applyClimb(p) {
    const regular = wallTownClimb(town,p,{keptDoors:true,walkingGrid:grid});
    if (regular) return regular;
    // The two inner Kept hatches use a menu even when already open. Check
    // its real F offer and select it, then follow the returned landing.
    const candidate = wallTownClimb(town,p,{walkingGrid:grid});
    const way = keptHatches.get(candidate?.id);
    if (!way) return;
    const end = candidate.position;
    if (usedClimbs.has([candidate.id,end.x,end.y,end.z].join('/'))) return;
    const id = 'pass/' + way.id.slice(8);
    const view = {wallTown:town,onFoot:true,fighter:{position:p},interact:true,walkingGrid:grid};
    const context = {world,view}, notice = {dress:'own'};
    const first = stepWallTownKept({},openRecord,notice,{},context,[],0);
    const scene = first.requests.find(row=>row.id==='ratchet/kept');
    if (!scene?.scene.choices.some(choice=>choice.id===id)) return;
    view.interact = false;
    view.jobEvents = [{type:'talkChoice',scene:scene.id,id}];
    const selected = stepWallTownKept(first.state,first.record,notice,{},context,[],0);
    const at = selected.requests.find(command=>command.type==='threadFootPosition')?.place;
    if (at && at.x===end.x && at.y===end.y && at.z===end.z) return candidate;
  }
  for (const link of town.climbs) for (const end of [link.from,link.to]) {
    const a = Math.round(end.x-origin.x), b = Math.round(end.z-origin.z);
    for (let i=a-2; i<=a+2; i++) for (let j=b-2; j<=b+2; j++)
      if (Math.hypot(i+origin.x-end.x,j+origin.z-end.z)<=1.5) climbAt.set(key(i,j), true);
  }
  function cell(i,j) {
    const id = key(i,j);
    if (!cells.has(id)) cells.set(id,{i,j,x:origin.x+i,z:origin.z+j,heights:new Map(),reached:[]});
    return cells.get(id);
  }
  function height(c, feet) {
    if (!c.heights.has(feet)) c.heights.set(feet, scablandsActorHeightAt(c.x,c.z,feet));
    return c.heights.get(feet);
  }
  function enter(from,i,j,connector=false) {
    if (i < -112 || i > 180 || j < -80 || j > 80) return;
    const c = cell(i,j), y = height(c,from.y);
    if (y <= FIGHTER_RULES.seaLevel) return;
    if (Math.abs(y-from.y) > FOOT_GRADE*Math.hypot(c.x-from.x,c.z-from.z)+1e-5) return;
    const existing = c.reached.find(p=>Math.abs(y-p.y)<.01);
    const p = existing ?? {x:c.x,y,z:c.z};
    if (obstruction(grid,from,p)) return;
    walkEdge(from,p,connector);
    if (!existing) { c.reached.push(p); queue.push({c,p}); }
  }
  function joinLattice(p) {
    const a = Math.round(p.x-origin.x), b = Math.round(p.z-origin.z);
    for (let i=a-1;i<=a+1;i++) for (let j=b-1;j<=b+1;j++) enter(p,i,j,true);
  }
  // Doors and the eroded cutting do not always line up with a metre grid.
  // Enter only via a collision-tested approach, then follow the measured centre
  // of the threshold/track in small foot steps before rejoining the flood.
  const paths = new Map();
  const tracks = [TOWN_MARKET_TRACK.map(([x,z]) => ({x:origin.x+x,z:origin.z+z})),
    ...town.ways.filter(w=>w.normal && w.kind!=='window').map(w=>[w.outside,w.at,w.inside])];
  for (const track of tracks) for (const path of [track,[...track].reverse()]) {
    const first=path[0], i=Math.round(first.x-origin.x), j=Math.round(first.z-origin.z);
    for (let a=i-1;a<=i+1;a++) for (let b=j-1;b<=j+1;b++) {
      const k=key(a,b);
      if (!paths.has(k)) paths.set(k,[]);
      paths.get(k).push(path);
    }
  }
  function follow(from,path) {
    let p=from;
    for (const dest of path) {
      const span=Math.hypot(dest.x-p.x,dest.z-p.z), count=Math.max(1, Math.ceil(span/.2)), start=p;
      for (let n=1;n<=count;n++) {
        const x=start.x+(dest.x-start.x)*n/count, z=start.z+(dest.z-start.z)*n/count;
        const to={x,z,y:scablandsActorHeightAt(x,z,p.y)};
        if (Math.abs(to.y-p.y) > FOOT_GRADE*span/count+.00001 || obstruction(grid,p,to)) return;
        walkEdge(p,to,true);
        p=to;
      }
      joinLattice(p);
    }
  }
  // Cross the admitted, one-person gap itself before the flood can fan out.
  // A second seed inside would conceal a shut or obstructed entrance.
  const pathsUsed = new Set();
  const [gateX,gateZ] = TOWN_MARKET_TRACK[0];
  let seed = {x:origin.x+gateX-2,z:origin.z+gateZ};
  seed.y = scablandsActorHeightAt(seed.x,seed.z);
  assert(!obstruction(grid,seed,seed),'Ratchet exterior gate approach is occupied');
  const outside = seed;
  for (let step=1;step<=40;step++) {
    const to={x:origin.x+gateX-2+step*.1,z:seed.z};
    to.y=scablandsActorHeightAt(to.x,to.z,seed.y);
    const hit=obstruction(grid,seed,to);
    assert(!hit && Math.abs(to.y-seed.y)<=FOOT_GRADE*.1+1e-5,
      'Admitted gate blocked at '+[to.x-origin.x,to.z-origin.z]+' by '+(hit?.id ?? 'slope'));
    walkEdge(seed,to,true);
    seed=to;
  }
  joinLattice(seed);
  for (let n=0;n<queue.length;n++) {
    const {c,p} = queue[n];
    for (const path of paths.get(key(c.i,c.j)) ?? []) {
      if(pathsUsed.has(path)) continue;
      const dest=path[0];
      const approach={x:dest.x,z:dest.z,y:scablandsActorHeightAt(dest.x,dest.z,p.y)};
      if (Math.abs(approach.y-p.y) <= FOOT_GRADE*Math.hypot(approach.x-p.x,approach.z-p.z)+.00001 &&
          !obstruction(grid,p,approach)) {
        walkEdge(p,approach,true);
        pathsUsed.add(path); follow(approach,path);
      }
    }
    if (climbAt.has(key(c.i,c.j))) {
      const link = applyClimb(p);
      if (link) {
        const end = link.position, side = [link.id,end.x,end.y,end.z].join('/');
        if (!usedClimbs.has(side) && !obstruction(grid,end,end)) {
          usedClimbs.add(side); edge(p,end); joinLattice(end);
        }
      }
    }
    for (const [di,dj] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]])
      enter(p,c.i+di,c.j+dj);
  }
  const returned = new Set([outside]), back = [outside];
  for (let i=0;i<back.length;i++) for (const earlier of incoming.get(back[i]) ?? []) {
    if (!returned.has(earlier)) { returned.add(earlier); back.push(earlier); }
  }
  const oneWay = queue.filter(({p})=>!returned.has(p));
  assert.equal(oneWay.length,0,'Outward poses without a verified return: '+
    JSON.stringify(oneWay.slice(0,5).map(({p})=>[p.x-origin.x,p.y-town.floor,p.z-origin.z])));
  return {cells,key,usedClimbs,points:queue.length,returned};

}

// Some roofs have no ladder up. From a real, supported roof stand, use
// the ordinary jump and forward controls until the fighter lands on a
// supported pose with a checked walking connection back to the gate.
function leaveRoof(plate,town,course,jobGrid,grid,cells,key,returned) {
  for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for (const along of [0,.35,-.35,.7,-.7]) {
    const x = plate.x+dx*(plate.halfX-.8)+dz*along*plate.halfX;
    const z = plate.z+dz*(plate.halfZ-.8)+dx*along*plate.halfZ;
    const roofY = wallTownSupportHeight(plate,z);
    const from = {x,y:roofY,z};
    if (Math.abs(scablandsActorHeightAt(x,z,roofY)-roofY)>.02 || obstruction(grid,from,from)) continue;
    const at = course.nearest(x,z), car = {...at,arena:{worldJob:{solidGrid:jobGrid}}};
    const fighter = createFighter(course,car,{...at,height:roofY,yaw:Math.atan2(dx,dz)});
    for (let tick=0;tick<360;tick++) {
      stepFighter(course,car,fighter,{jump:tick===0,forward:true,sprint:true});
      if (fighter.respawns || fighter.airHeight || fighter.y>roofY-.5) continue;
      const a=Math.round(fighter.x-town.origin.x), b=Math.round(fighter.z-town.origin.z);
      for (let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++) for(const p of cells.get(key(i,j))?.reached ?? []) {
        const distance=Math.hypot(p.x-fighter.x,p.z-fighter.z);
        if (returned.has(p) && Math.abs(p.y-fighter.y)<=FOOT_GRADE*distance+.00001 &&
            Math.abs(scablandsActorHeightAt(p.x,p.z,fighter.y)-p.y)<.02 && !obstruction(grid,fighter,p))
          return {from,landing:{x:fighter.x,y:fighter.y,z:fighter.z}};
      }
    }
  }
}

// Caller installs the real seeded town and its walking grid with admitted gate and open kept panels.
// Snapshot that outing once, so repeated local flood queries do not reevaluate the same lock state.
export function checkRatchetReach(town, jobGrid, course) {
  const {origin} = town;
  const solids = [...jobGrid.walking.near(origin.x-115,origin.z-83,origin.x+183,origin.z+83,0)];
  assert(solids.some(s=>s.id.startsWith('ratchet-walk/')),'Ratchet measured walking cells must be installed');
  const grid = createSolidGrid(solids,null,2);
  const {cells,key,usedClimbs,points,returned} = flood(town,grid);

  assert(points>1000, 'Ratchet flood must enter the town from the market approach');
  const missingClimbs = [];
  for (const link of town.climbs) for (const [direction, end] of [['up',link.to],['down',link.from]]) {
    const side = [link.id,end.x,end.y,end.z].join('/');
    if (!usedClimbs.has(side)) missingClimbs.push(link.id + '/' + direction);
  }
  assert.deepEqual(missingClimbs, [], 'Every authored climb direction must be reached on the installed walking grid');
  const [ix,iz] = TOWN_MARKET_TRACK.at(-1);
  assert(cells.get(key(ix,iz))?.reached.some(p=>Math.abs(p.y-town.spots['guard-back-door'].y)<.1),
    'The exterior-only flood must enter through to the interior back-door landing');
  const reachedFloors = town.platforms.map(plate => {
    let count=0, returnsToGate=0;
    for(let x=Math.ceil(plate.x-plate.halfX);x<=plate.x+plate.halfX;x++)
      for(let z=Math.ceil(plate.z-plate.halfZ);z<=plate.z+plate.halfZ;z++) {
        if (plate.holes?.some(h=>Math.abs(h.x-x)<=h.halfX&&Math.abs(h.z-z)<=h.halfZ)) continue;
        const level = cells.get(key(x-origin.x,z-origin.z))?.reached.find(p=>Math.abs(p.y-wallTownSupportHeight(plate,z))<.02);
        if (level) { count++; if (returned.has(level)) returnsToGate++; }
      }
    let descent;
    if (plate.roof && !returnsToGate) {
      descent = leaveRoof(plate,town,course,jobGrid,grid,cells,key,returned);
      if (descent) returnsToGate++;
    }
    return {id:plate.id,reached:count,returnsToGate,...(descent && {descent})};
  });
  for (const room of town.rooms)
    assert(reachedFloors.some(p=>p.id===room.id+'/floor' && p.reached>0),'No accessible room floor for '+room.id);
  for (const plate of reachedFloors.filter(p=>p.id.endsWith('/floor') || p.id.endsWith('/roof')))
    assert(plate.returnsToGate > 0,'No demonstrated return to the exterior gate from '+plate.id);
  const misses = [], shopApproaches = new Map(), targets = posts(town);
  for (const row of targets) {
    const to = row.position, i = Math.round(to.x-origin.x), j = Math.round(to.z-origin.z);
    const obstructionAtPost = obstruction(grid,to,to);
    const line = row.mode === 'hand' ? canUseFrom : canTalkFrom;
    let stand = false, use = false;
    const nearby = [];
    function inspect(p) {
      const distance = Math.hypot(p.x-to.x,p.z-to.z);
      const target = {position:to, useSolidId:row.owner};
      const hadUse = use;
      if (row.id.startsWith('person/')) {
        if (!use && canTalkFrom(p,target,TALK_RANGE,grid)) use = true;
      } else if (row.mode === 'listen') {
        if (distance <= row.range && Math.abs(p.y-town.floor) < 2) use = true;
      } else {
        const vertical = row.id.startsWith('shop/') ? 2.5 : 1.6;
        if (!use && distance <= row.range && Math.abs(p.y-to.y) < vertical && line(p,target,Infinity,grid)) use = true;
      }
      if (!hadUse && use && row.id.startsWith('shop/')) shopApproaches.set(row.id.slice(5),p);
      if (!stand && !obstructionAtPost && distance<1.5 && Math.abs(p.y-to.y)<=FOOT_GRADE*distance+.01 &&
          Math.abs(scablandsActorHeightAt(to.x,to.z,p.y)-to.y)<.06 && !obstruction(grid,p,to)) stand = true;
    }
    for (let a=Math.floor(i-row.range-2);a<=i+row.range+2;a++) for (let b=Math.floor(j-row.range-2);b<=j+row.range+2;b++) {
      for (const p of cells.get(key(a,b))?.reached ?? []) {
        nearby.push(p); inspect(p);
      }
    }
    // Retry a missed interaction or a clear but unreached stand at 25 cm.
    // These samples must connect to the entrance flood; none starts at the target.
    if (!use || !stand && !obstructionAtPost) {
      const seen = new Set();
      for(const p of nearby) seen.add([p.x,p.z,p.y].join('/'));
      for(let n=0;n<nearby.length && (!use || !stand && !obstructionAtPost);n++) {
        const p=nearby[n];
        for (const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25],[.25,.25],[.25,-.25],[-.25,.25],[-.25,-.25]]) {
          const x=p.x+dx,z=p.z+dz;
          if(Math.abs(x-to.x)>row.range+1 || Math.abs(z-to.z)>row.range+1) continue;
          const dest={x,z,y:scablandsActorHeightAt(x,z,p.y)}, k=[x,z,dest.y].join('/');
          if(seen.has(k)||Math.abs(dest.y-p.y)>FOOT_GRADE*Math.hypot(dx,dz)+1e-5||obstruction(grid,p,dest)) continue;
          seen.add(k); nearby.push(dest); inspect(dest);
        }
      }
    }
    if (stand && !use && row.id.startsWith('shop/')) shopApproaches.set(row.id.slice(5),to);
    if (stand) use = true;
    if (!stand || !use) misses.push({id:row.id,x:+(to.x-origin.x).toFixed(2),z:+(to.z-origin.z).toFixed(2),
      y:+(to.y-town.floor).toFixed(2),phase:[...row.phase].join(','),stand,use,mode:row.mode,
      solid:obstructionAtPost?.ownerId ?? obstructionAtPost?.id ?? 'route or support'});
  }
  checkExpectedMisses(misses);
  return {targets:targets.length,points,shopApproaches,climbEnds:usedClimbs.size,floors:reachedFloors,misses};
}
