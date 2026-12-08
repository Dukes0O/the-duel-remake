import assert from 'node:assert/strict';
import story from '../src/story/threads/content/night-mail.js';
import {namedThrow} from '../src/story/ledger.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {MARKET_PLACES} from '../src/world/open/content/market-day-places.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {DARK_START} from '../src/world/open/day-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenHearth, settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {run as scenario} from './scenarios/open-night-mail.mjs';
import {playFriendsHeadless, pageFunctions, pageSource} from './open-friends-harness.mjs';

const id = story.id;
assert.ok(OPEN_THREADS.includes(story), 'the open-land roster includes The night mail');
const {nightMailPlace} = await import('../src/world/open/content/night-mail-places.js');
const base = () => newWorld({seed:1234, night:7, embers:8});
const apply = (world, effects, id = 'fixture') => applyEffects(world,{id,effects}).world;
const from = (beat,effects = []) => apply(base(),[{type:'thread',id,to:beat},...effects]);
const point = (spot,world = base()) => nightMailPlace([id,spot],world);
const parts = [createThreadsPart([story]), missionsPart];
const begin = world => beginOpenLand({id:'roam',steps:[{kind:'roam'}],open:{world}});
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open,{
  openRoam:true, checkpointsEnabled:true, partOfDay:'dark', player:{position:at},
  carPosition:at, missionHeightAt:()=>0, ...extra,
},dt,parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open,mark) => open.world.ledger.marks.includes(id+'/'+mark);
const choice = (open,beat,value,at,onFoot=true) => {
  const scene = id+'/'+beat+'/decision';
  return step(open,at,{onFoot, jobEvents:[{type:'talkChoice',scene,id:scene+'/'+value}]});
};
const marks = (...values) => values.map(value => ({type:'mark',id:value}));
const asSaved = world => {
  const kept=settleOpenWorld({},world);
  assert.ok(kept.ok,kept.reason);
  const profile=JSON.parse(JSON.stringify(kept.profile));
  return {...world,ledger:profile.story.ledger,open:savedOpenRecord(profile)};
};
for(const night of [2,3]) {
  const seed=Array.from({length:50},(_,n)=>n).find(n=>namedThrow({seed:n},id+'/night-'+night+'/start',.5));
  const nightWorld=newWorld({seed,night,embers:8});
  const directed=threadsAtBankedHearth({world:nightWorld,view:{checkpointsEnabled:true}},[story]);
  assert.equal(directed.open.threads[id]?.beat,night===2 ? undefined : 'call');
  assert.equal(directed.ledger.marks.includes(id+'/director/eligible-'+night),night===3);
}
const world = from('call'), road = point('road-fork'), landing = point('landing'), hut = point('hut'), deck = point('ladder');
const imre = point('imre'), channel = point('channel');
const talkId = id+'/the-channel/decision';
const offerTalk = at => {
  const arrived = step(begin(from('the-channel')),at,{onFoot:true});
  return frame(arrived,at,{onFoot:true,interact:true}).requests.some(row=>row.type==='talk' && row.id===talkId);
};
assert.ok(Math.hypot(deck.x-imre.x,deck.z-imre.z)>2.5,'the ladder is outside speaking range');
assert.equal(offerTalk(deck),false,'F at the ladder does not open the channel talk');
assert.equal(offerTalk(channel),true,'F at the marked place opens the channel talk');

const bothWantImre = from('the-channel',[
  {type:'thread',id:'market-day',to:'day',cast:{first:'deck-folk'}},
  ...marks('market-day/entered/day','market-day/comes-first'),
]);
const imreAt = (world,position) => stepOpenLand(begin(world),{
  player:{position},carPosition:position,checkpointsEnabled:true,openRoam:true,onFoot:true,partOfDay:'day',
},.1,[peoplePart]).open.parts.people.cast.filter(row=>row.id==='captain-imre');
const atMarket = imreAt(bothWantImre,MARKET_PLACES.yard);
assert.equal(atMarket.length,1,'Market Day keeps the one Imre figure');
assert.ok(Math.hypot(atMarket[0].position.x-MARKET_PLACES.yard.x,atMarket[0].position.z-MARKET_PLACES.yard.z)<80);
const viewedFromLadder = imreAt(bothWantImre,channel);
assert.deepEqual(viewedFromLadder.map(row=>row.position),atMarket.map(row=>row.position),
  'the active mail has no duplicate Imre at the ladder');
const marketEnded = apply(bothWantImre,[{type:'thread',id:'market-day',end:'peaceful'}],'end-market-fixture');
const backAtLadder = imreAt(marketEnded,channel);
assert.equal(backAtLadder.length,1,'Imre returns to the active mail when the market ends');
assert.deepEqual([backAtLadder[0].position.x,backAtLadder[0].position.z],[imre.x,imre.z]);

assert.ok(!openThreadSigns({world,view:{checkpointsEnabled:true,partOfDay:'day'}}).some(row => row.id === id));
assert.ok(!openThreadSigns({world,view:{checkpointsEnabled:false,partOfDay:'dark'}}).some(row => row.id === id));
assert.equal(record(step(begin(world),road,{onFoot:true})).beat,'call');
assert.equal(record(step(begin(world),road)).beat,'the-spare');
const ignored=step(begin({...world,ledger:{...world.ledger,night:8}}),road);
assert.equal(record(ignored).end,'unanswered');
assert.ok(has(ignored,'dawn-missed') && has(ignored,'left-the-mail'));

let open=step(step(begin(world),road),hut,{onFoot:true});
open=step(open,road);
assert.equal(record(open).beat,'on-the-air');
// SALT-MILE-AND-TOLL: driving fast, the radio talk waits until the car is down to 20 mph, and says why once.
const slowWords = out => out.requests.filter(row => row.type === 'say' && row.text === 'Slow down to answer the radio.');
const fast=frame(open,road,{carSpeedMph:97});
assert.equal(fast.requests.some(row => row.type === 'talk'),false,'the radio waits while the car is fast');
assert.equal(slowWords(fast).length,1,'and says why');
const stillFast=frame(fast.open,road,{carSpeedMph:-60});
assert.equal(stillFast.requests.some(row => row.type === 'talk'),false,'reversing fast counts as fast');
assert.equal(slowWords(stillFast).length,0,'the words are said once');
assert.ok(frame(stillFast.open,road,{carSpeedMph:20}).requests.some(row => row.type === 'talk'),'at 20 mph the radio opens');
let call=frame(open,road);
// TALK-READS-WHOLE: the voice's question is in the radio talk that asks for the answer, not captioned under it.
assert.equal(call.requests.find(row => row.type === 'talk')?.scene.lines.filter(row => row.speaker === 'A voice on the radio' &&
  row.radio === true).length,1);
assert.equal(call.requests.filter(row => row.type === 'say' && row.text.startsWith('A voice on the radio')).length,0);
open=choice(call.open,'on-the-air','answer',road,false);
open=step(open,road);
assert.equal(record(open).beat,'road-blocked');
assert.ok(has(open,'told-the-voice'));

for (const [beat,kind] of [['road-chase','outrun'], ['road-blocked','rider-fight']]) {
  for (const outcome of ['early','late','broken']) {
    const start=step(begin(from(beat)),road);
    assert.equal(start.parts.missions.active.mission.kind,kind);
    const result=outcome==='broken' ? step(start,road,{combatWrecking:true}) :
      step(start,landing,{},outcome==='late' ? 121 : .1);
    assert.equal(record(result).beat,({early:'before-dawn',late:'late-with-valve',broken:'broken-valve'})[outcome]);
    let aboard=step(result,deck,{onFoot:true});
    assert.equal(has(aboard,'valve-delivered'),outcome!=='broken');
    assert.equal(has(aboard,'dawn-missed'),outcome!=='early');
    assert.equal(has(aboard,'valve-broken'),outcome==='broken');
    const stored=settleOpenWorld({},aboard.world);
    assert.ok(stored.ok,stored.reason);
    assert.deepEqual(savedOpenRecord(JSON.parse(JSON.stringify(stored.profile))).threads[id],record(aboard));
    aboard=step(aboard,deck,{onFoot:true});
    for (const [pick,end] of [['tin-town','town-listens'],['friends','friends-listen'],['ships-only','ships-listen']]) {
      const selected=choice(aboard,'the-channel',pick,deck);
      assert.equal(record(selected).end,end);
      assert.equal(has(selected,'channel-kept'),pick==='ships-only');
      assert.equal(has(selected,'channel-shared'),pick!=='ships-only');
      if (outcome==='broken')
        assert.ok(frame(selected,deck,{onFoot:true,interact:true}).requests.some(row => row.text?.includes('sock is still beside the set')));
    }
    const pending=abandonOpenMission(start);
    const memory=settleOpenWorld({},pending.world);
    assert.ok(memory.ok,memory.reason);
    const reopened=savedOpenRecord(JSON.parse(JSON.stringify(memory.profile)));
    assert.equal(step(begin({...pending.world,open:reopened}),road).parts.missions.active.mission.kind,kind);
  }
}
for (const result of ['arrived','lost','wrecked']) {
  const salt=point('salt-fork');
  let state=step(begin(from('salt-drive',marks('night-mail/told-the-voice'))),salt);
  if (result==='wrecked') state=step(state,salt,{combatWrecking:true});
  else if (result==='lost') state=step(state,salt,{},151);
  else for(const at of [salt,point('bearing'),landing]) state=step(state,at);
  assert.equal(record(state).beat,({arrived:'before-dawn',lost:'late-with-valve',wrecked:'broken-valve'})[result]);
}
const spare = step(step(begin(world),road),hut,{onFoot:true});
const whites = point('salt-fork');
let quiet = step(spare,whites);
assert.equal(record(quiet).beat,'on-the-air');
assert.ok(has(quiet,'chose/whites'));
const offered=frame(quiet,whites);
assert.ok(offered.requests.some(row=>row.scene?.choices.some(option=>option.id.endsWith('/stay-quiet'))));
quiet=choice(offered.open,'on-the-air','stay-quiet',whites,false);
quiet=step(quiet,whites);
assert.equal(record(quiet).beat,'salt-drive');
assert.ok(has(quiet,'chose/stay-quiet') && !has(quiet,'told-the-voice'));
const ashore = start => [whites,whites,point('bearing'),landing].reduce((result,at)=>step(result,at),start);
assert.equal(record(ashore(quiet)).beat,'before-dawn');
const unloaded=abandonOpenMission(step(quiet,whites,{},100));
const restored=begin(asSaved(unloaded.world));
const restarted=step(restored,whites);
const {limitSeconds}=story.beats['salt-drive'].mission.rule;
const nearDeadline=step(restarted,whites,{},limitSeconds-1);
const arrived=step(step(nearDeadline,point('bearing')),landing);
assert.equal(record(arrived).beat,'before-dawn','a same-night reload gets a full window even after an interrupted drive');
const freshHandoff=step(begin(asSaved(step(begin(world),road).world)),hut,{onFoot:true});
let freshDrive=step(step(freshHandoff,whites),whites);
freshDrive=step(choice(freshDrive,'on-the-air','stay-quiet',whites,false),whites);
assert.equal(record(ashore(freshDrive)).beat,'before-dawn','a save made before the handoff still gets its delivery window');
const night=quiet.world.ledger.night;
const savedAtDark={...quiet.world,open:{...quiet.world.open,day:{night,seconds:DARK_START}}};
const nextNight=settleOpenHearth({},savedAtDark,{storyChoices:true,night});
assert.ok(nextNight.ok,nextNight.reason);
const reloadedProfile=JSON.parse(JSON.stringify(nextNight.profile));
assert.equal(reloadedProfile.story.ledger.night,night+1);
const laterNight=begin({...quiet.world,ledger:reloadedProfile.story.ledger,open:savedOpenRecord(reloadedProfile)});
const afterDawn=ashore(laterNight);
assert.equal(record(afterDawn).beat,'late-with-valve','banking the night keeps the late arrival after a reload');
const deliveredLate=step(afterDawn,deck,{onFoot:true});
assert.ok(has(deliveredLate,'dawn-missed') && has(deliveredLate,'valve-delivered'));

const walking=step(spare,point('walk-start'),{onFoot:true});
assert.equal(record(walking).beat,'walkers');
assert.ok(has(walking,'chose/walk'));
assert.equal(walking.world.ledger.history.find(row=>row.key===id+'/chose/walk').night,7);
const {marketStall}=await import('../src/world/open/sign-view.js');
const {createMailLook}=await import('../src/world/open/looks/night-mail-look.js');
const mailLook=createMailLook(marketStall);
mailLook.update({...walking,parts:{threads:{places:{checkpointsEnabled:true}}}},point('shelter'));
assert.equal(mailLook.group.getObjectByName("Rell's salt shelter").visible,true);
assert.equal(mailLook.group.getObjectByName('Spare valve in a sock').visible,true);
mailLook.update(begin(walking.world),point('shelter'));
assert.equal(mailLook.group.getObjectByName('Spare valve in a sock').visible,false);
mailLook.dispose();
const camp=frame(walking,point('shelter'),{onFoot:true,interact:true});
assert.equal(camp.leave?.to,'hearth-bank');
const camping = {...camp.open.world, open:{...camp.open.world.open, day:{night:camp.leave.night,seconds:DARK_START}}};
const banked=settleOpenHearth({},camping,{storyChoices:true,night:camp.leave.night});
assert.ok(banked.ok,banked.reason);
const resume=begin({...camp.open.world,ledger:banked.profile.story.ledger,open:banked.profile.story.open});
const firstLeg=frame(resume,point('shelter'));
assert.ok(firstLeg.requests.some(row => row.type === 'threadTaken'));
assert.ok(has(firstLeg.open,'walk-resumed'));
const afterRest=begin(asSaved(firstLeg.open.world));
const noSecondTransfer=frame(afterRest,point('shelter'),{onFoot:true});
assert.ok(!noSecondTransfer.requests.some(row=>row.type==='threadTaken'));
assert.equal(record(noSecondTransfer.open).beat,'walk-in-at-dawn');
const secondLeg=frame(noSecondTransfer.open,deck,{onFoot:true});
assert.ok(secondLeg.requests.some(row=>row.type==='threadFootPosition'));
const afterSecondLeg=frame(begin(asSaved(secondLeg.open.world)),deck,{onFoot:true});
assert.ok(!afterSecondLeg.requests.some(row=>row.type==='threadFootPosition'));
const walked=afterSecondLeg.open;
assert.equal(record(walked).beat,'late-with-valve');
for (const [report, required, at, onFoot] of [
  ['one-answer',['left-the-mail'],hut,false],
  ['report-valve-broken',['valve-broken'],deck,true],
  ['report-channel-shared',['valve-delivered','channel-shared'],hut,true],
  ['report-dawn-missed',['dawn-missed'],hut,true],
  ['news-travels',['valve-delivered','all-friends-listen'],deck,true],
  ['tin-town-watch',['valve-delivered','town-alone'],NIGHT_2_SITES.gate,false],
  ['private-watch',['valve-delivered','channel-kept'],deck,true],
]) {
  const heard = effects => frame(begin(apply(base(),[{type:'thread',id,to:'the-channel'},
    {type:'thread',id,end:'unanswered'},...effects])),at,{onFoot,interact:true}).requests
    .find(row=>row.lineId?.startsWith(id+'/later/'+report+'/'));
  assert.equal(heard(marks(...required.slice(0,-1).map(name=>id+'/'+name))),undefined);
  assert.ok(heard(marks(...required.map(name=>id+'/'+name)))?.text.endsWith(story.later.find(row=>row.id===report).lines[0].words),report);
}
let unanswered = step(begin(apply(base(),[{type:'thread',id,to:'call'},{type:'thread',id,end:'unanswered'},
  ...marks(id+'/left-the-mail',id+'/dawn-missed')])),hut);
const firstAnswer=frame(unanswered,hut,{interact:true});
assert.ok(firstAnswer.requests.some(row=>row.text?.includes("It's flat now")));
unanswered=step(firstAnswer.open,hut);
const afterAnswer=frame(unanswered,hut,{onFoot:true,interact:true});
assert.ok(afterAnswer.requests.some(row=>row.text?.includes('sending the flat battery back')));
for (const name of Object.keys(pageFunctions)) new Function('return '+pageSource(name,'sample'));
const played = await playFriendsHeadless(scenario);
assert.equal(played.open.threads[id].end,'ships-listen');
assert.ok(played.ledger.marks.includes(id+'/chose/stay-quiet'));
console.log('The night mail: calls, all routes and mission results, channel choices, and interrupted and completed memory saves passed.');
