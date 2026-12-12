// What can be worked on now, and by whom (docs/board/board.yaml).
//
//   node tools/board.mjs            the bulletin, then the split between Codex, Claude and Kyle, one short line a card
//   node tools/board.mjs --full     the same with every title and note in full
//   node tools/board.mjs --json     the same, machine-readable
//   node tools/board.mjs --no-fetch the same without reading the bulletin from GitHub first
//   node tools/board.mjs post <from> <to> "<message>" [days]   put a message on the bulletin
//   node tools/board.mjs trim       take the messages past their end date off the bulletin
//   node tools/board.mjs drop <n> [<n> ...]   take messages off the bulletin by the number printed beside them (the Director's word)
//
// Rules (docs/CODEX_PLAYBOOK.md section 6): a card's `owner` is codex, claude
// or kyle; cards without one are Codex's. Codex starts only codex cards with
// status `ready` whose `needs` are all done. Claude's cards are never started
// by Codex, even when they look ready. `waiting_on: claude | kyle` marks a
// card paused for a review or a go-ahead.
//
// The bulletin holds short messages between Claude, Codex and Kyle that are not
// decisions and run out, such as when Codex next reads the board. It lives on its
// own branch (`bulletin`, one file) so a lane or a cloud session can post without
// a merge and every reader sees it at once. Only messages still in date are shown,
// and each post drops the ones past their end date.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DONE = new Set(['merged', 'integrated', 'released', 'closed', 'spike-complete', 'replaced', 'superseded']);
export const OPEN = new Set(['ready', 'blocked', 'backlog', 'building', 'in-progress', 'active', 'review', 'ready-to-merge']);
export const WORKING = new Set(['building', 'in-progress', 'active', 'review', 'ready-to-merge']);
export const OWNERS = new Set(['codex', 'claude', 'kyle']);

const scalar = value => {
  const text = value.trim();
  if (text.startsWith('"')) { try { return JSON.parse(text); } catch { /* Legacy quoted scalars. */ } }
  return text.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
};
const list = value => value.trim().replace(/^\[|\]$/g, '').split(',').map(scalar).filter(Boolean);

// Cards that finished and left board.yaml are listed one id a line in docs/board/completed.txt (BOARD-SLIM); a `completed: [..]` line in the
// board text itself still counts, so a small board written in a test or by an older tool reads the same.
export const COMPLETED_FILE = 'docs/board/completed.txt';
export const parseCompleted = text => String(text || '').split(/\r?\n/).map(line => line.replace(/#.*$/, '').trim()).filter(Boolean);

// BOARD-ORPHAN-CHECK: every card file in docs/board/cards names a card that is open on the board, or closed in completed.txt; a closed card's file is
// gone. Returns one sentence a fault, naming the card and which kind (a close commit that rewrote board.yaml once dropped a neighbour's entry).
export function orphanCards(fileIds, openIds, closedIds) {
  const open = new Set(openIds), closed = new Set(closedIds), faults = [];
  for (const id of fileIds) {
    if (open.has(id)) continue;
    faults.push(closed.has(id)
      ? `${id}: the card is closed (docs/board/completed.txt) but its file docs/board/cards/${id}.md is still there; delete the file.`
      : `${id}: docs/board/cards/${id}.md has no entry on the board and is not in docs/board/completed.txt; a close commit may have dropped its entry, or it was never added.`);
  }
  return faults;
}

// The real board: board.yaml and completed.txt of a checkout (the one this tool is in unless a root is given).
export function loadBoard(base = fileURLToPath(new URL('..', import.meta.url))) {
  const file = name => new URL(name, pathToFileURL(base.replace(/[\\/]*$/, '/')));
  const done = file(COMPLETED_FILE);
  return parseBoard(readFileSync(file('docs/board/board.yaml'), 'utf8'), {completedText: existsSync(done) ? readFileSync(done, 'utf8') : ''});
}

// The board is a fixed, simple shape: parse only the fields this tool uses.
export function parseBoard(text, {completedText = ''} = {}) {
  const cards = [];
  const completed = new Set([...list(text.match(/^completed: (.*)$/m)?.[1] || '[]'), ...parseCompleted(completedText)]);
  Object.defineProperty(cards, 'completed', {value: completed});
  let card = null;
  for (const line of text.split(/\r?\n/)) {
    const start = line.match(/^  - id: (.+)$/);
    if (start) { card = { id: scalar(start[1]), needs: [], locks: [] }; cards.push(card); continue; }
    const field = card && line.match(/^    ([a-z_]+): (.*)$/);
    if (!field) continue;
    const [, key, value] = field;
    if (key === 'needs' || key === 'locks') card[key] = list(value);
    else if (['title', 'lane', 'status', 'owner', 'claimed_by', 'waiting_on', 'size', 'details'].includes(key)) card[key] = scalar(value);
  }
  return cards;
}

export function ownerOf(card) {
  const owner = String(card.owner || 'codex').toLowerCase();
  return owner.startsWith('claude') ? 'claude' : owner.startsWith('kyle') ? 'kyle' : 'codex';
}

export function workSplit(cards) {
  const byId = new Map(cards.map(card => [card.id, card]));
  // Standing decisions (D1, D2 ...) are approved in SPEC.md and count as done.
  const settled = id => /^D\d+$/.test(id) || cards.completed?.has(id) || DONE.has(byId.get(id)?.status);
  const needsDone = card => card.needs.every(settled);
  const open = cards.filter(card => OPEN.has(card.status));
  const holders = new Map();
  for (const card of open.filter(card => WORKING.has(card.status) && !card.waiting_on)) {
    const locks = card.locks || [];
    if (locks.some(lock => holders.has(lock))) continue;
    for (const lock of locks) holders.set(lock, card.id);
  }
  const lockedBy = card => (card.locks || []).filter(lock => holders.has(lock) && holders.get(lock) !== card.id)
    .map(lock => ({lock, holder: holders.get(lock)}));
  const unlocked = card => lockedBy(card).length === 0;
  const line = card => ({ id: card.id, title: card.title, lane: card.lane, status: card.status,
    claimedBy: card.claimed_by || null, waitingOn: card.waiting_on || null,
    blockedBy: card.needs.filter(id => !settled(id)), locks: card.locks || [], lockedBy: lockedBy(card) });
  const mine = owner => open.filter(card => ownerOf(card) === owner);
  const codex = mine('codex'), claude = mine('claude');
  return {
    codexCanStart: codex.filter(card => card.status === 'ready' && !card.waiting_on && needsDone(card) && unlocked(card)).map(line),
    codexWorking: codex.filter(card => WORKING.has(card.status) && !card.waiting_on && unlocked(card)).map(line),
    codexWaiting: codex.filter(card => card.status === 'ready' && !needsDone(card)).map(line),
    claudeWorking: claude.filter(card => WORKING.has(card.status) && !card.waiting_on && unlocked(card)).map(line),
    claudeNext: claude.filter(card => !WORKING.has(card.status)).map(line),
    waitingOnLocks: open.filter(card => !card.waiting_on && !unlocked(card)).map(line),
    waitingOnClaude: open.filter(card => card.waiting_on === 'claude').map(line),
    waitingOnKyle: open.filter(card => card.waiting_on === 'kyle' || ownerOf(card) === 'kyle').map(line),
  };
}

export const BULLETIN_BRANCH = 'bulletin';
export const BULLETIN_FILE = 'bulletin.md';
export const BULLETIN_DAYS = 7;
// A check-in (a seat saying it is here, or what it is doing) is true for a day, so it lasts one day unless its sender gives a longer one.
export const CHECK_IN_DAYS = 1;
const CHECK_IN = /check-?in/i;
// The seats of docs/roles/README.md post under their own names; everyone else is claude, codex or kyle.
export const BULLETIN_SEATS = ['director', 'integrator', 'look-judge', 'watcher', 'session-keeper'];
export const BULLETIN_PEOPLE = new Set(['claude', 'codex', 'kyle', 'all', ...BULLETIN_SEATS]);
export const BULLETIN_HEAD = [
  '# Bulletin',
  '',
  'Short messages between Claude, Codex and Kyle that are not decisions, each with an end date. `node tools/board.mjs`',
  'shows the ones still in date above the cards. `node tools/board.mjs post <from> <to> "<message>" [days]` adds one',
  '(seven days, or one day when the words say check-in, unless a number from 1 to 30 is given) and drops every message past its end date.',
  'A sender is claude, codex, kyle or a seat (director, integrator, look-judge, watcher, session-keeper). A decision belongs on a',
  'card or in `docs/board/decisions.md`, never here. The repository is public: no keys, addresses, accounts or amounts of',
  'money.',
  '',
  '## Messages',
  '',
  '',
].join('\n');

const MESSAGE = /^- (\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?: [+-]\d{4})?) \| ([a-z-]+) to ([a-z-]+) \| until (\d{4}-\d{2}-\d{2}) \| (.+)$/;
const pad = number => String(number).padStart(2, '0');

// A clock is a moment (`ms`) and the poster's offset from UTC in minutes. The laptop's zone (British Columbia Standard
// Time) is not one Node knows, so Node falls back to UTC-8 there; git reads the zone from the system, so the command
// line takes its clock from `git var GIT_COMMITTER_IDENT`, which ends with the moment in seconds and the offset.
export function clockFromIdent(ident) {
  const match = String(ident).match(/ (\d+) ([+-])(\d{2})(\d{2})\s*$/);
  if (!match) return null;
  return {ms: Number(match[1]) * 1000, offset: (match[2] === '-' ? -1 : 1) * (Number(match[3]) * 60 + Number(match[4]))};
}
const nodeClock = () => ({ms: Date.now(), offset: -new Date().getTimezoneOffset()});
const wall = clock => new Date(clock.ms + clock.offset * 60000);
export const clockDay = clock => { const date = wall(clock); return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`; };
const clockMinute = clock => {
  const date = wall(clock), size = Math.abs(clock.offset);
  return `${clockDay(clock)} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} ${clock.offset < 0 ? '-' : '+'}${pad(Math.floor(size / 60))}${pad(size % 60)}`;
};

export function parseBulletin(text) {
  return String(text || '').split(/\r?\n/).map(line => line.match(MESSAGE)).filter(Boolean)
    .map(([, posted, from, to, until, message]) => ({posted, from, to, until, message}));
}

// A message is in date up to and including its end date.
export const liveMessages = (messages, now = nodeClock()) => messages.filter(row => row.until >= clockDay(now));

const bulletinText = rows => BULLETIN_HEAD + rows.map(row =>
  `- ${row.posted} | ${row.from} to ${row.to} | until ${row.until} | ${row.message}`).join('\n') + (rows.length ? '\n' : '');

// Takes messages off by their number in the list of messages still in date (the number `node tools/board.mjs` prints beside each).
export function dropMessages(text, numbers, now = nodeClock()) {
  const live = liveMessages(parseBulletin(text), now);
  for (const number of numbers) if (!Number.isInteger(number) || number < 1 || number > live.length) throw Error(`There is no message ${number}; the bulletin has ${live.length}.`);
  return bulletinText(live.filter((row, index) => !numbers.includes(index + 1)));
}

export const trimBulletin = (text, now = nodeClock()) => bulletinText(liveMessages(parseBulletin(text), now));

export function addMessage(text, {from, to, message, days, now = nodeClock()}) {
  const sender = String(from || '').toLowerCase(), reader = String(to || '').toLowerCase();
  if (!BULLETIN_PEOPLE.has(sender) || sender === 'all') throw Error('A message is from claude, codex, kyle or a seat (' + BULLETIN_SEATS.join(', ') + ').');
  if (!BULLETIN_PEOPLE.has(reader)) throw Error('A message is to claude, codex, kyle, a seat or all.');
  const words = String(message || '').replace(/\s+/g, ' ').trim();
  if (!words) throw Error('A message needs some words.');
  if (days === undefined) days = CHECK_IN.test(words) ? CHECK_IN_DAYS : BULLETIN_DAYS;
  if (!(Number.isInteger(days) && days >= 1 && days <= 30)) throw Error('A message lasts from 1 to 30 days.');
  const until = {ms: now.ms + days * 86400000, offset: now.offset};
  return bulletinText([...liveMessages(parseBulletin(text), now),
    {posted: clockMinute(now), from: sender, to: reader, until: clockDay(until), message: words}]);
}

// The bulletin branch is read and written with git's own plumbing, so no checkout or worktree changes.
const root = fileURLToPath(new URL('..', import.meta.url));
const remoteRef = `refs/remotes/origin/${BULLETIN_BRANCH}`;
const git = (args, input) => execFileSync('git', args, {cwd: root, encoding: 'utf8', input, windowsHide: true,
  stdio: ['pipe', 'pipe', 'pipe'], timeout: 30000});
const gitClock = () => { try { return clockFromIdent(git(['var', 'GIT_COMMITTER_IDENT'])) || nodeClock(); } catch { return nodeClock(); } };

function fetchBulletin() {
  try { git(['fetch', '-q', 'origin', `+refs/heads/${BULLETIN_BRANCH}:${remoteRef}`]); return true; } catch { return false; }
}
function bulletinHead() {
  try { return git(['rev-parse', '-q', '--verify', remoteRef]).trim() || null; } catch { return null; }
}
function readBulletin() {
  try { return git(['show', `${remoteRef}:${BULLETIN_FILE}`]); } catch { return ''; }
}
function writeBulletin(change, subject) {
  for (let attempt = 1; ; attempt++) {
    fetchBulletin();
    const parent = bulletinHead();
    const next = change(parent ? readBulletin() : '');
    const blob = git(['hash-object', '-w', '--stdin'], next).trim();
    const tree = git(['mktree'], `100644 blob ${blob}\t${BULLETIN_FILE}\n`).trim();
    const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', subject]).trim();
    try {
      git(['push', '-q', 'origin', `${commit}:refs/heads/${BULLETIN_BRANCH}`]);
      git(['update-ref', remoteRef, commit]);
      return commit;
    } catch (error) {
      // Someone else posted first: read their message and post again on top of it.
      if (attempt >= 3) throw error;
    }
  }
}

function printBulletin(messages, reached, full = false) {
  console.log('BULLETIN (messages until their end date; post with: node tools/board.mjs post <from> <to> "<message>" [days])');
  if (!reached) console.log('  (GitHub could not be reached; this is the last copy read on this laptop)');
  if (!messages.length) console.log('  (none)');
  messages.forEach((row, index) => console.log(`  ${String(index + 1).padStart(2)}. ${row.posted}  ${row.from} to ${row.to}, until ${row.until}: ${full ? row.message : shorten(row.message, 90)}`));
}

// One short line a card: the id and the start of the title, cut at a word, with the claim and the needs only in the full view.
const SHORT_TITLE = 64;
const shorten = (text, size) => text.length <= size ? text : text.slice(0, size).replace(/\s+\S*$/, '') + '...';

function print(split, full = false) {
  const section = (heading, items, detail = item => '') => {
    console.log(`\n${heading}`);
    if (!items.length) console.log('  (none)');
    for (const item of items) console.log(`  ${item.id.padEnd(full ? 20 : 30)} ${full ? item.title + detail(item) : shorten(item.title || '', SHORT_TITLE)}`);
  };
  section('CODEX CAN START NOW', split.codexCanStart);
  section('CODEX IN PROGRESS', split.codexWorking, item => item.claimedBy ? `  [${item.claimedBy}]` : '');
  section('CODEX, WAITING ON OTHER CARDS', split.codexWaiting, item => `  (needs ${item.blockedBy.join(', ')})`);
  section('WAITING ON SHARED LOCKS', split.waitingOnLocks, item => `  (${item.lockedBy.map(row => `${row.lock}: ${row.holder}`).join(', ')})`);
  section('CLAUDE IS WORKING ON (do not start)', split.claudeWorking, item => item.claimedBy ? `  [${item.claimedBy}]` : '');
  section('CLAUDE NEXT (do not start)', split.claudeNext, item => item.blockedBy.length ? `  (needs ${item.blockedBy.join(', ')})` : '');
  section('WAITING FOR CLAUDE\'S REVIEW', split.waitingOnClaude);
  section('WAITING FOR KYLE', split.waitingOnKyle);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, from, to, message, days] = process.argv.slice(2);
  if (command === 'post') {
    const commit = writeBulletin(text => addMessage(text, {from, to, message, days: days === undefined ? undefined : Number(days), now: gitClock()}),
      `Bulletin: ${from} to ${to}`);
    console.log(`Posted on the bulletin (${commit.slice(0, 9)}).`);
  } else if (command === 'drop') {
    const numbers = process.argv.slice(3).filter(word => !word.startsWith('--')).map(Number);
    if (!numbers.length) throw Error('drop needs the numbers of the messages: node tools/board.mjs drop 3 5 8');
    const commit = writeBulletin(text => dropMessages(text, numbers, gitClock()), `Bulletin: messages ${numbers.join(', ')} taken off`);
    console.log(`Bulletin: ${numbers.length} message(s) taken off (${commit.slice(0, 9)}).`);
  } else if (command === 'trim') {
    const commit = writeBulletin(text => trimBulletin(text, gitClock()), 'Bulletin: messages past their end date taken off');
    console.log(`Bulletin trimmed (${commit.slice(0, 9)}).`);
  } else {
    const reached = process.argv.includes('--no-fetch') || fetchBulletin() || !bulletinHead();
    const bulletin = liveMessages(parseBulletin(readBulletin()), gitClock());
    const split = workSplit(loadBoard());
    const full = process.argv.includes('--full');
    if (process.argv.includes('--json')) console.log(JSON.stringify({bulletin, ...split}, null, 2));
    else { printBulletin(bulletin, reached, full); print(split, full); if (!full) console.log('\n(one short line a card; node tools/board.mjs --full for every title and note)'); }
  }
}

// CLOUD-REGISTER: the lines of docs/board/cloud.md ("- <CARD> | <branch> | session: <id> | started: <date> | by: <who>"), as plain rows.
export function readCloudRegister(text) {
  const rows = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const m = line.match(/^- ([A-Za-z0-9][A-Za-z0-9._-]*) \| (cloud\/[A-Za-z0-9][A-Za-z0-9._-]*) \| session: ([^|]+?) \| started: (\d{4}-\d{2}-\d{2}) \| by: (.+?)\s*$/);
    if (m) rows.push({card: m[1], branch: m[2], session: m[3], started: m[4], by: m[5]});
  }
  return rows;
}
