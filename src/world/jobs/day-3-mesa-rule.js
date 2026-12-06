import {applyChoice, namedThrow} from '../../story/ledger.js';
import {createGroundEdit} from '../ground-edit.js';
import {scablandsNaturalHeightAt} from '../scablands-ground.js';
import {borerSurvey, createBorerState, stepBorer} from '../../machines/borer.js';

const BORE_METRES = 120;
const TRAIN_METRES = 40;
const RADIUS = 3;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const heading = Math.PI * .62;
const origin = {x: 2432, z: 33}; // The small mesa west and north of Girder Bridge.
export const MESA_TUNNEL_ID = 'tunnel-under-mesa';
export const MESA_RADIO_ID = 'day-4/mesa-radio';
export const MESA_RESERVE_GAS_LOSS = 8;
const point = metres => ({x: origin.x + Math.sin(heading) * metres, z: origin.z + Math.cos(heading) * metres});
export const mesaMouth = Object.freeze({...origin, heading});
export const mesaExit = Object.freeze(point(BORE_METRES));
const mark = id => ({type: 'mark', id});
const made = id => ({type: 'made', id});
const knows = (ledger, id) => ledger.marks.includes(id);
const debtIds = ['walkers-great-favour', 'walkers-watch'];

export function mesaFinisher(ledger) {
  const keptWatch = knows(ledger, 'dace-kept-watch') ||
    ledger.history.some(change => change.night === 2 && change.choiceId === 'watch');
  if (!knows(ledger, 'dace-sent-away') && (knows(ledger, 'dace-runner') || keptWatch ||
      ledger.obligations.some(debt => debt.person === 'dace' && debt.owedBy === 'dace'))) return 'dace';
  return ['Friendly', 'Sworn'].includes(ledger.words.walkers) ? 'hesp' : 'player';
}

export function mesaCanStart(ledger) {
  return ledger.stocks.embers > 0 && !ledger.made.includes(MESA_TUNNEL_ID);
}

function whole(value, scale, max) {
  return Math.round(clamp(Number.isFinite(value) ? value : 0, 0, max) * scale);
}

export function mesaStartedEffects(ledger, lesson) {
  const who = mesaFinisher(ledger);
  // Existing string facts keep the name and three bounded measurements. No terrain is saved.
  const figures = [whole(lesson.errorM, 1000, 10), whole(lesson.stallsPer100M, 10, 100), whole(lesson.pace, 1000, 1)];
  return [made(MESA_TUNNEL_ID), mark('mesa-cut/' + figures.join('/')),
    ...(who === 'player' ? [mark('mesa-finish-it-yourself')] : [mark('borer-apprentice'), mark('borer-apprentice/' + who)])];
}

export function mesaLesson(ledger) {
  const id = ledger.marks.find(value => typeof value === 'string' && /^mesa-cut\/\d+\/\d+\/\d+$/.test(value));
  if (!id) return null;
  const [, error, stalls, pace] = id.split('/').map(Number);
  return {errorM: clamp(error / 1000, 0, 10), stallsPer100M: clamp(stalls / 10, 0, 100), pace: clamp(pace / 1000, 0, 1)};
}

const apprentice = ledger => ['dace', 'hesp'].find(id => knows(ledger, 'borer-apprentice/' + id));
const scoutEscaped = ledger => knows(ledger, 'scout-escaped') ||
  ledger.history.some(change => change.night === 2 && change.choiceId === 'scout-escaped');

const mesaChances = {Raiding: .55, Hunting: .7, 'War party': .8};

export function mesaTrouble(ledger) {
  const who = apprentice(ledger);
  if (!who || ledger.night !== 4 || !ledger.made.includes(MESA_TUNNEL_ID) || knows(ledger, 'mesa-radio-answered'))
    return null;
  const chance = typeof ledger.feud === 'string' && Object.hasOwn(mesaChances, ledger.feud) ? mesaChances[ledger.feud] :
    scoutEscaped(ledger) || knows(ledger, 'dace-sent-away') ? .5 : 0;
  return chance && namedThrow(ledger, 'night-4/ash-finds-mesa', chance) ? who : null;
}

const friendDebt = ledger => ledger.obligations.find(debt => debtIds.includes(debt.id) && debt.owedBy === 'walkers');

export function mesaRadioAnswers(ledger) {
  if (!mesaTrouble(ledger) || knows(ledger, 'mesa-rescue-on-the-road')) return [];
  return ['go-now', ...(friendDebt(ledger) ? ['send-friends'] : []), 'cut-out'];
}

export function answerMesaRadio(ledger, answer) {
  if (!mesaRadioAnswers(ledger).includes(answer)) return null;
  if (answer === 'go-now') return {effects: [mark('mesa-rescue-on-the-road')], mossAlone: true};
  if (answer === 'send-friends') return {effects: [{type: 'settle', id: friendDebt(ledger).id}, mark('mesa-radio-answered')]};
  const lesson = mesaLesson(ledger);
  const skill = lesson ? (lesson.pace + 1 - clamp(lesson.errorM / 4, 0, 1) + 1 - clamp(lesson.stallsPer100M / 15, 0, 1)) / 3 : 0;
  const escaped = namedThrow(ledger, 'night-4/mesa-cut-out', .15 + .7 * skill);
  return {effects: [mark('mesa-radio-answered'),
    ...(escaped ? [] : [mark('ash-men-know-tunnel'), mark('mesa-apprentice-and-machine-taken')])]};
}

// Keep a valid reply when a run cannot book a delivery. The reply spends no favour until applied.
const pendingRadio = 'mesa-radio-pending/';
export function pendingMesaAnswer(ledger) {
  if (!ledger || ledger.night !== 4 || knows(ledger, 'mesa-radio-answered') || knows(ledger, 'mesa-rescue-on-the-road')) return null;
  const answer = ['go-now', 'send-friends', 'cut-out'].find(id => knows(ledger, pendingRadio + id));
  return answer ? {answer, reached: knows(ledger, pendingRadio + 'reached')} : null;
}

export function rememberMesaAnswer(ledger, answer, reached) {
  const pending = pendingMesaAnswer(ledger);
  if (pending && pending.answer !== answer || !answerMesaRadio(ledger, answer)) return ledger;
  const effects = [...(!pending ? [mark(pendingRadio + answer)] : []),
    ...(answer === 'go-now' && reached && !pending?.reached ? [mark(pendingRadio + 'reached')] : [])];
  return applyChoice(ledger, {id: pendingRadio + (pending ? 'reached' : 'reply'), effects}).ledger;
}

export function mesaRescueEffects(ledger) {
  return mesaTrouble(ledger) && knows(ledger, 'mesa-rescue-on-the-road') ? [mark('mesa-radio-answered')] : [];
}

export function settleMesaAtDusk(ledger) {
  if (ledger.night !== 4 || !ledger.made.includes(MESA_TUNNEL_ID) || knows(ledger, 'tunnel-open')) return ledger;
  const effects = knows(ledger, 'mesa-apprentice-and-machine-taken') ? [] : mesaTrouble(ledger)
    ? [mark('mesa-radio-answered'), mark('ash-men-know-tunnel'), mark('mesa-apprentice-and-machine-taken')]
    : [mark('tunnel-open')];
  return applyChoice(ledger, {id: 'night-4/mesa-dusk', effects}).ledger;
}

export const mesaNeedsSecondOuting = ledger => ledger.night === 4 && knows(ledger, 'mesa-finish-it-yourself');

export function mesaTunnelSegments(heightAt = scablandsNaturalHeightAt) {
  const centre = at => ({...at, y: heightAt(at.x, at.z) + RADIUS * .55});
  return [{start: centre(mesaMouth), end: centre(mesaExit), radius: RADIUS, startOpen: true, endOpen: true}];
}

export function createMesaGround(seed) {
  return createGroundEdit({seed, region: {id: 'scablands', editable: true}, naturalHeight: scablandsNaturalHeightAt});
}

export function mesaStart(ground) {
  const borer = createBorerState({...mesaMouth, y: ground.heightAt(mesaMouth.x, mesaMouth.z)});
  const face = borerSurvey(ground, borer);
  const riseM = ground.heightAt(mesaExit.x, mesaExit.z) - borer.y;
  return {borer, survey: {...face, distanceM: BORE_METRES, riseM, gradeOneIn: riseM === 0 ? null : BORE_METRES / Math.abs(riseM)}};
}

export function stepMesaBore(step, previous, view, dt, seed) {
  const ground = view.boringGround;
  if (!ground) return {state: previous};
  const {borer, survey} = previous.borer ? previous : mesaStart(ground);
  const controls = view.controls ?? {};
  const hand = clamp(controls.forward || 0, -1, 1);
  const easy = view.difficulty === 'easy';
  const leverSource = controls.keyboardLever ? 'keyboard' : controls.padLever && Math.abs(hand) > .12 ? 'pad' : borer.leverSource;
  const direct = controls.padLever && leverSource === 'pad' && !controls.keyboardLever;
  const lever = clamp(direct ? hand : borer.lever + hand * (hand > 0 ? .25 : .5) * dt, 0, easy ? .32 : 1);
  const thrust = hand < 0 && lever === 0 && borer.lever === 0 && !borer.stalled ? hand : lever;
  const pitch = controls.slope || 0;
  const safePitch = borer.slope * pitch > 0 && Math.abs(borer.slope) >= Math.PI / 90 ? 0 : pitch;
  const finishAt = Math.min(dt, (TRAIN_METRES - borer.distanceM) / Math.max(.001, 1.5 * Math.max(0, thrust)) + 1 / 120);
  const result = stepBorer({...borer, lever, leverSource}, {thrust, slope: safePitch}, ground, null, finishAt);
  const complete = result.state.distanceM >= TRAIN_METRES;
  const lesson = complete ? {errorM: Math.abs(result.state.y - (borer.mouthY + survey.riseM * TRAIN_METRES / BORE_METRES)),
    stallsPer100M: result.state.stallCount * 100 / TRAIN_METRES,
    pace: clamp(TRAIN_METRES / result.state.allowedCutM, 0, 1)} : null;
  return {state: {borer: result.state, survey}, complete, events: complete ?
    [...result.events, {type: 'mesaLesson', lesson}] : result.events};
}
