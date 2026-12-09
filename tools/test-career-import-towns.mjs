// CAREER-IMPORT-TOWNS: a career file from the Players menu holds the towns, and loading it, or a laptop copy,
// brings them back. Memory-only storage and made-up careers.
import assert from 'node:assert/strict';
import * as budget from '../src/career-budget.js';
import {parseCareerExport, TOWN_POINTER_KEY} from '../src/career-backup.js';
import {createCareerCopy} from '../src/career-copy.js';
import {PLAYERS_KEY} from '../src/progression.js';
import {budgetCareer, memoryTownStore, playersValue, townCareer, town, PRIMARY} from './fixtures/career-copy.mjs';

let passes = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}

const source = await townCareer(['File Driver']);
const file = await createCareerCopy(source.storage, {townStore: source.towns});
const held = {...town, tick: 5n};

// A career with its own town: the same id as the file's town, or another one.
async function careerWithTown(id = town.id) {
  const career = await budgetCareer({[PLAYERS_KEY]: playersValue(['Held Driver']),
    [TOWN_POINTER_KEY]: JSON.stringify({version: 1, ids: [id]})});
  const towns = memoryTownStore(career.storage);
  await towns.save({...held, id}, 'fixture');
  return {...career, towns};
}
async function emptyCareer() {
  const career = await budgetCareer({[PLAYERS_KEY]: playersValue(['Held Driver'])});
  return {...career, towns: memoryTownStore(career.storage)};
}
const load = (career, text = file, townStore = career.towns) =>
  budget.importBudgetCareer(text, {storage: career.storage, store: career.store, townStore});
const pointer = storage => JSON.parse(storage.getItem(TOWN_POINTER_KEY) ?? 'null');
const townNow = async (towns, id = town.id) => (await towns.load(id)).town;
const recoveryRows = async towns => (await towns.everyRecord()).copies.filter(row => row.recovery);
const names = storage => JSON.parse(storage.getItem(PLAYERS_KEY)).players.map(player => player.name);

await test('a career file holds the towns the career names', async () => {
  const archive = parseCareerExport(file);
  assert.deepEqual(archive.townRecords.map(record => record.id), [town.id]);
  assert.equal(archive.townRecords[0].town.tick, town.tick, 'large town numbers come back as they were');
});

await test('loading the file brings back the career and its town', async () => {
  const career = await emptyCareer();
  await load(career);
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.deepEqual(pointer(career.storage).ids, [town.id]);
  assert.equal((await townNow(career.towns)).tick, town.tick);
  assert.deepEqual(await recoveryRows(career.towns), [], 'nothing is left to be undone');
  // A fresh start of the game reads the same career and town.
  const next = await budget.prepareCareerBudget({physical: career.physical, store: career.store});
  assert.deepEqual(pointer(next.storage).ids, [town.id]);
});

await test('the town the file replaces goes into the backup first', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career);
  assert.equal((await townNow(career.towns)).tick, town.tick);
  const backup = await career.store.load(backupId);
  assert.deepEqual(backup.townRecords.map(record => [record.id, record.town.tick]), [[town.id, 5n]]);
  assert.deepEqual(JSON.parse(backup.entries[TOWN_POINTER_KEY]).ids, [town.id]);
});

await test('a file with no town leaves the held town in the backup and in town storage', async () => {
  const career = await careerWithTown();
  const plain = await createCareerCopy((await budgetCareer({[PLAYERS_KEY]: playersValue(['No Town'])})).storage);
  const {backupId} = await load(career, plain);
  assert.equal(pointer(career.storage), null);
  assert.deepEqual((await career.store.load(backupId)).townRecords.map(record => record.id), [town.id]);
  assert.equal((await career.towns.towns([town.id]))[0].town.tick, 5n, 'nothing was deleted');
});

await test('when the career cannot be written, the held town is put back', async () => {
  for (const id of [town.id, 'town-held-only']) {
    const career = await careerWithTown(id);
    const before = (await career.store.load(PRIMARY));
    const save = career.store.save.bind(career.store);
    let refused = false;
    career.store.save = async value => {
      if (value.id === PRIMARY && !refused) { refused = true; throw new Error('disk full'); }
      return save(value);
    };
    await assert.rejects(load(career), /Import failed; the previous career was restored\. disk full/);
    assert.deepEqual(await career.store.load(PRIMARY), before);
    assert.deepEqual(names(career.storage), ['Held Driver']);
    assert.equal((await townNow(career.towns, id)).tick, 5n);
    if (id !== town.id) assert.equal((await career.towns.towns([town.id]))[0], undefined, 'the file\'s town is gone');
    assert.deepEqual(await recoveryRows(career.towns), []);
    career.storage.setItem('duel_audio_muted', 'true');
  }
});

await test('when a town cannot be written, nothing changes', async () => {
  const career = await careerWithTown();
  const before = await career.store.load(PRIMARY);
  const failing = {...career.towns, install: async () => { throw new Error('town storage is full'); }};
  await assert.rejects(load(career, file, failing), /Import failed; the previous career was restored\. town storage is full/);
  assert.deepEqual(await career.store.load(PRIMARY), before);
  assert.equal((await townNow(career.towns)).tick, 5n);
});

await test('when the held town cannot be read, nothing changes', async () => {
  const career = await careerWithTown();
  const before = career.store.dump();
  const unreadable = {...career.towns, load: async () => { throw new Error('town storage is busy'); }};
  await assert.rejects(load(career, file, unreadable), /town storage is busy/);
  assert.deepEqual(career.store.dump(), before);
  career.storage.setItem('duel_audio_muted', 'true');
});

await test('a tab closed just after the career is written keeps the loaded town', async () => {
  const career = await careerWithTown();
  const closing = {...career.towns, finishInstallRecovery: async () => { throw new Error('tab closed'); }};
  await load(career, file, closing);
  assert.equal((await recoveryRows(career.towns)).length, 1);
  assert.equal((await townNow(career.towns)).tick, town.tick);
});

await test('a file that names a town it does not hold is refused', async () => {
  const career = await careerWithTown();
  const before = career.store.dump();
  const archive = JSON.parse(file);
  delete archive.townRecords;
  await assert.rejects(load(career, JSON.stringify(archive)), /omits its saved towns/);
  assert.deepEqual(career.store.dump(), before);
});

console.log(`Career import town tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
