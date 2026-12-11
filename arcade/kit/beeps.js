// Sounds made in code with the browser's sound maker, no sound files (docs/ARCADE.md). What each sound is for, and how
// loud it sits, is docs/audio/cue-sheet.md: this file is the part of that page the games share.
//
// A cue is a few parts. tone() slides from one pitch to another, notes() plays a list of pitches, noise() is a hiss
// (dark(), bright() or band() colour it), rest() is a gap. Parts play one after another; together() starts several
// lines of parts at the same moment.
//
// A game's table holds its cues by name, written in one of two ways:
// - sound(seat, parts, {gap, db, every}): the cue has a job, and the job gives it a seat. The seat sets how loud it
//   plays, how many of its seat may sound at once and what gives way to it (SEATS, below). `gap` is the shortest time
//   between two plays of the cue (a play inside it is dropped), `db` moves it from its seat's level, and `every` is how
//   often it repeats while it is held (hold(), below).
// - a plain list of parts, as the first games wrote them: it plays exactly as it always did, at the old fixed level.
//
// Nothing plays while `audible()` says no: the page asks it before every cue (muted, or paused).
export const tone = (from, to, seconds, wave = 'square', level = 1) => ({from, to, seconds, wave, level});
export const notes = (list, seconds, wave = 'square', level = 1) => list.map(f => tone(f, f, seconds, wave, level));
export const noise = (seconds, level = 1, tint = null) => (tint ? {noise: true, seconds, level, tint} : {noise: true, seconds, level});
// A hiss's colour: dark keeps what is under a pitch (a rumble), bright what is over it (a fizz), band what is near
// it. With a second pitch the colour slides there over the part's length.
export const dark = (from, to = from) => ({pass: 'lowpass', from, to});
export const bright = (from, to = from) => ({pass: 'highpass', from, to});
export const band = (from, to = from) => ({pass: 'bandpass', from, to});
export const rest = seconds => ({rest: true, seconds});
export const together = (...lines) => ({together: lines.map(line => [].concat(line))});
export const sound = (seat, parts, {gap = .03, db = 0, every = null} = {}) =>
  Object.freeze({seat, parts: Object.freeze([].concat(parts)), gap, db, every});
// A number of half-steps up (or down) as the pitch a play is multiplied by: play(cue, cues, {pitch: step(5)}).
export const step = halfSteps => 2 ** (halfSteps / 12);

// The seats (docs/audio/cue-sheet.md, section 1). `db` is the seat's level under an alarm, `voices` how many cues of
// the seat sound at once (a new one fades out the oldest), and `ducks` what gives way while a cue of the seat sounds,
// in decibels. TOP is an alarm's own level, where 1 is the loudest the window can play.
export const TOP = .25;
export const SEATS = Object.freeze({
  alarm: Object.freeze({db: 0, voices: 1, ducks: Object.freeze({bed: -12, own: -9, world: -9, reward: -6})}),
  turn: Object.freeze({db: -2, voices: 1, ducks: Object.freeze({bed: -12, own: -6, world: -6})}),
  reward: Object.freeze({db: -6, voices: 2, ducks: null}),
  own: Object.freeze({db: -10, voices: 2, ducks: null}),
  world: Object.freeze({db: -14, voices: 3, ducks: null}),
  bed: Object.freeze({db: -16, voices: 4, ducks: null}),
});
const OLD_LEVEL = .11;
// A sound gives way in DUCK_IN seconds and comes back in DUCK_OUT; a replaced voice fades in FADE; a part starts over
// SOFT seconds, so that it does not click.
const DUCK_IN = .004, DUCK_OUT = .05, FADE = .007, SOFT = .003;
const ratio = db => 10 ** (db / 20);

// Where each part of a cue starts, in seconds from the cue's start, and the cue's whole length.
export function layout(parts) {
  const placed = [];
  let cursor = 0;
  for (const part of parts) {
    if (part.together) {
      let end = cursor;
      for (const line of part.together) {
        let at = cursor;
        for (const one of line) { if (!one.rest) placed.push({part: one, at}); at += one.seconds; }
        end = Math.max(end, at);
      }
      cursor = end;
    } else {
      if (!part.rest) placed.push({part, at: cursor});
      cursor += part.seconds;
    }
  }
  return {placed, seconds: cursor};
}

// A tune for music(): `bpm` beats a minute, two steps to a beat. Each line is {wave, level, notes}, and `notes` is one
// word for each step: a note (c4, f#3, bb2), `-` to hold the last note a step longer, or `.` for a step's rest. The
// lines loop together; `bar` is the number of steps after which a waiting change of tune may happen.
const NOTE = {c: -9, d: -7, e: -5, f: -4, g: -2, a: 0, b: 2};
function pitchOf(word) {
  const [, letter, mark, octave] = /^([a-g])([#b]?)(\d)$/.exec(word) ?? [];
  if (!letter) throw Error('not a note: ' + word);
  return 440 * 2 ** ((NOTE[letter] + (mark === '#' ? 1 : mark === 'b' ? -1 : 0)) / 12 + Number(octave) - 4);
}
export function tune(bpm, lines, {bar = 8} = {}) {
  let steps = 0;
  const voices = lines.map(({wave = 'square', level = 1, notes: words}) => {
    const list = [];
    const all = words.trim().split(/\s+/);
    all.forEach((word, at) => {
      if (word === '-') { if (list.length) list.at(-1).steps++; } else if (word !== '.') list.push({at, steps: 1, hz: pitchOf(word)});
    });
    steps = Math.max(steps, all.length);
    return {wave, level, notes: list};
  });
  return Object.freeze({step: 30 / bpm, steps, bar, voices});
}

export function createBeeps(win, audible = () => true) {
  let context = null, old = null, hiss = null, buses = null;
  // What is sounding in each seat, what each seat is giving way to and until when, when each cue last started, the cues
  // held on, and the tune.
  const seated = {}, ducking = {}, last = new Map(), held = new Map();
  let music = null, waiting;
  function ready() {
    if (context) return context.state === 'closed' ? null : context;
    const Maker = win?.AudioContext ?? win?.webkitAudioContext;
    if (!Maker) return null;
    try {
      context = new Maker();
      old = context.createGain();
      old.gain.value = OLD_LEVEL;
      old.connect(context.destination);
      hiss = context.createBuffer(1, Math.ceil(context.sampleRate * .2), context.sampleRate);
      const data = hiss.getChannelData(0);
      let seed = 7;
      for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = seed / 1073741823.5 - 1; }
      buses = {};
      for (const seat of Object.keys(SEATS)) {
        buses[seat] = context.createGain();
        buses[seat].connect(context.destination);
        seated[seat] = [];
        ducking[seat] = [];
      }
    } catch { context = null; }
    return context;
  }

  // A plain list of parts, played as the kit always played one.
  function playOld(ctx, parts) {
    let at = ctx.currentTime + .005;
    for (const part of parts) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(part.level, at);
      gain.gain.exponentialRampToValueAtTime(.001, at + part.seconds);
      gain.connect(old);
      let source;
      if (part.noise) {
        source = ctx.createBufferSource();
        source.buffer = hiss;
      } else {
        source = ctx.createOscillator();
        source.type = part.wave;
        source.frequency.setValueAtTime(part.from, at);
        source.frequency.exponentialRampToValueAtTime(Math.max(20, part.to), at + part.seconds);
      }
      source.connect(gain);
      source.start(at);
      source.stop(at + part.seconds + .02);
      at += part.seconds;
    }
    return true;
  }

  // One part of a seated cue, into `out`: a soft start, then a fall to nothing over its length.
  function playPart(ctx, part, at, pitch, out) {
    const gain = ctx.createGain(), end = at + part.seconds;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(part.level, at + Math.min(SOFT, part.seconds / 2));
    gain.gain.exponentialRampToValueAtTime(.001, end);
    gain.connect(out);
    let source;
    if (part.noise) {
      source = ctx.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      if (part.tint) {
        const filter = ctx.createBiquadFilter();
        filter.type = part.tint.pass;
        filter.Q.value = part.tint.pass === 'bandpass' ? 1.2 : 0;
        filter.frequency.setValueAtTime(part.tint.from, at);
        if (part.tint.to !== part.tint.from) filter.frequency.exponentialRampToValueAtTime(Math.max(20, part.tint.to), end);
        source.connect(filter);
        filter.connect(gain);
      } else source.connect(gain);
    } else {
      source = ctx.createOscillator();
      source.type = part.wave;
      source.frequency.setValueAtTime(part.from * pitch, at);
      if (part.to !== part.from) source.frequency.exponentialRampToValueAtTime(Math.max(20, part.to * pitch), end);
      source.connect(gain);
    }
    source.start(at);
    source.stop(end + .02);
    return source;
  }

  // Sets a seat's level now, and at each moment something it gives way to starts or ends.
  function giveWay(ctx, seat) {
    const now = ctx.currentTime, param = buses[seat].gain;
    const live = ducking[seat] = ducking[seat].filter(duck => duck.until > now);
    const levelAt = time => Math.min(1, ...live.filter(duck => duck.from <= time && duck.until > time).map(duck => duck.to));
    const times = [...new Set([now, ...live.flatMap(duck => [duck.from, duck.until]).filter(time => time > now)])].sort((a, b) => a - b);
    param.cancelScheduledValues(now);
    let before = null;
    for (const time of times) {
      const to = levelAt(time);
      if (to !== before) param.setTargetAtTime(to, time, to < (before ?? 1) ? DUCK_IN : DUCK_OUT);
      before = to;
    }
  }

  function playSeated(ctx, def, {pitch = 1, db = 0} = {}, at = ctx.currentTime + .005) {
    const seat = SEATS[def.seat], now = ctx.currentTime, {placed, seconds} = layout(def.parts);
    // The seat is full: the oldest voice fades out.
    const voices = seated[def.seat] = seated[def.seat].filter(voice => voice.until > now);
    while (voices.length >= seat.voices) {
      const oldest = voices.shift();
      oldest.out.gain.cancelScheduledValues(now);
      oldest.out.gain.setTargetAtTime(0, now, FADE);
      for (const source of oldest.sources) { try { source.stop(now + .05); } catch { /* It had ended. */ } }
    }
    const out = ctx.createGain();
    out.gain.value = TOP * ratio(seat.db + def.db + db);
    out.connect(buses[def.seat]);
    voices.push({out, until: at + seconds, sources: placed.map(({part, at: after}) => playPart(ctx, part, at + after, pitch, out))});
    for (const [other, drop] of Object.entries(seat.ducks ?? {})) {
      ducking[other].push({from: at, until: at + seconds, to: ratio(drop)});
      giveWay(ctx, other);
    }
    return true;
  }

  // `cues` is the table to play from. `how` may raise or lower a seated cue for this one play: {pitch, db}.
  function play(cue, cues, how) {
    const def = cues?.[cue];
    if (!def || !audible()) return false;
    const ctx = ready();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
    if (Array.isArray(def)) return playOld(ctx, def);
    if (ctx.currentTime - (last.get(cue) ?? -Infinity) < def.gap - 1e-6) return false;
    last.set(cue, ctx.currentTime);
    return playSeated(ctx, def, how);
  }

  // A seated cue with `every` repeats for as long as it is held on: a rotor, a warning that armour is low.
  function hold(cue, cues, on, how) {
    const def = cues?.[cue];
    if (!on || !def?.every) { held.delete(cue); return; }
    if (!held.has(cue)) held.set(cue, {def, how, next: 0});
    else held.get(cue).how = how;
  }

  // The tune to play, or null for none. It changes at the tune's next bar, or at once with `now`.
  function setMusic(next, now = false) {
    if (now || !music) { music = next ? {tune: next, at: 0, time: null} : null; waiting = undefined; } else if (next !== music.tune) waiting = next;
    else waiting = undefined;
  }

  function playNote(ctx, voice, note, at, stepSeconds) {
    const gain = ctx.createGain(), source = ctx.createOscillator(), end = at + note.steps * stepSeconds - .01;
    const level = TOP * ratio(SEATS.bed.db) * voice.level;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + SOFT);
    gain.gain.exponentialRampToValueAtTime(level * .4, end - .02);
    gain.gain.linearRampToValueAtTime(0, end);
    source.type = voice.wave;
    source.frequency.setValueAtTime(note.hz, at);
    source.connect(gain);
    gain.connect(buses.bed);
    source.start(at);
    source.stop(end + .01);
  }

  // The page calls this every frame: it keeps the held cues and the tune going a little ahead of the clock.
  const AHEAD = .2;
  function tick() {
    if (!held.size && !music) return;
    if (!audible()) {
      // Paused or muted: nothing more is started, and the tune picks up where it stopped.
      if (music) music.time = null;
      for (const entry of held.values()) entry.next = 0;
      return;
    }
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const entry of held.values()) {
      if (entry.next < now) entry.next = now + .005;
      while (entry.next < now + AHEAD) { playSeated(ctx, entry.def, entry.how, entry.next); entry.next += entry.def.every; }
    }
    // After a pause, or a gap with no frames (a hidden window), the tune carries on from now: it does not catch up.
    if (music && (music.time == null || music.time < now)) music.time = now + .03;
    while (music && music.time < now + AHEAD) {
      const {tune: playing} = music;
      for (const voice of playing.voices)
        for (const note of voice.notes) if (note.at === music.at) playNote(ctx, voice, note, music.time, playing.step);
      music.at = (music.at + 1) % playing.steps;
      music.time += playing.step;
      if (waiting !== undefined && music.at % playing.bar === 0) {
        music = waiting ? {tune: waiting, at: 0, time: music.time} : null;
        waiting = undefined;
      }
    }
  }

  return {play, hold, music: setMusic, tick,
    dispose() { context?.close?.()?.catch?.(() => {}); context = null; held.clear(); music = null; }};
}
