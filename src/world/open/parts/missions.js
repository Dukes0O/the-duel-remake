import {MISSION_KINDS} from '../content/mission-kinds.js';
import {dropHold} from '../holds.js';
import {threadRule} from '../../../story/threads/thread-rule.js';
import {nameOf} from '../register.js';
import {applyEffects} from '../open-effects.js';

const kindOf = mission => Object.hasOwn(MISSION_KINDS, mission.kind) ? MISSION_KINDS[mission.kind] : null;

// Closing the arena discards the attempt. The thread's completed story effects are applied
// only on a named outcome, never by this cleanup, except that a mission already decided (a race whose rival is still
// pulling up past the line) keeps its named outcome, so a race won is paid when the player leaves (SALT-MILE-AND-TOLL).
export function abandonOpenMission(open) {
  const active = open?.parts.missions?.active;
  const journey = open?.parts.threads?.journey;
  if (!active && !journey) return open;
  let {world} = open;
  if (active && kindOf(active.mission)?.settled?.(active.state)) {
    const view = {openRoam: true, ...(open.partOfDay ? {partOfDay: open.partOfDay} : {})};
    const out = missionsPart.step(open.parts.missions, {world, view, events: [], leave: {to: 'closed'},
      seconds: open.seconds}, 0);
    for (const choice of out?.choices ?? []) world = applyEffects(world, choice).world;
  }
  const holds = dropHold(open.holds, active?.holder ?? journey.holder);
  const threads = {...open.parts.threads, mission: null};
  if (journey) {
    delete threads.dryPump;
    delete threads.journey;
  }
  return {...open, world, holds, parts: {...open.parts, threads, missions: {}}};
}

export const missionsPart = {
  id: 'missions',
  step(state, {world, view, events, leave, seconds}, dt) {
    let {active} = state;
    if (!active) {
      const start = events.find(event => event.type === 'threadMission');
      if (!start) return;
      const {id, holder, mission, route, thread, beat, keepHold, runAfterEnd, outcomeEnds} = start;
      if (leave) return {release: holder, events: [{type: 'threadMissionCancelled', id}]};
      const kind = kindOf(mission);
      // RAID-AND-RACE-SIGNALS: the kind is told whose storyline it belongs to, so its words can join that storyline's captions.
      const started = kind.begin(mission, route, {...view, missionThread: thread});
      active = {id, holder, mission, thread, beat, keepHold, runAfterEnd, outcomeEnds, state: started.state};
      return {state: {active}, requests: started.requests};
    }
    const {id, holder, mission} = active;
    const kind = kindOf(mission);
    const record = world.open.threads[active.thread];
    const current = kind.continues ? kind.continues(mission, record?.beat) : record?.beat === active.beat;
    const interrupted = (record?.end && !active.runAfterEnd) || !current || leave || !view.openRoam || view.missionLeaving ||
      (view.combatWrecking && !active.state.route?.road &&
        !['fight', 'rider-fight', 'outrun', 'escort', 'squeeze', 'gap'].includes(mission.kind) && !mission.rule?.wrecked && !mission.rule?.recovery);
    // SALT-MILE-AND-TOLL: a mission already decided (a race whose rival is still pulling up past the line) is settled with
    // its result when it is cut short, so a race won is always paid.
    const settled = interrupted && current && !(record?.end && !active.runAfterEnd) ? kind.settled?.(active.state) ?? null : null;
    const stopped = interrupted && !settled;
    const next = stopped ? {state: active.state} : settled ? {state: active.state, outcome: settled} :
      kind.step(mission, active.state, {...view, missionScrap: world.scrap}, dt, {record, world, seconds});
    if (next.events) next.events = next.events.map(event => ({...event, seconds}));
    if (!stopped && !next.outcome) return {...next, state: {active: {...active, state: next.state}}};
    // Apply the story result in the same tick as the mission finishes. A save
    // between this tick and the next must never replay a completed defence.
    const ending = !stopped && active.outcomeEnds && mission.outcomes?.[next.outcome];
    const rule = ending && threadRule({id: active.thread, ends: active.outcomeEnds}, {world, view, seconds}, record);
    const lines = ending ? (ending.lines ?? []).filter(row => rule.ask(row.when)).map((row, index) => ({
      type: 'say', lineId: id + '/' + next.outcome + '/' + index,
      text: (row.as ?? nameOf(row.speaker) ?? row.speaker) + ': ' + rule.line(row.words),
    })) : [];
    const consequences = ending ? [{id: id + '/result/' + next.outcome,
      effects: [...rule.effects(ending.effects), ...rule.move(ending.next)]}] : [];
    return {
      state: {}, ...(!active.keepHold ? {release: holder} : {}),
      choices: [...(next.choices ?? []), ...consequences],
      events: [...(next.events ?? []), ...(ending?.cue ? [{type: 'threadCue', id, cue: ending.cue}] : []), stopped ?
        {type: 'threadMissionCancelled', id} : {type: 'threadMissionOutcome', id, outcome: next.outcome, ...(next.result ? {result: next.result} : {}),
          ...(mission.kind === 'heist' && next.state.seen && mission.cue ? {alarmPlayed: true} : {})}],
      requests: [...(next.requests ?? []), ...kind.end(mission, next.state, view), ...lines],
    };
  },
};

export function inheritThreadMission(mission, parent) {
  if (!mission.partOf) return mission;
  if (mission.partOf !== parent?.id || parent.partOf) return null;
  const {kind, by, rule, enemy} = parent;
  return {...mission, kind: mission.kind ?? kind, by: mission.by ?? by,
    rule: {...rule, ...mission.rule}, enemy: mission.enemy ?? enemy};
}

export function prepareThreadMission(mission, place) {
  return kindOf(mission)?.prepare(mission, place) ?? null;
}
