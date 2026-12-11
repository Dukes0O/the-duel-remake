// ARCADE-GAMES-LOOK: Raider Run's before-and-after look sheet (tools/arcade-look/trial.mjs opens this page).
// Two copies of the game's scene stand side by side: the game as it was before the look was built (its files read
// from git at the commit the runner names, served under /before/) and the game as it is in this folder. Real goes are
// played once by the game's scripted players, and each chosen moment is drawn by both scenes from the play camera,
// with the game's own words on top. The page also times both: what the scene's own work costs each frame, and how long
// each takes to get ready.
import * as R from '/arcade/games/raider-run/rules.js';
import {createScene} from '/arcade/games/raider-run/scene.js';
import {createScene as createBefore} from '/before/arcade/games/raider-run/scene.js';
import {createHud} from '/arcade/games/raider-run/hud.js';
import {bot, crateHunter, humanly} from '/tools/raider-run-bot.mjs';

const WIDTH = 1920, HEIGHT = 1080;
const say = text => fetch('/log', {method: 'POST', body: String(text)});
// A scene sizes itself from its window: a window of exactly the picture's size, whatever Chrome's is.
const win = {innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {}};
const hud = createHud(document);
const sides = {};
for (const [name, make] of [['before', createBefore], ['after', createScene]]) {
  const start = performance.now(), scene = make(win, document);
  await scene.prepare();
  sides[name] = {scene, ready: Math.round(performance.now() - start), ms: []};
  await scene.assets.all();
}
// A frame clock that never looks slow, so each scene keeps its full resolution through the gaps between pictures.
let tick = 0;
function frame(go, events, timed = false) {
  tick += 16.6;
  for (const side of Object.values(sides)) {
    const start = performance.now();
    side.scene.frame(go, events, go.seconds, tick);
    if (timed) side.ms.push(performance.now() - start);
  }
}

// A go on a stage, played by the scripted player, as tools/raider-run-look.mjs plays it.
function record(stage, up = {}) {
  const progress = R.newProgress();
  for (let s = 1; s < stage; s++) progress.medals[R.medalKey(s, 0)] = R.MEDAL_BITS.cleared | R.MEDAL_BITS.most;
  progress.stars = 140;
  Object.assign(progress.up, up);
  return progress;
}
function player(seed, stage, {second = false, up = {}, boss = false, human = true, hunter = false} = {}) {
  const go = R.newGo(seed, record(stage, up));
  R.startStage(go, stage, 0);
  if (boss) { go.stageTime = R.STAGES[stage - 1].seconds - 2; go.next = go.script.findIndex(item => item.t > go.stageTime); if (go.next < 0) go.next = go.script.length; }
  const a = hunter ? crateHunter : human ? humanly(seed) : bot, b = humanly(seed + 50);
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
  for (const side of Object.values(sides)) side.scene.reset();
  const play = player(seed, stage, options);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 240 || i % 30 === 0) { frame(play.go, events, i >= at - 240); events = []; }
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
  ['The Wash: crates on the ground', 1, () => moment(6, 1, go => go.phase === 'play' && go.pickups.length >= 2 && go.pickups.some(p => p.y > 90 && p.y < 250) && go.enemies.length >= 2, {hunter: true})],
  ['The Wash: a crate taken', 1, () => moment(6, 1, afterEvent('powerUp', 7), {hunter: true})],
  ['The Salt Crust', 2, () => moment(8, 2, go => go.phase === 'play' && go.stageTime > 16 && go.enemies.length >= 4, {up: ups})],
  ['The Everburn', 3, () => moment(10, 3, go => go.phase === 'play' && go.stageTime > 18 && go.enemies.length >= 4, {up: ups})],
  ['The Dead Mall road: a truck goes up', 4, () => moment(12, 4, afterEvent('enemyDown', 12, (event, go) => go.stageTime > 12 && event.kind !== 'bike'), {up: ups})],
  ['The war rig: a gun mount shot away', 1, () => moment(5, 1, afterEvent('bossPart', 10), {boss: true, up: ups})],
  ['The gunship over the salt', 2, () => moment(9, 2, go => go.boss && !go.boss.down && go.boss.y >= go.boss.def.stops - 1 && go.shots.length > 2, {boss: true, up: ups})],
  ['The garage', 1, () => moment(4, 1, go => go.phase === 'garage', {boss: true, up: ups, human: false, limit: 60 * 400})],
];
// The round the look judge asked for: the raiders' shots on each land, the two salt moments again, and a wreck burning.
// Each names what is cut out at full size beside it: one raider's shot, or a wreck's fire.
// How much open ground a raider's shot has round it, in the field's points.
function room(go, shot) {
  const others = [...go.enemies, ...go.cars.filter(car => car?.alive), ...go.pickups, ...go.bullets, ...go.stars, ...(go.boss ? [go.boss] : [])];
  return Math.min(...others.map(o => Math.hypot(o.x - shot.x, o.y - shot.y)), ...go.shots.filter(s => s !== shot).map(s => Math.hypot(s.x - shot.x, s.y - shot.y)), 999);
}
const shotsOut = n => go => go.phase === 'play' && go.stageTime > 9 && go.shots.filter(open).length >= n && go.shots.some(shot => open(shot) && room(go, shot) > 34);
const open = shot => shot.x > 50 && shot.x < 430 && shot.y > 125 && shot.y < 250;
const ROUND = [
  ['The Wash: raiders\' shots', 1, () => moment(3, 1, shotsOut(3), {second: true}), 'shot'],
  ['The Salt Crust: raiders\' shots', 2, () => moment(8, 2, shotsOut(3), {up: ups}), 'shot'],
  ['The Everburn: raiders\' shots', 3, () => moment(10, 3, shotsOut(3), {up: ups}), 'shot'],
  ['The Dead Mall road: raiders\' shots', 4, () => moment(12, 4, shotsOut(3), {up: ups}), 'shot'],
  ['The Salt Crust, as moment 5 of the first sheets', 2, SHOTS[4][2], 'shot'],
  ['The gunship over the salt, as moment 9', 2, SHOTS[8][2], 'shot'],
  ['A wreck burning on the salt', 2, () => moment(8, 2, afterEvent('enemyDown', 70, (event, go) => go.stageTime > 10), {up: ups}), 'wreck'],
  ['A wreck burning on the Wash', 1, () => moment(14, 1, afterEvent('enemyDown', 70, (event, go) => go.stageTime > 8), {}), 'wreck'],
];
const CUT = 212, round = window.LOOK_SET === 'shots';
if (round) SHOTS.splice(0, SHOTS.length, ...ROUND);
// How strongly one thing stands out from another: the lighter's brightness over the darker's (each plus .05), as the
// eye weighs red, green and blue.
const linear = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
const light = (r, g, b) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
const against = (a, b) => Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 100) / 100;
// Reads a picture round one place: the middle (a disc), the ground round it (the middle value of a band well outside
// the shot), the darkest of the ring's band, and the brightest point.
function measure(ctx, cx, cy, perMetre) {
  const reach = Math.ceil(3.6 * perMetre), x0 = Math.round(cx) - reach, y0 = Math.round(cy) - reach, size = reach * 2 + 1;
  const data = ctx.getImageData(x0, y0, size, size).data, mid = [], ground = [], ring = [];
  let peak = [0, 0, 0], most = -1, r = 0, g = 0, b = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, d = Math.hypot(x - reach, y - reach) / perMetre, l = light(data[i], data[i + 1], data[i + 2]);
    if (d <= .4) { mid.push(l); r += data[i]; g += data[i + 1]; b += data[i + 2]; }
    else if (d >= 1.35 && d <= 2) ring.push(l);
    else if (d >= 2.8 && d <= 3.6) ground.push(l);
    if (d <= 2 && data[i] + data[i + 1] + data[i + 2] > most) { most = data[i] + data[i + 1] + data[i + 2]; peak = [data[i], data[i + 1], data[i + 2]]; }
  }
  const mean = list => list.reduce((a, v) => a + v, 0) / list.length, middle = list => sorted(list)[Math.floor(list.length / 2)];
  return {mid: mean(mid), colour: [r, g, b].map(v => Math.round(v / mid.length)), ground: middle(ground), ring: sorted(ring)[Math.floor(ring.length * .15)], peak};
}
// The thing to cut out: the raider's shot with the most open ground round it, or the wreck nearest the field's middle.
function target(go, kind) {
  if (kind === 'wreck') {
    const wrecks = sides.after.scene.stats().look.wrecks.filter(open);
    return wrecks.sort((a, b) => Math.hypot(a.x - 240, a.y - 160) - Math.hypot(b.x - 240, b.y - 160))[0] ?? null;
  }
  const onField = shot => shot.x > 30 && shot.x < 450 && shot.y > 30 && shot.y < 290;
  const from = go.shots.some(open) ? go.shots.filter(open) : go.shots.filter(onField);
  return from.sort((a, b) => room(go, b) - room(go, a))[0] ?? null;
}
const ONLY = String(window.LOOK_ONLY ?? '').split(',').filter(Boolean).map(Number);
const chosen = SHOTS.filter((_, i) => !ONLY.length || ONLY.includes(i + 1));
// Five moments to a sheet, so each sheet keeps a good quality within the 500 KB a kept sheet may be.
const SCALE = .4, w = Math.round(WIDTH * SCALE), h = Math.round(HEIGHT * SCALE), bar = 28, gap = 8, ROWS = 5;
const sheets = [];
for (let first = 0; first < chosen.length; first += ROWS) {
  const sheet = document.createElement('canvas');
  sheet.width = 2 * (w + gap) + gap + (round ? CUT + gap : 0);
  sheet.height = Math.min(ROWS, chosen.length - first) * (h + bar + gap) + gap;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#18141c'; ctx.fillRect(0, 0, sheet.width, sheet.height);
  sheets.push(sheet);
}
const full = document.createElement('canvas');
full.width = WIDTH; full.height = HEIGHT;
const frames = [], failures = [], costs = [];
const gl = sides.after.scene.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
const drawnBy = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
const sorted = list => [...list].sort((a, b) => a - b);
const share = (list, part) => list.length ? Math.round(sorted(list)[Math.min(list.length - 1, Math.floor(list.length * part))] * 100) / 100 : null;
function snap(side, go) {
  const scene = side.scene, stats = scene.stats();
  hud.size(stats.width, stats.height, stats.ratio);
  hud.draw(go, {initials: 'KYL', high: 25000}, go.seconds);
  const f = full.getContext('2d');
  f.drawImage(scene.renderer.domElement, 0, 0, WIDTH, HEIGHT);
  f.drawImage(hud.canvas, 0, 0, WIDTH, HEIGHT);
  return {data: full.toDataURL('image/jpeg', .9), calls: stats.calls, triangles: stats.triangles, ms: {middle: share(side.ms, .5), slow: share(side.ms, .95)}};
}
const small = document.createElement('canvas');
small.width = w; small.height = h;
for (const [i, [name, , make, kind]] of chosen.entries()) {
  const n = SHOTS.findIndex(shot => shot[0] === name) + 1, y = gap + (i % ROWS) * (h + bar + gap), out = sheets[Math.floor(i / ROWS)].getContext('2d');
  try {
    for (const side of Object.values(sides)) side.ms = [];
    const go = make();
    // Each scene draws the moment again just before its picture is taken (a canvas keeps its picture only until the
    // page next rests).
    const shot = {}, at = kind ? target(go, kind) : null, stats = sides.after.scene.stats(), toPicture = WIDTH / (stats.width * stats.ratio);
    let place = null, perMetre = 0, words = '';
    if (kind && !at) throw new Error('nothing to cut out');
    if (at) {
      const lift = kind === 'wreck' ? 1.6 : 1.6, a = sides.after.scene.screenOf(at.x, at.y, lift), b = sides.after.scene.screenOf(at.x + 10, at.y, lift);
      place = {x: a.x * toPicture, y: a.y * toPicture};
      perMetre = (b.x - a.x) * toPicture / 3;
    }
    for (const [row, [key, x]] of [['before', gap], ['after', gap + w + gap]].entries()) {
      sides[key].scene.frame(go, [], go.seconds, tick);
      shot[key] = snap(sides[key], go);
      out.drawImage(full, x, y + bar, w, h);
      if (!place) continue;
      // The cut at full size, the same figures read at the sheet's size, and a frame round the place on the picture.
      const cutY = y + bar + row * (CUT + 8);
      out.drawImage(full, Math.round(place.x - CUT / 2), Math.round(place.y - CUT / 2), CUT, CUT, 2 * (w + gap) + gap, cutY, CUT, CUT);
      out.strokeStyle = '#f2e6c8'; out.lineWidth = 1;
      out.strokeRect(x + (place.x - CUT / 2) * SCALE, y + bar + (place.y - CUT / 2) * SCALE, CUT * SCALE, CUT * SCALE);
      const big = measure(full.getContext('2d'), place.x, place.y, perMetre);
      small.getContext('2d').drawImage(full, 0, 0, w, h);
      const little = measure(small.getContext('2d'), place.x * SCALE, place.y * SCALE, perMetre * SCALE);
      shot[key].measure = kind === 'wreck'
        ? `brightest point of the fire ${big.peak.join(',')}`
        : `middle ${big.colour.join(',')}, against the ground ${against(big.mid, big.ground)} to 1 (${against(little.mid, little.ground)} at the sheet's size), ring against the ground ${against(big.ring, big.ground)} to 1, middle against its ring ${against(big.mid, big.ring)} to 1`;
      words += (words ? '; ' : '') + key + ': ' + shot[key].measure;
    }
    frames.push({n, before: shot.before.data, after: shot.after.data});
    costs.push({n, name, measure: words || undefined, lookMs: shot.after.ms.middle, before: {calls: shot.before.calls, triangles: shot.before.triangles, ms: shot.before.ms},
      after: {calls: shot.after.calls, triangles: shot.after.triangles, ms: shot.after.ms}});
    say(`drawn ${n} ${name}: the scene's own work each frame, before ${shot.before.ms.middle} ms (95 in 100 under ${shot.before.ms.slow}), after ${shot.after.ms.middle} ms (95 in 100 under ${shot.after.ms.slow})`);
  } catch (error) { failures.push(name + ': ' + (error.stack || error.message)); frames.push({n}); say('failed ' + name + ': ' + (error.stack || error.message)); }
  out.fillStyle = '#f2e6c8'; out.font = '18px sans-serif';
  out.fillText(n + '  ' + name + ': before', gap, y + bar - 8);
  out.fillText('after', gap + w + gap, y + bar - 8);
  if (round) out.fillText('before over after, full size', 2 * (w + gap) + gap, y + bar - 8);
}
// How long a land takes to paint in one go (a player who rides straight out to a late stage waits this long once),
// and the longest any one frame's share of the painting took.
say(`ready in: before ${sides.before.ready} ms, after ${sides.after.ready} ms; longest share of painting in a frame ${Math.round(sides.after.scene.stats().look.longestPaint * 10) / 10} ms`);
// Each sheet at the best quality that keeps it within the 500 KB a kept sheet may be.
const sent = sheets.map(sheet => {
  let quality = .85, data = sheet.toDataURL('image/jpeg', quality);
  while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
  return {data, quality};
});
await fetch('/done', {method: 'POST', body: JSON.stringify({sheets: sent, frames, failures, costs, drawnBy, ready: {before: sides.before.ready, after: sides.after.ready}})});
