// SOUND-CUE-SHEET part 4: the story's seats, giving way, shortest gaps, and the sounds src/story-sound.js plays from the
// story's state (docs/audio/cue-sheet.md, sections 3.2, 3.3 and 3.9). Nothing here listens: levels are measured from
// the bank's own layers played offline.
// test-reads: src/sound-bank.js src/sound-mixer.js src/story-sound.js src/audio.js src/arena/modes/world-job.js src/world/jobs/night-5.js src/world/jobs/night-5-last.js src/world/jobs/night-5-last-rule.js src/world/jobs/town-raid.js src/world/scablands-map.js
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SOUND_BANK, DUCKING} from '../src/sound-bank.js';
import {SoundMixer} from '../src/sound-mixer.js';
import {EngineAudio} from '../src/audio.js';
import {createStorySound, litFires, furnaceRollSamples, FURNACE_CUES, FURNACE_ID, FIRE_RANGE, STORY_SWITCH, STORY_VOICES} from '../src/story-sound.js';
import {bankCues} from './audio/cue-report.mjs';
import {createOfflineAudio, measure} from './audio/offline-web-audio.mjs';

let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const same = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// ---- Seats: every seated story cue measures its seat's level -----------------------------------------------------
// The alarm seat is the gate bell's level today, -24 LUFS at the game's master; the others are counted down from it.
const SEAT = {alarm: -24, turn: -26, reward: -30, 'alarm-low': -30, own: -34, world: -38, bed: -40};
const seated = Object.entries(SOUND_BANK).filter(([, cue]) => cue.seat);
check(seated.length >= 22, 'the story has its seated cues');
for (const [id, cue] of seated) {
  check(id.startsWith('story.') && cue.flag === STORY_SWITCH, id + ' is the story\'s and behind the story\'s switch');
  check(SEAT[cue.seat] != null, id + ' names a seat the sheet has');
  same(cue.duck, ['alarm', 'turn'].includes(cue.seat) ? cue.seat : null, id + ': alarms and turns lower the air and the music, nothing else does');
}
const measured = await bankCues(['story.']);
const codeMade = seated.filter(([, cue]) => cue.layers);
for (const [id, cue] of codeMade) {
  const row = measured.find(item => item.cue === id);
  check(row, id + ' was measured');
  const off = row.momentaryLufs - SEAT[cue.seat];
  check(Math.abs(off) <= 1.5, `${id} is within 1.5 dB of the ${cue.seat} seat (${row.momentaryLufs.toFixed(1)} LUFS for ${SEAT[cue.seat]})`);
  check(row.peakDb < -3, id + ' alone peaks under -3 dB');
}
// The tolls: one for each night, 0.9 s apart, each as loud as the one before.
for (const night of [1, 2, 3, 4, 5]) {
  const cue = SOUND_BANK['story.night.begins.' + night], starts = [...new Set(cue.layers.map(layer => layer.delay))];
  same(starts.map(start => +start.toFixed(2)), Array.from({length: night}, (_, toll) => +(toll * .9).toFixed(2)), `night ${night} tolls ${night} time(s)`);
}

// The furnace's roll is made in code: a loop with no join, at the Bed seat beside the furnace.
{
  const rate = 48000, samples = furnaceRollSamples(rate);
  same(samples.length, rate * 4, 'the roll is a loop of four seconds');
  let step = 0, peak = 0;
  for (let i = 1; i < samples.length; i++) { step = Math.max(step, Math.abs(samples[i] - samples[i - 1])); peak = Math.max(peak, Math.abs(samples[i])); }
  check(Math.abs(samples[0] - samples.at(-1)) <= step, 'the loop joins no more sharply than it moves anywhere else');
  check(Math.abs(peak - .5) < 1e-3, 'the roll is made at one fixed size');
  same([...furnaceRollSamples(rate).slice(0, 2000)], [...samples.slice(0, 2000)], 'the roll is the same every time it is made');
  const audio = createOfflineAudio(), ctx = new audio.win.AudioContext(), buffer = ctx.createBuffer(1, samples.length, rate);
  buffer.getChannelData(0).set(samples);
  const player = ctx.createBufferSource(), gain = ctx.createGain();
  player.buffer = buffer;
  gain.gain.value = .42 * SOUND_BANK['story.furnace.roll'].volume;
  player.connect(gain).connect(ctx.destination);
  player.start(0);
  const roll = measure(audio.render(4));
  check(Math.abs(roll.integratedLufs - SEAT.bed) <= 1.5, `the roll is within 1.5 dB of the bed seat (${roll.integratedLufs.toFixed(1)} LUFS)`);
  check(SOUND_BANK['story.furnace.roll'].loop === true && SOUND_BANK['story.furnace.roll'].spatial, 'the roll loops and has a place');
  check(SOUND_BANK['story.fire.hearth'].spatial.refDistance <= 6, 'a fire is at its full level only beside it');
}

// ---- Giving way ---------------------------------------------------------------------------------------------------
// test-arsenal-wave1-audio leaves `alarm` and `turn` out of its fingerprint of this table, so they are held here by name,
// and a kind that neither suite knows cannot be added unseen.
same(Object.keys(DUCKING), ['voice', 'blast', 'alarm', 'turn'], 'the giving-way table has the two earlier kinds and the story\'s two, and no other');
same(DUCKING.alarm, {music: .25, ambience: .35}, 'an alarm lowers the music to a quarter and the air to about a third');
same(DUCKING.turn, {music: .25, ambience: .5}, 'a turn lowers the music to a quarter and the air to a half');
same(DUCKING.voice, {music: .32, ambience: .4}, 'crew voices give way as before');
same(DUCKING.blast, {music: .55, ambience: .6}, 'explosions give way as before');
const fakeContext = () => ({currentTime: 0, createGain: () => ({gain: {value: 1, target: 1, setTargetAtTime(value) { this.target = value; }},
  connect() {}, disconnect() {}})});
{
  const context = fakeContext(), mixer = new SoundMixer(context, context.createGain(), {enabled: true});
  mixer.duck('turn', 1);
  same([mixer.buses.music.gain.target, mixer.buses.ambience.gain.target], [.25, .5], 'a turn lowers both at once');
  mixer.duck('alarm', .5);
  same([mixer.buses.music.gain.target, mixer.buses.ambience.gain.target], [.25, .35], 'an alarm over a turn takes the lower of the two');
  context.currentTime = .6; mixer.update();
  same(mixer.buses.ambience.gain.target, .5, 'when the alarm ends the turn still holds');
  context.currentTime = 1.1; mixer.update();
  same([mixer.buses.music.gain.target, mixer.buses.ambience.gain.target], [1, 1], 'and both come back');
  for (const bus of ['engine', 'vehicle', 'weapons', 'impacts', 'interface'])
    same(mixer.buses[bus].gain.target, 1, bus + ' never gives way');
  const off = fakeContext(), plain = new SoundMixer(off, off.createGain(), {enabled: false});
  plain.duck('alarm', 1);
  same([plain.buses.music.gain.target, plain.buses.ambience.gain.target], [1, 1], 'with the new sound rules off, nothing gives way');
}

// ---- Shortest gaps ------------------------------------------------------------------------------------------------
{
  const context = fakeContext(), mixer = new SoundMixer(context, context.createGain(), {enabled: true});
  check(mixer.admit('story.furnace.stoke'), 'a cue with a gap plays the first time');
  context.currentTime = .6;
  check(!mixer.admit('story.furnace.stoke'), 'and not again inside its gap');
  check(mixer.admit('story.furnace.hit'), 'another cue is not held by it');
  context.currentTime = 1.05;
  check(mixer.admit('story.furnace.stoke'), 'and again once the gap has passed');
  check(mixer.admit('town.gate.bell') && mixer.admit('town.gate.bell'), 'a cue with no gap is always let in, as before');
  const gapped = Object.entries(SOUND_BANK).filter(([, cue]) => cue.gap);
  check(gapped.every(([id]) => id.startsWith('story.')), 'only the story\'s own cues carry a gap');
}

// ---- The story's own copy of a shared sound -----------------------------------------------------------------------
for (const [shared, own] of Object.entries(STORY_VOICES)) {
  check(SOUND_BANK[shared] && SOUND_BANK[own], `${shared} and its story copy ${own} are both in the bank`);
  check(SOUND_BANK[own].flag === STORY_SWITCH && SOUND_BANK[own].seat && !SOUND_BANK[own].loop, own + ' is the story\'s, seated, and ends on its own');
  // No exception for a story-to-story copy (story.ledger.open and the like): the copy takes the seat, never the source.
  check(!SOUND_BANK[shared].written && !SOUND_BANK[shared].seat, shared + ' is left as it was');
}

// ---- What the story's state plays ---------------------------------------------------------------------------------
function rig({flag = true} = {}) {
  const played = [], loops = [];
  const audio = {
    flags: {enabled: name => flag && name === STORY_SWITCH},
    context: {currentTime: 0, sampleRate: 48000, createBuffer: (channels, length) => ({length, getChannelData: () => new Float32Array(length)})},
    _playCue: (id, options) => { played.push(options?.destination ? [id, options.destination.at] : id); return {}; },
    _spatialOutput: event => ({level: {at: event.hitPosition}, disconnect() {}}),
    _cueBuffer: id => ({id}),
    mixer: {playMoving(id, buffer, position, listener, options) {
      const voice = {id, position, options, stopped: false, updates: 0, update(next) { this.position = next; this.updates++; },
        stop() { this.stopped = true; }};
      loops.push(voice);
      return voice;
    }},
  };
  const story = createStorySound(audio);
  return {audio, story, played, loops, live: () => loops.filter(voice => !voice.stopped)};
}
const jobState = (id, {steps = [{id: 'first'}], stepIndex = 0, actors = [], chapter = {}, stepState = {}, furnaceDied = false} = {}) => {
  const worldJob = {definition: {id}, job: {steps, stepIndex, stepState}, actors, chapter, furnaceDied};
  return {arena: {mode: 'world-job', worldJob}, paused: false};
};
const here = {x: 0, y: 1.3, z: 0, heading: 0};

// The switch: off, nothing.
{
  const {story, played, loops} = rig({flag: false}), state = jobState('story-night-5', {steps: [{id: 'midnight'}],
    actors: [{id: FURNACE_ID, position: {x: 5, y: 0, z: 5}, furnace: {}}]});
  story.update(state, {listener: here});
  story.event({arenaResult: {result: {winnerId: 'player'}}}, state);
  same([played, loops], [[], []], 'with the story\'s switch off nothing plays');
  same(story.cueFor({id: FURNACE_ID, cue: 'arena.tell'}), null, 'the furnace keeps its borrowed sounds');
  check(!story.holdsMusic(state), 'and the race music is left alone');
}
// The start of each night and day.
for (const [id, cue] of [['story-night-1', 'story.night.begins.1'], ['story-night-2', 'story.night.begins.2'], ['story-night-5', 'story.night.begins.5'],
  ['story-day-3', 'story.day.begins'], ['story-day-4', 'story.day.begins']]) {
  const {story, played} = rig(), state = jobState(id);
  story.update(state, {});
  story.update(state, {});
  same(played, [cue], id + ' opens with ' + cue + ', once');
  check(story.holdsMusic(state), 'the race music stops for ' + id);
  check(SOUND_BANK[cue], cue + ' is in the bank');
}
{
  const {story, played} = rig(), state = jobState('hot-delivery');
  story.update(state, {});
  story.event({arenaResult: {result: {winnerId: 'player'}}}, state);
  same(played, [], 'a job that is not the story\'s has no bell');
  check(!story.holdsMusic(state) && !story.holdsMusic({arena: null}), 'and keeps the music it has');
}
// The end of a night.
{
  const {story, played} = rig(), state = jobState('story-night-2');
  story.update(state, {});
  story.event({arenaResult: {result: {winnerId: 'player', reason: 'job-complete'}}}, state);
  story.event({arenaResult: {result: {winnerId: 'player', reason: 'job-complete'}}}, state);
  same(played.slice(1), ['story.night.held'], 'a night that ends well plays the three rising notes, once');
}
{
  const {story, played} = rig(), state = jobState('story-night-1');
  story.update(state, {});
  story.event({arenaResult: {result: {winnerId: 'raiders', reason: 'rider-fight-lost'}}}, state);
  same(played.slice(1), ['story.night.lost'], 'a night that is lost plays the low bell');
}
{
  const {story, played} = rig(), state = jobState('story-day-4');
  story.update(state, {});
  story.event({arenaResult: {result: {winnerId: 'raiders', reason: 'people-harm-failed'}}}, state);
  same(played.slice(1), [], 'a townsperson run down has its own turn already');
}
{
  const first = jobState('story-night-1'), again = jobState('story-night-1'), {story, played} = rig();
  story.update(first, {});
  story.event({arenaResult: {result: {winnerId: 'raiders', reason: 'rider-fight-lost'}}}, first);
  story.update(again, {});
  same(played, ['story.night.begins.1', 'story.night.lost', 'story.night.begins.1'], 'the night tried again tolls again');
}
// Midnight, and the five endings.
{
  const state = jobState('story-night-5', {steps: [{id: 'hearth'}, {id: 'midnight'}, {id: 'last-road'}]}), {story, played} = rig();
  story.update(state, {});
  state.arena.worldJob.job.stepIndex = 1;
  story.update(state, {}); story.update(state, {});
  state.arena.worldJob.job.stepIndex = 2;
  story.update(state, {});
  same(played, ['story.night.begins.5', 'story.midnight'], 'midnight is one bell, once');
  const other = jobState('story-night-2', {steps: [{id: 'midnight'}]}), quiet = rig();
  quiet.story.update(other, {});
  same(quiet.played, ['story.night.begins.2'], 'only Night 5 has a midnight');
}
for (const [ending, cue, step] of [['friends', 'story.ending.friends', 'last-dawn'], ['alone', 'story.ending.alone', 'last-dawn'],
  ['shared-fire', 'story.ending.shared', 'last-dawn'], ['cold-night', 'story.ending.cold-night', 'last-dawn'],
  ['cold-town', 'story.ending.cold-town', 'last-picture']]) {
  const state = jobState('story-night-5', {steps: [{id: 'his-answer'}, {id: step}, {id: 'last-picture'}], chapter: {lastNight: {ending: null}}});
  const {story, played} = rig();
  story.update(state, {});
  state.arena.worldJob.job.stepIndex = 1;
  story.update(state, {});
  same(played.length, 1, 'no ending sounds before the ending is known');
  state.arena.worldJob.chapter = {lastNight: {ending}};
  story.update(state, {});
  state.arena.worldJob.job.stepIndex = 2;
  story.update(state, {});
  story.event({arenaResult: {result: {winnerId: 'player', reason: 'job-complete'}}}, state);
  same(played.slice(1), [cue], `the ${ending} ending plays ${cue} once, and the night's result adds nothing`);
  check(SOUND_BANK[cue]?.seat === 'turn', cue + ' is a turn in the bank');
  check(source('src/world/jobs/night-5-last-rule.js').includes(`'${ending}'`), 'the ending\'s rule still names ' + ending);
}
check(/id: 'last-dawn'/.test(source('src/world/jobs/night-5-last.js')) && /'last-picture'/.test(source('src/world/jobs/night-5-last.js')),
  'the ending\'s picture still opens on the two steps this file watches');
check(/before\.id === 'midnight'/.test(source('src/world/jobs/night-5.js')), 'Night 5 still has its midnight step');

// The furnace: its own sounds in place of the borrowed five.
{
  const {story} = rig(), battle = source('src/arena/modes/world-job.js').match(/const BATTLE_CUES = Object\.freeze\(\{([^}]*)\}/)?.[1] ?? '';
  for (const [borrowed, own] of Object.entries(FURNACE_CUES)) {
    same(story.cueFor({id: FURNACE_ID, cue: borrowed}), own, borrowed + ' from the furnace plays ' + own);
    check(SOUND_BANK[own]?.seat, own + ' is seated in the bank');
    check(battle.includes(`'${borrowed}'`), 'the furnace\'s fight still asks for ' + borrowed);
  }
  same(Object.keys(FURNACE_CUES).length, (battle.match(/'/g) ?? []).length / 2, 'and for no sixth sound this file has not heard of');
  same(story.cueFor({id: FURNACE_ID, cue: 'story.furnace.doors'}), null, 'a sound of its own is left as it is');
  same(story.cueFor({id: 'forge-catch', cue: 'gate.latch'}), null, 'and nobody else\'s sounds are changed');
  same(story.cueFor({id: FURNACE_ID}), 'story.furnace.stoke', 'a furnace warning with no cue named is the stoke');
  same(SOUND_BANK['story.furnace.stoke'].seat, 'alarm', 'the stoke is an alarm');
  same(SOUND_BANK['story.furnace.dead'].seat, 'turn', 'the furnace dying is a turn');
}
// Its roll while it moves, and its death.
{
  const furnace = {id: FURNACE_ID, position: {x: 40, y: 0, z: 0}, furnace: {dead: false}};
  const state = jobState('story-night-5', {actors: [furnace]}), {story, audio, played, loops, live} = rig();
  const tick = seconds => { audio.context.currentTime += seconds; story.update(state, {listener: here, course: {}}); };
  tick(0);
  same(loops.length, 0, 'a furnace standing still makes no roll');
  furnace.position = {x: 39.5, y: 0, z: 0}; tick(.016);
  same(live().map(voice => voice.id), ['story.furnace.roll'], 'it rolls as soon as it moves');
  same(loops[0].options.loop, true, 'as a loop');
  furnace.position = {x: 39, y: 0, z: 0}; tick(.016);
  same(loops[0].position.x, 39, 'and the sound follows it');
  state.paused = true; furnace.position = {x: 38.5, y: 0, z: 0}; tick(.3); tick(.3);
  same(live().length, 0, 'the roll stops while the game is paused');
  state.paused = false; furnace.position = {x: 38, y: 0, z: 0}; tick(.016);
  same(live().length, 1, 'and starts again with the furnace');
  tick(.3); tick(.3);
  same(live().length, 0, 'half a second after it stops moving, the roll stops');
  furnace.position = {x: 37, y: 0, z: 0}; tick(.016);
  furnace.furnace.dead = true; tick(.016); tick(.016);
  same(live().length, 0, 'a dead furnace does not roll');
  same(played.slice(1), [['story.furnace.dead', furnace.position]], 'and its death is heard once, where it stands');
  const late = rig(), over = jobState('story-night-5', {actors: [{...furnace}], furnaceDied: true});
  late.story.update(over, {listener: here});
  same(late.played, ['story.night.begins.5'], 'a night that opens after the furnace died does not play its death again');
  const run = rig(), gas = jobState('gas-run', {actors: [{id: FURNACE_ID, position: {x: 9, y: 0, z: 0}, furnace: {dead: false}}]});
  run.story.update(gas, {listener: here});
  gas.arena.worldJob.actors[0].furnace.dead = true;
  run.story.update(gas, {listener: here});
  same(run.played, [['story.furnace.dead', {x: 9, y: 0, z: 0}]], 'the furnace is the furnace on any job');
}

// The fires.
{
  const hearth = {id: 'hearth', position: {x: 10, y: 0, z: 0}};
  const raid = (extra = {}, stepState = {}) => jobState('story-day-4', {steps: [{id: 'town-raid', kind: 'town-raid', hearth, ...extra}], stepState});
  same(litFires(raid().arena.worldJob).map(fire => fire.id), ['hearth'], 'the hearth in a raid is lit');
  same(litFires(raid({}, {hearthSmothered: true}).arena.worldJob), [], 'a smothered hearth is not');
  same(litFires(raid({lastNight: {hearthLit: false}}).arena.worldJob), [], 'nor a hearth that came to the raid cold');
  same(litFires(raid().arena.worldJob, {hearthOut: true}), [], 'nor a hearth that was put out');
  same(litFires(jobState('story-night-1', {steps: [{id: 'light-gate', kind: 'night-1-lamp', hearth}]}).arena.worldJob), [],
    'a hearth whose state this file cannot read stays unheard');
  same(litFires(jobState('hot-delivery', {steps: [{id: 'carry', ember: {}, braziers: [hearth]}]}).arena.worldJob), [], 'a job that is not the story\'s has no fire sound');
  check(/hearthSmothered !== true && step\.lastNight\?\.hearthLit !== false/.test(source('src/world/scablands-map.js')),
    'the small map still reads the hearth as lit by the same rule');
  check(/kind: 'town-raid'/.test(source('src/world/jobs/town-raid.js')), 'the raid step still has its kind');

  const state = raid(), {story, loops, live} = rig();
  const listen = x => story.update(state, {listener: {...here, x}});
  listen(10 - 30);
  same(loops.length, 0, 'no fire is heard from 30 m');
  listen(10 - 24);
  same(live().map(voice => voice.id), ['story.fire.hearth'], 'it is heard from inside 25 m');
  same(loops[0].options.loop, true, 'as a loop');
  listen(10 - 30);
  same(live().length, 1, 'and holds until 32 m, so that it does not flutter at the edge');
  listen(10 - 33);
  same(live().length, 0, 'beyond 32 m it stops');
  listen(10 - 5);
  state.arena.worldJob.job.stepState.hearthSmothered = true;
  listen(10 - 5);
  same(live().length, 0, 'the fire stops the moment the hearth is smothered');
  state.arena.worldJob.job.stepState.hearthSmothered = false;
  listen(10 - 5);
  same(live().length, 1, 'and is heard again when it is relit');
  story.event({arenaTell: {id: 'long-cold-hearth-out', cue: 'story.hearth.out'}}, state);
  listen(10 - 5);
  same(live().length, 0, 'the hearth put out is not heard again that night');

  const braziers = [0, 20, 40].map((x, index) => ({id: 'brazier-' + index, position: {x, y: 0, z: 0}}));
  const road = jobState('story-night-1', {steps: [{id: 'carry', kind: 'night-1-drive', ember: {}, braziers}]}), carry = rig();
  carry.story.update(road, {listener: {...here, x: 12}});
  same(carry.live().map(voice => voice.position.x).sort((a, b) => a - b), [0, 20], `the nearest ${FIRE_RANGE.most} braziers of a carry are heard`);
  carry.story.update(road, {listener: {...here, x: 35}});
  same(carry.live().map(voice => voice.position.x).sort((a, b) => a - b), [20, 40], 'and the pair changes as the player moves along the road');
  road.arena.worldJob.job.steps[0] = {id: 'talk'};
  carry.story.update(road, {listener: {...here, x: 35}});
  same(carry.live().length, 0, 'when the step ends, its braziers stop');
  const gone = rig();
  gone.story.update(raid(), {listener: {...here, x: 8}});
  gone.story.update({arena: null}, {listener: here});
  same(gone.live().length, 0, 'leaving the job stops every loop');
}

// ---- The hooks in the game's sound code ---------------------------------------------------------------------------
{
  const audio = source('src/audio.js');
  check(audio.includes('this.storySound.cueFor(ev.arenaTell) || ev.arenaTell.cue'), 'a place\'s own sound is asked for before the borrowed one');
  check(audio.includes('this.storySound.update(st, environment);') && audio.includes('this.storySound.event(ev, state);'),
    'the game\'s sound code runs the story\'s sounds each frame and on each event');
  check(audio.includes('this.storySound.holdsMusic(st)'), 'and holds the race music for a story job');
  check(audio.includes('if (def.gap && this.mixer && !this.mixer.admit(id))'), 'a cue with a gap is asked of the mixer before it plays');
}
// The game's own event path, with the switch off and on: off, it plays exactly what it was asked for.
for (const flag of [false, true]) {
  const played = [], audio = new EngineAudio({flags: {enabled: name => flag && name === STORY_SWITCH}});
  audio.context = {state: 'running', currentTime: 1};
  audio.muted = false; audio.paused = false;
  audio._syncMixer = () => {};
  audio._spatialOutput = () => ({level: {}, space: {distance: 20, pan: 0, gain: 1}, disconnect() {}});
  audio._playCue = id => { played.push(id); return {}; };
  const state = jobState('story-night-5');
  audio.storySound.update(state, {});
  for (const cue of Object.keys(FURNACE_CUES)) audio.event({arenaTell: {id: FURNACE_ID, targetId: 'player', seconds: 0, cue, position: {x: 5, y: 0, z: 5}}}, state, null);
  audio.event({arenaTell: {id: 'furnace-stops', cue: 'story.furnace.doors', position: {x: 5, y: 0, z: 5}}}, state, null);
  audio.event({arenaResult: {result: {winnerId: 'player', reason: 'job-complete'}}}, state, null);
  same(played, flag
    ? ['story.night.begins.5', ...Object.values(FURNACE_CUES), 'story.furnace.doors', 'story.night.held']
    : [...Object.keys(FURNACE_CUES), 'story.furnace.doors'],
  flag ? 'with the switch on, the game plays the story\'s own sounds' : 'with the switch off, the game plays exactly what the scene asked for');
}

// The copies and the ledger's bell, from the state a job shows.
{
  const run = rig();
  same(run.story.voiceFor('world.brand.catch'), 'world.brand.catch', 'with no story job up, a shared cue is itself');
  const state = jobState('story-night-2');
  run.story.update(state, {listener: here});
  same(run.story.voiceFor('world.brand.catch'), 'story.brand.catch', 'in a story job, the story\'s copy plays');
  same(run.story.voiceFor('rider.won'), 'rider.won', 'a cue with no copy is itself');
  state.arena.worldJob.chapter.answer = 'watch';
  run.story.update(state, {listener: here});
  run.story.update(state, {listener: here});
  same(run.played.filter(id => id === 'story.ledger.bell'), ['story.ledger.bell'], 'the decision rings the ledger\'s bell once');
  const restored = rig();
  restored.story.update(jobState('story-day-4', {chapter: {rule: 'bank'}}), {listener: here});
  check(!restored.played.includes('story.ledger.bell'), 'a job that opens already decided does not ring');
  const open = rig();
  open.story.update(jobState('open-errand'), {listener: here});
  same(open.story.voiceFor('world.brand.catch'), 'world.brand.catch', 'a job that is not the story\'s keeps the shared cue');
  const off = rig({flag: false});
  off.story.update(jobState('story-night-2'), {listener: here});
  same(off.story.voiceFor('world.brand.catch'), 'world.brand.catch', 'with the switch off, nothing is swapped');
}

// Every story cue a job's rules name is in the bank: an unknown name would stop the game where it is played.
for (const file of ['src/world/jobs/night-1-rule.js', 'src/world/jobs/night-1.js', 'src/world/jobs/night-2.js',
  'src/world/jobs/night-5.js', 'src/world/jobs/night-5-last.js', 'src/world/jobs/town-raid-rule.js', 'src/world/jobs/day-4.js',
  'src/world/jobs/day-4-outing.js', 'src/arena/modes/world-job.js'])
  for (const [, id] of source(file).matchAll(/(?:cue:\s*|Cue\(duel, |cue\()'(story\.[a-z0-9.-]+)'/g))
    check(SOUND_BANK[id]?.flag === STORY_SWITCH, `${file} names ${id}, which the bank has behind the story's switch`);

console.log(`Story sound: ${checks} checks passed.`);
