import {NIGHT_2_SITES} from '../../jobs/night-2-sites.js';
import {hearthTalk, learnerTalk, morningLine, mossTalk, routineOffer, ROUTINE_CUES,
  shortStoreLine} from '../../../story/scenes/routine-offer.js';
import {GAS_ROUTINE, learnerOf} from '../content/routines.js';
import {answerRoutine, mayOfferRoutine, morningDelivery, routineFor, setRoutineRunning, shortAfterLoss,
  showRoutineOffer, takeHandRun} from '../routine-run-rule.js';
import {isHeld} from '../holds.js';
import {favoursOf} from '../open-record.js';
import {chapterForNight} from '../../../story/chapters.js';
import {stepMesaRadio} from '../../jobs/day-3-mesa.js';
import {EXILE_CAMP, tinTownChapterUsesGate} from '../../tin-town-exile-places.js';
import {tinTownGateShut} from '../tin-town-exile.js';

const prefix = 'open/routine/';
const range = 2.5;
const near = (a, b) => a && b && Math.hypot(a.x - b.x, a.z - b.z) <= range;
const request = (kind, speaker, scene) => ({
  type: 'talk', id: prefix + kind, speaker, scene, asked: [], ...(['bank', 'offer', 'morning', 'short'].includes(kind) ? {at: NIGHT_2_SITES.hearthFront.position} : {}),
});
const simple = line => ({lines: [line], choices: [], autoAdvance: true});

export const routinesPart = {
  id: 'routines',
  step(previous, {world, view, holds, leave, seconds}) {
    if (!view.openRoam || view.dayClock !== true || leave) return;
    const state = {...previous, held: !!view.interact};
    const requests = [], choices = [], events = [];
    const {partOfDay, jobEvents = [], people = []} = view;
    const feet = view.onFoot ? view.fighter?.position : null;
    const exile = tinTownGateShut(world.open, view.featureFlags);
    const hearth = exile ? EXILE_CAMP.fire : NIGHT_2_SITES.hearthFront.position;
    const atHearth = near(feet, hearth);
    const evening = partOfDay === 'dusk' || partOfDay === 'dark';
    const current = chapterForNight(world.ledger, view.featureFlags, true);
    const chapter = current && !current.finished ? current.chapter : null;
    const interact = feet && state.held && !previous.held;
    const record = routineFor(world), person = learnerOf(GAS_ROUTINE, record.learner);
    const canRun = world.routineRoads?.length && record.deliveredNight !== world.ledger.night &&
      (view.outingAvailable || record.handNight === world.ledger.night);

    const change = (id, after, effects = []) => {
      const updated = routineFor(after);
      if (after !== world) choices.push({id: prefix + id, effects: [
        {type: 'routine', id: GAS_ROUTINE.id, record: updated}, ...effects,
      ]});
    };
    const talk = (kind, speaker, scene) => {
      state.talk = prefix + kind;
      const prompt = request(kind, speaker, scene);
      if (exile && kind === 'bank') Object.assign(prompt, {at: hearth, position: hearth, anchorPosition: true});
      requests.push(prompt);
      events.push({type: 'routineInteraction'});
    };

    if (state.talk) {
      if (jobEvents.some(event => event.type === 'openTalkSkipped' && event.scene === state.talk)) {
        if (state.talk === prefix + 'offer') state.offerThisVisit = false;
        if (state.talk === prefix + 'morning') state.morning = false;
        if (state.talk === prefix + 'short') state.short = false;
        state.talk = null;
        return {state};
      }
      const outcome = jobEvents.find(event => event.type === 'talkChoice' && event.scene === state.talk);
      const closed = jobEvents.some(event => event.type === 'openTalkClosed' && event.scene === state.talk);
      if (outcome) {
        const kind = state.talk.slice(prefix.length), {id} = outcome;
        state.talk = null;
        if (kind === 'bank' && id === 'bank' && atHearth && evening && (!chapter || exile) && !view.missionActive)
          return {state, leave: {to: 'hearth-bank', night: world.ledger.night}};
        if (kind === 'offer') {
          const learner = id.startsWith('teach/') && learnerOf(GAS_ROUTINE, id.slice(6));
          const owes = learner?.of && learner.id !== record.learner && favoursOf(world, learner.of) > 0;
          change(id, answerRoutine(world, learner ? learner.id : id),
            owes ? [{type: 'favour', person: learner.of, by: -1}] : []);
        }
        if (kind === 'learner' && (id === 'start' || id === 'stop'))
          change(id, setRoutineRunning(world, id === 'start'));
        if (kind === 'moss' && id === 'wash') events.push({type: 'askMossForWash'});
        if (kind === 'moss' && canRun && !view.missionActive && ['long', 'boneyard', 'teach-long'].includes(id)) {
          change('take-bess', takeHandRun(world, {teach: id === 'teach-long'}), [{type: 'outing'}]);
          return {state, choices, leave: {to: 'gas-run', road: id === 'boneyard' ? id : 'long'}};
        }
      } else if (closed) {
        if (state.talk === prefix + 'offer') change('offer', showRoutineOffer(world));
        state.talk = null;
      }
      return {state, choices, events};
    }
    const mesa = stepMesaRadio(previous.mesa, {world, view, seconds});
    if (mesa) return {...mesa, state: {...state, mesa: mesa.state}};
    if (!feet || isHeld(holds, 'routines') || view.missionActive) return {state};

    const opening = chapter?.firstScene;
    if (opening?.enter && !(exile && tinTownChapterUsesGate(chapter.id)) && near(feet, opening.position)) {
      if (interact) return {state, leave: {to: 'story-chapter', id: chapter.id}};
      requests.push({type: 'marker', place: {id: chapter.id, name: opening.name, position: opening.position, radius: 2}});
    }
    if (exile && atHearth) {
      if (interact && evening) talk('bank', 'auntie-solder', hearthTalk);
      return {state, requests, events, choices};
    }
    const arrival = morningDelivery(world);
    if (atHearth && partOfDay === 'dawn' && person && arrival && !state.morning) {
      state.morning = true;
      talk('morning', 'cinder', simple(morningLine(person, arrival)));
      events.push({type: 'threadCue', id: 'routine-home', cue: ROUTINE_CUES.home});
    } else if (atHearth && (interact || (evening && !state.offerThisVisit && record.offeredNight !== world.ledger.night)) &&
        mayOfferRoutine(world)) {
      state.offerThisVisit = true;
      talk('offer', 'cinder', routineOffer(world, view.playerName ?? 'Driver'));
    } else if (atHearth && (evening || interact) && person && record.running && shortAfterLoss(world) && !state.short) {
      state.short = true;
      talk('short', 'cinder', simple(shortStoreLine(person)));
    } else if (interact && atHearth && evening) {
      talk('bank', 'auntie-solder', chapter ? simple({speaker: 'auntie-solder', words: chapter.hearthLine}) : hearthTalk);
    } else if (interact && person && record.share !== null &&
        near(feet, people.find(row => row.id === person.id)?.position)) {
      talk('learner', person.id, learnerTalk(record));
    } else if (interact && canRun && near(feet, people.find(row => row.id === 'moss')?.position)) {
      talk('moss', 'moss', mossTalk(world));
    }
    return {state, requests, events, choices};
  },
};
