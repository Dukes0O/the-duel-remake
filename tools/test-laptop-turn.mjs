// LAPTOP-TURNS: the turn file's rules, run against a temporary file with a made-up clock, a made-up list of running jobs and a
// made-up list of live processes. Nothing here starts a heavy job or reads the real turn file.
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {book, describe, mayStart, readState, release, status, sweep, takeTurn as take, withLock, BOOKING_GRACE_MIN, TURN_GRACE_MIN} from './laptop-turn.mjs';

const dir = mkdtempSync(join(tmpdir(), 'laptop-turn-test-'));
let clock = Date.parse('2026-12-10T10:00:00Z');
const MIN = 60000;
const live = new Set();
const jobs = [];
const world = () => ({file: join(dir, 'turns.json'), now: () => clock, alive: pid => live.has(pid), log: () => {}});
const options = (extra = {}) => ({...world(), count: () => jobs, sleepFn: async () => { clock += 5000; }, pollMs: 0, ...extra});
const reset = () => { rmSync(join(dir, 'turns.json'), {force: true}); live.clear(); jobs.length = 0; };
delete process.env.LAPTOP_TURN_HELD; delete process.env.LAPTOP_TURN_EXEMPT; delete process.env.LAPTOP_TURN;
// Each take is a different tool's own process: the marker a take leaves is cleared unless a test asks for it (the inherited case).
let keepHeld = false;
const takeTurn = async (...args) => { if (!keepHeld) delete process.env.LAPTOP_TURN_HELD; return take(...args); };

try {
  // A first and a second turn are given at once; a third waits.
  reset(); live.add(101); live.add(102); live.add(103);
  assert.ok((await takeTurn('a', options({pid: 101}))).turn);
  assert.ok((await takeTurn('b', options({pid: 102}))).turn);
  const third = await takeTurn('c', options({pid: 103, maxWaitMs: 60000}));
  assert.equal(third.timedOut, true, 'a third heavy job waits while two hold turns');
  assert.match(third.why, /2 heavy jobs are running/);

  // A turn given back lets the waiting one in.
  await release('a', world());
  assert.ok((await takeTurn('c', options({pid: 103}))).turn, 'the turn freed is taken');
  assert.deepEqual(readState(world().file).turns.map(turn => turn.who).sort(), ['b', 'c']);
  delete process.env.LAPTOP_TURN_HELD;

  // Jobs the process list shows that hold no turn of their own count too; one that does is counted once.
  reset(); live.add(201);
  jobs.push({pid: 900, command: 'node tools/run-tests.mjs'}, {pid: 901, command: 'node tools/run-browser-scenarios.mjs'});
  assert.equal((await takeTurn('d', options({pid: 201, maxWaitMs: 20000}))).timedOut, true, 'two running jobs outside the file block a start');
  jobs.length = 0; jobs.push({pid: 900, command: 'node tools/run-tests.mjs'});
  assert.ok((await takeTurn('d', options({pid: 201}))).turn, 'one other job running leaves a place');
  // Once it has a turn, a job that also shows in the process list is counted once.
  const counted = await status({...world(), count: () => [{pid: 201, command: 'its own process'}, {pid: 900, command: 'node tools/run-tests.mjs'}]});
  assert.equal(counted.running.length, 1);
  assert.match(describe(counted), /heavy count: 2 of 2/);
  delete process.env.LAPTOP_TURN_HELD;

  // A turn whose owner's process is gone is freed, with a note.
  reset(); live.add(301); live.add(302);
  await takeTurn('old', options({pid: 301})); await takeTurn('old2', options({pid: 302}));
  delete process.env.LAPTOP_TURN_HELD;
  live.delete(301);
  const notes = [];
  assert.ok((await takeTurn('new', options({pid: 303, log: line => notes.push(line)}))).turn, 'a turn of a gone process is freed for the next');
  assert.ok(notes.some(note => /freed old's turn: its process 301 is gone/.test(note)), notes.join('\n'));
  delete process.env.LAPTOP_TURN_HELD;

  // A turn older than its stated minutes plus 15 is freed even though its process is alive.
  reset(); live.add(401);
  await takeTurn('long', options({pid: 401, minutes: 10})); delete process.env.LAPTOP_TURN_HELD;
  clock += (10 + TURN_GRACE_MIN) * MIN - 1;
  assert.equal((await status(world())).turns.length, 1, 'still held at its limit');
  clock += 2;
  const late = await status(world());
  assert.equal(late.turns.length, 0, 'freed after its stated minutes plus 15');
  assert.match(late.notes.join(), /freed long's turn: \d+ minutes old/);

  // A turn with no process (the command line's own) lasts until it is released.
  reset();
  await takeTurn('hand', options({pid: null, minutes: 60})); delete process.env.LAPTOP_TURN_HELD;
  clock += 30 * MIN;
  assert.equal((await status(world())).turns.length, 1, 'no process, so only age frees it');

  // One booking at a time; the owner's wait takes it; others wait behind it.
  reset(); live.add(501); live.add(502); live.add(503);
  assert.equal((await book('first', 5, world())).ok, true);
  const second = await book('second', 5, world());
  assert.equal(second.ok, false); assert.match(second.why, /first already has the next turn booked/);
  assert.equal((await book('first', 10, world())).ok, true, 'the owner may move their own booking');
  jobs.push({pid: 900, command: 'node tools/run-tests.mjs'});
  const behind = await takeTurn('other', options({pid: 502, maxWaitMs: 20000}));
  assert.equal(behind.timedOut, true, 'with one job running and a booking for someone else, a start waits');
  assert.match(behind.why, /first has the next turn booked/);
  assert.ok((await takeTurn('first', options({pid: 501}))).turn, 'the booking owner starts at once');
  assert.equal(readState(world().file).booking, null, 'taking the turn ends the booking');
  delete process.env.LAPTOP_TURN_HELD;

  // A booking nobody takes ends 20 minutes after its time.
  reset();
  await book('late', 10, world());
  clock += (10 + BOOKING_GRACE_MIN) * MIN - 1;
  assert.ok((await status(world())).booking, 'still booked at the end of its grace');
  clock += 2;
  const expired = await status(world());
  assert.equal(expired.booking, null); assert.match(expired.notes.join(), /late's booking/);

  // Alone: waits until nothing runs, then holds every other start until released.
  reset(); live.add(601); live.add(602); live.add(603);
  await takeTurn('plain', options({pid: 601})); delete process.env.LAPTOP_TURN_HELD;
  const alone = takeTurn('frames', options({pid: 602, alone: true, sleepFn: async () => { clock += 5000; if (clock > Date.parse('2026-12-10T10:00:30Z')) await release('plain', world()); }}));
  const got = await alone;
  assert.ok(got.turn?.alone, 'alone starts once the count is 0');
  delete process.env.LAPTOP_TURN_HELD;
  const blocked = await takeTurn('plain2', options({pid: 603, maxWaitMs: 30000}));
  assert.equal(blocked.timedOut, true); assert.match(blocked.why, /frames holds the laptop alone/);
  await release('frames', world());
  assert.ok((await takeTurn('plain2', options({pid: 603}))).turn, 'released, the next start goes');
  delete process.env.LAPTOP_TURN_HELD;

  // An alone booking keeps others out, and one alone job waiting does not start while any job runs.
  reset(); live.add(701);
  await book('rec', 0, {...world(), alone: true});
  assert.equal((await takeTurn('x', options({pid: 701, maxWaitMs: 20000}))).timedOut, true);
  assert.deepEqual(mayStart({turns: [], booking: {who: 'rec', alone: true, at: clock}}, {who: 'x', alone: false, running: 0}), {ok: false, why: 'rec has the laptop booked alone'});
  assert.equal(mayStart({turns: [], booking: null}, {who: 'a', alone: true, running: 1}).ok, false);
  assert.equal(mayStart({turns: [], booking: null}, {who: 'a', alone: true, running: 0}).ok, true);

  // A release's own checks and the night check never wait, and still count.
  reset(); live.add(801); live.add(802); live.add(803); live.add(804);
  await takeTurn('a', options({pid: 801})); await takeTurn('b', options({pid: 802})); delete process.env.LAPTOP_TURN_HELD;
  assert.ok((await takeTurn('night', options({pid: 803, exempt: true}))).turn, 'an exempt job starts with two running');
  delete process.env.LAPTOP_TURN_HELD;
  assert.equal(readState(world().file).turns.length, 3);
  await release('night', world());
  assert.equal(describe(await status({...world(), count: () => []})).includes('heavy count: 2 of 2'), true);

  // A tool started by one that holds a turn does not wait for a second one (no waiting on its own parent).
  reset(); live.add(901); live.add(902); live.add(903);
  await takeTurn('p1', options({pid: 901}));
  await takeTurn('p2', options({pid: 902}));
  assert.equal(process.env.LAPTOP_TURN_HELD, '902');
  keepHeld = true;
  assert.equal((await takeTurn('child', options({pid: 903}))).inherited, 902, 'a child of a turn holder passes');
  keepHeld = false; delete process.env.LAPTOP_TURN_HELD;

  // The sweep and the lock themselves.
  const state = {turns: [{who: 'g', pid: 1, since: clock, minutes: 5}], booking: null};
  assert.equal(sweep(state, {now: clock, alive: () => false}).length, 1);
  reset();
  const order = [];
  await Promise.all([1, 2, 3].map(async number => withLock(async () => { order.push('in' + number); await new Promise(done => setTimeout(done, 20)); order.push('out' + number); }, world())));
  assert.deepEqual(order.map(item => item.slice(0, 2)), ['in', 'ou', 'in', 'ou', 'in', 'ou'], 'one holder of the lock at a time');
  assert.equal(existsSync(world().file + '.lock'), false, 'the lock folder is gone');

  // Off switch for a machine without the tool.
  process.env.LAPTOP_TURN = 'off';
  assert.equal((await takeTurn('anyone', options())).skipped, 'LAPTOP_TURN=off');
  delete process.env.LAPTOP_TURN;
  console.log('laptop turn ok: take, wait, release, stale owner, age limit, one booking, booking expiry, alone, exempt, inherited, lock');
} finally {
  rmSync(dir, {recursive: true, force: true});
}
