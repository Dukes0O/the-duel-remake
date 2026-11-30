import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {night1Job, createNight1, enterNight1, routeNight1, NIGHT_1_SITES, night1Page} from '../src/world/jobs/night-1.js';
import {freshNight1Pot, coolNight1Pot, stepNight1Drive, stepNight1Lamp} from '../src/world/jobs/night-1-rule.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {NIGHT_1_SCENES, NIGHT_1_CUES} from '../src/story/scenes/night-1.js';
import {validateTalkScene, startTalk, actOnTalk} from '../src/story/talk.js';
import {settleNight1, keepNight1Replay} from '../src/story/night-1-save.js';
import {night2Job, createNight2, enterNight2Step} from '../src/world/jobs/night-2.js';
import {night2OpeningCount, NIGHT_2_SCENES} from '../src/story/scenes/night-2.js';
import {createLedger, applyChoice, bankHearth} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {normalizeStory} from '../src/story/story-save.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {night1Carry} from '../src/world/night-1-presentation.js';
import {createNight1WorldCarry} from '../src/first-person-night-1.js';
import {selectFirstPersonPresentation} from '../src/first-person-presentation.js';
import {footAmmoPresentation, footActionPresentation} from '../src/combat-hud.js';
import {night2DawnMarkup} from '../src/story/ledger-ui.js';
import {ROAD_NET} from '../src/world/scablands-road.js';
import {scablandsFloorsAt} from '../src/world/scablands-ground.js';
assert.equal(night1Job(1).yard, true, 'Cinder starts beside the existing solid yard gate');
for (const scene of Object.values(NIGHT_1_SCENES)) validateTalkScene(scene);
for (const cue of NIGHT_1_CUES) assert.equal(SOUND_BANK[cue].flag, 'story-choices');
function world() {
  const definition = night1Job(29);
  const w = {definition, job: createJob(definition), night1: createNight1(definition)};
  enterNight1(w); return w;
}
function tick(w, view = {}, dt = 0) {
  const previous = w.job.stepIndex, next = stepJob(w.job, view, dt);
  routeNight1(w, previous, next); w.job = next;
  if (next.stepIndex !== previous) enterNight1(w);
  return next;
}
function talk(w, answer) {
  for (let i = 0; i < 50 && w.job.steps[w.job.stepIndex]?.kind === 'talk'; i++) {
    const step = w.job.steps[w.job.stepIndex];
    tick(w);
    if (w.job.steps[w.job.stepIndex] !== step) return;
    if (w.job.stepState.screen.phase === 'options') {
      const index = [...(step.scene.questions ?? []).map(q => q.id), ...step.scene.choices.map(c => c.id)].indexOf(answer);
      assert(index >= 0, 'the answer exists: ' + answer);
      tick(w, {talkAction: {type: 'select', index}}); return;
    }
    tick(w, {talkAction: {type: 'advance'}});
    if (w.job.steps[w.job.stepIndex] !== step) return;
  }
}
export function tellNight1({route = 'wash', dot = 'pass-dot', surround, escapeLost = false, held = true, out = false, outAt, seenScenes = []} = {}) {
  const w = world(); let safety = 0;
  while (!w.job.done && safety++ < 1000) {
    const step = w.job.steps[w.job.stepIndex];
    if (step.kind === 'talk') {
      seenScenes.push({id: step.id, scene: step.scene});
      talk(w, step.id === 'gate' ? route : step.id === 'dot' ? dot : step.id === 'surround' ? surround : undefined);
    }
    else if (step.kind === 'night-1-drive') {
      if (out && !step.reserveTrip && (!outAt || step.id === outAt)) {w.night1.pot = {...freshNight1Pot(), lumps: 0, ember: 0}; step.pot = w.night1.pot; out = false;}
      if (step.id === 'cross-bridge' && surround) {
        tick(w, {carPosition: NIGHT_1_SITES.bridge.position, speedKmh: 0}, 6);
      } else if (step.escape && escapeLost) tick(w, {carPosition: NIGHT_1_SITES.bridge.position, combatWrecking: true});
      else for (const point of step.path) {
        tick(w, {player: {position: point.position}, carPosition: point.position, speedKmh: 0});
        if (w.job.steps[w.job.stepIndex] !== step) break;
      }
    } else if (step.id === 'light-gate') {
      const at = step.places[0].position;
      const men = held ? {} : {'night-1-thrower-1': {role: 'throw', throwWait: 0}};
      if (!w.job.stepState.defendersStarted) w.job.stepState = {defendersStarted: true, brandSeconds: held ? 90 : 0, brandsUsed: 1,
        lamps: {[step.places[0].id]: true}, elapsed: held ? 119 : 0, brandAsh: {wave: 2, seen: [], men}};
      tick(w, {onFoot: true, fighter: {position: {x: at.x + 20, y: at.y, z: at.z}}, player: {position: at},
        ashMen: held ? [] : [{id: 'night-1-thrower-1', position: at}]}, held ? 1 : 4);
    } else if (step.kind === 'night-1-hearth') tick(w, {}, step.lumps * .6 + .01);
    else tick(w, {onFoot: true, player: {position: step.place.position}});
  }
  assert(w.job.done && w.night1.completed, 'the night ends: ' + w.job.steps[w.job.stepIndex]?.id + ' ' + JSON.stringify(w.job.stepState));
  return w.night1;
}
// Asking consumes no fire, time or ledger marks.
{
  const w = world(); talk(w); tick(w);
  const before = JSON.stringify(w.night1);
  let state = startTalk(NIGHT_1_SCENES.gate);
  while (state.phase !== 'options') state = actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'advance'}).state;
  for (let q = 0; q < 5; q++) {
    state = actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'select', index: 0}).state;
    while (state.phase !== 'options') state = actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'advance'}).state;
  }
  assert.equal(JSON.stringify(w.night1), before);
}
{
  const w = world(), car = {x: 100, y: 8, z: 200, heading: Math.PI / 2};
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'surround');
  const before = JSON.stringify(w.night1.ledger);
  enterNight1(w, car);
  const clinker = w.storyPeople[0];
  const gap = Math.hypot(clinker.position.x - car.x, clinker.position.z - car.z);
  assert(gap > 1.5 && gap < 2.5, 'Clinker stands beside the window, outside the car');
  assert.equal(clinker.position.y, car.y);
  assert.equal(JSON.stringify(w.night1.ledger), before, 'staging does not change the ledger');
}
const wash = tellNight1(); assert(wash.ledger.marks.includes('know-wash')); assert.equal(wash.ledger.feud, 'Watching');
const east = tellNight1({route: 'east'}); assert.equal(east.ledger.feud, 'Raiding'); assert(east.ledger.marks.includes('ash-saw-pot')); assert(east.ledger.marks.includes('held-town-gate'));
const half = tellNight1({route: 'east', surround: 'tip-half'}); assert.equal(half.pot.lumps, 3); assert(half.ledger.marks.includes('ash-took-fire'));
const escape = tellNight1({route: 'east', surround: 'break-out'}); assert.equal(escape.pot.lumps, 6);
const lost = tellNight1({route: 'east', surround: 'break-out', escapeLost: true}); assert.equal(lost.pot.lumps, 1); assert(lost.carUnavailable);
const dark = tellNight1({route: 'east', held: false}); assert.equal(dark.ledger.stocks.embers, east.ledger.stocks.embers - 1);
for (const route of ['east', 'wash', 'boneyard']) {
  const earlyOut = tellNight1({route, out: true});
  assert.equal(earlyOut.pot.lumps, 1, 'each road can return for the reserve');
  assert.equal(earlyOut.ledger.stocks.embers, 1, 'an unseen reserve trip also keeps its ember at dawn');
  assert(!earlyOut.ledger.marks.includes('ash-saw-pot') && !earlyOut.ledger.marks.includes('know-wash'), 'choosing a road alone does not earn its marks');
}
const gift = tellNight1({route: 'boneyard', dot: 'give-dot'}); assert.equal(gift.pot.lumps, 5); assert.equal(gift.ledger.words.dot, 'Friendly'); assert.equal(gift.ledger.roadWord, 1); assert.equal(gift.ledger.words['auntie-solder'], 'Friendly');
const promise = tellNight1({route: 'boneyard', dot: 'promise-dot'}); assert.equal(promise.ledger.obligations[0].due, 4); assert.equal(promise.ledger.obligations[0].text, 'You promised Dot an ember by the fourth night.');
assert(tellNight1({route: 'boneyard'}).ledger.marks.includes('passed-dot-oven'));
assert.equal(coolNight1Pot(freshNight1Pot(), {}, 900).pot.lumps, 0, "six lumps share the original pot's fifteen-minute cold budget");
const lump = coolNight1Pot({...freshNight1Pot(), ember: .01}, {kmh: 0}, 1); assert.equal(lump.pot.lumps, 5); assert(lump.pot.ember > 99);
const step = night1Job(1).steps.find(s => s.id === 'wash-road'), brazier = step.braziers[1];
const scooped = stepNight1Drive(step, {pot: {...freshNight1Pot(), lumps: 2, ember: 5}}, {carPosition: brazier.position, speedKmh: 0}, 3);
assert.equal(scooped.state.pot.lumps, 2); assert.equal(scooped.state.pot.ember, 100);
// The authored last chance is a recovery trip, not a second ordinary pot run.
const reservePot = {...freshNight1Pot(), lumps: 1};
const harshDrive = {carPosition: {x: 0, z: 0}, speedKmh: 180, hitKmh: 150, safeKmh: 0, severeHit: true};
const reserveDrive = night1Job(1).steps.find(s => s.id === 'reserve-home');
assert.equal(stepNight1Drive(reserveDrive, {pot: reservePot}, harshDrive, 1000).state.pot.lumps, 1);
assert.equal(stepNight1Drive({...reserveDrive, reserveTrip: false}, {pot: reservePot}, harshDrive, 1000).state.pot.lumps, 0);
const defenders = stepNight1Lamp({...night1Job(1).steps.find(s => s.id === 'light-gate'), attacked: true,
  ashEntries: [{id:'a',position:{x:0,y:0,z:0}}, {id:'b',position:{x:30,y:0,z:0}}]}, {}, {}, 0);
assert.equal(defenders.requests.filter(r => r.type === 'spawnBrandAsh').length, 2);
const old = {credits: 812, story: {version: 1, unknown: {kept: true}}, wasteland: {scrap: 23}};
for (const route of ['east', 'wash', 'boneyard']) for (const held of route === 'east' ? [true, false] : [true]) {
  // Lose the East Road pot after Clinker sees it, so the reserve faces the gate attack too.
  const seenScenes = [];
  const reserve = tellNight1({route, held, out: true, outAt: route === 'east' ? 'east-home' : undefined, seenScenes});
  assert.equal(reserve.ledger.stocks.embers, 1, 'the reserve survives the lamp and the night');
  assert.deepEqual(reserve.bank, {burned: 0, needed: 0});
  assert.equal(reserve.lamps[NIGHT_1_SITES.lamp.id], held, 'the lamp can still go out');
  assert.equal(reserve.ledger.marks.includes('held-town-gate'), route === 'east' && held);
  assert(!reserve.ledger.history.some(c => c.type === 'stock' && c.after < c.before), 'no reserve ember is spent');
  const closing = seenScenes.find(s => s.id === 'close').scene;
  assert.match(closing.lines.at(-1).words, /there is one ember left/);
  if (!held) {
    assert.equal(closing.lines[0].speaker, 'auntie-solder');
    assert.equal(closing.lines[0].words, "That's the last one. I'm not letting that go anywhere.");
  }
  assert(!JSON.stringify(seenScenes.find(s => s.id === 'count').scene).includes("by morning we'll have zero"));
  const keptReserve = settleNight1(old, reserve); assert(keptReserve.ok);
  const {version, ...ledger} = savedLedger(keptReserve.profile);
  assert.deepEqual(ledger, reserve.ledger, 'the job and saved ledger agree, including history');
  assert.equal(createNight2(night2Job(1, {saved: savedLedger(keptReserve.profile)})).ledger.stocks.embers, 1);
  assert.equal(bankHearth(reserve.ledger).burned, 1, 'the reserve exemption ends after Night 1');
}
for (const chapter of [wash, east, half, escape, lost, dark, gift, promise, tellNight1({route: 'boneyard'})]) {
  const gateLoss = chapter === dark ? 1 : 0;
  assert.equal(chapter.bank.burned, 1, 'every ordinary road keeps its nightly burn');
  assert.equal(chapter.ledger.stocks.embers, chapter.pot.lumps - gateLoss - 1);
  const {version, ...ledger} = savedLedger(settleNight1(old, chapter).profile);
  assert.deepEqual(ledger, chapter.ledger, 'ordinary roads still save the same ledger');
}
assert.equal(normalizeStory(old.story)['night-1'], undefined);
const original = structuredClone(old), saved = settleNight1(old, gift); assert(saved.ok); assert.deepEqual(old, original); assert.deepEqual(saved.profile.wasteland, old.wasteland);
assert.equal(savedLedger(saved.profile).stocks.embers, 4); assert.equal(saved.profile.story['night-1'].arrived, 5);
const n2 = createNight2(night2Job(1, {saved: savedLedger(settleNight1(old, wash).profile)})); assert.equal(n2.ledger.stocks.embers, 5);
for (let n = 0; n <= 6; n++) assert(!JSON.stringify(night2OpeningCount(NIGHT_2_SCENES.gate, n)).includes('four embers') || n === 4);
const closingDef = night2Job(1, {saved: savedLedger(settleNight1(old, wash).profile)});
const closingWorld = {definition: closingDef, job: createJob(closingDef), night2: createNight2(closingDef),
  solidGrid: {setStoryPeople(){}, setCamp(){}}};
closingWorld.job.stepIndex = closingWorld.job.steps.findIndex(s=>s.id==='close');
enterNight2Step(closingWorld);
assert.match(closingWorld.job.steps[closingWorld.job.stepIndex].scene.lines[0].words,/four embers/, 'the closing count is banked stock, not the opening stock');
assert.match(night2OpeningCount(NIGHT_2_SCENES.hearth,1).lines[1].words,/There is one ember left/);
const n2bank = bankHearth(applyChoice(n2.ledger, {id: 'night-2/start-after-roam', effects: [{type:'read',fact:'stock',key:'embers'}]}).ledger).ledger;
const replay2 = createNight2(night2Job(1, {saved: n2bank})); assert.equal(replay2.ledger.stocks.embers, 5); assert(replay2.ledger.marks.includes('know-wash'));
const prior2 = {version:1, ...bankHearth(createLedger({seed:29,night:2,embers:4})).ledger};
const older2 = {...old, story: {...old.story, ledger: prior2}};
const preview = settleNight1(older2, gift); assert(preview.replay); assert.deepEqual(older2.story.ledger, prior2);
const kept = keepNight1Replay(older2, gift, preview.replay.expected); assert(kept.ok); assert(kept.profile.story.ledger.history.some(c=>c.choiceId==='bank/2')); assert.equal(kept.profile.story.ledger.night, 3);
const markerlessReplay = createNight2(night2Job(1, {saved: kept.profile.story.ledger}));
assert.equal(markerlessReplay.ledger.stocks.embers, gift.ledger.stocks.embers);
const firstProfile = settleNight1(old, gift).profile;
const laterLedger = bankHearth(applyChoice(firstProfile.story.ledger, {id:'night-2/start-after-roam',effects:[{type:'read',fact:'stock',key:'embers'}]}).ledger).ledger;
const laterProfile = {...firstProfile,story:{...firstProfile.story,ledger:laterLedger}};
const changedPreview = settleNight1(laterProfile, wash);
const changedKept = keepNight1Replay(laterProfile,wash,changedPreview.replay.expected);
assert.equal(createNight2(night2Job(1,{saved:changedKept.profile.story.ledger})).ledger.stocks.embers,5);
assert.deepEqual(changedKept.profile.story.ledger.history.filter(c=>c.night===2), laterLedger.history.filter(c=>c.night===2));
assert.equal(keepNight1Replay({...older2,story:{...older2.story,ledger:{...prior2,roadWord:2}}},gift,preview.replay.expected).ok,false);
const wall = yardHomeScreen({profile: {wasteland:{discoveredGate:true}}, panel:'cards', escapeHTML:String, featureFlags:{enabled:id=>id==='story-choices'}});
assert(wall.includes('Night 1 \u00b7 Carry it in'));
assert(wall.indexOf('story-night-1') < wall.indexOf('story-night-2')); assert(!wall.includes('Night 1 is still to come'));
assert(night1Page(wash.ledger).memories.includes('You know the Wash.'));
// The hand model and HUD project the same held item without changing the job.
const look = world();
const overheadCarry = createNight1WorldCarry();
for (const [id, tool, name] of [['dot-oven', 'ember-tongs', 'TONGS AND EMBER'],
  ['walk-hearth', 'ember-pot', 'EMBER POT'], ['light-gate', 'burning-brand', 'BURNING BRAND']]) {
  look.job.stepIndex = look.job.steps.findIndex(step => step.id === id);
  look.job.stepState = {brandsUsed: 1, brandSeconds: 50};
  const before = JSON.stringify(look);
  const carry = night1Carry(look);
  assert.equal(carry.tool, tool);
  overheadCarry.update(carry, {x: 10, y: 2, z: 20, yaw: 0}, {active: true, time: 0});
  assert(overheadCarry.group.visible && overheadCarry.group.getObjectByName(tool).visible,
    'the overhead camera shows the same held tool');
  overheadCarry.update(carry, {}, {active: false, time: 0});
  assert(!overheadCarry.group.visible, 'first person does not draw a second tool in the world');
  assert.equal(selectFirstPersonPresentation({fighter: {}, weapons: {selected: 'rpg'}, night1Carry: carry}).weapon, tool);
  const state = {arena: {worldJob: look}, footGear: {name: 'HAND FLAMER', ammo: 4}};
  assert.deepEqual(footAmmoPresentation(state), {name, ammo: ''});
  assert.equal(footActionPresentation(state).text, '');
  assert.equal(JSON.stringify(look), before, 'drawing hands must not change the job');
}
overheadCarry.dispose();
look.job.stepState.brandSeconds = 0;
assert.equal(night1Carry(look).name, 'SPENT BRAND', 'a burnt-out brand must not claim to burn');
assert.equal(night1Carry({}), null, 'other jobs retain their existing gear');
look.job.stepIndex = look.job.steps.findIndex(step => step.id === 'bridge');
enterNight1(look);
const clinker = look.storyPeople[0], bridgeAt = NIGHT_1_SITES.bridge.position;
assert(Math.hypot(clinker.position.x - bridgeAt.x, clinker.position.z - bridgeAt.z) < 88, 'Clinker stands on the bridge span');
assert(ROAD_NET.nearest(clinker.position.x, clinker.position.z).distance < 5, 'Clinker stands inside the bridge deck');
const floors = []; scablandsFloorsAt(clinker.position.x, clinker.position.z, floors);
assert(Math.abs(clinker.position.y - floors[0]) < .1, 'Clinker stands on the deck, not the river bed');
look.job.stepIndex = look.job.steps.findIndex(step => step.id === 'surround');
const car = {...bridgeAt, heading: -.7}; enterNight1(look, car);
const beside = look.storyPeople[0];
assert(Math.cos(beside.yaw - Math.atan2(car.x - beside.position.x, car.z - beside.position.z)) > .99, 'Clinker faces the surrounded driver');
const page = night1Page({...wash.ledger, marks: [...wash.ledger.marks, 'held-town-gate']});
const markup = night2DawnMarkup({page}, String);
assert(markup.includes('night-one-dawn') && markup.includes('Tin Town saw you hold the gate.'));
assert(!markup.includes(' gas') && !markup.includes('Bess'), 'Night 1 does not name unrevealed supplies or people');
assert(!readFileSync(new URL('../src/story/scenes/night-1.js',import.meta.url),'utf8').includes('\u2014'));
console.log('PASS Night 1: routes, questions, bridge answers, Dot, lamp, losses, old saves, replay and Night 2 stock.');
