// What a Junk Giant frame costs, part by part (ARCADE-JUNK-GIANT-CLIMB, the Director's frame-rate ask). It draws the
// game's own scene and HUD at the arcade-games scene's 1280 by 800 while the scripted players play day 1, and times each
// frame to the end of its drawing (a one-pixel read waits for the picture to finish). Then it does the same with one
// part changed at a time, so each part's share shows. Usage:
//   node tools/junk-giant-frame-cost.mjs [variant,...]      (default: every variant)
// Variants: base; no-shadows; pcf-shadows (PCF in place of soft PCF); back-unshadowed (nothing far behind the street
// looks up the shadows); no-hud. CASTERS=1 also lists what casts shadows, by the scene's top-level group.
// The Chromium here draws in software (SwiftShader), so the milliseconds are far above the laptop's and only their
// proportions carry over: what a part costs here, against the whole frame, says roughly what it costs there. It
// serves the repository on a private port, reads and writes no save and makes no outside request.
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFileSync, existsSync} from 'node:fs';
import {dirname, extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const {chromium} = createRequire(import.meta.url)('playwright');
const ALL = ['base', 'no-shadows', 'pcf-shadows', 'back-unshadowed', 'no-hud'];
const variants = (process.argv[2] ?? ALL.join(',')).split(',').filter(Boolean);
const WIDTH = 1280, HEIGHT = 800, WARM = 90, TIMED = 150;

const page = variant => `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000;overflow:hidden">
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type=module>
import * as THREE from 'three';
import * as R from '/arcade/games/junk-giant/rules.js';
import {createScene} from '/arcade/games/junk-giant/scene.js';
import {createHud} from '/arcade/games/junk-giant/hud.js';
import {createBot} from '/tools/junk-giant-bot.mjs';
const variant = ${JSON.stringify(variant)};
const scene = createScene(window, document), hud = createHud(document);
await scene.prepare();
await scene.assets.all();
const renderer = scene.renderer, gl = renderer.getContext();
if (variant === 'no-shadows') renderer.shadowMap.enabled = false;
if (variant === 'pcf-shadows') renderer.shadowMap.type = THREE.PCFShadowMap;
// back-unshadowed: nothing far behind the street (the backdrop) looks up the shadows.
const unshadowBack = () => scene.scene.traverse(item => {
  if (!item.isMesh || !item.receiveShadow) return;
  item.geometry.computeBoundingBox?.();
  const box = item.geometry.boundingBox?.clone().applyMatrix4(item.matrixWorld);
  if (box && box.max.z < -80) { item.receiveShadow = false; item.material.needsUpdate = true; }
});
const go = R.newGo(11), a = createBot({player: 0}), b = createBot({player: 1, think: 14});
const none = {move: 0, climb: 0, punch: false, jump: false};
go.phaseSeconds = 0;
const pixel = new Uint8Array(4);
const times = [], huds = [], submits = [];
// The scene's own frame-time guard is fed a steady 60 frames a second, so it holds the resolution still while this
// measures (in software every frame is slow).
let fake = 0;
for (let i = 0; i < ${WARM} + ${TIMED}; i++) {
  const join = go.monsters[1].state === 'unjoined' && i > 30 ? {...none, punch: true} : none;
  const events = R.stepGo(go, [a(go), go.monsters[1].state === 'unjoined' ? join : b(go)]);
  fake += 1000 / 60;
  const start = performance.now();
  scene.frame(go, events, go.seconds, fake);
  const handed = performance.now();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const drawn = performance.now();
  if (variant !== 'no-hud') {
    const stats = scene.stats();
    hud.size(stats.width, stats.height, stats.ratio);
    hud.draw(go, {initials: 'KYL', high: 20000}, go.seconds);
  }
  const end = performance.now();
  if (i === 2 && variant === 'back-unshadowed') unshadowBack();
  if (i >= ${WARM}) { times.push(end - start); huds.push(end - drawn); submits.push(handed - start); }
}
// The things that cast shadows, by the first named group they are in: what the shadow pass draws.
const casters = {};
scene.scene?.traverse(object => {
  if (!object.isMesh || !object.castShadow || !object.visible) return;
  // Grouped by the scene's top-level child it hangs from, and the nearest name below that.
  let owner = object, name = '', top = object;
  while (owner && !name) { name = owner.name; owner = owner.parent; }
  while (top.parent && top.parent !== scene.scene) top = top.parent;
  name = (top.name || top.type) + '#' + scene.scene.children.indexOf(top) + ' / ' + (name || object.material?.name || 'mesh');
  const geometry = object.geometry, triangles = (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3 * (object.isInstancedMesh ? object.count : 1);
  const key = name || '(unnamed)';
  casters[key] = casters[key] ?? {meshes: 0, triangles: 0};
  casters[key].meshes++; casters[key].triangles += Math.round(triangles);
});
const sorted = list => [...list].sort((x, y) => x - y), at = (list, p) => sorted(list)[Math.floor(list.length * p)];
const stats = scene.stats();
window.__done = {variant, mean: times.reduce((x, y) => x + y, 0) / times.length, median: at(times, .5), p95: at(times, .95), hud: at(huds, .5), submit: submits.reduce((x, y) => x + y, 0) / submits.length, submit95: at(submits, .95), hud95: at(huds, .95),
  calls: stats.calls, triangles: stats.triangles, ratio: stats.ratio, size: [stats.width, stats.height], casters};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json'};
let current = '';
const server = createServer((request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html'}); response.end(page(current)); return; }
  if (path.startsWith('/assets/')) path = '/public' + path;
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root + '/') || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
try {
  const rows = [];
  for (const variant of variants) {
    current = variant;
    const tab = await browser.newPage({viewport: {width: WIDTH, height: HEIGHT}, deviceScaleFactor: 1});
    const broken = new Promise((_, fail) => tab.on('pageerror', error => fail(error)));
    await tab.goto(`http://127.0.0.1:${server.address().port}/`);
    await Promise.race([tab.waitForFunction('window.__done', null, {timeout: 1200000}), broken]);
    rows.push(await tab.evaluate('window.__done'));
    await tab.close();
  }
  const base = rows.find(row => row.variant === 'base');
  for (const row of rows) {
    const share = base ? ` (${Math.round((row.mean / base.mean - 1) * 100)}% against base)` : '';
    console.log(`${row.variant.padEnd(16)} handing the frame over (the script's own work): ${row.submit.toFixed(1)} ms mean, ${row.submit95.toFixed(1)} ms p95`);
    console.log(`${row.variant.padEnd(16)} frame ${row.mean.toFixed(1)} ms mean, ${row.median.toFixed(1)} ms median, ${row.p95.toFixed(1)} ms p95${share};` +
      ` HUD ${row.hud.toFixed(2)} ms median, ${row.hud95.toFixed(2)} p95; ${row.calls} calls, ${row.triangles} triangles, ratio ${row.ratio}`);
  }
  if (process.env.CASTERS) for (const [name, c] of Object.entries(rows[0].casters).sort((x, y) => y[1].triangles - x[1].triangles)) console.log(`  casts shadow: ${name}: ${c.meshes} meshes, ${c.triangles} triangles`);
} finally { await browser.close(); server.close(); }
