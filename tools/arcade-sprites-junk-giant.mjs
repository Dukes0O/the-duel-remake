// Renders Junk Giant's sprite sheet from The Duel's own models (docs/board/cards/ARCADE-JUNK-GIANT.md, "Pictures").
// Each model is drawn from the side (or the front, for the far skyline) with Three.js in the pre-installed Chromium,
// at eight times its size, brought down to its size in steps, pushed onto a small palette, given a one-point dark
// outline (a pale one for the people, so they read against the road), and packed into one sheet. Usage:
//   node tools/arcade-sprites-junk-giant.mjs
// It writes arcade/games/junk-giant/art/atlas.js: where each sprite is on the sheet, and the sheet itself as a data
// address the page loads (a text file, so the repository holds no raw image). The sheet and a larger copy of it go to
// .evidence/junk-giant-sprites/ for looking at.
// It reads the models under public/assets, serves the repository on a private port and makes no outside request.
// The two monsters are not here: they are drawn in code from their parts (screen.js).
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const art = join(root, 'arcade/games/junk-giant/art');
const evidence = join(root, '.evidence/junk-giant-sprites');
const {chromium} = createRequire(import.meta.url)('playwright');

const CARS = 'models/wasteland/cars/', CREW = 'models/wasteland/crew/', TOWN = 'models/wasteland/town/';
// Sprites face right. `width` or `height` is the finished size in points of the 320 by 200 screen, outline included;
// `only` names the part of the model to draw; `view` is 'side' or 'front'.
const SPRITES = [
  {name: 'car-0', file: CARS + 'rattler.glb', view: 'side', width: 30, gain: 2.1},
  {name: 'car-1', file: CARS + 'scarab.glb', view: 'side', width: 30, gain: 2.1},
  {name: 'car-2', file: CARS + 'ash-raider-buggy.glb', view: 'side', width: 30, gain: 2.1},
  {name: 'car-3', file: CARS + 'bully.glb', view: 'side', width: 30, gain: 2.1},
  {name: 'truck', file: CARS + 'longhaul.glb', view: 'side', width: 32, gain: 2.1},
  {name: 'walker-0', file: CREW + 'jax.glb', view: 'front', height: 18, gain: 3.4, outline: [238, 228, 200]},
  {name: 'walker-1', file: CREW + 'wren.glb', view: 'front', height: 18, gain: 3.4, outline: [238, 228, 200]},
  {name: 'walker-2', file: CREW + 'nell.glb', view: 'front', height: 18, gain: 3.4, outline: [238, 228, 200]},
  {name: 'walker-3', file: CREW + 'dune.glb', view: 'front', height: 18, gain: 3.4, outline: [238, 228, 200]},
  {name: 'heli', file: 'heli/kestrel-one.glb', view: 'side', width: 48},
  {name: 'skyline-0', file: TOWN + 'homes.glb', only: 'block-a', view: 'front', width: 44, levels: 4, gain: 1.7},
  {name: 'skyline-1', file: TOWN + 'homes.glb', only: 'block-b', view: 'front', width: 44, levels: 4, gain: 1.7},
  {name: 'skyline-2', file: TOWN + 'services.glb', only: 'forge', view: 'front', width: 52, levels: 4, gain: 1.7},
  {name: 'skyline-3', file: TOWN + 'services.glb', only: 'motor-pool', view: 'front', width: 64, levels: 4, gain: 1.7},
];

const page = `<!doctype html><body><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';
import {GLTFLoader} from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
const sprites = ${JSON.stringify(SPRITES)};
const BIG = 8, OUTLINE = [26, 18, 16];
const loader = new GLTFLoader(), cache = new Map();
const load = async file => { if (!cache.has(file)) cache.set(file, loader.loadAsync('/public/assets/' + file)); return (await cache.get(file)).scene; };
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true});
renderer.setClearColor(0x000000, 0);
const level = (v, levels, gain) => Math.round(Math.min(255, v * gain) / 255 * (levels - 1)) * 255 / (levels - 1);

async function draw(spec) {
  const scene = new THREE.Scene(), model = await load(spec.file);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x998877, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0dd, 1.4); sun.position.set(-3, 5, 4); scene.add(sun);
  let subject = model;
  if (spec.only) {
    subject = model.getObjectByName(spec.only);
    if (!subject) throw new Error(spec.name + ': no part called ' + spec.only);
  }
  const hidden = [];
  if (spec.only) model.traverse(o => { if (o.isMesh && !subject.getObjectById(o.id)) { hidden.push(o); o.visible = false; } });
  scene.add(model);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(subject), size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  const side = spec.view === 'side';
  const across = side ? size.z : size.x, up = size.y;
  const inner = spec.width ? {w: spec.width - 2, h: Math.max(1, Math.round((spec.width - 2) * up / across))} :
    {w: Math.max(1, Math.round((spec.height - 2) * across / up)), h: spec.height - 2};
  const camera = new THREE.OrthographicCamera(-across / 2, across / 2, up / 2, -up / 2, .1, 1000);
  // From the side the camera stands on the model's left and looks right: its front (+z) is then on the screen's right.
  camera.position.set(centre.x + (side ? -300 : 0), centre.y, centre.z + (side ? 0 : 300));
  camera.lookAt(centre);
  renderer.setSize(inner.w * BIG, inner.h * BIG, false);
  renderer.render(scene, camera);
  let from = renderer.domElement, width = inner.w * BIG, height = inner.h * BIG;
  while (width > inner.w) {
    const nextW = Math.max(inner.w, Math.round(width / 2)), nextH = Math.max(inner.h, Math.round(height / 2));
    const step = document.createElement('canvas'); step.width = nextW; step.height = nextH;
    const c = step.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, nextW, nextH);
    from = step; width = nextW; height = nextH;
  }
  for (const o of hidden) o.visible = true;
  scene.remove(model);
  // Onto a small palette, hard edges, and a dark outline a point wide.
  const out = document.createElement('canvas'); out.width = inner.w + 2; out.height = inner.h + 2;
  const o = out.getContext('2d'); o.drawImage(from, 1, 1);
  const image = o.getImageData(0, 0, out.width, out.height), d = image.data, W = out.width, H = out.height;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (d[i * 4 + 3] < 110) { d[i * 4 + 3] = 0; continue; }
    solid[i] = 1; d[i * 4 + 3] = 255;
    for (let k = 0; k < 3; k++) d[i * 4 + k] = level(d[i * 4 + k], spec.levels ?? 6, spec.gain ?? 1.3);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) {
      const line = spec.outline ?? OUTLINE; d[i * 4] = line[0]; d[i * 4 + 1] = line[1]; d[i * 4 + 2] = line[2]; d[i * 4 + 3] = 255;
    }
  }
  o.putImageData(image, 0, 0);
  return out;
}

const drawn = [];
for (const spec of sprites) drawn.push({name: spec.name, canvas: await draw(spec)});
// Packed in rows on a sheet 256 points wide.
const SHEET = 256, atlas = {};
let x = 0, y = 0, row = 0;
for (const {name, canvas} of drawn) {
  if (x + canvas.width > SHEET) { x = 0; y += row + 1; row = 0; }
  atlas[name] = {x, y, w: canvas.width, h: canvas.height};
  x += canvas.width + 1; row = Math.max(row, canvas.height);
}
const height = y + row;
const sheet = document.createElement('canvas'); sheet.width = SHEET; sheet.height = height;
const s = sheet.getContext('2d');
for (const {name, canvas} of drawn) s.drawImage(canvas, atlas[name].x, atlas[name].y);
const big = document.createElement('canvas'); big.width = SHEET * 4; big.height = height * 4;
const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.fillStyle = '#4a3a5a'; b.fillRect(0, 0, big.width, big.height); b.drawImage(sheet, 0, 0, big.width, big.height);
window.__done = {sheet: sheet.toDataURL('image/png'), big: big.toDataURL('image/png'), atlas, size: {w: SHEET, h: height}};
</script>`;

const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json'};
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
  if (path === '/') { response.writeHead(200, {'content-type': 'text/html'}); response.end(page); return; }
  const file = resolve(root, '.' + path);
  if (!file.startsWith(root + '/') || !existsSync(file)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  response.end(readFileSync(file));
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
try {
  const tab = await browser.newPage();
  const problems = [];
  tab.on('pageerror', error => problems.push(error.message));
  await tab.goto(`http://127.0.0.1:${server.address().port}/`);
  await tab.waitForFunction('window.__done', null, {timeout: 240000}).catch(() => {});
  const done = await tab.evaluate('window.__done');
  if (!done) throw new Error('the sheet did not draw: ' + problems.join('; '));
  mkdirSync(art, {recursive: true});
  mkdirSync(evidence, {recursive: true});
  const png = data => Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(join(evidence, 'sprites.png'), png(done.sheet));
  writeFileSync(join(evidence, 'sheet-big.png'), png(done.big));
  const lines = Object.entries(done.atlas).map(([name, r]) => `  '${name}': Object.freeze({x: ${r.x}, y: ${r.y}, w: ${r.w}, h: ${r.h}}),`);
  writeFileSync(join(art, 'atlas.js'), `// Where each sprite is on sprites.png. Written by tools/arcade-sprites-junk-giant.mjs; do not edit by hand.\n` +
    `export const SHEET = Object.freeze({width: ${done.size.w}, height: ${done.size.h}});\nexport const SHEET_IMAGE = '${done.sheet}';\nexport const ATLAS = Object.freeze({\n${lines.join('\n')}\n});\n`);
  console.log(`Sheet: ${join(art, 'atlas.js')} (${done.size.w} by ${done.size.h}), ${Object.keys(done.atlas).length} sprites`);
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
} finally { await browser.close(); server.close(); }
