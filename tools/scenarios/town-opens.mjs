// TOWN-SCREEN-REMOVE: the town screen is gone, so this scene reads the saved town records only, in a real browser with its own
// memory-only storage. Two players each keep a town: each town is written, listed by the career's town pointer, read back with
// its own mayor, carried by a complete career file, and restored from that file into an empty career with its pointer.
const entry = '/tools/menu-check.html?memory-backups=1';

export async function run(context) {
  await context.navigate(entry);
  await context.waitFor(`document.readyState==='complete'&&!!window.__qaApp`, 'the QA game', 90_000);
  const result = await context.evaluate(`(async () => {
    const {createTown} = await import('/src/town/town-state.js');
    const {createTownStore, saveTown, readTownPointer} = await import('/src/town/town-store.js');
    const {createCompleteCareerExport, importCareer, parseCareerExport} = await import('/src/career-backup.js');
    const memoryStorage = () => {
      const rows = new Map();
      return {get length() {return rows.size;}, key: i => [...rows.keys()][i] ?? null,
        getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value)), removeItem: key => rows.delete(key)};
    };
    const emptyStore = () => createTownStore({memoryOnly: true, memory: {towns: new Map(), copies: new Map()}});
    const storage = memoryStorage(), store = emptyStore();
    const towns = [['Kyle town', 'player-kyle', 11], ['Gratian town', 'player-gratian', 12]].map(([name, owner, seed]) => {
      const town = createTown(seed, name);
      town.mayors = [owner];
      return town;
    });
    for (const town of towns) await saveTown(town, {storage, store});
    const ids = towns.map(town => town.id).sort();
    const pointer = [...readTownPointer(storage)].sort();
    const read = [];
    for (const town of towns) {
      const record = await store.load(town.id);
      read.push({id: town.id, mayor: record?.town?.mayors?.[0], seed: record?.town?.seed, name: record?.town?.name});
    }
    const file = await createCompleteCareerExport(storage, undefined, () => new Date('2026-12-09T00:00:00Z'), store);
    const carried = (parseCareerExport(file).townRecords ?? []).map(record => record.town.id).sort();
    const target = memoryStorage(), targetStore = emptyStore(), backups = new Map();
    await importCareer(file, {storage: target, townStore: targetStore, backupStore: {
      save: async record => backups.set(record.id, structuredClone(record)), load: async id => structuredClone(backups.get(id))}});
    const restored = [];
    for (const town of towns) restored.push((await targetStore.load(town.id))?.town?.name ?? null);
    return {ids, pointer, read, carried, restored, restoredPointer: [...readTownPointer(target)].sort(),
      owners: towns.map(town => [town.id, town.mayors[0], town.seed, town.name])};
  })()`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(result.pointer, result.ids)) throw new Error(`The pointer does not list both towns: ${JSON.stringify(result)}`);
  for (const [id, mayor, seed, name] of result.owners) {
    const row = result.read.find(item => item.id === id);
    if (!row || row.mayor !== mayor || row.seed !== seed || row.name !== name) throw new Error(`A town did not read back as saved: ${JSON.stringify(result)}`);
  }
  if (!same(result.carried, result.ids)) throw new Error(`The career file does not carry both towns: ${JSON.stringify(result)}`);
  if (result.restored.some(name => !name) || !same(result.restoredPointer, result.ids)) {
    throw new Error(`The towns were not restored from the career file: ${JSON.stringify(result)}`);
  }
}
