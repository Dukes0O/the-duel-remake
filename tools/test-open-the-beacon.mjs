import assert from 'node:assert/strict';
import {Group} from 'three';
import story from '../src/story/threads/content/the-beacon.js';
import market from '../src/story/threads/content/market-day.js';
import toolsStory from '../src/story/threads/content/whose-tools.js';
import {directThreads} from '../src/story/threads/director.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {openMapMarks} from '../src/world/open/map-marks.js';
import {MARKET_PLACES} from '../src/world/open/content/market-day-places.js';
import {lightsPlaces, lightsWeather} from '../src/world/open/content/lights-on-the-whites-places.js';
import {siteSpot, sitePosition} from '../src/world/open/site-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {namedThrow} from '../src/story/ledger.js';
import {bankOpenHearth, savedLedger} from '../src/story/ledger-save.js';
import {DARK_START} from '../src/world/open/day-rule.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {playFriendsHeadless,pageFunctions,pageSource} from './open-friends-harness.mjs';
import {run as scenario} from './scenarios/open-the-beacon.mjs';

const id=story.id;
assert.ok(OPEN_THREADS.includes(story),'the open-land roster includes The beacon');
const {beaconPlace,beaconLampLit,beaconTrialLit,theBeacon}=await import('../src/world/open/content/the-beacon-places.js');
const base=()=>newWorld({seed:1234,night:7,embers:8});
const apply=(world,effects,id='fixture')=>applyEffects(world,{id,effects}).world;
const from=(beat,effects=[])=>apply(base(),[{type:'thread',id,to:beat},...effects]);
const point=(place)=>beaconPlace(place,base());
const foot=point(['bell-buoy','lamp-housing']), cargo=point(['bell-buoy','unload']),
  bell=point('bell-buoy'), galley=point([id,'galley']), ashore=point([id,'landing']), salt=point([id,'firm-salt']);
const parts=[createThreadsPart([story]),missionsPart];
const begin=world=>beginOpenLand({id:'roam',steps:[{kind:'roam'}],open:{world}});
const frame=(open,at,extra={},dt=.1)=>stepOpenLand(open,{openRoam:true,checkpointsEnabled:true,partOfDay:'dark',
  player:{position:at},carPosition:at,missionHeightAt:()=>0,...extra},dt,parts);
const step=(...args)=>frame(...args).open;
const record=open=>open.world.open.threads[id];
const has=(open,name)=>open.world.ledger.marks.includes(id+'/'+name);
const day=(open,night)=>({...open,world:{...open.world,ledger:{...open.world.ledger,night}}});
const choice=(open,beat,pick)=>{
  const scene=id+'/'+beat+'/decision';
  return step(open,foot,{onFoot:true,jobEvents:[{type:'talkChoice',scene,id:scene+'/'+pick}]});
};
const made={type:'made',id:id+'/lamp'}, found={type:'find',site:'bell-buoy'}, valve={type:'mark',id:'night-mail/valve-delivered'};
const flare=from('flare');
const readySeed=Array.from({length:25},(_,seed)=>seed).find(seed =>
  namedThrow({seed},id+'/night-7/start',.5));
const eligible=newWorld({seed:readySeed,night:7,embers:8});
const direct=checkpointsEnabled=>threadsAtBankedHearth({world:eligible,view:{checkpointsEnabled}},[story]);
assert.equal(direct(true).open.threads[id].beat,'flare');
assert.equal(direct(false).open.threads[id],undefined);
for(const night of [2,3]) {
  const seed=Array.from({length:50},(_,n)=>n).find(n=>namedThrow({seed:n},id+'/night-'+night+'/start',.5));
  const nightWorld=newWorld({seed,night,embers:8});
  const directed=threadsAtBankedHearth({world:nightWorld,view:{checkpointsEnabled:true}},[story]);
  assert.equal(directed.open.threads[id]?.beat,night===2 ? undefined : 'flare');
  assert.equal(directed.ledger.marks.includes(id+'/director/eligible-'+night),night===3);
}
assert.ok(!openThreadSigns({world:flare,view:{checkpointsEnabled:false,partOfDay:'dark'}}).some(row=>row.id===id));
assert.ok(!openThreadSigns({world:flare,view:{checkpointsEnabled:true,partOfDay:'day'}}).some(row=>row.id===id));
assert.equal(record(step(begin(flare),{x:bell.x+3900,z:bell.z}, {},2)).beat,'flare');
assert.equal(record(step(begin(flare),bell,{},2)).beat,'at-the-buoy');
const ignored=step(day(begin(flare),8),bell);
assert.ok(has(ignored,'left-the-flare'));
assert.equal(record(ignored).end,'passed');
const turnedAway=step(begin(flare),bell,{},2);
assert.equal(record(step(day(turnedAway,8),bell)).end,'passed','seeing the flare without following it can still expire');
const blocked=frame(begin(flare),bell,{checkpointsEnabled:false},2);
assert.equal(record(blocked.open).beat,'flare');
assert.equal(blocked.requests.length,0);
const far={x:bell.x + 3000, z:bell.z};
const visible=step(begin(flare),far,{},2);
assert.equal(record(visible).beat,'at-the-buoy');
const ridge=(x,z)=>Math.abs(x-(bell.x+1500)) < 40 ? 80 : 0;
assert.equal(record(step(begin(flare),far,{missionHeightAt:ridge},2)).beat,'flare');

let open=step(step(begin(flare),bell,{},2),bell);
assert.ok(open.world.open.found.includes('bell-buoy'));
open=step(open,bell);
assert.equal(open.parts.missions.active.id,id+'/guide-in');
// The night storm's look draws this haze, and it builds a lighthouse beam unless the haze says not to.
const guideHaze=lightsWeather(open);
assert.ok(guideHaze,'the walk in has its haze');
assert.ok(guideHaze.beam===false||guideHaze.lamp,'a haze with no lighthouse lamp asks for no beam');
const lost=step(open,ashore);
assert.ok(has(lost,'walked-in-cold'));
open=step(open,bell,{},35);
const walkers=open.parts.missions.active.state.walkers;
open=step(open,walkers,{},35);
assert.equal(record(open).beat,'with-wick');
assert.equal(open.world.ledger.words['deck-folk'],'Friendly');

open=step(open,galley,{onFoot:true});
let drive=step(open,ashore);
assert.equal(record(step(drive,salt,{hitKmh:9})).beat,'drive-the-glass');
let broke=step(drive,salt,{hitKmh:10});
assert.ok(has(step(drive,salt,{severeHit:true}),'broke-the-glass'));
assert.ok(has(broke,'broke-the-glass'));
assert.equal(record(broke).beat,'lantern');
broke=step(broke,point([id,'ladder']),{onFoot:true});
assert.equal(record(broke).beat,'lantern');
broke=step(broke,ashore);
assert.equal(broke.parts.missions.active.id,id+'/drive-the-lantern');
for(const at of [ashore,salt,cargo]) broke=step(broke,at);
assert.equal(record(broke).beat,'by-hand');
for(const at of [ashore,salt,cargo]) drive=step(drive,at);
assert.equal(record(drive).beat,'by-hand');
const hand=step(drive,cargo,{onFoot:true});
assert.equal(hand.parts.missions.active.id,id+'/light-the-buoy');
let build=step(step(hand,cargo,{onFoot:true,interact:true}),foot,{onFoot:true,interact:true},5);
assert.equal(record(build).beat,'keep-a-light');
assert.ok(build.world.ledger.made.includes(id+'/lamp'));
assert.ok(beaconTrialLit(step(build,foot,{onFoot:true})));
assert.ok(!beaconTrialLit(step(step(build,foot,{onFoot:true}),foot,{onFoot:true},3.1)));
const saved=settleOpenWorld({},build.world);
assert.ok(saved.ok,saved.reason);
assert.deepEqual(savedOpenRecord(JSON.parse(JSON.stringify(saved.profile))).threads[id],record(build));
const pending=abandonOpenMission(hand);
assert.ok(!pending.world.ledger.made.includes(id+'/lamp'));
assert.equal(step(begin(pending.world),cargo,{onFoot:true}).parts.missions.active.id,id+'/light-the-buoy');

const ready = effects=>step(begin(from('keep-a-light',[made,found,...effects])),foot,{onFoot:true});
// A watch is won through the shared foot fight (FIGHT-WALL): two hot swings drive a man out, and one swing never ends it.
const outcome=(open,won)=>{
  const mission=open.parts.missions.active;
  if(!won) return step(open,foot,{onFoot:true,fighter:{position:foot,knockedDown:true}});
  const actors=Object.keys(mission.state.homes).map((actorId,i)=>({id:actorId,position:{...foot,z:foot.z+.95+.2*i}}));
  const swing=state=>step(state,foot,{onFoot:true,actors,brandSwing:true,fighter:{position:foot,yaw:0,health:100}},.6);
  let state=swing(open);
  assert.equal(state.parts.missions.active?.id,mission.id,'one swing does not win the watch');
  for(let swings=1;swings<8&&state.parts.missions.active?.id===mission.id;swings++) state=swing(state);
  return state;
};
for(const next of ['win','lose','expire','expire-relit']) {
  let state=choice(ready([]),'keep-a-light','all-night');
  assert.ok(beaconLampLit(state.world,'dark'));
  state=outcome(step(state,foot,{onFoot:true}),false);
  assert.ok(has(state,'put-out') && !has(state,'left-dark'));
  assert.ok(!beaconLampLit(state.world,'dark'));
  assert.equal(record(step(state,foot,{onFoot:true,interact:true},5)).beat,'relight');
  if(next==='expire') state=step(day(state,10),foot);
  else {
    state=step(day(state,8),foot,{onFoot:true});
    state=step(state,foot,{onFoot:true,interact:true},2);
    assert.equal(record(state).beat,'second-watch');
    state=next==='expire-relit' ? step(day(state,10),foot) : outcome(step(state,foot,{onFoot:true}),next==='win');
  }
  assert.equal(record(state).end,next==='win'?'nightly-light':next==='lose'?'watch-suspended':'watch-expired');
  assert.equal(beaconLampLit(state.world,'dark'),['win','expire-relit'].includes(next));
  assert.equal(!!openMapMarks(state.world,sitePosition,{partOfDay:'dark',storyChoices:true}).sites.find(row=>row.id==='bell-buoy').beaconLit,
    ['win','expire-relit'].includes(next));
  assert.ok(!beaconLampLit(state.world,'day'));
}
const delayedWatch = choice(ready([]),'keep-a-light','all-night');
const firstLossLate = outcome(step(day(delayedWatch,9),foot,{onFoot:true}),false);
assert.equal(record(firstLossLate).beat,'relight');
assert.equal(record(step(firstLossLate,foot,{onFoot:true,interact:true},4)).beat,'relight',
  'a watch that was lost late still cannot be relit on the same night');
assert.equal(record(step(day(firstLossLate,10),foot)).end,null,'the retry gets three nights from the loss');
assert.equal(record(step(day(firstLossLate,12),foot)).end,'watch-expired');
const delayedSignal=choice(day(ready([valve]),9),'keep-a-light','on-the-word');
assert.equal(record(step(delayedSignal,bell)).beat,'on-the-word-watch','the call still waits for the next night');
assert.equal(record(step(day(delayedSignal,10),bell)).beat,'signal-lamp');
assert.equal(record(choice(ready([]),'keep-a-light','on-the-word')).beat,'keep-a-light');
let signal=choice(ready([valve]),'keep-a-light','on-the-word');
signal=step(day(signal,8),bell);
signal=step(signal,foot,{onFoot:true});
signal=step(signal,foot,{onFoot:true,interact:true},2);
assert.ok(beaconLampLit(signal.world,'dark'));
const sceneStart={beat:'signal-return',since:0};
const crew=seconds=>theBeacon.people(signal.world,record(signal),{seconds,friendScenes:{[id]:sceneStart},partOfDay:'dark'});
assert.equal(crew(0)[0].task,'walk');
assert.notEqual(crew(0)[0].position.z,crew(10)[0].position.z);
signal=step(step(signal,foot,{onFoot:true}),foot,{onFoot:true},15);
assert.equal(record(signal).end,'signal-light');
assert.ok(has(signal,'crew-saw-the-lamp') && !beaconLampLit(signal.world,'dark'));
const calledNight=policy=>{
  for (let night=9;night<50;night++) {
    const world=day(signal,night).world;
    if (namedThrow(world,id+'/'+policy+'/night-'+night,.65)) return night;
  }
  throw Error('No scheduled boat in the fixture.');
};
const futureSignal=day(signal,calledNight('radio'));
const heard=frame(futureSignal,bell);
assert.ok(heard.requests.some(row=>row.text?.includes("the Patience's boat is late")));
assert.ok(beaconLampLit(heard.open.world,'dark'));
assert.ok(!frame(heard.open,bell).requests.some(row=>row.text?.includes("the Patience's boat is late")));
const lateWick=outcome(step(choice(ready([]),'keep-a-light','all-night'),foot,{onFoot:true}),false);
const banked=bankOpenHearth({...lateWick.world,open:{...lateWick.world.open,day:{night:7,seconds:DARK_START}}},
  7,{storyChoices:true});
assert.equal(banked.ledger.night,8);
const afterBank=settleOpenWorld({},banked,{atBank:true});
assert.ok(afterBank.ok,afterBank.reason);
const profile=JSON.parse(JSON.stringify(afterBank.profile));
const reopened=begin({...banked,ledger:savedLedger(profile),open:savedOpenRecord(profile)});
assert.equal(record(reopened).beat,'relight');
assert.equal(record(step(step(reopened,foot,{onFoot:true}),foot,{onFoot:true,interact:true},2)).beat,'second-watch');

let dark=choice(ready([]),'keep-a-light','leave-dark');
dark=step(day(dark,8),bell,{},2);
dark=step(dark,bell);
dark=step(dark,bell,{},35);
dark=step(dark,dark.parts.missions.active.state.walkers,{},35);
assert.equal(record(dark).end,'dark-buoy');
assert.ok(has(dark,'left-dark') && has(dark,'guided-by-flare'));
assert.ok(!beaconLampLit(dark.world,'dark'));
const later=day(dark,calledNight('flare'));
const repeat=step(later,bell,{},2);
assert.ok(repeat.parts.missions.active.id.startsWith(id+'/guide-by-flare/'));
const repeatLost=step(repeat,ashore);
assert.ok(has(repeatLost,'lost-the-car-lamps'));
assert.equal(record(repeatLost).end,'dark-buoy');
assert.ok(!openThreadSigns({world:repeatLost.world,view:{checkpointsEnabled:true,partOfDay:'dark'}}).some(row=>row.id===id));
const lookReport=frame(repeatLost,point([id,'ladder']),{onFoot:true,interact:true});
assert.ok(lookReport.requests.some(row=>row.text?.includes('two flares')));
const {createBeaconLook}=await import('../src/world/open/looks/the-beacon-look.js');
const root=new Group(), look=createBeaconLook(root);
const empty=begin(from('at-the-buoy'));
look.update({...empty,parts:{threads:{places:{checkpointsEnabled:true,partOfDay:'dark'}}}},null,bell);
assert.equal(root.getObjectByName('Bell Buoy shutter and lamp').visible,true,'the empty bracket is visible');
assert.equal(root.getObjectByName('Bell Buoy lamp flame').visible,false);
look.update({...dark,parts:{threads:{places:{checkpointsEnabled:true,partOfDay:'dark'}}}},null,bell);
assert.equal(root.getObjectByName('Bell Buoy lamp flame').visible,false);
look.update({...heard.open,parts:{threads:{places:{checkpointsEnabled:true,partOfDay:'dark'}}}},null,bell);
assert.equal(root.getObjectByName('Bell Buoy lamp flame').visible,true);
look.dispose();
const concurrent=apply(from('keep-a-light'),[
  {type:'thread',id:'night-mail',to:'before-dawn'},
  {type:'thread',id:'whose-tools',to:'trade'},
  {type:'mark',id:'whose-tools/chose/bring-gasket'},
],'fixture-friends-cast');
const castAt = position => stepOpenLand(begin(concurrent),{player:{position},carPosition:position,
  checkpointsEnabled:true,openRoam:true,onFoot:true,partOfDay:'dark'},.1,[peoplePart]).open.parts.people.cast;
const cast=castAt(foot);
for (const person of ['wick','sprat','gasket'])
  assert.equal(cast.filter(row=>row.id===person).length,1,person+' keeps one visible figure by the buoy');
const shipCast=castAt(point([id,'ladder']));
for (const person of ['wick','sprat','captain-imre'])
  assert.equal(shipCast.filter(row=>row.id===person).length,1,person+' keeps one visible figure by the ships');
assert.ok(Math.hypot(cast.find(row=>row.id==='wick').position.x-foot.x,
  cast.find(row=>row.id==='wick').position.z-foot.z) < 4,'Wick stands at the nearer scene');
const occupied = apply(base(),[
  {type:'thread',id,to:'first-watch'}, {type:'thread',id,end:'nightly-light'},
  {type:'thread',id:'lights-on-the-whites',to:'walk-in'},
  {type:'mark',id:'lights-on-the-whites/sprat-led'},
  {type:'thread',id:'market-day',to:'day',cast:{first:'deck-folk'}},
  {type:'mark',id:'market-day/entered/day'}, {type:'mark',id:'market-day/comes-first'},
]);
const castNear = (position, threadMission) => stepOpenLand(begin(occupied),{player:{position},carPosition:position,
  checkpointsEnabled:true,openRoam:true,onFoot:true,partOfDay:'dark',threadMission},.1,[peoplePart]).open.parts.people.cast;
const walkersAt = lightsPlaces(occupied.open.landSeed)['whites-crew'];
const crewMission = {thread:'lights-on-the-whites',state:{walkers:walkersAt}};
for(const person of ['wick','sprat']) {
  const actor = castNear(walkersAt,crewMission).find(row=>row.id===person);
  assert.ok(Math.hypot(actor.position.x-walkersAt.x,actor.position.z-walkersAt.z)<10,person+' walks with the sounding crew');
}
const imres = castNear(MARKET_PLACES.yard).filter(row=>row.id==='captain-imre');
assert.equal(imres.length,1);
assert.ok(Math.hypot(imres[0].position.x-MARKET_PLACES.yard.x,imres[0].position.z-MARKET_PLACES.yard.z)<80,'Imre is at the market');

for(const beat of ['first-watch','keep-a-light','by-hand','on-the-word-watch','signal-lamp','dark-flare',
  'guide-in','with-wick','drive-the-glass','lantern','dark-guide']) {
  const waiting = begin(from(beat,[found,...(beat==='by-hand' ? [] : [made])]));
  const afterTwo = day(waiting,9);
  assert.equal(record(step(afterTwo,ashore,{partOfDay:'day'})).end,null,beat+' stays available for two nights');
  const expired=step(day(waiting,10),ashore,{partOfDay:'day'});
  assert.equal(record(expired).end,'watch-expired',beat+' expires at three nights');
  assert.equal(beaconLampLit(expired.world,'dark'),beaconLampLit(waiting.world,'dark'),beat+' keeps the lamp state');
  const saved=settleOpenWorld({},expired.world);
  assert.ok(saved.ok,saved.reason);
  assert.deepEqual(savedOpenRecord(JSON.parse(JSON.stringify(saved.profile))).threads[id],record(expired));
}
const waitingWick = begin(from('with-wick',[
  ...['glasshouse','walkers','deck-folk'].map(person=>({type:'word',person,set:'Friendly'})),
  {type:'thread',id:toolsStory.id,to:'blocks'}, {type:'thread',id:toolsStory.id,end:'passed'},
]));
const marketOffer = world => directThreads([story,toolsStory,market],{world,placeAt:()=>ashore},'hearth')
  .flatMap(choice=>choice.effects).find(effect=>effect.type==='thread' && effect.id===market.id);
assert.equal(marketOffer(day(waitingWick,10).world),undefined,'an unfinished build holds the Market Day offer');
const leftWick=step(day(waitingWick,10),ashore,{partOfDay:'day'});
assert.equal(marketOffer(leftWick.world)?.to,'sign','the expiry frees the build slot');

const ladder=point([id,'ladder']);
const radio=siteSpot('radio-hill',base().open.landSeed,'door');
for(const [report,name,at,end,masthead] of [
  ['waited-out','left-the-flare',ladder,'passed',false],
  ['waited-out','left-the-flare',ladder,'passed',true],
  ['lamp-visible','held-the-buoy',ladder,'passed'],
  ['another-flare',null,ladder,'dark-buoy'],
  ['another-flare',null,ladder,'watch-suspended'],
  ['report-walked-in-cold','walked-in-cold',ladder,'passed'],
  ['report-broke-the-glass','broke-the-glass',ladder,'passed'],
  ['report-oil-withdrawn','oil-withdrawn',ladder,'passed'],
  ['report-crew-saw-the-lamp','crew-saw-the-lamp',radio,'passed'],
  ['report-guided-by-flare','guided-by-flare',ladder,'passed'],
  ['report-lost-the-car-lamps','lost-the-car-lamps',ladder,'passed'],
  ['report-watch-expired',null,ladder,'watch-expired'],
]) {
  const heard = (mark,ending) => frame(begin(apply(base(),[{type:'thread',id,to:'by-hand'},{type:'thread',id,end:ending},
    ...(mark?[{type:'mark',id:id+'/'+mark}]:[]),...(masthead?[{type:'made',id:'watch/ships-salt-pan'}]:[])])),at,
    {onFoot:true,interact:true}).requests.find(row=>row.lineId?.startsWith(id+'/later/'+report+'/'));
  assert.equal(heard(null,'passed'),undefined);
  const authored=story.later.find(row=>row.id===report).lines[masthead===false?1:0].words;
  assert.ok(heard(name,end)?.text.endsWith(authored),report);
}

const parse = source => new Function('return (' + source + ')');
const captures = [];
await scenario({navigate:async path => assert.match(path,/harness=open-the-beacon/), command:async () => {},
  evaluate:async source=>parse(source), waitFor:async source=>parse(source), screenshot:async name=>captures.push(name)});
assert.equal(captures.length,2);
const played = await playFriendsHeadless(scenario);
assert.equal(played.open.threads[id].end,'signal-light');
assert.equal(played.ledger.words['deck-folk'],'Friendly','the car guided the crew home');
assert.equal(played.open.threads['night-mail'].end,'ships-listen');
assert.ok(!played.ledger.marks.includes('night-mail/entered/call'));
for(const beat of ['flare','guide-in','with-wick','drive-the-glass','by-hand','signal-lamp'])
  assert.ok(played.ledger.marks.includes(id+'/entered/'+beat),beat+' played through the browser script');
for(const name of Object.keys(pageFunctions)) new Function('return '+pageSource(name,'sample'));
console.log('The beacon: flare, journeys, lamp policies, both retries, map marks and memory saves passed.');
