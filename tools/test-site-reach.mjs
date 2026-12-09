// Run the two story journeys with the same inputs as the laptop, using only an in-memory career.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {App} from '../src/app.js';
import {newWorld} from '../src/world/open/open-record.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {activeTalkStep} from '../src/world/jobs/steps/talk.js';
import {onFootWithinReach, onFootWithinTalk} from '../src/world/open/foot-reach.js';
import {residentPose, residentStand, sitePosition, siteSpot} from '../src/world/open/site-rule.js';
import {radioPlace} from '../src/world/open/content/radio-hill-voice-places.js';
import {playDryPump, pageFunctions as pump} from './scenarios/open-dry-pump.mjs';
import {playRadioHill, pageFunctions as radio} from './scenarios/open-radio-hill-voice.mjs';
import {clearWalk, walksFrom, checkOutpostApproaches, checkShipApproaches} from './site-path-checks.mjs';
import {campStages} from './camp-motion-checks.mjs';
import {campPeople} from '../src/world/open/content/people-sites.js';
import {SITE_NEEDS} from '../src/world/open/content/needs.js';
import {STORY_FIGURES} from '../src/world/jobs/story-people.js';
import {TALK_RANGE} from '../src/world/open/parts/people.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {installOutpostWalking,installShipsWalking,installDamWalking} from '../src/world/sites-walking.js';
import {townOutpostWorld} from '../src/world/neighbours/town-outpost-world.js';
import {setScablandsDeckTown,setScablandsIronLine,getScablandsIronLine,getScablandsDeckTown} from '../src/world/scablands-ground.js';
import {IRON_DAM} from '../src/world/iron-line-layout.js';
import {whoseTools} from '../src/world/open/content/whose-tools-places.js';
import {nightMail} from '../src/world/open/content/night-mail-places.js';
import {theBeacon} from '../src/world/open/content/the-beacon-places.js';
import {longHaul} from '../src/world/open/content/long-haul-places.js';
import {LIGHTS_ID,LIGHTS_LADDER_MARK,LIGHTS_PEOPLE,lightsCrew} from '../src/world/open/content/lights-on-the-whites-places.js';
import {WHITES_LADDER,insideOutline} from '../src/world/deck-plates.js';
import {SHIPS_PLATES} from '../src/world/ships-layout.js';
import {scablandsSurfaceHeightAt as surface} from '../src/world/scablands-ground.js';
import {CAMP_SITES} from '../src/world/open/content/sites.js';

for (const [thread, seed, pages, play] of [
  ['dry-pump', 2, pump, playDryPump], ['radio-hill-voice', 4, radio, playRadioHill],
]) test(thread+' opens its return conversations on the fitted ground', async t => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/26-story-open.json',import.meta.url))).storage;
  const memory = new Map(Object.entries(fixture).map(([key,value])=>[key,JSON.stringify(value)]));
  const oldStorage = globalThis.localStorage, oldWindow = globalThis.window, oldCancel = globalThis.cancelAnimationFrame;
  globalThis.localStorage = {getItem:key=>memory.get(key)??null, setItem:(k,v)=>memory.set(k,String(v)), removeItem:k=>memory.delete(k)};
  globalThis.cancelAnimationFrame = () => {};
  const app = new App();
  t.after(()=>{
    app.duel.state.arena = null;
    app.duel.emit({});
    for (const [key,value] of [['localStorage',oldStorage],['window',oldWindow],['cancelAnimationFrame',oldCancel]]) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  app.audio.unlock=()=>{};
  app.duel.featureFlags=createFeatureFlags({qa:true,storage:null,search:'?flags=story-choices,crew-gear'});
  app.seed=seed;
  assert.ok(app.visitWasteland());
  app.advance(8);
  assert.ok(app.startOpenRoam());
  app.advance(4);
  globalThis.window={__qaApp:app,location:{search:''}};
  const job=()=>app.duel.state.arena.worldJob;
  const screen=()=>job().job.stepState.screen;
  const tested=new Set();

  function checkApproach() {
    const {open,solidGrid} = job(), beat=open.world.open.threads[thread].beat;
    if (!['asking','sign','fitting','other-voice','on-the-air'].includes(beat)) return;
    const feet=app.duel.state.fighter, grid=solidGrid.walking;
    assert.ok(grid.near(feet.x-20,feet.z-20,feet.x+20,feet.z+20,0).some(s=>s.id.startsWith('site-walk/')));
    assert.ok(clearWalk(grid,feet,feet),beat+' stands on free ground');
    const view={onFoot:app.duel.state.onFoot,player:feet,walkingGrid:grid};
    const reachable=thread==='dry-pump'
      ? onFootWithinTalk(view,grid.personPosition('marigold'),2.5,'marigold')
      : onFootWithinReach(view,radioPlace(['radio-hill','porch'],sitePosition('radio-hill',seed)),2.5);
    assert.ok(reachable,beat+' has a clear approach');
    tested.add(beat);
  }
  function act(name,...args) {
    if (name==='select'||name==='choose') {
      const index=screen().options.findIndex(row=>row.words.includes(args[0]));
      assert.ok(index >= 0, args[0]);
      job().talkAction = {type:'select', index};
      app.advance(.2);
      return;
    }
    if (name==='interact'||name==='use') checkApproach();
    return pages[name](...args);
  }
  function wait(name,...args) {
    if (name==='talkReady') return assert.equal(activeTalkStep(app.duel.state)?.id,args[0]);
    if (name==='decisionReady'||name==='choiceReady') {
      const words=args.at(-1);
      for(let i=0;i<48 && activeTalkStep(app.duel.state);i++) {
        if(screen().options?.some(row=>row.words.includes(words)))return;
        job().talkAction = {type:'advance'};
        app.advance(.12);
      }
      assert.fail('missing decision '+words);
    }
    assert.ok(act(name,...args),name+' '+args.join(' '));
  }
  await play(act,wait,()=>{});
  assert.ok(tested.has(thread==='dry-pump'?'fitting':'other-voice'));
});


function checkStops(walking,site,at,seed,stage,grid,world) {
  const entry=siteSpot(site,seed,'car-stop');
  const free=walksFrom(walking,entry,at,34);
  assert.ok(free.length>1,site+' has a connected walking approach');
  const label=[site,seed,stage].join('/');
  function beside(stop,target,range,owner,speech=false) {
    assert.ok(target,label+'/'+stop+' is registered');
    assert.ok(free.some(feet=>{
      if(Math.hypot(feet.x-target.x,feet.z-target.z)>range || !clearWalk(walking,feet,feet))return false;
      const view={onFoot:true,player:feet,walkingGrid:walking};
      return speech ? onFootWithinTalk(view,target,range,owner) : onFootWithinReach(view,target,range,owner);
    }),label+'/'+stop+' needs free ground within '+range+' m');
  }
  if(stage==='burned'){
    for(const spot of ['stove','pump','tent'])beside('search/'+spot,siteSpot(site,seed,spot),2.25);
    return;
  }
  for(const person of campPeople(site)) {
    const profile=STORY_FIGURES[person.figure];
    for(const phase of ['dawn','day','dusk','dark']){
      const routine=person.routine[phase]??person.routine.day;
      const stops=new Map();
      for(const name of [routine.at,routine.around,...(routine.stops??[]).map(row=>row.at)].filter(Boolean))
        stops.set(name[1],residentStand(site,seed,name[1]));
      // A wander has five seeded pauses around its authored centre. Sample the real routine through a full circuit.
      if(routine.kind==='wander') for(let time=0;time<240;time+=.5){
        const pose=residentPose(person,world,{partOfDay:phase,routineTime:time},profile.pace,true);
        if(pose.action==='stand') stops.set(pose.position.x+','+pose.position.z,pose.position);
      }
      if(routine.kind==='wander')assert.equal(stops.size,6,person.id+' covers the centre and five seeded pauses');
      for(const [name,position] of stops){
        grid.setSitePeople([{id:person.id,position,radius:profile.radius,height:profile.height}]);
        beside([person.id,phase,name].join('/'),walking.personPosition(person.id),TALK_RANGE,person.id,true);
      }
    }
  }
  grid.setSitePeople([]);
  for(const need of SITE_NEEDS.filter(row=>row.site===site))
    for(const spot of need.targets??[]) {
      const cart=spot==='cart'&&walking.cartPosition?.();
      beside(need.id+'/'+spot,cart||siteSpot(site,seed,spot),2.25,cart?'glasshouse/cart':undefined);
    }
  for(const [beat,scene] of Object.entries(whoseTools.scenes)){
    if(scene.at?.[0]===site && scene.by==='foot')
      beside('whose-tools/'+beat,whoseTools.place(scene.at,world),scene.within);
  }
  if(site==='bus-ring')beside('whose-tools/buggy-work',whoseTools.place([site,'buggy-work'],world),2.5);
  if(site==='bus-ring')beside('long-haul/loading',longHaul.place(longHaul.scenes.loading.at,world),longHaul.scenes.loading.within);
  if(site==='radio-hill'){
    const scene=nightMail.scenes['the-spare'];
    beside('night-mail/the-spare',nightMail.place(scene.at,world),scene.within);
  }
  const pump=siteSpot(site,seed,'pump');
  if(pump)beside('dry-pump/fitting',pump,2.5);
  if(site==='radio-hill'){
    for(const spot of ['hut','set','truck'])beside(spot,siteSpot(site,seed,spot),2.25);
    const door=siteSpot(site,seed,'door'), hetty=STORY_FIGURES.hetty;
    grid.setSitePeople([{id:'hetty',position:door,radius:hetty.radius,height:hetty.height}]);
    for(const [beat,range] of [['other-voice',2.5],['on-the-air',2.5],['set-asked',2.5],['called-three-nights',3]])
      beside(beat,radioPlace([site,'porch'],at),range);
    grid.setSitePeople([]);
  }
}
for(const site of CAMP_SITES) test(site.id+' routine stops and story uses at every placement',()=>{
  const seen=new Set();
  for(let seed=1;seed<=100 && seen.size<site.where.length;seed++){
    const here=sitePosition(site.id,seed),key=here.x+','+here.z;
    if(seen.has(key))continue;
    seen.add(key);
    campStages(site.id, seed, checkStops);
  }
  assert.equal(seen.size,site.where.length);
});
function checkShipStories(grid) {
  const walking=grid.walking;
  const world=newWorld({seed:4});
  world.open.threads[LIGHTS_ID] = {beat:'aboard'};
  world.ledger.made.push(LIGHTS_LADDER_MARK);
  const plate=SHIPS_PLATES.find(row=>row.id===WHITES_LADDER.to);
  const top={...WHITES_LADDER.top,y:plate.y};
  const deck=walksFrom(walking,top,top,50,()=>plate.y,(x,z)=>insideOutline(plate.outline,x,z));
  const foot=WHITES_LADDER.foot;
  const shore=walksFrom(walking,{...foot,y:surface(foot.x,foot.z)},foot,18);
  function check(points,target,range,speaker,name) {
    assert.ok(points.some(feet=>Math.hypot(feet.x-target.x,feet.z-target.z)<=range &&
      clearWalk(walking,feet,feet) && onFootWithinTalk({player:feet,onFoot:true,walkingGrid:walking},target,range,speaker)),
      name+' needs a free speaking position on its level');
  }
  const crew=lightsCrew(world,null,'day');
  for(const person of crew){
    const stand={...person.position,y:person.deckHeight};
    assert.ok(insideOutline(plate.outline,stand.x,stand.z) && clearWalk(walking,stand,stand),person.id+' stands on clear deck');
  }
  grid.setSitePeople(crew.map(person => {
    const figure = LIGHTS_PEOPLE.find(row => row.id === person.id).figure;
    const {radius, height} = STORY_FIGURES[figure];
    return {id:person.id, position:{...person.position, y:person.deckHeight}, radius, height};
  }));
  for(const person of crew)check(deck,walking.personPosition(person.id),TALK_RANGE,person.id,'lights/'+person.id);
  grid.setSitePeople([]);
  for(const [beat,scene] of Object.entries(nightMail.scenes)){
    if(scene.at?.[1]!=='ladder')continue;
    const point=nightMail.place(scene.talkAt??scene.at,world);
    check(shore,{...point,y:surface(point.x,point.z)},scene.talkWithin??scene.within,scene.speaker,'night-mail/'+beat);
  }
  for(const beat of ['with-wick','lantern']){
    const scene=theBeacon.scenes[beat], point=theBeacon.place(scene.at,world);
    check(beat==='with-wick'?deck:shore,{...point,y:beat==='with-wick'?plate.y:surface(point.x,point.z)},scene.within,scene.speaker,'beacon/'+beat);
  }
}

test('outpost residents, ship ladders and dam use the fitted site geometry',()=>{
  const grid=createJobSolidGrid(),town=townOutpostWorld();
  installOutpostWalking(grid,town);
  for(const post of town.outposts)checkOutpostApproaches(grid.walking,post);
  const ships=getScablandsDeckTown(),iron=getScablandsIronLine();
  try{
    setScablandsDeckTown(true);
    setScablandsIronLine(true);
    for(const boatHome of [false,true]){
      installShipsWalking(grid, {boatHome});
      checkShipApproaches(grid.walking);
      checkShipStories(grid);
    }
    for(const gateBroken of [false,true]){
      installDamWalking(grid,{gateBroken});
      const cells=grid.walking.near(IRON_DAM.x,IRON_DAM.z,IRON_DAM.x,IRON_DAM.z,5);
      assert.ok(cells.some(row=>row.ownerId===(gateBroken?'gate-broken':'gate-whole')));
      const path=[];
      for(let dz=-3;dz<=4;dz+=.25){
        const x=IRON_DAM.x+dz*Math.sin(IRON_DAM.gateHeading),z=IRON_DAM.z+dz*Math.cos(IRON_DAM.gateHeading);
        path.push({x,z,y:surface(x,z)});
      }
      assert.equal(path.slice(1).every((to,i)=>clearWalk(grid.walking,path[i],to)&&clearWalk(grid.walking,to,path[i])),gateBroken);
    }
  } finally {
    setScablandsIronLine(iron);
    setScablandsDeckTown(ships);
  }
});
