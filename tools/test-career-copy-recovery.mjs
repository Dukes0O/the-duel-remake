// SAVE-COPY-FILES: the recovery screens when Chrome has lost the career, with a copy and without. Memory-only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as budget from '../src/career-budget.js';
import {createCareerCopy} from '../src/career-copy.js';
import {addStartNewCareer, copySentence, loadSavedCopy, playerNames, showCopyCheckFailed, showCopyFound,
  startNewCareer, CONFIRM_NEW, LOST_CODE} from '../src/career-recovery.js';
import {PLAYERS_KEY} from '../src/progression.js';
import {loadLeaderboard} from '../src/leaderboard.js';
import {loadGhosts} from '../src/ghost.js';
import {TOWN_POINTER_KEY} from '../src/town/town-store.js';
import {budgetCareer, fakeRoot, lostBrowser, memoryIdb, memoryStorage, memoryTownStore, playersValue, townCareer, town,
  PRIMARY} from './fixtures/career-copy.mjs';

let passes = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}
const error = console.error;
const settle = async () => { for (let turn = 0; turn < 30; turn++) await new Promise(done => setImmediate(done)); };

const source = await townCareer();
const copy = await createCareerCopy(source.storage, {townStore: source.towns});
const latest = {text: copy, savedAt: '2026-12-04T18:30:00.000Z'};

await test('both ways Chrome can lose the career are recognised and change nothing', async () => {
  for (const journal of [true, false]) {
    const {physical, store} = lostBrowser({journal});
    const before = physical.dump();
    await assert.rejects(budget.prepareCareerBudget({physical, store}), found => found.code === LOST_CODE &&
      /journal has no IndexedDB snapshot|snapshot is missing/.test(found.message));
    assert.deepEqual(physical.dump(), before);
    assert.equal(store.rows.size, 0);
  }
});

await test('the copy screen names the time and the drivers and waits for its button', async () => {
  const root = fakeRoot();
  let loads = 0, reloads = 0;
  const sentence = copySentence(latest, 'en-CA');
  assert.match(sentence, /^Chrome lost the saved career\. A copy saved on this laptop at .*2026.* holds Driver One and Driver Two\.$/);
  assert.equal(playerNames((await createCareerCopy((await budgetCareer({[PLAYERS_KEY]: playersValue(['A', 'B', 'C'])})).storage))),
    'A, B and C');
  showCopyFound(root, {sentence, onLoad: async () => { loads++; }, reload: () => reloads++});
  assert.equal(root.querySelector('#backup-error').textContent, sentence);
  assert.equal(root.querySelector('#copy-load').textContent, 'Load this copy');
  assert.equal(root.querySelector('#new-career'), null);
  assert.equal(loads, 0);
  root.querySelector('#copy-load').click();
  await settle();
  assert.equal(loads, 1);
  assert.equal(reloads, 1);
  assert.doesNotMatch(root.innerHTML + sentence, /—|IndexedDB|journal|snapshot|JSON|server/);
});

await test('loading keeps the leftover first, then brings back the career and its town', async () => {
  const {physical, store} = lostBrowser(), towns = memoryTownStore();
  const before = physical.dump(), sent = [];
  await loadSavedCopy({text: copy, physical, store, townStore: towns, send: async text => {
    assert.deepEqual(physical.dump(), before, 'nothing is cleared before the leftover is written');
    assert.equal(store.rows.size, 0);
    sent.push(JSON.parse(text));
  }});
  assert.equal(sent.length, 1);
  assert.equal(sent[0].format, 'the-duel-leftover');
  assert.deepEqual(sent[0].browser, before);
  assert.equal(sent[0].snapshot, null);
  assert.equal(physical.getItem(budget.ORIGIN_JOURNAL_KEY), null);
  // A fresh start reads the loaded career back.
  const next = await budget.prepareCareerBudget({physical, store});
  assert.equal(next.storage.getItem(PLAYERS_KEY), source.storage.getItem(PLAYERS_KEY));
  assert.deepEqual(JSON.parse(next.storage.getItem(TOWN_POINTER_KEY)).ids, [town.id]);
  assert.equal((await towns.towns([town.id]))[0].town.tick, town.tick);
  assert.equal((await towns.load(town.id)).town.tick, town.tick);
});

await test('older records in the copy come back too', async () => {
  // The historical fixture the budget suite uses: old-layout rows that the export keeps apart.
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/07-records-and-ghosts.json', import.meta.url), 'utf8'));
  const direct = memoryStorage(Object.fromEntries(Object.entries(fixture.storage)
    .map(([key, value]) => [key, JSON.stringify(value)])));
  const directStore = memoryIdb();
  const old = await budget.prepareCareerBudget({physical: direct, store: directStore,
    backup: async () => ({id: 'career-fixture'})});
  const text = await createCareerCopy(old.storage);
  assert.equal(JSON.parse(text).archives.leaderboardRows.length, 1, 'the fixture has records kept apart');
  const {physical, store} = lostBrowser();
  await loadSavedCopy({text, physical, store, send: async () => {}});
  const next = await budget.prepareCareerBudget({physical, store});
  assert.equal(loadLeaderboard(next.storage).archivedEntries.length, 1);
  assert.equal(loadGhosts(next.storage).archivedRecords.length, 1);
});

await test('no leftover file means nothing is cleared or loaded', async () => {
  const {physical, store} = lostBrowser(), towns = memoryTownStore(), before = physical.dump();
  await assert.rejects(loadSavedCopy({text: copy, physical, store, townStore: towns,
    send: async () => { throw new Error('disk full'); }}), /disk full/);
  assert.deepEqual(physical.dump(), before);
  assert.equal(store.rows.size, 0);
  assert.equal((await towns.towns([town.id]))[0], undefined);
});

await test('an unreadable browser store or a bad copy changes nothing', async () => {
  const {physical, store} = lostBrowser(), before = physical.dump();
  let sends = 0;
  const send = async () => { sends++; };
  await assert.rejects(loadSavedCopy({text: '{"format":"other"}', physical, store, send}), /unsupported/);
  const broken = {...store, load: async () => { throw new Error('cannot open'); }};
  await assert.rejects(loadSavedCopy({text: copy, physical, store: broken, townStore: memoryTownStore(), send}), /cannot open/);
  await assert.rejects(loadSavedCopy({text: copy, physical, store, send,
    townStore: {everyRecord: async () => { throw new Error('town unreadable'); }}}), /town unreadable/);
  assert.equal(sends, 0);
  assert.deepEqual(physical.dump(), before);
  assert.equal(store.rows.size, 0);
});

await test('a copy is never loaded over a career that is there', async () => {
  const mine = await budgetCareer({[PLAYERS_KEY]: playersValue(['Mine'])});
  const before = mine.store.dump();
  let sends = 0;
  const send = async () => { sends++; };
  for (const options of [{storage: mine.storage}, {}]) {
    await assert.rejects(loadSavedCopy({text: copy, physical: mine.physical, store: mine.store, send, ...options}),
      /already here/);
  }
  await assert.rejects(startNewCareer({physical: mine.physical, store: mine.store, send}), /already here/);
  assert.equal(sends, 0);
  assert.deepEqual(mine.store.dump(), before);
});

await test('with no career at all the copy loads into the running store', async () => {
  const empty = await budgetCareer({duel_audio_muted: 'true'}), towns = memoryTownStore(empty.storage), sent = [];
  await loadSavedCopy({text: copy, physical: empty.physical, store: empty.store, storage: empty.storage,
    townStore: towns, send: async text => sent.push(JSON.parse(text))});
  assert.equal(sent[0].snapshot.entries.duel_audio_muted, 'true');
  assert.equal((await empty.store.load(PRIMARY)).entries[PLAYERS_KEY], source.storage.getItem(PLAYERS_KEY));
});

await test('a town the browser still holds is written to the leftover before the copy replaces it', async () => {
  const {physical, store} = lostBrowser(), towns = memoryTownStore();
  await towns.save({...town, tick: 7n}, 'survivor');
  let leftover;
  await loadSavedCopy({text: copy, physical, store, townStore: towns, send: async text => { leftover = JSON.parse(text); }});
  assert.deepEqual(leftover.towns[0].town.tick, {$townBigInt: '7'});
  assert.ok(leftover.townCopies.length >= 1, 'the town\'s older copies are kept too');
  // Starting again keeps every town the browser still holds, whichever career it belonged to.
  const other = lostBrowser(), kept = memoryTownStore();
  await kept.save({...town, id: 'town-other', tick: 3n}, 'survivor');
  await startNewCareer({physical: other.physical, store: other.store, townStore: kept,
    send: async text => { leftover = JSON.parse(text); }});
  assert.deepEqual(leftover.towns.map(record => record.id ?? record.town.id), ['town-other']);
});

await test('an interrupted load leaves an empty career, so the next start offers the copy again', async () => {
  const {physical, store} = lostBrowser();
  const failing = {install: async () => { throw new Error('tab closed'); }, towns: async () => [],
    everyRecord: async () => ({towns: [], copies: []})};
  await assert.rejects(loadSavedCopy({text: copy, physical, store, townStore: failing, send: async () => {}}), /tab closed/);
  const next = await budget.prepareCareerBudget({physical, store});
  assert.equal(next.storage.getItem(PLAYERS_KEY), null);
  await loadSavedCopy({text: copy, physical, store, storage: next.storage, townStore: memoryTownStore(next.storage),
    send: async () => {}});
  assert.equal(next.storage.getItem(PLAYERS_KEY), source.storage.getItem(PLAYERS_KEY));
});

await test('with no copy, today\'s screen gains a button that asks first', async () => {
  const root = fakeRoot(), {physical, store} = lostBrowser(), before = physical.dump(), asked = [], sent = [];
  root.innerHTML = '<section class="backup-blocked" role="alert"><h1>KEEP THIS BROWSER DATA.</h1>' +
    '<p id="backup-error"></p><button type="button" id="backup-export">TRY COMPLETE EXPORT</button></section>';
  let yes = false, reloads = 0;
  addStartNewCareer(root, {confirm: text => { asked.push(text); return yes; }, reload: () => reloads++,
    onStart: () => startNewCareer({physical, store, send: async text => {
      assert.deepEqual(physical.dump(), before);
      sent.push(JSON.parse(text));
    }})});
  assert.ok(root.querySelector('#backup-export'), 'the old screen stays');
  assert.equal(root.querySelector('#new-career').textContent, 'Start a new career');
  assert.equal(root.querySelector('#copy-load'), null);
  root.querySelector('#new-career').click();
  await settle();
  assert.deepEqual(asked, [CONFIRM_NEW]);
  assert.deepEqual(physical.dump(), before, 'saying no changes nothing');
  assert.equal(sent.length + reloads, 0);
  yes = true;
  root.querySelector('#new-career').click();
  await settle();
  assert.deepEqual(sent[0].browser, before);
  assert.deepEqual(physical.dump(), {});
  assert.equal(reloads, 1);
  const fresh = await budget.prepareCareerBudget({physical, store});
  assert.equal(fresh.storage.getItem(PLAYERS_KEY), null);
});

await test('with no copy and no leftover file, starting again changes nothing', async () => {
  const root = fakeRoot(), {physical, store} = lostBrowser(), before = physical.dump();
  root.innerHTML = '<section class="backup-blocked"></section>';
  let reloads = 0;
  console.error = () => {};
  try {
    addStartNewCareer(root, {confirm: () => true, reload: () => reloads++,
      onStart: () => startNewCareer({physical, store, send: async () => { throw new Error('no server'); }})});
    root.querySelector('#new-career').click();
    await settle();
  } finally { console.error = error; }
  assert.deepEqual(physical.dump(), before);
  assert.equal(reloads, 0);
  assert.match(root.querySelector('#new-career-status').textContent, /nothing was changed/);
  assert.equal(root.querySelector('#new-career').disabled, false);
});

await test('a server that cannot answer gets a plain screen with a retry and no way to start over', async () => {
  const root = fakeRoot();
  let reloads = 0;
  showCopyCheckFailed(root, {reload: () => reloads++});
  assert.equal(root.querySelector('#new-career'), null);
  root.querySelector('#copy-retry').click();
  assert.equal(reloads, 1);
  assert.doesNotMatch(root.innerHTML + CONFIRM_NEW, /—|IndexedDB|journal|snapshot|JSON|server/);
});

console.log(`Career copy recovery tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
