// ARCADE-GAMES-LOOK: Raider Run's test pictures for the look plan (tools/arcade-look/trial.mjs opens this page).
// It makes the game's own scene (arcade/games/raider-run/scene.js, unchanged), plays real goes with the game's scripted
// players, and draws each chosen moment twice from the play camera: as the game draws it, and with the plan's look
// (raider-look.js) laid over the scene from outside. The game's old ground, shots and blast pictures are moved to a
// layer the camera does not see while the new look is on; nothing in the game's files is touched.
import * as R from '/arcade/games/raider-run/rules.js';
import {createScene} from '/arcade/games/raider-run/scene.js';
import {createHud} from '/arcade/games/raider-run/hud.js';
import {bot, humanly} from '/tools/raider-run-bot.mjs';
import {createRaiderLook} from './raider-look.js';
import {LAND_NAMES} from './raider-ground.js';

const WIDTH = 1920, HEIGHT = 1080;
const say = text => fetch('/log', {method: 'POST', body: String(text)});
// The game's scene sizes itself from its window: a window of exactly the picture's size, whatever Chrome's is.
const win = {innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {}};
const scene = createScene(win, document), hud = createHud(document);
await scene.prepare();
await scene.assets.all();
const S = scene.scene, renderer = scene.renderer;
const sun = S.children.find(item => item.isDirectionalLight), hemi = S.children.find(item => item.isHemisphereLight);
const look = createRaiderLook({scene: S, doc: document, field: R.FIELD, scrollSpeed: R.SCROLL, photo: name => scene.assets.texture(name), sun, hemi, renderer});
for (const name of LAND_NAMES) look.ground.prepare(name);

// What the game draws that the look replaces: its flat ground, banks and road, its shots, and its blast pictures.
const oldGround = S.children.filter(item => item.isMesh && !item.isInstancedMesh && item.geometry.type === 'PlaneGeometry' && !look.mine.includes(item));
const oldShots = S.children.filter(item => item.isInstancedMesh && ((item.geometry.type === 'CapsuleGeometry' && item.geometry.parameters.radius < .3)
  || (item.geometry.type === 'SphereGeometry' && item.geometry.parameters.radius > .5)));
// The game's own light for each land (arcade/games/raider-run/scene.js, LANDS), put back for the "before" picture.
const GAME_LIGHT = {wash: [0xffe2b8, 0xb8a890], salt: [0xfff4e0, 0xe8e0d0], ash: [0xffb880, 0x6a5a54], road: [0xffe8c8, 0xc8b090]};
let after = true, pending = null, lookMs = 0;
function mode(on, land) {
  after = on;
  for (const item of [...oldGround, ...oldShots, ...S.children.filter(child => child.isSprite)]) item.layers.set(on ? 1 : 0);
  look.show(on);
  if (!on) {
    sun.position.set(-50, 120, 40); sun.intensity = 2.7; sun.color.set(GAME_LIGHT[land][0]);
    hemi.color.set(0xe8eeff); hemi.groundColor.set(0x8a7458); hemi.intensity = 1.3;
    S.fog.color.set(GAME_LIGHT[land][1]); S.background.set(GAME_LIGHT[land][1]);
    renderer.toneMappingExposure = 1.2;
  }
}
const draw = renderer.render.bind(renderer);
renderer.render = (what, camera) => {
  if (after && pending) {
    const start = performance.now();
    for (const child of S.children) if (child.isSprite) child.layers.set(1);
    look.setLand(R.STAGES[pending.go.stage - 1].ground);
    look.frame(pending.go, pending.events, pending.go.seconds, camera);
    lookMs = performance.now() - start;
  }
  draw(what, camera);
};
const frame = (go, events) => { pending = {go, events}; scene.frame(go, events, go.seconds, performance.now()); };

// A go on a stage, played by the scripted player, as tools/raider-run-look.mjs plays it.
function record(stage, up = {}) {
  const progress = R.newProgress();
  for (let s = 1; s < stage; s++) progress.medals[R.medalKey(s, 0)] = R.MEDAL_BITS.cleared | R.MEDAL_BITS.most;
  progress.stars = 140;
  Object.assign(progress.up, up);
  return progress;
}
function player(seed, stage, {second = false, up = {}, boss = false, human = true} = {}) {
  const go = R.newGo(seed, record(stage, up));
  R.startStage(go, stage, 0);
  if (boss) { go.stageTime = R.STAGES[stage - 1].seconds - 2; go.next = go.script.findIndex(item => item.t > go.stageTime); if (go.next < 0) go.next = go.script.length; }
  const a = human ? humanly(seed) : bot, b = humanly(seed + 50);
  let i = 0;
  return {go, step() {
    i++;
    const join = second && i === 60;
    const two = go.cars[1] ? {...b({...go, cars: [go.cars[1]]}), join} : {join};
    return R.stepGo(go, [a(go), two]);
  }};
}
// Finds the step at which a moment comes, then plays the go again to it, drawing the last four seconds frame by frame
// so the dust, the smoke and the wrecks are where they would be.
function moment(seed, stage, until, options = {}) {
  const probe = player(seed, stage, options);
  let at = -1;
  for (let i = 0; i < (options.limit ?? 60 * 200) && !probe.go.over; i++) { const events = probe.step(); if (until(probe.go, events)) { at = i; break; } }
  if (at < 0) throw new Error('no such moment in seed ' + seed);
  scene.reset();
  look.reset();
  const play = player(seed, stage, options);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 240 || i % 30 === 0) { frame(play.go, events); events = []; }
  }
  return play.go;
}
// A moment a few steps after an event, so what the event throws up is in the air.
const afterEvent = (type, steps, also = () => true) => { let since = -1; return (go, events) => {
  since = since >= 0 ? since + 1 : events.some(event => event.type === type && also(event, go)) ? 0 : -1; return since === steps; }; };
const ups = {gun: 3, wings: 2, side: 2, rockets: 2, armour: 3, magnet: 2, special: 2, shield: 1};
const SHOTS = [
  ['The Wash: two cars in play', 1, () => moment(3, 1, go => go.phase === 'play' && go.stageTime > 14 && go.joined && go.enemies.length >= 4 && go.shots.length >= 2, {second: true})],
  ['The Wash: a raider goes up', 1, () => moment(14, 1, afterEvent('enemyDown', 9, (event, go) => go.stageTime > 8 && go.enemies.length >= 3))],
  ['The Salt Crust', 2, () => moment(8, 2, go => go.phase === 'play' && go.stageTime > 16 && go.enemies.length >= 4, {up: ups})],
  ['The Everburn', 3, () => moment(10, 3, go => go.phase === 'play' && go.stageTime > 18 && go.enemies.length >= 4, {up: ups})],
  ['The Dead Mall road: a truck goes up', 4, () => moment(12, 4, afterEvent('enemyDown', 12, (event, go) => go.stageTime > 12 && event.kind !== 'bike'), {up: ups})],
  ['The war rig: a gun mount shot away', 1, () => moment(5, 1, afterEvent('bossPart', 10), {boss: true, up: ups})],
  ['The gunship over the salt', 2, () => moment(9, 2, go => go.boss && !go.boss.down && go.boss.y >= go.boss.def.stops - 1 && go.shots.length > 2, {boss: true, up: ups})],
];
const ONLY = String(window.LOOK_ONLY ?? '').split(',').filter(Boolean).map(Number);
const chosen = SHOTS.filter((_, i) => !ONLY.length || ONLY.includes(i + 1));
const SCALE = .46, w = Math.round(WIDTH * SCALE), h = Math.round(HEIGHT * SCALE), bar = 30, gap = 8;
const sheet = document.createElement('canvas');
sheet.width = 2 * (w + gap) + gap;
sheet.height = chosen.length * (h + bar + gap) + gap;
const out = sheet.getContext('2d');
out.fillStyle = '#18141c'; out.fillRect(0, 0, sheet.width, sheet.height);
const gl = renderer.domElement, full = document.createElement('canvas');
full.width = WIDTH; full.height = HEIGHT;
const frames = [], failures = [], costs = [];
const info = renderer.getContext().getExtension('WEBGL_debug_renderer_info');
const drawnBy = info ? renderer.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
function snap(go) {
  const stats = scene.stats();
  hud.size(stats.width, stats.height, stats.ratio);
  hud.draw(go, {initials: 'KYL', high: 25000}, go.seconds);
  const f = full.getContext('2d');
  f.drawImage(gl, 0, 0, WIDTH, HEIGHT);
  f.drawImage(hud.canvas, 0, 0, WIDTH, HEIGHT);
  return {data: full.toDataURL('image/jpeg', .9), calls: stats.calls, triangles: stats.triangles};
}
for (const [i, [name, stage, make]] of chosen.entries()) {
  const n = SHOTS.findIndex(shot => shot[0] === name) + 1, y = gap + i * (h + bar + gap), land = R.STAGES[stage - 1].ground;
  try {
    mode(true, land);
    const go = make();
    frame(go, []);
    const ms = lookMs, b = snap(go);
    out.drawImage(full, gap + w + gap, y + bar, w, h);
    mode(false, land);
    frame(go, []);
    const a = snap(go);
    out.drawImage(full, gap, y + bar, w, h);
    frames.push({n, before: a.data, after: b.data});
    costs.push({n, name, lookMs: Math.round(ms * 100) / 100, before: {calls: a.calls, triangles: a.triangles}, after: {calls: b.calls, triangles: b.triangles}, pools: look.stats().pools});
    say('drawn ' + n + ' ' + name);
  } catch (error) { failures.push(name + ': ' + (error.stack || error.message)); frames.push({n}); say('failed ' + name + ': ' + (error.stack || error.message)); }
  out.fillStyle = '#f2e6c8'; out.font = '19px sans-serif';
  out.fillText(n + '  ' + name + ': as it is now', gap, y + bar - 9);
  out.fillText('the plan\'s look', gap + w + gap, y + bar - 9);
}
// The sheet at the best quality that keeps it within the 500 KB a kept sheet may be.
let quality = .85, data = sheet.toDataURL('image/jpeg', quality);
while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
await fetch('/done', {method: 'POST', body: JSON.stringify({sheet: data, quality, frames, failures, costs, drawnBy})});
