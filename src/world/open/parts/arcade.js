// ARCADE-CABINET-1: the arcade cabinets of Tin Town (docs/board/cards/ARCADE-CABINET-1.md and docs/ARCADE.md), one for
// each game in the registry (arcade/registry.js); the first is Hold the Wall, in Odessa's forge shed. Behind the
// switch `tin-town-arcade`, and only in the story outing that has the sheds (view.serviceSheds).
//
// Walk up to a cabinet and press the use key. With too little scrap the caption says so in a plain sentence and
// nothing is taken. With enough, the price is taken by the open land's own scrap effect, once, and on the next tick
// the cabinet's launcher opens as a talk that fills the screen (src/story/talk-view.js hands it to
// src/arcade/cabinet-screen.js), so the land and the player stand still while it is up.
//
// A go that was paid for is the player's until it is played. If another talk takes the screen on that tick, if the
// player leaves the launcher before the go starts, or if the game drops the talk without a word, the go stays in its
// cabinet and opens at the next press of the use key, without a second payment. The high-score boards are not kept
// here: the launcher keeps each game's under its own key (src/arcade/cabinet-rule.js).
import {controlKey} from '../../../control-text.js';
import {arcadeGame} from '../../../../arcade/registry.js';
import {canPay, initialsFrom, payChoice, shortLine} from '../../../arcade/cabinet-rule.js';
import {CABINETS} from '../arcade-place.js';
import {roomAt} from '../building-rule.js';

export const ARCADE_SWITCH = 'tin-town-arcade';
export const CABINET_SCENE = 'arcade/cabinet';
// Land steps that may pass without a word about a talk asked for, before the go is counted as still waiting.
const UNHEARD_STEPS = 2;
const cue = id => ({type: 'shedCue', cue: id});
const say = (id, text) => ({type: 'say', lineId: 'arcade/' + id, text});

export const arcadeOn = view => !!view?.serviceSheds && view.featureFlags?.enabled?.(ARCADE_SWITCH) === true;

// The cabinet the player stands at, or null: inside its building, within reach of the place in front of its screen.
export function atCabinet(feet, cabinets = CABINETS) {
  if (!feet) return null;
  const room = roomAt(feet)?.id;
  let best = null, nearest = Infinity;
  for (const cabinet of cabinets) {
    const away = Math.hypot(feet.x - cabinet.use.x, feet.z - cabinet.use.z);
    if (room === cabinet.house && away <= cabinet.reach && away < nearest) [best, nearest] = [cabinet, away];
  }
  return best;
}

// The seed of go `count`: the land's own seed and the count, so the same save plays the same goes.
export const goSeed = (world, count) => (Math.imul((world.seed >>> 0) ^ 0x5ca1ab1e, 31) + count * 2654435761) >>> 0;

// The launcher's talk. Its first choice says the go was played; its second, that the player left before it started.
export function cabinetScene(world, count, game, initials = 'AAA') {
  return {id: CABINET_SCENE, title: game.title, lines: [], walking: false,
    cabinet: {game: game.id, go: count, seed: goSeed(world, count), price: game.price, initials},
    choices: [{id: CABINET_SCENE + '/' + count + '/done', words: 'Step back from the cabinet.'},
      {id: CABINET_SCENE + '/' + count + '/back', words: 'Leave the go in the cabinet for later.'}]};
}

function nextCount(state, world) {
  const used = new Set(world.open.journal.filter(change => change.night === world.ledger.night)
    .map(change => change.choiceId));
  let count = (state.count ?? 0) + 1;
  while (used.has('arcade/go/' + count)) count++;
  return count;
}

export const arcadePart = {
  id: 'arcade',
  step(previous, {world, view, changes = [], events = []}) {
    if (!arcadeOn(view)) return;
    const state = {...previous, on: true, credits: {...previous.credits}}, choices = [], requests = [];
    if (!state.solids) {
      requests.push({type: 'solids', id: CABINET_SCENE, solids: CABINETS.map(cabinet => cabinet.solid)});
      state.solids = true;
    }
    // What became of the launcher asked for on an earlier tick the land moved.
    let held = !!previous.held, heard = false;
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== CABINET_SCENE) continue;
      heard = true;
      // The use key that closed the launcher (a pad's button can be both) must be let go before it pays again.
      held = true;
      if (!state.showing) continue;
      if (event.type === 'talkChoice' && !String(event.id ?? '').endsWith('/back')) {
        if (state.credits[state.showing.game] === state.showing.go) delete state.credits[state.showing.game];
        state.played = (state.played ?? 0) + 1;
      }
      if (['talkChoice', 'openTalkClosed', 'openTalkSkipped'].includes(event.type)) state.showing = null;
    }
    if (state.showing && !heard) {
      const unheard = (state.showing.unheard ?? 0) + 1;
      state.showing = unheard >= UNHEARD_STEPS ? null : {...state.showing, unheard};
    }
    // The go paid for on the tick before. A price that fell short is given back (it cannot, as canPay checks first).
    let paidNow = null;
    if (state.paying) {
      const {id, go, game: paidFor} = state.paying;
      const receipt = changes.find(change => change.choiceId === id && change.type === 'scrap');
      state.paying = null;
      if (receipt?.owed) {
        const taken = receipt.before - receipt.after;
        if (taken) choices.push({id: id + '/refund', effects: [{type: 'scrap', by: taken}]});
        requests.push(say('short', shortLine(receipt.before, arcadeGame(paidFor)?.price ?? 0)));
      } else if (receipt) {
        state.credits[paidFor] = go;
        paidNow = paidFor;
        requests.push(cue('open.scrap.paid'));
      }
    }
    const feet = view.onFoot ? view.fighter?.position ?? view.player?.position : null;
    const cabinet = atCabinet(feet);
    const game = cabinet ? arcadeGame(cabinet.game) : null;
    const owed = game ? state.credits[game.id] ?? null : null;
    const pressed = !!view.interact && !held && !events.some(event => event.type === 'routineInteraction');
    state.held = !!view.interact;
    if (game && owed != null && !state.showing && (pressed || paidNow === game.id)) {
      // The launcher opens on the go that was paid for at this cabinet.
      state.showing = {game: game.id, go: owed};
      requests.push({type: 'talk', id: CABINET_SCENE, speaker: 'you', radio: true, threadPriority: true,
        scene: cabinetScene(world, owed, game, initialsFrom(view.playerName))});
    } else if (game && pressed && owed == null && !state.showing && !state.paying) {
      if (!canPay(world.scrap, game.price)) requests.push(say('short', shortLine(world.scrap, game.price)));
      else {
        state.count = nextCount(state, world);
        const choice = payChoice(state.count, game.price);
        choices.push(choice);
        state.paying = {id: choice.id, go: state.count, game: game.id};
      }
    }
    state.prompt = game && !state.showing && !state.paying ? (owed != null
      ? `Press ${controlKey('play', 'interact')} to play your go of ${game.title}.`
      : `Press ${controlKey('play', 'interact')} to play ${game.title} for ${game.price} scrap.`) : '';
    return {state, choices, requests};
  },
};
