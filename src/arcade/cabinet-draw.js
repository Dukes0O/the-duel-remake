// The cabinet's own screens, drawn in code on a 2D canvas of 224 by 288 screen points with the kit's block letters
// and colours (arcade/kit/letters.js): the start screen with the player's initials, the high-score board, a short
// notice, and the attract loop on the cabinet in its building. A game draws its own go in its own page. Every
// function draws on the context it is given and keeps no state, so the screen in the building
// (src/world/open/arcade-view.js) and the launcher (src/arcade/cabinet-screen.js) share them.
import {COLOURS, SCREEN, drawText, pad} from '../../arcade/kit/letters.js';

export {COLOURS, SCREEN};

const clear = ctx => {
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
};

// A title in big letters, broken into lines of at most ten letters.
function drawTitle(ctx, title, y) {
  const lines = [];
  for (const word of String(title).toUpperCase().split(/\s+/)) {
    const last = lines.at(-1);
    if (last && (last + ' ' + word).length <= 10) lines[lines.length - 1] = last + ' ' + word;
    else lines.push(word);
  }
  const scale = lines.every(text => text.length <= 8) ? 3 : 2;
  lines.forEach((text, i) => drawText(ctx, text, 112, y + i * 9 * scale, COLOURS.ember, scale, 'center'));
  return y + lines.length * 9 * scale;
}

// Before a go: the game, how it plays, and the initials its score will carry.
export function drawStart(ctx, {game, letters, at, seconds = 0, label = 'YOUR INITIALS', go = 'SPACE OR ENTER STARTS'}) {
  clear(ctx);
  const below = drawTitle(ctx, game.title, 24);
  game.how.forEach((text, i) => drawText(ctx, text, 112, below + 12 + i * 12, i < 2 ? COLOURS.bone : COLOURS.steel, 1, 'center'));
  drawText(ctx, label, 112, 156, COLOURS.ember, 1, 'center');
  letters.forEach((letter, i) => {
    const x = 112 + (i - 1) * 36;
    const now = i === at;
    drawText(ctx, letter, x, 172, now ? COLOURS.flame : COLOURS.bone, 4, 'center');
    if (now && Math.floor(seconds * 3) % 2 === 0) {
      ctx.fillStyle = COLOURS.flame;
      ctx.fillRect(x - 10, 204, 20, 2);
    }
  });
  drawText(ctx, 'TYPE THEM OR PRESS UP AND DOWN', 112, 218, COLOURS.steel, 1, 'center');
  if (Math.floor(seconds * 2) % 2 === 0) drawText(ctx, go, 112, 240, COLOURS.flame, 1, 'center');
  drawText(ctx, 'PRESS ESC TO GO BACK TO TIN TOWN', 112, 262, COLOURS.steel, 1, 'center');
}

// A game's board. The new row flashes between yellow and white, and never goes out; two players' rows flash together
// (`highlight` is one place or a list of them).
export function drawBoard(ctx, board, {highlight = -1, seconds = 0, title = 'THE BEST OF TIN TOWN', foot = [], game = null} = {}) {
  clear(ctx);
  if (game) drawText(ctx, game.title, 112, 14, COLOURS.ember, 1, 'center');
  drawText(ctx, title, 112, 32, COLOURS.flame, 1, 'center');
  drawText(ctx, 'NO  NAME   SCORE', 112, 54, COLOURS.ember, 1, 'center');
  const blink = Math.floor(seconds * 3) % 2 === 0;
  board.rows.forEach((row, i) => {
    const colour = [highlight].flat().includes(i) ? (blink ? COLOURS.flame : COLOURS.bone) : i === 0 ? COLOURS.bone : COLOURS.steel;
    drawText(ctx, `${i + 1}   ${row.initials}   ${pad(row.score)}`, 112, 72 + i * 18, colour, 1, 'center');
  });
  [foot].flat().filter(Boolean).forEach((text, i) => drawText(ctx, text, 112, 230 + i * 14, COLOURS.bone, 1, 'center'));
}

// A few words in the middle of the screen: the cabinet starting a game, or not.
export function drawNotice(ctx, lines, seconds = 0) {
  clear(ctx);
  lines.forEach((text, i) => drawText(ctx, text, 112, 120 + i * 14, i === 0 ? COLOURS.flame : COLOURS.bone, 1, 'center'));
  if (Math.floor(seconds * 2) % 2 === 0) {
    ctx.fillStyle = COLOURS.flame;
    ctx.fillRect(108, 120 + lines.length * 14 + 6, 8, 2);
  }
}

// The screen in the building between goes takes turns: six seconds of the game's title page and price, six of its
// board. It returns which it drew.
export function drawAttract(ctx, board, seconds, game) {
  if (Math.floor(seconds / 6) % 2 === 1) {
    drawBoard(ctx, board, {seconds, game, foot: game.price + ' SCRAP A GO'});
    return 'board';
  }
  clear(ctx);
  const below = drawTitle(ctx, game.title, 40);
  game.how.forEach((text, i) => drawText(ctx, text, 112, below + 20 + i * 14, i < 2 ? COLOURS.bone : COLOURS.steel, 1, 'center'));
  drawText(ctx, 'HIGH SCORE', 112, 196, COLOURS.ember, 1, 'center');
  drawText(ctx, `${board.rows[0].initials}  ${pad(board.rows[0].score)}`, 112, 208, COLOURS.bone, 1, 'center');
  if (Math.floor(seconds * 2) % 2 === 0) drawText(ctx, 'INSERT ' + game.price + ' SCRAP', 112, 248, COLOURS.flame, 1, 'center');
  drawText(ctx, 'MADE GOOD BY ' + game.owner, 112, 270, COLOURS.steel, 1, 'center');
  return 'title';
}
