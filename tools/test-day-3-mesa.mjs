import assert from 'node:assert/strict';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {EMBER_JOBS} from '../src/story/ember-save.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {settleOpenWorld} from '../src/world/open/open-save.js';
import {keepRoutine, routineFor} from '../src/world/open/routine-run-rule.js';
import {applyChoice, createLedger} from '../src/story/ledger.js';
import {bankStoryOpenWorld, beginLedger, savedLedger} from '../src/story/ledger-save.js';
import {newWorld} from '../src/world/open/open-record.js';
import {outingAvailable} from '../src/world/open/day-rule.js';
import {chooseDay3, createDay3} from '../src/world/jobs/day-3-rule.js';
import {finishDay3} from '../src/world/jobs/day-3-close.js';
import {day3Job} from '../src/world/jobs/day-3.js';
import {answerMesaRadio, createMesaGround, mesaFinisher, mesaLesson, mesaRadioAnswers, mesaRescueEffects,
  mesaStart, mesaStartedEffects, mesaTrouble, pendingMesaAnswer, settleMesaAtDusk, stepMesaBore} from '../src/world/jobs/day-3-mesa-rule.js';
import {stepMesaRadio} from '../src/world/jobs/day-3-mesa.js';
import {fieldBattleJob, gasRunJob, gasRunLength} from '../src/world/jobs/gas-run.js';
import {borerHasFace} from '../src/machines/borer.js';
import {createGroundTunnels} from '../src/world/ground-tunnels.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {pathLength, sampleLine} from '../src/world/scablands-ways.js';
import {stepMover} from '../src/world/scablands-movers.js';

const lesson = {errorM: .28, stallsPer100M: 5, pace: .8};
const change = (ledger, id, effects) => applyChoice(ledger, {id, effects}).ledger;
const mark = id => ({type: 'mark', id});
const friend = {type: 'word', person: 'walkers', set: 'Friendly'};

function prepared(seed, facts = []) {
  const start = change(createLedger({seed, night: 3, embers: 2}), 'known', facts);
  return change(start, 'day-3/mesa-cut', mesaStartedEffects(start, lesson));
}

test('the fixed face accepts the real cutter and Easy trains the first 40 metres', () => {
  const ground = createMesaGround(37);
  let state = mesaStart(ground), result;
  assert(borerHasFace(ground, state.borer, state.borer.heading));
  assert.equal(state.survey.distanceM, 120);
  for (let tick = 0; tick < 11000 && !result?.complete; tick++) {
    result = stepMesaBore(null, state, {boringGround: ground, difficulty: 'easy',
      controls: {forward: tick < 240 ? 1 : 0, keyboardLever: true}}, 1 / 120);
    state = result.state;
  }
  assert(result.complete);
  assert(Math.abs(state.borer.distanceM - 40) < .01);
  assert.equal(state.borer.stallCount, 0);
  assert(ground.drawingChunks().length > 0);
  assert(result.events.some(event => event.type === 'mesaLesson' && event.lesson.pace > 0));
});

test('the three finishers, kiln bill and opening evening come from the ledger', () => {
  const world = newWorld({seed: 37, night: 3, embers: 2});
  assert(day3Job(world.seed, {world}).steps[0].scene.choices.some(choice => choice.id === 'mesa'));
  const solo = prepared(37), hesp = prepared(37, [friend]), dace = prepared(37, [friend, mark('dace-kept-watch')]);
  assert.deepEqual([mesaFinisher(solo), mesaFinisher(hesp), mesaFinisher(dace)], ['player', 'hesp', 'dace']);
  assert(hesp.marks.includes('borer-apprentice/hesp'));
  assert(dace.marks.includes('borer-apprentice/dace'));
  assert.deepEqual(mesaLesson(dace), lesson);
  assert.deepEqual(prepared(37, [friend, mark('dace-kept-watch')]), dace);
  const close = ledger => finishDay3(chooseDay3(createDay3({...world, ledger}), 'mesa'), {gas: 0});
  const closeSolo = close(solo);
  assert.equal(closeSolo.ledger.stocks.embers, 1);
  assert.equal(closeSolo.ledger.night, 4);
  assert(!outingAvailable(closeSolo.world));
  assert(outingAvailable(close(dace).world));
  assert(!closeSolo.ledger.marks.includes('tunnel-open'));
  assert(!bankStoryOpenWorld(closeSolo.world, {storyChoices: true}).ledger.marks.includes('tunnel-open'));
  assert(bankStoryOpenWorld(closeSolo.world, {storyChoices: true, mesaEnabled: true}).ledger.marks.includes('tunnel-open'));
});

test('the cut is found repeatably, and each radio answer pays its own price', () => {
  const night = seed => ({...prepared(seed, [friend, mark('dace-kept-watch'), mark('scout-escaped'),
    {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch owed.'}]), night: 4});
  const pool = Array.from({length: 80}, (_, seed) => night(seed));
  const found = pool.find(ledger => mesaTrouble(ledger));
  assert(found && pool.some(ledger => !mesaTrouble(ledger)));
  assert.equal(mesaTrouble(night(found.seed)), 'dace');
  assert.deepEqual(mesaRadioAnswers(found), ['go-now', 'send-friends', 'cut-out']);
  const go = answerMesaRadio(found, 'go-now');
  assert(go.mossAlone);
  const onTheRoad = change(found, 'radio/go', go.effects);
  assert(!mesaRadioAnswers(onTheRoad).length);
  assert(settleMesaAtDusk(change(onTheRoad, 'radio/reached', mesaRescueEffects(onTheRoad))).marks.includes('tunnel-open'));
  const sent = change(found, 'radio/send', answerMesaRadio(found, 'send-friends').effects);
  assert(!sent.obligations.some(debt => debt.id === 'walkers-watch'));
  assert(settleMesaAtDusk(sent).marks.includes('tunnel-open'));
  assert(!answerMesaRadio({...found, obligations: []}, 'send-friends'));
  const damaged = {...found, marks: [{toString: null}, ...found.marks]};
  assert.deepEqual(answerMesaRadio(damaged, 'cut-out'), answerMesaRadio(found, 'cut-out'));
  const attempts = pool.filter(ledger => mesaTrouble(ledger)).map(ledger => {
    const effect = answerMesaRadio(ledger, 'cut-out').effects;
    assert.deepEqual(effect, answerMesaRadio(night(ledger.seed), 'cut-out').effects);
    return change(ledger, 'radio/cut', effect);
  });
  assert(attempts.some(row => settleMesaAtDusk(row).marks.includes('tunnel-open')));
  assert(attempts.some(row => row.marks.includes('mesa-apprentice-and-machine-taken') &&
    row.marks.includes('ash-men-know-tunnel') && !settleMesaAtDusk(row).marks.includes('tunnel-open')));
  const view = {featureFlags: {enabled: key => key === 'story-day-3'}};
  assert.equal(stepMesaRadio(null, {world: {ledger: found}, view, seconds: 10}), null);
  assert(stepMesaRadio(null, {world: {ledger: found}, view, seconds: 85}).requests[0].radio);
});

test('the ordinary Boneyard battle still loads its furnace without a Mesa crossing', () => {
  const battle = fieldBattleJob();
  assert.equal(battle.battle, true);
  assert(battle.steps[0].furnaceActor);
  assert.equal(battle.groundTunnels, undefined);
  assert.equal(battle.steps[0].mesaTunnel, undefined);
});

test('a later gas run uses a shorter driveable crossing with no raid in the tunnel', () => {
  for (const road of ['long', 'boneyard']) {
    const job = gasRunJob({road, feud: 3, mesaTunnel: true});
    const {path, ambushes} = job.steps[0];
    assert(pathLength(path.map(row => row.position)) < gasRunLength(road));
    const first = path.findIndex(row => row.id === 'mesa-approach'), last = path.findIndex(row => row.id === 'mesa-clear');
    // Bess obeys the grip limit every fixed step, including the last metre of approach.
    const points = sampleLine(path.slice(first, last + 1).map(row => row.position), .075);
    const start = points.shift();
    let truck = {...start, y: scablandsSurfaceHeightAt(start.x, start.z)}, inside = 0;
    const tunnels = createGroundTunnels(job.groundTunnels, {heightAt: scablandsSurfaceHeightAt});
    for (const destination of points) {
      truck = stepMover(truck, destination, {height: truck.y, radius: 1.3, tunnels});
      assert.equal(truck.blocked, false);
      if (tunnels.tubeAt(truck, truck.y, .1)) inside++;
    }
    assert(inside >= 1500 && tunnels.mouths.length === 2 && tunnels.startOpen && tunnels.endOpen);
    assert(ambushes.every(row => path.findIndex(point => point.position === row.place.position) > last));
  }
});

test('a delivered trip can still carry an outstanding radio reply after a refused delivery', () => {
  const saved = Array.from({length: 80}, (_, seed) => {
    const ledger = prepared(seed, [friend, mark('dace-kept-watch'), mark('scout-escaped'),
      {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'The Walkers owe a watch.'}]);
    return {...ledger, night: 4};
  }).find(mesaTrouble);
  assert(saved);
  assert.equal(mesaTrouble({...saved, feud: 'constructor'}), mesaTrouble({...saved, feud: 'Watching'}));
  const oldStorage = globalThis.localStorage, oldCancel = globalThis.cancelAnimationFrame;
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    const flags = new Set(['hidden-road', 'story-choices', 'story-day-3', 'story-everburn', 'scablands-runs']);
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const stock = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    const started = beginLedger(stock, {seed: saved.seed, night: 4, embers: 2}).profile;
    const full = {...started, story: {...started.story, ledger: {...saved, version: 1}, ember: {read: true, jobs: EMBER_JOBS, feud: 1}}};
    const complete = (profile, answer) => {
      const result = {winnerId: 'player'};
      const next = app._story.awardEmberResult({previous: profile, awardedProfile: profile, result, gasRun: true,
        state: {arena: {mode: 'world-job', worldJob: {}}}, runDefinition: {road: 'long'}, trip: {night: 4, passenger: null},
        job: {routineGasArrival: {load: 60, clean: true}, mesaRadioAnswer: answer}});
      return {next, result};
    };
    const loaded = worldForProfile(full);
    const duplicateWorld = keepRoutine(loaded, {...routineFor(loaded), handNight: 4, deliveredNight: 4, handRuns: 1});
    const duplicate = settleOpenWorld(full, duplicateWorld, {atStart: loaded}).profile;
    const duplicateResult = complete(duplicate, 'send-friends');
    assert.equal(duplicateResult.result.routineGas, undefined);
    assert.equal(routineFor(worldForProfile(duplicateResult.next)).handRuns, 1);
    assert.equal(pendingMesaAnswer(savedLedger(duplicateResult.next)).answer, 'send-friends');
    assert(savedLedger(duplicateResult.next).obligations.some(row => row.id === 'walkers-watch'));

    flags.delete('story-everburn');
    const refused = complete(full, 'send-friends');
    assert.equal(refused.result.routineGas, undefined);
    const restored = JSON.parse(JSON.stringify(refused.next));
    assert.equal(pendingMesaAnswer(savedLedger(restored)).answer, 'send-friends');
    assert(savedLedger(restored).obligations.some(row => row.id === 'walkers-watch'));
    flags.add('story-everburn');
    const delivered = complete(restored, null);
    assert.equal(delivered.result.routineGas.gas, 60);
    assert.equal(pendingMesaAnswer(savedLedger(delivered.next)), null);
    assert(!savedLedger(delivered.next).obligations.some(row => row.id === 'walkers-watch'));
    assert(savedLedger(delivered.next).marks.includes('mesa-radio-answered'));
  } finally {
    globalThis.localStorage = oldStorage;
    globalThis.cancelAnimationFrame = oldCancel;
  }
});
