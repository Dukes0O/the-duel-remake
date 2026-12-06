// SHOW-LEADERBOARD: the screen of the Show Night board and the board's lines on the cards after a night or a go. Both
// read the board and never change it; the Bowl's screens and buttons call them.
import {BOWL_EVENT_NAMES, BOARD_LINES as WORDS} from './bowl-lines.js';
import {SAVE_EVENT_IDS} from './bowl-night.js';
import {ALL_EVENTS, boardKey, rankBoard} from '../show-board.js';

// The events a player can set a score in, in the order the Bowl names them.
export const BOARD_TABS = Object.freeze(Object.entries(SAVE_EVENT_IDS).map(([type, id]) => Object.freeze({id, label: BOWL_EVENT_NAMES[type]})));
export const SHOWN_ROWS = 10;

const tabLabel = id => id === ALL_EVENTS ? WORDS.allEvents : BOARD_TABS.find(tab => tab.id === id)?.label ?? id;

// The rows to draw: the first ten and, when the player is further down, a gap and the player's own row.
export function boardRows(board, event, name) {
  const rows = rankBoard(board, event), key = boardKey(name);
  const top = rows.slice(0, SHOWN_ROWS), mine = rows.find(row => row.key === key);
  return {rows, top, mine, below: mine && mine.rank > SHOWN_ROWS ? mine : null};
}

export function boardPanel({board, status, event = ALL_EVENTS, name, escapeHTML}) {
  const {rows, top, mine, below} = boardRows(board, event, name);
  const all = event === ALL_EVENTS;
  const row = entry => `<tr${entry.key === boardKey(name) ? ' class="bowl-board-mine"' : ''}><td>${entry.rank}</td><td>${escapeHTML(entry.name)}${entry.key === boardKey(name) ? ` <b>${WORDS.you}</b>` : ''}</td>${all ? `<td>${WORDS.eventsCount(Math.min(entry.events, BOARD_TABS.length), BOARD_TABS.length)}</td>` : ''}<td>${entry.score.toLocaleString()}</td></tr>`;
  const head = `<tr><th scope="col">${WORDS.rankHeading}</th><th scope="col">${WORDS.playerHeading}</th>${all ? `<th scope="col">${WORDS.eventsHeading}</th>` : ''}<th scope="col">${WORDS.scoreHeading}</th></tr>`;
  const body = rows.length ? top.map(row).join('') + (below ? `<tr class="bowl-board-gap"><td colspan="${all ? 4 : 3}">${WORDS.gap}</td></tr>${row(below)}` : '')
    : `<tr><td colspan="${all ? 4 : 3}">${status === 'loading' ? WORDS.loading : WORDS.empty}</td></tr>`;
  const tabs = [{id: ALL_EVENTS, label: WORDS.allEvents}, ...BOARD_TABS].map(tab =>
    `<button type="button" class="choice${tab.id === event ? ' on' : ''}" data-action="show-board-event" data-event="${tab.id}" aria-pressed="${tab.id === event}">${escapeHTML(tab.label)}</button>`).join('');
  const notes = [all ? WORDS.allNote : '', mine ? WORDS.youAre(mine.rank, rows.length) : WORDS.notOn,
    status === 'memory' || status === 'unavailable' ? WORDS.sessionOnly : '', status === 'error' ? WORDS.behind : '']
    .filter(Boolean).map(line => `<p>${escapeHTML(line)}</p>`).join('');
  return `<section class="bowl-panel bowl-board-panel" role="dialog" aria-modal="true" aria-labelledby="bowl-title"><header><p class="eyebrow">${WORDS.eyebrow}</p><h2 id="bowl-title">${WORDS.title}</h2></header><p>${escapeHTML(WORDS.intro)}</p><div class="bowl-board-events" role="group" aria-label="${escapeHTML(WORDS.title)}">${tabs}</div><table class="bowl-board" aria-label="${escapeHTML(tabLabel(event))}"><thead>${head}</thead><tbody>${body}</tbody></table>${notes}<footer><button type="button" class="primary-action" data-action="show-board-close">${WORDS.closeButton}</button></footer></section>`;
}

// One line for each event the player just set a best in: where that puts the player on the board. `bests` holds the
// events the way the night's settlement names them (carCrush, freestyle and so on).
export function boardStandingLines(showBoard, name, bests = []) {
  if (!showBoard) return [];
  const lines = [];
  for (const type of bests) {
    const id = SAVE_EVENT_IDS[type], place = id && showBoard.standing(name, id);
    if (place) lines.push(WORDS.standing(BOWL_EVENT_NAMES[type] ?? type, place.rank, place.of));
  }
  return lines;
}
