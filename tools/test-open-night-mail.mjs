import assert from 'node:assert/strict';
import story from '../src/story/threads/content/night-mail.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns} from '../src/world/open/parts/threads.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {DARK_START} from '../src/world/open/day-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {settleOpenHearth, settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {pageFunctions, pageSource} from './open-friends-harness.mjs';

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
const world = from('call'), road = point('road-fork'), landing = point('landing'), hut = point('hut'), deck = point('ladder');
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
let call=frame(open,road);
assert.equal(call.requests.filter(row => row.type === 'say' && row.text.startsWith('A voice on the radio')).length,1);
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
const walking=begin(from('walkers'));
const {createMailLook}=await import('../src/world/open/sign-view.js');
const mailLook=createMailLook();
mailLook.update({...walking,parts:{threads:{places:{checkpointsEnabled:true}}}},point('shelter'));
assert.equal(mailLook.group.getObjectByName("Rell's salt shelter").visible,true);
assert.equal(mailLook.group.getObjectByName('Spare valve in a sock').visible,true);
mailLook.update(walking,point('shelter'));
assert.equal(mailLook.group.getObjectByName('Spare valve in a sock').visible,false);
mailLook.dispose();
const camp=frame(walking,point('shelter'),{onFoot:true,interact:true});
assert.equal(camp.leave?.to,'hearth-bank');
const camping = {...camp.open.world, open:{...camp.open.world.open, day:{night:camp.leave.night,seconds:DARK_START}}};
const banked=settleOpenHearth({},camping,{storyChoices:true,night:camp.leave.night});
assert.ok(banked.ok,banked.reason);
const resume=begin({...camp.open.world,ledger:banked.profile.story.ledger,open:banked.profile.story.open});
assert.ok(frame(resume,point('shelter')).requests.some(row => row.type === 'threadTaken'));
let walked=step(step(resume,point('shelter')),point('shelter'),{onFoot:true});
walked=step(step(walked,deck,{onFoot:true}),deck,{onFoot:true});
assert.equal(record(walked).beat,'late-with-valve');
for (const name of Object.keys(pageFunctions)) new Function('return '+pageSource(name,'sample'));
console.log('The night mail: calls, all routes and mission results, channel choices, and interrupted and completed memory saves passed.');
