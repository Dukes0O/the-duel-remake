// SHOW-LEADERBOARD: the game's side of the Show Night board. In the live game on localhost:5174 the board is the file
// the preview server keeps; everywhere else (dev server, QA, the Preview) it lives in memory for the session, so a check
// never writes to a real player's save or to a file. The request is same-origin and nothing leaves the laptop.
import {emptyBoard, mergeBests, readBoard, standing} from './show-board.js';

export const BOARD_URL = '/__duel/show-board';

async function ask(fetchImpl, method, body) {
  const response = await fetchImpl(BOARD_URL, {method, cache: 'no-store', credentials: 'same-origin', redirect: 'error',
    signal: AbortSignal.timeout(30_000),
    ...(body === undefined ? {} : {headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})});
  // An older game server answers anything with its front page, so only its own board counts.
  if (!String(response.headers.get('content-type')).includes('application/json')) return {status: 'unavailable'};
  const answer = await response.json();
  if (!response.ok || !answer?.board) return {status: 'error'};
  return {status: 'ready', board: readBoard(answer.board)};
}

// status: memory (this session only), loading, ready (the file's board), unavailable (this server keeps no board) or
// error (it keeps one but did not answer, so the rows shown may be behind).
export function createShowBoard({live = false, fetchImpl = globalThis.fetch?.bind(globalThis)} = {}) {
  let board = emptyBoard(), status = live ? 'loading' : 'memory', version = 0, turn = Promise.resolve();
  const listeners = new Set();
  // A board that reads the same as the one shown changes nothing, so a screen is not redrawn for nothing.
  const set = (next, nextStatus) => {
    if (nextStatus === status && (next === board || JSON.stringify(next) === JSON.stringify(board))) return;
    board = next; status = nextStatus; version++;
    listeners.forEach(run => run());
  };
  const inTurn = work => {
    const result = turn.then(work, work);
    turn = result.catch(() => {});
    return result;
  };
  // Without a file the session's own board still works, from what this page sends it.
  const local = message => set(mergeBests(board, message).board, status);

  async function refresh() {
    if (!live) return false;
    return inTurn(async () => {
      try {
        const answer = await ask(fetchImpl, 'GET');
        set(answer.board ?? board, answer.status);
        return answer.status === 'ready';
      } catch { set(board, 'error'); return false; }
    });
  }

  // The player's whole set of bests goes in each time, so a message that was lost is made up by the next one.
  async function submit(name, bests, insane) {
    const message = {name, bests, ...(insane && Object.keys(insane).length ? {insane} : {})};
    if (!live) { local(message); return true; }
    return inTurn(async () => {
      try {
        const answer = await ask(fetchImpl, 'PUT', message);
        if (answer.status === 'ready') { set(answer.board, 'ready'); return true; }
        local(message);
        set(board, answer.status);
      } catch { local(message); set(board, 'error'); }
      return false;
    });
  }

  // Opening the board: the player's bests go in (registering a player who has records but no row), or the board is read.
  const sync = (name, bests, insane) => Object.keys(bests ?? {}).length || Object.keys(insane ?? {}).length
    ? submit(name, bests, insane) : refresh();

  return {
    get board() { return board; },
    get status() { return status; },
    get version() { return version; },
    refresh, submit, sync,
    standing: (name, event, options) => standing(board, name, event, options),
    onChange(run) { listeners.add(run); return () => listeners.delete(run); },
  };
}
