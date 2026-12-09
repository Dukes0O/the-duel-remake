// SHOW-LEADERBOARD: the Show Night board's rules, its file on the preview server, the game's client and the Bowl's screens.
// Every check uses a temporary folder, a private port and memory-only stand-ins; no real save is read or written.
import assert from 'node:assert/strict';
import {createServer, request as httpRequest} from 'node:http';
import {mkdir, mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import config from '../vite.config.js';
import {showBoardMiddleware, showBoardPlugin, BOARD_FILE, BOARD_PATH, MAX_MESSAGE_BYTES} from './show-board-plugin.mjs';
import {ALL_EVENTS, BOARD_EVENTS, BOARD_FORMAT, MAX_PLAYERS, MAX_SCORE, bestsOf, boardKey, boardName, emptyBoard,
  mergeBests, rankBoard, readBoard, standing} from '../src/show-board.js';
import {createShowBoard} from '../src/show-board-client.js';
import {BOWL_EVENTS, holdsBowlRecord} from '../src/bowl/bowl-save.js';
import {SECRETS} from '../src/bowl/bowl-secrets.js';
import {SAVE_EVENT_IDS} from '../src/bowl/bowl-night.js';
import {BOARD_LINES, BOWL_EVENT_NAMES} from '../src/bowl/bowl-lines.js';
import {BOARD_TABS, boardPanel, boardRows, boardStandingLines} from '../src/bowl/bowl-board-screen.js';
import {createBowlController} from '../src/bowl/bowl-controller.js';

const root = await mkdtemp(join(tmpdir(), 'duel-board-'));
const servers = [];
const origin = 'http://localhost:5174';
let passes = 0, folderNumber = 0;
const failures = [];
async function test(name, run) {
  try { await run(); passes++; console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.stack); }
}
const escapeHTML = text => String(text).replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));
const at = minute => '2026-12-06T10:' + String(minute).padStart(2, '0') + ':00.000Z';

async function serve(options = {}) {
  const folder = options.folder ?? join(root, 'saves-' + (++folderNumber));
  const handler = showBoardMiddleware({log: () => {}, ...options, folder});
  const server = createServer((request, response) => handler(request, response, () => { response.statusCode = 299; response.end('next'); }));
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  servers.push(server);
  const call = (method, path, {body, headers = {}, chunked = false} = {}) => new Promise((done, reject) => {
    const sent = {host: 'localhost:5174', ...(method === 'PUT' ? {origin, 'content-type': 'application/json'} : {}), ...headers};
    for (const key of Object.keys(sent)) if (sent[key] === undefined) delete sent[key];
    if (body !== undefined && !chunked) sent['content-length'] = Buffer.byteLength(body);
    const request = httpRequest({host: '127.0.0.1', port: server.address().port, method, path, headers: sent}, response => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', part => { text += part; });
      response.on('end', () => {
        let json = null;
        try { json = JSON.parse(text); } catch {}
        done({status: response.statusCode, json, text, headers: response.headers, ok: response.statusCode < 300,
          get: name => response.headers[name.toLowerCase()] ?? null});
      });
    });
    request.on('error', reject);
    request.end(body);
  });
  const names = async () => { try { return (await readdir(folder)).sort(); } catch { return []; } };
  const put = (message, extra = {}) => call('PUT', BOARD_PATH, {body: JSON.stringify(message), ...extra});
  // The game's fetch, answered by this server.
  const fetchImpl = async (path, init = {}) => {
    const answer = await call(init.method ?? 'GET', path, {body: init.body, headers: init.method === 'PUT' ? {} : {}});
    return {ok: answer.ok, status: answer.status, headers: {get: name => answer.get(name)}, json: async () => JSON.parse(answer.text)};
  };
  return {folder, call, names, put, fetchImpl};
}

try {
  await test('the board file and the bowl save keep the same events, and every event the night saves has a place', () => {
    assert.deepEqual([...BOARD_EVENTS], [...BOWL_EVENTS]);
    for (const id of Object.values(SAVE_EVENT_IDS)) assert.ok(BOARD_EVENTS.includes(id), id);
    assert.deepEqual(BOARD_TABS.map(tab => tab.id), Object.values(SAVE_EVENT_IDS));
    for (const tab of BOARD_TABS) assert.ok(tab.label, tab.id);
  });

  await test('names are tidied the way the game tidies them, and the same name in other capitals is the same player', () => {
    assert.equal(boardName('  Spikey \n  Ferns\u0007 '), 'Spikey Ferns');
    assert.equal(boardName('x'.repeat(40)).length, 24);
    assert.equal(boardKey('Spikey Ferns'), boardKey('SPIKEYFERNS'));
    assert.equal(boardKey('   '), '');
    assert.notEqual(boardKey('Kyle'), boardKey('Kyle2'));
  });

  await test('a player is registered by a score, a higher score replaces a lower one and nothing else does', () => {
    let board = emptyBoard();
    let outcome = mergeBests(board, {name: 'Gratian', bests: {freestyle: 500}}, at(1));
    assert.ok(outcome.ok && outcome.changed);
    assert.equal(board.players.length, 0, 'the board it was given is not changed');
    board = outcome.board;
    assert.deepEqual(board.players[0], {name: 'Gratian', events: {freestyle: {score: 500, at: at(1)}}});
    outcome = mergeBests(board, {name: 'gratian', bests: {freestyle: 500, 'car-crush': 90}}, at(2));
    assert.equal(outcome.board.players.length, 1);
    assert.equal(outcome.board.players[0].events.freestyle.at, at(1), 'a tie keeps the first');
    assert.equal(outcome.board.players[0].events['car-crush'].score, 90);
    assert.equal(outcome.board.players[0].name, 'gratian', 'the spelling shown is the latest');
    const lower = mergeBests(outcome.board, {name: 'Gratian', bests: {freestyle: 100}}, at(3));
    assert.ok(lower.ok && !lower.changed);
    assert.equal(lower.board, outcome.board, 'no change returns the same board');
    const higher = mergeBests(outcome.board, {name: 'Gratian', bests: {freestyle: 501}}, at(4));
    assert.equal(higher.board.players[0].events.freestyle.score, 501);
    assert.equal(higher.board.players[0].events.freestyle.at, at(4));
    assert.ok(higher.changed);
  });

  await test('a message with no name, no usable score or a bad score is refused and changes nothing', () => {
    const board = mergeBests(emptyBoard(), {name: 'A', bests: {freestyle: 5}}, at(1)).board;
    const bad = [
      {name: '', bests: {freestyle: 5}}, {name: 'B', bests: {}}, {name: 'B'}, {name: 'B', bests: null},
      {name: 'B', bests: {freestyle: -1}}, {name: 'B', bests: {freestyle: 1.5}}, {name: 'B', bests: {freestyle: '9'}},
      {name: 'B', bests: {freestyle: MAX_SCORE + 1}}, {name: 'B', bests: {wasteland: 9, 'not-an-event': 4}},
      {name: 'B', bests: [5]}, null, 'text', 7,
    ];
    for (const message of bad) {
      const outcome = mergeBests(board, message, at(2));
      assert.equal(outcome.ok, false, JSON.stringify(message));
      assert.equal(outcome.board, board);
    }
    const mixed = mergeBests(board, {name: 'B', bests: {freestyle: 7, 'bogus': 1, 'long-jump': -3}}, at(2));
    assert.deepEqual(Object.keys(mixed.board.players[1].events), ['freestyle']);
    assert.ok(mergeBests(board, {name: 'B', bests: {freestyle: 0}}, at(2)).ok, 'zero is a score');
  });

  await test('the board holds 200 players and then turns new names away but still takes better scores', () => {
    let board = emptyBoard();
    for (let index = 0; index < MAX_PLAYERS; index++) board = mergeBests(board, {name: 'P' + index, bests: {freestyle: index}}, at(1)).board;
    assert.equal(board.players.length, MAX_PLAYERS);
    const full = mergeBests(board, {name: 'Late', bests: {freestyle: 9}}, at(2));
    assert.equal(full.ok, false);
    assert.ok(mergeBests(board, {name: 'p5', bests: {freestyle: 5000}}, at(2)).changed);
  });

  await test('a name that is not text is refused and a score with no time loses every tie to a dated one', () => {
    const board = emptyBoard();
    for (const name of [['x'], {}, 5, null, undefined]) assert.equal(mergeBests(board, {name, bests: {freestyle: 5}}, at(1)).ok, false);
    const tied = {format: BOARD_FORMAT, version: 1, players: [
      {name: 'Undated', events: {freestyle: {score: 5, at: null}}}, {name: 'Dated', events: {freestyle: {score: 5, at: at(1)}}}]};
    assert.deepEqual(rankBoard(readBoard(tied), 'freestyle').map(row => row.name), ['Dated', 'Undated']);
  });

  await test('a board is read back without its bad rows, and a board that is not one or is newer is an error', () => {
    const read = readBoard({format: BOARD_FORMAT, version: 1, players: [
      {name: 'Good', events: {freestyle: {score: 5, at: at(1)}, 'nope': {score: 3}, 'long-jump': {score: -2}}},
      {name: 'good', events: {freestyle: {score: 9}}}, {name: '', events: {freestyle: {score: 1}}},
      {name: 'Empty', events: {}}, {name: 'NoEvents'}, 'row', null,
      {name: 'Dated', events: {'high-jump': {score: 4, at: 'yesterday'}}},
    ]});
    assert.deepEqual(read.players.map(row => row.name), ['Good', 'Dated']);
    assert.deepEqual(read.players[0].events, {freestyle: {score: 5, at: at(1)}});
    assert.equal(read.players[1].events['high-jump'].at, null);
    assert.throws(() => readBoard({format: 'other', version: 1, players: []}), {code: 'NOT_A_BOARD'});
    assert.throws(() => readBoard([]), {code: 'NOT_A_BOARD'});
    assert.throws(() => readBoard({format: BOARD_FORMAT, version: 2, players: []}), {code: 'OTHER_VERSION'});
  });

  await test('boards rank by score, ties go to the earlier score, and All events adds each best together', () => {
    let board = emptyBoard();
    for (const [name, bests, minute] of [['Kyle', {freestyle: 300, 'long-jump': 50}, 1], ['Gratian', {freestyle: 300, 'long-jump': 80, 'car-crush': 10}, 2],
      ['Wim', {freestyle: 900}, 3]]) board = mergeBests(board, {name, bests}, at(minute)).board;
    assert.deepEqual(rankBoard(board, 'freestyle').map(row => [row.rank, row.name, row.score]), [[1, 'Wim', 900], [2, 'Kyle', 300], [3, 'Gratian', 300]]);
    assert.deepEqual(rankBoard(board, ALL_EVENTS).map(row => [row.name, row.score, row.events]), [['Wim', 900, 1], ['Gratian', 390, 3], ['Kyle', 350, 2]]);
    assert.deepEqual(rankBoard(board, 'high-jump'), []);
    assert.deepEqual(rankBoard(board, 'not-an-event'), []);
    assert.deepEqual(standing(board, 'GRATIAN', 'freestyle'), {rank: 3, of: 3, score: 300});
    assert.equal(standing(board, 'Nobody', 'freestyle'), null);
  });

  await test('a career gives its saved bests and nothing it does not know', () => {
    assert.deepEqual(bestsOf({bowl: {bestScores: {freestyle: 5, 'car-crush': -1, nope: 4, 'long-jump': 2.5}}}), {freestyle: 5});
    assert.deepEqual(bestsOf({}), {});
    assert.deepEqual(bestsOf(null), {});
    assert.deepEqual(bestsOf({bowl: {bestScores: []}}), {});
  });

  await test('the server registers players in one file, keeps the best of each event and answers with the board', async () => {
    const server = await serve();
    const empty = await server.call('GET', BOARD_PATH);
    assert.equal(empty.status, 200);
    assert.deepEqual(empty.json.board.players, []);
    assert.equal(empty.headers['cache-control'], 'no-store');
    assert.deepEqual(await server.names(), [], 'a read writes nothing');
    const first = await server.put({name: 'Kyle', bests: {freestyle: 400}});
    assert.equal(first.status, 200);
    assert.equal(first.json.saved, true);
    assert.equal(first.json.changed, true);
    const second = await server.put({name: 'Gratian', bests: {freestyle: 800, 'high-jump': 12}});
    assert.deepEqual(second.json.board.players.map(row => row.name), ['Kyle', 'Gratian']);
    const lower = await server.put({name: 'Gratian', bests: {freestyle: 100}});
    assert.equal(lower.json.changed, false);
    assert.deepEqual(await server.names(), [BOARD_FILE], 'no leftover temporary file');
    const filed = JSON.parse(await readFile(join(server.folder, BOARD_FILE), 'utf8'));
    assert.equal(filed.format, BOARD_FORMAT);
    assert.equal(filed.players[1].events.freestyle.score, 800);
    assert.deepEqual((await server.call('GET', BOARD_PATH)).json.board, filed);
  });

  await test('a restarted server keeps every name, and the file sits beside the career copies without being one', async () => {
    const folder = join(root, 'kept');
    const one = await serve({folder});
    await one.put({name: 'Kyle', bests: {freestyle: 400}});
    const two = await serve({folder});
    assert.equal((await two.call('GET', BOARD_PATH)).json.board.players[0].name, 'Kyle');
    await writeFile(join(folder, 'career-00000001-2026-12-06T10-00-00-000Z-abcdef.json'), '{}');
    assert.equal((await two.put({name: 'Gratian', bests: {freestyle: 1}})).status, 200);
    assert.ok((await two.names()).includes('career-00000001-2026-12-06T10-00-00-000Z-abcdef.json'));
  });

  await test('two players finishing together both land', async () => {
    const server = await serve();
    const sent = await Promise.all(Array.from({length: 8}, (_, index) => server.put({name: 'Player ' + index, bests: {freestyle: index + 1}})));
    assert.ok(sent.every(answer => answer.status === 200));
    const board = (await server.call('GET', BOARD_PATH)).json.board;
    assert.equal(board.players.length, 8);
  });

  await test('only the page of this server on this laptop is answered', async () => {
    const server = await serve();
    const message = JSON.stringify({name: 'Kyle', bests: {freestyle: 1}});
    for (const [label, headers] of [['another host', {host: 'localhost:5175'}], ['an address', {host: '127.0.0.1:5174'}],
      ['another origin', {origin: 'http://evil.example'}], ['another site', {'sec-fetch-site': 'cross-site'}]]) {
      assert.equal((await server.call('PUT', BOARD_PATH, {body: message, headers})).status, 403, label);
    }
    assert.equal((await server.call('PUT', BOARD_PATH, {body: message, headers: {origin: undefined}})).status, 403, 'a write without an origin');
    assert.equal((await server.call('GET', BOARD_PATH, {headers: {host: 'localhost:9999'}})).status, 403);
    assert.deepEqual(await server.names(), []);
  });

  await test('the wrong kinds of request are turned away without writing', async () => {
    const server = await serve();
    assert.equal((await server.call('DELETE', BOARD_PATH, {headers: {origin}})).status, 405);
    assert.equal((await server.call('POST', BOARD_PATH, {body: '{}', headers: {origin}})).status, 405);
    assert.equal((await server.put({name: 'A', bests: {freestyle: 1}}, {headers: {'content-type': 'text/plain'}})).status, 415);
    assert.equal((await server.call('PUT', BOARD_PATH, {body: '{not json'})).status, 422);
    assert.equal((await server.call('PUT', BOARD_PATH, {body: '[]'})).status, 422);
    assert.equal((await server.put({name: '', bests: {freestyle: 1}})).status, 422);
    assert.equal((await server.put({name: 'A', bests: {freestyle: -5}})).status, 422);
    assert.equal((await server.call('PUT', BOARD_PATH, {body: JSON.stringify({name: 'A', bests: {freestyle: 1}, pad: 'x'.repeat(MAX_MESSAGE_BYTES)})})).status, 413);
    const chunked = await server.call('PUT', BOARD_PATH, {body: JSON.stringify({name: 'A', bests: {freestyle: 1}, pad: 'x'.repeat(MAX_MESSAGE_BYTES)}), chunked: true});
    assert.equal(chunked.status, 413, 'a body over the limit with no length is refused too');
    assert.equal((await server.call('GET', BOARD_PATH + '/more')).status, 299, 'another path is left to the next handler');
    assert.deepEqual(await server.names(), []);
  });

  await test('a file that is not a board is set aside, never overwritten, and a newer board is left alone', async () => {
    const folder = join(root, 'damaged');
    const server = await serve({folder});
    await server.put({name: 'Seed', bests: {freestyle: 1}});
    await writeFile(join(folder, BOARD_FILE), '{broken');
    const answer = await server.put({name: 'Kyle', bests: {freestyle: 2}});
    assert.equal(answer.status, 200);
    assert.deepEqual(answer.json.board.players.map(row => row.name), ['Kyle']);
    const names = await server.names();
    const aside = names.find(name => name.startsWith('show-night-board-unreadable-'));
    assert.ok(aside, names.join());
    assert.equal(await readFile(join(folder, aside), 'utf8'), '{broken');
    await writeFile(join(folder, BOARD_FILE), JSON.stringify({format: BOARD_FORMAT, version: 2, players: []}));
    assert.equal((await server.put({name: 'Wim', bests: {freestyle: 3}})).status, 500);
    assert.equal((await server.call('GET', BOARD_PATH)).status, 500);
    assert.deepEqual(JSON.parse(await readFile(join(folder, BOARD_FILE), 'utf8')), {format: BOARD_FORMAT, version: 2, players: []});
  });

  await test('a hand-edited board with a byte-order mark is still read, and one with rows the game cannot read is kept aside before it is rewritten', async () => {
    const folder = join(root, 'edited');
    const server = await serve({folder});
    await mkdir(folder, {recursive: true});
    const good = {format: BOARD_FORMAT, version: 1, players: [{name: 'Kyle', events: {freestyle: {score: 5, at: at(1)}}}]};
    await writeFile(join(folder, BOARD_FILE), '﻿' + JSON.stringify(good));
    assert.deepEqual((await server.call('GET', BOARD_PATH)).json.board.players.map(row => row.name), ['Kyle']);
    assert.deepEqual(await server.names(), [BOARD_FILE], 'a clean board is not copied aside');
    const lossy = {...good, players: [...good.players, {name: 'Typo', events: {freestyle: {score: '900', at: at(2)}}}]};
    await writeFile(join(folder, BOARD_FILE), JSON.stringify(lossy));
    assert.equal((await server.call('GET', BOARD_PATH)).status, 200);
    assert.deepEqual(await server.names(), [BOARD_FILE], 'reading writes nothing');
    assert.equal((await server.put({name: 'Wim', bests: {freestyle: 7}})).status, 200);
    const names = await server.names();
    const kept = names.find(name => name.startsWith('show-night-board-unreadable-'));
    assert.ok(kept, names.join());
    assert.deepEqual(JSON.parse(await readFile(join(folder, kept), 'utf8')), lossy);
    assert.deepEqual(JSON.parse(await readFile(join(folder, BOARD_FILE), 'utf8')).players.map(row => row.name), ['Kyle', 'Wim']);
  });

  await test('a write cut off by a crash leaves a temporary file that does not stop the next write', async () => {
    const folder = join(root, 'stale');
    const server = await serve({folder});
    await server.put({name: 'Seed', bests: {freestyle: 1}});
    await writeFile(join(folder, '.' + BOARD_FILE + '.tmp'), 'half');
    assert.equal((await server.put({name: 'Kyle', bests: {freestyle: 2}})).status, 200);
    assert.deepEqual(await server.names(), [BOARD_FILE]);
  });

  await test('a failed write answers an error and leaves the board as it was', async () => {
    const folder = join(root, 'failing');
    const server = await serve({folder});
    await server.put({name: 'Kyle', bests: {freestyle: 5}});
    const broken = await serve({folder, files: {mkdir: async () => {}, open: async () => { throw Object.assign(new Error('disk'), {code: 'ENOSPC'}); },
      rename: async () => {}, unlink: async () => {}}});
    assert.equal((await broken.put({name: 'Wim', bests: {freestyle: 6}})).status, 500);
    assert.deepEqual((await server.call('GET', BOARD_PATH)).json.board.players.map(row => row.name), ['Kyle']);
  });

  await test('only the live server on its own port keeps the board, and the quick and QA builds do not', async () => {
    const mounted = preview => {
      let used = 0;
      showBoardPlugin().configurePreviewServer({config: {preview}, middlewares: {use: () => used++}});
      return used;
    };
    assert.equal(mounted({port: 5174}), 1);
    for (const port of [5175, 5188, 5195, undefined]) assert.equal(mounted({port}), 0);
    assert.equal(showBoardPlugin().configureServer, undefined);
    assert.ok(config.plugins.some(plugin => plugin.name === 'duel-show-board'));
    const qa = (await import('./vite-qa.config.js')).default;
    assert.ok(!qa.plugins.some(plugin => plugin.name === 'duel-show-board'));
  });

  await test('the game client reads and writes the file through the server and shares one board', async () => {
    const server = await serve();
    const kyle = createShowBoard({live: true, fetchImpl: server.fetchImpl}), gratian = createShowBoard({live: true, fetchImpl: server.fetchImpl});
    assert.equal(kyle.status, 'loading');
    assert.equal(await kyle.submit('Kyle', {freestyle: 400}), true);
    assert.equal(kyle.status, 'ready');
    await gratian.submit('Gratian', {freestyle: 800});
    assert.equal(gratian.board.players.length, 2);
    assert.equal(kyle.board.players.length, 1, 'the other page has not asked yet');
    assert.equal(await kyle.refresh(), true);
    assert.deepEqual(kyle.board.players.map(row => row.name), ['Kyle', 'Gratian']);
    assert.deepEqual(kyle.standing('Kyle', 'freestyle'), {rank: 2, of: 2, score: 400});
    let heard = 0;
    const stop = kyle.onChange(() => heard++);
    const before = kyle.version;
    await kyle.submit('Kyle', {freestyle: 400});
    assert.equal(kyle.version, before, 'the same message changes nothing');
    await kyle.submit('Kyle', {freestyle: 999});
    assert.ok(kyle.version > before && heard === 1);
    stop();
    assert.equal(await kyle.sync('Gratian', {}), true, 'a player with no scores only reads');
    assert.equal(await kyle.sync('Gratian', {'high-jump': 3}), true, 'a player with scores is added');
    assert.equal(kyle.standing('Gratian', 'high-jump').rank, 1);
  });

  await test('the client keeps working when the server is old, slow or silent, and sends everything again next time', async () => {
    const html = async () => ({ok: true, status: 200, headers: {get: () => 'text/html'}, json: async () => { throw new Error('html'); }});
    const old = createShowBoard({live: true, fetchImpl: html});
    assert.equal(await old.refresh(), false);
    assert.equal(old.status, 'unavailable');
    assert.equal(await old.submit('Kyle', {freestyle: 5}), false);
    assert.equal(old.standing('Kyle', 'freestyle').rank, 1, 'the session still shows the player');
    const down = createShowBoard({live: true, fetchImpl: async () => { throw new Error('offline'); }});
    assert.equal(await down.submit('Kyle', {freestyle: 5}), false);
    assert.equal(down.status, 'error');
    assert.equal(down.standing('Kyle', 'freestyle').rank, 1);
    const refusing = createShowBoard({live: true, fetchImpl: async () => ({ok: false, status: 500, headers: {get: () => 'application/json'}, json: async () => ({error: 'failed'})})});
    await refusing.refresh();
    assert.equal(refusing.status, 'error');
    const server = await serve();
    let calls = 0;
    const flaky = createShowBoard({live: true, fetchImpl: (path, init) => ++calls === 1 ? Promise.reject(new Error('slow')) : server.fetchImpl(path, init)});
    await flaky.submit('Kyle', {freestyle: 5, 'long-jump': 9});
    await flaky.submit('Kyle', {freestyle: 5, 'long-jump': 9});
    assert.equal(flaky.status, 'ready');
    assert.deepEqual((await server.call('GET', BOARD_PATH)).json.board.players[0].events['long-jump'].score, 9);
  });

  await test('outside the live game the board lives in memory and never calls the network', async () => {
    const board = createShowBoard({fetchImpl: () => { throw new Error('no network'); }});
    assert.equal(board.status, 'memory');
    assert.equal(await board.submit('Kyle', {freestyle: 5}), true);
    assert.equal(await board.refresh(), false);
    assert.equal(board.standing('Kyle', 'freestyle').rank, 1);
    assert.equal(createShowBoard().status, 'memory');
  });

  await test('the board screen shows the rows, marks the player, tells a stranger how to get on, and escapes names', () => {
    let board = emptyBoard();
    for (let index = 0; index < 12; index++) board = mergeBests(board, {name: 'P' + index, bests: {freestyle: 1000 - index * 10}}, at(1)).board;
    board = mergeBests(board, {name: '<b onclick=x>Kyle</b>', bests: {freestyle: 5}}, at(2)).board;
    const common = {board, escapeHTML};
    const all = boardPanel({...common, status: 'ready', name: 'P3'});
    assert.match(all, /bowl-board-panel/);
    assert.match(all, /data-action="show-board-close"/);
    assert.equal((all.match(/data-action="show-board-event"/g) ?? []).length, 1 + BOARD_TABS.length);
    assert.match(all, /data-event="all"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-event="all"/);
    assert.match(all, /<tr class="bowl-board-mine"><td>4<\/td><td>P3 <b>YOU<\/b>/);
    assert.match(all, /1 of 7/);
    assert.ok(!/<b onclick/.test(all), 'a name never becomes markup');
    assert.match(boardPanel({...common, status: 'ready', name: '<b onclick=x>Kyle</b>', event: 'freestyle'}), /bowl-board-gap[\s\S]*&lt;b onclick=x&gt;Kyle&lt;\/b&gt; <b>YOU<\/b>/);
    const stranger = boardPanel({...common, status: 'ready', name: 'New Person', event: 'freestyle'});
    assert.ok(stranger.includes(BOARD_LINES.notOn));
    assert.ok(!stranger.includes('bowl-board-mine'));
    assert.equal(boardRows(board, 'freestyle', 'P3').top.length, 10);
    const blank = boardPanel({board: emptyBoard(), status: 'ready', name: 'Kyle', escapeHTML});
    assert.ok(blank.includes(BOARD_LINES.empty));
    assert.ok(boardPanel({board: emptyBoard(), status: 'loading', name: 'Kyle', escapeHTML}).includes(BOARD_LINES.loading));
    assert.ok(boardPanel({...common, status: 'memory', name: 'P1'}).includes(BOARD_LINES.sessionOnly));
    assert.ok(boardPanel({...common, status: 'error', name: 'P1'}).includes(BOARD_LINES.behind));
    assert.ok(!boardPanel({...common, status: 'ready', name: 'P1'}).includes(BOARD_LINES.sessionOnly));
  });

  await test('the cards after a night say where the new best stands, and say nothing when the player is not on the board', () => {
    const board = createShowBoard();
    assert.deepEqual(boardStandingLines(board, 'Kyle', ['freestyle']), []);
    board.submit('Kyle', {freestyle: 300, 'car-crush': 40});
    board.submit('Wim', {freestyle: 900});
    assert.deepEqual(boardStandingLines(board, 'Kyle', ['freestyle', 'carCrush']),
      [`You are 2nd of 2 on the ${BOWL_EVENT_NAMES.freestyle} board.`, `You are first on the ${BOWL_EVENT_NAMES.carCrush} board.`]);
    assert.deepEqual(boardStandingLines(board, 'Kyle', ['scrapasaurus', 'nonsense']), []);
    assert.deepEqual(boardStandingLines(null, 'Kyle', ['freestyle']), []);
    assert.deepEqual(boardStandingLines(board, 'Kyle'), []);
    assert.match(BOARD_LINES.standing('Long Jump', 11, 20), /11th of 20/);
    assert.match(BOARD_LINES.standing('Long Jump', 22, 30), /22nd/);
    assert.match(BOARD_LINES.standing('Long Jump', 3, 30), /3rd/);
  });

  await test('the board speaks plainly, and never says how to reach the Bowl', () => {
    const words = JSON.stringify(Object.values(BOARD_LINES).map(value => typeof value === 'function' ? value(3, 5) + value('Long Jump', 2, 5) : value));
    assert.ok(!/—/.test(words), 'no long dash');
    assert.ok(!/wasteland|gate|easter|secret|hidden/i.test(words), words);
  });

  await test('after a night is saved the Bowl sends the player\'s bests to the board, once saved and only then', async () => {
    const sent = [];
    const board = {submit: async (name, bests) => { sent.push([name, bests]); return true; }};
    const host = {showBoard: board, player: {name: 'Kyle'}, profile: {bowl: {bestScores: {freestyle: 700, 'nope': 3}}}};
    const controller = createBowlController(host);
    controller._shareBests(true);
    controller._shareBests(false);
    assert.deepEqual(sent, [['Kyle', {freestyle: 700}]]);
    host.profile = {};
    controller._shareBests(true);
    assert.equal(sent.length, 1, 'no scores, nothing to send');
    const failing = createBowlController({...host, profile: {bowl: {bestScores: {freestyle: 1}}}, showBoard: {submit: async () => { throw new Error('x'); }}});
    failing._shareBests(true);
    // A night whose save fails sends nothing.
    const unsaved = [];
    const lost = createBowlController({showBoard: {submit: async (...message) => { unsaved.push(message); }}, runId: 1, duel: {state: {playerId: 'p1'}},
      player: {id: 'p1', name: 'Kyle'}, profile: {wasteland: {version: 1, scrap: 0}}, _refreshPlayer() {}, _saveProfile: () => false, _showNightCue() {}});
    lost._bowlRun = {runId: 1, playerId: 'p1', settled: null};
    lost._settleShowNight({night: 1, won: true, playerId: 'p1', bests: {freestyle: 700}}, lost.host.duel.state);
    assert.deepEqual(unsaved, []);
    assert.equal(lost._bowlRun.settled.saved, false);
    createBowlController({player: {name: 'Kyle'}, profile: {bowl: {bestScores: {freestyle: 1}}}})._shareBests(true);
  });

  // SHOW-NIGHT-EGG-LOCK: the menu button, the board link, the school and the turns show all ask this one answer.
  const nightFor = (profile, titanBowl = true) => createBowlController({
    profile, _switches: () => ({enabled: name => name === 'titan-bowl' && titanBowl})}).showNightAvailable();
  await test('a fresh profile that has not found the Wasteland gate gets no Show Night, and nothing is written', () => {
    const fresh = Object.freeze({wasteland: Object.freeze({version: 1, scrap: 0, discoveredGate: false})});
    assert.equal(nightFor(fresh), false);
    assert.equal(nightFor({}), false, 'a profile with no Wasteland and no Bowl record');
    assert.deepEqual(fresh, {wasteland: {version: 1, scrap: 0, discoveredGate: false}}, 'the profile is untouched');
  });
  await test('a profile that has found the gate gets Show Night, and only while the titan-bowl switch is on', () => {
    const found = {wasteland: {version: 1, scrap: 0, discoveredGate: true}};
    assert.equal(nightFor(found), true);
    assert.equal(nightFor(found, false), false, 'the switch still decides first');
  });
  await test('a profile with a Show Night record keeps Show Night without the gate', () => {
    for (const bowl of [{nightsWon: [1]}, {bestScores: {freestyle: 700}}, {foundTricks: [SECRETS[0].id]},
      {school: {version: 1, offered: true, completed: []}}]) {
      const profile = {wasteland: {version: 1, discoveredGate: false}, bowl: {version: 1, ...bowl}};
      assert.equal(holdsBowlRecord(profile), true, JSON.stringify(bowl));
      assert.equal(nightFor(profile), true, JSON.stringify(bowl));
    }
    assert.equal(nightFor({bowl: {version: 1, nightsWon: [], bestScores: {}}}), false, 'an empty Bowl record is no record');
  });

  await test('a won night puts the player on the board and the night card says where they stand', async () => {
    const showBoard = createShowBoard();
    const state = {playerId: 'p1'};
    const host = {showBoard, runId: 1, duel: {state}, player: {id: 'p1', name: 'Kyle'}, profile: {wasteland: {version: 1, scrap: 0}},
      _refreshPlayer() {}, _saveProfile: () => true, _showNightCue() {}};
    const controller = createBowlController(host);
    controller._bowlRun = {runId: 1, playerId: 'p1', settled: null};
    assert.equal(controller._settleShowNight({night: 1, won: true, playerId: 'p1', bests: {freestyle: 700, carCrush: 40}}, state), true);
    await new Promise(done => setTimeout(done, 0));
    const settled = controller._bowlRun.settled;
    assert.deepEqual(settled.bests.sort(), ['carCrush', 'freestyle']);
    assert.deepEqual(showBoard.board.players.map(row => [row.name, row.events.freestyle?.score, row.events['car-crush']?.score]), [['Kyle', 700, 40]]);
    const lines = boardStandingLines(showBoard, 'Kyle', settled.bests);
    assert.equal(lines.length, 2);
    assert.ok(lines.includes(`You are first on the ${BOWL_EVENT_NAMES.freestyle} board.`));
    assert.ok(lines.includes(`You are first on the ${BOWL_EVENT_NAMES.carCrush} board.`));
    // The same night again pays and records nothing, and the board does not change.
    const before = showBoard.version;
    controller._bowlRun = {runId: 1, playerId: 'p1', settled: null};
    controller._settleShowNight({night: 1, won: true, playerId: 'p1', bests: {freestyle: 700}}, state);
    await new Promise(done => setTimeout(done, 0));
    assert.equal(showBoard.version, before);
  });
} finally {
  for (const server of servers) server.close();
  await rm(root, {recursive: true, force: true});
}
console.log(`Show Night board tests: ${passes} passed, ${failures.length} failed.`);
if (failures.length) process.exitCode = 1;
