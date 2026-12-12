import { BUS_NAMES, SOUND_BANK, DUCKING } from './sound-bank.js';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const number = (value) => (Number.isFinite(value) ? value : 0);

// Return listener-relative positions and a bounded physical doppler ratio.
// World data is read only. Teleports never produce unbounded playback rates.
export function spatialMotion(source, listener) {
  const dx = number(source.x) - number(listener.x),
    dy = number(source.y) - number(listener.y),
    dz = number(source.z) - number(listener.z);
  const distance = Math.hypot(dx, dy, dz),
    divisor = Math.max(0.001, distance);
  const radial = (object) =>
    (number(object.vx) * dx + number(object.vy) * dy + number(object.vz) * dz) /
    divisor;
  const heading = number(listener.heading),
    cosine = Math.cos(heading),
    sine = Math.sin(heading);
  return {
    x: dx * cosine - dz * sine,
    y: dy,
    z: -(dx * sine + dz * cosine),
    distance,
    rate: clamp(
      (343 + clamp(radial(listener), -150, 150)) /
        (343 + clamp(radial(source), -150, 150)),
      0.5,
      2,
    ),
  };
}

export class SoundMixer {
  constructor(
    context,
    master,
    { vehicle = master, enabled = false, voiceEnabled = false } = {},
  ) {
    this.context = context;
    this.enabled = enabled;
    this.voiceEnabled = voiceEnabled;
    this.voices = new Map();
    this.ducks = [];
    this.started = new Map();
    this.dryVehicle = context.createGain();
    this.dryEngine = context.createGain();
    this.buses = Object.fromEntries(
      BUS_NAMES.map((name) => [name, context.createGain()]),
    );
    // Named buses always receive signal for metering. Their physical outputs
    // join the mix only in enabled mode; flat leaves retain legacy addition order.
    this.destinations = new Map([
      ...BUS_NAMES.map((name) => [
        this.buses[name],
        ['engine', 'vehicle'].includes(name) ? vehicle : master,
      ]),
      [this.dryVehicle, master],
      [this.dryEngine, master],
    ]);
    this.groups = new Map();
    this.routes = new Set();
    this.nodeRoutes = new Map();
    this.grouped = null;
    this._updateRouting();
  }

  _updateRouting() {
    const grouped = !!(this.enabled || this.voiceEnabled);
    if (grouped === this.grouped) return;
    for (const [bus, destination] of this.destinations) {
      if (grouped) bus.connect(destination);
      else if (this.grouped) bus.disconnect(destination);
    }
    for (const group of this.groups.values())
      if (!group.monitor) {
        if (grouped) group.output.connect(group.destination);
        else if (this.grouped) group.output.disconnect(group.destination);
      }
    this.grouped = grouped;
    for (const route of this.routes)
      this._direct(route, !grouped && !route.fading);
  }

  _direct(route, connected) {
    if (route.directConnected === connected) return;
    if (connected) route.input.connect(route.legacy);
    else route.input.disconnect(route.legacy);
    route.directConnected = connected;
  }

  connect(input, destination, { fadeParam = input.gain } = {}) {
    this._updateRouting();
    input.connect(destination);
    const group = this.groups.get(destination);
    const legacy = group?.legacy || this.destinations.get(destination);
    if (!legacy) return;
    const route = {
      input,
      destination,
      legacy,
      group,
      fadeParam,
      fading: false,
      directConnected: false,
    };
    this._direct(route, !this.grouped);
    this.routes.add(route);
    const routes = this.nodeRoutes.get(input) || new Set();
    routes.add(route);
    this.nodeRoutes.set(input, routes);
    group?.routes.add(route);
  }

  disconnect(input) {
    for (const route of this.nodeRoutes.get(input) || []) {
      this._direct(route, false);
      input.disconnect(route.destination);
      this.routes.delete(route);
      route.group?.routes.delete(route);
    }
    this.nodeRoutes.delete(input);
  }

  registerGroup(output, id, destination) {
    this._updateRouting();
    const target = destination || this.output(id);
    const group = {
      output,
      destination: target,
      legacy:
        this.groups.get(target)?.legacy ||
        this.destinations.get(target) ||
        target,
      monitor: this.destinations.has(target),
      routes: new Set(),
    };
    this.groups.set(output, group);
    if (group.monitor || this.grouped) output.connect(target);
  }

  fadeGroup(output) {
    for (const route of this.groups.get(output)?.routes || []) {
      route.fading = true;
      if (!this.grouped && route.fadeParam) {
        route.fadeParam.cancelScheduledValues(this.context.currentTime);
        route.fadeParam.setTargetAtTime(0, this.context.currentTime, 0.008);
      }
    }
  }

  releaseGroup(output) {
    const group = this.groups.get(output);
    if (!group) return;
    for (const route of [...group.routes]) this.disconnect(route.input);
    if (group.monitor || this.grouped) output.disconnect(group.destination);
    this.groups.delete(output);
  }

  output(id) {
    const cue = SOUND_BANK[id];
    if (!cue) throw Error('Unknown audio cue: ' + id);
    if (cue.dry) return cue.bus === 'engine' ? this.dryEngine : this.dryVehicle;
    return this.buses[cue.bus];
  }
  // A cue with a shortest gap is not started again inside it (docs/audio/cue-sheet.md, section 3.2). A cue with none is
  // always let in, as before.
  admit(id) {
    const gap = SOUND_BANK[id]?.gap;
    if (!gap) return true;
    const now = this.context.currentTime, last = this.started.get(id);
    if (last != null && now - last < gap) return false;
    this.started.set(id, now);
    return true;
  }
  duck(kind, duration) {
    if (
      (!this.enabled && !(kind === 'voice' && this.voiceEnabled)) ||
      !DUCKING[kind]
    )
      return;
    this.ducks.push({ kind, until: this.context.currentTime + duration });
    this.update();
  }
  update() {
    this._updateRouting();
    const now = this.context.currentTime;
    this.ducks = this.ducks.filter(
      (d) =>
        d.until > now &&
        (this.enabled || (d.kind === 'voice' && this.voiceEnabled)),
    );
    for (const name of ['music', 'ambience']) {
      const target = Math.min(
        1,
        ...this.ducks.map((d) => DUCKING[d.kind][name] ?? 1),
      );
      this.buses[name].gain.setTargetAtTime(
        target,
        now,
        target < 1 ? 0.018 : 0.18,
      );
    }
  }
  track(id, voice) {
    const cue = SOUND_BANK[id];
    if (!cue) throw Error('Unknown audio cue: ' + id);
    for (const group of this.voices.values())
      for (const old of group)
        if (old.until <= this.context.currentTime) group.delete(old);
    const all = [...this.voices].flatMap(([key, group]) =>
      [...group].map((item) => ({
        key,
        group,
        item,
        priority: SOUND_BANK[key].priority,
      })),
    );
    if (all.length >= 64) {
      const victim = all.sort((a, b) => a.priority - b.priority)[0];
      if (victim.priority > cue.priority) {
        voice.stop();
        return () => {};
      }
      victim.group.delete(victim.item);
      victim.item.stop();
    }
    const set = this.voices.get(id) || new Set();
    this.voices.set(id, set);
    for (const old of set)
      if (old.until <= this.context.currentTime) set.delete(old);
    while (set.size >= cue.limit) {
      const oldest = set.values().next().value;
      set.delete(oldest);
      oldest.stop();
    }
    set.add(voice);
    return () => set.delete(voice);
  }
  stopAll() {
    for (const set of this.voices.values()) {
      for (const voice of set) voice.stop();
      set.clear();
    }
    this.ducks = [];
    this.update();
  }
  playMoving(
    id,
    buffer,
    position,
    listener,
    { rate = 1, volume = 1, loop = false, fadeIn = 0, fadeOut = .04, onEnded = null, admitted = false } = {},
  ) {
    if (!this.enabled && !admitted) return null;
    this._updateRouting();
    const cue = SOUND_BANK[id];
    if (!cue) throw Error('Unknown audio cue: ' + id);
    if (!this.enabled && cue.flag !== 'rival-voices') return null;
    const source = this.context.createBufferSource(),
      gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = loop;
    gain.gain.value = fadeIn > 0 ? 0 : cue.volume * volume;
    const fadeUntil = this.context.currentTime + fadeIn;
    if (fadeIn > 0) gain.gain.linearRampToValueAtTime(cue.volume * volume, fadeUntil);
    let baseRate = rate;
    const output = this.movingOutput(id, position, listener);
    source.connect(gain);
    gain.connect(output.input);
    let finished = false,
      stopping = false,
      release;
    const cleanup = () => {
      if (finished) return;
      finished = true;
      source.disconnect();
      gain.disconnect();
      output.disconnect();
      release?.();
      onEnded?.();
    };
    source.onended = cleanup;
    const voice = {
      source,
      gain,
      output,
      update: (next, ear, controls) => {
        if (finished || stopping) return;
        if (Number.isFinite(controls?.rate)) baseRate = controls.rate;
        if (Number.isFinite(controls?.volume)) {
          const now = this.context.currentTime;
          gain.gain.cancelScheduledValues(now);
          if (now < fadeUntil) {
            gain.gain.setValueAtTime(gain.gain.value, now);
            gain.gain.linearRampToValueAtTime(cue.volume * controls.volume, fadeUntil);
          } else gain.gain.setTargetAtTime(cue.volume * controls.volume, now, .025);
        }
        output.update(next, ear, source.playbackRate, baseRate);
      },
      stop: ({immediate = false} = {}) => {
        if (finished || stopping && !immediate) return;
        stopping = true;
        const now = this.context.currentTime;
        if (immediate) {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(0, now);
        } else if (fadeOut !== .04) {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0, now + fadeOut);
        } else gain.gain.setTargetAtTime(0, now, 0.008);
        try {
          source.stop(now + (immediate ? 0 : fadeOut));
        } catch {
          cleanup();
        }
      },
    };
    voice.update(position, listener);
    source.start();
    release = this.track(id, voice);
    if (cue.duck) this.duck(cue.duck, buffer.duration / rate);
    return voice;
  }
  movingOutput(id, source, listener) {
    const cue = SOUND_BANK[id];
    if (!cue) throw Error('Unknown audio cue: ' + id);
    const panner = this.context.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = cue.spatial?.refDistance ?? 15;
    panner.maxDistance = cue.spatial?.maxDistance ?? 1200;
    panner.rolloffFactor = cue.spatial?.rolloff ?? 1;
    panner.connect(this.buses[cue.bus]);
    const update = (position, ear, playbackRate, baseRate = 1) => {
      const motion = spatialMotion(position, ear),
        now = this.context.currentTime;
      for (const axis of ['X', 'Y', 'Z'])
        panner['position' + axis].setTargetAtTime(
          motion[axis.toLowerCase()],
          now,
          0.025,
        );
      playbackRate?.setTargetAtTime(baseRate * motion.rate, now, 0.025);
      return motion;
    };
    update(source, listener);
    return { input: panner, update, disconnect: () => panner.disconnect() };
  }
}
