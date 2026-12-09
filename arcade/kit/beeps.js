// Beeps made in code with the browser's sound maker, no sound files (docs/ARCADE.md). A cue is a few tones, one
// after another: tone() slides from one pitch to another, notes() plays a list of pitches, noise() is a short hiss.
// Nothing plays while `audible()` says no: the page asks it before every cue (muted, or paused).
export const tone = (from, to, seconds, wave = 'square', level = 1) => ({from, to, seconds, wave, level});
export const notes = (list, seconds, wave = 'square') => list.map(f => tone(f, f, seconds, wave));
export const noise = (seconds, level = 1) => ({noise: true, seconds, level});

export function createBeeps(win, audible = () => true) {
  let context = null, master = null, hiss = null;
  function ready() {
    if (context) return context.state === 'closed' ? null : context;
    const Maker = win?.AudioContext ?? win?.webkitAudioContext;
    if (!Maker) return null;
    try {
      context = new Maker();
      master = context.createGain();
      master.gain.value = .11;
      master.connect(context.destination);
      hiss = context.createBuffer(1, Math.ceil(context.sampleRate * .2), context.sampleRate);
      const data = hiss.getChannelData(0);
      let seed = 7;
      for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = seed / 1073741823.5 - 1; }
    } catch { context = null; }
    return context;
  }
  // `cues` is the table to play from: a cue's name and its tones.
  function play(cue, cues) {
    const parts = cues?.[cue];
    if (!parts || !audible()) return false;
    const ctx = ready();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
    let at = ctx.currentTime + .005;
    for (const part of parts) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(part.level, at);
      gain.gain.exponentialRampToValueAtTime(.001, at + part.seconds);
      gain.connect(master);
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
  return {play, dispose() { context?.close?.()?.catch?.(() => {}); context = null; }};
}
