// WATCHER-WAKE-BOOKINGS: what the Watcher (the scheduled task `duel-alarm-clock`, its script line-watch.mjs, outside this repository)
// asks of the schedule. Plain functions that return what to tell and to whom; line-watch.mjs sends the words and remembers each key, so every message goes once. The Watcher builds and merges nothing.
import {SEAT_LINES, BOOKING_GRACE_MIN} from './laptop-turn.mjs';

const MIN = 60000;
export const WAKE_MINUTES = 35;
const clock = at => { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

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
