// Junk Giant's look sheet, round 5 (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look" and "Round 5"): twelve pictures
// drawn by the game's own 3D scene (arcade/games/junk-giant/scene.js) and words (hud.js), at 1920 by 1080, from real
// goes of its own rules played by the scripted players: a city in play with both monsters, a building coming down, Big
// Henny's peck and a bite, a helicopter, the day's count, a monster out with its continue, a close view of each monster,
// and the Junk Giant at the play camera standing on the street, climbing, punching and hit. Usage:
//   node tools/junk-giant-look.mjs [output.jpg]
// It serves the repository on a private port (The Duel's models from public/assets, as the game's server serves them),
// draws in the pre-installed Chromium and writes the sheet (default .evidence/junk-giant-look/sheet.jpg), each picture at
// full size beside it, and what each frame cost to draw. It reads and writes no save and makes no outside request.
// The Chromium here draws in software (SwiftShader), so the costs are the page's own work, not the laptop's frame time.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? join(root, '.evidence/junk-giant-look/sheet.jpg'));
const {chromium} = createRequire(import.meta.url)('playwright');
const WIDTH = 1920, HEIGHT = 1080;

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000;overflow:hidden">
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>
import * as R from '/arcade/games/junk-giant/rules.js';
import {createScene} from '/arcade/games/junk-giant/scene.js';
import {createHud} from '/arcade/games/junk-giant/hud.js';
import {createBot} from '/tools/junk-giant-bot.mjs';
const scene = createScene(window, document), hud = createHud(document);
await scene.prepare();
await scene.assets.all();
const none = {move: 0, climb: 0, punch: false, jump: false};
const look = {initials: 'KYL', high: 20000};
// A go played by the scripted players. The second drops in a second after the day opens.
function player(seed, second = true, prepare = null) {
  const go = R.newGo(seed), a = createBot({player: 0}), b = createBot({player: 1, think: 14});
  prepare?.(go);
  let i = 0;
  return {go, step() {
    const join = second && go.monsters[1].state === 'unjoined' && i > 60 ? {...none, punch: true} : none;
    i++;
    return R.stepGo(go, [a(go), go.monsters[1].state === 'unjoined' ? join : b(go)]);
  }};
}
// Finds the step at which a moment comes, then plays the go again to it, drawing the last two seconds frame by frame
// so the breaking glass, the dust and the sparks are in the air as they would be.
function moment(seed, until, {second = true, limit = 60 * 300, prepare = null} = {}) {
  const probe = player(seed, second, prepare);
  let at = -1;
  for (let i = 0; i < limit; i++) { const events = probe.step(); if (until(probe.go, events)) { at = i; break; } }
  if (at < 0) throw new Error('no such moment in seed ' + seed);
  const play = player(seed, second, prepare);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 120 || i % 30 === 0) { scene.frame(play.go, events, play.go.seconds, performance.now()); events = []; }
  }
  return play.go;
}
const peck = R.HENNY.peckShow;
// The two monsters at least this far apart, so neither hides the other.
const apart = (go, far) => Math.abs(go.monsters[0].x - go.monsters[1].x) > far;
const ALL_SHOTS = [
  ['A city in play, both monsters', () => moment(11, go => go.phase === 'play' && go.seconds > 16 && go.monsters.every(m => m.state === 'walk') && go.monsters.some(m => m.h > 40) && Math.abs(go.monsters[0].x - go.monsters[1].x) < 140, {limit: 60 * 400})],
  ['A building coming down', () => moment(12, go => go.towers.some(t => t.state === 'down') && go.towers.some(t => t.state === 'standing') && go.monsters.every(m => m.state === 'walk'), {limit: 60 * 400})],
  ['Big Henny eats: the peck', () => moment(2, go => go.monsters[1].state === 'walk' && go.monsters[1].heldFor > .4 && go.monsters[1].peck > peck * .2 && apart(go, 50))],
  ['A helicopter over the town', () => moment(5, go => go.helis.some(h => h.state === 'hover' && h.seconds > .8) && go.shots.length > 0, {second: false, limit: 60 * 600})],
  ['The day ends: the count', () => moment(11, go => go.phase === 'count' && go.phaseSeconds < 2.2, {limit: 60 * 400})],
  ['Out of health: the continue', () => moment(8, go => go.monsters[0].state === 'out' && go.monsters[0].ask < 7.5, {second: false, prepare: go => { go.monsters[0].health = 3; }})],
  ['The Junk Giant close: a punch through a window', () => moment(11, (go, events) => go.monsters[0].punch > .08 && go.monsters[0].h > 30 && events.some(e => e.type === 'smash' || e.type === 'hole'), {second: false}), 0],
  ['Big Henny close: the dart of her peck', () => moment(2, go => go.monsters[1].state === 'walk' && go.monsters[1].h > 20 && go.monsters[1].peck > peck * .42 && go.monsters[1].peck < peck * .58 && apart(go, 60)), 1],
  // Round 5: the Junk Giant at the play camera.
  ['The Junk Giant on the street', () => moment(11, go => go.phase === 'play' && go.seconds > 3 && go.monsters[0].state === 'walk' && go.monsters[0].h === 0 && go.monsters[0].on === null && go.monsters[0].punch <= 0, {second: false})],
  ['The Junk Giant climbing', () => moment(11, go => go.monsters[0].state === 'walk' && go.monsters[0].on !== null && go.monsters[0].h > 35 && go.monsters[0].punch <= 0, {second: false})],
  ['The Junk Giant punching', () => moment(12, (go, events) => go.monsters[0].punch > .08 && go.monsters[0].h > 20 && events.some(e => e.type === 'smash' || e.type === 'hole'), {second: false})],
  ['The Junk Giant hit', () => moment(5, go => go.monsters[0].state === 'walk' && go.monsters[0].hurt > .12 && Math.floor(go.seconds * 16) % 2 === 0, {second: false, limit: 60 * 600})],
];
// Three across at 0.4 of full size keeps twelve pictures sharp within 500 KB; each is also written at full size.
// LOOK_ONLY=12 or LOOK_ONLY=9,12 draws only those pictures, to check one moment quickly.
const ONLY = ${JSON.stringify(process.env.LOOK_ONLY ?? '')}.split(',').filter(Boolean).map(Number);
const SHOTS = ALL_SHOTS.filter((_, i) => !ONLY.length || ONLY.includes(i + 1));
const COLS = ${JSON.stringify(process.env.SHEET_COLS ?? '3')} * 1, SCALE = ${JSON.stringify(process.env.SHEET_SCALE ?? '0.4')} * 1, w = ${WIDTH} * SCALE, h = ${HEIGHT} * SCALE, bar = 40 * SCALE + 14, gap = 10;
const sheet = document.createElement('canvas');
sheet.width = COLS * (w + gap) + gap;
sheet.height = Math.ceil(SHOTS.length / COLS) * (h + bar + gap) + gap;
const out = sheet.getContext('2d');
out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const gl = scene.renderer.domElement, full = document.createElement('canvas');
full.width = ${WIDTH}; full.height = ${HEIGHT};
const frames = [], failures = [], costs = [];
for (const [i, [name, make, close]] of SHOTS.entries()) {
  const x = gap + (i % COLS) * (w + gap), y = gap + Math.floor(i / COLS) * (h + bar + gap);
  try {
    const go = make();
    if (close != null) {
      const m = go.monsters[close];
      scene.closeUp({x: m.x + m.facing * 10, y: m.h + m.jump + 40, distance: 180, turn: m.facing * -.3});
    }
    const start = performance.now();
    scene.frame(go, [], go.seconds, start);
    const ms = performance.now() - start;
    const stats = scene.stats();
    hud.size(stats.width, stats.height, stats.ratio);
    hud.draw(go, look, go.seconds);
    const f = full.getContext('2d');
    f.drawImage(gl, 0, 0, ${WIDTH}, ${HEIGHT});
    f.drawImage(hud.canvas, 0, 0, ${WIDTH}, ${HEIGHT});
    frames.push(full.toDataURL('image/jpeg', .9));
    out.drawImage(full, x, y + bar, w, h);
    costs.push({name, ms: Math.round(ms * 10) / 10, calls: stats.calls, triangles: stats.triangles, day: go.day, place: go.plan.place});
    if (close != null) scene.closeUp(null);
  } catch (error) { failures.push(name + ': ' + error.message); frames.push(null); }
  out.fillStyle = '#f2e6c8'; out.font = Math.round(26 * SCALE + 8) + 'px sans-serif';
  out.fillText((i + 1) + '  ' + name, x, y + bar - 10);
}
// The sheet at the best quality that keeps it within the 500 KB a round sheet may be (tools/test-review-evidence.mjs).
let quality = ${JSON.stringify(process.env.SHEET_QUALITY ?? '0.85')} * 1, data = sheet.toDataURL('image/jpeg', quality);
while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
window.__done = {sheet: data, quality, frames, failures, costs};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json'};
const server = createServer((request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html'}); response.end(page); return; }
  // The game's server serves public/ at its root.
  if (path.startsWith('/assets/')) path = '/public' + path;
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root + '/') || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
try {
  const tab = await browser.newPage({viewport: {width: WIDTH, height: HEIGHT}, deviceScaleFactor: 1});
  const problems = [];
  tab.on('pageerror', error => problems.push(error.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  await tab.waitForFunction('window.__done', null, {timeout: 1800000});
  const done = await tab.evaluate('window.__done');
  mkdirSync(dirname(output), {recursive: true});
  const jpeg = data => Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(output, jpeg(done.sheet));
  done.frames.forEach((frame, i) => { if (frame) writeFileSync(join(dirname(output), `frame-${i + 1}.jpg`), jpeg(frame)); });
  writeFileSync(join(dirname(output), 'costs.json'), JSON.stringify(done.costs, null, 2) + '\n');
  console.log(`Sheet: ${output} (quality ${done.quality.toFixed(2)})`);
  for (const cost of done.costs) console.log(`  ${cost.name} (day ${cost.day}, ${cost.place}): ${cost.calls} draw calls, ${cost.triangles} triangles, ${cost.ms} ms`);
  for (const failure of done.failures) console.error('  missing: ' + failure);
  if (problems.length) console.error(problems.join('\n'));
  if (done.failures.length || problems.length) process.exitCode = 1;
} finally { await browser.close(); server.close(); }
