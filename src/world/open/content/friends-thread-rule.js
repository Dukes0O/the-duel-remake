import {firstBeat, mark, threadMark, threadRule} from '../../../story/threads/thread-rule.js';
import {onFootWithinTalk} from '../foot-reach.js';
import {isHeld} from '../holds.js';
import {nameOf} from '../register.js';
import {prepareThreadMission} from '../parts/missions.js';

const pointOf = view => view.player?.position ?? view.player;
const DRIVEN_HINT = 'Say what you will do here, or drive to its place marked on the map.';
const inMode = (by, view) => by === 'foot' ? view.onFoot : by === 'car' ? !view.onFoot : true;

export function friendLines(id, rows, rule) {
  return (rows ?? []).filter(row => rule.ask(row.when)).map((row, index) => {
    const words = rule.line(row.words);
    return {type: 'say', lineId: id + '/' + index,
      text: (row.as ?? nameOf(row.speaker) ?? row.speaker) + ': ' + words};
  });
}

// A talk holds its beat's lines, so they are read in order at the player's pace and the last stays above the choices
// (TALK-READS-WHOLE). `as` names a speaker the register does not know.
export function talkLines(rows, rule) {
  return (rows ?? []).filter(row => rule.ask(row.when)).map(row => ({speaker: row.as ?? row.speaker, words: rule.line(row.words),
    ...(row.radio ? {radio: true} : {}), ...(row.low ? {low: true} : {})}));
}

// A radio talk that opens on its own while driving waits until the car is at or below this speed (SALT-MILE-AND-TOLL).
export const RADIO_ANSWER_MPH = 20;
export const RADIO_SLOW_WORDS = 'Slow down to answer the radio.';

// Every line a storyline says names it for the caption queue; the arrival's thoughts give way to its next line, so the
// sign's words do not stand under the first person's talk (OPEN-T-SALT-MILE round 2, src/story/caption-queue.js). A talk
// names its storyline too, so that a line calling the player over gives way when the talk opens; a call is not said when
// its talk opens at the same moment (TALK-READS-WHOLE).
export function friendsStep(config, ...rest) {
  const out = stepFriends(config, ...rest);
  if (out.requests.some(request => request.type === 'talk')) out.requests = out.requests.filter(request => !request.call);
  for (const request of out.requests) if (request.type === 'say' || request.type === 'talk') request.group = config.story.id;
  return out;
}

function stepFriends(config, context, record, previous, decision, observed, dt) {
  const {story} = config, {id} = story;
  const {world, view, holds, seconds, previousEvents} = context;
  const state = {...previous}, out = {state, choices: [], events: [], requests: []};
  if (!view.openRoam) return out;

  const beatId = record.beat;
  const beat = story.beats[beatId];
  const scene = config.scenes[beatId] ?? {};
  if (state.beat !== beatId) {
    state.beat = beatId;
    state.since = seconds;
    state.work = 0;
    state.offered = false;
    state.marked = '';
    state.waitNear = false;
    state.radioHint = false;
  }
  const placeAt = (place, cast) => config.place(place, world) ?? context.placeAt(place, cast);
  // A storyline that comes round again (a rematch) names each round, so that its beats are entered afresh.
  const visit = config.visit?.(world, record) ?? '';
  const rule = threadRule(story, {...context, placeAt}, record, {signSeen: observed, beatSeconds: {[beatId]: state.since}, visit});
  const once = (kind, key) => mark(threadMark(id, kind, key + visit));
  const put = (key, row, extra = []) => {
    out.choices.push({id: id + '/' + key, effects: [...extra, ...rule.effects(row.effects), ...rule.move(row.next)]});
  };
  const say = (key, rows) => out.requests.push(...friendLines(id + '/' + key, rows, rule));
  const cue = (key, sound, position) => {
    if (sound) out.events.push({type: 'threadCue', id: id + '/' + key, cue: sound, position});
  };
  const near = (place, within) => rule.ask({reach: place, within});
  const show = place => {
    const at = place && placeAt(place, record.cast);
    const key = at ? at.x + '/' + at.z : '';
    if (key !== state.marker) {
      if (at || state.marker) out.requests.push({type: 'marker', place: at ? {...at, radius: 3} : null});
      state.marker = key;
    }
  };
  const start = (mission, runAfterEnd = false) => {
    const route = prepareThreadMission(mission, place => placeAt(place, record.cast));
    if (!route) return;
    const holder = 'thread:' + id + '/' + beatId;
    out.mission = decision.activeMission = mission.id;
    out.hold = {holder, systems: mission.holds};
    out.events.push({type: 'threadMission', id: mission.id, thread: id, beat: beatId, holder, mission, route,
      outcomeEnds: story.ends, runAfterEnd});
    state.marker = null;
  };
  // A report is told once, whichever round of the storyline it was earned in.
  const report = () => {
    const told = key => world.ledger.marks.includes(threadMark(id, 'later', key));
    const row = decision.interact && !decision.activeMission && story.later?.find(row =>
      !told(row.id) && rule.ask(row.when) &&
      (row.lines?.every(line => line.radio) ? !view.onFoot : view.onFoot) &&
      near(config.reports[row.at] ?? row.at, 12));
    if (!row) return false;
    say('later/' + row.id, row.lines);
    put('later/' + row.id, row, [mark(threadMark(id, 'later', row.id))]);
    decision.interact = false;
    return true;
  };
  out.requests.push(...(config.stage?.(context, record, state, rule, decision) ?? []));
  const ended = record.end;
  if (ended) {
    show();
    const followUp = config.afterEnd?.(context, record, rule, state, decision, observed);
    if (followUp) {
      say('night/' + world.ledger.night, followUp.notice);
      out.choices.push(...(followUp.choices ?? []));
      if (followUp.mission) start(followUp.mission, true);
    }
    report();
    return out;
  }
  if (config.reportsBeforeEnd && report()) return out;
  if (!beat) return out;

  const opening = beatId === firstBeat(story);
  const ignored = [story.ignored].flat()[0];
  const expiry = config.expired?.(record, rule) ??
    (opening && !rule.has('entered', beatId) && world.ledger.night - record.began >= ignored.afterNights ? ignored : null);
  if (expiry && !decision.activeMission) {
    show();
    put('expired/' + beatId, expiry);
    return out;
  }
  const entered = rule.has('entered', beatId);
  const follow = config.follow?.[beatId];
  const staging = entered && follow ? follow.scene : scene;
  const mission = beat.mission ? (config.mission?.(beat.mission, context, record, rule, state) ?? beat.mission) :
    entered ? follow?.mission : null;
  const finished = mission && previousEvents.some(event =>
    event.id === mission.id && ['threadMissionCancelled', 'threadMissionOutcome'].includes(event.type));
  if (finished || decision.activeMission || isHeld(holds, 'signs')) return out;
  const staged = config.before?.(record, context, staging, rule, state, decision);
  // A storyline's own step keeps what its staging asked for this frame (LONG-HAUL-ESCORT-STAKES: the riders parked at
  // the axle bend are staged in the frame the paid minute begins).
  if (staged) return {...out, ...staged, requests: [...out.requests, ...(staged.requests ?? [])]};

  // A beat's line with `moment: 'wait'` is said only in the talk that offers its scene's wait.
  const beatLines = (beat.lines ?? []).filter(row => row.moment !== 'wait');
  if (entered || !opening) {
    show(staging.marker ?? staging.at);
    if (staging.waitTalk) offerWait(config, context, record, beat, staging, rule, state, decision, out);
    else if (staging.wait && near(staging.at, staging.within ?? 15) && decision.interact &&
        !rule.ask(beat.when)) {
      out.waitSeconds = staging.wait(view, rule);
      if (out.waitSeconds) decision.interact = false;
    }
  }
  if ((!entered || beat.mission) && (!rule.ask(beat.when) || staging.witness && !observed)) return out;
  const destinations = staging.destinations ?? {};
  const atDestination = row => destinations[row.id] && near(destinations[row.id].at, destinations[row.id].within) &&
    inMode(destinations[row.id].by, view);
  const visiting = entered && beat.choices?.find(row => rule.ask(row.when) && atDestination(row));
  if ((!opening || entered) && !visiting && (!inMode(staging.by, view) || staging.at && !near(staging.at, staging.within ?? 12))) return out;

  const point = pointOf(view);
  if (staging.minHeight !== undefined &&
      (!point || (point.y ?? 0) - (view.missionHeightAt?.(point.x, point.z) ?? 0) < staging.minHeight)) return out;
  if (mission && !inMode(mission.by, view)) return out;
  if (!entered) {
    config.onEntry?.(beatId, context, state);
    // A beat that ends in a talk keeps its lines for the talk, and only calls the player over with its first line.
    const talkStaging = follow ? follow.scene : scene;
    const talkAhead = !beat.mission && !beat.mend && !follow?.mission && (beat.choices ?? []).some(row =>
      rule.ask(row.when) && !talkStaging.destinations?.[row.id]);
    if (talkAhead) out.requests.push(...friendLines(id + '/' + beatId, beatLines, rule).slice(0, 1)
      .map(request => ({...request, call: true, givesWay: true})));
    else say(beatId, beatLines);
    (beat.thoughts ?? []).forEach((row, index) => {
      const thought = typeof row === 'string' ? {thought: row} : row;
      if (rule.ask(thought.when)) out.requests.push({type: 'say', lineId: id + '/' + beatId + '/thought/' + index,
        text: rule.line(thought.thought), ...(opening ? {givesWay: true} : {})});
    });
    if (beat.mend?.what) out.requests.push({type:'say',lineId:id+'/'+beatId+'/work',text:rule.line(beat.mend.what)});
    cue(beatId, beat.cue ?? (opening ? story.sign.cue : undefined), pointOf(view));
    put('enter/' + beatId, beat.choices?.length || beat.mission || beat.mend || follow ? {effects: beat.effects} : beat,
      [once('entered', beatId)]);
    if (opening && staging.at) show(staging.at);
    if (!beat.mission && !staging.automatic) return out;
  }
  if (mission) {
    start(mission);
    return out;
  }

  if (beat.mend) {
    state.work = view.interact || view.wrench ? state.work + dt : 0;
    if (state.work + 1e-9 >= beat.mend.wrenchSeconds) {
      cue(beat.mend.id, beat.mend.cue, pointOf(view));
      put('mend/' + beatId, {...beat.mend, next: beat.next});
    }
    return out;
  }
  const sceneId = id + '/' + beatId + '/decision';
  const available = (beat.choices ?? []).filter(row => rule.ask(row.when));
  const spoken = available.filter(row => !destinations[row.id]);
  const driven = available.filter(row => destinations[row.id]);
  // The map marks each place a choice open now is made at, by name, and marks again when that changes
  // (ROADBLOCK-PLAN-AND-GAP: the Ring is marked only once Gasket offers the spikes).
  const marked = driven.map(row => row.id).join(',');
  if (staging.identifyDestinations && marked !== state.marked) {
    out.requests.push({type:'missionDestinations', id:sceneId, places:driven.map(row => ({id: row.id,
      name: destinations[row.id].name, ...placeAt(destinations[row.id].at, record.cast)}))});
    state.marked = marked;
  }
  // A talk lists the driven choices as well as the spoken ones, and saying one chooses it as driving there does, so
  // no talk offers only the choice that gives up (ROADBLOCK-PLAN-AND-GAP).
  const accepted = visiting ?? available.find(row => view.jobEvents?.some(
    event => event.type === 'talkChoice' && event.id === sceneId + '/' + row.id));
  if (accepted) {
    say('choice/' + accepted.id, accepted.lines);
    // RAID-AND-RACE-SIGNALS: a choice that starts a mission is followed at once by the mission's own words (a race's
    // count), so its thought gives way to the storyline's next line instead of standing over them.
    if (accepted.thought) out.requests.push({type: 'say', lineId: id + '/choice/' + accepted.id + '/thought',
      text: rule.line(accepted.thought), ...(story.beats[accepted.next]?.mission ? {givesWay: true} : {})});
    cue('choice/' + accepted.id, accepted.cue, pointOf(view));
    put('choice/' + accepted.id, accepted, [once('chose', accepted.id)]);
    if (staging.identifyDestinations) out.requests.push({type:'missionDestinations', id:sceneId, places:[]});
    out.requests.push(...(config.afterChoice?.(beatId, accepted, context, rule) ?? []));
    show();
  } else if (spoken.length && (decision.interact || staging.automatic && !state.offered)) {
    const at = staging.talkAt && placeAt(staging.talkAt, record.cast);
    if (at && !onFootWithinTalk(view, at, staging.talkWithin, staging.speaker)) return out;
    // SALT-MILE-AND-TOLL: a radio talk that opens on its own while driving waits until the car is slow enough to
    // answer, and says so once (the night mail's radio talk opened at 97 mph).
    if (staging.radio && staging.automatic && !view.onFoot && Math.abs(view.carSpeedMph ?? 0) > RADIO_ANSWER_MPH) {
      if (!state.radioHint) out.requests.push({type: 'say', lineId: id + '/' + beatId + '/slow-to-answer', text: RADIO_SLOW_WORDS});
      state.radioHint = true;
      return out;
    }
    decision.interact = false;
    state.offered = true;
    const lines = talkLines(beatLines, rule);
    // The talk stays open over the reach it was opened from (TALK-READS-WHOLE).
    out.requests.push({type: 'talk', threadPriority: true, id: sceneId, speaker: staging.speaker ?? 'you',
      ...(staging.radio ? {radio: true} : {}), ...(at && {at}), within: at ? staging.talkWithin : staging.within ?? 12,
      scene: {id: sceneId, ...(lines.length ? {lines} : {}),
        ...(driven.length ? {choiceHint: DRIVEN_HINT} : {}),
        choices: available.map(row => ({id: sceneId + '/' + row.id, words: row.words, detail: row.plain}))}});
  }
  return out;
}

// A wait offered in words (ASH-WAGON-FIXES): where a scene waits for a later part of the day, the person there says why
// nothing happens yet, and a talk offers to wait. Choosing it moves the clock on, as the use key does at a scene without
// words. The talk is offered each time the player comes into reach on foot, and again on the use key.
function offerWait(config, context, record, beat, staging, rule, state, decision, out) {
  const {view} = context, talk = staging.waitTalk, waitId = config.story.id + '/' + record.beat + '/wait';
  const at = config.place(staging.at, context.world) ?? context.placeAt(staging.at, record.cast);
  const seconds = !rule.ask(beat.when) && staging.wait(view, rule);
  const inReach = !!seconds && !!at && onFootWithinTalk(view, at, talk.within, staging.speaker);
  if (seconds && view.jobEvents?.some(event => event.type === 'talkChoice' && event.id === waitId + '/yes')) {
    out.waitSeconds = seconds;
  } else if (inReach && (!state.waitNear || decision.interact)) {
    decision.interact = false;
    const lines = talkLines((beat.lines ?? []).filter(row => row.moment === 'wait'), rule);
    out.requests.push({type: 'talk', threadPriority: true, id: waitId, speaker: staging.speaker ?? 'you', at,
      within: talk.within, scene: {id: waitId, ...(lines.length ? {lines} : {}),
        choices: [{id: waitId + '/yes', words: talk.words, ...(talk.plain ? {detail: talk.plain} : {})}]}});
  }
  state.waitNear = inReach;
}
