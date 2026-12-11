// WATCHER-WAKE-BOOKINGS (tools/watcher-checks.mjs), and the booking's session field in tools/laptop-turn.mjs.
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {director, request, readState, SEAT_LINES} from './laptop-turn.mjs';
import {bookingSession, bookingWakes, lapsedBookings} from './watcher-checks.mjs';

const MIN = 60000, now = Date.UTC(2026, 11, 11, 12, 0);
const sessions = {'Play-tester': 'local_play', 'Tools and saves': 'local_tools', Integrator: 'local_integ'};
const row = (n, who, minutesAway, extra = {}) => ({n, who, job: 'a job', minutes: 30, status: 'approved', at: now + minutesAway * MIN, ...extra});
let checks = 0; const check = (ok, message) => { assert.ok(ok, message); checks++; };

// The seat table and the session field, written by approve and assign.
{
  const dir = mkdtempSync(join(tmpdir(), 'watcher-'));
  const file = join(dir, 'schedule.json');
  try {
    const first = await request('claude-tools', 'a job', 30, {file, now: () => now});
    await director('approve', [String(first.n), '23:00'], {file, flags: ['--director'], cwd: dir, now: () => now});
    let saved = readState(file).requests[0];
    check(saved.line === 'Tools and saves' && saved.session === undefined, 'approve writes the seat\'s line, and no session unless one is given');
    await director('assign', ['play-tester', 'drive', '23:15', '45'], {file, flags: ['--director'], cwd: dir, now: () => now, session: 'local_given'});
    saved = readState(file).requests[1];
    check(saved.line === 'Play-tester' && saved.session === 'local_given', 'assign writes the line and the session it was given');
    await director('assign', ['somebody-new', 'drive', '23:15', '45'], {file, flags: ['--director'], cwd: dir, now: () => now});
    check(readState(file).requests[2].line === undefined, 'a seat the table does not know gets no line');
  } finally { rmSync(dir, {recursive: true, force: true}); }
  check(SEAT_LINES['claude-day3-burn'] === 'Clear-out' && SEAT_LINES.integrator === 'Integrator', 'the table names the seats');
}

// Who a booking wakes.
check(bookingSession(row(1, 'play-tester', 10), sessions) === 'local_play', 'the seat table gives the session through lines.json');
check(bookingSession(row(1, 'play-tester', 10, {session: 'local_x'}), sessions) === 'local_x', 'a session on the booking wins');
check(bookingSession(row(1, 'nobody', 10), sessions) === null, 'an unknown seat has no session');

// The 35 minutes.
const state = extra => ({turns: [], waiting: [], requests: [], ...extra});
check(bookingWakes(state({requests: [row(1, 'play-tester', 30)]}), {now, sessions}).length === 1, 'a booking 30 minutes away wakes its session');
check(bookingWakes(state({requests: [row(1, 'play-tester', 36)]}), {now, sessions}).length === 0, 'one 36 minutes away does not');
const one = bookingWakes(state({requests: [row(7, 'claude-tools', 5)]}), {now, sessions})[0];
check(one.to === 'local_tools' && /booking 7 starts at/.test(one.text) && /wait claude-tools --booking 7/.test(one.text), 'the words name the booking and the exact command');
check(one.key === bookingWakes(state({requests: [row(7, 'claude-tools', 5)]}), {now: now + MIN, sessions})[0].key, 'the key stays the same from one run to the next, so it goes once');
check(bookingWakes(state({requests: [row(1, 'play-tester', 5)], turns: [{who: 'play-tester'}]}), {now, sessions}).length === 0, 'a seat that holds a turn is not woken');
check(bookingWakes(state({requests: [row(1, 'play-tester', 5)], waiting: [{who: 'play-tester'}]}), {now, sessions}).length === 0, 'a seat already waiting is not woken');
check(bookingWakes(state({requests: [row(1, 'play-tester', -10)]}), {now, sessions}).length === 1, 'a booking whose time has come and gone a little still wakes');
check(bookingWakes(state({requests: [row(1, 'play-tester', -30)]}), {now, sessions}).length === 0, 'one past its grace does not');
check(bookingWakes(state({requests: [row(1, 'play-tester', 5, {status: 'open'})]}), {now, sessions}).length === 0, 'an unapproved request is not a booking');
check(bookingWakes(state({requests: [row(1, 'nobody', 5)]}), {now, sessions})[0].to === null, 'a seat with no session is reported with no one to wake');

// A lapsed booking goes to the Director once, naming the seat and the session.
const lapsed = lapsedBookings(state({requests: [row(22, 'claude-day3-burn', -90, {status: 'lapsed'}), row(23, 'play-tester', 5)]}), {sessions, director: 'local_dir'});
check(lapsed.length === 1 && lapsed[0].to === 'local_dir' && /booking 22 \(claude-day3-burn/.test(lapsed[0].text), 'a lapsed booking is reported to the Director with its seat');

console.log(`watcher checks ok: ${checks} checks`);
