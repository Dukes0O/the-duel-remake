// TOWN-SCREEN-REMOVE: the shared steps of the three save scenes (tools/scenarios/town-opens, town-fire-save, town-haul-save).
// The town screen is gone, so each scene reads saved town records only. The records are written here through the real town
// store (memory only) into a complete career file made from the page's own career; the file is then imported through the
// game's own Players panel, and after the real reload the page must hold the career, its town pointer and every town id.
import {createTownStore, saveTown, readTownPointer, TOWN_POINTER_KEY} from '../src/town/town-store.js';
import {createCompleteCareerExport} from '../src/career-backup.js';

const memoryStorage = () => {
  const rows = new Map();
  return {get length() {return rows.size;}, key: index => [...rows.keys()][index] ?? null,
    getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value)), removeItem: key => rows.delete(key)};
};

export async function readSavedTowns(context, {label, makeTowns, check}) {
  await context.navigate('/tools/menu-check.html?flags=career-backup&memory-backups=1');
  await context.waitFor("document.querySelector('#stage.in-menu') && !!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value", 'isolated career menu');
  await context.evaluate('document.querySelector("[data-action=new-player]").click()');
  await context.waitFor('document.querySelector("[data-action=career-import]") && document.querySelector("#career-import-file")', 'career import control');
  const entries = await context.evaluate(`(() => {
    const out = {};
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key.startsWith('the-duel-') || key.startsWith('duel_')) out[key] = localStorage.getItem(key);
    }
    return out;
  })()`);
  const playerId = JSON.parse(entries['the-duel-players-v2']).players[0].id;
  const storage = memoryStorage();
  for (const [key, value] of Object.entries(entries)) storage.setItem(key, value);
  const memory = {towns: new Map(), copies: new Map()};
  const store = createTownStore({memoryOnly: true, memory});
  const towns = makeTowns(playerId);
  for (const town of towns) await saveTown(town, {storage, store});
  const ids = towns.map(town => town.id).sort();
  if (JSON.stringify([...readTownPointer(storage)].sort()) !== JSON.stringify(ids)) throw new Error(`${label}: the pointer does not list every town.`);
  // The records read back through a second store, as after a restart, before they are carried anywhere.
  const again = createTownStore({memoryOnly: true, memory});
  for (const town of towns) check((await again.load(town.id))?.town, town, label);
  const file = await createCompleteCareerExport(storage, undefined, () => new Date('2026-12-09T00:00:00Z'), store);
  await context.reloadAfterAction(`(() => {
    window.confirm = () => true;
    const input = document.querySelector('#career-import-file'), transfer = new DataTransfer();
    transfer.items.add(new File([${JSON.stringify(file)}], 'towns-career.json', {type: 'application/json'}));
    window.addEventListener('beforeunload', () => sessionStorage.setItem('town-save-imported', '1'), {once: true});
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
  })()`);
  await context.waitFor("sessionStorage.getItem('town-save-imported') && window.__qaApp && document.querySelector('#stage.in-menu')", 'the imported career after the real reload');
  const after = await context.evaluate(`({pointer: localStorage.getItem(${JSON.stringify(TOWN_POINTER_KEY)}),
    player: JSON.parse(localStorage.getItem('the-duel-players-v2')).players[0].id})`);
  const restored = (() => { try { return JSON.parse(after.pointer)?.ids ?? []; } catch { return []; } })();
  if (JSON.stringify([...restored].sort()) !== JSON.stringify(ids)) {
    throw new Error(`${label}: the page did not restore every town from the career file: ${JSON.stringify(after)}`);
  }
  if (after.player !== playerId) throw new Error(`${label}: the career's player changed in the import.`);
}
