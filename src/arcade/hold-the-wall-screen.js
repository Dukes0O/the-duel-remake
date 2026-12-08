// HOLD THE WALL's screen: its pictures, its sounds and its help line (docs/board/cards/ARCADE-CABINET-1.md,
// "Design"). Drawn in code on the cabinet's 2D canvas of 224 by 288 points, with the cabinet's block alphabet and
// colours (src/arcade/cabinet-draw.js). Every function draws on the context it is given and keeps no state.
// The cabinet finds this file by the game's id in src/arcade/arcade-screens.js.
import {CART, FIELD, WALL, planksStanding} from './hold-the-wall.js';
import {COLOURS, drawText, pad, sprite} from './cabinet-draw.js';
import {notes, noise, tone} from './cabinet-sound.js';

// Small pictures as rows of letters, one letter for each colour of the cabinet's palette and a dot for nothing.
const SPRITES = {
  cart: ['.......BB.......', '.......BB.......', '....BBBBBBBB....', '..BBBBBBBBBBBB..',
    '.BBRRBBBBBBRRBB.', 'BBBBBBBBBBBBBBBB', '.GG..........GG.', '.GG..........GG.'],
  bike: ['....BB....', '...BBBB...', '...EEEE...', '..EEEEEE..', '.EE.EE.EE.', '....EE....',
    '...GGGG...', '...GGGG...', '....EE....', '....EE....', '...GGGG...', '....GG....'],
  buggy: ['..GG......GG..', '..GG......GG..', '.EEEEEEEEEEEE.', '.EEBBEEEEBBEE.', '.EEEEEEEEEEEE.',
    '..EEYYYYYYEE..', '..EEEEEEEEEE..', '.EEEEEEEEEEEE.', '.EEEEEEEEEEEE.', '..GG......GG..', '..GG......GG..'],
  pot: ['..EE..', '.EYYE.', '.YYYY.', 'YYYYYY', '.YYYY.', '..YY..'],
  scrap: ['.GG..', 'GGBG.', '.GGGG', 'GGG..', '..G..'],
};

function drawRig(ctx, rig) {
  const x = Math.round(rig.x), y = Math.round(rig.y), facing = Math.sign(rig.vx) || 1;
  ctx.fillStyle = COLOURS.ember;
  ctx.fillRect(x - 18, y - 7, 26, 14);               // the tank
  ctx.fillStyle = COLOURS.rust;
  ctx.fillRect(x - 16, y - 5, 22, 3);
  ctx.fillStyle = COLOURS.ember;
  ctx.fillRect(facing > 0 ? x + 10 : x - 26, y - 5, 16, 12); // the cab, on the side it drives towards
  ctx.fillStyle = COLOURS.bone;
  ctx.fillRect(facing > 0 ? x + 20 : x - 24, y - 3, 3, 4);
  ctx.fillStyle = COLOURS.steel;
  for (const dx of [-14, -4, 6, 16]) ctx.fillRect(x + dx * facing - 2, y + 7, 5, 3);
  // Its hits left, as a bar above it.
  ctx.fillStyle = COLOURS.flame;
  ctx.fillRect(x - 12, y - 11, Math.max(0, rig.hits * 2), 2);
}

function drawWall(ctx, wall) {
  for (let s = 0; s < WALL.sections; s++) {
    const left = s * WALL.sectionWidth;
    for (let p = 0; p < WALL.planks; p++) {
      // The top plank is the first to go.
      if (wall[s] <= WALL.planks - 1 - p) continue;
      const y = WALL.top + p * 3;
      ctx.fillStyle = COLOURS.rust;
      ctx.fillRect(left + 1, y, WALL.sectionWidth - 2, 2);
      ctx.fillStyle = COLOURS.soot;
      ctx.fillRect(left + 1 + ((p * 11 + s * 5) % 24), y, 2, 2);
    }
    if (!wall[s]) {
      ctx.fillStyle = COLOURS.ember;
      ctx.fillRect(left + 4, WALL.top + 10, WALL.sectionWidth - 8, 1);
    }
  }
}

// One frame of a go. `look` is {high, seconds, notice}: the best score to show, the screen's clock for blinking, and
// a line that the cabinet wants read over the field.
export function drawGo(ctx, go, look = {}) {
  const seconds = look.seconds ?? go.seconds;
  const blink = Math.floor(seconds * 3) % 2 === 0;
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawText(ctx, 'SCORE', 4, 3, COLOURS.ember);
  drawText(ctx, pad(go.score), 4, 12);
  drawText(ctx, 'HIGH', 220, 3, COLOURS.ember, 1, 'right');
  drawText(ctx, pad(Math.max(go.score, look.high ?? 0)), 220, 12, COLOURS.bone, 1, 'right');
  drawText(ctx, 'WAVE ' + go.wave, 112, 7, COLOURS.flame, 1, 'center');
  for (const piece of go.scrap) sprite(ctx, SPRITES.scrap, piece.x, piece.y);
  for (const raider of go.raiders) sprite(ctx, SPRITES[raider.kind], raider.x, raider.y);
  if (go.rig) drawRig(ctx, go.rig);
  for (const pot of go.pots) sprite(ctx, SPRITES.pot, pot.x, pot.y);
  ctx.fillStyle = COLOURS.flame;
  for (const bolt of go.bolts) ctx.fillRect(Math.round(bolt.x), Math.round(bolt.y - 3), 1, 6);
  drawWall(ctx, go.wall);
  const cart = go.cart;
  if (cart.downSeconds <= 0 && !(cart.shieldSeconds > 0 && !blink)) sprite(ctx, SPRITES.cart, cart.x, CART.y - 2);
  if (cart.downSeconds > 0) {
    ctx.fillStyle = blink ? COLOURS.flame : COLOURS.ember;
    for (let i = 0; i < 6; i++) ctx.fillRect(Math.round(cart.x) - 8 + i * 3, CART.y - 4 + (i % 2) * 3, 2, 2);
  }
  // The hopper along the bottom: one block for each piece of scrap, and a spare cart for each cart left.
  drawText(ctx, 'SCRAP', 4, 274, COLOURS.steel);
  for (let i = 0; i < CART.hopper; i++) {
    ctx.fillStyle = i < cart.hopper ? COLOURS.steel : COLOURS.soot;
    ctx.fillRect(36 + i * 6, 275, 4, 5);
  }
  for (let i = 0; i < Math.max(0, go.carts - (cart.downSeconds > 0 ? 0 : 1)); i++) sprite(ctx, SPRITES.cart, 212 - i * 18, 278);
  if (go.phase === 'banner' && !go.over) {
    drawText(ctx, 'WAVE ' + (go.nextWave ?? go.wave), 112, 104, COLOURS.flame, 3, 'center');
    drawText(ctx, (go.nextWave ?? 1) % 4 === 0 ? 'THE WAR RIG IS COMING' : 'HOLD THE WALL!', 112, 136, COLOURS.bone, 1, 'center');
    if ((go.nextWave ?? 1) === 1) {
      drawText(ctx, 'EVERY SHOT IS SCRAP', 112, 160, COLOURS.steel, 1, 'center');
      drawText(ctx, 'CATCH IT BACK', 112, 172, COLOURS.steel, 1, 'center');
    }
  } else if (cart.hopper === 0 && cart.downSeconds <= 0 && !go.over && blink)
    drawText(ctx, 'CATCH SCRAP TO FIRE', 112, 226, COLOURS.flame, 1, 'center');
  if (look.notice) drawText(ctx, look.notice, 112, 200, COLOURS.flame, 1, 'center');
  if (look.over) {
    ctx.fillStyle = COLOURS.night;
    ctx.fillRect(28, 100, 168, 52);
    drawText(ctx, 'GAME OVER', 112, 110, COLOURS.ember, 3, 'center');
    drawText(ctx, planksStanding(go) + ' PLANKS STOOD', 112, 138, COLOURS.steel, 1, 'center');
  }
}


// The first page of the attract loop: the game's name, what it is about, and how it plays.
export function drawTitle(ctx, seconds) {
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawText(ctx, 'HOLD THE', 112, 36, COLOURS.ember, 3, 'center');
  drawText(ctx, 'WALL', 112, 64, COLOURS.ember, 3, 'center');
  drawText(ctx, 'RAIDERS ARE COMING FOR', 112, 104, COLOURS.bone, 1, 'center');
  drawText(ctx, "TIN TOWN'S WALL", 112, 116, COLOURS.bone, 1, 'center');
  const t = seconds % 4;
  sprite(ctx, SPRITES.bike, 70 + 20 * Math.sin(seconds * 2), 146 + t * 6);
  sprite(ctx, SPRITES.buggy, 150, 140 + t * 4);
  sprite(ctx, SPRITES.scrap, 112, 160 + (seconds * 30) % 40);
  drawText(ctx, 'EVERY SHOT IS SCRAP', 112, 206, COLOURS.steel, 1, 'center');
  drawText(ctx, 'CATCH IT BACK', 112, 218, COLOURS.steel, 1, 'center');
  sprite(ctx, SPRITES.cart, 112, 236);
  drawWall(ctx, [4, 4, 3, 4, 2, 4, 4]);
}

// Its sounds: short beeps made in code, as the cabinet's are ("What a player hears").
export const SOUNDS = Object.freeze({
  'arcade.shot': [tone(900, 300, .07)],
  'arcade.empty': [tone(140, 120, .03, 'square', .6)],
  'arcade.raider-hit': [tone(520, 460, .04)],
  'arcade.raider-down': [noise(.08, .8), tone(320, 70, .16, 'triangle')],
  'arcade.pot-down': [noise(.07, .6), tone(700, 400, .05, 'triangle', .6)],
  'arcade.catch': [tone(1200, 1800, .06, 'triangle')],
  'arcade.wall-hit': [noise(.06, .9), tone(170, 60, .12, 'triangle')],
  'arcade.cart-lost': [tone(640, 50, .7)],
  'arcade.wave': notes([523, 659, 784], .09),
  'arcade.rig': [tone(110, 110, .32, 'sawtooth'), tone(98, 98, .4, 'sawtooth')],
  'arcade.extra-cart': notes([784, 988, 1175, 1568], .07),
});

// The game's events, and the cue each one plays. The end of a go plays the cabinet's own.
export const EVENT_CUES = Object.freeze({shot: 'arcade.shot', empty: 'arcade.empty', raiderHit: 'arcade.raider-hit',
  raiderDown: 'arcade.raider-down', potDown: 'arcade.pot-down', catch: 'arcade.catch', wallHit: 'arcade.wall-hit',
  cartLost: 'arcade.cart-lost', wave: 'arcade.wave', rig: 'arcade.rig', extraCart: 'arcade.extra-cart',
  gameOver: 'arcade.game-over'});

export const HELP = 'Left and right, or A and D, or the stick: move.  Space or F, or the trigger: fire.  ' +
  'B twice: step away.  Esc: pause.';
