// SHOW-LEADERBOARD: the Show Night board that everyone on this laptop shares, kept as one file in the saves folder beside
// the career copies. Only the live preview server on localhost:5174 mounts this, it answers only the page that server
// served, and nothing it receives leaves the laptop. The rules of the board are in src/show-board.js.
import {randomBytes} from 'node:crypto';
import {readFile, rename, unlink, mkdir, open} from 'node:fs/promises';
import {join} from 'node:path';
import {LIVE_PORT, sameLaptopRefusal, savesFolder, stamp, writeWhole} from './career-copy-plugin.mjs';
import {boardSize, emptyBoard, mergeBests, readBoard} from '../src/show-board.js';

export const BOARD_PATH = '/__duel/show-board';
export const BOARD_FILE = 'show-night-board.json';
export const MAX_MESSAGE_BYTES = 4096;

export function showBoardMiddleware({
  folder = savesFolder(), port = LIVE_PORT, now = () => new Date(), log = message => console.warn(message),
  files = {mkdir, open, rename, unlink},
} = {}) {
  let queue = Promise.resolve();
  // One change at a time, so two players finishing together cannot undo each other.
  const inTurn = work => {
    const result = queue.then(work, work);
    queue = result.catch(() => {});
    return result;
  };
  const answer = (response, status, body) => {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.end(JSON.stringify(body));
  };
  const file = join(folder, BOARD_FILE);
  const asideName = () => 'show-night-board-unreadable-' + stamp(now()) + '-' + randomBytes(3).toString('hex') + '.json';

  // The board on the disk. No file is an empty board. A file that is not a board is set aside under another name, so a
  // new board never overwrites it; a board from a newer game is left alone and refused.
  async function load() {
    let text;
    try { text = await readFile(file, 'utf8'); }
    catch (error) {
      if (error.code === 'ENOENT') return {board: emptyBoard(), lossy: null};
      throw error;
    }
    // A hand edit may leave a byte-order mark at the front.
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    let parsed, board;
    try { parsed = JSON.parse(text); board = readBoard(parsed); }
    catch (error) {
      if (error.code === 'OTHER_VERSION') throw error;
      await files.rename(file, join(folder, asideName()));
      log('The Show Night board could not be read and was set aside.');
      return {board: emptyBoard(), lossy: null};
    }
    // Rows the game cannot read are left out of the board, so the file as it was is kept before anything is written over it.
    return {board, lossy: boardSize(board) !== boardSize(parsed) ? text : null};
  }

  function body(request) {
    return new Promise((resolvePromise, reject) => {
      const chunks = [];
      let size = 0, tooLarge = Number(request.headers['content-length']) > MAX_MESSAGE_BYTES;
      request.on('data', chunk => {
        size += chunk.length;
        if (size > MAX_MESSAGE_BYTES) { tooLarge = true; chunks.length = 0; }
        if (!tooLarge) chunks.push(chunk);
      });
      let ended = false;
      request.on('end', () => { ended = true; resolvePromise(tooLarge ? null : Buffer.concat(chunks)); });
      request.on('aborted', () => reject(new Error('The message was cut off.')));
      request.on('close', () => { if (!ended) reject(new Error('The message was cut off.')); });
      request.on('error', reject);
    });
  }

  async function handle(request, response) {
    const refused = sameLaptopRefusal(request, port);
    if (refused) { request.resume(); return answer(response, 403, {error: refused}); }
    if (request.method === 'GET') return answer(response, 200, {board: (await inTurn(load)).board});
    if (request.method !== 'PUT') { request.resume(); return answer(response, 405, {error: 'read or write only'}); }
    if (!String(request.headers['content-type']).startsWith('application/json')) {
      request.resume();
      return answer(response, 415, {error: 'not a board message'});
    }
    const bytes = await body(request);
    if (bytes === null) return answer(response, 413, {error: 'too large'});
    let message;
    try { message = JSON.parse(bytes.toString('utf8')); } catch { return answer(response, 422, {error: 'not a board message'}); }
    const outcome = await inTurn(async () => {
      const {board, lossy} = await load();
      const merged = mergeBests(board, message, now().toISOString());
      if (merged.ok && merged.changed) {
        if (lossy !== null) {
          await writeWhole(folder, asideName(), Buffer.from(lossy), files);
          log('The Show Night board had rows that could not be read; the file as it was is kept beside it.');
        }
        // A write that was cut off by a crash leaves its temporary file; it must not stop every later write.
        await files.unlink(join(folder, '.' + BOARD_FILE + '.tmp')).catch(() => {});
        await writeWhole(folder, BOARD_FILE, JSON.stringify(merged.board), files);
      }
      return merged;
    });
    if (!outcome.ok) return answer(response, 422, {error: outcome.reason});
    return answer(response, 200, {saved: true, changed: outcome.changed, board: outcome.board});
  }

  return (request, response, next) => {
    const path = String(request.url ?? '').split('?')[0];
    if (path !== BOARD_PATH) return next();
    handle(request, response).catch(error => {
      log('The Show Night board request failed: ' + (error.code ?? error.message));
      if (!response.headersSent) answer(response, 500, {error: 'failed'});
    });
  };
}

// Like the career copies, only the live preview server on its own port gets this.
export function showBoardPlugin({port = LIVE_PORT, ...options} = {}) {
  return {
    name: 'duel-show-board',
    configurePreviewServer(server) {
      if (server.config.preview?.port !== port) return;
      server.middlewares.use(showBoardMiddleware({port, ...options}));
    },
  };
}
