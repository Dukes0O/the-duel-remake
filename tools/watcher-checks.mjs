// WATCHER-WAKE-BOOKINGS and WATCHER-READY-NOT-MERGED: the two things the Watcher (the scheduled task `duel-alarm-clock`, its script
// line-watch.mjs, outside this repository) asks of the schedule and of the branches. They are plain functions that return what to tell
// and to whom; line-watch.mjs sends the words and remembers each key, so every message goes once. The Watcher builds and merges nothing.
import {SEAT_LINES, BOOKING_GRACE_MIN, clock} from './laptop-turn.mjs';
export {readCloudRegister} from './board.mjs';

const MIN = 60000;
export const WAKE_MINUTES = 35;
export const READY_HOURS = 3;
// Every time shown is the laptop's own (Windows') clock, as laptop-turn shows it: Node's own zone read an hour behind Windows on 11 December 2026.

// The session that holds a booking: the id the Director gave (--session), else the one the Watcher's lines.json names for the seat's line.
// `sessions` maps a line name to a session id (lines.json, plus the Integrator and the Director that the script adds).
export function bookingSession(row, sessions) {
  return row.session ?? sessions[row.line ?? SEAT_LINES[row.who]] ?? null;
}

// An approved booking that starts within 35 minutes, whose seat holds no turn and has no `wait --booking` running, wakes its session once.
// An early wake costs nothing: `wait --booking` blocks until the booking's time.
export function bookingWakes(state, {now, sessions}) {
  const wakes = [];
  for (const row of state.requests ?? []) {
    if (row.status !== 'approved' || !(row.at - now <= WAKE_MINUTES * MIN) || now > row.at + BOOKING_GRACE_MIN * MIN) continue;
    if ((state.turns ?? []).some(turn => turn.who === row.who) || (state.waiting ?? []).some(wait => wait.who === row.who)) continue;
    const to = bookingSession(row, sessions);
    if (!to) { wakes.push({to: null, key: `wake-nobody:${row.n}`, who: row.who, n: row.n}); continue; }
    wakes.push({to, key: `wake:${row.n}:${row.at}`, n: row.n, who: row.who,
      text: `Alarm clock: booking ${row.n} starts at ${clock(row.at)} (${row.job}). Run \`node tools/laptop-turn.mjs wait ${row.who} --booking ${row.n}\` ` +
        'in the background now, and start your job when it grants.'});
  }
  return wakes;
}

// A booking that lapsed unused goes once to the Director, with its seat and session.
export function lapsedBookings(state, {sessions, director}) {
  return (state.requests ?? []).filter(row => row.status === 'lapsed').map(row => ({
    to: director, key: `lapsed:${row.n}:${row.at}`,
    text: `Alarm clock: booking ${row.n} (${row.who}, ${row.job}) at ${clock(row.at)} lapsed unused. Its session: ${bookingSession(row, sessions) ?? 'not known'}.`}));
}

// A branch whose change note says "Status: ready to merge" and whose tip is not on integration after 3 hours goes once per tip to the Director.
// `branches`: [{branch, card, sha, status, tipAt, merged}]; a card a laptop-turn booking names is reported as booked, not as waiting.
export function readyNotMerged(branches, state, {now, director, hours = READY_HOURS}) {
  const booked = id => (state.requests ?? []).find(row => ['open', 'approved'].includes(row.status) && row.job?.includes(id));
  const found = [];
  for (const row of branches) {
    if (row.merged || !/^ready/i.test(row.status ?? '') || now - row.tipAt < hours * 3600000) continue;
    const waited = Math.floor((now - row.tipAt) / 60000), hoursText = `${Math.floor(waited / 60)} h ${waited % 60} min`;
    const booking = booked(row.card);
    found.push({to: director, key: `ready-unmerged:${row.branch}:${row.sha}`, text: booking
      ? `Alarm clock: ${row.card} on ${row.branch} (${row.sha.slice(0, 9)}) has waited ${hoursText} since it was handed back; it is booked (booking ${booking.n}, ${booking.who}).`
      : `Alarm clock: ${row.card} on ${row.branch} (${row.sha.slice(0, 9)}) says Status: ready to merge and is not yet merged after ${hoursText}.`});
  }
  return found;
}

// WATCHER-IDLE-LAPTOP: the laptop holds no turn and the next booking is 20 minutes or more away. Reported to the Director once per gap (keyed by the
// booking the gap ends at), with the free time, the next bookings in order, and which could move up: ones whose length fits before every closed window.
// The Watcher moves nothing; the Director moves a booking with `laptop-turn.mjs approve <n> <HH:MM>`, and bookingWakes then follows the new time.
// A registered cloud branch with no push for 3 hours whose change note does not say "ready to merge" goes once per tip to the Director. A new push
// is a new tip, so it rings again only after another 3 still hours. `tips`: [{card, branch, sha, tipAt, status}] for the registered branches that exist.
export const CLOUD_STILL_HOURS = 3;
export function cloudStill(tips, {now, director, hours = CLOUD_STILL_HOURS}) {
  return tips.filter(row => now - row.tipAt >= hours * 3600000 && !/\bready to merge\b/i.test(row.status ?? '')).map(row => ({
    to: director, key: `cloud-still:${row.card}:${row.sha}`,
    text: `Alarm clock: cloud line ${row.card} has not pushed for ${Math.floor((now - row.tipAt) / 3600000)} hours (${row.branch}, tip ${row.sha.slice(0, 9)}), and its change note does not say ready to merge.`}));
}

export const IDLE_GAP_MINUTES = 20;
export function idleGap(state, {now, director, sessions = {}}) {
  if ((state.turns ?? []).length) return null;
  const closed = (state.closed ?? []).find(window => window.from <= now && now < window.to);
  if (closed) return null;
  const next = (state.requests ?? []).filter(row => row.status === 'approved' && row.at + row.minutes * MIN > now).sort((a, b) => a.at - b.at);
  if (!next.length) return null;
  // The gap ends at the next booking or at the start of the next closed window (Kyle's call), whichever is first; it is reported when it is
  // 20 minutes or more and a booking whose seat has a session is short enough to fit in it.
  const windowStart = (state.closed ?? []).filter(window => window.from > now).map(window => window.from).sort((a, b) => a - b)[0] ?? Infinity;
  const end = Math.min(next[0].at, windowStart);
  if (end - now < IDLE_GAP_MINUTES * MIN) return null;
  const freeMinutes = Math.floor((end - now) / MIN);
  const fits = row => row.at > now && now + row.minutes * MIN <= end && !!bookingSession(row, sessions);
  if (!next.some(fits)) return null;
  const list = next.slice(0, 4).map(row => `booking ${row.n} (${row.who}, ${row.job}, ${clock(row.at)} for ${row.minutes} min${row.alone ? ', alone' : ''}${row.browser ? ', browser' : ''}` +
    `${fits(row) ? ', could move up' : ''})`);
  return {to: director, key: `idle:${next[0].n}:${end}`,
    text: `Alarm clock: the laptop holds no turn and is free for ${freeMinutes} minutes, until ${clock(end)}${end < next[0].at ? ' (a closed window starts then)' : ''}. Next in order: ${list.join('; ')}. ` +
      'Move one earlier with: node tools/laptop-turn.mjs approve <n> <HH:MM> --director; its session is woken for the new time.'};
}
