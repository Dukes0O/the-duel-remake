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
console.log('preparing');
await scene.prepare();
await scene.assets.all();
console.log('prepared at ' + Math.round(performance.now()) + ' ms');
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
// ARCADE-JUNK-GIANT-CLIMB (LOOK_SET=climb): staged goes of the Junk Giant alone, driven by set inputs through the real
// rules, for the look judge's list: the first day's keys and first hint; a strip of one go taking hold at a building's
// left edge, climbing, standing on the roof, walking across and climbing down the right edge; the two refusals; each
// punch close; and a building after one wall's worth of punches.
const press = (extra) => ({...none, ...extra});
function staged(seed, script, {banner = false} = {}) {
  const go = R.newGo(seed), giant = go.monsters[0];
  if (!banner) { go.phaseSeconds = 0; R.stepGo(go, [none, none]); }
  // The helicopters and trucks stay away, so nothing but the climb is in the picture.
  go.timers.heli = go.timers.truck = 1e9;
  let events = [], note = '';
  const tower = go.towers[0], [left, right] = R.holdsOf(tower);
  // Drawn once, at the moment, with the last second's events (the software renderer here is slow): the pose comes
  // from the go and the glass and dust from the events.
  const step = input => {
    giant.health = R.HEALTH.max;
    go.shots.length = 0;
    events.push(...R.stepGo(go, [input, none]));
    if (events.length > 200) events = events.slice(-100);
  };
  const api = {
    go, giant, tower, left, right,
    run(input, seconds) { const n = Math.round(seconds / R.STEP_SECONDS); for (let i = 0; i < n; i++) step(input); return api; },
    until(input, test, limit = 60 * 30) { for (let i = 0; i < limit && !test(go); i++) step(input); if (!test(go)) throw new Error('never came'); return api; },
    note(text) { note = text; return api; },
  };
  script(api);
  scene.frame(go, events, go.seconds - .05, performance.now());
  return [go, note];
}
const fistRow = g => Math.floor((g.h + g.jump + R.MONSTER.fistY) / R.SQUARE);
// The go's first building, to its left hold, up to the row given.
const toLeft = (s, row = 6) => s.until(press({move: 1}), () => s.giant.x >= s.left.x - 2).run(press({climb: 1}), .05)
  .until(press({climb: 1}), () => fistRow(s.giant) >= row);
const toRoof = s => toLeft(s).until(press({climb: 1}), () => s.giant.roof).run(none, .3);
const punchNow = s => s.run(press({punch: true}), .06);
// The strip holds the camera on the building, so the giant moves through it from picture to picture.
const STRIP = {distance: 470, turn: 0, dy: 30, at: 'tower'};
const CLIMB_SEED = 11;
// ARCADE-JUNK-GIANT-ROOF-BLOW (LOOK_SET=roof-blow): the blow down from the roof, close, at moments through it. Two blows
// first break the window under him, so the first day's hint has gone and the picture is the blow alone.
const ROOF_VIEW = {distance: 230, turn: 0, dy: -6};
const onRoofReady = (s, facing) => {
  toRoof(s).run(press({move: 1}), facing < 0 ? .6 : .25);
  if (facing < 0) s.run(press({move: -1}), .04);
  // A broken window may hold someone he then eats: the meal is over before the blow, so his free arm is his own.
  punchNow(s).run(none, .3).run(press({punch: true}), .06).run(none, .3);
  return s.until(none, () => !(s.giant.heldFor > 0) && !(s.giant.eat > 0)).run(none, .1);
};
const blowAt = (facing, seconds) => () => staged(CLIMB_SEED, s => { onRoofReady(s, facing).run(press({punch: true}), seconds);
  if (!s.giant.roof || s.giant.facing !== facing || s.giant.heldFor > 0) throw new Error('the blow is not staged as meant');
  s.note('of the ' + Math.round(R.MONSTER.punchSeconds * 1000) + ' ms blow'); });
const ROOF_BLOW_SHOTS = [
  ...[.02, .05, .07, .09, .11, .14].map(seconds => ['Facing right, ' + Math.round(seconds * 1000) + ' ms', blowAt(1, seconds), ROOF_VIEW]),
  ...[.05, .09, .11].map(seconds => ['Facing left, ' + Math.round(seconds * 1000) + ' ms', blowAt(-1, seconds), ROOF_VIEW]),
];
// ARCADE-JUNK-GIANT-FACE-WALL (LOOK_SET=face-wall): the giant on each edge of a building, facing the wall, from the play
// camera at the size a player sees: mid-punch, as in the facing example Kyle chose from, and climbing.
const upEdge = (side, row) => s => { if (side > 0) s.giant.x = s.right.x + 30;
  return s.until(press({move: -side}), () => side < 0 ? s.giant.x >= s.left.x - 2 : s.giant.x <= s.right.x + 2)
    .run(press({climb: 1}), .05).until(press({climb: 1}), () => fistRow(s.giant) >= row); };
const FACE_WALL_SHOTS = [
  ['Left edge, mid-punch', () => staged(CLIMB_SEED, s => upEdge(-1, 8)(s).run(press({punch: true}), .05))],
  ['Right edge, mid-punch', () => staged(CLIMB_SEED, s => upEdge(1, 8)(s).run(press({punch: true}), .05))],
  ['Left edge, climbing', () => staged(CLIMB_SEED, s => upEdge(-1, 8)(s).run(press({climb: 1}), .2))],
  ['Right edge, climbing', () => staged(CLIMB_SEED, s => upEdge(1, 8)(s).run(press({climb: 1}), .2))],
];
// ARCADE-JUNK-GIANT-ROOF-BLOW, the climb mend (LOOK_SET=climb-holds): from behind at the play camera, both hands and both
// feet on the building as he climbs each edge, at three moments a tenth of a second apart, and mid-punch.
const CLIMB_HOLD_SHOTS = [
  ...[-1, 1].flatMap(side => [.1, .2, .3].map(seconds => [(side < 0 ? 'Left' : 'Right') + ' edge, climbing, ' + seconds.toFixed(1) + ' s',
    () => staged(CLIMB_SEED, s => upEdge(side, 6)(s).run(press({climb: 1}), seconds))])),
  ['Left edge, mid-punch', () => staged(CLIMB_SEED, s => upEdge(-1, 8)(s).run(press({punch: true}), .05))],
  ['Right edge, mid-punch', () => staged(CLIMB_SEED, s => upEdge(1, 8)(s).run(press({punch: true}), .05))],
];
const CLIMB_SHOTS = [
  ['The first day opens: the keys', () => staged(CLIMB_SEED, s => s.run(none, 1.5), {banner: true})],
  ['First seconds: the first hint', () => staged(CLIMB_SEED, s => s.run(none, 2))],
  ['Strip 1: takes hold at the left edge', () => staged(CLIMB_SEED, s => s.until(press({move: 1}), () => s.giant.x >= s.left.x - 2).run(press({climb: 1}), .3)), STRIP],
  ['Strip 2: climbs straight up', () => staged(CLIMB_SEED, s => toLeft(s, 9)), STRIP],
  ['Strip 3: up at the top, onto the roof', () => staged(CLIMB_SEED, toRoof), STRIP],
  ['Strip 4: walks across the roof', () => staged(CLIMB_SEED, s => toRoof(s).run(press({move: 1}), .3)), STRIP],
  ['Strip 5: over the far end onto the right edge', () => staged(CLIMB_SEED, s => toRoof(s).until(press({move: 1}), () => !s.giant.roof).run(none, .2)), STRIP],
  ['Strip 6: climbs down the right edge', () => staged(CLIMB_SEED, s => toRoof(s).until(press({move: 1}), () => !s.giant.roof).run(press({climb: -1}), 1.1)), STRIP],
  ['Refused: left and right on the wall', () => staged(CLIMB_SEED, s => { toLeft(s, 7); const x = s.giant.x;
    s.run(press({move: 1}), 1).run(press({move: -1}), .6); s.note('x ' + x.toFixed(1) + ' before, ' + s.giant.x.toFixed(1) + ' after 1.6 s pressed'); }), {distance: 300, turn: 0, dy: 10}],
  ['Refused: up in front of the middle', () => staged(CLIMB_SEED, s => { s.until(press({move: 1}), () => s.giant.x >= s.tower.left + s.tower.cols * 5);
    s.run(press({climb: 1}), 1); s.note('h ' + s.giant.h + ' after 1 s of up'); }), {distance: 300, turn: 0, dy: 10}],
  ['Punch at the left edge', () => staged(CLIMB_SEED, s => punchNow(toLeft(s, 7))), {distance: 250, turn: 0, dy: 6}],
  ['Punch at the right edge', () => staged(CLIMB_SEED, s => { s.giant.x = s.right.x + 30; s.until(press({move: -1}), () => s.giant.x <= s.right.x + 2)
    .run(press({climb: 1}), .05).until(press({climb: 1}), () => fistRow(s.giant) >= 7); punchNow(s); }), {distance: 250, turn: 0, dy: 6}],
  ['Punch down from the roof', () => staged(CLIMB_SEED, s => { toRoof(s).run(press({move: 1}), .25); punchNow(s); }), {distance: 250, turn: 0, dy: -6}],
  ['Punch on the street, facing right', () => staged(CLIMB_SEED, s => { s.until(press({move: 1}), () => s.giant.x >= s.tower.left + 15 - R.MONSTER.reach); punchNow(s); }), {distance: 230, turn: 0, dy: 2}],
  ['Punch on the street, facing left', () => staged(CLIMB_SEED, s => { s.giant.x = R.towerRight(s.tower) + 30; s.until(press({move: -1}), () => s.giant.x <= R.towerRight(s.tower) - 15 + R.MONSTER.reach); punchNow(s); }), {distance: 230, turn: 0, dy: 2}],
  ["One wall's worth of punches from the left edge", () => staged(CLIMB_SEED, s => {
    s.until(press({move: 1}), () => s.giant.x >= s.left.x - 2).run(press({climb: 1}), .05);
    let punches = 0;
    for (let row = 3; row < s.tower.rows && s.tower.state === 'standing'; row++) {
      s.until(press({climb: 1}), () => fistRow(s.giant) >= row || s.giant.h >= R.reachHeight(s.tower) - .01);
      for (let i = 0; i < 12 && s.tower.state === 'standing' && R.punchTarget(s.go, s.giant); i++) { s.run(press({punch: true}), .05).run(none, .25); punches++; }
    }
    s.note(punches + ' punches: ' + s.tower.holes + ' holes of ' + s.tower.need + ', ' + s.tower.state);
  }), {distance: 330, turn: .2, dy: 0, at: 'tower'}],
];
const SET = ${JSON.stringify(process.env.LOOK_SET ?? '')};
// Three across at 0.4 of full size keeps twelve pictures sharp within 500 KB; each is also written at full size.
// LOOK_ONLY=12 or LOOK_ONLY=9,12 draws only those pictures, to check one moment quickly.
const ONLY = ${JSON.stringify(process.env.LOOK_ONLY ?? '')}.split(',').filter(Boolean).map(Number);
const SHOTS = (SET === 'climb' ? CLIMB_SHOTS : SET === 'roof-blow' ? ROOF_BLOW_SHOTS : SET === 'face-wall' ? FACE_WALL_SHOTS : SET === 'climb-holds' ? CLIMB_HOLD_SHOTS : ALL_SHOTS).filter((_, i) => !ONLY.length || ONLY.includes(i + 1));
const COLS = ${JSON.stringify(process.env.SHEET_COLS ?? '3')} * 1, SCALE = ${JSON.stringify(process.env.SHEET_SCALE ?? '0.4')} * 1, w = ${WIDTH} * SCALE, h = ${HEIGHT} * SCALE, bar = 40 * SCALE + 14, gap = 10;
const sheet = document.createElement('canvas');
sheet.width = COLS * (w + gap) + gap;
sheet.height = Math.ceil(SHOTS.length / COLS) * (h + bar + gap) + gap;
const out = sheet.getContext('2d');
out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const gl = scene.renderer.domElement, full = document.createElement('canvas');
full.width = ${WIDTH}; full.height = ${HEIGHT};
const frames = [], failures = [], costs = [];
for (let [i, [name, make, close]] of SHOTS.entries()) {
  const x = gap + (i % COLS) * (w + gap), y = gap + Math.floor(i / COLS) * (h + bar + gap);
  try {
    console.log('shot ' + (i + 1) + ' ' + name + ' at ' + Math.round(performance.now()) + ' ms');
    let go = make(), note = '';
    if (Array.isArray(go)) [go, note] = go;
    if (typeof close === 'number') {
      const m = go.monsters[close];
      scene.closeUp({x: m.x + m.facing * 10, y: m.h + m.jump + 40, distance: 180, turn: m.facing * -.3});
    } else if (close) {
      const m = go.monsters[0], t = go.towers[0];
      const x = close.at === 'tower' ? t.left + t.cols * R.SQUARE / 2 : m.x, y = close.at === 'tower' ? t.rows * R.SQUARE / 2 + close.dy : m.h + m.jump + 30 + close.dy;
      scene.closeUp({x, y, distance: close.distance, turn: close.turn});
    }
    if (note) name = name + ' (' + note + ')';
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
    costs[costs.length - 1].note = note;
  } catch (error) { failures.push(name + ': ' + error.message); frames.push(null); }
  out.fillStyle = '#f2e6c8'; out.font = Math.round(26 * SCALE + 8) + 'px sans-serif';
  out.fillText((i + 1) + '  ' + name, x, y + bar - 10);
}
// The sheet at the best quality that keeps it within the 500 KB a round sheet may be (tools/test-review-evidence.mjs).
let quality = ${JSON.stringify(process.env.SHEET_QUALITY ?? '0.85')} * 1, data = sheet.toDataURL('image/jpeg', quality);
while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
window.__done = {sheet: data, quality, frames, failures, costs};
</script>`;

if (process.env.LOOK_DUMP) { writeFileSync(process.env.LOOK_DUMP, page); process.exit(0); }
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
  if (process.env.LOOK_TRACE) { tab.on('console', message => console.log('  page: ' + message.text())); tab.on('pageerror', error => console.log('  page error: ' + error.message)); }
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  // A page that fails to load says so at once rather than after the half-hour wait.
  const broken = new Promise((_, fail) => tab.on('pageerror', error => fail(error)));
  await Promise.race([tab.waitForFunction('window.__done', null, {timeout: 1800000}), broken]);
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
