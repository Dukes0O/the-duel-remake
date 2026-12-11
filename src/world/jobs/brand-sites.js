// Job 2's places come from the town that is drawn, not a second town layout.
// The existing fighter owns every step, collision and choice of direction; the way shown to a walker is worked out in
// brand-ways.js.
import {LAND} from '../scablands-names.js';
import {tinTownLayout, tinTownFence} from '../tin-town-shacks.js';
import {forgePlan} from '../forge-look.js';
import {tinTownGateFor} from '../tin-town-gate.js';
import {scablandsActorHeightAt, scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {BRAND_RULE} from './brand-rule.js';
import {pushOutOfSolids, SOLID_GRID} from '../scablands-solids.js';

export function brandSites(land = LAND) {
  const slots = tinTownLayout(land).clusters.flatMap(cluster => cluster.slots);
  const pump = slots.find(slot => slot.kind === 'T');
  const tower = slots.find(slot => slot.kind === 'W');
  const mast = slots.find(slot => slot.kind === 'P');
  if (!pump || !tower || !mast) throw new Error('Light the Town needs the pump, the water tower and the radio mast.');
  const rule = BRAND_RULE.sites;
  const place = (id, point) => Object.freeze({id, position: Object.freeze({
    x: point.x, y: scablandsSurfaceHeightAt(point.x, point.z), z: point.z,
  })});
  const lamp = (id, point) => Object.freeze({...place(id, point), useSolidId: 'town-lamp-' + id});
  const hearthAt = forgePlan(land).hearth;
  const hearth = place('town-hearth', hearthAt);
  const auntie = place('town-auntie-solder', {x: hearthAt.x + BRAND_RULE.auntieEast,
    z: hearthAt.z + BRAND_RULE.auntieSouth});
  const lamps = Object.freeze([
    lamp('pump', {x: pump.x, z: pump.z + rule.pumpSouth}),
    // Ladders in the folk kit are scenery. The fighter has no ladder action.
    lamp('tower', {x: tower.x + rule.towerEast, z: tower.z}),
    // The third lamp stands in the small yard among the east shacks, beside the radio mast, which is seen over the roofs.
    // It stood 38 m outside the town on the open plates until 17 November 2026, where it lit nothing (Claude's hand play).
    lamp('mast', {x: mast.x + rule.mastEast, z: mast.z - rule.mastNorth}),
  ]);
  // The clear ground in front of the hearth: where a walker gets up after a knockdown, and where the thief sets off.
  const hearthFront = place('hearth-front', {x: hearthAt.x, z: hearthAt.z + rule.hearthApproachSouth});
  const centre = land.at('tin-town');
  const ashEntries = Object.freeze(tinTownFence(land).map((sheet, index) => {
    const dx = centre.x - sheet.x, dz = centre.z - sheet.z;
    const scale = BRAND_RULE.wallEntryInset / Math.hypot(dx, dz);
    return place(`town-wall-${index}`, {x: sheet.x + dx * scale, z: sheet.z + dz * scale});
  }));
  const gate = tinTownGateFor(land).gate;
  const theftPath = Object.freeze([hearthFront,
    place('thief-bay', land.at('tin-town', rule.thiefAlleyEast, rule.thiefAlleySouth)),
    place('thief-south-alley', land.at('tin-town', rule.thiefAlleyEast, rule.thiefGateApproachSouth)),
    place('thief-gate-approach', {x: gate.x, z: land.at('tin-town').z + rule.thiefGateApproachSouth}),
    place('thief-gate', gate)]);
  return Object.freeze({hearth, auntie, lamps, hearthFront, ashEntries, theftPath, towerAtFoot: true});
}

// Suspend before each collision sample. The caller supplies the current grid when resuming.
// A route is first looked for on the alley's own grid. A band narrower than one cell can hold no grid point, so a man
// standing in one finds no way out of it. When no route is found, the grid is halved and the search is run again, up to
// `finerGrids` times, so every route the coarse grid finds is the same as it was (RATCHET-WALKS-BODY).
export function* alleyRouteSearch(actor, goal, entries, options = {}) {
  const finer = options.limits ? BRAND_RULE.alleyFinerGrids : 0;
  let found;
  for (let pass = 0; pass <= finer; pass++) {
    found = yield* alleyGridSearch(actor, goal, entries, {...options, cell: BRAND_RULE.alleyCellMetres / 2 ** pass});
    if (found.route.length) break;
  }
  return found;
}

function* alleyGridSearch(actor, goal, entries, {exact = false, limits, grade, radius = BRAND_RULE.ashRadiusMetres, cell} = {}) {
  const r=BRAND_RULE, gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  let samplesLeft = limits?.samples ?? Infinity;
  function* clear(a,b) {
    const distance=gap(a,b);
    const parts=Math.max(1,Math.ceil(distance/r.alleySampleMetres));
    let y = a.y;
    if (grade !== undefined && !Number.isFinite(y)) y = scablandsSurfaceHeightAt(a.x,a.z);
    const rise = grade * distance / parts;
    for(let i=1;i<=parts;i++) {
      if (samplesLeft-- <= 0) return false;
      const x=a.x+(b.x-a.x)*i/parts,z=a.z+(b.z-a.z)*i/parts;
      const grid = yield;
      const ground = grade === undefined ? scablandsSurfaceHeightAt(x,z) : scablandsActorHeightAt(x,z,y);
      if (grade !== undefined && ground - y > rise) return false;
      if(pushOutOfSolids(x,z,radius,grid,ground).hit)return false;
      y = ground;
    }
    return true;
  }
  if(yield* clear(actor,goal)) return {goal:{...goal},route:[goal]};
  const points=[actor,goal,...entries.map(entry=>entry.position??entry)];
  const minX=Math.min(...points.map(p=>p.x))-r.alleyMarginMetres;
  const minZ=Math.min(...points.map(p=>p.z))-r.alleyMarginMetres;
  const maxX=Math.max(...points.map(p=>p.x))+r.alleyMarginMetres;
  const maxZ=Math.max(...points.map(p=>p.z))+r.alleyMarginMetres;
  const point=node=>({x:minX+node.x*cell,z:minZ+node.z*cell});
  const key=node=>`${node.x},${node.z}`;
  // Link the actor to a clear nearby grid point, even beside a fence.
  const sx=Math.round((actor.x-minX)/cell),sz=Math.round((actor.z-minZ)/cell);
  const starts=[];
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++) {
    const node={x:sx+dx,z:sz+dz};
    if(yield* clear(actor,point(node)))starts.push(node);
  }
  starts.sort((a,b)=>gap(point(a),actor)-gap(point(b),actor));
  const queue=starts,previous=new Map(starts.map(node=>[key(node),null]));
  let end,finish;
  for(let index=0;index<queue.length && index<(limits?.cells ?? Infinity) && samplesLeft>0;index++) {
    if (limits) {
      // Give a town walk a chance to reach a distant post within its cell budget.
      // Ash keeps the original breadth-first order.
      let nearest = index;
      for (let candidate = index + 1; candidate < queue.length; candidate++)
        if (gap(point(queue[candidate]), goal) < gap(point(queue[nearest]), goal)) nearest = candidate;
      [queue[index], queue[nearest]] = [queue[nearest], queue[index]];
    }
    const node=queue[index],here=point(node);
    // A lamp is itself solid. A clear nearby stop is enough to smother it.
    const distance=gap(here,goal);
    if(distance<cell*2 && (!exact || (yield* clear(here,goal)))) {
      const reach=r.smotherRadius-r.ashRadiusMetres;
      const stop=(yield* clear(here,goal))?{...goal}:{x:goal.x+(here.x-goal.x)*Math.min(1,reach/(distance||1)),
        z:goal.z+(here.z-goal.z)*Math.min(1,reach/(distance||1))};
      if(yield* clear(here,stop)) {end=node;finish=stop;break;}
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const next={x:node.x+dx,z:node.z+dz},at=point(next);
      if(at.x<minX||at.x>maxX||at.z<minZ||at.z>maxZ||previous.has(key(next))||!(yield* clear(here,at)))continue;
      previous.set(key(next),node);queue.push(next);
    }
  }
  const route=[];
  for(let node=end;node;node=previous.get(key(node)))route.unshift(point(node));
  if(finish)route.push(finish);
  // Collapse clear stretches; keep every turn needed to clear a solid.
  const smooth=[];let here=actor;
  while(route.length) {
    let index=route.length-1;
    while(index>0&&!(yield* clear(here,route[index])))index--;
    here=route[index];smooth.push(here);route.splice(0,index+1);
  }
  return {goal:{...goal},route:samplesLeft < 0 ? [] : smooth};
}

// Choose alley waypoints only. The existing foot mover owns every actual step.
// Cache a route on the actor so a moving player does not rebuild it each frame.
// `options.budget`: the most collision samples one call may spend on a new route; `options.pool` is the same as a count shared with other calls. A search across the whole town takes half
// a second, and a raider arriving would stand the game still for that long (DAY-4-RAID-STALLS), so a live game works a
// route out over a few steps. Until it is done the man keeps to his old route, or waits where he is if he has none (a route
// is only good from the place it was worked out from, so he must not walk off). A search under way is finished, never
// dropped for a goal that has moved (a man chasing a moving target would never get a route); the next call then notices
// the goal has moved and starts another. Counting samples, not time, keeps every run the same as the last. Without a
// budget the route is worked out at once.
export function brandAshAim(actor, goal, entries, grid, options) {
  let kept = actor.brandAlley;
  const {budget, pool, giveWay, ...searchOptions} = options ?? {};
  if (!kept || Math.hypot(kept.goal.x - goal.x, kept.goal.z - goal.z) > BRAND_RULE.alleyRepathMetres) {
    const walking = grid?.walking ?? grid;
    if (budget === undefined && !pool) {
      const search = alleyRouteSearch(actor, goal, entries, searchOptions);
      let result = search.next();
      while (!result.done) result = search.next(walking);
      kept = result.value;
      actor.brandAlley = kept;
    } else {
      let working = actor.brandSearch;
      if (!working) {
        const run = alleyRouteSearch({x: actor.x, y: actor.y, z: actor.z}, goal, entries, searchOptions);
        working = actor.brandSearch = {goal: {...goal}, run, result: run.next()};
      }
      // DAY-4-RAID-RENDER-BURSTS: with a `pool` ({left}) the samples come from one count shared by every man searching in this step,
      // first come first served, so that the men searching at once cost a step what one man does and not each as much again; the
      // first to arrive is away soonest and the rest follow. Counting samples, not time, keeps every run the same as the last.
      // A man who still has an old route, and so is walking, gives way while anyone else stands waiting for a first route (`giveWay`).
      const limit = pool ? (giveWay && kept ? 0 : pool.left) : budget;
      for (let spent = 0; spent < limit && !working.result.done; spent++) { working.result = working.run.next(walking); if (pool) pool.left--; }
      if (working.result.done) {
        kept = actor.brandAlley = working.result.value;
        actor.brandSearch = null;
      } else if (!kept) return actor;
    }
  }
  while (kept.route.length > 1 && Math.hypot(actor.x - kept.route[0].x, actor.z - kept.route[0].z) < BRAND_RULE.alleyReachMetres)
    kept.route.shift();
  return kept.route[0] ?? actor;
}

// True while some other man is searching for his first route and so stands still (see `giveWay` in brandAshAim).
export const someoneStanding = (actors, actor) => actors.some(other => other !== actor && other.brandSearch && !other.brandAlley);

// Recovery reuses the checked hearth approach and clear points beside a post.
// When every one of those is taken, by men standing round the hearth or the lamp, he gets up at the first of them, wider
// rings coming before that. This used to throw, and the throw stopped the game's frame loop for good (DAY-4-RAID-STALLS).
const RECOVERY_WIDER_RINGS = Object.freeze([1.5, 2.5, 3.5]);
export function brandRecoveryPose(step, place, grid = SOLID_GRID) {
  const at = place.position ?? place;
  const hearth = place.id === step.hearth.id;
  const ring = (centre, metres) => Array.from({length: BRAND_RULE.recoveryDirections}, (_, index) => {
    const angle = index * Math.PI * 2 / BRAND_RULE.recoveryDirections;
    return {x: centre.x + Math.sin(angle) * metres, z: centre.z + Math.cos(angle) * metres};
  });
  const candidates = hearth ? [step.hearthFront.position, ...RECOVERY_WIDER_RINGS.flatMap(metres => ring(step.hearthFront.position, metres))]
    : [...ring(at, BRAND_RULE.recoveryLampMetres), ...RECOVERY_WIDER_RINGS.flatMap(metres => ring(at, BRAND_RULE.recoveryLampMetres + metres))];
  const pose = point => ({...point, y: scablandsSurfaceHeightAt(point.x, point.z), yaw: Math.atan2(at.x - point.x, at.z - point.z)});
  for (const point of candidates) {
    const found = pose(point);
    if ([SOLID_GRID, grid.walking ?? grid].some(solids => pushOutOfSolids(point.x, point.z,
      BRAND_RULE.recoveryClearanceMetres, solids, found.y).hit)) continue;
    return found;
  }
  return pose(candidates[0]);
}
