// SHOW-NIGHT-CHALLENGE-BOUT. Every save is in memory; the drivers use the real fixed-step simulation.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {App} from '../src/app.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {createProfile, savePlayers, PLAYERS_KEY, normalizeProfile} from '../src/progression.js';
import {BOWL_CHALLENGERS, challengeFor} from '../src/bowl/bowl-challengers.js';
import {challengeBankedNight, settleChallengeBout} from '../src/bowl/bowl-challenge.js';
import {bowlHudView, featuredBowlTricks} from '../src/bowl/bowl-night.js';
import {SHOW_NIGHTS} from '../src/bowl/bowl-show.js';
import {bowlRivalLapTarget} from '../src/bowl/bowl-rivals.js';
import {applyChoice, bankHearth, createLedger} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {settleNight1} from '../src/story/night-1-save.js';
import {settleNight2} from '../src/story/night-2-save.js';
import {newOpenRecord} from '../src/world/open/open-record.js';
import {makeRng} from '../src/rng.js';
import {createFreestyleDriver} from './bowl-freestyle-balance.mjs';

const DT = 1 / 120, flags = {'titan-bowl': true, 'show-night-challenge': true, 'story-choices': true, 'save-points': true};
const fresh = (night = 2) => ({...createProfile(), story: {version: 1,
  ledger: {version: 1, ...createLedger({seed: 1989, night, embers: 3, gas: 8})},
  open: {...newOpenRecord({seed: 1989}), day: {night, seconds: 120}}}});
function start(id, seed = 1989, level = 'easy', profile = fresh()) {
  const duel = new Duel({seed}), row = challengeFor(profile, id, level);
  duel.featureFlags = createFeatureFlags({storage: null, qa: true, overrides: flags});
  assert.ok(duel.startBowlNight({night: row.night, eventIndex: row.eventIndex, cpuDifficulty: level, seed,
    playerId: 'one', challenge: {...row, bankedNight: challengeBankedNight(profile)}}));
  return duel;
}
function finish(duel, drive = () => ({throttle: 0, brake: 0, steer: 0, boost: false})) {
  for (let tick = 0; tick < 120 * 110 && duel.state.status !== 'bowl_break'; tick++) {
    duel.setInput(drive(duel)); duel.step(DT);
  }
  assert.equal(duel.state.status, 'bowl_break');
  return duel.state.bowlNight.result;
}

assert.equal(Object.keys(BOWL_CHALLENGERS).length, 11);
for (const row of Object.values(BOWL_CHALLENGERS)) {
  const duel = start(row.id), night = duel.state.bowlNight;
  assert.equal(night.event.type, row.event);
  assert.equal(night.night, row.night);
  assert.deepEqual(night.featuredTricks, featuredBowlTricks(row.night));
  assert.equal(night.turn, null);
  assert.equal(night.insane, undefined);
  assert.equal(duel.course.def.bowlNightName, SHOW_NIGHTS[row.night - 1].name);
  if (row.event === 'freestyle') {
    assert.equal(night.event.rivalName, row.name);
    assert.equal(bowlHudView(duel.state, duel.course).target, row.freestyle.target.easy);
    assert.equal(night.event.rivalRun.reduce((sum, tick) => sum + tick.points, 0), row.freestyle.target.easy);
  }
  if (row.event === 'sideBySide') {
    assert.equal(duel.state.opponents[0].bowlRival, row.id);
    assert.equal(duel.state.opponents[0].bowlChallenge.paint, row.paint);
    assert.ok(bowlHudView(duel.state, duel.course).goal.includes(row.name));
  }
}

const result = (id = 'cinder', extra = {}) => ({challengerId: id, event: BOWL_CHALLENGERS[id].event,
  complete: true, won: true, score: 4000, bankedNight: 2, ...extra});
let profile = fresh();
const before = structuredClone(profile), first = settleChallengeBout(profile, result());
assert.equal(first.purse, 50);
assert.equal(first.profile.wasteland.scrap - profile.wasteland.scrap, 50);
assert.deepEqual(profile, before, 'settlement is pure');
assert.deepEqual(first.profile.story.open, profile.story.open);
assert.equal(first.profile.bowl.bestScores.freestyle, 4000);
assert.deepEqual(first.profile.bowl.nightsWon, []);
assert.deepEqual(first.profile.bowl.settledNights, []);
assert.equal(first.profile.story.ledger.marks.filter(mark => mark.startsWith('challenge/')).length, 1);
assert.equal(first.profile.story.ledger.history.filter(row => row.type === 'tell').length, 1);
assert.ok(first.profile.story.ledger.history.at(-1).text.includes('You beat Cinder'));
assert.equal(settleChallengeBout(first.profile, result()).purse, 0);
assert.deepEqual(settleChallengeBout(first.profile, result()).profile, first.profile);
assert.equal(settleChallengeBout(first.profile, result('cinder', {score: 5000})).profile.bowl.bestScores.freestyle, 5000);
const loss = settleChallengeBout(first.profile, result('cinder', {won: false}));
assert.equal(loss.purse, 0);
assert.equal(loss.profile.story.ledger.history.filter(row => row.type === 'tell').length, 2);
assert.deepEqual(settleChallengeBout(loss.profile, result('cinder', {won: false})).profile, loss.profile);
profile = {...first.profile, story: {...first.profile.story, open: {...first.profile.story.open, day: {night: 3, seconds: 0}},
  ledger: {...first.profile.story.ledger, night: 3}}};
assert.equal(settleChallengeBout(profile, result('cinder', {bankedNight: 3})).purse, 15);
assert.equal(settleChallengeBout(profile, result()).ok, false, 'changed banked night rejects stale result');
assert.equal(settleChallengeBout(fresh(), result('cinder', {complete: false})).changed, false);
assert.equal(settleChallengeBout(fresh(), result('cinder', {event: 'carCrush'})).ok, false);
assert.equal(settleChallengeBout({...fresh(), wasteland: {version: 2, scrap: 500}}, result()).ok, false);
assert.equal(settleChallengeBout({...fresh(), bowl: {version: 2}}, result()).ok, false);
assert.equal(settleChallengeBout({...fresh(), story: {version: 2}}, result()).ok, false);
const capped = settleChallengeBout({...fresh(), wasteland: {...fresh().wasteland, scrap: 999_999_980}}, result());
assert.equal(capped.purse, 20); assert.equal(capped.profile.wasteland.scrap, 1_000_000_000);
assert.ok(normalizeProfile(first.profile).story.ledger.marks.includes(first.mark), 'marks survive normal save loading');
const old = createProfile(), oldCopy = structuredClone(old);
assert.equal(challengeBankedNight(old), 0); assert.deepEqual(old, oldCopy);
assert.equal(settleChallengeBout(old, result('cinder', {bankedNight: 0})).purse, 50);

// A menu bout before the story must leave both optional first tellings available.
for (const won of [true, false]) {
  const bout = settleChallengeBout(old, result('cinder', {bankedNight: 0, won}));
  assert.ok(bout.ok);
  assert.equal(bout.purse, won ? 50 : 0);
  assert.equal(bout.profile.bowl.bestScores.freestyle, 4000);
  for (const [night, settle] of [[1, settleNight1], [2, settleNight2]]) {
    const opening = {seed: 73, night, embers: 0, gas: 8};
    const delivery = {id: `night-${night}/delivery`, effects: [{type: 'stock', stock: 'embers', by: 5}]};
    const played = applyChoice(createLedger(opening), delivery).ledger;
    const chapter = {opening, journal: [delivery], ledger: bankHearth(played).ledger,
      completed: true, route: 'wash', pie: false, pot: {lumps: 5}};
    const kept = settle(bout.profile, chapter);
    assert.ok(kept.ok && kept.changed, `Night ${night} writes its first telling after a bout (${won})`);
    assert.equal(kept.replay, undefined, `Night ${night} is not a replay after a bout`);
    assert.equal(savedLedger(kept.profile).seed, opening.seed);
    assert.deepEqual(savedLedger(kept.profile), {version: 1, ...chapter.ledger});
  }
  assert.equal(savedLedger(bout.profile), null, 'a bout never begins the story ledger');
  assert.deepEqual(bout.profile.story, old.story, 'a story-less career stays story-less');
}
assert.deepEqual(old, oldCopy, 'settling a story-less bout leaves the input unchanged');

// Repeated menu wins survive save loading without farming purses or beginning the story.
let menuProfile = createProfile();
const menuScrap = menuProfile.wasteland.scrap;
for (let go = 0; go < 5; go++) {
  const paid = settleChallengeBout(menuProfile, result('cinder', {bankedNight: 0}));
  assert.ok(paid.ok);
  assert.equal(paid.purse, go === 0 ? 50 : 0, `story-less win ${go + 1} pays only once`);
  assert.equal(paid.alreadyPaid, go > 0);
  menuProfile = normalizeProfile(JSON.parse(JSON.stringify(paid.profile)));
  assert.equal(savedLedger(menuProfile), null);
}
assert.equal(menuProfile.wasteland.scrap, menuScrap + 50);
assert.deepEqual(menuProfile.bowl.challengesPaid, ['cinder/night-0']);
assert.equal(challengeFor(menuProfile, 'cinder', 'medium').practice, 1);
assert.equal(challengeFor(menuProfile, 'cinder', 'easy').practice, 0);
assert.equal(settleChallengeBout(menuProfile, result('lug', {bankedNight: 0})).purse, 50);
for (const [night, settle] of [[1, settleNight1], [2, settleNight2]]) {
  const opening = {seed: 73, night, embers: 0, gas: 8};
  const delivery = {id: `night-${night}/delivery`, effects: [{type: 'stock', stock: 'embers', by: 5}]};
  const played = applyChoice(createLedger(opening), delivery).ledger;
  const chapter = {opening, journal: [delivery], ledger: bankHearth(played).ledger,
    completed: true, route: 'wash', pie: false, pot: {lumps: 5}};
  const kept = settle(menuProfile, chapter);
  assert.ok(kept.ok && kept.changed, `Night ${night} writes its first telling after five menu wins`);
  assert.equal(kept.replay, undefined);
  assert.deepEqual(savedLedger(kept.profile), {version: 1, ...chapter.ledger});
  assert.deepEqual(kept.profile.bowl.challengesPaid, menuProfile.bowl.challengesPaid);
}

for (const id of Object.keys(BOWL_CHALLENGERS)) for (const level of ['easy', 'medium', 'hard']) {
  let previous;
  for (let wins = 0; wins <= 5; wins++) {
    const p = fresh(); p.story.ledger.marks = Array.from({length: wins}, (_, i) => `challenge/${id}/night-${i}/won`);
    const row = challengeFor(p, id, level), base = BOWL_CHALLENGERS[id];
    assert.equal(row.practice, level === 'easy' ? 0 : Math.min(3, wins));
    const target = row.freestyle?.target[level] ?? row.lapTarget?.[level];
    if (row.practice === 0) assert.equal(target, base.freestyle?.target[level] ?? base.lapTarget?.[level]);
    if (row.freestyle && row.practice > 0) {
      assert.equal(target, Math.min(SHOW_NIGHTS[row.night - 1].freestyle.target[level],
        Math.round(base.freestyle.target[level] * (1 + row.practice * .1))));
    } else if (row.lapTarget && row.practice > 0) {
      assert.equal(target, Math.max(bowlRivalLapTarget(row.rival, level), base.lapTarget[level] * (1 - row.practice * .02)));
    }
    if (wins > 3) assert.equal(target, previous);
    previous = target;
  }
}

// The careful Side by Side driver in test-bowl-rivals, using exactly its one-wall line and pace.
function carefulDriver(duel, seed) {
  const rng = makeRng(seed ^ 0x8e7), pace = rng.range(26.55, 26.85), wideAt = rng.range(.93, 1.08), sway = rng.range(-.25, .25);
  let walls = 0;
  duel.onChange((s, ev) => { if (ev.bowlWall && Math.abs(s.lateral) >= 13) walls++; });
  return game => {
    const s = game.state, t = s.stageTimeSec, drift = t > wideAt && t < 11 && walls === 0;
    const line = drift ? 25 : .4 * Math.sin(t * 1.3 + sway);
    const steer = Math.max(-1, Math.min(1, (s.lateral - line) * .28 + (s.headingError || 0) * 1.8));
    return s.airborne ? {throttle: 0, brake: 0, steer: 0, boost: false}
      : {throttle: +(s.speedMph < pace), brake: 0, steer, boost: false};
  };
}
const balance = [];
const onlyChallenger = process.argv.find(arg => arg.startsWith('--challenger='))?.split('=')[1];
if (onlyChallenger) assert.ok(BOWL_CHALLENGERS[onlyChallenger], 'choose a known challenger for a narrow balance run');
for (const id of ['cinder', 'lug', 'slack', 'dace', 'finch', 'mr-penny']) {
  if (onlyChallenger && id !== onlyChallenger) continue;
  let wins = 0; const scores = [], times = [];
  for (let i = 0; i < 10; i++) {
    const row = BOWL_CHALLENGERS[id], seed = row.event === 'freestyle' ? i + 1 : 1989 + i * 101;
    const duel = start(id, seed);
    const driver = row.event === 'freestyle' ? createFreestyleDriver('child', seed, makeRng(seed).float) : carefulDriver(duel, seed);
    const outcome = finish(duel, driver);
    assert.equal(duel.state.bowlNight.phase, 'challenge');
    assert.equal(duel.state.bowlNight.show.complete, false);
    assert.equal(duel.continueBowlNight(), false);
    if (outcome.won) wins++;
    scores.push(outcome.score); times.push([outcome.playerDoneAt, outcome.rivalDoneAt]);
  }
  balance.push([id, wins]); console.log(`${id}: ${wins}/10 Easy wins`);
  console.log(JSON.stringify(rowNumbers(id, scores, times)));
}
function rowNumbers(id, scores, times) { return {id, scores, times}; }
for (const [id, wins] of balance) assert.ok(wins >= 6 && wins <= 8, `${id}: Easy wins six to eight of ten (got ${wins})`);
assert.deepEqual(finish(start('cinder', 77)), finish(start('cinder', 77)), 'same seed and inputs give same bout');

// Exercise the real app's run identity and single-write delivery, with memory-only storage.
const values = new Map(); let failSave = false;
Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
  get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(String(key)) ?? null,
  setItem: (key, value) => { if (failSave) throw Error('test write failure'); values.set(String(key), String(value)); },
  removeItem: key => values.delete(String(key)),
}});
const playerProfile = fresh(); playerProfile.wasteland.discoveredGate = true;
assert.ok(savePlayers({version: 2, activePlayerId: 'one', players: [
  {id: 'one', name: 'One', profile: playerProfile}, {id: 'two', name: 'Two', profile: fresh()},
]}));
const app = new App(); app.audio.unlock = () => {}; app.audio.setPaused = () => {};
app.cpuDifficulty = 'easy';
const setFlags = overrides => { app.duel.featureFlags = createFeatureFlags({storage: null, qa: true, overrides: {...flags, ...overrides}}); };
const stored = () => JSON.parse(values.get(PLAYERS_KEY));
const other = structuredClone(stored().players[1]);
for (const flag of Object.keys(flags)) {
  setFlags({[flag]: false}); assert.equal(app.startChallengeBout('cinder'), false, `${flag} is required`);
}
setFlags({});
assert.equal(app.startChallengeBout('cinder', {playerId: 'two'}), false);
assert.ok(app.startTurnShow(1, ['one', 'two']));
assert.equal(app.startChallengeBout('cinder'), false); app._bowl._endTurnShow();
const original = values.get(PLAYERS_KEY);
assert.ok(app.startChallengeBout('cinder'));
assert.equal(app.duel.state.paused, true);
app.duel.state.bowlNight.foundTricks.push('corkscrew');
app._bowl.recordSecret(app.duel.state, 'corkscrew');
assert.equal(values.get(PLAYERS_KEY), original, 'a secret discovery is held until the bout finishes');
assert.ok(app.leaveShowNight()); assert.equal(values.get(PLAYERS_KEY), original, 'leaving early writes nothing');
assert.ok(app.startChallengeBout('cinder')); assert.ok(app.beginChallengeBout());
app.duel.state.bowlNight.foundTricks.push('corkscrew');
// A completed event score is injected here to isolate storage and delivery from balance above.
app.duel.state.bowlNight.event.score = 4000;
failSave = true;
const completed = finish(app.duel);
assert.equal(app.showNightRun().settled.saved, false);
const runId = app.runId; app.runId = 'stale-run';
assert.equal(app._settleShowNight(completed, app.duel.state), false, 'a stale run cannot settle'); app.runId = runId;
assert.equal(app._settleShowNight(completed, {...app.duel.state}), false, 'a detached state cannot settle');
assert.equal(app._settleShowNight({...completed, playerId: 'two'}, app.duel.state), false, 'another player cannot settle');
assert.equal(app.goAgainChallengeBout(), false, 'a failed write cannot discard the unpaid run');
failSave = false;
assert.ok(app.goAgainChallengeBout());
assert.equal(stored().players[0].profile.wasteland.scrap - playerProfile.wasteland.scrap, 50);
assert.ok(stored().players[0].profile.bowl.foundTricks.includes('corkscrew'), 'the same write keeps the discovered trick');
assert.ok(app.beginChallengeBout()); app.duel.state.bowlNight.event.score = 4000;
finish(app.duel);
const paid = values.get(PLAYERS_KEY);
assert.equal(app._settleShowNight(app.duel.state.bowlNight.result, app.duel.state), false);
assert.equal(app._settleShowNight(completed, app.duel.state), false);
assert.equal(values.get(PLAYERS_KEY), paid);
assert.deepEqual(stored().players[1], other, 'the other player is untouched');
assert.deepEqual(stored().players[0].profile.bowl.nightsWon, []);
assert.equal(stored().players[0].profile.story.ledger.history.filter(row => row.type === 'tell').length, 1);
console.log('test-bowl-challenge: rules, settlement, practice, balance and app delivery passed');
