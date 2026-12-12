import assert from 'node:assert/strict';
import {Group, Object3D, Scene, PerspectiveCamera, Vector3} from 'three';
import {App} from '../src/app.js';
import {pageFunctions, pageSource} from './scenarios/story-talk.mjs';
import {createTalkSpeakerLookup, speakerName, speechPlacement, talkCameraPose, talkRoomPose} from '../src/story/talk-view.js';
import {registerSceneSystem, syncScene} from '../src/scene-systems.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {Duel} from '../src/game.js';
import {startTalk, actOnTalk, talkScreen} from '../src/story/talk.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';

const give = {id: 'gift', words: 'Take one. No terms.',
  effects: [{type: 'stock', stock: 'embers', by: -1}, {type: 'mark', id: 'gift-on-the-road'}],
  plain: {stock: 'embers', before: 4, after: 3, secret: 'dace-might-steal'}, thought: 'Kindness travels.'};
const askEffects = [{type: 'mark', id: 'knows-the-ford'}];
const scene = {stocks: {embers: 4, feud: 3},
  lines: [{speaker: 'rell', words: 'One ember.'}, {speaker: 'auntie-solder', words: 'Four nights.', radio: true}],
  thoughts: ['Three nights left.', 'It freezes tonight.'],
  questions: [{id: 'road', words: 'Which road?', asked: 'I told you already that we take the ford.', lines: [{speaker: 'rell', words: 'The ford.', low: true}], effects: askEffects},
    {id: 'camp', needs: ['road'], words: 'Where do you camp?', asked: 'I told you already that we camp at the Wash.', lines: [{speaker: 'rell', words: 'At the Wash.'}]}],
  choices: [give, {id: 'locked', needs: ['apprentice'], words: 'Send the apprentice.', effects: []}]};
const advance = {type: 'advance'};
const select = index => ({type: 'select', index});

let run = startTalk(scene);
const screen = () => talkScreen(scene, run);
function act(action) {
  const result = actOnTalk(scene, run, action);
  run = result.state;
  return result.choice;
}
assert.equal(screen().line.speaker, 'rell');
assert.deepEqual(screen().history.map(line => line.words), ['One ember.']);
assert.deepEqual(screen().options, []);
act(select(0));
assert.equal(run.phase, 'lines');
act(advance);
assert.equal(screen().line.radio, true);
act(advance);
assert.deepEqual(screen().thoughts, ['Three nights left.']);
act(advance);
assert.deepEqual(screen().thoughts, scene.thoughts);
act(advance);
assert.deepEqual(screen().options.map(opt => opt.words), ['Which road?', give.words]);
assert.deepEqual(screen().options[1], {kind: 'say', number: 2, words: give.words, plain: {stock: 'embers', before: 4, after: 3}, thought: give.thought});
assert.deepEqual(screen().stocks, {embers: 4});
assert.doesNotMatch(JSON.stringify(screen()), /apprentice|secret|dace-might-steal|gift-on-the-road|knows-the-ford|feud/);
assert.equal(act(select(2)), undefined);
assert.equal(act(select(0)), undefined);
assert.equal(screen().line.low, true);
assert.deepEqual(screen().stocks, {embers: 4});
act(advance);
assert.deepEqual(screen().options.map(opt => opt.words), ['Which road?', 'Where do you camp?', give.words]);
assert.equal(screen().options[0].disabled, 'I told you already that we take the ford.');
assert.deepEqual(screen().options.map(opt => opt.number), [1, 2, 3], 'unlocking a question keeps every visible number consecutive');
assert.equal(act(select(0)), undefined, 'an asked question cannot be selected again');
assert(talkScreen(scene, run, ['apprentice']).options.some(opt => opt.words === 'Send the apprentice.'));
assert.deepEqual(act(select(2)), {id: give.id, effects: give.effects, asked: ['road'], questionEffects: askEffects});
assert.equal(act(select(1)), undefined);
assert.throws(() => startTalk({...scene, thoughts: ['x'.repeat(261)]}), /260/);

// Night 2 also begins with a conversation at the hearth that simply sends
// the player to the gate. Leaving that conversation spends nothing.
let introduction = createJob({steps: [{kind: 'talk', scene: {lines: [{speaker: 'cinder', words: 'Off you go.'}]}}]});
introduction = stepJob(introduction, {}, 0);
assert.equal(introduction.stepState.screen.line.words, 'Off you go.');
introduction = stepJob(introduction, {talkAction: advance}, 0);
assert(introduction.done);
assert.equal(introduction.talkResult, undefined);
const fixture = {id: 'gate-talk', steps: [{kind: 'talk', scene, branches: {gift: 'after-the-gift'}},
  {kind: 'reach', id: 'other-path', place: {position: {x: 0, y: 0, z: 0}}},
  {kind: 'reach', id: 'after-the-gift', place: {position: {x: 100, y: 0, z: 100}}}]};
let job = createJob(fixture);
for (const action of [null, advance, advance, advance, advance, select(1)]) job = stepJob(job, {talkAction: action}, 0);
assert.equal(job.stepIndex, 2);
assert.equal(job.talkResult.id, 'gift');
assert.deepEqual(job.talkResult.effects, give.effects);

const duel = new Duel({seed: 19, featureFlags: {enabled: key => ['hidden-road', 'story-choices'].includes(key)}});
duel.state.wastelandGateDiscovered = true;
const args = {venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 19, opponents: [], job: fixture};
const off = new Duel({seed: 19});
off.state.wastelandGateDiscovered = true;
assert.equal(off.startArenaEvent(args), false);
assert.equal(duel.startArenaEvent(args), true);
duel.state.countdown = 0;
duel.step(.01);
duel.setInput({throttle: 1, boost: true});
duel.state.speedMph = 20;
const world = duel.state.arena.worldJob;
const locationAndClocks = () => [duel.state.s, duel.state.lateral, duel.state.stageTimeSec, duel.state.totalTimeSec, world.clockSec];
const frozen = locationAndClocks();
duel.step(.02);
const firstScreen = world.job.stepState.screen;
assert.equal(world.storySpeaker, 'rell');
for (let tick = 0; tick < 240; tick++) duel.step(1 / 60);
assert.deepEqual(locationAndClocks(), frozen);
function send(action, expected = world.job.stepState.screen) {
  assert.equal(duel.talkInput(action, expected), true);
  assert.equal(duel.talkInput(action, expected), false);
  duel.step(.01);
}
send(advance);
assert.equal(world.storySpeaker, null, 'the radio line is not attached to a person in the world');
assert.equal(duel.talkInput(advance, firstScreen), false, 'a stale input cannot skip a new line');
for (let tick = 0; tick < 3; tick++) send(advance);
assert.deepEqual(world.job.stepState.screen.options.map(item => item.words), ['Which road?', give.words]);
send(select(1));
assert.deepEqual(locationAndClocks(), frozen);
assert.equal(world.job.talkResult.id, 'gift');
assert.equal(world.job.stepIndex, 2);
duel.step(.02);
assert(duel.state.stageTimeSec > frozen[2]);
// Keyboard state must cross the mode boundary safely even if the old driving
// key was held on entry and released under the speech bubble.
const memory = new Map();
globalThis.localStorage = {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v))};
globalThis.window = new EventTarget();
window.location = {search: ''};
globalThis.Element = class {};
globalThis.cancelAnimationFrame = () => {};
const app = new App();
app.audio.unlock = () => {};
app.duel.featureFlags = duel.featureFlags;
app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
app.duel.state.wastelandGateDiscovered = true;
const oneChoice = {kind: 'talk', scene: {choices: [{id: 'leave', words: 'Go.'}]}};
assert.equal(app.duel.startArenaEvent({...args, job: {steps: [oneChoice, fixture.steps[2]]}}), true);
app.duel.state.countdown = 0;
app.duel.step(.01);
function key(type, code) {
  window.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {code, repeat: false}));
}
key('keydown', 'KeyW');
app._applyInput(.02);
assert.equal(app.duel.state.input.throttle, 1);
app.duel.step(.02);
assert(!app.keys.KeyW && app.duel.state.input.throttle === 0, 'entry clears car and keyboard input');
key('keyup', 'KeyW');
const appWorld = app.duel.state.arena.worldJob;
assert(app.duel.talkInput(select(0), appWorld.job.stepState.screen));
app.duel.step(.02);
app._applyInput(.02);
assert.equal(app.duel.state.input.throttle, 0, 'the car does not drive after leaving the conversation');
app.dispose();

for (const [x, y] of [[0, 0], [320, 200], [100, 150]]) {
  const p = speechPlacement({x, y}, 320, 200, 160, 44);
  assert(p.left >= 0 && p.left + 160 <= 320 && p.top >= 0 && p.top + 44 <= 200);
  assert(Math.abs(p.left + p.tail - Math.max(10, Math.min(310, x))) <= 4);
}
const stage = new Scene(), rig = new Group(), head = new Object3D();
head.name = 'story-bubble-rell';
rig.add(head);
stage.add(rig);
const findSpeaker = createTalkSpeakerLookup(stage);
assert.equal(findSpeaker('rell', 0), head);
rig.removeFromParent();
const replacement = rig.clone();
stage.add(replacement);
assert.equal(head.parent, rig, 'a retired figure still owns its head');
assert.equal(findSpeaker('rell', 16), replacement.children[0], 'a replacement speaker is followed immediately');
replacement.visible = false;
assert.equal(findSpeaker('rell', 32), null, 'an offstage speaker cannot pull the camera to its hidden rig');
replacement.visible = true;
assert.equal(findSpeaker('rell', 260), replacement.children[0]);
const shot = talkCameraPose({x: 0, y: 0, z: 0}, {x: 0, y: 1.6, z: 4}, true);
assert(shot.position.z < 0 && shot.position.x > 0 && shot.target.z === 4);
for (const aspect of [1280 / 720, 1920 / 1080]) for (const onFoot of [true, false]) {
  for (const distance of [0, .1, 2.4, 4, 100]) {
    const head = {x: 0, y: 1.7, z: distance};
    const pose = talkCameraPose({x: 0, y: 0, z: 0}, head, onFoot);
    const before = JSON.stringify({pose, head});
    const room = talkRoomPose(pose.position, head, aspect, 48);
    assert.equal(JSON.stringify({pose, head}), before, 'framing never changes world positions');
    const camera = new PerspectiveCamera(room.fov, aspect, .1, 1000);
    camera.position.copy(pose.position);
    camera.lookAt(room.target.x, room.target.y, room.target.z);
    camera.updateMatrixWorld();
    for (const [x, y] of [[0, 1.7], [0, 0], [-.4, .8], [.4, .8]]) {
      const p = new Vector3(x, y, distance).project(camera);
      assert(p.x > -1 && p.x < -1 / 3 && p.y > -1 && p.y < 1,
        'head, feet and hands fit wholly inside the left third');
    }
  }
}
for (const onFoot of [true, false]) {
  const head = {x: 100, y: 2, z: 100};
  const close = talkCameraPose({x: 0, y: 0, z: 0}, head, onFoot);
  assert(Math.hypot(close.position.x - head.x, close.position.z - head.z) < 6.5,
    'a distant listener still gets a close view of the speaker');
}
for (const cue of ['story.talk.line', 'story.thought', 'story.talk.choose']) {
  assert.equal(SOUND_BANK[cue].flag, 'story-choices');
  assert(SOUND_BANK[cue].layers.length > 0);
}
const sceneClock = {}, received = [];
registerSceneSystem(sceneClock, {sync: (state, dt, presentationDt) => received.push([dt, presentationDt])});
syncScene(sceneClock, {}, .02);
syncScene(sceneClock, {}, 0, .02);
syncScene(sceneClock, {}, 0, 0);
assert.deepEqual(received, [[.02, .02], [0, .02], [0, 0]], 'the speaker can gesture in a held world, and both clocks respect pause');
for (const name of Object.keys(pageFunctions)) pageSource(name);
console.log('Story talk passed. Dialogue order, questions, hidden effects, branch selection and frozen world verified.');

{
  const scene = {lines: [{speaker: 'you', words: 'Pack the basket.'}],
    amounts: [{id: 'eggs', words: 'Pack eggs', max: 2}, {id: 'scrap', words: 'Pack scrap', max: 5}],
    choices: [{id: 'leave', words: 'Leave.'}]};
  let state = startTalk(scene);
  const act = action => { const outcome = actOnTalk(scene, state, action); state = outcome.state; return outcome; };
  assert.equal(act({type: 'confirmAmount', id: 'eggs'}).choice, undefined);
  act({type: 'advance'});
  assert.equal(state.phase, 'amounts');
  assert.equal(act({type: 'confirmAmount', id: 'eggs'}).choice, undefined);
  act({type: 'adjustAmount', id: 'eggs', by: 2});
  assert.equal(talkScreen(scene, state).amounts[0].amount, 0);
  for (let i = 0; i < 3; i++) act({type: 'adjustAmount', id: 'eggs', by: 1});
  assert.equal(talkScreen(scene, state).amounts[1].amount, 0);
  act({type: 'setAmount', id: 'scrap', to: 'all'});
  assert.equal(talkScreen(scene, state).amounts[1].amount, 5);
  act({type: 'setAmount', id: 'scrap', to: 'none'});
  assert.equal(talkScreen(scene, state).amounts[1].amount, 0);
  assert.deepEqual(act({type: 'confirmAmount', id: 'eggs', amount: 50}).choice,
    {id: 'eggs', amount: 2, stay: true, effects: [], asked: [], questionEffects: []});
  assert.equal(act({type: 'select', index: 0}).state.phase, 'done');
}

// OPEN-T-ROAD-SECOND-DRIVE: a name with an apostrophe keeps it in the talk box's speaker tag.
assert.equal(speakerName('sumps-rider'), "Sump's rider");
assert.equal(speakerName('clinkers-boy'), "Clinker's boy");
assert.equal(speakerName('auntie-solder'), 'Auntie Solder');
assert.equal(speakerName('ash-men'), 'Ash Men');
