// TOWN-SCREEN-REMOVE: the town screen is gone, so this scene reads saved town records only (steps in tools/town-save-scene.mjs).
// Two players each keep a town; both are written through the real store, read back with their own mayor, carried by a complete
// career file and restored by the game's own import.
import {createTown} from '../../src/town/town-state.js';
import {readSavedTowns} from '../town-save-scene.mjs';

export async function run(context) {
  await readSavedTowns(context, {label: 'town-opens',
    makeTowns: playerId => [['Kyle town', playerId, 11], ['Gratian town', 'player-gratian', 12]].map(([name, owner, seed]) => {
      const town = createTown(seed, name);
      town.mayors = [owner];
      return town;
    }),
    check: (back, town, label) => {
      if (!back || back.mayors?.[0] !== town.mayors[0] || back.seed !== town.seed || back.name !== town.name) {
        throw new Error(`${label}: ${town.name} did not read back as saved.`);
      }
    }});
}
