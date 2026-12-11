// CAPTION-BACKING's before-and-after sheet (docs/board/cards/CAPTION-BACKING.md): the game's own caption (#race-callout, drawn
// by the game's own style sheets) over five of the hardest backgrounds in the game, each a piece of a real game picture from
// an earlier look sheet: pale cloud (the raid's call), a lit forge (Old Smoke's furnace door glowing), the salt flats, a
// flamethrower's burst, and a dark night as a control. Each is drawn twice, without src/caption-backing.css and with it.
// How the contrast is measured: the caption is drawn a second time with its letters and their shadow taken away, and every
// pixel inside the boxes of the letters' lines is read. Each pixel's contrast with the letters' colour is the usual sum
// (lighter + .05) / (darker + .05) on relative luminance; the sheet gives the worst pixel's, and the one that 95 in 100
// pixels beat (the usual).
// Usage: node tools/caption-backing-sheet.mjs [output folder]   (default .evidence/caption-backing)
// It takes its own laptop turn (a browser turn of 10 minutes), serves the repository on a private port, draws in Chrome
// without a window (driven over Chrome's own debugging port, as the browser harness does), and writes sheet.jpg, each frame,
// and measures.json. It reads and writes no save and makes no outside request.
import {createServer} from 'node:http';
import {execFileSync, spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gate} from './laptop-turn.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const out = resolve(root, argv.find(arg => !arg.startsWith('--')) ?? '.evidence/caption-backing');

const FRAME = Object.freeze({width: 960, height: 300});
// Each background: where its picture is (a file, or a file at a commit), and the piece of it used, in the picture's own
// pixels (x, y, width, height), about 3.2 to 1 like the frame. The caption carries real words from the game.
const SCENES = [
  {name: 'Pale cloud', from: 'the raid on the tin fence (RAID-AND-RACE-SIGNALS round 1, picture 2)',
    picture: {commit: 'ea2709450', path: 'docs/board/looks/raid-and-race-signals/round-1.jpg'}, piece: [770, 36, 370, 116],
    kicker: '', words: 'Rats are on the road from the west, so get up the tower!'},
  {name: 'A lit forge', from: 'Old Smoke\'s furnace door glowing, from 13 m (EVERBURN-FURNACE round 4)',
    picture: {path: 'docs/board/looks/everburn-furnace/round-4.jpg'}, piece: [110, 2590, 260, 81],
    kicker: 'SHAKE IT OFF. KEEP DRIVING.', words: 'COLLISION', crash: true},
  {name: 'Salt', from: 'the Salt Mile past the last mark (RAID-AND-RACE-SIGNALS round 1, picture 4)',
    picture: {commit: 'ea2709450', path: 'docs/board/looks/raid-and-race-signals/round-1.jpg'}, piece: [850, 619, 300, 94],
    kicker: '', words: 'Go! Drive for the first pair of drums.'},
  {name: 'Fire', from: 'a flamethrower at full burst (POLISH-FLAME round 1, FULL, high after)',
    picture: {path: 'docs/board/looks/polish-flame/round-1.jpg'}, piece: [650, 612, 250, 78],
    kicker: '', words: 'That road is mine. Keep moving.'},
  {name: 'Dark night', from: 'Tin Town\'s gate after the ash (FIGHT-NIGHT-2 round 1), the control',
    picture: {path: 'docs/board/looks/fight-night-2/round-1.jpg'}, piece: [560, 940, 300, 94],
    kicker: '', words: 'Carry the fire to Tin Town.'},
];
const LETTERS = Object.freeze({words: '#ffe0aa', crash: '#ff9b68'});

let sheetPage = '';
const pictures = new Map();
function pictureBytes(picture) {
  const key = `${picture.commit ?? 'tree'}:${picture.path}`;
  if (!pictures.has(key)) pictures.set(key, picture.commit
    ? execFileSync('git', ['show', `${picture.commit}:${picture.path}`], {cwd: root, maxBuffer: 64 << 20})
    : readFileSync(join(root, picture.path)));
  return pictures.get(key);
}
const TYPES = {'.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml'};

const page = backing => `<!doctype html><meta charset=utf-8>
<link rel=stylesheet href="/src/style.css"><link rel=stylesheet href="/src/screen-hud.css"><link rel=stylesheet href="/src/world/world-hud.css">
${backing ? '<link rel=stylesheet href="/src/caption-backing.css">' : ''}
<style>
  html, body { margin: 0; background: #111; overflow: visible }
  .frame { position: relative; width: ${FRAME.width}px; height: ${FRAME.height}px; overflow: hidden; background-repeat: no-repeat; margin-bottom: 4px }
  .frame .hud { background: none }
  .frame .race-callout { top: 104px }
  .measure .race-callout > * { color: transparent !important; text-shadow: none !important }
</style>
<body>${SCENES.map((scene, i) => `<div class="frame" id="f${i}"><div class="hud"><div class="race-callout${scene.crash ? ' crash-callout' : ''}">` +
  `<span>${scene.kicker}</span><b>${scene.words}</b></div></div></div>`).join('')}
<script>
window.place = (i, url, natural, piece) => new Promise(done => {
  const frame = document.getElementById('f' + i), [x, y, w] = piece, scale = ${FRAME.width} / w;
  frame.style.backgroundImage = 'url(' + url + ')';
  frame.style.backgroundSize = natural[0] * scale + 'px ' + natural[1] * scale + 'px';
  frame.style.backgroundPosition = -x * scale + 'px ' + -y * scale + 'px';
  const img = new Image(); img.onload = done; img.src = url;
});
window.natural = url => new Promise(done => { const img = new Image(); img.onload = () => done([img.naturalWidth, img.naturalHeight]); img.src = url; });
window.lines = i => {
  const frame = document.getElementById('f' + i), box = frame.getBoundingClientRect(), words = frame.querySelector('b');
  const range = document.createRange(); range.selectNodeContents(words);
  return [...range.getClientRects()].map(r => [r.left - box.left, r.top - box.top, r.width, r.height].map(Math.round));
};
window.read = (png, rects) => new Promise(done => {
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
    const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
    const lum = [];
    for (const [x, y, w, h] of rects) {
      const data = ctx.getImageData(Math.max(0, x), Math.max(0, y), Math.max(1, w), Math.max(1, h)).data;
      for (let k = 0; k < data.length; k += 4) lum.push(.2126 * lin(data[k]) + .7152 * lin(data[k + 1]) + .0722 * lin(data[k + 2]));
    }
    done(lum.map(value => Math.round(value * 1e5) / 1e5));
  };
  img.src = 'data:image/png;base64,' + png;
});
</script>`;

const luminance = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);

const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  const backing = path === '/after.html';
  if (path === '/before.html' || backing) return response.end(page(backing));
  if (path === '/sheet.html') return response.end(sheetPage);
  const frame = /^\/frames\/((?:before|after)-\d+\.png)$/.exec(path);
  if (frame) { response.setHeader('content-type', 'image/png'); return response.end(readFileSync(join(out, frame[1]))); }
  const scene = /^\/picture\/(\d+)\.jpg$/.exec(path);
  if (scene) { response.setHeader('content-type', 'image/jpeg'); return response.end(pictureBytes(SCENES[+scene[1]].picture)); }
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root) || !existsSync(file)) { response.statusCode = 404; return response.end(); }
  response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
mkdirSync(out, {recursive: true});

const held = await gate('caption-backing-sheet', argv, {browser: true, minutes: 10});
const chromePath = [process.env.DUEL_CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].find(path => path && existsSync(path));
if (!chromePath) { await held.done(); server.close(); throw Error('Chrome was not found. Set DUEL_CHROME_PATH to chrome.exe.'); }
const profile = mkdtempSync(join(tmpdir(), 'duel-caption-backing-'));
const chrome = spawn(chromePath, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  '--disable-background-networking', '--hide-scrollbars', '--force-device-scale-factor=1', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, 'about:blank'], {windowsHide: true, stdio: 'ignore'});
const pause = ms => new Promise(done => setTimeout(done, ms));

// A small client for Chrome's debugging port: one page, commands by number, answers matched by id.
async function connect() {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await pause(100);
  const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0;
  const waiting = new Map(), listeners = [];
  socket.onmessage = message => {
    const packet = JSON.parse(message.data);
    if (packet.id && waiting.has(packet.id)) {
      const {done, fail} = waiting.get(packet.id); waiting.delete(packet.id);
      packet.error ? fail(Error(packet.error.message)) : done(packet.result);
    } else for (const listen of listeners) listen(packet);
  };
  const send = (method, params = {}) => new Promise((done, fail) => { waiting.set(++id, {done, fail}); socket.send(JSON.stringify({id, method, params})); });
  const evaluate = async expression => {
    const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const go = async url => {
    const loaded = new Promise(done => listeners.push(packet => packet.method === 'Page.loadEventFired' && done()));
    await send('Page.navigate', {url});
    await loaded;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  return {send, evaluate, go, close: () => socket.close()};
}
const shot = async (tab, clip, format = 'png', quality) => Buffer.from((await tab.send('Page.captureScreenshot',
  {format, ...(quality ? {quality} : {}), captureBeyondViewport: true, clip: {...clip, scale: 1}})).data, 'base64');

const measures = [];
let code = 0;
try {
  const tab = await connect();
  await tab.send('Emulation.setDeviceMetricsOverride', {width: FRAME.width, height: (FRAME.height + 4) * SCENES.length, deviceScaleFactor: 1, mobile: false});
  for (const side of ['before', 'after']) {
    await tab.go(`${base}/${side}.html`);
    for (const [i, scene] of SCENES.entries())
      await tab.evaluate(`window.natural('/picture/${i}.jpg').then(size => window.place(${i}, '/picture/${i}.jpg', size, ${JSON.stringify(scene.piece)}))`);
    await tab.evaluate('document.fonts.ready.then(() => true)');
    for (const [i, scene] of SCENES.entries()) {
      const clip = await tab.evaluate(`(() => { const r = document.getElementById('f${i}').getBoundingClientRect(); return {x: r.left, y: r.top, width: r.width, height: r.height}; })()`);
      writeFileSync(join(out, `${side}-${i + 1}.png`), await shot(tab, clip));
      const rects = await tab.evaluate(`window.lines(${i})`);
      await tab.evaluate(`document.getElementById('f${i}').classList.add('measure')`);
      const bare = (await shot(tab, clip)).toString('base64');
      await tab.evaluate(`document.getElementById('f${i}').classList.remove('measure')`);
      const read = await tab.evaluate(`window.read(${JSON.stringify(bare)}, ${JSON.stringify(rects)})`);
      const letters = luminance(scene.crash ? LETTERS.crash : LETTERS.words);
      const each = read.map(value => contrast(letters, value)).sort((a, b) => a - b);
      measures.push({scene: scene.name, side, letters: scene.crash ? LETTERS.crash : LETTERS.words, lines: rects.length,
        pixels: each.length, usual: +each[Math.floor(each.length * .05)].toFixed(2), worst: +each[0].toFixed(2)});
    }
  }
  writeFileSync(join(out, 'measures.json'), JSON.stringify(measures, null, 2) + '\n');

  // The sheet: one row a background, before on the left and after on the right, each at the letters' true size.
  const figure = (scene, i, side) => {
    const m = measures.find(entry => entry.scene === scene.name && entry.side === side);
    return `<figure><figcaption>${side === 'before' ? 'Before' : 'After'}: ${m.usual.toFixed(1)} to 1 usual, ` +
      `${m.worst.toFixed(1)} to 1 at the worst pixel</figcaption><img src="/frames/${side}-${i + 1}.png"></figure>`;
  };
  sheetPage = `<!doctype html><meta charset=utf-8><style>
    html, body { margin: 0 } body { padding: 14px; background: #161512; color: #efe6d2; font: 15px/1.35 system-ui, sans-serif; width: ${FRAME.width * 2 + 12}px }
    h1 { margin: 0 0 4px; font-size: 20px } p { margin: 0 0 12px; color: #c9bd9c }
    h2 { margin: 12px 0 4px; font-size: 16px } h2 small { font-weight: 400; color: #b5aa8e }
    .row { display: flex; gap: 12px } figure { margin: 0 } figcaption { margin-bottom: 3px; color: #f3c36e } img { display: block }
  </style><h1>CAPTION-BACKING: the game's caption over the five hardest backgrounds, before and after</h1>
  <p>Drawn by the game's own style sheets at the letters' true size, over pieces of real game pictures (enlarged). Contrast:
  the letters' colour against the pixels behind their lines: the usual (95 in 100 pixels read better) and the worst pixel.</p>
  ${SCENES.map((scene, i) => `<h2>${i + 1}. ${scene.name} <small>${scene.from}</small></h2>
  <div class="row">${figure(scene, i, 'before')}${figure(scene, i, 'after')}</div>`).join('')}`;
  await tab.send('Emulation.setDeviceMetricsOverride', {width: FRAME.width * 2 + 40, height: 800, deviceScaleFactor: 1, mobile: false});
  await tab.go(`${base}/sheet.html`);
  const size = await tab.evaluate('({width: document.body.scrollWidth + 28, height: document.body.scrollHeight + 28})');
  writeFileSync(join(out, 'sheet.jpg'), await shot(tab, {x: 0, y: 0, ...size}, 'jpeg', 80));
  tab.close();
} catch (cause) { console.error('caption-backing-sheet: ' + (cause.stack ?? cause.message)); code = 1; }
finally {
  // Only the Chrome this tool started, by its own process.
  chrome.kill();
  server.close();
  await pause(1500);
  try { rmSync(profile, {recursive: true, force: true}); } catch { /* Chrome may still hold a file; the temp folder is cleared later */ }
  await held.done();
}
for (const m of measures) console.log(`${m.side.padEnd(6)} ${m.scene.padEnd(11)} usual ${m.usual.toFixed(2)}  worst ${m.worst.toFixed(2)}  (${m.lines} line(s), ${m.pixels} pixels)`);
if (!code) console.log(`sheet: ${join(out, 'sheet.jpg')}`);
process.exit(code);
