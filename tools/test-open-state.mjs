// OPEN-STATE: saved open land, real App exits and Night 2 with fixture-backed memory storage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {App} from '../src/app.js';
import {createTown} from '../src/town/town-state.js';
import {createResultsScreen} from '../src/screen-results.js';
import {PLAYERS_KEY, activePlayer, createPlayer, loadPlayers, replacePlayerProfile, savePlayers, selectPlayer} from '../src/progression.js';
import {applyChoice, bankHearth, createLedger, ledgerPageData, namedThrow} from '../src/story/ledger.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {EMBER_JOBS} from '../src/story/ember-save.js';
import {CAST} from '../src/world/cast.js';
import {savedRoamPoint} from '../src/world/open/save-point-places.js';
import {EXILE_CAMP, EXILE_GATE_DROP, EXILE_OPENINGS, EXILE_PILES, insideTinTown} from '../src/world/tin-town-exile-places.js';
import {EXILE_REFUSAL, currentAmends} from '../src/world/open/tin-town-exile.js';
import {sweepObstacle} from '../src/collision.js';
import {stepFighter} from '../src/onfoot.js';
import {routineFor} from '../src/world/open/routine-run-rule.js';
import {settleNight2} from '../src/story/night-2-save.js';
import {directThreads} from '../src/story/threads/director.js';
import {threadRule} from '../src/story/threads/thread-rule.js';
import {NIGHT_2_CHOICES, NIGHT_2_QUESTIONS} from '../src/story/scenes/night-2.js';
import {enterNight2Step, night2Opening} from '../src/world/jobs/night-2.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {NIGHT_2_SITES as sites} from '../src/world/jobs/night-2-sites.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {compactOpenJournal, keepPeopleHarmAtStorySave, OPEN_JOURNAL_LIMIT, savedOpenRecord, settleOpenWorld, spendScrap} from '../src/world/open/open-save.js';
import {applyPeopleInjuries, personCondition, readablePeopleHarm} from '../src/world/jobs/people-harm.js';
import {OPEN_RECORD_VERSION} from '../src/world/open/open-record.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {checkpointsPart} from '../src/world/open/parts/checkpoints.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {createSiteView} from '../src/world/open/site-view.js';

const loadFixture = name => JSON.parse(readFileSync(new URL('./fixtures/saves/' + name, import.meta.url))).storage;
function memoryStorage(fixture) {
  const values = new Map(Object.entries(fixture).map(([key, value]) => [key, JSON.stringify(value)]));
  return {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)};
}
const profileOf = storage => activePlayer(loadPlayers(storage)).profile;
const oldFixture = loadFixture('24-story-water.json'), newFixture = loadFixture('26-story-open.json');
const off = {enabled: id => id === 'hidden-road'};
const on = {enabled: id => off.enabled(id) || id === 'story-choices'};

function reload(profile) {
  const store = memoryStorage(newFixture), registry = loadPlayers(store);
  assert(savePlayers(replacePlayerProfile(registry, registry.activePlayerId, profile), store));
  return profileOf(store);
}

// Optional harm changes join the same candidate save. An older record is not filled in on read.
{
  const profile = profileOf(memoryStorage(newFixture));
  const savedBytes = JSON.stringify(profile);
  const start = worldForProfile(profile);
  const night = start.ledger.night;
  const person = {id: 'tin-cook'};
  const hit = {personId: person.id, cause: 'blow', item: 'bop-gun', damage: 14, position: {x: 1, y: 0, z: 2}};
  assert(!Object.hasOwn(start.open, 'peopleHarm'));
  const {harm} = applyPeopleInjuries(null, [person], [hit], night);
  const live = {...start, open: {...start.open, peopleHarm: harm}};
  assert.deepEqual(worldForProfile(profile), start, 'Quitting discards the running injury.');
  const mark = {ledger: savedLedger(profile), open: savedOpenRecord(profile)};
  const written = settleOpenWorld(profile, live, {atStart: start, savedAtStart: mark});
  assert(written.ok && written.changed);
  assert.equal(JSON.stringify(profile), savedBytes, 'Constructing a candidate leaves the old save byte-for-byte unchanged.');
  const returned = savedOpenRecord(reload(written.profile));
  assert.deepEqual(returned.peopleHarm, harm);
  assert.deepEqual({...returned, peopleHarm: undefined}, {...mark.open, peopleHarm: undefined});
  assert(!settleOpenWorld(written.profile, live, {atStart: start, savedAtStart: mark}).ok,
    'A later save cannot overwrite the injury using a stale mark.');
  const bad = {...live, open: {...live.open, peopleHarm: {...harm, killings: 5}}};
  assert.equal(settleOpenWorld(profile, bad).profile, profile, 'A malformed harm record cannot replace a sound save.');
  for (const kind of [{toString: null, valueOf: null}, ['resident'], 'resident', 'main']) {
    const wrong = {version: 1, people: {...harm.people, 'auntie-solder': {kind, health: 0, night}},
      killings: 1, warned: true};
    const malformed = {...profile, story: {...profile.story, open: {...mark.open, peopleHarm: wrong}}};
    const original = JSON.stringify(malformed);
    assert.deepEqual(savedOpenRecord(malformed), mark.open, 'A malformed row drops only the harm field.');
    assert.deepEqual(worldForProfile(malformed), start, 'The rest of the original outing opens intact.');
    assert.equal(JSON.stringify(malformed), original, 'Reading a damaged row does not rewrite the save.');
    const repaired = settleOpenWorld(malformed, live, {atStart: start, savedAtStart: mark});
    assert(repaired.ok);
    assert.deepEqual(savedOpenRecord(repaired.profile).peopleHarm, harm);
  }
  for (const id of ['pen/finch', 'rescued/grower-5', 'ratchet/prisoner/0', 'pen/guard']) {
    const wrong = {version: 1, people: {[id]: {kind: 'resident', health: 0, night}}, killings: 1, warned: true};
    const malformed = {...profile, story: {...profile.story, open: {...mark.open, peopleHarm: wrong}}};
    assert.deepEqual(savedOpenRecord(malformed), mark.open, id + ' cannot add a casualty or erase the open land.');
  }
  const earlyHarm = {version: 1, killings: 2, warned: true, people: {
    fathom: {kind: 'resident', health: 0, night},
    sprat: {kind: 'resident', health: 60, night},
    'tin-cook': {kind: 'resident', health: 0, night},
  }};
  const early = {...profile, story: {...profile.story, open: {...mark.open, peopleHarm: earlyHarm}}};
  const later = savedOpenRecord(early).peopleHarm;
  assert.deepEqual(early.story.open.peopleHarm, earlyHarm, 'Reading early Preview records leaves the stored bytes in place.');
  assert.equal(later.killings, 2);
  assert(later.warned && personCondition(later, {id: 'tin-cook'}, night).dead);
  assert.equal(personCondition(later, {id: 'fathom'}, night).health, 120);
  assert.equal(personCondition(later, {id: 'sprat'}, night).health, 80, 'Promotion retains the forty-point injury.');
  const nextFathom = {...hit, personId: 'fathom'};
  const afterPromotion = applyPeopleInjuries(later, [{id: 'fathom'}], [nextFathom], night).harm;
  assert.equal(afterPromotion.people.fathom.health, 120 - nextFathom.damage); // 106: a bop takes 14 since WEAPON-BOP-GUN round 3 (Claude, at the merge)
  assert(readablePeopleHarm(afterPromotion), 'A new hit cannot erase a pre-promotion warning.');
  const bankStory = keepPeopleHarmAtStorySave(profile, harm, null, start.seed);
  assert(bankStory.ok);
  assert.deepEqual(savedOpenRecord(reload(bankStory.profile)).peopleHarm, harm);
  assert.equal(keepPeopleHarmAtStorySave(bankStory.profile, {...harm, warned: true}, null, start.seed).profile,
    bankStory.profile, 'A bad authored candidate leaves the durable record in force.');
}
// OPEN-JOURNAL-SIZE: fixtures are generated in memory, never from player storage.
{
  const auditRows = length => Array.from({length}, (_, i) => ({type: 'scrap', key: 'scrap',
    before: 100 + i, after: 99 + i, choiceId: ['forge-shed/repair/', 'checkpoint/ransom/', 'routine/run/'][i % 3] + i, night: 1}));
  const base = profileOf(memoryStorage(newFixture));
  const exact = [
    {type: 'thread', key: 'burned-camp', before: null, after: {beat: 'sign', end: null}, choiceId: 'thread/start', night: 1},
    {type: 'thread', key: 'burned-camp', before: {beat: 'sign'}, after: {beat: 'clues'}, choiceId: 'thread/clues', night: 1},
    {type: 'site', key: 'glasshouse', before: 'camp', after: 'burned', choiceId: 'site/burn', night: 1},
    {type: 'scrap', key: 'scrap', before: 152, after: 140, choiceId: 'forge-shed/repair/3', night: 2},
    {type: 'later-rule', detail: {keep: true}, choiceId: 'future/rule', night: 1},
  ];
  const original = {...base, story: {...base.story, ledger: {...base.story.ledger, night: 2, history: []},
    open: {...base.story.open, journal: [...auditRows(10_000 - exact.length), ...exact]}}};
  assert.deepEqual(reload(original), original, 'a pre-card journal loads unchanged, even above the ceiling');
  const before = structuredClone(original), ledger = savedLedger(original);
  const chapter = {completed: true, opening: {seed: ledger.seed, night: 2}, journal: [],
    ledger: bankHearth(ledger).ledger, scrap: 0};
  const banked = settleNight2(original, chapter, {flags: on});
  assert(banked.ok && banked.changed);
  const loaded = reload(banked.profile), record = savedOpenRecord(loaded);
  assert.equal(original.story.open.journal.length, 10_000);
  assert(record.journal.length <= OPEN_JOURNAL_LIMIT, '10,000 rows fit after the live bank hook');
  assert.deepEqual(record.journal.filter(row => row.type !== 'summary'), exact, 'rule inputs and their order stay exact');
  assert.equal(record.journal.filter(row => row.type === 'summary').reduce((sum, row) => sum + row.entries, 0), 10_000 - exact.length);
  assert.deepEqual({...record, journal: []}, {...savedOpenRecord(original), journal: []}, 'every open progress field survives migration');
  assert.deepEqual(loaded.story.ledger, {version: 1, ...chapter.ledger}, 'marks, words, stocks and replay history survive');
  assert.deepEqual(ledgerPageData(loaded.story.ledger), ledgerPageData(chapter.ledger));
  assert.deepEqual(original, before, 'bank compaction is pure');
  assert.equal(settleNight2(original, {...chapter, completed: false}, {flags: on}).profile, original);
  assert.equal(compactOpenJournal(record, 2, {atBank: true}).record, record, 'folding twice is stable');
  const thread = {id: 'burned-camp', beats: {sign: {}, clues: {}}, ends: []};
  const rule = world => threadRule(thread, {world}, world.open.threads['burned-camp']).ask({nights: 2, since: 'clues'});
  assert.equal(rule(worldForProfile(loaded)), rule(worldForProfile({...original,
    story: {...original.story, ledger: loaded.story.ledger}})), 'thread timing after reload agrees');

  // Ranges and counts merge with the next bank, which folds every eligible row.
  const ranged = compactOpenJournal({...record, journal: [
    {type: 'scrap', choiceId: 'forge-shed/repair/4', night: 2}, ...record.journal,
  ]}, 3, {atBank: true}).record;
  const repairs = ranged.journal.find(row => row.choicePrefix === 'forge-shed/repair');
  assert.deepEqual([repairs.fromNight, repairs.toNight], [1, 2]);
  assert.equal(repairs.entries, record.journal.find(row => row.choicePrefix === repairs.choicePrefix).entries + 2);

  // A roam exit over the ceiling folds every eligible row. This night's
  // repeat counters remain exact and cannot pay twice after reload.
  const current = [
    {type: 'scrap', key: 'scrap', before: 152, after: 140, choiceId: 'forge-shed/repair/3', night: 3},
    {type: 'scrap', key: 'scrap', before: 140, after: 100, choiceId: 'checkpoint/night-3/recovery-7/lift', night: 3},
  ];
  const roaming = {...worldForProfile(loaded), open: {...record, journal: [...auditRows(10_000), ...current]}};
  const settled = settleOpenWorld(loaded, roaming);
  assert(settled.ok);
  const resumed = worldForProfile(reload(settled.profile));
  assert(resumed.open.journal.length <= OPEN_JOURNAL_LIMIT);
  assert.deepEqual(resumed.open.journal.filter(row => row.type !== 'summary'), current);
  assert.equal(resumed.open.journal.filter(row => row.type === 'summary').reduce((total, row) => total + row.entries, 0), 10_000);
  assert.equal(applyEffects(resumed, {id: current[0].choiceId, effects: [{type: 'scrap', by: -12}]}).world, resumed);
  assert.equal(applyEffects(resumed, {id: 'forge-shed/repair/4', effects: [{type: 'scrap', by: -12}]}).world.scrap, resumed.scrap - 12);
  const recovered = checkpointsPart.step({}, {world: resumed, holds: [],
    view: {checkpointsEnabled: true, combatWrecking: true, carPosition: {x: 0, z: 0}}}, 0);
  assert.equal(recovered.choices[0].id, 'checkpoint/night-3/recovery-8');

  // The ceiling never discards exact rule inputs, unbanked rows or distinct
  // audit prefixes that cannot be combined. Both writers report the overflow.
  const warnings = [], warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    const protectedRows = Array.from({length: OPEN_JOURNAL_LIMIT + 1}, (_, i) => ({
      ...exact[1], after: {beat: 'arrival-' + i}, choiceId: 'arrival/' + i,
    }));
    const protectedProfile = {...original, story: {...original.story, open: {...original.story.open, journal: protectedRows}}};
    const overflowBank = settleNight2(protectedProfile, chapter, {flags: on});
    assert(overflowBank.ok);
    assert.deepEqual(reload(overflowBank.profile).story.open.journal, protectedRows);
    const overflowRoam = settleOpenWorld(loaded, {...worldForProfile(loaded), open: {...record, journal: protectedRows}});
    assert(overflowRoam.ok);
    assert.deepEqual(reload(overflowRoam.profile).story.open.journal, protectedRows);
    assert.equal(warnings.length, 2);
    assert(warnings.every(args => /all progress is kept/.test(args[0]) && args[1].entries > args[1].target));
    for (const rows of [auditRows(OPEN_JOURNAL_LIMIT + 1).map(row => ({...row, night: 3})),
      auditRows(OPEN_JOURNAL_LIMIT + 1).map((row, i) => ({...row, choiceId: 'distinct/' + i.toString(36) + 'x/choice'}))]) {
      const result = compactOpenJournal({...record, journal: rows}, 2);
      assert(result.overflow > 0, 'unbanked choices and distinct prefixes may exceed the target');
      assert.equal(result.record.journal.reduce((sum, row) => sum + (row.entries ?? 1), 0), rows.length);
    }
  } finally { console.warn = warn; }
  console.log('Open journal: 10,000-row bank and roam, exact rule inputs, repeat choices and lossless overflow passed.');
}

// OPEN-JOURNAL-SIZE-2: old repeated rule inputs use most of the space after five years.
{
  const night = 5 * 365;
  const base = profileOf(memoryStorage(newFixture));
  const arrival = (thread, beat, night, before) => ({
    type: 'thread', key: thread, before, after: {beat, end: null},
    choiceId: before === null ? thread + '/start' : thread + '/reach/' + beat, night,
  });
  const burn = (site, night) => ({
    type: 'site', key: site, before: 'camp', after: 'burned', choiceId: site + '/burn', night,
  });
  const journal = Array.from({length: night - 1}, (_, i) => {
    const n = i + 1;
    // A start also counts as an arrival, and may later be superseded by a return to that same beat.
    return [arrival('road-tale', 'sign', n, null), arrival('burned-camp', 'sign', n, null),
      arrival('burned-camp', 'clues', n, {beat: 'sign'}), arrival('burned-camp', 'sign', n, {beat: 'clues'}),
      burn('glasshouse', n), burn('radio-hill', n)];
  }).flat();
  const oldSummary = {type: 'summary', choicePrefix: 'old/repair/', fromNight: 1, toNight: 2, entries: 6};
  const laterRows = [
    {type: 'scrap', choiceId: 'forge-shed/repair/3', night: night - 1},
    {type: 'scrap', choiceId: 'forge-shed/repair/4', night: night - 1},
    {type: 'scrap', choiceId: 'checkpoint/mall-road-2/ransom', night: night - 1},
    {type: 'scrap', choiceId: 'checkpoint/mall-road-3/ransom', night: night - 1},
    arrival('road-tale', 'sign', night, {beat: 'clues'}),
    arrival('road-tale', 'sign', night + 1, {beat: 'clues'}),
  ];
  const threads = {
    'burned-camp': {beat: 'clues', began: night - 1, cast: {}, end: 'done'},
    'road-tale': {beat: 'sign', began: night - 1, cast: {}, end: 'done'},
  };
  const open = {...base.story.open, threads, stages: {...base.story.open.stages, glasshouse: 'burned', 'radio-hill': 'burned'},
    journal: [oldSummary, ...journal, ...laterRows]};
  const oldProfile = {...base, story: {...base.story, open, ledger: {...base.story.ledger, night, history: []}}};
  const original = reload(oldProfile);
  assert.deepEqual(original, oldProfile, 'a pre-follow-up save, including its old summaries, loads unchanged');
  const ledgerAfterBank = bankHearth(savedLedger(original)).ledger;
  const chapter = {completed: true, opening: {seed: ledgerAfterBank.seed, night}, journal: [],
    ledger: ledgerAfterBank, scrap: 0};
  const banked = settleNight2(original, chapter, {flags: on});
  assert(banked.ok && banked.changed);
  const loaded = reload(banked.profile);
  const record = savedOpenRecord(loaded);
  assert(record.journal.length < OPEN_JOURNAL_LIMIT,
    `the five-year journal should fit after banking: ${open.journal.length} -> ${record.journal.length}`);
  assert.deepEqual({...record, journal: []}, {...savedOpenRecord(original), journal: []});
  assert.deepEqual(loaded.story.ledger, {version: 1, ...ledgerAfterBank});
  assert.equal(compactOpenJournal(record, night, {atBank: true}).record, record, 'folding twice is stable');
  assert.equal(settleNight2(original, chapter, {flags: off}).profile.story.open, original.story.open);
  assert.equal(settleNight2(original, chapter).profile.story.open, original.story.open, 'the default dev switch is off in the player build');

  const exact = record.journal.filter(row => row.type !== 'summary');
  assert.deepEqual(exact, [...journal.slice(-6), ...laterRows.slice(-2)], 'protected rows and their append order are preserved');
  const summaries = record.journal.filter(row => row.type === 'summary');
  assert.equal(summaries.reduce((total, row) => total + row.entries, exact.length), open.journal.length + oldSummary.entries - 1);
  for (const fields of [
    {kind: 'thread-arrival', thread: 'burned-camp', beat: 'clues'},
    {kind: 'thread-start', thread: 'burned-camp', beat: 'sign'},
    {kind: 'site-burn', site: 'glasshouse'},
  ]) {
    const summary = summaries.find(row => Object.entries(fields).every(([key, value]) => row[key] === value));
    assert.deepEqual(summary, {type: 'summary', ...fields, fromNight: 1, toNight: night - 2, entries: night - 2});
  }
  assert.deepEqual(summaries.find(row => row.choicePrefix === oldSummary.choicePrefix), oldSummary);
  assert.deepEqual(summaries.filter(row => row.choicePrefix?.startsWith('checkpoint/')).map(row => row.choicePrefix),
    ['checkpoint/mall-road-2/ransom', 'checkpoint/mall-road-3/ransom']);
  assert.equal(summaries.find(row => row.choicePrefix === 'forge-shed/repair').entries, 2);

  // Five years of checkpoint encounters (a won crossing, a mend and a lift each night) fold into one summary per kind,
  // because their counts grow inside the id (Claude's fix at the merge, from the independent review).
  const encounters = Array.from({length: 1800}, (_, i) => [
    {type: 'scrap', choiceId: `checkpoint/salt-gate/crossing-${i + 1}/won`, night: 1 + (i % (night - 2))},
    {type: 'favour', choiceId: `checkpoint/salt-gate/crossing-${i + 1}/mended`, night: 1 + (i % (night - 2))},
    {type: 'scrap', choiceId: `checkpoint/night-${1 + (i % (night - 2))}/recovery-${i + 1}/lift`, night: 1 + (i % (night - 2))},
  ]).flat();
  const folded = compactOpenJournal({...record, journal: encounters}, night, {atBank: true}).record.journal;
  assert.deepEqual(folded.map(row => row.choicePrefix).sort(),
    ['checkpoint/night/recovery/lift', 'checkpoint/salt-gate/crossing/mended', 'checkpoint/salt-gate/crossing/won']);
  assert.equal(folded.reduce((total, row) => total + row.entries, 0), encounters.length);

  const before = worldForProfile({...original, story: {...original.story, ledger: loaded.story.ledger}});
  const after = worldForProfile(loaded);
  const tale = (id, kind) => ({id, kind, beats: {sign: {}, clues: {}}, ends: ['done'], cast: {}, sign: {}});
  const camp = tale('burned-camp', 'camp');
  const roster = [camp, tale('road-tale', 'road'), tale('camp-next', 'camp'), tale('road-next', 'road')];
  const look = createSiteView({});
  const glasshouse = sitePosition('glasshouse', open.landSeed);
  try {
    for (const world of [before, after]) {
      const check = threadRule(camp, {world}, world.open.threads[camp.id]).ask;
      assert(check({nights: 2, since: 'clues'}));
      assert(!check({nights: 3, since: 'clues'}));
      const choices = directThreads(roster, {world}, 'bank');
      const starts = choices.flatMap(choice => choice.effects).filter(effect => effect.type === 'thread');
      assert.deepEqual(starts.map(effect => effect.id), ['road-next'], 'the last start is still the camp story');
      for (const [n, fresh] of [[night, true], [night + 1, false]]) {
        look.update({open: {world: {...world, ledger: {...world.ledger, night: n}}, parts: {}}}, glasshouse, 0);
        assert.equal(look.group.children.find(node => node.userData.stage === 'burned')?.userData.fresh, fresh);
      }
    }
  } finally {
    look.dispose();
  }
  console.log(`Open journal: five years folded ${open.journal.length} rows to ${record.journal.length}; rule readers and switch guard passed.`);
}

function appAtYard(fixture, flags = on) {
  globalThis.localStorage = memoryStorage(fixture);
  globalThis.cancelAnimationFrame = () => {};
  const app = new App();
  app.audio.unlock = () => {};
  app.duel.featureFlags = flags;
  assert(app.visitWasteland());
  app.advance(8);
  assert(app.isYardHomeActive());
  return app;
}

// Opening or saving a pre-OPEN-STATE fixture writes no open field. With the
// switch off even a call to the route cannot change one byte in the registry.
{
  const store = memoryStorage(oldFixture);
  const original = store.getItem(PLAYERS_KEY), loaded = loadPlayers(store);
  assert.equal(store.getItem(PLAYERS_KEY), original);
  assert(loaded.players.every(({profile}) => !Object.hasOwn(profile.story ?? {}, 'open')));
  assert(savePlayers(loaded, store));
  assert.deepEqual(loadPlayers(store), loaded);
  for (const fixture of [oldFixture, newFixture]) {
    const app = appAtYard(fixture, off);
    const before = localStorage.getItem(PLAYERS_KEY);
    assert.equal(app.startOpenRoam(), false);
    assert.equal(app.startNight2(), false);
    assert.equal(localStorage.getItem(PLAYERS_KEY), before);
  }
}

// Read the full release-format record, including the independent land seed,
// and save exactly what the world owns. Unknown additive data survives.
{
  const store = memoryStorage(newFixture);
  const profile = profileOf(store);
  const legacyOpen = newFixture[PLAYERS_KEY].players[0].profile.story.open;
  const open = {...legacyOpen, version: OPEN_RECORD_VERSION, savePointId: null};
  assert.deepEqual(savedOpenRecord(profile), open);
  const world = worldForProfile(profile, 999);
  assert.deepEqual(world.open, open);
  assert.equal(world.seed, profile.story.ledger.seed);
  assert.notEqual(world.open.landSeed, world.seed);
  assert.notEqual(world.open.car, profile.story.open.car);
  assert.equal(settleOpenWorld(profile, world).profile, profile);

  const choice = {id: 'test/keep-radio-hill', effects: [
    {type: 'find', site: 'radio-hill'}, {type: 'ground', square: 190},
    {type: 'favour', person: 'glasshouse', by: 1}, {type: 'scrap', by: -12},
  ]};
  const changed = applyEffects(world, choice).world;
  const thirdFavour = applyEffects(changed, {id: 'test/third-favour',
    effects: [{type: 'favour', person: 'glasshouse', by: 1}]});
  assert.equal(thirdFavour.world, changed);
  assert.equal(changed.open.favours.glasshouse, 2);
  const result = settleOpenWorld(profile, changed);
  assert(result.ok && result.changed);
  assert.deepEqual(result.profile.story.ledger, profile.story.ledger);
  assert.deepEqual(result.profile.story.laterStory, profile.story.laterStory);
  const registry = loadPlayers(store);
  assert(savePlayers(replacePlayerProfile(registry, registry.activePlayerId, result.profile), store));
  const kept = profileOf(store);
  assert.deepEqual(worldForProfile(kept), changed);
  assert.deepEqual(kept.world, {found: ['tin-town', 'glasshouse', 'radio-hill'], laterMap: {keep: true}});
  const fewer = {...changed, open: {...changed.open, found: []}};
  assert.deepEqual(settleOpenWorld(kept, fewer).profile.story.open.found, ['glasshouse', 'radio-hill']);
  assert.deepEqual(settleOpenWorld(kept, fewer).profile.world.found, kept.world.found);
  assert.deepEqual(savedOpenRecord(profile), open, 'settlement never edits its input');

  for (const story of [{...kept.story, version: 2}, {...kept.story, open: {...kept.story.open, version: OPEN_RECORD_VERSION + 1, unknown: [4]}},
    {...kept.story, ledger: {version: 2, unknown: [3]}}]) {
    const future = {...kept, story};
    assert.equal(settleOpenWorld(future, changed).profile, future, 'newer records are never overwritten');
  }

  const starting = {atStart: world, savedAtStart: {ledger: profile.story.ledger, open}};
  const funded = {...profile, wasteland: {...profile.wasteland, scrap: 170}};
  assert.equal(settleOpenWorld(funded, changed, starting).profile.wasteland.scrap, 158, 'keep an independent wallet gain');
  const spentElsewhere = {...profile, wasteland: {...profile.wasteland, scrap: 1}};
  assert.equal(settleOpenWorld(spentElsewhere, changed, starting).profile, spentElsewhere, 'refuse an underfunded settlement');
  assert.equal(settleOpenWorld(kept, changed, starting).profile, kept, 'refuse a stale settlement without taking scrap again');

  const spent = spendScrap(profile, 180, 'ransom');
  assert.deepEqual([spent.taken, spent.owed, spent.reason, spent.profile.wasteland.scrap], [140, 40, 'ransom', 0]);
  for (const amount of [0, -1, 1.5, NaN, Infinity])
    assert.equal(spendScrap(profile, amount, 'ransom').profile, profile);
  assert.equal(profile.wasteland.scrap, 140);
}

// The same named Ash feud still belongs to the ledger. The open effects keep
// their separate journal, and replaying the choices from a sample agrees.
{
  const world = sampleWorld('first-night');
  const effects = [{type: 'find', site: 'glasshouse'}, {type: 'site', id: 'glasshouse', stage: 'burned'},
    {type: 'favour', person: 'glasshouse', by: 1}, {type: 'scrap', by: -8},
    {type: 'thread', id: 'burned-camp', to: 'clues'}, {type: 'town', post: 'ransom', scrap: 8},
    {type: 'feud', of: 'road-rats', by: 1}, {type: 'feud', of: 'ash-men', by: 1}];
  const choice = {id: 'test/open-ledger', effects};
  const applied = applyEffects(world, choice).world;
  const old = applyChoice(world.ledger, {id: choice.id, effects: [{type: 'feud', by: 1}]}).ledger;
  assert.deepEqual(applied.ledger, old);
  assert.deepEqual(applied.open.journal.map(change => [change.type, change.choiceId, change.night]),
    effects.slice(0, -1).map(effect => [effect.type, choice.id, world.ledger.night]));
  assert.deepEqual(applyEffects(sampleWorld('first-night'), choice).world, applied);
  assert.equal(applyEffects(applied, choice).world, applied, 'the saved choice must not pay twice');
}

const runningJob = app => app.duel.state.arena.worldJob;
function chooseInOpen(app, id, effects) {
  const job = runningJob(app);
  job.open.world = applyEffects(job.open.world, {id, effects}).world;
}
// The real App's one save-point write owns the injury with the rest of the stop.
{
  const flags = {enabled: id => on.enabled(id) || id === 'save-points' || id === 'people-harm'};
  const app = appAtYard(newFixture, flags);
  const store = localStorage;
  let refuse = true, attempts = 0, writes = 0;
  globalThis.localStorage = {...store, setItem(key, value) {
    if (key !== PLAYERS_KEY) return store.setItem(key, value);
    attempts++;
    if (refuse) throw new Error('Storage is temporarily unavailable.');
    writes++;
    store.setItem(key, value);
  }};
  assert(app.startOpenRoam());
  const state = app.duel.state, job = runningJob(app);
  state.countdown = 0;
  for (let i = 0; i < 3; i++) app.duel.step(1 / 60);
  assert(job.peopleHarmOn && job.open);
  const patient = job.storyPeople.find(person => person.id === 'tin-cook');
  assert(patient, 'The game cast includes a Tin Town resident: ' + job.storyPeople.map(person => person.id).join(', '));
  assert.equal(job.storyPeople.filter(person => person.id === patient.id).length, 1);
  assert.deepEqual(job.solidGrid.townPeople.map(person => person.id), ['tin-town-folk-5', 'tin-town-folk-6'],
    'HARM uses the live villagers in place of the five duplicate scenic colliders.');
  const before = store.getItem(PLAYERS_KEY), mark = job.savedOpenAtStart;
  const injury = {personId: patient.id, cause: 'blow', item: 'bop-gun', damage: 14,
    position: patient.position, at: state.stageTimeSec};
  app.duel.emit({personInjured: injury});
  app.duel.emit({personInjured: injury});
  app.duel.step(1 / 60);
  assert.equal(job.open.world.open.peopleHarm.people[patient.id].health, 86);
  assert.equal(attempts, 0, 'The runtime impact does not write the registry.');
  assert.equal(store.getItem(PLAYERS_KEY), before);

  assert.equal(app._writeOpenSavePoint(state, job, 'glasshouse', flags), false);
  assert.equal(job.savedOpenAtStart, mark, 'A refused write leaves the live save baseline in force.');
  assert.equal(store.getItem(PLAYERS_KEY), before);
  assert.equal(attempts, 1);

  refuse = false;
  assert.equal(app._writeOpenSavePoint(state, job, 'glasshouse', flags), true);
  const kept = store.getItem(PLAYERS_KEY);
  assert.equal(writes, 1, 'The established save point writes the whole profile once.');
  assert.equal(savedOpenRecord(profileOf(store)).peopleHarm.people[patient.id].health, 86);
  assert.equal(savedOpenRecord(profileOf(store)).savePointId, 'glasshouse');

  app.duel.emit({personInjured: {...injury, at: state.stageTimeSec}});
  app.duel.step(1 / 60);
  assert.equal(job.open.world.open.peopleHarm.people[patient.id].health, 72);
  assert(app.leaveWorldJob());
  assert.equal(store.getItem(PLAYERS_KEY), kept, 'Quitting discards injuries since the accepted save.');
  assert.equal(writes, 1);
  assert(app.returnToYard());
  assert(app.startOpenRoam());
  assert.equal(app.openRoamReturnPrompt()?.id, 'glasshouse');
  assert(app.chooseOpenRoamReturn('saved'));
  assert.equal(runningJob(app).peopleHarm.people[patient.id].health, 86);
  assert.equal(writes, 1, 'Reopening an accepted save is read-only.');

  const resumed = app.duel.state;
  resumed.countdown = 0;
  for (let i = 0; i < 3; i++) app.duel.step(1 / 120);
  for (let i = 0; i < 7; i++) {
    app.duel.emit({personInjured: {...injury, at: resumed.stageTimeSec}});
    app.duel.step(1 / 120);
  }
  assert.equal(runningJob(app).peopleHarm.people[patient.id].health, 0);
  assert.equal(runningJob(app).peopleHarm.killings, 1);
  assert(app._writeOpenSavePoint(resumed, runningJob(app), 'ridge', flags));
  assert.equal(writes, 2, 'A new accepted stop saves the death and warning together.');
  assert(app.leaveWorldJob());
  assert(app.returnToYard());
  assert(app.startOpenRoam());
  assert(app.chooseOpenRoamReturn('saved'));
  app.duel.state.countdown = 0;
  for (let i = 0; i < 3; i++) app.duel.step(1 / 120);
  assert.equal(runningJob(app).peopleHarm.warned, true);
  assert(!runningJob(app).storyPeople.some(person => person.id === patient.id), 'A resident stays absent after returning to the save.');
  assert.equal(writes, 2);

  const doomed = app.duel.state, outing = runningJob(app), savedBytes = store.getItem(PLAYERS_KEY);
  const goodWorld = structuredClone(outing.definition.open.world);
  chooseInOpen(app, 'test/failed-mission', [{type: 'scrap', by: 15}, {type: 'mark', id: 'test-before-failure'}]);
  const auntie = outing.storyPeople.find(person => person.id === 'auntie-solder');
  assert(auntie);
  const report = [];
  app.duel.onChange((_state, event) => {
    if (event.peopleHarmMissionFailed) report.push(event.arenaTell?.cue);
  });
  for (let i = 0; i < 3; i++) {
    app.duel.emit({personInjured: {personId: auntie.id, cause: 'blast', item: 'rpg', damage: 40,
      at: doomed.stageTimeSec, position: auntie.position}});
    app.duel.step(1 / 120);
  }
  const screen = createResultsScreen({app, profile: () => app.profile, credits: String, time: String, escapeHTML: String});
  const markup = screen(doomed);
  assert.match(markup, /You have failed your mission\./);
  assert.deepEqual([...markup.matchAll(/data-action="([^"]+)"/g)].map(match => match[1]), ['world-job-retry']);
  assert.deepEqual(report, ['world.harm.mission-failed']);
  assert.equal(store.getItem(PLAYERS_KEY), savedBytes);
  const switched = createPlayer(loadPlayers(store), 'Concurrent restart fixture');
  assert(switched.ok);
  const start = app._startOpenRoam;
  app._startOpenRoam = function (...args) {
    assert(savePlayers(switched.registry, store));
    return start.apply(this, args);
  };
  assert.equal(app.worldJobAgain(), false, 'Admission rechecks the durable owner after the initial read.');
  assert.equal(app.duel.state, doomed);
  assert.equal(loadPlayers(store).activePlayerId, switched.player.id);
  assert.deepEqual([...screen(doomed).matchAll(/data-action="([^"]+)"/g)].map(match => match[1]),
    ['world-job-retry', 'arena-yard'], 'Refusal also offers the yard.');
  app._startOpenRoam = start;
  store.setItem(PLAYERS_KEY, savedBytes);
  assert(app.worldJobAgain(), 'The displayed action reopens the last accepted stop.');
  assert.equal(runningJob(app).savePointVisit.id, 'ridge');
  assert.deepEqual(runningJob(app).open.world, goodWorld, 'The money, knowledge and prior warning match the last save.');
  assert.equal(store.getItem(PLAYERS_KEY), savedBytes);
  assert.equal(writes, 2, 'A failed mission and its restart do not write any progress.');
}

// A normal trigger feeds the existing RPG, explosion and world tick. Cover stays solid.
for (const covered of [false, true]) {
  const flags = {enabled: id => on.enabled(id) || ['people-harm', 'story-everburn'].includes(id)};
  const app = appAtYard(newFixture, flags), duel = app.duel;
  const point = (x, z) => ({x, y: scablandsSurfaceHeightAt(x, z), z});
  const start = point(sites.hearthApproach.position.x + 120, sites.hearthApproach.position.z);
  const target = point(start.x + 22, start.z);
  const definition = {id: 'proof/harm-rpg', seed: app.seed, storyPeople: [{id: 'tin-cook', position: target}],
    steps: [{kind: 'reach', onFoot: true, carStart: {...start, z: start.z - 12},
      footStart: {...start, heading: Math.PI / 2}, place: {position: point(start.x + 80, start.z)}}]};
  assert(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: definition}));
  const state = duel.state, job = runningJob(app);
  const impacts = [];
  duel.onChange((_state, event) => { if (event.personInjured) impacts.push(event.personInjured); });
  const wall = {...point(start.x + 15, start.z), kind: 'wall', shape: 'box', height: 3, halfX: .5, halfZ: 8, heading: 0};
  wall.base = wall.y;
  job.footFightWalking = {near: () => covered ? [wall] : []};
  state.countdown = 0;
  for (let i = 0; i < 3; i++) duel.step(1 / 120);
  assert(state.onFoot && state.footWeapons);
  assert(duel.selectFootGear(1));
  const shooter = state.fighter;
  shooter.yaw = Math.atan2(target.x - shooter.x, target.z - shooter.z);
  shooter.pitch = Math.atan2(target.y + .9 - shooter.y - 1.62, Math.hypot(target.x - shooter.x, target.z - shooter.z));
  const ammo = state.footWeapons.ammo, before = localStorage.getItem(PLAYERS_KEY);
  duel.setFighterInput({fire: true});
  duel.step(1 / 120);
  duel.setFighterInput({fire: false});
  for (let i = 0; i < 80; i++) duel.step(1 / 120);
  assert.equal(state.footWeapons.ammo, ammo - 1, 'The ordinary trigger spends one rocket.');
  assert.equal(impacts.filter(event => event.personId === 'tin-cook' && event.item === 'rpg').length, covered ? 0 : 1);
  assert.equal(job.peopleHarm?.people['tin-cook']?.health ?? 100, covered ? 100 : 60);
  assert.equal(localStorage.getItem(PLAYERS_KEY), before);
}

// A warning speaks from the right source, and the two later consequences leave explicit events.
for (const auntieNear of [true, false]) {
  const flags = {enabled: id => on.enabled(id) || ['people-harm', 'story-everburn'].includes(id)};
  const app = appAtYard(newFixture, flags), duel = app.duel;
  const x = sites.hearthApproach.position.x, z = sites.gate.z + 155;
  const start = {x, y: scablandsSurfaceHeightAt(x, z), z};
  const definition = {id: 'proof/harm-warning', seed: app.seed, storyPeople: [
    {id: 'tin-cook', position: {...start, x: start.x + 5}},
    {id: 'tin-porter', position: {...start, x: start.x + 8}},
    {id: 'auntie-solder', position: {...start, x: start.x + (auntieNear ? 10 : 25)}},
  ], steps: [{kind: 'reach', onFoot: true, footStart: {...start, heading: Math.PI / 2}, carStart: sites.car,
    place: {position: {...start, x: start.x + 200}}}]};
  assert(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: definition}));
  const state = duel.state, job = runningJob(app), warning = [], exile = [], failed = [], captions = [];
  duel.onStoryCaption = text => captions.push(text);
  duel.onChange((_state, event) => {
    if (event.peopleHarmWarning) warning.push(event);
    if (event.peopleHarmExile) exile.push(event.peopleHarmExile);
    if (event.peopleHarmMissionFailed) failed.push(event.peopleHarmMissionFailed);
  });
  state.countdown = 0;
  for (let i = 0; i < 3; i++) duel.step(1 / 120);
  const before = localStorage.getItem(PLAYERS_KEY);
  const strike = personId => {
    const person = job.storyPeople.find(item => item.id === personId);
    for (let i = 0; i < 3; i++) {
      duel.emit({personInjured: {personId, cause: 'blast', item: 'rpg', damage: 40, at: state.stageTimeSec,
        position: person.position}});
      duel.step(1 / 120);
    }
  };
  strike('tin-cook');
  assert.equal(warning.length, 1);
  assert.equal(warning[0].peopleHarmWarning.speaker, auntieNear ? 'auntie-solder' : 'cinder');
  assert.equal(warning[0].peopleHarmWarning.radio, !auntieNear);
  assert.equal(warning[0].arenaTell.cue, auntieNear ? 'world.harm.warning.aloud' : 'world.harm.warning.radio');
  assert(captions.some(line => line.includes(auntieNear ? 'the gate is shut to you' : 'you are out of Tin Town')));
  strike('tin-porter');
  assert.equal(warning.length, 1);
  assert.deepEqual(exile.map(({personId, killings, ejected}) => [personId, killings, ejected]), [['tin-porter', 2, false]]);
  assert(!job.storyPeople.some(person => ['tin-cook', 'tin-porter'].includes(person.id)));
  strike('auntie-solder');
  assert.equal(state.arena.result.reason, 'people-harm-failed');
  assert.equal(failed.length, 1);
  assert.equal(failed[0].personId, 'auntie-solder');
  assert.equal(job.peopleHarm.people['auntie-solder'].health, 40);
  assert.equal(localStorage.getItem(PLAYERS_KEY), before, 'Failing this outing loses its unbanked changes.');
}

// Without save points, Night 1 starts from its opening and a changed active owner cannot restart the failed outing.
{
  const flags = {enabled: id => on.enabled(id) || id === 'people-harm'};
  const app = appAtYard(oldFixture, flags), duel = app.duel;
  assert(app.startNight1());
  const state = duel.state, failedJob = runningJob(app);
  state.countdown = 0;
  for (let i = 0; i < 4; i++) duel.step(1 / 120);
  const cinder = failedJob.storyPeople.find(person => person.id === 'cinder');
  assert(cinder);
  failedJob.night1.ledger.marks.push('test-unsaved-night-1');
  for (let i = 0; i < 3; i++) {
    duel.emit({personInjured: {personId: cinder.id, cause: 'blast', item: 'rpg', damage: 40,
      at: i + 1, position: cinder.position}});
    duel.step(1 / 120);
  }
  assert.equal(state.arena.result.reason, 'people-harm-failed');
  const store = localStorage, registry = loadPlayers(store);
  const before = store.getItem(PLAYERS_KEY);
  const other = registry.players.find(player => player.id !== registry.activePlayerId);
  assert(other);
  assert(savePlayers(selectPlayer(registry, other.id), store));
  const switched = store.getItem(PLAYERS_KEY);
  assert(!app.worldJobAgain());
  assert.equal(store.getItem(PLAYERS_KEY), switched);
  store.setItem(PLAYERS_KEY, before);
  assert(app.restart());
  assert.notEqual(runningJob(app), failedJob);
  assert.equal(runningJob(app).definition.id, 'story-night-1');
  assert(!runningJob(app).night1.ledger.marks.includes('test-unsaved-night-1'));
  assert.equal(store.getItem(PLAYERS_KEY), before);
}

// A town driving outing keeps its original accepted plan when the save-point switch is off.
{
  const flags = {enabled: id => on.enabled(id) || ['people-harm', 'wasteland-town'].includes(id)};
  const app = appAtYard(newFixture, flags), duel = app.duel;
  assert(await app.startTownDrive(createTown(67, 'Failure fixture')));
  const state = duel.state, failed = runningJob(app);
  const original = localStorage.getItem(PLAYERS_KEY);
  const layout = failed.definition.layout;
  state.countdown = 0;
  for (let i = 0; i < 4; i++) duel.step(1 / 120);
  const auntie = failed.storyPeople.find(person => person.id === 'auntie-solder');
  assert(auntie);
  for (let i = 0; i < 3; i++) {
    duel.emit({personInjured: {personId: auntie.id, cause: 'blast', item: 'rpg', damage: 40, at: i + 1, position: auntie.position}});
    duel.step(1 / 120);
  }
  assert.equal(state.arena.result.reason, 'people-harm-failed');
  assert.equal(await app.worldJobAgain(), true);
  assert.notEqual(failed, runningJob(app));
  assert.equal(runningJob(app).definition.layout, layout);
  assert.equal(runningJob(app).peopleHarm, null);
  assert.equal(localStorage.getItem(PLAYERS_KEY), original);
}

function failCurrentMission(app) {
  const {duel} = app, {state} = duel, job = runningJob(app);
  state.countdown = 0;
  duel.step(1 / 60);
  const person = job.storyPeople.find(actor => CAST[actor.id]?.main);
  assert(person, job.definition.id + ' has a real main character in its live cast.');
  for (let i = 1; i <= 3; i++) {
    duel.emit({personInjured: {personId: person.id, cause: 'blast', item: 'rpg', damage: 40,
      at: i, position: person.position}});
    duel.step(1 / 60);
  }
  assert.equal(state.arena.result?.reason, 'people-harm-failed', job.definition.id + ' failed after the harm to ' + person.id);
  return state.arena;
}

// With save points on, each authored job resumes the accepted open save.
// The gas run's departure has already reserved the day's outing.
for (const [jobId, start] of [
  ['story-night-1', app => app.startNight1()],
  ['story-night-2', app => app.startNight2()],
  ['gas-run-long', app => app.gasRun('long')],
]) {
  const flags = {enabled: id => on.enabled(id) ||
    ['people-harm', 'save-points', 'story-everburn', 'scablands-runs'].includes(id)};
  const fixture = loadFixture('27-story-save-point.json');
  fixture[PLAYERS_KEY].players[0].profile.story.ember = {read: true, jobs: [...EMBER_JOBS]};
  const app = appAtYard(fixture, flags);
  assert(start(app), jobId + ' begins at its authored opening.');
  assert.equal(runningJob(app).definition.id, jobId);
  const saved = profileOf(localStorage), savedBytes = localStorage.getItem(PLAYERS_KEY);
  const point = savedRoamPoint(savedOpenRecord(saved), flags);
  const accepted = worldForProfile(saved, app.seed);
  if (jobId === 'gas-run-long') {
    assert.equal(accepted.open.outingNight, accepted.ledger.night);
    assert.equal(routineFor(accepted).handNight, accepted.ledger.night);
  }
  failCurrentMission(app);
  assert(app.worldJobAgain(), jobId + ' restarts from the last accepted open save.');
  const retried = runningJob(app), st = app.duel.state;
  assert.equal(retried.definition.id, 'open-roam');
  assert.equal(retried.savePointVisit.id, 'glasshouse');
  const position = app.duel.course.worldAt(st.s, st.lateral);
  assert(Math.hypot(position.x - point.carStart.x, position.z - point.carStart.z) < 1);
  assert.equal(localStorage.getItem(PLAYERS_KEY), savedBytes);
  if (jobId === 'gas-run-long') {
    assert.equal(retried.open.world.open.outingNight, accepted.open.outingNight);
    assert.deepEqual(routineFor(retried.open.world), routineFor(accepted));
  }
}

// The app's checks pass, but the Duel rejects admission. A previous failed
// storage write must retain the working career and the failed mission.
{
  const flags = {enabled: id => on.enabled(id) || id === 'people-harm'};
  const app = appAtYard(loadFixture('27-story-save-point.json'), flags);
  assert(app.startNight1());
  const arena = failCurrentMission(app);
  const savedBytes = localStorage.getItem(PLAYERS_KEY), runId = app.runId;
  const write = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('Test quota exhausted'); };
  app.profile = {...app.profile, credits: app.profile.credits + 12};
  assert.equal(app._saveProfile(), false);
  const working = app.profile;
  localStorage.setItem = write;
  app.duel.featureFlags = {base: flags, enabled: id => id !== 'story-choices' && flags.enabled(id)};
  assert.equal(app.worldJobAgain(), false, 'The Duel refused a talk job while its story flag was off.');
  assert.equal(app.duel.state.arena, arena);
  assert.equal(app.runId, runId);
  assert.equal(app.profile, working);
  assert.equal(app.profileSaved, false);
  assert.equal(localStorage.getItem(PLAYERS_KEY), savedBytes);
  app.duel.featureFlags = flags;
  let seenProfile;
  app.duel.onChange((_state, event) => { if (event.arenaLoaded) seenProfile = app.profile; });
  assert(app.worldJobAgain());
  assert.equal(app.profile.credits, profileOf(localStorage).credits);
  assert.equal(seenProfile, app.profile, 'The accepted career is in place before the synchronous load event.');
  assert.equal(localStorage.getItem(PLAYERS_KEY), savedBytes);
}

// Black-box starts for the earlier failed-mission paths the card promised to cover.
// An opening and the entire accepted career must survive each different result path.
for (const [jobId, points, start] of [
  ['story-night-2', false, app => app.startNight2()],
  ['gas-run-long', false, app => app.gasRun('long')],
  ['everburn-get-out-and-walk', false, app => app.everburnStep('get-out-and-walk')],
  ['open-roam', false, app => app.startOpenRoam()],
  ['town-drive', true, app => app.startTownDrive(createTown(67, 'Failure fixture'))],
  ['everburn-get-out-and-walk', true, app => app.everburnStep('get-out-and-walk')],
]) {
  const flags = {enabled: id => on.enabled(id) || id === 'save-points' && points ||
    ['people-harm', 'story-everburn', 'scablands-runs', 'wasteland-town'].includes(id)};
  const fixture = loadFixture('27-story-save-point.json');
  fixture[PLAYERS_KEY].players[0].profile.story.ember = {read: true, jobs: jobId === 'gas-run-long' ? [...EMBER_JOBS] : [EMBER_JOBS[0]]};
  const app = appAtYard(fixture, flags);
  assert(await start(app), jobId + ' starts with save-points ' + points);
  const started = runningJob(app), {state, course} = app.duel;
  assert.equal(started.definition.kind === 'town-drive' ? 'town-drive' : started.definition.id, jobId);
  const openingAt = state.onFoot ? {...state.fighter} : course.worldAt(state.s, state.lateral);
  const before = localStorage.getItem(PLAYERS_KEY);
  started.tinTownExile = {version: 1, gateClosed: true, amends: [{personId: 'tin-cook', deliveredKg: 400}]};
  if (started.night2) started.night2.ledger.marks.push('unsaved-night-2');
  if (started.open) started.open.world.open.car.dirt = .72;
  failCurrentMission(app);
  assert(await app.worldJobAgain(), jobId + ' restarts with save-points ' + points);
  const resumed = runningJob(app), next = app.duel.state;
  assert.equal(resumed.tinTownExile, null);
  assert.equal(resumed.peopleHarm, null);
  assert(!resumed.night2?.ledger.marks.includes('unsaved-night-2'));
  assert.notEqual(resumed.open?.world.open.car.dirt, .72);
  assert.equal(localStorage.getItem(PLAYERS_KEY), before);
  const at = next.onFoot ? next.fighter : app.duel.course.worldAt(next.s, next.lateral);
  const expected = points ? savedRoamPoint(savedOpenRecord(profileOf(localStorage)), flags).footStart : openingAt;
  assert(Math.hypot(at.x - expected.x, at.z - expected.z) < 1.5, jobId + ' starts where the accepted save puts the player');
  if (points) assert.equal(resumed.savePointVisit.id, 'glasshouse');
  else assert.equal(resumed.definition.id, started.definition.id);
}

// One memory-only career follows the exile from the ordinary impact event through real hauling.
{
  const flags = {enabled: id => on.enabled(id) || ['people-harm', 'story-everburn', 'scablands-runs'].includes(id)};
  const app = appAtYard(loadFixture('27-story-save-point.json'), flags);
  const before = localStorage.getItem(PLAYERS_KEY);
  assert.equal(savedOpenRecord(app.profile).tinTownExile, undefined);
  assert(app.startOpenRoam());
  const {duel} = app, {state} = duel;
  const job = runningJob(app);
  assert.equal(job.tinTownExile, null, 'an older save starts with the gate open');
  state.countdown = 0;
  const tick = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) duel.step(dt); };
  tick(3);
  let at = 0;
  const kill = id => {
    for (let i = 0; i < 3; i++) {
      const person = job.storyPeople.find(actor => actor.id === id);
      assert(person, id + ' is a live resident until the killing');
      duel.emit({personInjured: {personId: id, cause: 'blast', item: 'rpg', damage: 40,
        at: ++at, position: person.position}});
      tick();
    }
  };
  kill('tin-cook');
  assert.equal(localStorage.getItem(PLAYERS_KEY), before, 'the first harm is still unbanked');
  kill('tin-porter');
  await Promise.resolve();
  assert.equal(runningJob(app), job, 'open roaming stays in the same world when the player is ejected');
  assert(state.onFoot && !insideTinTown(state.fighter));
  assert(Math.hypot(state.fighter.x - EXILE_CAMP.footStart.x, state.fighter.z - EXILE_CAMP.footStart.z) < 1);
  const kept = savedOpenRecord(profileOf(localStorage));
  assert.equal(kept.savePointId, EXILE_CAMP.id);
  assert.equal(kept.peopleHarm.killings, 2);
  assert.deepEqual(kept.tinTownExile.amends, ['tin-cook', 'tin-porter'].map(personId => ({personId, deliveredKg: 0})));
  assert.equal(kept.tinTownExile.gateClosed, true);

  const standAt = (point, yaw = 0) => {
    const near = duel.course.nearest(point.x, point.z);
    Object.assign(state.fighter, {x: point.x, y: point.y, z: point.z, s: near.s, lateral: near.lateral, yaw,
      groundY: point.y, airHeight: 0, verticalSpeed: 0, speed: 0});
    state.onFoot = true;
  };
  for (const {id, from, to} of EXILE_OPENINGS) {
    const heading = Math.atan2(to.x - from.x, to.z - from.z);
    const hit = job.solidGrid.near(from.x, from.z, to.x, to.z, 4).some(solid =>
      solid.id.startsWith('exile-') && sweepObstacle(from, to, solid, heading));
    assert(hit, id + ' catches a car at the physical closure');
    standAt(from, heading);
    for (let i = 0; i < 450; i++) stepFighter(duel.course, state, state.fighter, {forward: true, sprint: true});
    assert(!insideTinTown(state.fighter), id + ' catches a sprinting walker');
  }

  standAt(EXILE_CAMP.flatbed);
  duel.setInput({interact: true});
  tick(3);
  duel.setInput({interact: false});
  assert.equal(job.vehicle.id, 'flatbed', 'the normal use control borrows the camp vehicle');
  const placeDrive = ({x, y, z}, mph = 0) => {
    const near = duel.course.nearest(x, z);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral,
      groundHeight: y, prevGroundHeight: y, speedMph: mph, pushVelocity: 0, airHeight: 0, verticalSpeed: 0});
    state.onFoot = false;
  };
  const haul = (material, seconds) => {
    const {position} = EXILE_PILES[material];
    assert.equal(currentAmends(job.tinTownExile).material, material);
    placeDrive(position);
    tick(1);
    tick(Math.ceil(seconds * 4), .25);
    assert(job.vehicle.loadKg > 0);
    placeDrive(position, 5);
    tick(2);
    placeDrive(EXILE_GATE_DROP.position);
    tick(2);
    tick(40, .25);
    assert.equal(job.vehicle.loadKg, 0, 'unload removes the matching weight from the actual truck');
  };
  haul('steel', 3.25);
  const short = job.tinTownExile.amends[0].deliveredKg;
  assert(short > 0 && short < 2000);
  assert.equal(job.tinTownExile.amends[1].deliveredKg, 0);
  haul('steel', 24);
  assert.equal(job.tinTownExile.amends[0].deliveredKg, 2000);
  haul('timber', 15);
  assert.equal(job.tinTownExile.gateClosed, false);
  assert.equal(job.tinTownExile.amends[1].deliveredKg, 2000);
  tick(8, .25);
  assert.equal(job.tinTownGateProgress, 1);
  const mainGate = EXILE_OPENINGS[0];
  const leaves = job.solidGrid.near(mainGate.from.x, mainGate.from.z, mainGate.to.x, mainGate.to.z, 8)
    .filter(solid => solid.id.startsWith('exile-gate-leaf-'));
  assert.equal(leaves.length, 2);
  assert(!leaves.some(solid => sweepObstacle(mainGate.from, mainGate.to, solid, Math.PI)));
  assert(!job.solidGrid.near(5904, 0, 5922, 0, 2).some(row => row.id.startsWith('exile-')));
  placeDrive(EXILE_GATE_DROP.position);
  kill('tin-child');
  await Promise.resolve();
  assert.equal(job.tinTownExile.gateClosed, true);
  assert.equal(currentAmends(job.tinTownExile).personId, 'tin-child');
  assert.equal(currentAmends(job.tinTownExile).material, 'steel');
  assert.equal(savedOpenRecord(profileOf(localStorage)).peopleHarm.killings, 3);
  assert.equal(app.courseAccessMessage === EXILE_REFUSAL, false, 'roaming did not refuse the player');
  assert(!app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: {id: 'story-night-1'}}));
  assert.equal(app.courseAccessMessage, EXILE_REFUSAL);
}

// A chapter has no open save boundary of its own. The new camp may keep the deaths
// only if the outgoing owner's accepted open record is still current.
for (const interrupt of ['quota', 'same-owner-save', 'working-career']) {
  const flags = {enabled: id => on.enabled(id) || id === 'people-harm'};
  const app = appAtYard(loadFixture('27-story-save-point.json'), flags), {duel} = app;
  assert(app.startNight2());
  const chapter = runningJob(app), oldArena = duel.state.arena;
  const before = localStorage.getItem(PLAYERS_KEY), keptLedger = savedLedger(app.profile);
  {
    const {state} = duel;
    state.countdown = 0;
    for (let i = 0; i < 4; i++) duel.step(1 / 60);
    chapter.night2.ledger.marks.push('discarded-chapter-choice');
    let seconds = 0;
    for (const id of ['tin-cook', 'tin-porter']) {
      const actor = chapter.storyPeople.find(person => person.id === id);
      assert(actor, 'the authored chapter has ' + id);
      for (let i = 0; i < 3; i++) {
        duel.emit({personInjured: {personId: id, cause: 'blast', item: 'rpg', damage: 40,
          at: ++seconds, position: actor.position}});
        duel.step(1 / 60);
      }
    }
  }
  if (interrupt === 'same-owner-save') {
    const players = loadPlayers(localStorage), {id, profile} = activePlayer(players);
    const open = {...savedOpenRecord(profile), peopleHarm: {version: 1, killings: 0, warned: false,
      people: {finch: {kind: 'main', health: 80, night: keptLedger.night}}}};
    const newer = {...profile, story: {...profile.story, open}};
    assert(savePlayers(replacePlayerProfile(players, id, newer), localStorage));
    const newerBytes = localStorage.getItem(PLAYERS_KEY);
    await Promise.resolve();
    assert.equal(duel.state.arena, oldArena, 'a stale chapter does not seed a fresh camp with old harm');
    assert.equal(duel.state.arena.result.reason, 'job-quit', 'the stale chapter still ends unfinished');
    assert(!insideTinTown(duel.state.fighter));
    assert.equal(localStorage.getItem(PLAYERS_KEY), newerBytes);
    assert.equal(savedOpenRecord(profileOf(localStorage)).peopleHarm.people.finch.health, 80);
    continue;
  }
  const write = localStorage.setItem;
  let working;
  localStorage.setItem = () => { throw Error('Fixture quota refusal'); };
  try {
    if (interrupt === 'working-career') {
      app.profile = {...app.profile, credits: app.profile.credits + 50};
      assert(!app._saveProfile());
      working = app.profile;
    }
    await Promise.resolve();
  } finally { localStorage.setItem = write; }
  const camp = runningJob(app);
  assert.notEqual(duel.state.arena, oldArena);
  assert.equal(camp.definition.id, 'open-roam');
  assert.equal(camp.savePointVisit.saved, false);
  assert(!insideTinTown(duel.state.fighter));
  assert.equal(localStorage.getItem(PLAYERS_KEY), before);
  assert.deepEqual(camp.open.world.ledger, keptLedger);
  assert(!camp.open.world.ledger.marks.includes('discarded-chapter-choice'));
  assert.equal(camp.peopleHarm.killings, 2);
  if (working) {
    assert.equal(app.profile, working);
    assert.equal(app.profileSaved, false);
    continue;
  }
  app.advance(2.2);
  assert.equal(camp.savePointVisit.saved, true);
  const accepted = profileOf(localStorage);
  assert.equal(savedOpenRecord(accepted).savePointId, EXILE_CAMP.id);
  assert.equal(savedOpenRecord(accepted).peopleHarm.killings, 2);
  assert.equal(savedOpenRecord(accepted).tinTownExile.gateClosed, true);
  const after = savedLedger(accepted);
  assert.equal(after.night, keptLedger.night);
  assert.deepEqual(after.stocks, keptLedger.stocks);
  assert.deepEqual(after.words, keptLedger.words);
  assert(!after.marks.includes('discarded-chapter-choice'));
}

// A final dialogue press and a lethal impact can arrive in one real simulation tick.
{
  const flags = {enabled: id => on.enabled(id) || id === 'people-harm'};
  const fixture = loadFixture('27-story-save-point.json');
  const profile = fixture[PLAYERS_KEY].players[0].profile;
  profile.story.ledger = {...profile.story.ledger, night: 2, history: []};
  const app = appAtYard(fixture, flags), {duel} = app;
  assert(app.startNight2());
  const {state} = duel, job = runningJob(app);
  const step = () => duel.step(1 / 60);
  state.countdown = 0;
  step(); step();
  job.job.stepIndex = job.job.steps.findIndex(row => row.id === 'close');
  job.job.stepState = {};
  enterNight2Step(job, state.fighter, {fighter: state.fighter});
  step();
  let at = 0;
  const hit = (id, damage) => {
    const actor = job.storyPeople.find(person => person.id === id);
    assert(actor);
    duel.emit({personInjured: {personId: id, cause: 'blast', item: 'rpg', damage,
      at: ++at, position: actor.position}});
  };
  hit('tin-cook', 100);
  hit('tin-porter', 80);
  step();
  const last = job.job.steps[job.job.stepIndex].scene.lines.length - 1;
  const advance = () => assert(duel.talkInput({type: 'advance'}, job.job.stepState.screen));
  for (let i = 0; i < 10 && job.job.stepState.talk.index < last; i++) { advance(); step(); }
  assert.equal(job.job.stepState.talk.index, last);
  const before = localStorage.getItem(PLAYERS_KEY);
  advance();
  hit('tin-porter', 40);
  step();
  assert(!job.night2.completed && !state.arena.result);
  assert.equal(localStorage.getItem(PLAYERS_KEY), before, 'the chapter did not save before ejection');
  await Promise.resolve();
  assert.equal(runningJob(app).definition.id, 'open-roam');
  const saved = profileOf(localStorage);
  assert.equal(savedLedger(saved).night, 2);
  assert.equal(savedOpenRecord(saved).savePointId, EXILE_CAMP.id);
  assert.equal(savedOpenRecord(saved).peopleHarm.killings, 2);
}

// A corrupted optional debt cannot hide the previous career or settle a different household.
{
  const base = profileOf(memoryStorage(newFixture));
  const start = worldForProfile(base), night = start.ledger.night;
  const people = {'tin-cook': {kind: 'resident', health: 0, night}, 'tin-porter': {kind: 'resident', health: 0, night}};
  const peopleHarm = {version: 1, people, killings: 2, warned: true};
  const good = {version: 1, gateClosed: true, amends: [
    {personId: 'tin-cook', deliveredKg: 630}, {personId: 'tin-porter', deliveredKg: 0}]};
  const record = {...start.open, peopleHarm, tinTownExile: good};
  const owner = {...base, story: {...base.story, open: record}};
  assert.equal(savedOpenRecord(owner), record);
  const firstOnly = {...record, peopleHarm: {...peopleHarm, killings: 1, people: {'tin-cook': people['tin-cook']}},
    tinTownExile: {...good, amends: good.amends.slice(0, 1)}};
  const invalid = {...owner, story: {...owner.story, open: firstOnly}};
  assert.equal(savedOpenRecord(invalid).tinTownExile, undefined, 'a first death cannot create a camp');
  assert.equal(settleOpenWorld(owner, {...start, open: firstOnly}).profile, owner);
  for (const amends of [
    [{personId: 'tin-child', deliveredKg: 0}],
    [{personId: 'tin-cook', deliveredKg: 8000}],
    [{personId: 'tin-cook', deliveredKg: 1}, {personId: 'tin-cook', deliveredKg: 1}],
    [{personId: 'tin-cook', deliveredKg: 1}, {personId: 'tin-porter', deliveredKg: 1}],
  ]) {
    const bad = {...record, tinTownExile: {...good, amends}};
    const malformed = {...owner, story: {...owner.story, open: bad}};
    assert.deepEqual(savedOpenRecord(malformed), {...start.open, peopleHarm});
    assert.equal(settleOpenWorld(owner, {...start, open: bad}).profile, owner);
  }
}

function tellNight2(app, extraQuestion = false) {
  assert(app.startNight2());
  const duel = app.duel, worldJob = runningJob(app);
  assert.equal(worldJob.night2.ledger.stocks.embers, 6);
  assert.equal(worldJob.night2.ledger.stocks.gas, 3);
  assert.equal(worldJob.night2.ledger.words.glasshouse, 'Friendly');
  duel.state.countdown = 0;
  const step = () => duel.step(1 / 60);
  const stage = () => worldJob.job.steps[worldJob.job.stepIndex]?.id;
  const screen = () => worldJob.job.stepState.screen;
  const turn = action => { assert(duel.talkInput(action, screen())); step(); };
  const until = condition => {
    for (let i = 0; i < 30 && !condition(); i++) {
      if (!screen()) step();
      else turn({type: 'advance'});
    }
    assert(condition(), 'Night 2 did not reach the next scene');
  };
  const say = words => {
    until(() => screen()?.phase === 'options');
    const index = screen().options.findIndex(option => option.words === words);
    assert(index >= 0, words);
    turn({type: 'select', index});
  };
  until(() => stage() === 'walk-to-gate');
  const {x, y, z} = sites.gateTalk.position;
  Object.assign(duel.state.fighter, duel.course.nearest(x, z), {x, y, z, groundY: y, speed: 0});
  step();
  step();
  assert.equal(stage(), 'gate');
  if (extraQuestion) say(NIGHT_2_QUESTIONS[1].words);
  say(NIGHT_2_CHOICES[0].words);
  until(() => stage() === 'salt');
  until(() => duel.state.status === 'arena_result');
  return duel.state.arena.result;
}

// Roam, leave from pause, retry, reload, bank Night 2, and replace its
// telling. A different question changes the telling without losing roam.
{
  const app = appAtYard(oldFixture);
  let seed = 1;
  while (namedThrow(createLedger(night2Opening(seed)), 'night-2/dace-steals', .5)) seed++;
  app.seed = seed;
  assert(app.startOpenRoam());
  const world = runningJob(app).open.world;
  assert.equal(world.ledger.night, 2);
  assert.equal(world.ledger.stocks.embers, 4);
  assert.equal(world.ledger.stocks.gas, 0);
  assert.equal(savedLedger(profileOf(localStorage)), null, 'entering roam is read only');
  chooseInOpen(app, 'test/help-before-night', [
    {type: 'find', site: 'glasshouse'}, {type: 'word', person: 'glasshouse', set: 'Friendly'},
    {type: 'met', person: 'glasshouse', text: 'You found the Glasshouse before dark.'},
    {type: 'stock', stock: 'embers', by: 2}, {type: 'stock', stock: 'gas', by: 3},
    {type: 'roadWord', by: 1}, {type: 'scrap', by: -8},
  ]);
  app.duel.state.armor = 57;
  app.togglePause();
  assert(app.worldJobAgain());
  assert.equal(runningJob(app).open.world.scrap, 892);
  assert.equal(app.duel.state.armor, 57);
  assert.equal(runningJob(app).open.world.open.car.armour, 57);
  assert(app.leaveWorldJob());
  assert(app.returnToYard());
  app.advance(8);
  const beforeNight = profileOf(localStorage);
  assert.deepEqual(beforeNight.world.found, ['glasshouse']);
  assert.equal(savedLedger(beforeNight).night, 2);
  const first = tellNight2(app);
  assert(first.settlementSaved, first.night2SaveIssue);
  const banked = profileOf(localStorage);
  assert.equal(banked.wasteland.scrap, 902, 'one salt payment');
  assert.equal(savedLedger(banked).night, 3);
  assert.equal(savedLedger(banked).stocks.embers, 4, 'home stock reflects roaming, the gift and the bank');
  const beforeChapter = savedLedger(beforeNight).history;
  assert.deepEqual(savedLedger(banked).history.slice(0, beforeChapter.length), beforeChapter);
  assert(app.night2Continue());
  assert(app.isYardHomeActive());

  app.seed = seed + 1000;
  const second = tellNight2(app, true);
  assert(second.night2Replay?.differences.some(change => change.slot === 'marks' && change.key === 'know-south-ford'));
  assert.deepEqual(profileOf(localStorage), banked, 'comparison itself is read only');
  assert(app.chooseNight2Replay('review'));
  assert(app.chooseNight2Replay('replace'));
  const replayed = profileOf(localStorage);
  const ledger = savedLedger(replayed);
  assert.equal(ledger.seed, seed);
  assert.equal(ledger.night, 3);
  assert.equal(ledger.stocks.embers, 4);
  assert.equal(ledger.stocks.gas, 3);
  assert.equal(ledger.roadWord, 2);
  assert.deepEqual(ledger.history.slice(0, beforeChapter.length), beforeChapter);
  assert(ledger.marks.includes('know-south-ford'));
  assert.deepEqual(replayed.story.open, beforeNight.story.open);
  assert.equal(replayed.wasteland.scrap, 902, 'keeping a replay cannot pay again');
}

// A mission begun in the open writes on a real finish. A pause exit from
// the same definition is a loss and writes nothing.
for (const complete of [false, true]) {
  const app = appAtYard(newFixture);
  const job = {id: 'open-test/mission', seed: app.seed, open: {world: worldForProfile(app.profile, app.seed)},
    steps: [{kind: 'reach', place: sites.car, radius: 20_000}]};
  assert(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job}));
  chooseInOpen(app, 'test/mission-effects', [{type: 'scrap', by: 11}, {type: 'find', site: 'radio-hill'}]);
  const before = localStorage.getItem(PLAYERS_KEY);
  if (complete) {
    app.advance(4);
    assert.equal(app.duel.state.arena.result.reason, 'job-complete');
    const kept = profileOf(localStorage);
    assert.equal(kept.wasteland.scrap, 151);
    assert.deepEqual(kept.story.open.found, ['glasshouse', 'radio-hill']);
    const state = app.duel.state;
    app._settleArenaResult({result: state.arena.result}, state);
    assert.deepEqual(profileOf(localStorage), kept, 'duplicate result does not award scrap again');
  } else {
    assert(app.leaveWorldJob());
    assert.equal(app.duel.state.arena.result.reason, 'job-quit');
    assert.equal(localStorage.getItem(PLAYERS_KEY), before);
  }
}

// A rejected storage write leaves the old record and wallet intact. Retrying
// the same exit saves the result once before starting a fresh roam.
{
  const app = appAtYard(newFixture);
  assert(app.startOpenRoam());
  chooseInOpen(app, 'test/failed-write', [{type: 'scrap', by: -6}, {type: 'dirt', to: 0}]);
  const store = localStorage, before = store.getItem(PLAYERS_KEY);
  globalThis.localStorage = {...store, setItem() { throw new Error('Storage is temporarily unavailable.'); }};
  assert(app.leaveWorldJob());
  assert.equal(app.duel.state.arena.result.settlementSaved, false);
  assert.equal(store.getItem(PLAYERS_KEY), before);
  assert.equal(app.worldJobAgain(), false);
  globalThis.localStorage = store;
  assert(app.worldJobAgain());
  assert.equal(runningJob(app).open.world.scrap, 134);
  assert.equal(runningJob(app).open.world.open.car.dirt, 0);

  chooseInOpen(app, 'test/switch-off-at-exit', [{type: 'scrap', by: 20}]);
  const kept = store.getItem(PLAYERS_KEY);
  app.duel.featureFlags = off;
  assert(app.leaveWorldJob());
  assert.equal(store.getItem(PLAYERS_KEY), kept, 'switch-off settlement writes nothing');
}

// Another session can switch the active player while a job is open. A
// finishing job may never switch that player back or write either profile.
{
  const app = appAtYard(oldFixture);
  assert(app.startOpenRoam());
  chooseInOpen(app, 'test/changed-active-player', [{type: 'scrap', by: -5}]);
  assert(savePlayers(selectPlayer(loadPlayers(localStorage), 'water-old'), localStorage));
  const before = localStorage.getItem(PLAYERS_KEY);
  assert(app.leaveWorldJob());
  assert.equal(app.duel.state.arena.result.settlementSaved, false);
  assert.equal(app.worldJobAgain(), false);
  assert.equal(localStorage.getItem(PLAYERS_KEY), before);
}

console.log('Open state: fixture compatibility, settlements, restart, spending and shared Night 2 replay passed.');

// Merge of 25 November: a saved ledger whose history cannot be told again starts Night 2 afresh and does not throw.
{
  const {night2Job: job, night2Opening: opening} = await import('../src/world/jobs/night-2.js');
  const {createLedger: fresh} = await import('../src/story/ledger.js');
  const damaged = {...fresh({...opening(5), night: 3}), history: [
    {type: 'stock', key: 'embers', fact: 'stock', choiceId: 'night-2/start-after-roam', night: 2},
    {type: 'night', key: 'night', before: 2, choiceId: 'bank/2', night: 2}]};
  job(5, {saved: damaged});
}
