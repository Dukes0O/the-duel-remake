// Junk Giant's look sheet (docs/board/cards/ARCADE-JUNK-GIANT.md): six pictures drawn by the game's own screen.js from
// real goes of its own rules, played by the scripted player: a city in play with both monsters, a building coming down,
// Big Henny's peck and a bite, a helicopter, the day's count, and a monster out with its continue. Usage:
//   node tools/junk-giant-look.mjs [output.jpg]
// It serves the repository on a private port, draws in the pre-installed Chromium, and writes the sheet (default
// .evidence/junk-giant-look/sheet.jpg). It reads and writes no save and makes no outside request.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] ?? join(root, '.evidence/junk-giant-look/sheet.jpg'));
const {chromium} = createRequire(import.meta.url)('playwright');

const page = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><canvas id=sheet></canvas><script type=module>
import * as R from '/arcade/games/junk-giant/rules.js';
import {drawGo, loadArt} from '/arcade/games/junk-giant/screen.js';
await loadArt();
import {createBot} from '/tools/junk-giant-bot.mjs';
const none = {move: 0, climb: 0, punch: false, jump: false};
function run(seed, until, limit = 40000, second = true) {
  const go = R.newGo(seed), a = createBot({player: 0}), b = createBot({player: 1, think: 14});
  for (let i = 0; i < limit; i++) {
    // The second player drops in a second after the day opens, by pressing a key.
    const join = second && go.monsters[1].state === 'unjoined' && i > 60 ? {...none, punch: true} : none;
    const inputs = [a(go), go.monsters[1].state === 'unjoined' ? join : b(go)];
    const events = R.stepGo(go, inputs);
    if (until(go, events)) return go;
  }
  throw new Error('no such moment in seed ' + seed);
}
const scenes = [
  ['A city in play, both monsters', () => run(11, go => go.phase === 'play' && go.seconds > 14 && go.monsters.every(m => m.state === 'walk' && m.h > 25))],
  ['A building coming down', () => [11, 12, 13, 14, 15, 16].reduce((found, seed) => { try { return found ?? run(seed, go => go.towers.some(t => t.state === 'falling' && t.seconds > .35) && go.monsters.every(m => m.state === 'walk')); } catch { return found; } }, null)],
  ['Big Henny eats; the peck', () => run(3, go => go.monsters[1].state === 'walk' && go.monsters[1].punch > .05 && go.monsters[1].eat > 0)],
  ['A helicopter over the town', () => run(5, go => go.helis.some(h => h.state === 'hover' && h.seconds > .8), 40000, false)],
  ['The day ends: the count', () => run(11, go => go.phase === 'count' && go.phaseSeconds < 2.2)],
  ['Out of health: the continue', () => { const go = R.newGo(8), a = createBot({player: 0});
    go.monsters[0].health = 2;
    for (let i = 0; i < 6000; i++) { R.stepGo(go, [a(go), none]); if (go.monsters[0].state === 'out' && go.monsters[0].ask < 7.5) return go; }
    throw new Error('never out'); }],
];
const scale = 2, w = 320 * scale, h = 200 * scale, gap = 8, bar = 18;
const sheet = document.getElementById('sheet');
sheet.width = (w + gap) * 2 + gap; sheet.height = (h + bar + gap) * 3 + gap + 330;
const out = sheet.getContext('2d'); out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
out.imageSmoothingEnabled = false;
const small = document.createElement('canvas'); small.width = 320; small.height = 200;
const ctx = small.getContext('2d');
const failures = [];
scenes.forEach(([name, make], i) => {
  const x = gap + (i % 2) * (w + gap), y = gap + Math.floor(i / 2) * (h + bar + gap);
  try {
    const go = make();
    drawGo(ctx, go, {initials: 'KYL', high: 20000}, go.seconds);
    out.drawImage(small, x, y + bar, w, h);
  } catch (error) { failures.push(name + ': ' + error.message); }
  out.fillStyle = '#f2e6c8'; out.font = '12px monospace'; out.fillText((i + 1) + '  ' + name, x, y + 13);
});
// Big Henny's peck in four beats, and the Giant beside her, close up: wind-up, dart, bob back, a person in the beak.
const beats = [
  ['Wind-up', go => go.monsters[1].peck > 0 && go.monsters[1].peck <= .42 * .75 && go.monsters[1].peck > .42 * .6],
  ['Dart', go => go.monsters[1].peck > 0 && go.monsters[1].peck <= .42 * .55 && go.monsters[1].peck > .42 * .45],
  ['Bob back', go => go.monsters[1].peck > 0 && go.monsters[1].peck <= .42 * .25],
  ['A person in the beak', go => go.monsters[1].heldFor > .25 && go.monsters[1].peck < .42 * .3],
];
const zoom = 3.6, cropW = 84, cropH = 84, top = (h + bar + gap) * 3 + gap;
beats.forEach(([name, ready], i) => {
  try {
    const go = [3, 4, 5, 6, 8, 9].reduce((found, seed) => { try { return found ?? run(seed, go => go.monsters[1].state === 'walk' && go.monsters[1].struckProof <= 0 && go.monsters[1].hurt <= 0 && ready(go)); } catch { return found; } }, null);
    if (!go) throw new Error('no such moment');
    drawGo(ctx, go, {initials: 'KYL', high: 20000}, go.seconds);
    const m = go.monsters[1], sx = Math.max(0, Math.min(320 - cropW, Math.round(m.x - cropW / 2 + 20 * m.facing))), sy = Math.max(0, Math.min(200 - cropH, Math.round(R.FIELD.ground - m.h - m.jump - 66)));
    const x = gap + i * (cropW * zoom + gap);
    out.drawImage(small, sx, sy, cropW, cropH, x, top + bar, cropW * zoom, cropH * zoom);
    out.fillStyle = '#f2e6c8'; out.font = '12px monospace'; out.fillText('Henny: ' + name, x, top + 13);
  } catch (error) { failures.push('peck ' + name + ': ' + error.message); }
});
window.__done = {url: sheet.toDataURL('image/jpeg', .9), failures};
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
  console.log('Sheet:', output);
  if (done.failures.length || problems.length) { console.error([...done.failures, ...problems].join('\n')); process.exitCode = 1; }
} finally { await browser.close(); server.close(); }
