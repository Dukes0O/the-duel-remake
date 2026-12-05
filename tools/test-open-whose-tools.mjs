import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import story from '../src/story/threads/content/whose-tools.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns} from '../src/world/open/parts/threads.js';
import {heistLampPose} from '../src/world/open/content/mission-kinds.js';
import {missionsPart, abandonOpenMission} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {pageFunctions, pageSource} from './open-friends-harness.mjs';
import {settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {sitePosition} from '../src/world/open/site-rule.js';

const id = story.id;
assert.ok(OPEN_THREADS.includes(story), 'the open-land roster includes Whose tools');
const {whoseToolsPlace} = await import('../src/world/open/content/whose-tools-places.js');
const seed = 1234;
const base = () => newWorld({seed, night: 7, embers: 8});
const apply = (world, effects, id = 'fixture') => applyEffects(world, {id, effects}).world;
const from = (beat, effects = []) => apply(base(), [{type: 'thread', id, to: beat}, ...effects]);
const point = (site, spot) => whoseToolsPlace([site, spot], base());
const ring = point('bus-ring', 'rat-buggy'), bench = point('bus-ring', 'workbench');
const gate = point('glasshouse', 'tools-gate');
const flat = () => 0;
const begin = world => beginOpenLand({id: 'roam', steps: [{kind:'roam'}], open: {world}});
const parts = [createThreadsPart([story]), missionsPart];
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open, {
  openRoam: true, checkpointsEnabled: true, partOfDay: 'day', player: {position: at},
  carPosition: at, onFoot: true, missionHeightAt: flat, ...extra,
}, dt, parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open, name) => open.world.ledger.marks.includes(id + '/' + name);
const choice = (open, beat, choice, at) => {
  const scene = id + '/' + beat + '/decision';
  assert.ok(frame(open, at, {interact: true}).requests.some(row => row.scene?.choices.some(item => item.id === scene + '/' + choice)));
  return step(open, at, {jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + choice}]});
};

const world = from('blocks');
assert.equal(openThreadSigns({world, view: {checkpointsEnabled: false, partOfDay:'day'}}).some(row => row.id === id), false);
assert.equal(openThreadSigns({world, view: {checkpointsEnabled: true, partOfDay:'dark'}}).some(row => row.id === id), false);
assert.deepEqual(openThreadSigns({world, view: {checkpointsEnabled: true, partOfDay:'day'}}).find(row => row.id === id).at, ring);
assert.ok(!has(step(begin(world), {x:ring.x+60, z:ring.z}, {}, 4), 'entered/blocks'));
assert.ok(!has(step(begin(world), ring, {checkpointsEnabled:false}, 4), 'entered/blocks'));
assert.ok(has(step(begin(world), ring, {}, 3), 'entered/blocks'));
const ignored = step(begin({...world, ledger: {...world.ledger, night: 10}}), ring);
assert.equal(record(ignored).end, 'passed');
assert.ok(has(ignored, 'left-the-buggy'));

let open = step(begin(from('blocks', [{type:'word', person:'bus-ring', set:'Friendly'}])), bench, {}, 3);
open = choice(open, 'blocks', 'carry', bench);
open = step(open, gate);
assert.equal(open.world.ledger.words.glasshouse, 'Wary');
open = step(open, gate);
open = choice(open, 'say-it', 'give-her-words', gate);
open = step(open, gate);
open = choice(open, 'wary-answer', 'bring-gasket', gate);
open = step(open, bench);
open = step(open, gate);
assert.equal(record(open).end, 'trading');
assert.ok(has(open, 'spoke-for-gasket') && has(open, 'trade-again'));

for (const win of [true, false]) {
  const start = step(begin(from('hold-the-ring')), bench, {partOfDay:'dusk'});
  const active = start.parts.missions.active;
  assert.equal(active.id, id + '/hold-the-ring');
  // A stand is won through the shared foot fight (FIGHT-WALL): two hot swings drive a man out, and one swing never ends it.
  const actors = Object.keys(active.state.homes).map((actorId, i) => ({id:actorId, position:{...bench, z:bench.z + .95 + .2 * i}}));
  const swing = open => frame(open, bench, {partOfDay:'dusk', actors, brandSwing:true, fighter:{position:bench, yaw:0, health:100}}, .6);
  let finish = win ? swing(start) : frame(start, bench, {partOfDay:'dusk', fighter:{position:bench, knockedDown:true}});
  if (win) {
    assert.equal(finish.open.parts.missions.active?.id, active.id, 'one swing does not win the stand');
    assert.equal(finish.events.find(event => event.type === 'footEnemyHit')?.health, 20, 'a hot swing takes half of one man');
    for (let swings = 1; swings < 8 && finish.open.parts.missions.active?.id === active.id; swings++) finish = swing(finish.open);
  }
  assert.equal(record(finish.open).beat, 'at-the-glass');
  assert.equal(has(finish.open, win ? 'ring-refused-the-rats' : 'ring-overrun'), true);
  assert.equal(finish.open.holds.length, 0);
  const told=frame(finish.open,gate);
  assert.equal(told.requests.some(row => row.text?.includes("I heard the riders took Gasket's tools")), !win);
  assert.equal(record(told.open).beat,'say-it');
}
for (const seen of [false, true]) {
  const start = step(begin(from('night-at-the-ring')), ring, {partOfDay:'dark'});
  assert.equal(start.parts.missions.active?.id, id + '/undo-the-work');
  const scene = start.parts.missions.active;
  const lamp = scene.state.route.lamps[0];
  const heading = heistLampPose(lamp, 2.5).heading;
  const foot = seen ? {x:lamp.position.x+4*Math.sin(heading), z:lamp.position.z+4*Math.cos(heading)} : scene.state.route.destination;
  const attempt = frame(start, foot, {partOfDay:'dark', wrench: !seen}, 5);
  assert.equal(record(attempt.open).beat, seen ? 'night-at-the-ring' : 'no-more-work');
  assert.equal(record(attempt.open).end, seen ? 'caught' : null);
  assert.ok(has(attempt.open, seen ? 'caught-at-the-buggy' : 'spoiled-the-buggy'));
  const completed = settleOpenWorld({}, attempt.open.world);
  assert.ok(completed.ok, completed.reason);
  const savedProfile = JSON.parse(JSON.stringify(completed.profile));
  assert.deepEqual(savedOpenRecord(savedProfile).threads[id], record(attempt.open));
  assert.deepEqual(savedProfile.story.ledger.marks, attempt.open.world.ledger.marks);
  const before = abandonOpenMission(start);
  const saved = settleOpenWorld({}, before.world);
  assert.ok(saved.ok, saved.reason);
  const profile = JSON.parse(JSON.stringify(saved.profile));
  const reloaded = {...before.world, ledger: profile.story.ledger, open: profile.story.open};
  const legacy = savedOpenRecord({story:{version:1, open:{...reloaded.open, version:1}}});
  assert.equal(legacy.savePointId, null);
  const resumed = step(begin({...reloaded, open: legacy}), ring, {partOfDay:'dark'});
  assert.equal(resumed.parts.missions.active?.id, scene.id);
  assert.ok(!has(resumed, 'spoiled-the-buggy') && !has(resumed, 'caught-at-the-buggy'));
}
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name, 'sample'));
const skipped = choice(step(begin(from('blocks')), bench, {}, 3), 'blocks', 'buy-and-go', bench);
assert.equal(record(skipped).end, 'passed');
let both = step(begin(from('say-it')), gate);
both = choice(both, 'say-it', 'both', gate);
assert.ok(has(both, 'kept-both-and-said-so'));
assert.equal(record(both).end, 'both-said');
let cold = step(begin(from('say-it', [{type:'word', person:'glasshouse', set:'Cold'}])), gate);
cold = choice(cold, 'say-it', 'give-her-words', gate);
assert.equal(record(cold).beat, 'cold-answer');
cold = step(cold, gate);
assert.equal(record(cold).end, 'words-left');
const refusedWords = begin(from('wary-answer',[{type:'word',person:'glasshouse',set:'Wary'}]));
const leavesWords = choice(step(refusedWords,gate),'wary-answer','leave-words',gate);
assert.equal(record(leavesWords).end,'words-left');
assert.equal(leavesWords.world.ledger.words.glasshouse,'Wary');

let undo = choice(step(begin(from('say-it')),gate),'say-it','undo',gate);
assert.equal(record(undo).beat,'night-at-the-ring');
undo = step(undo,ring,{partOfDay:'dark'});
const buggy = undo.parts.missions.active.state.route.destination;
undo = step(undo,buggy,{partOfDay:'dark',wrench:true},5);
undo = step(undo,bench);
assert.equal(record(undo).end,'spoiled');

for (const [report, name, at] of [
  ['report-ring-overrun','ring-overrun',bench],
  ['report-spoke-for-gasket','spoke-for-gasket',bench],
  ['report-kept-both-and-said-so','kept-both-and-said-so',gate],
  ['report-trade-again','trade-again',gate],
  ['report-caught-at-the-buggy','caught-at-the-buggy',bench],
  ['the-same-bench','left-the-buggy',bench], ['the-empty-bench','spoiled-the-buggy',bench],
]) {
  const played = effects => frame(begin(apply(base(),[{type:'thread',id,to:'say-it'},
    {type:'thread',id,end:'passed'},...effects])),at,{interact:true});
  const line = result => result.requests.find(row => row.lineId?.startsWith(id+'/later/'+report+'/'));
  assert.equal(line(played([])),undefined,report+' requires its mark');
  const known = played([{type:'mark',id:id+'/'+name}]);
  assert.ok(line(known)?.text.endsWith(story.later.find(row => row.id === report).lines[0].words),report);
}

const older = base();
assert.ok(!step(begin(older), sitePosition('bus-ring', seed), {checkpointsEnabled:false}).world.open.threads[id]);
assert.ok(readFileSync('docs/story/threads/whose-tools.md', 'utf8').includes('I heard the riders took Gasket'));
console.log('Whose tools: signs, ferrying words, mission results, goodwill and memory saves passed.');
