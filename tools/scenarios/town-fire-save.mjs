// TOWN-SCREEN-REMOVE: reads the saved town a fire call leaves: the soup kitchen, the well and the chicken run finished, and the
// first winter behind it (steps in tools/town-save-scene.mjs).
import {createTown} from '../../src/town/town-state.js';
import {readSavedTowns} from '../town-save-scene.mjs';

export async function run(context) {
  await readSavedTowns(context, {label: 'town-fire-save',
    makeTowns: playerId => {
      const town = createTown(31, 'Fire save');
      town.mayors = [playerId];
      town.buildings = [...(town.buildings ?? []),
        ...[['soup-kitchen', 1, -6], ['hand-well', -4, -6], ['chicken-run', -1, -6]].map(([buildingId, x, z], index) =>
          ({id: `fire-save-${index}`, buildingId, x, z, state: 'finished'}))];
      town.story = {facts: {pitsDug: true, wellBuilt: true, salvageDelivered: true, soupBuilt: true, latrineBuilt: true, winterPassed: true},
        completed: {'town.act1.twelve': true, 'town.act1.water': true, 'town.act1.salvage': true, 'town.act1.soup': true,
          'town.act1.smell': true, 'town.act1.winter': true}};
      return [town];
    },
    check: (back, town, label) => {
      const standing = id => back?.buildings?.some(building => building.buildingId === id && building.state === 'finished') === true;
      if (!standing('soup-kitchen') || !standing('hand-well') || !standing('chicken-run') ||
          back.story?.completed?.['town.act1.winter'] !== true) throw new Error(`${label}: the saved town lost its finished buildings or story.`);
    }});
}
