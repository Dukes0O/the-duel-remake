// SAVE-COPY-FILES part 2: the one-time rebuild of the two careers the browser lost. Memory storage only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCareerCopy} from '../src/career-copy.js';
import {GRANT_MARKER_KEY, grantCareer} from '../src/career-grant-2026-11-16.js';
import {buyableCourses, HELI_LESSONS, HELI_VERSION, rebuildCareers, rebuildNoticeText, REBUILD_MARKER_KEY, REBUILT_CARS}
  from '../src/career-rebuild-2026-12-05.js';
import {parseCareerExport} from '../src/career-backup.js';
import {CARS} from '../src/config.js';
import {isCourseUnlocked} from '../src/course-access.js';
import {HELI_LESSONS as SAVED_LESSONS, HELI_SAVE_VERSION, heliOf} from '../src/heli/heli-save.js';
import {medalTotals} from '../src/medals.js';
import {rankForXp} from '../src/notoriety.js';
import {PLAYERS_KEY, UPGRADE_TYPES, createProfile, isCarUnlocked, loadPlayers} from '../src/progression.js';
import {waterChapter, waterOf} from '../src/story/water-save.js';
import {ARMOR_KITS, ownsArmorKit} from '../src/armor-kits.js';
import {getProfileWeapons} from '../src/weapon-upgrades.js';
import {budgetCareer, memoryStorage} from './fixtures/career-copy.mjs';

let passes = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}
function memoryBackups() {
  const records = new Map();
  return {records, async save(record) { records.set(record.id, structuredClone(record)); },
    async load(id) { return structuredClone(records.get(id)); }};
}
const rebuild = (storage, backups = memoryBackups()) => rebuildCareers({storage, backupStore: backups});
const players = storage => loadPlayers(storage).players;
const byName = (storage, name) => players(storage).find(player => player.name === name)?.profile;
const registry = (...rows) => JSON.stringify({version: 2, activePlayerId: rows[0].id, players: rows});

function common(profile, name) {
  assert.equal(profile.credits, 40_000, name);
  assert.equal(profile.wasteland.scrap, 30_000, name);
  assert.equal(profile.wasteland.discoveredGate, true, name);
  for (const car of REBUILT_CARS) assert.ok(isCarUnlocked(profile, car), name + ' ' + car);
  for (const car of profile.unlockedCars) {
    assert.deepEqual(Object.values(profile.upgrades[car]), Object.keys(UPGRADE_TYPES).map(() => 3), name + ' ' + car);
  }
  for (const course of buyableCourses()) assert.ok(isCourseUnlocked(profile, course), name + ' ' + course);
  assert.deepEqual(Object.values(heliOf(profile).lessons), [true, true, true, true], name);
}

await test('the ten cars are the eight a new career can buy, the Enzo and the Koenigsegg', async () => {
  assert.equal(REBUILT_CARS.length, 10);
  assert.deepEqual(REBUILT_CARS.slice(8), ['ferrari_enzo', 'koenigsegg_jesko']);
  assert.ok(REBUILT_CARS.slice(0, 8).every(car => !CARS[car].unlockRequirement));
});

await test('an empty career gets exactly the two players, as described', async () => {
  const storage = memoryStorage(), backups = memoryBackups();
  const result = await rebuild(storage, backups);
  assert.equal(result.rebuilt, true);
  assert.equal(backups.records.size, 1, 'a copy of the career was saved first');
  assert.deepEqual(players(storage).map(player => player.name), ['SpikeyFerns', 'dukes00']);
  assert.deepEqual(players(storage).map(player => player.id), ['player-spikey-ferns', 'player-dukes00']);

  const gratian = byName(storage, 'SpikeyFerns'), kyle = byName(storage, 'dukes00');
  common(gratian, 'SpikeyFerns');
  common(kyle, 'dukes00');
  assert.equal(gratian.wasteland.rank, 12);
  assert.equal(rankForXp(gratian.wasteland.xp), 12);
  assert.equal(rankForXp(gratian.wasteland.xp - 1), 11);
  assert.equal(kyle.wasteland.rank, 10);
  assert.equal(rankForXp(kyle.wasteland.xp - 1), 9);

  // The Water Road: finished for one, six of nine fights for the other.
  assert.equal(waterChapter(gratian), 10);
  assert.equal(waterOf(gratian).end, true);
  assert.equal(waterChapter(kyle), 7);
  assert.notEqual(waterOf(kyle).end, true);
  assert.deepEqual(Object.entries(kyle.wasteland.territories).filter(([, item]) => item.claimed).map(([id]) => id),
    ['sal', 'dustmonger', 'mirage', 'gunn', 'kettle', 'vultures']);
  assert.notEqual(kyle.wasteland.warlords.tollkeeper.defeated, true);

  // Every weapon but the town's, at level 3, and every armour kit on every car owned.
  const weapons = getProfileWeapons(gratian);
  assert.equal(weapons.unlocked.length, 15);
  assert.ok(!weapons.unlocked.includes('water'));
  assert.ok(weapons.unlocked.every(id => weapons.levels[id] === 3));
  for (const car of gratian.unlockedCars) {
    for (const kit of [...Object.keys(ARMOR_KITS), 'side-saws', 'turret-look', 'chrome-crown']) {
      assert.ok(ownsArmorKit(gratian, car, kit), car + ' ' + kit);
    }
    assert.equal(gratian.wasteland.kits[car].equipped, 'warlord');
  }

  assert.deepEqual(gratian.deep.raised, ['sirena-badge', 'sirena-steering-wheel', 'sirena-wheel', 'sirena-bonnet',
    'sirena-door', 'sirena-car']);
  assert.deepEqual(gratian.deep.logged, ['crab', 'whale', 'otter', 'silver-school', 'turtle', 'ray']);
  assert.equal(gratian.deep.kit && gratian.deep.sonar, true);
  assert.equal(kyle.deep, undefined, 'nothing about the Deep was said for dukes00');

  // Half of the sixty medal boxes of the ten cars, all three colours, the first cars first.
  for (const profile of [gratian, kyle]) {
    assert.deepEqual(medalTotals(profile), {medals: 30, gold: 5});
    const sum = level => REBUILT_CARS.reduce((total, car) =>
      total + profile.medals.cars[car].duel[level] + profile.medals.cars[car].grandprix[level], 0);
    assert.deepEqual([sum(0), sum(1), sum(2)], [15, 10, 5]);
    assert.deepEqual(profile.medals.cars.falcone_f42, {duel: [1, 1, 1], grandprix: [1, 1, 1]});
    assert.deepEqual(profile.medals.cars.ferrari_enzo, {duel: [1, 0, 0], grandprix: [0, 0, 0]});
    // The game's own medal rule gives the McLaren (12 medals); the Bugatti stays one gold short.
    assert.ok(isCarUnlocked(profile, 'mclaren_f1'));
    assert.ok(!isCarUnlocked(profile, 'bugatti_bolide'));
  }
  assert.equal(rebuildNoticeText(result), 'The careers of SpikeyFerns and dukes00 were rebuilt. Choose your player in the menu.');
});

await test('it runs once, and the 16 November scrap is not added on top', async () => {
  const storage = memoryStorage(), backups = memoryBackups();
  await rebuild(storage, backups);
  assert.equal(storage.getItem(REBUILD_MARKER_KEY), 'rebuilt');
  const saved = storage.getItem(PLAYERS_KEY);
  assert.deepEqual(await rebuild(storage, backups), {rebuilt: false, reason: 'done-before'});
  assert.equal((await grantCareer({storage, backupStore: backups})).granted, false);
  assert.equal(storage.getItem(GRANT_MARKER_KEY), 'rebuilt');
  assert.equal(storage.getItem(PLAYERS_KEY), saved);
});

await test('a player who is there is updated, not doubled, and everyone else is left as they were', async () => {
  const mine = {...createProfile(), credits: 12, unlockedCars: ['falcone_f42', 'bugatti_bolide'],
    deep: {logged: ['octopus']}, wasteland: {...createProfile().wasteland, scrap: 7,
      warlords: {sal: {defeated: true, wins: 4, losses: 1}}}};
  const storage = memoryStorage({[PLAYERS_KEY]: registry(
    {id: 'abc', name: 'Spikey Ferns', profile: mine},
    {id: 'player-dukes00', name: 'Dukes00', profile: createProfile()},
    {id: 'player-1', name: 'Player 1', profile: {...createProfile(), credits: 5}})});
  const before = JSON.stringify(byName(storage, 'Player 1'));
  await rebuild(storage);
  assert.deepEqual(players(storage).map(player => [player.id, player.name]),
    [['abc', 'SpikeyFerns'], ['player-dukes00', 'dukes00'], ['player-1', 'Player 1']]);
  assert.equal(loadPlayers(storage).activePlayerId, 'abc');
  assert.equal(JSON.stringify(byName(storage, 'Player 1')), before);
  const gratian = byName(storage, 'SpikeyFerns');
  assert.equal(gratian.credits, 40_000);
  assert.ok(isCarUnlocked(gratian, 'bugatti_bolide'), 'a car already earned stays');
  assert.deepEqual(gratian.wasteland.warlords.sal, {defeated: true, wins: 4, losses: 1}, 'a win already saved is not repeated');
  assert.equal(gratian.deep.logged[0], 'octopus');
});

await test('a higher figure already saved is never lowered', async () => {
  const rich = {...createProfile(), credits: 250_000, wasteland: {...createProfile().wasteland, xp: 60_000, scrap: 90_000}};
  const storage = memoryStorage({[PLAYERS_KEY]: registry({id: 'x', name: 'dukes00', profile: rich})});
  await rebuild(storage);
  const kyle = byName(storage, 'dukes00');
  assert.deepEqual([kyle.credits, kyle.wasteland.scrap, kyle.wasteland.xp], [250_000, 90_000, 60_000]);
  assert.equal(kyle.wasteland.rank, rankForXp(60_000));
  assert.ok(kyle.wasteland.rank > 10);
});

await test('a failed first write of a mark is tried once more', async () => {
  const storage = memoryStorage();
  const write = storage.setItem.bind(storage);
  let refused = 0;
  storage.setItem = (key, value) => { if (key === REBUILD_MARKER_KEY && refused++ === 0) throw new Error('quota'); write(key, value); };
  await rebuild(storage);
  assert.equal(storage.getItem(REBUILD_MARKER_KEY), 'rebuilt');
});

await test('a failure leaves the career as it was and tries again next start', async () => {
  const start = registry({id: 'player-1', name: 'Player 1', profile: createProfile()});
  const refusedBackup = {async save() { throw new Error('no room'); }, async load() {}};
  const storage = memoryStorage({[PLAYERS_KEY]: start});
  const before = storage.dump();
  await assert.rejects(rebuildCareers({storage, backupStore: refusedBackup}));
  assert.deepEqual(storage.dump(), before);

  const full = memoryStorage({[PLAYERS_KEY]: start});
  const write = full.setItem.bind(full);
  full.setItem = (key, value) => { if (key === PLAYERS_KEY) throw new Error('quota'); write(key, value); };
  const was = full.dump();
  await assert.rejects(rebuild(full), /could not be saved/);
  assert.deepEqual(full.dump(), was);

  for (const bad of ['{not json', JSON.stringify({version: 3, players: []}),
    registry({id: 'p', name: 'Newer', profile: {version: 9}}),
    registry({id: 'p', name: 'Newer', profile: {...createProfile(), wasteland: {version: 2}}},
      {id: 'player-dukes00', name: 'dukes00', profile: {...createProfile(), wasteland: {version: 2}}})]) {
    const unreadable = memoryStorage({[PLAYERS_KEY]: bad}), backups = memoryBackups();
    await assert.rejects(rebuild(unreadable, backups));
    assert.deepEqual(unreadable.dump(), {[PLAYERS_KEY]: bad});
  }
});

await test('the rebuilt career survives the game\'s own load and goes into a laptop copy', async () => {
  const {storage} = await budgetCareer();
  await rebuild(storage);
  const saved = storage.getItem(PLAYERS_KEY);
  assert.equal(JSON.stringify(loadPlayers(storage)), saved, 'loading changes nothing');
  const copy = parseCareerExport(await createCareerCopy(storage));
  assert.equal(copy.entries[PLAYERS_KEY], saved);
  assert.equal(copy.entries[REBUILD_MARKER_KEY], 'rebuilt', 'loading this copy later does not rebuild again');
});

await test('start-up runs it only in the live game or when the address asks, and copies straight after', async () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if\(copyOn\|\|new URLSearchParams\(location\.search\)\.has\('rebuild-careers'\)\)/);
  assert.match(main, /rebuildCareers\(\{storage:budgetStorage\.storage,backupStore\}\)/);
  assert.match(main, /if\(copyOn&&result\.rebuilt\)void createCareerCopy\(/, 'the copy never holds the game up');
  assert.match(main, /isWriterError=error=>typeof error\?\.code==='string'/, 'a browser error with a number code cannot stop start-up');
  assert.doesNotMatch(main, /error\.code\?\.startsWith/);
  assert.ok(main.indexOf('grantCareer({') < main.indexOf('rebuildCareers({'), 'after the 16 November grant');
  assert.ok(main.indexOf('hasCareerData(budgetStorage.storage)') < main.indexOf('rebuildCareers({'), 'after the copy offer');
});

await test('the rebuild names no helicopter file, and its written-out lessons and version match the helicopter save', async () => {
  const source = readFileSync(new URL('../src/career-rebuild-2026-12-05.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /heli\/heli-[a-z-]+\.js/);
  assert.deepEqual(HELI_LESSONS, SAVED_LESSONS);
  assert.equal(HELI_VERSION, HELI_SAVE_VERSION);
});

console.log(`Career rebuild tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
