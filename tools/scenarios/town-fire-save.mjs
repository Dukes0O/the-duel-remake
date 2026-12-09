// TOWN-SCREEN-REMOVE: the town screen and its jobs are gone, so this scene reads a saved town that was left after a fire call: the
// soup kitchen, the well and the chicken run all finished, and the first winter behind it. The record is written through the real
// town store, a new store instance (as after a restart) reads it back, and every building and story mark must be as it was left.
// Memory-only storage.
const entry = '/tools/menu-check.html?memory-backups=1';

export async function run(context) {
  await context.navigate(entry);
  await context.waitFor(`document.readyState==='complete'&&!!window.__qaApp`, 'the QA game', 90_000);
  const result = await context.evaluate(`(async () => {
    const {createTown} = await import('/src/town/town-state.js');
    const {createTownStore, saveTown} = await import('/src/town/town-store.js');
    const rows = new Map();
    const storage = {get length() {return rows.size;}, key: i => [...rows.keys()][i] ?? null,
      getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value)), removeItem: key => rows.delete(key)};
    const memory = {towns: new Map(), copies: new Map()};
    const town = createTown(31, 'Fire save');
    town.mayors = ['player-fire'];
    town.buildings = [...(town.buildings ?? []),
      ...[['soup-kitchen', 1, -6], ['hand-well', -4, -6], ['chicken-run', -1, -6]].map(([buildingId, x, z], index) =>
        ({id: 'fire-save-' + index, buildingId, x, z, state: 'finished'}))];
    town.story = {facts: {pitsDug: true, wellBuilt: true, salvageDelivered: true, soupBuilt: true, latrineBuilt: true, winterPassed: true},
      completed: {'town.act1.twelve': true, 'town.act1.water': true, 'town.act1.salvage': true, 'town.act1.soup': true,
        'town.act1.smell': true, 'town.act1.winter': true}};
    await saveTown(town, {storage, store: createTownStore({memoryOnly: true, memory})});
    const back = (await createTownStore({memoryOnly: true, memory}).load(town.id))?.town;
    const standing = id => back?.buildings?.some(building => building.buildingId === id && building.state === 'finished') === true;
    return {kitchen: standing('soup-kitchen'), well: standing('hand-well'), run: standing('chicken-run'),
      winter: back?.story?.completed?.['town.act1.winter'] === true, soup: back?.story?.facts?.soupBuilt === true,
      mayor: back?.mayors?.[0]};
  })()`);
  if (!result.kitchen || !result.well || !result.run || !result.winter || !result.soup || result.mayor !== 'player-fire') {
    throw new Error(`The saved town does not hold the fire call's town: ${JSON.stringify(result)}`);
  }
}
