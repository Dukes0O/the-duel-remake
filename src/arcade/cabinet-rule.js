// The arcade's prices and high-score boards (docs/board/cards/ARCADE-CABINET-1.md and docs/ARCADE.md). Pure rules: no
// DOM and no Three.js. Storage is always passed in, so the checks give it memory-only storage. Every function that
// needs a game takes its line from the registry (arcade/registry.js).
//
// THE PRICE is a machine's price: the same for everyone, at every part of the day. It is taken once, by the open
// land's own scrap effect, in the moment a go is paid for (src/world/open/parts/arcade.js). With too little scrap the
// cabinet takes nothing and says so in a plain sentence.
//
// A BOARD is the laptop's, not a player's: one for each game, eight rows of initials and a score. It is kept under the
// game's own key in the browser's game storage, beside the sound and picture settings (a career backup copies it with
// them), and no player's profile holds it. Kyle and Gratian share it.
export const BOARD_VERSION = 1;
export const BOARD_ROWS = 8;
export const INITIALS = 3;
export const MOST_SCORE = 999999;
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Tin Town's people start on every board, from the game's best score down, so there is always a score to beat:
// Odessa, Auntie Solder, Moss, Finch, Dot, Cinder, Wim and Tally.
export const STARTING_PEOPLE = Object.freeze([['ODE', 1], ['SOL', .75], ['MOS', .6], ['FIN', .45], ['DOT', .35],
  ['CIN', .25], ['WIM', .1], ['TAL', .0375]]);

// duel_arcade_hold_the_wall_v1: the game's id with its dashes written as underscores.
export const boardKey = game => 'duel_arcade_' + game.id.replaceAll('-', '_') + '_v' + BOARD_VERSION;

export function startingBoard(game) {
  return {version: BOARD_VERSION, game: game.id, rows: STARTING_PEOPLE.map(([initials, share]) =>
    ({initials, score: Math.max(10, Math.round(game.best * share / 10) * 10)}))};
}

// "A go on the cabinet costs 10 scrap. You have 4, so you need 6 more."
// The sentence when a go that never started gives its scrap back.
export function backLine(paid) {
  return `Your ${Math.max(0, Math.floor(Number(paid) || 0))} scrap drops back out of the cabinet.`;
}

export function shortLine(scrap, price) {
  const have = Math.max(0, Math.floor(Number(scrap) || 0));
  const need = price - have;
  return have === 0
    ? `A go on the cabinet costs ${price} scrap. You have no scrap, so you need ${need} more.`
    : `A go on the cabinet costs ${price} scrap. You have ${have}, so you need ${need} more.`;
}

// Whether a go can be paid for. The scrap is never taken when this says no.
export function canPay(scrap, price) {
  return Number.isFinite(scrap) && Number.isSafeInteger(price) && price > 0 && scrap >= price;
}

// The one choice that pays for go number `count` on this night: the open land's scrap effect, and nothing else.
export function payChoice(count, price) {
  if (!Number.isSafeInteger(count) || count < 1) throw new TypeError('A go is counted from 1.');
  if (!Number.isSafeInteger(price) || price < 1) throw new TypeError('A go has a price.');
  return {id: 'arcade/go/' + count, effects: [{type: 'scrap', by: -price}]};
}

// ARCADE-JUNK-GIANT: a monster that is out may continue for the price again. The continue is a part of its go and, once
// paid, is never given back: it has its own id, the go's number and the continue's, ending in the count the way the
// payment's does. A go has at most MOST_CONTINUES of them, so a page that kept asking could not empty the purse.
export const MOST_CONTINUES = 20;
export function continueChoice(go, count, price) {
  if (!Number.isSafeInteger(go) || go < 1) throw new TypeError('A continue belongs to a go counted from 1.');
  if (!Number.isSafeInteger(count) || count < 1 || count > MOST_CONTINUES) throw new TypeError('A continue is counted from 1.');
  if (!Number.isSafeInteger(price) || price < 1) throw new TypeError('A continue has a price.');
  return {id: 'arcade/continue/' + go + '/' + count, effects: [{type: 'scrap', by: -price}]};
}

// The scrap of go `count` given back. Its id ends in the count, as the payment's does, so a banked save folds every
// refund into one summary row (src/world/open/open-save.js folds a trailing number).
export function refundChoice(count, paid) {
  if (!Number.isSafeInteger(count) || count < 1) throw new TypeError('A go is counted from 1.');
  if (!Number.isSafeInteger(paid) || paid < 1) throw new TypeError('Only scrap that was paid comes back.');
  return {id: 'arcade/refund/' + count, effects: [{type: 'scrap', by: paid}]};
}

// Three capital letters: the first three letters of what is given, filled out with A.
export function cleanInitials(text) {
  const letters = String(text ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, INITIALS);
  return letters.padEnd(INITIALS, 'A');
}

// The initials the start screen offers: the first three letters of the player's name.
export const initialsFrom = name => cleanInitials(name);

export const cleanScore = score => Math.max(0, Math.min(MOST_SCORE, Math.floor(Number(score) || 0)));

const readableRow = row => row !== null && typeof row === 'object' && !Array.isArray(row) &&
  typeof row.initials === 'string' && /^[A-Z]{3}$/.test(row.initials) &&
  Number.isSafeInteger(row.score) && row.score >= 0 && row.score <= MOST_SCORE;

export function readableBoard(board, game) {
  return board !== null && typeof board === 'object' && !Array.isArray(board) &&
    board.version === BOARD_VERSION && board.game === game.id && Array.isArray(board.rows) &&
    board.rows.length === BOARD_ROWS && board.rows.every(readableRow) &&
    board.rows.every((row, index) => index === 0 || board.rows[index - 1].score >= row.score);
}

// A damaged or unreadable entry reads as the starting board. Reading never writes.
export function readBoard(storage, game) {
  let text = null;
  try { text = storage?.getItem?.(boardKey(game)) ?? null; } catch { return startingBoard(game); }
  if (typeof text !== 'string') return startingBoard(game);
  try {
    const board = JSON.parse(text);
    return readableBoard(board, game) ? {version: board.version, game: board.game,
      rows: board.rows.map(row => ({initials: row.initials, score: row.score}))} : startingBoard(game);
  } catch { return startingBoard(game); }
}

export function writeBoard(storage, board, game) {
  if (!readableBoard(board, game)) return false;
  try {
    storage?.setItem?.(boardKey(game), JSON.stringify(board));
    return !!storage?.setItem;
  } catch { return false; }
}

// The row a score would take, or -1. A score has to beat a row to take its place: a tie stays below.
export function placeFor(board, score) {
  if (!Number.isSafeInteger(score) || score <= 0) return -1;
  return board.rows.findIndex(row => score > row.score);
}

// The board with a new row put in, the last row dropped. The board given is never changed.
export function withScore(board, {initials, score}) {
  const place = placeFor(board, score);
  if (place < 0) return board;
  const row = {initials: cleanInitials(initials), score: Math.min(MOST_SCORE, score)};
  const rows = [...board.rows.slice(0, place), row, ...board.rows.slice(place)].slice(0, BOARD_ROWS);
  return {...board, rows};
}

// The second player's row put on a board that already holds the first player's, at `firstPlace` (or -1): a tie leaves
// the second below, and the second may push the first's row one place down, or off. `places` is where each finished,
// or -1 when it earned none.
export function withSecond(board, second, firstPlace) {
  const place = placeFor(board, second.score);
  const moved = firstPlace >= 0 && place >= 0 && place <= firstPlace ? firstPlace + 1 : firstPlace;
  return {board: withScore(board, second), places: [moved >= BOARD_ROWS ? -1 : moved, place]};
}

// Letters on the start screen: up and down step through A to Z and round again.
export function stepLetter(letter, by) {
  const index = LETTERS.indexOf(letter);
  return LETTERS[((index < 0 ? 0 : index) + by + LETTERS.length * 4) % LETTERS.length];
}

// ARCADE-RAIDER-RUN: KEPT PROGRESS. A game may hand the cabinet a small record to keep between goes (Raider Run's stars,
// upgrades, medals and bonus cards), and gets it back when a go opens (docs/ARCADE.md, "Keeping progress"). Like a
// board it is the laptop's and in no player's profile: one entry for each game, under the game's own key beside its
// board, holding a record for each of up to eight sets of initials (the one written longest ago goes first).
//
// A record is kept only if it is plain: an object whose keys are short lower-case words (letters, digits and dashes,
// up to 12) and whose values are whole numbers from 0 to 99,999,999 or more such objects, at most three deep, at most
// 1,500 characters written out. Anything else is refused and nothing is written. Reading never writes; a damaged
// entry reads as empty, and a damaged player's record within it as nothing for those initials.
export const PROGRESS_VERSION = 1;
export const PROGRESS_PLAYERS = 8;
export const PROGRESS_CHARS = 1500;
export const PROGRESS_MOST = 99999999;
export const PROGRESS_DEPTH = 3;
const PROGRESS_KEY = /^[a-z0-9-]{1,12}$/;

// duel_arcade_raider_run_progress_v1.
export const progressKey = game => 'duel_arcade_' + game.id.replaceAll('-', '_') + '_progress_v' + PROGRESS_VERSION;

const plainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

// A clean copy of a plain record, or null if it is not one. Each key counts against the length as it is read, so a
// very wide record is refused early rather than walked to its end.
export function plainProgress(value) {
  let budget = PROGRESS_CHARS;
  const copy = (item, depth) => {
    if (!plainObject(item) || depth > PROGRESS_DEPTH) return null;
    const out = {};
    for (const key in item) {
      if (!Object.hasOwn(item, key)) continue;
      budget -= key.length + 4;
      if (budget < 0 || !PROGRESS_KEY.test(key)) return null;
      const entry = item[key];
      if (Number.isSafeInteger(entry) && entry >= 0 && entry <= PROGRESS_MOST) out[key] = entry;
      else {
        const inner = copy(entry, depth + 1);
        if (inner === null) return null;
        out[key] = inner;
      }
    }
    return out;
  };
  let record = null;
  try { record = copy(value, 1); } catch { return null; }
  if (record === null) return null;
  return JSON.stringify(record).length <= PROGRESS_CHARS ? record : null;
}

// The entry as kept, cleaned as it is read: a player whose record is damaged is left out and the others kept, at most
// the eight written most lately, numbered afresh from 0 in the order they were written, so `next` is always past every
// one of them. Anything that is not an entry of this game reads as empty.
function cleanEntry(entry, game) {
  const empty = {version: PROGRESS_VERSION, game: game.id, next: 0, players: {}};
  if (!plainObject(entry) || entry.version !== PROGRESS_VERSION || entry.game !== game.id || !plainObject(entry.players)) return empty;
  const kept = [];
  for (const initials in entry.players) {
    if (!Object.hasOwn(entry.players, initials) || !/^[A-Z]{3}$/.test(initials)) continue;
    const player = entry.players[initials];
    if (!plainObject(player) || !Number.isSafeInteger(player.n) || player.n < 0) continue;
    const progress = plainProgress(player.progress);
    if (progress !== null) kept.push({initials, n: player.n, progress});
  }
  kept.sort((a, b) => a.n - b.n);
  const players = {};
  kept.slice(-PROGRESS_PLAYERS).forEach(({initials, progress}, n) => { players[initials] = {n, progress}; });
  return {version: PROGRESS_VERSION, game: game.id, next: Object.keys(players).length, players};
}

// The entry, or null if the storage would not be read (so a keep cannot write over what it could not see).
function readEntry(storage, game) {
  let text = null;
  try { text = storage?.getItem?.(progressKey(game)) ?? null; } catch { return null; }
  if (typeof text !== 'string') return cleanEntry(null, game);
  try { return cleanEntry(JSON.parse(text), game); } catch { return cleanEntry(null, game); }
}

// The record kept for these initials, or null.
export function readProgress(storage, game, initials) {
  const kept = readEntry(storage, game)?.players[cleanInitials(initials)];
  return kept ? plainProgress(kept.progress) : null;
}

// Keeps a record for these initials. False, and nothing written, if the record is not plain, there is no storage or
// the storage would not be read.
export function keepProgress(storage, game, initials, progress) {
  const record = plainProgress(progress);
  if (record === null || !game) return false;
  const entry = readEntry(storage, game), who = cleanInitials(initials);
  if (entry === null) return false;
  const players = {...entry.players, [who]: {n: entry.next, progress: record}};
  while (Object.keys(players).length > PROGRESS_PLAYERS) {
    const oldest = Object.keys(players).reduce((a, b) => (players[a].n <= players[b].n ? a : b));
    delete players[oldest];
  }
  try {
    storage?.setItem?.(progressKey(game), JSON.stringify({version: PROGRESS_VERSION, game: game.id, next: entry.next + 1, players}));
    return !!storage?.setItem;
  } catch { return false; }
}
