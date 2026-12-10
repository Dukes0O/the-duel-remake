// SOUND-CUE-SHEET: a small stand-in for the browser's sound maker that runs in Node, so the arcade's own sound code
// (arcade/kit/beeps.js) can be played offline and measured. It keeps the parts of Web Audio the kit uses: gains,
// oscillators, one-shot or looped buffers, biquad filters and timed changes to a value. Anything else throws, so a
// render never pretends to model what it does not. Every chain is linear, so each source is rendered through its own
// path and the paths are added up. The numbers are from this model, not from a recording of Chrome: the wave shapes
// are band-limited a little differently there, a difference of well under 1 dB.
const TAU = 2 * Math.PI;

class Param {
  constructor(audio, value) { this.audio = audio; this.initial = value; this.events = []; }
  get value() { return this.at(this.audio.currentTime); }
  set value(next) { this.setValueAtTime(next, this.audio.currentTime); }
  add(event) {
    let index = this.events.length;
    while (index > 0 && this.events[index - 1].time > event.time) index--;
    this.events.splice(index, 0, event);
    return this;
  }
  setValueAtTime(value, time) { return this.add({kind: 'set', value, time}); }
  linearRampToValueAtTime(value, time) { return this.add({kind: 'linear', value, time, called: this.audio.currentTime}); }
  exponentialRampToValueAtTime(value, time) { return this.add({kind: 'exp', value, time, called: this.audio.currentTime}); }
  setTargetAtTime(value, time, constant) { return this.add({kind: 'target', value, time, constant}); }
  cancelScheduledValues(time) { this.events = this.events.filter(event => event.time < time); return this; }
  cancelAndHoldAtTime(time) {
    const held = this.at(time);
    this.events = this.events.filter(event => event.time < time);
    return this.setValueAtTime(held, time);
  }
  // The value where an event leaves it, for the ramp or the approach that follows.
  endOf(index) {
    if (index < 0) return this.initial;
    const event = this.events[index];
    return event.kind === 'target' ? this.at(this.events[index + 1]?.time ?? event.time, index) : event.value;
  }
  // `upTo` reads the value as if only the events up to that index were there.
  at(time, upTo = this.events.length - 1) {
    let index = -1;
    while (index < upTo && this.events[index + 1].time <= time) index++;
    const next = index < upTo ? this.events[index + 1] : null;
    if (next && (next.kind === 'linear' || next.kind === 'exp')) {
      const from = index < 0 ? this.initial : this.endOf(index), start = index < 0 ? next.called : this.events[index].time;
      const along = Math.min(1, Math.max(0, (time - start) / Math.max(1e-9, next.time - start)));
      return next.kind === 'linear' || from <= 0 || next.value <= 0
        ? from + (next.value - from) * along : from * (next.value / from) ** along;
    }
    if (index < 0) return this.initial;
    const event = this.events[index];
    if (event.kind !== 'target') return event.value;
    const from = this.at(event.time, index - 1);
    return event.value + (from - event.value) * Math.exp(-(time - event.time) / Math.max(1e-9, event.constant));
  }
  // Whether the value stays where it is from `time` on.
  steady(time = 0) { return this.events.length === 0 || (this.events.at(-1).kind === 'set' && this.events.at(-1).time <= time); }
}

class Node {
  constructor(audio) { this.audio = audio; this.outputs = []; }
  connect(target) { this.outputs.push(target); return target; }
  disconnect() { this.outputs = []; }
}
class Gain extends Node {
  constructor(audio) { super(audio); this.gain = new Param(audio, 1); }
  process(input, startSample) {
    const rate = this.audio.sampleRate;
    if (this.gain.steady(startSample / rate)) { const gain = this.gain.at(startSample / rate); for (let i = 0; i < input.length; i++) input[i] *= gain; return input; }
    for (let i = 0; i < input.length; i++) input[i] *= this.gain.at((startSample + i) / rate);
    return input;
  }
}
// Web Audio's biquad: Q is in decibels for the low-pass and the high-pass, and plain for the band-pass.
class Biquad extends Node {
  constructor(audio) {
    super(audio);
    this.type = 'lowpass';
    this.frequency = new Param(audio, 350);
    this.Q = new Param(audio, 1);
  }
  process(input, startSample) {
    const rate = this.audio.sampleRate, moving = !this.frequency.steady(startSample / rate) || !this.Q.steady(startSample / rate);
    let b0, b1, b2, a0, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const set = time => {
      const frequency = Math.min(rate * .49, Math.max(10, this.frequency.at(time))), q = this.Q.at(time);
      const w0 = TAU * frequency / rate, cos = Math.cos(w0), sin = Math.sin(w0);
      if (this.type === 'bandpass') { const alpha = sin / (2 * Math.max(1e-4, q)); b0 = alpha; b1 = 0; b2 = -alpha; a0 = 1 + alpha; a2 = 1 - alpha; }
      else if (this.type === 'lowpass' || this.type === 'highpass') {
        const alpha = sin / (2 * 10 ** (q / 20)), high = this.type === 'highpass';
        b0 = (high ? 1 + cos : 1 - cos) / 2; b1 = high ? -(1 + cos) : 1 - cos; b2 = b0; a0 = 1 + alpha; a2 = 1 - alpha;
      } else throw Error(`offline sound: no ${this.type} filter`);
      a1 = -2 * cos;
    };
    set(startSample / rate);
    for (let i = 0; i < input.length; i++) {
      if (moving && i % 32 === 0) set((startSample + i) / rate);
      const x = input[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      input[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
    }
    return input;
  }
}
class Source extends Node {
  constructor(audio) { super(audio); this.startTime = null; this.stopTime = Infinity; audio.sources.push(this); }
  start(time = this.audio.currentTime) { this.startTime = Math.max(time, this.audio.currentTime); }
  stop(time = this.audio.currentTime) { this.stopTime = time; }
}
// A step of the wave is smoothed over one sample each side, which keeps the fold-back of high harmonics low.
const blep = (phase, step) => {
  if (phase < step) { const t = phase / step; return t + t - t * t - 1; }
  if (phase > 1 - step) { const t = (phase - 1) / step; return t * t + t + t + 1; }
  return 0;
};
class Oscillator extends Source {
  constructor(audio) { super(audio); this.type = 'sine'; this.frequency = new Param(audio, 440); }
  render(startSample, count) {
    const rate = this.audio.sampleRate, out = new Float32Array(count);
    let phase = 0;
    for (let i = 0; i < count; i++) {
      const step = Math.min(.5, Math.max(0, this.frequency.at((startSample + i) / rate)) / rate);
      if (this.type === 'sine') out[i] = Math.sin(TAU * phase);
      else if (this.type === 'square') out[i] = (phase < .5 ? 1 : -1) + blep(phase, step) - blep((phase + .5) % 1, step);
      else if (this.type === 'sawtooth') { const p = (phase + .5) % 1; out[i] = 2 * p - 1 - blep(p, step); }
      else if (this.type === 'triangle') out[i] = phase < .25 ? 4 * phase : phase < .75 ? 2 - 4 * phase : 4 * phase - 4;
      else throw Error(`offline sound: no ${this.type} wave`);
      phase += step;
      if (phase >= 1) phase -= 1;
    }
    return out;
  }
}
class BufferSource extends Source {
  constructor(audio) { super(audio); this.buffer = null; this.loop = false; this.playbackRate = new Param(audio, 1); }
  render(startSample, count) {
    if (!this.playbackRate.steady(startSample / this.audio.sampleRate) || this.playbackRate.value !== 1) throw Error('offline sound: a buffer plays at its own speed only');
    const data = this.buffer.getChannelData(0), out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      if (i < data.length) out[i] = data[i];
      else if (this.loop) out[i] = data[i % data.length];
      else break;
    }
    return out;
  }
}

// createOfflineAudio() gives `win`, a window with an AudioContext for the kit, `advance(seconds)` to move its clock on
// between the calls that play a cue, and `render(seconds)`: one channel of samples for everything started so far.
export function createOfflineAudio({sampleRate = 48000} = {}) {
  const audio = {sampleRate, currentTime: 0, sources: [], state: 'running'};
  const destination = new Node(audio);
  class AudioContext {
    get currentTime() { return audio.currentTime; }
    get sampleRate() { return sampleRate; }
    get state() { return audio.state; }
    get destination() { return destination; }
    createGain() { return new Gain(audio); }
    createOscillator() { return new Oscillator(audio); }
    createBufferSource() { return new BufferSource(audio); }
    createBiquadFilter() { return new Biquad(audio); }
    createBuffer(channels, length) {
      const data = Array.from({length: channels}, () => new Float32Array(length));
      return {length, sampleRate, numberOfChannels: channels, getChannelData: channel => data[channel]};
    }
    resume() { return Promise.resolve(); }
    close() { audio.state = 'closed'; return Promise.resolve(); }
  }
  function send(node, samples, startSample, mix) {
    for (const [index, output] of node.outputs.entries()) {
      // The last output may work on the samples in place; the others get their own copy.
      const own = index === node.outputs.length - 1 ? samples : samples.slice();
      if (output === destination) { for (let i = 0; i < own.length; i++) mix[startSample + i] += own[i]; continue; }
      if (output instanceof Param) throw Error('offline sound: a sound may not drive a value');
      send(output, output.process(own, startSample), startSample, mix);
    }
  }
  return {
    win: {AudioContext},
    get sources() { return audio.sources.length; },
    advance(seconds) { audio.currentTime += seconds; },
    // `pick(index)` keeps only some of the sources (in the order they were made), to hear one sound apart from the rest.
    render(seconds = audio.currentTime, pick = null) {
      const total = Math.ceil(seconds * sampleRate), mix = new Float32Array(total);
      for (const [index, source] of audio.sources.entries()) {
        if (source.startTime == null || (pick && !pick(index))) continue;
        const start = Math.round(source.startTime * sampleRate);
        const end = Math.min(total, Math.round(Math.min(source.stopTime, seconds) * sampleRate));
        if (end > start) send(source, source.render(start, end - start), start, mix);
      }
      return mix;
    },
  };
}

// --- Measuring. Loudness is the broadcast measure (ITU-R BS.1770: a K-weighting filter, then the mean square), for
// one channel of samples played from both speakers, as the arcade's sounds are. `momentaryLufs` is the loudest 0.4 s,
// the fair number for a sound shorter than a second; `integratedLufs` is the whole stretch with the standard's gates.
function kWeighted(samples, sampleRate) {
  if (sampleRate !== 48000) throw Error('loudness is measured at 48,000 samples a second');
  const stages = [
    [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585],
    [1, -2, 1, -1.99004745483398, .99007225036621],
  ];
  let signal = Float64Array.from(samples);
  for (const [b0, b1, b2, a1, a2] of stages) {
    const out = new Float64Array(signal.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < signal.length; i++) {
      const x = signal[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
    }
    signal = out;
  }
  return signal;
}
const lufs = meanSquare => (meanSquare > 0 ? -.691 + 10 * Math.log10(2 * meanSquare) : -Infinity);

export function measure(samples, sampleRate = 48000) {
  const weighted = kWeighted(samples, sampleRate), block = Math.round(.4 * sampleRate), hop = Math.round(.1 * sampleRate);
  let peak = 0, first = -1, last = -1;
  for (let i = 0; i < samples.length; i++) {
    const size = Math.abs(samples[i]);
    if (size > peak) peak = size;
    if (size > 1e-4) { if (first < 0) first = i; last = i; }
  }
  // A sound shorter than a block is measured as it sits inside one block of 0.4 s.
  const squares = new Float64Array(weighted.length + 1);
  for (let i = 0; i < weighted.length; i++) squares[i + 1] = squares[i] + weighted[i] * weighted[i];
  const blocks = [];
  for (let start = 0; start === 0 || start + block <= weighted.length; start += hop)
    blocks.push((squares[Math.min(weighted.length, start + block)] - squares[start]) / block);
  const momentary = Math.max(...blocks);
  const loud = blocks.filter(value => lufs(value) > -70);
  const mean = list => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
  const gated = loud.filter(value => lufs(value) > lufs(mean(loud)) - 10);
  const round = value => (Number.isFinite(value) ? Math.round(value * 10) / 10 : null);
  return {
    seconds: first < 0 ? 0 : Math.round((last - first + 1) / sampleRate * 1000) / 1000,
    peakDb: round(20 * Math.log10(Math.max(1e-9, peak))),
    momentaryLufs: round(lufs(momentary)),
    integratedLufs: round(lufs(mean(gated))),
  };
}

// One channel of samples as a 16-bit stereo WAV with the same samples on both sides, for FFmpeg's true-peak measure.
export function wavBytes(samples, sampleRate = 48000) {
  const bytes = Buffer.alloc(44 + samples.length * 4);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + samples.length * 4, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22); bytes.writeUInt32LE(sampleRate, 24);
  bytes.writeUInt32LE(sampleRate * 4, 28); bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(samples.length * 4, 40);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767);
    bytes.writeInt16LE(value, 44 + i * 4); bytes.writeInt16LE(value, 46 + i * 4);
  }
  return bytes;
}
