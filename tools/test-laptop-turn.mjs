// LAPTOP-TURNS: the schedule file's rules, run against a temporary file with a made-up clock and a made-up list of live processes.
// Nothing here starts a heavy job or reads the real schedule. The tool counts the turns in the file only (a Codex lane cannot read
// process command lines), so there is no process list to make up.
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync, copyFileSync, renameSync, readdirSync, utimesSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stopTree, removeStaleTemporaries, renameWithRetry, adoptTurn, decideStart, describe, director, gate, laneFolder, parseTime, readState, release, renew, request, status, sweep, takeTurn as take, withLock, writeState,
  BOOKING_GRACE_MIN, TURN_GRACE_MIN} from './laptop-turn.mjs';

const dir = mkdtempSync(join(tmpdir(), 'laptop-turn-test-'));
const MIN = 60000;
// The tool's HH:MM is the laptop's clock, whose offset the test fixes (on 10 December 2026 Node's own zone was an hour behind Windows').
process.env.LAPTOP_TURN_UTC_OFFSET_MIN = '-420';
const at = (hour, minute = 0) => Date.UTC(2026, 11, 10, hour + 7, minute);   // the laptop's clock on 10 December 2026
let now = at(10);
const live = new Set();
const file = join(dir, 'schedule.json');
const world = () => ({file, now: () => now, alive: pid => live.has(pid)});
const quiet = () => ({...world(), log: () => {}, sleepFn: async () => { now += 5000; }, pollMs: 0});
const reset = () => { rmSync(file, {force: true}); rmSync(file + '.bak', {force: true}); live.clear(); now = at(10); };
// Each take is a different tool's own process: the marker a take leaves is cleared unless a test asks for it (the inherited case).
let keepHeld = false;
const takeTurn = async (who, options = {}) => { if (!keepHeld) delete process.env.LAPTOP_TURN_HELD; return take(who, {...quiet(), maxWaitMs: 30000, ...options}); };
delete process.env.LAPTOP_TURN_EXEMPT; delete process.env.LAPTOP_TURN_HELD;
const boss = (command, ...args) => director(command, args.filter(arg => !String(arg).startsWith('--')),
  {...world(), flags: ['--director', ...args.filter(arg => String(arg).startsWith('--'))], cwd: dir, branch: () => 'integration/wasteland'});

try {
  // Times.
  assert.equal(parseTime('14:30', at(10)), at(14, 30));
  assert.equal(parseTime('09:00', at(10)), at(9) + 24 * 60 * MIN, 'a time already past is the next day');
  assert.equal(parseTime('09:58', at(10)), at(9, 58), 'five minutes of grace');
  assert.throws(() => parseTime('25:00', now), /not a time/);
  assert.equal(parseTime('2026-12-11T14:30', now), at(14, 30) + 24 * 60 * MIN, 'a dated time is the laptop clock too');
  process.env.LAPTOP_TURN_UTC_OFFSET_MIN = '-480';
  assert.equal(parseTime('14:30', at(10)), at(14, 30) + 60 * MIN, 'the same words are an hour later in a zone an hour behind');
  process.env.LAPTOP_TURN_UTC_OFFSET_MIN = '-420';

  // An ordinary turn of 20 minutes or less is granted at once; three at a time, then a fourth waits.
  reset(); [1, 2, 3, 4].forEach(pid => live.add(pid));
  for (const [index, who] of ['a', 'b', 'c'].entries()) assert.ok((await takeTurn(who, {pid: index + 1, minutes: 20})).turn, who + ' is granted');
  const fourth = await takeTurn('d', {pid: 4, minutes: 20});
  assert.equal(fourth.timedOut, true, 'a fourth heavy job waits');
  assert.match(fourth.why, /3 heavy jobs are held/);
  await release('a', world());
  assert.ok((await takeTurn('d', {pid: 4, minutes: 20})).turn, 'a freed turn is taken');

  // At most two use a browser or the graphics card: the third heavy job is granted only without one.
  reset(); [1, 2, 3, 4].forEach(pid => live.add(pid));
  assert.ok((await takeTurn('b1', {pid: 1, minutes: 10, browser: true})).turn);
  assert.ok((await takeTurn('b2', {pid: 2, minutes: 10, browser: true})).turn);
  const thirdBrowser = await takeTurn('b3', {pid: 3, minutes: 10, browser: true});
  assert.equal(thirdBrowser.timedOut, true); assert.match(thirdBrowser.why, /2 jobs already use a browser/);
  assert.ok((await takeTurn('plain', {pid: 4, minutes: 10})).turn, 'a third job with no browser goes');

  // A job over the standing length, and anything alone, is refused into a request.
  reset();
  const long = await takeTurn('long', {minutes: 21});
  assert.equal(long.refused, true); assert.match(long.why, /21 minutes is over the 20 minutes of the standing approval; it is a request/);
  assert.equal((await takeTurn('floor', {minutes: 10, alone: true})).refused, true, 'alone is a request');
  assert.equal(readState(file).turns.length, 0);

  // A closed window: a job inside it waits, and so does one that would run into it.
  reset(); live.add(11);
  await boss('close', '10:30', '11:15', 'a call');
  assert.equal((await takeTurn('short', {pid: 11, minutes: 20})).turn.minutes, 20, 'ends at 10:20, before the window');
  await release('short', world());
  now = at(10, 20);
  const run = await takeTurn('run', {pid: 11, minutes: 20, maxWaitMs: 1000});
  assert.equal(run.timedOut, true); assert.match(run.why, /closed window 10:30 to 11:15 \(a call\)/);
  now = at(11, 20);
  assert.ok((await takeTurn('later', {pid: 11, minutes: 20})).turn, 'after the window it goes');

  // The standing length is the Director's: lowered to 5, 10 minutes becomes a request; at 0 every job is.
  reset();
  await boss('standing', '5');
  assert.equal((await takeTurn('x', {minutes: 10})).refused, true);
  assert.ok((await takeTurn('x', {minutes: 5})).turn);
  await release('x', world());
  await boss('standing', '0');
  assert.match((await takeTurn('x', {minutes: 1})).why, /over the 0 minutes of the standing approval/);
  await boss('standing', '30');
  assert.ok((await takeTurn('x', {minutes: 30})).turn);

  // A request: filed, open until the Director acts; approve gives it a time; the owner waits for the time and takes it once.
  reset(); live.add(21); live.add(22); live.add(23);
  const filed = await request('rec', 'Day 4 recording', 5, {...world(), alone: true, browser: true, after: '14:00'});
  assert.equal(filed.n, 1); assert.equal(filed.status, 'open');
  const early = await takeTurn('rec', {pid: 21, booking: 1, maxWaitMs: 10000});
  assert.equal(early.timedOut, true); assert.match(early.why, /request 1 is not approved yet/);
  assert.match(await boss('approve', '1', '14:10'), /approved 1 for 14:10 \(5 min, alone\)/);
  const notYet = await takeTurn('rec', {pid: 21, booking: 1, maxWaitMs: 10000});
  assert.match(notYet.why, /booking 1 is for 14:10/);
  now = at(14, 10);
  const got = await takeTurn('rec', {pid: 21, booking: 1});
  assert.ok(got.turn?.alone && got.turn.browser && got.turn.minutes === 5, 'the booking gives its own length, alone and browser');
  assert.equal(readState(file).requests[0].status, 'taken');
  assert.equal((await takeTurn('rec', {pid: 21, booking: 1})).refused, true, 'a booking is taken once');
  // Alone holds every other start until released.
  const behind = await takeTurn('other', {pid: 22, minutes: 5});
  assert.equal(behind.timedOut, true); assert.match(behind.why, /rec holds the laptop alone/);
  await release('rec', world());
  assert.ok((await takeTurn('other', {pid: 22, minutes: 5})).turn);

  // Alone needs nothing else held.
  reset(); live.add(31); live.add(32);
  await takeTurn('plain', {pid: 31, minutes: 10});
  await request('frames', 'frame floor', 10, {...world(), alone: true});
  await boss('approve', '1', '10:00');
  const floor = await takeTurn('frames', {pid: 32, booking: 1, maxWaitMs: 20000});
  assert.equal(floor.timedOut, true); assert.match(floor.why, /1 heavy job still held; alone needs none/);
  await release('plain', world());
  assert.ok((await takeTurn('frames', {pid: 32, booking: 1})).turn.alone);
  await release('frames', world());

  // An alone booking at 11:00 for 30 minutes keeps out an ordinary job that would run into it, and not one that ends before.
  reset();
  await request('rec2', 'recording', 30, {...world(), alone: true}); await boss('approve', '1', '11:00');
  now = at(10, 45);
  const into = await takeTurn('tail', {minutes: 20, maxWaitMs: 1000});
  assert.equal(into.timedOut, true); assert.match(into.why, /rec2's booking 1 \(alone\) at 11:00/);
  now = at(10, 30);
  assert.ok((await takeTurn('tail', {minutes: 20})).turn, 'it ends at 10:50, before the booking');

  // A request refused says why; a booking nobody takes lapses; an assignment is approved unasked.
  reset();
  await request('big', 'full check', 60, world());
  assert.match(await boss('refuse', '1', 'Kyle is on a call'), /refused 1: Kyle is on a call/);
  assert.match((await takeTurn('big', {booking: 1})).why, /refused: Kyle is on a call/);
  assert.match(await boss('assign', 'tamsin', 'merge gate', '15:00', '40', '--browser'), /assigned 2: tamsin, merge gate, 15:00 for 40 min/);
  assert.equal(readState(file).requests[1].status, 'approved'); assert.equal(readState(file).requests[1].browser, true);
  now = at(15) + (BOOKING_GRACE_MIN + 1) * MIN;
  assert.match((await status(world())).notes.join(), /booking 2 \(tamsin, merge gate\) lapsed/);
  assert.match((await takeTurn('tamsin', {booking: 2})).why, /lapsed/);

  // A turn whose owner's process is gone is freed with a note; one held past its minutes plus 15 is freed though its process lives.
  reset(); live.add(41); live.add(42);
  await takeTurn('gone', {pid: 41, minutes: 10}); await takeTurn('old', {pid: 42, minutes: 10});
  live.delete(41);
  assert.match((await status(world())).notes.join(), /freed gone's turn: its process 41 is gone/);
  now += (10 + TURN_GRACE_MIN) * MIN - 1;
  assert.equal((await status(world())).turns.length, 1, 'still held at its limit');
  now += 2;
  assert.match((await status(world())).notes.join(), /freed old's turn: held \d+ minutes, stated 10 plus 15/);
  // The turn of a tool with no process (the command line's own) lasts until released or too old; adopting follows a process.
  reset(); live.add(51);
  await takeTurn('hand', {pid: null, minutes: 20});
  now += 30 * MIN;
  assert.equal((await status(world())).turns.length, 1);
  assert.equal((await adoptTurn('hand', 51, world())).adopted, true);
  live.delete(51);
  assert.equal((await status(world())).turns.length, 0, 'it follows the Chrome');

  // The night check and a release's own check take a turn that never waits, is never stopped, and still counts.
  reset(); [61, 62, 63, 64].forEach(pid => live.add(pid));
  await boss('close', '10:00', '11:00', 'night check');
  for (const [index, who] of ['a', 'b', 'c'].entries()) assert.ok((await takeTurn(who, {pid: 61 + index, minutes: 10, exempt: true})).turn);
  assert.ok((await takeTurn('night', {pid: 64, minutes: 240, browser: true, exempt: true})).turn.exempt, 'exempt starts with three held and a closed window');
  now += 600 * MIN;
  assert.equal((await status(world())).turns.length, 4, 'an exempt turn is not freed for age');

  // A tool started by one that holds a turn does not wait for a second one; --no-turn and --booking are taken out of the arguments.
  reset(); live.add(71); live.add(72);
  await takeTurn('parent', {pid: 71, minutes: 10});
  assert.equal(process.env.LAPTOP_TURN_HELD, '71');
  keepHeld = true;
  assert.equal((await takeTurn('child', {pid: 72})).inherited, 71);
  keepHeld = false; delete process.env.LAPTOP_TURN_HELD;
  reset(); live.add(72);
  const skipped = await gate('t', ['--tier', 'lane', '--no-turn', '--jobs', '4'], quiet());
  assert.deepEqual(skipped.args, ['--tier', 'lane', '--jobs', '4']); assert.deepEqual(skipped.turn, {});
  const listing = await gate('t', ['--list'], {...quiet(), skip: true});
  assert.deepEqual(listing.args, ['--list']);
  await assert.rejects(gate('t', ['--timing-only', '--booking', '9'], {...quiet(), maxWaitMs: 1000, browser: true}), /there is no request 9/);
  await assert.rejects(gate('t', [], {...quiet(), minutes: 90}), /over the 20 minutes of the standing approval/);
  // --as names the owner of a booking (the name it was filed under).
  await request('sess', 'sitting', 15, {...world(), browser: true}); await boss('approve', '1', '10:00');
  const named = await gate('hand-drive-9341', ['start', '--booking', '1', '--as', 'sess'], {...quiet(), pid: 72, browser: true});
  assert.deepEqual(named.args, ['start']); assert.equal(named.who, 'sess'); assert.equal(readState(file).turns[0].who, 'sess');
  await named.done(); delete process.env.LAPTOP_TURN_HELD;
  const taken = await gate('t', ['--tier', 'lane'], {...quiet(), minutes: 20, pid: 72});
  assert.ok(taken.turn.turn); await taken.done();
  assert.equal(readState(file).turns.some(turn => turn.who === 't'), false);
  delete process.env.LAPTOP_TURN_HELD;

  // The Director's commands: refused without --director, and from a lane folder (.lanes, or a lane/, codex/ or cloud/ branch).
  reset();
  await assert.rejects(director('standing', ['0'], {...world(), flags: [], cwd: dir, branch: () => 'integration/wasteland'}), /add --director/);
  for (const [cwd, branch, pattern] of [
    ['C:/Users/kyleb/.codex/worktrees/wasteland-integration/the-duel-remake/.lanes/card', () => 'integration/wasteland', /under the integration folder's \.lanes/],
    ['C:/Users/KYLEB/.codex/worktrees/wasteland-integration/the-duel-remake/.lanes/other', () => '', /lanes/],
    [dir, () => 'cloud/session', /branch cloud\/session/],
    [dir, () => 'lane/CARD', /branch lane\/CARD/], [dir, () => 'codex/card', /branch codex\/card/]]) {
    await assert.rejects(director('close', ['10:00', '11:00', 'call'], {...world(), flags: ['--director'], cwd, branch}), pattern);
  }
  assert.equal(laneFolder(dir, () => 'integration/wasteland'), null);
  assert.equal(laneFolder('C:/Users/kyleb/dev/the-duel-remake/.claude/worktrees/night-one-character-issues-c2169d', () => 'c/night-rules'), null, "the Director's own folder is under .claude/worktrees and is allowed");
  assert.equal(readState(file).closed.length, 0, 'a refused command changes nothing');
  // Each Director command works from the Director's own folder; open removes a window.
  assert.match(await boss('close', '09:00', '09:30', 'hold'), /closed \[1\] 09:00 to 09:30/);
  assert.match(await boss('open', '1'), /opened window 1/);
  assert.match(await boss('open', '1'), /no closed window 1/);
  await assert.rejects(boss('close', '09:00', '09:30'), /needs <from> <to> <reason>/);
  await assert.rejects(boss('approve', '99', '10:00'), /no request 99/);

  // describe shows the requests; the sweep and the lock themselves.
  await request('r', 'job', 15, {...world(), browser: true, before: '18:00'});
  assert.match(describe(await status(world())), /request \d+ open: r, job, 15 min, browser, before 18:00/);
  const state = {turns: [{who: 'g', pid: 1, since: now, minutes: 5}], requests: [], closed: []};
  assert.equal(sweep(state, {now, alive: () => false}).length, 1);
  const order = [];
  await Promise.all([1, 2, 3].map(async number => withLock(async () => { order.push('in' + number); await new Promise(done => setTimeout(done, 20)); order.push('out' + number); }, world())));
  assert.deepEqual(order.map(item => item.slice(0, 2)), ['in', 'ou', 'in', 'ou', 'in', 'ou'], 'one holder of the lock at a time');
  assert.equal(existsSync(file + '.lock'), false, 'the lock folder is gone');
  assert.ok(!readFileSync(file, 'utf8').includes('undefined'));
  assert.equal(decideStart({standing: 20, closed: [], turns: [], requests: []}, {who: 'a', minutes: 5, now}).ok, true);
  // A rename onto a file another process is reading fails for a moment on Windows; it is tried again, and a real fault still stops.
  {
    let calls = 0; const busy = code => () => { calls++; if (calls <= 3) throw Object.assign(Error(code), {code}); return 'moved'; };
    assert.equal(renameWithRetry('a', 'b', {rename: busy('EPERM'), pauseMs: 1}), 'moved'); assert.equal(calls, 4, 'EPERM three times, then it goes through');
    calls = 0; assert.equal(renameWithRetry('a', 'b', {rename: busy('EBUSY'), pauseMs: 1}), 'moved');
    assert.throws(() => renameWithRetry('a', 'b', {rename: () => { throw Object.assign(Error('stuck'), {code: 'EPERM'}); }, tries: 5, pauseMs: 1}), /stuck/, 'a rename that never goes through still throws');
    assert.throws(() => renameWithRetry('a', 'b', {rename: () => { throw Object.assign(Error('gone'), {code: 'ENOENT'}); }, pauseMs: 1}), /gone/, 'another error is not retried');
  }
  // Stale `schedule.json.<pid>.tmp` files (left when a write was stopped, 11 December) are swept on the next write; a fresh one and other files stay.
  {
    const folder = mkdtempSync(join(tmpdir(), 'tmpsweep-')), schedule = join(folder, 'schedule.json'), at = Date.now();
    try {
      for (const name of ['schedule.json.111.tmp', 'schedule.json.222.tmp', 'schedule.json.keep', 'other.111.tmp', 'schedule.json.abc.tmp']) writeFileSync(join(folder, name), 'x');
      utimesSync(join(folder, 'schedule.json.111.tmp'), new Date(at - 20 * 60000), new Date(at - 20 * 60000));
      assert.deepEqual(removeStaleTemporaries(schedule, {now: at}), ['schedule.json.111.tmp'], 'only the old temporary of this schedule goes');
      assert.deepEqual(readdirSync(folder).sort(), ['other.111.tmp', 'schedule.json.222.tmp', 'schedule.json.abc.tmp', 'schedule.json.keep']);
      // A write whose rename never goes through removes its own temporary, then throws.
      assert.throws(() => writeState({...readState(schedule), next: 5}, schedule, {rename: () => { throw Object.assign(Error('held open'), {code: 'EPERM'}); }, tries: 2, pauseMs: 1}), /held open/);
      assert.ok(!readdirSync(folder).some(name => name === `schedule.json.${process.pid}.tmp`), 'a write whose rename never goes through removes its own temporary');
      writeState({...readState(schedule), next: 5}, schedule);
      assert.ok(!readdirSync(folder).some(name => name === `schedule.json.${process.pid}.tmp`), 'a good write leaves no temporary of its own');
    } finally { rmSync(folder, {recursive: true, force: true}); }
  }
  // Two started bookings must not wait on each other: bookings 59 and 60 (both browser) with one browser place left, as on 11 December 2026.
  {
    const when = 1000 * 60 * 60 * 10, booked = (n, who) => ({n, who, job: 'j', minutes: 45, status: 'approved', at: when - 8 * 60000, browser: true});
    const stuck = {standing: 20, closed: [], turns: [{who: 'peoples-motion', since: when - 17 * 60000, minutes: 20, browser: true}],
      requests: [booked(59, 'integrator'), booked(60, 'claude-day3-burn')]};
    const first = decideStart(stuck, {who: 'integrator', booking: 59, now: when}), second = decideStart(stuck, {who: 'claude-day3-burn', booking: 60, now: when});
    assert.equal(first.ok, true, 'the booking that ranks first is granted: ' + first.why);
    assert.equal(second.ok, false); assert.match(second.why, /2 jobs already use a browser/, 'the other waits for the browser place, not for a booking that waits for it');
    const taken = {...stuck, turns: [...stuck.turns, {who: 'integrator', since: when, minutes: 45, browser: true}], requests: [{...stuck.requests[0], status: 'taken'}, stuck.requests[1]]};
    assert.equal(decideStart(taken, {who: 'claude-day3-burn', booking: 60, now: when}).ok, false, 'with the first one running, the second still waits for a free browser place');
    const freed = {...taken, turns: [taken.turns[1]]};
    assert.equal(decideStart(freed, {who: 'claude-day3-burn', booking: 60, now: when}).ok, true, 'and is granted when the other turn ends');
    // A job with no booking still waits behind both started bookings (it counts them all).
    const plain = decideStart({...stuck, turns: []}, {who: 'run-tests-1', minutes: 20, now: when});
    assert.equal(plain.ok, true, 'two started bookings and no turn leave a third place to a plain job');
    const full = decideStart({...stuck, requests: [...stuck.requests, booked(61, 'third')]}, {who: 'run-tests-2', minutes: 20, now: when});
    assert.equal(full.ok, false); assert.match(full.why, /4 heavy jobs are held \(the limit is 3\)/);
    // Equal times rank by number, so the later number never goes first.
    assert.equal(decideStart({...stuck, requests: [booked(60, 'claude-day3-burn'), booked(59, 'integrator')]}, {who: 'claude-day3-burn', booking: 60, now: when}).ok, false);
  }
  // LAPTOP-TURNS-GAPS: a job waiting for a turn shows in status and leaves it when it starts; renew keeps a turn that is making progress.
{
  reset();
  for (const [name, pid] of [['a', 41], ['b', 42], ['c', 43]]) { live.add(pid); await takeTurn(name, {pid, minutes: 20}); }
  live.add(44);
  const waits = await takeTurn('d', {pid: 44, minutes: 20, maxWaitMs: 1000});
  assert.ok(waits.timedOut, 'a fourth job waits');
  assert.match(describe(await status(world())), /waiting: d, 20 min, since .*3 heavy jobs are held/, 'status lists the waiting job and why');
  await release('a', world()); live.delete(41);
  const starts = await takeTurn('d', {pid: 44, minutes: 20, maxWaitMs: 1000});
  assert.ok(starts.turn, 'it starts when a turn frees');
  assert.ok(!describe(await status(world())).includes('waiting:'), 'and leaves the waiting list');
  live.delete(42);   // a waiting job whose process ends is dropped
  live.add(45); await takeTurn('e', {pid: 45, minutes: 20, maxWaitMs: 1000}); await takeTurn('f', {pid: 46, minutes: 20, maxWaitMs: 1000});
  live.delete(46); assert.ok(!describe(await status(world())).includes('waiting: f'), 'a waiting job whose process is gone is dropped');
  reset(); live.add(51); await takeTurn('long', {pid: 51, minutes: 20});
  now += 30 * MIN; assert.ok(await renew('long', world()), 'a turn in progress is renewed');
  now += 30 * MIN; assert.match(describe(await status(world())), /turn: long/, 'and is not freed for age 30 minutes after its renewal (stated 20, grace 15)');
  now += 10 * MIN; assert.match(describe(await status(world())), /freed long's turn/, 'but is freed when it makes no progress for the stated minutes plus the grace');
}
// An unreadable schedule file is never written over as empty; a missing one is a new schedule; the copy kept at the last write rescues a damaged one.
{
  const damaged = join(mkdtempSync(join(tmpdir(), 'turns-damaged-')), 'schedule.json');
  assert.deepEqual(readState(damaged).turns, [], 'a missing file is a new schedule');
  writeFileSync(damaged, JSON.stringify({standing: 20, closed: [{n: 1, from: 1, to: 2, reason: 'x'}], turns: [], requests: [], next: 2}));
  await withLock(async () => { const state = readState(damaged); state.next = 3; writeFileSync(damaged + '.tmp', JSON.stringify(state)); copyFileSync(damaged, damaged + '.bak'); renameSync(damaged + '.tmp', damaged); }, {file: damaged});
  writeFileSync(damaged, '{"standing": 20, "clos');
  assert.equal(readState(damaged).closed.length, 1, 'a half-written file is read from the copy kept at the last write');
  rmSync(damaged);
  assert.equal(readState(damaged).closed.length, 1, 'a file caught mid-replacement (gone, with its copy kept) is read from the copy, not as an empty schedule');
  rmSync(damaged + '.bak');
  writeFileSync(damaged, '{"standing": 20, "clos');
  assert.throws(() => readState(damaged), /cannot be read/, 'with no usable copy the tool stops instead of starting empty');
}
// LAPTOP-TURNS-PATH: one schedule in the home folder; the fullest old copy is carried over once; an old copy is warned of; a fresh schedule is never
// written over a used one.
{
  const {spawnSync} = await import('node:child_process');
  const home = mkdtempSync(join(tmpdir(), 'turns-home-'));
  const oldReal = join(home, 'real.json'), oldPackage = join(home, 'package.json');
  writeFileSync(oldReal, JSON.stringify({standing: 20, closed: [], turns: [], waiting: [], requests: [], next: 1}));
  writeFileSync(oldPackage, JSON.stringify({standing: 20, closed: [], turns: [], waiting: [], requests: [{n: 25, who: 'a', job: 'j', minutes: 30}, {n: 26, who: 'b', job: 'k', minutes: 30}], next: 27}));
  const run = (...args) => {
    const env = {...process.env, HOME: home, USERPROFILE: home, LAPTOP_TURN_OLD_COPIES: [oldReal, oldPackage].join(';'), LOCALAPPDATA: home};
    delete env.LAPTOP_TURN_FILE; delete env.LAPTOP_TURN_HELD;
    return spawnSync(process.execPath, [join(import.meta.dirname, 'laptop-turn.mjs'), ...args], {env, encoding: 'utf8'});
  };
  const first = run('status');
  assert.match(first.stdout, /schedule file: .*\.duel-laptop[\\/]schedule\.json/, 'the schedule is in the home folder');
  assert.equal(JSON.parse(readFileSync(join(home, '.duel-laptop', 'schedule.json'), 'utf8')).requests.length, 2, 'the fuller old copy was carried over');
  assert.equal(JSON.parse(readFileSync(join(home, '.duel-laptop', 'schedule.json'), 'utf8')).next, 27, 'and is the file now');
  assert.match(first.stdout, /WARNING: an old copy of the schedule is still at /, 'status warns while an old copy exists');
  writeFileSync(oldPackage, JSON.stringify({standing: 20, closed: [], turns: [], waiting: [], requests: [], next: 99}));
  assert.equal(JSON.parse(run('status') && readFileSync(join(home, '.duel-laptop', 'schedule.json'), 'utf8')).next, 27, 'an old copy is read once, never again');
  const file = join(home, 'guard.json');
  writeFileSync(file, JSON.stringify({standing: 20, closed: [], turns: [], waiting: [], requests: [], next: 30}));
  assert.throws(() => writeState({standing: 20, closed: [], turns: [], waiting: [], requests: [], next: 1}, file), /Refusing to write a schedule/, 'a fresh schedule is never written over a used one');
  writeState({standing: 20, closed: [], turns: [], waiting: [], requests: [], next: 31}, file);
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).next, 31, 'a later one is written');
  rmSync(home, {recursive: true, force: true});
}
// LAPTOP-QUEUE: first come first served, the Integrator first, and a job running when a closed window starts is stopped by its own process id.
{
  const waitingRow = (who, minutes, since, extra = {}) => ({who, pid: null, since, seen: now, minutes, browser: false, alone: false, why: 'x', ...extra});
  const base = () => ({standing: 90, closed: [], turns: [], waiting: [], requests: [], next: 1});
  now = at(10);
  // Three places held, one waiting job that has waited longest: a newcomer is not granted ahead of it even though a place is free.
  let state = base();
  state.turns = [{who: 'h1', pid: 1, since: now, minutes: 30}, {who: 'h2', pid: 2, since: now, minutes: 30}];
  state.waiting = [waitingRow('early', 10, now - 5 * MIN)];
  let verdict = decideStart(state, {who: 'late', minutes: 10, now, since: now});
  assert.equal(verdict.ok, false, 'a free place goes to the job that waited longer');
  assert.match(verdict.why, /early is next in line/);
  assert.equal(decideStart(state, {who: 'early', minutes: 10, now, since: now - 5 * MIN}).ok, true, 'the longer waiter takes it');
  // Two free places and one earlier waiter: both fit, so the later one is not held back.
  state.turns = [{who: 'h1', pid: 1, since: now, minutes: 30}];
  assert.equal(decideStart(state, {who: 'late', minutes: 10, now, since: now}).ok, true, 'a later job goes too when both fit');
  // The Integrator goes ahead of a job that waited longer.
  state.turns = [{who: 'h1', pid: 1, since: now, minutes: 30}, {who: 'h2', pid: 2, since: now, minutes: 30}];
  state.waiting = [waitingRow('long-wait', 10, now - 30 * MIN), waitingRow('integrator', 10, now - MIN)];
  assert.equal(decideStart(state, {who: 'long-wait', minutes: 10, now, since: now - 30 * MIN}).ok, false, 'the Integrator is ahead of a longer waiter');
  assert.equal(decideStart(state, {who: 'integrator', minutes: 10, now, since: now - MIN}).ok, true, 'and takes the place ');
  // The Integrator that waited later still goes first among those that fit, but a waiter who does not fit (a browser job, no browser place) is skipped.
  state.turns = [{who: 'b1', pid: 1, since: now, minutes: 30, browser: true}, {who: 'b2', pid: 2, since: now, minutes: 30, browser: true}];
  state.waiting = [waitingRow('browser-wait', 10, now - 30 * MIN, {browser: true})];
  assert.equal(decideStart(state, {who: 'plain', minutes: 10, now, since: now}).ok, true, 'a job that fits is not held for one that cannot');
  // A waiting row that has not been refreshed for two minutes is not in the line (its tool stopped polling); a booking holder ignores the line.
  state.turns = [{who: 'h1', pid: 1, since: now, minutes: 30}, {who: 'h2', pid: 2, since: now, minutes: 30}];
  state.waiting = [waitingRow('gone', 10, now - 30 * MIN, {seen: now - 3 * MIN})];
  assert.equal(decideStart(state, {who: 'late', minutes: 10, now, since: now}).ok, true, 'a row nobody is polling for does not block');
  // End to end through the file: a waiter that started first is granted first when a place frees.
  reset(); [1, 2, 3, 4, 5].forEach(pid => live.add(pid));
  await director('standing', ['90'], {...world(), flags: ['--director'], cwd: dir, branch: () => 'integration/wasteland'});
  for (const [index, who] of ['a', 'b', 'c'].entries()) await takeTurn(who, {pid: index + 1, minutes: 20});
  const order = [];
  const early = takeTurn('first-in', {pid: 4, minutes: 10, maxWaitMs: 1e12, sleepFn: () => new Promise(done => setTimeout(done, 5))}).then(result => order.push('first-in' + (result.turn ? '' : '!')));
  now += MIN;
  const late = takeTurn('second-in', {pid: 5, minutes: 10, maxWaitMs: 1e12, sleepFn: () => new Promise(done => setTimeout(done, 5))}).then(result => order.push('second-in' + (result.turn ? '' : '!')));
  await new Promise(done => setTimeout(done, 50));
  await release('a', world());
  await Promise.race([early, new Promise(done => setTimeout(done, 3000))]);
  assert.equal(order[0], 'first-in', 'the job that waited first took the freed place');
  await release('b', world()); await Promise.race([late, new Promise(done => setTimeout(done, 3000))]);
  assert.deepEqual(order, ['first-in', 'second-in']);

  // A closed window that starts while a job runs: the job is stopped by its own process id, its turn is given back and listed.
  reset(); live.add(41); live.add(42); live.add(43);
  state = base();
  state.turns = [{who: 'runner', pid: 41, since: now, minutes: 20}, {who: 'booked', pid: 42, since: now, minutes: 20, booking: 9}, {who: 'hand', pid: 43, since: now, minutes: 20, exempt: true},
    {who: 'cli', pid: null, since: now, minutes: 20}];
  state.closed = [{id: 5, from: now + 10 * MIN, to: now + 70 * MIN, reason: 'a call'}];
  const stopped = [];
  const stop = pid => { stopped.push(pid); live.delete(pid); return true; };
  assert.deepEqual(sweep(state, {now: now + 5 * MIN, alive: world().alive, stop}), [], 'nothing is stopped before the window starts');
  const notes = sweep(state, {now: now + 11 * MIN, alive: world().alive, stop});
  assert.deepEqual(stopped, [41], 'only the job with its own process id and no booking is stopped');
  assert.equal(state.turns.some(turn => turn.who === 'runner'), false, 'its turn is given back');
  assert.deepEqual(state.turns.map(turn => turn.who).sort(), ['booked', 'cli', 'hand'], 'a booked, an exempt and a processless turn stay');
  assert.match(notes.join('\n'), /stopped runner's job \(process 41\)/);
  assert.equal(state.stopped.length, 1);
  assert.match(describe({...state, notes: [], now: now + 11 * MIN, waiting: []}), /stopped by a closed window: runner, process 41/);
  // A stop that fails leaves the turn and says so; without a stop function nothing is touched.
  state = base(); live.add(44);
  state.turns = [{who: 'stuck', pid: 44, since: now, minutes: 20}];
  state.closed = [{id: 6, from: now, to: now + 60 * MIN, reason: 'a call'}];
  assert.match(sweep(state, {now: now + MIN, alive: world().alive, stop: () => false}).join('\n'), /could not stop stuck's job/);
  assert.equal(state.turns.length, 1);
  sweep(state, {now: now + MIN, alive: world().alive}); assert.equal(state.turns.length, 1, 'with no stop function a process is never touched');
  // A turn older than its minutes plus the grace is freed, never stopped (its process id may belong to something else by now).
  state = base(); live.add(45); const killed = [];
  state.turns = [{who: 'old', pid: 45, since: now - 120 * MIN, minutes: 20}];
  state.closed = [{id: 7, from: now - MIN, to: now + 60 * MIN, reason: 'a call'}];
  sweep(state, {now, alive: world().alive, stop: pid => { killed.push(pid); return true; }});
  assert.deepEqual(killed, []); assert.equal(state.turns.length, 0, 'freed for age, not stopped');
  // A failed stop is said once and tried again only after five minutes.
  state = base(); live.add(46); let tries = 0;
  state.turns = [{who: 'stuck', pid: 46, since: now, minutes: 60}];
  state.closed = [{id: 8, from: now - MIN, to: now + 60 * MIN, reason: 'a call'}];
  const fail = () => { tries++; return false; };
  assert.equal(sweep(state, {now, alive: world().alive, stop: fail}).length, 1);
  assert.equal(sweep(state, {now: now + MIN, alive: world().alive, stop: fail}).length, 0, 'not said twice');
  assert.equal(tries, 1, 'not tried again within five minutes');
  sweep(state, {now: now + 6 * MIN, alive: world().alive, stop: fail}); assert.equal(tries, 2);
  // The real stop never ends the caller, its parent, or the job that started the caller.
  process.env.LAPTOP_TURN_HELD = '999999'; assert.equal(stopTree(999999), false, 'the job that started this tool is not stopped'); delete process.env.LAPTOP_TURN_HELD;
  assert.equal(stopTree(process.pid), false); assert.equal(stopTree(process.ppid), false);
  // A waiting row an older tool wrote (no `seen`) goes stale by its start time.
  state = base(); state.turns = [{who: 'h1', pid: 1, since: now, minutes: 30}, {who: 'h2', pid: 2, since: now, minutes: 30}];
  state.waiting = [{who: 'old-row', pid: null, since: now - 30 * MIN, minutes: 10, browser: false, alone: false, why: 'x'}];
  assert.equal(decideStart(state, {who: 'late', minutes: 10, now, since: now}).ok, true, 'a row with no seen time and an old start is not in the line');
  // `status` takes a stop function (the doorbell's pass uses it): a job running into a window is stopped through the file and listed.
  reset(); live.add(60);
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'runner', pid: 60, since: now, minutes: 60}], closed: [{id: 9, from: now - MIN, to: now + 60 * MIN, reason: 'a call'}]}));
  const sweptStops = [];
  const swept = await status({...world(), stop: pid => { sweptStops.push(pid); live.delete(pid); return true; }});
  assert.deepEqual(sweptStops, [60]); assert.equal(swept.stopped.length, 1); assert.equal(readState(file).turns.length, 0, 'saved with the turn given back');
  // HARNESS-HELD-TURN: a tool started inside a turn its seat holds uses it; one with no such turn queues as before.
  reset(); live.add(73); delete process.env.LAPTOP_TURN_HELD; delete process.env.LAPTOP_TURN_AS;
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'seat', pid: null, since: now, minutes: 35, browser: true}], next: 2}));
  const inside = await gate('browser-harness-1', ['scenario', 'x', '--as', 'seat'], {...quiet(), browser: true, pid: 73});
  assert.equal(inside.turn.inherited, true, 'the held turn is used, not a second one'); assert.deepEqual(inside.args, ['scenario', 'x']);
  assert.equal(readState(file).turns.length, 1, 'no second turn is taken'); await inside.done();
  assert.equal(readState(file).turns.length, 1, 'finishing does not give the seat\'s turn back');
  assert.equal(process.env.LAPTOP_TURN_HELD, '73', 'what the tool starts inherits the mark'); delete process.env.LAPTOP_TURN_HELD;
  process.env.LAPTOP_TURN_AS = 'seat';
  assert.equal((await gate('browser-harness-2', ['scenario', 'y'], {...quiet(), browser: true, pid: 73})).turn.inherited, true, 'LAPTOP_TURN_AS names the seat too');
  delete process.env.LAPTOP_TURN_AS; delete process.env.LAPTOP_TURN_HELD;
  const other = await gate('browser-harness-3', ['--as', 'nobody'], {...quiet(), browser: true, pid: 73});
  assert.ok(other.turn.turn && !other.turn.inherited, 'a seat with no turn takes one as before'); await other.done(); delete process.env.LAPTOP_TURN_HELD;
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'seat', pid: null, since: now - 120 * MIN, minutes: 35}], next: 2}));
  const old = await gate('browser-harness-4', ['--as', 'seat'], {...quiet(), browser: true, pid: 73});
  assert.ok(old.turn.turn && !old.turn.inherited, 'a turn past its minutes plus the grace is not used'); await old.done(); delete process.env.LAPTOP_TURN_HELD;
  // The seat's turn must have the shape the tool needs, a live process, and no closed window over it; a new turn is named for the tool.
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'seat', pid: null, since: now, minutes: 35, browser: false}], next: 2}));
  const noBrowser = await gate('browser-harness-5', ['--as', 'seat'], {...quiet(), browser: true, pid: 73});
  assert.ok(noBrowser.turn.turn && !noBrowser.turn.inherited, 'a turn with no browser place is not used by a browser tool');
  assert.equal(noBrowser.who, 'browser-harness-5', 'a new turn is named for the tool, not the seat');
  assert.deepEqual(readState(file).turns.map(row => row.who).sort(), ['browser-harness-5', 'seat'], 'both rows are held: the seat\'s and the tool\'s own'); delete process.env.LAPTOP_TURN_HELD;
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'seat', pid: null, since: now, minutes: 35, browser: true, alone: false}], next: 2}));
  await assert.rejects(gate('run-5', ['--as', 'seat'], {...quiet(), browser: true, alone: true, pid: 73, maxWaitMs: 1000}), /alone is a request/,
    'a turn that is not alone is not used by a tool that must be alone: it is sent to a request'); delete process.env.LAPTOP_TURN_HELD;
  writeFileSync(file, JSON.stringify({...base(), turns: [{who: 'seat', pid: 999, since: now, minutes: 35, browser: true}], next: 2}));
  const dead = await gate('browser-harness-6', ['--as', 'seat'], {...quiet(), browser: true, pid: 73});
  assert.ok(!dead.turn.inherited, 'a turn whose process is gone is not used'); delete process.env.LAPTOP_TURN_HELD;
  // --no-turn marks the caller as the holder, so what it starts does not queue.
  reset(); delete process.env.LAPTOP_TURN_HELD;
  await gate('runner', ['--no-turn'], {...quiet(), pid: 74});
  assert.equal(process.env.LAPTOP_TURN_HELD, '74', '--no-turn leaves the mark for children'); delete process.env.LAPTOP_TURN_HELD;
  // A booking taken marks its turn.
  reset(); live.add(50);
  await request('claude-tools', 'job', 10, world());
  await boss('approve', 1, '10:00');
  await takeTurn('claude-tools', {pid: 50, booking: 1});
  assert.equal(readState(file).turns[0].booking, 1, 'the saved turn names its booking');
  now = at(10);
}
console.log('laptop turn ok: turns, limits, browser limit, closed windows, requests, bookings, alone, standing length, stale owners, exempt, lane refusal, queue order, Integrator first, stop in a closed window');
} finally {
  rmSync(dir, {recursive: true, force: true});
}
