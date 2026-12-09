// The look of an old arcade screen, for games and for the cabinet's own screens (docs/ARCADE.md): a few colours, a
// block alphabet drawn in code (not a font), small pictures as rows of letters, and scores padded with noughts.
// Every function draws on the 2D context it is given and keeps no state. Pure: no DOM of its own.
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

// A small picture as rows of letters, one letter for each colour of the palette and a dot for nothing, centred on x
// and y, each letter `scale` points square.
export function sprite(ctx, rows, x, y, flip = false, scale = 1) {
  const left = Math.round(x - rows[0].length * scale / 2), top = Math.round(y - rows.length * scale / 2);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const colour = palette[row[flip ? row.length - 1 - i : i]];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(left + i * scale, top + j * scale, scale, scale);
    }
  });
}

export const pad = (value, width = 6) => String(Math.max(0, Math.floor(value))).padStart(width, '0');
