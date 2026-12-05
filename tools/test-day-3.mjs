import assert from 'node:assert/strict';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {beginLedger, savedLedger} from '../src/story/ledger-save.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';
import {applyChoice} from '../src/story/ledger.js';
import {newWorld} from '../src/world/open/open-record.js';
import {reserveOuting} from '../src/world/open/day-rule.js';
import {chooseDay3, createDay3, day3Outcome, day3Roads, finishDay3} from '../src/world/jobs/day-3-rule.js';
import {day3Job} from '../src/world/jobs/day-3.js';

const night3 = () => newWorld({seed: 37, night: 3, embers: 2});
const effect = (world, effects) => ({...world, ledger: applyChoice(world.ledger, {id: 'fixture/' + world.ledger.history.length, effects}).ledger});
const withWalkers = world => effect(world, [{type: 'word', person: 'walkers', set: 'Friendly'},
  {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch on the fence.'}]);
const mark = (state, id) => state.ledger.marks.includes(id);

test('three routes are authored and the lantern road waits for the Walkers', () => {
  const world = night3();
  assert.deepEqual(day3Roads(world.ledger), ['bridge', 'ships']);
  assert.equal(chooseDay3(createDay3(world), 'ford').route, null);
  assert.deepEqual(day3Roads(withWalkers(world).ledger), ['bridge', 'ships', 'ford']);
  const definition = day3Job(world.seed, {world: withWalkers(world)});
  assert.deepEqual(definition.mapWays.map(way => way.id), ['bridge', 'ships', 'ford', 'mesa']);
  assert(!definition.steps[0].scene.choices.some(choice => choice.id === 'mesa'));
  assert.deepEqual(definition.steps.filter(step => step.id.startsWith('road-')).map(step => step.id),
    ['road-well', 'road-bridge', 'road-ships', 'road-ford', 'road-home']);
});

test('the toll, fight, promise, daylight watch and ford write their own ledger choices', () => {
  const world = withWalkers(night3());
  const bridge = chooseDay3(createDay3(effect(world, [{type: 'feud', by: 1}])), 'bridge');
  const paid = chooseDay3(bridge, 'pay-toll');
  assert.equal(paid.ledger.stocks.embers, 1);
  assert.equal(paid.ledger.feud, 'Watching');
  assert(mark(paid, 'paid-ash-toll'));
  const fought = chooseDay3(bridge, 'fight-bridge');
  assert.equal(fought.ledger.feud, 'Hunting');
  assert(mark(fought, 'fought-the-bridge'));
  const turned = chooseDay3(bridge, 'turn-back');
  assert.equal(turned.route, 'ships');
  assert.equal(turned.dark, true);
  const ships = chooseDay3(createDay3(world), 'ships');
  const promise = chooseDay3(ships, 'promise-imre');
  assert(mark(promise, 'ships-watch'));
  assert.equal(promise.ledger.words['deck-folk'], 'Friendly');
  assert.equal(promise.ledger.obligations.find(row => row.id === 'imre-two-embers').due, 4);
  const daylight = chooseDay3(ships, 'give-imre');
  assert(mark(daylight, 'ships-watch-day'));
  assert.equal(daylight.ledger.stocks.embers, 1);
  assert.equal(chooseDay3(ships, 'refuse-imre').ledger.stocks.embers, 2);
  const ford = chooseDay3(chooseDay3(createDay3(world), 'ford'), 'pay-watch');
  assert(!ford.ledger.obligations.some(row => row.id === 'walkers-watch'));
});

test('the outing can only be spent once, and kiln counts and failures bank the right night', () => {
  const world = night3();
  const state = chooseDay3(createDay3(world), 'ships');
  assert.equal(state.world.open.outingNight, 3);
  assert.equal(world.open.outingNight, undefined);
  assert.equal(day3Outcome({gas: 100}).embers, 5);
  assert.equal(day3Outcome({gas: 23}).embers, 1);
  assert.equal(day3Outcome({gas: 18}).embers, 0);
  assert.equal(day3Outcome({gas: 92, stopped: true}).embers, 0);
  assert.equal(day3Outcome({gas: 100, wrecked: true}).wrecked, true);
  const banked = finishDay3(state, {gas: 100});
  assert.equal(banked.ledger.night, 4);
  assert.equal(banked.ledger.stocks.embers, 6);
  const used = createDay3(reserveOuting(world));
  assert.equal(chooseDay3(used, 'ships').route, null);
  assert.equal(finishDay3(used, {gas: 100}).ledger.stocks.embers, 1);
  assert.deepEqual(day3Job(world.seed, {world}), day3Job(world.seed, {world}));
});

test('the real App keeps an abandoned telling and banks a complete one once', () => {
  const previousStorage = globalThis.localStorage, previousCancel = globalThis.cancelAnimationFrame;
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    app.audio.unlock = () => {};
    const flags = new Set(['hidden-road', 'story-choices', 'warlord-cards', 'story-day-3']);
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    app.profile = beginLedger(profile, {seed: 37, night: 3, embers: 2}).profile;
    assert(app._saveProfile());
    assert(app.visitWasteland());
    const world = () => app.duel.state.arena.worldJob;
    const tick = (s = .08) => app.advance(s);
    const tell = n => {
      tick();
      for (let i = 0; i < n; i++) {
        world().talkAction = {type: 'advance'};
        tick();
      }
    };
    const choose = words => {
      const screen = world().job.stepState.screen;
      const index = screen.options.findIndex(option => option.words.startsWith(words));
      assert(index >= 0, words);
      world().talkAction = {type: 'select', index};
      tick();
    };
    const endRoad = () => {
      const job = world().job, step = job.steps[job.stepIndex];
      tick(.2);
      const truck = world().actors.find(actor => actor.id === step.actorId);
      assert(truck, step.id + " should have Bess after staging: " + world().actors.map(actor => actor.id).join(", "));
      truck.position = {...step.path.at(-1).position};
      truck.pathIndex = step.path.length - 1;
      truck.reachedEnd = truck.atDestination = true;
      tick(.2);
    };

    const kept = JSON.stringify(app.profile.story);
    flags.delete('story-day-3');
    assert.equal(app.startChapter('story-day-3'), false);
    flags.add('story-day-3');
    assert(app.startChapter('story-day-3'));
    tell(4);
    choose('The Girder Bridge');
    assert.equal(world().chapter.world.open.outingNight, 3);
    app.returnToMenu();
    assert.equal(JSON.stringify(app.profile.story), kept);
    assert(app.visitWasteland());
    assert(app.startChapter('story-day-3'));
    tell(4);
    choose('The Girder Bridge');
    endRoad();
    assert.equal(world().job.steps[world().job.stepIndex].id, 'meet-bridge');
    tell(3);
    choose('Pay.');
    tell(1);
    endRoad();
    endRoad();
    tick(4);
    assert.equal(world().job.steps[world().job.stepIndex].id, 'kiln');
    tell(1);
    assert.equal(app.duel.state.status, 'arena_result');
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 5);
    assert(savedLedger(app.profile).marks.includes('paid-ash-toll'));
    assert.equal(savedOpenRecord(app.profile).outingNight, 3);
    assert(app.night2Continue());
    assert.equal(app.startChapter('story-day-3'), false);
  } finally {
    globalThis.localStorage = previousStorage;
    globalThis.cancelAnimationFrame = previousCancel;
  }
});
