import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {App} from '../src/app.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {PLAYERS_KEY, activePlayer, loadPlayers, replacePlayerProfile, savePlayers} from '../src/progression.js';
import {EMBER_JOBS, emberRuns} from '../src/story/ember-save.js';
import {bankHearth, createLedger} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {settleNight2} from '../src/story/night-2-save.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {night2Opening} from '../src/world/jobs/night-2.js';
import {daySecondsOf, outingAvailable} from '../src/world/open/day-rule.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {savedOpenRecord, settleOpenHearth, settleOpenSavePoint, settleOpenWorld} from '../src/world/open/open-save.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {openRoamJob} from '../src/world/open/roam-job.js';
import {routineFor} from '../src/world/open/routine-run-rule.js';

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

test.skip('after exile, Start in Tin Town resumes the same save outside the gate (HARM-THROWN-OUT)', () => {
  const store = memoryStorage(currentFixture);
  // HARM-THROWN-OUT adds exile to this memory fixture before opening the career.
  const saved = profileOf(store), app = appAtYard(store);
  // SAVE-POINTS-RETURN wires the Start in Tin Town choice.
  assert(app.startOpenRoam(), 'choose Start in Tin Town');
  const {fighter} = app.duel.state;
  assert(fighter.z > NIGHT_2_SITES.gate.z, 'the player arrives on the outside of the gate');
  const {open, ledger, scrap} = jobOf(app).open.world;
  assert.deepEqual({open, ledger, scrap}, {open: savedOpenRecord(saved), ledger: savedLedger(saved), scrap: saved.wasteland.scrap});
  assert.deepEqual(profileOf(store), saved, 'returning in another place keeps the same saved progress');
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
