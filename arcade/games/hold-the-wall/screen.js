// HOLD THE WALL's pictures and sounds (docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md). Drawn in code on a 2D canvas
// of 224 by 288 points with the kit's block alphabet and colours (arcade/kit/letters.js), and beeps made in code with
// the kit's sound maker (arcade/kit/beeps.js). Every function draws on the context it is given and keeps no state.
// The mechanics are the invaders machines'; these are our assets: Scablands raiders on rigs, buggies and bikes, Tin
// Town's cart for a gun, heaps of the wall's planks for bunkers, and a gunship for the mystery raider.
import {BUNKER, FIELD, FORMATION, GUN, MYSTERY, bunkerCellsLeft, raiderX, raiderY} from './rules.js';
import {COLOURS, drawText, pad, sprite} from '../../kit/letters.js';
import {notes, noise, tone} from '../../kit/beeps.js';

// Small pictures as rows of letters, one letter for each colour of the cabinet's palette and a dot for nothing. Each
// raider has two frames, for the two steps of the march.
const SPRITES = {
  cart: ['.......BB.......', '.......BB.......', '....BBBBBBBB....', '..BBBBBBBBBBBB..',
    '.BBRRBBBBBBRRBB.', 'BBBBBBBBBBBBBBBB', '.GG..........GG.', '.GG..........GG.'],
  rig: [
    ['..YY....YY..', '.EEEEEEEEEE.', 'EEBEEEEEEBEE', 'EEEEEEEEEEEE', '.RRRRRRRRRR.', '.EEEEEEEEEE.', 'GG.GG..GG.GG', '.G.GG..GG.G.'],
    ['..YY....YY..', '.EEEEEEEEEE.', 'EEBEEEEEEBEE', 'EEEEEEEEEEEE', '.RRRRRRRRRR.', '.EEEEEEEEEE.', '.GG.GG.GG.GG', 'G.G.GG.GG.G.'],
  ],
  buggy: [
    ['.GG......GG.', '.GG......GG.', '.EEEEEEEEEE.', '.EBBEEEEBBE.', '.EEYYYYYYEE.', '..EEEEEEEE..', '.EEEEEEEEEE.', '.GG......GG.'],
    ['G.G......G.G', '.GG......GG.', '.EEEEEEEEEE.', '.EBBEEEEBBE.', '.EEYYYYYYEE.', '..EEEEEEEE..', '.EEEEEEEEEE.', '..G......G..'],
  ],
  bike: [
    ['...BB...', '..BBBB..', '..EEEE..', '.EEEEEE.', '..GGGG..', '...EE...', '..GGGG..', '...GG...'],
    ['...BB...', '..BBBB..', '..EEEE..', '.EEEEEE.', '..GGGG..', '...EE...', '..G..G..', '..GGGG..'],
  ],
  gunship: ['.....GGGGGG.....', 'GGGGGGGGGGGGGGGG', '..EEEEEEEEEEEE..', '.EEBBEEEEEEEEE..', '..EEEEEEEEEEEEGG', '....G......G....'],
  pot: ['.EE.', 'EYYE', 'YYYY', '.YY.'],
};

function drawBunker(ctx, bunker) {
  const cell = BUNKER.cell;
  for (let row = 0; row < BUNKER.rows; row++) for (let col = 0; col < BUNKER.cols; col++) {
    if (!bunker.cells[row * BUNKER.cols + col]) continue;
    // A heap of the wall's planks: rust boards, with a dark gap between the courses.
    ctx.fillStyle = (row + (col >> 2)) % 3 === 0 ? COLOURS.soot : COLOURS.rust;
    ctx.fillRect(bunker.left + col * cell, bunker.top + row * cell, cell, cell);
  }
}

function drawBomb(ctx, bomb, seconds) {
  const x = Math.round(bomb.x), y = Math.round(bomb.y);
  if (bomb.kind === 'pot') sprite(ctx, SPRITES.pot, x, y);
  else if (bomb.kind === 'rolling') {
    ctx.fillStyle = COLOURS.flame;
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 1 + (Math.floor(seconds * 12 + i) % 2), y - 4 + i, 2, 1);
  } else {
    ctx.fillStyle = COLOURS.bone;
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 1 + ((i + Math.floor(seconds * 14)) % 2) * 2, y - 4 + i, 1, 1);
  }
}

// One frame of a go. `look` is {initials, high, seconds, over}: the player's initials over the score, the board's best
// score, the screen's clock for blinking, and whether the go has ended.
export function drawGo(ctx, go, look = {}) {
  const seconds = look.seconds ?? go.seconds;
  const blink = Math.floor(seconds * 3) % 2 === 0;
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawText(ctx, look.initials || 'SCORE', 4, 3, COLOURS.ember);
  drawText(ctx, pad(go.score), 4, 12);
  drawText(ctx, 'HIGH', 220, 3, COLOURS.ember, 1, 'right');
  drawText(ctx, pad(Math.max(go.score, look.high ?? 0)), 220, 12, COLOURS.bone, 1, 'right');
  drawText(ctx, 'WAVE ' + go.wave, 112, 7, COLOURS.flame, 1, 'center');
  // The raiders, on their kinds' two frames.
  for (const raider of go.raiders) sprite(ctx, SPRITES[raider.kind][go.march.frame], raiderX(go, raider), raiderY(go, raider));
  if (go.mystery) sprite(ctx, SPRITES.gunship, go.mystery.x, MYSTERY.y, go.mystery.dir < 0);
  if (go.popup) drawText(ctx, String(go.popup.points), go.popup.x, MYSTERY.y - 3, COLOURS.flame, 1, 'center');
  for (const bunker of go.bunkers) drawBunker(ctx, bunker);
  for (const bomb of go.bombs) drawBomb(ctx, bomb, seconds);
  if (go.shot) {
    ctx.fillStyle = COLOURS.flame;
    ctx.fillRect(Math.round(go.shot.x), Math.round(go.shot.y - 4), 1, 7);
  }
  const gun = go.gun;
  if (gun.downSeconds <= 0 && !(gun.shieldSeconds > 0 && !blink) && !go.over) sprite(ctx, SPRITES.cart, gun.x, GUN.y);
  if (gun.downSeconds > 0) {
    ctx.fillStyle = blink ? COLOURS.flame : COLOURS.ember;
    for (let i = 0; i < 7; i++) ctx.fillRect(Math.round(gun.x) - 9 + i * 3, GUN.y - 4 + (i % 2) * 4, 2, 2);
  }
  // The ground, and a cart for each spare gun.
  ctx.fillStyle = COLOURS.steel;
  ctx.fillRect(0, FIELD.ground, FIELD.width, 1);
  drawText(ctx, String(Math.max(0, go.guns)), 6, 279, COLOURS.bone);
  const spare = Math.max(0, go.guns - 1);
  for (let i = 0; i < spare; i++) sprite(ctx, SPRITES.cart, 28 + i * 20, 283);
  if (go.phase === 'banner' && !go.over) {
    drawText(ctx, 'WAVE ' + go.nextWave, 112, 104, COLOURS.flame, 3, 'center');
    drawText(ctx, 'HOLD THE WALL!', 112, 136, COLOURS.bone, 1, 'center');
    if (go.nextWave === 1) {
      drawText(ctx, 'ONE SHOT AT A TIME', 112, 160, COLOURS.steel, 1, 'center');
      drawText(ctx, 'HIDE BEHIND THE BUNKERS', 112, 172, COLOURS.steel, 1, 'center');
    }
  }
  if (look.over) {
    ctx.fillStyle = COLOURS.night;
    ctx.fillRect(20, 100, 184, 52);
    drawText(ctx, 'GAME OVER', 112, 110, COLOURS.ember, 3, 'center');
    drawText(ctx, go.overrun ? 'THEY REACHED THE WALL' : 'THE LAST CART IS GONE', 112, 138, COLOURS.steel, 1, 'center');
  }
  void FORMATION; void bunkerCellsLeft;
}

// Its sounds: short beeps made in code. The march has four low notes, and plays one at each step.
export const SOUNDS = Object.freeze({
  'arcade.shot': [tone(900, 300, .07)],
  'arcade.raider-down': [noise(.08, .8), tone(320, 70, .16, 'triangle')],
  'arcade.bomb-down': [noise(.06, .6), tone(700, 400, .05, 'triangle', .6)],
  'arcade.bunker-hit': [noise(.06, .9), tone(170, 60, .1, 'triangle')],
  'arcade.gun-lost': [tone(640, 50, .7)],
  'arcade.march-0': [tone(98, 98, .07, 'square', .9)],
  'arcade.march-1': [tone(87, 87, .07, 'square', .9)],
  'arcade.march-2': [tone(78, 78, .07, 'square', .9)],
  'arcade.march-3': [tone(73, 73, .07, 'square', .9)],
  'arcade.mystery': [tone(900, 1100, .25, 'square', .5), tone(1100, 900, .25, 'square', .5)],
  'arcade.mystery-down': notes([1200, 900, 1500, 1800], .07),
  'arcade.wave': notes([523, 659, 784], .09),
  'arcade.extra-gun': notes([784, 988, 1175, 1568], .07),
  'arcade.game-over': notes([392, 330, 262, 196], .18),
});

// The game's events, and the cue each one plays.
export const EVENT_CUES = Object.freeze({shot: 'arcade.shot', raiderDown: 'arcade.raider-down', bombDown: 'arcade.bomb-down',
  bunkerHit: 'arcade.bunker-hit', gunLost: 'arcade.gun-lost', march: 'arcade.march-0', mysteryIn: 'arcade.mystery',
  mysteryDown: 'arcade.mystery-down', wave: 'arcade.wave', extraGun: 'arcade.extra-gun', gameOver: 'arcade.game-over'});

// The cue an event plays: a step of the march plays its note of four.
export const cueFor = event => event.type === 'march' ? 'arcade.march-' + (event.note & 3) : EVENT_CUES[event.type] ?? null;
