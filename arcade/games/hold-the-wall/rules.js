// HOLD THE WALL, the first game in Tin Town's arcade (docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md; the contract
// between cabinet and game is docs/ARCADE.md). Pure rules: no DOM and no Three.js, so a headless suite can play a
// whole go. The game's page (main.js) steps a go at a fixed rate, draws it (screen.js) and plays the sounds its events
// name.
//
// The mechanics are those of the 1978 invaders machines, and are never changed (Kyle, 9 December 2026: "you cannot
// change a central mechanic of that game! you could change the assets, but not the game mechanic"). Five rows of eleven
// raiders march across the screen together, one step at a time; when the end of the formation reaches a side the whole
// formation drops a row and turns back; the march speeds up as raiders fall, until the last one races. The gun moves
// along the bottom and has one shot on screen at a time. The raiders drop bombs from the bottom raider of a column, in
// three kinds. Four bunkers stand above the gun and are eaten away, bit by bit, by shots and bombs from either side
// and by raiders that march into them. A mystery raider crosses the top now and then for a varying bonus. The rows
// are worth more the higher they stand; an extra gun comes at a set score. The go ends when the last gun is lost or
// when the formation reaches the bottom. A cleared screen brings a new formation, a row lower each wave, to a limit.
//
// A go is one plain object, changed in place by stepGo. Its randomness comes from the kit's seeded generator, so the
// same seed and the same inputs always play the same go. Our assets are only a look: the raiders are Scablands raiders
// on rigs, buggies and bikes, the gun is Tin Town's cart, the bunkers are heaps of the wall's planks, and the mystery
// raider is a gunship (screen.js).
//
// Round 2 (the card's round-2 section, "the wide screen"): the field is a wide screen, 640 by 360 points, filling the laptop's
// screen. The formation, the bunkers and every piece are spread and sized to it, and the march's steps are timed so the
// full formation crosses in the old machine's time; the four-note beat keeps the old pace.
import {makeRng} from '../../kit/seeded.js';

export const GAME_ID = 'hold-the-wall';
export const GAME_TITLE = 'HOLD THE WALL';
// The screen, in points: a wide screen, 640 across and 360 down (round 1's was the old upright tube, 224 by 288).
export const FIELD = Object.freeze({width: 640, height: 360, top: 34, ground: 344});

// The formation: five rows of eleven, one kind to each pair of rows (the top row alone, then two and two).
// Spread across the width as the old formation was across its screen: the old layout widened by the field's width
// (16 points between columns become 48), 504 points across of the 608 inside the margins. A raider is drawn at two
// points a pixel.
// The formation starts as high on the screen as on the old one (its bottom row about two fifths down), and needs 18
// drops to reach the cart, as there.
export const FORMATION = Object.freeze({rows: 5, cols: 11, gapX: 48, gapY: 22, stepX: 8, drop: 8.5, margin: 16, top: 64,
  halfWidth: 12, halfHeight: 10});
export const KINDS = Object.freeze(['rig', 'buggy', 'buggy', 'bike', 'bike']);
export const POINTS = Object.freeze({rig: 30, buggy: 20, bike: 10});
// The four-note beat keeps the old machine's pace: a note every 0.9 seconds with the full formation, every 0.03 with
// the last raider, in between in proportion to the raiders left. The raiders' legs move on the beat.
export const BEAT = Object.freeze({full: .9, least: .03});
// The old field had room for 9 steps of the full formation before its first drop; this one has room for 13 (the room
// inside the margins, less the formation, over a step). Each step's time is the beat's scaled by 9/13, so the full
// formation crosses in the old time, 8.1 seconds, and the march still speeds up as raiders fall, to the last one racing.
// As the layout is the old one widened, a narrower formation's room grows by about the same share, so every crossing
// keeps the old time (a lone raider's, 1.5 seconds), and the formation drifts past the cart at the old rate of columns
// a second.
export const OLD_CROSSING_STEPS = 9;
export const CROSSING_STEPS = Math.round((FIELD.width - 2 * FORMATION.margin - (FORMATION.cols - 1) * FORMATION.gapX -
  2 * FORMATION.halfWidth) / FORMATION.stepX);
// Where the first column starts: the formation centred to the nearest whole step, so that at each side it reaches the
// margin exactly and every crossing is CROSSING_STEPS steps.
export const START_X = FORMATION.margin + FORMATION.halfWidth + FORMATION.stepX * Math.floor(CROSSING_STEPS / 2);
export const MARCH = Object.freeze({full: BEAT.full * OLD_CROSSING_STEPS / CROSSING_STEPS,
  least: BEAT.least * OLD_CROSSING_STEPS / CROSSING_STEPS});

// The cart: twice its old size, and as fast across the wide field as it was across the old one (2.6 seconds from side
// to side), so it keeps up with the racing last raider as it did.
export const GUN = Object.freeze({y: 324, halfWidth: 14, halfHeight: 10, speed: 230, guns: 3, downSeconds: 1.6, shield: 1.2,
  left: 16, right: 624});
// From the formation's bottom row to the cart is 152 points here and was 144 on the old screen, so a shot and the
// bombs are about a twentieth faster than round 1's and take the old times: a shot reaches the formation in about
// 0.6 seconds and crosses the screen in about 1.1; a bomb falls to the cart in about 1.8.
export const SHOT = Object.freeze({speed: 255, halfHeight: 8, halfWidth: 1});
export const BOMBS = Object.freeze({most: 3, halfWidth: 6, halfHeight: 6, pot: Object.freeze({speed: 80}),
  rolling: Object.freeze({speed: 97}), zigzag: Object.freeze({speed: 74, wobble: 5, rate: 9})});
// Bunkers: four, each a grid of 4-point cells with a notch cut out of the bottom, standing above the gun and spread
// evenly across the width.
export const BUNKER = Object.freeze({count: 4, cols: 12, rows: 8, cell: 4, top: 266, centreFirst: 80, centreGap: 160});
// The gunship crosses the 640 points in the old 5.5 seconds.
export const MYSTERY = Object.freeze({y: 44, speed: 123, firstSeconds: 12, gapSeconds: 25, fewest: 8, halfWidth: 18,
  halfHeight: 8, bonuses: Object.freeze([50, 100, 150, 300])});
export const EXTRA_GUN_AT = 1500;
export const BANNER_SECONDS = 2.2;
export const MOST_SCORE = 999999;
export const STEP_SECONDS = 1 / 60;
export const MOST_START_ROWS = 8;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// What wave n asks of the player: how far down the formation starts, and how often it drops bombs. The mechanics are
// the same in every wave; only the start and the bombs' pace move, to a limit.
export function wavePlan(wave) {
  const n = Math.max(1, Math.floor(wave));
  return Object.freeze({
    wave: n,
    startRows: Math.min(MOST_START_ROWS, n - 1),
    bombGap: Math.max(.5, 1.6 - .08 * n),
    rollingShare: Math.min(.5, .2 + .03 * n),
  });
}

// The seconds one step of the march takes with `alive` raiders left, and the seconds between notes of the beat.
const paced = (pace, alive) => alive <= 0 ? pace.full : Math.max(pace.least, pace.full * (alive / (FORMATION.rows * FORMATION.cols)));
export const marchSeconds = alive => paced(MARCH, alive);
export const beatSeconds = alive => paced(BEAT, alive);

// One bunker: its cells (1 where a bit of plank still stands), kept as a flat list of 0 and 1 by row.
function newBunker(index) {
  const cells = new Array(BUNKER.cols * BUNKER.rows).fill(1);
  const gone = (col, row) => (row === 0 && (col < 2 || col > 9)) || (row === 1 && (col < 1 || col > 10)) || (row >= 6 && col >= 4 && col <= 7);
  for (let row = 0; row < BUNKER.rows; row++) for (let col = 0; col < BUNKER.cols; col++) if (gone(col, row)) cells[row * BUNKER.cols + col] = 0;
  const width = BUNKER.cols * BUNKER.cell;
  return {index, left: BUNKER.centreFirst + index * BUNKER.centreGap - width / 2, top: BUNKER.top, cells};
}
export const bunkerCellsLeft = bunker => bunker.cells.reduce((sum, cell) => sum + cell, 0);
export const bunkersLeft = go => go.bunkers.reduce((sum, bunker) => sum + bunkerCellsLeft(bunker), 0);
const bunkerWidth = BUNKER.cols * BUNKER.cell, bunkerHeight = BUNKER.rows * BUNKER.cell;

// The cell of a bunker at a point, or null when the point is outside it.
function cellAt(bunker, x, y) {
  const col = Math.floor((x - bunker.left) / BUNKER.cell), row = Math.floor((y - bunker.top) / BUNKER.cell);
  return col < 0 || row < 0 || col >= BUNKER.cols || row >= BUNKER.rows ? null : {col, row};
}

// A hit on the bunker at a cell: that cell goes, and the cells around it go too, ragged, for as far as `reach` says.
function bite(go, bunker, hit, reach) {
  let eaten = 0;
  for (let dr = -reach; dr <= reach; dr++) for (let dc = -reach; dc <= reach; dc++) {
    const col = hit.col + dc, row = hit.row + dr;
    if (col < 0 || row < 0 || col >= BUNKER.cols || row >= BUNKER.rows) continue;
    const index = row * BUNKER.cols + col;
    if (!bunker.cells[index]) continue;
    if ((dc !== 0 || dr !== 0) && !go.rng.chance(.62)) continue;
    bunker.cells[index] = 0;
    eaten++;
  }
  return eaten;
}

// The first bunker with a standing cell at a point, and the cell.
function bunkerHitAt(go, x, y) {
  for (const bunker of go.bunkers) {
    if (x < bunker.left || x >= bunker.left + bunkerWidth || y < bunker.top || y >= bunker.top + bunkerHeight) continue;
    const hit = cellAt(bunker, x, y);
    if (hit && bunker.cells[hit.row * BUNKER.cols + hit.col]) return {bunker, hit};
  }
  return null;
}

export function newGo(seed = 1) {
  const go = {
    seed: seed >>> 0, rng: makeRng(seed), seconds: 0, score: 0, guns: GUN.guns, extraGiven: false, over: false, overrun: false,
    wave: 1, plan: wavePlan(1), phase: 'banner', phaseSeconds: BANNER_SECONDS, nextWave: 1,
    gun: {x: FIELD.width / 2, downSeconds: 0, shieldSeconds: 0},
    formation: null, raiders: [], bunkers: [], shot: null, bombs: [], mystery: null,
    timers: {bomb: 0, mystery: MYSTERY.firstSeconds}, march: {seconds: 0, beat: 0, note: 0, frame: 0}, popup: null,
    stats: {shots: 0, hits: 0, bombs: 0, wavesCleared: 0, raiders: 0, mystery: 0, mysteryCrossings: 0, bunkerCells: 0},
    nextId: 1,
  };
  startWave(go, 1);
  return go;
}

// A fresh screen: the formation a row lower for each wave already won, the bunkers whole again, the bombs gone.
function startWave(go, wave) {
  go.wave = wave;
  go.plan = wavePlan(wave);
  go.raiders = [];
  for (let row = 0; row < FORMATION.rows; row++) for (let col = 0; col < FORMATION.cols; col++)
    go.raiders.push({id: go.nextId++, row, col, kind: KINDS[row]});
  go.formation = {x: START_X, y: FORMATION.top + go.plan.startRows * FORMATION.drop, dir: 1, seconds: 0};
  go.bunkers = Array.from({length: BUNKER.count}, (_, index) => newBunker(index));
  go.shot = null;
  go.bombs = [];
  go.mystery = null;
  go.timers = {bomb: go.plan.bombGap, mystery: MYSTERY.firstSeconds};
  go.march = {seconds: 0, beat: 0, note: 0, frame: 0};
  go.phase = 'banner';
  go.phaseSeconds = BANNER_SECONDS;
  go.nextWave = wave;
}

export const raiderX = (go, raider) => go.formation.x + raider.col * FORMATION.gapX;
export const raiderY = (go, raider) => go.formation.y + raider.row * FORMATION.gapY;
export const lowestRaider = go => go.raiders.reduce((low, raider) => raiderY(go, raider) > low ? raiderY(go, raider) : low, -Infinity);

function addScore(go, points, events) {
  go.score = Math.min(MOST_SCORE, go.score + points);
  // An extra gun comes once, at a set score.
  if (!go.extraGiven && go.score >= EXTRA_GUN_AT) {
    go.extraGiven = true;
    go.guns++;
    events.push({type: 'extraGun'});
  }
}

// The raiders that can drop a bomb: the lowest in each column.
function bottomOfColumns(go) {
  const lowest = new Map();
  for (const raider of go.raiders) {
    const held = lowest.get(raider.col);
    if (!held || raider.row > held.row) lowest.set(raider.col, raider);
  }
  return [...lowest.values()];
}

function dropBomb(go, events) {
  const bottoms = bottomOfColumns(go);
  if (!bottoms.length || go.bombs.length >= BOMBS.most) return;
  const plan = go.plan, rng = go.rng;
  // A rolling bomb comes from the column nearest the gun; the others from any column.
  let kind = rng.chance(plan.rollingShare) ? 'rolling' : rng.chance(.5) ? 'pot' : 'zigzag';
  let from;
  if (kind === 'rolling') {
    from = bottoms.reduce((best, raider) => Math.abs(raiderX(go, raider) - go.gun.x) < Math.abs(raiderX(go, best) - go.gun.x) ? raider : best);
  } else from = rng.pick(bottoms);
  const x = raiderX(go, from);
  go.bombs.push({id: go.nextId++, kind, x, y: raiderY(go, from) + FORMATION.halfHeight + 1, startX: x, age: 0});
  go.stats.bombs++;
  events.push({type: 'bomb', kind});
}

function loseGun(go, events, cause) {
  go.guns--;
  go.gun.downSeconds = GUN.downSeconds;
  go.shot = null;
  go.bombs = [];
  events.push({type: 'gunLost', cause});
  if (go.guns <= 0) {
    go.over = true;
    go.phase = 'over';
    events.push({type: 'gameOver', overrun: false});
  }
}

function raiderRect(go, raider) {
  return {x: raiderX(go, raider), y: raiderY(go, raider)};
}

// The step of the march: the formation moves a step along its row, or, when its end has reached a side, drops a row
// and turns back. A raider that has marched into a bunker eats the planks it stands in. A raider that has reached the
// gun's row ends the go whatever guns are left.
function marchStep(go, events) {
  const f = go.formation;
  if (!go.raiders.length) return;
  const left = Math.min(...go.raiders.map(raider => f.x + raider.col * FORMATION.gapX)) - FORMATION.halfWidth;
  const right = Math.max(...go.raiders.map(raider => f.x + raider.col * FORMATION.gapX)) + FORMATION.halfWidth;
  const next = f.dir * FORMATION.stepX;
  if (right + next > FIELD.width - FORMATION.margin + 1e-9 && f.dir > 0 || left + next < FORMATION.margin - 1e-9 && f.dir < 0) {
    f.y += FORMATION.drop;
    f.dir = -f.dir;
    events.push({type: 'drop'});
  } else f.x += next;
  events.push({type: 'march'});
  // Marching into the bunkers.
  for (const raider of go.raiders) {
    const at = raiderRect(go, raider);
    for (const bunker of go.bunkers) {
      if (at.x + FORMATION.halfWidth <= bunker.left || at.x - FORMATION.halfWidth >= bunker.left + bunkerWidth ||
          at.y + FORMATION.halfHeight <= bunker.top || at.y - FORMATION.halfHeight >= bunker.top + bunkerHeight) continue;
      for (let row = 0; row < BUNKER.rows; row++) for (let col = 0; col < BUNKER.cols; col++) {
        const cx = bunker.left + (col + .5) * BUNKER.cell, cy = bunker.top + (row + .5) * BUNKER.cell;
        if (Math.abs(cx - at.x) <= FORMATION.halfWidth && Math.abs(cy - at.y) <= FORMATION.halfHeight && bunker.cells[row * BUNKER.cols + col]) {
          bunker.cells[row * BUNKER.cols + col] = 0;
          go.stats.bunkerCells++;
        }
      }
    }
  }
  if (lowestRaider(go) + FORMATION.halfHeight >= GUN.y - GUN.halfHeight) {
    go.over = true;
    go.overrun = true;
    go.phase = 'over';
    events.push({type: 'overrun'});
    events.push({type: 'gameOver', overrun: true});
  }
}

function hitRaider(go, raider, events) {
  const points = POINTS[raider.kind];
  go.raiders.splice(go.raiders.indexOf(raider), 1);
  go.stats.raiders++;
  go.stats.hits++;
  addScore(go, points, events);
  events.push({type: 'raiderDown', kind: raider.kind, points, row: raider.row, col: raider.col});
}

function stepShot(go, dt, events) {
  const shot = go.shot;
  if (!shot) return;
  const travel = SHOT.speed * dt, pieces = Math.max(1, Math.ceil(travel / 3));
  for (let i = 0; i < pieces && go.shot; i++) {
    shot.y -= travel / pieces;
    const tip = {x: shot.x, y: shot.y - SHOT.halfHeight};
    if (tip.y <= FIELD.top) { go.shot = null; events.push({type: 'shotSpent'}); return; }
    // A mystery raider, a raider, a bomb, then the bunkers' planks.
    const mystery = go.mystery;
    if (mystery && Math.abs(tip.x - mystery.x) <= MYSTERY.halfWidth && Math.abs(tip.y - MYSTERY.y) <= MYSTERY.halfHeight + 4) {
      go.mystery = null;
      go.shot = null;
      go.stats.mystery++;
      addScore(go, mystery.points, events);
      go.popup = {x: mystery.x, points: mystery.points, seconds: 1};
      events.push({type: 'mysteryDown', points: mystery.points, x: mystery.x});
      return;
    }
    const raider = go.raiders.find(item => {
      const at = raiderRect(go, item);
      return Math.abs(tip.x - at.x) <= FORMATION.halfWidth && Math.abs(tip.y - at.y) <= FORMATION.halfHeight;
    });
    if (raider) { go.shot = null; hitRaider(go, raider, events); return; }
    const bomb = go.bombs.find(item => Math.abs(tip.x - item.x) <= BOMBS.halfWidth && Math.abs(tip.y - item.y) <= BOMBS.halfHeight + SHOT.halfHeight / 2);
    if (bomb) {
      go.bombs.splice(go.bombs.indexOf(bomb), 1);
      go.shot = null;
      events.push({type: 'bombDown', kind: bomb.kind});
      return;
    }
    const wall = bunkerHitAt(go, tip.x, tip.y);
    if (wall) {
      go.stats.bunkerCells += bite(go, wall.bunker, wall.hit, 1);
      go.shot = null;
      events.push({type: 'bunkerHit', from: 'gun'});
      return;
    }
  }
}

function stepBombs(go, dt, events) {
  for (const bomb of go.bombs.slice()) {
    const speed = BOMBS[bomb.kind].speed;
    const travel = speed * dt, pieces = Math.max(1, Math.ceil(travel / 3));
    bomb.age += dt;
    let gone = false;
    for (let i = 0; i < pieces && !gone; i++) {
      bomb.y += travel / pieces;
      if (bomb.kind === 'zigzag') bomb.x = bomb.startX + Math.sign(Math.sin(bomb.age * BOMBS.zigzag.rate)) * BOMBS.zigzag.wobble;
      if (bomb.kind === 'rolling') bomb.x = bomb.startX;
      const wall = bunkerHitAt(go, bomb.x, bomb.y + BOMBS.halfHeight);
      if (wall) {
        go.stats.bunkerCells += bite(go, wall.bunker, wall.hit, 2);
        go.bombs.splice(go.bombs.indexOf(bomb), 1);
        events.push({type: 'bunkerHit', from: 'raiders'});
        gone = true;
      } else if (go.gun.downSeconds <= 0 && go.gun.shieldSeconds <= 0 && Math.abs(bomb.x - go.gun.x) <= GUN.halfWidth + 2 &&
        Math.abs(bomb.y + BOMBS.halfHeight - GUN.y) <= GUN.halfHeight + BOMBS.halfHeight) {
        go.bombs.splice(go.bombs.indexOf(bomb), 1);
        loseGun(go, events, 'bomb');
        gone = true;
      } else if (bomb.y >= FIELD.ground) {
        go.bombs.splice(go.bombs.indexOf(bomb), 1);
        events.push({type: 'bombSpent'});
        gone = true;
      }
    }
    if (go.over) return;
  }
}

function stepMystery(go, dt, events) {
  if (go.mystery) {
    go.mystery.x += go.mystery.dir * MYSTERY.speed * dt;
    if ((go.mystery.dir > 0 && go.mystery.x > FIELD.width + MYSTERY.halfWidth) || (go.mystery.dir < 0 && go.mystery.x < -MYSTERY.halfWidth)) {
      go.mystery = null;
      events.push({type: 'mysteryGone'});
    }
    return;
  }
  go.timers.mystery -= dt;
  if (go.timers.mystery > 0 || go.raiders.length < MYSTERY.fewest) return;
  const dir = go.stats.mysteryCrossings % 2 === 0 ? 1 : -1;
  go.stats.mysteryCrossings++;
  go.mystery = {id: go.nextId++, dir, x: dir > 0 ? -MYSTERY.halfWidth : FIELD.width + MYSTERY.halfWidth,
    points: go.rng.pick(MYSTERY.bonuses)};
  go.timers.mystery = MYSTERY.gapSeconds;
  events.push({type: 'mysteryIn'});
}

// One step of a go. `input` is {move: -1..1, fire: boolean}. Returns the step's events.
export function stepGo(go, input = {}, dt = STEP_SECONDS) {
  const events = [];
  if (go.over) return events;
  go.seconds += dt;
  if (go.phase === 'banner') {
    go.phaseSeconds -= dt;
    if (go.phaseSeconds <= 0) go.phase = 'play';
    return events;
  }
  if (go.popup && (go.popup.seconds -= dt) <= 0) go.popup = null;
  const gun = go.gun;
  gun.shieldSeconds = Math.max(0, gun.shieldSeconds - dt);
  if (gun.downSeconds > 0) {
    // The march holds still while the gun is down, as on the machines.
    gun.downSeconds -= dt;
    if (gun.downSeconds <= 0) { gun.downSeconds = 0; gun.x = FIELD.width / 2; gun.shieldSeconds = GUN.shield; events.push({type: 'gunBack'}); }
    return events;
  }
  gun.x = clamp(gun.x + clamp(input.move || 0, -1, 1) * GUN.speed * dt, GUN.left, GUN.right);
  if (input.fire && !go.shot) {
    go.shot = {x: gun.x, y: GUN.y - GUN.halfHeight};
    go.stats.shots++;
    events.push({type: 'shot'});
  }
  stepShot(go, dt, events);
  // The march, and its beat: a note of the four, and the raiders' legs moving.
  go.march.beat += dt;
  const beat = beatSeconds(go.raiders.length);
  if (go.march.beat >= beat && go.raiders.length) {
    go.march.beat %= beat;
    go.march.frame = 1 - go.march.frame;
    events.push({type: 'beat', note: go.march.note, frame: go.march.frame});
    go.march.note = (go.march.note + 1) % 4;
  }
  go.march.seconds += dt;
  const every = marchSeconds(go.raiders.length);
  while (go.march.seconds >= every && go.raiders.length && !go.over) {
    go.march.seconds -= every;
    marchStep(go, events);
  }
  if (go.over) return events;
  // Bombs, from the bottom raider of a column, never more than BOMBS.most on the screen.
  go.timers.bomb -= dt;
  if (go.timers.bomb <= 0) {
    go.timers.bomb = go.plan.bombGap * go.rng.range(.6, 1.4);
    dropBomb(go, events);
  }
  stepBombs(go, dt, events);
  if (go.over) return events;
  stepMystery(go, dt, events);
  // A cleared screen brings the next formation, a row lower.
  if (!go.raiders.length) {
    go.stats.wavesCleared++;
    events.push({type: 'waveCleared', wave: go.wave});
    startWave(go, go.wave + 1);
    events.push({type: 'wave', wave: go.wave});
  }
  return events;
}
