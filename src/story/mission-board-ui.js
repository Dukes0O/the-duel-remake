import {renderControlText} from '../controls-help.js';
import {missionSkull, noteStock} from './mission-board-look.js';
import {missionBriefing} from './mission-board-briefing.js';
import {savedLedger} from './ledger-save.js';
import {savedOpenRecord} from '../world/open/open-save.js';
import {EXILE_REFUSAL, tinTownGateShut} from '../world/open/tin-town-exile.js';
import {tinTownChapterUsesGate} from '../world/tin-town-exile-places.js';
import {savedMissionBoard, missionBoardWritable, writeMissionBoard} from './mission-board-save.js';
import {BOARD_CUES, BOARD_THIN, missionNoteWords, changeMissionNote, missionBoardList, missionNote, refreshMissionBoard} from './mission-board.js';

export function missionFacts(profile, flags) {
  return {gate: profile?.wasteland?.discoveredGate === true, storyChoices: flags?.enabled('story-choices') === true,
    homeGround: flags?.enabled('home-ground') === true, ironLine: flags?.enabled('iron-line') === true,
    featureFlags: flags, ledger: savedLedger(profile), open: savedOpenRecord(profile)};
}
export function boardForYard(profile, flags) {
  if (flags?.enabled('mission-board') !== true || !missionBoardWritable(profile)) return null;
  return refreshMissionBoard(savedMissionBoard(profile), missionFacts(profile, flags));
}
export function missionBoardMarkup(profile, flags, escapeHTML, promptOptions = {}) {
  const board = boardForYard(profile, flags);
  if (!board) return '<article><h3>The board in Tin Town</h3><p>This board needs a newer game.</p></article>';
  const facts = missionFacts(profile, flags);
  const actionButton = (action, words, id = '') =>
    `<button type="button" data-action="${action}"${id ? ` data-note="${id}"` : ''}>${words}</button>`;
  const section = (status, title) => {
    const rows = missionBoardList(board, status);
    if (!rows.length) return '';
    const cards = rows.map(row => {
      const fresh = !board.entries[row.id].seen ? ' \u00b7 New pin' : '';
      const lines = [...missionNoteWords(row), ...missionBriefing(row, facts)];
      const pick = status === 'filed' ? '' : status === 'carried'
        ? actionButton('mission-board-return', 'Put this note back', row.id)
        : actionButton('mission-board-take', 'Take this note', row.id);
      const blocked = tinTownGateShut(facts.open, flags) && tinTownChapterUsesGate(row.action);
      const start = blocked ? '<p>' + EXILE_REFUSAL + '</p>' : status === 'pinned' ? '' : actionButton(row.action,
        row.id === 'memories' ? 'Read what people remember' : 'Go to this work');
      // MISSION-BOARD-READ (Kyle, 2 December 2026): a slip shows its title, its one sentence, its danger and its time.
      // Opening the slip shows the whole note, each fact with its label in bold.
      const skulls = '<span class="mission-danger">' + missionSkull.repeat(row.danger) + '</span>';
      const whole = lines.map(raw => {
        const line = renderControlText(raw, promptOptions);
        const label = /^([A-Z][A-Za-z ]{2,22}:) (.+)$/s.exec(line) ?? /^(.{2,24}?) (asks, .+)$/s.exec(line);
        const words = label ? `<b>${escapeHTML(label[1])}</b> ${escapeHTML(label[2])}` : escapeHTML(line);
        return `<p>${words}${line.startsWith('Danger:') ? ' ' + skulls : ''}</p>`;
      }).join('');
      return `<article data-mission-note="${row.id}" class="stock-${noteStock(row.id)}"><details>` +
        `<summary><strong class="mission-note-title">${escapeHTML(row.title)}${fresh}</strong>` +
        `<span class="mission-note-what">${escapeHTML(row.what)}</span>` +
        `<span class="mission-note-foot">${skulls}<span>${escapeHTML(row.duration.replace(/\.$/, ''))}</span>` +
        `<span class="mission-note-more">Read the note</span></span></summary>${whole}</details>` + pick + start + '</article>';
    }).join('');
    return `<section><h4>${title}</h4>${cards}</section>`;
  };
  const notices = board.notices.map(line => `<p role="status">${escapeHTML(line)}</p>`).join('');
  const dismiss = board.notices.length ? actionButton('mission-board-clear', 'I have read this news.') : '';
  const thin = missionBoardList(board, 'pinned').length < 6 ? `<p>${BOARD_THIN}</p>` : '';
  return '<article class="yard-home-intro" data-mission-board><h3>The board in Tin Town</h3>' +
    section('carried', 'In your pocket') + section('pinned', 'Pinned on the board') + notices + dismiss + thin +
    section('filed', 'Filed notes you can read again') + '</article>';
}

// A user action owns writes. Rendering the Yard never creates a save.
export function useYardMissionBoard(app, operation = 'read', id) {
  const flags = app._switches();
  if (!app.isYardHomeActive() || flags.enabled('mission-board') !== true || !app.wastelandUnlocked()) return false;
  app._refreshPlayer();
  const previous = savedMissionBoard(app.profile);
  let board = boardForYard(app.profile, flags);
  if (!board) return false;
  let cue = null;
  app.missionBoardReply = '';
  if (operation === 'take' || operation === 'return') {
    board = changeMissionNote(board, id, operation);
    if (!board) return false;
    cue = operation === 'take' ? BOARD_CUES.take : BOARD_CUES.pin;
  } else if (operation === 'clear') {
    board.notices = [];
  } else if (operation === 'read') {
    for (const [id, entry] of Object.entries(board.entries))
      if (entry.status === 'pinned' && previous?.entries[id]?.status === 'pinned') entry.seen = true;
  } else return false;
  const result = writeMissionBoard(app.profile, board);
  if (!result.ok) return false;
  const before = app.profile, playersBefore = app.players, playerBefore = app.player;
  app.profile = result.profile;
  if (!app._saveProfile()) { app.profile = before; app.players = playersBefore; app.player = playerBefore; return false; }
  if (operation === 'take') app.missionBoardReply = `${missionNote(id).asker} has heard that you took the note.`;
  if (cue) app.duel.emit({arenaTell: {id: 'mission-board/' + operation, cue, seconds: 0}});
  return true;
}
