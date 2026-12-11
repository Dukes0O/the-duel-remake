// ARCADE-GAMES-LOOK: Junk Giant's before-and-after look sheet (tools/arcade-look/trial.mjs opens this page).
// Two copies of the game's scene stand side by side: the game as it was before its look was built (its files read
// from git at the commit the runner names, served under /before/) and the game as it is in this folder. Real goes are
// played once by the game's scripted players, and each chosen moment is drawn by both scenes from the play camera,
// with the game's own words on top. The page also times both: what the scene's own work costs each frame, and how long
// each takes to get ready.
import * as R from '/arcade/games/junk-giant/rules.js';
import {createScene} from '/arcade/games/junk-giant/scene.js';
import {createScene as createBefore} from '/before/arcade/games/junk-giant/scene.js';
import {createHud} from '/arcade/games/junk-giant/hud.js';
import {createBot} from '/tools/junk-giant-bot.mjs';
import {FAR_SMOKE, SKIES} from '/arcade/games/junk-giant/look.js';

const WIDTH = 1920, HEIGHT = 1080;
const say = text => fetch('/log', {method: 'POST', body: String(text)});
// A scene sizes itself from its window: a window of exactly the picture's size, whatever Chrome's is.
const win = {innerWidth: WIDTH, innerHeight: HEIGHT, devicePixelRatio: 1, addEventListener() {}};
const hud = createHud(document);
const sides = {};
// The "after" scene's own scene object and camera are not handed out: they are caught as the game draws.
let S = null, pending = null, playCamera = null;
for (const [name, make] of [['before', createBefore], ['after', createScene]]) {
  const start = performance.now(), scene = make(win, document);
  if (name === 'after') {
    const draw = scene.renderer.render.bind(scene.renderer);
    scene.renderer.render = (what, camera) => {
      if (!S && what.children.length > 4) S = what;
      if (what === S) playCamera = camera;
      draw(what, camera);
    };
  }
  await scene.prepare(R.newGo(1));
  sides[name] = {scene, ready: Math.round(performance.now() - start), ms: [], whole: [], gl: scene.renderer.getContext()};
  await scene.assets.all();
}
// A frame clock that never looks slow, so each scene keeps its full resolution through the long gaps between pictures.
let tick = 0;
const onePixel = new Uint8Array(4);
function frame(go, events, timed = false) {
  tick += 16.6;
  pending = {go, events};
  for (const side of Object.values(sides)) {
    const start = performance.now();
    side.scene.frame(go, events, go.seconds, tick);
    if (!timed) continue;
    side.ms.push(performance.now() - start);
    // The whole frame, to the end of its drawing: reading one pixel back waits for the graphics card to finish.
    side.gl.readPixels(0, 0, 1, 1, side.gl.RGBA, side.gl.UNSIGNED_BYTE, onePixel);
    side.whole.push(performance.now() - start);
  }
}
frame(R.newGo(1), []);
if (!S) throw new Error('the game drew no scene');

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
  const play = player(seed, second, prepare);
  let events = [];
  for (let i = 0; i <= at; i++) {
    events.push(...play.step());
    if (i >= at - 300 || i % 30 === 0) { frame(play.go, events, i >= at - 300); events = []; }
  }
  return play.go;
}
// The first of several goes in which a moment comes (a change to the rules moves a moment from one go to another).
function anySeed(seeds, make) {
  let last = null;
  for (const seed of seeds) { try { return make(seed); } catch (error) { last = error; } }
  throw last;
}
// A moment a few steps after an event, so what the event throws up is in the air.
const afterEvent = (type, steps) => { let since = -1; return (go, events) => { since = since >= 0 ? since + 1 : events.some(event => event.type === type) ? 0 : -1; return since === steps; }; };
const holes = go => go.towers.reduce((sum, tower) => sum + (tower.state === 'standing' || tower.state === 'shaking' ? tower.hp.filter(hp => hp <= 0).length : 0), 0);
const walking = go => go.monsters.every(m => m.state === 'walk');
const SHOTS = [
  ['Tin Town: a city in play, both monsters', () => moment(11, go => go.phase === 'play' && go.seconds > 16 && walking(go) && go.monsters.some(m => m.h > 40) && Math.abs(go.monsters[0].x - go.monsters[1].x) < 140 && holes(go) >= 5, {limit: 60 * 400})],
  ['Tin Town: a building coming down', () => moment(12, afterEvent('towerDown', 30), {limit: 60 * 400})],
  ['A helicopter over the Giant', () => anySeed([5, 6, 7, 8, 9, 10, 12, 14], seed => moment(seed, go => go.helis.some(h => h.state === 'hover' && h.seconds > .8) && go.shots.length > 0, {second: false, limit: 60 * 600}))],
  ['The Junk Giant climbing, his pack to the player', () => moment(11, go => go.monsters[0].state === 'walk' && go.monsters[0].on !== null && go.monsters[0].h > 35 && go.monsters[0].punch <= 0, {second: false})],
  ['The same, close', () => moment(11, go => go.monsters[0].state === 'walk' && go.monsters[0].on !== null && go.monsters[0].h > 35 && go.monsters[0].punch <= 0, {second: false}), {close: true}],
  ['The Dead Mall, day 2', () => moment(11, go => go.day === 2 && go.phase === 'play' && go.monsters.some(m => m.state === 'walk' && m.h > 30) && holes(go) >= 7, {limit: 60 * 900})],
  ['Ratchet\'s Wall, day 3', () => moment(11, go => go.day === 3 && go.phase === 'play' && go.monsters.some(m => m.state === 'walk' && m.h > 30) && holes(go) >= 7, {limit: 60 * 1500})],
  // The scripted players do not reach day 4, the first bonus day: its sky is shown over day 1's buildings.
  ['The bonus day\'s sky and light (over day 1\'s buildings)', () => { const go = moment(11, go => go.phase === 'play' && go.seconds > 12 && walking(go) && holes(go) >= 3, {limit: 60 * 400}); go.plan = {...go.plan, bonus: true}; return go; }],
];
// `--set climb`: the Giant on a building's edge from behind, for the look judge's note that his near arm and both legs
// crowded together. Staged goes, as tools/junk-giant-look.mjs stages them: the Giant alone on day 1, driven by set
// inputs through the real rules, to an edge of a building, up to a row, and on up for a moment more.
const fistRow = giant => Math.floor((giant.h + giant.jump + R.MONSTER.fistY) / R.SQUARE);
function staged(building, side, row, seconds) {
  const go = R.newGo(11), giant = go.monsters[0];
  go.phaseSeconds = 0; R.stepGo(go, [none, none]);
  go.timers.heli = go.timers.truck = 1e9;
  const hold = R.holdsOf(go.towers[building])[side < 0 ? 0 : 1];
  const step = input => { giant.health = R.HEALTH.max; go.shots.length = 0; frame(go, R.stepGo(go, [{...none, ...input}, none]), true); };
  const until = (input, test) => { for (let i = 0; i < 60 * 30 && !test(); i++) step(input); if (!test()) throw new Error('the staged go never came to its moment'); };
  giant.x = hold.x + side * 30;
  until({move: -side}, () => side < 0 ? giant.x >= hold.x - 2 : giant.x <= hold.x + 2);
  for (let i = 0; i < 3; i++) step({climb: 1});
  until({climb: 1}, () => fistRow(giant) >= row);
  for (let i = 0; i < Math.round(seconds / R.STEP_SECONDS); i++) step({climb: 1});
  return go;
}
const CLIMB_SHOTS = [
  ['The first building\'s left edge, climbing', () => staged(0, -1, 6, .1)],
  ['The first building\'s right edge, climbing', () => staged(0, 1, 6, .1)],
  ['The same edge, a moment later, other limbs moving', () => staged(0, 1, 6, .45)],
  ['The last building\'s left edge, where the camera sees its side wall', () => staged(2, -1, 7, .2)],
];
// `--set last`: card ARCADE-GAMES-LOOK-2, the look's last items, each with a cut at full size: the lamp light in windows
// that have someone in them (the two dusk places), the walkers' shadows, the fires in smashed windows, the Giant's far
// boot on an edge whose side wall is out of sight, and the stacks' smoke while he climbs at dusk.
const people = go => go.towers.flatMap(tower => tower.state === 'standing' ? tower.folk.filter(folk => folk?.kind === 'person' && tower.hp[folk.row * tower.cols + folk.col] > 0 && tower.hp[folk.row * tower.cols + folk.col] < 3).map(folk => ({x: tower.left + (folk.col + .5) * R.SQUARE, y: (folk.row + .5) * R.SQUARE, z: 0})) : []);
const middleOf = list => ({x: list.reduce((sum, item) => sum + item.x, 0) / list.length, y: list.reduce((sum, item) => sum + item.y, 0) / list.length, z: list[0].z});
// Where the most of them are: the one with the most others within 40 points.
const thickest = list => list.reduce((best, item) => { const near = list.filter(other => Math.hypot(other.x - item.x, other.y - item.y) < 40); return near.length > best.near.length ? {near} : best; }, {near: []}).near;
// The holes that hold a fire, by the scenery's own rule (look.js).
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const clearOf = (go, spots, by) => spots.length > 0 && go.monsters.every(m => m.state !== 'walk' || Math.abs(m.x - middleOf(spots).x) > by);
const running = go => go.walkers.filter(walker => walker.x > 70 && walker.x < 250 && [...go.cars, ...go.trucks].every(car => Math.abs(car.x - walker.x) > 30)).map(walker => ({x: walker.x, y: 12, z: 30}));
const burning = go => go.towers.flatMap(tower => tower.state === 'standing' ? [...tower.hp.keys()].filter(i => tower.hp[i] <= 0 && hash(i, tower.id * 13 + go.day) <= .42).map(i => ({x: tower.left + (i % tower.cols + .5) * R.SQUARE, y: (Math.floor(i / tower.cols) + .5) * R.SQUARE, z: 0})) : []);
const LAST_SHOTS = [
  ['Tin Town at dusk: the windows with someone in them', () => moment(11, go => go.phase === 'play' && go.seconds > 8 && walking(go) && thickest(people(go)).length >= 3, {limit: 60 * 400}), {cut: go => middleOf(thickest(people(go)))}],
  ['Ratchet\'s Wall at sunset: the windows with someone in them', () => anySeed([11, 12, 5, 6, 7], seed => moment(seed, go => go.day === 3 && go.phase === 'play' && go.seconds > 6 && go.monsters[0].state === 'walk' && people(go).length >= 3, {second: false, limit: 60 * 1500})), {cut: go => middleOf(thickest(people(go)))}],
  ['The Dead Mall by day: people running in the street, and their shadows', () => anySeed([11, 12, 5, 6, 7], seed => moment(seed, go => go.day === 2 && go.phase === 'play' && go.seconds > 6 && go.monsters[0].state === 'walk' && clearOf(go, running(go), 45), {second: false, limit: 60 * 900})), {cut: go => middleOf(running(go))}],
  ['Fires in smashed windows', () => anySeed([11, 12, 5, 6, 7], seed => moment(seed, go => go.phase === 'play' && thickest(burning(go)).length >= 3 && clearOf(go, thickest(burning(go)), 50), {limit: 60 * 300})), {cut: go => middleOf(thickest(burning(go)))}],
  ['The Giant on an edge whose side wall is out of sight: his far boot', () => staged(0, 1, 6, .1), {cut: go => ({x: go.monsters[0].x, y: go.monsters[0].h + 24, z: 10})}],
  ['The stacks\' smoke while he climbs at dusk', () => staged(0, -1, 9, .3), {cut: go => ({x: go.monsters[0].x, y: go.monsters[0].h + 74, z: 10})}],
];
// `--set smoke`: the round the look judge asked for. Three skies, and under each picture the far smoke cut out at full
// size, with how much one pixel differs from the next in the smoke and in the plain sky beside it.
const SMOKE = window.LOOK_SET === 'smoke', CUT_HIGH = 300;
// `--set walls`: how well the monsters stand out from the town, and the Giant's pack. A monster on a wall in each
// place, and under each picture that monster cut out at full size. Each monster is measured: the picture is drawn
// again without the monsters, and the pixels that differ are the monster (the "after" scene's glow in the air behind
// a monster is put out for that pair of pictures, so the glow is not counted as the monster). `apart` is how far the monster's mean colour is from the mean
// colour of what surrounds it; `edge` is the mean change in colour across the monster's outline (both out of 441).
const WALLS = window.LOOK_SET === 'walls', CLIMB = window.LOOK_SET === 'climb', LAST = window.LOOK_SET === 'last', CUT = SMOKE || WALLS || CLIMB || LAST, LIST = CLIMB ? CLIMB_SHOTS : LAST ? LAST_SHOTS : SHOTS;
const ONLY = String(window.LOOK_ONLY ?? '').split(',').filter(Boolean).map(Number);
const chosen = LIST.filter((_, i) => ONLY.length ? ONLY.includes(i + 1) : SMOKE ? [1, 7, 8].includes(i + 1) : WALLS ? [1, 2, 4, 5, 6, 7, 8].includes(i + 1) : true);
const plain = document.createElement('canvas');
plain.width = WIDTH; plain.height = HEIGHT;
// The scene's picture as it was just drawn, without the game's words.
function pictureOf(scene) {
  const pen = plain.getContext('2d', {willReadFrequently: true});
  pen.drawImage(scene.renderer.domElement, 0, 0, WIDTH, HEIGHT);
  return pen.getImageData(0, 0, WIDTH, HEIGHT).data;
}
// The square of the picture a monster stands in, one and a half times as high as the monster.
function boxOf(monster) {
  const Vector = playCamera.position.constructor, y = monster.h + monster.jump;
  const at = (x, y) => { const v = new Vector(x, y, 10).project(playCamera); return {x: (v.x + 1) / 2 * WIDTH, y: (1 - v.y) / 2 * HEIGHT}; };
  const feet = at(monster.x, y), head = at(monster.x, y + R.MONSTER.height), half = Math.round((feet.y - head.y) * .75);
  const cx = Math.round(feet.x), cy = Math.round((feet.y + head.y) / 2);
  return {left: Math.max(0, cx - half), top: Math.max(0, cy - half), right: Math.min(WIDTH, cx + half), bottom: Math.min(HEIGHT, cy + half), cx, cy};
}
// The monster's pixels in its square: those that differ between the picture with the monsters and the one without.
function maskOf(withThem, without, box) {
  const wide = box.right - box.left, high = box.bottom - box.top, bits = new Uint8Array(wide * high);
  let count = 0;
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const i = ((box.top + y) * WIDTH + box.left + x) * 4;
    if (Math.abs(withThem[i] - without[i]) + Math.abs(withThem[i + 1] - without[i + 1]) + Math.abs(withThem[i + 2] - without[i + 2]) > 60) { bits[y * wide + x] = 1; count++; } }
  return {box, wide, high, bits, count};
}
function standsOut(data, mask) {
  if (mask.count < 300) return null;
  const {box, wide, high, bits} = mask, inside = [0, 0, 0], around = [0, 0, 0];
  const pixel = (x, y) => { const i = ((box.top + y) * WIDTH + box.left + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let edge = 0, edges = 0;
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    const p = pixel(x, y), on = bits[y * wide + x], sum = on ? inside : around;
    sum[0] += p[0]; sum[1] += p[1]; sum[2] += p[2];
    if (!on) continue;
    // Across the outline: three pixels inside against three pixels outside, wherever the monster's edge is.
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ox = x + dx * 3, oy = y + dy * 3, ix = x - dx * 2, iy = y - dy * 2;
      if (ox < 0 || oy < 0 || ox >= wide || oy >= high || ix < 0 || iy < 0 || ix >= wide || iy >= high) continue;
      if (bits[(y + dy) * wide + x + dx] || bits[oy * wide + ox] || !bits[iy * wide + ix]) continue;
      edge += far(pixel(ix, iy), pixel(ox, oy)); edges++;
    }
  }
  const rest = wide * high - mask.count, mean = (sum, n) => sum.map(v => v / n);
  return {apart: Math.round(far(mean(inside, mask.count), mean(around, rest)) * 10) / 10, edge: edges ? Math.round(edge / edges * 10) / 10 : null};
}

// The mean change from one pixel to the next across a square of the picture, over red, green and blue.
function rough(ctx, cx, cy, half = 36) {
  const size = half * 2, data = ctx.getImageData(Math.round(cx) - half, Math.round(cy) - half, size, size).data;
  let sum = 0, count = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size - 1; x++) { const i = (y * size + x) * 4;
    sum += Math.abs(data[i] - data[i + 4]) + Math.abs(data[i + 1] - data[i + 5]) + Math.abs(data[i + 2] - data[i + 6]); count += 3; }
  return Math.round(sum / count * 100) / 100;
}
// Four moments to a sheet, so each sheet keeps a good quality within the 500 KB a kept sheet may be.
const SCALE = .46, w = Math.round(WIDTH * SCALE), h = Math.round(HEIGHT * SCALE), bar = 30, gap = 8, ROWS = CUT ? 2 : 4;
const rowHigh = h + bar + gap + (CUT ? CUT_HIGH + gap : 0);
const sheets = [];
for (let first = 0; first < chosen.length; first += ROWS) {
  const sheet = document.createElement('canvas');
  sheet.width = 2 * (w + gap) + gap;
  sheet.height = Math.min(ROWS, chosen.length - first) * rowHigh + gap;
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
  hud.draw(go, {initials: 'KYL', high: 20000}, go.seconds);
  const f = full.getContext('2d');
  f.drawImage(scene.renderer.domElement, 0, 0, WIDTH, HEIGHT);
  f.drawImage(hud.canvas, 0, 0, WIDTH, HEIGHT);
  return {data: full.toDataURL('image/jpeg', .9), calls: stats.calls, triangles: stats.triangles, ms: {middle: share(side.ms, .5), slow: share(side.ms, .95)}, whole: {middle: share(side.whole, .5), slow: share(side.whole, .95)}};
}
for (const [i, [name, make, options = {}]] of chosen.entries()) {
  const n = LIST.findIndex(shot => shot[0] === name) + 1, y = gap + (i % ROWS) * rowHigh, out = sheets[Math.floor(i / ROWS)].getContext('2d');
  try {
    for (const side of Object.values(sides)) { side.ms = []; side.whole = []; }
    const go = make(), giant = go.monsters[0], shot = {};
    // The moment's sky is painted (by the "after" scene) before either picture is measured.
    pending = {go, events: []};
    sides.after.scene.frame(go, [], go.seconds, tick);
    for (const [key, x] of [['before', gap], ['after', gap + w + gap]]) {
      const scene = sides[key].scene;
      if (options.close) scene.closeUp({x: giant.x - giant.facing * 2, y: giant.h + giant.jump + 34, distance: 150, turn: giant.facing * -.25});
      // Each scene draws the moment again just before its picture is taken (a canvas keeps its picture only until the
      // page next rests).
      pending = {go, events: []};
      scene.frame(go, [], go.seconds, tick);
      shot[key] = snap(sides[key], go);
      out.drawImage(full, x, y + bar, w, h);
      if (SMOKE) {
        // The first column of far smoke (the same in every round), cut out at full size from its foot to its top.
        const column = FAR_SMOKE.get(go.plan.bonus ? 'BONUS' : go.plan.place)[0], pen = full.getContext('2d');
        const at = u => ({x: (column.x + u * u * column.lean) * WIDTH, y: column.floor * (1 - u * .5) * HEIGHT});
        const middle = at(.5), high = at(.75);
        const left = Math.max(0, Math.min(WIDTH - w, Math.round(middle.x - w / 2))), top = Math.round(column.floor * HEIGHT - CUT_HIGH + 16);
        shot[key].smoke = {smoke: rough(pen, high.x, high.y), beside: rough(pen, high.x - 170, high.y)};
        out.drawImage(full, left, top, w, CUT_HIGH, x, y + bar + h + gap, w, CUT_HIGH);
        out.strokeStyle = '#f2e6c8'; out.lineWidth = 1;
        out.strokeRect(x + left * SCALE, y + bar + top * SCALE, w * SCALE, CUT_HIGH * SCALE);
      }
      if (WALLS) {
        let box = {cx: WIDTH / 2, cy: HEIGHT / 2};
        shot[key].out = [];
        if (!options.close) {
          // The monsters that are up, the one highest on a wall first.
          const who = go.monsters.filter(m => m.state === 'walk').sort((a, b) => (b.on !== null) - (a.on !== null) || b.h - a.h);
          const seen = pictureOf(scene), xs = go.monsters.map(m => m.x), halo = SKIES[go.plan.bonus ? 'BONUS' : go.plan.place].halo, strength = halo[1];
          let withThem = seen;
          if (key === 'after') { halo[1] = 0; scene.frame(go, [], go.seconds, tick); withThem = pictureOf(scene); }
          for (const m of go.monsters) m.x -= 4000;
          scene.frame(go, [], go.seconds, tick);
          const without = pictureOf(scene);
          go.monsters.forEach((m, i) => { m.x = xs[i]; });
          halo[1] = strength;
          // The far town at the left of the picture, without the monsters: its mean colour, and the mean spread between
          // each pixel's strongest and weakest colour (the look judge's measure of how much colour the air leaves it).
          { let r = 0, g = 0, b = 0, spread = 0, n = 0;
            for (let py = 380; py < 700; py += 2) for (let px = 20; px < 520; px += 2) { const i = (py * WIDTH + px) * 4, p = [without[i], without[i + 1], without[i + 2]];
              r += p[0]; g += p[1]; b += p[2]; spread += Math.max(...p) - Math.min(...p); n++; }
            shot[key].town = `${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}, spread ${Math.round(spread / n)}`; }
          const masks = who.map(m => maskOf(withThem, without, boxOf(m)));
          shot[key].out = who.map((m, i) => ({who: go.monsters.indexOf(m) ? 'Big Henny' : 'the Giant', where: m.on !== null && m.h > 0 ? 'on a building' : 'in the street', ...standsOut(seen, masks[i])}));
          box = masks[0].box;
        }
        const left = Math.max(0, Math.min(WIDTH - w, box.cx - Math.round(w / 2))), top = Math.max(0, Math.min(HEIGHT - CUT_HIGH, box.cy - CUT_HIGH / 2));
        out.drawImage(full, left, top, w, CUT_HIGH, x, y + bar + h + gap, w, CUT_HIGH);
        out.strokeStyle = '#f2e6c8'; out.lineWidth = 1;
        out.strokeRect(x + left * SCALE, y + bar + top * SCALE, w * SCALE, CUT_HIGH * SCALE);
      }
      if (LAST) {
        // The moment's own subject, cut out at full size.
        const spot = options.cut(go), v = new playCamera.position.constructor(spot.x, spot.y, spot.z).project(playCamera);
        const left = Math.max(0, Math.min(WIDTH - w, Math.round((v.x + 1) / 2 * WIDTH - w / 2))), top = Math.max(0, Math.min(HEIGHT - CUT_HIGH, Math.round((1 - v.y) / 2 * HEIGHT - CUT_HIGH / 2)));
        out.drawImage(full, left, top, w, CUT_HIGH, x, y + bar + h + gap, w, CUT_HIGH);
        out.strokeStyle = '#f2e6c8'; out.lineWidth = 1;
        out.strokeRect(x + left * SCALE, y + bar + top * SCALE, w * SCALE, CUT_HIGH * SCALE);
      }
      if (CLIMB) {
        // The Giant, cut out at full size.
        const box = boxOf(giant), left = Math.max(0, Math.min(WIDTH - w, box.cx - Math.round(w / 2))), top = Math.max(0, Math.min(HEIGHT - CUT_HIGH, box.cy - CUT_HIGH / 2));
        out.drawImage(full, left, top, w, CUT_HIGH, x, y + bar + h + gap, w, CUT_HIGH);
        out.strokeStyle = '#f2e6c8'; out.lineWidth = 1;
        out.strokeRect(x + left * SCALE, y + bar + top * SCALE, w * SCALE, CUT_HIGH * SCALE);
      }
      if (options.close) scene.closeUp(null);
    }
    frames.push({n, before: shot.before.data, after: shot.after.data});
    const walls = WALLS ? shot.before.out.map((b, i) => { const a = shot.after.out[i]; return `${b.who} ${b.where}: apart ${b.apart} to ${a.apart}, edge ${b.edge} to ${a.edge}`; }).join('; ') || undefined : undefined;
    if (WALLS && shot.before.town) say(`the far town at the left of ${n}: before ${shot.before.town}; after ${shot.after.town}`);
    const smoke = WALLS ? walls : SMOKE ? ['before', 'after'].map(key => `${key}: the smoke ${shot[key].smoke.smoke}, the sky beside it ${shot[key].smoke.beside}`).join('; ') : undefined;
    costs.push({n, name, place: go.plan.place, day: go.day, measure: smoke && (WALLS ? 'how far each monster stands out (before to after, out of 441), ' : 'change from one pixel to the next, ') + smoke, before: {calls: shot.before.calls, triangles: shot.before.triangles, ms: shot.before.ms, whole: shot.before.whole},
      after: {calls: shot.after.calls, triangles: shot.after.triangles, ms: shot.after.ms, whole: shot.after.whole}});
    say(`drawn ${n} ${name}: the scene's own work each frame, before ${shot.before.ms.middle} ms (95 in 100 under ${shot.before.ms.slow}), after ${shot.after.ms.middle} ms (95 in 100 under ${shot.after.ms.slow}); the whole frame to the end of its drawing, before ${shot.before.whole.middle} ms (95 in 100 under ${shot.before.whole.slow}), after ${shot.after.whole.middle} ms (95 in 100 under ${shot.after.whole.slow})`);
  } catch (error) { failures.push(name + ': ' + (error.stack || error.message)); frames.push({n}); say('failed ' + name + ': ' + (error.stack || error.message)); }
  out.fillStyle = '#f2e6c8'; out.font = '19px sans-serif';
  out.fillText(n + '  ' + name + ': before', gap, y + bar - 9);
  out.fillText('after', gap + w + gap, y + bar - 9);
}
say(`ready in: before ${sides.before.ready} ms, after ${sides.after.ready} ms`);
// Each sheet at the best quality that keeps it within the 500 KB a kept sheet may be.
const sent = sheets.map(sheet => {
  let quality = .85, data = sheet.toDataURL('image/jpeg', quality);
  while (data.length * .75 > 490000 && quality > .3) { quality -= .03; data = sheet.toDataURL('image/jpeg', quality); }
  return {data, quality};
});
await fetch('/done', {method: 'POST', body: JSON.stringify({sheets: sent, frames, failures, costs, drawnBy, ready: {before: sides.before.ready, after: sides.after.ready}})});
