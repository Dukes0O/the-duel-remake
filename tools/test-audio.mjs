import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeAudioBytes, readRuntimeWav } from './audio/codec.mjs';
import { EngineAudio, combatAudioSpace } from '../src/audio.js';
import {SOUND_BANK, CAR_VOICES} from '../src/sound-bank.js';
import {measureCue, wavBytes} from './audio/render-lab-cues.mjs';
import {measureLoudness} from './audio/measurements.mjs';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';
import {Duel} from '../src/game.js';
import {Course} from '../src/course.js';
import {ENGINE_CURVE} from '../src/engine-curve.js';
import {setCarEffect} from '../src/arsenal/car-effects.js';
import {NITRO_RULES} from '../src/arsenal/nitro-ram.js';
import {EVERBURN_JOBS} from './fixtures/everburn-parts.mjs';
import {TIN_TOWN_GATE} from '../src/world/tin-town-gate.js';
import { App } from '../src/app.js';
import { CARS, COURSE } from '../src/config.js';
import {KOGANE_PASS} from '../src/circuits/kogane-pass.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {wrapHeading} from '../src/offroad-physics.js';
import {speedGearPresentation} from '../src/screen-hud.js';

let checks = 0,
  commands = 0;
const check = (condition, message) => {
  assert(condition, message);
  checks++;
};
function decodeWav(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
  let format, pcm;
  for (let p = 12; p + 8 <= bytes.length;) {
    const size = bytes.readUInt32LE(p + 4),
      name = bytes.toString('ascii', p, p + 4);
    if (name === 'fmt ')
      format = {
        type: bytes.readUInt16LE(p + 8),
        channels: bytes.readUInt16LE(p + 10),
        rate: bytes.readUInt32LE(p + 12),
        bits: bytes.readUInt16LE(p + 22),
      };
    if (name === 'data') pcm = bytes.subarray(p + 8, p + 8 + size);
    p += 8 + size + (size % 2);
  }
  assert(format && pcm);
  assert.equal(format.type, 1);
  assert.equal(format.channels, 1);
  assert([16, 24].includes(format.bits));
  const width = format.bits / 8;
  return {
    ...format,
    samples: Float32Array.from(
      { length: pcm.length / width },
      (_, i) => pcm.readIntLE(i * width, width) / 2 ** (format.bits - 1),
    ),
  };
}
const readWav = (file) => decodeWav(readRuntimeWav(file));
const envelopeSwing = (data, rate = 44100) => {
  const window = Math.round(rate * 0.1),
    rms = [];
  for (let i = 0; i + window <= data.length; i += window) {
    let sum = 0;
    for (let j = i; j < i + window; j++) sum += data[j] ** 2;
    rms.push(Math.sqrt(sum / window));
  }
  return 20 * Math.log10(Math.max(...rms) / Math.max(1e-9, Math.min(...rms)));
};
class Param {
  constructor(value = 0) {
    this.value = value;
  }
  set value(value) {
    assert(Number.isFinite(value), 'finite audio parameter');
    this.current = value;
    commands++;
  }
  get value() {
    return this.current;
  }
  setValueAtTime(value, time) {
    assert(Number.isFinite(time));
    (this.events ??= []).push({value, time});
    this.value = value;
  }
  setTargetAtTime(value, time, constant) {
    assert(Number.isFinite(time) && constant > 0);
    this.lastTimeConstant = constant;
    this.value = value;
  }
  linearRampToValueAtTime(value, time) {
    (this.ramps ??= []).push({value, time});
    this.setValueAtTime(value, time);
  }
  exponentialRampToValueAtTime(value, time) {
    assert(value > 0);
    this.setValueAtTime(value, time);
  }
  cancelScheduledValues(time) {
    assert(Number.isFinite(time));
  }
}
class Node {
  constructor(context, type) {
    this.context = context;
    this.type = type;
    this.connections = [];
    context.nodes.push(this);
  }
  connect(destination) {
    assert(destination);
    this.connections.push(destination);
    return destination;
  }
  disconnect(destination) {
    this.connections = destination
      ? this.connections.filter((node) => node !== destination)
      : [];
  }
  start(time = this.context.currentTime) {
    this.started = time;
  }
  stop(time = this.context.currentTime) {
    this.stopAt = time;
  }
}
class MockContext {
  constructor() {
    this.nodes = [];
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.state = 'running';
    this.destination = {};
  }
  node(type, params) {
    const node = new Node(this, type);
    for (const [name, value] of Object.entries(params))
      node[name] = new Param(value);
    return node;
  }
  createGain() {
    return this.node('gain', { gain: 1 });
  }
  createStereoPanner() {
    return this.node('panner', { pan: 0 });
  }
  createBiquadFilter() {
    return this.node('filter', { frequency: 350, Q: 1 });
  }
  createDelay() {
    return this.node('delay', { delayTime: 0 });
  }
  createOscillator() {
    return this.node('oscillator', { frequency: 440 });
  }
  createBufferSource() {
    return this.node('source', { playbackRate: 1 });
  }
  createDynamicsCompressor() {
    return this.node('compressor', { threshold: -24, knee: 30, ratio: 12, attack: .003, release: .25 });
  }
  createWaveShaper() {
    const node = new Node(this, 'waveshaper');
    node.curve = null;
    node.oversample = 'none';
    return node;
  }
  createBuffer(channels, length, sampleRate) {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return {
      duration: length / sampleRate,
      sampleRate,
      length,
      numberOfChannels: channels,
      getChannelData: (index) => data[index],
    };
  }
  async decodeAudioData(arrayBuffer) {
    const decoded = decodeWav(decodeAudioBytes(Buffer.from(arrayBuffer))),
      buffer = this.createBuffer(
        decoded.channels,
        decoded.samples.length,
        decoded.rate,
      );
    buffer.getChannelData(0).set(decoded.samples);
    return buffer;
  }
  advance(seconds) {
    this.currentTime += seconds;
    for (const node of this.nodes) {
      const natural =
        node.type === 'source' &&
        !node.loop &&
        node.buffer &&
        node.started != null
          ? node.started + node.buffer.duration / node.playbackRate.value
          : Infinity;
      const end = node.stopAt ?? natural;
      if (!node.ended && end <= this.currentTime) {
        node.ended = true;
        node.onended?.();
      }
    }
  }
}
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
async function makeAudio(failed = new Set()) {
  globalThis.fetch = async (url) => {
    const file = url.split('/').at(-1);
    if (
      failed.has(file) ||
      failed.has(file.replace('.flac', '.wav')) ||
      failed.has('*')
    )
      throw Error('simulated download failure');
    const bytes = fs.readFileSync(
      new URL(`../public/assets/audio/${file}`, import.meta.url),
    );
    return {
      ok: true,
      arrayBuffer: async () =>
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
    };
  };
  // Both switches off: the legacy routing baseline (released switches are on).
  const audio = new EngineAudio({ flags: { enabled: () => false } }),
    context = new MockContext();
  audio._build(context);
  await new Promise(setImmediate);
  return { audio, context };
}
const state = (overrides = {}) => ({
  car: 'falcone_f42',
  status: 'racing',
  paused: false,
  impactTimer: 0,
  speedMph: 200,
  revs: 1,
  input: { throttle: 1, brake: 0 },
  slipAngle: 0,
  steerVisual: 0,
  offRoad: false,
  roughness: 0,
  airborne: false,
  airHeight: 0,
  police: { beep: 0, pursuit: null },
  ...overrides,
});
const { audio, context } = await makeAudio();
{
  const {audio, context} = await makeAudio();
  const count = {brandSeconds: 80, lightingLamp: 'mast', lightingSeconds: .1};
  const st = state({onFoot: true, arena: {mode: 'world-job', worldJob: {job: {
    steps: [{brand: true}], stepIndex: 0, stepState: count}}}});
  audio.update(st);
  const hiss = audio.lampLightingVoice;
  check(!!hiss, 'lamp lighting starts the bank hiss');
  const hissFilter = context.nodes.findLast(node => node.type === 'lowpass' && node.frequency.events?.[0]?.value === 450);
  check(hissFilter?.frequency.events.at(-1).value === 1800, 'lamp hiss filter rises from 450 to 1800 Hz');
  const hissGain = context.nodes.findLast(node => node.gain?.ramps?.some(ramp => ramp.value === .18 * .25));
  check(hissGain?.gain.ramps[0].time === context.currentTime + BRAND_RULE.lampSeconds * .9, 'quiet lamp hiss rises through the lighting count');
  count.lightingSeconds = 1; audio.update(st);
  check(audio.lampLightingVoice === hiss, 'lamp hiss sustains without stacking');
  count.lightingLamp = null; count.lightingSeconds = 0; audio.update(st);
  check(audio.lampLightingVoice === null, 'leaving the lamp stops the hiss');
}
// Finding 1: step the actual engine automation at fixed revs and load, changing only the walker's flat distance.
{
  const {audio, context} = await makeAudio();
  const st = state({onFoot: true, speedMph: 0, revs: .6, input: {throttle: .7, brake: 0}, fighter: {x: 0, y: 100, z: 0}});
  const environment = {course: {def: {}, worldAt: () => ({x: 0, y: 0, z: 0})}};
  const levels = () => [audio.engineGain.gain.value, ...['idle','loadLow','loadMid','loadHigh','coast','engine'].flatMap(key => {
    const sample = audio.samples[key];
    return sample ? [sample.gain.gain.value, sample.body.gain.gain.value, sample.intake.gain.gain.value] : [];
  })];
  context.advance(1); audio.update(st, environment);
  const near = levels();
  st.fighter.x = 30; audio.update(st, environment);
  const far = levels();
  console.log('Finding 1 engine layer targets at 0 / 30 m:', near, far);
  check(near.some(value => value > 0), 'engine is audible beside the car');
  check(far.every(value => value === 0), 'every engine layer is silent at 30 m on foot');
  for (const [metres, share] of [[5, 1], [17.5, .5], [40, 0]]) {
    st.fighter.x = metres; audio.update(st, environment);
    levels().forEach((value, i) => check(Math.abs(value - near[i] * share) < 1e-9, 'each engine layer follows flat linear distance'));
  }
  st.onFoot = false; st.fighter.x = 100; audio.update(st, environment);
  levels().forEach((value, i) => check(Math.abs(value - near[i]) < 1e-9, 'in-car engine levels stay unchanged'));
  st.onFoot = true; st.input.throttle = 0; audio.update(st, environment);
  check(audio.wind.gain.gain.value === 0 && audio.tires.gain.gain.value === 0 &&
    audio.samples.squeal.gain.gain.value === 0, 'parked car tyres and wind are silent on foot');
  for (const looseSurface of [false, true]) for (const tyreSlipRules of [false, true]) {
    const coasting = {...st, speedMph: 15, slipAngle: .5, tyreSlip: 1, tyreSlipRules};
    context.advance(.1); audio.update(coasting, {...environment, looseSurface});
    check([audio.wind, audio.tires, audio.gravel].every(layer => layer.gain.gain.value === 0) &&
      audio.samples.squeal.gain.gain.value === 0, 'coasting car wind and all tyre layers are silent on foot with either tyre rule');
  }
  st.fighter.x = 30;
  audio.event({shift: 0}, st, environment.course);
  check(audio.shiftVoice.gain.gain.ramps.every(ramp => ramp.value === 0), 'recorded engine shift is silent at 30 m');
  delete audio.samples.shift;
  let fallbackScale = null;
  const play = audio._playCue.bind(audio);
  audio._playCue = (id, options) => {if (id === 'engine.shift-fallback') fallbackScale = options.scale; return play(id, options);};
  audio.event({shift: 0}, st, environment.course);
  check(fallbackScale === 0, 'synthetic shift follows engine distance too');
}
// Finding 2: the audio must follow actual barrel flame, even with all switches off.
{
  const {audio, context} = await makeAudio();
  const st = state({mode: 'wasteland', maxArmor: 100, wastelandGateDiscovered: true, onFoot: true, speedMph: 0,
    footWeapons: {selected: 'hand-flamer'}, fighter: {x: 0, y: 0, z: 0, flaming: true},
    arena: {mode: 'world-job', worldJob: {}}});
  const heard = [], play = audio._playCue.bind(audio);
  audio._playCue = (id, options) => {heard.push(id); return play(id, options);};
  audio.flags = {enabled: id => id === 'crew-gear'};
  audio.event({crewGearCue: 'crew.flamer.start', hitPosition: st.fighter}, st);
  console.log('Finding 2 original event cue requests:', heard);
  heard.length = 0;
  audio.flags = {enabled: () => false};
  for (const suffix of ['start','loop','end']) {
    const id = 'weapon.flame.' + suffix;
    audio.cueBuffers[id] = await context.decodeAudioData(fs.readFileSync(new URL('../public/assets/audio/' + SOUND_BANK[id].files[0], import.meta.url)));
  }
  audio.update(st);
  check(heard.includes('weapon.flame.start') && heard.includes('weapon.flame.loop'), 'world Hand Flamer starts recorded flame cues with switches off');
  const loop = audio.worldHandFlamerVoice;
  const source = context.nodes.findLast(node => node.loop && node.buffer === audio.cueBuffers['weapon.flame.loop']);
  check(!!loop && !!source, 'Hand Flamer uses the actual recorded loop');
  context.advance(5); audio.update(st);
  check(!source.ended && audio.worldHandFlamerVoice === loop, 'recorded flame sustains beyond one recording without stacking');
  st.fighter.flaming = false; audio.update(st);
  audio.update(st);
  check(heard.filter(id => id === 'weapon.flame.end').length === 1, 'out of fuel or released barrel flame ends once');
  context.advance(.1);
  check(source.ended && !audio.worldHandFlamerVoice, 'flame loop stops when flame stops');
  check(audio._playCue('weapon.magnet.hum', {worldHandFlamer: true}) === null, 'Hand Flamer exception refuses other arsenal cues');
  check(!audio.arsenalFieldVoices.size && !audio.worldHandFlamerVoice, 'flame admission does not enable other arsenal fields');
  st.fighter.flaming = true; audio.update(st);
  audio.setPaused(true);
  check(!audio.worldHandFlamerVoice, 'pause clears the Hand Flamer loop');
}
// Finding 4 and finding 3: two real Duel steps across the ground edge west of the town gate.
{
  const duel = new Duel({seed: 1989, featureFlags: {'hidden-road': true, 'scablands-runs': true, arsenal: true}});
  duel.state.wastelandGateDiscovered = true;
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 1989,
    opponents: [], job: EVERBURN_JOBS.find(job => job.id === 'everburn-get-out-and-walk')}));
  const {audio} = await makeAudio();
  const requests = [], play = audio._playCue.bind(audio), events = [];
  audio._playCue = (id, options) => {requests.push(id); return play(id, options);};
  duel.onChange((st, event) => {events.push(event); audio.event(event, st, duel.course);});
  const st = duel.state, armor = st.armor, damage = {...st.damageZones};
  st.countdown = 0; st.status = 'racing';
  let maxImpact = 0;
  // The shoulder is 17 m out: the firm road now reaches the drawn edge at 16.8 m (WASH-SAND-SEEN-ALWAYS), as in test-scablands-solid.
  for (const offset of [-10, -17, -10, -17]) {
    const pose = duel.course.nearest(TIN_TOWN_GATE.x + offset, TIN_TOWN_GATE.z);
    Object.assign(st, {s: pose.s, lateral: pose.lateral, speedMph: 10, gear: 1, airborne: false, _jumpY: null});
    st.stageTimeSec += 1;
    duel.step(1 / 120);
    maxImpact = Math.max(maxImpact, st.impactTimer);
  }
  console.log('Finding 4/3 real gate ground steps:', JSON.stringify({events: events.filter(event => event.groundChanged || event.scablandsHit || event.crash),
    requests, maxImpact, armorBefore: armor, armorAfter: st.armor, damage: st.damageZones}));
  check(events.some(event => event.groundChanged?.id === 'scab-plates'), 'real Duel crosses the scab-plate edge beside the gate');
  check(maxImpact === 0 && st.armor === armor && JSON.stringify(st.damageZones) === JSON.stringify(damage), 'gate ground transitions neither start impactTimer nor take damage');
  check(requests.filter(id => id === 'vehicle.landing').length === 2 && !requests.includes('world.ground.scab-plates'), 'ground transition plays suspension thump instead of the borrowed crash');
  requests.length = 0;
  audio.event({scablandsHit: {kind: 'climb', impactMph: 20, player: true, cue: 'vehicle.landing'}}, st, duel.course);
  check(requests.includes('vehicle.landing') && !requests.includes('world.ground.scab-plates'), 'ground-only refusal also plays the suspension thump');
  check(!Object.hasOwn(SOUND_BANK, 'world.ground.scab-plates'), 'the retired plate crash has left the sound bank');
  const crashes = [];
  const recorded = audio._recordedImpact.bind(audio);
  audio.cueBuffers['vehicle.crash.recorded'] = audio.noiseBuffer;
  audio._recordedImpact = (id, ...args) => {crashes.push(id); return recorded(id, ...args);};
  audio.event({crash: true, strength: .5}, st, duel.course);
  check(crashes.includes('vehicle.crash.recorded'), 'solid and car crash route stays unchanged');
}
// The actual output curve keeps quiet gain and leaves headroom for large hits.
const outputCurve = audio.output.curve;
const curveAt = value => outputCurve[Math.round((value + 1) * (outputCurve.length - 1) / 2)];
check(outputCurve.every(Number.isFinite), 'actual output curve is finite');
check(
  outputCurve.every((value, index) => index === 0 || value >= outputCurve[index - 1]),
  'actual output transfer is monotone',
);
check(
  outputCurve.every((value, index) => Math.abs(value + outputCurve[outputCurve.length - 1 - index]) < 1e-7),
  'output polarity is symmetric',
);
for (const input of [.0625, .125, .25]) {
  check(Math.abs(curveAt(input) - input) < 1e-7, 'safe quiet amplitudes pass unchanged');
}
check(curveAt(.54) <= .34, 'measured sustained-background crests leave two-to-one hit headroom');
check(curveAt(.95) > .60, 'large impact crests retain their distinct rise');
check(
  Math.abs(curveAt(1) - .70) < 1e-7 && curveAt(-1) >= -.7000001,
  'actual curve endpoints retain resampling headroom',
);

check(audio.sampleStatus === 'ready', 'all eleven runtime recordings loaded');
const spatialCourse = { groundAt: () => ({ x: 0, y: 0, z: 0, heading: 0 }) };
const leftBurst = {
  s: 0,
  lateral: 0,
  combat: { bursts: [{ x: -15, y: 0, z: 0, kind: 'blast' }] },
};
const rightBurst = {
  s: 0,
  lateral: 0,
  combat: { bursts: [{ x: 80, y: 0, z: 0, kind: 'blast' }] },
};
const leftSpace = combatAudioSpace(
  { combatExplosion: true },
  leftBurst,
  spatialCourse,
);
const rightSpace = combatAudioSpace(
  { combatExplosion: true },
  rightBurst,
  spatialCourse,
);
check(
  leftSpace.pan < -0.6 &&
    rightSpace.pan > 0.6 &&
    20 * Math.log10(leftSpace.gain / rightSpace.gain) > 2,
  'real blast positions pan to opposite sides and fade by more than 2 dB over distance',
);
const probeSpace = combatAudioSpace(
  { combatExplosion: true, qaSide: 1, qaDistance: 80 },
  leftBurst,
  spatialCourse,
);
check(
  probeSpace.pan > 0.6 && probeSpace.distance === 80,
  'QA probe coordinates override the race burst for calibrated spatial checks',
);
const victimSpace = combatAudioSpace(
  { combatHit: true, hitPosition: { x: 40, y: 0, z: 0 } },
  leftBurst,
  spatialCourse,
);
check(
  victimSpace.pan > 0.6 && victimSpace.distance === 40,
  'a combat hit sounds at its victim rather than the latest blast center',
);
const spatialSource = {
  ...leftBurst,
  combat: { bursts: [...leftBurst.combat.bursts] },
};
audio.event({ combatExplosion: true }, spatialSource, spatialCourse);
const firstBlast = [...audio.blastVoices][0];
check(
  firstBlast.output.panner.pan.value < -0.6 &&
    firstBlast.output.level.connections.includes(firstBlast.output.panner),
  'the real blast source routes through its left panner',
);
for (let index = 0; index < 5; index++)
  audio.event(
    { combatExplosion: true, qaSide: index % 2 ? 1 : -1, qaDistance: 20 },
    spatialSource,
    spatialCourse,
  );
check(
  audio.blastVoices.size === 6 &&
    [...audio.blastVoices].every(
      (voice) => voice.output.level.gain.value < voice.output.space.gain * 0.3,
    ),
  'six simultaneous blasts retain six voices with bounded combined gain',
);
const beforeImpact = context.nodes.length;
audio.event({ combatHit: true }, spatialSource, spatialCourse);
const impactSource = context.nodes
  .slice(beforeImpact)
  .find((node) => node.type === 'source' && node.buffer === audio.noiseBuffer);
check(
  impactSource &&
    [...audio.activeShots].some((voice) => voice.source === impactSource),
  'the spatial hit transient is owned by the active-shot lifecycle',
);
context.advance(5);
check(
  audio.blastVoices.size === 0 &&
    firstBlast.output.panner.connections.length === 0,
  'ended blast voices retire and disconnect their spatial nodes',
);
check(
  ![...audio.activeShots].some((voice) => voice.source === impactSource),
  'the hit transient retires after its short envelope',
);
check(
  spatialSource.combat.bursts[0].x === -15,
  'sound positioning leaves simulation data unchanged',
);
check(
  audio.ambienceStatus === 'ready' && Object.keys(audio.ambience).length === 3,
  'all three local ambience recordings decode',
);
const ambientSources = Object.values(audio.ambience).map(
    (layer) => layer.source,
  ),
  sourceCount = context.nodes.length;
await audio._loadAmbience();
check(
  context.nodes.length === sourceCount &&
    Object.values(audio.ambience).every(
      (layer, index) => layer.source === ambientSources[index],
    ),
  'repeated loading cannot duplicate ambience buffers or loop voices',
);
check(
  Object.values(audio.ambience).every(
    (layer) =>
      layer.source.loop &&
      layer.source.playbackRate.value === 1 &&
      layer.gain.connections.includes(audio.buses.ambience) &&
      !layer.gain.connections.includes(audio.vehicleBus),
  ),
  'one unpitched voice per ambience stays outside vehicle reflections',
);
check(
  new EngineAudio().context === null &&
    new EngineAudio().ambienceStatus === 'locked',
  'ambience does not initialize before the existing gesture unlock',
);
audio.update(state({ speedMph: 0, input: { throttle: 0, brake: 0 } }), {
  biome: 'coast',
});
const openCoast = audio.ambience.coast.gain.gain.value;
check(
  openCoast === 0.18 &&
    audio.ambience.alpine.gain.gain.value === 0 &&
    audio.ambience.arena.gain.gain.value === 0,
  'coast selects only quiet surf',
);
audio.update(state(), { biome: 'coast' });
check(
  audio.ambience.coast.gain.gain.value < openCoast * 0.6,
  'high speed and throttle reduce exterior ambience below the engine',
);
audio.update(state({ speedMph: 0, input: { throttle: 0, brake: 0 } }), {
  biome: 'coast',
  tunnel: 1,
});
check(
  audio.ambience.coast.gain.gain.value < openCoast * 0.13,
  'tunnels attenuate exterior recordings',
);
audio.update(state(), { biome: 'alpine' });
check(
  audio.ambience.coast.gain.gain.value === 0 &&
    audio.ambience.alpine.gain.gain.value > 0 &&
    Object.values(audio.ambience).every(
      (layer) => layer.gain.gain.lastTimeConstant === 0.65,
    ),
  'section transitions crossfade using a shared short time constant',
);
audio.update(state(), { biome: 'alpine', night: true });
check(
  audio.ambience.alpine.gain.gain.value === 0,
  'night routes do not play the daytime forest recording',
);
audio.update(state(), { biome: 'arena' });
check(
  audio.ambience.arena.gain.gain.value > 0 &&
    audio.ambience.alpine.gain.gain.value === 0,
  'stadium crowd plays only in the arena',
);
for (const biome of ['desert', 'city', undefined]) {
  audio.update(state(), { biome });
  check(
    Object.values(audio.ambience).every((layer) => layer.gain.gain.value === 0),
    'unsupported sections fade to silence without invented recording attribution',
  );
}
audio.update(state({ paused: true }), { biome: 'arena' });
check(
  audio.master.gain.value === 0 &&
    Object.values(audio.ambience).every((layer) => layer.gain.gain.value === 0),
  'pause silences all ambient loops',
);
audio.update(state(), { biome: 'arena' });
audio.setMuted(true);
check(
  audio.master.gain.value === 0,
  'mute gates ambient recordings through the shared master',
);
audio.setMuted(false);
audio.update(state({ status: 'menu' }), { biome: 'arena' });
check(
  Object.values(audio.ambience).every((layer) => layer.gain.gain.value === 0),
  'returning to menu fades the previous race ambience',
);
// The land requests its own bed even though it shares arena vehicle rules.
{
  const flags = audio.flags, environment = {biome:'arena', course:{def:SCABLANDS_VENUE}};
  audio._updateAmbience(state(), environment, audio.context.currentTime);
  check(!audio.ambience.scablands && audio.ambience.arena.gain.gain.value === 0,
    'a hidden Scablands bed never falls back to the crowd');
  audio.flags = {enabled:id => id === 'scablands-runs'};
  const before = audio.context.nodes.length;
  audio._updateAmbience(state(), environment, audio.context.currentTime);
  const wind = audio.ambience.scablands;
  check(wind.gain.gain.value > 0 && audio.ambience.arena.gain.gain.value === 0,
    'the Scablands plays wind and silences the arena');
  const voices = audio.context.nodes.slice(before).filter(node => node.type === 'source');
  check(voices.length === 2 && voices.every(node => node.loop && node.buffer === audio.noiseBuffer),
    'the wind is two noise recipes using the existing buffer');
  const nodes = audio.context.nodes.length;
  audio._updateAmbience(state(), environment, audio.context.currentTime);
  check(audio.context.nodes.length === nodes, 'the wind loops are reused');
  audio._updateAmbience(state({paused:true}), environment, audio.context.currentTime);
  check(wind.gain.gain.value === 0, 'the wind stops with pause');
  audio._updateAmbience(state(), {biome:'arena'}, audio.context.currentTime);
  check(audio.ambience.arena.gain.gain.value > 0 && wind.gain.gain.value === 0,
    'the arena keeps its original crowd');
  audio.flags = flags;
}
const ambientManifest = JSON.parse(
  fs.readFileSync(new URL('./audio/ambience-sources.json', import.meta.url)),
);
for (const asset of ambientManifest.sources) {
  const recipe = JSON.parse(
    fs.readFileSync(new URL('./audio/catalog.json', import.meta.url)),
  ).sounds.find((row) => row.download === asset.download);
  check(
    recipe?.sha256 === asset.sha256 && recipe.file.startsWith('legacy/'),
    `${asset.original}: exact source hash and external cache recipe retained`,
  );
  const { samples, rate, bits } = readWav(asset.runtime),
    diffs = new Float32Array(samples.length - 1);
  let peak = 0,
    power = 0;
  for (let i = 0; i < samples.length; i++) {
    peak = Math.max(peak, Math.abs(samples[i]));
    power += samples[i] ** 2;
    if (i) diffs[i - 1] = Math.abs(samples[i] - samples[i - 1]);
  }
  diffs.sort();
  const seam = Math.abs(samples[0] - samples.at(-1));
  check(
    rate === 44100 && bits === 16 && samples.length / rate >= 7,
    `${asset.runtime}: bounded nontrivial PCM loop`,
  );
  check(
    peak <= 0.551 && Math.sqrt(power / samples.length) > 0.01,
    `${asset.runtime}: audible PCM with conservative peak headroom`,
  );
  check(
    seam <= diffs[Math.floor(diffs.length * 0.99)] * 1.25,
    `${asset.runtime}: loop boundary is not an exceptional sample jump`,
  );
}
const rates = new Map();
for (const car of [...Object.keys(CARS), 'nissan_skyline_gtr_r34']) {
  const st = state({ car });
  for (let n = 0; n < 180; n++) {
    context.advance(1 / 60);
    audio.update(st);
  }
  const rate = audio.samples.loadHigh.source.playbackRate.value,
    gain = audio.samples.loadHigh.gain.gain.value;
  rates.set(car, rate);
  for (let n = 0; n < 90; n++) {
    context.advance(1 / 60);
    audio.update(st);
    const voices = [
      'engine',
      'idle',
      'loadLow',
      'loadMid',
      'loadHigh',
      'coast',
    ].filter((key) => audio.samples[key].gain.gain.value > 0.001);
    assert.deepEqual(voices, ['loadHigh']);
    assert(Math.abs(audio.samples.loadHigh.gain.gain.value - gain) < 1e-6);
    assert.equal(audio.samples.loadHigh.source.playbackRate.value, rate);
  }
  check(
    rate >= 0.48 && rate <= 2.2,
    `${car} has bounded steady high-speed pitch`,
  );
  check(
    audio.engineGain.gain.value === 0,
    `${car} has no synthesized overlay with samples loaded`,
  );
  check(
    audio.samples.loadHigh.filter.frequency.value <= 3400,
    `${car} avoids excessive top-band brightness`,
  );
}
check(
  Object.hasOwn(CARS, 'falcone_heritage') &&
    rates.get('falcone_heritage') === rates.get('falcone_f42'),
  'Heritage explicitly shares the F42 steady engine pitch',
);
check(
  new Set(rates.values()).size === rates.size - 1,
  'the two Falcones share one voice while other cars keep distinct stable voices',
);
const audioSnapshot = (audio) => ({
  voice: audio.carVoice,
  engine: audio.engine.map((layer) => layer.osc.frequency.value),
  engineGain: audio.engineGain.gain.value,
  engineFilter: audio.engineFilter.frequency.value,
  samples: Object.fromEntries(
    Object.entries(audio.samples)
      .filter(([, layer]) => layer.source)
      .map(([key, layer]) => [
        key,
        [
          layer.source.playbackRate.value,
          layer.gain.gain.value,
          layer.filter.frequency.value,
          layer.body?.gain.gain.value,
          layer.body?.filter.frequency.value,
          layer.intake?.gain.gain.value,
          layer.intake?.filter.frequency.value,
        ],
      ]),
  ),
  tires: [
    audio.tires.filter.frequency.value,
    audio.tires.gain.gain.value,
    audio.gravel.filter.frequency.value,
    audio.gravel.gain.gain.value,
  ],
  perspective: [audio.vehicleBus.gain.value, audio.tunnelWet.gain.value],
  shots: [...audio.activeShots].map((shot) => [
    Object.keys(audio.samples).find(
      (key) => audio.samples[key] === shot.source.buffer,
    ),
    shot.source.playbackRate.value,
    shot.gain.gain.value,
    !!shot.stopping,
  ]),
});
for (const failed of [new Set(), new Set(['*'])]) {
  const f42 = await makeAudio(failed),
    heritage = await makeAudio(failed);
  const cases = [
    {
      status: 'countdown',
      speedMph: 0,
      revs: 0.15,
      input: { throttle: 0, brake: 0 },
    },
    { revs: 0.42, speedMph: 60, input: { throttle: 1, brake: 0 } },
    { revs: 0.8, speedMph: 130, input: { throttle: 1, brake: 0 }, shift: 3 },
    {
      revs: 0.5,
      speedMph: 110,
      input: { throttle: 0, brake: 0.8 },
      slipAngle: 0.3,
      steerVisual: 0.6,
    },
    { revs: 0.6, speedMph: 85, offRoad: true, roughness: 0.8, slipAngle: 0.25 },
    { revs: 0.9, speedMph: 100, airborne: true, airHeight: 2, slipAngle: 0.3 },
    { paused: true, revs: 0.8, speedMph: 100 },
    { status: 'menu', speedMph: 0, revs: 0, input: { throttle: 0, brake: 0 } },
  ];
  for (const cameraMode of ['chase', 'hood', 'wide'])
    for (const [index, values] of cases.entries()) {
      const environment = {
        cameraMode,
        looseSurface: !!values.offRoad,
        tunnel: index === 2 ? 1 : 0,
      };
      for (const [key, item] of [
        ['falcone_f42', f42],
        ['falcone_heritage', heritage],
      ]) {
        item.context.advance(0.1);
        item.audio.update(state({ ...values, car: key }), environment);
        if (values.shift) item.audio.event({ shift: values.shift });
      }
      assert.deepEqual(audioSnapshot(heritage.audio), audioSnapshot(f42.audio));
      checks++;
    }
  check(
    heritage.audio.carVoice === f42.audio.carVoice,
    `${failed.size ? 'fallback' : 'recorded'} Heritage uses the same F42 voice definition, including shift/throttle accents`,
  );
}
check(
  ['engine', 'idle', 'loadLow', 'loadMid', 'loadHigh', 'coast'].every(
    (key) => audio.samples[key].body && audio.samples[key].intake,
  ),
  'every recorded engine loop supplies filtered exhaust body and intake detail',
);
// Equal speed magnitudes and equivalent pedals must feed the same audio mix.
// S/LT loads reverse; W/RT brakes it. Neither is a negative audio parameter.
{
  const forward = await makeAudio(),
    reverse = await makeAudio();
  for (const cameraMode of ['chase', 'hood', 'wide'])
    for (const looseSurface of [false, true])
      for (const [throttle, brake] of [
        [1, 0],
        [0, 0],
        [0, 1],
      ]) {
        const environment = {
          cameraMode,
          looseSurface,
          biome: 'coast',
          tunnel: looseSurface ? 0 : 1,
        };
        for (const [item, gear, speedMph, input] of [
          [forward, 0, 22, { throttle, brake }],
          [reverse, -1, -22, { throttle: brake, brake: throttle }],
        ]) {
          item.context.advance(0.1);
          item.audio.update(
            state({ gear, speedMph, revs: 0.45, roughness: 0.7, input }),
            environment,
          );
        }
        assert.deepEqual(
          audioSnapshot(reverse.audio),
          audioSnapshot(forward.audio),
        );
        checks++;
        check(
          reverse.audio.ambience.coast.gain.gain.value ===
            forward.audio.ambience.coast.gain.gain.value,
          'reverse speed and throttle duck exterior ambience by their magnitudes',
        );
        check(
          reverse.audio.samples.squeal.gain.gain.value === 0,
          'straight low-speed reversing and stopping do not falsely trigger tire squeal',
        );
        check(
          reverse.context.nodes.every((node) =>
            ['frequency', 'playbackRate', 'gain'].every(
              (key) => !node[key] || node[key].value >= 0,
            ),
          ),
          'reverse keeps every audio gain, frequency and sample rate nonnegative',
        );
        if (looseSurface)
          check(
            reverse.audio.gravel.gain.gain.value > 0,
            'backing across loose terrain keeps a quiet rolling gravel bed',
          );
      }
  reverse.context.advance(0.1);
  reverse.audio.update(
    state({
      gear: -1,
      speedMph: 0,
      revs: 0.18,
      input: { throttle: 0, brake: 0 },
    }),
  );
  check(
    reverse.audio.wind.gain.gain.value === 0 &&
      reverse.audio.tires.gain.gain.value === 0 &&
      reverse.audio.gravel.gain.gain.value === 0,
    'stopped reverse is silent at the tires',
  );
}
context.advance(0.2);
audio.update(
  state({
    car: 'banshee_muscle',
    revs: 0.72,
    input: { throttle: 1, brake: 0 },
  }),
);
const muscleBody = audio.samples.loadMid.body.gain.gain.value,
  muscleIntake = audio.samples.loadMid.intake.gain.gain.value;
context.advance(0.2);
audio.update(
  state({ car: 'viper_proto', revs: 0.72, input: { throttle: 1, brake: 0 } }),
);
check(
  muscleBody > audio.samples.loadMid.body.gain.gain.value,
  'muscle-car mix carries more low exhaust body than the prototype',
);
check(
  audio.samples.loadMid.intake.gain.gain.value > muscleIntake,
  'prototype mix carries more recorded intake detail than the muscle car',
);
context.advance(0.2);
audio.update(
  state({ car: 'viper_proto', revs: 0.72, input: { throttle: 1, brake: 0 } }),
  { cameraMode: 'chase' },
);
const chaseIntake = audio.samples.loadMid.intake.gain.gain.value;
context.advance(0.2);
audio.update(
  state({ car: 'viper_proto', revs: 0.72, input: { throttle: 1, brake: 0 } }),
  { cameraMode: 'hood' },
);
check(
  audio.vehicleBus.gain.value === 1 &&
    audio.samples.loadMid.intake.gain.gain.value > chaseIntake,
  'hood view brings the recorded intake forward',
);
context.advance(0.2);
audio.update(
  state({ car: 'viper_proto', revs: 0.72, input: { throttle: 1, brake: 0 } }),
  { cameraMode: 'wide' },
);
check(
  audio.vehicleBus.gain.value === 0.72 &&
    audio.samples.loadMid.intake.gain.gain.value < chaseIntake,
  'wide view sounds more distant than chase view',
);
const seamRows = [];
for (const [file, limit] of [
  ['engine-idle.wav', 6],
  ['engine-load-low.wav', 2],
  ['engine-load-mid.wav', 2],
  ['engine-load-high.wav', 2],
  ['engine-coast.wav', 4],
  ['engine-loop.wav', 4],
  ['tire-loop.wav', 3],
]) {
  const decoded = readWav(file),
    x = decoded.samples,
    diffs = Array.from({ length: x.length - 1 }, (_, i) =>
      Math.abs(x[i + 1] - x[i]),
    ).sort((a, b) => a - b),
    seam = Math.abs(x[0] - x.at(-1)),
    swing = envelopeSwing(x);
  check(
    decoded.rate === 44100 && decoded.bits === 16,
    `${file} runtime PCM format`,
  );
  check(
    x.every((value) => Math.abs(value) < 1),
    `${file} has no clipped samples`,
  );
  check(
    seam <= diffs[Math.floor(diffs.length * 0.99)] * 1.25,
    `${file} seam is not an exceptional sample jump`,
  );
  check(swing <= limit, `${file} has bounded repeated loudness variation`);
  seamRows.push(
    `${file}: seam ${seam.toFixed(5)}, 100ms swing ${swing.toFixed(2)}dB`,
  );
}
let maximumBlendSwing = 0;
for (const car of [...Object.keys(CARS), 'nissan_skyline_gtr_r34'])
  for (const targetRpm of [0.31, 0.545, 0.735, 1]) {
    const st = state({ car, revs: (targetRpm - 0.18) / 0.82 });
    for (let i = 0; i < 100; i++) {
      context.advance(1 / 60);
      audio.update(st);
    }
    const layers = ['idle', 'loadLow', 'loadMid', 'loadHigh']
        .map((key) => audio.samples[key])
        .filter((layer) => layer.gain.gain.value > 0.001),
      rendered = new Float32Array(44100 * 6);
    for (const layer of layers) {
      const x = layer.source.buffer.getChannelData(0),
        rate = layer.source.playbackRate.value,
        gain = layer.gain.gain.value;
      for (let i = 0; i < rendered.length; i++) {
        const position = i * rate,
          index = Math.floor(position),
          fraction = position - index;
        rendered[i] +=
          (x[index % x.length] * (1 - fraction) +
            x[(index + 1) % x.length] * fraction) *
          gain;
      }
    }
    const swing = envelopeSwing(rendered);
    maximumBlendSwing = Math.max(maximumBlendSwing, swing);
    check(
      swing < 7,
      `${car} steady PCM mix avoids deep beating (${targetRpm}: ${swing.toFixed(2)}dB)`,
    );
    check(
      rendered.every((value) => Math.abs(value) < 1),
      `${car} steady PCM mix has headroom`,
    );
  }
for (const file of [
  'engine-source.wav',
  'v8-rev-source.wav',
  'acceleration-source.wav',
  'tire-squeal.wav',
]) {
  check(
    !fs.existsSync(new URL('../public/assets/audio/' + file, import.meta.url)),
    `${file} source no longer ships at runtime`,
  );
}
for (const revs of [0, 0.12, 0.4, 0.7, 1, 1.15])
  for (const throttle of [0, 1]) {
    context.advance(0.1);
    audio.update(
      state({ car: 'viper_proto', revs, input: { throttle, brake: 0 } }),
    );
    for (const key of [
      'engine',
      'idle',
      'loadLow',
      'loadMid',
      'loadHigh',
      'coast',
    ])
      check(
        audio.samples[key].source.playbackRate.value <=
          (key === 'coast' ? 3 : 2.2),
        `${key} rate capped throughout rev/load changes`,
      );
  }
audio.smoothedSlip = 0;
audio.update(
  state({
    speedMph: 100,
    input: { throttle: 0, brake: 0 },
    slipAngle: 0,
    steerVisual: 0,
  }),
);
check(
  audio.tires.gain.gain.value > 0 && audio.samples.squeal.gain.gain.value === 0,
  'normal asphalt driving has a quiet rolling bed without false squeal',
);
context.advance(0.1);
audio.update(state({ input: { throttle: 1, brake: 1 }, slipAngle: 0.3 }));
check(
  audio.samples.squeal.gain.gain.value > 0,
  'asphalt sliding fades in the recorded squeal',
);
audio.update(state({ input: { throttle: 1, brake: 1 }, slipAngle: 0.3 }), {
  looseSurface: true,
});
check(
  audio.samples.squeal.gain.gain.value === 0 &&
    audio.gravel.gain.gain.value > 0,
  'rally dirt uses gravel without asphalt squeal',
);
audio.update(
  state({
    airborne: true,
    airHeight: 2,
    offRoad: true,
    input: { throttle: 1, brake: 1 },
    slipAngle: 0.3,
  }),
  { looseSurface: true },
);
check(
  audio.samples.squeal.gain.gain.value === 0 &&
    audio.gravel.gain.gain.value === 0 &&
    audio.tires.gain.gain.value === 0,
  'airborne tires are quiet',
);
audio.update(state(), { tunnel: 1 });
check(audio.tunnelWet.gain.value === 0.09, 'tunnel reflections remain subtle');
check(
  audio.tunnelTaps.every((tap) => tap.delay.delayTime.value <= 0.14),
  'reflections use fixed short delays',
);
check(
  [...audio.mixer.routes].some(
    (route) =>
      route.input === audio.samples.loadHigh.gain &&
      route.directConnected &&
      route.legacy === audio.vehicleBus &&
      route.input.connections.includes(audio.vehicleBus),
  ),
  'disabled engine route preserves its original reflection destination',
);
audio.mixer.enabled = true;
audio.mixer.update();
check(
  audio.samples.loadHigh.gain.connections.includes(audio.buses.engine) &&
    audio.samples.squeal.gain.connections.includes(audio.buses.vehicle) &&
    audio.buses.engine.connections.includes(audio.vehicleBus) &&
    audio.buses.vehicle.connections.includes(audio.vehicleBus),
  'engine and tire recordings feed reflection bus through named buses',
);
audio.mixer.enabled = false;
audio.mixer.update();
audio.update(state(), { tunnel: 0 });
check(audio.tunnelWet.gain.value === 0, 'open road has no reflections');
audio.update(
  state({ police: { beep: 0, pursuit: { active: true, gapU: 650 } } }),
);
const far = audio.sirenGain.gain.value;
audio.update(
  state({ police: { beep: 0, pursuit: { active: true, gapU: 10 } } }),
);
check(
  audio.sirenGain.gain.value > far && audio.sirenGain.gain.value <= 0.064,
  'nearby police sound louder within bounded gain',
);
check(
  audio.sirenHarmony.frequency.value === audio.siren.frequency.value * 1.5,
  'original siren has two controlled voices',
);
audio.update(
  state({
    police: { beep: 0, pursuit: { active: true, gapU: 10, distanceU: 650 } },
  }),
);
check(
  audio.sirenGain.gain.value === far,
  'siren uses physical distance across shortcuts',
);
audio.update(state());
check(audio.sirenGain.gain.value === 0, 'inactive pursuit silences siren');
audio.update(
  state({
    car: 'banshee_muscle',
    revs: 0.78,
    input: { throttle: 1, brake: 0 },
  }),
);
const preShift = audio.samples.loadHigh.gain.gain.value;
audio.event({ shift: 2 });
check(
  [...audio.activeShots].at(-1).gain.connections.includes(audio.buses.engine),
  'shift accents receive vehicle reflections',
);
context.advance(0.09);
audio.update(
  state({
    car: 'banshee_muscle',
    revs: 0.78,
    input: { throttle: 1, brake: 0 },
  }),
);
check(
  audio.samples.loadHigh.gain.gain.value < preShift * 0.55 &&
    audio.samples.loadHigh.body.gain.gain.value > 0,
  'gear changes smoothly unload both recorded engine layers',
);
context.advance(0.11);
audio.update(
  state({
    car: 'banshee_muscle',
    revs: 0.78,
    input: { throttle: 1, brake: 0 },
  }),
);
check(
  audio.samples.loadHigh.gain.gain.value > preShift * 0.9,
  'recorded load returns after the shift instead of staying ducked',
);
audio.event({ jumpLanded: { distance: 40 } });
check(
  context.nodes
    .findLast((node) => node.frequency && node.started != null)
    .connections[0]?.connections[0]?.connections.includes(audio.buses.vehicle),
  'landing thump uses vehicle bus',
);
const beforeRivalCrush = context.nodes.length;
audio.event({
  propCrushed: { id: 'rival-crush', byPlayer: false, strength: 0.8 },
});
check(
  context.nodes.length === beforeRivalCrush,
  'rival crushes do not play the close player impact',
);
const beforePlayerCrush = context.nodes.length;
audio.event({
  propCrushed: { id: 'player-crush', byPlayer: true, strength: 0.8 },
});
const crushSource = context.nodes
  .slice(beforePlayerCrush)
  .find((node) => node.type === 'source');
check(
  crushSource.buffer === audio.noiseBuffer &&
    crushSource.playbackRate.value === 0.72,
  'player crush reuses the original collision-noise source at lower rate',
);
check(
  crushSource.stopAt - context.currentTime <= 0.27,
  'crush impact is brief and bounded',
);
check(
  !context.nodes
    .slice(beforePlayerCrush)
    .some((node) => node.buffer === audio.samples.explosion),
  'crush sound cannot trigger the fatal explosion recording',
);
audio.update(state({ paused: true }), { tunnel: 1, looseSurface: true });
check(
  audio.master.gain.value === 0 && audio.tunnelWet.gain.value === 0,
  'pause silences master and tunnel send',
);
check(
  [...audio.activeShots].every((shot) => shot.stopping),
  'pause stops recorded transients',
);
context.advance(0.1);
check(
  audio.activeShots.size === 0,
  'stopped transients disconnect and leave no active voices',
);
audio.update(state());
audio.setMuted(true);
const before = context.nodes.length;
audio.event({ crash: 'rock', explosion: true });
check(
  audio.master.gain.value === 0 && context.nodes.length === before,
  'muting suppresses event sounds',
);
audio.setMuted(false);
const partial = await makeAudio(new Set(['engine-load-high.wav']));
partial.context.advance(0.1);
partial.audio.update(state());
check(
  partial.audio.sampleStatus === 'fallback' &&
    partial.audio.samples.engine.gain.gain.value > 0,
  'missing high band uses original recorded fallback',
);
const absentAmbience = await makeAudio(new Set(['ambience-coast.wav']));
absentAmbience.context.advance(0.1);
absentAmbience.audio.update(state(), { biome: 'coast' });
check(
  absentAmbience.audio.ambienceStatus === 'partial' &&
    absentAmbience.audio.sampleStatus === 'ready' &&
    absentAmbience.audio.samples.loadHigh.gain.gain.value > 0,
  'missing ambience cannot degrade loaded engine or tires',
);
const missing = await makeAudio(new Set(['*']));
missing.audio.update(state());
check(
  missing.audio.sampleStatus === 'fallback' &&
    missing.audio.engineGain.gain.value > 0,
  'all asset failures retain synthetic engine',
);

// Decode and resample the real engine loops at the mixer targets. This isolates
// the dry recorded engine, not a substitute for Web Audio filtering/listening.
function renderEngine(mixer, seconds = 2) {
  const rendered = new Float32Array(Math.round(44100 * seconds));
  for (const key of [
    'engine',
    'idle',
    'loadLow',
    'loadMid',
    'loadHigh',
    'coast',
  ]) {
    const layer = mixer.samples[key];
    if (!layer || layer.gain.gain.value < 1e-6) continue;
    const samples = layer.source.buffer.getChannelData(0),
      rate = layer.source.playbackRate.value,
      gain = layer.gain.gain.value;
    for (let i = 0; i < rendered.length; i++) {
      const position = i * rate,
        index = Math.floor(position),
        fraction = position - index;
      rendered[i] +=
        (samples[index % samples.length] * (1 - fraction) +
          samples[(index + 1) % samples.length] * fraction) *
        gain;
    }
  }
  return rendered;
}
const rmsOf = (samples) =>
  Math.sqrt(
    samples.reduce((sum, value) => sum + value * value, 0) / samples.length,
  );
function dominantTone(samples) {
  // A Hann-windowed low-frequency scan measures the exhaust fundamental. The
  // 8:1 stride is safe for this sub-230 Hz analysis of 44.1 kHz PCM.
  let bestFrequency = 0,
    bestPower = 0;
  const length = Math.min(samples.length, 44100);
  for (let frequency = 35; frequency <= 230; frequency += 0.5) {
    let real = 0,
      imaginary = 0;
    for (let i = 0; i < length; i += 8) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (length - 1)),
        phase = (2 * Math.PI * frequency * i) / 44100;
      real += samples[i] * window * Math.cos(phase);
      imaginary -= samples[i] * window * Math.sin(phase);
    }
    const power = real * real + imaginary * imaginary;
    if (power > bestPower) {
      bestPower = power;
      bestFrequency = frequency;
    }
  }
  return bestFrequency;
}
const response = await makeAudio(),
  responseRows = [];
const settleResponse = (values, frames = 120) => {
  for (let frame = 0; frame < frames; frame++) {
    response.context.advance(1 / 60);
    response.audio.update(state(values));
  }
};
const loadedSources = Object.values(response.audio.samples)
    .filter((layer) => layer.source)
    .map((layer) => layer.source),
  loadedNodeCount = response.context.nodes.length;
await response.audio._loadSamples();
await response.audio._loadSamples();
check(
  response.context.nodes.length === loadedNodeCount &&
    loadedSources.every((source) =>
      Object.values(response.audio.samples).some(
        (layer) => layer.source === source,
      ),
    ),
  'repeated sample loading reuses every engine/tire loop and decoded buffer',
);
for (const car of [
  'falcone_f42',
  'stuttgart_959s',
  'banshee_muscle',
  'titan_monster',
  'viper_proto',
]) {
  settleResponse({ car, revs: 0 });
  const idleTone = dominantTone(renderEngine(response.audio));
  settleResponse({ car, revs: 1 });
  const high = renderEngine(response.audio),
    highTone = dominantTone(high),
    semitones = 12 * Math.log2(highTone / idleTone);
  check(
    semitones > 17 && semitones < 20,
    `${car}: actual PCM rev sweep spans over an octave without extreme pitch stretch (${idleTone}->${highTone}Hz; ${semitones.toFixed(2)} semitones)`,
  );
  check(
    high.every((value) => Math.abs(value) < 1),
    `${car}: redline PCM keeps unclipped dry-loop headroom`,
  );
  settleResponse({ car, revs: 0.7 });
  const loadedPcm = renderEngine(response.audio),
    loaded = rmsOf(loadedPcm),
    loadedTone = dominantTone(loadedPcm);
  settleResponse({ car, revs: 0.7, input: { throttle: 0, brake: 0 } });
  const coastPcm = renderEngine(response.audio),
    coast = rmsOf(coastPcm),
    contrast = 20 * Math.log10(loaded / coast);
  check(
    Math.abs(12 * Math.log2(dominantTone(coastPcm) / loadedTone)) < 1.5,
    `${car}: lift keeps measured PCM pitch close to the same engine RPM`,
  );
  check(
    contrast > 6 && contrast < 13,
    `${car}: throttle lift makes a clear bounded recorded-engine loudness change`,
  );
  responseRows.push(
    `${car}: rev sweep ${semitones.toFixed(2)} semitones, lift ${contrast.toFixed(2)}dB`,
  );
}
settleResponse({ revs: 0.96, gear: 2 });
const beforeShiftRate =
  response.audio.samples.loadHigh.source.playbackRate.value;
response.audio.event({ shift: 3 });
response.context.advance(0.03);
response.audio.update(state({ revs: 0.65, gear: 3 }));
const afterShiftRate =
  response.audio.samples.loadHigh.source.playbackRate.value;
check(
  12 * Math.log2(beforeShiftRate / afterShiftRate) > 5,
  'upshift changes the common recorded pitch by more than five semitones',
);
check(
  response.audio.samples.loadHigh.source.playbackRate.lastTimeConstant ===
    0.024,
  'shift pitch settles in 24 ms rather than blurring over the load cut',
);
response.audio.event({ shift: 2 });
response.context.advance(0.03);
response.audio.update(state({ revs: 0.96, gear: 2 }));
check(
  response.audio.samples.loadHigh.source.playbackRate.value >
    afterShiftRate * 1.3,
  'downshift raises the recorded pitch instead of replaying an upshift drop',
);
const shiftNodes = response.context.nodes.length;
response.audio.event({ shift: 2 });
check(
  [...response.audio.activeShots].filter(
    (shot) =>
      !shot.stopping && shot.source.buffer === response.audio.samples.shift,
  ).length === 1,
  'rapid shifting replaces the prior accent instead of stacking engine bursts',
);
check(
  response.context.nodes.length === shiftNodes + 2,
  'a shift adds only one bounded source/gain pair',
);
settleResponse({ revs: 0.45, input: { throttle: 0, brake: 0 } });
response.context.advance(0.02);
response.audio.update(state({ revs: 0.45, input: { throttle: 1, brake: 0 } }));
const jab = response.audio.throttleVoice;
response.context.advance(0.08);
response.audio.update(state({ revs: 0.45, input: { throttle: 0, brake: 0 } }));
check(
  jab.stopping &&
    response.audio.liftVoice &&
    !response.audio.liftVoice.stopping,
  'a quick throttle jab can play its lift without the attack cooldown swallowing it',
);
check(
  response.audio.liftVoice.source.stopAt - response.context.currentTime <= 0.3,
  'lift accent cannot mask later rev movement with a long recorded deceleration',
);
response.audio.event({ shift: 1 });
response.audio.setMuted(true);
check(
  [...response.audio.activeShots].every((shot) => shot.stopping),
  'muting ends in-flight engine accents so unmute cannot reveal a stale burst',
);
response.audio.event({ stageLoaded: 0, countdown: 3 });
check(
  response.audio.smoothedLoad === 0 &&
    response.audio.shiftUntil === 0 &&
    response.audio.lastThrottle === 0,
  'muted restart clears engine load, pedal and shift history',
);
response.context.advance(0.1);
check(
  response.audio.activeShots.size === 0,
  'muted restart accents finish and disconnect',
);
response.audio.setMuted(false);
const restartLoops = Object.values(response.audio.samples)
  .filter((layer) => layer.source)
  .map((layer) => layer.source);
for (let run = 0; run < 8; run++) {
  response.audio.event({ stageLoaded: 0 });
  response.context.advance(0.1);
  response.audio.update(
    state({
      status: 'countdown',
      speedMph: 0,
      revs: 0,
      input: { throttle: 0, brake: 0 },
    }),
  );
}
check(
  restartLoops.every((source, index) => source === loadedSources[index]),
  'restarting retains the exact original continuous engine sources',
);
settleResponse({ revs: 0.6, speedMph: 50 });
const speedIndependentRate =
  response.audio.samples.loadMid.source.playbackRate.value;
settleResponse({ revs: 0.6, speedMph: 180 });
check(
  response.audio.samples.loadMid.source.playbackRate.value ===
    speedIndependentRate,
  'engine pitch follows revs rather than road speed',
);
let previousRate = 0;
for (const revs of [0.05, 0.2, 0.4, 0.6, 0.8, 1]) {
  response.context.advance(1 / 60);
  response.audio.update(state({ revs }));
  const rate = response.audio.samples.loadHigh.source.playbackRate.value;
  check(
    rate > previousRate,
    'accelerating through a gear raises the same recorded pitch target continuously',
  );
  previousRate = rate;
}
for (const revs of [0.8, 0.6, 0.4, 0.2, 0.05]) {
  response.context.advance(1 / 60);
  response.audio.update(state({ revs, input: { throttle: 0, brake: 1 } }));
  const rate = response.audio.samples.loadHigh.source.playbackRate.value;
  check(
    rate < previousRate,
    'braking down through the rev range lowers recorded pitch without a time wobble',
  );
  previousRate = rate;
}
// Integrate the actual exponential targets at audio-sample resolution. This
// catches a cut too short/soft to survive AudioParam smoothing; the full engine
// mix still needs native Web Audio and a human listening check.
let smoothedCut = 1,
  minimumCut = 1;
for (let sample = 0; sample < 44100 * 0.18; sample++) {
  const time = sample / 44100,
    command = 1 - 0.72 * Math.sin((Math.PI * time) / 0.18);
  smoothedCut += (command - smoothedCut) * (1 - Math.exp(-1 / (44100 * 0.05)));
  minimumCut = Math.min(minimumCut, smoothedCut);
}
check(
  minimumCut < 0.46,
  'the 180 ms gear cut stays deeper than 6dB after real-time gain smoothing',
);
for (let sample = 0; sample < 44100 * 0.2; sample++)
  smoothedCut += (1 - smoothedCut) * (1 - Math.exp(-1 / (44100 * 0.05)));
check(
  smoothedCut > 0.98,
  'the smoothed gear cut recovers promptly after the shift',
);
console.log(responseRows.join('\n'));
const app = new App();
const stage = COURSE.findIndex(
  (item) =>
    item.sections?.some((section) => section.theme === 'alpine') &&
    !item.requiredCar,
);
app.duel.startCampaign({ startStage: stage });
const tunnel = app.duel.course.features.tunnels[0];
assert(tunnel);
let forwarded;
app.audio.update = (_state, environment) => {
  forwarded = environment;
};
app.duel.state.s = tunnel.start + 30;
app.duel.state.lateral = 0;
app._updateAudio();
check(forwarded.tunnel === 1, 'App forwards actual tunnel interior');
app.duel.state.s += app.duel.course.length;
app._updateAudio();
check(forwarded.tunnel === 1, 'second physical lap keeps tunnel sound');
app.duel.state.lateral = tunnel.width + 3;
app._updateAudio();
check(
  forwarded.tunnel === 0,
  'outside a tunnel wall does not add tunnel sound',
);
check(
  forwarded.biome === app.duel.course.themeAt(app.duel.state.s) &&
    forwarded.night === false &&
    forwarded.cameraMode === app.cameraMode,
  'App forwards actual wrapped section biome, daylight and camera perspective',
);
const nightStage = COURSE.findIndex(
  (item) => item.timeOfDay === 'night' && !item.requiredCar,
);
app.duel.startCampaign({ startStage: nightStage });
app._updateAudio();
check(
  forwarded.night === true && forwarded.biome === app.duel.course.themeAt(0),
  'night course forwards its actual ambience metadata',
);
let forwardedCombat;
app.audio.event = (event, raceState, course) => {
  forwardedCombat = { event, raceState, course };
};
app.duel.emit({ combatExplosion: true });
check(
  forwardedCombat?.raceState === app.duel.state &&
    forwardedCombat.course === app.duel.course,
  'App forwards the current race state and course for real spatial combat audio',
);
// TYRE-SLIP uses the existing graph fixture; every old PCM/automation assertion above stays.
{
  const slipVoice=await makeAudio();
  for(const [slip,expected] of [[0,0],[.9,0],[.928,0],[1,.051],[1.1,.221],[1.25,.4]]){
    slipVoice.audio.tyreSlipSmoothed=0;
    for(let i=0;i<120;i++){
      slipVoice.context.currentTime+=1/60;
      slipVoice.audio.update(state({speedMph:100,tyreSlipRules:true,tyreSlip:slip,
        slipAngle:.31,steerVisual:1,input:{throttle:0,brake:1}}));
    }
    check(Math.abs(slipVoice.audio.samples.squeal.gain.gain.value-expected)<.001,
      'Actual tyre loop follows reviewed slide gain at '+slip);
    check(slipVoice.audio.smoothedSlip>.99,'legacy scrub state is independent of new tyre-loop input');
  }
  for(let i=0;i<120;i++){
    slipVoice.context.currentTime+=1/60;
    slipVoice.audio.update(state({speedMph:100,tyreSlipRules:true,tyreSlip:0,slipAngle:0,
      steerVisual:0,input:{throttle:0,brake:1}}));
  }
  check(slipVoice.audio.samples.squeal.gain.gain.value===0,'Straight-line full braking has no tyre squeal under new rules');
  for (const looseSurface of [false,true]) {
    const oldVoice=await makeAudio(),newVoice=await makeAudio();
    for(let i=0;i<120;i++) {
      for (const [voice,enabled] of [[oldVoice,false],[newVoice,true]]) {
        voice.context.currentTime+=1/60;
        voice.audio.update(state({speedMph:100,tyreSlipRules:enabled,tyreSlip:0,
          slipAngle:.31,steerVisual:1,input:{throttle:0,brake:1}}),{looseSurface});
      }
    }
    for (const [label,read] of [
      ['road gain',a=>a.tires.gain.gain.value],
      ['road filter',a=>a.tires.filter.frequency.value],
      ['gravel gain',a=>a.gravel.gain.gain.value],
      ['gravel filter',a=>a.gravel.filter.frequency.value],
    ]) check(read(newVoice.audio)===read(oldVoice.audio),
      'Actual '+label+' retains legacy slip on '+(looseSurface?'gravel':'road'));
    check(newVoice.audio.samples.squeal.gain.gain.value===0,
      'Quiet real slip stays independent of legacy surface noise');
  }

}

// Skyline uses the same decoded donor and controlled audio fixture as the roster.
{
  const car = 'nissan_skyline_gtr_r34', rig = await makeAudio();
  let enabled = true, grouped = false;
  rig.audio.flags = {enabled: name => (name === 'nissan-skyline' && enabled) || (name === 'hidden-road' && grouped)};
  const settle = (values = {}, frames = 90) => {
    for (let i = 0; i < frames; i++) {
      rig.context.advance(1 / 60);
      rig.audio.update(state({car, ...values}));
    }
  };
  assert.deepEqual(CAR_VOICES[car], {pitch:.96, brightness:1.03, gain:.98,
    accent:1, exhaust:.16, intake:.13, turbo:true});
  const levels = [];
  for (const other of [...Object.keys(CARS), car]) {
    settle({car:other});
    levels.push({car:other, db:20*Math.log10(rmsOf(renderEngine(rig.audio, 6)))});
  }
  const skyline = levels.at(-1);
  check(levels.every(row => Math.abs(row.db - skyline.db) < 1),
    'Skyline dry engine matches each roster car within 1 dB');
  const loop = rig.audio.turboLoop;
  check(loop.gain.connections.includes(rig.audio.vehicleBus),
    'flat mixer routes the whistle to the existing vehicle output');
  check(loop && loop.osc.frequency.value === 7000 && loop.gain.gain.value > 0,
    'registered continuous turbo reaches 7 kHz under full load');
  settle({}, 10);
  check(rig.audio.turboLoop === loop, 'steady load reuses one turbo oscillator');
  grouped = true; settle({},1);
  check(rig.audio.mixer.grouped && !loop.gain.connections.includes(rig.audio.vehicleBus) &&
    rig.audio.mixer.buses.engine.connections.includes(rig.audio.vehicleBus),
    'grouped mixer keeps the same whistle on the audible engine bus');
  grouped = false; settle({},1);
  const whistleDb = 20*Math.log10(loop.gain.gain.value / Math.SQRT2);
  check(whistleDb - skyline.db <= -20, 'whistle remains at least 20 dB below engine bed');
  const played = [], play = rig.audio._playCue.bind(rig.audio);
  rig.audio._playCue = (id, options) => {played.push(id); return play(id, options);};
  const lift = (values = {}) => settle({...values, input:{throttle:0, brake:0}}, 1);
  lift();
  check(played.filter(id => id === 'vehicle.blowoff').length === 1,
    'high-rev throttle lift plays registered blow-off');
  const releaseSources = [...rig.audio.activeShots].filter(row => row.source.buffer === rig.audio.noiseBuffer);
  check(releaseSources.some(row => row.source.started > rig.context.currentTime + .2),
    'blow-off flutter has delayed noise pulses');
  settle({}, 1); lift();
  check(played.filter(id => id === 'vehicle.blowoff').length === 1,
    'repeated lift inside 1.2 seconds is suppressed');
  settle({}, 90); rig.audio.event({shift:3}); settle({}, 1);
  check(played.filter(id => id === 'vehicle.blowoff').length === 1,
    'gear event alone never fires blow-off');
  lift();
  check(played.filter(id => id === 'vehicle.blowoff').length === 2,
    'new lift after cooldown fires once');
  settle({revs:.55}); lift({revs:.55});
  check(played.filter(id => id === 'vehicle.blowoff').length === 2,
    'low-rev lift does not fire blow-off');
  settle({input:{throttle:.69,brake:0}}); lift();
  check(played.filter(id => id === 'vehicle.blowoff').length === 2,
    'less than 70 percent throttle cannot arm blow-off');
  settle({revs:.8});
  for (const throttle of [.9,.6,.3,0]) settle({revs:.8,input:{throttle,brake:0}},1);
  check(played.filter(id => id === 'vehicle.blowoff').length === 3,
    'gradual analog release retains high-load arming until lift');
  settle({input:{throttle:.35,brake:0}});
  check(!rig.audio.turboLoop, 'whistle retires at low load');
  for (const reason of ['off','other-car','impact','pause','mute','menu','stage']) {
    settle();
    const old = rig.audio.turboLoop;
    check(!!old, reason + ' starts with a turbo loop');
    if (reason === 'off') {enabled=false; settle({},1); enabled=true;}
    if (reason === 'other-car') settle({car:'falcone_f42'},1);
    if (reason === 'impact') settle({impactTimer:1,impactStrength:1,impactDuration:1},1);
    if (reason === 'pause') rig.audio.setPaused(true);
    if (reason === 'mute') rig.audio.setMuted(true);
    if (reason === 'menu') rig.audio.event({menu:true});
    if (reason === 'stage') rig.audio.event({stageLoaded:0});
    check(!rig.audio.turboLoop && old.osc.stopAt <= rig.context.currentTime + .041,
      reason + ' stops and releases turbo resources');
    rig.audio.setMuted(false); rig.audio.setPaused(false);
  }
  const blowoff = measureCue(SOUND_BANK['vehicle.blowoff']);
  const liftPeak = rig.audio.samples.lift.getChannelData(0).reduce((peak,x)=>Math.max(peak,Math.abs(x)),0) * .25;
  check(blowoff.truePeakDbtp <= 20*Math.log10(liftPeak) - 3,
    'blow-off peak stays at least 3 dB below existing lift accent');
  const whistle = measureLoudness(wavBytes(Float32Array.from({length:48000*6},
    (_,i) => Math.sin(i*2*Math.PI*7000/48000)*SOUND_BANK['vehicle.turbo-whistle'].volume)));
  console.log('Skyline loudness: ' + JSON.stringify({levels,whistleDb,whistleBelowEngineDb:whistleDb-skyline.db,
    whistle,blowoff,liftPeakDb:20*Math.log10(liftPeak)}));
}

console.log(seamRows.join('\n'));

// ENGINE-SOUND-NITRO: fixed-step drives use memory-only state and the real shift events.
{
  const dt = 1 / 120, failures = [], rows = [];
  const expect = (value, label) => { if (!value) failures.push(label); checks++; };
  const snapshot = rig => ({mph: rig.st.speedMph, gear: rig.audibleGear + 1, revs: rig.st.revs});
  const roadDef = {id: 'nitro-road-check', name: 'Test road', kind: 'circuit', closed: false,
    theme: 'alpine', noTraffic: true, hasRival: false, hasRadar: false, script: [['straight', 20000]]};
  const makeDrive = async (car, road = false, curve = false) => {
    const seed = 1989;
    const duel = new Duel({seed, featureFlags: {'hidden-road': true, 'scablands-runs': true,
      'nissan-skyline': true, 'engine-curve': curve, arsenal: true}});
    const st = duel.state;
    if (road) {
      duel.startCampaign({car, difficulty: 'casual', opponentCount: 0});
      duel.course = new Course(roadDef);
      Object.assign(st, {s: 300, lateral: 0, headingError: 0});
    } else {
      st.wastelandGateDiscovered = true;
      const job = EVERBURN_JOBS.find(job => job.id === 'everburn-get-out-and-walk');
      assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car, difficulty: 'casual', seed, job}));
      const {s, lateral} = duel.course.nearest(-6300, -4000);
      Object.assign(st, {s, lateral, headingError: wrapHeading(-duel.course.at(s).heading)});
    }
    // Arena entry normally leaves engine-curve asleep; exercise its kick-down branch explicitly too.
    Object.assign(st, {status: 'racing', countdown: 0, engineCurve: curve});
    const voice = road ? null : await makeAudio(), shifts = [], gearChanges = [], trace = createHash('sha256');
    let tick = 0, audibleGear = st.gear;
    duel.onChange((state, event) => {
      if (event.shift !== undefined) {
        shifts.push(tick);
        gearChanges.push({tick, from: audibleGear, to: event.shift});
        audibleGear = event.shift;
      }
      voice?.audio.event(event, state, duel.course);
    });
    const step = (input = {}) => {
      duel.setInput({throttle: 1, brake: 0, steer: 0, boost: false, ...input});
      voice?.context.advance(dt); tick++; duel._drive(dt); voice?.audio.update(st, {course: duel.course});
      trace.update(JSON.stringify([st.speedMph, st.gear, st.revs, st.s, st.lateral]) + '\n');
      if (!road) assert.equal(st.groundRegion, 'flats', 'the entire drive stays on the flats');
    };
    const run = (seconds, input) => {for (let n = 0; n < Math.round(seconds / dt); n++) step(input);};
    const burn = () => {for (let n = 0; n < 7200 && st.boost > 0; n++) step({boost: true}); assert.equal(st.boost, 0, st.car);};
    const pitch = () => voice?.audio.samples.loadHigh.source.playbackRate.value;
    return {duel, st, shifts, gearChanges, trace, step, run, burn, pitch, get audibleGear() {return audibleGear;}, tick: () => tick};
  };
  // Nitro Ram changes the speed envelope, but displayed revs still use raw gear caps.
  {
    const rig = await makeDrive('falcone_f42');
    Object.assign(rig.st, {speedMph: 120, gear: 2, autoShiftCooldown: 0});
    setCarEffect(rig.st, 'nitro', {duration: NITRO_RULES.duration,
      topSpeed: NITRO_RULES.topSpeed, acceleration: NITRO_RULES.acceleration});
    rig.step();
    expect(rig.shifts.length === 0 && rig.st.revs === rig.st.speedMph / rig.duel.car.gears[2], 'Nitro Ram cannot kick down above the lower gear rev cap');
  }
  const revFloors = {
    "false": {
        "falcone_f42": 0.692761874592287,
        "titan_monster": 0.7950378424043005
    },
    "true": {
        "falcone_f42": 0.6838634567713863,
        "titan_monster": 0.7455156041300878
    }
};
  let screenGearMismatches = 0, heardDiffersSteps = 0;
  for (const curve of [false, true]) for (const car of ['falcone_f42', 'titan_monster']) {
    for (const tap of [false, true]) {
      const rig = await makeDrive(car, false, curve), {st, duel} = rig;
      rig.run(25);
      const top = snapshot(rig), topPitch = rig.pitch();
      rig.burn();
      expect(st.boost === 0 && rig.audibleGear + 1 > top.gear && st.speedMph > top.mph,
        `${car}/${curve}: a full nitro charge drains and takes a higher gear`);
      let low = Infinity, longest = 0, streak = 0, maxStepShifts = 0;
      const limit = curve ? ENGINE_CURVE.autoDownMaxRevs : .96;
      for (let n = 0; n < 1200; n++) {
        const braking = tap && n >= 120 && n < 138;
        const count = rig.shifts.length;
        rig.step({brake: braking ? 1 : 0});
        maxStepShifts = Math.max(maxStepShifts, rig.shifts.length - count);
        // GEARBOX-KICKDOWN-PULL, at the merge: the screen's gear number is the heard gear, as the rev counter is.
        if (speedGearPresentation(st)[1] !== rig.audibleGear + 1) screenGearMismatches++;
        if (rig.audibleGear !== st.gear) heardDiffersSteps++;
        low = Math.min(low, st.revs);
        const surface = duel._drivingSurface(st.s, st.lateral);
        const eligible = !braking && st.speedMph >= surface.speedLimit && rig.audibleGear > 0 &&
          st.speedMph / duel.car.gears[rig.audibleGear - 1] <= limit;
        streak = eligible ? streak + 1 : 0; longest = Math.max(longest, streak);
      }
      rows.push({check: tap ? 'brake-tap' : 'every-step', car, curve, top, low,
        longestSec: longest * dt, settled: snapshot(rig), maxStepShifts});
      expect(longest <= 60, `${car}/${curve}/${tap}: no eligible lower gear held over half a second`);
      // Floors include the brake tap and use the restored drivetrain speed trace.
      expect(low >= revFloors[curve][car] - 1e-9, `${car}/${curve}/${tap}: rev floor`);
      expect(maxStepShifts <= 1, `${car}: at most one shift per step`);
      // Claude, 3 December 2026: the settled car sits in the lowest gear the kick-down allows, never slower than before
      // nitro, and the recorded pitch rises or falls with the revs. The F42's 2nd would turn above the limit at its
      // 3rd-gear speed (93.5 mph), so it settles in 3rd at 0.69 revs, above the base's 0.55.
      const lowerEligible = rig.audibleGear > 0 && st.speedMph / duel.car.gears[rig.audibleGear - 1] <= limit;
      const pitchFollows = Math.sign(rig.pitch() - topPitch) === Math.sign(st.revs - top.revs) ||
        Math.abs(12 * Math.log2(rig.pitch() / topPitch)) < .6;
      expect(!lowerEligible && rig.audibleGear <= top.gear && st.speedMph >= top.mph - .5 && pitchFollows,
        `${car}/${curve}/${tap}: settled in the lowest allowed gear, no slower, pitch following revs`);
    }
  }
  expect(heardDiffersSteps > 0, 'the drives include steps where the heard gear differs from the drivetrain gear');
  expect(screenGearMismatches === 0, `the screen shows the heard gear on every step (${screenGearMismatches} steps differed)`);
  for (const car of Object.keys(CARS)) {
    const rig = await makeDrive(car, true), {st, duel} = rig;
    rig.run(25); rig.burn();
    const start = rig.tick();
    // Nitro is refused on unprepared ground even while the key stays down.
    st.lateral = 30; st.boost = 1;
    for (let n = 0; n < 960; n++) {
      rig.step({boost: true});
      assert.equal(st.boosting, false);
      assert.equal(!!duel._drivingSurface(st.s, st.lateral).boostAllowed, false);
    }
    const shifts = rig.shifts.filter(tick => tick > start);
    const minGap = shifts.reduce((gap, tick, i) => i ? Math.min(gap, tick - shifts[i - 1]) : gap, Infinity);
    // Claude, 3 December 2026: a car slowing hard off the road steps down through its gears, as the base does; the
    // fault was the box answering itself, up then down. No shift reverses the one before it inside half a second.
    let reversals = 0;
    for (let n = 1; n < rig.gearChanges.length; n++) {
      const [a, b] = [rig.gearChanges[n - 1], rig.gearChanges[n]];
      if (a.tick > start && b.tick - a.tick < 60 && Math.sign(a.to - a.from) !== Math.sign(b.to - b.from)) reversals++;
    }
    rows.push({check: 'refused', car, shifts: shifts.length, minGapSec: minGap * dt, reversals});
    expect(reversals === 0, `${car}: no refused-nitro shift reversed inside half a second`);
  }
  const roadHashes = {
    "falcone_f42": "9d1ca7b717173af624c8ab254694f9b65007f93568e01265c39a8e65b6b65ee5",
    "stuttgart_959s": "c45cd228962259788bf9a2fb57cfe408e6b089405d996af0779b37059cce9557",
    "falcone_heritage": "9d1ca7b717173af624c8ab254694f9b65007f93568e01265c39a8e65b6b65ee5",
    "aurora_gt": "3f18df6ca42be69e464282edd2cefcb05a3762011caec21378a757d3758b6eb7",
    "dusthawk_rally": "86fb1c2fe859685605b630999164de28a29aaded51fa4187bff0af442e51e6f5",
    "banshee_muscle": "303abb887064c45cac01131eb1e81dad479209ea3e126ac96bef33314317ae19",
    "viper_proto": "fe8b05806b67224861ddccc316eb9a47fd215863faa697c931038f560feb1e6e",
    "titan_monster": "16609c93ab50b27800eee3b0c42914b10a85c97063b901b5d24285259dc690e2",
    "koenigsegg_jesko": "7409d4354e1ed328825920c166d9d8b9e0e8e0e1765bdb0d2ab74310862f47c6",
    "ferrari_enzo": "812da8c279f7a272c93577d8b348d71ffe66e53d0938f0c4f0454f8c26b6c5d4",
    "mclaren_f1": "a9f632461be74bc7df4dde255ac96e761469eac7d7bea5caab1110e6336f7f22",
    "bugatti_bolide": "b8fef97cb8694e1565cd3d16c3051cf662ae0fe156d699091fd3bd6e699c7e2f",
    "falcone_sirena": "3cc50052b0dbf78bc3627c077e5f943539efb6cc0978cc583b270f63406f38bf",
    "mcmurtry_speirling": "8366b92e74903135a025f605ee640f4299337bb707322481b39a6af3c456f24f",
    "nissan_skyline_gtr_r34": "6b9a5e8f52cc75d5f8138a7ac25fcefd68ad15a77983af3a3eb00b2d1e6723b5",
    "rattler": "c2b838669edab0a07041ec5c12ff565a2d517c717ccaad1a95d4f8e0c4d35897",
    "longhaul": "daffb2a53e08ac1680dd95e2220ce757e50517c1cd35b783f41d1e3ba8071424",
    "scarab": "4004e3152bdae0fdc087f998b3a0e2ec1d9c06b0bb7dc59e8f4508bf0edd4030",
    "bully": "d39ae4874f8d4e14ff8e1de022a6f2561d4d6b2f3f7293cfc189513fb3a2652e"
}; // Every road step from before round 1 (448502be7).
  for (const car of Object.keys(CARS)) {
    const rig = await makeDrive(car, true), {st, duel} = rig;
    rig.run(10); rig.run(.65, {boost: true});
    let liftChanges = 0;
    for (let n = 0; n < 480; n++) {
      const gear = st.gear, revs = st.speedMph / duel.car.gears[gear];
      rig.step({throttle: 0});
      if (gear !== st.gear && revs >= .55) liftChanges++;
    }
    rig.run(12);
    const hash = rig.trace.digest('hex');
    const lowerCanCarry = duel.car.gears.length > 1 && duel.car.topSpeed / duel.car.gears.at(-2) <= .96;
    rows.push({check: 'road', car, liftChanges, lowerCanCarry, hash});
    expect(liftChanges === 0, `${car}: road lift uses only the base low-rev downshift`);
    expect(!lowerCanCarry, `${car}: the lower gear cannot carry road top speed`);
    if (roadHashes[car]) expect(hash === roadHashes[car], `${car}: every road step matches before round 1`);
  }
  for (const car of ['falcone_f42', 'titan_monster']) {
    const rig = await makeDrive(car);
    rig.run(25);
    const unboostedGear = rig.audibleGear;
    rig.burn();
    const descentShifts = rig.audibleGear - unboostedGear;
    const before = rig.shifts.length;
    for (let n = 0; n < 7200; n++) rig.step({steer: .12 * Math.sin(2 * Math.PI * n / 480)});
    const shifts = rig.shifts.slice(before);
    const minGap = shifts.reduce((gap, tick, i) => i ? Math.min(gap, tick - shifts[i - 1]) : gap, Infinity);
    rows.push({check: 'weave-60s', car, shifts: shifts.length, minGapSec: minGap * dt});
    expect(shifts.length <= descentShifts && minGap >= 60, `${car}: steady weave does not hunt`);
  }
  console.log('Nitro checks: ' + JSON.stringify(rows));
  assert.deepEqual(failures, [], 'ENGINE-SOUND-NITRO checks');
}

{
  const course = {def:KOGANE_PASS,length:4684,closed:false};
  const levels = {};
  let bells = 0;
  const rig = {ambience:Object.fromEntries(['alpine','kogane','kogane-night'].map(id =>
    [id,{gain:{gain:{setTargetAtTime:value=>{levels[id]=value;}}}}])),
    landmarkHeard:new WeakSet(),cueBuffers:{'landmark.shrine-bell':{}},
    _playCue:id=>{check(id==='landmark.shrine-bell','the authored shrine bell cue');bells++;return {};}};
  const car = {status:'racing',paused:false,speedMph:0,input:{throttle:0},s:0};
  const settle = () => EngineAudio.prototype._updateAmbience.call(rig,car,{course,biome:'alpine'},0);
  settle();
  check(levels.kogane===.14 && levels['kogane-night']===0 && levels.alpine===0,
    'course selects the evening bed at dusk without the generic forest');
  car.s=2050;settle();
  check(levels.kogane>0 && levels['kogane-night']>0 &&
    Math.abs(levels.kogane+levels['kogane-night']-.14)<1e-9,'cicadas fade as night crickets rise');
  car.s=2700;settle();
  check(levels.kogane===0 && levels['kogane-night']===.14,'night has no evening cicadas');
  car.s=140;
  const before=JSON.stringify(car);settle();settle();
  check(bells===1 && JSON.stringify(car)===before,'one bell near the torii without changing race state');
  car.s=500;settle();car.s=140;settle();
  check(bells===1,'revisiting the torii never repeats the bell');
  car.paused=true;settle();
  check(Object.values(levels).every(value=>value===0),'pause silences both course layers');
  car.paused=false;
  EngineAudio.prototype._updateAmbience.call(rig,car,{course:{...course},biome:'alpine'},0);
  check(bells===2,'a new course instance with the reused race state hears its own bell');
  const reference=measureLoudness(fs.readFileSync(new URL('../public/assets/audio/ambience-forest.flac',import.meta.url)));
  for(const file of ['ambience-kogane.flac','ambience-kogane-night.flac']) {
    const measured=measureLoudness(fs.readFileSync(new URL('../public/assets/audio/'+file,import.meta.url)));
    check(measured.available && measured.truePeakDbtp<=-0.4,'Kogane bed has decoded peak headroom');
    check(Math.abs(measured.integratedLufs+20*Math.log10(.14)-
      reference.integratedLufs-20*Math.log10(.15))<=1,'Kogane bed within 1 dB of forest at authored gains');
  }
}
// SOUND-CUE-SHEET part 4: the story's own sounds through the game's real cue path (tools/test-story-sound.mjs holds
// what plays when; this holds that the real path plays it, gives way and keeps the gap).
{
  const {audio, context} = await makeAudio();
  const furnace = {id: 'old-smoke-furnace', position: {x: 30, y: 0, z: 0}, furnace: {dead: false}};
  const st = state({mode: 'wasteland', maxArmor: 100, wastelandGateDiscovered: true,
    arena: {mode: 'world-job', worldJob: {definition: {id: 'story-night-5'}, job: {steps: [{id: 'hearth'}], stepIndex: 0, stepState: {}},
      actors: [furnace], chapter: {}}}});
  const heard = [], play = audio._playCue.bind(audio);
  audio._playCue = (id, options) => { const voice = play(id, options); heard.push([id, !!voice]); return voice; };
  audio.update(st);
  check(heard.length === 0, 'with the story switch off a story job plays no bell');
  audio.flags = {enabled: id => id === 'story-choices'};
  const tones = () => context.nodes.filter(node => ['sine', 'triangle'].includes(node.type)).length, before = tones();
  audio.update(st);
  check(JSON.stringify(heard) === JSON.stringify([['story.night.begins.5', true]]), 'with it on, Night 5 opens on its five tolls');
  check(tones() - before === 15, 'five tolls of three partials each are really made');
  check(audio.mixer.ducks.some(duck => duck.kind === 'turn'), 'and the air and the music give way to them');
  const tell = cue => audio.event({arenaTell: {id: furnace.id, targetId: 'player', seconds: 0, cue, position: furnace.position}}, st, null);
  tell('arena.tell'); tell('arena.tell'); tell('gate.latch');
  check(JSON.stringify(heard.slice(1)) === JSON.stringify([['story.furnace.stoke', true], ['story.furnace.stoke', false], ['story.furnace.door-open', true]]),
    'the furnace plays its own sounds, and a second stoke inside its gap is not played');
  check(audio.mixer.ducks.some(duck => duck.kind === 'alarm'), 'the stoke is an alarm to the mixer');
  audio.event({arenaResult: {result: {winnerId: 'player', reason: 'job-complete'}}}, st, null);
  check(heard.at(-1)[0] === 'story.night.held' && heard.at(-1)[1], 'and the night\'s result plays its three notes');
  audio.flags = {enabled: () => false};
  heard.length = 0;
  tell('arena.tell');
  check(heard[0][0] === 'arena.tell', 'with the switch off again the furnace asks for the borrowed tick');
}
console.log(
  `Six-second PCM mixes at three band transitions and full speed across the ${Object.keys(CARS).length} roster cars plus Skyline: maximum 100ms envelope swing ${maximumBlendSwing.toFixed(2)}dB.`,
);
console.log(
  `Audio/PCM: ${checks} checks passed; ${commands.toLocaleString()} finite automation commands. Actual PCM decoded; no listening claim.`,
);
