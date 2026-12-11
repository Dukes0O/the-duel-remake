import {actOnTalk, startTalk, talkScreen} from '../src/story/talk.js';
import {stepTownBell, townPenOptions, townRansom, townSearchStart, TOWN_BELL_CUES} from '../src/world/open/wall-town-bell-rule.js';
import {readableTownBell} from '../src/world/open/wall-town-bell-record.js';
import {CHAIN_OUT, SUMP_OPEN, SUMP_NO_DOOR, SUMP_CHAIN_TAG, SUMP_PUMPKIN, SUMP_QUESTIONS, SUMP_ENDINGS, SPANNER_LIST} from '../src/world/open/content/wall-town-bell.js';
import {startTimberRun} from '../src/world/open/home-timber-rule.js';
import {TOWN_ASK_WORDS} from '../src/world/open/content/wall-town-asks.js';
import {applyTownAsk, settleDunkDuty, townAskInteraction, townAskBandTime, townAskTomorrow,
  townCellarOutcome, townSpannerHasList, townSpannerSawHen, townLugRecognition} from '../src/world/open/wall-town-asks-rule.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Course} from '../src/course.js';
import {Duel} from '../src/game.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {stepFootTransition} from '../src/onfoot-transition.js';
import {heldFootItem, stepFootWeapons} from '../src/onfoot-weapons.js';
import {cleanupWorldJobLoan, stepWorldJob} from '../src/arena/modes/world-job.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {scablandsNaturalHeightAt, scablandsSurfaceHeightAt, scablandsActorHeightAt, scablandsInteriorAt,
  scablandsGroundEdit, getScablandsSiteInteriors} from '../src/world/scablands-ground.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {TOWN_GATE_GAP, TOWN_MARKET_TRACK} from '../src/world/open/content/wall-town-way-in.js';
import {WALL_TOWN} from '../src/world/open/content/wall-town.js';
import {CAMP_CRATES, KEPT_BUILDINGS, KEPT_CUES, stepWallTownKept, settleTownCounts, takeTownFirework,
  townDressShelter, townKeptWay, grantTownKeptAsk, WALL_ASKS_KEPT} from '../src/world/open/wall-town-kept-rule.js';
import {checkClosingTownDoors, checkRatchetState, checkRatchetYield} from './ratchet-state-check.mjs';
import {checkRatchetReach} from './ratchet-reach-check.mjs';
import {installRatchetWalking} from '../src/world/ratchet-walking.js';
import {wallTownEnabled, wallTownClimb} from '../src/world/open/wall-town-ground.js';
import {RATS_NEST_LAYOUT, ratsNestGround, buildRatsNest} from '../src/world/open/looks/rats-nest-look.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';
import {pipeMouths} from '../src/world/open/pipe-rule.js';
import {WALL_TOWN_PEOPLE, TOWN_PEOPLE_LIMIT, DISTRICT_SECONDS} from '../src/world/open/content/wall-town-people.js';
import {wallTownSchedule, wallTownRows, wallTownGreeting, townBandPlaying, stepWallTownVisit, WALL_TOWN_CUES, dunkChairPlace,
  townDunkPostRequest, townSleepSeat} from '../src/world/open/wall-town-people-rule.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {homePart} from '../src/world/open/parts/home.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {DUSK_START, DARK_START} from '../src/world/open/day-rule.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {readFileSync} from 'node:fs';
import {loadPlayers, savePlayers, activePlayer, replacePlayerProfile} from '../src/progression.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {ledgerPageData} from '../src/story/ledger.js';
import {ledgerPageMarkup} from '../src/story/ledger-ui.js';
import {castThread} from '../src/story/threads/cast.js';
import {savedOpenRecord, settleOpenWorld} from '../src/world/open/open-save.js';
import {newTownRecord, readableTown, WALL_TOWN_SAVE_VERSION, TOWN_DRESSES, TOWN_MEMORIES, TOWN_GROUPS,
  TOWN_ANSWERS, TOWN_NOTICE_CUES, townBelongs, townQuestions, stepTownNotice, townSees, townHears,
  townAction, townAnswer, calmTownAway, stepWallTownNotice, townNoticeTarget, townSearchRoute, townSearchClimb, townPriceMultiplier} from '../src/world/open/wall-town-notice-rule.js';

import {newHome, readableHome, gateOf, pieceInLand, coopBoxes} from '../src/world/open/home-rule.js';
import {migrateTown, packTownBasket, returnTownBasket, PACK_GOODS, homeBasketCount} from '../src/world/open/wall-town-trade-record.js';
import {TOWN_SHOPS, TOWN_TRADE_CUES, TOWN_HEARD} from '../src/world/open/content/wall-town-trade.js';
import {townTradePrice, townAskReady, stepWallTownTrade, townFirecrackerTargets, stepTownFirecrackers} from '../src/world/open/wall-town-trade-rule.js';
import {startHomeRaid, feedTownRaider, townRaiderSpeed, homeRaidDue} from '../src/world/open/home-raid-rule.js';

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let walks = 0, climbs = 0;
const failures = [];
function check(label, fn) { try { fn(); } catch (error) { failures.push(label + ': ' + error.message); } }
function oneTalk(out) {
  assert(out.requests.filter(row => ['talk', 'openTalk'].includes(row.type)).length <= 1,
    'a step must request at most one menu: ' + out.requests.filter(row => row.type === 'talk').map(row => row.id));
  return out;
}
const checkedPeopleStep = (...args) => oneTalk(peoplePart.step(...args));
const checkedVisitStep = (...args) => oneTalk(stepWallTownVisit(...args));
const checkedOpenStep = (...args) => oneTalk(stepOpenLand(...args));

check('Ratchet groups keep ledger words without joining unrelated story casts', () => {
  const world = sampleWorld('first-night');
  const thread = {id: 'ratchet-local-cast', cast: {guest: {from: 'peoples', among: TOWN_GROUPS}}};
  assert.equal(castThread(thread, world, {ask: () => true, placeAt: () => null}), null);
});

check('dress, hour and place table', () => {
  const places = ['market', 'bar', 'gate-yard', 'rows', 'works', 'kept'];
  const allowed = {
    day: {own: [], tag: ['market', 'bar'], jacket: places.slice(0, 5), apron: ['market', 'bar', 'works'], armband: ['kept']},
    dusk: {own: [], tag: ['market', 'bar'], jacket: places.slice(0, 5), apron: ['market', 'bar'], armband: ['kept']},
    dark: {own: [], tag: [], jacket: ['bar'], apron: [], armband: []},
  };
  for (const part of ['day', 'dusk', 'dark']) for (const dress of TOWN_DRESSES) for (const place of places) for (const carrying of [false, true]) {
    assert.equal(townBelongs(dress, place, part, {distance: 8, guard: true, carrying}), allowed[part][dress].includes(place), [part, dress, place].join('/'));
    assert.equal(townQuestions({dress, place, part, distance: 8, running: false, carrying}).ordinary,
      !carrying || dress === 'apron' || dress === 'tag' && place === 'market');
  }
  assert(!townBelongs('jacket', 'market', 'day', {distance: 3}));
  assert(townBelongs('jacket', 'market', 'day', {distance: 3, knows: true}));
  assert(!townBelongs('armband', 'kept', 'day', {distance: 5, guard: true}));
  assert(townBelongs('own', 'market', 'day', {marketWord: 'Friendly'}));
});
check('three questions, clear time, hearing and all memory words', () => {
  const base = {dress: 'tag', place: 'market', part: 'day', distance: 8, running: false, carrying: false};
  const questions = townQuestions(base);
  assert.deepEqual([questions.belongs, questions.ordinary, questions.knows, questions.no], [true, true, false, 1]);
  assert.equal(townQuestions({...base, running: true}).no, 2);
  assert.equal(townQuestions({...base, carrying: true}).ordinary, true);
  assert.equal(townQuestions({...base, dress: 'jacket', carrying: true}).ordinary, false);
  let n = stepTownNotice({}, {visible: true, questions}, 1.99);
  assert.equal(n.step, 0);
  n = stepTownNotice(n, {visible: true, questions}, .01); assert.equal(n.step, 1);
  n = stepTownNotice(n, {visible: true, questions}, 2); assert.equal(n.step, 2);
  n = stepTownNotice(n, {visible: true, questions}, 2); assert.equal(n.step, 2);
  n = stepTownNotice(n, {visible: true, questions: townQuestions({...base, running: true})}, 2);
  assert.equal(n.step, 3, 'a second no escalates');
  n = stepTownNotice(n, {visible: false, questions}, 9.99); assert.equal(n.step, 3);
  n = stepTownNotice(n, {visible: false, questions}, .01); assert.equal(n.step, 2);
  assert.equal(stepTownNotice({}, {visible: true, questions, wary: true}, 2).step, 2);
  assert.equal(stepTownNotice({}, {visible: false, heard: true, questions}, .1).step, 1);
  const unarmed = stepTownNotice({}, {visible: true, questions}, 4);
  const armed = stepTownNotice({}, {visible: true, questions, armed: true}, 4);
  assert(unarmed.step < 3 && armed.step === 3, 'a guard who sees a weapon reaches the alarm sooner');
  assert.equal(stepTownNotice({}, {visible: false, questions, armed: true}, 4).step, 0,
    'a weapon outside the guard’s view adds no suspicion');
  for (const word of TOWN_MEMORIES) {
    const q = townQuestions({...base, memory: {word, dress: 'tag'}});
    if (['A customer', 'A friend'].includes(word)) assert(q.protected, word);
    if (['The liar', 'The one who did it'].includes(word)) assert(q.sure, word);
  }
  assert(townQuestions({...base, dress: 'jacket', memory: {word: 'The new lad'}}).protected);
  assert(!townQuestions({...base, dress: 'apron', memory: {word: 'The liar', dress: 'jacket'}}).sure);
  assert(townQuestions({...base, groupWord: 'Cold'}).sure);
  assert.equal(stepTownNotice({step: 2}, {visible: true, questions: townQuestions({...base, memory: {word: 'A friend'}})}, 2).step, 0);
  for (const [kind, range] of [['run', 8], ['crate', 20], ['engine', 40]]) {
    assert(townHears(kind, range)); assert(!townHears(kind, range + .01));
    assert(townHears(kind, range / 2, true)); assert(!townHears(kind, range / 2 + .01, true));
  }
  assert(townHears('bang', 10000, true));
});
check('group words rise and fall; lamp causes and sittings away', () => {
  let record = newTownRecord();
  const pairs = [
    ['ratchet-market', 'market-job', 'stall-theft'], ['ratchet-works', 'admire-work', 'buggy-spoiled'],
    ['ratchet-rows', 'kind-child', 'washing-taken'], ['ratchet-sumps-own', 'dusk-race', 'counted-missing'],
  ];
  for (const [person, rise, fall] of pairs) {
    assert.deepEqual(townAction(record, {kind: rise}).wordEffects, [{type: 'word', person, by: 1}]);
    assert.deepEqual(townAction(record, {kind: fall}).wordEffects, [{type: 'word', person, by: -1}]);
  }
  for (let i = 1; i <= 10; i++) {
    const out = townAction(record, {kind: 'fair-trade'}, {'ratchet-market': i > 5 ? 'Friendly' : 'Strangers'});
    record = out.record; assert.equal(out.wordEffects.length, i === 5 ? 1 : 0);
  }
  for (const kind of ['counted-missing', 'tag-missing', 'liar-away', 'wall-stranger', 'building-outside']) {
    const two = townAction(newTownRecord(), {kind}).record;
    assert.equal(two.lamps, 2, kind); assert.equal(townAnswer(8, 1, two.lamps), 'Count your crates');
    assert.equal(townAction(two, {kind}).record.lamps, 3);
  }
  for (const kind of ['guard-flying', 'kept-open']) assert.equal(townAction(newTownRecord(), {kind}).record.lamps, 3);
  const three = {...newTownRecord(4), lamps: 3};
  assert.equal(calmTownAway(three, 5).lamps, 3, 'the sitting with Ratchet is not away');
  assert.equal(calmTownAway(three, 6).lamps, 3);
  assert.equal(calmTownAway(three, 7).lamps, 2, 'two complete sittings away');
  assert.equal(calmTownAway(calmTownAway(three, 7), 7).lamps, 2, 'one decay per sitting');
  assert.equal(calmTownAway(three, 9).lamps, 1);
  assert.deepEqual(['Cold', 'Wary', 'Strangers', 'Friendly', 'Sworn'].map(word => townPriceMultiplier(word)), [null, 1.25, 1, .75, .5]);
  assert.equal(townPriceMultiplier('Strangers', 2), 1.25);
  for (const cue of Object.values(TOWN_NOTICE_CUES)) assert(SOUND_BANK[cue], cue);
});
check('save fixtures: optional town record, byte-identical old saves, round trip and future record refusal', () => {
  for (const fixture of ['24-story-water.json', '26-story-open.json']) {
    const values = new Map(Object.entries(JSON.parse(readFileSync(new URL('./fixtures/saves/' + fixture, import.meta.url))).storage)
      .map(([key, value]) => [key, JSON.stringify(value)]));
    const storage = {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value))};
    // Older historical fixtures also need unrelated career normalization that
    // predates this card. Preserve their story exactly, then test the current
    // pre-Ratchet profile's entire serialized bytes through another load/save.
    const raw = JSON.parse(values.get('the-duel-players-v2'));
    let players = loadPlayers(storage);
    assert.equal(JSON.stringify(activePlayer(players).profile.story), JSON.stringify(raw.players.find(p => p.id === raw.activePlayerId).profile.story));
    savePlayers(players, storage);
    const before = JSON.stringify([...values]);
    players = loadPlayers(storage);
    const profile = activePlayer(players).profile;
    const world = worldForProfile(profile);
    assert(!Object.hasOwn(world.open, 'wallTown'));
    savePlayers(players, storage); assert.equal(JSON.stringify([...values]), before, fixture + ' byte-identical load/save');
    const initial = JSON.stringify(profile);
    world.open.wallTown = {...newTownRecord(3), visits: 2, lamps: 3,
      departure: {tag: true, failed: {spanner: 'jacket'}, caught: false, noticed: true, newLad: false},
      memories: Object.fromEntries(['chain', 'ma-clutch', 'magpie', 'spanner', 'dunk', 'tappet'].map((id, i) =>
        [id, {word: TOWN_MEMORIES[i], ...(TOWN_MEMORIES[i] === 'The liar' ? {dress: 'jacket'} : {})}]))};
    assert.equal(world.open.wallTown.version, WALL_TOWN_SAVE_VERSION);
    const saved = settleOpenWorld(profile, world); assert(saved.ok, saved.reason);
    savePlayers(replacePlayerProfile(players, players.activePlayerId, saved.profile), storage);
    assert.deepEqual(savedOpenRecord(activePlayer(loadPlayers(storage)).profile).wallTown, world.open.wallTown);
    assert.equal(JSON.stringify(profile), initial, 'settlement never mutates its input');
    const future = structuredClone(saved.profile); future.story.open.wallTown.version = 99;
    const exact = JSON.stringify(future);
    assert.equal(settleOpenWorld(future, world).ok, false);
    assert.equal(JSON.stringify(future), exact, 'future record preserved');
  }
  assert(!readableTown({...newTownRecord(), lamps: 0}));
  assert(!readableTown({...newTownRecord(), memories: {chain: {word: 'The liar'}}}));
});

// Both switches are needed, and production URLs cannot request the dev town.
for (const search of ['', '?flags=under-the-wall', '?flags=home-ground'])
  assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: false, search: '?flags=under-the-wall,home-ground'})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search: '?flags=under-the-wall,home-ground'})), true);

const origin = sitePosition('rats-nest', 0);
// Production chooses the course seed before installing the town. Baking the
// town first leaves its old-yard ramps on the previous terrain seed's heights.
const course = new Course(SCABLANDS_VENUE, 0);
const old = installSiteGround(0);
const baseline = scablandsGroundEdit.siteGround.toSave();
const oldPipes = structuredClone(getScablandsSiteInteriors());
old();
const off = installSiteGround(0, undefined, {underTheWall: false});
assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
assert.deepEqual(getScablandsSiteInteriors(), oldPipes);
assert.equal(off.wallTown, undefined);
const oldLook = buildRatsNest(), offLook = buildRatsNest({underTheWall: false});
const geometry = group => group.children.filter(node => node.geometry).map(node =>
  [...node.geometry.attributes.position.array]);
assert.deepEqual(geometry(oldLook), geometry(offLook));
oldLook.userData.dispose(); offLook.userData.dispose(); off();

const release = installSiteGround(0, undefined, {underTheWall: true});
const town = release.wallTown;
const world = (x, z, y = town.floor) => ({x: origin.x + x, z: origin.z + z, y});
function ratchetSaveFixture() {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/26-story-open.json', import.meta.url))).storage;
  let profile = activePlayer(loadPlayers({getItem: key => fixture[key] ? JSON.stringify(fixture[key]) : null})).profile;
  let opened = worldForProfile(profile), session;
  const step = (at, patch = {}) => {
    const view = {wallTown: town, onFoot: true, fighter: {position: at}, partOfDay: 'day', daySeconds: 200, ...patch};
    const out = checkedVisitStep(session, {world: opened, view, seconds: view.daySeconds}, 0);
    for (const choice of out.choices) opened = applyEffects(opened, choice).world;
    session = out.state;
    return out;
  };
  return {
    step,
    reload() {
      const saved = settleOpenWorld(profile, opened);
      assert(saved.ok, saved.reason);
      profile = JSON.parse(JSON.stringify(saved.profile));
      opened = worldForProfile(profile);
      session = undefined;
    },
    get opened() {return opened;},
  };
}
const grid = createJobSolidGrid(course.solidGrid);
grid.siteClearings = [town.clearing, {x: origin.x, z: origin.z, radius: 95}];
grid.replacedSiteSolids = town.replacedSolids;
grid.setOpenSolids('ratchet', [...town.solids, ...town.nestSolids]);
// The open-door geometry walk below opens the kept panels at their own state.
const walkingRecord = newTownRecord(1);
for (const way of town.ways) walkingRecord.kept.openings[way.id] = true;
const walkJob = {solidGrid:grid,open:{world:{open:{wallTown:walkingRecord,stages:{'rats-nest':'den'}}}}};
installRatchetWalking(grid,walkJob,false);
const car = {arena: {worldJob: walkJob}};
function fighterAt(p) {
  return createFighter(course, car, {...course.nearest(p.x, p.z), height: p.y});
}
function walk(fighter, target, label) {
  const initial = near(fighter, target), limit = Math.ceil((initial / 4.5 + 1) * 120);
  for (let i = 0; i < limit && near(fighter, target) > .06; i++) {
    fighter.yaw = Math.atan2(target.x - fighter.x, target.z - fighter.z);
    stepFighter(course, car, fighter, {forward: true});
  }
  assert.ok(near(fighter, target) < .07,
    `${label}: stopped ${(fighter.x - origin.x).toFixed(2)},${(fighter.z - origin.z).toFixed(2)}, y=${fighter.y.toFixed(2)}; ` +
    `gap=${near(fighter, target).toFixed(2)}, contacts=${fighter.contacts}, slopes=${fighter.slopeStops}`);
  assert.equal(fighter.respawns, 0); walks++;
}

try {
  assert.equal(WALL_TOWN.east - WALL_TOWN.west, 240);
  assert.equal(WALL_TOWN.south - WALL_TOWN.north, 160);
  assert.equal(town.rooms.length, 15, 'all fifteen named rows, including Sump on the Ledge');
  assert.equal(town.buildings.length, 31, 'fifteen named rooms plus the sixteen solid buildings');
  assert.equal(town.buildings.filter(row => row.home).length, 12);
  assert.equal(town.solids.filter(row => row.kind === 'wreck').length % 4, 0);
  assert.ok(Math.abs(town.floor - (scablandsNaturalHeightAt(origin.x, origin.z) - 8)) < 1e-9);
  for (const [x, z] of [[110, 0], [140, 15], [110, -45], [-20, -60]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) - town.floor) < .02, 'level quarry floor');
  for (const [x, z] of [[-60, -65], [110, -80], [110, 80]])
    assert.ok(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) > town.floor + 6, 'rock rim');
  for (const [x, z] of [[0, 0], [0, -28], [0, 35], [-50, 29], [-82, 29]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) -
      (scablandsNaturalHeightAt(origin.x + x, origin.z + z) - ratsNestGround(x, z))) < .2, 'yard and road stay put');
  for (const row of town.solids.filter(row => row.kind === 'building'))
    assert.ok(Math.abs(row.z - origin.z) - row.halfZ > 45 || row.x - origin.x - row.halfX > 22.5 ||
      row.x - origin.x + row.halfX < -22.5, 'new closed building does not overlap the Nest');

  for (const way of town.ways) check(way.id, () => {
    if (way.climb) {
      const link = town.climbs.find(row => row.id === way.climb);
      assert(link);
      for (const [from, to] of [[link.from, link.to], [link.to, link.from]]) {
        const answer = wallTownClimb(town, from);
        assert.equal(answer?.id, link.id, 'climb is reachable at its own height');
        const fighter = fighterAt(to);
        assert.ok(Math.abs(fighter.y - to.y) < .05, 'landing has physical support');
        climbs++;
      }
      assert.ok(town.roomAt(way.inside), 'hatch leads into its room');
    } else {
      for (const [from, to] of [[way.outside, way.inside], [way.inside, way.outside]]) {
        const fighter = fighterAt(from);
        walk(fighter, to, way.id);
      }
      assert.equal(town.roomAt(way.inside)?.id, way.building);
    }
  });
  for (const route of [
    ['back-door', [world(14, -16, -7.18), world(30, -16)]],
    ['street', [world(30, -16), world(149, -16)]],
    ['stores-gate', [world(84, 10), world(84, 20)]],
    ['magpie-alley', [world(62, 4), world(79, 4)]],
    ['rows-roofs-to-loft', [world(35, -40, town.floor + 3.6), world(35, -44.5, town.floor + 3.6),
      world(97, -44.5, town.floor + 3.6), world(97, -28, town.floor + 3.6), world(160, -28, town.floor + 4), world(160, -22, town.floor + 4)]],
    ['ledge-stair', [world(98, 48), world(98, 56.5, town.floor + 3.6), world(98, 58, town.floor + 3.6),
      world(99.5, 58, town.floor + 3.6), world(118, 64, town.floor + 8), world(118, 69, town.floor + 8)]],
    ['pen-to-stores-drain', [world(10, -16, -7.18), world(10.65, -15.45, -7.18), world(10.65, -9, town.floor - 4), world(10, -8, town.floor - 4), world(36, -8, town.floor - 4),
      world(36, 28, town.floor - 4), world(48, 28, town.floor - 4), world(60, 28)]],
    ['drain-to-south-rim', [world(36, 28, town.floor - 4), world(36, 88, town.floor - 4), world(36, 112, 2)]],
  ]) check(route[0], () => {
    for (const points of [route[1], [...route[1]].reverse()]) {
      const fighter = fighterAt(points[0]);
      for (const target of points.slice(1)) walk(fighter, target, route[0]);
    }
  });
  for (const link of town.climbs) check(link.id, () => {
    assert.equal(wallTownClimb(town, link.from)?.id, link.id);
    assert.ok(Math.abs(fighterAt(link.from).y - link.from.y) < .05, 'climb foot is supported');
    assert.equal(wallTownClimb(town, {...link.from, y: link.from.y - 2}), null, 'wrong floor cannot climb');
    assert.ok(Math.abs(fighterAt(link.to).y - link.to.y) < .05, 'climb top is supported');
  });
  check('Ratchet doors close on a stationary walker', () => checkClosingTownDoors(town, walkJob, course));
  check('Ratchet opening state, taken fittings and obstructed F', () => checkRatchetState(town,walkJob));
  check('Ratchet admitted entrance, floors, climb routes and named posts', () => {
    const audit = checkRatchetReach(town, grid, course);
    console.log(`Ratchet posts: ${audit.targets} targets, ${audit.points} reached poses, ${audit.climbEnds} directed climb endpoints.`);
    for (const miss of audit.misses) console.log('Ratchet post ' + JSON.stringify(miss));
    for (const shop of TOWN_SHOPS) {
      const position = audit.shopApproaches.get(shop.id);
      assert(position, shop.id + ' has no reachable speech approach');
      const visit = tradeFixture();
      visit.world.ledger.words[shop.group] = 'Friendly';
      const out = visit.step({wallTown:town, walkingGrid:grid.walking, fighter:{position}, interact:true});
      assert(out.requests.some(row=>row.id==='ratchet/trade/shop/'+shop.id),
        shop.id + ' F failed from reachable position ' + JSON.stringify(position));
    }
  });
  for (const ramp of town.ramps) {
    assert.ok(Math.abs(ramp.to.y - ramp.from.y) / near(ramp.from, ramp.to) < Math.tan(40 * Math.PI / 180), 'ramp stays walkable: ' + ramp.id);
  }
  assert.ok(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor - 4));
  assert.equal(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor), null);
  assert.equal(pipeMouths(getScablandsSiteInteriors()).length, 6);
  for (const key of ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3', 'guard-gate', 'guard-back-door', 'guard-stores', 'guard-armoury', 'bell'])
    assert.ok(Number.isFinite(town.spots[key].x) && Number.isFinite(town.spots[key].y));
  // Every support plate is drawn; a roof hatch is a genuine hole, not a marker
  // painted over a solid roof. Inspect the rendered mesh with an actual ray.
  const look = buildWallTown(town); look.updateMatrixWorld(true);
  const hatch = town.ways.find(row => row.id === 'ratchet/tyre-shop/roof-light');
  const ray = new THREE.Raycaster(new THREE.Vector3(hatch.at.x, hatch.at.y + 1, hatch.at.z), new THREE.Vector3(0, -1, 0));
  const hits = ray.intersectObject(look, true);
  assert.ok(!hits.some(hit => Math.abs(hit.point.y - hatch.at.y) < .1), 'roof hole is open');
  assert.ok(hits.some(hit => Math.abs(hit.point.y - town.floor) < .1), 'floor is visible below hatch');
  look.userData.dispose();
  const shape = scablandsGroundEdit.siteGround;
  release.updateHome(null);
  assert.equal(scablandsGroundEdit.siteGround.wallTown, town, 'home edits preserve town support');
  assert.notEqual(scablandsGroundEdit.siteGround, shape);
  assert.equal(getScablandsSiteInteriors().length, 6, 'home edits preserve drain and cellar');

  const point = (x, z, y = 0) => ({x: origin.x + x, z: origin.z + z, y: town.floor + y});
  const fixture = () => {
    let world = sampleWorld('first-night'), state, result;
    world.open.wallTown = newTownRecord();
    world.open.home = newHome('Kept');
    const notice = {dress: 'own'};
    const view = {wallTown: town, onFoot: true, fighter: {position: point(132, -64.5)}, partOfDay: 'day', daySeconds: 300};
    let guards = [], spinach = 0;
    const tick = (patch = {}, dt = 0) => {
      result = stepWallTownKept(state, world.open.wallTown, notice, {},
        {world, townSpinach: spinach, view: {...view, ...patch}}, guards, dt);
      world.open.wallTown = result.record;
      state = result.state;
      return result;
    };
    const move = at => {view.fighter.position = at; tick();};
    const select = (id, hold = 0, amount) => {
      tick({interact: false});
      const menu = tick({interact: true}).requests.find(request => request.id === 'ratchet/kept');
      assert([...(menu?.scene.choices ?? []), ...(menu?.scene.amounts ?? [])].some(choice => choice.id === id), 'no option for ' + id);
      tick({jobEvents: [{type: 'talkChoice', scene: 'ratchet/kept', id, amount, stay: amount !== undefined}]});
      if (hold) {
        tick();
        assert(!tick({interact: true}, hold - .25).requests.some(row => row.lineId === 'ratchet/kept/finished'));
        tick({interact: true}, .25);
      }
      return result;
    };
    return {world, view, notice, tick, move, select, set guard(rows) {guards = rows;}, set spinach(value) {spinach = value;},
      get kept() {return world.open.wallTown.kept;}};
  };
  check('Kept ways use their own key, tool and time, and only a round finds an opening', () => {
    for (const way of town.ways.filter(way => KEPT_BUILDINGS.includes(way.building.slice(8)))) {
      const f = fixture(), id = way.id.slice(8);
      const req = townKeptWay(way, f.kept, 'own');
      if (/iron-door|padlocked-door/.test(id)) {
        assert.equal(req, null);
        f.kept.keys.push(way.building.slice(8));
      }
      if (way.kind === 'sheet') assert.equal(req, null);
      f.notice.dress = 'apron';
      const {seconds} = townKeptWay(way, f.kept, 'apron');
      assert.equal(seconds, way.kind === 'bars' ? 8 : way.kind === 'sheet' ? 12 : 0);
      f.move(way.side === 'roof' ? {...way.at, x: way.at.x + 1.4} : way.outside);
      const opened = f.select('open/' + id, seconds);
      assert(opened.requests.some(row => row.type === 'threadFootPosition' && row.place === way.inside), id);
      assert.equal(f.kept.openings[way.id], 'open');
      assert.equal(f.tick().actions.length, 0);
      const position = {...way.at, y: way.side === 'roof' ? town.floor : way.at.y};
      f.guard = [{id: 'chain', position, awake: true}];
      assert.equal(f.tick().actions.length, 0, 'a sentry is not on a round');
      f.guard = [{id: 'chain', position, awake: true, lamp: true}];
      assert.deepEqual(f.tick().actions, [{kind: 'kept-open'}]);
      assert.equal(f.tick().actions.length, 0, 'found once');
      f.move(way.inside);
      f.select('close/' + id, 2);
      assert.equal(f.kept.openings[way.id], undefined);
    }
    for (const cue of Object.values(KEPT_CUES)) assert(SOUND_BANK[cue], cue);
  });
  check('scripted outing gets an apron, spoils a lead unseen and takes two crates out before morning', () => {
    const f = fixture();
    f.select('apron');
    assert(f.kept.dresses.includes('apron'));
    const shelter = town.ways.find(way => way.id === 'ratchet/buggy-line/door-2').inside;
    assert(townDressShelter(town, shelter));
    assert(!townDressShelter(town, point(110, -16)));
    f.notice.dress = 'apron';
    f.move(point(122, -59));
    assert.deepEqual(f.select('lead/1', 10).actions, []);
    assert(f.kept.spoiled.includes('lead/1'));
    f.view.partOfDay = 'dusk';
    f.view.daySeconds = 970;
    assert.equal(wallTownSchedule(town, {partOfDay: 'dusk'}).find(row => row.id === 'ratchet-stores-guard').place, 'pie');
    const hatch = town.ways.find(way => way.id === 'ratchet/show-night-box/roof-hatch');
    f.move({...hatch.at, x: hatch.at.x + 1.4});
    f.select('open/show-night-box/roof-hatch');
    for (const stack of [0, 1]) {
      f.move(point(76.5, 46 + stack * 1.5));
      f.select('fireworks/' + stack);
      assert.deepEqual(f.kept.cargo, ['fireworks']);
      f.move(point(36, 79, -4));
      f.select('send');
    }
    assert.equal(f.kept.left.fireworks, 2);
    f.world.ledger.night++;
    assert.deepEqual(f.tick().actions, []);
    assert.equal(f.world.open.wallTown.lamps, 1);
    assert.equal(f.kept.counts.length, 0);
  });
  check('kept drain transfers the same cargo and counts as repeated individual loads', () => {
    const batch = fixture(), singles = fixture();
    for (const f of [batch, singles]) {
      f.kept.cargo.push('fireworks', 'rockets', 'fireworks');
      f.move(point(36, 79, -4));
    }
    const result = batch.select('send', 0, 2);
    assert.deepEqual(batch.kept.cargo, ['fireworks'], 'take the first two loads in the old drain order');
    const refreshed = result.requests.find(row => row.id === 'ratchet/kept').scene;
    const row = talkScreen(refreshed, startTalk(refreshed)).amounts.find(row => row.id === 'send');
    assert.deepEqual([row.max, row.amount], [1, 1], 'a newly opened kept row starts at the available load');
    singles.select('send'); singles.select('send');
    assert.deepEqual(batch.kept, singles.kept);
  });
  check('Spanner counts the third fireworks crate or the second from a stack, and every rocket', () => {
    for (const [stacks, missing] of [[[0, 1], false], [[0, 1, 2], true], [[0, 0], true]]) {
      const record = newTownRecord();
      for (const [index, stack] of stacks.entries()) assert(takeTownFirework(record.kept, stack, 1, 3 + index));
      assert.deepEqual(settleTownCounts(record.kept, 1, 1199), []);
      const due = settleTownCounts(record.kept, 4, 0);
      assert.equal(due.length, Number(missing));
      assert.equal(due.reduce((town, action) => townAction(town, action).record, record).lamps, missing ? 2 : 1);
      assert.deepEqual(settleTownCounts(record.kept, 4, 0), []);
    }
    const legacy = newTownRecord();
    legacy.kept.counts = [
      {when: 'morning', night: 2, visit: 3, missing: false, stacks: [0, 1]},
      {when: 'morning', night: 2, visit: 4, missing: false, stacks: [2, 3]},
    ];
    assert.deepEqual(settleTownCounts(legacy.kept, 2, 0), [{kind: 'counted-missing'}]);
    assert.deepEqual(settleTownCounts(legacy.kept, 2, 0), []);
    const f = fixture();
    f.move(point(49.5, 44));
    f.select('rockets');
    assert.equal(f.kept.rockets, 7);
    f.world.ledger.night++;
    assert.deepEqual(f.tick().actions, [{kind: 'counted-missing'}]);
  });
  check('counts due while away survive a reload and settle once on arrival', () => {
    const f = ratchetSaveFixture();
    const record = f.opened.open.wallTown = newTownRecord();
    record.kept.counts.push({when: 'morning', night: f.opened.ledger.night, visit: 1, missing: true, stacks: [0]});
    const away = point(400, 0), inside = point(84, 16);
    const countEffects = out => out.choices.flatMap(choice => choice.effects)
      .filter(effect => effect.type === 'word' && effect.person === 'ratchet-sumps-own');
    assert.equal(countEffects(f.step(away)).length, 0);
    f.reload();
    assert.equal(countEffects(f.step(away)).length, 0);
    const entered = f.step(inside);
    assert.equal(entered.state.notice.lamps, 2);
    assert.equal(countEffects(entered).length, 1);
    assert.deepEqual(f.opened.open.wallTown.kept.counts, []);
    f.reload();
    assert.equal(countEffects(f.step(inside)).length, 0);
    assert.deepEqual(f.opened.open.wallTown.kept.counts, []);
  });
  check('Spanner counts four crates over two visits as one missing morning count', () => {
    const f = ratchetSaveFixture();
    f.opened.open.wallTown = newTownRecord();
    const at = point(84, 16);
    const take = stacks => {
      const record = f.opened.open.wallTown;
      for (const stack of stacks) assert(takeTownFirework(record.kept, stack, f.opened.ledger.night, record.visits));
    };
    f.step(at);
    take([0, 1]);
    const firstVisit = f.opened.open.wallTown.visits;
    f.step(point(400, 0));
    f.reload();
    f.step(at);
    assert.equal(f.opened.open.wallTown.visits, firstVisit + 1);
    take([2, 3]);
    assert.deepEqual(f.opened.open.wallTown.kept.counts.map(row => [row.visit, row.stacks]),
      [[firstVisit, [0, 1, 2, 3]]]);
    f.opened.ledger.night++;
    const count = f.step(at);
    assert.equal(count.choices.flatMap(choice => choice.effects)
      .filter(effect => effect.type === 'word' && effect.person === 'ratchet-sumps-own').length, 1);
    assert.equal(f.opened.open.wallTown.kept.counts.length, 0);
  });
  check('the scrap box credits exactly sixty once, through a save and re-entry', () => {
    const f = ratchetSaveFixture(), at = point(96, 25.7);
    f.opened.open.wallTown = newTownRecord();
    f.opened.open.wallTown.trade.basket.scrap = 7;
    const offer = () => {
      f.step(at, {interact: false});
      return f.step(at, {interact: true}).requests.find(row => row.id === 'ratchet/kept')
        ?.scene.choices.some(choice => choice.id === 'scrap') ?? false;
    };
    const take = () => f.step(at, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/kept', id: 'scrap'}]});
    assert(offer());
    take();
    assert.equal(f.opened.open.wallTown.trade.basket.scrap, 67);
    assert(!offer());
    take();
    assert.equal(f.opened.open.wallTown.trade.basket.scrap, 67);
    f.step(point(400, 0));
    f.reload();
    assert(!offer());
    take();
    assert.equal(f.opened.open.wallTown.trade.basket.scrap, 67);
    assert.deepEqual(f.opened.open.wallTown.kept.taken.filter(id => id === 'scrap'), ['scrap']);
  });
  check('scrap and book share the noon count, and Pell reads what the player cannot', () => {
    for (const pell of [null, 'home']) {
      const f = fixture();
      f.world.open.home.mule.pell = pell;
      f.world.open.wallTown.trade.basket.scrap = 7;
      f.move(point(91.5, 25.5));
      const words = f.select('read-book').requests.find(row => row.lineId === 'ratchet/kept/book').text;
      assert.equal(words.includes('Mr Pell'), !!pell);
      assert(!f.tick().requests.some(row => row.lineId === 'ratchet/kept/book'));
      f.select('take-book');
      f.move(point(96, 25.7));
      f.select('scrap');
      assert.equal(f.world.open.wallTown.trade.basket.scrap, 67);
      const returned = returnTownBasket(f.world.open.home, f.world.open.wallTown.trade.basket);
      assert.equal(returned.home.scrap, f.world.open.home.scrap + 67);
      assert.deepEqual(f.tick({daySeconds: 539}).actions, []);
      assert.deepEqual(f.tick({daySeconds: 540}).actions, [{kind: 'counted-missing'}]);
    }
  });
  check('unseen spoiling stays private, and a witness recognises the person who did it', () => {
    const f = fixture(), feet = point(122, -59);
    f.move(feet);
    f.guard = [{id: 'ratchet-worker-1', awake: true, position: point(122, -62), yaw: 0}];
    const spoiled = f.select('lead/1', 10);
    const heard = townAction(f.world.open.wallTown, spoiled.actions[0]);
    assert.deepEqual(heard.wordEffects, [{type: 'word', person: 'ratchet-works', by: -1}]);
    assert.equal(heard.record.memories['ratchet-worker-1'].word, 'The one who did it');
    assert(readableTown(heard.record));
    f.guard = [];
    f.world.open.wallTown.kept = grantTownKeptAsk(f.kept, WALL_ASKS_KEPT.tappetPin);
    f.select('pin/1', 3);
    for (const [id, x, z, seconds] of [['bikes', 148, -35, 5], ['fuel', 160, -65, 2], ['hook', 167, -59, 2], ['wrench', 103, -10, 2]]) {
      f.move(point(x, z)); f.select(id, seconds);
    }
    assert.deepEqual(f.kept.spoiled, ['lead/1', 'pin/1', 'bikes', 'fuel', 'hook', 'wrench']);
    f.world.ledger.night++;
    assert(f.tick().events.some(row => row.type === 'wallTownWant' && row.goods === 'fuel'));
    assert(f.kept.spoiled.includes('fuel-empty'));
  });
  check('carrying capacity, camp markings, Whistler and both ways out', () => {
    const f = fixture();
    f.move(point(65, 30.7));
    f.select('panels');
    f.move(point(73, 23.8));
    assert(!f.tick({interact: true}).requests.some(row => row.id === 'ratchet/kept'));
    f.spinach = 20;
    f.select('camp/' + CAMP_CRATES[0]);
    assert.deepEqual(f.kept.cargo, ['panels', CAMP_CRATES[0]]);
    f.move(town.spots['guard-gate']);
    f.notice.dress = 'tag';
    f.select('send');
    assert.deepEqual(f.kept.left, {panels: 1, [CAMP_CRATES[0]]: 1});
    f.move(point(138, 71, 11.6));
    f.select('whistler');
    assert.deepEqual(f.kept.cargo, ['whistler']);
    f.move(town.spots['guard-gate']);
    f.world.open.wallTown.lamps = 2;
    assert(!f.tick({interact: true}).requests.some(row => row.id === 'ratchet/kept'));
    const checked = stepWallTownNotice(undefined, {tag: {hung: true}}, {world: f.world, view: f.view}, 0, []);
    assert(checked.events.some(row => row.type === 'wallTownCartChecked'));
    assert.equal(checked.state.people.chain.step, 3);
    f.move(point(36, 79, -4)); f.select('send');
    assert.equal(f.kept.left.whistler, 1);
  });
  check('every optional find is recorded once, and the spare keys open both padlocks', () => {
    const f = fixture(), shack = town.rooms.find(room => room.id === 'ratchet/sump-shack');
    f.move({...point(...shack.at), y: shack.floor});
    assert(f.kept.found.includes('map'));
    assert.deepEqual(f.kept.keys, []);
    f.move(point(135, 67, 8));
    f.select('keys');
    assert.deepEqual(f.kept.keys, ['armoury', 'loot-store']);
    for (const [id, at] of [['chalk', point(59, -40, 3.6)], ['arch', point(160, -16, -3)],
      ['doors', point(138, 71, 8)], ['ladder', point(36, 27, -4)]]) {
      f.move(at);
      assert(f.kept.found.includes(id), id);
      assert(!f.tick().requests.some(row => row.lineId === 'ratchet/kept/' + id));
    }
    const hatch = town.ways.find(way => way.id === 'ratchet/show-night-box/roof-hatch');
    f.move({...hatch.at, x: hatch.at.x + 1.4});
    assert(f.kept.found.includes('hatch'));
    assert(readableTown(JSON.parse(JSON.stringify(f.world.open.wallTown))));
  });

  check('notice sight, answers, children, dress changes, visits and searches', () => {
    const feet = {x: origin.x + 103, z: origin.z - 16, y: town.floor};
    const npc = (id, x = 103, z = -10) => ({id, awake: true, target: {x: origin.x + x, z: origin.z + z, y: town.floor, yaw: Math.PI}, yaw: Math.PI});
    const plain = {origin, floor: town.floor, rooms: [], ways: [], solids: [], spots: town.spots, roomAt: () => null};
    assert(townSees(npc('chain'), feet, {town: plain}));
    assert(!townSees(npc('chain', 103, -3), feet, {town: plain}), 'day sight ends at twelve');
    assert(!townSees(npc('chain', 103, -9), feet, {town: plain, part: 'dark'}));
    assert(townSees(npc('chain', 103, -3), feet, {town: plain, part: 'dark', inLamp: true}));
    assert(!townSees({...npc('chain'), yaw: 0}, feet, {town: plain}), 'wide cone has a back');
    const wall = {...plain, solids: [{x: feet.x, z: feet.z + 3, halfX: 2, halfZ: .1, base: town.floor, height: 3}]};
    assert(!townSees(npc('chain'), feet, {town: wall}), 'a solid blocks eyes');
    const washingFeet = {x: origin.x + 27 + 13 / 6, z: origin.z - 55, y: town.floor};
    assert(!townSees({...npc('chain'), target: {...washingFeet, z: washingFeet.z + 4}}, washingFeet, {town: plain}), 'washing blocks eyes');
    let world = {...sampleWorld('first-night'), scrap: 25}, state, visit = {tag: {hung: true}, bandPlaying: false};
    let view = {wallTown: plain, onFoot: true, fighter: {position: feet}, partOfDay: 'day', jobEvents: []};
    let cast = [npc('chain')];
    const step = (dt = 2, patch = {}) => {
      view = {...view, ...patch};
      const out = stepWallTownNotice(state, visit, {world, view, seconds: 300, townPeople: []}, dt, cast);
      state = out.state;
      for (const choice of out.choices) world = applyEffects(world, choice).world;
      return out;
    };
    step(); assert.equal(state.people.chain.step, 1);
    assert.deepEqual(TOWN_GROUPS.map(id => world.ledger.words[id]), ['Strangers', 'Strangers', 'Strangers', 'Strangers']);
    const ledgerBefore = JSON.stringify(world.ledger), page = ledgerPageData(world.ledger);
    assert.equal(page.townWords.length, 4);
    assert(ledgerPageMarkup(page, s => String(s)).includes('The Market: Strangers.'));
    assert.equal(JSON.stringify(world.ledger), ledgerBefore, 'ledger projection never changes a rule');
    assert(!step().requests.some(r => r.type === 'talk'), 'person must walk over before speaking');
    step(4); assert.equal(state.people.chain.step, 2, 'approach completes before challenge escalation');
    // The Market's friendly question is covered by the first-visit flow.
    // Preserve the guard challenge and its answers in a Kept place.
    plain.roomAt = () => ({id: 'ratchet/armoury'});
    cast = [npc('chain', 103, -14)];
    const challenge = step(0); assert(challenge.requests.some(r => r.id === 'ratchet/challenge/chain'));
    step(0, {jobEvents: [{type: 'talkChoice', scene: state.challenge.scene, id: townAnswer(world.seed, world.open.wallTown.visits)}]});
    assert.equal(state.people.chain.step, 0); assert.equal(visit.escort, undefined);
    assert.equal(world.scrap, 25);
    assert(!challenge.requests[0].scene.choices.some(c => c.id === 'bribe'), 'Chain cannot be paid');
    world.open.wallTown.trade.basket.scrap = 25;
    state.people = {}; cast = [npc('ratchet-back-guard', 103, -14)]; view.jobEvents = [];
    step(); assert(state.challenge);
    step(0, {jobEvents: [{type: 'talkChoice', scene: state.challenge.scene, id: 'bribe'}]});
    assert.equal(world.scrap, 25); assert.equal(world.open.wallTown.trade.basket.scrap, 20); assert(state.bribe); assert(state.people['ratchet-back-guard'].passed);
    state.people = {}; cast = [npc('spanner', 103, -14)]; view.jobEvents = [];
    step();
    step(0, {jobEvents: [{type: 'talkChoice', scene: state.challenge.scene, id: 'wrong'}]});
    assert.equal(state.people.spanner.step, 3); assert(state.people.spanner.bell); assert.equal(state.failed.spanner, 'tag');
    const outside = {x: origin.x - 100, z: origin.z, y: town.floor};
    let walkedWorld = structuredClone(world);
    const walkedOut = stepWallTownNotice(structuredClone(state), structuredClone(visit),
      {world: walkedWorld, view: {...view, fighter: {position: outside}, jobEvents: []}, seconds: 300}, 0, cast);
    for (const choice of walkedOut.choices) walkedWorld = applyEffects(walkedWorld, choice).world;
    world = structuredClone(world); state = undefined;
    step(0, {fighter: {position: outside}, jobEvents: []});
    assert.deepEqual(world.open.wallTown, walkedWorld.open.wallTown, 'Quit and walking out leave exactly the same town record');
    assert.deepEqual(world.ledger.words, walkedWorld.ledger.words, 'Quit and walking out leave the same group words');
    assert.equal(world.open.wallTown.memories.spanner.word, 'The liar', 'Quit and reload remembers the liar'); assert.equal(world.open.wallTown.lamps, 3);
    plain.roomAt = () => null;
    visit = {}; cast = []; view.fighter = {position: feet}; step(0); step(0, {fighter: {position: {x: origin.x - 100, z: origin.z, y: town.floor}}});
    assert.equal(world.open.wallTown.lamps, 2, 'quiet visit lowers one');
    visit = {}; cast = [npc('jinx'), npc('ma-clutch', 110, -10)]; view.fighter = {position: feet, locomotion: 'sprint'}; view.wallTownDress = undefined;
    step(2); assert.equal(state.people.jinx.step, 3); assert.equal(state.challenge, null, 'child never challenges');
    for (let i = 0; i < 12; i++) step(1);
    const told = step(1); assert(told.events.some(e => e.type === 'wallTownChildTold'));
    assert(!told.requests.some(r => r.type === 'talk' && r.person === 'jinx'));
    const kind = step(0, {jobEvents: [{type: 'wallTownAction', id: 'dough-1', kind: 'kind-child', person: 'jinx'}]});
    assert.equal(world.open.wallTown.memories.jinx.word, 'A friend'); assert(kind.state.people.jinx.passed); assert.equal(kind.state.people.jinx.report, 0);
    cast = [npc('chain')]; view.jobEvents = []; step(0, {wallTownDress: 'jacket'});
    assert.notEqual(state.dress, 'jacket', 'cannot change while seen');
    cast = []; step(0); assert.equal(state.dress, 'jacket', 'QA or later card can dress him out of sight');
    visit.tag = {hung: true}; step(0, {wallTownDress: 'apron'}); assert.equal(state.worn, 'apron'); assert.equal(visit.tag.hung, false);
    assert.equal(townNoticeTarget(npc('ma-clutch'), {step: 3, bell: true}, plain, feet, []).x, town.spots.bell.x);
    const counted = wallTownSchedule(town, {lamps: 2, partOfDay: 'dark', darkSeconds: DISTRICT_SECONDS / 2});
    assert.equal(counted.find(p => p.id === 'ratchet-stores-guard').place, 'market');
    assert(!wallTownSchedule(town, {lamps: 3}).find(p => p.id === 'ratchet-trader-1').awake);
    assert(!wallTownSchedule(town, {lamps: 2, clockSec: DUSK_START - 100}).find(p => p.id === 'ratchet-stallholder-1').awake);
    const mesh = buildWallTown(town), before = JSON.stringify(world);
    mesh.userData.updateLamps({lamps: 3}); assert.equal(mesh.getObjectByName('Ratchet/lit-lamps').count, 3);
    assert.equal(JSON.stringify(world), before, 'drawing only reads'); mesh.userData.dispose();
  });
  check('paired searches reach the town, including its ladder and ledge, without the driver following', () => {
    const route = townSearchRoute(town), searched = new Set();
    assert.equal(new Set(route.filter(s => s.inspect).map(s => s.building)).size, 25);
    let open = beginOpenLand({id: 'ratchet-search', open: {world: {...sampleWorld('first-night'),
      open: {...sampleWorld('first-night').open, wallTown: {...newTownRecord(), lamps: 3}}}, dayClock: true}});
    open.daySeconds = DARK_START;
    const view = {openRoam: true, wallTown: town, onFoot: true, fighter: {position: world(160, -83, town.floor + 8)},
      carPosition: world(-100, 29), peopleGrid: grid, jobEvents: []};
    let elapsed = 0, lastStop = -1, stalled = 0;
    try { while (elapsed < 600 && searched.size < 25) {
      const result = checkedOpenStep(open, view, .2, [peoplePart]); open = result.open;
      const search = open.parts.people.townVisit.notice.search;
      assert(search, 'search runs while watched from the rim');
      const guards = open.parts.people.cast.filter(p => ['ratchet-stores-guard', 'ratchet-lamp-guard'].includes(p.id));
      grid.setStoryPeople(open.parts.people.cast.map(p => ({...p, action: p.task})));
      stalled = search.index === lastStop ? stalled + .2 : 0; lastStop = search.index;
      assert(stalled < 35, 'search stalls: ' + JSON.stringify(search) + ', guards=' + JSON.stringify(guards.map(p => p.position)));
      assert.equal(guards.length, 2, 'the pair stays within the twelve-person cap');
      assert(open.parts.people.cast.filter(p => WALL_TOWN_PEOPLE.some(t => t.id === p.id)).length <= 12);
      if (search.building && search.dwell > 0) searched.add(search.building);
      elapsed += .2;
    }
    assert.equal(searched.size, 25, 'pair finishes every building; last=' + JSON.stringify(open.parts.people.townVisit.notice.search) +
      ', guards=' + JSON.stringify(open.parts.people.cast.filter(p => p.id.includes('lamp-guard') || p.id.includes('stores-guard')).map(p => p.position)));
    assert(elapsed < 600, 'the whole search finishes in one dark');
    } finally { grid.setStoryPeople([]); }
    const ladder = town.climbs.find(c => c.id === 'children-ladder');
    const climbed = townSearchClimb({position: ladder.from}, {climb: ladder}, .1);
    assert(Math.hypot(climbed.position.x - ladder.from.x, climbed.position.y - ladder.from.y, climbed.position.z - ladder.from.z) <= .180001);
  });
  check('Ratchet schedules and visit', () => {
    assert.equal(WALL_TOWN_PEOPLE.length, 40);
    assert.equal(new Set(WALL_TOWN_PEOPLE.map(row => row.id)).size, 40);
    const namedPlaces = {
      chain: ['gate', 'chain-hut', 'chain-hut'], 'ma-clutch': ['flat-tyre', 'flat-tyre', 'flat-tyre'],
      magpie: ['magpie-shed', 'magpie-shed', 'magpie-shed'], spanner: ['counting-house', 'flat-tyre', 'home-6'],
      dunk: ['armoury', 'armoury', 'armoury'], tappet: ['tappet-office', 'flat-tyre', 'home-7'],
      'bonnet-bill': ['flat-tyre', 'band', 'home-8'], jinx: ['rattlings-den', 'nan-bus', 'nan-bus'],
      'nan-sprocket': ['nan-bus', 'nan-bus', 'nan-bus'], lug: ['gate-yard', 'flat-tyre', 'home-9'],
      sump: ['sump-shack', 'house-of-doors', 'house-of-doors'],
    };
    for (const [index, partOfDay] of ['day', 'dusk', 'dark'].entries()) {
      const schedule = wallTownSchedule(town, {partOfDay, darkSeconds: 361});
      for (const [id, places] of Object.entries(namedPlaces)) assert.equal(schedule.find(row => row.id === id).place, places[index], id + '/' + partOfDay);
      assert.equal(schedule.filter(row => row.leaves && row.awake).length, index ? 0 : 3);
      assert.ok(schedule.every(row => Number.isFinite(row.target.x) && Number.isFinite(row.target.z)));
      if (index) assert.equal(schedule.filter(row => row.place === 'buggy-line' || row.place === 'tyre-shop' || row.place === 'tappet-office').length, 0, 'Works empty');
      if (index === 2) assert.equal(schedule.filter(row => row.id.startsWith('rattling-') && row.awake).length, 0);
    }
    assert.equal(wallTownSchedule(town, {clockSec: 541}).find(row => row.id === 'sump').place, 'counting-house');
    for (const time of [0, 120, 239]) assert.equal(wallTownSchedule(town, {partOfDay: 'dusk', seconds: DUSK_START + time})
      .find(row => row.id === 'ratchet-stores-guard').place, 'pie');
    assert.equal(townBandPlaying('dusk'), true);
    assert.equal(townBandPlaying('dark', 359), true);
    assert.equal(townBandPlaying('dark', 360), false);
    assert.equal(wallTownGreeting('bonnet-bill', {partOfDay: 'day'}), null, 'Bill only gives the playing greeting while playing');
    assert.ok(wallTownGreeting('bonnet-bill', {partOfDay: 'dusk'}));
    assert.equal(wallTownGreeting('dunk', {partOfDay: 'dark'}), null, 'Dunk does not claim to be awake while asleep');
    for (const id of ['ratchet-stores-guard', 'ratchet-lamp-guard']) {
      const pose = darkSeconds => wallTownSchedule(town, {partOfDay: 'dark', darkSeconds}).find(row => row.id === id);
      assert.deepEqual(pose(0).target, pose(5 * DISTRICT_SECONDS).target, 'five-district round repeats');
      assert.notEqual(pose(0).place, pose(DISTRICT_SECONDS).place, 'one district every ninety seconds');
    }
    assert.equal(wallTownSchedule(town, {partOfDay: 'day'}).filter(row => row.place === 'wash-house').length, 3);
    assert.equal(wallTownSchedule(town).filter(row => ['gate', 'back-door', 'stores-gate', 'armoury'].includes(row.place)).length, 4, 'four day posts');
    const dunk = wallTownSchedule(town, {partOfDay: 'dark', darkSeconds: 361}).find(row => row.id === 'dunk');
    assert.ok(wallTownRows(town, {partOfDay: 'dark', darkSeconds: 361}, dunk.target).some(row => row.id === 'dunk'), 'sleeping Dunk remains visible on his chair');
    assert.ok(wallTownRows(town, {partOfDay: 'day'}, world(108, -16)).length <= TOWN_PEOPLE_LIMIT);
    for (const cue of Object.values(WALL_TOWN_CUES)) assert.ok(SOUND_BANK[cue], cue + ' registered');

    let visitWorld = {...sampleWorld('first-night'), scrap: 7};
    const gate = town.spots['guard-gate'];
    const view = {openRoam: true, wallTown: town, partOfDay: 'day', daySeconds: 300,
      onFoot: true, fighter: {position: gate}, peopleGrid: grid, interact: true};
    let session = {trade: {basket: {eggs: 12, scrap: 7}}};
    const visit = patch => {
      Object.assign(view, patch);
      const out = checkedVisitStep(session, {world: visitWorld, view, seconds: 300}, 1 / 60);
      session = out.state;
      for (const choice of out.choices) visitWorld = applyEffects(visitWorld, choice).world;
      return out;
    };
    assert.equal(visit({}).requests[0].id, 'ratchet/gate');
    visit({interact: false, jobEvents: [{type: 'talkChoice', scene: 'ratchet/gate', id: 'tag'}]});
    assert.equal(visitWorld.scrap, 7); assert.equal(session.trade.basket.scrap, 5); assert.deepEqual(session.tag, {hung: true});
    visit({}); assert.equal(session.trade.basket.scrap, 5, 'one tag payment per visit');
    const before = JSON.stringify(visitWorld);
    const ma = wallTownSchedule(town).find(row => row.id === 'ma-clutch');
    const greeted = checkedPeopleStep({...peoplePart.begin(), townVisit: session}, {world: visitWorld, seed: 1, seconds: 300,
      view: {...view, interact: true, jobEvents: [], fighter: {position: ma.target}}}, 1 / 60);
    assert.equal(greeted.requests.find(row => row.type === 'talk')?.id, 'ratchet/trade/shop/flat-tyre');
    assert.equal(greeted.requests[0].scene.lines[0].words, "Are those real eggs? I haven't put a real egg in a pie since the hen woman on the Mall Road stopped coming, and she stopped coming because our lot robbed her. I'll give you three scrap each for them.");
    assert(greeted.state.townVisit.trade.menu, 'shop menu owns use');
    assert.equal(JSON.stringify(visitWorld), before, 'greeting changes no world state');
    const approach = world(108, -16), swornWorld = applyEffects(visitWorld, {id: 'test/armed-greeting',
      effects: [{type: 'word', person: 'ratchet-market', set: 'Sworn'}]}).world;
    const resident = (id, offset) => ({id, figure: WALL_TOWN_PEOPLE.find(row => row.id === id).figure,
      position: {...approach, x: approach.x - 1, z: approach.z + offset},
      yaw: Math.PI / 2, task: 'stand', distance: 0, radius: .3, height: 1.7});
    const maClutch = resident('ma-clutch', 0), worker = resident('ratchet-worker-1', 1);
    const blocked = {...worker.position, x: worker.position.x - .88, z: worker.position.z + .88};
    const walking = {near: () => [{...blocked, shape: 'box', halfX: .2, halfZ: .2, height: 2}]};
    const greeting = checkedPeopleStep({...peoplePart.begin(), townVisit: session, cast: [maClutch, worker]},
      {world: swornWorld, seed: 1, seconds: 300, view: {...view, interact: true, jobEvents: [],
        weaponDrawn: true, fighter: {position: approach}, peopleGrid: {near: () => [], walking}}}, .1);
    assert.equal(greeting.requests.find(row => row.type === 'talk')?.id, 'ratchet/greet/ma-clutch');
    assert(!greeting.requests.some(row => row.lineId === 'ratchet/armed/ma-clutch'));
    assert(greeting.requests.some(row => row.lineId === 'ratchet/armed/' + worker.id));
    const held = greeting.state.cast.find(row => row.id === worker.id);
    assert.deepEqual(held.position, worker.position, 'an occupied retreat holds the worker at his post');
    assert.equal(held.task, 'stand');
    assert.equal(held.yaw, Math.PI * .75, 'he faces the player when he cannot retreat');

    const eightCars = checkedPeopleStep({...peoplePart.begin(), townVisit: session}, {world: visitWorld, seed: 1, seconds: 300,
      view: {...view, interact: false, jobEvents: [], actors: Array.from({length: 8}, (_, i) => ({id: 'car-' + i})), fighter: {position: ma.target}}}, 1 / 60);
    assert.ok(eightCars.state.cast.filter(row => WALL_TOWN_PEOPLE.some(town => town.id === row.id)).length <= TOWN_PEOPLE_LIMIT, 'eight cars do not raise the town people budget');
    visit({partOfDay: 'dusk', interact: true, jobEvents: []});
    const returned = visit({interact: false, jobEvents: [{type: 'talkChoice', scene: 'ratchet/return', id: 'return'}]});
    assert.equal(session.tag, null); assert.equal(visitWorld.scrap, 7, 'town uses only packed scrap');
    assert.ok(returned.events.some(row => row.cue === WALL_TOWN_CUES.returned));
    assert.equal(returned.requests[0].scene.lines[0].words, "That makes eleven in and eleven out, so I'll be able to sleep tonight.");
    session = {tag: {hung: true}, admitted: true};
    assert.ok(!visit({partOfDay: 'dark', fighter: {position: world(108, -16)}, jobEvents: []}).requests.some(row => row.type === 'threadFootPosition'), 'dark alone does not reveal an unseen trader');
    assert.equal(session.escort, undefined);
    let walked = world(108, -16), escort = {tag: {hung: true}, admitted: true, escort: {id: 'ratchet-lamp-guard', leg: 0}}, elapsed = 0;
    while (elapsed < 180) {
      const out = checkedVisitStep(escort, {world: visitWorld, seconds: DARK_START + elapsed,
        view: {...view, fighter: {position: walked}, partOfDay: 'day', jobEvents: []}}, .1);
      escort = out.state;
      const moved = out.requests.find(row => row.type === 'threadFootPosition');
      if (moved) { assert.ok(near(walked, moved.place) <= .280001, 'escort walks, never teleports'); walked = moved.place; }
      if (out.events.some(row => row.type === 'wallTownWalkedOut')) break;
      elapsed += .1;
    }
    assert.ok(elapsed < 180, `escort actually reaches the outside of the gate: ${walked.x - origin.x},${walked.z - origin.z},y=${walked.y},leg=${escort.escort?.leg}`);
    assert.equal(escort.tag, null); assert.ok(walked.x < origin.x - 48);
    session = {}; visitWorld.open.wallTown.trade.basket = {};
    const refused = visit({partOfDay: 'day', interact: true, fighter: {position: gate}});
    assert.equal(refused.requests[0].scene.lines[0].words, "I'm not letting you in with nothing to sell. This is a market, and nobody comes here just to look round.");
    session = {};
    assert.ok(!visit({interact: false, fighter: {position: world(108, -16)}}).state.escort, 'empty basket alone does not reveal an unseen person');
    session = {};
    visitWorld.open.wallTown.trade.basket = {eggs: 1, scrap: 2};
    assert.ok(!visit({interact: true, fighter: {position: gate}}).state.tag, 'offer alone does not grant a tag');

    let open = beginOpenLand({id: 'ratchet-wait', open: {world: visitWorld, dayClock: true}});
    open.daySeconds = 300;
    open.parts.people = {...peoplePart.begin(), townVisit: {talk: 'ratchet/gate'}};
    const waitView = {...view, fighter: {position: gate}, partOfDay: 'day', interact: false,
      jobEvents: [{type: 'talkChoice', scene: 'ratchet/gate', id: 'wait'}]};
    open = checkedOpenStep(open, waitView, 0, [peoplePart]).open;
    assert.equal(open.partOfDay, 'dusk'); assert.equal(open.daySeconds, DUSK_START);
    open.daySeconds = DARK_START;
    open.parts.people = {...peoplePart.begin(), townVisit: {talk: 'ratchet/wait'}};
    const tunnel = {...town.spots['tunnel-door-1'], y: town.floor - 4};
    open = checkedOpenStep(open, {...waitView, fighter: {position: tunnel}, jobEvents: [{type: 'talkChoice', scene: 'ratchet/wait', id: 'wait'}]}, 0, [peoplePart]).open;
    // A wait in the dark gives no fresh dawn: the day stays at dark and the night stays the same.
    assert.equal(open.daySeconds, DARK_START, 'a dark wait never runs the clock back to dawn');
    assert.notEqual(open.partOfDay, 'dawn');
    assert.equal(open.world.ledger.night, visitWorld.ledger.night, 'waiting grants no hearth banking');
    assert.ok(!Object.hasOwn(open.world.open, 'townVisit'), 'tag is never saved');
  });
check('every spoken line of section 15 matches the game words', () => {
  const chapter = readFileSync(new URL('../docs/story/under-the-wall.md', import.meta.url), 'utf8')
    .split('## 15. The people, and every line')[1].split('## 16.')[0];
  const clean = words => words.replace(/\*\([^)]*\)\*/g, '').replace(/\s+/g, ' ').trim();
  const quotes = [...chapter.matchAll(/^> \*\*[^\n]*?:\*\* (.*(?:\n> (?!\*\*).+)*)/gm)]
    .map(([, line]) => clean(line.replaceAll('\n> ', ' ')));
  const table = chapter.split('\n').filter(line => line.startsWith('|'))
    .flatMap(line => [...line.matchAll(/\*\*[^*]+:\*\* (.*?)(?: \| |$)/g)]
      .map(([, text]) => clean(text.split(' If it is not:')[0]).replace(/[| ]+$/, '')));
  assert.deepEqual(Object.values(TOWN_ASK_WORDS).sort(), [...quotes, ...table].sort());
});

check('version 3 persists byte for byte until entry and migrates without changing existing fields', () => {
  const {asks, ...old} = {...newTownRecord(), version: 3};
  old.kept.rockets = 7;
  old.trade.basket.fizz = 1;
  const bytes = JSON.stringify(old);
  const session = sampleWorld('first-night');
  session.open.wallTown = old;
  const context = {world: session, seconds: 300, view: {wallTown: town, onFoot: true,
    fighter: {position: world(-80, -80)}, partOfDay: 'day', daySeconds: 300}};
  assert.equal(stepWallTownNotice(undefined, {}, context, 0, []).choices.length, 0);
  assert.equal(JSON.stringify(session.open.wallTown), bytes);
  const migrated = migrateTown(old);
  const {asks: fresh, ...kept} = migrated;
  assert.deepEqual({...kept, version: 3}, old);
  assert(readableTown(JSON.parse(JSON.stringify(migrated))));
  assert.deepEqual(fresh, asks);
});

check('new asks gate choices, remember refusals and deliver their rewards', () => {
  const record = newTownRecord();
  record.visits = 1;
  const session = sampleWorld('first-night');
  const context = {world: session, view: {partOfDay: 'day', daySeconds: 310}};
  const visit = {notice: {worn: 'jacket'}, bandPlaying: true};
  const menu = (person, home) => townAskInteraction(record, visit, context, person, home);
  const choose = (person, id, home) => {
    assert(menu(person, home)?.options.some(option => option.id === id), person + '/' + id);
    return applyTownAsk(record, person, id, context, home);
  };
  assert.equal(menu('spanner'), null);
  record.memories.spanner = {word: 'The new lad'};
  choose('spanner', 'spanner-likes');
  assert(townSpannerHasList(record));
  choose('spanner', 'spanner-seen');
  choose('spanner', 'refuse');
  assert(!menu('spanner').options.some(option => option.id === 'hen'));
  record.visits++;
  choose('spanner', 'hen');
  assert.equal(townSpannerSawHen(record).memories.spanner.word, 'A friend');
  assert.equal(townSpannerSawHen(record).asks.progress.spanner, 'done');

  record.trade.basket.fizz = 1;
  choose('dunk', 'fizz');
  context.view.partOfDay = 'dusk'; context.view.daySeconds = DUSK_START;
  choose('dunk', 'chair');
  assert(record.kept.keys.includes('armoury'));
  assert(record.kept.dresses.includes('armband'));
  assert.equal(record.asks.dunkDuty.until, DUSK_START + 600);
  assert.equal(settleDunkDuty(record, session.ledger.night + 1, false).asks.dunkPlace, 'chair');
  const missing = structuredClone(record); missing.kept.rockets--;
  assert.equal(settleDunkDuty(missing, session.ledger.night + 1, true).asks.dunkPlace, 'broom');

  assert(!menu('bonnet-bill').options.some(option => option.id === 'bring'));
  record.asks.songs = 3;
  choose('bonnet-bill', 'bring'); choose('desk', 'lift-bonnet'); choose('bonnet-bill', 'bonnet');
  assert(townBandPlaying('dark', 750, townAskBandTime(record)));
  assert(!townBandPlaying('dark', 960, townAskBandTime(record)));
  assert(townHears('run', 6, false));
  assert(!townHears('run', 6, true));

  assert.equal(menu('tappet'), null);
  visit.notice.worn = 'apron';
  choose('tappet', 'tappet-fast'); choose('tappet', 'tappet-break');
  assert(!record.kept.found.includes(WALL_ASKS_KEPT.tappetPin));
  choose('tappet', 'tappet-help');
  assert(record.kept.found.includes(WALL_ASKS_KEPT.tappetPin));
  context.view.partOfDay = 'day';
  for (const id of ['sump-raid', 'sump-fireworks', 'sump-doors', 'sump-nothing']) {
    assert.equal(choose('sump', id).line, id);
    assert(!menu('sump')?.options.some(option => option.id === id));
  }

  assert.equal(menu('lug'), null);
  for (const [answer, expected] of [[1, 'eggs'], [2, null], [3, 'eggs']]) {
    context.view.wallTownLugEggAnswer = answer;
    assert.equal(townLugRecognition(context), expected);
  }
  delete context.view.wallTownLugEggAnswer;
  session.ledger.words['ratchet-rows'] = 'Friendly';
  session.ledger.marks.push('market-day/rider-served');
  const home = {...newHome('Journey'), builds: [{kind: 'hut', stage: 4, i: 1, j: 1}, {kind: 'coop', stage: 4, i: 2, j: 1}]};
  const lugHome = choose('lug', 'work', home).home;
  assert.equal(lugHome.folk[0].id, 'lug');
  lugHome.folk[0].arrived = true;
  assert.equal(startTimberRun(lugHome, session.seed).friends[0].id, 'lug');
  assert.equal(menu('finch').line, 'finch-lug');
  choose('nan-sprocket', 'message');
  assert.equal(choose('finch', 'deliver').line, 'finch-answer');
  assert.equal(choose('nan-sprocket', 'reply').word, 1);
});

check('a jacket, the right answer, a fizz and Dunk’s chair leave one lamp at dawn', () => {
  let session = sampleWorld('first-night');
  session.open.wallTown = newTownRecord();
  session.open.wallTown.trade.basket.fizz = 1;
  const view = {wallTown: town, onFoot: true, daySeconds: 300, partOfDay: 'day',
    fighter: {position: world(93, 27)}, peopleGrid: {near: () => []}};
  const context = {world: session, view, seconds: 300};
  const spanner = {id: 'spanner', awake: true, position: world(93, 27)};
  const scene = 'ratchet/challenge/spanner';
  view.jobEvents = [{type: 'talkChoice', scene, id: townAnswer(session.seed, 0, 1)}];
  const notice = stepWallTownNotice({inside: true, dress: 'jacket', challenge: {person: 'spanner', scene}},
    {}, context, 0, [spanner]);
  for (const choice of notice.choices) session = applyEffects(session, choice).world;
  context.world = session;
  assert.equal(session.open.wallTown.memories.spanner.word, 'The new lad');
  const dunk = {id: 'dunk', awake: true, position: world(55, 38.7), task: 'sit'};
  context.townPeople = [dunk];
  view.fighter.position = dunk.position;
  const visit = {notice: {...notice.state, inside: true}};
  let state;
  const step = (interact, choice) => {
    view.interact = interact;
    view.jobEvents = choice ? [{type: 'talkChoice', scene: state.menu.scene, id: choice}] : [];
    const out = stepWallTownTrade(state, visit, context, 0, session.open.wallTown);
    state = out.state;
    session.open.wallTown = out.record;
    return out;
  };
  assert(step(true).requests.some(request => request.scene?.choices.some(choice => choice.id === 'fizz')));
  step(false, 'fizz');
  view.partOfDay = 'dusk'; view.daySeconds = DUSK_START;
  assert(step(true).requests.some(request => request.scene?.choices.some(choice => choice.id === 'chair')));
  step(false, 'chair');
  assert(session.open.wallTown.kept.dresses.includes('armband'));
  session.ledger.night++;
  view.partOfDay = 'dawn'; view.daySeconds = 0;
  const dawn = stepWallTownKept({}, session.open.wallTown, visit.notice, visit, context, [], 0);
  assert.equal(dawn.record.lamps, 1);
  assert.equal(dawn.record.asks.dunkPlace, 'chair');
  assert.deepEqual(dawn.actions, []);
});

check('the barn and cellar hooks gate every answer and preserve its outcome', () => {
  const session = sampleWorld('first-night');
  const context = {world: session, view: {}};
  for (const [person, hook, ids] of [
    ['magpie', 'wallTownBarnStands', ['water-company', 'confessed', 'unknown']],
    ['ma-clutch', 'wallTownCellarDoorStands', ['customers', 'trouble', 'silence']],
  ]) for (const id of ids) {
    const record = newTownRecord();
    record.asks.magpieSales = 3;
    const menu = () => townAskInteraction(record, {}, context, person);
    context.view[hook] = false;
    assert.equal(menu(), null);
    context.view[hook] = true;
    assert(menu().options.some(option => option.id === id));
    applyTownAsk(record, person, id, context);
    if (person === 'ma-clutch') assert.equal(townCellarOutcome(record), id);
    else if (id === 'water-company') {
      assert.equal(record.trade.basket.scrap, 15);
      assert(record.asks.raidDiverted);
    } else if (id === 'confessed') {
      assert.equal(townAskTomorrow(record, session.ledger.night + 1, 0, true), 3);
    } else {
      record.visits += 3;
      townAskTomorrow(record, session.ledger.night, 0, true);
      assert.equal(record.asks.progress.magpie, 'confessed');
    }
  }
});

check('one continuous packed egg outing returns its proceeds home', () => {
  let saved = sampleWorld('first-night');
  const {asks, ...version3} = {...newTownRecord(), version: 3};
  saved.open.wallTown = version3;
  const withoutBasket = record => JSON.stringify({...record, trade: {...record.trade, basket: null}});
  const oldBytes = withoutBasket(version3);
  saved.open.home = {...newHome('Journey'), eggs: 2, scrap: 2, pieces: [{kind:'gate',i:8,j:0,axis:'x'}]};
  const town = {origin: {x:10000,z:10000},floor:0, spots:{'guard-gate':{x:9961,y:0,z:10029}},roomAt:()=>null};
  const gate = pieceInLand(gateOf(saved.open.home));
  let session = {};
  const view = {wallTown:town,onFoot:true,fighter:{position:gate},partOfDay:'day',daySeconds:300,jobEvents:[]};
  const step=(patch={},dt=0)=>{
    Object.assign(view,patch);
    const out=checkedVisitStep(session,{world:saved,view,seconds:view.daySeconds},dt);
    session=out.state;
    for(const choice of out.choices) saved=applyEffects(saved,choice).world;
    return out;
  };
  const choose=(id, amount)=>step({interact:false,jobEvents:[{type:'talkChoice',scene:session.trade?.menu?.scene??session.talk,id,amount}]});
  step({interact:true}); assert.equal(session.trade.menu.kind,'pack');
  for(const id of ['eggs','scrap']) choose('pack/'+id, 2);
  assert.equal(saved.open.home.eggs,0);assert.equal(saved.open.home.scrap,0);
  assert.equal(withoutBasket(saved.open.wallTown), oldBytes);
  assert.deepEqual(saved.open.wallTown.trade.basket, {eggs: 2, scrap: 2});
  choose('leave');
  step({interact:true,jobEvents:[],fighter:{position:town.spots['guard-gate']}});
  assert.equal(session.talk,'ratchet/gate'); choose('tag');
  assert(session.tag);assert.equal(saved.open.home.eggs,0);assert.equal(saved.open.home.scrap,0);
  step({interact:true,jobEvents:[],fighter:{position:{x:10164,y:0,z:9982}}});
  assert.equal(session.trade.menu.kind,'shop/flat-tyre');choose('sell/eggs');choose('leave');
  const heard=step({interact:false,jobEvents:[],fighter:{position:{x:10026,y:0,z:9984}}},3);
  assert(heard.requests.some(r=>r.lineId?.startsWith('ratchet/answer/')));
  step({interact:true,jobEvents:[],partOfDay:'dusk',daySeconds:1000,fighter:{position:town.spots['guard-gate']}});
  assert.equal(session.talk,'ratchet/return');choose('return');assert.equal(session.tag,null);
  step({interact:false,jobEvents:[],fighter:{position:{x:9944,y:0,z:10029}}});
  assert.equal(saved.open.wallTown.trade.basket.scrap,3);
  step({fighter:{position:gate}});
  assert.equal(saved.open.home.eggs,1);assert.equal(saved.open.home.scrap,3);
  assert.equal(saved.open.wallTown.trade.basket.eggs,0);assert.equal(saved.open.wallTown.trade.basket.scrap,0);
  assert.equal(saved.open.wallTown.trade.tagReturns,1);
});
check('firecrackers wake and move the entire sleeper cluster within the visible cast limit', () => {
  const at = world(66, -27.3), timing = {partOfDay: 'dark', darkSeconds: 400.1, seconds: 1600};
  const scheduled = wallTownSchedule(town, timing);
  const ids = townFirecrackerTargets(scheduled, at);
  assert(ids.length > TOWN_PEOPLE_LIMIT);
  assert(scheduled.filter(p => ids.includes(p.id) && !p.awake).length > TOWN_PEOPLE_LIMIT);
  const visitWorld = sampleWorld('first-night');
  visitWorld.open.wallTown = newTownRecord();
  visitWorld.open.wallTown.trade.basket = {firecrackers: 1};
  const context = {world: visitWorld, seed: 0, seconds: 1600, view: {openRoam: true, wallTown: town,
    partOfDay: 'dark', daySeconds: 1600, onFoot: true, fighter: {position: world(66, -35.3), yaw: 0},
    jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/basket', id: 'throw'}],
    peopleGrid: {near: () => []}}};
  const before = JSON.stringify(visitWorld);
  const out = checkedPeopleStep({...peoplePart.begin(), townVisit: {part: 'dark', darkSeconds: 400,
    trade: {menu: {kind: 'basket', person: 'you', scene: 'ratchet/trade/basket'}}}}, context, .1);
  assert.deepEqual(out.state.townVisit.trade.draw.ids, ids, 'production throw uses the current late-dark roster');
  const moved = out.state.townVisit.trade.draw.people;
  assert.equal(moved.length, ids.length);
  for (const person of moved) {
    const from = scheduled.find(p => p.id === person.id).target;
    assert(near(person.position, from) > 0, person.id + ' moves despite being outside the visible cast');
    assert.notEqual(person.task, 'sleep');
  }
  const visible = out.state.cast.filter(p => ids.includes(p.id));
  assert(visible.length > 0 && visible.length <= TOWN_PEOPLE_LIMIT);
  for (const person of visible) assert.deepEqual(person.position, moved.find(p => p.id === person.id).position);
  assert.equal(checkedPeopleStep(out.state, context, 20).state.townVisit.trade.draw, null);
  assert.equal(JSON.stringify(visitWorld), before, 'temporary poses do not alter saved town state');
});
  checkRoundTwoMenus();
} finally { release(); }
assert.equal(scablandsGroundEdit.siteGround, null);
assert.equal(getScablandsSiteInteriors().length, 0);

check('Ratchet trader yields and back-door guard holds his post', checkRatchetYield);

// Exercise the actual outing adapter, not just the builder's optional argument.
for (const flags of [[], ['under-the-wall'], ['home-ground'], ['under-the-wall', 'home-ground']]) {
  const duel = new Duel({seed: 42});
  duel.featureFlags = {enabled: name => name === 'story-choices' || flags.includes(name)};
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'ratchet-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}}));
  assert.equal(!!duel.state.arena.worldJob.wallTown, flags.length === 2, 'both switches gate the installed town');
  if (flags.length !== 2) assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
}
check('Ratchet hears each belt launch once whether the job steps before or after the weapons', () => {
  const dt = 1 / 120;
  for (const slot of [3, 1, 'taser']) for (const jobFirst of [false, true]) {
    const game = new Duel({seed: 42});
    game.featureFlags = {enabled: name => ['belt', 'crew-gear', 'story-choices', 'home-ground',
      'under-the-wall', 'combat-armor', 'on-foot'].includes(name)};
    game.state.wastelandGateDiscovered = true;
    assert(game.startArenaEvent({venueId: 'scablands', mode: 'world-job', crewId: 'nell',
      job: {id: 'ratchet-shot-check', steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}}));
    const state = game.state, job = state.arena.worldJob;
    const {x, z} = job.wallTown.spots.bell;
    const p = {x: x - 8, z};
    Object.assign(state, {status: 'racing', paused: false, onFoot: true, stageTimeSec: 1});
    state.fighter = createFighter(game.course, state, {...game.course.nearest(p.x, p.z),
      height: scablandsSurfaceHeightAt(p.x, p.z), yaw: Math.PI});
    if (slot === 'taser') {
      for (let i=0;i<8 && state.footWeapons.selected!=='taser';i++) game.footBeltAction('next');
      assert.equal(state.footWeapons.selected,'taser');
    } else assert(game.selectFootGear(slot));
    state.stageTimeSec += slot === 'taser' ? .5 : .26;
    if (jobFirst) stepWorldJob(game, dt);
    game.setFighterInput({fire: true});
    stepFootWeapons(game, dt);
    assert.deepEqual(state.footWeapons.belt.shot, {serial: 1, weapon: slot === 1 ? 'rpg' : slot === 3 ? 'sticky-bomb' : 'taser'});
    if (jobFirst) state.stageTimeSec += dt;
    stepWorldJob(game, dt);
    const notice = job.open.parts.people.townVisit.notice;
    assert.equal(notice.inside, true);
    assert.equal(notice.noise, slot === 1 ? 'bang' : 'crate');
    assert.equal(notice.bell.remaining, slot === 1 ? 300 : 0);
    assert.equal(notice.shot, slot === 1 ? 1 : undefined);
    stepWorldJob(game, dt);
    const next = job.open.parts.people.townVisit.notice;
    assert.equal(next.noise, null, 'a second job step cannot hear the same launch again');
    assert.equal(next.shot, undefined);
  }
});

// A normal event tears down the outing's lease without reading a player profile.
const climbRuns = [30, 60, 144].map(fps => {
  const game = new Duel({seed: 42});
  game.featureFlags = {enabled: name => ['story-choices', 'home-ground', 'under-the-wall', 'combat-armor', 'on-foot'].includes(name)};
  game.state.wastelandGateDiscovered = true;
  game.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'climb-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}});
  const state = game.state, ground = state.arena.worldJob.wallTown;
  const p = ground.climbs.find(link => link.id === 'children-ladder').from;
  Object.assign(state, {status: 'racing', paused: false, onFoot: true, fighterInput: {forward: true},
    footTransition: {heldSeconds: 0, needsRelease: false, fighterStepRemainder: 0}});
  state.input.interact = true;
  state.fighter = createFighter(game.course, state, {...game.course.nearest(p.x, p.z), height: p.y, yaw: Math.PI});
  let count = 0;
  game.emit = event => { if (event.arenaTell?.id === 'deck-climb') count++; };
  for (let frame = 0; frame < fps / 2; frame++) stepFootTransition(game, 1 / fps);
  assert.equal(count, 1, 'held interaction climbs only once');
  assert.equal(state.fighter.steps, 60);
  const {x, y, z} = state.fighter;
  return {x, y, z};
});
assert.deepEqual(climbRuns[1], climbRuns[0], 'moving climb repeats at 30 and 60 FPS');
assert.deepEqual(climbRuns[2], climbRuns[0], 'moving climb repeats at 30 and 144 FPS');

const duel = new Duel({seed: 42});
duel.featureFlags = {enabled: () => false};
duel.state.wastelandGateDiscovered = true;
duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'plain', steps: [{kind: 'roam'}]}});


check('trade v2 migration, strict validation and ordinary stores remain separate', () => {
  const old = {version: 1, memories: {chain: {word: 'A customer'}}, lamps: 2, visits: 3,
    lastSitting: 4, lastVisitSitting: 4, newLadVisits: 0, trades: 7};
  const bytes = JSON.stringify(old), migrated = migrateTown(old);
  assert(readableTown(old)); assert(readableTown(migrated)); assert.equal(migrated.version, WALL_TOWN_SAVE_VERSION);
  assert.equal(JSON.stringify(old), bytes); assert.equal(migrated.trades, 7);
  assert.deepEqual(migrateTown(migrated), migrated);
  assert(!readableTown({...migrated, trade: {...migrated.trade, basket: {scrap: -1}}}));
  assert(!readableTown({...migrated, trade: {...migrated.trade, foods: ['unknown']}}));
  let home = {...newHome('Fixture'), eggs: 20, darkEggs: 4, scrap: 20};
  home.vegetables.beans = 3; home.foods.stinkGarlic = 2;
  const before = structuredClone(home); let basket = {};
  for (const [id, n] of [['eggs', 6], ['darkEggs', 3], ['beans', 2], ['stinkGarlic', 1], ['scrap', 8]]) {
    const packed = packTownBasket(home, basket, id, n); home = packed.home; basket = packed.basket;
    assert(readableHome(home));
  }
  assert.equal(home.eggs, 11); assert.equal(home.darkEggs, 1); assert.equal(home.scrap, 12);
  assert.equal(packTownBasket(home, basket, 'eggs', 11).home, home, 'dark subset cannot be sold as ordinary');
  const returned = returnTownBasket(home, basket);
  assert.deepEqual(returned.home, before); assert(Object.values(returned.basket).every(n => n === 0));
});
check('every printed shop price under every word, lamp and want', () => {
  for (const shop of TOWN_SHOPS) for (const base of [...Object.values(shop.sells), ...Object.values(typeof shop.buys === 'object' ? shop.buys : {food: 10, other: 1})])
    for (const [word, factor] of Object.entries({Cold: null, Wary: 1.25, Strangers: 1, Friendly: .75, Sworn: .5}))
      for (const lamps of [1, 2, 3]) for (const want of [false, true]) {
        const value = factor === null ? null : base * factor * (lamps === 1 ? 1 : 1.25) * (want ? 2 : 1);
        assert.equal(townTradePrice(base, word, lamps, want), value === null ? null : Math.ceil(value));
        assert.equal(townTradePrice(base, word, lamps, want, true), value === null ? null : Math.floor(value));
      }
  for (const cue of Object.values(TOWN_TRADE_CUES)) assert(SOUND_BANK[cue], cue);
});
function tradeFixture(basket = {eggs: 24, scrap: 100}) {
  let world = sampleWorld('first-night'); world.open.home = newHome('Trade');
  world.open.wallTown = {...newTownRecord(), visits: 1}; world.open.wallTown.trade.basket = basket;
  const town = {origin: {x: 10000, z: 10000}, floor: 0, spots: {'guard-gate': {x: 9961, z: 10029}}, roomAt: () => null};
  const view = {wallTown: town, onFoot: true, fighter: {position: {x: 10164, y: 0, z: 9982}}, partOfDay: 'day', daySeconds: 300};
  const visit = {tag: {hung: true}, notice: {inside: true, worn: 'tag'}}; let state = {};
  const step = (patch = {}, dt = 0) => {
    Object.assign(view, patch);
    const out = stepWallTownTrade(state, visit, {world, view, townPeople: [], seconds: 300}, dt, world.open.wallTown);
    state = out.state;
    if (out.record) world = applyEffects(world, {id: 'fixture/record', effects: [{type: 'wallTown', record: out.record}]}).world;
    for (const choice of out.choices) world = applyEffects(world, choice).world;
    return out;
  };
  const choose = (id, amount) => step({interact: false, jobEvents: [{type: 'talkChoice', scene: state.menu.scene, id, amount, stay: amount !== undefined}]});
  return {step, choose, view, visit,
    reload() {
      const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/26-story-open.json', import.meta.url))).storage;
      const players = loadPlayers({getItem: key => fixture[key] ? JSON.stringify(fixture[key]) : null});
      const saved = settleOpenWorld(activePlayer(players).profile, world);
      assert(saved.ok, saved.reason);
      const values = new Map(), storage = {getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value))};
      savePlayers(replacePlayerProfile(players, players.activePlayerId, saved.profile), storage);
      world = worldForProfile(activePlayer(loadPlayers(storage)).profile);
      state = {};
    },
    get world() {return world;}, get state() {return state;}};
}
check('a drawn weapon closes off trade and putting it away restores the shop', () => {
  const f = tradeFixture();
  const armed = f.step({interact: true, weaponDrawn: true, heldTool: 'rpg'});
  assert(armed.ownsUse && !armed.state.menu);
  assert(armed.requests.some(row => row.speaker === 'ma-clutch' && /put that weapon away\.$/.test(row.text)));
  assert(armed.events.some(row => row.cue === 'open.encounter.leave'));
  f.step({interact: false, weaponDrawn: false, heldTool: 'hammer'});
  const opened = f.step({interact: true});
  assert.equal(opened.state.menu.kind, 'shop/flat-tyre');
  const before = structuredClone(f.world.open.wallTown.trade.basket);
  const refused = f.step({interact: false, weaponDrawn: true,
    jobEvents: [{type: 'talkChoice', scene: opened.state.menu.scene, id: 'sell/eggs'}]});
  assert(refused.ownsUse && !refused.state.menu);
  assert.deepEqual(f.world.open.wallTown.trade.basket, before);
  assert.equal(f.world.open.wallTown.memories['ma-clutch'], undefined);

  f.world.ledger.words['ratchet-works'] = 'Sworn';
  f.step({interact: false, jobEvents: [], fighter: {position: {x: 10113, y: 0, z: 9964}}});
  const sworn = f.step({interact: true});
  assert.equal(sworn.state.menu.kind, 'shop/tappet', 'a Sworn trader deals with an armed player');
  f.choose('leave');
  f.world.ledger.words['ratchet-market'] = 'Sworn';
  f.step({interact: false, jobEvents: [], fighter: {position: {x: 10164, y: 0, z: 9982}}});
  assert.equal(f.step({interact: true}).state.menu.kind, 'shop/flat-tyre');
  f.choose('sell/eggs');
  assert.equal(f.world.open.wallTown.trade.basket.eggs, before.eggs - 1,
    'a Sworn trader also completes a sale while armed');
});

const legacyShopDuel = new Duel({seed: 42});
legacyShopDuel.featureFlags = {enabled: () => false};
legacyShopDuel.state.wastelandGateDiscovered = true;
assert(legacyShopDuel.startArenaEvent({venueId: 'scablands', mode: 'world-job',
  job: {id: 'legacy-shop', steps: [{kind: 'roam'}]}}));
Object.assign(legacyShopDuel.state, {onFoot: true, fighter: {}});
assert.equal(legacyShopDuel.state.footWeapons.selected, 'rpg');
assert.equal(legacyShopDuel.featureFlags.enabled('belt'), false);
const unnamedShops = new Set(['parts', 'dough', 'outside', 'family']);
for (const shop of TOWN_SHOPS) {
  check('first belt-off visit to Ratchet shop ' + shop.id, () => {
    const f = tradeFixture({eggs: 24, scrap: 100, pie: 1});
    if (shop.id === 'family') {
      const home = f.world.open.home;
      home.builds = [{kind: 'coop', i: 2, j: 8, turn: 0, stage: 4}];
      home.boxes = coopBoxes(home).map(cell => ({...cell, eggs: 0}));
      assert(readableHome(home), 'the finished coop has valid nesting boxes');
    }
    f.world.ledger.words[shop.group] = 'Friendly';
    const {origin, floor} = f.view.wallTown;
    const [x, z] = shop.at;
    assert.equal(f.world.open.wallTown.memories[shop.person], undefined);
    const opened = f.step({interact: true, weaponDrawn: heldFootItem(legacyShopDuel.state)?.weapon === true,
      fighter: {position: {x: origin.x + x, y: floor, z: origin.z + z}}});
    assert.equal(opened.state.menu?.kind, 'shop/' + shop.id, 'the launcher selection does not close the shop');
    const [goods] = Object.keys(shop.sells);
    const purchase = 'buy/' + goods;
    const menu = opened.requests.find(row => row.id === opened.state.menu.scene);
    const quote = menu?.scene.amounts.find(row => row.id === purchase);
    assert(quote?.max >= 1, 'the shop offers one unit at its displayed price');
    const before = structuredClone(f.world.open.wallTown);
    const hensBefore = f.world.open.home.hens.length;
    f.choose(purchase, 1);
    const after = f.world.open.wallTown;
    assert.equal(after.trades, 1, 'the first visit completes a trade');
    assert.equal(after.trade.basket.scrap, before.trade.basket.scrap - quote.prices[0].price,
      'one unit costs the scrap shown in its row');

    if (unnamedShops.has(shop.id)) {
      if (goods === 'hens') {
        assert.equal(quote.pies, true, 'the hen row also asks for a pie');
        assert.equal(after.trade.basket.pie, before.trade.basket.pie - 1);
        assert.equal(f.world.open.home.hens.length, hensBefore + 2, 'one Family shop purchase delivers a pair of hens');
      } else {
        assert.equal(after.trade.basket[goods], (before.trade.basket[goods] ?? 0) + 1,
          'the basket receives one unit of the listed goods');
      }
      f.reload();
      assert.deepEqual(f.world.open.wallTown.memories, before.memories, 'the save gains no shopkeeper memory');
      assert.equal(f.world.ledger.encounters[shop.person], undefined, 'the save gains no shopkeeper encounter');
    } else {
      assert.equal(after.memories[shop.person]?.word, 'A customer', shop.person + ' records the first meeting');
      f.reload();
      assert.equal(f.world.open.wallTown.memories[shop.person]?.word, 'A customer', shop.person + ' remembers the customer');
    }
  });
}

check('scripted trade: eggs, sales, once-only word, evening pies and carried scrap', () => {
  const f = tradeFixture();
  f.step({interact: true}); assert.equal(f.state.menu.kind, 'shop/flat-tyre');
  f.choose('sell/eggs'); f.choose('sell/eggs');
  assert.equal(f.world.open.wallTown.trade.eggSales, 2); assert(townAskReady('ma-clutch', f.world.open.wallTown));
  assert.equal(f.world.open.wallTown.trade.basket.scrap, 106);
  f.choose('ask'); assert.equal(f.state.menu.kind, 'ask/ma-clutch'); f.choose('accept');
  f.step({interact: true, jobEvents: []}); f.choose('dozen');
  assert.equal(f.world.open.wallTown.trade.asks['ma-clutch'], 'done');
  assert.equal(f.world.open.wallTown.memories['ma-clutch'].word, 'A friend');
  f.choose('leave');
  const evening = f.step({interact: false, jobEvents: [], partOfDay: 'dusk'});
  assert(evening.requests.some(r => r.lineId?.startsWith('wall/pies/')));
  assert(!f.step({}, 1).requests.some(r => r.lineId?.startsWith('wall/pies/')));
  f.view.fighter.position = {x: 10160, y: 0, z: 9982};
  const heard = f.step({}, 3); assert(heard.events.some(e => e.cue === TOWN_TRADE_CUES.heard));
  assert.equal(f.world.open.wallTown.trade.basket.eggs, 10);
  assert.equal(f.world.scrap, sampleWorld('first-night').scrap, 'career wallet untouched');
});
check('power-food sale returns on the next real raid, never on a test', () => {
  const f = tradeFixture({stinkGarlic: 1, scrap: 4});
  f.step({interact: true, fighter: {position: {x: 10072, y: 0, z: 9996}}}); f.choose('sell/stinkGarlic');
  assert.deepEqual(f.world.open.wallTown.trade.foods, ['stinkGarlic']);
  assert.equal(f.world.open.wallTown.trade.basket.scrap, 14);
  const home = newHome('Raid'); const raid = startHomeRaid(home, 99, false);
  assert.deepEqual(feedTownRaider(raid, 'firePeppers', 99), feedTownRaider(raid, 'firePeppers', 99));
  const fed = feedTownRaider(raid, 'firePeppers', 99).riders.filter(r => r.townFood);
  assert.equal(fed.length, 1); assert.equal(townRaiderSpeed(fed[0]), 9);
  const test = startHomeRaid(home, 99, true); assert.equal(feedTownRaider(test, 'stinkGarlic', 99), test);
  assert.equal(homeRaidDue(home, true), 'real');
});
check('the first three asks can be refused, and two tags never make a dawn', () => {
  for (const person of ['ma-clutch', 'jinx', 'chain']) {
    const f = tradeFixture(); f.world.open.wallTown.trade.asks[person] = 'offered';
    f.state.menu = {kind: 'ask/' + person, person, scene: 'ratchet/trade/ask/' + person};
    f.choose('refuse'); assert.equal(f.world.open.wallTown.trade.asks[person], 'refused');
    assert(!townAskReady(person, f.world.open.wallTown));
  }
  const f = tradeFixture(); f.world.open.wallTown.trade.secondTag = true;
  const before = structuredClone(f.world.ledger);
  f.step({interact: true}); const out = f.choose('loft');
  assert.equal(out.waitSeconds, DARK_START - 300); assert(f.state.loft);
  assert.deepEqual(f.world.ledger, before); assert.equal(f.visit.tag, null);
  assert.equal(f.step({partOfDay: 'dark'}, 20).waitSeconds, 0);
});

check('Ma can be supplied through sales, owned rides persist and Friendly shops stay gated', () => {
  const f = tradeFixture(); f.world.open.wallTown.trade.asks['ma-clutch'] = 'accepted';
  f.world.open.wallTown.trade.shortages.eggs = 3;
  const singles = tradeFixture();
  singles.world.open.wallTown.trade.asks['ma-clutch'] = 'accepted';
  singles.world.open.wallTown.trade.shortages.eggs = 3;
  singles.step({interact: true});
  for (let n = 0; n < 12; n++) singles.choose('sell/eggs');
  const opened = f.step({interact: true});
  assert.equal(opened.requests.find(row => row.id === 'ratchet/trade/shop/flat-tyre').scene.amounts.find(row => row.id === 'sell/eggs').max, 24);
  const refreshed = f.choose('sell/eggs', 12);
  assert.equal(refreshed.requests.find(row => row.id === 'ratchet/trade/shop/flat-tyre').scene.amounts.find(row => row.id === 'sell/eggs').max, 12);
  assert.deepEqual(f.world.open.wallTown, singles.world.open.wallTown, 'bulk sale preserves the town record across shortage, word and delivery changes');
  assert.deepEqual(f.world.ledger, singles.world.ledger, 'bulk sale preserves the full ledger');
  f.reload();
  assert.deepEqual(f.world.open.wallTown, singles.world.open.wallTown, 'bulk sale reloads through memory storage');
  f.step({interact: true, jobEvents: []});
  assert.equal(f.world.open.wallTown.trade.asks['ma-clutch'], 'done');
  assert.equal(f.world.ledger.words['ratchet-market'], 'Sworn', 'five fair trades cap at Friendly; Ma job adds a step');
  f.choose('leave'); f.step({interact: true, jobEvents: []});
  assert(f.state.menu.kind === 'shop/flat-tyre');
  assert(f.step({interact: false}).record.trade.asks['ma-clutch'] === 'done');
  const g = tradeFixture({scrap: 100});
  g.step({interact: true, fighter: {position: {x: 10113, y: 0, z: 9964}}});
  assert.notEqual(g.state.menu?.kind, 'shop/tappet', 'Works Strangers cannot buy a ride');
  if (g.state.menu) g.choose('leave');
  g.world.ledger.words['ratchet-works'] = 'Friendly'; g.step({interact: false, jobEvents: []}); g.step({interact: true});
  g.choose('buy/bike'); assert.equal(g.world.open.wallTown.trade.rides.bike, 1);
  assert.equal(g.state.ride.kind, 'bike'); assert(readableTown(g.world.open.wallTown));
});
function tradeRow(scene, id, amount) {
  let state = startTalk(scene);
  while (state.phase !== 'amounts') state = actOnTalk(scene, state, {type: 'advance'}).state;
  for (let unit = 0; unit < amount; unit++)
    state = actOnTalk(scene, state, {type: 'adjustAmount', id, by: 1}).state;
  return talkScreen(scene, state).amounts.find(row => row.id === id);
}

check('Ma finishes her dozen on the fifth trade without losing either reputation increase', () => {
  const setup = () => {
    const f = tradeFixture({eggs: 4, scrap: 100});
    const record = f.world.open.wallTown;
    record.trades = 4;
    Object.assign(record.trade, {eggSales: 11, eggDelivered: 11, eggVisit: record.visits});
    record.trade.asks['ma-clutch'] = 'accepted';
    f.world.ledger.words['ratchet-market'] = 'Strangers';
    const scene = f.step({interact: true}).requests.find(row => row.id === 'ratchet/trade/shop/flat-tyre').scene;
    return {f, scene};
  };
  const {f: batch, scene} = setup(), {f: singles} = setup();
  assert.equal(tradeRow(scene, 'sell/eggs', 3).quote, '3 for 5 scrap');
  batch.choose('sell/eggs', 3);
  for (const scrap of [103, 104, 105]) {
    singles.choose('sell/eggs');
    assert.equal(singles.world.open.wallTown.trade.basket.scrap, scrap);
  }
  assert.deepEqual(batch.world.open.wallTown, singles.world.open.wallTown);
  assert.deepEqual(batch.world.ledger, singles.world.ledger);
  assert.equal(batch.world.open.wallTown.trade.eggDelivered, 14);
  assert.equal(batch.world.open.wallTown.trades, 7);
  assert.equal(batch.world.ledger.words['ratchet-market'], 'Sworn');
  assert.equal(batch.world.open.wallTown.trade.basket.scrap, 105, 'the three units pay 3, 1 and 1 scrap');
  batch.reload(); singles.reload();
  assert.deepEqual(batch.world.open.wallTown, singles.world.open.wallTown, 'both reputation awards and the delivery persist with the batch');
  assert.deepEqual(batch.world.ledger, singles.world.ledger);
});

check('batch buys respect a discount earned partway through and reject over-budget confirms', () => {
  const setup = () => {
    const f = tradeFixture({scrap: 6});
    f.world.ledger.words['ratchet-market'] = 'Wary';
    f.world.open.wallTown.trades = 4;
    return f;
  };
  const f = setup(), singles = setup();
  const menu = f.step({interact: true}).requests.find(row => row.id === 'ratchet/trade/shop/flat-tyre');
  assert.equal(tradeRow(menu.scene, 'buy/fizz', 5).max, 5);
  assert.equal(tradeRow(menu.scene, 'buy/fizz', 5).quote, '5 for 6 scrap');
  f.choose('buy/fizz', 6);
  assert.equal(f.world.open.wallTown.trade.basket.scrap, 6);
  f.choose('buy/fizz', 5);
  singles.step({interact: true});
  for (let n = 0; n < 5; n++) singles.choose('buy/fizz');
  assert.deepEqual(f.world.open.wallTown, singles.world.open.wallTown);
  assert.deepEqual(f.world.ledger, singles.world.ledger);
});

for (const kind of ['bike', 'buggy']) check(kind + ' purchases start one ride per confirm', () => {
  const setup = () => {
    const f = tradeFixture({scrap: 1000});
    f.world.ledger.words['ratchet-works'] = 'Friendly';
    const menu = f.step({interact: true, fighter: {position: {x: 10113, y: 0, z: 9964}}});
    const row = menu.requests.find(row => row.id === 'ratchet/trade/shop/tappet').scene.amounts.find(row => row.id === 'buy/' + kind);
    assert.equal(row.max, 1);
    return f;
  };
  const limited = setup(), singles = setup();
  limited.choose('buy/' + kind, 2);
  assert.equal(limited.world.open.wallTown.trade.rides[kind], 0);
  assert.equal(limited.state.ride, undefined);
  for (let unit = 0; unit < 2; unit++) {
    limited.choose('buy/' + kind, 1);
    singles.choose('buy/' + kind);
    assert.deepEqual(limited.state.ride, singles.state.ride);
    assert.equal(limited.state.ride.id, unit + '/' + kind);
  }
  assert.deepEqual(limited.world.open.wallTown, singles.world.open.wallTown);
  assert.deepEqual(limited.world.ledger, singles.world.ledger);
});

check('offered asks reopen, borrowed tags count once a visit, and owned kit cannot be sold while worn', () => {
  for (const person of ['ma-clutch', 'chain']) {
    const f = tradeFixture(); f.world.open.wallTown.trade.asks[person] = 'offered';
    assert(townAskReady(person, f.world.open.wallTown));
  }
  const f = tradeFixture({tag: 1, scrap: 10}); f.visit.tag = {hung: true, owned: true};
  f.step({interact: true, fighter: {position: {x: 10072, y: 0, z: 9996}}});
  f.choose('sell/tag'); assert.equal(f.world.open.wallTown.trade.basket.tag, 1, 'equipped tag cannot be sold');
  f.choose('leave'); f.visit.returnedOwnedTag = true; f.visit.tag = null;
  f.step({jobEvents: []}); assert.equal(f.world.open.wallTown.trade.basket.tag, 0);
  assert.equal(f.world.open.wallTown.trade.tagReturns, 0);
  for (const visit of [1, 1, 2, 2, 3]) {
    f.world.open.wallTown.visits = visit; f.visit.returnedBorrowedTag = true; f.step({});
  }
  assert.equal(f.world.open.wallTown.trade.tagReturns, 3);
  assert(townAskReady('chain', f.world.open.wallTown));
  const at = f.view.wallTown.spots['guard-gate'];
  const out = checkedVisitStep({}, {world: f.world, view: {...f.view, partOfDay: 'day', interact: true,
    jobEvents: [], fighter: {position: {...at, y: 0}}}, seconds: 300}, 0);
  assert(out.requests.some(r => r.id === 'ratchet/trade/ask/chain'), 'Chain ask owns use before the wait menu');
  assert(!out.requests.some(r => r.id === 'ratchet/wait'));
});
check('Jinx kite has a roof route and a belt route; refusal is final', () => {
  for (const route of ['roof', 'belt']) {
    const f = tradeFixture({fanBelt: 1, dough: 1, scrap: 10});
    f.state.menu = {kind: 'child', person: 'jinx', scene: 'ratchet/trade/child'}; f.choose('dough');
    assert.equal(f.world.open.wallTown.trade.asks.jinx, 'offered'); f.choose('accept');
    if (route === 'roof') {
      f.step({jobEvents: [], fighter: {position: {x: 10054, y: 3.6, z: 10047}}});
      assert(f.world.open.wallTown.trade.kite);
      f.state.menu = {kind: 'child', person: 'jinx', scene: 'ratchet/trade/child'}; f.choose('kite');
    } else {
      f.state.menu = {kind: 'child', person: 'jinx', scene: 'ratchet/trade/child'}; f.choose('belt');
    }
    assert.equal(f.world.open.wallTown.trade.asks.jinx, 'done');
    assert.equal(f.world.open.wallTown.memories.jinx.word, 'A friend');
  }
});
for (const action of ['pack', 'unpack']) check('v2 home gate conserves goods: ' + action, () => {
  const f = ratchetSaveFixture();
  const {kept, ...old} = newTownRecord(4);
  old.version = 2;
  old.trade.basket = {scrap: 9, eggs: 2};
  old.departure = {tag: true, failed: {chain: 'jacket'}, newLad: true, caught: false, noticed: false};
  assert(readableTown(old), 'the regression uses a valid version 2 record');
  f.opened.open.wallTown = old;
  f.opened.open.home = {...newHome('Old basket'), eggs: 6, scrap: 10,
    pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
  const gate = pieceInLand(gateOf(f.opened.open.home));
  const otherBytes = record => JSON.stringify({...record, trade: {...record.trade, basket: null}});
  const before = otherBytes(old);
  const verify = (eggs, scrap) => {
    const {home, wallTown} = f.opened.open;
    assert.equal(home.eggs + (wallTown.trade.basket.eggs ?? 0), 8, 'eggs conserved');
    assert.equal(home.scrap + (wallTown.trade.basket.scrap ?? 0), 19, 'scrap conserved');
    assert.deepEqual(wallTown.trade.basket, {scrap, eggs});
    assert.equal(otherBytes(wallTown), before, 'only trade.basket changes');
  };
  f.step(gate, {interact: true});
  verify(2, 9);
  const choose = id => f.step(gate, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/pack', id}]});
  if (action === 'pack') {
    choose('pack/eggs'); verify(3, 9);
    choose('pack/scrap'); verify(3, 10);
  }
  for (let carry = 0; carry < 3; carry++) { choose('unpack'); verify(0, 0); }
  f.reload(); verify(0, 0);
});
check('v2 home gate still offers the bike he owns, and taking it writes nothing', () => {
  const f = ratchetSaveFixture();
  const {kept, ...old} = newTownRecord(4);
  old.version = 2;
  old.trade.rides = {bike: 1, buggy: 0};
  assert(readableTown(old), 'the regression uses a valid version 2 record');
  f.opened.open.wallTown = old;
  f.opened.open.home = {...newHome('Old bike'), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
  const gate = pieceInLand(gateOf(f.opened.open.home)), before = JSON.stringify(old);
  f.step(gate, {interact: true});
  const out = f.step(gate, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/pack', id: 'ride/bike'}]});
  assert.equal(out.state.trade.ride?.kind, 'bike', 'the bike is taken at the gate');
  assert.equal(JSON.stringify(f.opened.open.wallTown), before, 'the old record keeps its bytes');
  const none = ratchetSaveFixture();
  none.opened.open.wallTown = {...old, trade: {...old.trade, rides: {bike: 0, buggy: 0}}};
  none.opened.open.home = {...newHome('No bike'), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
  none.step(gate, {interact: true});
  const refused = none.step(gate, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/pack', id: 'ride/bike'}]});
  assert.equal(refused.state.trade.ride, undefined, 'no bike is taken when he owns none');
});
check('every older town keeps its bytes until entry, then the current record round-trips in memory', () => {
  const {kept, ...v2} = {...newTownRecord(4), version: 2, visits: 3, trades: 7, lamps: 2, newLadVisits: 1,
    departure: {tag: true, failed: {chain: 'jacket'}, caught: false, noticed: false, newLad: true}};
  v2.trade.basket = {scrap: 9, eggs: 2, jacket: 1, firecrackers: 2};
  const {trade, ...withoutTrade} = v2;
  for (let version = 1; version < WALL_TOWN_SAVE_VERSION; version++) {
    const old = {...olderTown(version), ...withoutTrade, version,
      ...(version >= 2 ? {trade: structuredClone(v2.trade)} : {})};
    const start = () => {
      const f = ratchetSaveFixture();
      f.opened.open.wallTown = structuredClone(old);
      f.reload();
      assert.equal(JSON.stringify(f.opened.open.wallTown), JSON.stringify(old));
      return f;
    };
    const away = start(), inside = start(), entry = world(84, 16);
    const bytes = JSON.stringify(away.opened.open);
    for (let tick = 0; tick < 2; tick++) {
      away.step(world(400, 0));
      assert.equal(JSON.stringify(away.opened.open), bytes);
    }
    inside.step(entry);
    away.step(entry);
    const changed = away.opened.open.wallTown;
    assert.deepEqual(changed, inside.opened.open.wallTown, 'both starts settle the same departure');
    assert.equal(changed.version, WALL_TOWN_SAVE_VERSION);
    assert.equal(changed.trades, 7);
    assert.equal(changed.lamps, 3);
    assert.equal(changed.newLadVisits, 2);
    assert.deepEqual(changed.memories.chain, {word: 'The liar', dress: 'jacket'});
    assert.equal(changed.trade.tagMissed, true);
    if (old.trade) {
      const expected = {...old.trade, tagMissed: true, stockVisit: changed.visits};
      assert.deepEqual(changed.trade, expected, 'trade fields survive entry apart from the settled tag and visit stock');
    }
    away.step(entry);
    assert.equal(away.opened.open.wallTown.newLadVisits, 2);
    away.reload();
    assert.deepEqual(away.opened.open.wallTown, changed);
  }
});
check('firecrackers draw everybody within thirty metres for twenty seconds', () => {
  const at = {x: 0, z: 0}; const people = [0, 20, 30, 30.01].map((x, id) => ({id: '' + id, position: {x, z: 0}}));
  assert.deepEqual(townFirecrackerTargets(people, at), ['0', '1', '2']);
  const draw = {at, ids: townFirecrackerTargets(people, at), left: 20};
  assert.equal(stepTownFirecrackers(draw, people, 19.9).left > 0, true);
  assert.equal(stepTownFirecrackers(draw, people, 20), null);
});


// Round 2: exercise the production adapters, including kept before trade.
function checkRoundTwoMenus() {
for (const [person, name, part, seconds, at] of [
  ['spanner', 'Spanner', 'day', 300, [93, 27]],
  ['dunk', 'Dunk', 'dusk', DUSK_START, [55, 38.7]],
  ['sump', 'Sump', 'day', 540, [95, 31]],
]) check('round 2 shared kept menu: ' + person, () => {
  let session = sampleWorld('first-night'), state = peoplePart.begin();
  session.open.wallTown = newTownRecord();
  session.open.wallTown.memories.spanner = {word: 'The new lad'};
  session.open.wallTown.asks.dunkFizz = true;
  session.open.wallTown.kept.keys.push('armoury');
  const view = {openRoam: true, wallTown: town, onFoot: true, partOfDay: part, daySeconds: seconds,
    fighter: {position: world(...at)}, peopleGrid: grid, wallTownGateGuardAway: true};
  const tick = (patch = {}) => {
    Object.assign(view, {interact: false, jobEvents: [], ...patch});
    const out = checkedPeopleStep(state, {world: session, view, seed: session.seed, seconds}, 0);
    state = out.state;
    for (const choice of out.choices) session = applyEffects(session, choice).world;
    return out;
  };
  tick(); // The same cast initialization the game runs before the key press.
  const menu = () => tick({interact: true}).requests.find(row => row.id === 'ratchet/kept');
  const first = menu();
  assert.equal(first?.scene.choices[0].words, 'Talk to ' + name + '.');
  assert.equal(first.scene.choices.at(-1).words, 'Leave.');
  const talk = tick({jobEvents: [{type: 'talkChoice', scene: first.id, id: first.scene.choices[0].id}]});
  const ask = talk.requests.find(row => row.id === 'ratchet/trade/people-ask/' + person);
  assert(ask?.scene.choices.some(row => row.id === ({spanner: 'spanner-likes', dunk: 'chair', sump: 'sump-raid'}[person])));
  tick({jobEvents: [{type: 'talkChoice', scene: ask.id, id: 'leave'}]});
  const again = menu();
  tick({jobEvents: [{type: 'talkChoice', scene: again.id, id: 'leave'}]});
  const building = town.roomAt(world(...at))?.id ?? 'ratchet/' + WALL_TOWN_PEOPLE.find(row => row.id === person).routine[part].place;
  const exit = town.ways.find(row => row.building === building && row.kind === 'door');
  assert(exit, 'the room has a door');
  tick({fighter: {position: exit.inside}});
  const door = menu().scene.choices.find(row => row.id === 'open/' + exit.id.slice(8));
  assert(door, 'leaving both menus still offers the door');
  const opened = tick({jobEvents: [{type: 'talkChoice', scene: 'ratchet/kept', id: door.id}]});
  assert(opened.requests.some(row => row.type === 'threadFootPosition'), 'the door can still be opened');
});
}

function olderTown(version) {
  const record = {...newTownRecord(), version};
  if (version < 5) delete record.bell;
  if (version < 4) delete record.asks;
  if (version < 3) delete record.kept;
  if (version < 2) delete record.trade;
  return record;
}
function raidAtHome(townRecord, due) {
  const session = sampleWorld('first-night'), home = newHome('Raid regression');
  home.raids = {...home.raids, sittings: 5, testDone: true, played: 100, nextDue: due ? 0 : 1000};
  session.open.home = home;
  session.open.wallTown = structuredClone(townRecord);
  const view = {openRoam: true, homeGround: true, wallTown: town, partOfDay: 'dusk',
    onFoot: true, fighter: {position: pieceInLand({kind: 'gate', i: 8, j: 0, axis: 'x'})}};
  const state = {...homePart.begin(), opened: {news: []}, lastDay: 'day'};
  const out = homePart.step(state, {world: session, view, seconds: 0, seed: 99}, 0);
  let after = session;
  for (const choice of out.choices) after = applyEffects(after, choice).world;
  return {out, townBytes: JSON.stringify(after.open.wallTown)};
}
for (let version = 1; version < WALL_TOWN_SAVE_VERSION; version++) {
  for (const earlyRaid of [false, true]) for (const foods of [[], ['firePeppers', 'stinkGarlic']]) {
    check(`round 2 old raid-food v${version}/${earlyRaid}/${foods.length}`, () => {
      const old = olderTown(version);
      // Even surplus fields retained by an older reader must remain untouched.
      old.trade = {...newTownRecord().trade, earlyRaid, foods};
      for (const due of [false, true]) {
        const control = olderTown(version), actual = raidAtHome(old, due), plain = raidAtHome(control, due);
        assert.equal(actual.townBytes, JSON.stringify(old), 'old town bytes wait for entry');
        assert.deepEqual(actual.out.state.raid, plain.out.state.raid, 'old food and earlyRaid neither help nor hurt the raid');
        assert(!actual.out.choices.some(row => row.id === 'wall/raid-food'));
      }
    });
  }
  check('round 2 old diverted-raid v' + version, () => {
    const old = olderTown(version);
    old.asks = {...newTownRecord().asks, raidDiverted: true};
    const actual = raidAtHome(old, true), plain = raidAtHome(olderTown(version), true);
    assert.equal(actual.townBytes, JSON.stringify(old), 'old diverted flag waits for entry');
    assert.deepEqual(actual.out.state.raid, plain.out.state.raid, 'an old flag cannot divert the raid');
    assert(!actual.out.choices.some(row => row.id === 'wall/diverted-raid'));
  });
}
check('round 2 current home raid still consumes food, early warning and diversion', () => {
  const current = newTownRecord();
  current.trade.foods = ['firePeppers', 'stinkGarlic']; current.trade.earlyRaid = true;
  const fed = raidAtHome(current, false);
  assert(fed.out.state.raid?.riders.some(row => row.townFood === 'firePeppers'));
  assert.equal(fed.out.state.raid.test, false);
  const consumed = JSON.parse(fed.townBytes);
  assert.deepEqual(consumed.trade.foods, ['stinkGarlic']); assert.equal(consumed.trade.earlyRaid, false);
  current.asks.raidDiverted = true;
  const diverted = raidAtHome(current, true);
  assert.equal(diverted.out.state.raid, null);
  assert.equal(JSON.parse(diverted.townBytes).asks.raidDiverted, false);
});

for (let version = 2; version < WALL_TOWN_SAVE_VERSION; version++) {
  for (const route of ['carry back', 'arrive home', 'enter']) check(`round 2 older basket v${version}: ${route}`, () => {
    const f = ratchetSaveFixture(), old = olderTown(version);
    old.trade.basket = Object.fromEntries(PACK_GOODS.map(id => [id, 1]));
    f.opened.open.wallTown = old;
    let home = {...newHome('Every good'), eggs: 8, darkEggs: 4, scrap: 4,
      pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
    for (const id of PACK_GOODS) if (!['eggs', 'darkEggs', 'scrap'].includes(id)) {
      if (Object.hasOwn(home.vegetables, id)) home.vegetables[id] = 4;
      else home.foods[id] = 4;
    }
    f.opened.open.home = home;
    const gate = pieceInLand(gateOf(home));
    const otherBytes = record => JSON.stringify({...record, trade: {...record.trade, basket: null}});
    const before = otherBytes(old);
    const totals = () => PACK_GOODS.map(id => homeBasketCount(f.opened.open.home, id) + (f.opened.open.wallTown.trade.basket[id] ?? 0));
    const expected = totals();
    f.step(gate, {interact: true});
    for (const id of PACK_GOODS) f.step(gate, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/pack', id: 'pack/' + id}]});
    assert.deepEqual(f.opened.open.wallTown.trade.basket, Object.fromEntries(PACK_GOODS.map(id => [id, 2])), 'pack persists in the old record');
    assert.equal(otherBytes(f.opened.open.wallTown), before, 'only basket changes before entry');
    assert.deepEqual(totals(), expected, 'packing conserves every good');
    f.reload();
    assert.deepEqual(totals(), expected, 'save/load conserves the pack');
    if (route === 'enter') {
      f.step(world(84, 16));
      const entered = structuredClone(f.opened.open.wallTown);
      assert.equal(entered.version, WALL_TOWN_SAVE_VERSION);
      assert.deepEqual(totals(), expected, 'entry does not take the goods twice');
      f.step(world(84, 16));
      assert.deepEqual(f.opened.open.wallTown, entered, 'entry migrates once');
    } else if (route === 'arrive home') {
      f.step(world(400, 0)); f.step(gate);
    } else {
      f.step(gate, {interact: true});
      for (let n = 0; n < 2; n++) f.step(gate, {jobEvents: [{type: 'talkChoice', scene: 'ratchet/trade/pack', id: 'unpack'}]});
    }
    if (route !== 'enter') {
      assert(PACK_GOODS.every(id => f.opened.open.wallTown.trade.basket[id] === 0), 'every packed good returns');
      assert.equal(otherBytes(f.opened.open.wallTown), before, 'return writes only basket');
      assert.deepEqual(totals(), expected, 'return moves each good once');
    }
  });
}

check('round 2 hen question follows likes, gives its answer once and then offers the hen', () => {
  const f = tradeFixture();
  f.world.open.wallTown.memories.spanner = {word: 'The new lad'};
  const at = {x: 10093, y: 0, z: 10027};
  const tap = () => {
    f.step({interact: false, jobEvents: [], fighter: {position: at}, people: [{id: 'spanner', position: at}]});
    return f.step({interact: true});
  };
  let menu = tap().requests.find(row => row.scene?.choices);
  assert(!menu.scene.choices.some(row => row.id === 'spanner-seen'), 'hen question waits for likes');
  f.choose('spanner-likes');
  menu = tap().requests.find(row => row.scene?.choices);
  assert(menu.scene.choices.some(row => row.id === 'spanner-seen'));
  assert(!menu.scene.choices.some(row => row.id === 'hen'), 'offer waits for the hen question');
  const answer = f.choose('spanner-seen');
  assert.equal(answer.requests.find(row => row.type === 'say')?.text, TOWN_ASK_WORDS['spanner-seen']);
  menu = tap().requests.find(row => row.scene?.choices);
  assert(!menu.scene.choices.some(row => row.id === 'spanner-seen'), 'answered question leaves the list');
  assert(menu.scene.choices.some(row => row.id === 'hen'));
});
check('round 2 open asks repeat their words with answers after leaving and reloading', () => {
  for (const [person, line, patch] of [
    ['spanner', 'spanner-seen', {questions: ['spanner-likes', 'spanner-seen']}],
    ['magpie', 'magpie-ask', {magpieSales: 3}],
    ['nan-sprocket', 'nan-ask', {}],
    ['dunk', 'dunk-ask', {dunkFizz: true}],
    ['bonnet-bill', 'bill-ask', {songs: 3}],
    ['ma-clutch', 'ma-cellar', {}],
  ]) {
    const f = tradeFixture();
    f.world.open.wallTown.memories.spanner = {word: 'The new lad'};
    f.world.ledger.words['ratchet-rows'] = 'Friendly';
    Object.assign(f.world.open.wallTown.asks, patch);
    f.visit.bandPlaying = true;
    const at = {x: 10093, y: 0, z: 10027};
    for (let attempt = 0; attempt < 3; attempt++) {
      f.step({interact: false, jobEvents: [], fighter: {position: at}, people: [{id: person, position: at}],
        wallTownBarnStands: true, wallTownCellarDoorStands: person === 'ma-clutch', partOfDay: 'dusk'});
      const menu = f.step({interact: true}).requests.find(row => row.id === 'ratchet/trade/people-ask/' + person);
      assert.equal(menu?.scene.lines[0]?.words, TOWN_ASK_WORDS[line], person + ' open ask words on visit ' + attempt);
      f.choose('leave');
      f.reload();
      assert(readableTown(f.world.open.wallTown), person + ' reload is readable');
      assert.equal(f.world.open.wallTown.asks.said.filter(id => id === line).length, 1, 'said keeps one id');
    }
  }
});

check('round 2 original trade asks repeat their words after a real memory-only save/load', () => {
  for (const [person, line, at] of [
    ['ma-clutch', 'ma-ask', {x: 10164, y: 0, z: 9982}],
    ['chain', 'chain-second', {x: 9961, y: 0, z: 10029}],
  ]) {
    const f = tradeFixture();
    f.world.open.wallTown.trade.asks[person] = 'offered';
    for (let attempt = 0; attempt < 3; attempt++) {
      f.step({interact: false, jobEvents: [], fighter: {position: at}});
      let out = f.step({interact: true});
      if (person === 'ma-clutch') out = f.choose('ask');
      const menu = out.requests.find(row => row.id === 'ratchet/trade/ask/' + person);
      assert.equal(menu?.scene.lines[0]?.words, TOWN_ASK_WORDS[line]);
      assert(menu.scene.choices.some(row => row.id === 'accept'));
      f.choose('leave'); f.reload();
      assert.equal(f.world.open.wallTown.asks.said.filter(id => id === line).length, 1);
    }
  }
});

check('a sure runner can be stopped before the bell, and a bang rings separately', () => {
  const origin = {x: 0, z: 0}, feet = {x: 103, y: 0, z: -16}, bellAt = {x: 103, y: 0, z: -10};
  const town = {origin, floor: 0, rooms: [], buildings: [], ways: [], solids: [],
    spots: {bell: bellAt}, roomAt: () => null};
  const world = sampleWorld('first-night');
  world.open.wallTown = newTownRecord();
  const runner = {id: 'spanner', target: bellAt, awake: true, yaw: Math.PI};
  const previous = {inside: true, people: {spanner: {step: 3, bell: true, shout: feet}}};
  const view = {wallTown: town, onFoot: true, partOfDay: 'dusk', fighter: {position: feet}};
  const tick = (state, people, patch = {}) => stepWallTownNotice(state, {}, {world, seconds: 15,
    view: {...view, ...patch}}, 0, people);
  const guard = {...runner, id: 'chain'};
  const civilian = {...runner, id: 'magpie', target: {...bellAt, z: -12}};
  const tool = tick({inside: true}, [guard, civilian], {heldTool: 'wrench', weaponDrawn: false});
  assert.equal(tool.state.bell.remaining, 0);
  assert(!tool.state.people.magpie.retreat);
  const watch = stepWallTownNotice({inside: true}, {tag: {hung: true}}, {world, seconds: 15,
    view: {...view, weaponDrawn: true}}, 4, [guard, civilian]);
  assert(watch.state.bell.remaining > 0, 'the guard rings the bell before approaching a visible armed player');
  assert(watch.state.people.magpie.retreat.z > civilian.target.z);
  assert(watch.requests.some(row => row.speaker === 'magpie' && row.text === 'Please put that weapon away.'));
  assert(watch.events.some(row => row.cue === 'open.encounter.leave'));
  const holstered = tick(watch.state, [guard, civilian]);
  assert(!holstered.state.people.magpie.retreat);

  const walking = tick(previous, [{...runner, target: {...bellAt, z: -13}}]);
  assert.equal(walking.state.bell.remaining, 0);
  const witness = {...runner, id: 'ma-clutch', target: {...bellAt, z: -14}};
  const aboutToRun = {inside: true, people: {'ma-clutch': {step: 3, bell: true, shout: feet}}};
  world.open.wallTown.trade.basket.scrap = 5;
  const offered = tick(aboutToRun, [witness], {interact: true});
  assert.equal(offered.state.challenge?.scene, 'ratchet/stop-runner/ma-clutch');
  const stopped = tick(offered.state, [{...witness, target: bellAt}], {
    jobEvents: [{type: 'talkChoice', scene: offered.state.challenge.scene, id: 'bribe'}],
  });
  assert.equal(stopped.state.bell.remaining, 0);
  assert.equal(tick(previous, [runner]).state.bell.remaining, 300);
  assert.equal(tick(previous, [], {wallTownBlasts: ['firework']}).state.bell.remaining, 300);
  const market = {x: 167, y: 0, z: -17};
  const escort = tick({inside: true, people: {chain: {step: 3}}}, [{...runner, id: 'chain', target: {...market, z: -15}}],
    {fighter: {position: market}, partOfDay: 'day'});
  assert(escort.requests.some(row => row.text === CHAIN_OUT));
  assert.equal(escort.state.bell.remaining, 0);
});

check('Sworn Ratchet people ignore a drawn weapon, and permission never excuses it', () => {
  const feet = {x: 103, y: 0, z: -16};
  const bell = {x: 103, y: 0, z: -10};
  const town = {origin: {x: 0, z: 0}, floor: 0, rooms: [], buildings: [], ways: [], solids: [],
    spots: {bell}, roomAt: () => null};
  const world = sampleWorld('first-night');
  world.open.wallTown = newTownRecord();
  world.ledger.words = {...world.ledger.words, 'ratchet-sumps-own': 'Sworn', 'ratchet-works': 'Sworn'};
  function person(id, x, z) {
    return {id, position: {x, y: 0, z}, awake: true, yaw: Math.PI, radius: .3, height: 1.7};
  }
  const chain = person('chain', 103, -11), magpie = person('magpie', 103, -13), tappet = person('tappet', 105, -13);
  const cast = [chain, magpie, tappet];
  const view = {wallTown: town, onFoot: true, fighter: {position: feet}, partOfDay: 'day'};
  const tick = (prior, patch = {}, dt = 0, people = cast) => stepWallTownNotice(prior, {tag: {hung: true}},
    {world, seconds: 15, view: {...view, ...patch}}, dt, people);
  const initial = {inside: true};
  const warning = (out, id) => out.requests.some(row => row.lineId === 'ratchet/armed/' + id);
  const bare = tick(initial, {}, 2);
  const armed = tick(initial, {weaponDrawn: true}, 2);
  assert.deepEqual(armed.state.people.chain, bare.state.people.chain, 'a Sworn guard counts the draw as empty hands');
  assert.equal(armed.state.noticed, bare.state.noticed);
  assert.deepEqual(armed.events.filter(row => row.cue !== 'open.encounter.leave'), bare.events);
  assert(!armed.state.people.tappet.retreat && !warning(armed, 'tappet'));
  assert(armed.state.people.magpie.retreat && warning(armed, 'magpie'));

  const far = tick(armed.state, {weaponDrawn: true, fighter: {position: {...feet, x: 126}}});
  const returned = tick(far.state, {weaponDrawn: true});
  assert(!warning(returned, 'magpie'), 'the same draw stays silent after returning to range');
  const holstered = tick(returned.state);
  assert(warning(tick(holstered.state, {weaponDrawn: true}), 'magpie'), 'holstering resets the warning');

  const wall = {id: 'test-wall', shape: 'box', x: magpie.position.x, z: magpie.position.z + 1.25,
    y: 0, halfX: .3, halfZ: .1, height: 2};
  const blocked = tick(initial, {weaponDrawn: true, peopleGrid: {near: () => [], walking: {near: () => [wall]}}});
  const retreat = blocked.state.people.magpie.retreat;
  assert.equal(retreat.x, magpie.position.x);
  assert.equal(retreat.z, magpie.position.z);
  assert.equal(retreat.yaw, Math.PI);
  assert(warning(blocked, 'magpie'));

  delete world.ledger.words['ratchet-sumps-own'];
  const guard = person('ratchet-back-guard', 103, -11);
  const challenge = {person: guard.id, scene: 'ratchet/challenge/' + guard.id};
  world.open.wallTown.trade.basket.scrap = 5;
  assert.equal(tick(initial, {}, 2, [guard]).state.bell.remaining, 0);
  for (const id of ['bribe', townAnswer(world.seed, world.open.wallTown.visits, world.open.wallTown.lamps)]) {
    const selected = tick({...initial, challenge},
      {jobEvents: [{type: 'talkChoice', scene: challenge.scene, id}]}, 0, [guard]);
    assert(selected.state.people[guard.id].passed, 'the guard lets the player pass after ' + id);
    assert.equal(tick(selected.state, {}, 4, [guard]).state.people[guard.id].step, 0);
    const alarm = tick(selected.state, {weaponDrawn: true}, 4, [guard]);
    assert(alarm.state.bell.remaining > 0, 'a weapon is a new offence after ' + id);
  }
});

check('permitted Ratchet guards count a weapon according to their own group', () => {
  const world = sampleWorld('first-night');
  world.open.wallTown = newTownRecord();
  world.open.wallTown.trade.basket.scrap = 5;
  world.ledger.words['ratchet-works'] = 'Sworn';
  const feet = {x: 103, y: 0, z: -16};
  const town = {origin: {x: 0, z: 0}, floor: 0, rooms: [], buildings: [], ways: [], solids: [],
    spots: {bell: {...feet, z: -10}}, roomAt: () => null};
  // The live guards all belong to Sump. A guard from the Works supplies a second group for this rule test.
  const guards = ['ratchet-back-guard', 'test-worker-guard'].map((id, index) => ({
    id, position: {x: 103 + index * 2, y: 0, z: -11}, awake: true, yaw: Math.PI,
  }));
  const [nonSworn, sworn] = guards.map(({id}) => id);
  const view = {wallTown: town, onFoot: true, fighter: {position: feet}, partOfDay: 'day'};
  const tick = (previous, patch, dt = 0) => stepWallTownNotice(previous, {tag: {hung: true}},
    {world, seconds: 15, view: {...view, ...patch}}, dt, guards);
  for (const id of ['bribe', townAnswer(world.seed, world.open.wallTown.visits, world.open.wallTown.lamps)]) {
    for (const guard of [nonSworn, sworn]) {
      const other = guard === sworn ? nonSworn : sworn;
      const scene = 'ratchet/challenge/' + guard;
      const passed = tick({inside: true, people: {[other]: {passed: true}}, challenge: {person: guard, scene}},
        {jobEvents: [{type: 'talkChoice', scene, id}]}).state;
      assert(passed.people[guard].passed, guard + ' lets the player pass after ' + id);
      const bare = tick(passed, {}, 4).state;
      const armed = tick(passed, {weaponDrawn: true}, 4).state;
      assert.deepEqual(armed.people[sworn], bare.people[sworn], 'the permitted Sworn guard ignores the weapon after ' + id);
      assert(armed.people[nonSworn].step > bare.people[nonSworn].step, 'the other permitted guard counts the weapon after ' + id);
    }
  }
});

check('Ratchet civilians refuse a retreat up the steep edge of the cutting', () => {
  const release = installSiteGround(0, undefined, {underTheWall: true});
  try {
    const town = release.wallTown;
    const x = town.origin.x + 8, z = town.origin.z - 8;
    const y = scablandsActorHeightAt(x, z);
    const position = {x, y, z};
    const driver = {...position, z: z - 2};
    assert(scablandsActorHeightAt(x, z + 1.25, y) > y + 1.25, 'the retreat would climb out of the cutting');
    const magpie = {id: 'magpie', position, awake: true, yaw: Math.PI};
    const land = sampleWorld('first-night');
    land.open.wallTown = newTownRecord();
    const out = stepWallTownNotice({inside: true}, {tag: {hung: true}}, {world: land, seconds: 15,
      view: {wallTown: town, onFoot: true, fighter: {position: driver}, weaponDrawn: true,
        peopleGrid: {near: () => []}}}, 0, [magpie]);
    assert(out.requests.some(row => row.lineId === 'ratchet/armed/magpie'), 'Magpie sees the weapon in the cutting');
    assert.deepEqual(out.state.people.magpie.retreat, {...position, task: 'stand', yaw: Math.PI, blocked: true});
  } finally {
    release();
  }
});

check('bell, hiding, repayment and the pen endings', () => {
  const town = {origin: {x: 0, z: 0}, floor: 0};
  const rows = {'ratchet-rows': 'Sworn', 'ratchet-market': 'Friendly'};
  const world = {ledger: {night: 5}, open: {home: {scrap: 440}}};
  const record = newTownRecord();
  record.kept.cargo.push('fireworks');
  const base = {world, view: {wallTown: town, onFoot: true}, words: rows, place: 'rows',
    feet: {x: 29, y: 0, z: -40}, part: 'dusk', dress: 'apron'};
  const tick = (prior, next, patch = {}, dt = 0) =>
    stepTownBell(prior, next, {...base, ...patch, view: {...base.view, ...patch.view}}, dt);
  const select = (id, scene = 'ratchet/escape') => ({jobEvents: [{type: 'talkChoice', scene, id}]});
  for (const cue of Object.values(TOWN_BELL_CUES)) assert(SOUND_BANK[cue], cue);
  const ringing = tick(null, record, {trigger: {x: 83, z: 31}, feet: {x: 83, y: 0, z: 32}, place: 'kept'});
  assert.equal(ringing.state.remaining, 300);
  assert.equal(ringing.record.lamps, 3);
  assert.equal(ringing.record.bell.night, 5);
  assert.equal(ringing.record.bell.drawingDress, 'apron');
  assert.equal(tick(ringing.state, ringing.record, {seen: true}, 1).state.remaining, 300);
  const hiding = tick({...ringing.state, menu: true}, ringing.record, {view: select('bed')});
  assert.equal(hiding.state.hidden, true);
  assert.deepEqual(hiding.record.bell.held, ['fireworks']);
  assert.deepEqual(hiding.record.kept.cargo, []);
  const waited = tick(hiding.state, hiding.record, {}, 299);
  assert.equal(waited.state.remaining, 1);
  const morning = tick(waited.state, waited.record, {}, 1);
  assert(!morning.state.hidden);
  assert.equal(morning.record.lamps, 3);
  const returnVisit = tick(null, morning.record, {entered: true});
  assert.deepEqual(returnVisit.record.kept.cargo, ['fireworks']);
  assert.deepEqual(returnVisit.record.bell.held, []);
  const atGate = {x: -39, y: 0, z: 29};
  const blocked = tick({...ringing.state, menu: true}, ringing.record, {feet: atGate, view: select('bike')});
  assert.equal(blocked.record.bell.vehicle, null);
  const ride = tick({...ringing.state, menu: true}, ringing.record, {
    feet: atGate, gateGuardAway: true, view: select('bike'),
  });
  assert.equal(ride.record.bell.vehicle, 'bike');
  assert.equal(ride.record.trade.rides.bike, 1);
  assert.deepEqual(ride.record.kept.cargo, []);
  const beans = structuredClone(ringing.record);
  beans.trade.basket.jumpingBeans = 1;
  const loaded = tick({...ringing.state, menu: true}, beans, {place: 'market', view: select('wall')});
  assert.equal(loaded.record.trade.basket.jumpingBeans, 1);
  beans.kept.cargo = [];
  const over = tick({...ringing.state, menu: true}, beans, {place: 'market', view: select('wall')});
  assert.equal(over.record.trade.basket.jumpingBeans, 0);
  assert(over.requests.some(row => row.type === 'threadFootPosition' && row.place.x > 180));

  const caught = tick(null, record, {caught: true});
  assert(caught.state.inPen);
  assert.equal(caught.record.trade.basket.scrap, 0);
  assert.deepEqual(caught.record.kept.cargo, []);
  assert.equal(caught.requests.find(row => row.id === 'ratchet/pen').scene.lines[0].words, SUMP_NO_DOOR);
  const withList = structuredClone(caught.record);
  withList.asks.questions.push('spanner-likes');
  const list = tick(caught.state, withList, {view: select('list', 'ratchet/pen')});
  assert.deepEqual(list.requests.find(row => row.id === 'ratchet/pen').scene.lines.map(row => row.words), SPANNER_LIST);
  let asked = caught;
  for (const [id, [, answer]] of Object.entries(SUMP_QUESTIONS)) {
    asked = tick(asked.state, asked.record, {view: select('ask/' + id, 'ratchet/pen')});
    assert.equal(asked.requests.find(row => row.id === 'ratchet/pen').scene.lines[0].words, answer);
  }
  assert.equal(townRansom(140), 14);
  assert.equal(townRansom(440), 30);
  assert.equal(tick(asked.state, asked.record, {view: select('ransom', 'ratchet/pen')}).choices[0].effects[0].record.scrap, 410);
  const silent = tick(asked.state, asked.record, {view: select('silence', 'ratchet/pen')});
  const creep = tick(silent.state, silent.record, {part: 'dark', view: {
    jobEvents: [{type: 'openTalkClosed', scene: 'ratchet/pen/shrug'}],
  }});
  const again = tick(creep.state, creep.record, {part: 'dark', caught: true});
  assert.deepEqual(again.requests.find(row => row.id === 'ratchet/pen').scene.choices.map(row => row.id), ['ransom']);
  const found = {...asked.record, bell: {...asked.record.bell, knownDoor: 'east'}};
  assert(!townPenOptions(found, rows, {}).some(row => row.id === 'tunnel'));
  assert(townPenOptions(found, rows, {wallTownTunnelTrade: true}).some(row => row.id === 'tunnel'));
  assert.equal(tick(asked.state, found, {view: {...select('tunnel', 'ratchet/pen'), wallTownTunnelTrade: true}}).record.bell.ending, 'tunnel');
  const order = tick(asked.state, asked.record, {view: select('fireworks', 'ratchet/pen')});
  const paid = tick(order.state, order.record, {view: select('3', 'ratchet/fireworks')});
  assert.equal(paid.record.bell.ending, 'fireworks');
  assert.equal(paid.record.kept.left.fireworks, 3);
  assert.equal(paid.choices[0].effects[0].record.scrap, 422);
  const debt = tick({menu: true}, asked.record, {feet: {x: 88, z: 29}, part: 'day', view: select('debt')});
  assert(debt.record.bell.debtPaid);
  assert.deepEqual(debt.record.bell.freed, ['tinker']);
  const key = tick({menu: true}, asked.record, {feet: {x: -34, z: 35}, view: select('key')});
  assert(key.record.kept.keys.includes('pen'));
  const lead = tick({menu: true}, key.record, {feet: {x: 1, z: -24}, view: select('lead')});
  const drain = tick({...lead.state, menu: true}, lead.record, {feet: {x: 36, y: -4, z: 79}, view: select('drain')});
  assert.deepEqual(drain.record.bell.freed, ['tinker']);
  const door = tick({menu: true}, asked.record, {seen: true, view: {...select('door'),
    wallTownOwnDoor: {id: 'east', at: base.feet}}});
  assert.equal(door.record.bell.knownDoor, 'east');
  assert.equal(townSearchStart([{at: {x: 2, z: 0}, inspect: true}, {at: {x: 8, z: 0}, inspect: true}], {x: 9, z: 0}), 1);
  const page = readFileSync(new URL('../docs/story/under-the-wall.md', import.meta.url), 'utf8')
    .split('## 19. If he is caught')[1].split('## 20.')[0].replace(/\n>\s*/g, ' ').replace(/\s+/g, ' ');
  for (const words of [CHAIN_OUT, SUMP_NO_DOOR, SUMP_PUMPKIN, ...SUMP_OPEN, ...Object.values(SUMP_QUESTIONS).flat(),
    ...Object.values(SUMP_ENDINGS).flat()]) assert(page.includes(words), words);
});

const bellFixGround = installSiteGround(0, undefined, {underTheWall: true});
function bellFixFixture(at = [93, 27], part = 'day', ringing = true) {
  const storage = JSON.parse(readFileSync(new URL('./fixtures/saves/26-story-open.json', import.meta.url))).storage;
  let profile = activePlayer(loadPlayers({getItem: key => storage[key] ? JSON.stringify(storage[key]) : null})).profile;
  let session = worldForProfile(profile), state = peoplePart.begin();
  session.open.home = {...newHome('Pen checks'), scrap: 440};
  session.open.wallTown = newTownRecord();
  session.open.wallTown.memories.spanner = {word: 'The new lad'};
  session.ledger.words['ratchet-market'] = 'Friendly';
  state.townVisit = {notice: {inside: true, bell: {remaining: ringing ? 300 : 0}}};
  const view = {openRoam: true, wallTown: town, onFoot: true, partOfDay: part, daySeconds: 300,
    fighter: {position: world(...at)}, peopleGrid: grid, wallTownGateGuardAway: true};
  const tick = (patch = {}, dt = 0) => {
    Object.assign(view, {interact: false, jobEvents: [], ...patch});
    const out = checkedPeopleStep(state, {world: session, view, seed: session.seed, seconds: 300}, dt);
    assert(out.requests.filter(row => row.type === 'talk' || row.type === 'openTalk').length <= 1,
      'one step requested two menus: ' + out.requests.filter(row => row.type === 'talk').map(row => row.id));
    state = out.state;
    for (const choice of out.choices) session = applyEffects(session, choice).world;
    return out;
  };
  return {tick, choose: (scene, id) => tick({jobEvents: [{type: 'talkChoice', scene, id}]}),
    reload() {
      const saved = settleOpenWorld(profile, session);
      assert(saved.ok, saved.reason);
      profile = JSON.parse(JSON.stringify(saved.profile));
      session = worldForProfile(profile); state = peoplePart.begin();
    },
    get session() {return session;}, get state() {return state;}, view};
}

function borrowGateTag(f) {
  const gate = {position: town.spots['guard-gate']};
  const menu = f.tick({fighter: gate, partOfDay: 'day', interact: true}).requests.find(row => row.id === 'ratchet/gate');
  assert(menu?.scene.choices.some(row => row.id === 'tag'), 'Chain offers the borrowed tag by day');
  f.choose(menu.id, 'tag');
  assert.deepEqual(f.state.townVisit.tag, {hung: true});
}

function surrenderAtPen(f) {
  f.tick({fighter: {position: world(1, -24)}, wallTownShot: 1});
  const escape = f.tick({interact: true}).requests.find(row => row.id === 'ratchet/escape');
  assert(escape?.scene.choices.some(row => row.id === 'hands'));
  return f.choose(escape.id, 'hands');
}

for (const [ending, path] of [
  ['ransom', ['ransom']], ['tunnel', ['ask/tunnel', 'tunnel']],
  ['silence', ['silence']], ['fireworks', ['fireworks', '1']],
]) check('a borrowed gate tag is confiscated before the ' + ending + ' ending, even across loads', () => {
  for (const reload of [false, true]) {
    const f = bellFixFixture([-39, 29], 'day', false);
    const {bell, trade} = f.session.open.wallTown;
    bell.knownDoor = 'east';
    trade.basket = {eggs: 1, scrap: 2};
    trade.tagReturns = 2;
    f.view.wallTownTunnelTrade = true;
    borrowGateTag(f);
    assert.equal(f.session.open.wallTown.departure.tag, true);
    const catchStep = surrenderAtPen(f);
    const pen = catchStep.requests.find(row => row.id === 'ratchet/pen');
    assert.deepEqual(pen.scene.lines.map(row => row.words), [SUMP_CHAIN_TAG]);
    assert.equal(f.state.townVisit.tag, null, 'the borrowed tag leaves the visit at the catch');
    assert.equal(f.state.townVisit.trade.borrowedTag, false);
    assert.notEqual(f.state.townVisit.notice.worn, 'tag');
    assert.equal(f.session.open.wallTown.departure.tag, false);
    if (reload) {
      f.reload();
      f.tick();
    }
    let release;
    if (ending === 'silence') release = startCreep(f);
    else for (const id of path) release = f.choose(id === '1' ? 'ratchet/fireworks' : 'ratchet/pen', id);
    const at = release.requests.find(row => row.type === 'threadFootPosition').place;
    assert.equal(f.session.open.wallTown.bell.ending, ending);
    if (reload) f.reload();
    const resumed = f.tick({fighter: {position: at}});
    const resumedExit = resumed.requests.find(row => row.type === 'threadFootPosition');
    if (resumedExit) f.tick({fighter: {position: resumedExit.place}});
    if (ending === 'silence') {
      const atChain = f.tick({fighter: {position: town.spots['guard-gate']}, partOfDay: 'dark', interact: true});
      assert(atChain.requests.find(row => row.id === 'ratchet/escape')?.scene.choices.some(row => row.id === 'hands'));
      assert(!atChain.requests.some(row => row.id === 'ratchet/return'));
      assert(!f.state.townVisit.tag);
    }
    f.tick({fighter: {position: world(345, 0)}}, 301);
    const departed = f.session.open.wallTown;
    assert.equal(departed.bell.pen, null);
    assert.equal(departed.departure, undefined);
    assert.equal(departed.trade.tagReturns, 2, 'confiscation never counts as a return');
    assert.equal(departed.trade.tagMissed, false, 'confiscation never counts as a missed return');

    // One proper return on a later visit takes the tally from two to three.
    departed.trade.basket.scrap = 2;
    borrowGateTag(f);
    const gate = {position: town.spots['guard-gate']};
    const returning = f.tick({fighter: gate, partOfDay: 'dusk', interact: true});
    assert(returning.requests.some(row => row.id === 'ratchet/return'));
    f.choose('ratchet/return', 'return');
    assert.equal(f.session.open.wallTown.trade.tagReturns, 3);
    assert(townAskReady('chain', f.session.open.wallTown));
  }
});

check('a caught player keeps an owned gate tag in the basket through a load and ransom', () => {
  const f = bellFixFixture([1, -24], 'day', false);
  f.session.open.wallTown.trade.basket.tag = 1;
  f.state.townVisit.trade = {dress: 'tag'};
  surrenderAtPen(f);
  assert.equal(f.session.open.wallTown.trade.basket.tag, 1);
  f.reload();
  f.tick();
  const release = f.choose('ratchet/pen', 'ransom');
  f.tick({fighter: {position: release.requests.find(row => row.type === 'threadFootPosition').place}});
  assert.equal(f.session.open.wallTown.trade.basket.tag, 1);
  assert.equal(f.session.open.wallTown.trade.tagReturns, 0);
  assert.equal(f.session.open.wallTown.trade.tagMissed, false);
});

check('bell fix 1: one vehicle ever, including another bell and save/load', () => {
  const record = newTownRecord(), town = {origin: {x: 0, z: 0}, floor: 0};
  const context = {world: {ledger: {night: 5}, open: {}}, words: {}, view: {wallTown: town, onFoot: true},
    feet: {x: -39, y: 0, z: 29}, gateGuardAway: true};
  let out = {record, state: {remaining: 300}};
  for (const vehicle of ['bike', 'bike', 'bike', 'bike', 'buggy']) {
    out = stepTownBell({...out.state, menu: true}, out.record, {...context,
      view: {...context.view, jobEvents: [{type: 'talkChoice', scene: 'ratchet/escape', id: vehicle}]}}, 0);
  }
  assert.deepEqual(out.record.trade.rides, {bike: 1, buggy: 0});
  const f = bellFixFixture([-39, 29]);
  f.tick(); f.tick({interact: true}); f.choose('ratchet/escape', 'buggy');
  assert.deepEqual(f.session.open.wallTown.trade.rides, {bike: 0, buggy: 1});
  f.reload(); f.tick({wallTownBlasts: ['again']});
  const menu = f.tick({interact: true}).requests.find(row => row.type === 'talk');
  assert(!menu?.scene.choices.some(row => ['bike', 'buggy'].includes(row.id)));
  assert.deepEqual(f.session.open.wallTown.trade.rides, {bike: 0, buggy: 1});
});

for (const [place, at, bellChoice] of [
  ['counting house', [93, 27], 'debt'], ['drain', [36, 79, town.floor - 4], 'drain'],
  ['Chain hut', [-34, 35, town.rooms.find(row => row.id === 'ratchet/chain-hut').floor], 'key'], ['pen', [1, -24], 'lead'],
]) check('bell fix 2: shared menu at ' + place, () => {
  const f = bellFixFixture(at, 'day', place === 'drain');
  f.session.open.wallTown.kept.cargo = place === 'drain' ? ['fireworks'] : [];
  if (place === 'pen') f.session.open.wallTown.kept.keys.push('pen');
  f.tick();
  // A named speaker in reach, using the production people adapter.
  f.state.cast = f.state.cast.filter(row => row.id !== 'spanner');
  f.state.cast.push({id: 'spanner', position: world(...at), target: world(...at), task: 'stand', awake: true});
  const menu = f.tick({interact: true}).requests.find(row => row.type === 'talk');
  assert.equal(menu?.scene.choices[0].words, 'Talk to Spanner.');
  const ids = [...menu.scene.choices, ...(menu.scene.amounts ?? [])].map(row => row.id);
  if (menu.scene.amounts?.length) assert.equal(menu.scene.amountsAfterChoices, true, 'escape choices stay ahead of kept transfers');
  assert(ids.includes(bellChoice), place + ' bell choice');
  assert(ids.some(id => id.startsWith('kept/')), place + ' kept choices remain reachable');
  if (['counting house', 'drain'].includes(place))
    assert(ids.indexOf(bellChoice) < ids.findIndex(id => id.startsWith('kept/') && !id.startsWith('kept/talk/')));
  const talk = f.choose(menu.id, menu.scene.choices[0].id);
  assert(talk.requests.some(row => row.id === 'ratchet/trade/people-ask/spanner'));
});

check('walking out after silence clears the pen and leaves the home gate usable', () => {
  for (const reloadBeforeDeparture of [false, true]) {
    const f = bellFixFixture([1, -24], 'day', false);
    f.session.open.home = {...newHome('Creep checks'), scrap: 5000,
      pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
    const gate = pieceInLand(gateOf(f.session.open.home));
    assert.equal(f.session.open.wallTown.version, 5);
    f.tick({wallTownShot: 1});
    const tap = f.tick({interact: true});
    assert(tap.requests.some(row => row.scene?.choices.some(choice => choice.id === 'hands')));
    f.choose('ratchet/escape', 'hands');
    const release = startCreep(f);
    const point = release.requests.find(row => row.type === 'threadFootPosition').place;
    assert.equal(f.session.open.wallTown.bell.pen.stage, 'creep');
    f.tick({fighter: {position: point}}, 301);
    assert.equal(f.session.open.wallTown.bell.pen.remaining, 0);
    if (reloadBeforeDeparture) f.reload();

    const away = f.tick({fighter: {position: world(345, 0)}, interact: true});
    assert.equal(away.state.townVisit.notice.inside, false);
    assert.equal(f.session.open.wallTown.bell.pen, null);
    assert(!away.requests.some(row => row.type === 'threadFootPosition' || row.type === 'talk' && row.id?.startsWith('ratchet/')));
    f.tick({fighter: {position: gate}});
    const pack = f.tick({interact: true});
    assert(pack.requests.some(row => row.id === 'ratchet/trade/pack'));
    const stray = f.choose('ratchet/escape', 'hands');
    assert(!stray.requests.some(row => row.type === 'threadFootPosition' || row.id === 'ratchet/pen'));
    f.reload();
    const loaded = f.tick();
    assert(!loaded.requests.some(row => row.type === 'threadFootPosition'));
    f.session.ledger.night++;
    const night = f.tick({partOfDay: 'dark', interact: true});
    assert(!night.requests.some(row => row.type === 'threadFootPosition' || row.id === 'ratchet/escape'));
    assert.equal(f.session.open.wallTown.bell.pen, null);
    assert.equal(f.session.open.home.scrap, 5000);
  }
});

function startCreep(f) {
  f.choose('ratchet/pen', 'silence');
  f.tick({jobEvents: [{type: 'openTalkClosed', scene: 'ratchet/pen/shrug'}]});
  return f.tick({partOfDay: 'dark', daySeconds: DARK_START});
}

function releasedCreep() {
  const f = bellFixFixture([1, -24], 'day', false);
  f.session.open.wallTown.visits = 4;
  f.tick({wallTownShot: 1});
  f.tick({interact: true});
  f.choose('ratchet/escape', 'hands');
  const release = startCreep(f);
  const point = release.requests.find(row => row.type === 'threadFootPosition').place;
  f.tick({fighter: {position: point}}, 100);
  assert.equal(f.session.open.wallTown.bell.pen.stage, 'creep');
  assert.equal(f.session.open.wallTown.bell.pen.remaining, 200);
  return f;
}

for (const onFoot of [true, false]) {
  check('a loaded creep survives a step without a ' + (onFoot ? 'fighter' : 'car') + ' position', () => {
    const f = releasedCreep(), fighter = f.view.fighter;
    f.reload();
    const before = structuredClone(f.session.open.wallTown);
    // A stale fighter position is irrelevant when the driver is in a car.
    f.tick({onFoot, fighter: onFoot ? {} : fighter, carPosition: undefined});
    assert.deepEqual(f.session.open.wallTown, before);
    f.tick({onFoot: true, fighter});
    const bell = f.state.townVisit.notice.bell;
    assert.equal(bell.creep, true);
    assert.equal(bell.remaining, 200);
  });
}

check('a creep saved before confiscation was added does not restore the borrowed tag', () => {
  const f = releasedCreep();
  f.session.open.wallTown.departure.tag = true;
  f.reload();
  f.tick();
  assert(!f.state.townVisit.tag);
  assert.equal(f.session.open.wallTown.departure.tag, false);
  f.tick({fighter: {position: world(345, 0)}});
  assert.equal(f.session.open.wallTown.trade.tagMissed, false);
});

check('a loaded creep walks out with the same lamps and visits as uninterrupted play', () => {
  const depart = reload => {
    const f = releasedCreep();
    f.tick({}, 200);
    assert.equal(f.session.open.wallTown.bell.pen.remaining, 0);
    if (reload) {
      f.reload();
      f.tick();
    }
    const {caught, noticed} = f.state.townVisit.notice;
    f.tick({fighter: {position: world(345, 0)}});
    const {lamps, visits} = f.session.open.wallTown;
    return {caught, noticed, lamps, visits};
  };
  const uninterrupted = depart(false);
  assert.deepEqual(uninterrupted, {caught: true, noticed: true, lamps: 3, visits: 4});
  assert.deepEqual(depart(true), uninterrupted);
});

check('taking the drain on foot while the bell rings ends the saved creep', () => {
  const f = releasedCreep();
  f.reload();
  f.tick({fighter: {position: world(36, 79, town.floor - 4)}});
  const menu = f.tick({interact: true});
  assert(menu.requests.some(row => row.scene?.choices.some(choice => choice.id === 'drain')));
  const exit = f.choose('ratchet/escape', 'drain');
  const at = exit.requests.find(row => row.type === 'threadFootPosition').place;
  f.tick({fighter: {position: at}});
  assert.equal(f.state.townVisit.notice.inside, false);
  assert.equal(f.state.townVisit.notice.bell.remaining, 200);
  assert.equal(f.session.open.wallTown.bell.pen, null);
});

check('driving out of Ratchet ends the saved creep', () => {
  const f = releasedCreep();
  f.reload();
  f.tick();
  f.tick({onFoot: false, carPosition: world(345, 0)});
  assert.equal(f.state.townVisit.notice.inside, false);
  assert.equal(f.session.open.wallTown.bell.pen, null);
});

check('bell fix 3: catch and every pen stage survive a real memory-only load', () => {
  for (const path of [[], ['ask/ransom'], ['ask/fence'], ['ask/tunnel'], ['list'], ['fireworks'],
    ['ransom'], ['ask/tunnel', 'tunnel'], ['silence'], ['fireworks', 'back'], ['fireworks', '3']]) {
    const f = bellFixFixture([1, -24]);
    f.session.open.wallTown.bell.knownDoor = 'east';
    f.session.open.wallTown.asks.questions.push('spanner-likes');
    f.view.wallTownTunnelTrade = true;
    f.tick(); f.tick({interact: true});
    f.choose('ratchet/escape', 'hands');
    for (const id of path) f.choose(['3', 'back'].includes(id) ? 'ratchet/fireworks' : 'ratchet/pen', id);
    const before = structuredClone(f.session.open.wallTown), scrap = f.session.open.home.scrap;
    assert(before.bell.pen, 'pen stage is saved');
    assert.equal(before.bell.pen.remaining, f.state.townVisit.notice.bell.remaining);
    for (const bell of [before.bell, {...before.bell, pen: null}]) {
      assert(readableTownBell(bell), 'every written bell stage reads with or without a pen');
      const roundTrip = JSON.parse(JSON.stringify(bell));
      assert(readableTownBell(roundTrip));
      assert.deepEqual(roundTrip, bell);
    }
    f.reload();
    f.view.fighter = {position: path.at(-1) === 'silence' ? world(11.8, -28) : world(400, 0)};
    assert.deepEqual(f.session.open.wallTown, before);
    const fighter = f.view.fighter;
    for (const onFoot of [true, false]) {
      const absent = f.tick({onFoot, fighter: onFoot ? {} : fighter, carPosition: undefined}, 5);
      assert.deepEqual(absent.requests, [], before.bell.pen.stage + ' sends no requests without a position');
      assert.deepEqual(absent.events, [], before.bell.pen.stage + ' emits no events without a position');
      assert.deepEqual(absent.choices, [], before.bell.pen.stage + ' writes nothing without a position');
      assert.deepEqual(f.session.open.wallTown, before);
    }
    const resumed = f.tick({onFoot: true, fighter});
    const moved = resumed.requests.find(row => row.type === 'threadFootPosition');
    if (moved) f.view.fighter = {position: moved.place};
    assert.equal(f.session.open.home.scrap, scrap, 'load never charges twice');
    assert.equal(f.state.townVisit.notice.bell.remaining, before.bell.pen.remaining, 'bell time survives');
    assert.deepEqual(f.session.open.wallTown.kept, before.kept, 'load never confiscates or delivers twice');
    if (path.at(-1) === 'silence') {
      assert(f.state.townVisit.notice.bell.inPen, 'the restored wait keeps the player in the pen');
      assert(resumed.requests.some(row => row.id === 'ratchet/pen/shrug'));
      f.tick({jobEvents: [{type: 'openTalkClosed', scene: 'ratchet/pen/shrug'}]});
      const creep = f.tick({partOfDay: 'dark', daySeconds: DARK_START});
      f.tick({fighter: {position: creep.requests.find(row => row.type === 'threadFootPosition').place}, interact: true});
      f.choose('ratchet/escape', 'hands'); f.reload();
      const again = f.tick().requests.find(row => row.id === 'ratchet/pen');
      assert.deepEqual(again?.scene.choices.map(row => row.id), ['ransom']);
    } else if (['ransom', 'tunnel', '3'].includes(path.at(-1))) {
      assert(resumed.requests.some(row => row.type === 'threadFootPosition'), 'chosen ending resumes its exit');
      f.choose(path.at(-1) === '3' ? 'ratchet/fireworks' : 'ratchet/pen', path.at(-1));
      assert.equal(f.session.open.home.scrap, scrap, 'repeated ending after load cannot charge');
      assert.deepEqual(f.session.open.wallTown.kept, before.kept, 'repeated ending cannot deliver again');
    } else {
      assert(f.state.townVisit.notice.bell.inPen, 'load stays in the pen');
      const menu = resumed.requests.find(row => row.type === 'talk');
      assert(menu, 'saved talk is shown again');
      if (path.at(-1) === 'fireworks') assert.equal(menu.id, 'ratchet/fireworks');
      else assert.deepEqual(menu.scene.choices, townPenOptions(before, f.session.ledger.words, f.view));
      const expectedLines = path.at(-1)?.startsWith('ask/') ? [SUMP_QUESTIONS[path.at(-1).slice(4)][1]]
        : path.at(-1) === 'list' ? SPANNER_LIST : path.at(-1) === 'back' ? []
          : path.at(-1) === 'fireworks' ? [SUMP_ENDINGS.fireworks[1]] : SUMP_OPEN;
      assert.deepEqual(menu.scene.lines.map(row => row.words), expectedLines, 'saved lines return');
      if (path.at(-1) === 'fireworks') f.choose('ratchet/fireworks', 'back');
      f.choose('ratchet/pen', 'ransom');
      assert.equal(f.session.open.home.scrap, scrap - townRansom(scrap), 'resumed pen can be finished');
      f.choose('ratchet/pen', 'ransom');
      assert.equal(f.session.open.home.scrap, scrap - townRansom(scrap), 'duplicate choice cannot charge again');
    }
  }
});

check('bell fix 3: opening without a door, pumpkin and captured friends resume unchanged', () => {
  const f = bellFixFixture([1, -24]);
  Object.assign(f.view, {wallTownPumpkinPassed: true, wallTownParty: ['finch', 'slack', 'mara']});
  f.session.open.wallTown.trade.basket.scrap = 7;
  f.session.open.wallTown.kept.cargo.push('fireworks');
  f.tick(); f.tick({interact: true}); f.choose('ratchet/escape', 'hands');
  const caught = structuredClone(f.session.open.wallTown);
  f.reload();
  Object.assign(f.view, {wallTownPumpkinPassed: false, wallTownParty: [], fighter: {position: world(400, 0)}});
  const out = f.tick({interact: true});
  assert.deepEqual(out.requests.find(row => row.id === 'ratchet/pen').scene.lines.map(row => row.words), [SUMP_NO_DOOR, SUMP_PUMPKIN]);
  assert.deepEqual(f.state.townVisit.notice.bell.friends, ['finch', 'mara']);
  const finchInPen = ({state}) => state.cast.some(person =>
    person.id.startsWith('ratchet/prisoner/') && person.figure === 'finch');
  assert(finchInPen(out), 'the captured Finch is present after loading');
  assert.deepEqual(f.session.open.wallTown.kept, caught.kept);
  assert.equal(f.session.open.wallTown.trade.basket.scrap, 0);
  assert.equal(f.session.open.home.scrap, 440);
  const released = f.choose('ratchet/pen', 'ransom');
  assert.equal(released.state.townVisit.notice.bell.inPen, false);
  assert(!finchInPen(released), 'Finch leaves the pen with the player');
  f.reload();
  const resumedExit = f.tick();
  assert.equal(resumedExit.state.townVisit.notice.bell.inPen, false);
  assert.deepEqual(resumedExit.state.townVisit.notice.bell.friends, ['finch', 'mara']);
  assert(!finchInPen(resumedExit), 'loading the exit keeps Finch out of the pen');
});

for (const side of ['door', 'window']) check('bell fix 2: counting-house ' + side + ' still works from the shared menu', () => {
  const way = town.ways.find(row => row.building === 'ratchet/counting-house' && row.id.endsWith('/' + side));
  const at = way.inside;
  const f = bellFixFixture([at.x - town.origin.x, at.z - town.origin.z, at.y]);
  f.tick();
  const menu = f.tick({interact: true}).requests.find(row => row.id === 'ratchet/escape');
  const id = 'kept/open/' + way.id.slice(8);
  assert(menu.scene.choices.some(row => row.id === id), side + ' remains reachable');
  let out = f.choose(menu.id, id);
  if (f.state.townVisit.kept.work) out = f.tick({interact: true}, 10);
  assert.equal(f.session.open.wallTown.kept.openings[way.id], 'open');
  assert(out.requests.some(row => row.type === 'threadFootPosition'), side + ' moves the player');
});

check('bell fix 3: version 4 migration adds the pen default and reader rejects malformed stages', () => {
  const old = olderTown(4), bytes = JSON.stringify(old), next = migrateTown(old);
  assert.equal(JSON.stringify(old), bytes);
  assert.equal(next.version, 5);
  assert.equal(next.bell.pen, null);
  assert(readableTownBell(next.bell));
  const base = {...next.bell, pen: {stage: 'opening', ransomOnly: false, friends: ['finch'], pumpkin: false, remaining: 217.5}};
  assert(readableTownBell(base));
  for (const pen of [undefined, [], {}, {...base.pen, stage: 'unknown'}, {...base.pen, stage: 'ask/fence'},
    {...base.pen, stage: 'creep'}, {...base.pen, stage: 'exit/ransom'}, {...base.pen, ransomOnly: 1},
    {...base.pen, remaining: -1}, {...base.pen, remaining: 301}, {...base.pen, remaining: '3'},
    {...base.pen, remaining: NaN}, {...base.pen, remaining: Infinity}, {...base.pen, pumpkin: null}, {...base.pen, friends: ['slack']}, {...base.pen, friends: ['finch', 'finch']},
    {...base.pen, friends: ['Bad name']}, {...base.pen, extra: true}])
    assert(!readableTownBell({...base, pen}), JSON.stringify(pen));
  for (const stage of ['ask/fence', 'list', 'buying', 'creep', 'exit/tunnel', 'exit/fireworks'])
    assert(!readableTownBell({...base, questions: ['fence'], ending: stage === 'creep' ? 'silence' :
      stage.startsWith('exit/') ? stage.slice(5) : null, pen: {...base.pen, stage, ransomOnly: true}}));
  assert(!readableTownBell({...base, questions: ['ransom', 'fence'], pen: {...base.pen, stage: 'ask/ransom'}}),
    'the saved answer must be the last question asked');
});

for (const [name, at, id, prepare, prove] of [
  ['debt', [93, 27], 'debt', () => {}, f => {
    assert.equal(f.session.open.home.scrap, 410); assert(f.session.open.wallTown.bell.debtPaid);
  }],
  ['key', [-34, 35, town.rooms.find(row => row.id === 'ratchet/chain-hut').floor], 'key', () => {},
    f => assert(f.session.open.wallTown.kept.keys.includes('pen'))],
  ['lead', [1, -24], 'lead', f => f.session.open.wallTown.kept.keys.push('pen'),
    f => assert(f.state.townVisit.notice.bell.leading)],
  ['drain', [36, 79, town.floor - 4], 'drain', f => f.session.open.wallTown.kept.cargo.push('fireworks'),
    f => assert.equal(f.session.open.wallTown.kept.left.fireworks, 1)],
  ['kept drain', [36, 79, town.floor - 4], 'kept/send', f => f.session.open.wallTown.kept.cargo.push('fireworks'),
    f => assert.equal(f.session.open.wallTown.kept.left.fireworks, 1)],
  ['kept book', [93, 27], 'kept/read-book', () => {}, f => assert(f.session.open.wallTown.kept.found.includes('book'))],
  ['kept book taken', [93, 27], 'kept/take-book', () => {}, f => assert(f.session.open.wallTown.kept.taken.includes('book'))],
  ['kept scrap', [96, 26], 'kept/scrap', () => {}, f => assert(f.session.open.wallTown.kept.taken.includes('scrap'))],
]) check('bell fix 2: composed choice still works: ' + name, () => {
  const f = bellFixFixture(at, 'day', name.includes('drain'));
  prepare(f); f.tick();
  const menu = f.tick({interact: true}).requests.find(row => row.id === 'ratchet/escape');
  assert([...(menu?.scene.choices ?? []), ...(menu?.scene.amounts ?? [])].some(row => row.id === id), id + ' is offered');
  f.choose(menu.id, id); prove(f);
  if (id === 'debt') {
    f.tick({interact: true}); f.choose('ratchet/escape', id);
    assert.equal(f.session.open.home.scrap, 410, 'debt remains once only');
  }
});

check('bell fix 4: every reworded choice is the required sentence', () => {
  const source = readFileSync(new URL('../src/world/open/wall-town-bell-rule.js', import.meta.url), 'utf8');
  for (const words of ["Read Spanner's list.", 'Go out through the drain.', 'Jump over the east wall.',
    'Put your hands in the air.', "Pay the tinker's debt of 30 scrap.", 'Take the pen key.',
    'Lead them out.', 'Lead them through the drain.', 'Go out through your own door.']) assert(source.includes(words), words);
  const f = bellFixFixture([-39, 29]); f.tick();
  const menu = f.tick({interact: true}).requests.find(row => row.id === 'ratchet/escape');
  assert.equal(menu.scene.choices.find(row => row.id === 'bike').words, "Leave on a Rat's bike.");
  assert.equal(menu.scene.choices.find(row => row.id === 'buggy').words, "Leave on a Rat's buggy.");
});

check('bell fix 3: every completed creep escape clears the saved pen', () => {
  for (const [id, feet, place, view] of [
    ['bike', {x: -39, y: 0, z: 29}, 'gate-yard', {}],
    ['wall', {x: 160, y: 0, z: -16}, 'market', {}],
    ['bed', {x: 29, y: 0, z: -40}, 'rows', {}],
    ['door', {x: 1, y: 0, z: -24}, 'gate-yard', {wallTownOwnDoor: {id: 'east', at: {x: 1, z: -24}, exit: {x: 400, y: 0, z: 0}}}],
  ]) {
    const record = newTownRecord();
    record.bell.ending = 'silence'; record.bell.prisoner = 'tinker';
    record.bell.pen = {stage: 'creep', ransomOnly: false, pumpkin: false, friends: [], remaining: 300};
    record.trade.basket.jumpingBeans = 1;
    const out = stepTownBell({creep: true, menu: true, remaining: 300}, record, {world: {ledger: {night: 1}, open: {}},
      view: {wallTown: {origin: {x: 0, z: 0}, floor: 0}, onFoot: true, ...view,
        jobEvents: [{type: 'talkChoice', scene: 'ratchet/escape', id}]}, feet, place, words: {'ratchet-rows': 'Sworn'}, gateGuardAway: true}, 0);
    assert.equal(out.record.bell.pen, null, id + ' must not pull the escaped player back on load');
    assert.equal(out.state.creep, false);
  }
});

check('first visit: Chain greets arrivals or walks them out before notice', () => {
  for (const goods of [true, false]) for (const fromCar of [false, true]) {
    const f = bellFixFixture([-39, 29, town.spots['guard-gate'].y], 'day', false);
    const position = f.view.fighter.position;
    f.session.open.wallTown.trade.basket = goods ? {eggs: 12, scrap: 6} : {scrap: 6};
    if (fromCar) f.tick({onFoot: false, carPosition: position});
    f.state.cast = [{id: 'chain', position: {...position, x: position.x - 1}, yaw: Math.PI / 2, task: 'stand'}];
    const out = f.tick({onFoot: true}, 2);
    const gate = out.requests.find(row => row.id === 'ratchet/gate');
    assert(gate, 'Chain opens the gate talk on arrival without pressing use');
    assert.equal(gate.scene.lines[0].words, TOWN_ASK_WORDS[goods ? 'chain-tag' : 'chain-refuse']);
    assert.equal(gate.scene.choices.some(row => row.id === 'tag'), goods);
    assert(!out.state.townVisit.notice.bell.inPen);
    if (goods) {
      f.choose(gate.id, 'tag');
      assert.equal(f.session.open.wallTown.trade.basket.scrap, 4);
    } else {
      const refused = f.tick({jobEvents: [{type: 'openTalkClosed', scene: gate.id}]}, .1);
      assert.equal(refused.state.townVisit.escort?.id, 'chain');
      assert.equal(f.session.open.wallTown.trade.basket.scrap, 6);
    }
    f.reload();
    assert.equal(f.session.open.wallTown.trade.basket.eggs, goods ? 12 : undefined);
  }
});

// RATCHET-WALKS-OUTLINES, round 2: Dunk sleeps slumped in his chair, at his post, so his chair never moves. The drawing, the
// walking outline and the car's box are one place at every part of day, and the chair's front edge stands well short of
// the armoury door's open leaf, which is drawn at x 55.05 and ends at z 39.55 (wall-town-detail.js).
check('Dunk’s chair stays at his post at every part of day: drawn, as a walking outline and as the car’s box', () => {
  const at = dunkChairPlace(), routine = WALL_TOWN_PEOPLE.find(row => row.id === 'dunk').routine;
  for (const part of ['day', 'dusk', 'dark']) assert.deepEqual(routine[part].at, routine.day.at, 'Dunk keeps one post at ' + part);
  assert.equal(routine.dark.task, 'sleep');
  assert.equal(townSleepSeat({id: 'dunk', task: 'sleep'}), 'stool', 'he sleeps in his chair');
  assert.equal(townSleepSeat({id: 'dunk', task: 'sit'}), undefined);
  assert.equal(townSleepSeat({id: 'chain', task: 'sleep'}), undefined, 'the others lie down');
  assert(WALL_TOWN_PEOPLE.every(row => row.id === 'dunk' || !row.routine.dark.seat));
  const middle = {x: origin.x + at.x, z: origin.z + at.z};
  const look = buildWallTown(town); look.updateMatrixWorld(true);
  const drawn = look.getObjectByName('Ratchet/Dunk-chair').getWorldPosition(new THREE.Vector3());
  look.userData.dispose();
  assert(Math.hypot(drawn.x - middle.x, drawn.z - middle.z) < 1e-6, 'the chair is drawn at its place');
  const box = townDunkPostRequest(town).solids.find(row => row.id === 'ratchet/dunk-chair');
  assert(Math.hypot(box.x - middle.x, box.z - middle.z) < .05, 'the car’s box stands at its place');
  const outline = [...grid.walking.near(middle.x - 4, middle.z - 4, middle.x + 4, middle.z + 4, 0)]
    .filter(row => row.walkState?.startsWith('dunk-chair'));
  assert(outline.length > 0 && outline.every(row => row.walkState === 'dunk-chair'), 'one walking outline, none in the dark');
  const bounds = outline.reduce((b, row) => ({x0: Math.min(b.x0, row.x - row.halfX), x1: Math.max(b.x1, row.x + row.halfX),
    z0: Math.min(b.z0, row.z - row.halfZ), z1: Math.max(b.z1, row.z + row.halfZ)}), {x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9});
  assert(bounds.x0 >= box.x - box.halfX - .05 && bounds.x1 <= box.x + box.halfX + .05 &&
    bounds.z0 >= box.z - box.halfZ - .05 && bounds.z1 <= box.z + box.halfZ + .05, 'the outline lies inside the car’s box');
  assert(Math.hypot((bounds.x0 + bounds.x1) / 2 - middle.x, (bounds.z0 + bounds.z1) / 2 - middle.z) < .1, 'and round the same middle');
  assert(box.z + box.halfZ - origin.z < 39.55 - .5, 'the chair’s front edge is half a metre short of the open leaf');
  // The car's box is sent once, with the lamp's, and never again: it does not move at dusk or dawn.
  const sent = [];
  for (const part of ['day', 'dusk', 'dark']) {
    const f = bellFixFixture([-55, 29], part, false);
    const first = f.tick({onFoot: false, carPosition: world(-55, 29)}).requests.filter(row => row.id === 'ratchet/dunk-post');
    assert.equal(first.length, 1, part + ': sent on the first step');
    assert.deepEqual(first[0].solids.map(row => row.id), ['ratchet/dunk-chair', 'ratchet/dunk-lamp']);
    sent.push(first[0]);
    assert.equal(f.tick({onFoot: false, carPosition: world(-55, 29)}).requests.filter(row => row.id === 'ratchet/dunk-post').length, 0, part + ': not again');
  }
  assert.deepEqual(sent[1], sent[0]); assert.deepEqual(sent[2], sent[0]);
});

check('first visit: a foot gap by day, and real car impacts at the gate and gap', () => {
  for (const part of ['day', 'dusk', 'dark']) {
    const f = bellFixFixture([], part, false);
    const out = f.tick({onFoot: false, carPosition: world(-55, 29)});
    const solid = out.requests.find(row => row.id === 'ratchet/gate-chain')?.solids[0];
    assert(solid, part + ' chain');
    // By day the chain's end stands the gate's gap short of the hut post (32.8). The gap was 1 m (end at 31.8) until
    // RATCHET-WALKS-OUTLINES widened it to 1.2 m, so that a metre stays clear between the posts' steel bands.
    assert(Math.abs(solid.z + solid.halfZ - (town.origin.z + (part === 'day' ? 32.8 - TOWN_GATE_GAP : 32.8))) < 1e-8);
  }

  const ringing = bellFixFixture([1, -24], 'day', false);
  ringing.tick();
  const alarm = ringing.tick({wallTownShot: 1}).requests.find(row => row.id === 'ratchet/gate-chain');
  assert(alarm);
  assert.equal(alarm.solids[0].halfZ, 3.8, 'a ringing bell closes the daylight gap');
  for (const clock of [300, DUSK_START]) for (const z of [29, 32.3]) {
    const game = new Duel({seed: 42});
    game.featureFlags = createFeatureFlags({storage: null, qa: true,
      search: '?flags=hidden-road,story-choices,home-ground,under-the-wall,combat-armor,on-foot'});
    game.state.wastelandGateDiscovered = true;
    const world = sampleWorld('first-night');
    world.open.day = {night: world.ledger.night, seconds: clock};
    assert(game.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'chain-check',
      steps: [{kind: 'roam'}], open: {world, dayClock: true}}}));
    const state = game.state, job = state.arena.worldJob, origin = job.wallTown.origin;
    const at = game.course.nearest(origin.x - 56, origin.z + z);
    const ground = game.course.groundAt(at.s, at.lateral);
    Object.assign(state, {status: 'racing', paused: false, s: at.s, prevS: at.s,
      lateral: at.lateral, prevLateral: at.lateral, groundHeight: ground.y, prevGroundHeight: ground.y,
      speedMph: 100 / 1.609344, headingError: Math.PI / 2 - game.course.at(at.s).heading});
    state.input.throttle = 1;
    for (let frame = 0; frame < 60; frame++) {
      game.step(1 / 60);
      assert(game.course.groundAt(state.s, state.lateral).x < origin.x - 45,
        '100 km/h car stops outside at ' + clock + 's, z=' + z);
    }
    const gap = {x: origin.x - 47, z: origin.z + 32.3};
    const end = {...gap, x: origin.x - 43};
    const fighter = createFighter(game.course, state, {...game.course.nearest(gap.x, gap.z),
      height: scablandsActorHeightAt(gap.x, gap.z), yaw: Math.PI / 2});
    for (let frame = 0; frame < 240 && fighter.x < end.x; frame++)
      stepFighter(game.course, state, fighter, {forward: true});
    assert.equal(fighter.x > origin.x - 45, clock === 300, 'only a daylight walker fits the gap');
    cleanupWorldJobLoan(game);
  }
});

check('first visit: the tag protects the bends, and a stranger can answer a stallholder', () => {
  const f = bellFixFixture([-39, 29, town.spots['guard-gate'].y], 'day', false);
  f.session.ledger.words['ratchet-market'] = 'Strangers';
  f.session.open.wallTown.trade.basket = {eggs: 12, scrap: 6};
  f.tick({interact: true});
  f.choose('ratchet/gate', 'tag');
  for (const partOfDay of ['day', 'dusk']) for (const [index, [x, z]] of TOWN_MARKET_TRACK.entries()) {
    const position = world(x, z, scablandsActorHeightAt(town.origin.x + x, town.origin.z + z));
    const id = index < 4 ? 'chain' : 'lug';
    f.state.cast = [{id, position: {...position, x: position.x - 2}, yaw: Math.PI / 2, task: 'stand'}];
    const out = f.tick({partOfDay, fighter: {position}, peopleGrid: {near: () => []}}, 2);
    assert(!out.requests.some(row => row.id?.includes('challenge')), id + ' on the track');
    // The back-door post lies at the start of the Market, where a neutral
    // question is possible but a guard challenge is not.
    if (index < TOWN_MARKET_TRACK.length - 1)
      assert((out.state.townVisit.notice.people[id]?.step ?? 0) < 2, partOfDay + ' at ' + [x, z]);
  }
  const position = world(83, -9), id = 'ratchet-stallholder-1';
  let help;
  for (let seconds = 0; seconds < 30; seconds++) {
    f.state.cast = [{id, position: {...position, x: position.x - 2}, yaw: Math.PI / 2, task: 'stand'}];
    const out = f.tick({fighter: {position}, homeTalking: !!help}, 1);
    help ??= out.requests.find(row => row.type === 'talk' && row.person === id);
    assert((out.state.townVisit.notice.people[id]?.step ?? 0) <= 2);
  }
  assert.equal(help?.scene.lines[0].words, 'Can I help you?');
  assert.equal(help.scene.lines[0].speaker, 'A stallholder');
  assert(help.scene.choices.some(row => row.words === 'What have you got?'));
  const past = f.tick({homeTalking: false, jobEvents: [{type: 'talkChoice', scene: help.id, id: 'look'}]});
  assert(past.state.townVisit.notice.people[id].passed);
  f.state.townVisit.notice.help = {person: id, scene: help.id};
  f.state.cast = [{id, position, yaw: 0, task: 'stand'}];
  const shop = f.tick({jobEvents: [{type: 'talkChoice', scene: help.id, id: 'shop'}]});
  assert(shop.requests.some(row => row.id === 'ratchet/trade/shop/parts' && row.speaker === 'A stallholder'));
});

check('first visit: bell and search suppress both kinds of overheard lines', () => {
  for (const [part, ringing] of [['day', true], ['dark', false]]) for (const at of [[123, -9], [26, -16]]) {
    const f = bellFixFixture(at, part, ringing);
    f.session.open.wallTown.lamps = 3;
    const out = f.tick({}, 4);
    assert(!out.requests.some(row => /(?:heard|answer)\//.test(row.lineId ?? '')));
  }
});

check('first visit: Chain tag opens Sump differently and the ransom brings the car home', () => {
  const f = bellFixFixture([-39, 29, town.spots['guard-gate'].y], 'day', false);
  f.session.open.home.pieces = [{kind: 'gate', i: 8, j: 0, axis: 'x'}];
  f.session.open.wallTown.trade.basket = {eggs: 12, scrap: 6};
  f.tick({interact: true});
  f.choose('ratchet/gate', 'tag');
  f.tick({wallTownShot: 1});
  f.tick({fighter: {position: world(1, -24)}, interact: true});
  const caught = f.choose('ratchet/escape', 'hands');
  const opening = out => out.requests.find(row => row.id === 'ratchet/pen')?.scene.lines[0]?.words;
  assert.equal(opening(caught), 'You paid Chain two scrap at my front gate, the same as an honest trader, and then you went and did this.');
  assert.equal(f.state.townVisit.tag, null);
  assert.equal(f.session.open.wallTown.departure.tag, false, 'the borrowed tag is confiscated at capture');
  f.reload();
  assert.equal(opening(f.tick()), opening(caught));
  const release = f.choose('ratchet/pen', 'ransom');
  const car = release.requests.find(row => row.type === 'threadCarPosition')?.place;
  const gate = pieceInLand(gateOf(f.session.open.home));
  assert(car && near(car, gate) <= 5);
  assert.equal(f.session.open.wallTown.bell.ending, 'ransom');
});

check('first visit: silence waits until dark and Finch explains the drain', () => {
  const f = bellFixFixture([1, -24], 'day', false);
  f.tick({wallTownShot: 1});
  f.tick({interact: true});
  f.choose('ratchet/escape', 'hands');
  const silence = f.choose('ratchet/pen', 'silence');
  assert(silence.requests.some(row => row.id === 'ratchet/pen/shrug'));
  assert(f.state.townVisit.notice.bell.inPen);
  const waiting = f.tick({jobEvents: [{type: 'openTalkClosed', scene: 'ratchet/pen/shrug'}]});
  assert.equal(waiting.waitSeconds, DARK_START - 300);
  const dark = f.tick({partOfDay: 'dark', daySeconds: DARK_START});
  assert.equal(dark.waitSeconds, 0);
  assert(dark.requests.some(row => row.type === 'threadFootPosition'));
  assert(dark.requests.some(row => row.speaker === 'finch' && row.text?.includes('The grating by the pen is up.')));
  assert.equal(dark.state.townVisit.notice.bell.prompt, 'Go down the drain by the pen, and keep out of sight.');
  const drain = f.tick({fighter: {position: world(36, 79, town.floor - 4)}});
  assert.equal(drain.state.townVisit.notice.bell.prompt, undefined);
});

check('first visit: the basket packs eggs with one choice per egg or dozen', () => {
  const f = ratchetSaveFixture();
  f.opened.open.wallTown = newTownRecord();
  f.opened.open.home = {...newHome('Egg basket'), eggs: 24, pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}]};
  const gate = pieceInLand(gateOf(f.opened.open.home));
  let page = f.step(gate, {interact: true});
  for (const words of ['Pack a dozen eggs', ...Array(12).fill('Pack one egg')]) {
    const talk = page.requests.find(row => row.id === 'ratchet/trade/pack');
    const index = talk.scene.choices.findIndex(row => row.words === words);
    assert(index >= 0, words);
    const {choice} = actOnTalk(talk.scene, startTalk(talk.scene), {type: 'select', index});
    assert.equal(choice.stay, true);
    page = f.step(gate, {jobEvents: [{type: 'talkChoice', scene: talk.id, ...choice}]});
  }
  f.reload();
  assert.equal(f.opened.open.home.eggs, 0);
  assert.equal(f.opened.open.wallTown.trade.basket.eggs, 24);
});

bellFixGround();
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`test-under-the-wall: passed; ${walks} production walks, ${climbs} hatch climbs, 15 rooms, 16 closed buildings, off-state exact.`);
