// SOUND-CUE-SHEET: the numbers behind docs/audio/cue-sheet.md, from the game's own sound code played offline
// (tools/audio/offline-web-audio.mjs). Nothing here listens: it prints what a reader of the sheet can check.
//
//   node tools/audio/cue-report.mjs arcade <game>          each of an arcade game's cues alone
//   node tools/audio/cue-report.mjs busy <game> [seconds]  a scripted two-player go: its busiest two seconds, and how
//                                                          far each cue stands above everything else as it starts
//   node tools/audio/cue-report.mjs bank <prefix>...       the sound bank's code-made cues whose names start so
//
// Loudness is LUFS (ITU-R BS.1770), the loudest 0.4 s for one cue and gated for a stretch; peaks are dB under full
// scale. The arcade's numbers are at the page's output. The bank's are at the game's master (0.42), before its
// compressor and the 6.4 dB it adds, so they compare the bank's cues with each other, not with the arcade's.
import {pathToFileURL} from 'node:url';
import {createOfflineAudio, measure, wavBytes} from './offline-web-audio.mjs';
import {measureLoudness} from './measurements.mjs';

const RATE = 48000;
const arcade = async (game, file) => import(pathToFileURL(`arcade/games/${game}/${file}`).href);
const table = rows => { for (const row of rows) console.log(row.join('\t')); };

export async function arcadeCues(game) {
  const {createBeeps} = await import(pathToFileURL('arcade/kit/beeps.js').href), {SOUNDS} = await arcade(game, 'sounds.js');
  return Object.keys(SOUNDS).map(cue => {
    const audio = createOfflineAudio(), beeps = createBeeps(audio.win);
    beeps.play(cue, SOUNDS);
    const length = SOUNDS[cue].reduce((sum, part) => Math.max(sum, (part.at ?? sum) + part.seconds), 0);
    return {cue, ...measure(audio.render(length + .1))};
  });
}

// The scripted players: each steers back and forth and uses every key now and then. The same seed plays the same go.
const INPUTS = {
  'raider-run': (go, step) => {
    const t = step / 60, side = Math.sin(t * 1.3) > 0 ? 1 : -1;
    return [{dx: side, dy: (Math.sin(t * .7) > 0 ? 1 : -1) * (step % 240 < 60 ? 1 : 0), special: step % 600 === 300,
      ride: go.phase === 'garage' && step % 30 === 0}, {dx: -side, dy: 0, special: step % 700 === 350, join: step === 30}];
  },
  'junk-giant': (go, step) => {
    const side = Math.sin(step / 60 * 1.3) > 0 ? 1 : -1;
    return [{move: side, climb: step % 200 < 120 ? 1 : 0, punch: step % 14 < 3, jump: step % 300 === 0},
      {move: -side, climb: step % 260 < 150 ? 1 : 0, punch: step % 12 < 3, jump: step % 280 === 0}];
  },
};

export async function arcadeBusy(game, seconds = 120) {
  const {createBeeps} = await import(pathToFileURL('arcade/kit/beeps.js').href);
  const rules = await arcade(game, 'rules.js'), {SOUNDS, cueFor} = await arcade(game, 'sounds.js');
  const go = rules.newGo(1), audio = createOfflineAudio(), beeps = createBeeps(audio.win), plays = [];
  for (let step = 0; step < Math.round(seconds * 60) && !go.over; step++) {
    for (const event of rules.stepGo(go, INPUTS[game](go, step), 1 / 60)) {
      const cue = cueFor(event), from = audio.sources;
      if (cue && beeps.play(cue, SOUNDS)) plays.push({cue, at: step / 60, from, to: audio.sources});
    }
    audio.advance(1 / 60);
  }
  const end = plays.at(-1).at + 2, mix = audio.render(end);
  const cut = (samples, from, to) => samples.subarray(Math.round(from * RATE), Math.round(to * RATE));
  let start = 0, most = 0;
  for (let at = 0; at < end - 2; at += .25) {
    const count = plays.filter(play => play.at >= at && play.at < at + 2).length;
    if (count > most) { most = count; start = at; }
  }
  const window = cut(mix, start, start + 2), counts = {};
  for (const play of plays) if (play.at >= start && play.at < start + 2) counts[play.cue] = (counts[play.cue] || 0) + 1;
  // How far a cue stands above everything else over its first 0.15 s: its worst play and its middle one.
  const level = samples => { let sum = 0; for (const value of samples) sum += value * value; return 10 * Math.log10(Math.max(1e-12, sum / Math.max(1, samples.length))); };
  const clear = {};
  for (const cue of new Set(plays.map(play => play.cue))) {
    const gaps = plays.filter(play => play.cue === cue).slice(0, 40).map(play => {
      const own = audio.render(play.at + .3, index => index >= play.from && index < play.to);
      const rest = audio.render(play.at + .3, index => index < play.from || index >= play.to);
      return Math.min(60, level(cut(own, play.at, play.at + .15)) - level(cut(rest, play.at, play.at + .15)));
    }).sort((a, b) => a - b);
    clear[cue] = {plays: plays.filter(play => play.cue === cue).length, worst: Math.round(gaps[0] * 10) / 10, middle: Math.round(gaps[gaps.length >> 1] * 10) / 10};
  }
  return {seconds: end, plays: plays.length, whole: measure(mix), busiest: {start, counts, ...measure(window),
    truePeakDb: measureLoudness(wavBytes(window)).truePeakDbtp}, clear};
}

// The bank's tone-and-noise cues as EngineAudio._tone and _weaponNoise play them (src/audio.js): a tone rises in
// 0.009 s and a noise in 0.005 s (or over its `rise`), then each falls to 0.001 at its duration. A noise layer's
// `attack` and `endFrequency` are not read by the game today, so they are not played here either: `unread` counts them.
export async function bankCues(prefixes) {
  const {SOUND_BANK} = await import(pathToFileURL('src/sound-bank.js').href), rows = [];
  for (const [id, cue] of Object.entries(SOUND_BANK)) {
    if (!cue.layers || cue.file || cue.files || cue.buffersFrom || !prefixes.some(prefix => id.startsWith(prefix))) continue;
    const audio = createOfflineAudio(), ctx = new audio.win.AudioContext(), master = ctx.createGain();
    master.gain.value = .42;
    master.connect(ctx.destination);
    const hiss = ctx.createBuffer(1, RATE * 2, RATE), data = hiss.getChannelData(0);
    let seed = 11, end = 0;
    for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = seed / 1073741823.5 - 1; }
    for (const layer of cue.layers) {
      const start = layer.delay || 0, gain = ctx.createGain(), level = layer.volume * cue.volume;
      let source;
      gain.gain.setValueAtTime(0, start);
      if (layer.kind === 'noise') {
        const filter = ctx.createBiquadFilter();
        source = ctx.createBufferSource();
        source.buffer = hiss;
        filter.type = layer.type;
        filter.frequency.setValueAtTime(layer.frequency, start);
        if (layer.rise) filter.frequency.exponentialRampToValueAtTime(layer.rise.endFrequency, start + layer.rise.seconds);
        filter.Q.value = .65;
        gain.gain.linearRampToValueAtTime(level, start + (layer.rise ? layer.rise.seconds : .005));
        source.connect(filter).connect(gain);
      } else {
        source = ctx.createOscillator();
        source.type = layer.type;
        source.frequency.setValueAtTime(layer.frequency, start);
        if (layer.endFrequency) source.frequency.exponentialRampToValueAtTime(layer.endFrequency, start + layer.duration);
        gain.gain.linearRampToValueAtTime(level, start + .009);
        source.connect(gain);
      }
      gain.gain.exponentialRampToValueAtTime(.001, start + layer.duration);
      gain.connect(master);
      source.start(start);
      source.stop(start + layer.duration + .02);
      end = Math.max(end, start + layer.duration + .05);
    }
    rows.push({cue: id, bus: cue.bus, volume: cue.volume, priority: cue.priority, limit: cue.limit, ...measure(audio.render(end)),
      unread: cue.layers.filter(layer => layer.kind === 'noise' && (layer.attack != null || layer.endFrequency != null)).length});
  }
  return rows;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [what, ...rest] = process.argv.slice(2);
  if (what === 'arcade') table((await arcadeCues(rest[0])).map(row => [row.cue.padEnd(20), row.seconds, row.peakDb, row.momentaryLufs]));
  else if (what === 'busy') console.log(JSON.stringify(await arcadeBusy(rest[0], Number(rest[1] || 120)), null, 1));
  else if (what === 'bank') table((await bankCues(rest)).map(row => [row.cue.padEnd(28), row.bus, row.volume, row.priority, row.limit,
    row.seconds, row.peakDb, row.momentaryLufs, row.unread || '']));
  else { console.error('usage: node tools/audio/cue-report.mjs arcade|busy <game> | bank <prefix>...'); process.exitCode = 1; }
}
