// The factory's status as one JSON document (FACTORY-STATUS-FEED, the Duel half).
//
//   node tools/factory-status.mjs                 print the document on standard output
//   node tools/factory-status.mjs --integration origin/integration/wasteland --now 2026-12-09T20:00:00-07:00
//
// It reads and never writes: the board, the staff roster, the run log, the feature switches, the bulletin and the
// hand-back branches' change notes (git inspection only, with GIT_OPTIONAL_LOCKS=0, as build-status.mjs does). It does
// not fetch: the reader that runs it refreshes the remote branches first when it wants them fresh. Its output never
// goes into the repository, which is public. A part it cannot read becomes a plain sentence in `problems`, never a crash.
//
// Options for a test or another checkout: --root <folder> (the repository to read, default this one), --bulletin <file>
// (the bulletin text, default the `bulletin` branch), --integration <ref>, --now <ISO moment with its zone>.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OPEN, WORKING, clockFromIdent, liveMessages, ownerOf, parseBoard, parseBulletin, workSplit } from './board.mjs';

const BRANCH_PATTERNS = ['refs/remotes/origin/lane', 'refs/remotes/origin/codex', 'refs/remotes/origin/cloud',
  'refs/heads/lane', 'refs/heads/codex', 'refs/heads/cloud'];
const clip = (text, size = 240) => { const words = String(text || '').replace(/\s+/g, ' ').trim(); return words.length > size ? words.slice(0, size - 1) + '…' : words; };

function options(argv) {
  const found = {};
  for (let index = 0; index < argv.length; index++) {
    const key = argv[index];
    if (['--root', '--bulletin', '--integration', '--now'].includes(key)) found[key.slice(2)] = argv[++index];
  }
  return found;
}

export async function collectStatus({ root, bulletinFile, integration, now: nowText } = {}) {
  root ||= fileURLToPath(new URL('..', import.meta.url));
  const problems = [];
  const git = (args, soft = true) => {
    try {
      return execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 20000,
        stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
    } catch (error) { if (!soft) throw error; return null; }
  };
  // The same read-only git call, asynchronous, so the many branches are looked at together.
  const gitLater = args => new Promise(resolve => execFile('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 20000,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' }, maxBuffer: 8 * 1024 * 1024 }, (error, out) => resolve(error ? null : out)));
  const read = path => { try { return readFileSync(join(root, path), 'utf8'); } catch { problems.push(`${path} could not be read.`); return ''; } };

  const clock = (() => {
    if (nowText) {
      const ms = Date.parse(nowText), zone = String(nowText).match(/([+-])(\d{2}):?(\d{2})$/);
      return { ms, offset: zone ? (zone[1] === '-' ? -1 : 1) * (Number(zone[2]) * 60 + Number(zone[3])) : 0 };
    }
    return clockFromIdent(git(['var', 'GIT_COMMITTER_IDENT']) || '') || { ms: Date.now(), offset: -new Date().getTimezoneOffset() };
  })();
  const generated_at = new Date(clock.ms).toISOString();

  integration ||= ['refs/remotes/origin/integration/wasteland', 'refs/heads/integration/wasteland', 'HEAD']
    .find(ref => git(['rev-parse', '--verify', '-q', ref]) !== null);
  const boardText = read('docs/board/board.yaml');
  const cards = parseBoard(boardText, {completedText: existsSync(join(root, 'docs/board/completed.txt')) ? read('docs/board/completed.txt') : ''});
  const flags = new Map(), models = new Map();
  { let id = null;
    for (const line of boardText.split(/\r?\n/)) {
      const start = line.match(/^  - id: (.+)$/);
      if (start) { id = start[1].trim().replace(/^"|"$/g, ''); continue; }
      const field = id && line.match(/^    (flag|model): "?([^"]*)"?\s*$/);
      if (field) (field[1] === 'flag' ? flags : models).set(id, field[2]);
    } }

  // The bulletin: from a file when one is given, else the `bulletin` branch as this checkout last saw it.
  let bulletinText = '';
  if (bulletinFile) { try { bulletinText = readFileSync(bulletinFile, 'utf8'); } catch { problems.push('The bulletin file could not be read.'); } }
  else {
    bulletinText = git(['show', 'refs/remotes/origin/bulletin:bulletin.md']) ?? git(['show', 'refs/heads/bulletin:bulletin.md']) ?? '';
    if (!bulletinText) problems.push('The bulletin branch is not in this checkout; fetch it to see the bulletin.');
  }
  const allMessages = parseBulletin(bulletinText);
  const notices = liveMessages(allMessages, clock);
  const postedMs = row => Date.parse(row.posted.replace(' ', 'T').replace(/ ([+-])(\d{2})(\d{2})$/, '$1$2:$3'));

  // The staff table on docs/roles/README.md, each seat with its newest check-in on the bulletin.
  const staff = [];
  for (const line of read('docs/roles/README.md').split(/\r?\n/)) {
    const cells = line.match(/^\|(.+)\|\s*$/)?.[1].split('|').map(cell => cell.trim());
    if (!cells || cells.length < 5 || /^(Role|-+)\b/.test(cells[0]) || /^-+$/.test(cells[0])) continue;
    const [role, seatText, who, model, sheet] = cells;
    const seat = /^[A-Z][a-z]+$/.test(seatText) ? seatText : null;
    const mine = seat ? allMessages.filter(row => new RegExp(`\\b${seat}\\b`).test(row.message.slice(0, 90))) : [];
    const checkIns = mine.filter(row => /check-in/i.test(row.message));
    const latest = (checkIns.length ? checkIns : mine).sort((a, b) => postedMs(b) - postedMs(a))[0];
    staff.push({ role, seat_name: seat, seat_text: seat ? null : seatText, who, model, sheet: sheet.replace(/^\[([^\]]+)\].*$/, '$1'),
      latest_check_in: latest ? { posted: latest.posted, message: clip(latest.message) } : null });
  }

  // Every hand-back branch: its newest commit, and the Status line of its change note.
  const branches = new Map();
  const listing = git(['for-each-ref', '--format=%(refname)\t%(committerdate:iso-strict)', ...BRANCH_PATTERNS]) || '';
  for (const row of listing.split('\n').filter(Boolean)) {
    const [ref, at] = row.split('\t');
    const name = ref.replace(/^refs\/(remotes\/origin|heads)\//, '');
    if (!branches.has(name) || ref.startsWith('refs/remotes/')) branches.set(name, { ref, at });
  }
  const noteStatus = (ref, card) => {
    const text = git(['show', `${ref}:docs/changes/${card}.md`]);
    const line = text?.split(/\r?\n/).find(row => /^Status:/i.test(row));
    return line ? clip(line, 120) : null;
  };
  const isReady = status => /^Status:\s*ready to merge/i.test(status || '');

  // The newest batch the run log reports published: its closing lines carry "(batch N)".
  const closed = [];
  for (const line of read('docs/board/run-log.md').split(/\r?\n/)) {
    const match = line.match(/^- (\d+ \w+ \d{4}), (\d{1,2}:\d{2}): (\S+) closed \(batch (\d+)\)/);
    if (match) closed.push({ day: match[1], time: match[2], id: match[3], batch: Number(match[4]) });
  }
  const newest = Math.max(0, ...closed.map(row => row.batch));
  const inBatch = closed.filter(row => row.batch === newest);
  const last_batch = newest ? { batch: newest, last_closed_at: `${inBatch.at(-1).day}, ${inBatch.at(-1).time}`, cards: inBatch.map(row => row.id) } : null;
  if (!last_batch) problems.push('The run log reports no published batch.');

  // Branches that say "ready to merge" and are not yet in integration. A change note that a branch only inherited from the
  // branch it was cut from counts for the branch that carries the card's own name, or else for the newest to touch it.
  const unmerged = new Set();
  const ready = [];
  const closedCards = new Set([...(cards.completed || []), ...cards.filter(card => !OPEN.has(card.status)).map(card => card.id), ...closed.map(row => row.id)]);
  if (integration) {
    const open = git(['for-each-ref', `--no-merged=${integration}`, '--format=%(refname)', ...BRANCH_PATTERNS]) || '';
    const names = new Map();
    for (const ref of open.split('\n').filter(Boolean)) {
      const name = ref.replace(/^refs\/(remotes\/origin|heads)\//, '');
      unmerged.add(name);
      if (!names.has(name) || ref.startsWith('refs/remotes/')) names.set(name, ref);
    }
    const found = [];
    for (let at = 0; at < names.size; at += 16) {
      const group = [...names].slice(at, at + 16);
      found.push(...(await Promise.all(group.map(async ([name, ref]) => {
        const files = ((await gitLater(['diff', '--name-only', `${integration}...${ref}`, '--', 'docs/changes'])) || '').split('\n')
          .filter(file => /^docs\/changes\/[^/]+\.md$/.test(file));
        return Promise.all(files.map(async file => {
          const card = file.replace(/^docs\/changes\/|\.md$/g, '');
          const text = await gitLater(['show', `${ref}:${file}`]);
          const status_line = text?.split(/\r?\n/).find(row => /^Status:/i.test(row));
          return { card, branch: name, ref, file, touched: 0, own: name.endsWith(`/${card}`), last_commit_at: branches.get(name)?.at || null,
            status_line: status_line ? clip(status_line, 120) : null };
        }));
      }))).flat());
    }
    // Only a card carried by several branches, none of them its own, needs to know which branch touched its note last.
    const carriers = new Map();
    for (const row of found) carriers.set(row.card, (carriers.get(row.card) || 0) + 1);
    await Promise.all(found.filter(row => carriers.get(row.card) > 1 && !row.own).map(async row => {
      row.touched = Number((await gitLater(['log', '-1', '--format=%ct', row.ref, '--', row.file]))?.trim() || 0);
    }));
    const best = new Map();
    for (const row of found) {
      const kept = best.get(row.card);
      const better = !kept || (row.own && !kept.own) || (row.own === kept.own && (row.touched > kept.touched ||
        (row.touched === kept.touched && String(row.last_commit_at) > String(kept.last_commit_at))));
      if (better) best.set(row.card, row);
    }
    for (const row of best.values()) {
      if (isReady(row.status_line) && !closedCards.has(row.card)) ready.push({ card: row.card, branch: row.branch, last_commit_at: row.last_commit_at, status_line: row.status_line });
    }
  } else problems.push('No integration branch was found, so the merge queue is empty.');
  ready.sort((a, b) => String(a.last_commit_at).localeCompare(String(b.last_commit_at)));

  const lines = cards.filter(card => WORKING.has(card.status)).map(card => {
    const named = String(card.claimed_by || '').match(/\b(?:lane|codex|cloud)\/[A-Za-z0-9._\/-]+/)?.[0]?.replace(/[.,;)]+$/, '');
    const branch = [named, `lane/${card.id}`, `codex/${card.id}`, `cloud/${card.id}`].find(name => name && branches.has(name)) || named || null;
    const info = branch && branches.get(branch);
    const status_line = info ? noteStatus(info.ref, card.id) : null;
    return { id: card.id, title: card.title, owner: ownerOf(card), model: models.get(card.id) || null, lane: card.lane || null,
      status: card.status, claimed_by: clip(card.claimed_by || '', 200) || null, waiting_on: card.waiting_on || null,
      branch, last_commit_at: info?.at || null, status_line, ready: isReady(status_line) && !!branch && unmerged.has(branch) };
  });

  const split = workSplit(cards);
  const waiting_on_kyle = {
    cards: split.waitingOnKyle.map(card => ({ id: card.id, title: card.title, status: card.status, claimed_by: clip(card.claimedBy || '', 200) || null })),
    messages: notices.filter(row => row.to === 'kyle').map(row => ({ posted: row.posted, until: row.until, message: clip(row.message, 400) })),
  };

  const switches = new Map();
  for (const match of read('src/feature-flags.js').matchAll(/(?:^|[\s,{])['"]?([a-z0-9-]+)['"]?\s*:\s*'([a-z]+)'/g)) switches.set(match[1], match[2]);
  const five_nights = cards.filter(card => OPEN.has(card.status) && card.locks.some(lock => lock.startsWith('story-'))).map(card => {
    const flag = flags.get(card.id) || null;
    return { id: card.id, title: card.title, status: card.status, owner: ownerOf(card), locks: card.locks, switch: flag,
      switch_state: flag ? switches.get(flag) ?? null : null };
  });

  return { generated_at, staff, lines, merge_queue: { ready, last_batch }, waiting_on_kyle, five_nights,
    notices: notices.map(row => ({ posted: row.posted, from: row.from, to: row.to, until: row.until, message: clip(row.message, 400) })), problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const given = options(process.argv.slice(2));
  const root = given.root;
  if (root && !existsSync(root)) { console.log(JSON.stringify({ generated_at: new Date().toISOString(), problems: ['The folder to read does not exist.'] }, null, 2)); process.exit(1); }
  console.log(JSON.stringify(await collectStatus({ root, bulletinFile: given.bulletin, integration: given.integration, now: given.now }), null, 2));
}
