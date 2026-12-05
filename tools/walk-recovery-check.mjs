import assert from 'node:assert/strict';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {createSolidGrid, nearestFreeWalkPoint} from '../src/world/scablands-solids.js';
import {stepMover, FOOT_GRADE} from '../src/world/scablands-movers.js';
import {sweepObstacle} from '../src/collision.js';

export function checkWalkRecovery(course) {
  const origin = {x:4800,z:2100};
  const car = {...course.nearest(origin.x-12,origin.z), arena:{worldJob:{}}};
  const y = course.groundAt(car.s,car.lateral).y;
  const box = (id,x,z,halfX,halfZ) => ({id,kind:'walk-cell',shape:'box',heading:0,
    x:origin.x+x,z:origin.z+z,halfX,halfZ,minY:y-10,maxY:y+10,verticalClearance:true});
  const point = {...origin,y};
  const body = {halfWidth:.34,halfLength:.34,height:2};
  const fill = box('closing-panel',-.65,0,1.5,3), wall = box('independent-thin-wall',.5,0,.025,10);
  const thin = createSolidGrid([fill,wall]);
  // A searcher can exhaust its per-step budget without treating the overlap as clear.
  assert.equal(nearestFreeWalkPoint(thin, point, .34, 'searcher', 0), undefined);
  const escape = nearestFreeWalkPoint(thin,point,.34);
  assert(escape && !sweepObstacle(point,escape,wall,0,body),'escape must stay on the near side of the independent thin wall');

  const cage = [box('centre',0,0,.65,.65),box('east',.55,0,.025,1),box('west',-.55,0,.025,1),
    box('north',0,-.55,1,.025),box('south',0,.55,1,.025)];
  const closed = createSolidGrid(cage);
  assert.equal(nearestFreeWalkPoint(closed,point,.34),undefined,'no reachable free face inside sealed walls');
  const held = stepMover(point,{...point,x:point.x+.04},{grid:{walking:closed},grade:FOOT_GRADE,radius:.34,height:y});
  assert.equal(held.blocked,'solid');
  assert.deepEqual([held.x,held.z],[point.x,point.z],'a mover cannot escape through the sealed wall');

  let local = createSolidGrid([]);
  const walking = {near:(...args)=>local.near(...args)};
  const grid = car.arena.worldJob.solidGrid = {near:walking.near,walking,walkPeople:[]};
  const stand = x => createFighter(course,car,{...course.nearest(origin.x+x,origin.z),height:y});
  const safe = stand(-4);
  stepFighter(course,car,safe);
  const previous = {x:safe.x,z:safe.z};
  const enclosed = stand(0);
  Object.assign(safe,{x:enclosed.x,y:enclosed.y,z:enclosed.z,s:enclosed.s,lateral:enclosed.lateral,groundY:enclosed.groundY});
  local=closed;
  stepFighter(course,car,safe);
  assert(Math.hypot(safe.x-previous.x,safe.z-previous.z)<.01,'a trapped fighter returns to the previous clear foot position');
  stepFighter(course,car,enclosed);
  assert(enclosed.respawns===1 && Math.hypot(enclosed.x-(origin.x-12),enclosed.z-origin.z)<5,
    'a first-tick enclosure recovers at a verified car-side position');
  local=createSolidGrid([]);
  const walkingOut = stand(0);
  local=createSolidGrid([box('deep fill',0,0,30,30)]);
  walkingOut.yaw=0;
  stepFighter(course,car,walkingOut,{forward:true});
  assert(walkingOut.z>origin.z+.02 && !walkingOut.respawns,'normal input can walk outward from a deep initial overlap');
  local=closed;
  for (const fighter of [safe,enclosed])
    assert(!grid.walking.near(fighter.x,fighter.z,fighter.x,fighter.z,.34).some(s=>sweepObstacle(fighter,fighter,s,0,body)));
}
