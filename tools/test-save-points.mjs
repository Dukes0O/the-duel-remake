import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {App} from '../src/app.js';
import {createResultsScreen} from '../src/screen-results.js';
import {arenaPauseScreen} from '../src/screen-arena.js';
import {worldMapFrame} from '../src/world/world-hud.js';
import {runOpenRoamAction, yardHomeScreen} from '../src/screen-yard-home.js';
import {OUTPOSTS_WORLD} from '../src/world/neighbours/content/outposts-world.js';
import {ROAD_NET} from '../src/world/scablands-road.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {ROAD_SAVE_POINTS, SAVE_POINT_PLACES} from '../src/world/open/save-point-places.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {PLAYERS_KEY, activePlayer, loadPlayers, replacePlayerProfile, savePlayers} from '../src/progression.js';
import {EMBER_JOBS, emberRuns} from '../src/story/ember-save.js';
import {bankHearth, createLedger} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {settleNight2} from '../src/story/night-2-save.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {night2Opening} from '../src/world/jobs/night-2.js';
import {daySecondsOf, DUSK_START, outingAvailable} from '../src/world/open/day-rule.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {savedOpenRecord, settleOpenHearth, settleOpenSavePoint, settleOpenWorld} from '../src/world/open/open-save.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {routineFor} from '../src/world/open/routine-run-rule.js';
import {EXILE_CAMP, insideTinTown} from '../src/world/tin-town-exile-places.js';
import {deliverAmends} from '../src/world/open/tin-town-exile.js';
import {setTinTownExile} from '../src/world/jobs/people-harm-runtime.js';

const flags = createFeatureFlags({storage: null, qa: true,
  search: '?flags=save-points,story-choices,story-everburn,scablands-runs'});
const production = createFeatureFlags({storage: null, qa: false, search: '?flags=save-points'});
const pointId = 'glasshouse';
const time = 975.5;
const fixture = name => JSON.parse(readFileSync(new URL('./fixtures/saves/' + name, import.meta.url))).storage;
const oldFixture = fixture('26-story-open.json');
const currentFixture = fixture('27-story-save-point.json');
const profileOf = store => activePlayer(loadPlayers(store)).profile;
const jobOf = app => app.duel.state.arena.worldJob;
const marksOf = profile => ({ledger: savedLedger(profile), open: savedOpenRecord(profile)});

function memoryStorage(source = oldFixture) {
  const values = new Map(Object.entries(source).map(([key, value]) => [key, JSON.stringify(value)]));
  return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)};
}

function commit(store, profile) {
  const players = loadPlayers(store);
  return savePlayers(replacePlayerProfile(players, players.activePlayerId, profile), store);
}

function appAtYard(store) {
  globalThis.localStorage = store;
  globalThis.cancelAnimationFrame = () => {};
  const app = new App();
  app.audio.unlock = () => {};
  app.duel.featureFlags = flags;
  assert(app.visitWasteland());
  app.advance(8);
  assert(app.isYardHomeActive());
  return app;
}

// TOWN-SWITCH-SPLIT: the five outpost stops belong to the story's land, so `story-choices` shows them, not the town screen's switch.
const withoutStory = {enabled: id => id !== 'story-choices' && flags.enabled(id)};

function seedPoint(store, id) {
  const profile = profileOf(store);
  assert(commit(store, {...profile, story: {...profile.story,
    open: {...profile.story.open, savePointId: id}}}));
  return store.getItem(PLAYERS_KEY);
}

function finishableJob(app, world) {
  const job = {id: 'save-point-test/outing', seed: world.seed, open: {world},
    steps: [{kind: 'reach', place: NIGHT_2_SITES.car, radius: 20_000}]};
  assert(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}));
  return jobOf(app);
}

function reward(world) {
  return applyEffects(world, {id: 'save-point-test/reward', effects: [
    {type: 'find', site: 'radio-hill'},
    {type: 'scrap', by: 17},
    {type: 'thread', id: 'burned-camp', to: 'scout'},
  ]}).world;
}

function nextStep(world) {
  return applyEffects(world, {id: 'save-point-test/after-checkpoint', effects: [
    {type: 'scrap', by: 6},
    {type: 'thread', id: 'burned-camp', to: 'rim'},
  ]}).world;
}

function checkpoint(profile, atStart, world, options = {}) {
  return settleOpenSavePoint(profile, world,
    {atStart, savedAtStart: marksOf(profile), pointId, daySeconds: time, flags, ...options});
}

test('a reward survives a quit and a finish in the next outing exactly once', () => {
  const store = memoryStorage(), before = profileOf(store);
  const first = appAtYard(store);
  assert(first.startOpenRoam());
  const outing = jobOf(first), atStart = outing.definition.open.world;
  outing.open.world = reward(outing.open.world);
  const kept = checkpoint(before, atStart, outing.open.world, {savedAtStart: outing.savedOpenAtStart});
  assert(kept.ok, kept.reason);
  assert(commit(store, kept.profile));

  // Close the first session after saving and make a fresh App against the same in-memory registry.
  const next = appAtYard(store), reopened = worldForProfile(next.profile);
  assert.equal(reopened.open.savePointId, pointId);
  assert.equal(daySecondsOf(reopened), time);
  assert.equal(reopened.ledger.night, atStart.ledger.night);
  assert.deepEqual(reopened.ledger.stocks, atStart.ledger.stocks);
  assert(reopened.open.found.includes('radio-hill'));
  assert.equal(reward(reopened), reopened);

  finishableJob(next, reopened);
  next.advance(4);
  assert.equal(next.duel.state.arena.result.settlementSaved, true);
  assert.equal(profileOf(store).wasteland.scrap, before.wasteland.scrap + 17);
});

test('starting again keeps the finished beat and plays the next step again', () => {
  const store = memoryStorage(), before = profileOf(store), start = worldForProfile(before);
  const boundary = reward(start);
  const saved = checkpoint(before, start, boundary);
  assert(saved.ok, saved.reason);
  assert(commit(store, saved.profile));

  // A failed/abandoned attempt offers no completed result to settle.
  const attempt = appAtYard(store);
  const job = finishableJob(attempt, worldForProfile(attempt.profile));
  job.open.world = nextStep(job.open.world);
  assert.equal(job.open.world.open.threads['burned-camp'].beat, 'rim');
  assert(attempt.leaveWorldJob());
  assert.equal(attempt.duel.state.arena.result.settlementSaved, false);

  const restarted = appAtYard(store);
  const resumed = worldForProfile(restarted.profile);
  assert.equal(resumed.open.threads['burned-camp'].beat, 'scout');
  assert.equal(resumed.scrap, start.scrap + 17);
  assert.equal(resumed.open.savePointId, pointId);
  const replay = finishableJob(restarted, resumed);
  replay.open.world = nextStep(replay.open.world);
  restarted.advance(4);
  const final = profileOf(store);
  assert.equal(final.wasteland.scrap, start.scrap + 23);
  assert.equal(savedOpenRecord(final).threads['burned-camp'].beat, 'rim');
});

test('after exile, Start in Tin Town resumes the same save outside the gate (HARM-THROWN-OUT)', () => {
  const store = memoryStorage(currentFixture);
  const original = profileOf(store);
  const night = savedLedger(original).night;
  const people = Object.fromEntries(['tin-cook', 'tin-porter'].map(id => [id, {kind: 'resident', health: 0, night}]));
  const amends = Object.keys(people).map(personId => ({personId, deliveredKg: 0}));
  const data = {...savedOpenRecord(original), peopleHarm: {version: 1, people, killings: 2, warned: true},
    tinTownExile: {version: 1, gateClosed: true, amends}};
  assert(commit(store, {...original, story: {...original.story, open: data}}));
  const app = appAtYard(store), saved = profileOf(store);
  app.duel.featureFlags = {enabled: id => id === 'people-harm' || flags.enabled(id)};
  assert(app.startOpenRoam(), 'open the return choice');
  assert.equal(app.openRoamReturnPrompt().id, 'glasshouse', 'an outside save remains a valid separate choice');
  assert(app.chooseOpenRoamReturn('tin-town'), 'choose Start in Tin Town');
  const {fighter} = app.duel.state;
  assert(!insideTinTown(fighter), 'the player arrives on the outside of the gate');
  assert(Math.hypot(fighter.x - EXILE_CAMP.footStart.x, fighter.z - EXILE_CAMP.footStart.z) < 1);
  const {open, ledger, scrap} = jobOf(app).open.world;
  assert.deepEqual({open, ledger, scrap}, {open: savedOpenRecord(saved), ledger: savedLedger(saved), scrap: saved.wasteland.scrap});
  assert.deepEqual(profileOf(store), saved, 'returning in another place keeps the same saved progress');
  const {state, course, featureFlags} = app.duel;
  const pause = arenaPauseScreen(state, {metric: () => '', action: label => label, featureFlags});
  assert(pause.extra.includes(EXILE_CAMP.name + '. Amends: 0 of 2 delivered.'));
  assert(worldMapFrame({state, course, model: {}}).actors.some(row => row.id === EXILE_CAMP.id));
});

test('the camp banks free roam at dusk and keeps an unfinished chapter at its opening', () => {
  const base = profileOf(memoryStorage(currentFixture));
  const harmFlags = {enabled: id => ['story-choices', 'people-harm'].includes(id)};
  for (const night of [2, 6]) {
    const ledger = {...savedLedger(base), night};
    const start = worldForProfile({...base, story: {...base.story, ledger}});
    const people = {'tin-cook': {kind: 'resident', health: 0, night}, 'tin-porter': {kind: 'resident', health: 0, night}};
    const peopleHarm = {version: 1, people, killings: 2, warned: true};
    const tinTownExile = {version: 1, gateClosed: true, amends: Object.keys(people).map(personId => ({personId, deliveredKg: 0}))};
    const open = {...start.open, peopleHarm, tinTownExile, savePointId: EXILE_CAMP.id, day: {night, seconds: DUSK_START + 1}};
    const profile = {...base, story: {...base.story, ledger, open}};
    const kept = settleOpenHearth(profile, {...start, open}, {night, storyChoices: true, featureFlags: harmFlags});
    assert(kept.ok && kept.changed, kept.reason);
    const record = savedOpenRecord(kept.profile);
    assert.equal(record.savePointId, EXILE_CAMP.id);
    assert.deepEqual(record.day, {night: night === 2 ? night : night + 1, seconds: 0});
    assert.deepEqual(record.tinTownExile, tinTownExile);
    assert.deepEqual(record.peopleHarm, peopleHarm);
    assert.equal(savedLedger(kept.profile).night, record.day.night);
    if (night === 2) {
      assert.deepEqual(savedLedger(kept.profile), ledger);
      continue;
    }

    const store = memoryStorage(currentFixture);
    assert(commit(store, profile));
    const app = appAtYard(store), {duel} = app;
    duel.featureFlags = {enabled: id => ['people-harm', 'hidden-road'].includes(id)};
    assert(app.startOpenRoam());
    duel.state.countdown = 0;
    moveTo(app, EXILE_CAMP.fire);
    const tick = () => duel.step(1 / 60);
    tick(); tick();
    duel.setInput({interact: true});
    tick(); tick();
    duel.setInput({interact: false});
    const job = jobOf(app);
    for (let i = 0; i < 12 && !duel.state.arena.result; i++) {
      const screen = job.job.stepState.screen;
      if (screen) assert(duel.talkInput(screen.phase === 'options'
        ? {type: 'select', index: 0} : {type: 'advance'}, screen));
      tick();
    }
    assert.equal(job.roamExit.to, 'hearth-bank');
    assert.equal(duel.state.arena.result.settlementSaved, true);
    const banked = profileOf(store);
    assert.equal(savedLedger(banked).night, 7);
    assert.deepEqual(savedOpenRecord(banked).day, {night: 7, seconds: 0});
    assert.equal(savedOpenRecord(banked).savePointId, EXILE_CAMP.id);
  }
});

test('after amends, a refused hearth arrival leaves the chapter locked until a personal save succeeds', () => {
  const store = memoryStorage(currentFixture), base = profileOf(store);
  const night = 2, ledger = {...savedLedger(base), night};
  const people = {'tin-cook': {kind: 'resident', health: 0, night}, 'tin-porter': {kind: 'resident', health: 0, night}};
  const peopleHarm = {version: 1, people, killings: 2, warned: true};
  const tinTownExile = {version: 1, gateClosed: true, amends: [
    {personId: 'tin-cook', deliveredKg: 2000}, {personId: 'tin-porter', deliveredKg: 1800}]};
  const open = {...savedOpenRecord(base), savePointId: EXILE_CAMP.id, peopleHarm, tinTownExile,
    day: {night, seconds: 0}};
  assert(commit(store, {...base, story: {...base.story, ledger, open}}));

  const app = appAtYard(store), harmOnly = {enabled: id => ['people-harm', 'hidden-road'].includes(id)};
  app.duel.featureFlags = harmOnly;
  assert(app.startOpenRoam(), 'the saved campsite is reachable even with the optional chapter switch off');
  app.advance(3.2);
  assert(!insideTinTown(app.duel.state.fighter));
  const job = jobOf(app), before = store.getItem(PLAYERS_KEY);
  setTinTownExile(job, deliverAmends(job.tinTownExile, 'tin-porter', 200));
  assert.equal(job.tinTownExile.gateClosed, false);
  assert.equal(store.getItem(PLAYERS_KEY), before, 'unloading does not itself write a save');
  app.duel.featureFlags = {enabled: id => id === 'story-choices' || harmOnly.enabled(id)};
  moveTo(app, NIGHT_2_SITES.hearthFront.position);
  const write = store.setItem;
  store.setItem = () => { throw new Error('Test quota exhausted'); };
  app.advance(.1);
  assert.equal(store.getItem(PLAYERS_KEY), before);
  assert.equal(job.savePointVisit.saved, false);
  store.setItem = write;
  app.advance(1.2);
  const accepted = profileOf(store), reopen = savedOpenRecord(accepted);
  assert.equal(reopen.tinTownExile.gateClosed, false);
  assert.equal(reopen.savePointId, null);
  assert.equal(reopen.tinTownExile.amends[1].deliveredKg, 2000);
  assert.equal(savedLedger(accepted).night, 2);
  assert(app.returnToYard());
  assert(app.startNight2(), 'the unfinished chapter can actually begin from its original opening');
  assert.equal(jobOf(app).definition.id, 'story-night-2');
});

test('Bess uses the outing once on departure and quitting pays no delivery', () => {
  const store = memoryStorage(currentFixture), before = profileOf(store);
  assert(commit(store, {...before, story: {...before.story,
    ember: {read: true, jobs: EMBER_JOBS, feud: 1, runs: 3}}}));
  const first = appAtYard(store), beforeRoad = first.profile;
  assert(first.gasRun('long'));
  assert(jobOf(first).definition.routineRun);
  const reserved = profileOf(store);
  assert.equal(reserved.story.open.outingNight, savedLedger(beforeRoad).night);
  assert(first.leaveWorldJob());

  const resumed = appAtYard(store), world = worldForProfile(resumed.profile);
  assert.equal(outingAvailable(world), false);
  assert.equal(routineFor(world).handNight, world.ledger.night);
  assert.equal(routineFor(world).lastDelivery, null);
  assert.equal(routineFor(world).tally.runs, 0);
  assert.equal(resumed.profile.wasteland.scrap, beforeRoad.wasteland.scrap);
  assert.equal(emberRuns(resumed.profile), emberRuns(beforeRoad));
  assert.deepEqual(savedLedger(resumed.profile), savedLedger(beforeRoad));
  assert.equal(world.open.savePointId, pointId);
  assert.equal(daySecondsOf(world), time);

  // Retrying the same trip already has a reservation. It writes no new payment or delivery.
  assert(resumed.gasRun('long'));
  assert.deepEqual(profileOf(store), reserved);
});

test('a continuing outing installs both starting marks only after a successful write', () => {
  const store = memoryStorage(), app = appAtYard(store), before = profileOf(store);
  const job = finishableJob(app, worldForProfile(before));
  const atStart = job.definition.open.world, savedAtStart = job.savedOpenAtStart;
  job.open.world = reward(job.open.world);
  // A separate wallet change belongs to the current durable profile.
  assert(commit(store, {...before, wasteland: {...before.wasteland, scrap: atStart.scrap + 4}}));
  const current = profileOf(store);
  const kept = checkpoint(current, atStart, job.open.world, {savedAtStart});
  assert(kept.ok, kept.reason);
  assert.equal(kept.profile.wasteland.scrap, atStart.scrap + 21);
  assert.equal(kept.atStart.scrap, atStart.scrap + 17);

  const denied = {...store, setItem() { throw Error('Write denied'); }};
  assert.equal(commit(denied, kept.profile), false);
  assert.deepEqual(profileOf(store), current);
  assert.equal(job.definition.open.world, atStart);
  assert.equal(job.savedOpenAtStart, savedAtStart);

  assert(commit(store, kept.profile));
  job.definition.open.world = kept.atStart;
  job.savedOpenAtStart = kept.savedAtStart;
  assert.deepEqual(job.savedOpenAtStart, marksOf(profileOf(store)));
  const stale = checkpoint(profileOf(store), atStart, job.open.world, {savedAtStart});
  assert.equal(stale.ok, false);
  assert.equal(stale.savedAtStart, undefined);
  job.open.world = nextStep(job.open.world);
  app.advance(4);
  assert.equal(app.duel.state.arena.result.settlementSaved, true);
  assert.equal(profileOf(store).wasteland.scrap, atStart.scrap + 27);
});

test('pre-save-point careers keep their bytes on read and start at the hearth', () => {
  const store = memoryStorage(), before = store.getItem(PLAYERS_KEY), profile = profileOf(store);
  const migrated = savedOpenRecord(profile);
  assert.deepEqual(migrated, {...profile.story.open, version: 2, savePointId: null});
  assert.equal(store.getItem(PLAYERS_KEY), before);
  const roam = openRoamJob(profile);
  assert.equal(roam.open.world.open.savePointId, null);
  assert.deepEqual(roam.steps[0].footStart, {...NIGHT_2_SITES.hearthFront.position, heading: Math.PI});
  assert.equal(settleOpenWorld(profile, roam.open.world).profile, profile);
  const devOff = checkpoint(profile, roam.open.world, reward(roam.open.world), {flags: production});
  assert.equal(devOff.ok, false);
  assert.equal(devOff.profile, profile);
});

test('a v2 fixture reads its place and only a hearth bank resets it and starts dawn', () => {
  const profile = profileOf(memoryStorage(currentFixture)), world = worldForProfile(profile);
  assert.equal(world.open.savePointId, pointId);
  assert.equal(daySecondsOf(world), time);
  const attempted = checkpoint(profile, world, reward(world), {daySeconds: -1});
  assert.equal(attempted.ok, false);
  assert.equal(attempted.profile, profile);
  const bank = settleOpenHearth(profile, world, {night: world.ledger.night, storyChoices: true});
  assert(bank.ok, bank.reason);
  const dawn = worldForProfile(bank.profile);
  assert.equal(dawn.ledger.night, world.ledger.night + 1);
  assert.equal(daySecondsOf(dawn), 0);
  assert.equal(dawn.open.savePointId, null);
});

test('banking the first telling of Night 2 also leaves the last save at the hearth', () => {
  const before = profileOf(memoryStorage(currentFixture));
  const opening = night2Opening(savedLedger(before).seed), ledger = createLedger(opening);
  const profile = {...before, story: {...before.story, ledger: {version: 1, ...ledger},
    open: {...before.story.open, day: {night: ledger.night, seconds: time}}}};
  const chapter = {completed: true, opening, ledger: bankHearth(ledger).ledger, journal: []};
  const banked = settleNight2(profile, chapter, {flags});
  assert(banked.ok && banked.changed, banked.reason);
  assert.equal(savedOpenRecord(profile).savePointId, pointId);
  assert.equal(savedOpenRecord(banked.profile).savePointId, null);
  assert.equal(daySecondsOf(worldForProfile(banked.profile)), 0);
  assert.equal(banked.profile.wasteland.scrap, profile.wasteland.scrap);
});

function moveToPoint(app, id, onFoot = true, dx = 0) {
  const point = SAVE_POINT_PLACES.find(row => row.id === id).position(jobOf(app), app.duel.featureFlags);
  assert(point, 'the outing has a position for ' + id);
  moveTo(app, {x: point.x + dx, z: point.z}, onFoot);
}

function moveTo(app, {x, z}, onFoot = true) {
  const {state, course} = app.duel;
  const y = scablandsSurfaceHeightAt(x, z);
  const nearby = course.nearest(x, z);
  state.onFoot = onFoot;
  if (onFoot) {
    Object.assign(state.fighter, {x, y, z, groundY: y, s: nearby.s, lateral: nearby.lateral, speed: 0});
  } else {
    Object.assign(state, {s: nearby.s, lateral: nearby.lateral, groundHeight: y, speedMph: 0});
  }
}

test('quitting discards changes after a save and both choices reopen the same progress', () => {
  const store = memoryStorage(), first = appAtYard(store), before = profileOf(store);
  assert(first.startOpenRoam());
  assert.equal(first.openRoamReturnPrompt(), null, 'an old career opens without a question');
  first.advance(4);
  jobOf(first).open.world = reward(jobOf(first).open.world);
  first.duel.state.armor = 57;
  moveToPoint(first, 'dry-dam');
  first.advance(.1);
  const kept = profileOf(store), bytes = store.getItem(PLAYERS_KEY);
  assert.equal(savedOpenRecord(kept).savePointId, 'dry-dam');
  assert.equal(kept.wasteland.scrap, before.wasteland.scrap + 17);
  jobOf(first).open.world = nextStep(jobOf(first).open.world);
  assert(first.leaveWorldJob());
  assert.equal(first.duel.state.arena.result.settlementSaved, false);
  assert.equal(store.getItem(PLAYERS_KEY), bytes);

  const resumed = [];
  for (const choice of ['saved', 'tin-town']) {
    const app = appAtYard(store);
    assert(app.startOpenRoam());
    assert(app.isYardHomeActive(), 'asking the question does not start the outing');
    assert.equal(app.openRoamReturnPrompt().name, 'The Dry Dam');
    assert(app.chooseOpenRoamReturn('cancel'));
    assert(app.isYardHomeActive());
    assert.equal(app.openRoamReturnPrompt(), null);
    assert.equal(store.getItem(PLAYERS_KEY), bytes, 'cancelling preserves the saved career');
    assert(app.startOpenRoam());
    assert(app.chooseOpenRoamReturn(choice));
    assert.equal(app.openRoamReturnPrompt(), null);
    const {state, course} = app.duel;
    const job = jobOf(app), car = course.worldAt(state.s, state.lateral);
    assert.equal(state.onFoot, true);
    assert.equal(state.armor, 57);
    assert.equal(job.open.daySeconds, savedOpenRecord(kept).day.seconds);
    resumed.push({world: job.open.world, car: state.car});
    const stop = SAVE_POINT_PLACES.find(point => point.id === 'dry-dam').position(job);
    if (choice === 'saved') {
      assert(Math.hypot(state.fighter.x - stop.x, state.fighter.z - stop.z) < 18);
      assert(Math.hypot(state.fighter.x - car.x, state.fighter.z - car.z) < 3.5);
      app.advance(5);
      assert.equal(store.getItem(PLAYERS_KEY), bytes, 'a resumed visit does not immediately save again');
      moveToPoint(app, 'dry-dam', true, 30);
      app.advance(.1);
      moveToPoint(app, 'dry-dam');
      app.advance(.1);
      const next = savedOpenRecord(profileOf(store));
      assert(next.day.seconds > savedOpenRecord(kept).day.seconds, 'leaving and returning opens a new visit');
      assert.equal(profileOf(store).wasteland.scrap, kept.wasteland.scrap);
      assert(commit(store, kept));
    } else {
      const hearth = NIGHT_2_SITES.hearthFront.position;
      assert(Math.hypot(state.fighter.x - hearth.x, state.fighter.z - hearth.z) < 2);
      assert(Math.hypot(car.x - NIGHT_2_SITES.car.x, car.z - NIGHT_2_SITES.car.z) < 2);
      assert.equal(store.getItem(PLAYERS_KEY), bytes, 'the lift to Tin Town does not write a new save');
    }
  }
  assert.deepEqual(resumed[0], resumed[1]);
});

test('restart starts at the durable point and drops the current attempt', () => {
  const store = memoryStorage(currentFixture), app = appAtYard(store), before = store.getItem(PLAYERS_KEY);
  const kept = worldForProfile(profileOf(store));
  assert(app.startOpenRoam());
  assert(app.chooseOpenRoamReturn('tin-town'));
  const previous = jobOf(app);
  previous.open.world = nextStep(previous.open.world);
  app.duel.state.armor = 1;
  assert(app.worldJobAgain());
  const next = jobOf(app), {fighter} = app.duel.state;
  assert.notEqual(next, previous);
  const camp = SAVE_POINT_PLACES.find(point => point.id === pointId).position(next);
  assert(Math.hypot(fighter.x - camp.x, fighter.z - camp.z) < 24);
  assert.deepEqual(next.open.world.open, kept.open);
  assert.deepEqual(next.open.world.ledger, kept.ledger);
  assert.equal(next.open.world.scrap, kept.scrap);
  assert.equal(next.open.daySeconds, time);
  assert.equal(app.openRoamReturnPrompt(), null);
  assert.equal(store.getItem(PLAYERS_KEY), before);
});

test('a different active player cannot use the old yard choice or restart its outing', () => {
  function switchPlayer(store) {
    const registry = loadPlayers(store);
    const other = {...registry.players[0], id: 'other-driver', name: 'Other Driver'};
    assert(savePlayers({...registry, players: [...registry.players, other], activePlayerId: other.id}, store));
    return store.getItem(PLAYERS_KEY);
  }
  const store = memoryStorage(currentFixture), app = appAtYard(store);
  assert(app.startOpenRoam());
  const switched = switchPlayer(store);
  assert.equal(app.chooseOpenRoamReturn('saved'), false);
  assert.equal(app.openRoamReturnPrompt(), null);
  assert(app.isYardHomeActive());
  assert.equal(app.startOpenRoam(), false);
  assert.equal(store.getItem(PLAYERS_KEY), switched);

  const secondStore = memoryStorage(currentFixture), second = appAtYard(secondStore);
  assert(second.startOpenRoam());
  assert(second.chooseOpenRoamReturn('saved'));
  const previous = jobOf(second), secondSwitched = switchPlayer(secondStore);
  assert.equal(second.restartOpenRoamFromSave(), false);
  assert.equal(jobOf(second), previous);
  assert.equal(secondStore.getItem(PLAYERS_KEY), secondSwitched);
});

test('the switch-off path and an unknown point preserve the hearth arrival', () => {
  const store = memoryStorage(currentFixture);
  const app = appAtYard(store);
  app.duel.featureFlags = {enabled: id => id !== 'save-points' && flags.enabled(id)};
  assert(app.startOpenRoam());
  assert.equal(app.openRoamReturnPrompt(), null);
  assert.deepEqual(jobOf(app).definition.steps[0].carStart, NIGHT_2_SITES.car);
  app.advance(4);
  const start = profileOf(store).wasteland.scrap;
  jobOf(app).open.world = nextStep(jobOf(app).open.world);
  assert(app.leaveWorldJob());
  assert.equal(profileOf(store).wasteland.scrap, start + 6, 'switch-off Leave still settles the outing');

  const profile = profileOf(store);
  assert(commit(store, {...profile, story: {...profile.story,
    open: {...profile.story.open, savePointId: 'missing-stop'}}}));
  const unknown = appAtYard(store), bytes = store.getItem(PLAYERS_KEY);
  assert(unknown.startOpenRoam());
  assert.equal(unknown.openRoamReturnPrompt(), null);
  assert.deepEqual(jobOf(unknown).definition.steps[0].carStart, NIGHT_2_SITES.car);
  assert.equal(store.getItem(PLAYERS_KEY), bytes);
});

test('the places cover every road end, with one ID when roads share a stop', () => {
  const ids = SAVE_POINT_PLACES.map(point => point.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ROAD_SAVE_POINTS.flatMap(point => point.roads).sort(), ROAD_NET.roads.map(road => road.id).sort());
  for (const row of ROAD_SAVE_POINTS) {
    const point = SAVE_POINT_PLACES.find(point => point.id === row.id);
    const at = point.position();
    for (const id of row.roads) assert.deepEqual(ROAD_NET.road(id).points.at(-1), at);
  }
});

test('arriving on foot or by car writes once per visit and only pays new scrap', () => {
  const store = memoryStorage(), app = appAtYard(store), before = profileOf(store);
  assert(app.startOpenRoam());
  app.advance(4);
  const job = jobOf(app), notices = [], cues = [];
  app.duel.onStoryCaption = line => { if (line.startsWith('Saved at ')) notices.push(line); };
  app.audio.context = {state: 'running'};
  app.audio._playCue = cue => { if (cue === 'story.journal.note') cues.push(cue); };
  let writes = 0;
  globalThis.localStorage = {...store, setItem(key, value) {
    if (key === PLAYERS_KEY) writes++;
    store.setItem(key, value);
  }};

  job.open.world = reward(job.open.world);
  app.duel.state.armor = 57;
  // This visit is on the return leg of the outing.
  const hearth = NIGHT_2_SITES.hearthFront.position;
  moveTo(app, {x: hearth.x + 251, z: hearth.z});
  app._checkOpenSavePoint(app.duel.state);
  moveToPoint(app, 'tin-town-east-road');
  app.advance(.1);
  const first = profileOf(store);
  assert.equal(writes, 1);
  assert.equal(savedOpenRecord(first).savePointId, 'tin-town-east-road');
  assert.equal(savedOpenRecord(first).car.armour, 57);
  assert.equal(first.wasteland.scrap, before.wasteland.scrap + 17);
  const firstClock = savedOpenRecord(first).day.seconds;
  assert(firstClock > 0 && firstClock <= job.open.daySeconds);
  app.advance(.5);
  moveToPoint(app, 'tin-town-east-road', true, 20);
  app.advance(.2);
  assert.equal(writes, 1, 'standing still or moving just past the edge does not save again');

  job.open.world = nextStep(job.open.world);
  moveToPoint(app, 'dry-dam', false);
  app.advance(.1);
  const second = profileOf(store);
  assert.equal(writes, 2);
  assert.equal(savedOpenRecord(second).savePointId, 'dry-dam');
  assert(savedOpenRecord(second).day.seconds > firstClock);
  assert.equal(second.wasteland.scrap, before.wasteland.scrap + 23);
  assert.deepEqual(job.savedOpenAtStart, marksOf(second));
  assert.deepEqual(notices, ['Saved at Tin Town’s East Road entrance', 'Saved at The Dry Dam']);
  assert.equal(cues.length, 2);

  moveToPoint(app, 'tin-town-east-road');
  app.advance(.1);
  assert.equal(writes, 3, 'returning after departure counts as a new visit');
  assert(app.leaveWorldJob());
  assert.equal(profileOf(store).wasteland.scrap, before.wasteland.scrap + 23);
});

test('an unfinished step and a failed write leave the last saved progress and pay in force', () => {
  const store = memoryStorage(), app = appAtYard(store), before = profileOf(store);
  assert(app.startOpenRoam());
  app.advance(4);
  const job = jobOf(app), atStart = job.definition.open.world, savedAtStart = job.savedOpenAtStart;
  const notices = [];
  app.duel.onStoryCaption = line => {
    if (line.startsWith('Saved at ') || line.startsWith('The game could not save here.')) notices.push(line);
  };
  let writes = 0, denied = true;
  globalThis.localStorage = {...store, setItem(key, value) {
    if (key === PLAYERS_KEY) {
      writes++;
      if (denied) throw Error('Write denied');
    }
    store.setItem(key, value);
  }};

  job.open.world = reward(job.open.world);
  job.riderFight = {outcome: null};
  moveToPoint(app, 'dry-dam');
  app._checkOpenSavePoint(app.duel.state);
  assert.equal(writes, 0, 'a fight cannot start the write');
  delete job.riderFight;
  job.open.parts.threads.mission = 'unfinished-test-mission';
  app._checkOpenSavePoint(app.duel.state);
  assert.equal(writes, 0, 'an unfinished mission cannot start the write');
  delete job.open.parts.threads.mission;
  assert.deepEqual(notices, [], 'waiting for an unfinished step is silent');

  const state = app.duel.state;
  app._checkOpenSavePoint(state);
  assert.equal(writes, 1);
  assert.deepEqual(profileOf(store), before);
  assert.equal(job.definition.open.world, atStart);
  assert.equal(job.savedOpenAtStart, savedAtStart);
  assert.deepEqual(notices, ['The game could not save here.']);
  assert.equal(state.calloutTimer, 4);
  app.advance(1.1);
  assert.equal(writes, 2, 'a denied write still retries each second');
  assert.deepEqual(notices, ['The game could not save here.'], 'the retry is silent within the visit');

  // Another part of the career can add scrap before storage is available again.
  assert(commit(store, {...before, wasteland: {...before.wasteland, scrap: before.wasteland.scrap + 4}}));
  denied = false;
  app.advance(1.1);
  assert.equal(writes, 3, 'a denied write retries once storage returns');
  assert.equal(profileOf(store).wasteland.scrap, before.wasteland.scrap + 21);
  assert.equal(job.definition.open.world.scrap, before.wasteland.scrap + 17);
  assert.deepEqual(job.savedOpenAtStart, marksOf(profileOf(store)));
  assert.deepEqual(notices, ['The game could not save here.', 'Saved at The Dry Dam']);
});

test('the arrival path requires the switch and the same durable player', () => {
  const store = memoryStorage(), app = appAtYard(store);
  app.duel.featureFlags = {enabled: id => id !== 'save-points' && flags.enabled(id)};
  assert(app.startOpenRoam());
  app.advance(4);
  const before = store.getItem(PLAYERS_KEY);
  moveToPoint(app, 'dry-dam');
  app.advance(.1);
  assert.equal(store.getItem(PLAYERS_KEY), before);

  app.duel.featureFlags = flags;
  const registry = loadPlayers(store);
  const other = {...registry.players[0], id: 'other-player', name: 'Other Driver'};
  assert(savePlayers({...registry, players: [...registry.players, other], activePlayerId: other.id}, store));
  const switched = store.getItem(PLAYERS_KEY);
  app.advance(.1);
  assert.equal(store.getItem(PLAYERS_KEY), switched, 'the old outing cannot write into the newly selected career');
});

test('Home Ground and Ratchet use their entrances, and a camp uses its discovered position', () => {
  const store = memoryStorage(), app = appAtYard(store);
  app.duel.featureFlags = {enabled: id => ['home-ground', 'under-the-wall'].includes(id) || flags.enabled(id)};
  assert(app.startOpenRoam());
  app.advance(4);
  const job = jobOf(app);
  moveToPoint(app, 'home-ground');
  app.advance(.1);
  assert.equal(savedOpenRecord(profileOf(store)).savePointId, 'home-ground');

  moveToPoint(app, 'ratchet-gate');
  app.advance(.1);
  assert.equal(savedOpenRecord(profileOf(store)).savePointId, 'ratchet-gate');

  const radioHill = SAVE_POINT_PLACES.find(point => point.id === 'radio-hill');
  assert.equal(radioHill.position(job), null);
  job.open.world = reward(job.open.world);
  assert.deepEqual(radioHill.position(job), job.openSitePositions.at['radio-hill']);
  moveToPoint(app, 'radio-hill', true, 17);
  app.advance(.1);
  assert.equal(savedOpenRecord(profileOf(store)).savePointId, 'radio-hill');
});

test('the five outposts save and return only while the story is on', () => {
  for (const outpost of OUTPOSTS_WORLD) {
    const store = memoryStorage(currentFixture), app = appAtYard(store);
    assert(app.startOpenRoam());
    assert(app.chooseOpenRoamReturn('tin-town'));
    app.advance(4);
    const row = SAVE_POINT_PLACES.find(point => point.id === outpost.id);
    assert.equal(row.position(jobOf(app), withoutStory), null, outpost.name + ' has no stop without the story');
    const approach = row.position(jobOf(app), flags);
    assert(approach, outpost.name + ' has a stop with the story');
    const before = store.getItem(PLAYERS_KEY);
    moveTo(app, approach);
    app.duel.featureFlags = withoutStory;
    app._checkOpenSavePoint(app.duel.state);
    assert.equal(store.getItem(PLAYERS_KEY), before, outpost.name + ' cannot save when hidden');

    app.duel.featureFlags = flags;
    app._checkOpenSavePoint(app.duel.state);
    assert.equal(savedOpenRecord(profileOf(store)).savePointId, outpost.id);
    const kept = store.getItem(PLAYERS_KEY);
    assert(app.leaveWorldJob());
    assert(app.returnToYard());

    assert(app.startOpenRoam());
    assert.equal(app.openRoamReturnPrompt()?.name, outpost.name);
    assert(app.chooseOpenRoamReturn('saved'));
    assert.equal(jobOf(app).savePointVisit?.saved, true);
    assert.equal(store.getItem(PLAYERS_KEY), kept);

    // TOWN-SWITCH-SPLIT: the stop shows whenever the story does, so a reload offers it again and leaves the save alone.
    // (A saved stop the land cannot show falls back to the usual start; the missing-stop test above covers that.)
    const reload = appAtYard(store);
    assert(reload.startOpenRoam());
    assert.equal(reload.openRoamReturnPrompt()?.name, outpost.name, outpost.name + ' is offered again after a reload');
    const profile = profileOf(store), {open, ledger, scrap} = jobOf(reload).open.world;
    assert.deepEqual({open, ledger}, marksOf(profile));
    assert.equal(scrap, profile.wasteland.scrap);
    assert.equal(store.getItem(PLAYERS_KEY), kept);
  }
});

for (const entrance of ['tin-town-east-road', 'tin-town-ridge-road']) {
  test(entrance + ' saves on return after going more than 250 m from the hearth', () => {
    const store = memoryStorage(currentFixture), app = appAtYard(store);
    const before = store.getItem(PLAYERS_KEY), hearth = NIGHT_2_SITES.hearthFront.position;
    assert(app.startOpenRoam());
    assert(app.chooseOpenRoamReturn('tin-town'));
    app.advance(4);
    const check = () => app._checkOpenSavePoint(app.duel.state);
    for (const distance of [63, 250]) {
      moveTo(app, {x: hearth.x + distance, z: hearth.z});
      check();
      moveToPoint(app, entrance);
      check();
      assert.equal(store.getItem(PLAYERS_KEY), before);
    }
    moveTo(app, {x: hearth.x + 251, z: hearth.z});
    check();
    moveToPoint(app, entrance);
    check();
    assert.equal(savedOpenRecord(profileOf(store)).savePointId, entrance);
    const kept = store.getItem(PLAYERS_KEY);
    assert(app.leaveWorldJob());
    assert(app.returnToYard());
    assert(app.startOpenRoam());
    assert.equal(app.openRoamReturnPrompt()?.id, entrance);
    assert(app.chooseOpenRoamReturn('saved'));
    assert.equal(jobOf(app).savePointVisit?.saved, true);
    app.advance(4);
    assert.equal(store.getItem(PLAYERS_KEY), kept);
  });
}

test('The Tin Road turnoff still saves on the way out', () => {
  const store = memoryStorage(), app = appAtYard(store);
  assert(app.startOpenRoam());
  app.advance(4);
  moveToPoint(app, 'tin-road');
  app._checkOpenSavePoint(app.duel.state);
  assert.equal(savedOpenRecord(profileOf(store)).savePointId, 'tin-road');
});

test('the pause card names the held save, and a refused write names it once per visit', () => {
  const store = memoryStorage(currentFixture), app = appAtYard(store), before = seedPoint(store, 'iron-line');
  const line = 'The game could not save here. Your last save is still at The Iron Line.';
  const notices = [];
  assert(app.startOpenRoam());
  assert(app.chooseOpenRoamReturn('tin-town'));
  app.advance(4);
  app.togglePause();
  const pause = createResultsScreen({app, profile: () => app.profile, escapeHTML: String, credits: String, time: String});
  assert.match(pause(app.duel.state), /You last saved at The Iron Line\. If you go home now, you lose what you have done since then\./);
  app.togglePause();

  // Refusal before settlement: the saved career is temporarily unreadable.
  globalThis.localStorage = {...store, getItem(key) {
    if (key === PLAYERS_KEY) throw Error('Read denied');
    return store.getItem(key);
  }};
  app.duel.onStoryCaption = (text, urgent, state, duration) => {
    if (text === line) notices.push(duration);
  };
  moveToPoint(app, 'dry-dam');
  app._checkOpenSavePoint(app.duel.state);
  app.advance(1.1);
  assert.deepEqual(notices, [4]);
  moveToPoint(app, 'dry-dam', true, 30);
  app._checkOpenSavePoint(app.duel.state);
  moveToPoint(app, 'dry-dam');
  app._checkOpenSavePoint(app.duel.state);
  assert.deepEqual(notices, [4, 4]);
  assert.equal(store.getItem(PLAYERS_KEY), before);
});

test('a refused outing shows the yard message and cancelling a choice is silent', () => {
  const refusal = 'The outing could not start. Try again from the Story Wall.';
  for (const choice of [undefined, 'saved', 'tin-town', 'cancel']) {
    const store = memoryStorage(currentFixture), app = appAtYard(store);
    if (choice) assert(app.startOpenRoam());
    const before = store.getItem(PLAYERS_KEY);
    globalThis.localStorage = {...store, getItem(key) {
      if (key === PLAYERS_KEY) throw Error('Read denied');
      return store.getItem(key);
    }};
    const message = runOpenRoamAction(app, {choice});
    assert.equal(message, choice === 'cancel' ? '' : refusal);
    const wall = yardHomeScreen({profile: app.profile, playerName: app.player.name,
      escapeHTML: String, panel: 'cards', featureFlags: flags, message});
    assert.equal(wall.includes(refusal), choice !== 'cancel');
    assert.equal(app.openRoamReturnPrompt(), null);
    assert(app.isYardHomeActive());
    assert.equal(store.getItem(PLAYERS_KEY), before);
  }
});
