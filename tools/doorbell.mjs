// WATCHER-DOORBELL (Kyle, 11 December 2026): a script does the watching, and a Claude session is woken only when there is something to act on.
//
//   node tools/doorbell.mjs watch [--once] [--every <seconds>]   plain loop, no Claude in it: every 2 minutes it looks for what the Watcher looks for
//                                                                (a Codex lane that ended, a branch with a new push, a change note newly
//                                                                "ready to merge", a question file, a booking starting within 2 minutes, a
//                                                                lapsed booking, a free gap) and appends each new finding once to the doorbell file
//   node tools/doorbell.mjs wait [--max <minutes>]               blocks until there is an unread line, or the next booking is 2 minutes away, then
//                                                                prints the unread lines and exits (the Director runs it in the background)
//   node tools/doorbell.mjs ring <kind> <words...>               appends one line at once (run-lane.ps1 rings when a Codex lane exits)
//   node tools/doorbell.mjs read                                 prints the unread lines and marks them read
//
// The file is ~/.duel-laptop/doorbell.jsonl (DOORBELL_DIR overrides the folder, for the test): one JSON object a line, {at, key, kind, text}. A key goes
// into the file once, so nothing rings twice; what nobody has read yet stays until it is read, so a restart loses nothing. The decisions are in
// `collect`, which takes what it looks at as plain values so the test can fake a lane log, a push and a booking.
import {appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {clock, readState, sweepAndStop} from './laptop-turn.mjs';
import {bookingSession, cloudStill, idleGap, lapsedBookings, readCloudRegister, readyNotMerged} from './watcher-checks.mjs';

const MIN = 60000;
export const WATCH_SECONDS = 120;
export const BOOKING_RING_MINUTES = 2;
export const LAPSED_HOURS = 12;
export const RECENT_DAYS = 3;   // a branch older than this is not reported as waiting to merge: the first look would list every old branch
export const doorbellDir = () => process.env.DOORBELL_DIR || join(homedir(), '.duel-laptop');
const files = (dir = doorbellDir()) => ({bell: join(dir, 'doorbell.jsonl'), cursor: join(dir, 'doorbell.cursor'), pid: join(dir, 'doorbell-watch.pid'), seen: join(dir, 'doorbell-seen.json')});

// The Watcher's line-to-session list (outside the repo); nothing when it is not there.
export function knownSessions(file = join(homedir(), '.claude', 'scheduled-tasks', 'duel-alarm-clock', 'lines.json')) {
  try { const lines = JSON.parse(readFileSync(file, 'utf8')); return lines.lines ?? lines; } catch { return {}; }
}

export function readLines(dir = doorbellDir()) {
  const {bell} = files(dir);
  if (!existsSync(bell)) return [];
  return readFileSync(bell, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
}

// Appends the findings whose key the file does not hold yet. Returns the lines written.
export function ring(findings, {dir = doorbellDir(), now = Date.now()} = {}) {
  mkdirSync(dir, {recursive: true});
  const {bell} = files(dir), known = new Set(readLines(dir).map(line => line.key)), written = [];
  for (const item of findings) {
    if (!item?.key || known.has(item.key)) continue;
    known.add(item.key);
    const line = {at: now, key: item.key, kind: item.kind ?? 'note', text: item.text};
    appendFileSync(bell, JSON.stringify(line) + '\n');
    written.push(line);
  }
  return written;
}

// The lines nobody has read; reading marks them read (the cursor is how many lines have been handed out).
export function unread({dir = doorbellDir(), mark = false} = {}) {
  const {cursor} = files(dir), lines = readLines(dir);
  let done = 0; try { done = Number(readFileSync(cursor, 'utf8')) || 0; } catch { /* none read yet */ }
  const fresh = lines.slice(done);
  if (mark && fresh.length) writeFileSync(cursor, String(lines.length));
  return fresh;
}

// A question file counts only when the branch added or changed it: its blob differs from the merge base's and from integration's. A file a branch still
// carries unchanged from the merge base, which integration has since deleted or answered, is stale (lane/CAR-RECIPE rang four such on 11 December).
export const questionIsNew = ({blob, base, integration}) => Boolean(blob) && blob !== base && blob !== integration;

// What there is to ring about, from what `look` reports:
//   schedule   the laptop-turn schedule              lanes      [{name, last}]   the last line of each Codex lane log ("exit N" = ended)
//   pushes     [{branch, sha}]                       previousTips  {branch: sha}  the tips at the last look (empty on the first look: nothing is news)
//   ready      [{branch, card, sha, status, tipAt, merged, fresh}]  the change notes' status lines; `fresh` is a tip that is new since the last look
//   questions  [{branch, file, sha}]                 an unanswered question file a branch adds
//   cloud      [{card, branch, sha, tipAt, status}]  the registered cloud branches (docs/board/cloud.md) that exist, with their change note's status
export function collect(look) {
  const {schedule = {}, lanes = [], pushes = [], previousTips = {}, ready = [], questions = [], cloud = [], sessions = {}, director = 'the director', now = Date.now()} = look;
  const found = [];
  for (const lane of lanes) if (/^exit -?\d+/.test(lane.last ?? ''))
    found.push({kind: 'lane-ended', key: `lane:${lane.name}:${lane.last}`, text: `The Codex lane ${lane.name} has ended (${lane.last}). Its last message is in .evidence/codex-briefs/${lane.name}-last.md.`});
  for (const push of pushes) if (previousTips[push.branch] && previousTips[push.branch] !== push.sha)
    found.push({kind: 'push', key: `push:${push.branch}:${push.sha}`, text: `${push.branch} has a new push (${push.sha.slice(0, 9)}).`});
  for (const row of ready) if (row.fresh && !row.merged && /^ready/i.test(row.status ?? ''))
    found.push({kind: 'ready', key: `ready:${row.branch}:${row.sha}`, text: `${row.card} on ${row.branch} (${row.sha.slice(0, 9)}) says Status: ready to merge.`});
  for (const q of questions)
    found.push({kind: 'question', key: `question:${q.file}:${q.sha}`, text: `${q.branch} asks a question in ${q.file}. Read it with: git show origin/${q.branch}:${q.file}`});
  for (const row of schedule.requests ?? []) {
    if (row.status !== 'approved' || row.at - now > BOOKING_RING_MINUTES * MIN || now > row.at + 20 * MIN) continue;
    const to = bookingSession(row, sessions);
    found.push({kind: 'booking', key: `booking:${row.n}:${row.at}`, text: `Booking ${row.n} (${row.who}, ${row.job}) starts within ${BOOKING_RING_MINUTES} minutes. ` +
      (to ? `Wake ${to}: it runs \`node tools/laptop-turn.mjs wait ${row.who} --booking ${row.n}\` in the background.` : `No session is known for ${row.who}.`)});
  }
  const recent = {...schedule, requests: (schedule.requests ?? []).filter(row => row.status !== 'lapsed' || now - row.at < LAPSED_HOURS * 3600000)};   // an old lapse is history, not news
  for (const item of lapsedBookings(recent, {sessions, director})) found.push({kind: 'lapsed', key: item.key, text: item.text});
  for (const item of readyNotMerged(ready.filter(row => now - row.tipAt < RECENT_DAYS * 86400000), schedule, {now, director})) found.push({kind: 'ready-late', key: item.key, text: item.text});
  for (const item of cloudStill(cloud, {now, director})) found.push({kind: 'cloud-still', key: item.key, text: item.text});
  const idle = idleGap(schedule, {now, director, sessions});
  if (idle) found.push({kind: 'idle', key: idle.key, text: idle.text});
  return found;
}

const sleep = ms => new Promise(done => setTimeout(done, ms));

// Blocks until there is an unread line or a booking is within BOOKING_RING_MINUTES (then its line is written), prints and marks them read.
// `maxMs` ends the wait with nothing; `poll` is the pause between looks.
export async function wait({dir = doorbellDir(), now = () => Date.now(), poll = 2000, maxMs = Infinity, schedule = () => readState(), sessions = knownSessions()} = {}) {
  const started = now();
  for (;;) {
    let fresh = unread({dir, mark: true});
    if (!fresh.length) {
      ring(collect({schedule: schedule(), sessions, now: now()}).filter(item => item.kind === 'booking'), {dir, now: now()});
      fresh = unread({dir, mark: true});
    }
    if (fresh.length) return fresh;
    if (now() - started >= maxMs) return [];
    await sleep(poll);
  }
}

// ---- the real look, for `watch` ---------------------------------------------------------------------------------------------------
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', ['-C', repoRoot, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024}).trim();
const tryGit = (...args) => { try { return git(...args); } catch { return null; } };
const INTEGRATION = 'origin/integration/wasteland';

export function lookNow({dir = doorbellDir(), now = Date.now(), sessions = knownSessions(), director} = {}) {
  const tips = {};
  for (const row of (tryGit('ls-remote', '--heads', 'origin', 'codex/*', 'lane/*', 'cloud/*') ?? '').split('\n').filter(Boolean)) {
    const [sha, ref] = row.split(/\s+/); tips[ref.replace('refs/heads/', '')] = sha;
  }
  const {seen} = files(dir);
  let previousTips = {}; try { previousTips = JSON.parse(readFileSync(seen, 'utf8')); } catch { /* the first look: no push is news */ }
  const first = !Object.keys(previousTips).length;
  const changed = Object.keys(tips).filter(branch => tips[branch] !== previousTips[branch]);
  if (changed.length) tryGit('fetch', '--quiet', 'origin', ...changed.map(branch => `+refs/heads/${branch}:refs/remotes/origin/${branch}`));
  const ready = [], questions = [];
  for (const [branch, sha] of Object.entries(tips)) {
    const card = branch.split('/').slice(1).join('/'), ref = `origin/${branch}`;
    const status = (tryGit('show', `${ref}:docs/changes/${card}.md`)?.match(/^Status:\s*(.+)$/m)?.[1] ?? '').trim();
    if (/^ready/i.test(status)) ready.push({branch, card, sha, status, fresh: !first && changed.includes(branch), tipAt: Number(tryGit('log', '-1', '--format=%ct', ref) ?? 0) * 1000,
      merged: tryGit('merge-base', '--is-ancestor', ref, INTEGRATION) !== null});
    if (first || !changed.includes(branch)) continue;
    for (const file of (tryGit('ls-tree', '-r', '--name-only', ref, 'docs/board/questions/') ?? '').split('\n').filter(Boolean)) {
      const blob = tryGit('rev-parse', `${ref}:${file}`), base = tryGit('merge-base', ref, INTEGRATION);
      if (questionIsNew({blob, base: base && tryGit('rev-parse', `${base}:${file}`), integration: tryGit('rev-parse', `${INTEGRATION}:${file}`)})
        && !/answered/i.test((tryGit('show', `${ref}:${file}`) ?? '').split('\n')[0]))
        questions.push({branch, file, sha: blob});
    }
  }
  // CLOUD-REGISTER: the registered cloud branches that exist (their tips are in `tips`: the look lists cloud/* heads).
  const cloud = [];
  try {
    for (const row of readCloudRegister(readFileSync(join(repoRoot, 'docs', 'board', 'cloud.md'), 'utf8'))) {
      const sha = tips[row.branch]; if (!sha) continue;
      const ref = `origin/${row.branch}`;
      // The age is the tip commit's own date (not the push time). A branch whose local copy is not the remote tip (a fetch that failed) has no age to judge.
      if (tryGit('rev-parse', ref) !== sha) continue;
      const tipAt = Number(tryGit('log', '-1', '--format=%ct', ref) ?? 0) * 1000;
      if (!tipAt) continue;
      cloud.push({card: row.card, branch: row.branch, sha, tipAt,
        status: (tryGit('show', `${ref}:docs/changes/${row.card}.md`)?.match(/^Status:\s*(.+)$/m)?.[1] ?? '').trim()});
    }
  } catch { /* no register here: nothing to watch */ }
  const briefs = join(repoRoot, '.evidence', 'codex-briefs'), lanes = [];
  for (const name of existsSync(briefs) ? readdirSync(briefs) : []) {
    const m = name.match(/^(.+)-log\.txt$/);
    if (!m || first || now - statSync(join(briefs, name)).mtimeMs > 86400000) continue;
    lanes.push({name: m[1], last: readFileSync(join(briefs, name), 'utf8').trimEnd().split('\n').pop() ?? ''});
  }
  mkdirSync(dir, {recursive: true}); writeFileSync(seen, JSON.stringify(tips));
  return {schedule: readState(), lanes, pushes: Object.entries(tips).map(([branch, sha]) => ({branch, sha})), previousTips: first ? tips : previousTips,
    ready, questions, cloud, sessions, director, now};
}

// The laptop-turn sweep with stopping on (what `laptop-turn status` does), made on each pass of `watch`: a job still running when a closed window
// starts is stopped by its own process id within one pass, and the Director hears of it once. Returns the findings to ring.
export async function stopPass({sweep = sweepAndStop, now = Date.now()} = {}) {
  const result = await sweep();
  const stopped = (result.stopped ?? []).filter(row => now - row.at < 60 * MIN).map(row => ({kind: 'job-stopped', key: `stopped:${row.who}:${row.pid}:${row.at}`,
    text: `${row.who}'s job (process ${row.pid}) was stopped at ${clock(row.at)} because a closed window started (${row.reason}); it reruns after ${clock(row.to)}.`}));
  // A stop that failed (said once by the sweep, with the job's name and process id) is rung too: the job keeps running through the window.
  const failed = (result.notes ?? []).filter(note => /^could not stop /.test(note)).map(note => ({kind: 'job-not-stopped', key: `not-stopped:${note}`, text: `Doorbell: ${note}; it keeps running.`}));
  return [...stopped, ...failed];
}

async function cli(argv) {
  const [command, ...rest] = argv, flag = name => { const at = rest.indexOf(name); return at >= 0 ? rest[at + 1] : null; };
  if (command === 'ring') {
    const [kind, ...words] = rest, text = words.join(' ');
    // A lane's exit has the key `watch` gives it, so a ring and a watch find write one line between them.
    const ended = kind === 'lane-ended' && text.match(/lane (\S+) has ended \((exit -?\d+)\)/);
    const line = ring([{kind, key: ended ? `lane:${ended[1]}:${ended[2]}` : `${kind}:${Date.now()}:${text}`, text}])[0];
    console.log(line ? 'rang: ' + line.text : 'nothing to ring'); return 0;
  }
  if (command === 'read') { for (const line of unread({mark: true})) console.log(`[${line.kind}] ${line.text}`); return 0; }
  if (command === 'wait') {
    for (const line of await wait({maxMs: flag('--max') ? Number(flag('--max')) * MIN : Infinity})) console.log(`[${line.kind}] ${line.text}`);
    return 0;
  }
  if (command === 'watch') {
    const {pid} = files(); mkdirSync(doorbellDir(), {recursive: true}); writeFileSync(pid, String(process.pid));
    const every = Number(flag('--every') || WATCH_SECONDS) * 1000;
    for (;;) {
      // The stop first: the look runs git and can be slow, and a job running into a window should not wait for it.
      try { ring(await stopPass()); } catch (cause) { console.error('doorbell: ' + cause.message); }
      try { ring(collect(lookNow())); } catch (cause) { console.error('doorbell: ' + cause.message); }
      if (rest.includes('--once')) return 0;
      await sleep(every);
    }
  }
  console.log('Usage: node tools/doorbell.mjs watch [--once] [--every <seconds>] | wait [--max <minutes>] | ring <kind> <words> | read');
  return 2;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exit(await cli(process.argv.slice(2)));
