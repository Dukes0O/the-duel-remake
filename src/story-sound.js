// SOUND-CUE-SHEET part 4 (docs/audio/cue-sheet.md, sections 3.2, 3.3 and 3.9): the story's sounds that no scene asks
// for by name. A scene file plays a cue where its own event fires; this file reads what the story's state already
// shows (which job is up, which step, how the night ended, where the furnace is, which fires are lit) and plays the
// start and the end of each night, midnight, the endings, the furnace and the fires from that. It edits no scene and
// asks none to change. All of it is behind the story's own switch: with `story-choices` off, nothing here plays.
export const STORY_SWITCH = 'story-choices';
export const FURNACE_ID = 'old-smoke-furnace';
// The furnace's fight asks for five borrowed sounds (BATTLE_CUES in src/arena/modes/world-job.js). Its own are these.
export const FURNACE_CUES = Object.freeze({
  'arena.tell': 'story.furnace.stoke', 'gate.latch': 'story.furnace.door-open', 'vehicle.landing': 'story.furnace.door-slam',
  'combat.hit-confirm': 'story.furnace.hit', 'weapon.flame.start': 'story.furnace.cinders',
});
// Sounds a story job shares with the rest of the game play as the story's own copy while the job is up, so that each
// takes the level of its seat (cue sheet, section 3.4) and the shared cue stays as it was.
export const STORY_VOICES = Object.freeze({
  'night.one.grey': 'story.ember.lost', 'world.ember.spark': 'story.ember.jolt', 'world.ember.scoop': 'story.ember.scoop',
  'world.brand.catch': 'story.brand.catch', 'world.brand.out': 'story.brand.out', 'night.lamp.gutter': 'story.lamp.gutter',
  'night.one.lamp': 'story.lamp.arrive', 'night.ash-man.down': 'story.ash-man.down', 'world.ash.throw': 'story.ash.throw',
  'luck.kind': 'story.luck.kind', 'luck.unkind': 'story.luck.unkind', 'story.ledger.open': 'story.ledger.page',
  'story.ledger.choose': 'story.ledger.mark', 'story.journal.note': 'story.journal.kept',
  'story.store.robbed': 'story.store.emptied', 'story.tower.raised': 'story.tower.up',
  'story.rule.shouted': 'story.rule.called', 'story.lights.far': 'story.lights.coming',
  'world.town.wake': 'story.town.wake', 'world.forge.catch': 'story.forge.catch',
  'world.bellows.load': 'story.bellows.load', 'world.bess.leak': 'story.bess.leak', 'world.bess.plug': 'story.bess.plug',
  'world.gas.flash': 'story.gas.flash', 'world.bridge.ash': 'story.bridge.ash',
  'world.ashmen.horn': 'story.riders.horn', 'world.furnace.horn': 'story.bess.horn',
  'world.tintown.gate': 'story.gate.west',
});
// What the story's state shows once a day's or a night's main decision is made: the bell of the ledger rings once.
const DECIDED = Object.freeze({'story-night-2': 'answer', 'story-day-3': 'route', 'story-day-4': 'rule',
  'story-night-5': 'gateAnswer'});

// The bell tolls once for each night. Day 3 and Day 4 open on the forge's iron instead.
const NIGHTS = Object.freeze({'story-night-1': 1, 'story-night-2': 2, 'story-night-5': 5});
const DAYS = Object.freeze(['story-day-3', 'story-day-4']);
// chooseLastNightEnding (src/world/jobs/night-5-last-rule.js) names the ending; its picture opens on one of two steps.
const ENDINGS = Object.freeze({friends: 'story.ending.friends', alone: 'story.ending.alone', 'shared-fire': 'story.ending.shared',
  'cold-town': 'story.ending.cold-town', 'cold-night': 'story.ending.cold-night'});
const ENDING_STEPS = Object.freeze(['last-dawn', 'last-picture']);
// A fire is heard from 25 m, and until 32 m once it has started, so that it does not flutter at the edge. The nearest
// two lit fires are heard.
export const FIRE_RANGE = Object.freeze({starts: 25, stops: 32, most: 2});
const ROLL_SECONDS = 4;

const worldJobOf = state => state?.arena?.mode === 'world-job' ? state.arena.worldJob ?? null : null;
const isStory = worldJob => String(worldJob?.definition?.id ?? '').startsWith('story-');
const currentStep = worldJob => worldJob?.job?.steps?.[worldJob.job.stepIndex] ?? null;

// The fires that are lit now, from what the current step shows. A fire is listed only where the step itself says it is
// lit: the hearth in a town raid (the small map's own rule, src/world/scablands-map.js), and the braziers of a carry
// along the road. A fire whose state this file cannot read stays unheard: a fire that sounds after it is out would
// take away the one thing the sound is for.
export function litFires(worldJob, {hearthOut = false} = {}) {
  const job = worldJob?.job, step = currentStep(worldJob), fires = [];
  if (!step || !isStory(worldJob)) return fires;
  if (step.kind === 'town-raid' && step.hearth?.position && !hearthOut && job.stepState?.hearthSmothered !== true &&
      step.lastNight?.hearthLit !== false) fires.push({id: 'hearth', position: step.hearth.position});
  if (step.ember && Array.isArray(step.braziers))
    for (const [index, brazier] of step.braziers.entries())
      if (brazier?.position) fires.push({id: brazier.id ?? 'brazier-' + index, position: brazier.position});
  return fires;
}

// The furnace's roll, as samples for a loop of four seconds: two low notes a little apart, so that they beat as iron
// wheels do, and a low rumble. Every part fits the loop a whole number of times, so the loop has no join to hear.
export function furnaceRollSamples(rate) {
  const length = Math.round(rate * ROLL_SECONDS), samples = new Float32Array(length);
  const parts = [[55, .5, 0], [56.5, .5, 1.1], [110, .3, .4], [113, .26, 2.2], [165, .16, 1.7], [169.5, .12, .3]];
  let seed = 4127;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let frequency = 70; frequency <= 420; frequency += 5.75) parts.push([frequency, 3.2 / frequency, random() * Math.PI * 2]);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    let value = 0;
    for (const [frequency, level, phase] of parts) value += level * Math.sin(2 * Math.PI * frequency * t + phase);
    samples[i] = value * (1 + .25 * Math.sin(2 * Math.PI * .5 * t));
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  for (let i = 0; i < length; i++) samples[i] *= .5 / peak;
  return samples;
}

export function createStorySound(audio) {
  let seen = null, stepId = null, resultHeard = false, hearthOut = false, furnaceDead = null, furnaceAt = null, rollUntil = 0, decided = false;
  let rollBuffer = null, roll = null;
  const fires = new Map();
  const on = () => audio.flags.enabled(STORY_SWITCH);
  const play = (id, position, state, course) => {
    if (!position) return audio._playCue(id);
    const output = audio._spatialOutput({hitPosition: position, combatHit: true}, state, course);
    return audio._playCue(id, {destination: output.level, onEnd: output.disconnect});
  };
  const stopLoops = () => {
    for (const voice of fires.values()) voice.stop();
    fires.clear();
    roll?.stop();
    roll = null;
  };
  const loop = (id, buffer, position, listener, fade, ended) => {
    let voice = null;
    voice = audio.mixer?.playMoving(id, buffer, position, listener, {loop: true, fadeIn: fade, fadeOut: fade, onEnded: () => ended(voice)}) ?? null;
    return voice;
  };

  const updateFurnace = (worldJob, st, environment, t) => {
    const actor = worldJob?.actors?.find(item => item.id === FURNACE_ID) ?? null;
    const dead = worldJob?.furnaceDied === true || actor?.furnace?.dead === true;
    if (furnaceDead === false && dead) play('story.furnace.dead', actor?.position ?? furnaceAt, st, environment.course);
    furnaceDead = worldJob ? dead : null;
    if (actor && !dead) {
      const {x, y, z} = actor.position;
      if (furnaceAt && !st.paused && Math.hypot(x - furnaceAt.x, z - furnaceAt.z) > .002) rollUntil = t + .5;
      furnaceAt = {x, y, z};
    } else rollUntil = 0;
    const listener = environment.listener;
    if (actor && listener && t < rollUntil) {
      if (!roll) {
        rollBuffer ??= (() => {
          const rate = audio.context.sampleRate, buffer = audio.context.createBuffer(1, Math.round(rate * ROLL_SECONDS), rate);
          buffer.getChannelData(0).set(furnaceRollSamples(rate));
          return buffer;
        })();
        roll = loop('story.furnace.roll', rollBuffer, furnaceAt, listener, .6, voice => { if (roll === voice) roll = null; });
      }
      roll?.update(furnaceAt, listener);
    } else if (roll) {
      roll.stop();
      roll = null;
    }
  };

  const updateFires = (worldJob, environment) => {
    const listener = environment.listener, buffer = listener ? audio._cueBuffer('story.fire.hearth') : null;
    const near = [];
    if (buffer)
      for (const fire of litFires(worldJob, {hearthOut})) {
        const position = {x: fire.position.x, y: fire.position.y ?? listener.y, z: fire.position.z};
        const distance = Math.hypot(position.x - listener.x, position.z - listener.z);
        if (distance <= (fires.has(fire.id) ? FIRE_RANGE.stops : FIRE_RANGE.starts)) near.push({id: fire.id, position, distance});
      }
    near.sort((a, b) => a.distance - b.distance);
    const heard = new Map(near.slice(0, FIRE_RANGE.most).map(fire => [fire.id, fire]));
    for (const [id, voice] of fires)
      if (!heard.has(id)) {
        voice.stop();
        fires.delete(id);
      }
    for (const [id, fire] of heard) {
      if (!fires.has(id)) {
        const voice = loop('story.fire.hearth', buffer, fire.position, listener, .8, ended => { if (fires.get(id) === ended) fires.delete(id); });
        if (voice) fires.set(id, voice);
      }
      fires.get(id)?.update(fire.position, listener);
    }
  };

  return {
    // The cue the furnace's own event plays, or null to leave the asked cue as it is.
    cueFor(tell) {
      return on() && tell?.id === FURNACE_ID ? FURNACE_CUES[tell.cue ?? 'arena.tell'] ?? null : null;
    },
    // The cue a story job plays in place of a shared one.
    voiceFor(id) {
      return on() && isStory(seen) ? STORY_VOICES[id] ?? id : id;
    },
    // The race music stops for the length of a story job and its result.
    holdsMusic(state) {
      return on() && isStory(worldJobOf(state));
    },
    event(ev, state) {
      if (!on() || !ev) return;
      const worldJob = worldJobOf(state);
      if (ev.arenaTell?.cue === 'story.hearth.out') hearthOut = true;
      // An ending has its own phrase, and a townsperson run down has its own turn at this moment already.
      if (ev.arenaResult && isStory(worldJob) && worldJob === seen && !resultHeard) {
        resultHeard = true;
        const {winnerId, reason} = ev.arenaResult.result ?? {};
        if (winnerId === 'player') audio._playCue('story.night.held');
        else if (reason !== 'people-harm-failed') audio._playCue('story.night.lost');
      }
    },
    update(st, environment = {}) {
      if (!on()) {
        if (seen) this.clear();
        return;
      }
      const worldJob = worldJobOf(st), story = isStory(worldJob), t = audio.context.currentTime;
      if (worldJob !== seen) {
        this.clear();
        seen = worldJob;
        const id = worldJob?.definition?.id;
        if (NIGHTS[id]) audio._playCue('story.night.begins.' + NIGHTS[id]);
        else if (DAYS.includes(id)) audio._playCue('story.day.begins');
        // A job restored after its decision does not ring for it again.
        decided = Boolean(worldJob?.chapter?.[DECIDED[id]]);
      }
      if (story && !decided && worldJob.chapter?.[DECIDED[worldJob.definition.id]]) {
        decided = true;
        audio._playCue('story.ledger.bell');
      }
      const step = story ? currentStep(worldJob)?.id ?? null : null;
      if (step !== stepId) {
        stepId = step;
        if (worldJob.definition.id === 'story-night-5' && step === 'midnight') audio._playCue('story.midnight');
      }
      if (story && !resultHeard && ENDING_STEPS.includes(step)) {
        const ending = ENDINGS[worldJob.chapter?.lastNight?.ending];
        if (ending) {
          resultHeard = true;
          audio._playCue(ending);
        }
      }
      updateFurnace(worldJob, st, environment, t);
      updateFires(worldJob, environment);
    },
    clear() {
      stopLoops();
      seen = null; stepId = null; resultHeard = false; hearthOut = false; furnaceDead = null; furnaceAt = null; rollUntil = 0;
      decided = false;
    },
  };
}
