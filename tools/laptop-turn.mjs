// LAPTOP-TURNS: the laptop's schedule and the heavy-job turns (docs/FACTORY.md section 8; AGENTS rule 7: at most three heavy jobs at
// once, at most two of them using a browser or the graphics card; rule 8: a frame check alone). Kyle, 10 December 2026: the Director
// keeps the schedule and no session books the laptop for itself.
//
// Three kinds of entry in one schedule:
//   closed windows  written only by the Director: Kyle's video calls (busy times only, never a title, a name or an address), the
//                   night check, and any hold. No heavy job runs in one, and a job whose stated minutes would run into one waits.
//   turns           a short ordinary job (20 minutes or less, not alone; the standing length is the Director's number) is granted at
//                   once on the Director's standing approval, within the limits and outside closed windows and booked time.
//   requests        anything longer or alone (a recording, a frame floor, a timed scene, a hand-drive sitting, a full check) is a request
//                   the Director approves at a time, refuses, or assigns unasked. Only an approved booking runs.
//
//   node tools/laptop-turn.mjs wait <who> <minutes> [--browser]            wait for an ordinary turn, take it, print it
//   node tools/laptop-turn.mjs request <who> <job> <minutes> [--alone] [--browser] [--after HH:MM] [--before HH:MM]
//   node tools/laptop-turn.mjs wait <who> --booking <n>                    wait for an approved booking's time and take it
//   node tools/laptop-turn.mjs release <who>
//   node tools/laptop-turn.mjs status                                      turns, running count, next closed windows, open requests
//   The Director only (needs --director and a folder that is not a lane: not under .lanes, not on a lane/, codex/ or cloud/ branch): close <from> <to> <reason> | open <n> | approve <n> <HH:MM> |
//   refuse <n> <reason> | assign <who> <job> <HH:MM> <minutes> [--alone] [--browser] [--session <id>] | standing <minutes>
//   (approve and assign also take --session <id>: the session that holds the booking, so the Watcher can wake it before its time)
// The tools that start heavy work call this themselves (run-tests, the browser scenario runner, hand-drive, full-check); `--no-turn`
// skips it for a suite run inside a job that already holds a turn. The schedule is one small file outside every repository folder,
// ~\.duel-laptop\schedule.json (LAPTOP_TURN_FILE overrides it, for the test), changed only under a lock and written whole.
// LAPTOP-QUEUE (Kyle, 11 December 2026): the laptop is a next-in-line queue. A free place goes to the job that has waited longest among those
// that fit, the Integrator's waiting turn goes ahead of every other (that one seat only), and a job still running when a closed window starts is
// stopped by its own process id (never by name), its turn given back and listed under "stopped" in status; its line reruns it after the window.
// Nothing here reads another process's command line, so it works in a Codex lane: it counts the turns in the file only. A turn whose
// owner's process has gone, or that is held past its stated minutes plus 15, is freed with a note.
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const MAX_JOBS = 3;
export const MAX_BROWSER_JOBS = 2;
export const DEFAULT_STANDING_MIN = 20;
export const BOOKING_GRACE_MIN = 20;
export const TURN_GRACE_MIN = 15;
const MIN = 60000;

// WATCHER-WAKE-BOOKINGS: the line (as the Watcher's lines.json names it) that holds each booking seat. approve and assign write it on the booking,
// and the Watcher turns it into a session; `--session <id>` on either command names the session directly instead.
export const SEAT_LINES = Object.freeze({
  'play-tester': 'Play-tester', 'claude-day3-burn': 'Clear-out', 'claude-tools': 'Tools and saves', 'claude-sound': 'Sound',
  'peoples-motion': "People's motion", integrator: 'Integrator', director: 'Director',
});
const holder = (row, session) => { if (session) row.session = session; const line = SEAT_LINES[row.who]; if (line) row.line = line; };

// LAPTOP-TURNS-PATH (10 December 2026): the schedule lives in the home folder, which every shell sees as the same folder. It used to live in
// %LOCALAPPDATA%, and the Claude app's own sessions (a packaged app) were given a private copy of that folder: the Bash tool read one file and
// the PowerShell tool, Codex lanes and the Watcher read another, so a booking made in one was not there in the other.
export const scheduleFile = () => process.env.LAPTOP_TURN_FILE || join(homedir(), '.duel-laptop', 'schedule.json');

// The two places the schedule used to be: the real folder, and the app's private copy of it. Never read for a schedule except to carry it over once.
export function oldCopies(env = process.env) {
  if (env.LAPTOP_TURN_FILE || !env.LOCALAPPDATA) return [];
  const found = [join(env.LOCALAPPDATA, 'duel-laptop', 'schedule.json')];
  try {
    const packages = join(env.LOCALAPPDATA, 'Packages');
    for (const name of readdirSync(packages)) if (/^Claude_/.test(name)) found.push(join(packages, name, 'LocalCache', 'Local', 'duel-laptop', 'schedule.json'));
  } catch { /* no packaged app */ }
  return (env.LAPTOP_TURN_OLD_COPIES ? env.LAPTOP_TURN_OLD_COPIES.split(';').filter(Boolean) : found).filter(path => existsSync(path));
}
const weight = state => ['closed', 'turns', 'waiting', 'requests'].reduce((sum, key) => sum + (state[key]?.length || 0), 0);
// The fullest old copy (most entries, then the newest), or null.
function fullestOld(env = process.env) {
  let best = null;
  for (const path of oldCopies(env)) {
    try {
      const state = JSON.parse(readFileSync(path, 'utf8')); const at = statSync(path).mtimeMs;
      if (!best || weight(state) > best.weight || (weight(state) === best.weight && at > best.at)) best = {path, weight: weight(state), at, next: state.next || 1};
    } catch { /* unreadable, skipped */ }
  }
  return best;
}

const sleep = ms => new Promise(done => setTimeout(done, ms));
// The laptop's own clock is Windows', and its zone is not always the one Node's tables give (on 10 December 2026 Windows read 11:26 while
// Node read 10:26). Every HH:MM in this tool is the laptop's clock: the offset is asked of Windows once (LAPTOP_TURN_UTC_OFFSET_MIN
// overrides it, for the test; off Windows Node's own is used).
let offsetMinutes = null;
export function utcOffsetMinutes(at = Date.now()) {
  if (process.env.LAPTOP_TURN_UTC_OFFSET_MIN !== undefined) return Number(process.env.LAPTOP_TURN_UTC_OFFSET_MIN);
  if (offsetMinutes === null) {
    offsetMinutes = -new Date(at).getTimezoneOffset();
    if (process.platform === 'win32') {
      try { offsetMinutes = Number(execFileSync('powershell', ['-NoProfile', '-Command', '[int][System.TimeZoneInfo]::Local.GetUtcOffset([datetime]::Now).TotalMinutes'], {encoding: 'utf8', windowsHide: true}).trim()); } catch { /* Node's own */ }
    }
  }
  return offsetMinutes;
}
export const clock = at => {
  const local = new Date(at + utcOffsetMinutes(at) * 60000);
  return String(local.getUTCHours()).padStart(2, '0') + ':' + String(local.getUTCMinutes()).padStart(2, '0');
};

// ---- the file --------------------------------------------------------------------------------------------------------------------
const fresh = () => ({standing: DEFAULT_STANDING_MIN, closed: [], turns: [], waiting: [], requests: [], next: 1});

// Only a file that is not there is a new, empty schedule. A file that cannot be read or parsed (caught mid-change, or damaged) is read again,
// then from the copy kept at the last write, and if that fails too the tool stops: an unreadable file must never be written over as empty.
export function readState(file = scheduleFile()) {
  const attempt = path => JSON.parse(readFileSync(path, 'utf8'));
  let failure = null;
  for (let tries = 0; tries < 4; tries++) {
    try { return {...fresh(), ...attempt(file)}; } catch (cause) {
      // No file and no copy of one: a new schedule. No file but a copy: the file is mid-replacement (another tool is renaming it), so read again.
      if (cause.code === 'ENOENT' && !existsSync(file + '.bak')) {
        // The first read in the new place: carry over the fullest schedule from the old places, once.
        const old = file === scheduleFile() ? fullestOld() : null;
        if (old) { try { mkdirSync(dirname(file), {recursive: true}); copyFileSync(old.path, file); return {...fresh(), ...attempt(file)}; } catch { /* fall through to a new schedule */ } }
        return fresh();
      }
      failure = cause;
      const until = Date.now() + 50; while (Date.now() < until) { /* a short pause */ }
    }
  }
  try { return {...fresh(), ...attempt(file + '.bak')}; } catch { /* no usable copy */ }
  throw Error('The schedule file cannot be read (' + failure.message + '); it was left as it is: ' + file);
}

export function writeState(state, file, renaming = {}) {
  mkdirSync(dirname(file), {recursive: true});
  // Booking numbers only grow, so a state that numbers lower than the file it would replace is a fresh schedule written over a used one.
  try {
    const there = JSON.parse(readFileSync(file, 'utf8'));
    if ((state.next || 1) < (there.next || 1)) throw Error('Refusing to write a schedule that starts at booking ' + (state.next || 1) + ' over one that has reached ' + there.next + ': ' + file);
  } catch (cause) { if (/^Refusing/.test(cause.message)) throw cause; /* no readable file there: nothing to protect */ }
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(state, null, 1));
  try { copyFileSync(file, file + '.bak'); } catch { /* none yet */ }
  try { renameWithRetry(temporary, file, renaming); } catch (cause) { try { rmSync(temporary, {force: true}); } catch { /* left for the sweep below */ } throw cause; }
  removeStaleTemporaries(file);
}

// A write that was stopped (its process ended mid-rename) leaves `<file>.<pid>.tmp` behind; any such file over 10 minutes old is gone with the next write.
export function removeStaleTemporaries(file, {now = Date.now(), maxAgeMs = 10 * 60000} = {}) {
  const removed = [], base = basename(file) + '.';
  try {
    for (const name of readdirSync(dirname(file))) {
      if (!name.startsWith(base) || !/^\d+\.tmp$/.test(name.slice(base.length))) continue;
      const path = join(dirname(file), name);
      try { if (now - statSync(path).mtimeMs > maxAgeMs) { rmSync(path, {force: true}); removed.push(name); } } catch { /* in use or already gone */ }
    }
  } catch { /* the folder cannot be read: nothing to sweep */ }
  return removed;
}

// On Windows a rename onto a file that another process has open for reading fails with EPERM or EBUSY for a moment (a waiter polling the
// schedule killed `wait claude-tools --booking 62` that way on 11 December 2026). Try again for about a second before giving up.
export function renameWithRetry(from, to, {rename = renameSync, tries = 40, pauseMs = 25} = {}) {
  for (let attempt = 1; ; attempt++) {
    try { return rename(from, to); } catch (cause) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(cause.code) || attempt >= tries) throw cause;
      const until = Date.now() + pauseMs; while (Date.now() < until) { /* a short pause */ }
    }
  }
}

// A lock folder: making it either works or fails, so only one process changes the file at a time. One left behind by a crash is taken
// over after 30 seconds.
export async function withLock(action, {file = scheduleFile(), sleepFn = sleep} = {}) {
  const lock = file + '.lock';
  mkdirSync(dirname(file), {recursive: true});
  for (let tries = 0; ; tries++) {
    try { mkdirSync(lock); break; } catch (cause) {
      if (cause.code !== 'EEXIST') throw cause;
      try { if (Date.now() - statSync(lock).mtimeMs > 30000) rmSync(lock, {recursive: true, force: true}); } catch { /* released meanwhile */ }
      if (tries > 600) throw Error('The schedule file stays locked: ' + lock);
      await sleepFn(50);
    }
  }
  try { return await action(); } finally { rmSync(lock, {recursive: true, force: true}); }
}

export const processAlive = pid => { try { process.kill(pid, 0); return true; } catch (cause) { return cause.code === 'EPERM'; } };

// ---- times -----------------------------------------------------------------------------------------------------------------------
// "14:30" is the next 14:30 on the laptop's clock at or after five minutes ago; "2026-12-11T14:30" is that day and time on it.
export function parseTime(text, now) {
  const offset = utcOffsetMinutes(now) * MIN;
  const dated = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(text ?? '');
  if (dated) return Date.UTC(Number(dated[1]), Number(dated[2]) - 1, Number(dated[3]), Number(dated[4]), Number(dated[5])) - offset;
  const match = /^(\d{1,2}):(\d\d)$/.exec(text ?? '');
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) throw Error(`"${text}" is not a time (HH:MM, or 2026-12-11T14:30).`);
  const local = new Date(now + offset);
  const day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), Number(match[1]), Number(match[2])) - offset;
  return day >= now - 5 * MIN ? day : day + 24 * 60 * MIN;
}

// ---- the rules (pure, so the test can drive them) ---------------------------------------------------------------------------------
// Frees turns whose owner is gone or too old, and notes approved bookings nobody took in time. Returns the notes.
export const QUEUE_SEEN_MIN = 2;      // a waiting row not refreshed for this long is not in the queue (its tool stopped polling)
export const STOPPED_KEEP_MIN = 24 * 60;
let defaultStop = null;
// The command line turns stopping on; a test or another tool that only reads the schedule never stops a process.
export const enableStopping = () => { defaultStop = stopTree; };
// Ends a process and everything it started, by its own id. Returns true when it is gone.
export function stopTree(pid) {
  // Never the caller, its parent, or the job whose tool is calling (LAPTOP_TURN_HELD names the job that started this process).
  if (!(pid > 0) || pid === process.pid || pid === process.ppid || pid === Number(process.env.LAPTOP_TURN_HELD)) return false;
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {stdio: 'ignore', timeout: 20000});
    else process.kill(pid, 'SIGKILL');
  } catch { /* gone already, or refused: the check below says which */ }
  return !processAlive(pid);
}

export function sweep(state, {now, alive = processAlive, stop = defaultStop}) {
  const notes = [];
  if (state.stopped) state.stopped = state.stopped.filter(row => row.at > now - STOPPED_KEEP_MIN * MIN);
  state.turns = state.turns.filter(turn => {
    if (turn.pid && !alive(turn.pid)) { notes.push(`freed ${turn.who}'s turn: its process ${turn.pid} is gone`); return false; }
    if (!turn.exempt && now - turn.since > (turn.minutes + TURN_GRACE_MIN) * MIN) {
      notes.push(`freed ${turn.who}'s turn: held ${Math.round((now - turn.since) / MIN)} minutes, stated ${turn.minutes} plus ${TURN_GRACE_MIN}`); return false;
    }
    return true;
  });
  // Dead and over-age turns are freed first (above), so a process id that outlived its job by hours is never stopped. A job still running when a closed window starts is stopped, by its own process id. A booked turn, an exempt one and one with no process
  // id (a `wait` from the command line) are left: the first two are the Director's own doing, the last has nothing to stop; each is only noted.
  const shut = (state.closed || []).find(window => window.from <= now && now < window.to);
  if (shut) {
    state.stopped = state.stopped || [];
    state.turns = state.turns.filter(turn => {
      if (turn.exempt || turn.booking || !(turn.pid > 0) || !alive(turn.pid) || !stop) return true;
      // A failed stop is tried again after 5 minutes, and said once.
      if (turn.stopTried && now - turn.stopTried < 5 * MIN) return true;
      if (!stop(turn.pid)) { turn.stopTried = now; if (turn.stopTold) return true; turn.stopTold = true; notes.push(`could not stop ${turn.who}'s job (process ${turn.pid}) in the closed window ${clock(shut.from)} to ${clock(shut.to)}`); return true; }
      state.stopped.push({who: turn.who, pid: turn.pid, at: now, minutes: turn.minutes, window: shut.id, reason: shut.reason, from: shut.from, to: shut.to});
      notes.push(`stopped ${turn.who}'s job (process ${turn.pid}): a closed window started at ${clock(shut.from)} (${shut.reason}); its turn is given back, rerun it after ${clock(shut.to)}`);
      return false;
    });
  }
  // A job waiting for a turn is listed so others can see the queue; one whose process is gone is dropped.
  state.waiting = (state.waiting || []).filter(row => (!row.pid || alive(row.pid)) && !(now - (row.seen ?? row.since ?? now) > 10 * MIN));
  for (const request of state.requests) {
    if (request.status === 'approved' && now > request.at + BOOKING_GRACE_MIN * MIN) {
      request.status = 'lapsed'; notes.push(`booking ${request.n} (${request.who}, ${request.job}) lapsed: not taken within ${BOOKING_GRACE_MIN} minutes of ${clock(request.at)}`);
    }
  }
  // Closed windows that ended long ago are dropped.
  state.closed = state.closed.filter(window => window.to > now - 60 * MIN);
  return notes;
}

const overlaps = (from, to, otherFrom, otherTo) => from < otherTo && to > otherFrom;

// May `who` start now? Returns {ok: true}, or {ok: false, refuse: true, why} (it must be requested, or the request cannot run), or
// {ok: false, why} (wait). `booking` is a request number.
// Who is next in line: the Integrator's waiting turn first (that seat only), then the one that has waited longest.
export const queueRank = row => [row.who === 'integrator' ? 0 : 1, row.since ?? 0, row.who];
const ranksBefore = (a, b) => { const x = queueRank(a), y = queueRank(b); return x[0] - y[0] || x[1] - y[1] || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0); };

export function decideStart(state, {who, minutes, browser = false, alone = false, booking = null, exempt = false, now, since = now, queue = true}) {
  if (exempt) return {ok: true, minutes, browser, alone};
  const others = state.turns.filter(turn => turn.who !== who);
  const aloneHolder = others.find(turn => turn.alone);
  if (aloneHolder) return {ok: false, why: `${aloneHolder.who} holds the laptop alone`};
  let request = null;
  if (booking !== null) {
    request = state.requests.find(row => row.n === booking);
    if (!request) return {ok: false, refuse: true, why: `there is no request ${booking}`};
    if (request.who !== who) return {ok: false, refuse: true, why: `request ${booking} belongs to ${request.who}, not ${who}`};
    if (request.status === 'refused') return {ok: false, refuse: true, why: `request ${booking} was refused: ${request.reason}`};
    if (request.status === 'lapsed') return {ok: false, refuse: true, why: `booking ${booking} lapsed; ask the Director again`};
    if (request.status === 'taken') return {ok: false, refuse: true, why: `booking ${booking} was already taken`};
    if (request.status === 'open') return {ok: false, why: `request ${booking} is not approved yet`};
    if (now < request.at) return {ok: false, why: `booking ${booking} is for ${clock(request.at)}`};
    ({minutes, browser, alone} = request);
  } else {
    if (alone) return {ok: false, refuse: true, why: 'alone is a request: node tools/laptop-turn.mjs request <who> <job> <minutes> --alone'};
    if (!(state.standing > 0) || minutes > state.standing) {
      return {ok: false, refuse: true, why: `${minutes} minutes is over the ${state.standing > 0 ? state.standing : 0} minutes of the standing approval; ` +
        'it is a request: node tools/laptop-turn.mjs request <who> <job> <minutes> [--browser]'};
    }
    // A closed window now, or one this job would run into, keeps it waiting.
    const end = now + minutes * MIN;
    const closed = state.closed.find(window => overlaps(now, end, window.from, window.to));
    if (closed) return {ok: false, why: `closed window ${clock(closed.from)} to ${clock(closed.to)} (${closed.reason})`};
    // An approved booking of another that this job would run into: an alone one keeps it out.
    for (const other of state.requests.filter(row => row.status === 'approved' && row.who !== who)) {
      if (other.alone && overlaps(now, end, other.at, other.at + other.minutes * MIN)) return {ok: false, why: `${other.who}'s booking ${other.n} (alone) at ${clock(other.at)}`};
    }
  }
  // A booking whose time has come keeps its place for its own seat. Two such bookings used to wait on each other for ever (11 December 2026,
  // bookings 59 and 60 at 09:00, one browser place left: each counted the other and neither was granted). A booking holder counts only the
  // started bookings that rank ahead of its own (earlier time, then lower number); a job with no booking counts them all.
  const mine = request ?? null, ahead = row => !mine || row.at < mine.at || (row.at === mine.at && row.n < mine.n);
  const inForce = state.requests.filter(row => row.status === 'approved' && row.who !== who && row.n !== booking && row.at <= now && ahead(row));
  if (inForce.some(row => row.alone)) return {ok: false, why: `${inForce.find(row => row.alone).who} has the laptop booked alone`};
  const holding = others.length + inForce.length;
  if (alone ? holding > 0 : holding >= MAX_JOBS) return {ok: false, why: alone ? `${holding} heavy job${holding === 1 ? '' : 's'} still held; alone needs none` : `${holding} heavy jobs are held (the limit is ${MAX_JOBS})`};
  if (browser && others.filter(turn => turn.browser).length + inForce.filter(row => row.browser).length >= MAX_BROWSER_JOBS) {
    return {ok: false, why: `${MAX_BROWSER_JOBS} jobs already use a browser or the graphics card`};
  }
  // First come, first served: a waiting job ahead of this one in line (the Integrator's, then the longest waiting) that fits now takes its place
  // first; this job goes on only if it still fits with that place taken. A booking keeps its own place and is not in the queue.
  if (queue && !request) {
    const ahead = (state.waiting || []).filter(row => row.who !== who && !row.booking && !row.alone && !(now - (row.seen ?? row.since ?? now) > QUEUE_SEEN_MIN * MIN)
      && ranksBefore(row, {who, since}) < 0).sort(ranksBefore);
    const sim = {...state, turns: [...state.turns]}, first = [];
    for (const row of ahead) {
      if (decideStart(sim, {who: row.who, minutes: row.minutes, browser: !!row.browser, now, queue: false}).ok) {
        sim.turns.push({who: row.who, since: now, minutes: row.minutes, browser: !!row.browser, alone: false}); first.push(row.who);
      }
    }
    if (first.length) {
      const after = decideStart(sim, {who, minutes, browser, alone, now, queue: false});
      if (!after.ok) return {ok: false, why: `${first.join(' and ')} ${first.length === 1 ? 'is' : 'are'} next in line (waiting ${first.length === 1 ? 'longer' : 'longer, or the Integrator'})`};
    }
  }
  return {ok: true, minutes, browser, alone, ...(request ? {request: request.n} : {})};
}

// ---- the commands ----------------------------------------------------------------------------------------------------------------
export async function takeTurn(who, {minutes = DEFAULT_STANDING_MIN, browser = false, alone = false, booking = null, pid = process.pid,
  exempt = process.env.LAPTOP_TURN_EXEMPT === '1', file = scheduleFile(), now = () => Date.now(), alive = processAlive, sleepFn = sleep,
  log = console.error, pollMs = 5000, maxWaitMs = Infinity} = {}) {
  // A tool started by one that already holds a turn does not wait for a second one.
  const parent = Number(process.env.LAPTOP_TURN_HELD);
  if (parent && alive(parent)) return {inherited: parent};
  const started = now();
  let told = '';
  for (;;) {
    const result = await withLock(async () => {
      const state = readState(file);
      for (const note of sweep(state, {now: now(), alive})) log('laptop-turn: ' + note);
      const verdict = decideStart(state, {who, minutes, browser, alone, booking, exempt, now: now(), since: started});
      state.waiting = (state.waiting || []).filter(row => row.who !== who);
      if (!verdict.ok) {
        if (!verdict.refuse) state.waiting.push({who, pid, since: started, seen: now(), minutes, browser: !!browser, alone: !!alone, ...(booking !== null ? {booking} : {}), why: verdict.why});
        writeState(state, file); return verdict;
      }
      state.turns = state.turns.filter(turn => turn.who !== who);
      const turn = {who, pid, since: now(), minutes: verdict.minutes, browser: !!verdict.browser, alone: !!verdict.alone, ...(exempt ? {exempt: true} : {}), ...(verdict.request ? {booking: verdict.request} : {})};
      state.turns.push(turn);
      if (verdict.request) state.requests.find(row => row.n === verdict.request).status = 'taken';
      writeState(state, file);
      return {ok: true, turn, held: state.turns.length};
    }, {file, sleepFn});
    if (result.ok) {
      log(`laptop-turn: ${who} has a turn of ${result.turn.minutes} minutes${result.turn.alone ? ' alone' : ''}${exempt ? ' (exempt: never waits, never stopped)' : ''}` +
        ` (${result.held} held); give it back with: node tools/laptop-turn.mjs release ${who}`);
      process.env.LAPTOP_TURN_HELD = String(pid);
      return {turn: result.turn};
    }
    if (result.refuse) { log(`laptop-turn: ${who} is refused: ${result.why}`); return {refused: true, why: result.why}; }
    if (result.why !== told) { log(`laptop-turn: ${who} waits: ${result.why}`); told = result.why; }
    if (now() - started > maxWaitMs) return {timedOut: true, why: result.why};
    await sleepFn(pollMs);
  }
}

// What a tool that starts heavy work calls first: takes the argument list, drops --no-turn, --booking <n> and --as <who> (the name a
// booking was filed under; the tool's own name otherwise), takes a turn (or does not,
// with --no-turn or when the tool says it is only listing), and says so when the turn is refused. Returns {args, turn, done}.
export async function gate(who, argv, options = {}) {
  const args = [];
  let skip = options.skip === true, booking = null;
  // HARNESS-HELD-TURN: a tool started inside a turn its seat already holds (a `wait` from the command line, which has no process to inherit
  // from) names the seat with `--as <seat>`, or LAPTOP_TURN_AS=<seat> in the shell, and uses that turn instead of queueing for a second one.
  const named = () => { const at = argv.indexOf('--as'); return at >= 0 ? argv[at + 1] : process.env.LAPTOP_TURN_AS || null; };
  const name = () => named() ?? who;
  for (let index = 0; index < argv.length; index++) {
    if (argv[index] === '--no-turn') skip = true;
    else if (argv[index] === '--booking') booking = Number(argv[++index]);
    else if (argv[index] === '--as') index++;
    else args.push(argv[index]);
  }
  const owner = name();
  // `--no-turn` says the caller holds the turn: what this tool starts must not queue for its own, so it carries the mark takeTurn reads.
  if (argv.includes('--no-turn') && !(Number(process.env.LAPTOP_TURN_HELD) > 0 && (options.alive ?? processAlive)(Number(process.env.LAPTOP_TURN_HELD))))
    process.env.LAPTOP_TURN_HELD = String(options.pid ?? process.pid);
  if (skip) return {args, turn: {}, who: owner, done: async () => {}, renew: async () => {}};
  if (named() && booking === null) {
    const at = (options.now ?? (() => Date.now()))(), file = options.file ?? scheduleFile();
    const alive = options.alive ?? processAlive, shut = readState(file);
    // The seat's turn is used only when it is still good (not past its minutes plus the grace, its process, if any, alive, outside a closed window)
    // and has the shape this tool needs: a browser place when the tool uses a browser, the whole laptop when the tool must be alone.
    const mine = shut.turns.find(row => row.who === owner && (row.exempt || at - row.since <= (row.minutes + TURN_GRACE_MIN) * MIN) &&
      !(row.pid && !alive(row.pid)) && !shut.closed.some(window => window.from <= at && at < window.to));
    const held = mine && (!options.browser || mine.browser) && (!options.alone || mine.alone) ? mine : null;
    if (mine && !held) (options.log ?? console.error)(`laptop-turn: ${owner} holds a turn without ${options.alone && !mine.alone ? 'the whole laptop' : 'a browser place'}; this tool waits for its own`);
    if (held) {
      (options.log ?? console.error)(`laptop-turn: ${owner} already holds a turn; this tool uses it`);
      process.env.LAPTOP_TURN_HELD = String(options.pid ?? process.pid);
      return {args, turn: {inherited: true}, who: owner, done: async () => {}, renew: async () => {}};
    }
  }
  // A turn newly taken is named for the tool (unique), unless a booking is named: then it is the booking's owner. Two tools given one seat name
  // would otherwise share one row and the limits would undercount them.
  const takeAs = booking !== null ? owner : who;
  const turn = await takeTurn(takeAs, {...options, booking});
  if (turn.refused || turn.timedOut) throw Error(turn.why);
  return {args, turn, who: takeAs, done: async () => { if (turn.turn) await release(takeAs, {file: options.file}); },
    renew: async () => { if (turn.turn) await renew(takeAs, {file: options.file}); }};
}

export async function request(who, job, stated, {alone = false, browser = false, after = null, before = null, file = scheduleFile(), now = () => Date.now()} = {}) {
  if (!who || !job || !(Number(stated) > 0)) throw Error('request needs <who> <job> <minutes>.');
  return withLock(async () => {
    const state = readState(file), at = now();
    const row = {n: state.next++, who, job, minutes: Number(stated), alone: !!alone, browser: !!browser, status: 'open', filed: at,
      ...(after ? {after: parseTime(after, at)} : {}), ...(before ? {before: parseTime(before, at)} : {})};
    state.requests.push(row);
    writeState(state, file);
    return row;
  }, {file});
}

// A tool that reports progress (a suite finished) calls this so its turn is not freed for age while it is still working: a turn is freed
// only after its stated minutes plus the grace pass with no progress.
export async function renew(who, {file = scheduleFile(), now = () => Date.now()} = {}) {
  return withLock(async () => {
    const state = readState(file), turn = state.turns.find(row => row.who === who);
    if (!turn || turn.exempt) return false;
    turn.since = now();
    writeState(state, file);
    return true;
  }, {file});
}

export async function release(who, {file = scheduleFile(), now = () => Date.now(), alive = processAlive} = {}) {
  return withLock(async () => {
    const state = readState(file);
    sweep(state, {now: now(), alive});
    const had = state.turns.some(turn => turn.who === who);
    state.turns = state.turns.filter(turn => turn.who !== who);
    writeState(state, file);
    return {released: had};
  }, {file});
}

// A turn taken before its job's process existed follows that process from now on (hand-drive start: the Chrome).
export async function adoptTurn(who, pid, {file = scheduleFile()} = {}) {
  return withLock(async () => {
    const state = readState(file), turn = state.turns.find(row => row.who === who);
    if (turn) { turn.pid = pid; writeState(state, file); }
    return {adopted: !!turn};
  }, {file});
}

// The sweep a command-line `status` makes, with stopping on: the doorbell's watch calls it every pass, so a job running into a closed window is
// stopped within one pass of the window starting. Returns the schedule as `status` does ({notes, stopped, ...}).
export const sweepAndStop = (options = {}) => status({stop: stopTree, ...options});

export async function status({file = scheduleFile(), now = () => Date.now(), alive = processAlive, stop} = {}) {
  return withLock(async () => {
    const state = readState(file);
    const notes = sweep(state, {now: now(), alive, stop});
    writeState(state, file);
    return {...state, notes, now: now()};
  }, {file});
}

export function describe(result) {
  const lines = result.notes.map(note => 'note: ' + note);
  if (!result.turns.length) lines.push('no turn held');
  for (const turn of result.turns) lines.push(`turn: ${turn.who}${turn.alone ? ' (alone)' : ''}${turn.browser ? ' (browser)' : ''}${turn.exempt ? ' (exempt)' : ''}, since ${clock(turn.since)} (${Math.round((result.now - turn.since) / MIN)} min of ${turn.minutes}), process ${turn.pid ?? 'none'}`);
  for (const row of result.waiting || []) lines.push(`waiting: ${row.who}${row.browser ? ' (browser)' : ''}${row.alone ? ' (alone)' : ''}, ${row.minutes} min, since ${clock(row.since)}: ${row.why}`);
  for (const row of result.stopped || []) lines.push(`stopped by a closed window: ${row.who}, process ${row.pid}, at ${clock(row.at)} (${row.reason}); rerun it after ${clock(row.to)}`);
  const browser = result.turns.filter(turn => turn.browser).length;
  lines.push(`held: ${result.turns.length} of ${MAX_JOBS} (${browser} of ${MAX_BROWSER_JOBS} using a browser or the graphics card); standing approval ${result.standing} minutes`);
  const next = result.closed.filter(window => window.to > result.now).sort((a, b) => a.from - b.from);
  lines.push(next.length ? 'closed: ' + next.map(window => `[${window.id}] ${clock(window.from)} to ${clock(window.to)} ${window.reason}`).join('; ') : 'no closed window');
  const open = result.requests.filter(row => row.status === 'open'), booked = result.requests.filter(row => row.status === 'approved');
  for (const row of open) lines.push(`request ${row.n} open: ${row.who}, ${row.job}, ${row.minutes} min${row.alone ? ', alone' : ''}${row.browser ? ', browser' : ''}${row.after ? ', after ' + clock(row.after) : ''}${row.before ? ', before ' + clock(row.before) : ''}`);
  for (const row of booked) lines.push(`booking ${row.n}: ${row.who}, ${row.job}, ${clock(row.at)} for ${row.minutes} min${row.alone ? ', alone' : ''}${row.browser ? ', browser' : ''}`);
  if (!open.length && !booked.length) lines.push('no open request or booking');
  return lines.join('\n');
}

// ---- the Director's commands ------------------------------------------------------------------------------------------------------
// A lane folder is one under the integration folder's .lanes, or one on a branch named lane/..., codex/... or cloud/... : the Director's
// commands are refused there. Every Claude line's folder is under .claudeworktrees (the Director's too), so that path proves nothing.
export function laneFolder(cwd = process.cwd(), branch = () => { try { return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim(); } catch { return ''; } }) {
  const path = resolve(cwd).replaceAll('\\', '/').toLowerCase();
  if (path.includes('/.lanes/')) return `${cwd} is a lane folder (under the integration folder's .lanes)`;
  const name = branch();
  if (/^(lane|codex|cloud)\//.test(name)) return `${cwd} is a lane folder (branch ${name})`;
  return null;
}

export async function director(command, args, {file = scheduleFile(), now = () => Date.now(), alive = processAlive, flags = [], cwd = process.cwd(), branch, session = null} = {}) {
  if (!flags.includes('--director')) throw Error(`${command} is the Director's: add --director.`);
  const lane = laneFolder(cwd, branch);
  if (lane) throw Error(`${command} is refused: ${lane}. The Director's commands run from the Director's own folder.`);
  return withLock(async () => {
    const state = readState(file), at = now();
    sweep(state, {now: at, alive});
    let said;
    if (command === 'close') {
      const [from, to, ...reason] = args;
      if (!reason.length) throw Error('close needs <from> <to> <reason> (a reason with no title, name or address).');
      const start = parseTime(from, at); let end = parseTime(to, at);
      if (end <= start) end += 24 * 60 * MIN;
      const id = state.next++;
      state.closed.push({id, from: start, to: end, reason: reason.join(' ')});
      said = `closed [${id}] ${clock(start)} to ${clock(end)}`;
    } else if (command === 'open') {
      const id = Number(args[0]); const had = state.closed.length;
      state.closed = state.closed.filter(window => window.id !== id);
      said = state.closed.length < had ? `opened window ${id}` : `no closed window ${id}`;
    } else if (command === 'approve') {
      const row = state.requests.find(item => item.n === Number(args[0]));
      if (!row) throw Error(`no request ${args[0]}`);
      row.at = parseTime(args[1], at); row.status = 'approved'; delete row.reason; holder(row, session);
      said = `approved ${row.n} for ${clock(row.at)} (${row.minutes} min${row.alone ? ', alone' : ''})`;
      if (row.after && row.at < row.after) said += `; note: asked for after ${clock(row.after)}`;
      if (row.before && row.at + row.minutes * MIN > row.before) said += `; note: asked to end before ${clock(row.before)}`;
      const clash = state.closed.find(window => overlaps(row.at, row.at + row.minutes * MIN, window.from, window.to));
      if (clash) said += `; note: runs into closed window ${clock(clash.from)} to ${clock(clash.to)}`;
    } else if (command === 'refuse') {
      const row = state.requests.find(item => item.n === Number(args[0]));
      if (!row) throw Error(`no request ${args[0]}`);
      row.status = 'refused'; row.reason = args.slice(1).join(' ') || 'no reason given';
      said = `refused ${row.n}: ${row.reason}`;
    } else if (command === 'assign') {
      const [who, job, time, stated] = args;
      if (!who || !job || !time || !(Number(stated) > 0)) throw Error('assign needs <who> <job> <HH:MM> <minutes>.');
      const row = {n: state.next++, who, job, minutes: Number(stated), alone: flags.includes('--alone'), browser: flags.includes('--browser'), status: 'approved', filed: at, at: parseTime(time, at), assigned: true};
      holder(row, session);
      state.requests.push(row);
      said = `assigned ${row.n}: ${who}, ${job}, ${clock(row.at)} for ${row.minutes} min`;
    } else if (command === 'standing') {
      const value = Number(args[0]);
      if (!(value >= 0)) throw Error('standing needs a number of minutes, 0 or more.');
      state.standing = value; said = `standing approval is ${value} minutes`;
    } else throw Error('unknown Director command ' + command);
    writeState(state, file);
    return said;
  }, {file});
}

// ---- the command line ------------------------------------------------------------------------------------------------------------
const DIRECTOR = ['close', 'open', 'approve', 'refuse', 'assign', 'standing'];

async function cli(argv) {
  const flags = [], words = [], values = {};
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (['--after', '--before', '--booking', '--session'].includes(argument)) values[argument.slice(2)] = argv[++index];
    else if (argument.startsWith('--')) flags.push(argument); else words.push(argument);
  }
  const [command, ...rest] = words;
  enableStopping();
  try {
    if (DIRECTOR.includes(command)) { console.log(await director(command, rest, {flags, session: values.session ?? null})); return 0; }
    if (command === 'wait' && rest[0]) {
      const booking = values.booking !== undefined ? Number(values.booking) : null;
      // This command ends at once, so no process holds the turn: it is kept until released, or freed when its minutes plus 15 pass.
      const result = await takeTurn(rest[0], {minutes: Number(rest[1]), browser: flags.includes('--browser'), alone: flags.includes('--alone'), booking, pid: null, log: console.log});
      if (result.turn) console.log(`tools you start in this turn: add --as ${rest[0]} (or set LAPTOP_TURN_AS=${rest[0]} in the shell) and they use it instead of queueing; --no-turn also works`);
      return result.turn || result.inherited ? 0 : 1;
    }
    if (command === 'request' && rest.length >= 3) {
      const row = await request(rest[0], rest[1], rest[2], {alone: flags.includes('--alone'), browser: flags.includes('--browser'), after: values.after, before: values.before});
      console.log(`request ${row.n} filed: ${row.who}, ${row.job}, ${row.minutes} min. The Director approves, refuses or assigns it; then: node tools/laptop-turn.mjs wait ${row.who} --booking ${row.n}`);
      return 0;
    }
    if (command === 'release' && rest[0]) { const result = await release(rest[0]); console.log(result.released ? `released: ${rest[0]}` : `${rest[0]} held nothing`); return 0; }
    if (command === 'status') {
      console.log(describe(await status()));
      // Which file this read, so two lines that see different schedules can tell at once.
      let written = 'not there yet'; try { written = clock(statSync(scheduleFile()).mtimeMs); } catch { /* none */ }
      for (const old of oldCopies()) console.log('WARNING: an old copy of the schedule is still at ' + old + ' (no longer read; lines on a version before LAPTOP-TURNS-PATH still use it: have them merge integration, then delete it)');
      console.log('schedule file: ' + scheduleFile() + ' (written ' + written + (process.env.LAPTOP_TURN_FILE ? ', set by LAPTOP_TURN_FILE' : '') + ')');
      return 0;
    }
  } catch (cause) { console.error('laptop-turn: ' + cause.message); return 2; }
  console.log('Usage: node tools/laptop-turn.mjs wait <who> <minutes> [--browser] | wait <who> --booking <n> | request <who> <job> <minutes> [--alone] [--browser] [--after HH:MM] [--before HH:MM] | release <who> | status\n' +
    'Director only (--director, not from a lane folder): close <from> <to> <reason> | open <n> | approve <n> <HH:MM> | refuse <n> <reason> | assign <who> <job> <HH:MM> <minutes> [--alone] [--browser] | approve and assign also take --session <id> | standing <minutes>');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = await cli(process.argv.slice(2));
