// CAREER-IMPORT-TOWNS: a career file from the Players menu holds the towns, and loading it, or a laptop copy,
// brings them back. Memory-only storage and made-up careers.
import assert from 'node:assert/strict';
import * as budget from '../src/career-budget.js';
import {parseCareerExport, TOWN_POINTER_KEY} from '../src/career-backup.js';
import {createCareerCopy, createCareerFile} from '../src/career-copy.js';
import {createTownStore, withTownSaveLock} from '../src/town/town-store.js';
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
  const memory = {towns: new Map(), copies: new Map()};
  const towns = createTownStore({memoryOnly: true, memory, storage: career.storage});
  await towns.save({...held, id}, 'fixture');
  return {...career, towns, memory};
}
// The main record is unreadable and the saved copy is good: the game opens the copy.
const damage = career => { career.memory.towns.get(town.id).town = null; };
// The tab closes after the town is written and before the career is.
async function closedTab() {
  const career = await careerWithTown();
  let closed = false;
  for (const name of ['save', 'load']) {
    const real = career.store[name].bind(career.store);
    career.store[name] = async value => { if (closed) throw new Error('tab closed'); return real(value); };
  }
  const closing = {...career.towns, install: async (...args) => { await career.towns.install(...args); closed = true; }};
  await assert.rejects(load(career, file, closing), /tab closed/);
  closed = false;
  const next = await budget.prepareCareerBudget({physical: career.physical, store: career.store});
  const towns = createTownStore({memoryOnly: true, memory: career.memory, storage: next.storage});
  return {...career, storage: next.storage, towns};
}
const ticks = records => records.map(record => [record.id, record.town?.tick]);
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
  assert.deepEqual(await recoveryRows(career.towns), [], 'nothing is left to be undone');
  assert.equal((await townNow(career.towns)).tick, town.tick);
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

await test('a file with no town leaves the held town in the backup, in town storage and in the career', async () => {
  const career = await careerWithTown();
  const plain = await createCareerCopy((await budgetCareer({[PLAYERS_KEY]: playersValue(['No Town'])})).storage);
  const {backupId} = await load(career, plain);
  assert.deepEqual(pointer(career.storage).ids, [town.id], 'CAREER-IMPORT-MENDS: the career still names its town');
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

await test('a file that names a town it does not hold loads, and the held town stays (CAREER-IMPORT-MENDS)', async () => {
  const career = await careerWithTown();
  const archive = JSON.parse(file);
  delete archive.townRecords;
  await load(career, JSON.stringify(archive));
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.deepEqual(pointer(career.storage).ids, [town.id]);
  assert.equal((await townNow(career.towns)).tick, 5n, 'the town the career held is as it was');
});

await test('a damaged town record gives the backup the good copy the game opens', async () => {
  const career = await careerWithTown();
  damage(career);
  const {backupId} = await load(career);
  assert.deepEqual(ticks((await career.store.load(backupId)).townRecords), [[town.id, 5n]]);
});

await test('a damaged town record gives a career file that can be loaded', async () => {
  const career = await careerWithTown();
  damage(career);
  const text = await createCareerCopy(career.storage, {townStore: career.towns});
  assert.deepEqual(ticks(parseCareerExport(text).townRecords), [[town.id, 5n]]);
});

await test('a town with no good copy makes no copy file that could not be loaded', async () => {
  const career = await careerWithTown();
  damage(career);
  career.memory.copies.clear();
  await assert.rejects(createCareerCopy(career.storage, {townStore: career.towns}), /No partial export/);
  const {warning} = await createCareerFile(career.storage, {townStore: career.towns});
  assert.match(warning, /town could not be read/);
});

await test('after a tab closed mid-load, a copy holds the town of the career that stayed', async () => {
  const career = await closedTab();
  assert.deepEqual(names(career.storage), ['Held Driver']);
  const text = await createCareerCopy(career.storage, {townStore: career.towns});
  assert.deepEqual(ticks(parseCareerExport(text).townRecords), [[town.id, 5n]]);
});

await test('after a tab closed mid-load, the next load backs up the town of the career that stayed', async () => {
  const career = await closedTab();
  const {backupId} = await load(career);
  assert.deepEqual(ticks((await career.store.load(backupId)).townRecords), [[town.id, 5n]]);
});

await test('a copy asked for during a load waits, and never undoes the load', async () => {
  const career = await careerWithTown();
  let release, entered;
  const gate = new Promise(resolve => { release = resolve; });
  const written = new Promise(resolve => { entered = resolve; });
  const slow = {...career.towns, install: async (...args) => { await career.towns.install(...args); entered(); await gate; }};
  const loading = load(career, file, slow);
  await written;
  const copying = createCareerCopy(career.storage, {townStore: career.towns}).then(() => '', error => error.message);
  await new Promise(resolve => setTimeout(resolve, 20));
  release();
  await loading;
  assert.match(await copying, /changed during export/);
  assert.equal((await townNow(career.towns)).tick, town.tick);
});

await test('a town save waits until a load has finished', async () => {
  const career = await careerWithTown();
  let release, entered;
  const gate = new Promise(resolve => { release = resolve; });
  const installing = new Promise(resolve => { entered = resolve; });
  const slow = {...career.towns, install: async (...args) => { entered(); await gate; return career.towns.install(...args); }};
  const loading = load(career, file, slow);
  await installing;
  const saving = withTownSaveLock(async () => pointer(career.storage).restoreId ? 'after the load' : 'during the load');
  await new Promise(resolve => setTimeout(resolve, 20));
  release();
  await loading;
  assert.equal(await saving, 'after the load');
});

await test('a town written differently from the file is refused, and the held town comes back', async () => {
  const career = await careerWithTown();
  const before = await career.store.load(PRIMARY);
  const wrong = {...career.towns, install: (records, options) =>
    career.towns.install(records.map(record => ({...record, town: {...record.town, tick: 1n}})), options)};
  await assert.rejects(load(career, file, wrong), /could not be verified/);
  assert.deepEqual(await career.store.load(PRIMARY), before);
  assert.equal((await townNow(career.towns)).tick, 5n);
});

await test('a town the career no longer names is backed up before a file replaces it', async () => {
  const career = await emptyCareer();
  await career.towns.save(held, 'fixture');
  const {backupId} = await load(career);
  assert.deepEqual(ticks((await career.store.load(backupId)).townRecords), [[town.id, 5n]]);
});

await test('two towns travel together', async () => {
  const two = await budgetCareer({[PLAYERS_KEY]: playersValue(['One', 'Two']),
    [TOWN_POINTER_KEY]: JSON.stringify({version: 1, ids: [town.id, 'town-second']})});
  const towns = memoryTownStore(two.storage);
  await towns.save(town, 'fixture');
  await towns.save({...town, id: 'town-second', tick: 7n}, 'fixture');
  const text = await createCareerCopy(two.storage, {townStore: towns});
  const career = await careerWithTown();
  await load(career, text);
  assert.deepEqual(pointer(career.storage).ids, [town.id, 'town-second']);
  assert.equal((await townNow(career.towns)).tick, town.tick);
  assert.equal((await townNow(career.towns, 'town-second')).tick, 7n);
  assert.deepEqual(await recoveryRows(career.towns), []);
});

await test('the Players menu file holds the towns, and says so when one cannot be read', async () => {
  const career = await careerWithTown();
  const whole = await createCareerFile(career.storage, {townStore: career.towns});
  assert.equal(whole.warning, '');
  assert.deepEqual(ticks(parseCareerExport(whole.text).townRecords), [[town.id, 5n]]);
  const unreadable = {...career.towns, load: async () => { throw new Error('town storage is busy'); }};
  const part = await createCareerFile(career.storage, {townStore: unreadable});
  assert.match(part.warning, /town could not be read/);
  assert.match(part.warning, /^The career file was saved, but without its town/);
  assert.deepEqual(names(career.storage), ['Held Driver']);
  assert.equal(JSON.parse(part.text).entries[PLAYERS_KEY], career.storage.getItem(PLAYERS_KEY));
  assert.equal(JSON.parse(part.text).townRecords, undefined);
});

console.log(`Career import town tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
