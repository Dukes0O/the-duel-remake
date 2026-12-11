import {worldJobHeading} from '../src/screen-arena.js';
import {scablandsDriveAt} from '../src/world/scablands-regions.js';
import {scablandsContactObstacles} from '../src/sim-scablands.js';
import {NIGHT_1_GATE_PROMPT, NIGHT_1_ROAD_RADIO} from '../src/story/night-1-guidance.js';
import {sweepObstacle} from '../src/collision.js';
import {onFootHint} from '../src/onfoot-hints.js';
import {worldKnockoutFade, worldReturnNotice} from '../src/screen-hud.js';
import assert from 'node:assert/strict';
import {stunActor} from './taser-contact-fixture.mjs';
import {readFileSync} from 'node:fs';
import {FIRST_NIGHT_PLACES} from '../src/story/chapter-places.js';
import {night1Job, followNight1Road, talkCamera, NIGHT_1_WAYS, createNight1, enterNight1, routeNight1, restartNight1Road, NIGHT_1_SITES, NIGHT_1_DINER, night1Page} from '../src/world/jobs/night-1.js';
import {freshNight1Pot, night1RoadAt, coolNight1Pot, stepNight1Drive, stepNight1Lamp, onNight1Bridge, night1Recovery,
  NIGHT_1_BREAKOUT, NIGHT_1_ROAD_RISK} from '../src/world/jobs/night-1-rule.js';
import {stepFootTransition} from '../src/onfoot-transition.js';
import {stepFootWeapons} from '../src/onfoot-weapons.js';
import {initializeCrewGear} from '../src/crew-gear/signature.js';
import {App} from '../src/app.js';
import {Duel} from '../src/game.js';
import {recoverNight1Bridge, moveJobRaiders, applyBrandRequest, prepareWorldJobControls, stepWorldJob,
  worldJobHitTargets, worldJobPilotGoal, brandCombatView} from '../src/arena/modes/world-job.js';
import {worldHudFrameModel, worldHudModel, worldMapWays, worldMapFrame, waysMarkup} from '../src/world/world-hud.js';
import {createCombatScene} from '../src/combat-scene.js';
import {createBrandAshView} from '../src/world/brand-ash-view.js';
import {createBrandLamps} from '../src/world/brand-lamps.js';
import {createDeckAshWarning, createNight1Bridge} from '../src/world/night-1-bridge.js';
import {bridgeAshFall, EMBER_SCOOP} from '../src/world/jobs/ember-rule.js';
import {eastRiderAtStation, night1BridgeLaneGoal, night1RiderRamReady,
  NIGHT_1_RIDER_ARRIVAL_LINE, NIGHT_1_RIDER_WARNING_SECONDS} from '../src/world/jobs/night-1-combat.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {NIGHT_1_SCENES, NIGHT_1_CUES, NIGHT_1_BRIDGE_WARNING, night1Arrival, night1Closing} from '../src/story/scenes/night-1.js';
import {validateTalkScene, startTalk, actOnTalk, talkScreen} from '../src/story/talk.js';
import {settleNight1, keepNight1Replay} from '../src/story/night-1-save.js';
import {night2Job, createNight2, enterNight2Step} from '../src/world/jobs/night-2.js';
import {night2OpeningCount, NIGHT_2_SCENES} from '../src/story/scenes/night-2.js';
import {createLedger, applyChoice, bankHearth} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {normalizeStory} from '../src/story/story-save.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {createNight1Look} from '../src/world/night-1-look.js';
import {createNight1Wash, WASH_SAND_REACH} from '../src/world/night-1-wash.js';
import {night1Carry, night1CarPot} from '../src/world/night-1-presentation.js';
import {createNight1WorldCarry} from '../src/first-person-night-1.js';
import {selectFirstPersonPresentation} from '../src/first-person-presentation.js';
import {footAmmoPresentation, footActionPresentation, footStrikeReady} from '../src/combat-hud.js';
import {night2DawnMarkup} from '../src/story/ledger-ui.js';
import {createJobSolidGrid, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {createFighter, FIGHTER_RULES, FIGHTER_STEP_SECONDS} from '../src/onfoot.js';
import {FOOT_GRADE} from '../src/world/scablands-movers.js';
import {scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {NIGHT_2_SITES as town} from '../src/world/jobs/night-2-sites.js';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';
import {createFootFight, FOOT_FIGHT_RULE as FIGHT, stepFootFight} from '../src/world/jobs/foot-fight-rule.js';
import {brandAshAim} from '../src/world/jobs/brand-sites.js';
import {arenaPauseScreen} from '../src/screen-arena.js';
import {createKnowledge} from '../src/world/scablands-map.js';
import {missionBoardMarkup} from '../src/story/mission-board-ui.js';
import {ROAD_NET, distanceToRoad} from '../src/world/scablands-road.js';
import {telegraphCandidates} from '../src/world/scablands-things.js';
import {scablandsFloorsAt} from '../src/world/scablands-ground.js';
import {predictedPoint} from '../src/combat-actors.js';
import {stepCombatAI} from '../src/combat-ai.js';
import {fireWeapon} from '../src/combat-weapons.js';
import {throwRiderAsh, updateRoadFight} from '../src/arena/modes/road-riders.js';
import {stepProjectiles} from '../src/combat-projectiles.js';
import {stepMortars} from '../src/arsenal/mortar.js';
import {armorDamageFor} from '../src/combat-armor.js';
import {worldPose} from '../src/arena/arena-floor.js';
import {EngineAudio} from '../src/audio.js';
import {readFightSubtitle} from '../src/fight-voices.js';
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
        if (step.escape) w.job.stepState.elapsed = 50;
        tick(w, {player: {position: point.position}, carPosition: point.position, speedKmh: 0,
          ...(step.escape ? {riderFight: {outcome: 'won'}} : {})});
        if (w.job.steps[w.job.stepIndex] !== step) break;
      }
    } else if (step.id === 'light-gate') {
      const at = step.places[0].position;
      if (!w.job.stepState.defendersStarted) w.job.stepState = {...stepNight1Lamp(step, {}, {}, 0).state,
        brandSeconds: held ? 90 : 0, brandsUsed: 1,
        lamps: {[step.places[0].id]: true}, elapsed: FIGHT.lamp.deadline - (held ? 1 : FIGHT.lamp.smotherSeconds)};
      tick(w, {onFoot: true, fighter: {position: {x: at.x + 20, y: at.y, z: at.z}}, player: {position: at},
        ashMen: held ? [] : [{id: 'night-1-thrower-1', position: step.places[0].smotherFoot}]}, held ? 1 : 4);
    } else if (step.kind === 'night-1-hearth')
      tick(w, {onFoot: true, player: {position: step.hearth.position}}, step.lumps * .6 + .01);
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
  const slots = talkScreen(NIGHT_1_SCENES.gate, state).options.map(o => o.words);
  assert.deepEqual(talkScreen(NIGHT_1_SCENES.gate, state).options.map(o => o.kind),
    ['ask', 'ask', 'ask', 'ask', 'ask', 'say', 'say', 'say'], 'questions and road choices have separate presentation kinds');
  for (let q = 0; q < 5; q++) {
    state = actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'select', index: q}).state;
    while (state.phase !== 'options') state = actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'advance'}).state;
    assert.deepEqual(talkScreen(NIGHT_1_SCENES.gate, state).options.map(o => o.words), slots, 'question keys stay in place');
    assert(talkScreen(NIGHT_1_SCENES.gate, state).options[q].disabled);
    assert.equal(actOnTalk(NIGHT_1_SCENES.gate, state, {type: 'select', index: q}).choice, undefined, 'an old question key cannot choose a road');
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
assert(lost.ledger.marks.includes('ash-took-fire') && lost.ledger.marks.includes('night-1-car-at-dawn'));
assert(!escape.ledger.marks.includes('ash-took-fire'), 'winning gives Old Smoke no fire');
assert(createNight2(night2Job(1, {saved: half.ledger})).ledger.marks.includes('ash-took-fire'), 'Night 2 keeps the earlier-attack hook');
{
  const w = world();
  w.night1.pot.lumps = 5;
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'surround');
  enterNight1(w); talk(w, 'tip-half');
  assert.equal(w.night1.pot.lumps, 2, 'Clinker also takes the odd lump');
  const last = world();
  last.night1.pot.lumps = 1;
  last.job.stepIndex = last.job.steps.findIndex(s => s.id === 'surround');
  enterNight1(last);
  assert.match(last.job.steps[last.job.stepIndex].scene.lines[0].words, /Keep it/);
  talk(last, 'tip-half');
  assert.equal(last.night1.pot.lumps, 1);
  assert(!last.night1.ledger.marks.includes('ash-took-fire'));
  const step = w.job.steps.find(s => s.escape), end = step.path.at(-1).position;
  const ready = {elapsed: NIGHT_1_BREAKOUT.minimumSeconds, index: step.path.length};
  const view = {carPosition: end, riderFight: {outcome: 'won'}};
  assert(!stepNight1Drive(step, {...ready, elapsed: 49}, view).complete, 'clearing the markers cannot skip the second minute');
  assert(!stepNight1Drive(step, ready, {...view, riderFight: {outcome: null}}).complete, 'all four riders must be beaten');
  assert(!stepNight1Drive(step, ready, {...view, carPosition: step.bridgeStart}).complete, 'victory still needs the far end');
  assert(stepNight1Drive(step, ready, view).complete);
  const timeout = stepNight1Drive(step, {...ready, elapsed: NIGHT_1_BREAKOUT.deadlineSeconds}, view);
  assert.equal(timeout.goto, 'bridge-lost');
  assert(timeout.events.some(e => e.lost));
}
// Native roster, deadline wreck, taking, pot presentation and the car lock use
// rule steps, not another scripted drive or a real player's storage.
{
  const definition = night1Job(7), escape = definition.steps.find(s => s.escape);
  definition.steps = [{...escape, carStart: {...escape.bridgeStart, heading: Math.atan2(escape.bridgeAsh.tx, escape.bridgeAsh.tz)}},
    ...definition.steps.filter(s => s !== escape)];
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true, arsenal: true, 'arsenal-wave3': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: definition, cpuDifficulty: 'easy'}));
  prepareWorldJobControls(duel);
  const w = duel.state.arena.worldJob, s = duel.state;
  assert.equal(s.opponents.length, 4);
  assert(s.opponents.every(car => car.roadRider && car.armor > 0));
  assert.equal(s.opponents.filter(car => car.weaponLoadout.includes('crossbow')).length, 2);
  assert.equal(s.opponents.filter(car => car.weaponLoadout.includes('ash-sack')).length, 2);
  w.job.stepState.elapsed = 75;
  stepWorldJob(duel, 0);
  assert.equal(w.job.steps[w.job.stepIndex].id, 'bridge-lost');
  assert(s.combatWrecking && s.armor === 0, 'timing out really wrecks the car');
  assert.equal(w.night1.pot.lumps, 1);
  for (let i = 0; i < 20 && w.job.steps[w.job.stepIndex].kind === 'talk'; i++) {
    w.talkAction = {type: 'advance'}; stepWorldJob(duel, 0);
  }
  assert.equal(w.job.steps[w.job.stepIndex].id, 'walk-bridge-home');
  assert(s.onFoot && s.fighter, 'the driver gets out beside the actual wreck');
  assert.equal(night1Carry(w).tool, 'ember-pot');
  const before = JSON.stringify(w.night1);
  worldHudModel({worldJob: w}); night1Carry(w);
  assert.equal(JSON.stringify(w.night1), before, 'HUD and hands do not change the chapter');
  s.combatWrecking = false; s.fighter.x = escape.bridgeStart.x; s.fighter.z = escape.bridgeStart.z;
  s.input = {interact: true}; s.footTransition.needsRelease = false;
  stepFootTransition(duel, 10);
  assert(s.onFoot, 'even a repaired car cannot be entered before dawn');
  assert(!recoverNight1Bridge(duel), 'R cannot restore the lost car during the walk');
}
const dark = tellNight1({route: 'east', held: false}); assert.equal(dark.ledger.stocks.embers, east.ledger.stocks.embers - 1);
for (const [route, held, out, words] of [
  ['east', true, false, 'You kept the gate lamp burning with Ash Men at the post, and the whole town watched you do it.'],
  ['east', false, false, 'The Ash Men put the gate lamp out, so I have lit it again with an ember from the store.'],
  ['east', false, true, "The Ash Men put the gate lamp out. I can't light it again tonight, because our last ember has to stay here in the hearth."],
  ['wash', true, false, null],
  ['wash', true, true, null],
]) {
  const seenScenes = [];
  tellNight1({route, held, out, outAt: route === 'east' ? 'east-home' : undefined, seenScenes});
  const {scene} = seenScenes.find(s => s.id === 'close');
  assert.deepEqual(scene.lines.slice(0, -1), words ? [{speaker: 'auntie-solder', words}] : []);
  const opening = startTalk(scene);
  if (words) {
    assert.equal(talkScreen(scene, opening).line.words, words);
    assert.equal(talkScreen(scene, actOnTalk(scene, opening, {type: 'advance'}).state).line.words, scene.lines.at(-1).words);
  }
}

// The Wash scout raises the feud without seeing the pot. The gate's result then changes no stock, so she says nothing of it.
for (const held of [true, false]) {
  const w = world();
  w.night1.ledger = {...w.night1.ledger, feud: 'Raiding'};
  w.night1.lamps = {[w.job.steps.find(s => s.id === 'light-gate').places[0].id]: held};
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'close');
  enterNight1(w);
  assert.equal(w.job.steps[w.job.stepIndex].scene.lines.length, 1, 'no line about an ember that was not spent, or a mark that was not written');
}

for (const route of ['east', 'wash', 'boneyard']) {
  const earlyOut = tellNight1({route, out: true});
  assert.equal(earlyOut.pot.lumps, 1, 'each road can return for the reserve');
  assert.equal(earlyOut.ledger.stocks.embers, 1, 'an unseen reserve trip also keeps its ember at dawn');
  assert(!earlyOut.ledger.marks.includes('ash-saw-pot') && !earlyOut.ledger.marks.includes('know-wash'), 'choosing a road alone does not earn its marks');
}
const gift = tellNight1({route: 'boneyard', dot: 'give-dot'}); assert.equal(gift.pot.lumps, 5); assert.equal(gift.ledger.words.dot, 'Friendly'); assert.equal(gift.ledger.roadWord, 1); assert.equal(gift.ledger.words['auntie-solder'], 'Friendly');
const promise = tellNight1({route: 'boneyard', dot: 'promise-dot'}); assert.equal(promise.ledger.obligations[0].due, 4); assert.equal(promise.ledger.obligations[0].text, 'You promised Dot an ember by the fourth night.');
assert(tellNight1({route: 'boneyard'}).ledger.marks.includes('passed-dot-oven'));
assert.equal(coolNight1Pot(freshNight1Pot(), {}, 900).pot.lumps, 3, 'the larger land leaves three lumps after fifteen quiet minutes');
assert.equal(coolNight1Pot(freshNight1Pot(), {}, 1800).pot.lumps, 0, 'six lumps share thirty minutes of quiet heat');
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
    assert.equal(closing.lines[0].words, "The Ash Men put the gate lamp out. I can't light it again tonight, because our last ember has to stay here in the hearth.");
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
assert.deepEqual(settleNight1(old, {...dark, carriedFromGate: true}), settleNight1(old, dark),
  'the carried outcome adds no injury or recovery field to the saved telling');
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
assert(night1Page(wash.ledger).memories.includes('You know the way through the Wash.'));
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
assert(markup.includes('night-one-dawn') && markup.includes('Tin Town saw you defend the gate.'));
assert.match(readFileSync(new URL('../src/story/talk-view.css', import.meta.url), 'utf8'),
  /body:has\(\.night-one-dawn\) \.story-talk\s*\{\s*display:\s*none\s*\}/,
  'every talk plate is hidden while the Night 1 result is present');
assert(!markup.includes(' gas') && !markup.includes('Bess'), 'Night 1 does not name unrevealed supplies or people');
assert(!readFileSync(new URL('../src/story/scenes/night-1.js',import.meta.url),'utf8').includes('\u2014'));
// Drive 6 regressions use the real app, car, collision grid and memory-only profile.
{
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  const app = new App();
  app.audio.unlock = () => {};
  app.duel.featureFlags = {enabled: id => ['hidden-road', 'story-choices', 'crew-gear', 'warlord-cards'].includes(id)};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
  assert(app._saveProfile());
  assert(app.visitWasteland());
  assert(app.isYardHomeActive(), 'a known gate skips the first arrival');
  assert(app.startNight1(), 'the Night 1 button starts it with scablands-runs off');
  const w = app.duel.state.arena.worldJob;
  assert(app.restart(), 'restart before choosing a road also keeps Night 1 running');
  assert.equal(w.job.steps[w.job.stepIndex].id, 'note');
  talk(w); talk(w, 'east');
  const roadLedger = structuredClone(w.night1.ledger);
  w.night1.pot.lumps = 1;
  w.night1.pie = true;
  app.duel.state.paused = true;
  assert(app.worldJobAgain());
  assert.equal(w.job.steps[w.job.stepIndex].id, 'east-road', 'restart keeps the chosen road and skips the gate talk');
  assert.deepEqual(w.night1.pot, freshNight1Pot());
  assert.deepEqual(w.night1.ledger, roadLedger, 'retry keeps the road-start ledger');
  assert.equal(w.night1.pie, undefined, 'retry removes outcomes from the abandoned road');
  assert.equal(app.duel.state.paused, false);
  const crossingIndex = w.job.steps.findIndex(s => s.id === 'cross-bridge');
  // Arriving at speed opens Clinker's talk with a stationary, level car on the road.
  const approach = w.job.steps[w.job.stepIndex];
  const entrance = approach.path.at(-1).position, poseAtEntrance = app.duel.course.nearest(entrance.x, entrance.z);
  Object.assign(app.duel.state, {s: poseAtEntrance.s, lateral: poseAtEntrance.lateral, speedMph: 62,
    terrainPitch: 1.5, terrainRoll: .4, tumble: {time: 1}});
  w.job.stepState.index = approach.path.length - 1;
  stepWorldJob(app.duel, .016);
  assert.equal(w.job.steps[w.job.stepIndex].id, 'bridge');
  assert.equal(app.duel.state.speedMph, 0);
  assert.equal(app.duel.state.tumble, null);
  const parked = app.duel.course.groundAt(app.duel.state.s, app.duel.state.lateral);
  const entry = w.job.steps[crossingIndex].bridgeStart;
  assert(Math.hypot(parked.x - entry.x, parked.z - entry.z) < .1, 'Clinker stops the car before the deck');
  w.job.stepIndex = crossingIndex; w.job.stepState = {};
  enterNight1(w);
  app.duel.state.combat.cooldowns.flamethrower = 11;
  app.duel.state.combat.flameBursts = [{ownerId: 'player', age: 2}];
  prepareWorldJobControls(app.duel);
  assert.equal(app.duel.state.combat.cooldowns.flamethrower, 2, 'one second of fire and one of cooling remain');
  app.duel.state.combat.flameBursts = [];
  const cross = w.job.steps[crossingIndex], p = cross.path[0].position;
  assert(cross.path.every(p => p.radius >= 14), 'markers cover the width of the deck');
  const ahead = cross.path[1].position;
  const missed = {x: p.x + (ahead.x - p.x) * .6, z: p.z + (ahead.z - p.z) * .6, y: p.y};
  const moved = stepNight1Drive(cross, {}, {carPosition: missed}, 0);
  assert(moved.state.index >= 1, 'a missed marker is not left behind the car');
  const last = cross.path.at(-1).position, beforeLast = cross.path.at(-2).position;
  const pastExit = {x: last.x + (last.x - beforeLast.x) * .3, z: last.z + (last.z - beforeLast.z) * .3, y: last.y};
  assert(stepNight1Drive(cross, {index: cross.path.length - 1}, {carPosition: pastExit}, 0).complete,
    'passing the final bridge marker also crosses the bridge');
  const centre = NIGHT_1_SITES.bridge.position;
  assert(onNight1Bridge(cross, centre));
  const below = {...centre, y: centre.y - 8};
  assert.equal(onNight1Bridge(cross, below), false);
  let under = {pot: freshNight1Pot()};
  for (let i = 0; i < 10; i++) under = stepNight1Drive(cross, under, {carPosition: below}, 1).state;
  assert.equal(under.pot.lumps, 6, 'falling ash takes no lumps under the bridge');
  w.job.stepState = {index: 1, pot: {...freshNight1Pot(), lumps: 3}};
  w.night1.pot = w.job.stepState.pot;
  const beforeRecover = structuredClone(w.night1.pot);
  const fallenPose = app.duel.course.nearest(centre.x, centre.z);
  Object.assign(app.duel.state, {s: fallenPose.s, lateral: fallenPose.lateral, groundHeight: below.y});
  assert.equal(worldHudFrameModel(app.duel, app.duel.state).line,
    'Press R to put the car back on the bridge. The pot keeps its lumps.');
  assert(recoverNight1Bridge(app.duel));
  const car = app.duel.course.groundAt(app.duel.state.s, app.duel.state.lateral);
  assert(Math.hypot(car.x - p.x, car.z - p.z) < .1, 'R returns to the last bridge marker');
  assert.deepEqual(w.night1.pot, beforeRecover);
  app.duel.step(1 / 60);
  const rails = w.solidGrid.near(centre.x, centre.z, centre.x, centre.z, 100).filter(s => s.id.includes('kerb'));
  assert.equal(rails.length, 16, 'eight kerb sections cover each side');
  assert(rails.every(s => s.halfX === .3 && s.halfZ === 11), 'kerbs use their authored collision sizes');
  assert(rails.every(s => {
    const plan = cross.bridgeAsh, along = (s.x - plan.x) * plan.tx + (s.z - plan.z) * plan.tz;
    return Math.abs(s.minY - scablandsSurfaceHeightAt(plan.x + plan.tx * along, plan.z + plan.tz * along)) < .01;
  }), 'every kerb section stands on the deck, clear of the Wash beneath it');
  const bridgeLook = createNight1Bridge(cross.rails);
  assert.equal(bridgeLook.group.children.length, 16);
  assert.equal(bridgeLook.group.children[0].geometry.parameters.depth, rails[0].halfZ * 2);
  bridgeLook.dispose();
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'reserve-home'); w.job.stepState = {};
  enterNight1(w);
  const belowPose = app.duel.course.nearest(centre.x, centre.z);
  Object.assign(app.duel.state, {s: belowPose.s, lateral: belowPose.lateral, groundHeight: below.y});
  assert(recoverNight1Bridge(app.duel), 'the reserve road has the same bridge recovery');
  assert(w.solidGrid.near(centre.x, centre.z, centre.x, centre.z, 100).filter(s => s.id.includes('kerb')).length === 16,
    'kerbs remain solid on the reserve road');
  for (const id of ['east-road', 'east-home', 'wash-road', 'wash-home', 'boneyard-road', 'bone-home']) {
    w.job.stepIndex = w.job.steps.findIndex(s => s.id === id);
    enterNight1(w);
    const road = w.job.steps[w.job.stepIndex], p = road.path[0].position;
    w.job.stepState = {index: 1, pot: {...freshNight1Pot(), lumps: 3}};
    w.night1.pot = w.job.stepState.pot;
    const pose = app.duel.course.nearest(p.x + 30, p.z + 30);
    Object.assign(app.duel.state, {s: pose.s, lateral: pose.lateral});
    const before = structuredClone(w.night1.pot);
    assert(recoverNight1Bridge(app.duel), 'R works on ' + id);
    const recovered = app.duel.course.groundAt(app.duel.state.s, app.duel.state.lateral);
    assert(Math.hypot(recovered.x - p.x, recovered.z - p.z) < .1, 'R returns to the last road marker on ' + id);
    assert.deepEqual(w.night1.pot, before);
  }
  const normal = stepNight1Drive(w.job.steps.find(s => s.id === 'wash-home'), {},
    {carPosition: centre, speedKmh: 55, groundRegion: 'road', safeKmh: Infinity}, 1);
  const rough = stepNight1Drive(w.job.steps.find(s => s.id === 'wash-home'), {},
    {carPosition: centre, speedKmh: 55, groundRegion: 'river-bed', safeKmh: 80}, 1);
  assert(rough.state.pot.ember < normal.state.pot.ember, 'the bar falls faster on rough ground at steady speed');
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'wash-home'); w.job.stepState = rough.state;
  assert.match(worldHudModel({worldJob: w}).line, /Rough ground/);
  assert(worldMapWays({worldJob: w}).ways.find(w => w.id === 'wash').grounds.some(g => /River|Steps/.test(g.name)));
  for (const s of w.job.steps.filter(s => s.kind === 'night-1-drive'))
    assert(s.path.every(p => p.name && !/\d/.test(p.name)), 'markers have place names');
  const returnStep = w.job.steps.findIndex(s => s.id === 'return-yard');
  w.job.stepIndex = returnStep; w.job.stepState = {out: true};
  enterNight1(w, centre);
  assert(w.job.steps[returnStep].path.length > 2, 'the reserve return follows roads instead of cutting across the land');
  assert.match(worldHudModel({worldJob: w}).line, /Cinder/);
  assert.equal(worldHudModel({worldJob: w}).ember.returnTo, 'Cinder at the yard');
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'light-gate'); w.job.stepState = {};
  w.night1.ledger.marks.push('ash-saw-pot'); w.night1.ledger.feud = 'Raiding'; enterNight1(w);
  const gate = w.job.steps[w.job.stepIndex];
  assert(gate.ashEntries.every(p => Math.hypot(p.position.x - gate.places[0].position.x,
    p.position.z - gate.places[0].position.z) < 15), 'the company starts within ten seconds of the gate lamp');
  const atLamp = gate.places[0].position;
  let defence = {}, closeAt = Infinity;
  w.actors = [];
  for (let i = 0; i < 100; i++) {
    const outcome = stepNight1Lamp(gate, defence, {onFoot: true, fighter: {position: atLamp},
      player: {position: atLamp}, ashMen: w.actors.map(a => ({id: a.id, position: a}))}, .1);
    defence = outcome.state;
    w.job.stepState = defence;
    for (const request of outcome.requests) applyBrandRequest(app.duel, w, request);
    moveJobRaiders(app.duel, w, .1);
    if (w.actors.some(a => Math.hypot(a.x - atLamp.x, a.z - atLamp.z) <= 8)) closeAt = Math.min(closeAt, (i + 1) * .1);
  }
  assert(closeAt <= 10, 'the real foot mover brings the company to throwing range within ten seconds');
  w.job.stepState = {};
  const lampLook = createBrandLamps(); lampLook.update(w);
  assert(lampLook.group.getObjectByName('Lighting circle: ' + gate.places[0].id).visible, 'the dark gate lamp shows its circle before pickup');
  w.job.stepState = {brandSeconds: 90};
  assert.equal(worldHudModel({worldJob: w}).target.name, 'Tin Town gate lamp', 'the lamp marker names the place, not the numbered job id');
  w.job.stepState = {lamps: {[gate.places[0].id]: true}, brandSeconds: 90};
  assert.match(worldHudModel({worldJob: w}).line, /Keep the gate lamp alight/);
  assert.equal(worldHudModel({worldJob: w}).target, null);
  lampLook.dispose();
  assert(app.returnToYard()); assert(app.isYardHomeActive(), 'Home to the yard skips arrival after Night 1');
  assert(!yardHomeScreen({profile: app.profile, playerName: 'Driver', escapeHTML: String,
    featureFlags: app.duel.featureFlags, warlordsAvailable: true, arenaMarkup: 'arena',
    water: {available: true, steps: [{id: 'well', state: 'open'}]}}).includes('Chapter 0'));
}
for (const route of ['east', 'wash', 'boneyard']) {
  const w = world(); talk(w); talk(w, route);
  w.night1.pot = {...freshNight1Pot(), lumps: 1};
  w.night1.ledger.marks.push('abandoned-road');
  assert(restartNight1Road(w));
  assert.equal(w.job.steps[w.job.stepIndex].id, route + '-road');
  assert.equal(w.night1.pot.lumps, 6);
  assert(!w.night1.ledger.marks.includes('abandoned-road'));
}
assert.match(night2OpeningCount(NIGHT_2_SCENES.gate, 1).thoughts[0], /only one night of fire left/);
assert.doesNotMatch(night2OpeningCount(NIGHT_2_SCENES.gate, 1).thoughts[0], /only have no/);
assert(NIGHT_1_SCENES.hearth.lines.some(l => l.words.includes('Big Bess, our tanker')), 'Bess is introduced before Moss talks about her');
assert.match(NIGHT_1_SCENES.gate.lines.at(-1).words, /about eight kilometres/);
assert.match(night1Job(1).steps.find(s => s.id === 'dot-oven').what, /Get out and walk/);
const tracksStop = night1Job(1).steps.find(s => s.id === 'wash-road').path.at(-1);
assert(Math.hypot(tracksStop.position.x - NIGHT_1_SITES.washTracks.position.x,
  tracksStop.position.z - NIGHT_1_SITES.washTracks.position.z) < .01 && tracksStop.radius <= 8,
  'the camp thought starts only beside the tracks drawn at that same place');

// Drive 7: every rule is proved without another scripted drive.
for (const scene of [NIGHT_1_SCENES.dot, NIGHT_2_SCENES.gate]) {
  let state = startTalk(scene);
  while (state.phase !== 'options') state = actOnTalk(scene, state, {type: 'advance'}).state;
  const before = talkScreen(scene, state).options.map(o => o.words);
  state = actOnTalk(scene, state, {type: 'select', index: 0}).state;
  while (state.phase !== 'options') state = actOnTalk(scene, state, {type: 'advance'}).state;
  assert.deepEqual(talkScreen(scene, state).options.map(o => o.words), before, 'Dot and Night 2 retain asked questions');
  assert(talkScreen(scene, state).options[0].disabled);
}
{
  const w = world(), road = w.job.steps.find(s => s.id === 'wash-home');
  const fire = road.braziers[0].position;
  w.job.stepIndex = w.job.steps.indexOf(road);
  w.job.stepState = {out: true, pot: {...freshNight1Pot(), lumps: 0, ember: 0}};
  const empty = stepNight1Drive(road, w.job.stepState, {carPosition: fire}, 3);
  assert.equal(empty.state.pot.lumps, 0, 'dust cannot revive grey lumps');
  assert(!empty.events.some(e => e.type === 'emberRelit'));
  assert.equal(empty.goto, 'return-yard');
  assert.match(worldHudModel({worldJob: w, player: fire}).line, /Go back to Cinder/);
  assert.doesNotMatch(worldHudModel({worldJob: w, player: fire}).line, /relight/i);
  w.job.stepState = {pot: {...freshNight1Pot(), ember: 5}};
  assert.match(worldHudModel({worldJob: w, player: fire}).line, /three seconds.*kiln dust/);
  const here = {x: 0, y: 0, z: 0};
  for (const difficulty of ['easy', 'medium']) {
    let warned = false;
    for (const speedKmh of [85, 110, 120, 130, 150]) {
      const input = {carPosition: here, speedKmh, safeKmh: 90, groundRegion: 'road', difficulty};
      const next = stepNight1Drive(road, {}, input, 1);
      const loss = 100 - next.state.pot.ember;
      assert.equal(next.state.coolingFast, loss > 100 / 60, 'warn exactly when a full lump lasts under a minute');
      assert.equal(next.events.some(e => e.type === 'night1Cooling'), next.state.coolingFast);
      if (next.state.coolingFast) {
        warned = true;
        assert(!stepNight1Drive(road, next.state, input, 1).events.some(e => e.type === 'night1Cooling'), 'warn once per fast stretch');
        w.job.stepState = next.state;
        assert.equal(worldHudModel({worldJob: w, player: here}).line, 'Slow down. The pot is losing heat at this speed.');
      }
    }
    assert(warned);
  }
  const stuck = stepNight1Drive(road, {}, {carPosition: here}, 6);
  w.job.stepState = stuck.state;
  assert.match(worldHudModel({worldJob: w, player: here}).line, /Press R/);
  assert.match(worldHudModel({worldJob: w, player: here, controlNames: {recover: 'B'}}).line, /Press B/);
  assert.equal(stepNight1Drive(road, stuck.state, {carPosition: {x: 3, z: 0}}, 1).state.stuckSeconds, 0);
  for (const road of w.job.steps.filter(s => s.kind === 'night-1-drive' && !s.bridge)) {
    road.pathStart = {x: 1, y: 0, z: 1};
    const recovery = night1Recovery(road, {index: 1});
    assert.deepEqual({x: recovery.x, y: recovery.y, z: recovery.z}, road.path[0].position);
    if (road.path.length > 1) assert.equal(recovery.heading, Math.atan2(road.path[1].position.x - recovery.x, road.path[1].position.z - recovery.z));
  }
  const bone = w.job.steps.find(s => s.id === 'boneyard-road');
  const parking = bone.path.at(-1).position;
  assert(Math.hypot(parking.x - NIGHT_1_SITES.diner.position.x, parking.z - NIGHT_1_SITES.diner.position.z) <= 35, 'the road stops beside Dot rather than beyond her diner');
  const grid = createJobSolidGrid(); grid.setCamp(NIGHT_1_DINER.solids);
  const beforeParking = bone.path.at(-2).position;
  const heading = Math.atan2(parking.x - beforeParking.x, parking.z - beforeParking.z);
  for (let distance = 0; distance <= 40; distance++) {
    const x = parking.x - Math.sin(heading) * distance, z = parking.z - Math.cos(heading) * distance;
    assert.equal(pushOutOfSolids(x, z, 2.5, grid, scablandsSurfaceHeightAt(x, z)).hit, null, 'the last forty metres into the diner stop clear its walls');
  }
  assert(bone.path.every(p => p.position.x <= bone.path.at(-2).position.x + .01), 'no marker leads past the diner approach into the wreck field');
  const homeRoad = w.job.steps.find(s => s.id === 'bone-home');
  assert(homeRoad.path.length > 20, 'the home road follows the connecting bend, rather than cutting across the wreck field');
  assert(homeRoad.path.some(p => Math.hypot(p.position.x - 3886.09, p.position.z - 3043.81) < 1), 'the home road includes the Boneyard road bend');
  for (let count = 1; count <= 6; count++) {
    const arrived = world();
    arrived.night1.pot = {...freshNight1Pot(), lumps: count, ember: 1};
    arrived.job.stepIndex = arrived.job.steps.findIndex(s => s.id === 'walk-hearth');
    tick(arrived, {onFoot: true, player: {position: arrived.job.steps[arrived.job.stepIndex].place.position}}, 600);
    talk(arrived);
    assert.equal(arrived.job.steps[arrived.job.stepIndex].lumps, count, 'the hearth receives every HUD lump, even with low heat');
    const tip = arrived.job.steps[arrived.job.stepIndex];
    tick(arrived, {onFoot: true, player: {position: tip.hearth.position}}, count * .6 + .01);
    assert.equal(arrived.night1.ledger.stocks.embers, count);
    assert.match(arrived.job.steps[arrived.job.stepIndex].scene.lines[0].words, new RegExp(count === 1 ? "one ember.*none left" : "embers.*left"));
  }
  assert.match(night1Arrival(1).lines[0].words, /none left/);
  assert.match(night1Closing(0).lines[0].words, /no embers left/);
  const page = night1Page({...createLedger({seed: 29, night: 2, embers: 0}), encounters: {cinder: 'She gave you fire.'}});
  const markup = night2DawnMarkup({page}, String);
  assert.match(markup, /There are no nights of fire left in store\./);
  assert.match(markup, /Cinder<\/strong>: She gave you fire/);
  const pause = arenaPauseScreen({arena: {mode: 'world-job', worldJob: w}}, {metric: () => '', action: label => label, time: () => ''});
  assert(pause.actions.includes('START AGAIN') && pause.actions.includes('BACK TO THE YARD'));
  assert.equal(pause.showPauseHelp, false);
  assert.match(pause.extra, /same road choice/);
  w.night1.route = 'east';
  w.night1.plannedRoute = 'wash';
  const ways = worldMapWays({worldJob: w});
  assert.deepEqual(ways.ways.filter(way => way.chosen).map(way => way.id), ['wash']);
  for (const way of ways.ways) assert.equal(new Set(way.crossings.map(c => c.name)).size, way.crossings.length);
  assert.match(waysMarkup(ways, 'The Wash camp', createKnowledge()), /WAYS TO TIN TOWN GATE/);
  assert.match(waysMarkup(ways, '', createKnowledge()), /Your plan/);
  const frame = worldMapFrame({state: {arena: {worldJob: w}}, course: {worldAt: () => here}, model: worldHudModel({worldJob: w}), knowledge: createKnowledge()});
  assert.equal(frame.target.x, road.path.at(-1).position.x, 'the map measures to the place it names rather than an intermediate marker');
  const yard = yardHomeScreen({profile: {story: {version: 1, ledger: {version: 1, ...createLedger({seed: 29, night: 2, embers: 3})}}, wasteland: {discoveredGate: true}},
    escapeHTML: String, featureFlags: {enabled: id => id === 'story-choices'}});
  assert.match(yard, /Meet them for Night 2/);
  assert.doesNotMatch(yard, /Read the first note on the mission board, then meet Cinder/);
  const board = missionBoardMarkup({wasteland: {discoveredGate: true}}, {enabled: () => true}, String);
  assert.match(board, /\u00b7 New pin/);
  assert.doesNotMatch(board, /\? New pin/);
}

for (const feud of ['Watching', 'Raiding']) {
  const w = world();
  w.night1.ledger.feud = feud;
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'lamp'); enterNight1(w);
  talk(w);
  assert.equal(w.job.steps[w.job.stepIndex].id, feud === 'Raiding' ? 'company' : 'light-gate');
  if (feud === 'Raiding') talk(w);
  const gate = w.job.steps[w.job.stepIndex];
  const first = stepNight1Lamp(gate, {}, {}, 0);
  assert.equal(first.requests.filter(r => r.type === 'spawnBrandAsh').length, feud === 'Raiding' ? 2 : 0);
  if (feud === 'Watching') {
    const model = worldHudModel({worldJob: w});
    assert.equal(model.dawn, null);
    assert.equal(model.dawnLine, '');
  }
  if (feud === 'Raiding') {
    assert.equal(first.state.brandAsh.men['night-1-thrower-1'].kind, 'ash-smotherer');
    assert.equal(SOUND_BANK[first.events.find(e => e.type === 'night1Cue').cue].flag, 'story-choices', 'the arrival cue sounds without the older Everburn switch');
    const at = gate.places[0].position;
    const held = {...first.state, lamps: {[gate.places[0].id]: true}, lastLamp: gate.places[0].id, brandSeconds: 90, brandsUsed: 1};
    const attack = stepNight1Lamp(gate, held, {onFoot: true, fighter: {position: at, health: 100},
      ashMen: [{id: 'night-1-thrower-1', position: gate.places[0].smotherFoot}]}, FIGHT.lamp.smotherSeconds);
    assert.equal(attack.state.elapsed, FIGHT.lamp.smotherSeconds, 'the clock runs while the lamp is threatened');
    assert(attack.events.some(e => e.type === 'lampSmothering' && e.actorId === 'night-1-thrower-1'));
    assert(attack.events.some(e => e.type === 'lampSmothered'), 'a standing smotherer can put the lamp out');
    assert(!attack.complete && !attack.events.some(e => e.type === 'night1Lamp'), 'a smothered lamp does not end the night');
    assert.equal(attack.state.lamps[gate.places[0].id], false);
    assert.equal(attack.state.smotherSeconds, 0);
    assert.equal(attack.state.smothering, false);
    // A standing player with a burning brand does not stop the smothering by being near.
    const near = stepNight1Lamp(gate, held, {onFoot: true,
      fighter: {position: {...at, x: at.x + 2.5}, health: 110, maxHealth: 110},
      ashMen: [{id: 'night-1-thrower-1', position: gate.places[0].smotherFoot}]}, FIGHT.lamp.smotherSeconds);
    const lamp = gate.places[0], guard = {id: 'night-1-thrower-1', position: lamp.smotherFoot};
    assert.equal(near.state.lamps[lamp.id], false, 'one Ash Man smothers the lamp while the player stands by with a burning brand');
    const inReach = {onFoot: true, fighter: {position: {...guard.position, x: guard.position.x + 1}, health: 100, maxHealth: 100},
      ashMen: [guard]};
    const windup = stepNight1Lamp(gate, {...near.state, brandSeconds: 0}, inReach, 0);
    assert(windup.events.some(event => event.type === 'footStrikeWindup' && event.id === guard.id));
    const strike = stepNight1Lamp(gate, windup.state, inReach, FIGHT.strikeWindup);
    assert(strike.events.some(event => event.type === 'footPlayerHit'), 'the guard still strikes within reach when the lamp is dark');
    const tending = {onFoot: true, fighter: {position: {...at, x: at.x + 2.5}, health: 110, maxHealth: 110},
      ashMen: [guard]};
    const halfLit = stepNight1Lamp(gate, near.state, tending, BRAND_RULE.lampSeconds / 2);
    assert.equal(halfLit.state.lamps[lamp.id], false, 'relighting takes the full lighting time');
    assert(!halfLit.requests.some(request => request.type === 'moveBrandAsh' && request.id === guard.id), 'the guard stays by the post');
    const relit = stepNight1Lamp(gate, halfLit.state, tending, BRAND_RULE.lampSeconds / 2);
    assert.equal(relit.state.lamps[lamp.id], true);
    const again = stepNight1Lamp(gate, relit.state, tending, 1);
    assert.equal(again.state.smotherSeconds, 1, 'he smothers again from zero');
    const dawn = FIGHT.lamp.deadline;
    const lastTick = {onFoot: false, ashMen: [guard]};
    const atDawn = stepNight1Lamp(gate, {...relit.state, elapsed: dawn - 1}, lastTick, 1);
    assert(atDawn.complete && atDawn.events.some(event => event.type === 'night1Lamp' && event.held));
    const darkDawn = stepNight1Lamp(gate, {...near.state, elapsed: dawn - 1}, lastTick, 1);
    assert(darkDawn.complete && darkDawn.events.some(event => event.type === 'night1Lamp' && !event.held));

    const hud = state => {
      w.job.stepState = state;
      return worldHudModel({worldJob: w});
    };
    assert.equal(hud(first.state).line, 'Take a brand from the hearth.');
    assert.deepEqual(hud(first.state).dawn, {value: dawn, max: dawn});
    assert.equal(hud(again.state).line, 'An Ash Man is smothering the gate lamp. Knock him down before it goes out.');
    assert.equal(hud(halfLit.state).line, 'The gate lamp is out. Light it again before dawn.');
    assert.equal(hud({...again.state, elapsed: dawn - 30.01}).dawnLine, '');
    for (const state of [first.state, again.state, halfLit.state]) {
      const late = hud({...state, elapsed: dawn - 30});
      assert.equal(late.dawnLine, 'Dawn is close.');
      assert.deepEqual(late.dawn, {value: 30, max: dawn});
    }
    // With the lamp lit and both Ash Men down, the lamp is held two seconds later, not at the two-minute clock.
    const men = Object.fromEntries(Object.entries(first.state.brandAsh.men).map(([id, man]) => [id, {...man, health: 0}]));
    const won = {...held, brandAsh: {...first.state.brandAsh, men}};
    const standing = {onFoot: true, fighter: {position: {...at, x: at.x + 2.5}, health: 110, maxHealth: 110}, ashMen: []};
    const soon = stepNight1Lamp(gate, won, standing, FIGHT.lamp.clearSeconds / 2);
    assert(!soon.complete, 'the last man has a moment to fall before the lamp is called held');
    const cleared = stepNight1Lamp(gate, soon.state, standing, FIGHT.lamp.clearSeconds / 2);
    assert(cleared.complete && cleared.events.some(e => e.type === 'night1Lamp' && e.held), 'both Ash Men down and the lamp lit: held');
    const dark = stepNight1Lamp(gate, {...won, lamps: {}, brandSeconds: 0}, standing, FIGHT.lamp.clearSeconds);
    assert(!dark.complete, 'both Ash Men down and the lamp not yet lit: the player still has to light it');
  }
}
// DAY-4-LIGHT-AND-STEP: every world job's corner is its name alone (worldJobHeading), Night 1's included.
assert.match(readFileSync(new URL('../src/screen-hud.js', import.meta.url), 'utf8'),
  /arena\.worldJob \? worldJobHeading\(arena\)/, 'the Night 1 corner omits the internal step number');
assert.equal(worldJobHeading({modeLabel: 'Light the town'}), 'LIGHT THE TOWN');
assert.doesNotMatch(worldJobHeading({modeLabel: 'The Long Cold'}), /STEP|\d/i, 'no world job heading carries a step number');
// NIGHT-5-DOT-AND-BRIDGE-END: and none begins or ends in a separator, however its label was made.
for (const label of ['The Long Cold ·', 'The Long Cold · ', '· The Long Cold', 'The Long Cold /', 'The Long Cold - ', 'Light the town'])
  assert.doesNotMatch(worldJobHeading({modeLabel: label}), /^[\s·•|/:\-–—]|[\s·•|/:\-–—]$/, 'no world job heading begins or ends in a separator: ' + label);
assert.equal(worldJobHeading({modeLabel: 'The Long Cold ·'}), 'THE LONG COLD');
assert.equal(worldJobHeading({modeLabel: 'Boneyard · Night'}), 'BONEYARD · NIGHT', 'a separator inside the name stays');
assert(!readFileSync(new URL('../src/story/talk-view.js', import.meta.url), 'utf8').includes('story-question-mark'), 'questions have their own punctuation, without an extra tag');

// Night 1 shows a warning on the deck before the same patch begins to fall.
{
  const w = world();
  w.job.stepIndex = w.job.steps.findIndex(s => s.id === 'cross-bridge');
  enterNight1(w);
  const cross = w.job.steps[w.job.stepIndex], plan = cross.bridgeAsh, patch = plan.gaps[0];
  for (const bank of cross.barriers) for (const gap of plan.gaps) {
    const separation = Math.abs((gap.x - bank.position.x) * plan.tx + (gap.z - bank.position.z) * plan.tz);
    assert(separation > gap.halfLength + bank.halfDepth, 'the open side of each bank is clear of ash');
  }
  const view = {carPosition: patch, speedKmh: 10};
  const mediumWarning = stepNight1Drive(cross, {}, {...view, difficulty: 'medium'}, plan.warningSeconds - .001);
  const warning = stepNight1Drive(cross, {}, {...view, difficulty: 'easy'}, 1.999);
  assert.equal(warning.state.bridgeAsh.warningSeconds, 2);
  assert.equal(warning.state.bridgeAsh.fallSeconds, 2.5);
  assert(warning.events.some(event => event.type === 'bridgeAshWarning' && /Cinder/.test(event.text)));
  assert(!warning.events.some(event => event.type === 'bridgeAshFall'));
  const before = bridgeAshFall(warning.state.bridgeAsh, plan);
  assert.equal(before.warning, true);
  const drawing = createDeckAshWarning(scablandsSurfaceHeightAt);
  drawing.update(before);
  assert(drawing.mesh.visible);
  const easy = stepNight1Drive(cross, warning.state, {...view, difficulty: 'easy'}, .001);
  const medium = stepNight1Drive(cross, mediumWarning.state, {...view, difficulty: 'medium'}, .001);
  const after = bridgeAshFall(easy.state.bridgeAsh, plan);
  assert.equal(after.warning, false);
  assert.equal(after.fall, before.fall);
  assert.equal(Math.round(easy.state.pot.ember - medium.state.pot.ember), 25);
  assert.equal(bridgeAshFall(stepNight1Drive(cross, easy.state, {...view, difficulty: 'easy'}, .5).state.bridgeAsh, plan).fall, 1);
  assert(easy.events.some(event => event.type === 'bridgeAshFall'));
  drawing.update(after);
  assert(!drawing.mesh.visible);
  drawing.dispose();
  const escape = w.job.steps.find(step => step.escape), bank = escape.barriers[0].position;
  const {exitX: tx, exitZ: tz} = escape.bridgeAsh;
  const side = point => (point.x - bank.x) * tz - (point.z - bank.z) * tx;
  for (const direction of [1, -1]) {
    const from = {x: bank.x - tx * 20 * direction, z: bank.z - tz * 20 * direction};
    const goal = {x: bank.x + tx * 20 * direction, z: bank.z + tz * 20 * direction};
    assert(side(night1BridgeLaneGoal(escape, from, goal)) > 8, 'both ways around the first bank use its open half');
  }
}
// The real flamer leaves the bridge bank standing.
{
  const definition = night1Job(29), cross = definition.steps.find(step => step.id === 'cross-bridge');
  const bank = cross.barriers[0].position, heading = Math.atan2(cross.bridgeAsh.tx, cross.bridgeAsh.tz);
  definition.steps = [{...cross, carStart: {x: bank.x - Math.sin(heading) * 7,
    z: bank.z - Math.cos(heading) * 7, heading}}, ...definition.steps.filter(step => step !== cross)];
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true, arsenal: true, 'arsenal-wave3': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: definition, cpuDifficulty: 'easy'}));
  assert(duel.fireWeapon('flamethrower'));
  for (let tick = 0; tick < 240; tick++) duel.step(1 / 60);
  assert(duel.state.arena.worldJob.solidGrid.barricades.some(bank => bank.id === cross.barriers[0].id),
    'the real car flame leaves the bridge bank standing');
  assert(duel.fireWeapon('flamethrower'), 'the real flamer fires a second burst after four seconds');
  assert(!worldJobHitTargets(duel).some(target => target.id === cross.barriers[0].id), 'an ash bank cannot catch fire');
}
// Fill each walk from the preceding stop, over Night 1's active walking grid.
{
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night1Job(29)}));
  const {state, course} = duel, w = state.arena.worldJob, grid = w.solidGrid;
  function enter(id, carAt) {
    w.job.stepIndex = w.job.steps.findIndex(step => step.id === id);
    w.job.stepState = {};
    enterNight1(w, carAt);
    return w.job.steps[w.job.stepIndex];
  }

  function wallBetween(from, to, radius, ignore) {
    const body = {halfWidth: radius, halfLength: radius, height: 1.7};
    return grid.walking.near(from.x, from.z, to.x, to.z, radius).some(solid =>
      solid.id !== ignore && sweepObstacle(from, to, solid, 0, {
        ...body, height: solid.kind === 'walk-cell' ? 2 : solid.verticalClearance ? 2.5 : body.height,
      }));
  }
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const walkingHeight = (x,z,feet) => grid.walking.crossingGroundAt(x,z,feet) ?? scablandsActorHeightAt(x,z,feet);
  const floor = (at, feet) => ({...at, y: walkingHeight(at.x, at.z, feet.y)});
  function walkable(from, to, radius = FIGHTER_RULES.radius, ignore) {
    if (wallBetween(from, to, radius, ignore)) return false;
    const length = gap(from, to), parts = Math.max(1, Math.ceil(length / .5));
    let y = from.y;
    for (let i = 1; i <= parts; i++) {
      const x = from.x + (to.x - from.x) * i / parts, z = from.z + (to.z - from.z) * i / parts;
      const next = walkingHeight(x, z, y);
      if (next <= FIGHTER_RULES.seaLevel || Math.abs(next - y) > FOOT_GRADE * length / parts + 1e-6) return false;
      y = next;
    }
    return true;
  }
  function fill(start, target, label, solidTarget = false) {
    const at = target.position, cell = .5, margin = 20;
    assert(!wallBetween(start, start, FIGHTER_RULES.radius), label + ' starts on clear ground');
    const goals = [[0, 0]];
    if (solidTarget) for (const offset of [1, 1.5, 2]) {
      for (let i = 0; i < 8; i++) goals.push([Math.cos(i * Math.PI / 4) * offset, Math.sin(i * Math.PI / 4) * offset]);
    }
    const spots = goals.map(([dx, dz]) => floor({x: at.x + dx, z: at.z + dz}, at))
      .filter(p => !wallBetween(p, p, FIGHTER_RULES.radius) && canUseFrom(p, target, target.radius ?? 2.5, grid.walking));
    assert(spots.length, label + ' has a free spot with a clear line to ' + target.id);
    // Open road legs have a direct connection. Fill the ground around corners
    // and doorways when no direct edge connects the start to the goal.
    const direct = spots.find(p => walkable(start, p));
    if (direct) return direct;
    const queue = [{x: 0, z: 0, at: start}], visited = new Set(['0,0']);
    for (const {x, z, at: here} of queue) {
      const found = spots.find(p => gap(here, p) <= cell && walkable(here, p));
      if (found) return found;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = x + dx, j = z + dz, key = i + ',' + j;
        if (visited.has(key)) continue;
        const x0 = start.x + i * cell, z0 = start.z + j * cell;
        if (x0 < Math.min(start.x, at.x) - margin || x0 > Math.max(start.x, at.x) + margin ||
            z0 < Math.min(start.z, at.z) - margin || z0 > Math.max(start.z, at.z) + margin) continue;
        const next = floor({x: x0, z: z0}, here);
        if (!walkable(here, next)) continue;
        visited.add(key);
        queue.push({x: i, z: j, at: next});
      }
    }
    assert.fail(label + ' cannot be reached from ' + start.x + ', ' + start.z);
  }
  function leaveCar(at) {
    const {s, lateral} = course.nearest(at.x, at.z);
    return createFighter(course, {...state, s, lateral, groundHeight: at.y});
  }

  const start = w.definition.steps[0].carStart;
  const bridge = w.job.steps.find(step => step.id === 'cross-bridge');
  const escape = w.job.steps.find(step => step.id === 'escape-bridge');
  const bridgeStart = night1Recovery(bridge, {});
  const bridgeCar = {...bridgeStart, y: scablandsSurfaceHeightAt(bridgeStart.x, bridgeStart.z)};
  const dinerCar = w.job.steps.find(step => step.id === 'boneyard-road').path.at(-1).position;
  const townCar = NIGHT_1_SITES.home.position;

  // The long walk after losing the car crosses the banks and follows the
  // east road. Check each road section in turn to bound the size of the fill.
  const walkingHome = enter('walk-bridge-home', bridgeCar);
  let here = leaveCar(bridgeCar);
  grid.setBarricades(bridge.barriers);
  for (const p of escape.path) here = fill(here, p, 'Walk over the bridge to ' + p.id);
  grid.setBarricades([]);
  for (const p of w.job.steps.find(step => step.id === 'east-home').path)
    here = fill(here, p, 'Walk the east road to ' + p.id);
  const gate = fill(here, walkingHome.place, walkingHome.id);

  const townArrival = enter('walk-hearth', townCar);
  const hearth = fill(gate, townArrival.place, 'Hearth after the bridge loss');
  fill(leaveCar(townCar), townArrival.place, 'Hearth from the parked car');

  w.night1.route = 'boneyard';
  const ovenStep = enter('dot-oven', dinerCar);
  const oven = fill(leaveCar(dinerCar), ovenStep.place, ovenStep.id);
  for (const [dx, dz] of [[20, 0], [-20, 0], [0, 20], [0, -20]]) {
    const side = floor({x: NIGHT_1_DINER.x + dx, z: NIGHT_1_DINER.z + dz}, dinerCar);
    fill(side, ovenStep.place, 'Oven from diner side ' + dx + ',' + dz);
  }

  const talks = new Map([
    ['note', start], ['gate', start], ['reserve', NIGHT_1_SITES.yard.position],
    ['bridge', bridgeCar], ['surround', bridgeCar], ['bridge-lost', bridgeCar],
    ['dot', dinerCar], ['promise-dot', dinerCar], ['pass-dot', dinerCar], ['give-dot', oven],
    ['hearth', hearth], ['count', hearth], ['pie', hearth], ['moss', hearth], ['lamp', hearth],
    ['company', hearth], ['close', hearth], ['walkers', town.camp.position],
  ]);
  for (const [id, from] of talks) {
    const step = enter(id, from);
    const speakers = new Set(step.scene.lines?.filter(line => !line.radio).map(line => line.speaker));
    const onSite = w.storyPeople.filter(person => speakers.has(person.id));
    for (const person of onSite) {
      assert(!wallBetween(person.position, person.position, person.radius, person.id),
        id + ' speaker ' + person.id + ' stands clear of solid things');
      const listener = ['note', 'gate', 'reserve', 'bridge', 'surround', 'bridge-lost', 'dot', 'promise-dot', 'pass-dot'].includes(id)
        ? leaveCar(from) : from;
      fill(listener, {...person, radius: 2.5, useSolidId: person.id}, id + ' talk to ' + person.id, true);
    }
    for (const person of w.storyPeople) {
      let point = person.position;
      for (const next of person.path) {
        const at = floor(next, point);
        assert(walkable(point, at, person.radius, person.id), id + ' fixed path for ' + person.id + ' is clear');
        point = at;
      }
    }
  }
  const tip = enter('tip-hearth', townCar);
  fill(hearth, tip.hearth, 'Tip the pot into the hearth');
  w.night1.ledger.feud = 'Raiding';
  const lamp = enter('light-gate', townCar);
  fill(hearth, lamp.hearth, 'Take a brand');
  const nearLamp = fill(hearth, lamp.places[0], 'Light the gate lamp', true);
  for (const entry of lamp.ashEntries) {
    const actor = {...entry.position};
    assert(walkable(actor, actor, BRAND_RULE.ashRadiusMetres), entry.id + ' starts clear');
    for (const goal of [lamp.places[0].position, nearLamp]) {
      brandAshAim(actor, goal, lamp.ashEntries, grid.movers, {grade: FOOT_GRADE});
      let point = entry.position;
      for (const next of actor.brandAlley.route) {
        const at = floor(next, point);
        assert(walkable(point, at, BRAND_RULE.ashRadiusMetres), entry.id + ' uses the gate and clears its wall');
        point = at;
      }
      assert(gap(point, goal) < BRAND_RULE.smotherRadius, entry.id + ' can reach the lamp side');
      delete actor.brandAlley;
    }
  }
  for (const id of ['note', 'gate', 'dot']) {
    enter(id);
    const head = w.storyPeople[0].position, eye = w.night1.camera.position;
    assert(Math.hypot(eye.x - head.x, eye.z - head.z) < 4, id + ' opens at talking distance');
  }
}
for (const seed of [1, 29, 1989]) {
  const poles = telegraphCandidates(seed).find(line => line.id === 'east-road').poles;
  for (const along of [900, 960]) {
    const pole = poles.find(pole => pole.along === along);
    assert(distanceToRoad(pole.x, pole.z, ROAD_NET.road('east-road').points) > 30,
      'the drive 8 poles stand well outside the driving line');
  }
}
// STORY-EVERBURN-UNHOOK: Night 1's first note is its own copy of Hollis's words (five-cold-nights.md section 13), and the
// chapter takes its yard, start and braziers from the table of shared places, not from the Everburn's job table.
assert.equal(NIGHT_1_SCENES.note.thoughts.length, 1);
assert.match(NIGHT_1_SCENES.note.thoughts[0], /^Driver, Tin Town's forge has gone cold, .* A woman named Cinder is waiting at the back gate of our yard with a pot of fire\. .* Go and talk to her\. Hollis$/);
{
  const job = night1Job(1);
  assert.deepEqual(job.steps[0].carStart, FIRST_NIGHT_PLACES.carStart, 'Night 1 starts the car where the shared places say');
  assert.deepEqual(NIGHT_1_SITES.yard, FIRST_NIGHT_PLACES.cinder.place, "and its yard is Cinder's place");
  assert.deepEqual(job.steps.find(step => step.id === 'east-road').braziers, FIRST_NIGHT_PLACES.braziers, 'and its braziers are the shared braziers');
}
console.log('PASS Night 1: routes, questions, bridge answers, Dot, lamp, losses, old saves, replay, retry, recovery, words, maps and Night 2 stock.');

// Kyle's first play: a road is a plan, and the simulation follows a clear turn.
for (const from of NIGHT_1_WAYS) for (const to of NIGHT_1_WAYS.filter(way => way !== from)) {
  const w = world(); talk(w); talk(w, from.id);
  const here = to.points.find(p => night1RoadAt(p, from.id, NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home) === to.id);
  assert(here, from.id + ' has an unambiguous turn to ' + to.id);
  w.job.stepState.pot = {...freshNight1Pot(), lumps: 4, ember: 37};
  const beforeLedger = JSON.stringify(w.night1.ledger);
  assert.equal(followNight1Road(w, here), NIGHT_1_ROAD_RADIO[to.id]);
  assert.equal(w.night1.route, to.id);
  assert.equal(w.night1.plannedRoute, from.id);
  assert.equal(w.night1.pot.lumps, 4); assert.equal(w.night1.pot.ember, 37);
  assert.equal(JSON.stringify(w.night1.ledger), beforeLedger, 'a turn alone earns no encounter marks');
  assert.equal(followNight1Road(w, here), null, 'the radio does not repeat on the same road');
  assert(w.job.steps[w.job.stepIndex].path[w.job.stepState.index], 'the new road has a forward marker');
  const residents = w.storyPeople.map(p => p.id);
  for (const id of ['cinder', 'dot', 'auntie-solder', 'moss']) assert(residents.includes(id), 'standing people remain between scenes');
}
assert.equal(night1RoadAt(NIGHT_1_SITES.home.position, 'wash', NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home), null);
assert.equal(night1RoadAt(NIGHT_1_SITES.yard.position, 'wash', NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home), null);
{
  const w = world(); talk(w); talk(w, 'wash');
  const here = NIGHT_1_WAYS.find(way => way.id === 'east').points.find(p => night1RoadAt(p, 'wash', NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home) === 'east');
  followNight1Road(w, here);
  const road = w.job.steps[w.job.stepIndex];
  for (const marker of road.path) { tick(w, {carPosition: marker.position}); if (w.job.steps[w.job.stepIndex] !== road) break; }
  assert.equal(w.job.steps[w.job.stepIndex].id, 'bridge');
  talk(w);
  assert(w.night1.ledger.marks.includes('ash-saw-pot'), 'actually meeting Clinker earns the bridge mark after a changed road');
  assert(!w.night1.ledger.marks.includes('know-wash'), 'the abandoned Wash plan earns no tracks mark');
}
// Passing the gate at speed hands off to the foot step; the pot no longer cools.
for (const id of ['east-home', 'wash-home', 'bone-home', 'reserve-home']) {
  const w = world(); w.job.stepIndex = w.job.steps.findIndex(s => s.id === id); enterNight1(w);
  const home = NIGHT_1_SITES.home.position;
  tick(w, {carPosition: {...home, z: home.z - 15}, speedKmh: 40});
  assert.equal(w.job.steps[w.job.stepIndex].id, 'walk-hearth', id + ' accepts driving through');
  const before = JSON.stringify(w.night1.pot);
  tick(w, {carPosition: {...home, z: home.z - 120}, speedKmh: 40}, 900);
  assert.equal(JSON.stringify(w.night1.pot), before, 'overshooting cannot lose the pot');
  const model = worldHudModel({worldJob: w, player: {...home, z: home.z - 120}, onFoot: false});
  assert.equal(model.prompt, NIGHT_1_GATE_PROMPT);
  assert.equal(model.target.id, w.job.steps[w.job.stepIndex].place.id);
  assert.equal(onFootHint({state: {arena: {mode: 'world-job', worldJob: w}, footTransition: {}, combat: {}, wastelandGateDiscovered: true, status: 'racing', mode: 'wasteland'}, featureFlags: {enabled: () => true}}), NIGHT_1_GATE_PROMPT);
  const hearth = w.job.steps[w.job.stepIndex];
  for (const [x, z] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
    assert(stepJob(w.job, {onFoot: true, player: {position: {...hearth.place.position, x: hearth.place.position.x + x, z: hearth.place.position.z + z}}}).stepIndex !== w.job.stepIndex,
      'the hearth accepts arrival from every side');
  }
}
// Collision bodies match standing people, stay immutable and do not knock them down.
{
  const w = world(), grid = createJobSolidGrid({near: () => []});
  w.solidGrid = grid; enterNight1(w);
  for (const person of w.storyPeople) {
    const solid = grid.storyPeople.find(solid => solid.id === person.id), at = person.position;
    assert(sweepObstacle({...at, z: at.z - 6}, {...at, z: at.z + 6}, solid, 0, {halfWidth: 1, halfLength: 2, height: 1.5}), person.id + ' stops a car');
  }
  const contacts = scablandsContactObstacles({state: {arena: {worldJob: {solidGrid: grid}}}}, {}, {x: 6000, z: -10}, {x: 6000, z: 10}, []);
  assert(grid.townPeople.every(solid => contacts.includes(solid)), 'car sweeps read every town body');
  assert(!grid.near(6000, -10, 6000, 10, 3).some(solid => solid.id.startsWith('tin-town-folk-')), 'old town foot routes remain clear');
  // Auntie Solder stands at the hearth as a story person all through Night 1, so her standing copy in the row of
  // town folk is neither drawn nor solid: she was in Tin Town twice, 16 m apart (seen by hand, 4 December 2026).
  assert.equal(grid.townPeople.length, 6, 'Tin Town decorative figures also have solid bodies, all but Auntie Solder');
  assert(!grid.townPeople.some(solid => solid.id === 'tin-town-folk-0'), 'Auntie Solder is solid once, at the hearth');
  assert(w.storyPeople.some(person => person.id === 'auntie-solder'), 'Auntie Solder is at the hearth in every scene of Night 1');
  for (const solid of grid.townPeople) assert(sweepObstacle({x: solid.x, y: solid.y, z: solid.z - 6}, {x: solid.x, y: solid.y, z: solid.z + 6}, solid, 0, {halfWidth: 1, halfLength: 2, height: 1.5}));
  assert(w.storyPeople.every(person => person.action === 'stand'));
  grid.setTownPeople(false); assert.equal(grid.townPeople.length, 0, 'the released game keeps its off-switch behaviour');
}

// Exercise the real vehicle contact handler too, from all four sides at walking pace.
{
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night1Job(29)}));
  const state = duel.state, w = state.arena.worldJob;
  const cinder = w.storyPeople.find(person => person.id === 'cinder');
  const grid = createJobSolidGrid({near: () => []});
  grid.setStoryPeople([cinder]); w.solidGrid = grid;
  const before = JSON.stringify(cinder);
  for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const start = duel.course.nearest(cinder.position.x - dx * 6, cinder.position.z - dz * 6);
    const end = duel.course.nearest(cinder.position.x + dx * 6, cinder.position.z + dz * 6);
    Object.assign(state, {prevS: start.s, prevLateral: start.lateral, s: end.s, lateral: end.lateral,
      headingError: Math.atan2(dx, dz) - duel.course.at(end.s).heading, speedMph: 3 / 1.609344,
      groundHeight: cinder.position.y, prevGroundHeight: cinder.position.y,
      pushVelocity: 0, yawVelocity: 0, slipAngle: 0});
    duel._staticContacts(state, true);
    const stopped = duel.course.worldAt(state.s, state.lateral);
    assert((stopped.x - cinder.position.x) * dx + (stopped.z - cinder.position.z) * dz < 0,
      'the actual car stops before Cinder, without passing through');
    assert.equal(JSON.stringify(cinder), before, 'car contact cannot harm or knock down Cinder');
  }
}

// A heat warning on the same tick must not erase Cinder's road-change radio line.
{
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night1Job(29)}));
  const state = duel.state, w = state.arena.worldJob;
  w.night1.route = w.night1.plannedRoute = 'east';
  w.job.stepIndex = w.job.steps.findIndex(step => step.id === 'east-road');
  const here = NIGHT_1_WAYS.find(way => way.id === 'wash').points.find(p =>
    night1RoadAt(p, 'east', NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home) === 'wash' &&
    ['river-bed', 'scab-plates'].includes(scablandsDriveAt(p.x, p.z).id));
  assert(here, 'the radio fixture enters the Wash on ground that can cool the pot at speed');
  const at = duel.course.nearest(here.x, here.z);
  Object.assign(state, {s: at.s, lateral: at.lateral, prevS: at.s, prevLateral: at.lateral,
    speedMph: 200, countdown: 0, status: 'racing'});
  enterNight1(w, here);
  const shown = [];
  duel.onStoryCaption = (line, urgent, _state, fixedTime) => shown.push({line, urgent, fixedTime});
  stepWorldJob(duel, 0);
  assert.equal(w.night1.route, 'wash');
  assert(w.job.events.some(event => event.type === 'night1Cooling'), 'the same tick also raises a heat warning');
  assert.equal(state.callout, 'Cinder (radio): ' + NIGHT_1_ROAD_RADIO.wash);
  // The world job's screen draws only the caption queue, never state.callout, so the line must be sent there too.
  assert.deepEqual(shown, [{line: 'Cinder (radio): ' + NIGHT_1_ROAD_RADIO.wash, urgent: true, fixedTime: 6}],
    "Cinder's radio line reaches the screen's captions, alone, for six seconds");
}

// A speaker turns to face the car, so the talk's camera stands on the car's side of the speaker, never behind her.
{
  const focus = {x: 57, y: 2, z: 39};
  for (const car of [{x: 38, z: 23}, {x: 80, z: 60}, {x: 57, z: 10}, {x: 59, z: 40}]) {
    const {position, target} = talkCamera(focus, car), far = Math.hypot(car.x - focus.x, car.z - focus.z);
    const along = ((position.x - focus.x) * (car.x - focus.x) + (position.z - focus.z) * (car.z - focus.z)) / far;
    assert(along > 2.39 && (far < 5 || along < far), "the camera stands on the car's side, short of a distant car");
    assert(Math.hypot(position.x - focus.x, position.z - focus.z) <= 3.9, 'and within four metres of the speaker');
    assert.deepEqual(target, {...focus, y: focus.y + 1.4});
  }
  const w = world();
  w.job.stepIndex = w.job.steps.findIndex(step => step.id === 'gate');
  enterNight1(w, {x: 38.6, z: 23.1});
  const cinder = w.storyPeople.find(p => p.id === 'cinder').position, cam = w.night1.camera.position;
  assert((cam.x - cinder.x) * (38.6 - cinder.x) + (cam.z - cinder.z) * (23.1 - cinder.z) > 0,
    "at the yard gate the camera is on the car's side of Cinder");
}

// NIGHT-1-COMBAT. Use the native world-job entry point and its actual
// crossing, then isolate weapon updates from driving.
function combatFixture(id, belt = false, arsenal = true, seed = 29) {
  const duel = new Duel({seed, featureFlags: {'hidden-road': true, 'story-choices': true, belt,
    arsenal, 'arsenal-wave3': arsenal}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42',
    opponents: [], job: night1Job(seed)}));
  const state = duel.state, worldJob = state.arena.worldJob;
  const atStep = next => {
    worldJob.job.stepIndex = worldJob.job.steps.findIndex(step => step.id === next);
    worldJob.job.stepState = {};
    enterNight1(worldJob);
    return worldJob.job.steps[worldJob.job.stepIndex];
  };
  const place = (actor, at, heading = 0) => {
    const {s, lateral} = duel.course.nearest(at.x, at.z);
    const floor = at.y ?? scablandsSurfaceHeightAt(at.x, at.z);
    Object.assign(actor, {s, lateral, prevS: s, prevLateral: lateral, groundHeight: floor, prevGroundHeight: floor,
      speedMph: 0, headingError: heading - duel.course.at(s).heading, airHeight: 0});
  };
  state.status = 'racing';
  return {duel, state, worldJob, step: atStep(id), atStep, place};
}

// The fight resolves from positions, elapsed time and one press of the brand.
{
  const fighter = {position: {x: 0, y: 0, z: 0}, health: 100, yaw: 0};
  const foe = {id: 'ash', position: {x: 0, y: 0, z: 1.1}};
  const view = {onFoot: true, fighter, ashMen: [foe], difficulty: 'easy', brandSeconds: 90};
  const initial = kind => createFootFight([{id: foe.id, kind}]);
  const wind = stepFootFight(initial('ash-smotherer'), view, {}, 0);
  assert(wind.events.some(e => e.type === 'footStrikeWindup'));
  assert.equal(wind.health, 100, 'wind-up deals no damage');
  const early = stepFootFight(wind.state, view, {}, FIGHT.strikeWindup / 2);
  assert.equal(early.health, 100);
  const hit = stepFootFight(early.state, view, {}, FIGHT.strikeWindup / 2);
  assert(hit.health < 100 && hit.events.some(e => e.type === 'footPlayerHit'));
  const sidestep = {...view, fighter: {...fighter, position: {...fighter.position, x: 2}}};
  assert.equal(stepFootFight(wind.state, sidestep, {}, FIGHT.strikeWindup).health, 100);

  const swing = {...view, brandSwing: true};
  const first = stepFootFight(initial('ash-thrower'), swing, {}, 0);
  assert(first.state.men.ash.health > 0 && first.state.men.ash.health < FIGHT.kinds['ash-thrower'].health);
  const down = stepFootFight(first.state, swing, {}, FIGHT.brand.cooldown);
  assert(down.events.some(e => e.type === 'footEnemyDown' && e.id === foe.id));
  assert.equal(down.state.men.ash.health, 0);
  assert.equal(stepFootFight(initial('ash-thrower'), {...swing, fighter: {...fighter, yaw: Math.PI}}, {}, 0)
    .state.men.ash.health, FIGHT.kinds['ash-thrower'].health, 'a swing cannot hit behind the fighter');

  const far = {...foe, position: {...foe.position, z: 6}};
  const throwView = {...view, ashMen: [far]};
  const flight = stepFootFight(initial('ash-thrower'), throwView, {}, 0);
  const sack = flight.state.men.ash.ash;
  assert.deepEqual(flight.events.find(e => e.type === 'ashThrow').position, far.position);
  assert(sack.remaining >= .8);
  assert.equal(stepFootFight(flight.state, throwView, {}, .79).health, 100, 'the sack takes time to arrive');
  const landing = stepFootFight(flight.state, throwView, {}, sack.remaining);
  assert(landing.health < 100 && landing.brandAshed, 'a sack hurts and puts the brand out');
  const dodge = stepFootFight(flight.state, {...throwView, fighter: sidestep.fighter}, {}, sack.remaining);
  assert.equal(dodge.health, 100);
  assert(!dodge.brandAshed);
  const fatal = stepFootFight(flight.state, {...throwView, fighter: {...fighter, health: 1}}, {}, sack.remaining);
  assert.equal(fatal.events.filter(e => e.type === 'footKnockout').length, 1);
  const stillOut = stepFootFight(fatal.state, {...throwView, fighter: {...fighter, health: 0, knockedDown: true}}, {}, .5);
  assert(!stillOut.events.some(e => e.type === 'footKnockout'));

}

// Warmth works at each source while the player stays in reach. A light
// being smothered cannot be used to heal or relight the brand.
{
  const w = world();
  w.night1.ledger.feud = 'Raiding';
  w.job.stepIndex = w.job.steps.findIndex(step => step.id === 'light-gate');
  enterNight1(w);
  const step = w.job.steps[w.job.stepIndex], lamp = step.places[0];
  const ready = stepNight1Lamp(step, {}, {}, 0).state;
  const state = {...ready, lamps: {[lamp.id]: true}, brandsUsed: 1, brandSeconds: 0};
  for (const source of [step.hearth, step.braziers[0], lamp]) {
    const fighter = {position: source.position, health: 40, maxHealth: 100};
    const result = stepNight1Lamp(step, state, {onFoot: true, fighter}, .25);
    assert(result.state.brandSeconds > 0, source.id + ' relights the brand');
    assert(result.requests.some(req => req.type === 'footFightHealth' && req.health > 40), source.id + ' restores health');
  }
  const fighter = {position: {...lamp.position, x: lamp.position.x - 2.5}, health: 40, maxHealth: 100};
  const guard = {id: 'night-1-thrower-1', position: lamp.smotherFoot};
  const contested = stepNight1Lamp(step, state, {onFoot: true, fighter, ashMen: [guard]}, .25);
  assert(contested.state.smothering);
  assert.equal(contested.state.brandSeconds, 0);
  assert(!contested.requests.some(req => req.type === 'footFightHealth'));
}

// The shared fight reads reach once for the blow, its reason and the aiming mark.
{
  const kind = 'ash-smotherer', id = 'guard';
  const foe = {id, kind};
  const hp = FIGHT.kinds[kind].health;
  const fighter = {position: {x: 0, y: 0, z: 0}, yaw: 0, health: 100};
  const post = {id: 'post', x: 0, y: 0, z: .75, halfX: .18, halfZ: .18, height: 3};
  const swing = (distance, angle = 0, facts = {}) => stepFootFight(createFootFight([foe]), {
    onFoot: true, fighter, brandSwing: true, brandSeconds: 90,
    ashMen: [{id, position: {x: distance * Math.sin(angle), y: 0, z: distance * Math.cos(angle)}}],
    ...facts,
  }, {}, 0);
  const far = swing(3);
  assert.equal(far.missed, 'far');
  assert.equal(far.state.men[id].health, hp);
  assert.equal(swing(1.5).missed, undefined);
  assert.equal(swing(1.5).state.men[id].health, hp - 20);
  const blocked = swing(1.5, 0, {walkingGrid: {near: () => [post]}});
  assert.equal(blocked.missed, 'blocked');
  assert.equal(blocked.state.men[id].health, hp);
  assert.equal(blocked.state.strikeCues.ready, false);
  assert.equal(swing(1.5, 0, {walkingGrid: {near: () => [post]}, onPost: {id, useSolidId: post.id}}).state.men[id].health, hp - 20);
  assert.equal(swing(5.01).missed, undefined);
  assert.equal(swing(1.5, Math.PI).missed, undefined);
  for (const [distance, angle, ready] of [[1.7, 0, true], [1.8, 0, false],
    [1.7, FIGHT.brand.halfArc, true], [1.7, FIGHT.brand.halfArc + .001, false]]) {
    const aim = swing(distance, angle, {brandSwing: false});
    assert.equal(aim.state.strikeCues.ready, ready);
    assert.equal(swing(distance, angle).state.men[id].health < hp, ready);
  }
  // A blow that lands takes down the reason left by the miss before it.
  const landed = stepFootFight({...far.state, swingWait: 0}, {onFoot: true, fighter, brandSwing: true, brandSeconds: 90,
    ashMen: [{id, position: {x: 0, y: 0, z: 1.5}}]}, {}, 1 / 60);
  assert.equal(landed.state.men[id].health, hp - 20);
  assert.equal(landed.state.strikeCues.missSeconds, 0);
  assert.equal(landed.state.strikeCues.missed, undefined);
}

// Native player inputs drive both HUDs and the scene bars, even while the lamp smothers.
{
  const {duel, state, worldJob, atStep} = combatFixture('light-gate');
  worldJob.night1.ledger.feud = 'Raiding';
  const step = atStep('light-gate'), [lamp] = step.places;
  const foot = lamp.smotherFoot;
  const fighter = createFighter(duel.course, state, duel.course.nearest(foot.x, foot.z));
  Object.assign(state, {onFoot: true, fighter, fighterInput: {}, cpuDifficulty: 'easy'});
  function stand(at, yaw = -Math.PI / 2) {
    const {s, lateral} = duel.course.nearest(at.x, at.z);
    Object.assign(fighter, at, {s, lateral, groundY: at.y, yaw});
  }
  const fromGuard = metres => ({...foot, x: foot.x + metres});
  stand(fromGuard(3));
  stepWorldJob(duel, 0);
  const [guard, thrower] = worldJob.actors.filter(actor => actor.footFightKind);
  Object.assign(guard, foot, {approachTarget: null});
  Object.assign(thrower, {x: foot.x - 100, approachTarget: null});
  Object.assign(worldJob.job.stepState, {lamps: {[lamp.id]: true}, lastLamp: lamp.id, brandSeconds: 90, brandsUsed: 1});
  const ash = createBrandAshView();
  const hud = () => worldHudModel({worldJob, onFoot: true, player: fighter});
  const draw = () => {
    ash.update(worldJob, undefined, undefined, fighter);
    return ash.group.getObjectByName('Ash Man health bars').children[0];
  };
  const tick = (dt = 0, fire = false) => {
    duel.setFighterInput({fire});
    stepWorldJob(duel, dt);
  };
  tick(0, true);
  assert.equal(hud().line, 'Too far. Step closer to strike.');
  assert.equal(footStrikeReady(state), false);
  assert.equal(guard.health, 80);
  assert(draw().visible);
  assert.equal(draw().getObjectByName('Health fill').scale.x, .64);
  stand(fromGuard(6));
  assert(draw().visible, 'an unhurt man shows his bar at six metres');
  stand(fromGuard(6.01));
  assert(!draw().visible, 'unhurt and beyond six metres');
  tick(1.99);
  assert.equal(hud().line, 'Too far. Step closer to strike.');
  tick(.011);
  assert.match(hud().line, /smothering the gate lamp/);
  for (const [metres, yaw, ready] of [[1.7, -Math.PI / 2, true], [1.8, -Math.PI / 2, false],
    [1.7, -Math.PI / 2 + FIGHT.brand.halfArc - .001, true], [1.7, -Math.PI / 2 + FIGHT.brand.halfArc + .001, false]]) {
    stand(fromGuard(metres), yaw);
    tick();
    assert.equal(footStrikeReady(state), ready);
  }
  stand(fromGuard(1.5));
  for (const health of [60, 40, 20, 0]) {
    tick(0, true);
    assert.equal(guard.health, health);
    if (health > 0) {
      assert(draw().visible);
      assert.equal(draw().getObjectByName('Health fill').scale.x, .64 * health / 80);
      stand(fromGuard(7));
      assert(draw().visible, 'an injured fighter keeps his bar beyond six metres');
      stand(fromGuard(1.5));
    } else assert(!draw().visible, 'the fallen fighter loses his bar');
    tick(FIGHT.brand.cooldown);
  }
  assert.equal(footStrikeReady(state), false);
  ash.dispose();
}

// A dark gate's post really blocks the strike. Incoming damage uses the native health request.
{
  const {duel, state, worldJob, atStep} = combatFixture('light-gate');
  worldJob.night1.ledger.feud = 'Raiding';
  const [lamp] = atStep('light-gate').places, foot = lamp.smotherFoot;
  const fighter = createFighter(duel.course, state, duel.course.nearest(foot.x, foot.z));
  Object.assign(state, {onFoot: true, fighter, fighterInput: {}, cpuDifficulty: 'easy'});
  const side = Math.atan2(lamp.position.x - foot.x, lamp.position.z - foot.z);
  function stand(metres, bearing = Math.PI / 2) {
    const x = foot.x + metres * Math.sin(bearing), z = foot.z + metres * Math.cos(bearing);
    const {s, lateral} = duel.course.nearest(x, z);
    Object.assign(fighter, {x, z, y: foot.y, s, lateral, groundY: foot.y, yaw: bearing + Math.PI});
  }
  function tick(dt = 0, fire = false) {
    duel.setFighterInput({fire});
    stepWorldJob(duel, dt);
    return worldHudModel({worldJob, onFoot: true, player: fighter}).line;
  }
  stand(1.5, side);
  tick();
  const [guard, thrower] = worldJob.actors.filter(actor => actor.footFightKind);
  Object.assign(guard, foot, {approachTarget: null});
  Object.assign(thrower, {x: foot.x - 100, approachTarget: null});
  Object.assign(worldJob.job.stepState, {brandSeconds: 90, brandsUsed: 1});
  assert.equal(tick(0, true), 'Something is in the way.');
  assert.equal(guard.health, 80);
  assert.equal(footStrikeReady(state), false);
  stand(7);
  const ordinary = 'Carry the brand to a dark lamp.';
  assert.equal(tick(2.001), ordinary);

  // The guard's blow on Easy, as the rule reckons it.
  const blow = FIGHT.kinds['ash-smotherer'].damage * FIGHT.difficulty.easy.damage;
  function takeHit(health) {
    stand(1.05);
    fighter.health = health;
    tick();
    const line = tick(FIGHT.strikeWindup);
    assert.equal(fighter.health, health - blow);
    stand(7);
    return line;
  }
  const hurtLine = 'You are badly hurt. The hearth will warm you.';
  assert.equal(takeHit(40 + blow), 'Stay by the lamp.', 'exactly 40 does not warn');
  tick(FIGHT.difficulty.easy.recoverySeconds);
  assert.equal(takeHit(40), hurtLine);
  assert.equal(tick(2.999), hurtLine);
  assert.equal(tick(.002), ordinary);
  assert.equal(takeHit(60), 'Stay by the lamp.', 'exactly 60 does not rearm');
  tick(FIGHT.difficulty.easy.recoverySeconds);
  assert.equal(takeHit(61), hurtLine, 'above 60 re-arms the warning');
}

// Follow the actual gate approach and compare the combatant to the coat the renderer paints.
{
  const {duel, state, worldJob, atStep} = combatFixture('light-gate');
  worldJob.night1.ledger.feud = 'Raiding';
  const step = atStep('light-gate'), lamp = step.places[0], foot = lamp.smotherFoot;
  const far = step.hearth.position;
  const fighter = createFighter(duel.course, state, duel.course.nearest(far.x, far.z));
  Object.assign(fighter, far, {groundY: far.y});
  Object.assign(state, {onFoot: true, fighter, fighterInput: {}, cpuDifficulty: 'easy'});
  stepWorldJob(duel, 0);
  const guard = worldJob.actors.find(a => a.footFightKind === 'ash-smotherer');
  worldJob.job.stepState.lamps = {[lamp.id]: true};
  worldJob.job.stepState.brandSeconds = 90;
  worldJob.job.stepState.brandsUsed = 1;
  for (let i = 0; i < 600 && !worldJob.job.stepState.smothering; i++) {
    const before = Math.hypot(guard.x - foot.x, guard.z - foot.z);
    stepWorldJob(duel, 1 / 60);
    if (before >= .02) assert(!worldJob.job.stepState.smothering, 'the clock waits for his feet');
  }
  assert(worldJob.job.stepState.smothering, 'he walks all the way to the post from the gate');
  const lamps = createBrandLamps(), ash = createBrandAshView();
  function checkDrawing() {
    lamps.update(worldJob);
    ash.update(worldJob, undefined, lamps.firstLantern);
    const coat = ash.figures.meshes.plates, matrix = coat.matrix.clone();
    coat.getMatrixAt(0, matrix);
    const [x,,z] = matrix.elements.slice(12, 15);
    assert(Math.hypot(guard.x - x, guard.z - z) < .3, 'the coat stays at the measured place');
  }
  for (const until of [.02, 2, 3.98]) {
    while (worldJob.job.stepState.smotherSeconds < until) stepWorldJob(duel, .01);
    assert(worldJob.job.stepState.smothering);
    checkDrawing();
  }
  // The first ray crosses the solid post. Check three further sides at right angles.
  const angle = Math.atan2(lamp.position.x - guard.x, lamp.position.z - guard.z);
  for (let i = 0; i < 4; i++) for (const range of [1.5, 2.2]) {
    const bearing = angle + i * Math.PI / 2;
    const position = {x: guard.x + range * Math.sin(bearing), y: guard.y, z: guard.z + range * Math.cos(bearing)};
    const hit = stepNight1Lamp(step, worldJob.job.stepState, {onFoot: true, brandSwing: true,
      fighter: {position, yaw: bearing + Math.PI, health: 100}, ashMen: [guard], walkingGrid: worldJob.footFightWalking}, 0);
    const damage = FIGHT.kinds['ash-smotherer'].health - hit.state.brandAsh.men[guard.id].health;
    assert.equal(damage, range === 1.5 ? 20 : 0, 'swing from side ' + i + ' at ' + range);
  }
  const near = {...foot, x: foot.x + 1.05};
  const {s, lateral} = duel.course.nearest(near.x, near.z);
  Object.assign(fighter, near, {s, lateral, yaw: -Math.PI / 2, groundY: near.y});
  worldJob.job.stepState.brandAsh.men[guard.id].health = FIGHT.brand.damage;
  duel.setFighterInput({fire: true});
  stepWorldJob(duel, 0);
  assert(guard.knockedDown && guard.fellFromLamp, JSON.stringify({guard: [guard.x, guard.y, guard.z, guard.health],
    player: [fighter.x, fighter.y, fighter.z], hit: worldJob.job.events}));
  for (const dt of [0, .16, .45]) {
    state.stageTimeSec += dt;
    stepWorldJob(duel, dt);
    checkDrawing();
  }
  const mark = ash.group.getObjectByName('Small ground stain 1');
  assert(mark.visible && Math.hypot(mark.position.x - foot.x, mark.position.z - foot.z) < .3);
  lamps.dispose(); ash.dispose();
}

for (const [lit, guardDown, reserve, sawPot = true] of [[true, true, false], [true, false, false],
  [false, true, false], [true, false, true], [true, true, false, false]]) {
  const {duel, state, worldJob, atStep} = combatFixture('light-gate');
  const chapter = worldJob.night1, ledger = chapter.ledger;
  ledger.feud = 'Raiding';
  if (sawPot) ledger.marks.push('ash-saw-pot');
  if (reserve) ledger.marks.push('night-1-reserve');
  ledger.stocks.embers = reserve ? 1 : 3;
  const step = atStep('light-gate'), [lamp] = step.places;
  const here = {...lamp.smotherFoot, x: lamp.smotherFoot.x + 1.05};
  const pose = duel.course.nearest(here.x, here.z);
  const fighter = createFighter(duel.course, state, pose);
  Object.assign(fighter, here, {s: pose.s, lateral: pose.lateral, groundY: here.y, health: 1});
  Object.assign(state, {onFoot: true, fighter, fighterInput: {}, cpuDifficulty: 'easy'});
  stepWorldJob(duel, 0);
  const [guard, thrower] = worldJob.actors.filter(actor => actor.footFightKind);
  Object.assign(guard, lamp.smotherFoot, {approachTarget: null});
  Object.assign(thrower, here, {x: here.x - 5, approachTarget: null});
  const solid = pushOutOfSolids(guard.x + .15, guard.z, FIGHTER_RULES.radius, worldJob.solidGrid.walking, guard.y);
  assert.equal(solid.hit?.id, guard.id, 'a living Ash Man stops the walker');
  assert(!worldJob.solidGrid.near(guard.x, guard.z, guard.x, guard.z, 2).some(s => s.id === guard.id),
    'the Ash Man is only a walking solid');
  const rule = worldJob.job.stepState;
  Object.assign(rule, {lamps: {[lamp.id]: lit}, brandSeconds: 90, brandsUsed: 1, lastLamp: lamp.id});
  if (guardDown) {
    rule.brandAsh.men[guard.id].health = 0;
    Object.assign(guard, {health: 0, knockedDown: true});
  }
  const tells = [], ashAt = {x: thrower.x, y: thrower.y, z: thrower.z};
  duel.onChange((_, event) => { if (event.arenaTell) tells.push(event.arenaTell); });
  stepWorldJob(duel, 0);
  assert.deepEqual(tells.find(tell => tell.cue === 'world.ash.throw')?.position, ashAt, 'the throw sounds at its release point');
  const held = lit && guardDown;
  stepWorldJob(duel, FIGHT.kinds['ash-thrower'].throws.flightSeconds);
  assert.deepEqual(worldJob.job.events.filter(e => e.type === 'night1Lamp'), [{type: 'night1Lamp', held, carried: true}]);
  assert.equal(worldJob.job.events.filter(e => e.type === 'footKnockout').length, 1);
  assert.equal(worldJob.job.steps[worldJob.job.stepIndex].id, 'carried-in');
  assert(fighter.knockedDown && fighter.health === 0);
  assert.equal(worldReturnNotice(state), 'You are knocked out. Your night ends here.');
  assert.equal(worldKnockoutFade(state), 0);
  assert.equal(chapter.lamps[lamp.id], held);
  const cost = chapter.ledger.history.find(change => change.choiceId === 'night-1/gate' && change.key === 'embers');
  if (held || reserve || !sawPot) assert.equal(cost, undefined);
  else assert.equal(cost.after, cost.before - 1);
  assert.equal(chapter.ledger.marks.includes('held-town-gate'), held && sawPot);
  assert.equal(chapter.ledger.words['auntie-solder'] === 'Friendly', held && sawPot);

  const waitTicks = Math.round(FIGHT.down.seconds / FIGHTER_STEP_SECONDS);
  duel.setFighterInput({forward: true, fire: true});
  for (let i = 0; i < waitTicks - 1; i++) duel.step(FIGHTER_STEP_SECONDS);
  assert(fighter.knockedDown && fighter.health === 0);
  assert.deepEqual({x: fighter.x, z: fighter.z}, {x: here.x, z: here.z});
  assert.equal(worldJob.job.steps[worldJob.job.stepIndex].id, 'carried-in');
  assert(worldKnockoutFade(state) > .99 && worldKnockoutFade(state) < 1);
  assert(!worldJob.job.events.some(e => e.type === 'footKnockout' || e.type === 'night1Lamp'));
  duel.step(FIGHTER_STEP_SECONDS);
  assert.equal(worldJob.job.steps[worldJob.job.stepIndex].id, 'close');
  assert.equal(chapter.night, false);
  assert.equal(worldKnockoutFade(state), null);
  assert(state.onFoot && !fighter.knockedDown);
  assert.equal(fighter.health, fighter.maxHealth);
  assert.deepEqual({x: fighter.x, z: fighter.z}, {x: step.hearth.position.x, z: step.hearth.position.z});
  assert.equal(worldReturnNotice(state), '');
  const wake = held
    ? 'Lie still. Our people carried you in from the gate. The lamp is still burning, because you knocked down the man who came to smother it before you fell.'
    : "Lie still. Our people carried you in from the gate. Nobody was left to guard the lamp, so the Ash Men put it out, and we'll light it again tomorrow.";
  stepWorldJob(duel, 0);
  assert.equal(worldJob.job.stepState.screen.line.speaker, 'auntie-solder');
  assert.equal(worldJob.job.stepState.screen.line.words, wake);
  assert.deepEqual(worldJob.job.steps[worldJob.job.stepIndex].scene.lines.slice(1),
    night1Closing(chapter.ledger.stocks.embers, {held: sawPot ? held : undefined, reserve}).lines);
}

{
  const {duel, state, step, worldJob, atStep, place} = combatFixture('light-gate');
  const here = {x: step.hearth.position.x + 8, y: step.hearth.position.y, z: step.hearth.position.z};
  place(state, here);
  state.fighter = {...here, crewId: 'cinder', yaw: 0, pitch: 0, health: 100};
  Object.assign(state, {crewId: 'cinder', onFoot: true, armor: 40});
  initializeCrewGear(duel);
  const {footWeapons: weapons, crewGear} = state;
  const armor = state.armor, rocketAmmo = weapons.ammo, fuel = crewGear.ammo;
  const press = fire => {
    duel.setFighterInput({fire, aim: true});
    stepFootWeapons(duel, 1 / 120);
    return brandCombatView(state, worldJob);
  };

  weapons.selected = 'rpg';
  assert.equal(press(true).brandSwing, false, 'Empty hands do not swing');
  assert.equal(weapons.ammo, rocketAmmo, 'Empty hands cannot fire a hidden rocket launcher');
  assert.equal(state.combat.projectiles.length, 0);
  worldJob.job.stepState = {brandsUsed: 1, brandSeconds: 90};
  weapons.selected = 'hand-flamer';
  assert.equal(press(false).brandSwing, false);
  const swing = press(true);
  assert.deepEqual(swing, {brandSwing: true, handFlamerHits: []}, 'The brand swings even with nobody in reach');
  assert.equal(state.fighter.flaming, false, 'The hidden flamer produces no flame');
  assert.equal(crewGear.ammo, fuel, 'A brand swing spends no flamer fuel');
  assert.equal(press(true).brandSwing, false, 'Holding fire cannot repeat a brand swing');
  const cue = stepNight1Lamp(step, worldJob.job.stepState, swing, 1 / 120).events.find(event => event.type === 'night1Cue');
  assert.equal(cue?.cue, 'world.brand.swing');
  assert.equal(SOUND_BANK[cue.cue].flag, 'story-choices');

  worldJob.job.stepState.brandSeconds = 0;
  press(false);
  assert.equal(press(true).brandSwing, true, 'The spent brand is still in hand');
  weapons.selected = 'wrench';
  atStep('walk-hearth');
  press(false);
  press(true);
  assert.equal(state.armor, armor, 'Carrying the pot cannot repair a nearby car');
  assert.equal(weapons.repairing, false);
}

{
  const {duel, state, step, worldJob, atStep} = combatFixture('light-gate', true);
  state.fighter = {...step.hearth.position, crewId: 'cinder', yaw: 0, pitch: 0, health: 100};
  Object.assign(state, {crewId: 'cinder', onFoot: true});
  initializeCrewGear(duel);
  const press = fire => {
    duel.setFighterInput({fire});
    stepFootWeapons(duel, 1 / 120);
    return brandCombatView(state, worldJob);
  };
  assert.equal(press(true).brandSwing, false, 'empty hands cannot swing or burn');
  assert.equal(state.footWeapons.selected, null);
  worldJob.job.stepState = {brandsUsed: 1, brandSeconds: 90};
  press(false);
  assert.equal(state.footWeapons.selected, 'burning-brand');
  assert.equal(press(true).brandSwing, false, 'the loaned brand cannot swing while rising');
  state.stageTimeSec += .26;
  assert.equal(press(true).brandSwing, false, 'holding the early press does not start a swing');
  press(false);
  const swing = press(true);
  assert.deepEqual(swing, {brandSwing: true, handFlamerHits: []});
  assert.equal(stepNight1Lamp(step, worldJob.job.stepState, swing, 1 / 120).events
    .find(event => event.type === 'night1Cue')?.cue, 'world.brand.swing');
  assert.equal(press(true).brandSwing, false, 'the held trigger cannot repeat the swing');
  press(false);
  assert(duel.footBeltAction('draw'), 'the brand can be put away');
  assert.equal(press(true).brandSwing, false, 'a stowed brand cannot swing');
  press(false);
  atStep('walk-hearth');
  press(false);
  assert.equal(state.footWeapons.selected, 'ember-pot');
  assert.equal(press(true).brandSwing, false);
  assert.equal(state.fighter.flaming, false);
  assert.equal(state.footWeapons.ammo, 2, 'the belt stock survives the story tools');
}

{
  const {duel, state, worldJob, step, place} = combatFixture('cross-bridge');
  const {position: bank, id} = step.barriers[0], {tx, tz} = step.bridgeAsh;
  place(state, {x: bank.x - tx * 15, z: bank.z - tz * 15}, Math.atan2(tx, tz));
  stepWorldJob(duel, 0); // Install the bridge's real collision rows.
  assert(duel.fireWeapon('crossbow'));
  for (let i = 0; i < 10; i++) stepProjectiles(duel, 1 / 60);
  assert.equal(state.combat.projectiles.length, 0, 'the bolt stops at the solid ash bank');
  assert(state.combat.bursts.some(burst => burst.kind === 'spark' && Math.hypot(burst.x - bank.x, burst.z - bank.z) < 4));
  assert(worldJob.solidGrid.barricades.some(solid => solid.id === id));
  assert(!worldJobHitTargets(duel).some(target => target.id === id));
}

{
  const {duel, state, worldJob, step, place} = combatFixture('east-road');
  place(state, step.path.at(-1).position);
  worldJob.job.stepState.index = step.path.length - 1;
  state.speedMph = 194 / 1.609344;
  worldJob.lastKmh = 194;
  stepWorldJob(duel, 0);
  assert.equal(worldJob.job.steps[worldJob.job.stepIndex].id, 'bridge');
  assert.equal(worldJob.lastKmh, 0, 'the authored stop clears recorded road speed');
  const pot = structuredClone(worldJob.night1.pot);
  // Clinker's line, then Cinder's warning on the radio (GIRDER-SACK-READABLE).
  for (let line = 0; line < NIGHT_1_SCENES.bridge.lines.length; line++) {
    worldJob.talkAction = {type: 'advance'};
    stepWorldJob(duel, 0);
  }
  stepWorldJob(duel, 0);
  assert.deepEqual(worldJob.night1.pot, pot, 'the talk stop does not jolt the pot');
  const cross = worldJob.job.steps[worldJob.job.stepIndex];
  assert.equal(cross.id, 'cross-bridge');
  const nearBank = cross.path[0].position;
  const model = here => worldHudModel({worldJob, player: here});
  assert.equal(model(nearBank).line, 'Ash falls on the dark patches. Cross each one just after its ash has come down.');
  assert.equal(model(nearBank).prompt, 'An ash bank blocks the right side. Pass it on the left.');
  assert.doesNotMatch(model(cross.bridgeStart).line, /back on the bridge/);
  assert.equal(worldJob.job.stepState.stuckSeconds ?? 0, 0, 'Clinker closing the talk takes no road time');
  const centre = NIGHT_1_SITES.bridge.position;
  assert.match(model({...centre, y: centre.y - 8}).line, /back on the bridge/);
}

// GIRDER-SACK-READABLE: Cinder gives the bridge warning on the radio in the bridge talk, while the talk holds the controls.
// Said there, the drive's warning lays no caption over the men on the girders and starts the falls with the Ash Men's horn;
// a drive that reaches the bridge without the talk still shows it.
{
  const warning = NIGHT_1_SCENES.bridge.lines.find(line => line.speaker === 'cinder');
  assert(warning?.radio && warning.words === NIGHT_1_BRIDGE_WARNING, 'Cinder says the bridge warning on the radio in the bridge talk');
  assert.equal(night1Job(29).steps.find(step => step.id === 'cross-bridge').bridgeAsh.warningText,
    'Cinder (radio): ' + NIGHT_1_BRIDGE_WARNING, "the rule's warning carries the same words");
  for (const talked of [true, false]) {
    const {duel, state, worldJob, step, place} = combatFixture(talked ? 'bridge' : 'cross-bridge');
    const captions = [], tells = [];
    let radio = 0;
    duel.onStoryCaption = line => captions.push(line);
    duel.onChange((_, event) => { if (event.arenaTell) tells.push(event.arenaTell.cue); if (event.talkRadio) radio++; });
    if (talked) {
      assert.equal(step.id, 'bridge');
      for (let i = 0; i < 6 && worldJob.job.steps[worldJob.job.stepIndex].kind === 'talk'; i++) {
        stepWorldJob(duel, 0);
        if (worldJob.job.stepState.screen?.line?.words === NIGHT_1_BRIDGE_WARNING) assert.equal(radio, 1, "Cinder's talk line sounds on the radio");
        worldJob.talkAction = {type: 'advance'};
      }
      stepWorldJob(duel, 0);
      assert.equal(worldJob.night1.bridgeAshWarned, true, 'the talk counts as the warning');
    }
    const cross = worldJob.job.steps[worldJob.job.stepIndex];
    assert.equal(cross.id, 'cross-bridge');
    assert(!worldJob.job.stepState.bridgeAsh?.started, 'the falls wait for the car to come onto the bridge');
    place(state, cross.path[0].position);
    captions.length = 0; tells.length = 0; radio = 0;
    stepWorldJob(duel, .016);
    assert.equal(worldJob.job.stepState.bridgeAsh?.started, true, 'the falls begin');
    if (talked) {
      assert(!captions.some(line => line.includes(NIGHT_1_BRIDGE_WARNING)), 'no caption lies over the men once Cinder has said it');
      assert(tells.includes('world.ashmen.horn') && radio === 0, "the Ash Men's horn starts the falls");
    } else {
      assert(captions.includes('Cinder (radio): ' + NIGHT_1_BRIDGE_WARNING) && radio === 1, 'without the talk the warning is shown');
      assert(!tells.includes('world.ashmen.horn'));
    }
  }
}

// Use the arena's fixed-step pilot, real driver input and swept vehicle bodies
// for the first meeting. Stopping the test at a position would miss the turn.
function drivePastEastRiders(kmh, brakeAtFirstMeeting) {
  const {duel, state, worldJob, step, place} = combatFixture('east-home');
  worldJob.night1.ledger.feud = 'Raiding';
  const {pursuitStart: start, direction: {tx, tz}} = step.eastPursuit;
  place(state, {x: start.x + tx, z: start.z + tz}, Math.atan2(tx, tz));
  state.speedMph = kmh / 1.609344;
  const dt = 1 / 60;
  let passedAt, touched = false;
  for (let tick = 0; tick < 30 / dt; tick++) {
    const at = worldPose(duel, state);
    const across = (at.x - start.x) * tz - (at.z - start.z) * tx;
    const next = worldJob.job.steps[worldJob.job.stepIndex].path?.[worldJob.job.stepState.index ?? 0]?.position;
    const desired = passedAt !== undefined && next ? Math.atan2(next.x - at.x, next.z - at.z)
      : Math.atan2(tx * 20 - tz * across, tz * 20 + tx * across);
    const bend = desired - at.heading;
    const speed = state.speedMph * 1.609344;
    const braking = brakeAtFirstMeeting && state.stageTimeSec >= 1.2 && state.stageTimeSec < 2.2;
    duel.setInput({throttle: !braking && speed < kmh ? 1 : 0, brake: braking || speed > kmh + .8 ? 1 : 0,
      steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(bend), Math.cos(bend)) * 2.8))});
    duel.step(dt);
    const player = worldPose(duel, state);
    if (passedAt === undefined && state.opponents.length === 2) {
      touched ||= [...duel._combatRamIncidents].some(pair => pair.startsWith('-1:'));
      if (state.opponents.every(rider => {
        const at = worldPose(duel, rider);
        return (at.x - player.x) * tx + (at.z - player.z) * tz < 0;
      })) passedAt = state.stageTimeSec;
    }
    if (passedAt !== undefined && (kmh !== 84 || state.stageTimeSec >= passedAt + 20)) {
      const riders = state.opponents.filter(rider => !rider.combatWrecking).map(rider => {
        const at = worldPose(duel, rider);
        return {speed: rider.speedMph * 1.609344, gap: Math.hypot(at.x - player.x, at.z - player.z)};
      });
      return {passed: true, touched, riders, playerKmh: state.speedMph * 1.609344};
    }
  }
  return {passed: false, touched};
}

for (const [kmh, brakeAtMeeting] of [[55, false], [84, false], [84, true], [95, false]]) {
  const meeting = drivePastEastRiders(kmh, brakeAtMeeting);
  assert(meeting.passed && !meeting.touched,
    'the driver in the middle passes both East riders without contact at ' + kmh + ' km/h: ' + JSON.stringify(meeting));
  if (kmh === 84) {
    assert(Math.abs(meeting.playerKmh - 84) < 2, 'the native chase holds 84 km/h after the pass');
    assert.equal(meeting.riders.length, 2, 'both riders survive the native encounter');
    assert(meeting.riders.every(rider => rider.speed > 0 && rider.gap <= 60),
      'twenty seconds after passing, every unwrecked rider is moving within 60 m: ' + JSON.stringify(meeting.riders));
  }
}

{
  const {duel, state, worldJob, step, atStep, place} = combatFixture('cross-bridge');
  worldJob.night1.ledger.feud = 'Raiding';
  const {tx, tz} = step.bridgeAsh, exit = step.path.at(-1).position;
  place(state, exit, Math.atan2(tx, tz));
  const riderCaptions = [];
  duel.onStoryCaption = line => riderCaptions.push(line);
  stepWorldJob(duel, 0);
  assert.equal(worldHudFrameModel(duel, state, {}).line, NIGHT_1_RIDER_ARRIVAL_LINE);
  assert(!riderCaptions.includes(NIGHT_1_RIDER_ARRIVAL_LINE), 'the arrival line cannot be replayed by the caption queue');
  const pair = [...state.opponents];
  for (const car of pair) car.roadRider.approach = false; // This fixture starts at the attack station.
  assert.equal(pair.length, 2);
  assert(pair.every(car => car.roadRider.phase === 'fighting'));
  assert(pair.every(car => car.roadRider.shotRange === NIGHT_1_ROAD_RISK.pursuit.easyEastShotRange),
    'only the Easy East pursuit uses the closer shot range');
  atStep('east-home');
  const clear = {x: exit.x + tx * 245, z: exit.z + tz * 245};
  place(state, clear, Math.atan2(tx, tz));
  stepWorldJob(duel, 0);
  assert.deepEqual(state.opponents, pair, 'the crossing riders stay in the native roster beyond the bridge');
  worldJob.night1.route = 'east';
  const wash = NIGHT_1_WAYS.find(way => way.id === 'wash');
  const ownGround = wash.points.find(point => night1RoadAt(point, 'east', NIGHT_1_WAYS, NIGHT_1_SITES.yard, NIGHT_1_SITES.home) === 'wash');
  place(state, ownGround);
  stepWorldJob(duel, 0);
  assert.equal(worldJob.night1.route, 'wash', 'the player can enter the Wash during a chase');
  assert.deepEqual(state.opponents, pair, 'changing roads does not end the chase');
  atStep('east-home');
  worldJob.night1.route = 'east';
  place(state, clear, Math.atan2(tx, tz));
  const car = pair[0], before = worldPose(duel, car);
  const goal = worldJobPilotGoal(duel, car, 1 / 60);
  assert(goal.speedMph > 0 && Math.hypot(goal.x - before.x, goal.z - before.z) > 10);
  state.speedMph = 80;
  worldJob.riderFight.elapsed = NIGHT_1_ROAD_RISK.pursuit.matchSeconds;
  worldJob.riderFight.cleanRun = 0;
  car.roadRider.approach = false;
  assert(worldJobPilotGoal(duel, car, 1 / 60).speedMph <= NIGHT_1_ROAD_RISK.pursuit.mph.easy,
    'a hit resetting the clean timer cannot restart pace matching');
  worldJob.riderFight.elapsed = 0;
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  const forward = Math.atan2(tx, tz);
  place(car, {x: clear.x - tx * 40, z: clear.z - tz * 40}, forward);
  state.speedMph = 60;
  const closing = worldJobPilotGoal(duel, car, 1 / 60);
  assert(Math.abs(closing.speedMph - state.speedMph - pursuit.closingGainKmh / 1.609344) < .001);
  worldJob.riderFight.elapsed = pursuit.closingSeconds;
  assert.equal(worldJobPilotGoal(duel, car, 1 / 60).speedMph, state.speedMph, 'closing gain ends at twenty seconds');
  worldJob.riderFight.elapsed = 0;
  place(car, {x: clear.x - tx * 3 + tz * 3, z: clear.z - tz * 3 - tx * 3}, forward);
  assert(eastRiderAtStation(duel, car));
  assert(worldJobPilotGoal(duel, car, 1 / 60).speedMph <= state.speedMph, 'a rider at station cannot keep accelerating past the car');

  const events = [];
  const stopListening = duel.onChange((_, event) => { events.push(event); });
  const heading = Math.atan2(-tx, -tz);
  const rammer = pair[1];
  place(rammer, {x: clear.x - tx * 3 + tz * 3, z: clear.z - tz * 3 - tx * 3}, forward);
  state.speedMph = 0;
  const swing = worldJobPilotGoal(duel, rammer, 1 / 60);
  const across = (point) => (point.x - clear.x) * tz - (point.z - clear.z) * tx;
  assert(Math.abs(across(swing)) > Math.abs(across(worldPose(duel, rammer))), 'the warned rider swings away from the lane');
  const ram = events.find(event => event.night1RiderWarning?.kind === 'ram');
  assert.equal(ram?.arenaTell.cue, 'night.one.rider.warning');
  assert.equal(ram.arenaTell.seconds, NIGHT_1_RIDER_WARNING_SECONDS);
  assert(SOUND_BANK[ram.arenaTell.cue].layers.every(layer => layer.duration === NIGHT_1_RIDER_WARNING_SECONDS),
    'the horn sounds for the whole warning');
  const savedRamPoint = predictedPoint(duel, state, NIGHT_1_RIDER_WARNING_SECONDS);
  const ramClock = rammer.roadRider.attack.releaseAt;
  assert.deepEqual(rammer.roadRider.attack.aim, savedRamPoint, 'the ram saves the same point as a bolt');
  assert.equal(worldHudFrameModel(duel, state, {}).line, 'A rider is swinging in. Brake or steer away.');
  assert.equal(night1RiderRamReady(duel, rammer, ramClock - .001), false, 'the ram cannot land during the warning');
  state.stageTimeSec = ramClock;
  assert.notEqual(worldHudFrameModel(duel, state, {}).line, NIGHT_1_RIDER_ARRIVAL_LINE,
    'the first attack warning consumes the one-time arrival line');
  const inward = worldJobPilotGoal(duel, rammer, 1 / 60);
  assert.equal(night1RiderRamReady(duel, rammer), true, 'the ram is armed when the full warning ends');
  assert(Math.abs(across(inward)) < Math.abs(across(swing)), 'the armed ram actually turns inward');
  place(state, {x: clear.x - tx * 60, z: clear.z - tz * 60}, forward);
  assert.deepEqual(worldJobPilotGoal(duel, rammer, 1 / 60), inward, 'the released line ignores where the driver moves');
  place(state, clear, forward);
  const chargeEnd = ramClock + 1;
  assert.equal(night1RiderRamReady(duel, rammer, chargeEnd - .001), true);
  assert.equal(night1RiderRamReady(duel, rammer, chargeEnd), false, 'the ram expires at one second');
  const line = rammer.roadRider.attack.ramHeading;
  function placePastPoint(past) {
    place(rammer, {x: savedRamPoint.x + Math.sin(line) * past, z: savedRamPoint.z + Math.cos(line) * past}, line);
  }
  placePastPoint(5.99);
  assert.equal(night1RiderRamReady(duel, rammer), true);
  placePastPoint(6.01);
  assert.equal(night1RiderRamReady(duel, rammer), false, 'passing the saved point by six metres also spends the attack');
  worldJobPilotGoal(duel, rammer, 1 / 60);
  assert.equal(rammer.roadRider.attack, undefined, 'a spent rider returns to station');
  assert.equal(rammer.roadRider.restUntil, state.stageTimeSec + 6, 'the spent rammer begins a six-second rest');

  for (const [rider, kind, queue] of [[car, 'crossbow', () => fireWeapon(duel, 'crossbow', true, car)],
     [pair[1], 'ash-sack', () => throwRiderAsh(duel, pair[1])]]) {
    place(rider, {x: clear.x + tx * 13, z: clear.z + tz * 13}, heading);
    const prior = kind === 'crossbow' ? state.combat.projectiles.length : worldJob.riderFight.ash.length;
    state.speedMph = 38;
    const predicted = predictedPoint(duel, state, NIGHT_1_RIDER_WARNING_SECONDS);
    assert(queue(), kind + ' is scheduled in its real combat caller');
    if (kind === 'crossbow') {
      const {aim} = rider.roadRider.attack;
      assert.deepEqual({x: aim.x, z: aim.z}, {x: predicted.x, z: predicted.z},
        'the aimed point is where the car would be at the end of the warning');
    }
    assert.equal(queue(), false, kind + ' cannot schedule twice during the same warning');
    const tell = events.filter(event => event.night1RiderWarning?.kind === kind);
    assert.equal(tell.length, 1);
    assert.equal(tell[0].arenaTell.cue, 'night.one.rider.warning');
    assert.equal(tell[0].arenaTell.seconds, NIGHT_1_RIDER_WARNING_SECONDS);
    // The words fit the attack: braking answers a bolt and steering does not, and a thrown sack is steered round.
    assert.equal(worldHudFrameModel(duel, state, {}).line, kind === 'crossbow'
      ? 'A rider is aiming a crossbow. Brake hard.' : 'A rider is about to throw ash. Steer away.');
    state.combat.aiTimer = 20;
    state.stageTimeSec = tell[0].night1RiderWarning.releaseAt - .001;
    stepCombatAI(duel, 1 / 60);
    const count = () => kind === 'crossbow' ? state.combat.projectiles.length : worldJob.riderFight.ash.length;
    assert.equal(count(), prior, kind + ' stays queued until the whole warning passes');
    state.stageTimeSec += .001;
    place(state, {x: clear.x - tx * 60, z: clear.z - tz * 60}, forward);
    stepCombatAI(duel, 1 / 60);
    assert.equal(count(), prior + 1, kind + ' releases its committed attack even after the driver leaves the aim line');
    if (kind === 'crossbow') assert.equal(state.combat.projectiles.at(-1).targetIndex, undefined,
      'a warned bolt has no tracking target');
    place(state, clear, forward);
    stepCombatAI(duel, 1 / 60);
    assert.equal(count(), prior + 1, kind + ' does not fire a second time on the same warning');
    assert.equal(rider.roadRider.attack?.released, true, kind + ' is still the live attack while in flight');
    for (let tick = 0; rider.roadRider.attack && tick < 240; tick++) {
      state.stageTimeSec += 1 / 60;
      if (kind === 'crossbow') stepProjectiles(duel, 1 / 60);
      else updateRoadFight(duel, worldJob, 1 / 60);
      stepCombatAI(duel, 1 / 60);
    }
    assert.equal(rider.roadRider.attack, undefined, kind + ' ends when its flight ends');
    assert.equal(rider.roadRider.restUntil, state.stageTimeSec + 6, kind + ' rests for six seconds after flight');
    state.stageTimeSec = Math.max(rammer.roadRider.restUntil, state.stageTimeSec);
  }
  stopListening();
  state.combat.projectiles.length = 0;
  worldJob.riderFight.ash.length = 0;
  place(car, {x: clear.x + tx * 28, z: clear.z + tz * 28}, Math.atan2(-tx, -tz));
  place(pair[1], {x: clear.x + tx * 120, z: clear.z + tz * 120});
  const armor = car.armor;
  assert(duel.fireWeapon('crossbow'));
  for (let i = 0; i < 15; i++) stepProjectiles(duel, 1 / 60);
  assert.equal(car.armor, armor - armorDamageFor('crossbow'), 'a bolt hits a native rider on the real Scablands floor');
  assert(duel.fireWeapon('harpoon'));
  for (let i = 0; i < 30; i++) stepProjectiles(duel, 1 / 60);
  assert.equal(car.armor, armor - armorDamageFor('crossbow') - armorDamageFor('harpoon'));
  car.armor = car.maxArmor * .01;
  stepWorldJob(duel, 0);
  assert.equal(car.roadRider.phase, 'withdrawing', 'the normal rider rule drives a damaged rider away');
  const {outrunMetres, outrunSeconds} = NIGHT_1_ROAD_RISK.pursuit;
  place(pair[1], {x: clear.x - tx * (outrunMetres + 10), z: clear.z - tz * (outrunMetres + 10)});
  state.speedMph = 55;
  stepWorldJob(duel, outrunSeconds);
  assert.equal(pair[1].roadRider.phase, 'fighting', 'a gap alone cannot end the first twenty seconds');
  stepWorldJob(duel, NIGHT_1_ROAD_RISK.pursuit.cleanSeconds - outrunSeconds);
  stepWorldJob(duel, outrunSeconds);
  assert.equal(pair[1].roadRider.phase, 'withdrawing', 'a driver who makes a gap can outrun the other rider');
}

function sampleBrakeLine(duel, state, seconds, loss = null) {
  const road = state.arena.worldJob.night1;
  const {lumpLoss} = road, {stageTimeSec} = state;
  try {
    state.stageTimeSec += seconds;
    if (loss) road.lumpLoss = {text: loss, until: road.roadClock + seconds + 1};
    return worldHudFrameModel(duel, state, {}).line;
  } finally {
    state.stageTimeSec = stageTimeSec;
    road.lumpLoss = lumpLoss;
  }
}

function assertBrakeLineForTwoSeconds(duel, state, text) {
  const loss = 'A rider knocked a lump out of the pot.';
  assert.equal(sampleBrakeLine(duel, state, 0), text, 'the native miss reports how braking worked');
  assert.equal(sampleBrakeLine(duel, state, 1.99), text, 'the brake feedback lasts two seconds');
  assert.notEqual(sampleBrakeLine(duel, state, 2.01), text, 'the brake feedback expires after two seconds');
  assert.equal(sampleBrakeLine(duel, state, .5, loss), loss, 'a lost lump takes priority over brake feedback');
  // A second rider's horn inside the two seconds is the thing to act on, so its warning is the line shown.
  const rider = state.opponents.find(car => car.roadRider?.eastPursuit && !car.combatWrecking).roadRider;
  const {phase, attack} = rider;
  try {
    Object.assign(rider, {phase: 'fighting', attack: {kind: 'crossbow', releaseAt: state.stageTimeSec + 1.5}});
    assert.equal(sampleBrakeLine(duel, state, .5), 'A rider is aiming a crossbow. Brake hard.',
      'a horn sounded during the brake feedback shows its warning');
  } finally {
    Object.assign(rider, {phase, attack});
  }
}

function driveEastRam(response) {
  const late = response === 'late-brake';
  const {duel, state, worldJob, step, atStep, place} = combatFixture('cross-bridge', false, true, late ? 1 : 29);
  worldJob.night1.ledger.feud = 'Raiding';
  const {tx, tz} = step.bridgeAsh;
  const exit = step.path.at(-1).position, heading = late ? -4.220684522 : Math.atan2(tx, tz);
  place(state, exit, heading);
  stepWorldJob(duel, 0);
  const [shooter, rammer] = state.opponents;
  for (const car of [shooter, rammer]) car.roadRider.approach = false;
  // The seed 1 warning on the real East Road, with the rider still catching up.
  const clear = late ? {x: 3753.794309, z: -151.403255}
    : {x: exit.x + tx * 245, z: exit.z + tz * 245};
  atStep('east-home');
  place(state, clear, heading);
  const kmh = late ? 60.94 : response === 'stationary' ? 0 : 84;
  state.speedMph = kmh / 1.609344;
  const back = response === 'stationary' ? 6 : 4;
  const side = response === 'stationary' ? 1.5 : 4;
  const start = {x: clear.x - tx * back + tz * side, z: clear.z - tz * back - tx * side};
  const facing = response === 'stationary' ? Math.atan2(clear.x - start.x, clear.z - start.z) : heading;
  place(rammer, late ? {x: 3748.489472, z: -151.371257} : start, late ? -4.495110782 : facing);
  rammer.speedMph = late ? 84.57 / 1.609344 : state.speedMph;
  rammer.roadRider.ashWait = 10;
  place(shooter, {x: clear.x - tx * 120, z: clear.z - tz * 120}, heading);
  shooter.weaponsDisabledUntil = 10;
  const dt = 1 / 60;
  const roadX = late ? Math.sin(heading) : tx, roadZ = late ? Math.cos(heading) : tz;
  let releaseAt, hornKmh, hit, releaseKmh, armedAtRelease, answerTick, steerTicks = 0;
  const stopListening = duel.onChange((_, event) => {
    if (event.night1RiderWarning?.kind !== 'ram' || releaseAt !== undefined) return;
    releaseAt = event.night1RiderWarning.releaseAt;
    hornKmh = state.speedMph * 1.609344;
  });
  for (let tick = 0; tick < 6 / dt; tick++) {
    const now = state.stageTimeSec;
    if (hit || releaseAt !== undefined && now >= releaseAt + 3.3) break;
    const at = worldPose(duel, state), speed = state.speedMph * 1.609344;
    const across = (at.x - clear.x) * roadZ - (at.z - clear.z) * roadX;
    const backToRoad = Math.atan2(roadX * 30 - roadZ * across, roadZ * 30 + roadX * across) - at.heading;
    const answeredAt = releaseAt === undefined ? Infinity
      : releaseAt - NIGHT_1_RIDER_WARNING_SECONDS + (late ? 50 * dt : .7) - (late ? 1e-9 : 0);
    const braking = (response === 'brake' || late) && now >= answeredAt && now < releaseAt;
    const steering = response === 'steer' && now >= answeredAt && now < answeredAt + .25 - 1e-9;
    if (steering) steerTicks++;
    if (braking) answerTick ??= Math.round((now - releaseAt + NIGHT_1_RIDER_WARNING_SECONDS) / dt);
    duel.setInput({throttle: !braking && speed < kmh - .5 ? 1 : 0,
      brake: braking && (late || speed > .2) || !steering && speed > kmh + .5 ? 1 : 0,
      steer: steering ? 1 : response === 'steer' && now >= answeredAt ? 0
        : Math.max(-1, Math.min(1, -Math.atan2(Math.sin(backToRoad), Math.cos(backToRoad)) * 2.8))});
    const before = worldJob.night1.pot;
    duel.step(dt);
    if (releaseKmh === undefined && releaseAt !== undefined && state.stageTimeSec >= releaseAt) {
      releaseKmh = state.speedMph * 1.609344;
      armedAtRelease = night1RiderRamReady(duel, rammer);
      if (late) assertBrakeLineForTwoSeconds(duel, state, 'You braked in time and the rider swung past.');
      if (response === 'steer' || response === 'plain' || response === 'stationary')
        assert.notEqual(sampleBrakeLine(duel, state, 0), 'You braked in time and the rider swung past.',
          'a driver who did not brake earns no ram feedback');
    }
    if (worldJob.night1EastAttack?.kind === 'ram' && worldJob.night1EastAttack.at === state.stageTimeSec &&
      rammer.roadRider.attack?.releaseAt === releaseAt) {
      const after = worldJob.night1.pot;
      hit = {delay: state.stageTimeSec - releaseAt, heat: (before.lumps - after.lumps) * 100 + before.ember - after.ember};
    }
  }
  stopListening();
  return {response, warned: releaseAt !== undefined, hornKmh, releaseKmh, armedAtRelease, answerTick, steerTicks, hit};
}

{
  const results = ['brake', 'steer', 'plain', 'stationary'].map(driveEastRam);
  assert(results.every(result => result.warned), 'each input sees the native ram warning');
  assert(Math.abs(results[0].releaseKmh) < 1 && Math.abs(results[3].releaseKmh) < 1,
    'the brake and stationary controls are at rest at release: ' + JSON.stringify(results));
  assert.equal(results[1].steerTicks, 15, 'full steering lasts a quarter of a second');
  assert.deepEqual(results.map(result => !!result.hit), [false, false, true, true],
    'braking and steering clear a ram, while a straight drive and a stationary car are charged: ' + JSON.stringify(results));
  for (const result of results.filter(result => result.hit)) {
    assert(result.hit.delay <= 1 && Math.abs(result.hit.heat - 90) < .02,
      'an armed native hit lands inside the attack window and costs the configured heat');
  }
}


{
  const result = driveEastRam('late-brake');
  assert(result.warned && Math.abs(result.hornKmh - 61) < 2, 'seed 1 warns near 61 km/h: ' + JSON.stringify(result));
  assert.equal(result.answerTick, 50, 'the seed 1 brake starts 0.833 seconds after the horn');
  assert(Math.abs(result.releaseKmh) < result.hornKmh / 2, 'braking from tick 50 cuts speed by half before release');
  assert.equal(result.armedAtRelease, false, 'seed 1 spends its ram at release: ' + JSON.stringify(result));
  assert.equal(result.hit, undefined, 'seed 1 can brake late and drive on without a ram charge: ' + JSON.stringify(result));
}


{
  const {duel, state, worldJob, step, atStep, place} = combatFixture('cross-bridge', false, true, 6);
  const {tx, tz} = step.bridgeAsh;
  const heading = Math.atan2(tx, tz), exit = step.path.at(-1).position;
  worldJob.night1.ledger.feud = 'Raiding';
  place(state, exit, heading);
  stepWorldJob(duel, 0);
  atStep('east-home');
  const clear = {x: exit.x + tx * 245, z: exit.z + tz * 245};
  place(state, clear, heading);
  worldJob.night1.pot.lumps = 3;
  for (const [i, car] of state.opponents.entries()) {
    const side = i ? 1 : -1;
    place(car, {x: clear.x - tx * 6 + tz * side * 2, z: clear.z - tz * 6 - tx * side * 2}, heading);
    car.roadRider.approach = false;
  }
  const rams = [], overlap = [];
  let lastThree = state.stageTimeSec, collapsed = false;
  const stopListening = duel.onChange((_, event) => {
    const warning = event.night1RiderWarning;
    if (!warning) return;
    const other = state.opponents.find(car => car.arenaId !== warning.rider && car.roadRider.attack);
    if (other) overlap.push({warning, other: other.arenaId});
  });
  for (let tick = 0; tick < 1800; tick++) {
    duel.setInput({throttle: 0, brake: state.speedMph > .1 ? 1 : 0, steer: 0});
    duel.step(1 / 60);
    const now = state.stageTimeSec, attack = worldJob.night1EastAttack;
    if (attack?.kind === 'ram' && attack.at === now) rams.push(now);
    if (worldJob.night1.pot.lumps >= 3) lastThree = now;
    if (!worldJob.night1.pot.lumps && now - lastThree < 10) collapsed = true;
  }
  stopListening();
  assert(rams.length, 'the parked car meets at least one native ram');
  assert(!collapsed, 'the parked car never falls from three lumps to none in ten seconds');
  assert(rams.every((at, i) => i === 0 || at - rams[i - 1] >= 6 - 1e-9),
    'the parked car takes at most one ram every six seconds: ' + JSON.stringify(rams));
  assert.deepEqual(overlap, [], 'both riders cannot sound horns while the other attack is live');
}


function driveWarnedEastBolt(seed, hornKmh, brakeTick = Infinity) {
  const {duel, state, worldJob, step, atStep, place} = combatFixture('cross-bridge', false, true, seed);
  const {tx, tz} = step.bridgeAsh;
  const exit = step.path.at(-1).position;
  worldJob.night1.ledger.feud = 'Raiding';
  place(state, exit, Math.atan2(tx, tz));
  stepWorldJob(duel, 0);
  atStep('east-home');
  const heading = -4.008, start = {x: 3639.5, z: -74.3};
  const aheadX = Math.sin(heading), aheadZ = Math.cos(heading);
  const [shooter, rammer] = state.opponents;
  for (const car of state.opponents) car.roadRider.approach = false;
  place(state, start, heading);
  state.speedMph = hornKmh / 1.609344;
  place(shooter, {x: start.x - aheadX * 7, z: start.z - aheadZ * 7}, heading);
  place(rammer, {x: start.x - aheadX * 120, z: start.z - aheadZ * 120}, heading);
  rammer.weaponsDisabledUntil = 20;
  assert(fireWeapon(duel, 'crossbow', true, shooter), 'the East bolt sounds its native horn');
  const {aim, releaseAt} = shooter.roadRider.attack;
  const dt = 1 / 60;
  let fired, releaseKmh, heat, height = -Infinity;
  const listen = duel.onChange((_, event) => {
    if (event.weaponFired === 'crossbow' && event.actor === shooter && !fired) {
      fired = state.combat.projectiles.at(-1);
      releaseKmh = Math.abs(state.speedMph) * 1.609344;
    }
  });
  for (let tick = 0; tick < 270; tick++) {
    const before = worldJob.night1.pot;
    const now = state.stageTimeSec;
    if (fired && !state.combat.projectiles.includes(fired)) break;
    const driver = worldPose(duel, state);
    const brake = tick >= brakeTick && now < releaseAt - 1e-9;
    const bend = heading - driver.heading;
    duel.setInput({throttle: !brake && state.speedMph * 1.609344 < hornKmh ? 1 : 0,
      brake: brake ? 1 : 0, steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(bend), Math.cos(bend)) * 2.8))});
    if (releaseAt - now <= dt + 1e-9 && !fired) {
      // Put the real shooter on a line that would cross this car on the way to the saved point.
      const dx = aim.x - driver.x, dz = aim.z - driver.z;
      const line = Math.hypot(dx, dz) > 6 ? Math.atan2(dx, dz) : heading;
      place(shooter, {x: driver.x - Math.sin(line) * 5.5, z: driver.z - Math.cos(line) * 5.5}, line);
    }
    duel.step(dt);
    if (fired) height = Math.max(height, fired.y);
    if (worldJob.night1EastAttack?.kind === 'bolt' && worldJob.night1EastAttack.at === state.stageTimeSec) {
      const after = worldJob.night1.pot;
      heat = (before.lumps - after.lumps) * 100 + before.ember - after.ember;
    }
  }
  listen();
  if (fired?.night1Overflight && seed === 3) {
    assertBrakeLineForTwoSeconds(duel, state, 'You braked in time and the bolt went over the car.');
    const scene = createCombatScene();
    try {
      scene.update(duel);
      const trail = scene.group.getObjectByName('Night 1 brake bolt trail');
      assert(trail?.visible, 'the renderer draws the pale trail for the native bolt that has landed');
      const flight = fired.night1Overflight, path = trail.geometry.parameters.path;
      const muzzle = path.getPoint(0), apex = path.getPoint(.5), landing = path.getPoint(1);
      assert.deepEqual(muzzle.toArray(), [flight.fromX, flight.fromY, flight.fromZ]);
      assert(Math.abs(apex.y - ((flight.fromY + flight.y) / 2 + flight.lift / 4)) < 1e-9);
      assert.deepEqual(landing.toArray(), [fired.x, fired.y, fired.z]);
      const landedAt = state.stageTimeSec;
      state.stageTimeSec = landedAt + 2;
      try {
        scene.update(duel);
        assert.equal(trail.visible, false, 'the trail clears from the renderer');
      } finally {
        state.stageTimeSec = landedAt;
      }
    } finally {
      scene.dispose();
    }
  }
  if (brakeTick === Infinity) assert(!sampleBrakeLine(duel, state, 0).startsWith('You braked in time'),
    'a bolt that hits the ordinary driver earns no brake feedback');
  return {seed, hornKmh, brakeTick, fired, releaseKmh, heat, height, aim};
}

{
  for (const [seed, tick] of [[3, 65], [8, 57]]) {
    const result = driveWarnedEastBolt(seed, 95, tick);
    assert(result.fired && result.releaseKmh < 47.5, 'the real brake cuts release speed in half');
    assert.equal(result.heat, undefined, 'the warned bolt cannot charge the braking driver in seed ' + seed);
    assert(result.height > result.aim.y + 1, 'the bolt is flown over the car');
    assert(Math.hypot(result.fired.x - result.aim.x, result.fired.z - result.aim.z) < .01,
      'the lofted shot comes down at the saved point');
  }
  for (const hornKmh of [95, 0]) {
    const result = driveWarnedEastBolt(3, hornKmh);
    assert(result.fired && Math.abs(result.releaseKmh - hornKmh) < 4, 'the straight or still driver keeps the horn speed');
    assert(Math.abs(result.heat - NIGHT_1_ROAD_RISK.pursuit.easyBoltHeat) < .02,
      'the ordinary warned bolt still hits the straight or still driver: ' + JSON.stringify(result));
  }
}

function drivePastSpentShooter(seed, lead, side, speedKmh = 0) {
  const {duel, state, worldJob, step, atStep, place} = combatFixture('cross-bridge', false, true, seed);
  const {tx, tz} = step.bridgeAsh;
  const heading = Math.atan2(tx, tz), exit = step.path.at(-1).position;
  worldJob.night1.ledger.feud = 'Raiding';
  place(state, exit, heading);
  stepWorldJob(duel, 0);
  atStep('east-home');
  const clear = {x: 3698, z: -119}, roadHeading = -4.14;
  const x = Math.sin(roadHeading), z = Math.cos(roadHeading);
  const fromCar = (ahead, side) => ({x: clear.x + x * ahead + z * side, z: clear.z + z * ahead - x * side});
  const [shooter, rammer] = state.opponents;
  for (const car of state.opponents) car.roadRider.approach = false;
  place(state, clear, roadHeading);
  state.speedMph = 57 / 1.609344;
  place(shooter, fromCar(-5, -3), roadHeading);
  place(rammer, fromCar(-120, 0), roadHeading);
  assert(fireWeapon(duel, 'crossbow', true, shooter), 'a native bolt saves the moving driver’s aim');
  const releaseAt = shooter.roadRider.attack.releaseAt;

  // The driver has stopped. The shooter is ahead and wants to turn back for his station.
  state.speedMph = 0;
  place(shooter, fromCar(lead, side), roadHeading - .15);
  shooter.speedMph = 67 / 1.609344;
  state.stageTimeSec = releaseAt;
  state.combat.aiTimer = 20;
  stepCombatAI(duel, 1 / 60);
  if (speedKmh) {
    // Seed 10 held road pace. The shooter turned across the lane after its rest ended.
    for (let tick = 0; shooter.roadRider.attack && tick < 240; tick++) {
      state.stageTimeSec += 1 / 60;
      stepProjectiles(duel, 1 / 60);
      stepCombatAI(duel, 1 / 60);
    }
    assert(shooter.roadRider.restUntil, 'the shooter completed its native attack');
    state.stageTimeSec = shooter.roadRider.restUntil;
    state.combat.aiTimer = 20;
    place(state, clear, roadHeading);
    place(shooter, fromCar(lead, side), roadHeading);
    state.speedMph = speedKmh / 1.609344;
    shooter.speedMph = state.speedMph;
  }
  const pass = worldJobPilotGoal(duel, shooter, 1 / 60);
  assert.equal(pass.fixedLine, true, 'seed ' + seed + ' shooter continues past the car before turning back');
  let touched = false;
  for (let tick = 0; tick < 120; tick++) {
    const road = worldPose(duel, state);
    const bend = roadHeading - road.heading;
    const speed = state.speedMph * 1.609344;
    duel.setInput({throttle: !speedKmh || speed < speedKmh ? 1 : 0, brake: speedKmh && speed > speedKmh + .8 ? 1 : 0,
      steer: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(bend), Math.cos(bend)) * 2.8))});
    duel.step(1 / 60);
    touched ||= duel._combatRamIncidents.has('-1:0');
  }
  assert.equal(touched, false, 'seed ' + seed + ' shooter does not touch the restarting car');
}

// Seed 6 turned 12 m ahead. Seed 8 began the same turn about 27 m ahead.
drivePastSpentShooter(6, 12, -11);
drivePastSpentShooter(8, 27, -11.6);
drivePastSpentShooter(10, 21.5, -11.6, 95);

function eastRamFixture() {
  const {duel, state, worldJob, step, place, atStep} = combatFixture('cross-bridge');
  worldJob.night1.ledger.feud = 'Raiding';
  const {tx, tz} = step.bridgeAsh;
  const exit = step.path.at(-1).position;
  place(state, exit, Math.atan2(tx, tz));
  stepWorldJob(duel, 0);
  const [, rider] = state.opponents;
  rider.roadRider.approach = false;
  atStep('east-home');
  const clear = {x: exit.x + tx * 245, z: exit.z + tz * 245};
  const heading = Math.atan2(tx, tz);
  place(state, clear, heading);
  place(rider, {x: clear.x - tx * 3 + tz * 3, z: clear.z - tz * 3 - tx * 3}, heading);
  worldJobPilotGoal(duel, rider, 1 / 60);
  const releaseAt = rider.roadRider.attack.releaseAt;
  function touchAt(seconds, kmh = 0) {
    state.stageTimeSec = seconds;
    place(state, clear, heading);
    state.speedMph = kmh / 1.609344;
    place(rider, {x: clear.x + tx * 3, z: clear.z + tz * 3}, heading + Math.PI);
    for (const actor of [rider, state]) Object.assign(actor, {knock: null, tumble: null, impactTimer: 0, invulnerableSec: 0});
    duel._combatRamIncidents.clear();
    rider.speedMph = 45;
    worldJobPilotGoal(duel, rider, 1 / 60);
    assert(duel._vehicleContact(state, rider, 'rival'), 'the native bumpers meet in both timings');
  }
  return {duel, state, worldJob, rider, releaseAt, touchAt};
}

{
  for (const offset of [-.001, 1]) {
    const ordinary = eastRamFixture();
    ordinary.touchAt(ordinary.releaseAt + offset, 84);
    assert.equal(ordinary.state.armor, ordinary.state.maxArmor, 'a touch outside the live ram window deals no attack damage');
    const contact = worldPose(ordinary.duel, ordinary.state), ground = scablandsDriveAt(contact.x, contact.z);
    const rough = ['river-bed', 'scab-plates'].includes(ground.id);
    const kmh = Math.abs(ordinary.state.speedMph) * 1.609344;
    const expected = coolNight1Pot(ordinary.worldJob.night1.pot, {kmh, lostKmh: Math.max(0, 84 - kmh),
      safeKmh: rough ? Math.min(ground.safeKmh ?? Infinity, 45) : ground.safeKmh, difficulty: 'easy'}, 1 / 60);
    ordinary.worldJob.lastKmh = 84;
    stepWorldJob(ordinary.duel, 1 / 60);
    assert.equal(ordinary.worldJob.night1.pot.ember, expected.pot.ember, 'a real early or late bump uses the ordinary pot jolt');
  }

  const {duel, state, worldJob, rider, releaseAt, touchAt} = eastRamFixture();
  const armor = state.armor;
  touchAt(releaseAt);
  assert(state.armor < armor, 'the same native contact after the full tell deals rider armor damage');
  assert.equal(rider.roadRider.attack.hit, true, 'a landed ram spends its single warning');
  const heat = worldJob.night1.pot.ember;
  stepWorldJob(duel, 1 / 60);
  assert(Math.abs(heat - worldJob.night1.pot.ember - 90) < .02,
    'the actual armed ram takes its configured heat through the live pot caller');
}

{
  const {duel, state, worldJob, step, place} = combatFixture('cross-bridge', false, false);
  worldJob.night1.ledger.feud = 'Raiding';
  const exit = step.path.at(-1).position;
  const {tx, tz} = step.bridgeAsh;
  place(state, exit, Math.atan2(tx, tz));
  stepWorldJob(duel, 0);
  const [shooter, rammer] = state.opponents;
  for (const rider of [shooter, rammer]) rider.roadRider.approach = false;
  const pursuit = NIGHT_1_ROAD_RISK.pursuit;
  const range = pursuit.easyEastShotRange;
  function pilotedShot(metres) {
    place(shooter, {x: exit.x - tx * metres, z: exit.z - tz * metres}, Math.atan2(tx, tz));
    state.combat.aiTimer = 0;
    state.combat.aiTurn = 0;
    stepCombatAI(duel, 1 / 60);
    return shooter.roadRider.attack;
  }
  assert.equal(pilotedShot(range + 2), undefined, 'the East bolt stays quiet out of range with Arsenal off');
  assert.equal(pilotedShot(range - 2), undefined, 'the scheduled bolt waits for a real station beside the car');
  const gap = pursuit.slowAttackMetres - 1;
  updateRoadFight(duel, worldJob, 1.99);
  assert.equal(pilotedShot(gap), undefined, 'one moment short of two seconds still needs the ordinary station');
  state.speedMph = (pursuit.slowBelowKmh + 1) / 1.609344;
  updateRoadFight(duel, worldJob, 1 / 60);
  state.speedMph = 0;
  updateRoadFight(duel, worldJob, .1);
  assert.equal(pilotedShot(gap), undefined, 'speeding up breaks the two-second window');
  updateRoadFight(duel, worldJob, 1.91);
  assert.equal(pilotedShot(pursuit.slowAttackMetres + 1), undefined, 'a stopped car does not increase the range beyond 12 m');
  assert.equal(pilotedShot(gap)?.kind, 'crossbow', 'after two slow seconds the native AI warns just outside the station');
  delete shooter.roadRider.attack;
  place(rammer, {x: exit.x + tx * gap, z: exit.z + tz * gap}, Math.atan2(-tx, -tz));
  worldJobPilotGoal(duel, rammer, 1 / 60);
  assert.equal(rammer.roadRider.attack?.kind, 'ram', 'the stopped-car radius lets the native pilot warn from ahead');
  delete rammer.roadRider.attack;
  const bolt = pilotedShot(NIGHT_1_ROAD_RISK.pursuit.stationMetres - 1);
  assert.equal(bolt?.kind, 'crossbow', 'the scheduled attack warns for the armed crossbow with Arsenal off');
  assert.equal(state.combat.projectiles.length, 0);
  state.stageTimeSec = bolt.releaseAt;
  stepCombatAI(duel, 1 / 60);
  assert.equal(state.combat.projectiles.length, 1);
}

{
  const {step} = combatFixture('east-home');
  const view = {difficulty: 'easy', hitKmh: 200, severeHit: true};
  const ordinary = stepNight1Drive(step, {}, view, 1 / 60);
  const quiet = stepNight1Drive(step, {}, {difficulty: 'easy'}, 1 / 60);
  const touch = {difficulty: 'easy', speedKmh: 27, hitKmh: 57};
  const eastTouch = stepNight1Drive(step, {}, {...touch, night1EastPursuit: true}, 1 / 60);
  assert.deepEqual(eastTouch.state.pot, stepNight1Drive(step, {}, touch, 1 / 60).state.pot,
    'an unwarned East touch costs the ordinary Night 1 jolt even while a rider chases');
  assert.equal(NIGHT_1_ROAD_RISK.pursuit.easyRamHeat, 90);
  assert.equal(NIGHT_1_ROAD_RISK.pursuit.easyBoltHeat, 60);
  for (const attack of ['ram', 'bolt']) {
    const landed = stepNight1Drive(step, {}, {...view, night1EastRiderHit: attack}, 1 / 60);
    const heat = quiet.state.pot.ember - landed.state.pot.ember;
    assert(heat <= 90, 'a warned Easy East attack can take at most ninety heat');
    assert.equal(landed.state.pot.lumps, 6, 'one capped hit cannot take two lumps');
    const expected = attack === 'ram' ? 90 : 60;
    assert(Math.abs(heat - expected) < 1e-8, 'each landed Easy East attack uses its own heat');
  }
  const starting = {pot: {...freshNight1Pot(), ember: 10}};
  const lost = stepNight1Drive(step, starting,
    {...view, night1RiderHit: true, night1EastRiderHit: 'ram'}, 1 / 60);
  assert.equal(lost.state.pot.lumps, 5, 'a landed Easy East attack can take only one lump');
  assert.match(lost.events.find(event => event.type === 'night1LumpLost')?.text, /A rider/);
  assert.equal(ordinary.state.pot.lumps, 5, 'a hit outside the East pursuit keeps its existing rule');

  const heatAfter = (difficulty, hitKmh, attack) => {
    const {state: {pot}} = stepNight1Drive(step, {}, {difficulty, hitKmh, night1EastRiderHit: attack}, 1 / 60);
    return (pot.lumps - 1) * 100 + pot.ember;
  };
  const hardBoltLoss = heatAfter('hard', 0) - heatAfter('hard', 80, 'bolt');
  assert(Math.abs(hardBoltLoss - NIGHT_1_ROAD_RISK.pursuit.hardBoltHeatCap) < 1e-8,
    'a landed Hard East bolt caps the heat taken from its speed loss');
  assert.equal(heatAfter('hard', 0, 'bolt'), heatAfter('hard', 0), 'the Hard cap does not create a heat charge');
  assert.equal(heatAfter('hard', 80, 'ram'), heatAfter('hard', 80), 'a Hard ram keeps its existing heat rule');
  assert.equal(heatAfter('medium', 80, 'bolt'), heatAfter('medium', 80), 'a Medium bolt keeps its existing heat rule');
}

{
  const {duel, state, step, worldJob, place, atStep} = combatFixture('wash-road');
  const {wash} = NIGHT_1_ROAD_RISK;
  assert.equal(worldHudModel({worldJob, player: step.washDanger.sand}).line,
    'There is soft sand ahead. Keep your speed under 65 km/h.');
  place(state, step.washDanger.sand);
  state.speedMph = (wash.bogAbove + 4) / 1.609344;
  const inSand = stepNight1Drive(step, {}, {carPosition: step.washDanger.sand, speedKmh: wash.bogAbove + 4,
    groundRegion: 'river-bed', softGround: true, difficulty: 'easy'}, 1 / 60);
  assert.equal(inSand.state.bogSeconds, wash.bogSeconds);
  assert(inSand.events.some(event => event.cue === 'world.ground.river-soft'));
  worldJob.job.stepState = inSand.state;
  prepareWorldJobControls(duel);
  assert(state.speedMph * 1.609344 > wash.crawlKmh, 'entering sand does not drop speed in one frame');
  worldJob.job.stepState.bogSeconds -= wash.slowSeconds;
  prepareWorldJobControls(duel);
  assert(state.speedMph * 1.609344 <= wash.crawlKmh);
  const inSandView = {carPosition: step.washDanger.sand, speedKmh: wash.bogAbove + 4,
    groundRegion: 'river-bed', softGround: true, difficulty: 'easy'};
  const free = stepNight1Drive(step, inSand.state, inSandView, wash.bogSeconds);
  assert.equal(free.state.bogSeconds, 0);
  const pastSand = {x: step.washDanger.sand.x + step.washDanger.sandExit.x * 100,
    z: step.washDanger.sand.z + step.washDanger.sandExit.z * 100};
  assert.doesNotMatch(worldHudModel({worldJob, player: pastSand}).line, /There is soft sand ahead/);
  const noBog = stepNight1Drive({...step, washDanger: null}, {}, inSandView, 1 / 60);
  assert.equal(noBog.state.pot.ember - inSand.state.pot.ember, wash.easyBogHeat);
  const stillInside = stepNight1Drive(step, free.state, inSandView, 1 / 60);
  assert.equal(stillInside.state.bogSeconds, 0, 'Easy cannot bog twice in one crossing');
  atStep('wash-road');
  worldJob.night1.route = 'wash';
  place(state, {x: 2676, z: 2262}); // The stones on the near side of the real bend.
  state.speedMph = (wash.dustAbove + 4) / 1.609344;
  stepWorldJob(duel, wash.dustSeconds / 2);
  assert.equal(worldJob.night1.ledger.feud, 'Watching');
  stepWorldJob(duel, wash.dustSeconds / 2);
  assert.equal(worldJob.night1.ledger.feud, 'Raiding');
  assert.equal(worldJob.job.events.filter(event => event.type === 'night1Danger' && /saw you/.test(event.text)).length, 1);
  stepWorldJob(duel, wash.dustSeconds);
  assert(!worldJob.job.events.some(event => event.type === 'night1ScoutSaw'), 'the scout sees the pot once');
  const camp = atStep('wash-home');
  place(state, camp.path[0].position);
  stepWorldJob(duel, 0);
  assert.equal(state.opponents.length, 2, 'the sighting brings two real riders at the camp');
  assert(state.opponents.every(car => car.roadRider.shotRange === 42), 'the Wash keeps its existing Easy shot range');
}

// NIGHT-1-WASH-LOOK: the drawn soft sand covers every place the rule bogs a car on, and its ragged border reaches no
// more than WASH_SAND_REACH.far past the rule's edge. Read as the drawing reads it, across the sheet's triangles.
{
  const danger = night1Job(29).steps.find(step => step.washDanger).washDanger, {sandRadius} = NIGHT_1_ROAD_RISK.wash;
  const wash = createNight1Wash(danger, scablandsSurfaceHeightAt);
  assert.equal(wash.sheet.name, 'Night 1 Wash soft sand');
  let soft = 0;
  for (let dz = -sandRadius - 8; dz <= sandRadius + 8; dz += .9) for (let dx = -sandRadius - 8; dx <= sandRadius + 8; dx += .97) {
    const x = danger.sand.x + dx, z = danger.sand.z + dz, ground = scablandsDriveAt(x, z);
    // The rule's own test (stepNight1Drive): soft ground, or the river bed within the sand's radius.
    const bogs = ground.soft || ground.id === 'river-bed' && Math.hypot(dx, dz) <= sandRadius;
    const drawn = wash.marginAt(x, z);
    if (bogs) {
      soft++;
      assert(drawn !== null && drawn + WASH_SAND_REACH.near >= 0, `the rule's sand at ${dx.toFixed(1)}, ${dz.toFixed(1)} is drawn`);
    }
    if (drawn !== null && drawn + WASH_SAND_REACH.far >= 0)
      assert(wash.margin(x, z) >= -WASH_SAND_REACH.far - .5, `sand drawn ${dx.toFixed(1)}, ${dz.toFixed(1)} lies near the rule's edge`);
  }
  assert(soft > 10000, 'the Wash has soft sand to draw');
  const wreck = wash.wreck.position;
  assert(wash.margin(wreck.x, wreck.z) > 2, 'the half-buried wreck lies in the sand');
  wash.dispose();
}

{
  const {duel, state, step, worldJob, place, atStep} = combatFixture('bone-home');
  const passage = step.scavengers, tune = NIGHT_1_ROAD_RISK.boneyard;
  const along = (forward, across = 0) => ({x: passage.x + passage.tx * forward + passage.tz * across,
    z: passage.z + passage.tz * forward - passage.tx * across});
  const driveAt = (point, speed) => {
    place(state, point, Math.atan2(passage.tx, passage.tz));
    state.speedMph = speed / 1.609344;
  };
  // A metre either side of the sheet's range, read from the tune: it was 61 m and 59 m for a range of 60, and
  // WASH-SAND-SEEN-ALWAYS moved the range to 65 (rule 18).
  driveAt(along(-(tune.range + 1)), 75);
  stepWorldJob(duel, 1 / 60);
  assert.equal(worldJob.night1.wreckSheet, undefined, 'the door is still beside the road out of range');
  const start = along(-(tune.range - 1));
  driveAt(start, 75);
  stepWorldJob(duel, 1 / 60);
  const zone = state.raids.zones.find(zone => zone.night1Scavengers);
  assert.equal(zone.raiders.length, 3, 'two scavengers drag the door and one waits beside it');
  assert.match(worldHudModel({worldJob, player: start}).line, /go round it on the right/);
  stepWorldJob(duel, tune.dragSeconds);
  assert.equal(worldJob.night1.wreckSheet.progress, 1);
  driveAt(along(0, -3.4), 75);
  stepWorldJob(duel, 1 / 60);
  assert.equal(worldJob.night1.wreckSheet.hit, false, 'the gap on the right clears the car');
  driveAt(along(0), 75);
  stepWorldJob(duel, 1 / 60);
  assert.equal(worldJob.night1.wreckSheet.hit, true, 'the middle of the road hits the door');
  assert.equal(state.speedMph * 1.609344, tune.knockKmh);
  assert(worldJob.night1.pot.ember < 75, 'the knock uses the pot jolt rule and the grab shakes eight more heat');
  const guard = zone.raiders[2];
  assert(guard.grabTime > 0 && !zone.raiders[0].grabTime && !zone.raiders[1].grabTime);
  stepWorldJob(duel, .5);
  assert.equal(worldJob.night1.pot.lumps, 6, 'half a second of hands on the car does not cost a lump');
  stepWorldJob(duel, .5);
  assert.equal(worldJob.night1.pot.lumps, 6, 'the warning still leaves time to read and swerve after a second');
  stepWorldJob(duel, 1);
  assert.equal(worldJob.night1.pot.lumps, 5, 'the waiting scavenger takes one lump after two seconds');
  assert.match(worldHudModel({worldJob, player: passage}).line, /A scavenger took a lump/);
  stepWorldJob(duel, 1 / 60);
  assert.equal(worldJob.night1.pot.lumps, 5, 'the scavenger takes one lump at most');
  state.stageTimeSec += 3.1;
  stepWorldJob(duel, 1 / 60);
  assert.doesNotMatch(worldHudModel({worldJob, player: passage}).line, /took a lump/);
  const diner = atStep('boneyard-road').dinerStop;
  assert.equal(worldHudModel({worldJob, player: {...diner, x: diner.x + 149}}).line, "Stop beside Dot's diner.");
  assert.notEqual(worldHudModel({worldJob, player: {...diner, x: diner.x + 151}}).line, "Stop beside Dot's diner.");
}

{
  const {duel,state,step,worldJob,place}=combatFixture('bone-home',true);
  const door=step.scavengers, dt=1/60;
  place(state,{x:door.x-door.tx*58,z:door.z-door.tz*58});
  stepWorldJob(duel,NIGHT_1_ROAD_RISK.boneyard.dragSeconds);
  place(state,door);
  stepWorldJob(duel,dt);
  const guard=state.raids.zones.find(zone=>zone.night1Scavengers).raiders[2];
  place(state,guard);
  stepWorldJob(duel,dt);
  assert(guard.grabTime>0);
  const hp=guard.health, lumps=worldJob.night1.pot.lumps;
  const until=stunActor(duel,guard);
  for(const elapsed of [0,1,2,2.999]) {
    state.stageTimeSec=until-3+elapsed;
    stepWorldJob(duel,.75);
    assert.equal(guard.grabTime,0); assert.equal(guard.health,hp);
    assert.equal(worldJob.night1.pot.lumps,lumps);
  }
  state.stageTimeSec=until;
  stepWorldJob(duel,dt);
  assert(guard.grabTime>0); assert.equal(guard.health,hp);
}

// Use the same signed steering input that the game's left and right controls send.
function drivePastNight1Door(sideFromLine) {
  const {duel, state, step, worldJob, place} = combatFixture('bone-home');
  const passage = step.scavengers, heading = Math.atan2(passage.tx, passage.tz);
  const along = distance => ({x: passage.x + passage.tx * distance, z: passage.z + passage.tz * distance});
  place(state, along(-58), heading);
  stepWorldJob(duel, NIGHT_1_ROAD_RISK.boneyard.dragSeconds);
  const line = worldHudFrameModel(duel, state, {}).line;
  const named = /go round it on the (left|right)/.exec(line)?.[1];
  assert(named, 'the actual top line tells the driver which side is open');
  const side = sideFromLine ? named : named === 'left' ? 'right' : 'left';
  const steer = side === 'left' ? -1 : 1;

  place(state, along(-15), heading);
  state.speedMph = 55 / 1.609344;
  const coords = point => ({forward: (point.x - passage.x) * passage.tx + (point.z - passage.z) * passage.tz,
    across: (point.x - passage.x) * passage.tz - (point.z - passage.z) * passage.tx});
  let near = coords(worldPose(duel, state));
  for (let frame = 0; frame < 180 && near.forward < 4 && !worldJob.night1.wreckSheet.hit; frame++) {
    duel.setInput({throttle: 0, brake: 0, steer: frame < 6 ? steer : 0, boost: false});
    duel.step(1 / 60);
    near = coords(worldPose(duel, state));
  }
  assert(near.forward >= 4 || worldJob.night1.wreckSheet.hit, 'the car reaches the door');
  assert.equal(Math.sign(near.across), -steer, 'the real steering input moves toward the selected side');
  return {hit: worldJob.night1.wreckSheet.hit, side, across: near.across};
}
const namedDoorSide = drivePastNight1Door(true);
const otherDoorSide = drivePastNight1Door(false);
assert(!namedDoorSide.hit && otherDoorSide.hit,
  'the side named by the HUD must clear the door, and the other side must hit it: ' +
    JSON.stringify({namedDoorSide, otherDoorSide}));

for (const [id, expected] of [['cross-bridge', 50], ['escape-bridge', 35]]) {
  const {step} = combatFixture(id);
  const {x, z} = step.bridgeAsh.gaps[0];
  const here = {x, z, y: scablandsSurfaceHeightAt(x, z)};
  assert(onNight1Bridge(step, here));
  const view = {carPosition: here, difficulty: 'medium'};
  const dt = step.bridgeAsh.warningSeconds;
  const sheltered = stepNight1Drive({...step, bridgeAsh: null, bridge: false}, {}, view, dt);
  const exposed = stepNight1Drive(step, {}, view, dt);
  assert.equal(sheltered.state.pot.ember - exposed.state.pot.ember, expected, id + ' Medium ash loss');
}

for (const weapon of ['crossbow', 'mortar', 'rockets', 'bomb']) {
  const {duel, state, step, place} = combatFixture('bone-home');
  const start = {...step.scavengers, x: step.scavengers.x - step.scavengers.tx * 40,
    z: step.scavengers.z - step.scavengers.tz * 40};
  place(state, start);
  stepWorldJob(duel, 1 / 60);
  const [raider, ...others] = state.raids.zones.find(zone => zone.night1Scavengers).raiders;
  // This is a single-target weapon check. Another scavenger must not intercept
  // the shot before it reaches the target whose health the assertion watches.
  for (const other of others) Object.assign(other, {knockedDown: true, health: 0});
  const at = worldPose(duel, state);
  const x = at.x + 24 * Math.sin(at.heading), z = at.z + 24 * Math.cos(at.heading);
  Object.assign(raider, {x, z, y: scablandsSurfaceHeightAt(x, z)});
  // The mortar and bolt use course heading plus heading error for this aim.
  const health = raider.health;
  assert(duel.fireWeapon(weapon), weapon + ' launches with a scavenger ahead');
  if (weapon === 'bomb') {
    // Put the live bomb just above the actual ground beside the target.
    // The game still resolves the ground impact and the splash damage.
    Object.assign(state.combat.projectiles[0], {x: x + 1, y: raider.y + .1, z, vx: 0, vy: -8, vz: 0});
  }
  for (let i = 0; i < 180 && raider.health === health; i++) {
    stepProjectiles(duel, 1 / 60);
    stepMortars(duel, 1 / 60);
  }
  assert(raider.health < health, weapon + ' damages a scavenger on Scablands ground');
}

{
  const {duel, state, place} = combatFixture('east-home');
  place(state, NIGHT_1_SITES.home.position);
  state.crewId = 'rook';
  const calls = [];
  const audio = new EngineAudio({flags: {enabled: () => true}});
  audio.context = {state: 'running', currentTime: 1};
  audio.cueBuffers['crew.rook.callout'] = {duration: 3};
  audio._syncMixer = () => {};
  audio._playCue = id => {calls.push(id); return null;};
  duel.onChange((next, event) => { if (event.weaponFired) audio.event(event, next, duel.course); });
  assert(duel.fireWeapon('crossbow'));
  assert.deepEqual(calls, ['weapon.crossbow.fire']);
  assert.equal(readFightSubtitle(state), null, 'the shot at Tin Town does not open a crew caption');
}
console.log('PASS Night 1 combat: native shots, bridge hazards, pursuit, road risks and isolated fire cue.');

{
  const w = world();
  const road = w.job.steps.find(step => step.id === 'wash-home');
  const fire = road.braziers[0].position;
  const outside = {...fire, x: fire.x - EMBER_SCOOP.radius - .1};
  const stopped = {carPosition: fire, speedKmh: 0};
  w.job.stepIndex = w.job.steps.indexOf(road);
  enterNight1(w);
  const fullHud = worldHudModel({worldJob: w, player: fire});
  assert.equal(fullHud.line, 'Carry the fire to Tin Town.');
  const look = createNight1Look(async () => { throw Error('No asset needed for the circle'); }, () => 0);
  const circle = look.group.getObjectByName('Night 1 brazier stop circle');
  look.update(w, {}, {...fire, x: fire.x - 61}, 0);
  assert.equal(circle.visible, false);
  look.update(w, {}, outside, 0);
  assert.equal(circle.visible, true);
  const vertex = circle.geometry.attributes.position;
  const outerRadius = Math.max(...Array.from({length: vertex.count}, (_, i) =>
    Math.hypot(vertex.getX(i) - fire.x, vertex.getZ(i) - fire.z)));
  assert(Math.abs(outerRadius - EMBER_SCOOP.radius) < .001);
  const first = stepNight1Drive(road, {pot: {...freshNight1Pot(), ember: 60}}, stopped, 3);
  assert.equal(first.state.pot.ember, 100);
  assert(first.events.some(event => event.type === 'emberRelit'));
  const lingering = stepNight1Drive(road, first.state, stopped, 7);
  assert.equal(lingering.state.stuckSeconds, 0);
  assert(!lingering.events.some(event => event.type === 'emberRelit'));
  const left = stepNight1Drive(road, lingering.state, {carPosition: outside}, 1);
  const again = stepNight1Drive(road, left.state, stopped, 3);
  assert.equal(again.state.pot.ember, 100);
  assert(again.events.some(event => event.type === 'emberRelit'));
  const reserve = w.job.steps.find(step => step.id === 'reserve-home');
  const reserveScoop = stepNight1Drive(reserve, {pot: {...freshNight1Pot(), lumps: 1, ember: 60}}, stopped, 3);
  assert.equal(reserveScoop.state.pot.ember, 100, 'the lit reserve lump can take dust too');
  look.update(w, {}, {...fire, x: fire.x - 61}, 0);
  assert.equal(circle.visible, false);
  look.dispose();
}

{
  const w = world();
  for (const [index, step] of w.job.steps.entries()) {
    w.job.stepIndex = index;
    const inHands = ['walk-bridge-home', 'walk-hearth', 'hearth', 'tip-hearth'].includes(step.id);
    const deposited = index > w.job.steps.findIndex(item => item.id === 'tip-hearth');
    assert.equal(night1Carry(w)?.tool === 'ember-pot', inHands, step.id);
    assert.equal(Boolean(night1CarPot(w, true)), !inHands && !deposited, step.id);
  }
  const road = w.job.steps.find(step => step.id === 'wash-home');
  w.job.stepIndex = w.job.steps.indexOf(road);
  enterNight1(w);
  const far = road.path[0].position;
  tick(w, {onFoot: true, player: {position: road.townGate.position}, carPosition: far});
  assert.equal(w.job.steps[w.job.stepIndex].id, 'walk-hearth');
  assert.equal(night1Carry(w).tool, 'ember-pot');
  assert.equal(w.night1.pot.lumps, 6);
}

{
  const duel = new Duel({featureFlags: {'hidden-road': true, 'story-choices': true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', opponents: [], job: night1Job(29)}));
  const state = duel.state, w = state.arena.worldJob;
  w.job.stepIndex = w.job.steps.findIndex(step => step.id === 'return-yard');
  const returning = w.job.steps[w.job.stepIndex];
  enterNight1(w, NIGHT_1_SITES.home.position);
  w.night1.pot = returning.pot = {...freshNight1Pot(), lumps: 0, ember: 0, out: true};
  const marker = returning.path[5].position;
  const at = duel.course.nearest(marker.x, marker.z);
  Object.assign(state, {s: at.s, lateral: at.lateral, groundHeight: marker.y,
    speedMph: 0, countdown: 0, status: 'racing'});
  stepWorldJob(duel, 6.1);
  assert(w.job.stepState.index >= 6, 'a later marker makes up the missed ones');
  assert(w.marker, 'the current route marker remains available to the game');
  assert(!state.arena.markers.some(item => item.id === 'world-job-marker'), 'the route marker is never drawn as a ring');
  assert.match(worldHudModel({worldJob: w, player: marker}).line, /Press R/);
  const expected = night1Recovery(returning, w.job.stepState);
  App.prototype._inputAction.call({duel}, 'deep-ping');
  const recovered = duel.course.worldAt(state.s, state.lateral);
  assert(Math.hypot(recovered.x - expected.x, recovered.z - expected.z) < .1);
  assert.equal(w.job.stepState.stuckSeconds, 0);
  const cinder = returning.yardArrival.position;
  assert(stepNight1Drive(returning, {index: 0}, {carPosition: cinder}, 0).complete);
  const oven = NIGHT_1_SITES.oven.position;
  for (const [id, at] of [['dot-oven', oven], ['dot-diner-door', NIGHT_1_SITES.dinerDoor]]) {
    const solid = w.solidGrid.near(at.x, at.z - 3, at.x, at.z + 3, 1).find(item => item.id === id);
    assert(solid, id + ' keeps its original car collision');
    assert(!w.solidGrid.walking.near(at.x, at.z - 3, at.x, at.z + 3, 1).some(item => item.id === id),
      id + ' has been replaced for walkers by cells from the drawing');
  }
}
