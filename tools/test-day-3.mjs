import assert from 'node:assert/strict';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {beginLedger, savedLedger} from '../src/story/ledger-save.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';
import {applyChoice} from '../src/story/ledger.js';
import {newWorld} from '../src/world/open/open-record.js';
import {reserveOuting} from '../src/world/open/day-rule.js';
import {chooseDay3, createDay3, day3GaveWalkersEmber, day3HasWatch, day3Outcome, day3RaidCount, day3Roads, stepDay3Road} from '../src/world/jobs/day-3-rule.js';
import {finishDay3} from '../src/world/jobs/day-3-close.js';
import {day3Kiln} from '../src/story/scenes/day-3.js';
import {day3Job, day3Page, settleDay3} from '../src/world/jobs/day-3.js';
import {keepRoutine, routineFor} from '../src/world/open/routine-run-rule.js';
import {takeHold} from '../src/world/open/holds.js';
import {ledgerPageMarkup} from '../src/story/ledger-ui.js';
import {EMBER_JOBS} from '../src/story/ember-save.js';
import {mesaMouth, mesaStartedEffects, mesaTrouble} from '../src/world/jobs/day-3-mesa-rule.js';
import {day3Riders} from '../src/world/jobs/day-3.js';
import {day3ChargeCost, day3LeaveAim, day3LeaveRoute, day3RiderCharges, day3RoadAlong, day3RoadPlace} from '../src/world/jobs/day-3-riders.js';
import {worldJobPosition} from '../src/arena/modes/world-job.js';
import {worldHudModel} from '../src/world/world-hud.js';

const night3 = () => newWorld({seed: 37, night: 3, embers: 2});
const effect = (world, effects) => ({...world, ledger: applyChoice(world.ledger, {id: 'fixture/' + world.ledger.history.length, effects}).ledger});
const withWalkers = world => effect(world, [{type: 'word', person: 'walkers', set: 'Friendly'},
  {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch on the fence.'}]);
const mark = (state, id) => state.ledger.marks.includes(id);

test('the four routes follow their ledger conditions', () => {
  const world = night3();
  assert.deepEqual(day3Roads(world.ledger), ['bridge', 'ships', 'mesa']);
  assert.equal(chooseDay3(createDay3(world), 'ford').route, null);
  assert.deepEqual(day3Roads(withWalkers(world).ledger), ['bridge', 'ships', 'ford', 'mesa']);
  const definition = day3Job(world.seed, {world: withWalkers(world)});
  assert.deepEqual(definition.mapWays.map(way => way.id), ['bridge', 'ships', 'ford', 'mesa']);
  assert(definition.steps[0].scene.choices.some(choice => choice.id === 'mesa'));
  const empty = newWorld({seed: 37, night: 3});
  assert(!day3Job(empty.seed, {world: empty}).steps[0].scene.choices.some(choice => choice.id === 'mesa'));
  assert.match(day3Job(empty.seed, {world: empty}).steps[0].scene.lines[2].words, /the hearth has nothing to burn tonight unless Bess comes home with gas/);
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
  assert.deepEqual(['Watching', 'Raiding', 'Hunting'].map(feud => day3RaidCount({...world.ledger, feud})), [1, 2, 3]);
  assert(day3HasWatch(promise.ledger, true));
  assert(day3HasWatch(daylight.ledger, false));
  assert(!day3HasWatch(daylight.ledger, true));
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
  const shared = {...world, ledger: {...world.ledger, extraHeatFrom: 2}};
  assert.equal(finishDay3(createDay3(reserveOuting(shared)), {gas: 100}).ledger.stocks.embers, 0);
  assert.equal(finishDay3(createDay3(shared), {gas: 100}).ledger.stocks.embers, 5);
  assert.deepEqual(day3Job(world.seed, {world}), day3Job(world.seed, {world}));
  const friendly = withWalkers(world);
  const gift = effect(friendly, [{type: 'mark', id: 'gave-rell-an-ember'}]);
  const trade = applyChoice({...friendly.ledger, night: 2}, {id: 'watch', effects: [
    {type: 'stock', stock: 'embers', by: -1},
  ]}).ledger;
  const kiln = ledger => day3Kiln({stopped: true, walkers: true, gaveWalkersEmber: day3GaveWalkersEmber(ledger)});
  const recallsGift = scene => scene.lines.some(line => line.words.includes('the ember you gave us'));
  assert(recallsGift(kiln(gift.ledger)));
  assert(recallsGift(kiln(trade)));
  assert(!recallsGift(kiln(friendly.ledger)));
  assert(kiln(friendly.ledger).lines.some(line => line.speaker === 'rell' && line.words.includes('my people')));
  assert(!day3Kiln({stopped: true, walkers: false}).lines.some(line => line.speaker === 'rell'));
});

test('the ford leaks when Bess drops a wheel and a dry or wrecked escort reports its own ending', () => {
  const definition = day3Job(37, {world: withWalkers(night3())});
  const step = definition.steps.find(row => row.id === 'road-ford');
  const truck = {id: 'big-bess', position: step.path[2].position, health: 100, pathIndex: 2, atDestination: false};
  const ahead = step.path[3].position;
  const off = {x: ahead.x + 8, z: ahead.z + 8};
  const view = {actors: [truck], carPosition: off};
  const slipped = stepDay3Road(step, {gas: 90}, view, 1);
  assert(slipped.state.fordStuck);
  assert(slipped.state.gas < 90);
  assert(slipped.events.some(event => event.type === 'ford-wheel'));
  const freed = stepDay3Road(step, slipped.state, {...view, carPosition: ahead}, 1);
  assert(!freed.state.fordStuck);
  assert(freed.events.some(event => event.type === 'ford-free'));
  assert.equal(stepDay3Road(step, {gas: 0}, view, 1).events[0].type, 'day3Stopped');
  assert.equal(stepDay3Road(step, {gas: 80}, {...view, combatWrecking: true}, 1).events[0].type, 'day3Wrecked');
});

// FIRST-CUT-PLAY, 8 December 2026: in a hand drive Bess dropped a wheel 4.4 m short of the far bank. The car waiting
// at the exit could never be 5 m ahead of her, because the lantern line ends there, so her gas drained to nothing.
test('a Bess stuck in the last metres of the ford is let off when the car waits at the far bank', () => {
  const definition = day3Job(37, {world: withWalkers(night3())});
  const step = definition.steps.find(row => row.id === 'road-ford');
  const last = step.path.at(-1).position, before = step.path.at(-2).position;
  const share = 1 - 4.4 / Math.hypot(last.x - before.x, last.z - before.z);
  const nearEnd = {x: before.x + (last.x - before.x) * share, z: before.z + (last.z - before.z) * share};
  const truck = {id: 'big-bess', position: nearEnd, health: 100, pathIndex: step.path.length - 1, atDestination: false};
  const freed = stepDay3Road(step, {gas: 60, fordStuck: true, fordMetres: step.fordLength - 4.4},
    {actors: [truck], carPosition: last}, 1);
  assert(!freed.state.fordStuck, 'she is let off at the far bank');
  assert(freed.events.some(event => event.type === 'ford-free'));
  assert(freed.state.gas > 59, 'her gas no longer drains while she waits there');
});

function withDay3(prepare, check) {
  const previousStorage = globalThis.localStorage, previousCancel = globalThis.cancelAnimationFrame;
  const memory = new Map();
  let saving = true;
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => {
      if (!saving) throw new Error('Memory-only save refusal');
      memory.set(key, String(value));
    }, removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    app.audio.unlock = () => {};
    const flags = new Set(['hidden-road', 'story-choices', 'warlord-cards', 'story-day-3']);
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    const setup = prepare(night3());
    const started = beginLedger(profile, {seed: 37, night: 3, embers: 2}).profile;
    app.profile = {...started, story: {...started.story, ledger: {...setup.ledger, version: 1}, open: setup.open}};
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

    const stepId = () => world().job.steps[world().job.stepIndex]?.id;
    const startRoad = () => {
      assert(app.startChapter('story-day-3'));
      tell(4);
      choose('The Girder Bridge');
    };
    const payAndReachKiln = () => {
      endRoad();
      assert.equal(stepId(), 'meet-bridge');
      tell(3);
      choose('Pay.');
      tell(1);
      endRoad();
      endRoad();
      tick(4);
      assert.equal(stepId(), 'kiln');
    };
    check({app, world, tick, stepId, tell, choose, flags, endRoad, startRoad, payAndReachKiln,
      saving: value => { saving = value; }});
  } finally {
    globalThis.localStorage = previousStorage;
    globalThis.cancelAnimationFrame = previousCancel;
  }
}

test('the real App keeps an abandoned telling and banks a complete one once', () => {
  withDay3(world => world, ({app, world, tell, choose, flags, startRoad, payAndReachKiln}) => {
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
    startRoad();
    payAndReachKiln();
    tell(1);
    assert.equal(app.duel.state.status, 'arena_result');
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 5);
    assert(savedLedger(app.profile).marks.includes('paid-ash-toll'));
    assert.equal(savedOpenRecord(app.profile).outingNight, 3);
    assert(app.night2Continue());
    assert.equal(app.startChapter('story-day-3'), false);
  });
});


test('a failed kiln save leaves the career and its routine as they were', () => {
  withDay3(world => world, ({app, startRoad, payAndReachKiln, saving, tell}) => {
    const before = JSON.stringify(app.profile);
    startRoad();
    payAndReachKiln();
    saving(false);
    tell(1);
    const result = app.duel.state.arena.result;
    assert.equal(result.settlementSaved, false);
    assert.match(result.night2SaveIssue, /could not be saved/);
    assert.equal(JSON.stringify(app.profile), before);
  });
});

test('an apprentice delivers once at Day 3 close and held routines stay held', () => {
  const trained = world => keepRoutine(world, {...routineFor(world), learner: 'dace', lessonLoad: 60, share: .7, running: true});
  withDay3(trained, ({app, world, startRoad, payAndReachKiln, tell}) => {
    startRoad();
    payAndReachKiln();
    tell(1);
    const kept = savedOpenRecord(app.profile).routines['gas-run'];
    assert.deepEqual(kept.tally, {runs: 1, gas: 42, embers: 2});
    assert.equal(kept.lastDelivery.night, 3);
    assert.equal(savedLedger(app.profile).stocks.embers, 7);
    const again = settleDay3(app.profile, world().chapter);
    assert.equal(again.changed, false);
    assert.equal(again.profile, app.profile);
    const held = takeHold([], 'fixture', ['routines']);
    const closed = finishDay3(createDay3(trained(night3())), {gas: 0}, {holds: held});
    assert.equal(routineFor(closed.world).tally.runs, 0);
  });
});

test('a spent outing banks through the App with the ordinary shared-hearth burn', () => {
  withDay3(world => reserveOuting({...world, ledger: {...world.ledger, extraHeatFrom: 2}}), ({app, tick, stepId, tell}) => {
    assert(app.startChapter('story-day-3'));
    tell(2);
    assert.equal(stepId(), 'kiln-count');
    tick(2);
    assert.equal(stepId(), 'kiln');
    tell(1);
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 0);
  });
});

test('a dry or wrecked return banks through the App and a wreck can restart', () => {
  withDay3(world => world, ({app, world, stepId, startRoad, tell, tick, choose}) => {
    startRoad();
    world().job.stepState.gas = 0;
    tick();
    assert.equal(stepId(), 'towed-at-dawn');
    tick(8);
    assert.equal(stepId(), 'kiln');
    tell(1);
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 1);
  });
  withDay3(world => world, ({app, world, stepId, startRoad, tell, tick, choose}) => {
    for (let run = 0; run < 2; run++) {
      if (run === 0) startRoad();
      else { tell(4); choose('The Girder Bridge'); }
      world().job.stepState.gas = 63;
      app.duel.state.combatWrecking = true;
      tick();
      assert.equal(stepId(), 'wrecked-road');
      assert.match(world().job.steps[world().job.stepIndex].scene.lines[0].words, /Ride home on Bess's running board/);
      if (run === 0) {
        assert.equal(savedLedger(app.profile).night, 3);
        assert(app.restart());
        assert.equal(stepId(), 'forge');
      }
    }
    tell(1);
    assert.equal(stepId(), 'running-board');
    tick(10);
    assert.equal(stepId(), 'kiln');
    tell(1);
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 4);
    assert.equal(savedOpenRecord(app.profile).car.armour, 0);
  });
});

// DAY-3-BRIDGE-FIGHT, item 1: a rider whose run is over drives off the deck and out of the road, each to its own spot.
test('a Day 3 rider whose run is over leaves the deck and the road', () => {
  const step = day3Job(37, {world: night3()}).steps.find(row => row.id === 'road-bridge');
  assert.deepEqual(step.deck, {from: 480, to: 670});
  const onDeck = day3RoadPlace(step, 560, 2), car = day3RoadPlace(step, 540);
  const route = day3LeaveRoute(step, onDeck, car, {place: 1});
  assert.deepEqual([route.way, route.exit, route.out], [1, 700, 79], 'away from the car, 30 m past the deck');
  const along = day3LeaveAim(step, route, onDeck);
  assert.equal(along.phase, 'road');
  const ahead = day3RoadAlong(step, along.target);
  assert(ahead > 560 && ahead <= 700, 'it drives along the deck first');
  const road = day3RoadPlace(step, ahead);
  assert(Math.abs(Math.hypot(along.target.x - road.x, along.target.z - road.z) - 4) < .5, 'on its own side of the road');
  const [bank] = step.barriers, bankAlong = day3RoadAlong(step, bank.position);
  const passing = day3LeaveAim(step, {...route, side: -1}, day3RoadPlace(step, bankAlong - 10, -4), [bank]);
  const passRoad = day3RoadPlace(step, day3RoadAlong(step, passing.target));
  const bankRoad = day3RoadPlace(step, bankAlong);
  const sideOf = point => Math.sign((point.x - passRoad.x) * Math.cos(passRoad.heading) - (point.z - passRoad.z) * Math.sin(passRoad.heading));
  assert.notEqual(sideOf(passing.target), Math.sign((bank.position.x - bankRoad.x) * Math.cos(bankRoad.heading) -
    (bank.position.z - bankRoad.z) * Math.sin(bankRoad.heading)), 'it passes a standing ash bank on its open side');
  const off = day3LeaveAim(step, route, day3RoadPlace(step, 699, 4));
  assert.equal(off.phase, 'off');
  const stop = day3RoadPlace(step, day3RoadAlong(step, off.target));
  assert(Math.hypot(off.target.x - stop.x, off.target.z - stop.z) > 75, 'it stops well out of the road');
  const back = day3LeaveRoute(step, day3RoadPlace(step, 520), day3RoadPlace(step, 600));
  assert.deepEqual([back.way, back.exit], [-1, 450], 'a rider behind the car leaves by the near end');
  const open = day3LeaveRoute(step, day3RoadPlace(step, 300), car);
  assert(Math.abs(open.exit - 300) < 1);
  assert.equal(day3LeaveAim(step, open, day3RoadPlace(step, 300)).phase, 'off', 'off the deck it turns off at once');
  assert.deepEqual(['easy', 'medium', 'hard'].map(day3RiderCharges), [2, 3, 4]);
  assert.deepEqual([day3ChargeCost(65, 'medium'), day3ChargeCost(65, 'easy'), day3ChargeCost(8, 'medium')], [15, 7.5, 0]);
  assert(day3Riders(step.path, 1).gasRaiders.every(rider => !rider.turnsOnCar), "Day 4's riders keep going for Bess");
});

// Bess is driven on until she stands at the first ash bank on the deck with the bridge riders beside her. The car is put
// back on the road behind her with the recover key, as a player would.
function day3DeckFight({app, world, tick, stepId, tell, choose, endRoad}, difficulty) {
  app.cpuDifficulty = difficulty;
  assert(app.startChapter('story-day-3'));
  tell(4);
  choose('The Girder Bridge');
  endRoad();
  tell(3);
  choose('Refuse');
  assert.equal(stepId(), 'road-bridge');
  const step = world().job.steps[world().job.stepIndex];
  assert.equal(step.gasRaiders.length, 3);
  assert(step.gasRaiders.every(def => def.turnsOnCar), "Day 3's own riders turn on the car");
  const bess = () => world().actors.find(actor => actor.id === step.actorId);
  const riders = () => step.gasRaiders.map(def => world().actors.find(actor => actor.id === def.id));
  for (let i = 0; i < 120 && !(day3RoadAlong(step, bess().position) > 505 &&
      riders().every(rider => rider && Math.hypot(rider.position.x - bess().position.x, rider.position.z - bess().position.z) < 20)); i++) tick(1);
  assert(day3RoadAlong(step, bess().position) > 505, 'Bess is on the deck');
  app._inputAction('deep-ping');
  const car = worldJobPosition(app.duel, app.duel.state);
  assert(Math.abs(Math.hypot(car.x - bess().position.x, car.z - bess().position.z) - 20) < 1, 'R puts the car 20 m behind Bess');
  return {step, bess, riders};
}

test('a rider the car knocks charges the car until its run is over, then leaves the deck', () => {
  withDay3(world => world, context => {
    const {app, world, tick, stepId} = context;
    const {step, riders} = day3DeckFight(context, 'medium');
    const state = app.duel.state, armour = state.armor;
    const [rider] = riders();
    // The knock the car's contact sweep records (src/sim-contacts.js) when the car drives into a rider.
    world().carContacts = [{actor: rider, nx: 0, nz: 1, kmh: 25}];
    tick(1 / 60);
    assert(rider.turnedOnCar, 'the knocked rider turns on the car');
    assert(riders().slice(1).every(other => !other.turnedOnCar), 'the riders left alone keep going for Bess');
    assert.match(worldHudModel({worldJob: world(), player: worldJobPosition(app.duel, state)}).line, /An Ash rider is coming for your car/);
    for (let i = 0; i < 40 && !rider.leaving; i++) {
      world().job.stepState.gas = 100;
      tick(1);
    }
    assert.equal(rider.turnedOnCar.charges, 3, 'three charges on Medium');
    assert(Math.abs(armour - state.armor - 45) < .01, 'each charge at a standing car costs 15 on Medium');
    for (let i = 0; i < 40 && !rider.leaving?.done; i++) {
      // The two riders left alone keep opening holes in Bess; her gas is kept up so that the road lasts this long.
      world().job.stepState.gas = 100;
      tick(1);
    }
    assert.equal(stepId(), 'road-bridge');
    assert(world().actors.includes(rider));
    assert(rider.leaving.done, 'it stops once it is out of the road');
    const along = day3RoadAlong(step, rider.position), road = day3RoadPlace(step, along);
    assert(along > step.deck.to, 'not on the deck');
    assert(Math.hypot(rider.position.x - road.x, rider.position.z - road.z) > 60, 'not on the road');
  });
});

// DAY-3-BRIDGE-FIGHT, items 4 and 5: a damaged car is wrecked by the riders' charges, in play, and the wrecked
// talk holds it where it stopped (no respawn, no fresh car).
test('the riders can wreck a damaged car, and the wrecked talk holds the wreck where it stopped', () => {
  withDay3(world => world, context => {
    const {app, world, tick, stepId, tell} = context;
    const {riders} = day3DeckFight(context, 'medium');
    const state = app.duel.state;
    // Day 3 starts every car whole; this one has been knocked about earlier in the day.
    state.armor = 30;
    world().carContacts = [{actor: riders()[0], nx: 0, nz: 1, kmh: 25}];
    for (let i = 0; i < 40 && stepId() === 'road-bridge'; i++) tick(.5);
    assert.equal(stepId(), 'wrecked-road');
    assert(state.combatWrecking, 'a real wreck, from the charges');
    const wreck = worldJobPosition(app.duel, state);
    tick(2);
    const still = worldJobPosition(app.duel, state);
    assert(Math.hypot(still.x - wreck.x, still.z - wreck.z) < .01, 'the wreck stays where it stopped through the talk');
    assert(state.combatWrecking && state.armor === 0, 'and stays a wreck');
    tell(1);
    assert.equal(stepId(), 'running-board');
    tick(10);
    assert.equal(stepId(), 'kiln');
    tell(1);
    assert.equal(savedOpenRecord(app.profile).car.armour, 0);
    assert(savedLedger(app.profile).marks.includes('day-3-player-car-wrecked'));
  });
});

// DAY-3-BRIDGE-FIGHT, item 2: a car down in the river channel is offered the recover key, which puts it behind Bess.
test('the recover key puts a car in the river channel back on the road behind Bess', () => {
  withDay3(world => world, context => {
    const {app, world, tick} = context;
    const {step, bess} = day3DeckFight(context, 'easy');
    const state = app.duel.state;
    const channel = day3RoadPlace(step, 560, 20), near = app.duel.course.nearest(channel.x, channel.z);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0, groundHeight: null});
    tick(2);
    assert(worldJobPosition(app.duel, state).y < -5, 'down in the channel');
    assert.equal(world().day3Lost, true);
    assert.match(worldHudModel({worldJob: world(), player: worldJobPosition(app.duel, state)}).line,
      /Press R to put the car back on the road behind Bess/);
    const armour = state.armor;
    app._inputAction('deep-ping');
    const car = worldJobPosition(app.duel, state), along = day3RoadAlong(step, car), road = day3RoadPlace(step, along);
    assert(Math.hypot(car.x - road.x, car.z - road.z) < 2, 'on the road');
    assert(along <= day3RoadAlong(step, bess().position) - 19, 'behind Bess');
    assert.equal(state.armor, armour, 'with its armour as it was');
    tick(1);
    assert(worldJobPosition(app.duel, state).y > -3, 'up on the deck or its approach');
    assert.equal(world().day3Lost, false);
  });
});

test('a refused toll does not clear the bridge and the Story Wall describes Day 3 marks', () => {
  withDay3(world => world, ({world, stepId, startRoad, tell, choose, endRoad, tick}) => {
    startRoad();
    endRoad();
    tell(3);
    world().chapter.ledger = {...world().chapter.ledger, stocks: {embers: 0, gas: 0}};
    choose('Pay.');
    assert.equal(stepId(), 'meet-bridge');
    assert(!world().chapter.tollPaid);
    tell(3);
    tick();
    assert(!world().job.stepState.screen.options.some(row => row.id === 'pay-toll'));
  });
  const ids = ['paid-ash-toll', 'fought-the-bridge', 'ships-watch', 'ships-watch-day', 'day-3-player-car-wrecked'];
  const world = effect(night3(), ids.map(id => ({type: 'mark', id})));
  const markup = ledgerPageMarkup(day3Page(world.ledger), String);
  assert.equal(day3Page(world.ledger).memories.length, ids.length);
  for (const line of day3Page(world.ledger).memories) assert(markup.includes(line));
});

function worldWithMesaTrouble() {
  const taught = Array.from({length: 80}, (_, seed) => {
    const world = newWorld({seed, night: 3, embers: 2});
    const known = effect(withWalkers(world), [{type: 'mark', id: 'dace-kept-watch'}, {type: 'mark', id: 'scout-escaped'}]);
    const cut = effect(known, mesaStartedEffects(known.ledger, {errorM: .2, stallsPer100M: 0, pace: .8}));
    return {...cut, ledger: {...cut.ledger, night: 4}};
  }).find(world => mesaTrouble(world.ledger));
  assert(taught);
  return taught;
}

test('an invalid gas load keeps the rescue and an owed favour available', () => {
  withDay3(worldWithMesaTrouble, ({app, flags}) => {
    flags.add('story-everburn');
    flags.add('scablands-runs');
    const profile = {...app.profile, story: {...app.profile.story, ember: {read: true, jobs: EMBER_JOBS, feud: 1}}};
    const applyRun = (load, mesaRadioAnswer, mesaReached) => {
      const result = {winnerId: 'player'};
      const awarded = app._story.awardEmberResult({previous: profile, awardedProfile: profile, result,
        state: {arena: {mode: 'world-job', worldJob: {}}}, gasRun: true, runDefinition: {road: 'long'},
        trip: {night: 4, passenger: null}, job: {routineGasArrival: {load, clean: true}, mesaRadioAnswer, mesaReached}});
      assert(result.gasRun);
      assert.equal(result.routineGas, undefined);
      assert.equal(savedOpenRecord(awarded).outingNight, undefined);
      assert.deepEqual(savedLedger(awarded), savedLedger(profile));
    };
    applyRun(64, 'go-now', true);
    applyRun(999, 'send-friends', false);
  });
});

test('the Day 4 radio interrupts Bess and saves the solo delivery with the chosen rescue', () => {
  withDay3(worldWithMesaTrouble, ({app, world, stepId, flags, tell, choose, tick, endRoad}) => {
    flags.add('story-everburn');
    flags.add('scablands-runs');
    app.profile = {...app.profile, story: {...app.profile.story, ember: {read: true, jobs: EMBER_JOBS, feud: 1}}};
    assert(app._saveProfile());
    assert(app.gasRun('long'));
    tick(12);
    app.duel.state.stageTimeSec = 71;
    tick();
    assert.equal(stepId(), 'day-4/mesa-radio');
    tell(1);
    choose('Go to the tunnel now.');
    assert.equal(stepId(), undefined);
    const near = app.duel.course.nearest(mesaMouth.x, mesaMouth.z);
    Object.assign(app.duel.state, {s: near.s, lateral: near.lateral, speedMph: 0});
    tick();
    assert.equal(world().mesaReached, true);
    endRoad();
    tick(8);
    const ledger = savedLedger(app.profile);
    assert(ledger.marks.includes('mesa-radio-answered'));
    assert(ledger.marks.includes('mesa-rescue-on-the-road'));
    const record = savedOpenRecord(app.profile).routines['gas-run'];
    assert.equal(record.deliveredNight, 4);
    assert.equal(record.handRuns, 1);
    assert.equal(ledger.stocks.embers, 4);
    assert.equal(ledger.stocks.gas, 12);
  });
});
