// The places the game names in and round Tin Town, read from its own files, and the townspeople's walks: for the suites that check
// that something new in the town keeps clear of them (tools/test-west-street.mjs). The same reading as tools/test-tin-town-size.mjs,
// which keeps its own copy beside the West End's checks.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LAND} from '../../src/world/scablands-names.js';
import {tinTownWestEnd, tinTownWestFence} from '../../src/world/tin-town-shacks.js';
import {SCABLANDS_SOLIDS} from '../../src/world/scablands-solids.js';
import {TOWN_PEOPLE, TOWN_BACKGROUND, WALKER_COMPANIONS} from '../../src/world/open/content/people-town.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const centre = LAND.at('tin-town');
const isWestEnd = id => /^tin-town-cluster-(\d+)-slot-/.exec(id)?.[1] > 6 || /^tin-town-fence-west-/.test(id);

// Every point the game names within 100 m of Tin Town: what the modules under src/world export (anything with x and z, and every
// ['tin-town', east, south] row), the offsets written as at('tin-town', east, south) in their text, and the world positions written
// out as numbers (the raid's entries, the mission board's places). The West End's own rows are left out: they are what is checked.
export async function townSpots() {
  const spots = new Map(), seen = new Set();
  const add = (x, z, from) => {
    if (Math.hypot(x - centre.x, z - centre.z) > 100) return;
    const key = x.toFixed(2) + ',' + z.toFixed(2);
    if (!spots.has(key)) spots.set(key, {x, z, from});
  };
  const walk = (value, from, depth) => {
    if (!value || typeof value !== 'object' || depth > 6 || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      if (value.length === 3 && value[0] === 'tin-town' && typeof value[1] === 'number') add(centre.x + value[1], centre.z + value[2], from);
      for (const item of value) walk(item, from, depth + 1);
      return;
    }
    if (typeof value.x === 'number' && typeof value.z === 'number') add(value.x, value.z, from);
    for (const [key, item] of Object.entries(value)) walk(item, from + '.' + key, depth + 1);
  };
  const files = [];
  const list = dir => { for (const name of readdirSync(dir)) { const path = join(dir, name); if (statSync(path).isDirectory()) list(path); else if (name.endsWith('.js')) files.push(path); } };
  list(join(ROOT, 'src/world'));
  files.push(join(ROOT, 'src/story/mission-board-places.js'));
  // The shacks' own module and the solids built from it hold the West End itself; the walking outlines hold no places.
  const skip = /tin-town-shacks\.js$|scablands-solids\.js$|walk-outlines\.js$/;
  for (const file of files.filter(file => !skip.test(file))) {
    const name = relative(ROOT, file).replaceAll('\\', '/'), text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/at\('tin-town', *(-?[0-9.]+), *(-?[0-9.]+)\)/g)) add(centre.x + +m[1], centre.z + +m[2], name);
    for (const m of text.matchAll(/\b(5[89][0-9]{2}|60[0-9]{2}|61[0-4][0-9])(\.[0-9]+)?, *(-?[0-9]{1,3}(\.[0-9]+)?)\b/g)) add(+(m[1] + (m[2] ?? '')), +m[3], name);
    let module = null;
    try { module = await import('../../' + name); } catch { module = null; }
    if (module) for (const [key, value] of Object.entries(module)) if (typeof value !== 'function') walk(value, name + ':' + key, 0);
  }
  const own = [...tinTownWestEnd().clusters.flatMap(cluster => cluster.slots), ...tinTownWestFence(), ...SCABLANDS_SOLIDS.filter(solid => isWestEnd(solid.id))];
  return [...spots.values()].filter(spot => !own.some(row => Math.abs(row.x - spot.x) < .01 && Math.abs(row.z - spot.z) < .01));
}

// The townspeople's walks: each track's stops in order, the last back to the first.
export function townWalks() {
  const walks = [];
  for (const person of [...TOWN_PEOPLE, ...TOWN_BACKGROUND, ...WALKER_COMPANIONS]) for (const routine of Object.values(person.routine)) {
    if (routine?.kind !== 'track') continue;
    const stops = routine.stops.map(stop => LAND.at(stop.at[0], stop.at[1], stop.at[2]));
    stops.forEach((stop, index) => walks.push([stop, stops[(index + 1) % stops.length]]));
  }
  return walks;
}
