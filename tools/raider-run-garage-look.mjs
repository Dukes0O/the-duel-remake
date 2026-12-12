// Raider Run's garage look sheet (docs/board/cards/RAIDER-RUN-LOADOUT.md, "Checks": "a look sheet of the garage is
// Claude's"): five pictures of the garage screen drawn by the game's own scene (arcade/games/raider-run/scene.js) and
// words (hud.js) at 1920 by 1080. Each garage is reached the way a player reaches it, by the go's own rules and the
// garage's keys (up, down, left, right and fire, one press a frame), never by moving a cursor by hand:
//   1. the three equipment rows, the cursor on the main gun;
//   2. an owned item browsed to but not equipped;
//   3. an equipped item;
//   4. a refusal for want of stars (fire pressed on a 60-star item with 20 stars);
//   5. both drivers' garages at once, each cursor on its own row.
// Each picture first checks that the garage is in the state it is meant to show, and fails if not. Usage:
//   node tools/raider-run-garage-look.mjs [output.jpg]
// It serves the repository on a private port, draws in a headless Chrome with a throwaway profile (software drawing),
// and writes the sheet (default .evidence/raider-run-garage-look/sheet.jpg) with each picture at full size beside it.
// It reads and writes no save (progress is built in the page) and makes no outside request. Take a laptop turn first.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? join(root, '.evidence/raider-run-garage-look/sheet.jpg'));
const sleep = ms => new Promise(done => setTimeout(done, ms));
const WIDTH = 1920, HEIGHT = 1080;

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000;overflow:hidden">
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>
import * as R from '/arcade/games/raider-run/rules.js';
import {createScene} from '/arcade/games/raider-run/scene.js';
import {createHud} from '/arcade/games/raider-run/hud.js';
const scene = createScene(window, document), hud = createHud(document);
await scene.prepare();
await scene.assets.all();
const look = {initials: 'KYL', high: 25000};
const ROW = {main: 2 + R.UPGRADES.length, special: 3 + R.UPGRADES.length, defence: 4 + R.UPGRADES.length};
// A record from a player who has cleared the first stage and bought a few upgrades.
function record({stars = 140, systems = {}, equipment = {}} = {}) {
  const progress = R.newProgress();
  progress.medals[R.medalKey(1, 0)] = R.MEDAL_BITS.cleared | R.MEDAL_BITS.most;
  progress.stars = stars;
  Object.assign(progress.up, {gun: 2, wings: 1, armour: 1});
  Object.assign(progress.systems, systems);
  Object.assign(progress.equipment, equipment);
  return progress;
}
// A go opened in its garage, then the presses: each is [player, key], pressed for one frame and let go the next.
function garage(progress, presses, {two = false, second = null} = {}) {
  const go = R.newGo(21, progress);
  if (two) { R.enableTwoPlayer(go); if (second) Object.assign(go.progress.second, second); }
  const events = [];
  events.push(...R.stepGo(go, [{}, {}], R.WAIT_SECONDS + .02));
  if (go.phase !== 'garage') throw new Error('the go did not open in its garage (' + go.phase + ')');
  for (const [player, key] of presses) {
    const inputs = [{}, {}]; inputs[player] = {[key]: true};
    events.push(...R.stepGo(go, inputs, R.STEP_SECONDS), ...R.stepGo(go, [{}, {}], R.STEP_SECONDS));
  }
  for (let i = 0; i < 20; i++) events.push(...R.stepGo(go, [{}, {}], R.STEP_SECONDS));
  return {go, events};
}
const down = (n, player = 0) => Array.from({length: n}, () => [player, 'down']);
const named = (go, index, slot) => R.EQUIPMENT[slot][go.garage.browsing[index][slot] ?? go.progress.equipment[slot + index]];
const expect = (ok, what) => { if (!ok) throw new Error(what); };
const SHOTS = [
  ['The three equipment rows, the cursor on the main gun', () => {
    const {go} = garage(record(), down(ROW.main));
    expect(go.garage.cursor === ROW.main, 'the cursor is not on the main gun row');
    return go;
  }],
  ['An owned item, not equipped: SCATTER GUN level 2', () => {
    const {go} = garage(record({systems: {scatter: 2}}), [...down(ROW.main), [0, 'right']]);
    expect(named(go, 0, 'main') === 'scatter' && go.progress.equipment.main0 === 0, 'the scatter gun is not browsed, or is equipped');
    return go;
  }],
  ['An equipped item: ARMOUR PLATE level 1, on', () => {
    const {go} = garage(record({systems: {plate: 1}, equipment: {defence0: 1}}), down(ROW.defence));
    expect(named(go, 0, 'defence') === 'plate' && go.progress.equipment.defence0 === 1, 'the armour plate is not the equipped defence');
    return go;
  }],
  ['A refusal: fire on HIT SHIELD (60 stars) with 20 stars', () => {
    const {go, events} = garage(record({stars: 20}), [...down(ROW.defence), [0, 'right'], [0, 'right'], [0, 'right'], [0, 'buy']]);
    expect(named(go, 0, 'defence') === 'block', 'the hit shield is not browsed');
    expect(events.some(e => e.type === 'refused') && !go.progress.systems.block && go.progress.stars === 20, 'the purchase was not refused');
    expect(go.garage.refused[0] > 0 && go.garage.short[0] === 40, 'the refusal is not on the screen with the 40 stars still needed');
    return go;
  }],
  ['Two drivers: player 1 on the main gun, player 2 on the defence', () => {
    const {go} = garage(record({systems: {scatter: 1, pull: 1}}), [...down(ROW.main), [0, 'right'], ...down(ROW.defence, 1), [1, 'right'], [1, 'right']],
      {two: true, second: {stars: 75}});
    expect(go.joined && go.garage.cursors[0] === ROW.main && go.garage.cursors[1] === ROW.defence, 'the two cursors are not on their rows');
    expect(named(go, 1, 'defence') === 'pull', 'player 2 is not browsing the star magnet');
    return go;
  }],
];
const COLS = 3, SCALE = 0.4, w = ${WIDTH} * SCALE, h = ${HEIGHT} * SCALE, bar = 40 * SCALE + 14, gap = 10;
const sheet = document.createElement('canvas');
sheet.width = COLS * (w + gap) + gap;
sheet.height = Math.ceil(SHOTS.length / COLS) * (h + bar + gap) + gap;
const out = sheet.getContext('2d');
out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const gl = scene.renderer.domElement, full = document.createElement('canvas');
full.width = ${WIDTH}; full.height = ${HEIGHT};
const frames = [], failures = [];
for (const [i, [name, make]] of SHOTS.entries()) {
  const x = gap + (i % COLS) * (w + gap), y = gap + Math.floor(i / COLS) * (h + bar + gap);
  try {
    const go = make();
    scene.reset();
    scene.frame(go, [], go.seconds, performance.now());
    const stats = scene.stats();
    hud.size(stats.width, stats.height, stats.ratio);
    // Clock 0: the chosen row's pulsing highlight at its middle strength.
    hud.draw(go, look, 0);
    const f = full.getContext('2d');
    f.drawImage(gl, 0, 0, ${WIDTH}, ${HEIGHT});
    f.drawImage(hud.canvas, 0, 0, ${WIDTH}, ${HEIGHT});
    frames.push(full.toDataURL('image/jpeg', .9));
    out.drawImage(full, x, y + bar, w, h);
  } catch (error) { failures.push(name + ': ' + error.message); frames.push(null); }
  out.fillStyle = '#f2e6c8'; out.font = Math.round(26 * SCALE + 8) + 'px sans-serif';
  out.fillText((i + 1) + '  ' + name, x, y + bar - 10);
}
// The sheet at the best quality that keeps it within the 500 KB a round sheet may be (tools/test-review-evidence.mjs).
let quality = .85, data = sheet.toDataURL('image/jpeg', quality);
while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
window.__done = {sheet: data, quality, frames, failures, names: SHOTS.map(s => s[0])};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.json': 'application/json'};
const server = createServer((request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html'}); response.end(page); return; }
  // The game's server serves public/ at its root.
  if (path.startsWith('/assets/')) path = '/public' + path;
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root + '/') && !file.startsWith(root + '\\') || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
// A headless Chrome in a throwaway profile, driven over its DevTools socket, as the browser harness drives it.
const chromePath = [process.env.DUEL_CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean).find(path => existsSync(path));
if (!chromePath) throw new Error('Chrome was not found. Set DUEL_CHROME_PATH to chrome.exe.');
const profile = mkdtempSync(join(tmpdir(), 'duel-garage-look-'));
const chrome = spawn(chromePath, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
  '--disable-extensions', '--mute-audio', '--enable-unsafe-swiftshader', `--window-size=${WIDTH},${HEIGHT}`,
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], {windowsHide: true, stdio: 'ignore'});
let socket;
try {
  let port = 0;
  for (let i = 0; i < 200 && !port; i++) {
    try { port = Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0]); } catch {}
    if (!port) await sleep(100);
  }
  if (!port) throw new Error('Chrome DevTools did not start');
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(item => item.type === 'page');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0; const waiting = new Map(), problems = [];
  socket.onmessage = ({data}) => {
    const packet = JSON.parse(data);
    if (packet.id && waiting.has(packet.id)) { waiting.get(packet.id)(packet); waiting.delete(packet.id); }
    if (packet.method === 'Runtime.exceptionThrown') problems.push(packet.params.exceptionDetails.exception?.description ?? packet.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise(done => { const n = ++id; waiting.set(n, done); socket.send(JSON.stringify({id: n, method, params})); });
  const value = async expression => (await send('Runtime.evaluate', {expression, returnByValue: true})).result?.result?.value;
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: `http://127.0.0.1:${server.address().port}/`});
  const end = Date.now() + 600000;
  while (!(await value('!!window.__done')) && !problems.length && Date.now() < end) await sleep(500);
  const done = await value('window.__done');
  if (!done) throw new Error('the page stopped: ' + (problems.join('; ') || 'ten minutes passed'));
  mkdirSync(dirname(output), {recursive: true});
  const jpeg = data => Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(output, jpeg(done.sheet));
  done.frames.forEach((frame, i) => { if (frame) writeFileSync(join(dirname(output), `garage-${i + 1}.jpg`), jpeg(frame)); });
  console.log(`Sheet: ${output} (quality ${done.quality.toFixed(2)})`);
  done.names.forEach((name, i) => console.log(`  ${i + 1}. ${name}: ${done.frames[i] ? 'drawn' : 'MISSING'}`));
  for (const failure of done.failures) console.error('  missing: ' + failure);
  if (problems.length) console.error(problems.join('\n'));
  if (done.failures.length || problems.length) process.exitCode = 1;
} finally {
  socket?.close(); chrome.kill(); server.close();
  await sleep(500);
  rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
}
