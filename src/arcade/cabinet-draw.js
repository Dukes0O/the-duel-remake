// The cabinet's own pictures, drawn in code on its 2D canvas of 224 by 288 screen points (docs/board/cards/
// ARCADE-CABINET-1.md, "Design"): its colours, its block alphabet, the initials, the high-score board and the attract
// loop. Few colours, big shapes, in the look of an old arcade screen. Each game draws its own go with these
// (src/arcade/hold-the-wall-screen.js). Every function draws on the context it is given and keeps no state, so the
// screen on the cabinet in the shed (src/world/open/arcade-view.js) and the go itself (src/arcade/cabinet-screen.js)
// share them.
export const SCREEN = Object.freeze({width: 224, height: 288});

export const COLOURS = Object.freeze({night: '#07060a', bone: '#f2e6c8', rust: '#c4572a', ember: '#e8302a',
  flame: '#f5c518', steel: '#9aa0a6', soot: '#3a2a22'});
export const palette = {B: COLOURS.bone, R: COLOURS.rust, E: COLOURS.ember, Y: COLOURS.flame, G: COLOURS.steel, S: COLOURS.soot};

// The block alphabet: five points across and seven down, one string of 35 for each letter.
const GLYPHS = Object.fromEntries(Object.entries({
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110',
  C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001',
  I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100',
  K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001',
  O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000',
  Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100',
  W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110',
  2: '01110100010000100010001000100011111', 3: '11111000100010000010000011000101110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100',
  '-': '00000000000000011111000000000000000', '.': '00000000000000000000000000110001100',
  '!': '00100001000010000100001000000000100', ':': '00000011000110000000011000110000000',
  '?': '01110100010000100010001000000000100', '/': '00001000010001000100010001000010000',
  "'": '00100001000100000000000000000000000', ',': '00000000000000000000011000010001000',
  ' ': '0'.repeat(35),
}).map(([letter, bits]) => [letter, bits]));

export const textWidth = (text, scale = 1) => String(text).length * 6 * scale - scale;

export function drawText(ctx, text, x, y, colour = COLOURS.bone, scale = 1, align = 'left') {
  const words = String(text).toUpperCase();
  let left = align === 'center' ? Math.round(x - textWidth(words, scale) / 2) : align === 'right' ? x - textWidth(words, scale) : x;
  ctx.fillStyle = colour;
  for (const letter of words) {
    const bits = GLYPHS[letter] ?? GLYPHS['?'];
    for (let i = 0; i < 35; i++) if (bits[i] === '1') ctx.fillRect(left + (i % 5) * scale, y + Math.floor(i / 5) * scale, scale, scale);
    left += 6 * scale;
  }
}

// A small picture as rows of letters, one letter for each colour of the palette and a dot for nothing.
export function sprite(ctx, rows, x, y, flip = false) {
  const left = Math.round(x - rows[0].length / 2), top = Math.round(y - rows.length / 2);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const colour = palette[row[flip ? row.length - 1 - i : i]];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(left + i, top + j, 1, 1);
    }
  });
}

export const pad = (value, width = 6) => String(Math.max(0, Math.floor(value))).padStart(width, '0');

export function drawInitials(ctx, {score, letters, at, seconds = 0}) {
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  drawText(ctx, 'A NEW HIGH SCORE!', 112, 40, COLOURS.flame, 1, 'center');
  drawText(ctx, pad(score), 112, 60, COLOURS.bone, 2, 'center');
  drawText(ctx, 'YOUR INITIALS', 112, 104, COLOURS.ember, 1, 'center');
  letters.forEach((letter, i) => {
    const x = 112 + (i - 1) * 36;
    const now = i === at;
    drawText(ctx, letter, x, 124, now ? COLOURS.flame : COLOURS.bone, 4, 'center');
    if (now && Math.floor(seconds * 3) % 2 === 0) {
      ctx.fillStyle = COLOURS.flame;
      ctx.fillRect(x - 10, 156, 20, 2);
    }
  });
  drawText(ctx, 'UP AND DOWN CHANGE A LETTER', 112, 192, COLOURS.steel, 1, 'center');
  drawText(ctx, 'OR TYPE IT', 112, 204, COLOURS.steel, 1, 'center');
  drawText(ctx, 'FIRE TAKES IT', 112, 216, COLOURS.steel, 1, 'center');
}

// A game's board. `reached` names how far a go got, the last column (WAVE for Hold the Wall).
export function drawBoard(ctx, board, {highlight = -1, seconds = 0, title = 'THE BEST OF TIN TOWN', foot = '', reached = 'WAVE'} = {}) {
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  drawText(ctx, title, 112, 30, COLOURS.flame, 1, 'center');
  drawText(ctx, 'NO  NAME  SCORE   ' + reached.slice(0, 4).padEnd(4, ' '), 112, 52, COLOURS.ember, 1, 'center');
  const blink = Math.floor(seconds * 3) % 2 === 0;
  board.rows.forEach((row, i) => {
    // The new row flashes between yellow and white, and never goes out.
    const colour = i === highlight ? (blink ? COLOURS.flame : COLOURS.bone) : i === 0 ? COLOURS.bone : COLOURS.steel;
    drawText(ctx, `${i + 1}   ${row.initials}  ${pad(row.score)}  ${String(row.wave).padStart(2, ' ')}`, 112, 70 + i * 18, colour, 1, 'center');
  });
  if (foot) drawText(ctx, foot, 112, 230, COLOURS.bone, 1, 'center');
}

// The screen in the shed between goes: the game's title page and the price, then its board, turn about.
// `game` is its entry in src/arcade/arcade-games.js and `screen` its entry in src/arcade/arcade-screens.js.
export function drawAttract(ctx, board, seconds, {game, screen}) {
  const page = Math.floor(seconds / 6) % 2;
  if (page === 1) return drawBoard(ctx, board, {seconds, foot: game.price + ' SCRAP A GO', reached: game.reached});
  screen.drawTitle(ctx, seconds);
  if (Math.floor(seconds * 2) % 2 === 0) drawText(ctx, game.price + ' SCRAP A GO', 112, 272, COLOURS.flame, 1, 'center');
}
