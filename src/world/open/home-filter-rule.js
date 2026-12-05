import {controlKey} from '../../control-text.js';
import {collectionMissing} from './content/home-collection.js';
import {homePointInside} from './content/home-bounds.js';
// Plain rules and supplied clocks. The view only reads their result.
import {FILTER_CUES as C, FILTER_PLACES as P, FILTER_WORDS as W} from './content/home-filter.js';
import {buildInLand, buildingDoor, groundPoint, toGrid, homeLoadKg} from './home-rule.js';
import {hasHomeFolk} from './content/home-folk.js';
import {haulKnockKg} from '../jobs/steps/haul.js';
import {HOME_LOAD_STACK} from './content/home-ground.js';

const DAY = 86400;
const far = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const set = (home, fields) => ({...home, filter: {...home.filter, ...fields}});
const cell = p => { const g = toGrid(p.x, p.z); return {i: Math.floor(g.a), j: Math.floor(g.b)}; };
const same = (a, b) => a.i === b.i && a.j === b.j;
export const filterBuild = home => home.builds.find(b => b.kind === 'filter');
export function filterInvitation(home, marks = []) {
  const f = home.filter, v = home.vane, sitting = home.raids.sittings;
  if (f.invited !== null) return home;
  if (v.bottle === 'tested' || marks.includes('vane/bottle-tested')) return set(home, {invited: sitting, reason: 'bottle'});
  if (v.noBuying && f.refused === null) home = set(home, {refused: sitting});
  const reason = v.torn !== null && sitting > v.torn ? 'torn' :
    home.filter.refused !== null && sitting > home.filter.refused ? 'forbid' :
      v.kiosk && sitting >= v.note.posted + 4 ? 'standing' : null;
  return reason ? set(home, {invited: sitting, reason}) : home;
}
export function openFilterSitting(home, marks = []) {
  home = filterInvitation(home, marks);
  const f = home.filter, sitting = home.raids.sittings;
  if (f.clean === null || sitting <= f.clean || f.letter !== null) return home;
  return {...set(home, {letter: sitting}), vane: {...home.vane,
    closed: home.vane.kiosk && home.vane.torn === null ? sitting : home.vane.closed}};
}
export function readFilterPlan(home) {
  return home.filter.invited !== null && !home.filter.plan ? set(home, {plan: true}) : home;
}
// Find an open trench along grid cells, avoiding the standing buildings, plants and boxes.
export function filterPipeRoute(home, proposed = filterBuild(home)) {
  if (proposed && proposed === filterBuild(home) && home.filter.route.length) return home.filter.route;
  const tank = proposed && home.builds.filter(b => b.kind === 'tank' && b.stage === 4)
    .sort((a, b) => far(buildInLand(a), buildInLand(proposed)) - far(buildInLand(b), buildInLand(proposed)))[0];
  const hut = proposed && home.builds.filter(b => b.kind === 'hut' && b.stage === 4)
    .sort((a, b) => far(buildingDoor(a), buildingDoor(proposed)) - far(buildingDoor(b), buildingDoor(proposed)))[0];
  if (!tank || !hut) return [];
  const blocks = [...home.builds.filter(b => b !== proposed && b.kind !== 'filter'), proposed];
  const blocked = p => blocks.some(b => {
    const at = buildInLand(b);
    const point = groundPoint(p.i + .5, p.j + .5);
    return Math.abs(point.x - at.x) < at.width / 2 && Math.abs(point.z - at.z) < at.depth / 2;
  }) || home.boxes.some(b => same(b, p)) || home.beds.some(b => p.i >= b.i && p.i < b.i + (b.turn % 2 ? 2 : 1) &&
    p.j >= b.j && p.j < b.j + (b.turn % 2 ? 1 : 2)) || home.well && same(home.well, p) ||
    home.pond && p.i >= home.pond.i && p.i < home.pond.i + 2 && p.j >= home.pond.j && p.j < home.pond.j + 2;
  const path = (start, end) => {
    const queue = [[start]], seen = new Set([`${start.i}/${start.j}`]);
    for (let n = 0; n < queue.length; n++) {
      const route = queue[n], last = route.at(-1);
      if (same(last, end)) return route;
      for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const p = {i: last.i + di, j: last.j + dj}, key = `${p.i}/${p.j}`;
        if (!homePointInside(home, p) || seen.has(key) || blocked(p)) continue;
        seen.add(key); queue.push([...route, p]);
      }
    }
    return [];
  };
  const a = path(cell(buildingDoor(tank)), cell(buildingDoor(proposed)));
  const b = path(cell(buildingDoor(proposed)), cell(buildingDoor(hut)));
  return a.length && b.length ? [...a, ...b.slice(1)] : [];
}
export const filterTrenchReady = home => {
  const route = filterPipeRoute(home);
  return !!route.length && route.every(p => home.ditch.some(d => same(d, p)));
};
export function filterPlacement(home, row) {
  if (!home.filter?.plan) return 'filterPlan';
  if (filterBuild(home)) return 'buildExists';
  if (!home.builds.some(b => b.kind === 'tank' && b.stage === 4 && far(buildInLand(b), buildInLand(row)) <= 8)) return 'filterTank';
  const route = filterPipeRoute(home, row);
  return !route.length || route.length * 2 > 18 ? 'filterPipeReach' : null;
}
export function loadFilterSand(home, source) {
  const f = home.filter;
  if (!f.plan || !['shore', 'wash'].includes(source) || f.bags + f.cargo.length >= 4 || f.cargo.length >= 2 ||
      homeLoadKg(home) + 400 > 9000 || source === 'shore' && f.shoreTaken > 0 && !f.favour) return home;
  return set(home, {cargo: [...f.cargo, source], shoreTaken: f.shoreTaken + (source === 'shore' ? 1 : 0)});
}
export function tipFilterSand(home, moment = home.lastSeen) {
  const f = home.filter;
  if (filterBuild(home)?.stage !== 4 || !f.cargo.length) return home;
  const [source, ...cargo] = f.cargo;
  return set(home, {cargo, bags: f.bags + 1, source: source === 'wash' || f.source === 'wash' ? 'wash' : 'shore',
    sandReady: f.bags === 3 ? Math.max(moment ?? 0, home.lastSeen ?? 0) : f.sandReady});
}
export function splitFilterBag(home, view) {
  const f = home.filter;
  return !view.onFoot && view.homeVehicle === 'flatbed' && f.cargo.length && (view.severeHit || haulKnockKg(400, view.hitKmh, view.difficulty) > 0)
    ? set(home, {cargo: f.cargo.slice(1)}) : home;
}
export function fillFilterCan(home, tank) {
  if (home.filter.favour || home.filter.cans >= 10 || !home.builds.includes(tank) || tank.kind !== 'tank' || tank.stage !== 4 || tank.litres < 20) return home;
  return {...set(home, {cans: home.filter.cans + 1}), builds: home.builds.map(b => b === tank ? {...b, litres: b.litres - 20} : b)};
}
export function favourFilter(home) {
  if (home.filter.favour) return home;
  if (home.filter.cans === 10) return set(home, {cans: 0, favour: true});
  return home.scrap >= 4 ? {...set(home, {favour: true}), scrap: home.scrap - 4} : home;
}
export function buyFilterSalt(home) {
  return home.filter.favour && !home.filter.salt && home.scrap >= 2
    ? {...set(home, {salt: true}), scrap: home.scrap - 2} : home;
}
export function layFilterPipe(home, moment = home.lastSeen) {
  return home.filter.lengths && home.filter.pipe < 6 && filterBuild(home)?.stage === 4 && filterTrenchReady(home)
    ? set(home, {pipe: home.filter.pipe + 1,
      pipeDone: home.filter.pipe === 5 ? Math.max(moment ?? 0, home.lastSeen ?? 0) : null}) : home;
}
export function filterWater(home, moment = home.lastSeen) {
  if (collectionMissing(home, 'filter')) return 'brown';
  const f = home.filter;
  if (f.skin === null) return 'dry';
  const elapsed = Math.max(0, (moment ?? f.skin) - f.skin);
  if (elapsed < (f.source === 'wash' ? 3 : 2) * DAY || !f.crank) return 'nearly';
  return f.source === 'wash' && Math.max(0, (moment ?? f.skin) - (f.scraped ?? f.skin)) >= 5 * DAY ? 'trickle' : 'clear';
}
export function advanceFilter(home, supplied) {
  if (!Number.isFinite(supplied) || supplied < 0) return home;
  const moment = Math.max(supplied, home.lastSeen ?? supplied), f = home.filter;
  const trench = filterBuild(home)?.stage === 4 && filterTrenchReady(home);
  if (trench && hasHomeFolk(home, 'mr-penny') && f.pipe < 6) {
    home = set(home, {pipeBegan: f.pipeBegan ?? moment});
    if (moment - home.filter.pipeBegan >= 3600) home = set(home, {pipe: 6, pipeDone: home.filter.pipeBegan + 3600});
  }
  if (home.filter.skin === null && home.filter.bags === 4 && home.filter.pipe === 6 && filterBuild(home)?.stage === 4)
    home = set(home, {skin: Math.max(home.filter.sandReady ?? moment, home.filter.pipeDone ?? moment),
      scraped: Math.max(home.filter.sandReady ?? moment, home.filter.pipeDone ?? moment)});
  if (home.filter.clean === null && ['clear', 'trickle'].includes(filterWater(home, moment))) home = set(home, {clean: home.raids.sittings});
  return home;
}
export function scrapeFilter(home, moment) {
  return filterWater(home, moment) === 'trickle' ? set(home, {scraped: Math.max(moment, home.lastSeen ?? moment, home.filter.scraped ?? 0)}) : home;
}
export function filterBoardLines(home) {
  const f = home.filter;
  if (!f || f.invited === null) return [];
  if (f.letter !== null) return [...(home.vane.closed != null && home.vane.torn === null ? [W.closed] : []), W.letter, 'Mrs Vane has turned her attention to the deeds of the land.'];
  if (!f.plan) return [(f.reason === 'standing' ? 'Wren says, "' : 'Auntie Solder says, "') +
    (W[f.reason] ?? 'Come and see me about your water.') + '"'];
  if (!filterBuild(home)) return [`Auntie Solder has drawn the Filter House plan. Press ${controlKey('foot', 'homePiece')} to find its mark. Bring shed tin and two timber bundles.`];
  return [`The Filter House has ${f.bags} of four sand bags, ${f.pipe} of six pipes, ${f.salt ? 'a five-kilo salt sack' : 'no salt yet'}, and ${f.crank ? 'a working salt cell' : 'a crank waiting to be wound'}.`,
    filterWater(home) === 'dry' ? 'Dig the marked trench with the digger. Sand and joined pipe start the water.' :
      filterWater(home) === 'nearly' ? 'The water is nearly clean. The living skin is still growing. Auntie Solder can explain why.' :
        filterWater(home) === 'trickle' ? `The Wash sand has clogged. Hold ${controlKey('play', 'interact')} at the sand box for five seconds to scrape its top.` : W.clean];
}
export function filterMarks(home) {
  return [home.filter?.clean !== null && home.filter?.clean !== undefined && 'home/water-clean',
    home.vane?.closed !== null && home.vane?.closed !== undefined && 'vane/kiosk-closed'].filter(Boolean);
}

export function filterPeopleRows(home, rows, partOfDay) {
  if (!home?.filter || home.filter.invited === null) return rows;
  const asPlace = p => { const town = P.auntie; return ['tin-town', p.x - town.x + 26.25, p.z - town.z + 8.375]; };
  const post = (row, at, task = 'stand') => ({...row, routine: {day: {kind: 'post', at: asPlace(at), task}}});
  let next = rows.map(row => row.id === 'auntie-solder' && home.filter.clean === null ? post(row, P.auntie, 'cook') : row);
  if (!home.filter.plan) return next;
  next = next.filter(row => row.id !== 'captain-imre' && (hasHomeFolk(home, 'mr-penny') || row.id !== 'mr-penny'));
  next.push({id: 'captain-imre', figure: 'walker-1', routine: {day: {kind: 'post', at: asPlace({...P.shore, z: P.shore.z - 2}), task: 'stand'}}});
  if (!hasHomeFolk(home, 'mr-penny')) next.push({id: 'mr-penny', figure: 'walker-3',
    routine: {day: {kind: 'post', at: asPlace(P.penny), task: 'stand'}}});
  const build = filterBuild(home), resident = home.folk.find(p => p.arrived && (p.id !== 'mr-penny' || home.filter.pipe === 6));
  if (build?.stage === 4 && home.filter.crank && resident && partOfDay !== 'dark') {
    const at = buildInLand(build);
    next = next.map(row => row.id === (resident.id === 'growers' ? 'marigold' : resident.id)
      ? {...post(row, {x: at.x + 2.5, z: at.z}, 'cook'), filterCrank: true} : row);
  } else if (build?.stage === 4 && home.filter.pipeBegan !== null && home.filter.pipe < 6 && partOfDay !== 'dark') {
    next = next.map(row => row.id === 'mr-penny' && row.homeArrived ? post(row, buildingDoor(build), 'cook') : row);
  }
  return next;
}

// Give held machine work priority over a nearby resident's ordinary greeting.
export function filterOwnsUse(home, view) {
  if (!view.homeGround || !home?.filter || home.filter.invited === null || !view.onFoot) return false;
  const point = view.fighter?.position;
  if (far(point, P.auntie) <= 3 || !hasHomeFolk(home, 'mr-penny') && far(point, P.penny) <= 4 && !home.filter.lengths) return true;
  const row = filterBuild(home);
  if (row?.stage !== 4) return false;
  const at = buildInLand(row);
  return far(point, {x: at.x + 2.5, z: at.z}) <= 1.8 && home.filter.salt && !home.filter.crank ||
    far(point, {x: at.x - 1.1, z: at.z + 1}) <= 1.8 && filterWater(home) === 'trickle';
}

// F is a physical action at a place. No dialogue menu chooses a source or spends scrap.
export function stepFilter(home, previous, view, dt, {tap = false, loadTap = false, moment = home.lastSeen} = {}) {
  let state = {...previous, held: 0}, prompt = '', used = false;
  const events = [], lines = [], point = view.onFoot ? view.fighter?.position : view.carPosition;
  const active = point && !view.homeTalking && !view.fighter?.knockedDown && Math.abs(view.speedKmh ?? 0) < 1.5;
  const emit = name => events.push({type: 'homeCue', cue: C[name]});
  const change = (next, sound, words) => { if (next !== home) { home = next; if (sound) emit(sound); if (words) lines.push(words); } used = true; };
  if (!home.filter.plan) {
    if (active && home.filter.invited !== null && far(point, P.auntie) <= 3) {
      prompt = `Press ${controlKey('play', 'interact')} to hear Auntie Solder's Filter House plan.`;
      if (tap) change(readFilterPlan(home), 'build', W.plan + ' ' + W.sources);
    }
    return {home, state, prompt, used, events, lines};
  }
  const unbroken = splitFilterBag(home, view);
  if (unbroken !== home) { home = unbroken; emit('spill'); lines.push(W.spill); }
  if (!active) return {home, state, prompt, used, events, lines};
  const row = filterBuild(home), at = row && buildInLand(row);
  const truck = !view.onFoot && view.homeVehicle === 'flatbed';
  const near = target => far(point, target) <= 4;
  if (near(P.auntie)) { prompt = `Press ${controlKey('play', 'interact')} to ask why the sand needs time.`; if (tap) { lines.push(W.fact); used = true; } }
  const tin = {...P.shore, x: P.shore.x - 5};
  if (near(tin)) {
    prompt = !home.filter.favour ? W.favour + ` Press ${controlKey('play', 'interact')} here to hand over the water or pay four scrap.` :
      home.filter.salt ? 'Captain Imre has put your good turn in the log.' : `Press ${controlKey('play', 'interact')} to buy five kilos of salt for two scrap.`;
    if (tap) { if (!home.filter.favour) change(favourFilter(home), 'sand'); else change(buyFilterSalt(home), 'crank', W.salt); }
  } else if (truck && (near(P.shore) || near(P.wash))) {
    const source = near(P.shore) ? 'shore' : 'wash';
    prompt = home.filter.cargo.length >= 2 ? 'Two bags weigh eight hundred kilos. Take these home before loading more.' :
      source === 'shore' && home.filter.shoreTaken > 0 && !home.filter.favour ? W.favour :
        `Tap ${controlKey('play', 'interact')} to load one four-hundred-kilo bag of ${source === 'shore' ? 'clean shore' : 'Wash'} sand.`;
    if (loadTap) change(loadFilterSand(home, source), 'sand', source === 'shore' ? W.imre : null);
  } else if (truck && row?.stage === 4 && far(point, at) <= 5 && home.filter.cargo.length) {
    prompt = `Tap ${controlKey('play', 'interact')} to lower one bulk bag into the sand box.`;
    if (loadTap) { const dirty = home.filter.cargo[0] === 'wash'; change(tipFilterSand(home, moment), 'sand', dirty ? W.dirty : null); }
  } else if (truck && row?.stage === 0 && far(point, at) <= 5 && home.filter.load === 'bed') {
    prompt = `Tap ${controlKey('play', 'interact')} to set down the Filter House tin.`;
    if (loadTap) change(set(home, {load: {i: row.i, j: row.j}}), 'build');
  } else if (truck && row?.stage === 0 && home.filter.load !== 'used' && home.filter.load !== 'bed' &&
      near(home.filter.load === 'stack' ? HOME_LOAD_STACK : groundPoint(home.filter.load.i, home.filter.load.j)) && homeLoadKg(home) + 440 <= 9000) {
    prompt = `Tap ${controlKey('play', 'interact')} to load the Filter House tin. It is the same load as a shed.`;
    if (loadTap) change(set(home, {load: 'bed'}), 'build');
  } else if (view.onFoot && near(P.penny) && !hasHomeFolk(home, 'mr-penny') && !home.filter.lengths) {
    prompt = `Press ${controlKey('play', 'interact')} to collect six three-metre pipes from Mr Penny.`;
    if (tap) change(set(home, {lengths: true}), 'pipe', W.store);
  } else {
    const tank = home.builds.find(b => b.kind === 'tank' && b.stage === 4 && near(buildInLand(b)));
    if (tank && !home.filter.favour && home.filter.cans < 10) {
      prompt = `Press ${controlKey('play', 'interact')} to fill a twenty-litre can for Deck Town. You have ${home.filter.cans} of ten.`;
      if (tap) change(fillFilterCan(home, tank), 'sand');
    }
    const route = filterPipeRoute(home), pipeAt = route[Math.min(route.length - 1, Math.floor(home.filter.pipe * route.length / 6))];
    if (view.onFoot && pipeAt && near(groundPoint(pipeAt.i + .5, pipeAt.j + .5)) && home.filter.pipe < 6) {
      prompt = !filterTrenchReady(home) ? 'Use the digger to cut the marked pipe trench first.' : hasHomeFolk(home, 'mr-penny') ?
        'Mr Penny is laying the pipe. It takes one real hour.' : !home.filter.lengths ? 'Mr Penny has six pipes at his Dead Mall store.' : `Press ${controlKey('play', 'interact')} to lay the next three-metre pipe in the trench.`;
      if (tap && !hasHomeFolk(home, 'mr-penny')) change(layFilterPipe(home, moment), 'pipe');
    }
    if (view.onFoot && row?.stage === 4) {
      const crank = {x: at.x + 2.5, z: at.z}, sand = {x: at.x - 1.1, z: at.z + 1};
      const action = far(point, crank) <= 1.8 && home.filter.salt && !home.filter.crank ? 'crank' :
        far(point, sand) <= 1.8 && filterWater(home, moment) === 'trickle' ? 'scrape' : null;
      if (action) {
        prompt = action === 'crank' ? `Hold ${controlKey('play', 'interact')} for ten seconds to wind the salt cell.` : `Hold ${controlKey('play', 'interact')} for five seconds to scrape two centimetres off the sand.`;
        state = {action, held: view.interact ? (previous?.action === action ? previous.held ?? 0 : 0) + dt : 0};
        used = !!view.interact;
        if (state.held >= (action === 'crank' ? 10 : 5)) {
          change(action === 'crank' ? set(home, {crank: true}) : scrapeFilter(home, moment), action, action === 'crank' ? W.chlorine : null);
          state.held = 0;
        }
      }
    }
  }
  return {home, state, prompt, used, events, lines};
}
