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
import {DAY_3_SCOUT, besideRoad, bikeRoll, plateBump, roadPoint, scoutContactHit, scoutHitByCar, stepScout, stepSecondRider, unitsOverPlate} from '../src/world/jobs/day-3-scout.js';
import {day3BendRiders} from '../src/world/jobs/day-3-rule.js';
import {day3HomeRadio} from '../src/story/scenes/day-3.js';
import {alongPath} from '../src/world/jobs/steps/escort.js';
import {pathLength} from '../src/world/scablands-ways.js';
import {SCABLANDS_SOLIDS} from '../src/world/scablands-solids.js';
import {placeActor} from '../src/arena/arena-event.js';
import {DAY_3_PLATE_LOOK, plateJolt} from '../src/world/day-3-plate-look.js';
import {day3Riders} from '../src/world/jobs/day-3.js';
import {day3ChargeCost, day3LeaveAim, day3LeaveRoute, day3RiderCharges, day3RoadAlong, day3RoadPlace} from '../src/world/jobs/day-3-riders.js';
import {worldJobPosition} from '../src/arena/modes/world-job.js';
import {worldHudModel} from '../src/world/world-hud.js';
import {worldPose} from '../src/arena/arena-floor.js';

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
    ['road-well', 'road-bridge', 'road-ships', 'road-ford', 'road-home', 'road-plate']);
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
    // DAY-3-SCOUT: when the well road's scout got home, Moss calls before the road home; keep to the road unless told.
    const homeRadio = (words = 'Keep to the road.') => {
      if (stepId() !== 'home-radio') return false;
      for (let line = 0; line < 12 && !world().job.stepState.screen?.options?.length; line++) {
        world().talkAction = {type: 'advance'};
        tick();
      }
      choose(words);
      return true;
    };
    const startRoad = () => {
      assert(app.startChapter('story-day-3'));
      tell(4);
      choose('The Girder Bridge');
    };
    const payAndReachKiln = () => {
      endRoad();
      assert.equal(stepId(), 'meet-bridge');
      tell(3);
      choose('Pay the toll.');
      tell(1);
      endRoad();
      assert(homeRadio(), 'the scout got home, so Moss calls before the road home');
      endRoad();
      tick(4);
      assert.equal(stepId(), 'kiln');
    };
    check({app, world, tick, stepId, tell, choose, flags, endRoad, startRoad, payAndReachKiln, homeRadio,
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
  withDay3(world => world, ({app, world, stepId, startRoad, tell, tick, choose, endRoad}) => {
    for (let run = 0; run < 2; run++) {
      if (run === 0) startRoad();
      else { tell(4); choose('The Girder Bridge'); }
      // DAY-3-SCOUT: the wreck comes on the bridge road, after the well road; a wreck before any crossing is the tow's.
      endRoad();
      tell(3);
      choose('Refuse the toll, and fight');
      assert.equal(stepId(), 'road-bridge');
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

test('a Day 3 rider wreck on the roof or boot is clear within two seconds', () => {
  for (const boot of [false, true]) withDay3(world => world, context => {
    const {app, world, tick} = context;
    const {riders} = day3DeckFight(context, 'medium');
    const state = app.duel.state, car = worldJobPosition(app.duel, state), rider = riders()[0];
    const yaw = worldPose(app.duel, state).heading;
    const along = boot ? -2 : 0;
    Object.assign(rider, {health: 0, heading: yaw, speed: 0});
    rider.position = {x: car.x + Math.sin(yaw) * along, y: car.y + (boot ? .5 : 1.5), z: car.z + Math.cos(yaw) * along};
    for (let i = 0; i < 20; i++) tick(.1);
    const now = worldJobPosition(app.duel, state), dx = rider.position.x - now.x, dz = rider.position.z - now.z;
    assert(Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) > app.duel._vehicleSpec(state).halfWidth + .95,
      boot ? 'the wreck is off the boot' : 'the wreck is off the roof');
    assert.equal(rider.health, 0, 'clearing a wreck never repairs it');
    assert(world().actors.includes(rider), 'the wreck remains in the world');
  });
});

test('Day 3 warns before a later flame burst and explains plugging only once per road', () => {
  const definition = day3Job(37, {world: night3()}), base = definition.steps.find(step => step.id === 'road-well');
  const step = {...base, day3Scout: null, secondRider: null, gasRaids: [], gasRaiders: []};
  const truck = {id: step.actorId, position: step.path[1].position, pathIndex: 1, health: 100, pathProgress: .1};
  const view = {actors: [truck], player: {position: truck.position}, playerFlamerReady: true, difficulty: 'easy'};
  const warned = stepDay3Road(step, {gas: 100, holes: 1}, view, .1);
  assert(warned.requests.some(row => row.lineId === 'day-3-flame-warning'));
  assert(!warned.events.some(row => row.type === 'gasFlash'), 'the warning does not require a damaging burst');
  const burned = stepDay3Road(step, warned.state, {...view, playerFlaming: true}, .1);
  assert(burned.events.some(row => row.type === 'gasFlash'), 'the visible risk still costs gas');
  assert(!burned.requests.some(row => row.lineId === 'day-3-flame-warning'), 'the warning is said once');
  const simultaneous = stepDay3Road(step, {gas: 100, holes: 1}, {...view, playerFlamerReady: false, playerFlaming: true}, .1);
  assert(simultaneous.requests.some(row => row.lineId === 'day-3-flame-warning' && row.urgent));
  assert(!simultaneous.events.some(row => row.type === 'gasFlash'), 'a simultaneous burst cannot hurt her before the warning');
  const charging = stepDay3Road(step, {gas: 100, holes: 1}, {...view, playerFlamerReady: false}, .1);
  assert(!charging.requests.some(row => row.lineId === 'day-3-flame-warning'));
  assert(stepDay3Road(step, charging.state, view, .1).requests.some(row => row.lineId === 'day-3-flame-warning'),
    'the warning comes as soon as a recharging flamer is ready');
  const first = stepDay3Road(step, {...warned.state, holes: 2}, view, .1);
  assert(first.requests.some(row => row.lineId === 'day-3-plug'));
  const plugged = stepDay3Road(step, first.state, view, 6);
  const again = stepDay3Road(step, {...plugged.state, holes: 2}, view, .1);
  assert(!again.requests.some(row => row.lineId === 'day-3-plug'), 'another stop does not repeat the explanation');
  assert.match(definition.captions['day-3-plug'], /plug the holes.*Keep the riders/);
});

test('Day 3 offers R after six seconds of creeping with throttle, and R keeps the armour', () => {
  withDay3(world => world, context => {
    const {app, world} = context, {step, bess} = day3DeckFight(context, 'medium');
    const state = app.duel.state, armour = state.armor;
    for (let i = 0; i < 396; i++) {
      const at = day3RoadPlace(step, 460 + i / 60);
      const near = app.duel.course.nearest(at.x, at.z);
      placeActor(app.duel, state, {...near, headingError: at.heading - app.duel.course.at(near.s).heading}, 3 / 1.609344);
      app.duel.setInput({throttle: 1, brake: 0, steer: 0, boost: false, interact: false});
      app.duel.step(1 / 60);
    }
    assert(world().day3Lost, 'creeping more than two metres still offers recovery');
    assert.match(worldHudModel({worldJob: world(), player: worldJobPosition(app.duel, state)}).line, /Press R/);
    app._inputAction('deep-ping');
    assert.equal(world().day3Lost, false);
    assert.equal(state.armor, armour);
    assert(Math.abs(day3RoadAlong(step, worldJobPosition(app.duel, state)) - day3RoadAlong(step, bess().position) + 20) < 1);
  });
});

test('a refused toll does not clear the bridge and the Story Wall describes Day 3 marks', () => {
  withDay3(world => world, ({world, stepId, startRoad, tell, choose, endRoad, tick}) => {
    startRoad();
    endRoad();
    tell(3);
    world().chapter.ledger = {...world().chapter.ledger, stocks: {embers: 0, gas: 0}};
    choose('Pay the toll.');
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
    flags.add('scablands-runs');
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
    flags.add('scablands-runs');
    flags.add('scablands-runs');
    app.profile = {...app.profile, story: {...app.profile.story, ember: {read: true, jobs: EMBER_JOBS, feud: 1}}};
    assert(app._saveProfile());
    assert(app.gasRun('long'));
    tick(12);
    app.duel.state.stageTimeSec = 71;
    tick();
    assert.equal(stepId(), 'day-4/mesa-radio');
    tell(1);
    choose("Hold on. I'm coming to the tunnel now.");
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

// DAY-3-SCOUT (docs/board/cards/DAY-3-SCOUT.md; the design is docs/story/day-3-pace.md, "The answer").
const stepOf = (definition, id) => definition.steps.find(step => step.id === id);
const pointsOf = step => step.path.map(row => row.position);
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// As tools/test-run-gas.mjs measures a gas road against a solid: in the solid's own turned frame.
const distanceToBox = (x, z, solid) => {
  const c = Math.cos(solid.heading), n = Math.sin(solid.heading), dx = x - solid.x, dz = z - solid.z;
  const lx = dx * c - dz * n, lz = dx * n + dz * c;
  return Math.hypot(Math.max(Math.abs(lx) - solid.halfX, 0), Math.max(Math.abs(lz) - solid.halfZ, 0));
};
const clearance = point => Math.min(...SCABLANDS_SOLIDS.map(solid => distanceToBox(point.x, point.z, solid)));

test('the well road is 720 m, and the road home starts 450 m or 700 m from its end', () => {
  const definition = day3Job(37, {world: night3()});
  const well = stepOf(definition, 'road-well');
  const start = alongPath(well.path, well.actor.start.position).metres;
  assert(Math.abs(pathLength(pointsOf(well)) - start - 720) < 1, `the well road runs ${pathLength(pointsOf(well)) - start} m from Bess`);
  const home = stepOf(definition, 'road-home');
  assert(Math.abs(pathLength(pointsOf(home)) - 700) < 1, 'the road home with the scout home');
  assert(Math.abs(pathLength(pointsOf(home.clearRoad)) - 450) < 1, 'the road home with the scout stopped');
  assert(apart(home.path.at(-1).position, home.clearRoad.path.at(-1).position) < .01, 'both end in Tin Town');
  assert.equal(home.what, 'Keep the riders off Bess and bring her to Tin Town.');
  assert.equal(home.clearRoad.what, 'Drive the last of the road with Bess to Tin Town.');
  assert.equal(well.what, "A scout is counting Bess's gas. Stop him, or stay with her.");
  assert.equal(well.startLineId, 'day-3-loaded');
  assert(!('day-3-last-road' in definition.captions));
  // The plate leaves the road where the longer road home starts and meets it again just outside Tin Town's gate.
  const plate = stepOf(definition, 'road-plate'), platePoints = pointsOf(plate);
  assert.equal(plate.what, "Lead Bess over the open ground to Tin Town's gate.");
  assert(apart(platePoints[0], home.path[0].position) < 1);
  assert(Math.abs(alongPath(home.path, platePoints.at(-1)).metres - 640) < 2);
  assert(Math.abs(pathLength(platePoints) - 600) < 50, `the plate is about 600 m (${pathLength(platePoints)})`);
  assert.equal(plate.plate.bumps.length, 6);
  assert.deepEqual(plate.gasRaids, [], 'no riders come on the plate');
  // The mesa way's line on the forge map still starts where the well road ends.
  const mesa = definition.mapWays.find(way => way.id === 'mesa');
  assert(apart(mesa.points[0], well.path.at(-1).position) < 1);
  // The ford's words on the forge map.
  assert.equal(definition.mapWays.find(way => way.id === 'ford').known,
    'The Walkers lead Bess across after dark. There are no riders at the ford, but Bess will leak gas the whole way over the rough ground.');
});

test("the scout's line beside Bess and the plate are clear of every solid", () => {
  const definition = day3Job(37, {world: night3()}), well = stepOf(definition, 'road-well'), scout = well.day3Scout;
  const points = pointsOf(well);
  assert(clearance(scout.start.position) >= 8, 'his post');
  for (let metres = scout.startAlong + DAY_3_SCOUT.postAlong; metres <= scout.turnAlong; metres += 2) {
    const at = besideRoad(points, metres, scout.side, DAY_3_SCOUT.aside);
    assert(clearance(at) >= 8, `his line ${metres} m along clears every solid by 8 m (${clearance(at).toFixed(1)})`);
  }
  // He waits on the side facing the Ash Men's ground, so that he bolts away from the road.
  const level = roadPoint(points, scout.startAlong + DAY_3_SCOUT.postAlong);
  assert(apart(scout.start.position, scout.home) < apart(level, scout.home));
  const plate = pointsOf(stepOf(definition, 'road-plate'));
  for (let piece = 0; piece < plate.length - 1; piece++) {
    const a = plate[piece], b = plate[piece + 1], length = apart(a, b);
    for (let metres = 0; metres <= length; metres += .5) {
      const at = {x: a.x + (b.x - a.x) * metres / length, z: a.z + (b.z - a.z) * metres / length};
      assert(clearance(at) >= 8, `the plate clears every solid by 8 m (${clearance(at).toFixed(1)})`);
    }
  }
});

test('the scout keeps pace, bolts from the car and gets away at 500 m or at the turn', () => {
  const definition = day3Job(37, {world: night3()}), well = stepOf(definition, 'road-well'), def = well.day3Scout;
  const points = pointsOf(well), post = def.start.position, level = def.startAlong + DAY_3_SCOUT.postAlong;
  const step = (state, {scout = post, bessAlong = level, car = null, dt = .1, easy = false} = {}) =>
    stepScout(def, state, {scout: {position: scout}, bessAlong, car, points, dt, easy});
  const waiting = step({}, {bessAlong: level - 1});
  assert.equal(waiting.state.phase, 'waiting');
  assert.equal(waiting.speed, 0);
  const pacing = step(waiting.state);
  assert.equal(pacing.state.phase, 'pacing');
  assert.deepEqual(pacing.said, [def.side > 0 ? 'day-3-scout.right' : 'day-3-scout.left', 'day-3-scout.home']);
  const pace = step(pacing.state, {bessAlong: level + 100});
  assert(apart(pace.target, besideRoad(points, level + 100, def.side, 220)) < .01, 'he keeps level with her, 220 m out');
  assert(Math.abs(pace.speed - 45 / 3.6) < 1e-9);
  assert.deepEqual(pace.said, []);
  // The car within 120 m sends him off, at 70 km/h (55 on Easy).
  assert.equal(step(pacing.state, {car: {x: post.x + 120.5, z: post.z}}).state.phase, 'pacing');
  const bolt = step(pacing.state, {car: {x: post.x + 119.5, z: post.z}});
  assert.equal(bolt.state.phase, 'bolting');
  assert(Math.abs(bolt.speed - 70 / 3.6) < 1e-9);
  assert(Math.abs(step(pacing.state, {car: {x: post.x + 119.5, z: post.z}, easy: true}).speed - 55 / 3.6) < 1e-9);
  assert.equal(step(waiting.state, {bessAlong: level - 1, car: {x: post.x + 100, z: post.z}}).state.phase, 'bolting',
    'a car that comes for him at his post sends him off too');
  // He weaves 12 m to either side of his line, crossing it every 3 s.
  const line = bolt.state.line, across = target => (target.x - line.x) * -line.dz + (target.z - line.z) * line.dx;
  const weave = clock => step({...bolt.state, clock: clock - .1}, {car: {x: post.x + 200, z: post.z}}).target;
  assert(Math.abs(across(weave(1.5)) - 12) < 1e-6);
  assert(Math.abs(across(weave(3))) < 1e-6);
  assert(Math.abs(across(weave(4.5)) + 12) < 1e-6);
  // He is away at 500 m from the car.
  assert.equal(step(bolt.state, {car: {x: post.x + 499.5, z: post.z}}).state.phase, 'bolting');
  const away = step(bolt.state, {car: {x: post.x + 500, z: post.z}});
  assert.equal(away.state.phase, 'away');
  assert.deepEqual(away.said, ['day-3-scout.away']);
  // Or when Bess reaches the turn: chased or not, and the car near him there does not send him off.
  const turn = def.turnAlong - DAY_3_SCOUT.turnMetres;
  assert.equal(step(bolt.state, {bessAlong: turn - 1, car: {x: post.x + 50, z: post.z}}).state.phase, 'bolting');
  assert.equal(step(bolt.state, {bessAlong: turn, car: {x: post.x + 50, z: post.z}}).state.phase, 'away');
  assert.equal(step(pacing.state, {bessAlong: turn - 1}).state.phase, 'pacing');
  const turned = step(pacing.state, {bessAlong: turn, car: {x: post.x + 50, z: post.z}});
  assert.equal(turned.state.phase, 'away');
  assert(!turned.state.chased);
  assert.deepEqual(turned.said, ['day-3-scout.away']);
  // A stopped scout stays stopped.
  assert.equal(step({phase: 'stopped'}, {bessAlong: turn}).state.phase, 'stopped');
});

test('a hit while the car closes on him stops the scout, and touching a car that stands still does not', () => {
  const scout = {x: 0, y: 0, z: 0}, car = {x: 0, y: 0, z: -2};
  assert(scoutHitByCar({car, carVelocity: {x: 0, z: 20}, scout}), 'a car driven into him');
  assert(scoutHitByCar({car, carVelocity: {x: 0, z: 24}, scout, scoutVelocity: {x: 0, z: 19}}), 'a car running him down');
  assert(!scoutHitByCar({car, carVelocity: {x: 0, z: 0}, scout, scoutVelocity: {x: 0, z: -19}}), 'his bike ridden into a car standing still');
  assert(!scoutHitByCar({car, carVelocity: {x: 0, z: .5}, scout, scoutVelocity: {x: 0, z: -19}}), 'a car creeping');
  assert(!scoutHitByCar({car, carVelocity: {x: 0, z: -20}, scout}), 'a car driving away from him');
  assert(!scoutHitByCar({car, carVelocity: {x: 0, z: 20}, scout, scoutVelocity: {x: 0, z: 25}}), 'a car he is outrunning');
  assert(!scoutHitByCar({car: {x: 0, z: -3.1}, carVelocity: {x: 0, z: 20}, scout}), 'a car more than 3 m away');
  assert(!scoutHitByCar({car: {x: 0, y: 3, z: -2}, carVelocity: {x: 0, z: 20}, scout}), 'a car above him');
  // A meeting the car's own sweep found: the car's part of the closing must be its own.
  assert(scoutContactHit({closingKmh: 60, scoutToward: 0}), 'the car came at him at 60 km/h');
  assert(scoutContactHit({closingKmh: 30, scoutToward: -10}), 'the car ran him down from behind');
  assert(!scoutContactHit({closingKmh: 60, scoutToward: 16.7}), 'his bike ridden into a car standing still');
  assert(!scoutContactHit({closingKmh: 0, scoutToward: -10}), 'a car he is outrunning');
  assert.deepEqual(bikeRoll(0), {speedShare: 1, lean: 0});
  assert.equal(bikeRoll(2.5).speedShare, 0);
  assert(Math.abs(bikeRoll(3).lean - DAY_3_SCOUT.fallLean) < 1e-9, 'his bike rolls on, then falls on its side');
});

test('the second rider comes once, after the car is more than 250 m from Bess for 5 s (10 s on Easy)', () => {
  const clock = easy => {
    let state = {};
    const said = [];
    const run = (seconds, carToBess) => {
      let came = 0;
      for (let time = 0; time < seconds - 1e-9; time += .5) {
        const rider = stepSecondRider(state, {carToBess, dt: .5, easy});
        state = {...state, ...rider.state};
        said.push(...rider.said);
        came += rider.comes ? 1 : 0;
      }
      return came;
    };
    return {run, said};
  };
  const medium = clock(false);
  assert.equal(medium.run(30, 250), 0, 'never while the car is within 250 m');
  assert.deepEqual(medium.said, ['day-3-scout.leaving'], 'Moss warns as the car passes 150 m from her');
  assert.equal(medium.run(4.5, 251), 0);
  assert.equal(medium.run(.5, 100), 0, 'coming back to her starts the clock again');
  assert.equal(medium.run(4.5, 251), 0);
  assert.equal(medium.run(.5, 251), 1);
  assert.equal(medium.run(60, 600), 0, 'he comes only once');
  assert.deepEqual(medium.said, ['day-3-scout.leaving', 'day-3-scout.second-rider']);
  const easy = clock(true);
  assert.equal(easy.run(9.5, 300), 0);
  assert.equal(easy.run(.5, 300), 1);
  // Through Day 3's road rule: he is started off Bess's other side from the scout, and only once.
  const definition = day3Job(37, {world: night3()}), well = stepOf(definition, 'road-well');
  const truck = {id: 'big-bess', position: well.path[3].position, health: 100, pathIndex: 3, atDestination: false};
  const bessAt = alongPath(well.path, truck.position).metres;
  const far = besideRoad(pointsOf(well), bessAt, well.day3Scout.side, 300);
  let state = {gas: 100, gasLoaded: true}, events = [];
  for (let tick = 0; tick < 120; tick++) {
    const outcome = stepDay3Road(well, state, {actors: [truck], carPosition: far, difficulty: 'medium'}, .1);
    state = outcome.state;
    events.push(...outcome.events.filter(event => event.type === 'day3SecondRider').map(event => ({...event, tick})));
  }
  assert.equal(events.length, 1);
  assert(events[0].tick >= 49 && events[0].tick <= 51, `he comes after 5 s (tick ${events[0].tick})`);
  assert.deepEqual(state.gasRaids, ['day-3-second-rider']);
  const from = state.secondRiderFrom;
  const otherSide = besideRoad(pointsOf(well), bessAt + DAY_3_SCOUT.riderAhead, -well.day3Scout.side, DAY_3_SCOUT.riderAside);
  assert(apart(from, otherSide) < 2, 'off her other side, a little ahead');
  assert.equal(well.gasRaiders.length, 1);
  assert.equal(well.gasRaiders[0].vehicleLook, 'ash-raider-buggy');
});

test('the plate takes exactly six units and never the last one', () => {
  const definition = day3Job(37, {world: night3()}), plate = stepOf(definition, 'road-plate');
  const over = gas => {
    let state = {gas, gasLoaded: true};
    const events = [], said = [];
    for (let index = 1; index < plate.path.length - 1; index++) {
      const truck = {id: 'big-bess', position: plate.path[index].position, health: 100, pathIndex: index, atDestination: false};
      const outcome = stepDay3Road(plate, state, {actors: [truck], carPosition: truck.position}, 0);
      state = outcome.state;
      events.push(...outcome.events.filter(event => event.type === 'day3Bump'));
      said.push(...outcome.requests.filter(request => request.type === 'say').map(request => request.lineId));
    }
    const truck = {id: 'big-bess', position: plate.path.at(-1).position, health: 100, pathIndex: plate.path.length - 1,
      atDestination: false};
    const last = stepDay3Road(plate, state, {actors: [truck], carPosition: truck.position}, 0);
    state = last.state ?? state;
    events.push(...(last.events ?? []).filter(event => event.type === 'day3Bump'));
    return {gas: state.gas, bumps: events.length, said};
  };
  const full = over(100);
  assert.equal(full.gas, 94);
  assert.equal(full.bumps, 6);
  assert.deepEqual(full.said.filter(id => id.startsWith('day-3-plate')), ['day-3-plate.first', 'day-3-plate.last']);
  assert.equal(over(83).gas, 77);
  assert.equal(over(5).gas, 1, 'a bump never takes her last unit');
  assert.equal(over(1).gas, 1);
  assert.equal(over(6.5).gas, 1.5);
  assert.deepEqual([100, 86, 83, 7, 6, 5, 1, 0].map(unitsOverPlate), [94, 80, 77, 1, 1, 1, 1, 0]);
  assert.deepEqual([3, 2, 1.5, 1].map(plateBump), [2, 1, 1.5, 1]);
});

test('Bess jolts at each bump of the plate, and at the sixth her nose comes up', () => {
  assert.deepEqual(plateJolt(null), {lift: 0, pitch: 0, splash: -1});
  assert.deepEqual(plateJolt({roadSeconds: 12}), {lift: 0, pitch: 0, splash: -1}, 'no bump yet');
  const bump = plateJolt({roadSeconds: 10.275, plateBumpAt: 10, plateBumps: 2});
  assert(bump.lift > .1 && bump.lift <= DAY_3_PLATE_LOOK.lift + 1e-9);
  assert(Math.abs(bump.splash - .275) < 1e-9, 'gas splashes from her filler');
  const settled = plateJolt({roadSeconds: 10.6, plateBumpAt: 10, plateBumps: 2});
  assert.equal(settled.lift, 0);
  assert.equal(settled.pitch, 0);
  assert(Math.abs(settled.splash - .6) < 1e-9, 'the splash outlasts the jolt');
  const sixth = plateJolt({roadSeconds: 20.45, plateBumpAt: 20, plateBumps: 6});
  assert(sixth.pitch < -.12, 'her nose comes up');
  assert(Math.abs(sixth.lift - DAY_3_PLATE_LOOK.rearAxle * Math.sin(-sixth.pitch)) < 1e-9, 'her back wheels stay down');
  assert(2 * DAY_3_PLATE_LOOK.rearAxle * Math.sin(-sixth.pitch) > .5, 'her front wheels leave the ground');
  assert.equal(plateJolt({roadSeconds: 21, plateBumpAt: 20, plateBumps: 6}).splash, -1);
});

test("Moss's call before the road home reads the gas she carries", () => {
  const words = (gas, more = {}) => day3HomeRadio({gas, riders: 2, tollPaid: false, overPlate: unitsOverPlate, ...more})
    .lines.map(line => line.words);
  assert.deepEqual(words(83), [
    'That scout got home before us. There are two riders waiting at the bend before the gate.',
    'She has 83 units in her. The open ground beside the road has six bad bumps on it, and every bump shakes a unit out of her.',
    "Over the open ground, she'll come home with 77 units, which is 3 embers instead of 4."]);
  assert.equal(words(100)[2], "Over the open ground, she'll come home with 94 units, which is 4 embers instead of 5.");
  assert.equal(words(86)[2], "Over the open ground, she'll come home with 80 units, and that's still 4 embers.");
  assert.equal(words(5)[1], 'She has 5 units in her. The open ground beside the road has six bad bumps on it, and every bump shakes a unit out of her.');
  assert.equal(words(5)[2], "Over the open ground, she'll come home with 1 unit, and that's still no embers.");
  assert.equal(words(24)[2], "Over the open ground, she'll come home with 18 units, which is no embers instead of one.");
  assert.equal(words(45)[2], "Over the open ground, she'll come home with 39 units, which is one ember instead of 2.");
  assert.equal(words(83, {riders: 3})[0], 'That scout got home before us. There are three riders waiting at the bend before the gate.');
  assert.equal(words(83, {riders: 1})[0], "That scout got home before us. There's one rider waiting at the bend before the gate.");
  const paid = words(83, {tollPaid: true});
  assert.equal(paid[0], 'Clinker sold us his bridge. He never said a word about the road.');
  assert.equal(paid.length, 4);
  const scene = day3HomeRadio({gas: 83, riders: 2, tollPaid: false, overPlate: unitsOverPlate});
  assert(scene.lines.every(line => line.speaker === 'moss' && line.radio === true));
  assert.deepEqual(scene.choices.map(choice => choice.words), ["Keep to the road. I'll keep them off her.", 'Take her over the open ground.']);
  for (const line of [...scene.lines, ...scene.choices]) assert(!/[–—]/.test(line.words), 'no dashes');
});

test('the riders at the bend: two at Watching, three at Raiding or worse, one fewer on Easy', () => {
  const ledger = feud => ({...night3().ledger, feud});
  assert.deepEqual(['Watching', 'Raiding', 'Hunting'].map(feud => day3BendRiders(ledger(feud), 'medium')), [2, 3, 3]);
  assert.deepEqual(['Watching', 'Raiding', 'Hunting'].map(feud => day3BendRiders(ledger(feud), 'hard')), [2, 3, 3]);
  assert.deepEqual(['Watching', 'Raiding', 'Hunting'].map(feud => day3BendRiders(ledger(feud), 'easy')), [1, 2, 2]);
});

// A car placed on the open land at (x, z), facing `heading`, at `kmh`.
const placeCar = (app, at, heading, kmh) => {
  const near = app.duel.course.nearest(at.x, at.z);
  placeActor(app.duel, app.duel.state, {...near, headingError: heading - app.duel.course.at(near.s).heading}, kmh / 1.609344);
};

test('in the App the scout paces Bess, is stopped by a hit while the car closes, and the road home is short and clear', () => {
  withDay3(world => world, ({app, world, tick, stepId, startRoad, endRoad, tell, choose}) => {
    const said = [], callout = app.duel._storyCallout.bind(app.duel);
    app.duel._storyCallout = (text, ...rest) => { said.push(text); return callout(text, ...rest); };
    startRoad();
    assert.equal(stepId(), 'road-well');
    tick(.2);
    const step = world().job.steps[world().job.stepIndex];
    const scout = world().actors.find(actor => actor.id === step.day3Scout.id);
    assert(scout, 'the scout waits at his post');
    assert.equal(scout.vehicleLook, 'ash-scout-bike');
    // Bess comes level with his post, and he rides beside her.
    const bess = world().actors.find(actor => actor.id === step.actorId);
    const level = step.path.findIndex(place => alongPath(step.path, place.position).metres >= step.day3Scout.startAlong + 150);
    bess.position = {...step.path[level].position};
    bess.pathIndex = level;
    tick(.2);
    assert.equal(world().job.stepState.scout.phase, 'pacing');
    assert(said.some(text => /There's a rider on our (right|left), keeping pace with us/.test(text)));
    assert(world().chapter.mapMarks.some(mark => mark.id === scout.id && mark.kind === 'rider'), 'the small map marks him');
    // The car comes within 120 m: he bolts.
    const toward = Math.atan2(scout.position.x - bess.position.x, scout.position.z - bess.position.z);
    placeCar(app, {x: scout.position.x - Math.sin(toward) * 100, z: scout.position.z - Math.cos(toward) * 100}, toward, 0);
    tick(.1);
    assert.equal(world().job.stepState.scout.phase, 'bolting');
    // His bike ridden into the car standing still does not stop him.
    const ahead = {x: scout.position.x + Math.sin(scout.heading) * 2, z: scout.position.z + Math.cos(scout.heading) * 2};
    placeCar(app, ahead, scout.heading + Math.PI, 0);
    tick(1 / 60);
    assert.equal(world().job.stepState.scout.phase, 'bolting', 'touching a car that stands still');
    // The car driven into him from behind does.
    const behind = {x: scout.position.x - Math.sin(scout.heading) * 2, z: scout.position.z - Math.cos(scout.heading) * 2};
    placeCar(app, behind, scout.heading, 100);
    tick(1 / 60);
    assert.equal(world().job.stepState.scout.phase, 'stopped');
    assert(scout.riderThrown, 'his rider flies');
    assert(said.includes("Moss: He flew farther than his bike did. He'll be walking home, and it's a long walk."));
    tick(4);
    assert(Math.abs(scout.lean - DAY_3_SCOUT.fallLean) < 1e-9, 'his bike falls over');
    assert.equal(scout.speed, 0);
    endRoad();
    assert.equal(world().chapter.scoutStopped, true);
    assert.equal(stepId(), 'meet-bridge');
    tell(3);
    choose('Pay the toll.');
    tell(1);
    endRoad();
    assert.equal(stepId(), 'road-home', 'no call from Moss when the scout was stopped');
    const home = world().job.steps[world().job.stepIndex];
    assert(Math.abs(pathLength(pointsOf(home)) - 450) < 1);
    assert.deepEqual(home.gasRaids, []);
    assert.equal(home.startLineId, 'day-3-scout.nobody');
  });
});

test('in the App a scout who got home brings the call, and both of its answers reach the kiln', () => {
  for (const [answer, difficulty, riders] of [['Keep to the road.', 'medium', 2], ['Keep to the road.', 'easy', 1],
    ['Take her over the open ground.', 'medium', 2]]) {
    withDay3(world => world, ({app, world, tick, stepId, startRoad, endRoad, tell, choose, homeRadio}) => {
      app.cpuDifficulty = difficulty;
      startRoad();
      assert.equal(app.duel.state.cpuDifficulty, difficulty);
      endRoad();
      assert.equal(world().chapter.scoutStopped, false);
      tell(3);
      choose('Pay the toll.');
      tell(1);
      endRoad();
      assert.equal(stepId(), 'home-radio');
      const call = world().job.steps[world().job.stepIndex].scene.lines.map(line => line.words);
      assert.equal(call[0], 'Clinker sold us his bridge. He never said a word about the road.');
      assert.equal(call[1], `That scout got home before us. ${riders === 1 ? "There's one rider" : 'There are two riders'} waiting at the bend before the gate.`);
      assert.equal(call[3], "Over the open ground, she'll come home with 94 units, which is 4 embers instead of 5.");
      assert(homeRadio(answer));
      const road = world().job.steps[world().job.stepIndex];
      if (answer === 'Keep to the road.') {
        assert.equal(stepId(), 'road-home');
        assert(Math.abs(pathLength(pointsOf(road)) - 700) < 1);
        assert.equal(road.gasRaidCount, riders);
        assert(road.gasRaiders.every(rider => rider.turnsOnCar), 'the riders at the bend turn on the car');
        assert.equal(road.gasRaids.length, 1);
        assert(Math.abs(road.gasRaids[0].share * 700 - 300) < 1, 'the riders come out when she is about 300 m along');
      } else {
        assert.equal(stepId(), 'road-plate');
        assert.equal(road.plate.bumps.length, 6);
      }
      endRoad();
      tick(4);
      assert.equal(stepId(), 'kiln');
    });
  }
});

test('the day ends with the same ledger for a stopped and an escaped scout that brought home the same gas', () => {
  const day = chooseDay3(createDay3(night3()), 'bridge');
  const stopped = finishDay3({...day, scoutStopped: true}, {gas: 77});
  const escaped = finishDay3({...day, scoutStopped: false}, {gas: 77});
  assert.deepEqual(stopped.ledger, escaped.ledger);
  assert.deepEqual(stopped.world, escaped.world);
  assert.deepEqual(day3Outcome({...day, gas: 77, scoutStopped: true}), day3Outcome({...day, gas: 77, scoutStopped: false}));
  assert(!JSON.stringify(stopped.ledger).includes('scout'), 'nothing about the scout is saved');
});

test("the second rider is one of Day 3's own riders and turns on the car (DAY-3-BRIDGE-FIGHT)", () => {
  const well = stepOf(day3Job(37, {world: night3()}), 'road-well');
  assert.equal(well.gasRaiders.length, 1);
  assert(well.gasRaiders.every(rider => rider.turnsOnCar));
});

test('a wreck on the well road ends the day as the tow does', () => {
  withDay3(world => world, ({app, world, stepId, startRoad, tell, tick}) => {
    startRoad();
    world().job.stepState.gas = 63;
    app.duel.state.combatWrecking = true;
    tick();
    assert.equal(stepId(), 'towed-at-dawn', 'Bess does not come home full on the running board');
    assert.equal(world().chapter.dawnLight, true, 'the tow is lit as a dawn (DAY-3-LOOKS)');
    tick(8);
    assert.equal(stepId(), 'kiln');
    tell(1);
    assert.equal(savedLedger(app.profile).night, 4);
    assert.equal(savedLedger(app.profile).stocks.embers, 1);
    assert(savedLedger(app.profile).marks.includes('day-3-player-car-wrecked'));
    assert.equal(savedOpenRecord(app.profile).car.armour, 0);
  });
});
