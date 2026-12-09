// TOWN-SCREEN-REMOVE: the town screen and its jobs are gone, so this scene reads a saved town that was left after a haul: the
// salvage on its stockpile, one settled mission and Chapter 3 marked done. The record is written through the real town store, a new
// store instance (as after a restart) reads it back, and every one of those fields must be as it was left. Memory-only storage.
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
    const town = createTown(29, 'Haul save');
    town.mayors = ['player-haul'];
    town.story = {facts: {pitsDug: true, wellBuilt: true, salvageDelivered: true},
      completed: {'town.act1.twelve': true, 'town.act1.water': true, 'town.act1.salvage': true}};
    town.goods = {...(town.goods ?? {}), stockpiles: {pile: {goods: {salvage: 180}}}};
    town.missions = {...(town.missions ?? {}), settled: ['run-1']};
    await saveTown(town, {storage, store: createTownStore({memoryOnly: true, memory})});
    const back = (await createTownStore({memoryOnly: true, memory}).load(town.id))?.town;
    const piles = Object.values(back?.goods?.stockpiles ?? {});
    return {salvage: piles.reduce((sum, pile) => sum + (pile.goods?.salvage ?? 0), 0), settled: back?.missions?.settled?.length ?? 0,
      done: back?.story?.completed?.['town.act1.salvage'] === true, delivered: back?.story?.facts?.salvageDelivered === true,
      mayor: back?.mayors?.[0]};
  })()`);
  if (result.salvage !== 180 || result.settled !== 1 || !result.done || !result.delivered || result.mayor !== 'player-haul') {
    throw new Error(`The saved town does not hold the haul: ${JSON.stringify(result)}`);
  }
}
