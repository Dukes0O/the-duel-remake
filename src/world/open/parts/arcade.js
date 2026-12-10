// ARCADE-CABINET-1: the arcade cabinets of Tin Town (docs/board/cards/ARCADE-CABINET-1.md and docs/ARCADE.md), one for
// each game in the registry (arcade/registry.js); the first is Hold the Wall, in Odessa's forge shed. Behind the
// switch `tin-town-arcade`, and only in the story outing that has the sheds (view.serviceSheds).
//
// Walk up to a cabinet and press the use key. With too little scrap the caption says so in a plain sentence and
// nothing is taken. With enough, the price is taken by the open land's own scrap effect, once, and on the next tick
// the cabinet's launcher opens as a talk that fills the screen (src/story/talk-view.js hands it to
// src/arcade/cabinet-screen.js), so the land and the player stand still while it is up.
//
// A go that was paid for and never started gives its scrap back at once, by the same scrap effect: when another talk
// takes the screen on that tick, when the player leaves the launcher before the go starts, when the game will not
// start, or when the talk ends without a word. An outing that ends or is saved while a go waits on its launcher saves
// that go's scrap given back (withUnplayedScrap, ARCADE-CABINET-MENDS). The high-score boards are not kept here: the
// launcher keeps each game's under its own key (src/arcade/cabinet-rule.js).
import {controlKey} from '../../../control-text.js';
import {arcadeGame} from '../../../../arcade/registry.js';
import {MOST_CONTINUES, backLine, canPay, continueChoice, initialsFrom, payChoice, refundChoice, shortLine} from '../../../arcade/cabinet-rule.js';
import {CABINETS, cabinetsFor} from '../arcade-place.js';
import {roomAt} from '../building-rule.js';
import {applyEffects} from '../open-effects.js';

export const ARCADE_SWITCH = 'tin-town-arcade';
export const CABINET_SCENE = 'arcade/cabinet';
// Land steps that may pass without a word about a talk asked for, before the go is counted as still waiting.
const UNHEARD_STEPS = 2;
// After the cabinet's talk closes, the use key rests this long (land seconds) before it pays again, and the prompt
// waits with it: a key that closed the cabinet and is still held must not start a second go, however its repeats reach
// the land. The launcher keeps those repeats itself as well (src/arcade/cabinet-screen.js).
export const REST_SECONDS = 1;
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
      {id: CABINET_SCENE + '/' + count + '/back', words: 'Take your scrap back.'}]};
}

function nextCount(state, world) {
  const used = new Set(world.open.journal.filter(change => change.night === world.ledger.night)
    .map(change => change.choiceId));
  let count = (state.count ?? 0) + 1;
  while (used.has('arcade/go/' + count)) count++;
  return count;
}

// ARCADE-CABINET-MENDS: the cabinet's talk is the outing's step and the whole game is not paused. The window and the
// controls are the cabinet's alone then (src/render3d.js, src/app.js).
export function cabinetGoUp(state) {
  const job = state?.status === 'racing' && !state.paused && state.arena?.worldJob?.job;
  const step = job?.steps?.[job.stepIndex];
  return step?.kind === 'talk' && step.scene?.id === CABINET_SCENE ? step : null;
}

// The launcher says the go's game is playing. The outing keeps the go's number: from here on the go counts as played,
// whichever way the outing ends.
export function beginCabinetGo(worldJob, screen) {
  const go = screen?.cabinet?.go;
  if (!worldJob || !Number.isSafeInteger(go)) return false;
  worldJob.arcadeBegun = go;
  return true;
}

// ARCADE-JUNK-GIANT: a monster that is out asks for another go inside its own go. The land stands still while the
// launcher is up, so the scrap is taken here, at once, by the land's own scrap effect and under its own id, and the
// answer goes back to the game: true when the price was taken. Only a go whose game has begun may continue, never past
// MOST_CONTINUES, and never with too little scrap (nothing is taken then). A continue is never given back: it stays
// spent when the outing ends, as a go does once it has started.
export function continueCabinetGo(worldJob, screen, player) {
  const go = screen?.cabinet?.go, game = arcadeGame(screen?.cabinet?.game), open = worldJob?.open;
  if (!game || !Number.isSafeInteger(go) || !open?.world || worldJob.arcadeBegun !== go || (player !== 0 && player !== 1)) return false;
  const world = open.world, prefix = 'arcade/continue/' + go + '/';
  const taken = world.open.journal.filter(change => change.night === world.ledger.night && String(change.choiceId).startsWith(prefix)).length;
  if (taken >= MOST_CONTINUES || !canPay(world.scrap, game.price)) return false;
  open.world = applyEffects(world, continueChoice(go, taken + 1, game.price)).world;
  return true;
}

// The go paid for and not started, if any: its launcher is up (or was asked for on the tick it was paid) and its game
// never began. `begun` is the number of the go whose game began.
export function unplayedGo(part, begun) {
  const go = part?.showing?.go ?? part?.paying?.go;
  return Number.isSafeInteger(go) && go !== begun ? go : null;
}

// The world as a save must keep it: an unplayed go's price given back by the land's own scrap effect, under the same
// refund id the cabinet uses, so that a later refund of the same go adds nothing. Used by the pause menu's quit and by
// a save point; a closed game keeps the last of those.
export function withUnplayedScrap(world, part, begun) {
  const go = unplayedGo(part, begun);
  if (go === null) return world;
  const night = world.ledger.night;
  const paid = world.open.journal.find(change => change.choiceId === 'arcade/go/' + go && change.type === 'scrap' &&
    change.night === night);
  const taken = paid ? paid.before - paid.after : 0;
  return taken > 0 ? applyEffects(world, refundChoice(go, taken)).world : world;
}

export const arcadePart = {
  id: 'arcade',
  step(previous, {world, view, seconds = 0, changes = [], events = []}) {
    if (!arcadeOn(view)) return;
    const state = {...previous, on: true}, choices = [], requests = [];
    // The cabinets that stand under these switches: a game still waiting for Claude's play stands only in Preview
    // (docs/ARCADE.md, "How a new game waits"). The drawing shows the same ones.
    const standing = cabinetsFor(view.featureFlags);
    state.cabinets = standing.map(cabinet => cabinet.game);
    if (!state.solids && standing.length) {
      requests.push({type: 'solids', id: CABINET_SCENE, solids: standing.map(cabinet => cabinet.solid)});
      state.solids = true;
    }
    // A go that never started: its scrap goes back, once, under the go's own count.
    const giveBack = go => {
      if (go.paid > 0) choices.push(refundChoice(go.go, go.paid));
      requests.push(say('back', backLine(go.paid)));
    };
    // What became of the launcher asked for on an earlier tick the land moved.
    let held = !!previous.held, heard = false;
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== CABINET_SCENE) continue;
      heard = true;
      // The use key that closed the launcher (a pad's button can be both) must be let go before it pays again.
      held = true;
      state.closedAt = seconds;
      if (!state.showing || !['talkChoice', 'openTalkClosed', 'openTalkSkipped'].includes(event.type)) continue;
      if (event.type === 'talkChoice' && !String(event.id ?? '').endsWith('/back')) state.played = (state.played ?? 0) + 1;
      else giveBack(state.showing);
      state.showing = null;
    }
    if (state.showing && !heard) {
      const unheard = (state.showing.unheard ?? 0) + 1;
      if (unheard < UNHEARD_STEPS) state.showing = {...state.showing, unheard};
      else {
        giveBack(state.showing);
        state.showing = null;
      }
    }
    // The go paid for on the tick before opens its launcher. A price that fell short is given back (it cannot, as
    // canPay checks first).
    if (state.paying) {
      const {id, go, game: paidFor} = state.paying;
      const receipt = changes.find(change => change.choiceId === id && change.type === 'scrap');
      const paidGame = arcadeGame(paidFor);
      state.paying = null;
      if (receipt?.owed) {
        const taken = receipt.before - receipt.after;
        if (taken > 0) choices.push(refundChoice(go, taken));
        requests.push(say('short', shortLine(receipt.before, paidGame?.price ?? 0)));
      } else if (receipt) {
        state.showing = {game: paidFor, go, id, paid: receipt.before - receipt.after};
        requests.push(cue('open.scrap.paid'));
        if (paidGame) requests.push({type: 'talk', id: CABINET_SCENE, speaker: 'you', radio: true, threadPriority: true,
          scene: cabinetScene(world, go, paidGame, initialsFrom(view.playerName))});
      }
    }
    const feet = view.onFoot ? view.fighter?.position ?? view.player?.position : null;
    const cabinet = atCabinet(feet, standing);
    const game = cabinet ? arcadeGame(cabinet.game) : null;
    const resting = seconds - (state.closedAt ?? -Infinity) < REST_SECONDS;
    const pressed = !!view.interact && !held && !resting && !events.some(event => event.type === 'routineInteraction');
    state.held = !!view.interact;
    if (game && pressed && !state.showing && !state.paying) {
      if (!canPay(world.scrap, game.price)) requests.push(say('short', shortLine(world.scrap, game.price)));
      else {
        state.count = nextCount(state, world);
        const choice = payChoice(state.count, game.price);
        choices.push(choice);
        state.paying = {id: choice.id, go: state.count, game: game.id};
      }
    }
    state.prompt = game && !state.showing && !state.paying && !resting ?
      `Press ${controlKey('play', 'interact')} to play ${game.title} for ${game.price} scrap.` : '';
    return {state, choices, requests};
  },
};
