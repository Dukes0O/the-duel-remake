// TOWN-SCREEN-REMOVE: reads the saved town a haul leaves: the salvage on its stockpile, one settled mission and the salvage
// chapter marked done (steps in tools/town-save-scene.mjs).
import {createTown} from '../../src/town/town-state.js';
import {readSavedTowns} from '../town-save-scene.mjs';

export async function run(context) {
  await readSavedTowns(context, {label: 'town-haul-save',
    makeTowns: playerId => {
      const town = createTown(29, 'Haul save');
      town.mayors = [playerId];
      town.story = {facts: {pitsDug: true, wellBuilt: true, salvageDelivered: true},
        completed: {'town.act1.twelve': true, 'town.act1.water': true, 'town.act1.salvage': true}};
      town.goods = {...(town.goods ?? {}), stockpiles: {pile: {goods: {salvage: 180}}}};
      town.missions = {...(town.missions ?? {}), settled: ['run-1']};
      return [town];
    },
    check: (back, town, label) => {
      const salvage = Object.values(back?.goods?.stockpiles ?? {}).reduce((sum, pile) => sum + (pile.goods?.salvage ?? 0), 0);
      if (salvage !== 180 || back.missions?.settled?.length !== 1 || back.story?.completed?.['town.act1.salvage'] !== true) {
        throw new Error(`${label}: the saved town lost the haul.`);
      }
    }});
}
