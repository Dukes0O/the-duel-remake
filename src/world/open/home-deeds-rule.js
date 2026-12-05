import {controlKey} from '../../control-text.js';
import {muleDeskReady, muleNextBid} from './content/home-mule.js';
import {makeRng} from '../../rng.js';
import {LAND} from '../scablands-names.js';
import {HOME_SIDES, homeBounds} from './content/home-bounds.js';
import {DEED_PRICE, DEED_NEIGHBOURS, DEED_WORD_HINTS, DEED_CUES as C, DEED_WORDS as W} from './content/home-deeds.js';
import {hasHomeFolk} from './content/home-folk.js';
import {gateOf, groundPoint, pieceInLand, buildInLand} from './home-rule.js';
import {vanePlace} from './home-vane-rule.js';

const far = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const set = (home, side, fields) => ({...home, deeds: {...home.deeds,
  [side]: {...home.deeds[side], ...fields, changed: home.raids.sittings}}});
const holds = r => ['player', 'neighbour'].includes(r.holder);
const neighbourName = side => ({north: 'Tin Town', south: 'the Glasshouse', west: 'Deck Town'})[side];
export function deedGateSide(home) {
  const gate = gateOf(home), b = homeBounds(home);
  return gate ? gate.axis === 'x' ? gate.j <= b.j0 ? 'north' : 'south' : gate.i <= b.i0 ? 'west' : 'east' : null;
}
export const deedToll = home => home.deeds?.[deedGateSide(home)]?.holder === 'vane' ? 1 : 0;
export function deedCabinet(home) {
  const gate = gateOf(home), at = gate ? pieceInLand(gate) : groundPoint(10, 0);
  // Beside the gate, outside the road through it and away from the kiosk.
  return gate?.axis === 'z' ? {x: at.x - (deedGateSide(home) === 'west' ? 10 : -10), z: at.z + 18} :
    {x: at.x + 18, z: at.z - (deedGateSide(home) === 'south' ? -10 : 10)};
}
export function deedSlot(home, side) {
  const p = deedCabinet(home), n = HOME_SIDES.indexOf(side);
  return {x: p.x + (n - 1.5) * 3, z: p.z + 2};
}
function stonesFor(home, side, seed) {
  const b = homeBounds(home), rng = makeRng(seed ^ Math.imul(HOME_SIDES.indexOf(side) + 1, 0x64656564));
  const horizontal = ['north', 'south'].includes(side);
  return [0, 1, 2].map(n => {
    const along = (n + .5) / 3, out = rng.int(12, 22);
    const i = horizontal ? b.i0 + (b.i1 - b.i0) * along : side === 'west' ? b.i0 - out : b.i1 + out;
    const j = horizontal ? side === 'north' ? b.j0 - out : b.j1 + out : b.j0 + (b.j1 - b.j0) * along;
    return {...groundPoint(i, j), found: false};
  });
}
export function oldDeedStone(home, side) {
  const p = home.deeds[side].stones[2];
  return {x: p.x + (side === 'east' ? 6 : side === 'west' ? -6 : 0),
    z: p.z + (side === 'south' ? 6 : side === 'north' ? -6 : 0)};
}
export function earnDeedWords(home, marks = []) {
  if (!home.deeds) return home;
  const given = {north: home.filter.plan, west: home.filter.favour || marks.includes('deeds/word/deck-town'),
    south: hasHomeFolk(home, 'growers') || marks.includes('deeds/word/glasshouse')};
  for (const side of HOME_SIDES) if (given[side] && home.deeds[side].holder === null)
    home = set(home, side, {holder: 'neighbour', word: true, walked: home.deeds[side].stones.every(p => p.found)});
  return home;
}
export function finishDeeds(home) {
  return home.deeds && home.deeds.letter === null && HOME_SIDES.every(s => home.deeds[s].holder !== null)
    ? {...home, deeds: {...home.deeds, letter: home.raids.sittings}} : home;
}
export function openDeedSitting(home, seed, marks = []) {
  const sitting = home.raids.sittings;
  if (!home.deeds) {
    if (home.filter.letter === null || sitting <= home.filter.letter) return home;
    const badSide = home.vane.land?.side;
    const sides = Object.fromEntries(HOME_SIDES.map(side => [side, {holder: side === badSide ? 'vane' : null,
      word: false, bid: null, stones: stonesFor(home, side, seed), walked: false, read: false,
      bad: side === badSide, voided: false, changed: sitting}]));
    home = {...home, deeds: {opened: sitting, letter: null, ...sides}};
  }
  home = earnDeedWords(home, marks);
  // A single active bid gives every offered side the full two sittings.
  for (const side of HOME_SIDES) {
    const r = home.deeds[side];
    if (r.holder === null && r.bid && sitting >= r.bid.sitting + 2)
      home = set(home, side, {holder: 'vane'});
  }
  if (!HOME_SIDES.some(s => home.deeds[s].holder === null && home.deeds[s].bid)) {
    const side = HOME_SIDES.find(s => home.deeds[s].holder === null);
    if (side) home = set(home, side, {bid: {sitting, price: DEED_PRICE}});
  }
  return finishDeeds(home);
}
export const deedOutbidPrice = (home, side) => home.deeds?.[side]?.bid && muleDeskReady(home)
  ? home.deeds[side].bid.price - 19
  : (home.deeds?.[side]?.bid?.price ?? DEED_PRICE) + (DEED_NEIGHBOURS[side] ? 1 : 0);
export function buyHomeDeed(home, side) {
  const r = home.deeds?.[side];
  if (!r || r.holder !== null || !r.bid && DEED_NEIGHBOURS[side]) return home;
  const price = deedOutbidPrice(home, side);
  return home.scrap < price ? home : set({...home, scrap: home.scrap - price}, side,
    {holder: 'player', walked: r.stones.every(p => p.found)});
}
export function findDeedStone(home, side, index) {
  const r = home.deeds?.[side];
  if (!r?.read || !(holds(r) || r.bad) || r.stones[index]?.found !== false) return home;
  const stones = r.stones.map((p, n) => n === index ? {...p, found: true} : p);
  return set(home, side, {stones, walked: holds(r) && stones.every(p => p.found)});
}
export function voidHomeDeed(home, side) {
  const r = home.deeds?.[side];
  if (!r?.bad || !r.read || !r.stones.every(p => p.found)) return home;
  const p = oldDeedStone(home, side);
  home = {...home, vane: {...home.vane, land: home.vane.land?.side === side ? null : home.vane.land}};
  return earnDeedWords(set(home, side, {holder: null, bid: null, bad: false, voided: true,
    stones: [...r.stones.slice(0, 2), {...p, found: true}]}));
}
export function deedHints(home, side) {
  const stones = home.deeds[side].stones;
  const places = ['by the leaning post', 'where the road goes up and thinks better of it', 'under the sign that says Do Not Dig Here'];
  const corner = groundPoint(0, 0);
  return [W.bounds, ...stones.map((p, n) => {
    const dx = Math.round(p.x - corner.x), dz = Math.round(p.z - corner.z);
    return `The ${side} side's stone ${n + 1} is ${places[n]}, ${Math.abs(dx)} metres ${dx < 0 ? 'west' : 'east'} and ${Math.abs(dz)} metres ${dz < 0 ? 'north' : 'south'} of your original north-west corner.`;
  })];
}
export function deedMarks(home) {
  if (!home.deeds) return [];
  return HOME_SIDES.flatMap(s => {
    const r = home.deeds[s];
    return [r.holder && 'deeds/' + s, r.holder && `deeds/${s}/${r.holder}`,
      r.word && DEED_NEIGHBOURS[s] && 'deeds/word/' + DEED_NEIGHBOURS[s],
      r.walked && 'deeds/walked/' + s, r.voided && 'vane/deed-voided'];
  }).filter(Boolean);
}
export function deedNews(home) {
  if (!home.deeds) return [];
  return [...(muleDeskReady(home) ? [muleNextBid(home) ? `Mr Pell says her next bid is on the ${muleNextBid(home)} side. She bids twenty scrap more than she needs.` : 'Mr Pell has no further bid to warn you about.'] : []), ...(home.deeds.letter !== null ? [W.letter, 'The Tollkeeper says that her next move may be a polite raid.'] : []),
    ...[...HOME_SIDES].sort((a, b) => (home.deeds[a].holder === null && home.deeds[a].bid ? -2 : home.deeds[a].bad ? -1 : 0) -
      (home.deeds[b].holder === null && home.deeds[b].bid ? -2 : home.deeds[b].bad ? -1 : 0)).flatMap(side => {
      const r = home.deeds[side];
      if (r.bad) return [`The Tollkeeper can read Mrs Vane's ${side} deed at the cabinet. Its stones may be worth a look.`];
      if (r.holder === 'vane') return [`Mrs Vane holds the ${side} side. It cannot grow.`, ...(deedGateSide(home) === side ? [W.lost] : [])];
      if (r.holder) return [`The ${side} side is held by ${r.word ? neighbourName(side) + ' on their word' : 'you'}. ${r.walked ? 'Its bounds are walked.' : 'Read its three hints at the cabinet and walk its stones.'}`];
      return r.bid ? [`Mrs Vane has bid on the ${side} side. You've got two sittings to beat her price. I'd do it myself, but I enjoy watching.`,
        `Her price is ${r.bid.price} scrap. Pay ${deedOutbidPrice(home, side)} at its cabinet slot before sitting ${r.bid.sitting + 2}.`] :
        [DEED_NEIGHBOURS[side] ? `Earn ${neighbourName(side)}'s word for the ${side} side.` : `The Tollkeeper sells the ${side} side for ${DEED_PRICE} scrap.`];
    })];
}
export function deedPeopleRows(home, rows) {
  if (!home?.deeds) return rows;
  const p = deedCabinet(home), town = LAND.at('tin-town');
  return [...rows.filter(r => r.id !== 'the-tollkeeper'), {id: 'the-tollkeeper', figure: 'walker-2',
    routine: {day: {kind: 'post', at: ['tin-town', p.x - town.x, p.z - town.z - 1.5], task: 'stand'}}}];
}

// The same target is used to reserve F from ordinary greetings and to carry out its physical action.
export function deedTarget(home, view) {
  if (!view.homeGround || !home?.deeds || view.homeTalking || view.fighter?.knockedDown || Math.abs(view.speedKmh ?? 0) >= 1.5) return null;
  const p = view.onFoot ? view.fighter?.position : view.carPosition;
  if (!p) return null;
  for (const side of HOME_SIDES) {
    const r = home.deeds[side];
    if (r.read && (holds(r) || r.bad)) {
      if (r.bad && r.stones.every(s => s.found) && far(p, oldDeedStone(home, side)) <= 2.5) return {kind: 'old', side};
      const index = r.stones.findIndex(s => !s.found && far(p, s) <= 2.5);
      if (index >= 0) return {kind: 'stone', side, index};
    }
    if (far(p, deedSlot(home, side)) <= 1.4) return {kind: 'slot', side};
  }
  if (!view.onFoot) return null;
  const imre = view.people?.find(r => r.id === 'captain-imre'), marigold = view.people?.find(r => r.id === 'marigold');
  if (home.deeds.west.holder === null) {
    if (far(p, imre?.position) <= 3) return {kind: 'water'};
    if (home.filter.cans < 10) {
      const tank = home.builds.find(b => b.kind === 'tank' && b.stage === 4 && far(p, buildInLand(b)) <= 4);
      if (tank) return {kind: 'can', tank};
    }
  }
  if (home.deeds.south.holder === null && far(p, marigold?.position) <= 3) return {kind: 'food'};
  if (far(p, deedCabinet(home)) <= 2) return {kind: 'cabinet'};
  return null;
}
export function stepDeeds(home, view, tap = false) {
  const target = deedTarget(home, view), events = [], lines = [];
  let prompt = '';
  if (!target) return {home, prompt, used: false, events, lines};
  const {kind, side, index} = target, r = home.deeds[side];
  const emit = key => events.push({type: 'homeCue', cue: C[key]});
  if (kind === 'slot') {
    const price = deedOutbidPrice(home, side);
    prompt = r.bad || holds(r) ? `Press ${controlKey('play', 'interact')} to read the ${side} deed and its three stone hints.` : r.holder === 'vane' ?
      `Mrs Vane holds the ${side} deed. It is settled.` : r.bid || !DEED_NEIGHBOURS[side] ?
        `Press ${controlKey('play', 'interact')} to buy the ${side} deed for ${price} scrap. You have ${home.scrap} scrap.` :
        `Earn the neighbour's word for the ${side} deed.`;
    prompt += ' ' + DEED_WORD_HINTS[side];
    if (tap && (r.bad || holds(r))) { home = set(home, side, {read: true}); lines.push(...deedHints(home, side)); emit('cabinet'); }
    else if (tap) { const bought = buyHomeDeed(home, side); if (bought !== home) { home = bought; lines.push(W.bought); emit('won'); } }
  } else if (kind === 'stone' || kind === 'old') {
    prompt = kind === 'old' ? `Press ${controlKey('play', 'interact')} to turn over the old stone. The moss is underneath.` : `Press ${controlKey('play', 'interact')} to mark stone ${index + 1} on the ${side} side.`;
    if (tap) {
      home = kind === 'old' ? voidHomeDeed(home, side) : findDeedStone(home, side, index);
      emit(kind === 'old' ? 'void' : 'stone');
      if (kind === 'old') { lines.push(W.void); if (view.crispMet) lines.push(W.crisp); }
      else if (r.bad && index === 2) lines.push(W.wet);
      else if (home.deeds[side].walked) { lines.push(W.walked); emit('won'); }
    }
  } else if (kind === 'can') {
    prompt = `Press ${controlKey('play', 'interact')} to fill a twenty-litre can of clean water. You have ${home.filter.cans} of ten.`;
    if (tap && target.tank.litres >= 20) {
      home = {...home, filter: {...home.filter, cans: home.filter.cans + 1},
        builds: home.builds.map(b => b === target.tank ? {...b, litres: b.litres - 20} : b)};
      emit('cabinet');
    }
  } else if (kind === 'water' || kind === 'food') {
    const food = kind === 'food' && ['vegetables', 'foods'].flatMap(store => Object.keys(home[store]).map(id => ({store, id})))
      .find(({store, id}) => home[store][id] >= 6);
    prompt = kind === 'water' ? `Press ${controlKey('play', 'interact')} to give Captain Imre ten twenty-litre cans of clean water.` :
      `Press ${controlKey('play', 'interact')} to give Marigold a crate of six portions of one green or power food from your beds.`;
    if (tap && (kind === 'water' ? home.filter.cans === 10 : food)) {
      home = kind === 'water' ? {...home, filter: {...home.filter, cans: 0, favour: true}} :
        {...home, [food.store]: {...home[food.store], [food.id]: home[food.store][food.id] - 6}};
      home = set(home, kind === 'water' ? 'west' : 'south', {holder: 'neighbour', word: true,
        walked: home.deeds[kind === 'water' ? 'west' : 'south'].stones.every(p => p.found)});
      lines.push(kind === 'water' ? W.imre : W.marigold, W.word); emit('won');
    }
  } else {
    prompt = `Press ${controlKey('play', 'interact')} to hear the Tollkeeper. Stand by a labelled deed slot to read it or buy it.`;
    if (tap) { lines.push(W.cabinet, W.first); emit('cabinet'); }
  }
  return {home: finishDeeds(home), prompt, used: tap, events, lines};
}
