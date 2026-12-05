// The finds use authored beats and the open land's talk and mission adapters.
import {distanceBetween} from '../../../story/threads/cast.js';
import {firstBeat, mark, threadMark, threadRule} from '../../../story/threads/thread-rule.js';
import {isHeld, USUAL_HOLDS} from '../holds.js';
import {nameOf} from '../register.js';
import {prepareThreadMission} from '../parts/missions.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

export function findsStep(story, config, context, record, decision, witnessed) {
  const {world, view, previousEvents} = context;
  const {beat: id, cast} = record;
  const beat = story.beats[id];
  const out = {choices: [], events: [], requests: []};
  if (!view.openRoam || !beat && !record.end) return out;
  const here = view.player?.position ?? view.player;
  const rule = threadRule(story, context, record, {signSeen: witnessed});
  const place = at => context.placeAt(at, cast);
  // The journal position distinguishes retries of the same beat, even on the same night.
  const visit = world.open.journal.findLastIndex(change => change.type === 'thread' && change.key === story.id);
  const visitKey = id + '/' + Math.max(0, visit);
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
  const expiry = beat.notes?.expiry;
  if (expiry && rule.ask(expiry.when)) {
    move('expiry/' + visitKey, {next: expiry.to});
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

  if (!entered && ready) {
    const entry = [mark(entryKey)];
    cue('entered/' + visitKey, beat.cue ?? (opening ? story.sign.cue : undefined));
    lines('entered/' + visitKey, beat.lines);
    beat.thoughts?.forEach((row, i) => thought('entered/' + visitKey + '/thought/' + i, row));
    move('entered/' + visitKey, beat, entry);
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
    if (distanceBetween(here, actual) <= 3) {
      decision.interact = false;
      out.requests.push({type: 'talk', id: sceneId, speaker, position: point ? {
        ...point, y: scablandsSurfaceHeightAt(point.x, point.z),
      } : undefined, anchorPosition: !!point, threadPriority: true, scene: {id: sceneId,
        choices: spoken.map(row => ({id: sceneId + '/' + row.id, words: row.words, detail: row.plain}))}});
    }
  }
  return out;
}
