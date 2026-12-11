// WATCHER-WAKE-BOOKINGS and WATCHER-READY-NOT-MERGED (tools/watcher-checks.mjs), and the booking's session field in tools/laptop-turn.mjs.
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {director, request, readState, SEAT_LINES} from './laptop-turn.mjs';
import {bookingSession, bookingWakes, lapsedBookings, readyNotMerged, idleGap} from './watcher-checks.mjs';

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

// Ready and not merged.
const tip = hours => ({branch: 'codex/X', card: 'X', sha: 'a'.repeat(40), status: 'ready to merge', tipAt: now - hours * 3600000, merged: false});
const found = hours => readyNotMerged([tip(hours)], state(), {now, director: 'local_dir'});
check(found(2.9).length === 0, 'a ready branch under 3 hours is not reported');
check(found(3.1).length === 1 && /X on codex\/X/.test(found(3.1)[0].text) && /Nobody has booked it/.test(found(3.1)[0].text), 'past 3 hours it is reported, naming the card, branch and wait');
check(found(5)[0].key === `ready-unmerged:codex/X:${'a'.repeat(40)}`, 'the key is the branch and the tip, so it goes once per tip');
check(readyNotMerged([{...tip(5), merged: true}], state(), {now, director: 'd'}).length === 0, 'a merged branch is not reported');
check(readyNotMerged([{...tip(5), status: 'building'}], state(), {now, director: 'd'}).length === 0, 'a branch not marked ready is not reported');
const booked = readyNotMerged([tip(5)], state({requests: [row(9, 'integrator', 30, {job: 'Batch: X and Y'})]}), {now, director: 'd'});
check(/is booked \(booking 9, integrator\)/.test(booked[0].text), 'a card a booking names is reported as booked, not as waiting');

// The idle laptop: a gap of 20 minutes or more with no turn held, reported once, naming who could move up.
{
  const gap = (extra, at = now) => idleGap(state(extra), {now: at, director: 'local_dir', sessions});
  const bookings = [row(5, 'play-tester', 45, {job: 'a drive'}), row(6, 'claude-tools', 90, {minutes: 30, job: 'a run'}), row(7, 'nobody', 120)];
  const one = gap({requests: bookings});
  check(one && one.to === 'local_dir' && /free for 45 minutes, until \d\d:\d\d/.test(one.text), 'a 45 minute gap with no turn is reported with its length');
  check(/booking 5 \(play-tester[^)]*could move up\)/.test(one.text) && /booking 6 \(claude-tools[^)]*could move up\)/.test(one.text), 'bookings that can move up say so');
  check(!/booking 7 \(nobody[^)]*could move up/.test(one.text), 'a booking whose seat has no session does not');
  check(one.key === gap({requests: bookings}, now + 5 * MIN).key, 'the same gap has the same key, so it is reported once');
  check(gap({requests: [row(5, 'play-tester', 19)]}) === null, 'a gap under 20 minutes is not reported');
  check(gap({requests: [row(5, 'play-tester', 45)], turns: [{who: 'integrator'}]}) === null, 'a held turn means no gap');
  check(gap({requests: []}) === null, 'no booking, nothing to report');
  check(gap({requests: [row(5, 'play-tester', 45)], closed: [{from: now - MIN, to: now + 30 * MIN}]}) === null, 'a closed window now means no gap');
  check(gap({requests: [row(5, 'play-tester', 60, {minutes: 30})], closed: [{from: now + 10 * MIN, to: now + 20 * MIN}]}) === null,
    'a closed window 10 minutes away ends the gap there: nothing is reported (11 December, "free for 50 minutes" six minutes before a call)');
  const beforeCall = gap({requests: [row(5, 'play-tester', 70, {minutes: 20}), row(6, 'claude-tools', 80, {minutes: 45})], closed: [{from: now + 40 * MIN, to: now + 60 * MIN}]});
  check(/free for 40 minutes, until \d\d:\d\d \(a closed window starts then\)/.test(beforeCall.text) && /booking 5 \(play-tester[^)]*could move up\)/.test(beforeCall.text) &&
    !/booking 6 \(claude-tools[^)]*could move up/.test(beforeCall.text), 'a gap ends at the next closed window, and only a booking short enough for it could move up');
  check(gap({requests: [row(5, 'play-tester', 70, {minutes: 45})], closed: [{from: now + 30 * MIN, to: now + 50 * MIN}]}) === null,
    'a gap shorter than every booking that could move up is not reported');
  check(gap({requests: [row(7, 'nobody', 90, {minutes: 10})]}) === null, 'no booking with a session to wake, nothing is reported');
  // A moved booking's wake follows its new time: moved to 20 minutes away, it now wakes; at 60 it did not.
  check(bookingWakes(state({requests: [row(5, 'play-tester', 60)]}), {now, sessions}).length === 0 &&
    bookingWakes(state({requests: [row(5, 'play-tester', 20)]}), {now, sessions})[0].key === `wake:5:${now + 20 * MIN}`, 'a moved booking\'s wake-up follows its new time');
}

// One clock: a booking at 08:00 on the laptop reads 08:00 in the Watcher's words, with Node's zone an hour behind Windows (offset forced here).
{
  const saved = process.env.LAPTOP_TURN_UTC_OFFSET_MIN;
  process.env.LAPTOP_TURN_UTC_OFFSET_MIN = '-420';   // the laptop's zone: UTC-7, so 08:00 is 15:00 UTC; Node's own table is not consulted
  try {
    const at = Date.UTC(2026, 11, 11, 15, 0), nearHour = Date.UTC(2026, 11, 11, 14, 59);
    const lapse = lapsedBookings({requests: [{n: 57, who: 'play-tester', job: 'a drive', status: 'lapsed', at}, {n: 58, who: 'play-tester', job: 'a drive', status: 'lapsed', at: nearHour}]}, {sessions, director: 'dir'});
    check(/booking 57 .* at 08:00 /.test(lapse[0].text) && /booking 58 .* at 07:59 /.test(lapse[1].text), 'a lapse report shows the laptop\'s clock, the same as laptop-turn (08:00 and 07:59)');
    const wake = bookingWakes({requests: [row(59, 'play-tester', 10, {at: at + 10 * MIN * 0 + (at - at)})]}, {now: at - 10 * MIN, sessions});
    check(wake.length === 1 && /starts at 08:00 /.test(wake[0].text), 'a wake-up says the booking starts at the laptop\'s 08:00');
    const gap = idleGap({requests: [row(60, 'play-tester', 90, {at})], turns: []}, {now: at - 90 * MIN, director: 'dir', sessions});
    check(/until 08:00\./.test(gap.text) && /\(play-tester, a job, 08:00 for/.test(gap.text), 'a free-gap report shows the laptop\'s clock');
  } finally { if (saved === undefined) delete process.env.LAPTOP_TURN_UTC_OFFSET_MIN; else process.env.LAPTOP_TURN_UTC_OFFSET_MIN = saved; }
}
console.log(`watcher checks ok: ${checks} checks`);
