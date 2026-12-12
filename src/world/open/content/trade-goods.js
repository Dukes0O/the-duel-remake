// RADIO-GOODS: the four goods the radio's trade carries (docs/story/the-radio.md, section 3.1, and
// docs/board/cards/RADIO-GOODS.md), as loads a player packs, carries and can lose on the road. Every number of the goods
// is here; src/world/open/trade-rule.js holds what they do and src/world/open/parts/trade.js runs them. Nothing here is
// saved here. RADIO-WANTS calculates the price from these set prices and the world's facts.
export const TRADE_PLACE_IDS = Object.freeze(['diner', 'tin-town', 'glasshouse', 'radio-hill', 'bus-ring', 'ships', 'old-tam']);
export const SET_PRICES = Object.freeze({eggs: 24, water: 16, fuel: 25, parts: 20});

// Each good: its words, its weight on a vehicle, and what one load holds. A crate of eggs is the Timber Road's crate as
// it is (TIMBER in content/home-timber.js: 80 kg, 12 eggs); four 20-litre cans of water ride in a crate of the same
// weight; a full 200-litre drum of fuel weighs about 190 kg with its steel; a box of parts off a wreck about 30 kg.
export const TRADE_GOODS = Object.freeze({
  eggs: Object.freeze({id: 'eggs', words: 'a crate of eggs', name: 'crate of eggs', kg: 80, eggs: 12}),
  water: Object.freeze({id: 'water', words: 'four cans of water', name: 'cans of water', kg: 80, litres: 80, cans: 4}),
  fuel: Object.freeze({id: 'fuel', words: 'a drum of fuel', name: 'drum of fuel', kg: 190, litres: 200}),
  parts: Object.freeze({id: 'parts', words: 'a box of parts', name: 'box of parts', kg: 30}),
});

// How many loads each vehicle carries. Dace's old pickup is drawn (looks/dace-pickup-look.js) but not driven yet, so its
// room waits for the card that lets a player drive it.
export const TRADE_ROOM = Object.freeze({car: 1, flatbed: 10, pickup: 4});

export const TRADE = Object.freeze({
  // A short F tap: let go within this many seconds, from the driver's seat, with the vehicle all but stopped.
  tapSeconds: .4, stoppedKmh: 2,
  // A load lying within this many metres of the vehicle is put in by a tap; one taken out lies this far beside it.
  pickReach: 4, setDownSide: 2.6,
  // Eggs are packed within this many metres of a finished shed's door; cans are filled within a finished tank's reach
  // (HOME_TANK.reach, 8 m), from its litres.
  shedReach: 6,
  // A landing from more than this many metres, or a knock harder than this, cracks a quarter of each crate of eggs.
  crackDrop: 1, crackKmh: 25, crackShare: .25,
  // A landing from more than this many metres (the land's long fall) bursts the eggs riding: for this many seconds the
  // hood view's windscreen carries the splash while the wipers smear it, and for the first of those seconds bits of
  // shell fly from the crate. Yolk lands on the vehicle in marks, this many a burst, up to this many bursts, and stays
  // until the vehicle drives through water at least this deep (the driving's own `waterDepth`, 0 to 1).
  splashDrop: 3, splashSeconds: 4, shells: 8, shellSeconds: 1, yolkMarks: 5, yolkBursts: 3, washDepth: .25,
  // Water in the car: its pull off the line is this share of its own.
  waterPull: .8,
  // A drum goes up in a blast this close, or when the car burns, and shoves the car sideways this hard.
  blastReach: 6, shoveMps: 6,
  // A box of parts aboard makes an armed Road Rats checkpoint this much likelier to bring somebody.
  partsDraw: 1.1,
  // A box lies this far beside each wreck of a won checkpoint fight.
  wreckSide: 2.5,
});

// The cues. Loading and setting down use the open land's own loading cue; the crack, the splash on the windscreen and a
// drum going up are the radio's, written as aliases in src/world/radio/sounds/goods.js and heard once
// RADIO-SOUNDS-WIRE joins them to the sound bank.
export const TRADE_CUES = Object.freeze({
  loadOn: 'open.haul.loading', loadOff: 'open.haul.loading',
  crack: 'radio.trade.crack', splat: 'radio.trade.splat', drumBurst: 'radio.trade.drum.burst',
});

// What the HUD says. {key} is the F key's name; {good} a good's words; {count} a number.
export const TRADE_WORDS = Object.freeze({
  pack: 'Tap {key} to pack a crate of eggs from the store.',
  fill: 'Tap {key} to fill four cans of water from the tank.',
  take: 'Tap {key} to take {good}.',
  setDown: 'Tap {key} to set down {good}.',
  putBack: 'Tap {key} to put {good} back.',
  full: 'There is no more room for {good}.',
  noEggs: 'The store has no twelve eggs to spare.',
  noWater: 'The tank has no eighty litres to spare.',
  cracked: 'Eggs cracked in the crate: {count} left.',
  burst: 'The drum went up. The fuel is gone.',
  washed: 'The water washes the egg off the car.',
});
