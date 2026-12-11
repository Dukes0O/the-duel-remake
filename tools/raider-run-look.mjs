// Raider Run's look sheet (docs/board/cards/ARCADE-RAIDER-RUN.md, "Done when" and "The picture"): fourteen pictures drawn
// by the game's own 3D scene (arcade/games/raider-run/scene.js) and words (hud.js), at 1920 by 1080, from real goes of
// its own rules played by the scripted players (tools/raider-run-bot.mjs): each of the four stages in play over its own
// ground, each stage's boss, a rescue, the special weapon, the medal count at a stage's end and the garage, then a wave
// of raiders arriving on the Wash and raiders on a later stage's ground. costs.json also says where each picture's boss
// and raiders are, in its pixels, for crops at full size. Usage:
//   node tools/raider-run-look.mjs [output.jpg]
// It serves the repository on a private port (The Duel's models and textures from public/assets, as the game's server
// serves them), draws in the pre-installed Chromium and writes the sheet (default .evidence/raider-run-look/sheet.jpg),
// each picture at full size beside it, and what each frame cost to draw. It reads and writes no save and makes no
// outside request. The Chromium here draws in software (SwiftShader), so the costs are the page's own work, not the
// laptop's frame time.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? join(root, '.evidence/raider-run-look/sheet.jpg'));
const {chromium} = createRequire(import.meta.url)('playwright');
const WIDTH = 1920, HEIGHT = 1080;

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000;overflow:hidden">
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>
import * as R from '/arcade/games/raider-run/rules.js';
import {createScene} from '/arcade/games/raider-run/scene.js';
import {createHud} from '/arcade/games/raider-run/hud.js';
import {bot, humanly} from '/tools/raider-run-bot.mjs';
const scene = createScene(window, document), hud = createHud(document);
await scene.prepare();
await scene.assets.all();
const look = {initials: 'KYL', high: 25000};
// A record with the stages before this one cleared and some upgrades bought, as a player who has come this far has.
function record(stage, up = {}) {
  const progress = R.newProgress();
  for (let s = 1; s < stage; s++) progress.medals[R.medalKey(s, 0)] = R.MEDAL_BITS.cleared | R.MEDAL_BITS.most;
  progress.stars = 140;
  Object.assign(progress.up, up);
  return progress;
}
// A go on a stage, played by the scripted player (a second car joins a second in, when asked). 'boss' starts it near
// the stage's end, so the boss comes soon.
function player(seed, stage, {second = false, up = {}, boss = false, garage = false, human = true} = {}) {
  const go = R.newGo(seed, record(stage, up));
  if (garage) { R.stepGo(go, [{}, {}], R.WAIT_SECONDS + .02); }
  else {
    R.startStage(go, stage, 0);
    if (boss) { go.stageTime = R.STAGES[stage - 1].seconds - 2; go.next = go.script.findIndex(item => item.t > go.stageTime); if (go.next < 0) go.next = go.script.length; }
  }
  const a = human ? humanly(seed) : bot, b = humanly(seed + 50);
  let i = 0;
  return {go, step() {
    i++;
    const join = second && i === 60;
    const two = go.cars[1] ? {...b({...go, cars: [go.cars[1]]}), join} : {join};
    return R.stepGo(go, [a(go), two]);
  }};
}
// Finds the step at which a moment comes, then plays the go again to it, drawing the last two seconds frame by frame
// so the blasts and smoke are in the air as they would be.
function moment(seed, stage, until, options = {}) {
  const limit = options.limit ?? 60 * 200;
  const probe = player(seed, stage, options);
  let at = -1;
  for (let i = 0; i < limit && !probe.go.over; i++) { const events = probe.step(); if (until(probe.go, events)) { at = i; break; } }
  if (at < 0) throw new Error('no such moment in seed ' + seed);
  scene.reset();
  const play = player(seed, stage, options);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 120 || i % 30 === 0) { scene.frame(play.go, events, play.go.seconds, performance.now()); events = []; }
  }
  return play.go;
}
const ups = {gun: 3, wings: 2, side: 2, rockets: 2, armour: 3, magnet: 2, special: 2, shield: 1};
const SHOTS = [
  ['Stage 1, the Wash: two cars in play', () => moment(3, 1, go => go.phase === 'play' && go.stageTime > 14 && go.joined && go.enemies.length >= 4 && go.shots.length >= 2, {second: true})],
  ['A rescue: the car holds over a stranded person', () => moment(4, 1, go => go.people.some(p => p.progress > .12 && p.progress < .25), {human: false})],
  ['The war rig: a pod shot away', () => moment(5, 1, go => go.boss && !go.boss.down && go.boss.parts.some(p => !p.alive) && go.shots.length > 1, {boss: true, up: ups})],
  // The bot keeps its special for the boss; the picture is a third of a second after it goes off, the ring rolling out.
  ['The special weapon goes off', () => { let after = -1;
    return moment(6, 1, (go, events) => { after = after >= 0 ? after + 1 : events.some(e => e.type === 'special') ? 0 : -1; return after === 20; }, {up: ups}); }],
  ['The medal count at the stage\\'s end', () => moment(5, 1, go => go.phase === 'clear' && go.phaseSeconds < 4, {up: ups, human: false, limit: 60 * 300})],
  ['The garage', () => moment(7, 2, go => go.phase === 'garage' && go.garage.seconds < 29, {garage: true, up: {gun: 2, wings: 1, rockets: 1, armour: 2}})],
  ['Stage 2, the Salt Crust', () => moment(8, 2, go => go.phase === 'play' && go.stageTime > 16 && go.enemies.length >= 4, {up: ups})],
  ['The gunship', () => moment(9, 2, go => go.boss && !go.boss.down && go.boss.y >= go.boss.def.stops - 1 && go.shots.length > 2, {boss: true, up: ups})],
  ['Stage 3, the Everburn', () => moment(10, 3, go => go.phase === 'play' && go.stageTime > 18 && go.enemies.length >= 4, {up: ups})],
  ['Ratchet\\'s gate', () => moment(11, 3, go => go.boss && !go.boss.down && go.boss.y >= go.boss.def.stops - 1 && go.shots.length > 2, {boss: true, up: ups})],
  ['Stage 4, the Dead Mall road', () => moment(12, 4, go => go.phase === 'play' && go.stageTime > 18 && go.enemies.length >= 4, {up: ups})],
  ['The double rig', () => moment(13, 4, go => go.boss && !go.boss.down && go.boss.y >= go.boss.def.stops - 1 && go.shots.length > 2, {boss: true, up: ups})],
  // The look judge's round 3 asks: a wave of raiders coming onto the Wash, and a later stage's ground with raiders on it.
  ['The Wash: a wave of raiders arriving', () => moment(14, 1, go => go.phase === 'play' && go.stageTime > 6 && go.enemies.filter(e => e.y > 40 && e.y < 200).length >= 5)],
  ['The Dead Mall road: a pair of buggies swooping in', () => moment(15, 4, go => go.phase === 'play' && go.enemies.filter(e => e.kind === 'buggy' && e.y > 45 && e.y < 220).length >= 2)],
];
const ONLY = ${JSON.stringify(process.env.LOOK_ONLY ?? '')}.split(',').filter(Boolean).map(Number);
const chosen = SHOTS.filter((_, i) => !ONLY.length || ONLY.includes(i + 1));
const COLS = 3, SCALE = 0.4, w = ${WIDTH} * SCALE, h = ${HEIGHT} * SCALE, bar = 40 * SCALE + 14, gap = 10;
const sheet = document.createElement('canvas');
sheet.width = COLS * (w + gap) + gap;
sheet.height = Math.ceil(chosen.length / COLS) * (h + bar + gap) + gap;
const out = sheet.getContext('2d');
out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const gl = scene.renderer.domElement, full = document.createElement('canvas');
full.width = ${WIDTH}; full.height = ${HEIGHT};
const frames = [], failures = [], costs = [];
for (const [i, [name, make]] of chosen.entries()) {
  const x = gap + (i % COLS) * (w + gap), y = gap + Math.floor(i / COLS) * (h + bar + gap);
  try {
    const go = make();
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
    // Where the boss and the raiders are in the picture, in its pixels, so their crops can be cut at full size.
    const at = (x, y) => { const p = scene.screenOf(x, y); return {x: Math.round(p.x), y: Math.round(p.y)}; };
    costs.push({name, ms: Math.round(ms * 10) / 10, calls: stats.calls, triangles: stats.triangles, stage: go.stage, phase: go.phase,
      boss: go.boss && !go.boss.down ? {kind: go.boss.kind, ...at(go.boss.x, go.boss.y)} : null,
      raiders: go.enemies.map(e => ({kind: e.kind, ...at(e.x, e.y)}))});
  } catch (error) { failures.push(name + ': ' + error.message); frames.push(null); }
  out.fillStyle = '#f2e6c8'; out.font = Math.round(26 * SCALE + 8) + 'px sans-serif';
  out.fillText((SHOTS.indexOf(chosen[i]) + 1) + '  ' + name, x, y + bar - 10);
}
// The sheet at the best quality that keeps it within the 500 KB a round sheet may be (tools/test-review-evidence.mjs).
let quality = .85, data = sheet.toDataURL('image/jpeg', quality);
while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
window.__done = {sheet: data, quality, frames, failures, costs};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.json': 'application/json'};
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
  for (const cost of done.costs) console.log(`  ${cost.name} (stage ${cost.stage}, ${cost.phase}): ${cost.calls} draw calls, ${cost.triangles} triangles, ${cost.ms} ms`);
  for (const failure of done.failures) console.error('  missing: ' + failure);
  if (problems.length) console.error(problems.join('\n'));
  if (done.failures.length || problems.length) process.exitCode = 1;
} finally { await browser.close(); server.close(); }
