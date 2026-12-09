// JUNK GIANT's pictures and sounds (docs/board/cards/ARCADE-JUNK-GIANT.md). Drawn on a 2D canvas of 320 by 200 points with
// the kit's block alphabet and colours (arcade/kit/letters.js), and beeps made in code with the kit's sound maker
// (arcade/kit/beeps.js). Every function draws on the context it is given and keeps no state.
//
// Slice 1 draws everything with plain shapes so the game can be played and tuned. The finished look swaps the
// buildings, cars, people and helicopter for sprites rendered from The Duel's own models (slice 2); the two monsters
// are always drawn in code, from their parts.
import {CONTINUE, FIELD, HEALTH, HENNY, MONSTER, MONSTERS, SCORE, SQUARE, TOWER, towerRight} from './rules.js';
import {COLOURS, drawText, pad} from '../../kit/letters.js';
import {notes, noise, tone} from '../../kit/beeps.js';
import {ATLAS, SHEET_IMAGE} from './art/atlas.js';

// The sprite sheet (art/atlas.js carries it as a data address), rendered from The Duel's own models by tools/arcade-sprites-junk-giant.mjs. Until
// it has loaded, and wherever there is no Image (a check that draws without a page), the shapes below stand in.
let sheet = null;
function sheetReady() {
  if (!sheet && typeof Image !== 'undefined') { sheet = new Image(); sheet.src = SHEET_IMAGE; }
  return sheet && sheet.complete && sheet.naturalWidth > 0 ? sheet : null;
}
// Starts the sheet loading and says when it is ready (the page does not wait for it; a check that draws does).
export function loadArt() {
  sheetReady();
  return !sheet ? Promise.resolve(false) : new Promise(done => {
    if (sheet.complete) done(sheet.naturalWidth > 0);
    else { sheet.addEventListener('load', () => done(true)); sheet.addEventListener('error', () => done(false)); }
  });
}
// A sprite centred on x with its feet at `bottom`, turned round when it faces left.
function stamp(ctx, name, x, bottom, flip = false) {
  const image = sheetReady(), r = ATLAS[name];
  if (!image || !r) return false;
  const left = Math.round(x - r.w / 2), top = Math.round(bottom - r.h);
  if (flip) {
    ctx.save();
    ctx.translate(left + r.w, top);
    ctx.scale(-1, 1);
    ctx.drawImage(image, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
    ctx.restore();
  } else ctx.drawImage(image, r.x, r.y, r.w, r.h, left, top, r.w, r.h);
  return true;
}

// A palette for each place, and for a bonus day.
const PLACES = {
  'TIN TOWN': {sky: '#3b2a4a', far: '#2a1f38', wall: '#8a5a3a', trim: '#c4572a', glass: '#4a6a8a'},
  'THE DEAD MALL': {sky: '#1b2a3a', far: '#13202c', wall: '#6a7078', trim: '#9aa0a6', glass: '#3a5a6a'},
  'RATCHETS WALL': {sky: '#4a2a1a', far: '#34200f', wall: '#7a4a2a', trim: '#e8a02a', glass: '#6a5a3a'},
  'THE BONEYARD': {sky: '#2a3a2a', far: '#1d2a1d', wall: '#7a7a5a', trim: '#bfb58a', glass: '#4a6a5a'},
};
const BONUS = {sky: '#d0782a', far: '#a85a20', wall: '#b86a3a', trim: '#f5c518', glass: '#f2e6c8'};
const SOOT = COLOURS.soot, HOLE = '#0a0808', DUST = '#b8a890';
const rect = (ctx, colour, x, y, w, h) => { ctx.fillStyle = colour; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

function drawSky(ctx, palette, clock) {
  rect(ctx, palette.sky, 0, 0, FIELD.width, FIELD.height);
  // A far skyline, steps of blocks.
  let x = 0, seed = 7;
  while (x < FIELD.width) {
    seed = (seed * 16807) % 2147483647;
    const w = 14 + seed % 22, h = 20 + (seed >> 5) % 46;
    rect(ctx, palette.far, x, FIELD.ground - h, w, h);
    x += w;
  }
  // Tin Town's own shells stand in the far haze, drawn from the models.
  if (sheetReady()) for (let i = 0, at = 6; at < FIELD.width; i++) {
    const name = 'skyline-' + (i * 3 + 1) % 4;
    ctx.globalAlpha = .55;
    stamp(ctx, name, at + ATLAS[name].w / 2, FIELD.ground - 2 - (i % 2) * 6);
    ctx.globalAlpha = 1;
    at += ATLAS[name].w + 18 + (i * 7) % 20;
  }
  void clock;
  rect(ctx, COLOURS.soot, 0, FIELD.ground, FIELD.width, FIELD.height - FIELD.ground);
  rect(ctx, '#55483c', 0, FIELD.ground, FIELD.width, 2);
  for (let i = 0; i < 16; i++) rect(ctx, '#2a2018', 10 + i * 21, FIELD.ground + 12, 10, 1);
}

// One person, food or harm in a window, six points across.
function drawFolk(ctx, folk, x, y, clock) {
  const bob = Math.floor(clock * 4 + folk.id) % 2;
  switch (folk.type) {
    case 'squatter': rect(ctx, '#e0b890', x + 2, y + bob, 3, 3); rect(ctx, '#5a8a5a', x + 1, y + 3 + bob, 5, 3); break;
    case 'worker': rect(ctx, '#e0b890', x + 2, y + bob, 3, 3); rect(ctx, COLOURS.flame, x + 2, y + bob - 1, 3, 1); rect(ctx, '#3a5a9a', x + 1, y + 3 + bob, 5, 3); break;
    case 'guard': rect(ctx, '#e0b890', x + 2, y + bob, 3, 3); rect(ctx, '#2a2a3a', x + 1, y - 1 + bob, 5, 2); rect(ctx, '#4a4a5a', x + 1, y + 3 + bob, 5, 3); rect(ctx, COLOURS.steel, x + 5, y + 3, 2, 1); break;
    case 'pie': rect(ctx, '#c8903a', x + 1, y + 2, 5, 3); rect(ctx, COLOURS.bone, x + 2, y + 1, 3, 1); rect(ctx, COLOURS.ember, x + 3, y + 2, 1, 1); break;
    case 'ham': rect(ctx, '#d86a5a', x + 1, y + 1, 4, 4); rect(ctx, COLOURS.bone, x + 4, y + 3, 3, 2); break;
    case 'beans': rect(ctx, COLOURS.steel, x + 1, y + 1, 4, 5); rect(ctx, COLOURS.ember, x + 1, y + 2, 4, 2); break;
    case 'wire': rect(ctx, COLOURS.flame, x + 1, y + 1, 1, 2); rect(ctx, COLOURS.flame, x + 2, y + 3, 2, 1); rect(ctx, COLOURS.flame, x + 4, y + 2, 1, 3); if (bob) rect(ctx, COLOURS.bone, x + 3, y + 1, 1, 1); break;
    case 'dynamite': rect(ctx, COLOURS.ember, x + 2, y + 2, 2, 4); rect(ctx, COLOURS.ember, x + 4, y + 2, 2, 4); if (bob) rect(ctx, COLOURS.flame, x + 3, y, 1, 2); break;
    default: rect(ctx, '#4a9a4a', x + 2, y + 1, 2, 5); rect(ctx, '#4a9a4a', x, y + 3, 2, 1); rect(ctx, '#4a9a4a', x + 4, y + 2, 2, 1); rect(ctx, '#8a5a3a', x + 1, y + 5, 4, 2);
  }
}

function drawWindow(ctx, palette, tower, row, col, clock) {
  const index = row * tower.cols + col, hp = tower.hp[index];
  const x = tower.left + col * SQUARE, y = FIELD.ground - (row + 1) * SQUARE;
  if (hp <= 0) {
    rect(ctx, HOLE, x + 1, y + 1, 8, 8);
    rect(ctx, palette.wall, x + (col % 2 ? 1 : 5), y + 1, 3, 2);
    rect(ctx, palette.wall, x + 6, y + 7, 3, 2);
    return;
  }
  rect(ctx, palette.glass, x + 2, y + 2, 6, 6);
  const folk = tower.folk[index];
  if (folk) { rect(ctx, '#1a1418', x + 2, y + 2, 6, 6); drawFolk(ctx, folk, x + 2, y + 2, clock); }
  if (hp === 3) { rect(ctx, COLOURS.steel, x + 1, y + 1, 8, 8); rect(ctx, SOOT, x + 2, y + 2, 1, 1); rect(ctx, SOOT, x + 7, y + 7, 1, 1); } else {
    rect(ctx, palette.trim, x + 1, y + 1, 8, 1);
    rect(ctx, palette.trim, x + 1, y + 8, 8, 1);
  }
  if (hp === 1 || hp === 2 && tower.hp.length && folk && false) { rect(ctx, HOLE, x + 3, y + 2, 1, 4); rect(ctx, HOLE, x + 4, y + 5, 3, 1); rect(ctx, HOLE, x + 6, y + 3, 1, 3); }
  if (hp === 2 && tower.hp[index] === 2 && tower.state !== 'standing') rect(ctx, SOOT, x + 3, y + 3, 4, 4);
}

function drawTower(ctx, palette, tower, clock) {
  const width = tower.cols * SQUARE, height = tower.rows * SQUARE;
  if (tower.state === 'down') {
    // A low heap of rubble where it stood.
    for (let i = 0; i < tower.cols * 2; i++) {
      const h = 3 + ((i * 7 + tower.id * 3) % 7);
      rect(ctx, i % 3 ? palette.wall : SOOT, tower.left + i * 5 - 2, FIELD.ground - h, 6, h);
    }
    return;
  }
  const falling = tower.state === 'falling' ? tower.seconds / TOWER.fall : 0;
  const shake = tower.state === 'shaking' ? (Math.floor(clock * 30) % 2 ? 1 : -1) * 1 : 0;
  const drop = Math.round(falling * height * .95);
  ctx.save();
  ctx.beginPath();
  ctx.rect(tower.left - 8, 0, width + 16, FIELD.ground);
  ctx.clip();
  ctx.translate(shake, drop);
  rect(ctx, palette.wall, tower.left, FIELD.ground - height, width, height);
  rect(ctx, palette.trim, tower.left - 1, FIELD.ground - height - 2, width + 2, 3);
  for (let row = 0; row < tower.rows; row++) for (let col = 0; col < tower.cols; col++) drawWindow(ctx, palette, tower, row, col, clock);
  rect(ctx, SOOT, tower.left + width / 2 - 4, FIELD.ground - 10, 8, 10);
  ctx.restore();
  if (falling > 0) {
    // The dust cloud rises as it comes down.
    ctx.fillStyle = DUST;
    for (let i = 0; i < 14; i++) {
      const puff = ((i * 37 + tower.id * 11) % 100) / 100;
      const radius = 4 + (i % 4) * 3 + falling * 8;
      ctx.fillRect(Math.round(tower.left + puff * width - radius / 2), Math.round(FIELD.ground - radius - falling * (20 + (i % 5) * 9) - (i % 3) * 3), radius, radius);
    }
  }
}

// The Junk Giant, drawn in code from his parts: a bucket head, a barrel chest in plate, thick girder legs. He stands as
// tall as Big Henny and a good deal broader (32 points across).
function drawGiant(ctx, monster, clock) {
  const x = Math.round(monster.x), feet = Math.round(FIELD.ground - monster.h - monster.jump), f = monster.facing;
  const step = monster.on !== null || Math.floor(clock * 6) % 2 ? 0 : 1;
  const flash = monster.hurt > 0 && Math.floor(clock * 20) % 2;
  const body = flash ? COLOURS.bone : COLOURS.rust, plate = flash ? COLOURS.bone : COLOURS.steel, dark = flash ? COLOURS.steel : SOOT;
  // Girder legs and slab feet.
  rect(ctx, dark, x - 14, feet - 22, 9, 22 - step);
  rect(ctx, dark, x + 5, feet - 22, 9, 22 - (1 - step));
  rect(ctx, plate, x - 14, feet - 22, 2, 22 - step);
  rect(ctx, plate, x + 12, feet - 22, 2, 22 - (1 - step));
  rect(ctx, plate, x - 16, feet - 5, 13, 5);
  rect(ctx, plate, x + 3, feet - 5, 13, 5);
  // The far arm hangs at his side; the barrel chest, belt and riveted plates.
  rect(ctx, body, f > 0 ? x - 21 : x + 13, feet - 44, 8, 22);
  rect(ctx, dark, f > 0 ? x - 21 : x + 13, feet - 26, 8, 4);
  rect(ctx, body, x - 16, feet - 46, 32, 26);
  rect(ctx, dark, x - 16, feet - 29, 32, 3);
  rect(ctx, plate, x - 10, feet - 42, 20, 11);
  rect(ctx, COLOURS.flame, x - 3, feet - 39, 6, 3);
  for (const rx of [-14, -8, 6, 12]) rect(ctx, dark, x + rx, feet - 44, 2, 2);
  rect(ctx, plate, x - 19, feet - 48, 38, 5);
  // The punching arm, a thick piston with a slab fist.
  const reach = monster.punch > 0 ? 17 : 5, fistX = f > 0 ? x + 14 + reach : x - 14 - reach - 8;
  rect(ctx, plate, f > 0 ? x + 12 : x - 12 - reach - 2, feet - 42, reach + 4, 9);
  rect(ctx, body, fistX, feet - 44, 8, 13);
  rect(ctx, dark, fistX, feet - 40, 8, 2);
  // The bucket head: wide, with a visor slit and a hot eye.
  rect(ctx, plate, x - 9, feet - 56, 18, 10);
  rect(ctx, dark, x - 9, feet - 56, 18, 2);
  rect(ctx, dark, x - 7, feet - 51, 14, 3);
  rect(ctx, COLOURS.ember, x + (f > 0 ? 1 : -4), feet - 51, 4, 2);
}

// Big Henny: a Home Ground hen grown huge. Quick, jerky and head-bobbing. A peck reads in three beats, wind-up with the
// head pulled back, a dart with the neck stretched, the beak open and a spark at the window, and a bob back (the
// monster's `peck` runs from 0.42 s to nothing). After a person she has the person in her beak for a moment.
function drawHenny(ctx, monster, clock) {
  const x = Math.round(monster.x), feet = Math.round(FIELD.ground - monster.h - monster.jump), f = monster.facing;
  const jerk = Math.floor(clock * 10) % 2;
  const flash = monster.hurt > 0 && Math.floor(clock * 20) % 2;
  const feather = flash ? COLOURS.bone : '#ecdcb4', shade = flash ? COLOURS.bone : '#c8b488', comb = COLOURS.ember;
  rect(ctx, COLOURS.flame, x - 9, feet - 16, 4, 16);
  rect(ctx, COLOURS.flame, x + 5, feet - 16, 4, 16 - jerk);
  rect(ctx, COLOURS.flame, x - 11, feet - 2, 8, 2);
  rect(ctx, COLOURS.flame, x + 3, feet - 2, 8, 2);
  rect(ctx, feather, x - 14, feet - 42, 28, 28);
  rect(ctx, shade, x - 14, feet - 22, 28, 4);
  rect(ctx, feather, f > 0 ? x - 18 : x + 12, feet - 40, 6, 12);
  const flap = monster.flap > 0;
  rect(ctx, shade, x - 17, feet - 40 - (flap ? 12 : 0), 7, 20 + (flap ? 8 : 0));
  rect(ctx, shade, x + 10, feet - 40 - (flap ? 12 : 0), 7, 20 + (flap ? 8 : 0));
  // The head's place: where it rests, jerking as she walks, and where the peck throws it.
  const t = monster.peck > 0 ? 1 - monster.peck / HENNY.peckShow : -1;
  let reach = 4 + jerk * 2, lift = jerk * 2, open = false, spark = 0;
  if (t >= 0 && t < .3) { reach = -5; lift = -4; }                       // wind-up: the head pulled back and up
  else if (t >= .3 && t < .55) { reach = 24; lift = 12; open = true; spark = (t - .3) / .25; }  // the dart
  else if (t >= .55) { const b = (t - .55) / .45; reach = 24 - 20 * b + Math.sin(b * 12) * 3; lift = 12 - 12 * b; }  // the bob back
  const headX = x + f * (6 + reach), headY = feet - 58 + lift;
  // The neck stretches from the shoulders to the head.
  const neckLeft = Math.min(x, headX), neckWidth = Math.abs(headX - x) + 4;
  rect(ctx, feather, neckLeft - 2, headY + 6, neckWidth, 5 + (open ? 0 : 3));
  rect(ctx, feather, x + f * 2 - 4, feet - 52, 8, 14);
  rect(ctx, feather, headX - 8, headY, 16, 14);
  rect(ctx, comb, headX - 4, headY - 5, 8, 5);
  rect(ctx, comb, headX - 1, headY + 13, 4, 4);
  const tip = f > 0 ? headX + 8 : headX - 8 - 8;
  if (open) {
    rect(ctx, COLOURS.flame, tip, headY + 3, 10, 3);
    rect(ctx, COLOURS.flame, tip, headY + 9, 10, 3);
    rect(ctx, COLOURS.ember, tip + (f > 0 ? 0 : 2), headY + 6, 8, 3);
  } else rect(ctx, COLOURS.flame, tip, headY + 5, 8, 5);
  rect(ctx, SOOT, headX + f * 3 - 1, headY + 3, 3, 3);
  rect(ctx, COLOURS.bone, headX + f * 3, headY + 3, 1, 1);
  // A person held in the beak, kicking, just after a bite.
  if (monster.heldFor > 0 && monster.held && !open) {
    const kick = Math.floor(clock * 14) % 2, px = f > 0 ? tip + 8 : tip - 3;
    rect(ctx, '#e0b890', px, headY + 2, 4, 4);
    rect(ctx, '#e8e0c8', px, headY + 6, 4, 6);
    rect(ctx, '#e0b890', px - 1 + kick * 4, headY + 12, 2, 4);
    rect(ctx, '#e0b890', px + 3 - kick * 4, headY + 12, 2, 4);
    rect(ctx, '#e0b890', px - 2, headY + 6 + kick * 2, 2, 4);
    rect(ctx, '#e0b890', px + 4, headY + 8 - kick * 2, 2, 4);
  }
  // The hit spark at the window.
  if (spark > 0) {
    const sx = f > 0 ? tip + 12 : tip - 6, sy = headY + 7, r = 2 + Math.round(spark * 4);
    rect(ctx, COLOURS.flame, sx - 1, sy - r, 3, r * 2);
    rect(ctx, COLOURS.flame, sx - r, sy - 1, r * 2, 3);
    rect(ctx, COLOURS.bone, sx - 1, sy - 1, 3, 3);
    rect(ctx, COLOURS.bone, sx - r + 1, sy - r + 1, 2, 2);
    rect(ctx, COLOURS.bone, sx + r - 2, sy + r - 2, 2, 2);
    rect(ctx, COLOURS.bone, sx + r - 2, sy - r + 1, 2, 2);
    rect(ctx, COLOURS.bone, sx - r + 1, sy + r - 2, 2, 2);
  }
}

const drawMonster = (ctx, monster, clock) => (monster.index === 0 ? drawGiant : drawHenny)(ctx, monster, clock);

// A monster at nothing: a heap of scrap that rattles away, or a hen that runs off clucking.
function drawShrunk(ctx, monster, clock) {
  const t = Math.min(1, monster.seconds / HEALTH.shrink);
  const x = Math.round(monster.x + (monster.seconds > .6 ? (monster.seconds - .6) * monster.facing * 30 : 0)), feet = FIELD.ground;
  if (monster.index === 0) {
    for (let i = 0; i < 7; i++) rect(ctx, i % 2 ? COLOURS.steel : COLOURS.rust, x - 10 + i * 3 + Math.floor(Math.sin(clock * 30 + i) * (t > .5 ? 1 : 0)), feet - 3 - (i % 3) * 2, 4, 3 + (i % 3) * 2);
  } else {
    rect(ctx, '#e8d8b0', x - 5, feet - 9, 10, 7);
    rect(ctx, '#e8d8b0', x + monster.facing * 5 - 2, feet - 13, 5, 5);
    rect(ctx, COLOURS.ember, x + monster.facing * 5, feet - 15, 3, 2);
    rect(ctx, COLOURS.flame, x - 3, feet - 2, 2, 2);
    rect(ctx, COLOURS.flame, x + 2, feet - 2 + Math.floor(clock * 12) % 2, 2, 2);
  }
}

function drawCar(ctx, car) {
  if (stamp(ctx, 'car-' + car.model % 4, car.x, FIELD.ground, car.vx < 0)) return;
  const x = Math.round(car.x), y = FIELD.ground - 3;
  const colour = [COLOURS.ember, '#4a7aa0', COLOURS.flame, '#5a9a5a', '#a05aa0'][car.model % 5];
  rect(ctx, colour, x - 13, y - 9, 26, 6);
  rect(ctx, colour, x - 7, y - 14, 14, 6);
  rect(ctx, '#bcd8e8', x - 5, y - 13, 4, 4);
  rect(ctx, '#bcd8e8', x + 1, y - 13, 4, 4);
  rect(ctx, '#111', x - 10, y - 4, 5, 4);
  rect(ctx, '#111', x + 5, y - 4, 5, 4);
}

function drawTruck(ctx, truck) {
  const x = Math.round(truck.x), y = FIELD.ground - 2, f = Math.sign(truck.vx) || 1;
  if (stamp(ctx, 'truck', truck.x, FIELD.ground, f < 0)) return;
  rect(ctx, '#4a5a3a', x - 14, y - 14, 20, 10);
  rect(ctx, '#3a4a2a', f > 0 ? x + 4 : x - 14, y - 12, 10, 8);
  rect(ctx, COLOURS.steel, f > 0 ? x - 10 : x + 2, y - 19, 8, 4);
  rect(ctx, '#111', x - 11, y - 5, 5, 4);
  rect(ctx, '#111', x + 4, y - 5, 5, 4);
}

function drawHeli(ctx, heli, clock) {
  const x = Math.round(heli.x), y = Math.round(heli.y), f = heli.dir;
  const spin = heli.state === 'spin' ? Math.floor(clock * 20) % 2 : 0;
  if (stamp(ctx, 'heli', heli.x, heli.y + ATLAS.heli.h / 2, f < 0)) {
    // The rotor blurs across the top, and flickers as it spins down.
    if (!spin) rect(ctx, COLOURS.steel, x - 16, y - ATLAS.heli.h / 2 - 1, 32, 1);
    return;
  }
  rect(ctx, '#4a5a3a', x - 10, y - 4, 20, 8);
  rect(ctx, '#bcd8e8', f > 0 ? x + 4 : x - 10, y - 3, 6, 4);
  rect(ctx, '#4a5a3a', f > 0 ? x - 20 : x + 10, y - 2, 10, 2);
  rect(ctx, COLOURS.steel, x - 14, y - 7, 28, 1);
  if (!spin) rect(ctx, COLOURS.steel, x - 6, y - 9, 12, 1);
  rect(ctx, COLOURS.steel, x - 8, y + 5, 16, 1);
}

function drawWalker(ctx, walker, clock) {
  const x = Math.round(walker.x), y = FIELD.ground - 8, step = Math.floor(clock * 8 + walker.id) % 2;
  if (stamp(ctx, 'walker-' + walker.model % 4, walker.x, FIELD.ground + step * 0, walker.vx < 0)) return;
  rect(ctx, '#e0b890', x - 1, y, 3, 3);
  rect(ctx, ['#5a8a5a', '#3a5a9a', '#9a5a3a', '#7a5a9a'][walker.model % 4], x - 2, y + 3, 5, 4);
  rect(ctx, SOOT, x - 2, y + 7, 2, 1 + step);
  rect(ctx, SOOT, x + 1, y + 7, 2, 2 - step);
}

function drawShot(ctx, shot) {
  rect(ctx, shot.kind === 'shell' ? COLOURS.flame : COLOURS.bone, shot.x - 1, shot.y - 1, shot.kind === 'shell' ? 4 : 2, shot.kind === 'shell' ? 3 : 2);
}

function drawHud(ctx, go, look, clock) {
  const blink = Math.floor(clock * 3) % 2 === 0;
  for (const monster of go.monsters) {
    const left = monster.index === 0, x = left ? 4 : 316, name = MONSTERS[monster.index].name;
    const align = left ? 'left' : 'right';
    if (monster.state === 'unjoined') {
      if (blink) drawText(ctx, left ? 'PUNCH TO JOIN' : 'U TO JOIN', x, 4, COLOURS.steel, 1, align);
      continue;
    }
    drawText(ctx, left ? look.initials || 'P1' : 'P2', x, 3, COLOURS.ember, 1, align);
    drawText(ctx, pad(monster.score), left ? x + 20 : x - 20, 3, COLOURS.bone, 1, align);
    const bar = Math.round(80 * Math.max(0, monster.health) / HEALTH.max), bx = left ? 4 : 316 - 80;
    rect(ctx, '#1a1418', bx - 1, 12, 82, 6);
    rect(ctx, monster.health > 50 ? '#4aba4a' : monster.health > 25 ? COLOURS.flame : COLOURS.ember, bx, 13, bar, 4);
    drawText(ctx, name, left ? x : x, 20, COLOURS.steel, 1, align);
  }
  drawText(ctx, 'HIGH', 160, 3, COLOURS.ember, 1, 'center');
  drawText(ctx, pad(Math.max(look.high ?? 0, ...go.monsters.map(monster => monster.score))), 160, 12, COLOURS.bone, 1, 'center');
}

function drawOver(ctx, go, look, clock) {
  const blink = Math.floor(clock * 3) % 2 === 0;
  for (const monster of go.monsters) {
    if (monster.state !== 'out') continue;
    const x = monster.index === 0 ? 80 : 240;
    drawText(ctx, 'CONTINUE?', x, 78, COLOURS.flame, 1, 'center');
    drawText(ctx, String(Math.max(0, Math.ceil(monster.ask))), x, 90, COLOURS.bone, 3, 'center');
    if (blink) drawText(ctx, monster.index === 0 ? 'SPACE' : 'U', x, 120, COLOURS.steel, 1, 'center');
  }
  void look;
  if (go.over) {
    rect(ctx, COLOURS.night, 80, 78, 160, 44);
    drawText(ctx, 'GAME OVER', 160, 86, COLOURS.ember, 3, 'center');
    drawText(ctx, 'DAY ' + go.day, 160, 112, COLOURS.steel, 1, 'center');
  }
}

// One frame of a go. `look` is {initials, high}.
export function drawGo(ctx, go, look = {}, seconds = go.seconds) {
  const clock = seconds;
  const palette = go.plan.bonus ? BONUS : PLACES[go.plan.place] ?? PLACES['TIN TOWN'];
  drawSky(ctx, palette, clock);
  for (const tower of go.towers) drawTower(ctx, palette, tower, clock);
  for (const car of go.cars) drawCar(ctx, car);
  for (const truck of go.trucks) drawTruck(ctx, truck);
  for (const walker of go.walkers) drawWalker(ctx, walker, clock);
  for (const monster of go.monsters) {
    if (monster.state === 'walk') { if (monster.struckProof <= 0 || Math.floor(clock * 14) % 2) drawMonster(ctx, monster, clock); }
    else if (monster.state === 'shrink' || monster.state === 'out' && monster.index === 0) drawShrunk(ctx, monster.state === 'out' ? {...monster, seconds: HEALTH.shrink} : monster, clock);
  }
  for (const heli of go.helis) drawHeli(ctx, heli, clock);
  for (const shot of go.shots) drawShot(ctx, shot);
  drawHud(ctx, go, look, clock);
  if (go.phase === 'banner') {
    drawText(ctx, go.plan.bonus ? 'BONUS DAY' : 'DAY ' + go.day, 160, 70, COLOURS.flame, 3, 'center');
    drawText(ctx, go.plan.place, 160, 98, COLOURS.bone, 1, 'center');
    if (go.day === 1) drawText(ctx, 'EAT PEOPLE AND FOOD TO HEAL', 160, 114, COLOURS.steel, 1, 'center');
    if (go.plan.bonus) drawText(ctx, 'EAT ALL THE FOOD', 160, 114, COLOURS.steel, 1, 'center');
  } else if (go.phase === 'count') {
    rect(ctx, COLOURS.night, 70, 56, 180, 78);
    drawText(ctx, go.plan.bonus ? 'BONUS DONE' : 'DAY ' + go.day + ' DONE', 160, 62, COLOURS.flame, 2, 'center');
    drawText(ctx, 'EATEN ' + go.tally.eaten + '   FOOD ' + go.tally.food, 160, 86, COLOURS.bone, 1, 'center');
    drawText(ctx, 'BUILDINGS ' + go.tally.towers + '   HELIS ' + go.tally.helis, 160, 98, COLOURS.bone, 1, 'center');
    drawText(ctx, 'BONUS ' + (go.plan.bonus ? 0 : SCORE.day * go.day), 160, 114, COLOURS.steel, 1, 'center');
  } else if (go.plan.bonus && go.phase === 'play') {
    drawText(ctx, 'EAT!', 160, 24, COLOURS.flame, 1, 'center');
  }
  drawOver(ctx, go, look, clock);
  void CONTINUE; void MONSTER; void towerRight;
}

// Its sounds: short beeps made in code.
export const SOUNDS = Object.freeze({
  'arcade.punch': [noise(.05, .6), tone(220, 120, .05, 'triangle')],
  'arcade.peck': [tone(1500, 700, .04), tone(1900, 1100, .03)],
  'arcade.squawk': [tone(900, 1500, .07, 'sawtooth', .8), tone(1400, 600, .08, 'sawtooth', .7)],
  'arcade.smash': [noise(.07, .8), tone(600, 300, .05, 'square', .6)],
  'arcade.hole': [noise(.1, 1), tone(200, 60, .12, 'triangle')],
  'arcade.eat': [tone(400, 800, .05, 'triangle'), tone(500, 1000, .05, 'triangle'), tone(660, 1300, .08, 'triangle')],
  'arcade.hurt': [tone(300, 80, .22, 'sawtooth')],
  'arcade.harm': [noise(.15, 1), tone(900, 90, .2, 'sawtooth')],
  'arcade.shot': [tone(1000, 500, .03, 'square', .5)],
  'arcade.knock': [tone(1400, 1800, .04, 'triangle')],
  'arcade.shake': [tone(70, 60, .25, 'sawtooth'), tone(65, 55, .25, 'sawtooth')],
  'arcade.fall': [noise(.5, 1), tone(120, 30, .7, 'triangle')],
  'arcade.heli': [tone(110, 130, .25, 'sawtooth', .6), tone(120, 100, .25, 'sawtooth', .6)],
  'arcade.truck': [tone(90, 70, .2, 'sawtooth', .6)],
  'arcade.shrink': [tone(500, 60, .9)],
  'arcade.join': notes([523, 659, 784, 1046], .06),
  'arcade.continue': notes([392, 523, 659, 784, 1046], .07),
  'arcade.day': notes([392, 523, 659], .1),
  'arcade.done': notes([523, 659, 784, 1046, 784, 1046], .09),
  'arcade.game-over': notes([392, 330, 262, 196], .18),
  'arcade.jump': [tone(300, 600, .08, 'triangle')],
  'arcade.flap': [noise(.06, .5), tone(500, 800, .06, 'triangle', .6)],
  'arcade.smack': [noise(.05, .8), tone(160, 90, .08, 'square')],
});

// The game's events, and the cue each plays. Big Henny's punch is a peck with a squawk.
export function cueFor(event) {
  switch (event.type) {
    case 'punch': return event.player === 1 ? 'arcade.peck' : 'arcade.punch';
    case 'smash': return 'arcade.smash';
    case 'hole': return 'arcade.hole';
    case 'eat': return event.player === 1 ? 'arcade.squawk' : 'arcade.eat';
    case 'hurt': return 'arcade.hurt';
    case 'harm': return 'arcade.harm';
    case 'shot': return 'arcade.shot';
    case 'knock': return 'arcade.knock';
    case 'towerShake': return 'arcade.shake';
    case 'towerDown': return 'arcade.fall';
    case 'heliIn': return 'arcade.heli';
    case 'truckIn': return 'arcade.truck';
    case 'shrink': return 'arcade.shrink';
    case 'join': return 'arcade.join';
    case 'continue': return 'arcade.continue';
    case 'day': return 'arcade.day';
    case 'dayDone': return 'arcade.done';
    case 'gameOver': return 'arcade.game-over';
    case 'jump': return 'arcade.jump';
    case 'flap': return 'arcade.flap';
    case 'smack': return 'arcade.smack';
    default: return null;
  }
}
