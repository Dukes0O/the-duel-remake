import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createFighter,stepFighter} from '../src/onfoot.js';
import {thingPoint} from '../src/town/town-world-things.js';
import {townOutpostWorld} from '../src/town/town-outpost-world.js';

test('walk up and down the drawn outpost gangway and platform at 120 Hz',()=>{
  const outposts = townOutpostWorld();
  const job = {id:'town-drive',kind:'town-drive',layout:{outposts,roads:[],walkers:[],solids:[]},steps:[{kind:'roam'}]};
  const duel = new Duel({seed:29,featureFlags:{'hidden-road':true,'wasteland-town':true}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands',mode:'world-job',opponents:[],job}));
  const {course,state} = duel;
  for (const [id,entry,target] of [
    ['deck-town',[-4.85,-9.5],[-4.85,3.1]],
    ['rail-halt',[-6,-1],[-3.12,-1]],
  ]) {
    const post = outposts.outposts.find(p=>p.id===id);
    const start = thingPoint(post,...entry), end = thingPoint(post,...target);
    const fighter = createFighter(course,state,course.nearest(start.x,start.z));
    const walk = goal => {
      fighter.yaw = Math.atan2(goal.x-fighter.x,goal.z-fighter.z);
      for (let tick=0; tick<720 && Math.hypot(goal.x-fighter.x,goal.z-fighter.z)>.06; tick++)
        stepFighter(course,state,fighter,{forward:true});
      assert.ok(Math.hypot(goal.x-fighter.x,goal.z-fighter.z)<.07,id+' can walk to '+JSON.stringify(goal));
    };
    walk(end);
    const standing = post.base+post.people[0].lift;
    assert.ok(Math.abs(fighter.y-standing)<.02,id+' feet are on the drawn floor');
    walk(start);
    assert.ok(Math.abs(fighter.y-course.groundAt(fighter.s,fighter.lateral).y)<.02,id+' returned to ground');
  }
});
