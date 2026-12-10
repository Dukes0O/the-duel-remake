// LAPTOP-TURNS: one command for a heavy-job turn on the laptop (docs/FACTORY.md section 8; AGENTS rule 7: at most two heavy jobs at
// once, rule 8: a frame check alone).
//   node tools/laptop-turn.mjs wait <who> [--alone]        wait until the job may start, take the turn, print it
//   node tools/laptop-turn.mjs book <who> <minutes> [--alone]   reserve the next turn (one booking at a time; it ends 20 minutes after its time)
//   node tools/laptop-turn.mjs release <who>               give the turn (and any booking of that name) back
//   node tools/laptop-turn.mjs status                      who holds what, since when, and the running count
// The tools that start heavy work call `takeTurn` themselves (run-tests lane and full, the browser scenario runner, hand-drive start)
// and give the turn back when they end. A release's own checks and the 04:00 night check never wait: they set LAPTOP_TURN_EXEMPT=1
// (or run `--tier night`), still count as running, and are never stopped.
// The turns live in one small file outside every repository folder, %LOCALAPPDATA%\duel-laptop\turns.json (LAPTOP_TURN_FILE
// overrides it, for the test). It is changed only while a lock folder beside it is held, and written whole then renamed.
// A turn whose owner's process has gone, or that is older than its minutes plus 15, is freed, with a note.
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, statSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const CAPACITY = 2;
export const BOOKING_GRACE_MIN = 20;
export const TURN_GRACE_MIN = 15;
export const DEFAULT_TURN_MIN = 45;
// The heavy jobs of docs/FACTORY.md section 8, by the words in their command lines.
export const HEAVY = /run-tests|vite build|combat-balance|browser-harness|run-browser|blender/;

export const turnFile = () => process.env.LAPTOP_TURN_FILE
  || join(process.env.LOCALAPPDATA || join(process.env.HOME || '.', '.local'), 'duel-laptop', 'turns.json');

const sleep = ms => new Promise(done => setTimeout(done, ms));
const minutes = ms => Math.round(ms / 60000);

// ---- the file --------------------------------------------------------------------------------------------------------------------
export function readState(file = turnFile()) {
  try {
    const state = JSON.parse(readFileSync(file, 'utf8'));
    return {turns: Array.isArray(state.turns) ? state.turns : [], booking: state.booking ?? null};
  } catch { return {turns: [], booking: null}; }
}

function writeState(state, file) {
  mkdirSync(dirname(file), {recursive: true});
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(state, null, 1));
  renameSync(temporary, file);
}

// A lock folder: making it either works or fails, so only one process changes the file at a time. One left behind by a crash is
// taken over after 30 seconds.
export async function withLock(action, {file = turnFile(), sleepFn = sleep} = {}) {
  const lock = file + '.lock';
  mkdirSync(dirname(file), {recursive: true});
  for (let tries = 0; ; tries++) {
    try { mkdirSync(lock); break; } catch (cause) {
      if (cause.code !== 'EEXIST') throw cause;
      try { if (Date.now() - statSync(lock).mtimeMs > 30000) rmSync(lock, {recursive: true, force: true}); } catch { /* released meanwhile */ }
      if (tries > 600) throw Error('The turn file stays locked: ' + lock);
      await sleepFn(50);
    }
  }
  try { return await action(); } finally { rmSync(lock, {recursive: true, force: true}); }
}

// ---- what is running -------------------------------------------------------------------------------------------------------------
export const processAlive = pid => { try { process.kill(pid, 0); return true; } catch (cause) { return cause.code === 'EPERM'; } };

// Heavy jobs running now, counted once each by their outermost process (section 8, step 1). `exclude` is a set of process ids
// (this process and its parents) that are never counted.
export function runningJobs(exclude = new Set()) {
  if (process.platform !== 'win32') return [];
  const text = execFileSync('powershell', ['-NoProfile', '-Command',
    "Get-CimInstance Win32_Process -Filter \"name='node.exe' or name='blender.exe'\" | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress"],
  {encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024}).trim();
  if (!text) return [];
  const rows = [].concat(JSON.parse(text)).filter(row => row.CommandLine && HEAVY.test(row.CommandLine));
  const ids = new Set(rows.map(row => row.ProcessId));
  return rows.filter(row => !ids.has(row.ParentProcessId) && !exclude.has(row.ProcessId))
    .map(row => ({pid: row.ProcessId, command: row.CommandLine.slice(0, 110)}));
}

export function ancestors() {
  const mine = new Set([process.pid, process.ppid]);
  if (process.platform !== 'win32') return mine;
  try {
    const text = execFileSync('powershell', ['-NoProfile', '-Command',
      'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId | ConvertTo-Json -Compress'], {encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024});
    const parents = new Map([].concat(JSON.parse(text)).map(row => [row.ProcessId, row.ParentProcessId]));
    for (let pid = process.pid, depth = 0; parents.has(pid) && depth < 20; pid = parents.get(pid), depth++) mine.add(pid);
  } catch { /* the two known are enough */ }
  return mine;
}

// ---- the rules (pure, so the test can drive them) -----------------------------------------------------------------------------------
// Drops turns whose owner is gone or too old, and a booking that has ended. Returns the notes of what it freed.
export function sweep(state, {now, alive = processAlive}) {
  const notes = [];
  state.turns = state.turns.filter(turn => {
    const age = minutes(now - turn.since);
    if (turn.pid && !alive(turn.pid)) { notes.push(`freed ${turn.who}'s turn: its process ${turn.pid} is gone`); return false; }
    if (now - turn.since > ((turn.minutes ?? DEFAULT_TURN_MIN) + TURN_GRACE_MIN) * 60000) { notes.push(`freed ${turn.who}'s turn: ${age} minutes old, stated ${turn.minutes ?? DEFAULT_TURN_MIN} plus ${TURN_GRACE_MIN}`); return false; }
    return true;
  });
  if (state.booking && now > state.booking.at + BOOKING_GRACE_MIN * 60000) {
    notes.push(`freed ${state.booking.who}'s booking: it was not taken within ${BOOKING_GRACE_MIN} minutes of its time`);
    state.booking = null;
  }
  return notes;
}

// May `who` start now? `running` is the count of jobs the process list shows that are not holding a turn of their own.
// Returns {ok} or {ok: false, why}. A booking holds a place for its owner at once: an ordinary booking one of the two places,
// an `alone` booking the laptop.
export function mayStart(state, {who, alone, running, exempt = false}) {
  const others = state.turns.filter(turn => turn.who !== who);
  const holding = others.length + running;
  const aloneHolder = others.find(turn => turn.alone);
  const booking = state.booking && state.booking.who !== who ? state.booking : null;
  if (exempt) return {ok: true};
  if (aloneHolder) return {ok: false, why: `${aloneHolder.who} holds the laptop alone`};
  if (booking?.alone) return {ok: false, why: `${booking.who} has the laptop booked alone`};
  if (alone) return holding === 0 ? {ok: true} : {ok: false, why: `${holding} heavy job${holding === 1 ? '' : 's'} still running; alone needs none`};
  const needed = holding + (booking ? 1 : 0);
  if (needed >= CAPACITY) return {ok: false, why: booking && holding < CAPACITY ? `${booking.who} has the next turn booked` : `${holding} heavy jobs are running`};
  return {ok: true};
}

// ---- the commands ----------------------------------------------------------------------------------------------------------------
// Jobs that hold a turn of their own are in the file; the process list may show them too. A job is counted once: its process id in
// the file takes it out of the process list count.
export async function takeTurn(who, {alone = false, minutes: stated = DEFAULT_TURN_MIN, pid = process.pid, exempt = process.env.LAPTOP_TURN_EXEMPT === '1',
  file = turnFile(), now = () => Date.now(), alive = processAlive, count = null, sleepFn = sleep, log = console.log, pollMs = 5000, maxWaitMs = Infinity} = {}) {
  if (process.env.LAPTOP_TURN === 'off') return {skipped: 'LAPTOP_TURN=off'};
  // A tool started by one that already holds a turn does not wait for a second one.
  const parent = Number(process.env.LAPTOP_TURN_HELD);
  if (parent && alive(parent)) return {inherited: parent};
  const exclude = count ? new Set() : ancestors();
  const started = now();
  let told = '';
  for (;;) {
    const result = await withLock(async () => {
      const state = readState(file);
      for (const note of sweep(state, {now: now(), alive})) log('laptop-turn: ' + note);
      const ownPids = new Set(state.turns.map(turn => turn.pid));
      const running = (count ? count() : runningJobs(exclude)).filter(job => !ownPids.has(job.pid)).length;
      const verdict = mayStart(state, {who, alone, running, exempt});
      if (!verdict.ok) { writeState(state, file); return {...verdict, running}; }
      state.turns = state.turns.filter(turn => turn.who !== who);
      const turn = {who, pid, since: now(), minutes: stated, alone: !!alone, ...(exempt ? {exempt: true} : {})};
      state.turns.push(turn);
      if (state.booking?.who === who) state.booking = null;
      writeState(state, file);
      return {ok: true, turn, running};
    }, {file, sleepFn});
    if (result.ok) {
      log(`laptop-turn: ${who} has a turn${alone ? ' alone' : ''}${exempt ? ' (exempt: never waits, never stopped)' : ''} (${result.running} other heavy job${result.running === 1 ? '' : 's'} running); ` +
        `give it back with: node tools/laptop-turn.mjs release ${who}`);
      process.env.LAPTOP_TURN_HELD = String(pid);
      return {turn: result.turn};
    }
    if (result.why !== told) { log(`laptop-turn: ${who} waits: ${result.why}`); told = result.why; }
    if (now() - started > maxWaitMs) return {timedOut: true, why: result.why};
    await sleepFn(pollMs);
  }
}

export async function book(who, stated, {alone = false, file = turnFile(), now = () => Date.now(), alive = processAlive} = {}) {
  return withLock(async () => {
    const state = readState(file);
    const notes = sweep(state, {now: now(), alive});
    if (state.booking && state.booking.who !== who) {
      writeState(state, file);
      return {ok: false, why: `${state.booking.who} already has the next turn booked (${new Date(state.booking.at).toTimeString().slice(0, 5)}); one booking at a time`, notes};
    }
    state.booking = {who, at: now() + Math.max(0, Number(stated) || 0) * 60000, alone: !!alone, made: now()};
    writeState(state, file);
    return {ok: true, booking: state.booking, notes};
  }, {file});
}

export async function release(who, {file = turnFile(), now = () => Date.now(), alive = processAlive} = {}) {
  return withLock(async () => {
    const state = readState(file);
    sweep(state, {now: now(), alive});
    const had = state.turns.some(turn => turn.who === who) || state.booking?.who === who;
    state.turns = state.turns.filter(turn => turn.who !== who);
    if (state.booking?.who === who) state.booking = null;
    writeState(state, file);
    return {released: had};
  }, {file});
}

// A turn taken before its job's process existed follows that process from now on (hand-drive start: the Chrome).
export async function adoptTurn(who, pid, {file = turnFile()} = {}) {
  return withLock(async () => {
    const state = readState(file), turn = state.turns.find(row => row.who === who);
    if (turn) { turn.pid = pid; writeState(state, file); }
    return {adopted: !!turn};
  }, {file});
}

export async function status({file = turnFile(), now = () => Date.now(), alive = processAlive, count = null} = {}) {
  return withLock(async () => {
    const state = readState(file);
    const notes = sweep(state, {now: now(), alive});
    writeState(state, file);
    const ownPids = new Set(state.turns.map(turn => turn.pid));
    const jobs = (count ? count() : runningJobs(ancestors())).filter(job => !ownPids.has(job.pid));
    return {turns: state.turns, booking: state.booking, running: jobs, notes, now: now()};
  }, {file});
}

export function describe(result) {
  const clock = at => new Date(at).toTimeString().slice(0, 5);
  const lines = [];
  for (const note of result.notes) lines.push('note: ' + note);
  if (!result.turns.length) lines.push('no turn held');
  for (const turn of result.turns) lines.push(`turn: ${turn.who}${turn.alone ? ' (alone)' : ''}${turn.exempt ? ' (exempt)' : ''}, since ${clock(turn.since)} (${minutes(result.now - turn.since)} min of ${turn.minutes}), process ${turn.pid}`);
  lines.push(result.booking ? `booking: ${result.booking.who}${result.booking.alone ? ' (alone)' : ''} at ${clock(result.booking.at)}, ends ${clock(result.booking.at + BOOKING_GRACE_MIN * 60000)}` : 'no booking');
  lines.push(`running heavy jobs without a turn of their own: ${result.running.length}` + result.running.map(job => `\n  ${job.pid} ${job.command}`).join(''));
  const held = result.turns.length + result.running.length;
  lines.push(`heavy count: ${held} of ${CAPACITY}${result.turns.some(turn => turn.alone) ? ' (the laptop is held alone)' : ''}`);
  return lines.join('\n');
}

// Holds the turn from the start to the end of a tool's own work: `await withTurn('run-tests', {}, async () => ...)`.
export async function withTurn(who, options, work) {
  const taken = await takeTurn(who, options);
  try { return await work(); } finally { if (taken.turn) await release(who, {file: options?.file}); }
}

// ---- the command line ------------------------------------------------------------------------------------------------------------
async function cli(args) {
  const alone = args.includes('--alone');
  const [command, who, third] = args.filter(argument => argument !== '--alone');
  if (command === 'wait' && who) {
    // This command ends at once, so no process holds the turn: it is kept until released, or freed when its stated minutes plus 15 pass.
    const result = await takeTurn(who, {alone, pid: null, minutes: Number(third) || DEFAULT_TURN_MIN});
    return result.turn || result.skipped || result.inherited ? 0 : 1;
  }
  if (command === 'book' && who && third) {
    const result = await book(who, third, {alone});
    for (const note of result.notes) console.log('note: ' + note);
    console.log(result.ok ? `booked: ${who}${alone ? ' alone' : ''} at ${new Date(result.booking.at).toTimeString().slice(0, 5)}` : result.why);
    return result.ok ? 0 : 1;
  }
  if (command === 'release' && who) { const result = await release(who); console.log(result.released ? `released: ${who}` : `${who} held nothing`); return 0; }
  if (command === 'status') { console.log(describe(await status())); return 0; }
  console.log('Usage: node tools/laptop-turn.mjs wait <who> [minutes] [--alone] | book <who> <minutes> [--alone] | release <who> | status');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = await cli(process.argv.slice(2));
