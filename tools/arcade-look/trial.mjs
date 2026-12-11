// ARCADE-GAMES-LOOK: takes the before-and-after pictures (docs/board/looks/arcade-games-look/plan.md). Each picture is
// a moment of a real go, played by the game's own scripted players and drawn at 1920 by 1080 from the play camera,
// twice. Raider Run's look is built: its "before" is the game's own files as they were at a commit (read from git and
// served under /before/), its "after" the game in this folder. Junk Giant's sky, light and street are the game's own
// look.js, which the scene does not call yet: its "after" lays that look, and the plan for the Giant's back, over the
// game's scene from outside. Usage:
//   node tools/arcade-look/trial.mjs raider [--only 1,3] [--out folder] [--before commit] [--set shots] [--no-turn]
// `--set shots` takes the round of pictures the look judge asked for instead: the raiders' shots on each of the four
// lands and a burning wreck, each with one shot (or the fire) cut out at full size beside it and measured.
//   node tools/arcade-look/trial.mjs giant
// It serves this folder on a private port (The Duel's models and textures from public/assets, as the game's server
// serves them), opens the laptop's Chrome without a window, and writes the sheet (before on the left, after on the
// right; Raider Run's in two files of five moments), each picture at full size, and what each cost to draw, under
// .evidence/arcade-games-look/<game>/. It reads and writes no save and makes no outside request. It is a browser job:
// it takes a laptop turn (rule 7).
import {spawn, execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gate} from '../laptop-turn.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2), game = argv[0];
if (!['raider', 'giant'].includes(game)) { console.error('Usage: node tools/arcade-look/trial.mjs raider|giant [--only 1,3] [--out folder]'); process.exit(2); }
const option = name => { const at = argv.indexOf(name); return at >= 0 ? argv[at + 1] : null; };
const out = resolve(option('--out') ?? join(root, '.evidence/arcade-games-look', game));
const only = option('--only') ?? '', set = option('--set') ?? 'look';
// Raider Run before its look: Codex's two-player round, which the look was built on.
const before = option('--before') ?? 'aeeb06318';
const old = new Map();
function asItWas(path) {
  if (!old.has(path)) {
    let found = null;
    try { found = execFileSync('git', ['show', before + ':' + path], {cwd: root, maxBuffer: 64 * 1024 * 1024}); } catch { /* no such file at that commit */ }
    old.set(path, found);
  }
  return old.get(path);
}

// Three.js comes from this folder's node_modules, or from the integration folder's when this lane has none of its own.
function modules() {
  if (existsSync(join(root, 'node_modules/three'))) return join(root, 'node_modules');
  const list = execFileSync('git', ['worktree', 'list', '--porcelain'], {cwd: root, encoding: 'utf8'}).split(/\r?\n\r?\n/);
  for (const entry of list) {
    const path = /^worktree (.+)$/m.exec(entry)?.[1];
    if (path && /branch refs\/heads\/integration\/wasteland/.test(entry) && existsSync(join(path, 'node_modules/three'))) return join(path, 'node_modules');
  }
  throw Error('Three.js was not found: no node_modules here or in the integration folder.');
}
const nodeModules = modules();

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000;overflow:hidden">
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script>window.LOOK_ONLY = ${JSON.stringify(only)}; window.LOOK_SET = ${JSON.stringify(set)}; window.addEventListener('error', e => fetch('/log', {method: 'POST', body: 'error: ' + e.message + ' ' + (e.filename || '') + ':' + (e.lineno || '')}));
window.addEventListener('unhandledrejection', e => fetch('/log', {method: 'POST', body: 'rejection: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)}));</script>
<script type=module src="/tools/arcade-look/${game}-trial.js"></script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json'};
let finish = null;
const finished = new Promise(done => { finish = done; });
const body = request => new Promise(done => { const parts = []; request.on('data', part => parts.push(part)); request.on('end', () => done(Buffer.concat(parts).toString('utf8'))); });
const server = createServer(async (request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (request.method === 'POST') {
    const text = await body(request);
    response.writeHead(204); response.end();
    if (path === '/log') console.log('  page: ' + text.slice(0, 2000));
    if (path === '/done') finish(JSON.parse(text));
    return;
  }
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html', 'cache-control': 'no-store'}); response.end(page); return; }
  if (path.startsWith('/before/')) {
    const was = /^[\w./-]+$/.test(path) && !path.includes('..') ? asItWas(path.slice('/before/'.length)) : null;
    if (!was) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, {'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store'});
    response.end(was);
    return;
  }
  let file;
  if (path.startsWith('/node_modules/')) file = resolve(nodeModules, '.' + path.slice('/node_modules'.length));
  else { if (path.startsWith('/assets/')) path = '/public' + path; file = resolve(root, '.' + path); }
  const inside = file.startsWith(root + sep) || file.startsWith(nodeModules + sep);
  if (!inside || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store'});
  response.end(readFileSync(file));
});

const held = await gate('arcade-look-' + game, argv.slice(1), {browser: true, minutes: 15}).catch(cause => { console.error('trial: ' + cause.message); process.exit(2); });
await new Promise(done => server.listen(0, '127.0.0.1', done));
const chromePath = [process.env.DUEL_CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].find(path => path && existsSync(path));
if (!chromePath) { console.error('Chrome was not found. Set DUEL_CHROME_PATH to chrome.exe.'); process.exit(2); }
const profile = mkdtempSync(join(tmpdir(), 'duel-arcade-look-'));
const chrome = spawn(chromePath, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--disable-background-networking',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', '--window-size=1920,1080', `--user-data-dir=${profile}`,
  `http://127.0.0.1:${server.address().port}/`], {windowsHide: true, stdio: 'ignore'});
let code = 0;
try {
  const timer = new Promise((_, fail) => setTimeout(() => fail(Error('no pictures after 14 minutes')), 14 * 60000));
  const done = await Promise.race([finished, timer]);
  mkdirSync(out, {recursive: true});
  const jpeg = data => Buffer.from(data.split(',')[1], 'base64');
  // Junk Giant's page sends one sheet; Raider Run's sends two, five moments each.
  const sheets = done.sheets ?? [{data: done.sheet, quality: done.quality}];
  sheets.forEach((sheet, i) => writeFileSync(join(out, sheets.length > 1 ? `sheet-${i + 1}.jpg` : 'sheet.jpg'), jpeg(sheet.data)));
  for (const frame of done.frames) for (const side of ['before', 'after']) if (frame[side]) writeFileSync(join(out, `${frame.n}-${side}.jpg`), jpeg(frame[side]));
  writeFileSync(join(out, 'costs.json'), JSON.stringify(done.costs, null, 2) + '\n');
  for (const cost of done.costs) if (cost.measure) console.log(`  ${cost.n} ${cost.name}: ${cost.measure}`);
  console.log(`Sheets in ${out}: ${sheets.map(sheet => Math.round(jpeg(sheet.data).length / 1024) + ' KB at quality ' + sheet.quality.toFixed(2)).join(', ')}; drawn by ${done.drawnBy}`);
  if (done.ready) console.log(`  ready in: before ${done.ready.before} ms, after ${done.ready.after} ms`);
  for (const cost of done.costs) if (cost.after.ms) console.log(`  ${cost.n} ${cost.name}: before ${cost.before.calls} draw calls, ${cost.before.triangles} triangles, ${cost.before.ms.middle} ms a frame (95 in 100 under ${cost.before.ms.slow}); after ${cost.after.calls}, ${cost.after.triangles}, ${cost.after.ms.middle} ms (95 in 100 under ${cost.after.ms.slow})`);
  else console.log(`  ${cost.n} ${cost.name}: before ${cost.before.calls} draw calls, ${cost.before.triangles} triangles; after ${cost.after.calls}, ${cost.after.triangles}; the look's own work ${cost.lookMs} ms a frame`);
  for (const failure of done.failures) console.error('  missing: ' + failure);
  if (done.failures.length) code = 1;
} catch (cause) { console.error('trial: ' + cause.message); code = 1; }
finally {
  // Only the Chrome this tool started, by its own process.
  chrome.kill();
  server.close();
  await new Promise(done => setTimeout(done, 1500));
  try { rmSync(profile, {recursive: true, force: true}); } catch { /* Chrome may still hold a file; the temp folder is cleared with the rest */ }
  await held.done();
}
process.exit(code);
