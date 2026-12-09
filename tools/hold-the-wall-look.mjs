// Hold the Wall's look sheet (docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md): six pictures drawn by the game's own
// screen.js from real goes of its own rules: the formation as a wave opens, bunkers half eaten in the middle of a go, the
// mystery raider crossing the top, both game overs and a later wave. Round 2: each is drawn on the kit's crisp screen
// (arcade/kit/crisp.js) at 1920 by 1080, as on the laptop's window, and shrunk to half on the sheet; the first is also
// written at full size beside the sheet. Usage:
//   node tools/hold-the-wall-look.mjs [output.jpg]
// It serves the repository on a private port, draws in the pre-installed Chromium, and writes the sheet (default
// .evidence/hold-the-wall-look/sheet.jpg). It reads and writes no save and makes no outside request.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? join(root, '.evidence/hold-the-wall-look/sheet.jpg'));
const {chromium} = createRequire(import.meta.url)('playwright');

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><canvas id=sheet></canvas><script type=module>
import * as R from '/arcade/games/hold-the-wall/rules.js';
import {drawGo} from '/arcade/games/hold-the-wall/screen.js';
import {createCrispScreen} from '/arcade/kit/crisp.js';
import {COLOURS} from '/arcade/kit/letters.js';
// The scripted player, as in the rules suite: aims at the raider nearest its column, steps out from under a bomb.
function bot(go) {
  const gun = go.gun;
  if (!go.raiders.length) return {move: 0, fire: false};
  let best = null, bestScore = Infinity;
  for (const raider of go.raiders) {
    const score = Math.abs(R.raiderX(go, raider) - gun.x) - R.raiderY(go, raider) * .05;
    if (score < bestScore) { bestScore = score; best = raider; }
  }
  const threat = go.bombs.filter(bomb => Math.abs(bomb.x - gun.x) < 26 && bomb.y < R.GUN.y + R.GUN.halfHeight && R.GUN.y - bomb.y < 88).sort((p, q) => q.y - p.y)[0];
  if (threat) {
    const side = threat.x >= gun.x ? -1 : 1;
    return {move: gun.x + side * 40 < R.GUN.left || gun.x + side * 40 > R.GUN.right ? -side : side, fire: false};
  }
  const dx = R.raiderX(go, best) - gun.x;
  return {move: Math.abs(dx) < 4 ? 0 : Math.sign(dx), fire: Math.abs(dx) < 8};
}
const sweep = go => ({move: Math.floor(go.seconds / .7) % 2 === 0 ? 1 : -1, fire: true});
function run(seed, policy, until, limit = 60 * 400) {
  const go = R.newGo(seed);
  for (let i = 0; i < limit; i++) {
    const events = R.stepGo(go, go.phase === 'banner' ? {} : policy(go));
    if (until(go, events)) return go;
    if (go.over) break;
  }
  throw new Error('no such moment in seed ' + seed);
}
// The first seed in the list that has the moment asked for.
const first = (seeds, make) => { for (const seed of seeds) { try { return make(seed); } catch {} } throw new Error('no seed has that moment'); };
// A player who only dodges: the raiders march down on it.
const dodger = go => { const move = bot(go); return {move: move.fire ? 0 : move.move, fire: false}; };
const eaten = go => go.bunkers.reduce((sum, bunker) => sum + (R.BUNKER.cols * R.BUNKER.rows - R.bunkerCellsLeft(bunker)), 0);
const scenes = [
  ['A wave opens: five rows of eleven', () => { const go = R.newGo(7); for (let i = 0; i < 60 * 3; i++) R.stepGo(go, {}); return go; }, {}],
  ['The march under fire, bunkers half eaten', () => run(5, bot, go => go.phase === 'play' && go.seconds > 10 && eaten(go) > 90 && go.raiders.length < 45 && go.bombs.length >= 2), {}],
  ['The mystery raider crosses the top', () => run(3, bot, go => go.mystery && go.mystery.x > 200 && go.mystery.x < 440), {}],
  ['Game over: they reached the wall', () => first([1, 2, 3, 4, 5, 6, 7, 8], seed => run(seed, dodger, go => go.over && go.overrun)), {over: true}],
  ['Game over: the last cart is gone', () => run(2, () => ({move: 0, fire: false}), go => go.over && !go.overrun, 60 * 400), {over: true}],
  ['A later wave starts lower', () => first([1, 2, 3, 4, 5, 6, 7, 8], seed => { const go = run(seed, bot, go => go.wave >= 2 && go.phase === 'play'); for (let i = 0; i < 90; i++) R.stepGo(go, bot(go)); return go; }), {}],
];
// The window the game fills on the laptop, and the sheet at half of it.
const WIDTH = 1920, HEIGHT = 1080, w = WIDTH / 2, h = HEIGHT / 2, gap = 10, bar = 24, columns = 2;
const sheet = document.getElementById('sheet');
const rows = Math.ceil(scenes.length / columns);
sheet.width = (w + gap) * columns + gap; sheet.height = (h + bar + gap) * rows + gap;
const out = sheet.getContext('2d'); out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const screen = createCrispScreen({win: {innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1}, doc: document},
  {width: R.FIELD.width, height: R.FIELD.height, background: COLOURS.night});
screen.canvas.style.display = 'none';
const failures = [];
let full = null;
const pictures = [];
scenes.forEach(([name, make, look], i) => {
  const x = gap + (i % columns) * (w + gap), y = gap + Math.floor(i / columns) * (h + bar + gap);
  try {
    const go = make();
    screen.begin();
    drawGo(screen.ctx, go, {initials: 'KYL', high: 8000, ...look});
    out.drawImage(screen.canvas, x, y + bar, w, h);
    pictures[i] = screen.canvas.toDataURL('image/png');
    if (i === 0) full = pictures[i];
  } catch (error) { failures.push(name + ': ' + error.message); }
  out.fillStyle = '#f2e6c8'; out.font = '16px sans-serif'; out.fillText((i + 1) + '  ' + name, x, y + 17);
});
window.__done = {url: sheet.toDataURL('image/jpeg', .9), full, pictures, failures};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png'};
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html'}); response.end(page); return; }
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root + '/') || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch(process.env.DUEL_CHROME_PATH ? {executablePath: process.env.DUEL_CHROME_PATH} : {});
try {
  const tab = await browser.newPage();
  const problems = [];
  tab.on('pageerror', error => problems.push(error.message));
  tab.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  await tab.waitForFunction('window.__done', null, {timeout: 120000}).catch(() => {});
  const done = await tab.evaluate('window.__done');
  if (!done) throw new Error('the sheet did not draw: ' + problems.join('; '));
  mkdirSync(dirname(output), {recursive: true});
  writeFileSync(output, Buffer.from(done.url.split(',')[1], 'base64'));
  if (done.full) writeFileSync(join(dirname(output), 'full-size.png'), Buffer.from(done.full.split(',')[1], 'base64'));
  // Every picture at the window's full size, beside the sheet.
  done.pictures.forEach((picture, i) => { if (picture) writeFileSync(join(dirname(output), `picture-${i + 1}.png`), Buffer.from(picture.split(',')[1], 'base64')); });
  console.log('Sheet:', output);
  if (done.failures.length || problems.length) { console.error([...done.failures, ...problems].join('\n')); process.exitCode = 1; }
} finally { await browser.close(); server.close(); }
