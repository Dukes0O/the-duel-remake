// SOUND-CUE-SHEET: the arcade kit's sound maker (arcade/kit/beeps.js) keeps the rules of docs/audio/cue-sheet.md,
// section 1. The kit's own code is played offline (tools/audio/offline-web-audio.mjs) and the samples are measured:
// nobody listens before a sound ships, so these numbers are the judgement.
import assert from 'node:assert/strict';
import {SEATS, TOP, band, bright, createBeeps, dark, layout, noise, notes, rest, sound, step, together, tone, tune} from '../arcade/kit/beeps.js';
import {createOfflineAudio, measure} from './audio/offline-web-audio.mjs';

const RATE = 48000;
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const db = value => 20 * Math.log10(Math.max(1e-9, value));
const peak = (samples, from = 0, to = samples.length / RATE) => {
  let most = 0;
  for (let i = Math.round(from * RATE); i < Math.min(samples.length, Math.round(to * RATE)); i++) most = Math.max(most, Math.abs(samples[i]));
  return most;
};
const level = (samples, from, to) => {
  let sum = 0, count = 0;
  for (let i = Math.round(from * RATE); i < Math.min(samples.length, Math.round(to * RATE)); i++) { sum += samples[i] * samples[i]; count++; }
  return 10 * Math.log10(Math.max(1e-12, sum / Math.max(1, count)));
};
// The number of times the samples cross zero going up: a tone's pitch times its length.
const crossings = (samples, from, to) => {
  let count = 0;
  for (let i = Math.round(from * RATE) + 1; i < Math.round(to * RATE); i++) if (samples[i - 1] <= 0 && samples[i] > 0) count++;
  return count;
};
// A kit on an offline clock. `run(seconds)` moves the clock on in frames of 1/60 s, calling tick() as the page does.
function kit(audible = () => true) {
  const audio = createOfflineAudio(), beeps = createBeeps(audio.win, audible);
  const run = seconds => { for (let frame = 0; frame < Math.round(seconds * 60); frame++) { beeps.tick(); audio.advance(1 / 60); } };
  return {audio, beeps, run};
}
const HOLD = tone(440, 440, .5, 'square');
const TABLE = {
  plain: [tone(880, 880, .1), noise(.5, 1)],
  ...Object.fromEntries(Object.keys(SEATS).map(seat => [seat, sound(seat, [HOLD])])),
  hit: sound('alarm', [together([noise(.12, .8, dark(2500, 400))], [tone(300, 90, .3, 'square', .75)])]),
  jingle: sound('turn', notes([523, 659, 784, 1046], .1)),
  star: sound('reward', [tone(1568, 2093, .04, 'triangle')], {gap: .045}),
  gun: sound('own', [tone(1300, 700, .03)], {gap: .08}),
  tick: sound('world', [tone(900, 600, .02)], {gap: .06}),
  long: sound('world', [noise(.6, 1)]),
  rumble: sound('world', [noise(.4, 1, dark(300))]),
  fizz: sound('world', [noise(.4, 1, bright(4000))]),
  warn: sound('alarm', [tone(220, 220, .08), tone(180, 180, .08)], {db: -6, every: .5}),
  rotor: sound('world', [tone(70, 50, .06, 'triangle')], {every: .125}),
};

// 1. A table written the old way plays as it always did: at the old fixed level, parts one after another, and a hiss
// that stops after its 0.2 s.
{
  const {audio, beeps} = kit();
  check(beeps.play('plain', TABLE) && audio.sources === 2, 'a plain list of parts plays, one source for each part');
  const samples = audio.render(1);
  check(Math.abs(db(peak(samples, 0, .1)) - db(.11)) < 1.2, 'an old cue peaks at the old level, 0.11');
  check(peak(samples, .12, .29) > .05 && peak(samples, .33, .6) === 0, 'an old hiss still stops after 0.2 s');
  check(!beeps.play('nothing', TABLE) && !beeps.play(null, TABLE), 'a cue the table does not hold plays nothing');
}

// 2. The seat sets the level: an alarm is the loudest, and each seat sits its own number of decibels under it.
{
  const peaks = {};
  for (const [seat, {db: under}] of Object.entries(SEATS)) {
    const {audio, beeps} = kit();
    beeps.play(seat, TABLE);
    peaks[seat] = db(peak(audio.render(.6)));
    check(Math.abs(peaks[seat] - (db(TOP) + under)) < 1.5, `${seat} peaks within 1.5 dB of its seat (${peaks[seat].toFixed(1)} dB)`);
  }
  const order = Object.keys(SEATS);
  check(order.every((seat, index) => index === 0 || peaks[seat] < peaks[order[index - 1]] - 1), 'each seat is lower than the one before it');
  const {audio, beeps} = kit();
  beeps.play('alarm', TABLE, {db: -6});
  check(Math.abs(db(peak(audio.render(.6))) - (db(TOP) - 6)) < 1.5, 'a play may be lowered from its seat');
}

// 3. A cue starts without a click, parts may sound together, and a hiss lasts and has a colour.
{
  const {audio, beeps} = kit();
  beeps.play('alarm', TABLE);
  const samples = audio.render(.6), first = samples.findIndex(value => value !== 0);
  check(Math.abs(samples[first]) < .05 * peak(samples), 'a part starts from nothing, not from its full level');
  const hit = layout(TABLE.hit.parts);
  check(hit.placed.length === 2 && hit.placed.every(({at}) => at === 0) && Math.abs(hit.seconds - .3) < 1e-9, 'parts written together start together');
  const line = layout([tone(1, 1, .1), rest(.2), together([tone(1, 1, .3)], notes([1, 1], .05)), tone(1, 1, .1)]);
  check(line.placed.map(({at}) => Math.round(at * 100)).join() === '0,30,30,35,60' && Math.abs(line.seconds - .7) < 1e-9, 'parts follow one another, and a rest is a gap');
  const long = kit();
  long.beeps.play('long', TABLE);
  check(peak(long.audio.render(.7), .3, .45) > .001, 'a seated hiss lasts as long as it is asked to');
  const high = name => { const one = kit(); one.beeps.play(name, TABLE); const out = one.audio.render(.5); return crossings(out, .01, .3); };
  check(high('fizz') > 4 * high('rumble'), 'a bright hiss and a dark one are different sounds');
  check(band(800).pass === 'bandpass', 'a hiss may be kept near one pitch');
  const up = kit(), same = kit();
  up.beeps.play('alarm', TABLE, {pitch: step(12)});
  same.beeps.play('alarm', TABLE);
  const ratio = crossings(up.audio.render(.4), .05, .35) / crossings(same.audio.render(.4), .05, .35);
  check(Math.abs(ratio - 2) < .05, 'a play may be raised: twelve half-steps is twice the pitch');
}

// 4. Repeats: a cue inside its gap is dropped, and a seat holds only so many voices.
{
  const {audio, beeps, run} = kit();
  check(beeps.play('star', TABLE) && !beeps.play('star', TABLE), 'two copies of a cue never start in the same instant');
  run(.03);
  check(!beeps.play('star', TABLE), 'a play inside the cue\'s gap is dropped');
  run(.03);
  check(beeps.play('star', TABLE), 'a play after the gap sounds');
  let played = 0;
  const flood = kit();
  for (let frame = 0; frame < 120; frame++) { for (let copy = 0; copy < 3; copy++) played += flood.beeps.play('tick', TABLE) ? 1 : 0; flood.audio.advance(1 / 60); }
  check(played <= 2 / .06 + 1 && played >= 2 / .06 - 8, `360 asks in two seconds play at most one each gap (${played})`);
  check(db(peak(flood.audio.render(2.2))) < db(TOP) + SEATS.world.db + 6, 'and they do not pile up');
  // A second alarm replaces the first, which fades at once.
  const two = kit();
  const from = two.audio.sources;
  two.beeps.play('alarm', TABLE);
  const to = two.audio.sources;
  two.run(.1);
  two.beeps.play('hit', TABLE);
  const first = two.audio.render(.6, index => index >= from && index < to);
  check(peak(first, .05, .1) > .1 && peak(first, .16, .6) < .01, 'a new alarm fades the old one out within 0.06 s');
  void audio;
}

// 5. Giving way: while an alarm sounds the bed drops 12 dB and the player's own sounds 9 dB, and both come back.
{
  const {audio, beeps, run} = kit();
  const long = {...TABLE, bed: sound('bed', [tone(330, 330, 2.5, 'triangle')]), own: sound('own', [tone(990, 990, 2.5, 'triangle')])};
  const marks = [audio.sources];
  beeps.play('bed', long); marks.push(audio.sources);
  beeps.play('own', long); marks.push(audio.sources);
  run(.5);
  beeps.play('alarm', long);
  const stem = index => audio.render(2, i => i >= marks[index] && i < marks[index + 1]);
  // The long tones fall away by themselves, so each is compared with the same tone played with no alarm.
  const alone = name => { const one = kit(); one.beeps.play(name, long); return one.audio.render(2); };
  const drop = (name, index, from, to) => level(stem(index), from, to) - level(alone(name), from, to);
  check(Math.abs(drop('bed', 0, .6, .95) + 12) < 1, 'music and air drop 12 dB under an alarm');
  check(Math.abs(drop('own', 1, .6, .95) + 9) < 1, 'the player\'s own sounds drop 9 dB under an alarm');
  check(Math.abs(drop('bed', 0, .2, .45)) < .2 && Math.abs(drop('bed', 0, 1.35, 1.9)) < .5, 'and are back within 0.3 s of its end');
  const turn = kit();
  const start = turn.audio.sources;
  turn.beeps.play('bed', long);
  const end = turn.audio.sources;
  turn.run(.5);
  turn.beeps.play('jingle', long);
  const under = turn.audio.render(2, i => i >= start && i < end);
  check(Math.abs(level(under, .6, .85) - level(alone('bed'), .6, .85) + 12) < 1, 'and under a turn');
}

// 6. A held cue repeats while it is held, stops when it is let go, and waits while the game is paused or muted.
{
  let on = true;
  const {audio, beeps, run} = kit(() => on);
  beeps.hold('warn', TABLE, true);
  run(1.6);
  beeps.hold('warn', TABLE, false);
  run(1);
  const samples = audio.render(2.6);
  const sounding = at => peak(samples, at, at + .1) > .01;
  check([0, .5, 1, 1.5].every(at => sounding(at + .005)) && !sounding(.3) && !sounding(.8), 'a held warning repeats at its own pace');
  check(peak(samples, 1.9, 2.6) === 0, 'and stops when it is let go');
  // A held warning is asked for a little ahead of time: the music gives way when it sounds, not when it is asked for.
  const under = kit();
  const bedFrom = under.audio.sources;
  under.beeps.play('bed', {bed: sound('bed', [tone(330, 330, 2.5, 'triangle')])});
  const bedTo = under.audio.sources;
  under.run(.3);
  under.beeps.hold('warn', TABLE, true);
  under.run(1.2);
  const bed = under.audio.render(1.5, index => index >= bedFrom && index < bedTo);
  const plain = kit();
  plain.beeps.play('bed', {bed: sound('bed', [tone(330, 330, 2.5, 'triangle')])});
  const alone = plain.audio.render(1.5);
  const dip = (from, to) => level(bed, from, to) - level(alone, from, to);
  check(Math.abs(dip(.36, .44) + 12) < 1.5 && Math.abs(dip(.7, .78)) < .5 && Math.abs(dip(.86, .94) + 12) < 1.5, 'music gives way to each beat of a held warning, and is back between them');
  beeps.hold('gun', TABLE, true);
  const before = audio.sources;
  run(.5);
  check(audio.sources === before, 'a cue with no pace of its own is not held');
  const paused = kit(() => on);
  paused.beeps.hold('rotor', TABLE, true);
  paused.run(.5);
  on = false;
  const then = paused.audio.sources;
  paused.run(1);
  check(paused.audio.sources === then, 'nothing new starts while the game is paused or muted');
  on = true;
  paused.run(.5);
  check(paused.audio.sources > then, 'and it carries on afterwards');
}

// 7. Music: a tune loops on its own clock, changes at a bar, stops, and holds while the game is paused.
{
  const road = tune(120, [{wave: 'square', level: 1, notes: 'a4 . a4 . e5 - . .'}, {wave: 'triangle', level: 1, notes: 'a2 - - - e2 - - -'}]);
  const boss = tune(120, [{wave: 'square', level: 1, notes: 'a5 a5 a5 a5 a5 a5 a5 a5'}]);
  check(road.steps === 8 && road.step === .25 && road.voices[0].notes.length === 3 && road.voices[0].notes[2].steps === 2, 'a tune is read from its words');
  check(Math.abs(road.voices[1].notes[0].hz - 110) < 1e-9 && Math.abs(tune(60, [{notes: 'c4 f#3 bb2'}]).voices[0].notes[1].hz - 185) < .01, 'and its notes have their pitches');
  let on = true;
  const {audio, beeps, run} = kit(() => on);
  beeps.music(road);
  run(4.5);
  const samples = audio.render(4.5);
  // The lead plays on steps 0, 2 and 4 of each bar of 2 s, and rests on steps 6 and 7.
  const lead = at => crossings(samples, at + .03, at + .2) > 60;
  check(lead(.03) && lead(.53) && lead(1.03) && !lead(1.53) && lead(2.03) && lead(2.53), 'the tune plays its notes in time and loops');
  check(Math.abs(db(peak(samples)) - (db(TOP) + SEATS.bed.db + 6)) < 3, 'two voices of music sit at the bed\'s seat');
  beeps.music(boss);
  run(1.6);
  const later = audio.render(6.1);
  check(crossings(later, 4.6, 5.9) < 800 && crossings(later, 6.05, 6.1) > 35, 'a change of tune waits for the bar');
  beeps.music(null, true);
  const stopped = audio.sources;
  run(1);
  check(audio.sources === stopped, 'music stops when it is told to');
  beeps.music(road);
  run(.5);
  on = false;
  const held = audio.sources;
  run(2);
  on = true;
  check(audio.sources === held, 'the tune holds while the game is paused');
  run(.5);
  check(audio.sources > held, 'and picks up again');
  // A window that was hidden draws no frames: the tune and a held cue carry on from now, with no burst to catch up.
  beeps.hold('rotor', TABLE, true);
  run(.5);
  audio.advance(5);
  const gap = audio.sources;
  run(.1);
  check(audio.sources - gap <= 8, `after five seconds with no frames nothing catches up (${audio.sources - gap} sounds start)`);
}

// 8. The proof the sheet asks for: everything at once, with music, stays under -3 dB, and an alarm in the middle of it
// stands 6 dB clear of everything else as it starts.
{
  const {audio, beeps, run} = kit();
  beeps.music(tune(132, [{wave: 'square', level: 1, notes: 'e4 e4 g4 e4 a4 - g4 e4'}, {wave: 'triangle', level: 1, notes: 'a2 - a2 - e2 - e2 -'}]));
  beeps.hold('rotor', TABLE, true);
  let alarm = null;
  for (let frame = 0; frame < 240; frame++) {
    if (frame % 5 === 0) beeps.play('gun', TABLE);
    beeps.play('tick', TABLE);
    beeps.play('star', TABLE, {pitch: step(frame % 12)});
    if (frame === 60) beeps.play('jingle', TABLE);
    if (frame === 63 || frame === 150) { alarm = {at: frame / 60, from: audio.sources}; beeps.play('hit', TABLE); alarm.to = audio.sources; }
    beeps.tick();
    audio.advance(1 / 60);
  }
  run(.5);
  const mix = audio.render(4.5), whole = measure(mix);
  check(whole.peakDb < -3, `the busiest moment peaks under -3 dB (${whole.peakDb})`);
  check(whole.integratedLufs > -26 && whole.integratedLufs < -15, `and is about as loud as the main game (${whole.integratedLufs} LUFS)`);
  const own = audio.render(4.5, index => index >= alarm.from && index < alarm.to), rest0 = audio.render(4.5, index => index < alarm.from || index >= alarm.to);
  const clear = level(own, alarm.at, alarm.at + .15) - level(rest0, alarm.at, alarm.at + .15);
  check(clear >= 6, `an alarm stands 6 dB above everything else as it starts (${clear.toFixed(1)} dB)`);
  console.log(`Everything at once: peak ${whole.peakDb} dB, ${whole.integratedLufs} LUFS, an alarm ${clear.toFixed(1)} dB clear.`);
}

console.log(`Arcade sound kit: ${checks} checks passed.`);
