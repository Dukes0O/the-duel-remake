import {HOME_SIDES} from './home-bounds.js';

export const DEED_PRICE = 120;
export const DEED_NEIGHBOURS = Object.freeze({north: 'tin-town', east: null, south: 'glasshouse', west: 'deck-town'});
export const DEED_WORD_HINTS = Object.freeze({
  north: 'Auntie Solder in Tin Town: bring her a kiosk bottle to open the Filter House plan.',
  east: 'Open waste: buy this deed at the cabinet.',
  south: 'Marigold: a crate of six greens or power food.',
  west: 'Captain Imre: ten twenty-litre cans of clean water.'});
export const DEED_CUES = Object.freeze({cabinet: 'home.deeds.cabinet', bid: 'home.deeds.bid', stone: 'home.deeds.stone',
  won: 'home.deeds.won', lost: 'home.deeds.lost', void: 'home.deeds.void', letter: 'home.vane.letter3'});
export const DEED_WORDS = Object.freeze({
  arrives: 'There is a man at your gate with a filing cabinet on a hand truck. You beat him on the Salt Flats. He says he is here about the land.',
  cabinet: "Every stretch of land out here has a deed. Somebody's buying them. She pays on time and she never asks the price. I'd like to work for someone who asks the price.",
  first: 'There are four deeds round your fence, one for each side. A deed is only as good as its marks on the ground.',
  bounds: 'People used to walk the edge of their land every year so nobody could say it was somewhere else. It was called beating the bounds.',
  word: "They won't sell. She'll write to you. She always writes.",
  bought: "It's yours. Interest is the only thing I've ever really loved, and you've paid cash, which is disappointing.",
  lost: "You'll pay her toll on that road now. So will your trucks. It's nothing personal. It's just every day.",
  walked: "That's a good deed, with three stones right where the paper says. Sign here.",
  wet: 'The third stone is clean. Its paint is still wet. The hint points six metres further out.',
  void: "That's a bad deed. Somebody moved the stones and forgot that stones have moss on the bottom.",
  crisp: "I only measure, sorry. I don't choose where. Sorry.",
  imre: 'That is clean water from a man with a fence, and Deck Town will remember it. Nothing to report.',
  marigold: "Nobody sells the ground under a friend's beans.",
  letter: 'You do make it difficult. I admire that, as I said. V.',
});

const count = n => Number.isSafeInteger(n) && n >= 0;
export function readableDeeds(home) {
  const d = home.deeds;
  if (d === null) return true;
  const sitting = n => count(n) && n <= home.raids.sittings;
  if (!d || Object.keys(d).length !== 6 || !sitting(d.opened) ||
      !(d.letter === null || sitting(d.letter) && d.letter >= d.opened) || home.filter.letter === null || d.opened <= home.filter.letter) return false;
  let bids = 0;
  for (const side of HOME_SIDES) {
    const r = d[side];
    if (!r || Object.keys(r).length !== 9 || ![null, 'neighbour', 'player', 'vane'].includes(r.holder) ||
        !['word', 'walked', 'read', 'bad', 'voided'].every(k => typeof r[k] === 'boolean') ||
        r.word && (!DEED_NEIGHBOURS[side] || r.holder !== 'neighbour') || r.holder === 'neighbour' && !r.word ||
        !Array.isArray(r.stones) || r.stones.length !== 3 || !r.stones.every(p => p && Object.keys(p).length === 3 &&
          Number.isFinite(p.x) && Number.isFinite(p.z) && typeof p.found === 'boolean') ||
        r.walked !== (r.stones.every(p => p.found) && ['player', 'neighbour'].includes(r.holder)) ||
        r.bad && (r.holder !== 'vane' || r.voided) || r.voided && r.bad ||
        !(r.bid === null || r.bid && Object.keys(r.bid).length === 2 && sitting(r.bid.sitting) &&
          r.bid.sitting >= d.opened && count(r.bid.price) && r.bid.price > 0 && r.bid.price < Number.MAX_SAFE_INTEGER) ||
        !sitting(r.changed) || r.changed < d.opened) return false;
    if (r.bid && r.holder === null) bids++;
  }
  return bids <= 1;
}
