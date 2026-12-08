// The cabinet in Odessa's forge shed: its price and its high-score boards (docs/board/cards/ARCADE-CABINET-1.md).
// Pure rules: no DOM and no Three.js. Storage is always passed in, so the checks give it memory-only storage.
// Every function that needs a game takes one from src/arcade/arcade-games.js, and Hold the Wall when none is given.
//
// THE PRICE is a machine's price: the same for everyone, at every part of the day. It is taken once, by the open
// land's own scrap effect, in the moment a go starts (src/world/open/parts/arcade.js). With too little scrap the
// cabinet takes nothing and says so in a plain sentence.
//
// A BOARD is the laptop's, not a player's: one for each game. It is kept under the game's own key in the browser's
// game storage, beside the sound and picture settings (a career backup copies it with them), and no player's profile
// holds it. Kyle and Gratian share it.
import {FIRST_GAME} from './arcade-games.js';

export const ARCADE_PRICE = FIRST_GAME.price;
export const BOARD_KEY = FIRST_GAME.boardKey;
export const BOARD_VERSION = 1;
export const BOARD_ROWS = 8;
export const INITIALS = 3;
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const STARTING_ROWS = FIRST_GAME.startingRows;

export function startingBoard(game = FIRST_GAME) {
  return {version: BOARD_VERSION, game: game.id, rows: game.startingRows.map(row => ({...row}))};
}

// "A go on the cabinet costs 10 scrap. You have 4, so you need 6 more."
export function shortLine(scrap, price = ARCADE_PRICE) {
  const have = Math.max(0, Math.floor(Number(scrap) || 0));
  const need = price - have;
  return have === 0
    ? `A go on the cabinet costs ${price} scrap. You have no scrap, so you need ${need} more.`
    : `A go on the cabinet costs ${price} scrap. You have ${have}, so you need ${need} more.`;
}

// Whether a go can start. The scrap is never taken when this says no.
export function canPay(scrap, price = ARCADE_PRICE) {
  return Number.isFinite(scrap) && scrap >= price;
}

// The one choice that pays for go number `count` on this night: the open land's scrap effect, and nothing else.
export function payChoice(count, price = ARCADE_PRICE) {
  if (!Number.isSafeInteger(count) || count < 1) throw new TypeError('A go is counted from 1.');
  return {id: 'arcade/go/' + count, effects: [{type: 'scrap', by: -price}]};
}

export function cleanInitials(text) {
  const letters = String(text ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, INITIALS);
  return letters.padEnd(INITIALS, 'A');
}

const readableRow = row => row !== null && typeof row === 'object' && !Array.isArray(row) &&
  typeof row.initials === 'string' && /^[A-Z]{3}$/.test(row.initials) &&
  Number.isSafeInteger(row.score) && row.score >= 0 && row.score <= 999999 &&
  Number.isSafeInteger(row.wave) && row.wave >= 1 && row.wave <= 999;

export function readableBoard(board, game = FIRST_GAME) {
  return board !== null && typeof board === 'object' && !Array.isArray(board) &&
    board.version === BOARD_VERSION && board.game === game.id && Array.isArray(board.rows) &&
    board.rows.length === BOARD_ROWS && board.rows.every(readableRow) &&
    board.rows.every((row, index) => index === 0 || board.rows[index - 1].score >= row.score);
}

// A damaged or unreadable entry reads as the starting board. Reading never writes.
export function readBoard(storage, game = FIRST_GAME) {
  let text = null;
  try { text = storage?.getItem?.(game.boardKey) ?? null; } catch { return startingBoard(game); }
  if (typeof text !== 'string') return startingBoard(game);
  try {
    const board = JSON.parse(text);
    return readableBoard(board, game) ? {version: board.version, game: board.game, rows: board.rows.map(row => ({
      initials: row.initials, score: row.score, wave: row.wave}))} : startingBoard(game);
  } catch { return startingBoard(game); }
}

export function writeBoard(storage, board, game = FIRST_GAME) {
  if (!readableBoard(board, game)) return false;
  try {
    storage?.setItem?.(game.boardKey, JSON.stringify(board));
    return !!storage?.setItem;
  } catch { return false; }
}

// The row a score would take, or -1. A score has to beat a row to take its place: a tie stays below.
export function placeFor(board, score) {
  if (!Number.isSafeInteger(score) || score <= 0) return -1;
  return board.rows.findIndex(row => score > row.score);
}

// The board with a new row put in, the last row dropped. The board given is never changed.
export function withScore(board, {initials, score, wave}) {
  const place = placeFor(board, score);
  if (place < 0) return board;
  const row = {initials: cleanInitials(initials), score: Math.min(999999, score), wave: Math.max(1, Math.floor(wave) || 1)};
  const rows = [...board.rows.slice(0, place), row, ...board.rows.slice(place)].slice(0, BOARD_ROWS);
  return {...board, rows};
}

// Letters at the initials: up and down step through A to Z and round again.
export function stepLetter(letter, by) {
  const index = LETTERS.indexOf(letter);
  return LETTERS[((index < 0 ? 0 : index) + by + LETTERS.length * 4) % LETTERS.length];
}
