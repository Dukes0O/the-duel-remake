// Ratchet's outing-only cast. Coordinates are metres from the Nest centre.
// WALL-TOWN-NOTICE owns memory/opinions; WALL-TOWN-TRADE owns stock and basket packing.
export const TOWN_PEOPLE_LIMIT = 12;
export const DISTRICT_SECONDS = 90;
export const LAST_SONG_SECONDS = 360;
const post = (place, x, z, task = 'stand', rise = 0) => ({kind: 'post', at: [x, z, rise], task, place});
const sleep = (place, x, z, rise = 0) => post(place, x, z, 'sleep', rise);
const bar = i => post('flat-tyre', 155 + i % 4 * 2, -21 + Math.floor(i / 4) * 2, 'sit');
const home = i => sleep('home-' + (6 + i % 5), 38 + i % 5 * 14, -28);
const children = i => ({kind: 'track', place: 'rattlings-den', rise: 3.6, stops:
  [[59 + i * .7, -40], [97, -40], [97, -28], [94 - i * .7, -28]].map(at => ({at: [...at, 3.6], seconds: 4, task: 'stand'}))});
const row = (id, name, figure, day, dusk, dark, extra = {}) => ({id, name, figure,
  routine: {day, dusk, dark}, ...(name.startsWith('A ') || name.startsWith('An ') ? {role: name.replace(/^An? /, '')} : {}), ...extra});

export const WALL_TOWN_PEOPLE = Object.freeze([
  row('chain', 'Chain', 'road-rat-lookout', post('gate', -39, 29), post('chain-hut', -33, 35), sleep('chain-hut', -35, 35)),
  row('ma-clutch', 'Ma Clutch', 'tin-cook', post('flat-tyre', 164, -18, 'cook'), post('flat-tyre', 164, -18, 'cook'), sleep('flat-tyre', 164, -18)),
  row('magpie', 'Magpie', 'walker-2', post('magpie-shed', 72, -4), post('magpie-shed', 72, -4), sleep('magpie-shed', 72, -3, 3.6)),
  row('spanner', 'Spanner', 'dace', post('counting-house', 93, 27, 'inspect'), bar(0), home(0)),
  row('dunk', 'Dunk', 'road-rat-lookout', post('armoury', 54, 39, 'sit'), post('armoury', 54, 39, 'sit'), sleep('armoury', 54, 39)),
  row('tappet', 'Tappet', 'grower-1', post('tappet-office', 113, -36, 'inspect'), bar(1), home(1)),
  row('bonnet-bill', 'Bonnet Bill', 'walker-3', bar(2), post('band', 157, -13, 'inspect'), home(2)),
  row('jinx', 'Jinx', 'wim', children(0), post('nan-bus', 36, -40, 'sit'), sleep('nan-bus', 36, -40)),
  row('nan-sprocket', 'Nan Sprocket', 'auntie-solder-folk', post('nan-bus', 33, -40, 'sit'), post('nan-bus', 33, -40, 'sit'), sleep('nan-bus', 33, -40)),
  row('lug', 'Lug', 'road-rat-lookout', post('gate-yard', -6, 29), bar(3), home(3)),
  row('sump', 'Sump', 'sump', post('sump-shack', -13, -6), post('house-of-doors', 138, 65, 'stand', 8), post('house-of-doors', 138, 65, 'stand', 8)),
  ...Array.from({length: 5}, (_, i) => row('rattling-' + (i + 1), 'A Rattling', 'wim',
    children(i + 1), post('home-' + (i + 6), 38 + i * 14, -28, 'sit'), home(i))),
  ...Array.from({length: 8}, (_, i) => row('ratchet-worker-' + (i + 1), 'A worker', 'grower-' + (1 + i % 3),
    i === 7 ? post('tyre-shop', 151, -36, 'inspect') : post('buggy-line', 123 + i % 4 * 7, -60 + Math.floor(i / 4) * 5, 'inspect'),
    i < 2 ? post('band', 155 + i * 4, -11) : bar(i + 4), home(i))),
  ...Array.from({length: 6}, (_, i) => row('ratchet-stallholder-' + (i + 1), 'A stallholder', 'walker-' + (1 + i),
    post('market', 83 + i * 8, -9), bar(i + 12), home(i))),
  ...Array.from({length: 3}, (_, i) => row('ratchet-trader-' + (i + 1), 'An outside trader', 'walker-' + (5 + i),
    post('market', 38 + i * 11, -7), post('outside', -100 - i * 3, 29), post('outside', -100 - i * 3, 29), {leaves: true})),
  ...Array.from({length: 3}, (_, i) => row('ratchet-mother-' + (i + 1), 'A mother', 'walker-2',
    post('wash-house', 46 + i * 3, -61, 'scrub'), post('home-' + (i + 1), -42 + i * 16, -65, 'sit'), sleep('home-' + (i + 1), -42 + i * 16, -65))),
  row('ratchet-back-guard', 'A guard', 'road-rat-lookout', post('back-door', 26, -16), bar(20), home(4)),
  row('ratchet-stores-guard', 'A guard', 'road-rat-lamp', post('stores-gate', 84, 14), post('pie', 150, -15), post('round', 84, 14)),
  row('ratchet-relief-guard', 'A guard', 'road-rat-lookout', post('gate-yard', -8, 33), post('gate', -39, 29), post('chain-hut', -33, 35, 'sit')),
  row('ratchet-lamp-guard', 'A guard', 'road-rat-lamp', post('gate-yard', -4, 33), post('back-door', 26, -16), post('round', 26, -16)),
]);

// These are the page's spoken words, without its stage directions. A future memory
// resolver can replace a greeting without changing the people's stepping or figures.
export const WALL_TOWN_LINES = Object.freeze({
  chain: ["What are you selling?", "That'll be two scrap for the tag.",
    'Hang it where I can see it, and hand it back to me before the lamps are lit. I count them in and I count them out.'],
  returned: ["That makes eleven in and eleven out, so I'll be able to sleep tonight."],
  refused: ["I'm not letting you in with nothing to sell. This is a market, and nobody comes here just to look round."],
  'ma-clutch': ["Sit down wherever you like. It's fizz or pie, and the pie has got something in it today. Don't ask me what."],
  magpie: ["I buy things and I sell things, and I don't have any questions. If you've got questions, you want a different shed."],
  spanner: ["I don't know you. I know everybody in this town, because I write them all down in a book. Wheels up!"],
  dunk: ["I'm guarding this. I don't know what's in it, and nobody tells me. I'm awake, by the way, in case you were wondering."],
  tappet: ["Are you one of mine? Then pick that up. It doesn't matter which thing. Pick any of them up."],
  'bonnet-bill': ["It's two scrap a song, and I know nine songs. They're all about buggies."],
  jinx: ["We aren't following you. We're only going the same way as you, a bit behind."],
  'nan-sprocket': ["You're too thin. All of you are. Sit down, there's soup."],
  lug: ["I've ridden to your fence four times, and I've never once wanted to. Is there any work out where you are that doesn't mean hitting somebody?"],
  sump: ["Good morning! You're one of mine, are you? I have so many these days that I've stopped counting them, and I leave that to Spanner. Is there something you wanted?"],
});
