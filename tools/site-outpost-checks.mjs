import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createFighter,stepFighter} from '../src/onfoot.js';
import {thingPoint} from '../src/world/neighbours/town-world-things.js';
import {townOutpostWorld} from '../src/world/neighbours/town-outpost-world.js';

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

test('Bo can get from the school to his aside spot without crossing the fuselage',async()=>{
  const {stepSitePeople} = await import('../src/world/site-people.js');
  const {installOutpostWalking} = await import('../src/world/sites-walking.js');
  const {createJobSolidGrid} = await import('../src/world/scablands-solids.js');
  const {clearCampStep} = await import('../src/world/camp-route.js');
  const layout = {outposts:townOutpostWorld({outposts:{quill:{protected:true}}})};
  const job = {solidGrid:createJobSolidGrid(),definition:{layout}};
  installOutpostWalking(job.solidGrid,layout.outposts);
  const school = layout.outposts.outposts.find(p=>p.id==='plane-school');
  const bo = school.people.find(p=>p.who==='Bo');
  let previous = bo.home;
  for (let tick=0;tick<1800;tick++) {
    stepSitePeople(job,bo.home,false,1/60,{outposts:true});
    const person = job.siteCast.get(school.id).find(actor=>actor.id===bo.id);
    assert.ok(clearCampStep(job.solidGrid.walking,previous,person.position,person),'Bo crosses a school fitting');
    previous = {...person.position};
  }
  assert.ok(Math.hypot(previous.x-bo.aside.x,previous.z-bo.aside.z)<.1,'Bo arrived at his aside spot');
});
