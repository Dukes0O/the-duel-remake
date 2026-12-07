// SHOW-LEADERBOARD: the Show Night board that everyone on this laptop shares. This file is the board's rules and nothing
// else: it imports nothing, so the game and the preview server (tools/show-board-plugin.mjs) use the same code. The
// board lives in a file in the saves folder, never inside a career.

export const BOARD_FORMAT = 'the-duel-show-board';
export const BOARD_VERSION = 1;
// The event names bowl-save.js records scores under. tools/test-show-board.mjs keeps this list equal to that one.
export const BOARD_EVENTS = Object.freeze([
  'car-crush', 'freestyle', 'side-by-side', 'last-truck-rolling', 'long-jump', 'high-jump', 'home-run', 'best-trick',
]);
export const ALL_EVENTS = 'all';
export const MAX_NAME = 24;
export const MAX_PLAYERS = 200;
export const MAX_SCORE = 1_000_000_000;

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const whole = value => Number.isSafeInteger(value) && value >= 0 && value <= MAX_SCORE;
const when = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;

export const emptyBoard = () => ({format: BOARD_FORMAT, version: BOARD_VERSION, players: []});

// The name a player typed, tidied the way the game tidies player names.
export const boardName = value => String(typeof value === 'string' ? value : '')
  .replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME).trim();
// The same name in other capitals or spacing is the same player.
export const boardKey = name => boardName(name).normalize('NFKC').toLowerCase().replace(/\s+/g, '');

// A board read from a file or from the server. Rows that cannot be read are left out; a board that is not a board, or
// is from a newer game, is an error so that nothing writes over it.
export function readBoard(value) {
  if (!object(value) || value.format !== BOARD_FORMAT || !Array.isArray(value.players)) {
    throw Object.assign(new Error('This is not a Show Night board.'), {code: 'NOT_A_BOARD'});
  }
  if (value.version !== BOARD_VERSION) {
    throw Object.assign(new Error('This Show Night board is from another version of the game.'), {code: 'OTHER_VERSION'});
  }
  const players = [], seen = new Set();
  for (const row of value.players) {
    const name = boardName(row?.name), key = boardKey(name);
    if (!key || seen.has(key) || !object(row?.events)) continue;
    const events = {};
    for (const [event, entry] of Object.entries(row.events)) {
      if (BOARD_EVENTS.includes(event) && object(entry) && whole(entry.score)) {
        events[event] = {score: entry.score, at: when(entry.at)};
      }
    }
    if (!Object.keys(events).length) continue;
    seen.add(key);
    players.push({name, events});
    if (players.length >= MAX_PLAYERS) break;
  }
  return {format: BOARD_FORMAT, version: BOARD_VERSION, players};
}

// How many players and scores a board holds, to tell whether reading it left anything out.
export function boardSize(value) {
  const rows = Array.isArray(value?.players) ? value.players : [];
  return rows.reduce((total, row) => total + 1 + (object(row?.events) ? Object.keys(row.events).length : 0), 0);
}

// The best score of each event on a player's career, as it is saved (bowl.bestScores).
export function bestsOf(profile) {
  const saved = profile?.bowl?.bestScores, bests = {};
  if (object(saved)) for (const [event, score] of Object.entries(saved)) {
    if (BOARD_EVENTS.includes(event) && whole(score)) bests[event] = score;
  }
  return bests;
}

// One player's bests into the board. Only a higher score replaces a score, so the same message twice changes
// nothing, and a tie keeps whoever set it first. Never changes the board it is given.
export function mergeBests(board, message, at = new Date().toISOString()) {
  const {name, bests} = object(message) ? message : {};
  const shown = boardName(name), key = boardKey(shown);
  if (!key) return {ok: false, changed: false, board, reason: 'A name is needed.'};
  const wanted = Object.entries(object(bests) ? bests : {}).filter(([event, score]) => BOARD_EVENTS.includes(event) && whole(score));
  if (!wanted.length) return {ok: false, changed: false, board, reason: 'There are no scores to add.'};
  const index = board.players.findIndex(row => boardKey(row.name) === key);
  if (index < 0 && board.players.length >= MAX_PLAYERS) return {ok: false, changed: false, board, reason: 'The board is full.'};
  const player = index < 0 ? {name: shown, events: {}} : {...board.players[index], events: {...board.players[index].events}};
  let changed = false;
  for (const [event, score] of wanted) {
    if ((player.events[event]?.score ?? -1) >= score) continue;
    player.events[event] = {score, at};
    changed = true;
  }
  if (!changed) return {ok: true, changed: false, board};
  // The spelling shown is the one the player used last.
  player.name = shown;
  const players = index < 0 ? [...board.players, player] : board.players.map((row, position) => position === index ? player : row);
  return {ok: true, changed: true, board: {...board, players}};
}

// The rows of one event, best first, or of ALL_EVENTS: each player's best of every event added together.
export function rankBoard(board, event) {
  const all = event === ALL_EVENTS;
  if (!all && !BOARD_EVENTS.includes(event)) return [];
  const rows = [];
  for (const player of board.players) {
    const entries = Object.entries(player.events);
    if (all) {
      rows.push({name: player.name, key: boardKey(player.name), score: entries.reduce((sum, [, entry]) => sum + entry.score, 0),
        at: entries.map(([, entry]) => entry.at ?? '').sort().at(-1) ?? '', events: entries.length});
    } else if (player.events[event]) {
      rows.push({name: player.name, key: boardKey(player.name), score: player.events[event].score,
        at: player.events[event].at ?? '', events: 1});
    }
  }
  // A score with no usable time sorts after every dated tie.
  const late = row => row.at || '￿';
  rows.sort((a, b) => b.score - a.score || late(a).localeCompare(late(b)) || a.name.localeCompare(b.name));
  return rows.map((row, index) => ({...row, rank: index + 1}));
}

// Where a player stands on one board: {rank, of, score}, or null when the player is not on it.
export function standing(board, name, event) {
  const rows = rankBoard(board, event), key = boardKey(name);
  const mine = rows.find(row => row.key === key);
  return mine ? {rank: mine.rank, of: rows.length, score: mine.score} : null;
}
