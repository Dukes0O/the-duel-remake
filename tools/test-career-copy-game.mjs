// SAVE-COPY-FILES: when the game sends a copy, with a fake server, a fake clock and memory-only storage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {careerCopyAllowed, createCareerCopy, createCareerCopySender, fetchLatestCopy, sendCareerCopy,
  noCopyYet, startCareerCopies, COPY_NOTICE, COPY_ORIGIN, QUIET_MS} from '../src/career-copy.js';
import {parseCareerExport} from '../src/career-backup.js';
import {PLAYERS_KEY} from '../src/progression.js';
import {saveTown, TOWN_POINTER_KEY} from '../src/town/town-store.js';
import {installIsolatedStorage} from './qa-storage.js';
import {budgetCareer, memoryStorage, memoryTownStore, playersValue, town, townCareer} from './fixtures/career-copy.mjs';

let passes = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}
const warn = console.warn;
console.warn = () => {};

function clock() {
  let now = 0, next = 0;
  const timers = new Map();
  const settle = async () => { for (let turn = 0; turn < 8; turn++) await new Promise(done => setImmediate(done)); };
  return {
    setTimer: (work, delay) => { timers.set(++next, {work, at: now + delay}); return next; },
    clearTimer: id => timers.delete(id),
    get waiting() { return [...timers.values()].map(timer => timer.at - now); },
    async advance(ms) {
      const end = now + ms;
      await settle();
      for (;;) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        await due[1].work();
        await settle();
      }
      now = end;
    },
  };
}

function fakeDocument() {
  const notes = [];
  return {notes, body: {append: note => notes.push(note)},
    querySelector: () => notes[0] ?? null,
    createElement: () => ({style: {}, setAttribute() {}, addEventListener() {}, remove() { notes.length = 0; }})};
}

await test('only the built live game copies: never QA, dev, memory storage or the Preview', async () => {
  const live = {origin: COPY_ORIGIN, qa: false, dev: false, memory: false};
  assert.equal(COPY_ORIGIN, 'http://localhost:5174');
  assert.equal(careerCopyAllowed(live), true);
  for (const change of [{qa: true}, {dev: true}, {memory: true}, {origin: 'http://127.0.0.1:5195'},
    {origin: 'http://localhost:5195'}, {origin: 'http://localhost:5175'}, {origin: 'http://127.0.0.1:5174'},
    {origin: 'http://localhost:5188'}, {origin: undefined}]) {
    assert.equal(careerCopyAllowed({...live, ...change}), false, JSON.stringify(change));
  }
});

await test('a QA build and a memory-only page are refused without being told', async () => {
  globalThis.__DUEL_QA__ = true;
  try { assert.equal(careerCopyAllowed({origin: COPY_ORIGIN}), false); }
  finally { delete globalThis.__DUEL_QA__; }
  assert.equal(careerCopyAllowed({origin: COPY_ORIGIN}), true);
  const page = {name: '', crypto: {randomUUID: () => 'tab'}};
  installIsolatedStorage(page);
  globalThis.__qaMemoryBackupStore = page.__qaMemoryBackupStore;
  try { assert.equal(careerCopyAllowed({origin: COPY_ORIGIN}), false); }
  finally { delete globalThis.__qaMemoryBackupStore; }
  // Start-up asks that one question before it fetches, offers or sends anything.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /const copyOn=careerCopyAllowed\(\);/);
  assert.match(main, /if\(copyOn\)startCareerCopies/);
  assert.match(main, /if\(copyOn&&!hasCareerData/);
  assert.match(main, /copyOn&&error\.code===LOST_CODE/);
});

await test('one complete copy follows a save, after ten quiet seconds', async () => {
  const time = clock(), sent = [];
  const {storage} = await budgetCareer({[PLAYERS_KEY]: playersValue()});
  startCareerCopies({storage, send: async text => sent.push(text), isEmpty: async () => true,
    document: fakeDocument(), ...time});
  await time.advance(QUIET_MS);
  assert.equal(sent.length, 1, 'one copy at start while the folder holds none');
  assert.equal(QUIET_MS, 10_000);
  storage.setItem('duel_audio_muted', 'true');
  await time.advance(9000);
  storage.setItem('duel_graphics_quality', 'high');
  await time.advance(9000);
  assert.equal(sent.length, 1, 'saves restart the wait');
  await time.advance(1000);
  assert.equal(sent.length, 2);
  const copy = parseCareerExport(sent[1]);
  assert.equal(copy.entries.duel_graphics_quality, 'high');
  assert.equal(copy.entries[PLAYERS_KEY], storage.getItem(PLAYERS_KEY));
  await time.advance(600_000);
  assert.equal(sent.length, 2, 'nothing is sent without a save');
  await storage.setItem('the-duel-ghosts-v1', JSON.stringify({version: 1, records: [], archivedRecords: []}));
  await time.advance(QUIET_MS);
  assert.equal(sent.length, 3, 'a recording counts as a save');
});

await test('opening the game never puts its career in front of copies already there', async () => {
  const time = clock(), sent = [];
  const {storage} = await budgetCareer({[PLAYERS_KEY]: playersValue()});
  startCareerCopies({storage, send: async text => sent.push(text), isEmpty: async () => false,
    document: fakeDocument(), ...time});
  await time.advance(600_000);
  assert.equal(sent.length, 0);
  storage.setItem('duel_audio_muted', 'true');
  await time.advance(QUIET_MS);
  assert.equal(sent.length, 1, 'a save of its own still counts');
  const reply = (status, body) => async url => {
    assert.equal(url, '/__duel/career-copy/list');
    return new Response(body, {status, headers: {'content-type': 'application/json'}});
  };
  assert.equal(await noCopyYet(reply(200, '{"copies":[]}')), true);
  assert.equal(await noCopyYet(reply(200, '{"copies":[{"size":1}]}')), false);
  assert.equal(await noCopyYet(reply(500, '{}')), false);
  assert.equal(await noCopyYet(async () => { throw new Error('offline'); }), false);
});

await test('a town save is followed by a copy that holds the town', async () => {
  const time = clock(), sent = [], source = await townCareer();
  startCareerCopies({storage: source.storage, townStore: source.towns, send: async text => sent.push(text),
    isEmpty: async () => true, document: fakeDocument(), ...time});
  await time.advance(QUIET_MS);
  await saveTown({...town, tick: 99n}, {storage: source.storage, store: source.towns});
  await time.advance(QUIET_MS);
  assert.equal(sent.length, 2);
  assert.equal(parseCareerExport(sent[1]).townRecords[0].town.tick, 99n);
});

await test('an empty career is never copied', async () => {
  const time = clock(), sent = [];
  const {storage} = await budgetCareer();
  startCareerCopies({storage, send: async text => sent.push(text), isEmpty: async () => true,
    document: fakeDocument(), ...time});
  storage.setItem('duel_audio_muted', 'true');
  await time.advance(600_000);
  assert.equal(sent.length, 0);
});

await test('a town that cannot be read sends no partial copy', async () => {
  const {storage} = await budgetCareer({[PLAYERS_KEY]: playersValue(),
    [TOWN_POINTER_KEY]: JSON.stringify({version: 1, ids: ['missing-town']})});
  await assert.rejects(createCareerCopy(storage, {townStore: memoryTownStore(memoryStorage())}), /No partial export/);
});

await test('a copy waits while a race is on', async () => {
  const time = clock();
  let racing = true, sends = 0;
  const sender = createCareerCopySender({build: async () => 'x', send: async () => sends++, busy: () => racing, ...time});
  sender.noteSave();
  await time.advance(600_000);
  assert.equal(sends, 0);
  racing = false;
  await time.advance(2000);
  assert.equal(sends, 1);
});

await test('failures retry later, show one note after three in a row and never reach the save', async () => {
  const time = clock(), page = fakeDocument();
  const {storage} = await budgetCareer({[PLAYERS_KEY]: playersValue()});
  let works = false, tries = 0;
  const sender = startCareerCopies({storage, document: page, ...time, isEmpty: async () => true,
    send: async () => { tries++; if (!works) throw new Error('no server'); }});
  await time.advance(QUIET_MS);
  assert.equal(tries, 1);
  assert.equal(page.notes.length, 0);
  assert.deepEqual(time.waiting, [30_000]);
  await time.advance(30_000);
  assert.equal(page.notes.length, 0);
  assert.deepEqual(time.waiting, [60_000]);
  await time.advance(60_000);
  assert.equal(page.notes.length, 1);
  assert.equal(page.notes[0].textContent, COPY_NOTICE);
  await time.advance(120_000);
  assert.equal(page.notes.length, 1, 'only one note');
  assert.equal(sender.failures, 4);
  assert.doesNotThrow(() => storage.setItem('duel_audio_muted', 'true'));
  works = true;
  await time.advance(QUIET_MS);
  assert.equal(sender.failures, 0);
  assert.equal(page.notes.length, 0);
  assert.doesNotMatch(COPY_NOTICE, /—|server|IndexedDB/);
});

await test('a save made while a copy is being sent gets its own copy', async () => {
  const time = clock(), sent = [];
  let release, value = 'first';
  const sender = createCareerCopySender({build: async () => value, ...time,
    send: text => { sent.push(text); return sent.length === 1 ? new Promise(done => { release = done; }) : null; }});
  sender.noteSave();
  const running = time.advance(QUIET_MS);
  while (!release) await new Promise(done => setImmediate(done));
  value = 'second';
  sender.noteSave();
  assert.deepEqual(time.waiting, [], 'no second send beside the first');
  release();
  await running;
  await time.advance(QUIET_MS);
  assert.deepEqual(sent, ['first', 'second']);
});

await test('only the copy server counts as saved or found', async () => {
  const reply = (status, body, type = 'application/json') => async (url, init) => {
    assert.match(url, /^\/__duel\/career-copy/, 'the request never leaves this origin');
    assert.equal(init.redirect, 'error');
    return new Response(body, {status, headers: {'content-type': type}});
  };
  await sendCareerCopy('{}', reply(200, '{"saved":true}'));
  for (const bad of [reply(200, '<!doctype html>', 'text/html'), reply(404, ''), reply(422, '{"error":"x"}'),
    reply(200, '{}')]) {
    await assert.rejects(sendCareerCopy('{}', bad), /not saved/);
  }
  assert.deepEqual(await fetchLatestCopy(reply(200, '{"found":false}')), {status: 'none'});
  assert.deepEqual(await fetchLatestCopy(reply(200, '{"found":true,"savedAt":"s","text":"t"}')),
    {status: 'found', text: 't', savedAt: 's'});
  assert.equal((await fetchLatestCopy(reply(200, '<!doctype html>', 'text/html'))).status, 'unavailable');
  assert.equal((await fetchLatestCopy(reply(404, '', 'text/plain'))).status, 'unavailable');
  assert.equal((await fetchLatestCopy(reply(500, '{"error":"x"}'))).status, 'error');
  assert.equal((await fetchLatestCopy(reply(200, '{}'))).status, 'error');
  assert.equal((await fetchLatestCopy(async () => { throw new Error('offline'); })).status, 'error');
});

console.warn = warn;
console.log(`Career copy game tests: ${passes} passed, ${failures.length} failed.`);
process.exit(failures.length ? 1 : 0);
