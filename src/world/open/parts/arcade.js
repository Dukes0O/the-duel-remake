// ARCADE-CABINET-1: the cabinet in Odessa's forge shed (docs/board/cards/ARCADE-CABINET-1.md, "Design").
// Behind the switch `tin-town-arcade`, and only in the story outing that has the sheds (view.serviceSheds).
//
// Walk up to the cabinet and press the use key. With too little scrap the caption says so in a plain sentence and
// nothing is taken. With enough, the price is taken by the open land's own scrap effect, once, and on the next tick
// the cabinet's screen opens as a talk that fills the screen (src/story/talk-view.js hands it to
// src/arcade/cabinet-screen.js), so the land and the player stand still while the go is played.
//
// A go that was paid for is the player's until it is played: if another talk takes the screen on that tick, the go
// stays on the cabinet as a credit and opens at the next press of the use key, without a second payment.
// The high-score boards are not kept here: the cabinet's screen keeps each game's in its own storage key
// (src/arcade/cabinet-rule.js).
//
// The cabinet is Odessa's, and `state.game` is the game it plays (src/arcade/arcade-games.js): HOLD THE WALL now.
// When Odessa offers a player a second game, the card that writes her offer sets this; the price, the prompt, the
// short sentence and the go all follow the game.
import {controlKey} from '../../../control-text.js';
import {FIRST_GAME, arcadeGame} from '../../../arcade/arcade-games.js';
import {canPay, payChoice, shortLine} from '../../../arcade/cabinet-rule.js';
import {CABINET} from '../arcade-place.js';
import {roomAt} from '../building-rule.js';

export const ARCADE_SWITCH = 'tin-town-arcade';
export const CABINET_SCENE = 'arcade/cabinet';
const cue = id => ({type: 'shedCue', cue: id});
const say = (id, text) => ({type: 'say', lineId: 'arcade/' + id, text});

export const arcadeOn = view => !!view?.serviceSheds && view.featureFlags?.enabled?.(ARCADE_SWITCH) === true;

export function atCabinet(feet) {
  if (!feet || roomAt(feet)?.id !== CABINET.house) return false;
  return Math.hypot(feet.x - CABINET.use.x, feet.z - CABINET.use.z) <= CABINET.reach;
}

// The seed of go `count`: the land's own seed and the count, so the same save plays the same goes.
export const goSeed = (world, count) => (Math.imul((world.seed >>> 0) ^ 0x5ca1ab1e, 31) + count * 2654435761) >>> 0;

export function cabinetScene(world, count, game = FIRST_GAME) {
  return {id: CABINET_SCENE, title: game.title, lines: [], walking: false,
    cabinet: {game: game.id, go: count, seed: goSeed(world, count), price: game.price},
    choices: [{id: CABINET_SCENE + '/' + count + '/done', words: 'Step back from the cabinet.'}]};
}

function nextCount(state, world) {
  const used = new Set(world.open.journal.filter(change => change.night === world.ledger.night)
    .map(change => change.choiceId));
  let count = (state.count ?? 0) + 1;
  while (used.has(payChoice(count).id)) count++;
  return count;
}

export const arcadePart = {
  id: 'arcade',
  step(previous, {world, view, changes = [], events = []}) {
    if (!arcadeOn(view)) return;
    const state = {...previous, on: true}, choices = [], requests = [];
    const game = arcadeGame(state.game) ?? FIRST_GAME;
    state.game = game.id;
    if (!state.solids) {
      requests.push({type: 'solids', id: CABINET.id, solids: [CABINET.solid]});
      state.solids = true;
    }
    // What became of the screen asked for on the last tick the land moved.
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== CABINET_SCENE || state.showing == null) continue;
      if (event.type === 'openTalkSkipped') state.showing = null;
      else if (event.type === 'talkChoice' || event.type === 'openTalkClosed') {
        if (state.credit === state.showing) state.credit = null;
        state.played = (state.played ?? 0) + 1;
        state.showing = null;
      }
    }
    // The go paid for on the tick before. A price that fell short is given back (it cannot, as canPay checks first).
    if (state.paying) {
      const {id, go, game: paidFor} = state.paying;
      const receipt = changes.find(change => change.choiceId === id && change.type === 'scrap');
      state.paying = null;
      if (receipt?.owed) {
        const taken = receipt.before - receipt.after;
        if (taken) choices.push({id: id + '/refund', effects: [{type: 'scrap', by: taken}]});
        requests.push(say('short', shortLine(receipt.before, (arcadeGame(paidFor) ?? game).price)));
      } else if (receipt) {
        state.credit = go;
        state.creditGame = paidFor;
        requests.push(cue('open.scrap.paid'));
      }
    }
    // A go paid for is a go of the game it was paid for.
    const owed = state.credit != null ? arcadeGame(state.creditGame) ?? game : null;
    const feet = view.onFoot ? view.fighter?.position ?? view.player?.position : null;
    const near = atCabinet(feet);
    const pressed = !!view.interact && !previous.held && !events.some(event => event.type === 'routineInteraction');
    state.held = !!view.interact;
    if (near && state.credit != null && state.showing == null && (pressed || state.credit !== previous.credit)) {
      // The go starts now: the screen opens on the go that was paid for.
      state.showing = state.credit;
      requests.push({type: 'talk', id: CABINET_SCENE, speaker: 'you', radio: true, threadPriority: true,
        scene: cabinetScene(world, state.credit, owed)});
    } else if (near && pressed && state.credit == null && state.showing == null && !state.paying) {
      if (!canPay(world.scrap, game.price)) requests.push(say('short', shortLine(world.scrap, game.price)));
      else {
        state.count = nextCount(state, world);
        const choice = payChoice(state.count, game.price);
        choices.push(choice);
        state.paying = {id: choice.id, go: state.count, game: game.id};
      }
    }
    state.prompt = near && state.showing == null && !state.paying ? (owed
      ? `Press ${controlKey('play', 'interact')} to play your go of ${owed.title}.`
      : `Press ${controlKey('play', 'interact')} to play ${game.title} for ${game.price} scrap.`) : '';
    return {state, choices, requests};
  },
};
