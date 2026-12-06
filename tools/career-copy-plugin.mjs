// SAVE-COPY-FILES: every career save also goes into an ordinary file on this laptop, because Chrome has twice deleted
// the game's own storage. Only the live preview server on localhost:5174 mounts this. It answers the page that this
// server itself served and nothing else, and nothing it receives leaves the laptop.
import {randomBytes} from 'node:crypto';
import {mkdir, open, readdir, readFile, rename, stat, unlink} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {Worker} from 'node:worker_threads';

export const SAVES_ENV = 'DUEL_SAVES_DIR';
export const LIVE_PORT = 5174;
export const COPY_PATH = '/__duel/career-copy';
export const LEFTOVER_FORMAT = 'the-duel-leftover';
export const MAX_COPY_BYTES = 25 * 1024 * 1024;
export const KEEP_NEWEST = 20;
export const KEEP_DAYS = 30;
// career-<write number>-<UTC time>-<random>.json. The write number gives the order, so a wrong clock cannot
// make an older copy look newer. Pruning only ever touches names of exactly this shape.
const COPY_NAME = /^career-(\d{8})-(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z-[0-9a-f]{6}\.json$/;
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export function savesFolder(env = process.env, home = homedir()) {
  if (env[SAVES_ENV]) return resolve(env[SAVES_ENV]);
  return join(env.USERPROFILE || home, 'Documents', 'The Duel', 'saves');
}

export function copyRow(name) {
  const match = COPY_NAME.exec(name);
  if (!match) return null;
  const [, number, day, hour, minute, second, milli] = match;
  return {name, number: Number(number), savedAt: `${day}T${hour}:${minute}:${second}.${milli}Z`};
}

const localDay = savedAt => {
  const date = new Date(savedAt);
  return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
};

// The newest 20 copies, and the newest copy of each of the last 30 days that have one. Counting days that have a copy,
// not calendar days, means a long break from the game never thins the older days out.
export function copiesToKeep(names) {
  const rows = names.map(copyRow).filter(Boolean).sort((a, b) => b.number - a.number || b.name.localeCompare(a.name));
  const keep = new Set(rows.slice(0, KEEP_NEWEST).map(row => row.name));
  const days = new Set();
  for (const row of rows) {
    const day = localDay(row.savedAt);
    if (days.has(day)) continue;
    if (days.size >= KEEP_DAYS) continue;
    days.add(day);
    keep.add(row.name);
  }
  return keep;
}

async function copyNames(folder) {
  let names;
  try { names = await readdir(folder); }
  catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return names.filter(name => copyRow(name));
}

// A copy is complete or absent: it is written under another name, flushed to the disk and then renamed.
export async function writeWhole(folder, name, bytes, files) {
  await files.mkdir(folder, {recursive: true});
  const temporary = join(folder, '.' + name + '.tmp');
  try {
    const handle = await files.open(temporary, 'wx');
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await files.rename(temporary, join(folder, name));
  } catch (error) {
    await files.unlink(temporary).catch(() => {});
    throw error;
  }
}

export const stamp = date => date.toISOString().replace(/[:.]/g, '-');

// The same rules the game uses to accept a career file. Each check loads them afresh in its own thread, so a release
// that adds a car or a story step is accepted by a game server that was never restarted.
const CHECK = `const {parentPort, workerData} = require('node:worker_threads');
import(workerData.module).then(game => game.parseCareerExport(workerData.text))
  .then(() => parentPort.postMessage(''), error => parentPort.postMessage(String(error.message || error)));`;
export function freshGameCheck(text, module = new URL('../src/career-backup.js', import.meta.url).href) {
  return new Promise((resolvePromise, reject) => {
    const worker = new Worker(CHECK, {eval: true, workerData: {module, text}});
    worker.once('message', problem => problem ? reject(new Error(problem)) : resolvePromise());
    worker.once('error', reject);
    worker.once('exit', () => reject(new Error('The career check stopped.')));
  });
}

// The page this server served, on this laptop, and nothing else. Returns why a request is refused, or ''.
export function sameLaptopRefusal(request, port = LIVE_PORT) {
  const host = 'localhost:' + port, origin = 'http://' + host;
  if (!LOOPBACK.has(request.socket?.remoteAddress)) return 'not this laptop';
  if (String(request.headers.host).toLowerCase() !== host) return 'wrong host';
  const from = request.headers.origin;
  if (from !== undefined && from !== origin) return 'wrong origin';
  // Browsers leave Origin off a same-origin read, never off a write.
  if (from === undefined && !['GET', 'HEAD'].includes(request.method)) return 'no origin';
  const site = request.headers['sec-fetch-site'];
  if (site !== undefined && site !== 'same-origin' && site !== 'none') return 'another site';
  return '';
}

export function careerCopyMiddleware({
  folder = savesFolder(), port = LIVE_PORT, maxBytes = MAX_COPY_BYTES, now = () => new Date(), parse,
  files = {mkdir, open, rename, unlink}, log = message => console.warn(message),
} = {}) {
  let queue = Promise.resolve();
  const check = async text => (parse ?? freshGameCheck)(text);
  // One write at a time, so write numbers never repeat.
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

  const refusal = request => sameLaptopRefusal(request, port);

  function body(request) {
    return new Promise((resolvePromise, reject) => {
      const chunks = [];
      let size = 0, tooLarge = Number(request.headers['content-length']) > maxBytes;
      request.on('data', chunk => {
        size += chunk.length;
        if (size > maxBytes) { tooLarge = true; chunks.length = 0; }
        if (!tooLarge) chunks.push(chunk);
      });
      request.on('end', () => resolvePromise(tooLarge ? null : Buffer.concat(chunks)));
      request.on('aborted', () => reject(new Error('The copy was cut off.')));
      request.on('error', reject);
    });
  }

  async function saveCopy(bytes) {
    const rows = (await copyNames(folder)).map(copyRow);
    const number = rows.reduce((highest, row) => Math.max(highest, row.number), 0) + 1;
    const name = 'career-' + String(number).padStart(8, '0') + '-' + stamp(now()) + '-' +
      randomBytes(3).toString('hex') + '.json';
    await writeWhole(folder, name, bytes, files);
    // Old copies go only after the new one is safely on the disk, and a failure here loses nothing.
    try {
      const names = await copyNames(folder), keep = copiesToKeep(names);
      keep.add(name);
      for (const old of names) if (!keep.has(old)) await files.unlink(join(folder, old));
    } catch (error) { log('Old career copies could not be removed: ' + error.code); }
    return copyRow(name);
  }

  async function latest(response) {
    const rows = (await copyNames(folder)).map(copyRow).sort((a, b) => b.number - a.number);
    for (const row of rows) {
      try {
        const path = join(folder, row.name);
        if ((await stat(path)).size > maxBytes) continue;
        const text = await readFile(path, 'utf8');
        await check(text);
        return answer(response, 200, {found: true, savedAt: row.savedAt, text});
      } catch (error) { log('A career copy could not be read and was skipped: ' + (error.code ?? error.message)); }
    }
    // "No copy" is only said when there really is none: copies that cannot be read are a fault, not an empty folder.
    if (rows.length) return answer(response, 500, {error: 'no readable copy'});
    return answer(response, 200, {found: false});
  }

  async function handle(request, response, route) {
    const refused = refusal(request);
    if (refused) { request.resume(); return answer(response, 403, {error: refused}); }
    if (route === '/latest' || route === '/list') {
      if (request.method !== 'GET') { request.resume(); return answer(response, 405, {error: 'read only'}); }
      if (route === '/latest') return latest(response);
      const rows = (await copyNames(folder)).map(copyRow).sort((a, b) => b.number - a.number);
      const copies = [];
      for (const row of rows) copies.push({savedAt: row.savedAt, size: (await stat(join(folder, row.name))).size});
      return answer(response, 200, {copies});
    }
    if (route !== '' && route !== '/leftover') { request.resume(); return answer(response, 404, {error: 'unknown'}); }
    if (request.method !== 'PUT') { request.resume(); return answer(response, 405, {error: 'write only'}); }
    if (!String(request.headers['content-type']).startsWith('application/json')) {
      request.resume();
      return answer(response, 415, {error: 'not a career file'});
    }
    const bytes = await body(request);
    if (bytes === null) return answer(response, 413, {error: 'too large'});
    const text = bytes.toString('utf8');
    if (route === '/leftover') {
      // What is left in Chrome before a recovery. It is kept beside the copies, never pruned and never loaded.
      let value;
      try { value = JSON.parse(text); } catch { return answer(response, 422, {error: 'not a leftover file'}); }
      if (value?.format !== LEFTOVER_FORMAT) return answer(response, 422, {error: 'not a leftover file'});
      const name = 'leftover-' + stamp(now()) + '-' + randomBytes(3).toString('hex') + '.json';
      await inTurn(() => writeWhole(folder, name, bytes, files));
      return answer(response, 200, {saved: true, name});
    }
    try { await check(text); }
    catch (error) {
      log('A career copy was refused: ' + error.message);
      return answer(response, 422, {error: 'not a career file'});
    }
    const row = await inTurn(() => saveCopy(bytes));
    return answer(response, 200, {saved: true, savedAt: row.savedAt});
  }

  return (request, response, next) => {
    const path = String(request.url ?? '').split('?')[0];
    if (path !== COPY_PATH && !path.startsWith(COPY_PATH + '/')) return next();
    handle(request, response, path.slice(COPY_PATH.length)).catch(error => {
      log('The career copy request failed: ' + (error.code ?? error.message));
      if (!response.headersSent) answer(response, 500, {error: 'failed'});
    });
  };
}

// Only `vite preview` has this hook used: the dev server never mounts it, and the QA config does not load it.
export function careerCopyPlugin({port = LIVE_PORT, ...options} = {}) {
  return {
    name: 'duel-career-copy',
    configurePreviewServer(server) {
      // A staged or check preview on another port gets no saves folder at all.
      if (server.config.preview?.port !== port) return;
      server.middlewares.use(careerCopyMiddleware({port, ...options}));
    },
  };
}
