// ARCADE-GAMES-LOOK: Junk Giant's test pictures for the look plan (tools/arcade-look/trial.mjs opens this page).
// It makes the game's own scene (arcade/games/junk-giant/scene.js, unchanged), plays real goes with the game's scripted
// players, and draws each chosen moment twice from the play camera: as the game draws it, and with the new look laid
// over the scene from outside: the game's own look.js (sky, light and street), and the plan for the Giant's back
// (giant-look.js). The game's flat sky, road, pavement and road line are moved to a layer the camera does not see
// while the new look is on. The scene's own file is not touched: it does not call look.js yet.
import * as R from '/arcade/games/junk-giant/rules.js';
import {createScene} from '/arcade/games/junk-giant/scene.js';
import {createHud} from '/arcade/games/junk-giant/hud.js';
import {createBot} from '/tools/junk-giant-bot.mjs';
import {createGiantLook} from './giant-look.js';

const WIDTH = 1920, HEIGHT = 1080;
const say = text => fetch('/log', {method: 'POST', body: String(text)});
// The game's scene sizes itself from its window: a window of exactly the picture's size, whatever Chrome's is.
const win = {innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {}};
const scene = createScene(win, document), hud = createHud(document), renderer = scene.renderer;
// The game's scene object is not handed out: it is caught the first time the game draws it.
let S = null, look = null, after = false, pending = null, lookMs = 0, option = {};
const draw = renderer.render.bind(renderer);
renderer.render = (what, camera) => {
  if (!S && what.children.length > 4) S = what;
  if (look && after && pending && what === S) {
    const start = performance.now();
    const giant = pending.go.monsters[0], wall = giant.on !== null && giant.h > 0;
    // On a wall the Giant faces the wall (Kyle's choice of 10 December; the cloud line's change does it in the game).
    if (option.faceWall && wall && giant.state === 'walk') { found.giant.rotation.y = (giant.facing > 0 ? 1 : -1) * (Math.PI / 2 + 1.05); found.chest.rotation.x = .1; }
    look.frame(pending.go, pending.events, pending.go.seconds, camera, {chest: found.chest, faceWall: option.faceWall});
    lookMs = performance.now() - start;
  }
  draw(what, camera);
};
await scene.prepare();
await scene.assets.all();
// A frame clock that never looks slow, so the game keeps its full resolution through the long gaps between pictures.
let tick = 0;
const frame = (go, events) => { pending = {go, events}; scene.frame(go, events, go.seconds, tick += 16.6); };
frame(R.newGo(1), []);
if (!S) throw new Error('the game drew no scene');

const found = {};
found.sun = S.children.find(item => item.isDirectionalLight);
found.hemi = S.children.find(item => item.isHemisphereLight);
found.sky = S.children.find(item => item.isMesh && item.geometry.type === 'PlaneGeometry' && item.geometry.parameters.width === 9000);
found.ground = S.children.find(item => item.isMesh && item.geometry.type === 'PlaneGeometry' && item.geometry.parameters.width === 6000);
found.road = S.children.find(item => item.isMesh && item.geometry.type === 'PlaneGeometry' && item.geometry.parameters.width === 4000);
found.kerb = S.children.find(item => item.isMesh && item.geometry.type === 'BoxGeometry' && item.geometry.parameters.width === 4000);
found.line = S.children.find(item => item.isInstancedMesh && item.geometry.type === 'PlaneGeometry' && item.geometry.parameters.width === 14);
found.mesas = S.children.find(item => item.isGroup && item.children.length && item.children.every(child => child.geometry?.type === 'ExtrudeGeometry'));
found.giant = S.children.find(item => { let ember = false; item.traverse(part => { if (part.material?.emissive?.getHex?.() === 0xff7010) ember = true; }); return item.isGroup && ember; });
found.giant.traverse(part => { if (part.geometry?.type === 'CylinderGeometry' && part.geometry.parameters.radiusTop === 10 && part.geometry.parameters.height === 18) found.chest = part.parent; });
found.rust = found.chest?.children.find(part => part.geometry?.type === 'TorusGeometry')?.material;
for (const [name, value] of Object.entries(found)) if (!value) throw new Error('not found in the game\'s scene: ' + name);
const hills = [found.mesas.children[0].material, found.mesas.children.at(-1).material];
look = createGiantLook({scene: S, doc: document, field: R.FIELD, square: R.SQUARE, monsterHigh: R.MONSTER.height, sun: found.sun, hemi: found.hemi, renderer, hills, dirt: found.ground.material, metal: {rust: found.rust}});

// The game's own light for each place (arcade/games/junk-giant/scene.js, SKIES), put back for the "before" picture.
const GAME_LIGHT = {'TIN TOWN': [0xffd8a0, 0xd8a878, 0x8a6a48], 'THE DEAD MALL': [0xfff0d8, 0xc0c0b0, 0x8a8070], 'RATCHETS WALL': [0xffb070, 0xc88a58, 0x7a5034], 'THE BONEYARD': [0xfff4d0, 0xc8c8a0, 0x9a8a60]};
function mode(on, place) {
  after = on;
  for (const item of [found.sky, found.road, found.kerb, found.line]) item.layers.set(on ? 1 : 0);
  look.show(on);
  if (!on) {
    const [sun, fog, dirt] = GAME_LIGHT[place] ?? GAME_LIGHT['TIN TOWN'];
    found.ground.material.color.set(dirt); S.fog.near = 700; S.fog.far = 2600;
    found.sun.color.set(sun); found.sun.intensity = 2.6;
    found.hemi.color.set(0xdde8ff); found.hemi.groundColor.set(0x8a6a48); found.hemi.intensity = 1.25;
    S.fog.color.set(fog);
    renderer.toneMappingExposure = 1.05;
    hills[0].color.set(0x8c6852); hills[1].color.set(0xb07a56);
  }
}

const none = {move: 0, climb: 0, punch: false, jump: false};
// A go played by the scripted players, as tools/junk-giant-look.mjs plays it. The second drops in after a second.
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
// Finds the step at which a moment comes, then plays the go again to it, drawing the last five seconds frame by frame
// so the fires, the smoke and the dust are where they would be.
function moment(seed, until, {second = true, limit = 60 * 300, prepare = null} = {}) {
  const probe = player(seed, second, prepare);
  let at = -1;
  for (let i = 0; i < limit; i++) { const events = probe.step(); if (until(probe.go, events)) { at = i; break; } }
  if (at < 0) throw new Error('no such moment in seed ' + seed);
  look.reset();
  const play = player(seed, second, prepare);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 300 || i % 30 === 0) { frame(play.go, events); events = []; }
  }
  return play.go;
}
// A moment a few steps after an event, so what the event throws up is in the air.
const afterEvent = (type, steps) => { let since = -1; return (go, events) => { since = since >= 0 ? since + 1 : events.some(event => event.type === type) ? 0 : -1; return since === steps; }; };
const holes = go => go.towers.reduce((sum, tower) => sum + (tower.state === 'standing' || tower.state === 'shaking' ? tower.hp.filter(hp => hp <= 0).length : 0), 0);
const walking = go => go.monsters.every(m => m.state === 'walk');
const SHOTS = [
  ['Tin Town: a city in play, both monsters', () => moment(11, go => go.phase === 'play' && go.seconds > 16 && walking(go) && go.monsters.some(m => m.h > 40) && Math.abs(go.monsters[0].x - go.monsters[1].x) < 140 && holes(go) >= 5, {limit: 60 * 400})],
  ['Tin Town: a building coming down', () => moment(12, afterEvent('towerDown', 30), {limit: 60 * 400})],
  ['A helicopter over Ratchet\'s Wall', () => moment(5, go => go.helis.some(h => h.state === 'hover' && h.seconds > .8) && go.shots.length > 0, {second: false, limit: 60 * 600})],
  ['The Junk Giant climbing (after: facing the wall, his back dressed)', () => moment(11, go => go.monsters[0].state === 'walk' && go.monsters[0].on !== null && go.monsters[0].h > 35 && go.monsters[0].punch <= 0, {second: false}), {faceWall: true}],
  ['The same, close: the boiler on his back', () => moment(11, go => go.monsters[0].state === 'walk' && go.monsters[0].on !== null && go.monsters[0].h > 35 && go.monsters[0].punch <= 0, {second: false}), {faceWall: true, close: true}],
  ['The Dead Mall, day 2', () => moment(11, go => go.day === 2 && go.phase === 'play' && go.monsters.some(m => m.state === 'walk' && m.h > 30) && holes(go) >= 7, {limit: 60 * 900})],
  ['Ratchet\'s Wall, day 3', () => moment(11, go => go.day === 3 && go.phase === 'play' && go.monsters.some(m => m.state === 'walk' && m.h > 30) && holes(go) >= 7, {limit: 60 * 1500})],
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
  hud.draw(go, {initials: 'KYL', high: 20000}, go.seconds);
  const f = full.getContext('2d');
  f.drawImage(gl, 0, 0, WIDTH, HEIGHT);
  f.drawImage(hud.canvas, 0, 0, WIDTH, HEIGHT);
  return {data: full.toDataURL('image/jpeg', .9), calls: stats.calls, triangles: stats.triangles};
}
for (const [i, [name, make, options = {}]] of chosen.entries()) {
  const n = SHOTS.findIndex(shot => shot[0] === name) + 1, y = gap + i * (h + bar + gap);
  try {
    option = options;
    mode(true, null);
    const go = make(), place = go.plan.place;
    const giant = go.monsters[0];
    if (options.close) scene.closeUp({x: giant.x - giant.facing * 2, y: giant.h + giant.jump + 34, distance: 150, turn: giant.facing * -.25});
    frame(go, []);
    const ms = lookMs, b = snap(go);
    out.drawImage(full, gap + w + gap, y + bar, w, h);
    mode(false, place);
    frame(go, []);
    const a = snap(go);
    out.drawImage(full, gap, y + bar, w, h);
    if (options.close) scene.closeUp(null);
    frames.push({n, before: a.data, after: b.data});
    costs.push({n, name, place, day: go.day, lookMs: Math.round(ms * 100) / 100, before: {calls: a.calls, triangles: a.triangles}, after: {calls: b.calls, triangles: b.triangles}, sprites: look.stats().sprites});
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
