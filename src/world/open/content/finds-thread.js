// The finds use authored beats and the open land's talk and mission adapters.
import {distanceBetween} from '../../../story/threads/cast.js';
import {firstBeat, mark, threadMark, threadRule} from '../../../story/threads/thread-rule.js';
import {isHeld, USUAL_HOLDS} from '../holds.js';
import {nameOf} from '../register.js';
import {prepareThreadMission} from '../parts/missions.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {witnessSign} from '../../../story/threads/signs.js';
import {sitePosition} from '../site-rule.js';
import {expiryTarget, findExpiry, findVisit} from './finds-threads.js';
import {talkLines} from './friends-thread-rule.js';

// How near the player stands to a find's speaker to talk; the talk stays open a metre beyond it (TALK-READS-WHOLE).
const FIND_TALK_REACH = 3;

// The threads part's one call for a find: it watches the sign, scopes the find's own names, and steps it.
export function stepFind(config, context, record, decision, signs, seen, dt) {
  const {story} = config, {world, view} = context;
  // A find whose sign is seen in its own way (the dog runs beside the car) brings its own witness.
  const entry = signs.find(sign => sign.id === story.id);
  const sight = record.beat === firstBeat(story) && (entry && config.witness ? config.witness(entry, view, seen ?? 0, dt) :
    witnessSign(entry, view, seen ?? 0, dt));
  const position = site => sitePosition(site, world.open.landSeed);
  const scoped = {...context, placeAt: (at, cast) => config.stepPlace?.(at, view ?? {}, position) ?? context.placeAt(at, cast)};
  return {...findsStep(config, scoped, record, decision, sight?.witnessed ?? false), seen: sight?.seconds};
}

export function findsStep(config, context, record, decision, witnessed) {
  const {story} = config;
  const {world, view, holds, previousEvents} = context;
  const {beat: id, cast} = record;
  const beat = story.beats[id];
  const out = {choices: [], events: [], requests: []};
  if (!view.openRoam || !beat && !record.end) return out;
  const here = view.player?.position ?? view.player;
  const rule = threadRule(story, context, record, {signSeen: witnessed});
  const place = at => context.placeAt(at, cast);
  const visitKey = findVisit(story, world, id);
  const entryKey = threadMark(story.id, 'entered', visitKey);
  const entered = world.ledger.marks.includes(entryKey);
  const choose = (key, effects) => out.choices.push({id: story.id + '/' + key, effects});
  const move = (key, row, extra = []) => choose(key, [...extra, ...rule.effects(row.effects), ...rule.move(row.next)]);
  const cue = (key, sound) => {
    if (sound) out.events.push({type: 'threadCue', id: story.id + '/' + key, cue: sound, position: here});
  };
  const say = (key, words) => out.requests.push({type: 'say', lineId: story.id + '/' + key, text: rule.line(words)});
  const lines = (key, rows = []) => rows.forEach((row, i) => {
    if (!rule.ask(row.when)) return;
    say(key + '/' + i, (row.as ?? nameOf(row.speaker) ?? (row.speaker === 'you' ? 'You' : row.speaker)) + ': ' + row.words);
    cue(key + '/' + i, row.cue);
  });
  const thought = (key, row) => {
    const text = typeof row === 'string' ? row : row?.thought;
    if (text && rule.ask(row.when)) say(key, text);
  };

  if (record.end) {
    if (!view.onFoot) return out;
    const later = story.later?.find(row => {
      const at = config.laterAt?.[row.id] ?? row.at;
      const speaker = view.people?.find(person => person.id === row.by)?.position;
      const anchor = at && place(at);
      // Somebody who leaves the land speaks a later line only while still there.
      if (config.hereOnly?.includes(row.by) && !speaker) return false;
      return rule.ask(row.when) && !rule.has('later', row.id) && anchor &&
        distanceBetween(here, speaker ?? anchor) <= 2.5 && distanceBetween(here, anchor) <= 65;
    });
    if (!later) return out;
    const key = story.id + '/later/' + later.id;
    if (view.jobEvents?.some(event => event.type === 'talkChoice' && event.scene === key && event.id === key))
      choose('later/' + later.id, [mark(threadMark(story.id, 'later', later.id)), ...rule.effects(later.effects)]);
    else if (decision.interact) {
      decision.interact = false;
      out.requests.push({type: 'talk', id: key, speaker: later.by, threadPriority: true,
        scene: {id: key, lines: later.lines.filter(row => rule.ask(row.when)), choices: [{id: key, words: 'I hear you.'}]}});
      later.lines.filter(row => rule.ask(row.when)).forEach((row, i) => cue('later/' + later.id + '/' + i, row.cue));
    }
    return out;
  }

  const opening = id === firstBeat(story);
  if (opening && world.ledger.night - record.began >= story.ignored.afterNights) {
    move('ignored', story.ignored);
    return out;
  }
  const expiry = findExpiry(story, world, record);
  if (expiry) {
    out.choices.push(expiry);
    return out;
  }
  const ready = rule.ask(beat.when) && (!config.onFoot?.includes(id) || view.onFoot);
  const mission = beat.mission;
  if (mission) {
    const holder = 'thread:' + story.id + '/' + id;
    const finished = previousEvents.find(event => event.id === mission.id &&
      ['threadMissionOutcome', 'threadMissionCancelled'].includes(event.type));
    if (finished) {
      out.mission = decision.activeMission = null;
      out.release = holder;
      const outcome = mission.outcomes[finished.outcome];
      if (outcome && rule.ask(outcome.when)) {
        lines('outcome/' + visitKey, outcome.lines);
        cue('outcome/' + visitKey, outcome.cue);
        move('mission/' + visitKey + '/' + finished.outcome, outcome);
        out.requests.push(...(config.missionEnd?.(mission, finished.outcome, context, place) ?? []));
      }
      return out;
    }
    if (decision.activeMission === mission.id) {
      out.requests.push(...(config.missionRequests?.(mission, context, place) ?? []));
      return out;
    }
    if (!ready || decision.activeMission || decision.journey || view.combatWrecking || view.missionLeaving ||
        !!view.onFoot !== (mission.by === 'foot') ||
        mission.outing && view.outingAvailable === false) return out;
    const authored = config.mission?.(mission, beat) ?? mission;
    const route = prepareThreadMission(authored, place);
    if (!route) return out;
    const systems = mission.holds ?? USUAL_HOLDS;
    if (systems.length) out.hold = {holder, systems};
    out.mission = decision.activeMission = mission.id;
    out.events.push({type: 'threadMission', id: mission.id, thread: story.id, beat: id, holder, mission: authored, route});
    cue('start/' + visitKey, mission.cue);
    lines('mission/' + visitKey, mission.lines?.filter(line => !line.moment));
    mission.thoughts?.forEach((row, i) => thought('mission/' + visitKey + '/thought/' + i, row));
    return out;
  }

  // A beat told only over the radio, with nothing to choose, waits for the car and its radio set, and is entered when
  // the player answers the call.
  const radio = !entered && ready && beat.lines?.length && beat.lines.every(row => row.radio) && !beat.choices?.length;
  if (radio) {
    const call = story.id + '/' + visitKey + '/radio';
    const answered = view.jobEvents?.some(event => event.type === 'talkChoice' && event.scene === call);
    if (!answered) {
      const skipped = view.jobEvents?.some(event => event.type === 'openTalkSkipped' && event.scene === call);
      if (!view.onFoot && !skipped && !decision.activeMission && !view.missionLeaving && !isHeld(holds, 'signs')) {
        const heard = beat.lines.filter(row => rule.ask(row.when));
        out.requests.push({type: 'talk', id: call, speaker: heard[0]?.speaker, radio: true, threadPriority: true,
          scene: {id: call, lines: heard.map(row => ({...row, words: rule.line(row.words)})),
            choices: [{id: call, words: 'I hear you.'}]}});
        heard.forEach((row, i) => cue('radio/' + visitKey + '/' + i, row.cue));
      }
      return out;
    }
  }
  if (!entered && ready) {
    const entry = [mark(entryKey)];
    cue('entered/' + visitKey, beat.cue ?? (opening ? story.sign.cue : undefined));
    // A beat that ends in a talk keeps its lines for the talk and calls the player over with its first line; the call
    // gives way when the talk opens (TALK-READS-WHOLE).
    const talkAhead = config.talkAt?.[id] && beat.choices?.some(row => row.by !== 'go' && rule.ask(row.when));
    if (talkAhead) {
      const first = beat.lines?.find(row => rule.ask(row.when));
      if (first) {
        lines('entered/' + visitKey, [first]);
        Object.assign(out.requests.at(-1), {group: story.id, givesWay: true});
      }
    } else if (!radio) lines('entered/' + visitKey, beat.lines);
    beat.thoughts?.forEach((row, i) => thought('entered/' + visitKey + '/thought/' + i, row));
    // An expiry already wrote this beat's effects when it happened.
    move('entered/' + visitKey, expiryTarget(story, id) ? {...beat, effects: []} : beat, entry);
    if (!beat.choices?.length) return out;
  } else if (!entered) return out;

  // A road choice can be completed after leaving the place where the player heard it.
  const options = beat.choices?.filter(row => rule.ask(row.when)) ?? [];
  const sceneId = story.id + '/' + id + '/decision';
  const event = view.jobEvents?.find(event => event.type === 'talkChoice' && event.scene === sceneId);
  const chosen = options.find(row => row.by === 'go' ? !view.onFoot && row.when :
    ready && event?.id === sceneId + '/' + row.id);
  if (chosen) {
    move('choice/' + visitKey + '/' + chosen.id, chosen, [mark(threadMark(story.id, 'chose', chosen.id))]);
    cue('choice/' + visitKey, chosen.cue);
    thought('choice/' + visitKey, chosen.thought);
    lines('choice/' + visitKey, chosen.lines);
    return out;
  }
  const spoken = options.filter(row => row.by !== 'go');
  const target = config.talkAt?.[id];
  if (ready && target && view.onFoot && decision.interact && spoken.length) {
    const speaker = typeof target === 'string' ? target : target.by;
    const point = typeof target === 'string' ? null : place(target.at);
    const actual = view.people?.find(row => row.id === speaker)?.position ?? point;
    if (distanceBetween(here, actual) <= FIND_TALK_REACH) {
      decision.interact = false;
      const heard = talkLines(beat.lines, rule);
      out.requests.push({type: 'talk', id: sceneId, speaker, position: point ? {
        ...point, y: scablandsSurfaceHeightAt(point.x, point.z),
      } : undefined, anchorPosition: !!point, threadPriority: true, within: FIND_TALK_REACH, group: story.id,
      scene: {id: sceneId, ...(heard.length ? {lines: heard} : {}),
        choices: spoken.map(row => ({id: sceneId + '/' + row.id, words: row.words, detail: row.plain}))}});
    }
  }
  return out;
}
