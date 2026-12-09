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
export function boardRows(board, event, name, options) {
  const rows = rankBoard(board, event, options), key = boardKey(name);
  const top = rows.slice(0, SHOWN_ROWS), mine = rows.find(row => row.key === key);
  return {rows, top, mine, below: mine && mine.rank > SHOWN_ROWS ? mine : null};
}

// The small orange bolt beside an insane mode score (BOWL-INSANE-MODE).
const BOLT = `<svg class="bowl-board-bolt" viewBox="0 0 10 14" role="img" aria-label="${WORDS.insaneMark}"><path d="M6 0 0 8h4l-1 6 7-9H6z"/></svg>`;

export function boardPanel({board, status, event = ALL_EVENTS, name, escapeHTML}) {
  const ordinary = boardRows(board, event, name), wild = boardRows(board, event, name, {insane: true});
  const {rows} = ordinary;
  const all = event === ALL_EVENTS;
  const row = (entry, mark = '') => `<tr${entry.key === boardKey(name) ? ' class="bowl-board-mine"' : ''}><td>${entry.rank}</td><td>${escapeHTML(entry.name)}${entry.key === boardKey(name) ? ` <b>${WORDS.you}</b>` : ''}</td>${all ? `<td>${WORDS.eventsCount(Math.min(entry.events, BOARD_TABS.length), BOARD_TABS.length)}</td>` : ''}<td>${mark}${entry.score.toLocaleString()}</td></tr>`;
  const head = `<tr><th scope="col">${WORDS.rankHeading}</th><th scope="col">${WORDS.playerHeading}</th>${all ? `<th scope="col">${WORDS.eventsHeading}</th>` : ''}<th scope="col">${WORDS.scoreHeading}</th></tr>`;
  const lines = ({top, below}, mark = '') => top.map(entry => row(entry, mark)).join('') +
    (below ? `<tr class="bowl-board-gap"><td colspan="${all ? 4 : 3}">${WORDS.gap}</td></tr>${row(below, mark)}` : '');
  const body = rows.length ? lines(ordinary)
    : `<tr><td colspan="${all ? 4 : 3}">${status === 'loading' ? WORDS.loading : wild.rows.length ? WORDS.emptyOrdinary : WORDS.empty}</td></tr>`;
  const table = (label, inner, extra = '') => `<table class="bowl-board${extra}" aria-label="${escapeHTML(label)}"><thead>${head}</thead><tbody>${inner}</tbody></table>`;
  const insane = wild.rows.length
    ? `<h3 class="bowl-board-insane-title">${WORDS.insaneHeading}</h3>${table(`${tabLabel(event)}, ${WORDS.insaneHeading}`, lines(wild, BOLT), ' bowl-board-insane')}` : '';
  const tabs = [{id: ALL_EVENTS, label: WORDS.allEvents}, ...BOARD_TABS].map(tab =>
    `<button type="button" class="choice${tab.id === event ? ' on' : ''}" data-action="show-board-event" data-event="${tab.id}" aria-pressed="${tab.id === event}">${escapeHTML(tab.label)}</button>`).join('');
  const place = ordinary.mine ? WORDS.youAre(ordinary.mine.rank, rows.length)
    : wild.mine ? WORDS.youAreInsane(wild.mine.rank, wild.rows.length) : WORDS.notOn;
  const notes = [all ? WORDS.allNote : '', place,
    status === 'memory' || status === 'unavailable' ? WORDS.sessionOnly : '', status === 'error' ? WORDS.behind : '']
    .filter(Boolean).map(line => `<p>${escapeHTML(line)}</p>`).join('');
  return `<section class="bowl-panel bowl-board-panel" role="dialog" aria-modal="true" aria-labelledby="bowl-title"><header><p class="eyebrow">${WORDS.eyebrow}</p><h2 id="bowl-title">${WORDS.title}</h2></header><p>${escapeHTML(WORDS.intro)}</p><div class="bowl-board-events" role="group" aria-label="${escapeHTML(WORDS.title)}">${tabs}</div>${table(tabLabel(event), body)}${insane}${notes}<footer><button type="button" class="primary-action" data-action="show-board-close">${WORDS.closeButton}</button></footer></section>`;
}

// One line for each event the player just set a best in: where that puts the player on the board. `bests` holds the
// events the way the night's settlement names them (carCrush, freestyle and so on).
export function boardStandingLines(showBoard, name, bests = [], {insane = false} = {}) {
  if (!showBoard) return [];
  const lines = [], say = insane ? WORDS.standingInsane : WORDS.standing;
  for (const type of bests) {
    const id = SAVE_EVENT_IDS[type], place = id && showBoard.standing(name, id, {insane});
    if (place) lines.push(say(BOWL_EVENT_NAMES[type] ?? type, place.rank, place.of));
  }
  return lines;
}
