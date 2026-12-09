// CAREER-IMPORT-MENDS: loading a career file never drops a town, files made before towns were saved load, and the
// career before the last import can be put back. Memory-only storage and made-up careers.
import assert from 'node:assert/strict';
import * as budget from '../src/career-budget.js';
import {TOWN_POINTER_KEY, parseCareerExport} from '../src/career-backup.js';
import {createCareerCopy} from '../src/career-copy.js';
import {createTownStore} from '../src/town/town-store.js';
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
// A file made before towns were saved: the career named a town, the file holds none.
const older = (() => { const archive = JSON.parse(file); delete archive.townRecords; return JSON.stringify(archive); })();
// A file from a career that never had a town.
const plain = await createCareerCopy((await budgetCareer({[PLAYERS_KEY]: playersValue(['Plain Driver'])})).storage);

async function careerWithTown(id = 'town-held') {
  const career = await budgetCareer({[PLAYERS_KEY]: playersValue(['Held Driver']),
    [TOWN_POINTER_KEY]: JSON.stringify({version: 1, ids: [id]})});
  const memory = {towns: new Map(), copies: new Map()};
  const towns = createTownStore({memoryOnly: true, memory, storage: career.storage});
  await towns.save({...town, id, tick: 5n}, 'fixture');
  return {...career, towns, memory};
}
async function emptyCareer() {
  const career = await budgetCareer({[PLAYERS_KEY]: playersValue(['Held Driver'])});
  return {...career, towns: memoryTownStore(career.storage)};
}
const load = (career, text) => budget.importBudgetCareer(text, {storage: career.storage, store: career.store, townStore: career.towns});
const restore = (career, id) => budget.restoreImportBackup(id, {storage: career.storage, store: career.store, townStore: career.towns});
const pointer = storage => JSON.parse(storage.getItem(TOWN_POINTER_KEY) ?? 'null');
const names = storage => JSON.parse(storage.getItem(PLAYERS_KEY)).players.map(player => player.name);
const tick = async (towns, id) => (await towns.load(id)).town?.tick;

await test('a file with no town at all leaves the held town named and untouched', async () => {
  const career = await careerWithTown();
  await load(career, plain);
  assert.deepEqual(names(career.storage), ['Plain Driver']);
  assert.deepEqual(pointer(career.storage).ids, ['town-held']);
  assert.equal(await tick(career.towns, 'town-held'), 5n);
});

await test('a file made before towns were saved is accepted, and the held town stays', async () => {
  const career = await careerWithTown();
  await load(career, older);
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.deepEqual(pointer(career.storage).ids, ['town-held']);
  assert.equal(await tick(career.towns, 'town-held'), 5n);
});

await test('a file made before towns were saved, loaded where there is no town, makes none', async () => {
  const career = await emptyCareer();
  await load(career, older);
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.equal(pointer(career.storage), null);
});

await test('only a file a player chooses may name a town it does not hold; a laptop copy that does is still refused', async () => {
  assert.throws(() => parseCareerExport(older), /omits its saved towns/);
  assert.equal(parseCareerExport(older, {allowUnheldTowns: true}).entries[TOWN_POINTER_KEY], undefined);
});

await test('the backup made by a file with no town still holds the town', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career, older);
  const backup = await career.store.load(backupId);
  assert.deepEqual(backup.townRecords.map(record => record.id), ['town-held']);
  assert.deepEqual(JSON.parse(backup.entries[TOWN_POINTER_KEY]).ids, ['town-held']);
});

await test('the newest before-import backup is the one offered, and nothing else is', async () => {
  const career = await emptyCareer();
  const row = (id, extra) => ({id, reason: 'before-import', createdAt: '2026-12-01T10:00:00.000Z', entries: {}, archives: null, ...extra});
  await career.store.save(row('career-old'));
  await career.store.save(row('career-new', {createdAt: '2026-12-05T09:30:00.000Z'}));
  await career.store.save(row('career-migration', {reason: 'migration', createdAt: '2026-12-08T00:00:00.000Z'}));
  await career.store.save(row('career-archived', {archives: {id: 'x'}, createdAt: '2026-12-09T00:00:00.000Z'}));
  await career.store.save(row('not-a-career', {createdAt: '2026-12-09T00:00:00.000Z'}));
  assert.deepEqual(await budget.latestImportBackup(career.store, career.storage), {id: 'career-new', createdAt: '2026-12-05T09:30:00.000Z'});
  assert.equal(await budget.latestImportBackup(memoryTownStore()), null, 'a store that cannot search offers nothing');
  assert.equal(await budget.latestImportBackup({findBackup: async () => { throw new Error('unreadable'); }}), null);
});

await test('no backup is offered before any import', async () => {
  const career = await careerWithTown();
  assert.equal(await budget.latestImportBackup(career.store, career.storage), null);
});

await test('the career before an import, and its town, can be put back, and put back again', async () => {
  const career = await careerWithTown();
  await load(career, file);
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.deepEqual(pointer(career.storage).ids, [town.id]);
  const offered = await budget.latestImportBackup(career.store, career.storage);
  assert.ok(offered);
  await restore(career, offered.id);
  assert.deepEqual(names(career.storage), ['Held Driver']);
  assert.deepEqual(pointer(career.storage).ids, ['town-held']);
  assert.equal(await tick(career.towns, 'town-held'), 5n);
  // The restore saved the file's career first, so it can be undone the same way.
  const undo = await budget.latestImportBackup(career.store, career.storage);
  assert.notEqual(undo.id, offered.id);
  await restore(career, undo.id);
  assert.deepEqual(names(career.storage), ['File Driver']);
  assert.deepEqual(pointer(career.storage).ids, [town.id]);
  assert.equal(await tick(career.towns, town.id), town.tick);
  assert.equal(await tick(career.towns, 'town-held'), 5n, 'the other town is kept in town storage');
});

await test('putting the career back with no town needs no town store', async () => {
  const career = await emptyCareer();
  const noTown = {storage: career.storage, store: career.store};
  await budget.importBudgetCareer(plain, noTown);
  const offered = await budget.latestImportBackup(career.store, career.storage);
  await budget.restoreImportBackup(offered.id, noTown);
  assert.deepEqual(names(career.storage), ['Held Driver']);
  assert.equal(pointer(career.storage), null);
});

await test('a backup that is not there, or is not an import backup, is refused and nothing changes', async () => {
  const career = await careerWithTown();
  await career.store.save({id: 'career-other', reason: 'migration', createdAt: '2026-12-01T00:00:00.000Z', entries: {}});
  const before = career.store.dump();
  await assert.rejects(restore(career, 'career-missing'), /That backup was not found/);
  await assert.rejects(restore(career, 'career-other'), /That backup was not found/);
  await assert.rejects(restore(career, PRIMARY), /That backup was not found/);
  assert.deepEqual(career.store.dump(), before);
  assert.deepEqual(names(career.storage), ['Held Driver']);
});

await test('a backup whose town was not kept puts the career back and leaves the town as it is now', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career, file);
  const row = await career.store.load(backupId);
  await career.store.save({...row, townRecords: []});
  await restore(career, backupId);
  assert.deepEqual(names(career.storage), ['Held Driver']);
  assert.deepEqual(pointer(career.storage).ids, [town.id], 'the career keeps the town it names now');
});

await test('a restore that failed and was rolled back does not offer the career the player still has', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career, file);
  const save = career.store.save.bind(career.store);
  let refused = false;
  career.store.save = async value => {
    if (value.id === PRIMARY && !refused) { refused = true; throw new Error('disk full'); }
    return save(value);
  };
  await assert.rejects(restore(career, backupId), /disk full/);
  const offered = await budget.latestImportBackup(career.store, career.storage);
  assert.equal(offered.id, backupId, 'the menu still reaches the career from before the import');
  await restore(career, offered.id);
  assert.deepEqual(names(career.storage), ['Held Driver']);
});

await test('putting back a career whose import left the town alone does not roll the town back', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career, plain);
  assert.equal(await tick(career.towns, 'town-held'), 5n);
  await career.towns.save({...town, id: 'town-held', tick: 99n}, 'played on');
  await restore(career, backupId);
  assert.deepEqual(names(career.storage), ['Held Driver']);
  assert.equal(await tick(career.towns, 'town-held'), 99n, 'the town was never changed by that import, so it is not changed now');
});

await test('when the career cannot be written, the restore leaves the career as it was', async () => {
  const career = await careerWithTown();
  const {backupId} = await load(career, file);
  const before = await career.store.load(PRIMARY);
  const save = career.store.save.bind(career.store);
  let refused = false;
  career.store.save = async value => {
    if (value.id === PRIMARY && !refused) { refused = true; throw new Error('disk full'); }
    return save(value);
  };
  await assert.rejects(restore(career, backupId), /Import failed; the previous career was restored\. disk full/);
  assert.deepEqual(await career.store.load(PRIMARY), before);
  assert.deepEqual(names(career.storage), ['File Driver']);
});

console.log(`Career import mends tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
