// Memory-only career, town and browser stand-ins for the laptop-copy suites. No player data and no disk.
import * as budget from '../../src/career-budget.js';
import {createProfile, PLAYERS_KEY} from '../../src/progression.js';
import {createTownStore, TOWN_POINTER_KEY} from '../../src/town/town-store.js';

export const PRIMARY = 'origin-primary-v1';

export function memoryStorage(initial = {}) {
  const rows = new Map(Object.entries(initial));
  return {get length() { return rows.size; }, key: index => [...rows.keys()][index] ?? null,
    getItem: key => rows.get(String(key)) ?? null, setItem: (key, value) => rows.set(String(key), String(value)),
    removeItem: key => rows.delete(String(key)), dump: () => Object.fromEntries(rows)};
}

export function memoryIdb(initial = []) {
  const rows = new Map(initial.map(row => [row.id, structuredClone(row)]));
  return {rows, async save(value) { rows.set(value.id, structuredClone(value)); },
    async load(id) { return structuredClone(rows.get(id)); },
    async findBackup(matches) { return structuredClone([...rows.values()].find(matches)); },
    dump: () => [...rows.values()].map(value => structuredClone(value))};
}

export function memoryTownStore(storage = memoryStorage()) {
  return createTownStore({memoryOnly: true, memory: {towns: new Map(), copies: new Map()}, storage});
}

export const playersValue = (names = ['Driver One', 'Driver Two']) => JSON.stringify({version: 2, activePlayerId: 'p0',
  players: names.map((name, index) => ({id: 'p' + index, name, profile: createProfile()}))});

export async function budgetCareer(entries = {}) {
  const physical = memoryStorage({[budget.ORIGIN_POINTER_KEY]: JSON.stringify({version: 1, id: PRIMARY})});
  const store = memoryIdb([{id: PRIMARY, version: 1, revision: 0, entries}]);
  const prepared = await budget.prepareCareerBudget({physical, store});
  return {physical, store, storage: prepared.storage};
}

export const town = {id: 'town-fixture', version: 1, mayors: ['p0'], tick: 12345678901234567890n};

export async function townCareer(names) {
  const career = await budgetCareer({[PLAYERS_KEY]: playersValue(names),
    [TOWN_POINTER_KEY]: JSON.stringify({version: 1, ids: [town.id]})});
  const towns = memoryTownStore(career.storage);
  await towns.save(town, 'fixture');
  return {...career, towns};
}

// What Chrome left on 5 December 2026: the change journal in localStorage and no IndexedDB at all.
export function lostBrowser({journal = true} = {}) {
  const entries = {[budget.ORIGIN_POINTER_KEY]: JSON.stringify({version: 1, id: PRIMARY})};
  if (journal) entries[budget.ORIGIN_JOURNAL_KEY] = JSON.stringify({version: 1, baseRevision: 40,
    operations: [{key: 'duel_audio_muted', oldLength: -1, oldHash: 2166136261, prefix: 0, suffix: 0,
      insert: 'true', remove: false}]});
  return {physical: memoryStorage(entries), store: memoryIdb()};
}

// Just enough of a page for the recovery screens.
export function fakeRoot() {
  const elements = new Map();
  let markup = '';
  const element = () => {
    const listeners = {};
    return {textContent: '', disabled: false, addEventListener: (type, work) => { listeners[type] = work; },
      click: () => listeners.click?.(),
      insertAdjacentHTML: (_where, html) => { markup += html; add(html); }};
  };
  const add = html => {
    for (const [, id, text] of html.matchAll(/id="([\w-]+)"[^>]*>([^<]*)/g)) {
      const made = element();
      made.textContent = text;
      elements.set('#' + id, made);
    }
  };
  const root = {
    get innerHTML() { return markup; },
    set innerHTML(html) {
      markup = html;
      elements.clear();
      add(html);
      elements.set('.backup-blocked', element());
    },
    querySelector: selector => elements.get(selector) ?? null,
    text: () => [...elements.values()].map(item => item.textContent).join(' '),
  };
  return root;
}
