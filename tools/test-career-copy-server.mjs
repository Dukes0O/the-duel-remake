// SAVE-COPY-FILES: the preview server's career copies, against a temporary folder and a private port.
import assert from 'node:assert/strict';
import {createServer, request as httpRequest} from 'node:http';
import {mkdtemp, mkdir, open, readdir, readFile, rename, rm, stat, unlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import config from '../vite.config.js';
import {careerCopyMiddleware, careerCopyPlugin, copiesToKeep, copyRow, freshGameCheck, savesFolder,
  MAX_COPY_BYTES, SAVES_ENV} from './career-copy-plugin.mjs';
import {createCareerCopy} from '../src/career-copy.js';
import {PLAYERS_KEY} from '../src/progression.js';
import {TOWN_POINTER_KEY} from '../src/town/town-store.js';
import {budgetCareer, playersValue, townCareer} from './fixtures/career-copy.mjs';

const root = await mkdtemp(join(tmpdir(), 'duel-copy-'));
const servers = [];
const origin = 'http://localhost:5174';
let passes = 0, folderNumber = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}

// The middleware is told it serves localhost:5174; the socket is a private port and the headers say what a page would.
async function serve(options = {}) {
  const folder = options.folder ?? join(root, 'saves-' + (++folderNumber));
  const handler = careerCopyMiddleware({log: () => {}, ...options, folder});
  const server = createServer((request, response) => handler(request, response, () => {
    response.statusCode = 299; response.end('next');
  }));
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  servers.push(server);
  const call = (method, path, {body, headers = {}, chunked = false} = {}) => new Promise((done, reject) => {
    const sent = {host: 'localhost:5174', ...(method === 'PUT' ? {origin, 'content-type': 'application/json'} : {}),
      ...headers};
    for (const key of Object.keys(sent)) if (sent[key] === undefined) delete sent[key];
    if (body !== undefined && !chunked) sent['content-length'] = Buffer.byteLength(body);
    const request = httpRequest({host: '127.0.0.1', port: server.address().port, method, path, headers: sent}, response => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', part => { text += part; });
      response.on('end', () => {
        let json = null;
        try { json = JSON.parse(text); } catch {}
        done({status: response.statusCode, json, text, headers: response.headers});
      });
    });
    request.on('error', reject);
    request.end(body);
  });
  const names = async () => { try { return (await readdir(folder)).sort(); } catch { return []; } };
  return {folder, call, names, put: (body, extra) => call('PUT', '/__duel/career-copy', {body, ...extra})};
}

const career = async names => createCareerCopy((await budgetCareer({[PLAYERS_KEY]: playersValue(names)})).storage);
const copies = names => names.filter(name => copyRow(name));

try {
  const first = await career(['Driver One']), second = await career(['Driver Two']);

  await test('a career is written byte for byte, listed and returned as the newest', async () => {
    const server = await serve();
    const saved = await server.put(first);
    assert.equal(saved.status, 200);
    assert.equal(saved.json.saved, true);
    const [name] = await server.names();
    assert.match(name, /^career-00000001-.*Z-[0-9a-f]{6}\.json$/);
    assert.equal(await readFile(join(server.folder, name), 'utf8'), first);
    await server.put(second);
    const latest = await server.call('GET', '/__duel/career-copy/latest');
    assert.equal(latest.json.found, true);
    assert.equal(latest.json.text, second);
    assert.ok(Number.isFinite(Date.parse(latest.json.savedAt)));
    assert.equal(latest.headers['cache-control'], 'no-store');
    const list = await server.call('GET', '/__duel/career-copy/list');
    assert.equal(list.json.copies.length, 2);
    assert.deepEqual(Object.keys(list.json.copies[0]).sort(), ['savedAt', 'size']);
  });

  await test('a career with a town keeps the town and its large numbers', async () => {
    const server = await serve(), source = await townCareer();
    const text = await createCareerCopy(source.storage, {townStore: source.towns});
    assert.equal((await server.put(text)).status, 200);
    assert.match(text, /townRecords/);
    assert.match(text, /12345678901234567890/);
  });

  await test('only the local origin is answered, and a refusal writes nothing', async () => {
    const server = await serve();
    const refused = [
      {headers: {origin: 'http://localhost:5175'}}, {headers: {origin: 'https://example.com'}},
      {headers: {origin: 'null'}}, {headers: {origin: undefined}}, {headers: {host: 'localhost:5188'}},
      {headers: {host: 'example.com:5174'}}, {headers: {host: '127.0.0.1:5174'}},
      {headers: {'sec-fetch-site': 'cross-site'}}, {headers: {'sec-fetch-site': 'same-site'}},
    ];
    for (const extra of refused) {
      assert.equal((await server.put(first, extra)).status, 403, JSON.stringify(extra));
      assert.equal((await server.call('PUT', '/__duel/career-copy/leftover', {body: '{}', ...extra})).status, 403);
    }
    assert.deepEqual(await server.names(), []);
    await server.put(first);
    for (const path of ['latest', 'list']) {
      for (const headers of [{origin: 'http://localhost:5175'}, {host: 'example.com'}, {'sec-fetch-site': 'cross-site'}]) {
        const answer = await server.call('GET', '/__duel/career-copy/' + path, {headers});
        assert.equal(answer.status, 403);
        assert.doesNotMatch(answer.text, /Driver/);
      }
    }
  });

  await test('the size cap refuses large bodies, declared or not', async () => {
    assert.equal(MAX_COPY_BYTES, 25 * 1024 * 1024);
    const server = await serve({maxBytes: first.length - 1});
    assert.equal((await server.put(first)).status, 413);
    assert.equal((await server.put(first, {chunked: true})).status, 413);
    assert.deepEqual(await server.names(), []);
  });

  await test('each check loads the game rules afresh, so a release needs no server restart', async () => {
    const rules = join(root, 'rules.mjs'), url = pathToFileURL(rules).href;
    await writeFile(rules, 'export function parseCareerExport() { throw new Error("unknown car"); }');
    await assert.rejects(freshGameCheck('{}', url), /unknown car/);
    await writeFile(rules, 'export function parseCareerExport() {}');
    await freshGameCheck('{}', url);
    await freshGameCheck(first);
    await assert.rejects(freshGameCheck('{}'), /./);
  });

  await test('text the game would not load is refused', async () => {
    const server = await serve();
    const noTown = JSON.parse(first);
    noTown.entries[TOWN_POINTER_KEY] = JSON.stringify({version: 1, ids: ['town-fixture']});
    for (const body of ['', 'hello', '{}', '[1]', first.slice(0, -20), JSON.stringify(noTown)]) {
      assert.equal((await server.put(body)).status, 422, body.slice(0, 20));
    }
    assert.equal((await server.put(first, {headers: {'content-type': 'text/plain'}})).status, 415);
    assert.equal((await server.call('POST', '/__duel/career-copy', {body: first, headers: {origin}})).status, 405);
    assert.equal((await server.call('DELETE', '/__duel/career-copy/latest', {headers: {origin}})).status, 405);
    assert.equal((await server.call('PUT', '/__duel/career-copy/..%2F..%2Fescape', {body: first})).status, 404);
    assert.equal((await server.call('GET', '/other')).status, 299);
    assert.equal((await server.call('GET', '/__duel/career-copying')).status, 299);
    assert.deepEqual(await server.names(), []);
  });

  await test('a failed write leaves no half copy and keeps the earlier one', async () => {
    let seen = null;
    const server = await serve({files: {mkdir, open, unlink, rename: async (from, to) => {
      if (seen !== null) {
        seen = {temporary: from, whole: await readFile(from, 'utf8'), finalExists: await stat(to).then(() => true, () => false)};
        throw Object.assign(new Error('full'), {code: 'ENOSPC'});
      }
      seen = {};
      return rename(from, to);
    }}});
    await server.put(first);
    const before = await server.names();
    assert.equal((await server.put(second)).status, 500);
    assert.equal(seen.whole, second, 'the whole text is written under another name first');
    assert.match(seen.temporary, /\.tmp$/);
    assert.equal(seen.finalExists, false);
    assert.deepEqual(await server.names(), before);
    assert.equal((await server.call('GET', '/__duel/career-copy/latest')).json.text, first);
  });

  await test('keeps the newest 20 and the newest of each of the last 30 days with a copy', async () => {
    const name = (number, day, hour = 12) => 'career-' + String(number).padStart(8, '0') + '-' +
      new Date(Date.UTC(2026, 0, day, hour)).toISOString().replace(/[:.]/g, '-') + '-abcdef.json';
    // Two copies on each of 40 days with gaps between them, then 25 on one last day.
    const names = [];
    let number = 0;
    for (let day = 0; day < 40; day++) { names.push(name(++number, 1 + day * 3, 11)); names.push(name(++number, 1 + day * 3, 13)); }
    for (let extra = 0; extra < 25; extra++) names.push(name(++number, 200, 12));
    const keep = copiesToKeep([...names, 'leftover-x.json', 'notes.txt']);
    const kept = names.filter(item => keep.has(item));
    for (const item of names.slice(-20)) assert.ok(keep.has(item), 'newest 20');
    assert.equal(kept.filter(item => copyRow(item).savedAt.startsWith('2026-07')).length, 20);
    // The last day counts as one of the 30, so 29 earlier days survive, each with its later copy.
    const earlier = kept.filter(item => copyRow(item).number <= 80);
    assert.deepEqual(earlier.map(item => copyRow(item).number), Array.from({length: 29}, (_, index) => 24 + index * 2));
    assert.equal(keep.size, 49);
  });

  await test('pruning removes only its own old copies', async () => {
    const folder = join(root, 'prune');
    await mkdir(folder, {recursive: true});
    const others = ['leftover-2020-01-01T00-00-00-000Z-abcdef.json', 'notes.txt', 'career.json', 'career-mine.json'];
    for (const other of others) await writeFile(join(folder, other), 'keep me');
    const server = await serve({folder, now: () => new Date('2026-12-05T12:00:00Z')});
    for (let index = 0; index < 26; index++) assert.equal((await server.put(first)).status, 200);
    const names = await server.names();
    assert.equal(copies(names).length, 20);
    assert.equal(Math.max(...copies(names).map(item => copyRow(item).number)), 26);
    for (const other of others) assert.equal(await readFile(join(folder, other), 'utf8'), 'keep me');
  });

  await test('a clock set back cannot make an older copy the newest', async () => {
    let time = '2030-01-01T00:00:00Z';
    const server = await serve({now: () => new Date(time)});
    await server.put(first);
    time = '2026-12-05T00:00:00Z';
    await server.put(second);
    assert.equal((await server.call('GET', '/__duel/career-copy/latest')).json.text, second);
  });

  await test('a damaged newest copy is skipped, and unreadable copies are not called none', async () => {
    const server = await serve();
    assert.deepEqual((await server.call('GET', '/__duel/career-copy/latest')).json, {found: false});
    assert.deepEqual((await server.call('GET', '/__duel/career-copy/list')).json, {copies: []});
    await server.put(first);
    await server.put(second);
    const names = await server.names();
    await writeFile(join(server.folder, names[1]), '{"broken');
    assert.equal((await server.call('GET', '/__duel/career-copy/latest')).json.text, first);
    await writeFile(join(server.folder, names[0]), '');
    const answer = await server.call('GET', '/__duel/career-copy/latest');
    assert.equal(answer.status, 500);
    assert.equal(answer.json.found, undefined);
  });

  await test('leftovers are kept beside the copies and never offered as a career', async () => {
    const server = await serve();
    const leftover = JSON.stringify({format: 'the-duel-leftover', browser: {a: 'b'}});
    for (let index = 0; index < 2; index++) {
      assert.equal((await server.call('PUT', '/__duel/career-copy/leftover', {body: leftover})).json.saved, true);
    }
    const names = await server.names();
    assert.equal(names.length, 2, 'each leftover is a new file');
    assert.ok(names.every(item => /^leftover-.*\.json$/.test(item)));
    assert.equal((await server.call('GET', '/__duel/career-copy/latest')).json.found, false);
    assert.equal((await server.call('PUT', '/__duel/career-copy/leftover', {body: first})).status, 422);
  });

  await test('only the live preview server mounts it, and tests choose the folder', async () => {
    const mounted = preview => {
      let used = 0;
      careerCopyPlugin().configurePreviewServer({config: {preview}, middlewares: {use: () => used++}});
      return used;
    };
    assert.equal(mounted({port: 5174}), 1);
    for (const port of [5175, 5188, 5195, undefined]) assert.equal(mounted({port}), 0);
    assert.equal(careerCopyPlugin().configureServer, undefined, 'the dev server never mounts it');
    assert.ok(config.plugins.some(plugin => plugin.name === 'duel-career-copy'));
    const qa = (await import('./vite-qa.config.js')).default;
    assert.ok(!qa.plugins.some(plugin => plugin.name === 'duel-career-copy'));
    assert.equal(savesFolder({[SAVES_ENV]: join(root, 'chosen')}), resolve(root, 'chosen'));
    assert.equal(savesFolder({USERPROFILE: join(root, 'home')}), join(root, 'home', 'Documents', 'The Duel', 'saves'));
    assert.equal(savesFolder({}, join(root, 'other')), join(root, 'other', 'Documents', 'The Duel', 'saves'));
  });
} finally {
  for (const server of servers) server.close();
  await rm(root, {recursive: true, force: true});
}
console.log(`Career copy server tests: ${passes} passed, ${failures.length} failed.`);
if (failures.length) process.exitCode = 1;
