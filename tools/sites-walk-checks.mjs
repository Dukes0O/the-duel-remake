import {checkCampApproaches,clearWalk} from './site-path-checks.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {prepareShipsSolids} from '../src/world/ships-solids.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {townOutpostWorld} from '../src/town/town-outpost-world.js';
import {IRON_DAM} from '../src/world/iron-line-layout.js';
import {SHIPS} from '../src/world/ships-layout.js';

function outing(flags, definition) {
  const duel = new Duel({seed: 29, featureFlags: {'hidden-road': true, ...flags}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId:'scablands', mode:'world-job', opponents:[], job:definition}));
  duel.state.countdown = 0;
  for (let i = 0; i < 3; i++) duel.step(1 / 60);
  return duel.state.arena.worldJob.solidGrid;
}
function measured(grid, at, id) {
  const query = [at.x - 12, at.z - 12, at.x + 12, at.z + 12, 0];
  const cells = grid.walking?.near(...query).filter(s => s.id.startsWith('site-walk/' + id + '/')) ?? [];
  assert.ok(cells.length, id + ' uses the fitted walking skin during the outing');
  assert.ok(!grid.near(...query).some(s => s.id.startsWith('site-walk/')), 'vehicle grid keeps its original geometry');
}
for (const id of ['glasshouse','radio-hill','bus-ring']) test('camp walker at ' + id, () => {
  const job = openRoamJob({}, 29);
  const grid = outing({'story-choices':true}, job);
  const at=sitePosition(id,job.open.world.open.landSeed);
  measured(grid,at,id);
  checkCampApproaches(grid.walking,id,at,job.open.world.open.landSeed);
});
test('town outpost walkers', () => {
  const outposts = townOutpostWorld();
  const job = {id:'town-drive',kind:'town-drive',layout:{outposts, roads:[], walkers:[], solids:[]},steps:[{kind:'roam'}]};
  const grid = outing({'wasteland-town':true}, job);
  for (const post of outposts.outposts) measured(grid, post, 'outpost/' + post.id);
});
test('dam walker at the rail gate', () => {
  const grid = outing({'iron-line':true}, openRoamJob({},29));
  measured(grid, IRON_DAM, 'dam');
});
test('ship walkers at each hull', async () => {
  await prepareShipsSolids({enabled:id=>id==='deck-town'});
  const grid = outing({'deck-town':true}, openRoamJob({},29));
  for (const ship of SHIPS) measured(grid, ship, 'ship-' + ship.id);
});

for (const action of ['speech','repairs']) test('camp '+action+' needs a clear line', async () => {
  const {sitesPart}=await import('../src/world/open/parts/sites.js');
  const {sampleWorld}=await import('../src/world/open/samples.js');
  const {siteSpot,visitNeed}=await import('../src/world/open/site-rule.js');
  const {landSite}=await import('../src/world/open/content/sites.js');
  const world=sampleWorld('first-night'), seed=world.open.landSeed;
  const site=landSite('glasshouse');
  world.open.found=[...new Set([...world.open.found,site.id])];
  // Pick a memory-only outing with a wrench job at the Glasshouse.
  while(visitNeed(site,world)?.kind!=='mend') world.seed++;
  const need=visitNeed(site,world);
  const check=(name,person)=>{
    const target=siteSpot(site.id,seed,name), from={...target,x:target.x-.8};
    const wall={id:'test-sheet',kind:'walk-cell',shape:'box',heading:0,x:target.x-.4,z:target.z,
      y:target.y,minY:target.y,maxY:target.y+2.5,height:2.5,halfX:.02,halfZ:3};
    const view={checkpointsEnabled:true,onFoot:true,interact:true,fighter:{position:from},player:{position:from},
      siteInput:person?{person}:undefined,walkingGrid:{near:()=>[wall]}};
    const evaluate=()=>sitesPart.step({site:site.id,night:world.ledger.night,need:need.id,arrivedAt:0},
      {world,view,seconds:1,holds:[]},1);
    const blocked=evaluate();
    view.walkingGrid={near:()=>[]};
    const clear=evaluate();
    if(person){
      assert.ok(clear.requests.some(r=>r.type==='talk'));
      assert.ok(!blocked.requests.some(r=>r.type==='talk'),'sheet blocks camp speech');
    } else {
      assert.ok(clear.state.repair?.seconds>0);
      assert.ok(!blocked.state.repair?.seconds,'sheet blocks the wrench');
    }
  };
  if(action==='speech') check(site.meeting,site.leader);
  else check(need.targets[0]);
});

test('ships ladders need an unobstructed F approach', async () => {
  const {SHIPS_LADDERS}=await import('../src/world/ships-layout.js');
  const {stepRoam}=await import('../src/world/open/roam-step.js');
  const ladder=SHIPS_LADDERS.find(l=>l.from==='ground');
  const foot=ladder.foot, y=-2, from={x:foot.x-.9,z:foot.z,y};
  const sheet={id:'steel between player and rungs',kind:'walk-cell',shape:'box',heading:0,x:foot.x-.45,z:foot.z,
    y,minY:y,maxY:y+3,height:3,halfX:.025,halfZ:1};
  const attempt=rows=>stepRoam({},{},{onFoot:true,open:{deckTown:true},fighter:from,interact:true,walkingGrid:{near:()=>rows}});
  assert.ok(attempt([]).events.some(e=>e.type==='climbed'));
  assert.ok(!attempt([sheet]).events.some(e=>e.type==='climbed'),'sheet blocks reaching the rungs');
});

for (const family of ['camps','outposts','ships','iron']) test(family+' matches a new cut of the shipping drawings',async()=>{
  const {cutSites}=await import('./sites-outlines.mjs');
  const {siteWalkData}=await import('../src/world/sites-walk-data.js');
  const actual=await cutSites(family);
  for(const [key,packed] of Object.entries(actual)){
    assert.ok(packed.length>0 && packed.length%(key.startsWith('support/')?9:6)===0,key+' has complete boxes');
    assert.deepEqual(siteWalkData[family][key],packed,key+' walking bounds changed since the drawing');
  }
  assert.deepEqual(Object.keys(siteWalkData[family]),Object.keys(actual));
});

test('outpost gates and occupied ground are reachable on foot', async()=>{
  const {checkOutpostApproaches}=await import('./site-path-checks.mjs');
  const outposts=townOutpostWorld({outposts:Object.fromEntries(['dot','quill','tam','imre','pim'].map(id=>[id,{protected:true}]))});
  const grid=outing({'wasteland-town':true},{id:'town-drive',kind:'town-drive',layout:{outposts,roads:[],walkers:[],solids:[]},steps:[{kind:'roam'}]});
  for(const post of outposts.outposts) checkOutpostApproaches(grid.walking,post);
});

test('ship ladder landings and their return work from the shore', async()=>{
  const {checkShipApproaches}=await import('./site-path-checks.mjs');
  await prepareShipsSolids({enabled:id=>id==='deck-town'});
  const grid=outing({'deck-town':true},openRoamJob({},29));
  checkShipApproaches(grid.walking);
});

test('the dam gate opens a real foot passage in both directions', async()=>{
  const {installDamWalking}=await import('../src/world/sites-walking.js');
  const {createJobSolidGrid}=await import('../src/world/scablands-solids.js');
  const {ironLineSolids}=await import('../src/world/iron-line-layout.js');
  const {setScablandsIronLine,scablandsSurfaceHeightAt:surface}=await import('../src/world/scablands-ground.js');
  const grid=createJobSolidGrid();
  setScablandsIronLine(true);
  try {
    const c=Math.cos(IRON_DAM.gateHeading),s=Math.sin(IRON_DAM.gateHeading);
    const path=[];
    for(let dz=-3;dz<=4;dz+=.25){
      const x=IRON_DAM.x+dz*s,z=IRON_DAM.z+dz*c;
      path.push({x,z,y:surface(x,z)});
    }
    for(const gateBroken of [false,true,false]){
      grid.setOpenSolids('iron-line',ironLineSolids({gateBroken}));
      installDamWalking(grid,{gateBroken});
      const passes=path.slice(1).every((p,i)=>clearWalk(grid.walking,path[i],p)&&clearWalk(grid.walking,p,path[i]));
      assert.equal(passes,gateBroken,'walking route follows the state of the gate');
    }
  } finally {setScablandsIronLine(false);}
});

for (const kind of ['camp','outpost']) test(kind+' people occupy their drawn positions and yield to a walker',async()=>{
  const {stepSitePeople}=await import('../src/world/site-people.js');
  const {stepNight1WalkPeople}=await import('../src/world/jobs/night-1-walk.js');
  const {createJobSolidGrid}=await import('../src/world/scablands-solids.js');
  const {sampleWorld}=await import('../src/world/open/samples.js');
  const {siteSpot}=await import('../src/world/open/site-rule.js');
  const posts=townOutpostWorld(), world=sampleWorld('first-night');
  const job={solidGrid:createJobSolidGrid(),definition:{layout:{outposts:posts}},
    open:{world,parts:{sites:{marketSites:true,routineTime:0,partOfDay:'day'}}}};
  const post=posts.outposts.find(p=>p.id==='dot-diner');
  const anchor=kind==='outpost'?post.people[0].home:siteSpot('radio-hill',world.open.landSeed,'door');
  const id=kind==='outpost'?post.people[0].id:'hetty';
  stepSitePeople(job,anchor,true,1/60,{outposts:kind==='outpost',camps:kind==='camp'});
  const walker=job.solidGrid.walkPeople.find(person=>person.id===id);
  assert.ok(walker,id+' has a body');
  const rows=()=>job.solidGrid.walking.near(walker.x,walker.z,walker.x,walker.z,1);
  assert.ok(rows().some(body=>body.id===id));
  assert.ok(!job.solidGrid.near(walker.x,walker.z,walker.x,walker.z,1).some(body=>body.id===id));
  const point={x:walker.x,z:walker.z-.85,y:walker.y};
  stepNight1WalkPeople(job.solidGrid,point,{x:0,z:1},.34,1/120);
  assert.ok(job.solidGrid.walkPose(id),id+' stepped out of the way');
});

for(const [id,seed] of [['glasshouse',1],['glasshouse',2],['glasshouse',7],['radio-hill',1],['radio-hill',3],['radio-hill',4],['bus-ring',1]]) {
  test(id+' cast follows the installed geometry at placement '+seed,async()=>{
    const {campMotion,campStages}=await import('./camp-motion-checks.mjs');
    campMotion(id,seed);
    campStages(id,seed,checkCampApproaches);
  });
}
