// Ratchet's outing-only cast. Coordinates are metres from the Nest centre.
// WALL-TOWN-NOTICE owns memory/opinions; WALL-TOWN-TRADE owns stock and basket packing.
export const TOWN_PEOPLE_LIMIT = 12;
export const DISTRICT_SECONDS = 90;
export const LAST_SONG_SECONDS = 360;
const post = (place, x, z, task = 'stand', rise = 0, yaw) => ({kind: 'post', at: [x, z, rise], task, place,
  ...(yaw === undefined ? {} : {yaw})});
const sleep = (place, x, z, rise = 0) => post(place, x, z, 'sleep', rise);
const bar = i => post('flat-tyre', 155 + i % 4 * 2, -21 + Math.floor(i / 4) * 2, 'sit');
// WALL-PEOPLE-POSTS: every post below is one a walker's body fits on, reached from the outer gate
// (tools/ratchet-reach-check.mjs). The rows' homes 6 to 10 are closed shells, so their people sleep out on the
// street side, two beds each side of the roof ladder at the middle; the Rattlings sleep in their own den. A sleeper
// lies across the way he faces, so the beds of a pair are 2 m apart.
const BEDS = [-4.6, -2.6, 2.6, 4.6];
const home = (house, bed) => sleep('home-' + (6 + house), 38 + house * 14 + BEDS[bed], -24.4);
// At dusk the Rattlings sit on the roofs above their doorsteps, on the plank road they run along by day: no walker
// climbs the den's ladder, so a child sent down to a doorstep stood on a roof edge (RATCHET-WALKS-LEFT).
// They sit a metre on the street side of the planks, where a player can stand on every one of the five roofs.
const roofEdge = (house, task) => post('home-' + (6 + house), 38 + house * 14 + BEDS[1], -27, task, 3.6);
// Homes 1 to 3 are the mothers' homes, with the same roof ladder at the middle of the south side.
const motherHome = (i, task) => post('home-' + (i + 1), -44.6 + i * 16, -61.4, task);
// Stallholders stand out in front of their own counters, facing the street: behind a counter is half a metre deep.
const STALLS = [84.5, 89, 95.5, 107, 115, 123];
// Beside a buggy on the line, never inside its frame.
const BUGGIES = [[124.6, -60], [130, -60], [134.6, -60], [144, -60], [123, -55], [130, -55], [137, -55]];
// The children run out along the plank road and back the same way: a looping track went back from the roofs to the den
// in a straight line over the gaps between homes (RATCHET-WALKS-LEFT).
const children = i => ({kind: 'track', place: 'rattlings-den', rise: 3.6, loop: false, stops:
  [[59 + i * .7, -40], [97, -40], [97, -28], [94 - i * .7, -28]].map(at => ({at: [...at, 3.6], seconds: 4, task: 'stand'}))});
// The outside traders wait for morning in the cutting just outside the gate chain, beside the road: 100 m out they had
// too far to walk in by day (RATCHET-WALKS-LEFT). Asleep, they are drawn only beside a passer-by.
const outside = i => post('outside', -56 - i * 3, 31.5);
const row = (id, name, figure, day, dusk, dark, extra = {}) => ({id, name, figure,
  routine: {day, dusk, dark}, ...(name.startsWith('A ') || name.startsWith('An ') ? {role: name.replace(/^An? /, '')} : {}), ...extra});

export const WALL_TOWN_PEOPLE = Object.freeze([
  // Chain sleeps along the south wall of his hut, facing into it, clear of the road hatch's inside sill ramp.
  row('chain', 'Chain', 'road-rat-lookout', post('gate', -39, 29), post('chain-hut', -33, 35),
    post('chain-hut', -32.8, 36.45, 'sleep', 0, Math.PI)),
  row('ma-clutch', 'Ma Clutch', 'tin-cook', post('flat-tyre', 164, -16.9, 'cook', 0, Math.PI), post('flat-tyre', 164, -16.9, 'cook', 0, Math.PI),
    sleep('flat-tyre', 162, -24)),
  row('magpie', 'Magpie', 'walker-2', post('magpie-shed', 72, -4), post('magpie-shed', 72, -4), sleep('magpie-shed', 72, -3, 3.6)),
  row('spanner', 'Spanner', 'dace', post('counting-house', 93, 27, 'inspect'), bar(0), home(0, 0)),
  // Dunk keeps the armoury door from beside it. In front of its middle, his chair stood on the door's way in, 2 m short
  // of the door, and the player and the search pair met it there (RATCHET-WALKS-OUTLINES). He sleeps where he sits, slumped
  // in his chair (the stool inside its seat, `seat: 'stool'`), 0.4 m clear of the door's open leaf, which ends at z 39.55.
  row('dunk', 'Dunk', 'road-rat-lookout', post('armoury', 55, 38.7, 'sit'), post('armoury', 55, 38.7, 'sit'),
    {...sleep('armoury', 55, 38.7), seat: 'stool'}),
  row('tappet', 'Tappet', 'grower-1', post('tappet-office', 113, -36, 'inspect'), bar(1), home(1, 0)),
  row('bonnet-bill', 'Bonnet Bill', 'walker-3', bar(2), post('band', 157, -13.5, 'inspect'), home(2, 0)),
  row('jinx', 'Jinx', 'wim', children(0), post('nan-bus', 36, -40, 'sit'), sleep('nan-bus', 36, -40)),
  row('nan-sprocket', 'Nan Sprocket', 'auntie-solder-folk', post('nan-bus', 33, -40, 'sit'), post('nan-bus', 33, -40, 'sit'), sleep('nan-bus', 33, -40)),
  // Lug keeps the east end of the gate yard by day, beside the passage round the Nest and clear of its walkers, and
  // drinks at the seat by the street door, so that his walk to the bar and back fits in the time (RATCHET-WALKS-LEFT).
  row('lug', 'Lug', 'road-rat-lookout', post('gate-yard', 8, 22), bar(8), home(3, 0)),
  // Sump stands on his porch in front of the House of Doors' first door, on the stair side of its open leaf: in front of
  // the middle door, the leaf of the first stood across the porch between him and the stair, and he could neither reach
  // his place at dusk nor leave it at dawn (RATCHET-WALKS-OUTLINES).
  row('sump', 'Sump', 'sump', post('sump-shack', -13, -6), post('house-of-doors', 131.5, 65, 'stand', 8), post('house-of-doors', 131.5, 65, 'stand', 8)),
  ...Array.from({length: 5}, (_, i) => row('rattling-' + (i + 1), 'A Rattling', 'wim',
    children(i + 1), roofEdge(i, 'sit'), sleep('rattlings-den', 56 + i * 1.5, -41, 3.6))),
  // Worker 5 drinks at the seat Lug had before (RATCHET-WALKS-LEFT).
  ...Array.from({length: 8}, (_, i) => row('ratchet-worker-' + (i + 1), 'A worker', 'grower-' + (1 + i % 3),
    i === 7 ? post('tyre-shop', 151, -36, 'inspect') : post('buggy-line', ...BUGGIES[i], 'inspect'),
    i < 2 ? post('band', 155 + i * 4, -11) : bar(i === 4 ? 3 : i + 4), i < 5 ? home(i, 2) : home([3, 1, 2][i - 5], 3))),
  ...Array.from({length: 6}, (_, i) => row('ratchet-stallholder-' + (i + 1), 'A stallholder', 'walker-' + (1 + i),
    post('market', STALLS[i], -10.5, 'stand', 0, Math.PI), bar(i === 5 ? 18 : i + 12), i < 5 ? home(i, 1) : home(0, 3))),
  ...Array.from({length: 3}, (_, i) => row('ratchet-trader-' + (i + 1), 'An outside trader', 'walker-' + (5 + i),
    post('market', 38 + i * 11, -7), outside(i), outside(i), {leaves: true})),
  ...Array.from({length: 3}, (_, i) => row('ratchet-mother-' + (i + 1), 'A mother', 'walker-2',
    post('wash-house', 46 + i * 3, -61, 'scrub'), motherHome(i, 'sit'), motherHome(i, 'sleep'))),
  // Bar seat 20 is worker 1's place by the band, so the back guard drinks at seat 19.
  // The back guard keeps the back door from beside its north post. In the middle of the passage he stood on the one way
  // between the gate side and the town, and walkers going each way met in the gap beside him and stood there
  // (RATCHET-WALKS-OUTLINES).
  row('ratchet-back-guard', 'A guard', 'road-rat-lookout', post('back-door', 26, -14.6), bar(19), home(4, 0)),
  row('ratchet-stores-guard', 'A guard', 'road-rat-lamp', post('stores-gate', 84, 14), post('pie', 150, -15), post('round', 84, 14)),
  // The relief guard's day place is under the gate yard's lamp, on the side away from the gate: at (-8, 33), beside the
  // pole, he caught its corner walking out to the gate at dusk and stood there (RATCHET-WALKS-OUTLINES).
  row('ratchet-relief-guard', 'A guard', 'road-rat-lookout', post('gate-yard', -8, 31.5), post('gate', -39, 29), post('chain-hut', -33, 35, 'sit')),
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
