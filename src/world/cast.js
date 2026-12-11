export const PROFILES = Object.freeze([
  // Name, figure, standing height (metres), shoulder width multiplier, walking pace (m/s).
  ['rell', 'rell', 1.78, 1.13, 1.23],
  ['dace', 'dace', 1.58, .88, 1.52],
  ['wim', 'walker-kid-a', 1.16, .97, 1.08],
  ['walker-1', 'walker-a', 1.75, .99, 1.29],
  ['walker-2', 'walker-b', 1.63, 1.05, 1.18],
  ['walker-3', 'walker-c', 1.83, 1.02, 1.36],
  ['walker-4', 'walker-vane', 1.69, .94, 1.26],
  ['walker-5', 'walker-e', 1.73, 1.07, 1.22],
  ['walker-6', 'walker-f', 1.61, 1, 1.15],
  ['walker-7', 'walker-g', 1.81, .98, 1.41],
  ['walker-8', 'walker-h', 1.68, .94, 1.32],
  ['auntie-solder', 'auntie-solder', 1.70, 1, 1.16],
  ['cinder', 'cinder', 1.70, 1, 1.4],
  ['clinker', 'clinker', 1.85, 1, 1.37],

  // The Glasshouse, Radio Hill and the Road Rats (OPEN-FIGURES-2).
  ['marigold', 'marigold', 1.64, 1.21, 1.09, 'open-figures-2'],
  ['finch', 'finch', 1.44, .87, 1.46, 'open-figures-2'],
  ['grower-1', 'grower-1', 1.79, 1.04, 1.25, 'open-figures-2'],
  ['grower-2', 'grower-2', 1.61, 1.01, 1.16, 'open-figures-2'],
  ['grower-3', 'grower-3', 1.72, .97, 1.31, 'open-figures-2'],
  ['hetty', 'hetty', 1.69, .96, 1.21, 'open-figures-2'],
  ['bern', 'bern', 1.64, 1.08, 1.18, 'open-figures-2'],
  ['sump', 'sump', 1.81, 1.24, 1.12, 'open-figures-2'],
  ['road-rat-lamp', 'road-rat-lamp', 1.76, .95, 1.24, 'open-figures-2'],
  ['road-rat-lookout', 'road-rat-lookout', 1.85, 1.06, 1.37, 'open-figures-2'],

  // Tin Town, appended to preserve the other figures’ gait phases.
  ['odessa', 'odessa', 1.74, 1, 1.17],
  ['moss', 'moss', 1.89, .94, 1.08],
  ['tin-cook', 'tin-cook', 1.62, 1.08, 1.18],
  ['tin-porter', 'tin-porter', 1.80, 1.04, 1.34],
  ['tin-child', 'tin-child', 1.24, .92, 1.42],
  ['jax', 'jax', 1.86, 1, 1.30],
  ['dot', 'dot', 1.63, 1, 1.18],
  ['auntie-solder-folk', 'auntie-solder', 1.70, 1, 1.16],
  ['clinker-folk', 'clinker', 1.85, 1.11, 1.37],
  // Keep the established profiles' gait phases. The six other fighters use
  // their photographed standing heights when seen from the dialogue camera.
  ['rook', 'rook', 1.83, 1, 1.37],
  ['nell', 'nell', 1.73, 1, 1.30],
  ['wren', 'wren', 1.65, 1, 1.52],
  ['dune', 'dune', 1.85, 1, 1.30],
  ['tusk', 'tusk', 1.94, 1, 1.30],
  ['vesper', 'vesper', 1.77, 1, 1.30],
  ['maud-bolt', 'walker-e', 1.73, 1.07, 1.22],
  ['kit-bolt', 'walker-b', 1.54, .92, 1.33],
  ['vera-spoke', 'walker-f', 1.64, .98, 1.16],
  ['ned-spoke', 'walker-h', 1.6, .9, 1.38],
  // PEOPLE-REBUILD-LATER-NIGHTS: the people of Day 3 to Night 5 on bodies of their own.
  ['clinkers-boy', 'clinkers-boy', 1.35, 1, 1.32],
  ['bo', 'bo', 1.31, 1, 1.30],
  ['miss-quill', 'miss-quill', 1.70, .94, 1.08],
  ['old-smoke', 'old-smoke', 1.83, 1.12, 1.0],
  // The line of families (PEOPLE-REBUILD-LATER-NIGHTS), each on a Walker body or Wim's in a look of its own
  // (FAMILY_BODIES below): a man, a woman, an old woman and a child, slow under what they carry.
  ['day-4-family-1', 'day-4-family-1', 1.75, .99, 1.08],
  ['day-4-family-2', 'day-4-family-2', 1.63, 1.05, 1.02],
  ['day-4-family-3', 'day-4-family-3', 1.69, .94, .86],
  ['day-4-family-4', 'day-4-family-4', 1.16, .97, 1.02],
].map(Object.freeze));

// A body ID belongs to one named person. Some of these IDs reserve a body
// that has yet to be made. A stand-in has its own ID and never claims that slot.
const character = (sex, age, build, clothes, main = false) => ({sex, age, build, clothes, main});

const characters = {
  // Five Cold Nights, the crew and their later appearances.
  'auntie-solder': character('female', 'older', 'broad', 'Leather smith’s apron and raised welding visor', true),
  bo: character('male', 9, null, null, true),
  cinder: character('female', null, null, 'Dark coat and salvage armour', true),
  clinker: character('male', null, null, 'Long coat', true),
  dace: character('male', 14, 'slight', 'Blue-grey clothes with a patched knee and hip satchel', true),
  dot: character('female', null, null, 'Flour-dusted apron', true),
  dune: character('male', null, null, 'Hood and salvage armour', true),
  hollis: character('male', 'about 72 in Year 22', null, null, true),
  jax: character('male', null, null, 'Dark coat and salvage armour', true),
  'miss-quill': character('female', 'very old in Year 22', 'thin and upright', 'Light coat with chalk on one sleeve', true),
  moss: character('male', null, null, null, true),
  nell: character('female', null, null, 'Rust-coloured coat and salvage armour', true),
  odessa: character('female', null, null, 'Ochre coat and salvage armour', true),
  'old-smoke': character('male', 'old', null, null, true),
  rell: character('female', null, null, 'Rust coat, scarf and canvas pack', true),
  rook: character('male', null, null, 'Blue-grey coat and salvage armour', true),
  tusk: character('male', null, null, 'Brown coat and salvage armour', true),
  vesper: character('female', 'about 48 in Year 22', null, 'Dark armour with red trim', true),
  wim: character('female', 6, null, 'Mustard work jacket', true),
  wren: character('female', null, null, 'Tan coat and salvage armour', true),

  // The open Scablands threads and Home Ground.
  agnes: character(null, null, null, null),
  bern: character('female', null, null, null, true),
  bram: character(null, null, null, null),
  'captain-imre': character('male', 'very old in Year 22', null, null, true),
  fathom: character('male', 60, null, null),
  finch: character('male', 12, 'small', null, true),
  gasket: character('female', null, null, null, true),
  hetty: character('female', null, null, 'Coat of seat covers', true),
  kedge: character('male', null, 'big', null),
  lug: character('male', null, null, null, true),
  marigold: character('female', 'old', 'wide', null, true),
  'miss-pell': character('female', null, null, null),
  'mr-crisp': character('male', 'over 70 in Year 22', null, null, true),
  'mr-pell': character('male', null, 'small', null, true),
  'mr-penny': character('male', 'about 70', null, null, true),
  'mrs-vane': character('female', null, null, null, true),
  'nan-tallow': character('female', null, null, null, true),
  'old-tam': character('male', 'older than anyone knows in Year 22', null, null, true),
  parrot: character('female', null, null, null),
  pim: character('male', 'old in Year 22', null, null, true),
  slack: character('male', 'about 12', 'thin and small', null, true), // Nat is Slack’s own name.
  sprat: character('female', 11, 'smallest of the sounding crew', null),
  sump: character('male', null, null, null, true),
  'sumps-rider': character('male', null, null, null),
  tally: character('female', 'about 50', null, null, true),
  'the-tollkeeper': character('male', null, null, null, true),
  tolly: character(null, null, null, null),
  wick: character(null, null, null, null, true),

  // Ratchet's named townspeople. Workers, guards and the other Rattlings are crowd figures.
  'bonnet-bill': character('male', null, null, null, true),
  chain: character('male', null, 'large', null, true),
  dunk: character('male', null, null, null, true),
  jinx: character('female', 9, null, null),
  'ma-clutch': character('female', null, null, null, true),
  magpie: character('female', null, null, null, true),
  'nan-sprocket': character('female', 'old', null, null, true),
  spanner: character('female', 'about 13', null, null, true),
  tappet: character('male', null, null, null, true),

  // These assigned roles also carry a required scene, route or rescue.
  'walker-1': character(null, null, null, null),
  'ratchet/prisoner/tinker': character(null, null, null, null),
  'ratchet-stores-guard': character(null, null, null, null),
  'ratchet-lamp-guard': character(null, null, null, null),
  ...Object.fromEntries(Array.from({length: 7}, (_, index) => ['grower-' + (index + 1),
    character(null, null, null, null)])),

  // Other named figures called for by the written story.
  brian: character('male', null, null, null, true),
  'clinkers-boy': character('male', 10, null, null, true),
  'baron-blackiron': character('male', null, null, null, true),
  isolde: character('female', 'about 83 in Year 22', null, null, true),
  'maud-bolt': character('female', null, null, 'Work coat'),
  'kit-bolt': character('male', null, 'slight', 'Canvas work clothes'),
  'vera-spoke': character('female', null, null, 'Travelling coat'),
  'ned-spoke': character('male', 'teenager', 'slight', 'Patched travelling clothes'),
};

export const HARM_REQUIRED_CAST = Object.freeze([
  'agnes', 'fathom', 'jinx', 'kedge', 'miss-pell', 'parrot', 'sprat', 'sumps-rider', 'walker-1',
  'ratchet/prisoner/tinker', 'ratchet-stores-guard', 'ratchet-lamp-guard',
  ...Array.from({length: 7}, (_, index) => 'grower-' + (index + 1)),
]);
const harmRequired = new Set(HARM_REQUIRED_CAST);

export const CAST = Object.freeze(Object.fromEntries(Object.entries(characters).map(
  ([id, entry]) => [id, Object.freeze({...entry, body: id, main: entry.main || harmRequired.has(id)})],
)));

export const STORY_SOURCES = Object.freeze({
  walkers: '/assets/models/wasteland/town/story-walkers.glb',
  folk: '/assets/models/wasteland/scablands/folk.glb',
  people: '/assets/models/wasteland/people/',
  tin: '/assets/models/wasteland/town/open-figures.glb',
  'open-figures-2': '/assets/models/wasteland/scablands/open-figures-2.glb',
  crew: '/assets/models/wasteland/crew/',
});

// `look`: the walker whose face and coat shade a shared walker body is drawn with (WALKER_LOOKS in
// src/world/story-people-view.js).
const body = (source, node = null, donor = null, look = null) => Object.freeze({source, node, donor, look});
const {walkers, folk, people, tin, crew} = STORY_SOURCES;

// A figure ID is a posing profile. Its current body can differ from the
// canonical body, including when the same profile is used as a guest's stand-in.
const legacyFigureBodies = Object.freeze({});
// PEOPLE-REBUILD-NIGHT-2, "How Night 2's people move into the game" (Claude, 7 December 2026). Night 2's twelve people
// are drawn on their own jointed bodies, each from its file in `people/`. Two walkers share each walker body.
export const NIGHT_2_BODIES = Object.freeze({
  wim: 'wim', rell: 'rell', dace: 'dace', moss: 'moss',
  'walker-1': 'walker-1', 'walker-5': 'walker-1', 'walker-2': 'walker-2', 'walker-6': 'walker-2',
  'walker-3': 'walker-3', 'walker-7': 'walker-3', 'walker-4': 'walker-4', 'walker-8': 'walker-4',
});
// PEOPLE-REBUILD-LATER-NIGHTS: the people of Day 3 to Night 5, each on a body of his or her own in `people/`.
export const LATER_NIGHTS_BODIES = Object.freeze({'clinkers-boy': 'clinkers-boy', bo: 'bo', 'miss-quill': 'miss-quill',
  'old-smoke': 'old-smoke'});
// The line of families (the Director's choice, 10 December 2026): four families of their own, the same four in Day 4's
// queue and on Night 5's fence. The card's "bodies that exist" are Night 2's: each family wears a Walker body, or Wim's
// for the child, in a look of its own (WALKER_LOOKS in src/world/story-people-view.js) with its own coat shade. They
// borrow no Walker's figure, so the rule below that nobody else wears a Walker's carved face stands; a face repeats only
// where the game's cameras keep it too small to read. When the Tin Town folk have bodies of their own
// (PEOPLE-REBUILD-TIN-TOWN-FOLK), the families can move onto those.
export const FAMILY_BODIES = Object.freeze({'day-4-family-1': 'walker-1', 'day-4-family-2': 'walker-2',
  'day-4-family-3': 'walker-4', 'day-4-family-4': 'wim'});
const dressedTinBodies = {
  'moss-town': body(tin, 'skin-moss', 'walker-4'),
  'tin-cook': body(tin, 'skin-tin-cook', 'walker-2'),
  'tin-porter': body(tin, 'skin-tin-porter', 'walker-5'),
  'tin-child': body(tin, 'skin-tin-child', 'wim'),
};
const crewBodies = Object.fromEntries(['cinder', 'dune', 'jax', 'nell', 'odessa', 'rook', 'tusk', 'vesper', 'wren']
  .map(id => [id, body(crew + id + '.glb')]));
export const CAST_BODIES = Object.freeze({
  ...Object.fromEntries(PROFILES.filter(([id]) => !Object.hasOwn(legacyFigureBodies, id)).map(
    ([id, asset, , , , family]) => [id, body(family ? STORY_SOURCES[family] : walkers, 'skin-' + asset)],
  )),
  ...dressedTinBodies,
  ...crewBodies,
  'auntie-solder-folk': body(folk, 'auntie-solder_root', 'rook'),
  'clinker-folk': body(folk, 'ash-man-raider-1_root', 'rook'),
  ...Object.fromEntries(['auntie-solder', 'dot', 'clinker'].map(id => [id, body(people + id + '.glb')])),
  ...Object.fromEntries(Object.entries(NIGHT_2_BODIES).map(([id, file]) =>
    [id, body(people + file + '.glb', null, null, id.startsWith('walker-') ? id : null)])),
  ...Object.fromEntries(Object.entries(LATER_NIGHTS_BODIES).map(([id, file]) => [id, body(people + file + '.glb')])),
  ...Object.fromEntries(Object.entries(FAMILY_BODIES).map(([id, file]) => [id, body(people + file + '.glb', null, null, id)])),
  // The old drawings of Night 2's people, which borrowers wear until they have bodies of their own (below).
  ...Object.fromEntries(PROFILES.filter(([id]) => Object.hasOwn(NIGHT_2_BODIES, id) && id !== 'moss')
    .map(([id, asset]) => [id + '-old', body(walkers, 'skin-' + asset)])),
  brian: body('/assets/models/lab/brian.glb'),
});

export function storyBodyId(figure) {
  return Object.hasOwn(legacyFigureBodies, figure) ? legacyFigureBodies[figure] : CAST[figure]?.body ?? figure;
}

// The body a person is drawn with in a figure. Only Night 2's twelve people, as themselves, wear their rebuilt bodies.
// Anyone else drawn with one of their figures, named or not (Captain Imre, Ratchet's stallholders, the Tin Town
// exiles' watch), keeps that figure's old drawing until he or she has a body of his or her own
// (PEOPLE-REBUILD-BORROWERS), so nobody wears a Walker's carved face.
export function bodyIdFor(id, figure = id) {
  const own = storyBodyId(figure);
  if (!Object.hasOwn(NIGHT_2_BODIES, figure) || id === figure) return own;
  return figure === 'moss' ? 'moss-town' : figure + '-old';
}

// Use the actual drawn body here, even when it is an already-dressed copy
// of another body. The donor above records shared geometry beneath the clothes.
export const CAST_STAND_INS = Object.freeze([
  ['captain-imre', 'walker-1-old', 'Runaway at the ships and the Home Ground Filter House shore'],
  ['captain-imre', 'walker-3-old', 'Deck Town outpost'],
  ['captain-imre', 'walker-4-old', 'Market Day'],
  ['mr-penny', 'walker-3-old', 'Dry Pump and Home Ground, including the Filter House'],
  ['mr-penny', 'walker-8-old', 'Market Day'],
  ['gasket', 'walker-6-old', 'Bus Ring and Market Day'],
  ['gasket', 'walker-3-old', 'Runaway at the Bus Ring'],
  ['gasket', 'sump', 'Somebody Else’s Flag when the Bus Ring brings the rope'],
  ['pim', 'walker-1-old', 'Rail Halt outpost'],
  ['pim', 'walker-7-old', 'Home Ground’s Iron Mule halt'],
  ['old-tam', 'walker-8-old', 'Hermit Camp outpost'],
  ['lug', 'road-rat-lamp', 'Market Day'],
  ['lug', 'road-rat-lookout', 'Ratchet gate, Home Ground and Timber Road'],
  ['mrs-vane', 'walker-4-old', 'Market Day'],
  ['nan-tallow', 'moss-town', 'Dry Pump at Tin Town and Mall Road Toll'],
  ['sumps-rider', 'walker-2-old', 'Mall Road Toll and The long haul'],
  ['slack', 'clinker-folk', 'Dry Pump at the Dead Mall'],
  ['slack', 'tin-child', 'Runaway, Home Ground and Raid Out'],
  ['fathom', 'walker-1-old', 'Lights on the Whites'],
  ['sprat', 'tin-child', 'Lights on the Whites'],
  ['kedge', 'walker-3-old', 'Lights on the Whites'],
  ['wick', 'tin-cook', 'Lights on the Whites'],
  ['tally', 'walker-7-old', 'Stranded Hauler and The long haul'],
  ['parrot', 'road-rat-lookout', 'Radio Hill Voice at the Pocket'],
  ['miss-pell', 'hetty', 'Somebody Else’s Flag'],
  ['mr-crisp', 'walker-3-old', 'Home Ground at the Vane kiosk and Collection Day'],
  ['mr-pell', 'walker-2-old', 'Home Ground and Iron Mule'],
  ['the-tollkeeper', 'walker-2-old', 'Home Ground at the deeds cabinet'],
  ['agnes', 'auntie-solder-folk', 'Timber Road sawpit'],
  ['bram', 'dace-old', 'Timber Road sawpit'],
  ['tolly', 'finch', 'Timber Road sawpit'],
  ['chain', 'road-rat-lookout', 'Ratchet gate'],
  ['ma-clutch', 'tin-cook', 'Ratchet’s Flat Tyre'],
  ['magpie', 'walker-2-old', 'Ratchet’s Market'],
  ['spanner', 'dace-old', 'Ratchet counting house'],
  ['dunk', 'road-rat-lookout', 'Ratchet armoury'],
  ['tappet', 'grower-1', 'Ratchet Works'],
  ['bonnet-bill', 'walker-3-old', 'Ratchet band'],
  ['jinx', 'wim-old', 'Ratchet Rattlings'],
  ['nan-sprocket', 'auntie-solder-folk', 'Ratchet Rows'],
  // The two guards were listed by name on 5 December so that nobody can hurt them. Until each has a body of his own,
  // he wears the Road Rat body named in his row (WALL-PEOPLE-POSTS, Claude 8 December 2026).
  ['ratchet-stores-guard', 'road-rat-lamp', 'Ratchet Stores gate and the Flat Tyre'],
  ['ratchet-lamp-guard', 'road-rat-lamp', 'Ratchet gate yard and back door'],
].map(([id, body, where]) => Object.freeze({id, body, where})));

const standInPairs = new Set(CAST_STAND_INS.map(({id, body}) => id + '/' + body));

export function allowsCastBody(id, body) {
  // Named identities are stable. Unnamed extras can reuse a stock figure.
  return !Object.hasOwn(CAST, id) || CAST[id].body === body || standInPairs.has(id + '/' + body);
}

// Each Ash role has one photographed body with both distance levels.
export const ASH_BODIES = Object.freeze({
  smotherer:'/assets/models/wasteland/people/ash-smotherer.glb',
  thrower:'/assets/models/wasteland/people/ash-thrower.glb',
  raider:'/assets/models/wasteland/people/ash-raider.glb',
});
