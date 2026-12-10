// The arcade's contract, for every game in the registry (docs/ARCADE.md, "The checks every game passes"), without a
// browser: the line is whole; its cabinet stands inside a building a player can enter, on clear floor, out of the way
// of the door and of the building's people, and apart from every other cabinet; its folder has an entry page that
// loads one module from the folder; its code imports only its own folder, the kit and the repository's libraries;
// nothing in src/ imports a game; its code makes no network request and keeps no storage; its rules are pure and a
// suite plays them; and both builds take its page from the registry. The browser scene `arcade-games` checks the rest:
// it starts, plays, pauses, reports a score, ends, keeps a smooth frame rate and is complete on the keyboard.
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ARCADE_GAMES, CABINET_KINDS, FACINGS, REACHES, gamePage} from '../arcade/registry.js';
import {arcadePages} from './arcade-pages.mjs';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {ARCADE_PREVIEW, CABINETS, cabinetsFor, placeCabinet, reachable} from '../src/world/open/arcade-place.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {SCREEN} from '../arcade/kit/letters.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ARCADE = join(ROOT, 'arcade');
const KIT = join(ARCADE, 'kit');
const GAMES = join(ARCADE, 'games');
const LIBRARIES = Object.keys(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).dependencies ?? {});
// The block letters the cabinet draws its start screen and attract loop with (arcade/kit/letters.js).
const LETTERS = /^[A-Z0-9 \-.!:?/',]+$/;
// No network request of any kind, and no storage: the cabinet keeps the boards (docs/ARCADE.md).
const FORBIDDEN = [
  [/\bfetch\s*\(/, 'fetch'], [/\bXMLHttpRequest\b/, 'XMLHttpRequest'], [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'], [/\bsendBeacon\b/, 'sendBeacon'], [/\bRTCPeerConnection\b/, 'RTCPeerConnection'],
  [/\blocalStorage\b/, 'localStorage'], [/\bsessionStorage\b/, 'sessionStorage'], [/\bindexedDB\b/, 'indexedDB'],
  [/\bdocument\s*\.\s*cookie\b/, 'cookies'], [/\bcaches\s*\./, 'the cache store'], [/\bhttps?:\/\//i, 'address on another server'],
  [/\bimportScripts\s*\(/, 'importScripts'],
];
// Words a pure rules file never uses.
const IMPURE = /\bdocument\b|\bwindow\b|from\s+['"]three|localStorage|requestAnimationFrame/;

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };

const walk = folder => readdirSync(folder, {withFileTypes: true}).flatMap(entry => entry.isDirectory()
  ? walk(join(folder, entry.name)) : [join(folder, entry.name)]);
const inside = (folder, path) => {
  const part = relative(folder, path);
  return part !== '' && part !== '..' && !part.startsWith('..' + sep) && !part.includes(':');
};
// Comments say what code does, and may name what it never does: only the code is read.
const code = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
// Every module a file names: static imports, re-exports and dynamic imports with a written path.
export function namedModules(text) {
  const found = [];
  const source = code(text);
  for (const pattern of [/\bimport\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g, /\bexport\s+[^'";]*?\s+from\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g]) for (const match of source.matchAll(pattern)) found.push(match[1]);
  return found;
}
const dynamicImports = text => [...code(text).matchAll(/\bimport\s*\(\s*([^'"\s)])/g)].length;

// A module named by a file in `folder` may be in `allowed` folders or one of the repository's libraries.
function importsOnly(file, allowed, message) {
  const text = readFileSync(file, 'utf8');
  check(dynamicImports(text) === 0, `${message}: ${relative(ROOT, file)} imports nothing by a computed name`);
  for (const name of namedModules(text)) {
    if (!name.startsWith('.') && !name.startsWith('/')) {
      check(LIBRARIES.some(library => name === library || name.startsWith(library + '/')),
        `${message}: ${relative(ROOT, file)} names ${name}, which is not one of the repository's libraries`);
      continue;
    }
    const target = resolve(dirname(file), name);
    check(name.startsWith('.') && allowed.some(folder => inside(folder, target)) && existsSync(target),
      `${message}: ${relative(ROOT, file)} imports ${name}, outside what it may use`);
  }
}

// The room: where things stand and where people stand, in metres from the building's centre.
function roomOf(row) {
  const things = (row.room.things ?? []).map(thing => typeof thing === 'string'
    ? {id: thing, at: row.room.spots[thing]} : thing).filter(thing => Array.isArray(thing.at));
  const thingNames = new Set(things.map(thing => thing.id));
  const people = Object.entries(row.room.spots).filter(([name]) => !thingNames.has(name)).map(([id, at]) => ({id, at}));
  const [w, d] = row.size;
  const door = {south: [0, d / 2], north: [0, -d / 2], east: [w / 2, 0], west: [-w / 2, 0]}[row.door?.side];
  return {things, people, door, halfX: w / 2, halfZ: d / 2};
}
// How far a point is from a cabinet's floor, in the room's metres.
const fromFloor = (room, [x, z]) => Math.hypot(Math.max(0, Math.abs(x - room.at[0]) - room.halfX),
  Math.max(0, Math.abs(z - room.at[1]) - room.halfZ));

// 1. The registry: every line is whole, and every game has one line and one folder.
{
  check(ARCADE_GAMES.length >= 1, 'the registry lists at least one game');
  const ids = ARCADE_GAMES.map(game => game.id);
  equal(new Set(ids).size, ids.length, 'every game has its own id');
  const folders = existsSync(GAMES) ? readdirSync(GAMES, {withFileTypes: true}).filter(entry => entry.isDirectory())
    .map(entry => entry.name).sort() : [];
  equal(folders, [...ids].sort(), 'every folder under arcade/games/ has a line in the registry, and every line a folder');
  const fields = ['id', 'title', 'price', 'best', 'how', 'cabinet', 'owner', 'house', 'at', 'facing', 'reach'];
  for (const game of ARCADE_GAMES) {
    const name = game.id;
    equal(Object.keys(game).sort(), [...fields].sort(), `${name}: the line has every field and nothing more`);
    check(typeof game.id === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(game.id) && game.id.length <= 40,
      `${name}: the id is lower-case words joined by dashes`);
    check(typeof game.title === 'string' && game.title.trim() === game.title && game.title.length >= 2 &&
      game.title.length <= 24 && LETTERS.test(game.title.toUpperCase()), `${name}: the title fits the marquee's letters`);
    check(Number.isSafeInteger(game.price) && game.price >= 1 && game.price <= 100, `${name}: the price is 1 to 100 scrap`);
    check(Number.isSafeInteger(game.best) && game.best >= 400 && game.best <= 999999 && game.best % 10 === 0,
      `${name}: the best score is a whole score the board can show`);
    check(Array.isArray(game.how) && game.how.length >= 1 && game.how.length <= 4 &&
      game.how.every(text => typeof text === 'string' && text.length <= 30 && LETTERS.test(text)),
    `${name}: up to four short lines of how to play, in the cabinet's letters`);
    check(CABINET_KINDS.includes(game.cabinet), `${name}: its cabinet is a kind the arcade has`);
    check(typeof game.owner === 'string' && /^[A-Z][A-Za-z' -]{1,15}$/.test(game.owner), `${name}: its cabinet has an owner by name`);
    check(FACINGS.includes(game.facing), `${name}: its screen faces north, east, south or west`);
    check(REACHES.includes(game.reach), `${name}: it says who finds its cabinet, Preview only or every player`);
    check(Array.isArray(game.at) && game.at.length === 2 && game.at.every(Number.isFinite), `${name}: it stands on a spot`);
  }
}

// 2. Where each cabinet stands: inside a building a player can enter, on clear floor, out of the way of the door and
// of the building's people, with room in front for the player, and apart from every other cabinet.
{
  const placed = [];
  for (const game of ARCADE_GAMES) {
    const name = game.id;
    const row = BUILDINGS.find(item => item.id === game.house);
    check(row && row.door && row.room?.spots, `${name}: ${game.house} is a building a player can enter`);
    const cabinet = placeCabinet(game);
    check(cabinet, `${name}: the cabinet is placed`);
    const room = roomOf(row), {at, use, halfX, halfZ} = cabinet.room;
    check(Math.abs(at[0]) + halfX <= room.halfX - .08 && Math.abs(at[1]) + halfZ <= room.halfZ - .08,
      `${name}: the whole cabinet stands inside the room`);
    check(Math.abs(use[0]) <= room.halfX - .3 && Math.abs(use[1]) <= room.halfZ - .3,
      `${name}: the player stands to play inside the room`);
    for (const thing of room.things) {
      check(fromFloor(cabinet.room, thing.at) >= .5, `${name}: the cabinet stands clear of the ${thing.id}`);
      check(Math.hypot(use[0] - thing.at[0], use[1] - thing.at[1]) >= .5, `${name}: the player stands clear of the ${thing.id}`);
    }
    // A person at work in the building answers the use key within about two metres: the cabinet's must be its own.
    for (const person of room.people)
      check(Math.hypot(use[0] - person.at[0], use[1] - person.at[1]) > 2.5, `${name}: F at the cabinet is out of reach of the ${person.id} spot`);
    check(room.door && fromFloor(cabinet.room, room.door) >= 1.2 &&
      Math.hypot(use[0] - room.door[0], use[1] - room.door[1]) >= 1, `${name}: the cabinet and its player leave the door clear`);
    for (const other of placed.filter(item => item.house === cabinet.house)) {
      const apart = Math.abs(at[0] - other.room.at[0]) - halfX - other.room.halfX >= .1 ||
        Math.abs(at[1] - other.room.at[1]) - halfZ - other.room.halfZ >= .1;
      check(apart && fromFloor(other.room, use) >= .4 && fromFloor(cabinet.room, other.room.use) >= .4 &&
        Math.hypot(use[0] - other.room.use[0], use[1] - other.room.use[1]) >= 1.2,
      `${name}: the cabinet stands apart from ${other.game}'s`);
    }
    placed.push(cabinet);
  }
}

// 3. Each game's folder: an entry page that loads one module from the folder, code that imports only its own folder,
// the kit and the repository's libraries, no network request and no storage, and pure rules that a suite plays.
{
  const suites = readdirSync(join(ROOT, 'tools')).filter(name => /^test-.*\.mjs$/.test(name))
    .map(name => readFileSync(join(ROOT, 'tools', name), 'utf8'));
  for (const game of ARCADE_GAMES) {
    const name = game.id, folder = join(GAMES, game.id), pageFile = join(ROOT, gamePage(game.id));
    check(existsSync(pageFile) && statSync(pageFile).isFile(), `${name}: its folder has its entry page`);
    const page = readFileSync(pageFile, 'utf8');
    const scripts = [...page.matchAll(/<script\b([^>]*)>/gi)].map(match => match[1]);
    check(scripts.length === 1 && /\btype=["']module["']/.test(scripts[0]), `${name}: the page loads one module`);
    const entry = /\bsrc=["']([^"']+)["']/.exec(scripts[0] ?? '')?.[1] ?? '';
    check(entry.startsWith('./') && inside(folder, resolve(folder, entry)) && existsSync(resolve(folder, entry)),
      `${name}: from its own folder`);
    for (const link of page.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi))
      check(link[1].startsWith('./') || link[1].startsWith('data:'), `${name}: the page names nothing outside its folder (${link[1]})`);
    const files = walk(folder);
    for (const file of files.filter(path => /\.(?:m?js|html)$/.test(path))) {
      const text = code(readFileSync(file, 'utf8'));
      for (const [pattern, what] of FORBIDDEN) check(!pattern.test(text), `${name}: ${relative(ROOT, file)} uses no ${what}`);
    }
    for (const file of files.filter(path => /\.m?js$/.test(path))) importsOnly(file, [folder, KIT], name);
    const rules = join(folder, 'rules.js');
    check(existsSync(rules) && !IMPURE.test(code(readFileSync(rules, 'utf8'))), `${name}: its rules are a pure file`);
    check(suites.some(text => text.includes(`arcade/games/${game.id}/rules.js`)), `${name}: a headless suite plays its rules`);
  }
}

// 4. The kit and the registry import nothing from outside the arcade, and nothing in src/ imports a game.
{
  for (const file of walk(KIT).filter(path => /\.m?js$/.test(path))) {
    importsOnly(file, [KIT], 'the kit');
    const text = code(readFileSync(file, 'utf8'));
    for (const [pattern, what] of FORBIDDEN) check(!pattern.test(text), `the kit's ${relative(ROOT, file)} uses no ${what}`);
  }
  equal(namedModules(readFileSync(join(ARCADE, 'registry.js'), 'utf8')), [], 'the registry imports nothing');
  for (const file of walk(join(ROOT, 'src')).filter(path => /\.m?js$/.test(path))) {
    const names = namedModules(readFileSync(file, 'utf8'));
    for (const name of names.filter(item => item.startsWith('.'))) {
      const target = resolve(dirname(file), name);
      if (inside(ARCADE, target)) check(!inside(GAMES, target), `${relative(ROOT, file)} imports no game (${name})`);
    }
  }
  check(SCREEN.width === 224 && SCREEN.height === 288, 'the kit\'s screen is the cabinet\'s 224 by 288');
}

// 5. Both builds take each game's page from the registry, so a new line adds its page with nothing else changed.
{
  equal(Object.keys(arcadePages).sort(), ARCADE_GAMES.map(game => 'arcade-' + game.id).sort(), 'one page for each game');
  for (const game of ARCADE_GAMES) equal(arcadePages['arcade-' + game.id], join(ROOT, gamePage(game.id)), `${game.id}: its page`);
  for (const config of ['vite.config.js', 'tools/vite-qa.config.js'])
    check(/arcadePages/.test(readFileSync(join(ROOT, config), 'utf8')), `${config} builds the arcade's pages`);
}

// 6. The checker catches what it is for: a stand-in file that breaks each rule is caught.
{
  equal(namedModules("import a from './a.js';\nimport {b} from '../../../src/b.js';\nexport {c} from 'three';\nconst d = import('./d.js');\n// import e from 'e';"),
    ['./a.js', '../../../src/b.js', 'three', './d.js'], 'the checker finds every module a file names, and none in comments');
  check(dynamicImports('const m = import(name);') === 1, 'and an import by a computed name');
  for (const [text, what] of [['fetch("/x")', 'fetch'], ['new WebSocket(u)', 'WebSocket'], ['localStorage.setItem(k, v)', 'localStorage'],
    ['navigator.sendBeacon(u)', 'sendBeacon'], ["const u = 'https://example.org/x';", 'another server']])
    check(FORBIDDEN.some(([pattern]) => pattern.test(code(text))), `the checker catches ${what}`);
  check(!FORBIDDEN.some(([pattern]) => pattern.test(code('// never fetch() or localStorage here\nconst a = 1;'))),
    'and lets a comment name what the code never does');
  const crowded = {id: 'crowded', house: 'forge-shed', at: [-1.2, -.55], facing: 'south'};
  const placed = placeCabinet(crowded), room = roomOf(BUILDINGS.find(row => row.id === 'forge-shed'));
  check(room.things.some(thing => fromFloor(placed.room, thing.at) < .5), 'a cabinet set down on the forge\'s things would be caught');
}

// 7. How a new game waits (ARCADE-CABINET-MENDS, docs/ARCADE.md): a line that says reach 'preview' stands only where
// arcade-preview is on, a development switch only Preview turns on; 'players' stands wherever the arcade is on.
{
  equal([FEATURE_STATES[ARCADE_PREVIEW], REACHES], ['dev', ['preview', 'players']], 'arcade-preview is a development switch');
  const preview = createFeatureFlags({storage: null, qa: true, search: '?flags=tin-town-arcade,' + ARCADE_PREVIEW});
  const arcadeOnly = createFeatureFlags({storage: null, qa: true, search: '?flags=tin-town-arcade'});
  const players = createFeatureFlags({storage: null, qa: false, search: '?flags=tin-town-arcade,' + ARCADE_PREVIEW});
  check(!players.enabled(ARCADE_PREVIEW) && preview.enabled(ARCADE_PREVIEW), 'the players\' build never turns it on');
  const waits = {id: 'waits', reach: 'preview'}, ready = {id: 'ready', reach: 'players'};
  equal([reachable(waits, preview), reachable(waits, arcadeOnly), reachable(waits, players), reachable(waits, null)],
    [true, false, false, false], 'a game waiting for Claude\'s play stands only in Preview');
  equal([reachable(ready, preview), reachable(ready, arcadeOnly), reachable(ready, players)], [true, true, true],
    'a game Claude has played stands wherever the arcade is on');
  check(!reachable({id: 'unsaid'}, preview) && !reachable({id: 'odd', reach: 'everyone'}, preview),
    'a line that does not say, or says something else, stands nowhere');
  const pair = [{game: 'waits'}, {game: 'ready'}];
  equal([cabinetsFor(preview, pair, [waits, ready]), cabinetsFor(arcadeOnly, pair, [waits, ready])], [pair, [pair[1]]],
    'the land holds the cabinets its switches allow');
  equal(cabinetsFor(preview).length, CABINETS.length, 'in Preview every cabinet stands');
  for (const game of ARCADE_GAMES) check(game.reach === 'preview' || game.reach === 'players', `${game.id}: reach is said`);
  check(ARCADE_GAMES.find(game => game.id === 'hold-the-wall')?.reach === 'preview',
    'Hold the Wall waits in Preview until Claude has played a go of it at its cabinet');
  check(readFileSync(join(ROOT, 'start-preview.bat'), 'utf8').includes(',' + ARCADE_PREVIEW), 'Preview turns arcade-preview on');
}

console.log(`Arcade games: ${checks} checks passed for ${ARCADE_GAMES.length} game(s).`);
