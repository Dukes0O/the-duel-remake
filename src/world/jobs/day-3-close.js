// The close of Day 3: the kiln's count goes into the ledger and the hearth is banked through the story's save module.
// It is kept apart from day-3-rule.js because the job engine imports that file for the day's steps, and the engine
// (and with it the race settings and the player's profile) must not load the save module: test-story-save reads a
// fresh profile's story with only the Kogane section registered.
import {applyChoice} from '../../story/ledger.js';
import {bankStoryOpenWorld} from '../../story/ledger-save.js';
import {day3Outcome} from './day-3-rule.js';

const friendly = ledger => ['Friendly', 'Sworn'].includes(ledger.words.walkers);
const mark = id => ({type: 'mark', id});

export function finishDay3(state, trip, {holds} = {}) {
  if (state.completed) return state;
  const outcome = day3Outcome({...trip, spent: state.spent});
  const effects = [
    {type: 'stock', stock: 'embers', by: outcome.embers},
    ...(outcome.wrecked ? [mark('day-3-player-car-wrecked')] : []),
    ...(outcome.stopped && friendly(state.ledger) ? [{type: 'debt', id: 'walkers-watch', person: 'walkers',
      text: 'The Walkers will watch the fence tonight.'}] : []),
  ];
  const made = applyChoice(state.ledger, {id: 'day-3/kiln', effects}).ledger;
  const open = outcome.wrecked ? {...state.world.open, car: {...state.world.open.car, armour: 0}} : state.world.open;
  const world = bankStoryOpenWorld({...state.world, ledger: made, open}, {storyChoices: true, holds, mesaEnabled: true});
  return {...state, completed: true, world, ledger: world.ledger, outcome};
}
