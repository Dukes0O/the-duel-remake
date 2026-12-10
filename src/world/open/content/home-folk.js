// The invitation reads the existing story ledger. These are outcomes, never shortcuts through a story.
import {COMBAT_TUNING, WEAPONS} from '../../../wasteland-tuning.js';
export const HOME_FOLK = Object.freeze([
  {id: 'slack', name: 'Slack', thread: 'runaway', ends: ['kept', 'paid', 'hidden', 'sent-on'],
    marks: ['runaway/kept', 'runaway/paid', 'runaway/kept-ahead', 'runaway/hidden', 'runaway/sent-on'],
    offer: "If you've a corner and a roof, I'll keep your hens.",
    greet: "Show me which eggs you take, and I'll take them the same way."},
  {id: 'finch', name: 'Finch', thread: 'burned-camp', ends: ['freed', 'bought-back'],
    marks: ['burned-camp/broke-out', 'burned-camp/drain-out', 'burned-camp/creep-out', 'burned-camp/stayed-inside',
      'burned-camp/rebuilt', 'burned-camp/relit', 'burned-camp/moved-to-seep'],
    offer: "I can keep watch from your tower, because I've had plenty of practice watching people.",
    greet: "I count them before I shoot, so I know how many are still coming."},
  {id: 'dace', name: 'Dace', thread: 'dace-goes-looking', ends: ['found-alone', 'fetched', 'found-together', 'stayed'],
    marks: ['dace-goes-looking/square', 'dace-goes-looking/fetched-home', 'dace-goes-looking/went-together', 'dace-goes-looking/he-stayed'],
    offer: "Give me a roof beside your shed, and I'll mend your truck while you're away.",
    greet: "I've looked at your car, and I think I can put it right before you need it again."},
  {id: 'hetty', name: 'Hetty', thread: 'radio-hill-voice', ends: ['second-set', 'two-voices'],
    marks: ['radio-hill-voice/took-the-set', 'radio-hill-voice/two-voices'],
    offer: "Put a mast beside my hut, driver, and you'll hear about riders before you see them.",
    greet: "I'm listening to the roads, driver, so you needn't keep asking whether I'm listening."},
  {id: 'mr-penny', name: 'Mr Penny', thread: 'dry-pump', ends: ['water-back', 'friends-fetched', 'late'],
    marks: ['dry-pump/penny-valve-returned', 'dry-pump/penny-has-friends'],
    offer: "If there's a roof for me, I could put a motor on that pump and call it work completed.",
    greet: "Your pump is in the book as work completed, which makes a pleasant change."},
  {id: 'growers', name: "Marigold's growers", thread: 'burned-camp', ends: ['freed', 'bought-back'],
    marks: ['burned-camp/stayed-inside', 'burned-camp/rebuilt', 'burned-camp/relit', 'burned-camp/moved-to-seep'],
    offer: "Give us a roof by your glass, and we'll tend your beds and bring two good Marans with us.",
    greet: "Those beans won't pick themselves, so it's just as well you've got us."},
  {id: 'lug', name: 'Lug', ends: [], marks: [],
    greet: "I'll keep an eye on the Timber Road."},
  {id: 'mr-pell', name: 'Mr Pell', thread: 'iron', ends: [], marks: ['iron/wagon-freed'],
    offer: 'A desk and a roof will do. I have brought my ledger.', greet: 'I am still reading her invoices. They do not improve on a second reading.'},
]);
export const homeFolkOffer = (world, id) => {
  if (id === 'mr-pell' || id === 'lug') return false; // His destination is chosen by driving him there.
  const row = HOME_FOLK.find(row => row.id === id), story = row && world.open.threads[row.thread];
  if (id === 'slack' && story?.end === 'sent-on') return world.ledger.marks.includes('runaway/sent-on') &&
    !world.ledger.marks.includes('runaway/told-where');
  return !!story && row.ends.includes(story.end) && row.marks.some(mark => world.ledger.marks.includes(mark));
};
export const hasHomeFolk = (home, id) => !!home?.folk?.some(row => row.id === id && row.arrived &&
  home.builds.some(hut => hut.kind === 'hut' && hut.stage === 4 && hut.i === row.hut.i && hut.j === row.hut.j));
export const HOME_MARANS = Object.freeze([
  {name: 'Truffle', breed: 'marans', due: 28800}, {name: 'Cocoa', breed: 'marans', due: 28800},
]);
export const HOME_CROSSBOW = Object.freeze({reach: 25, seconds: WEAPONS.crossbow.cooldown, damage: COMBAT_TUNING.armor.crossbow});

// RADIO-HOME-KEEPERS: the posts the people who have moved in keep in a raid (docs/story/the-radio.md, section 8.4), and
// what each does there. Numbers are the card's Design; the measurement may tune them. Behind `scablands-radio`.
export const HOME_KEEPERS = Object.freeze({
  // Without a warning the keepers set off when the raid does and stand at their posts this many seconds in.
  toPostSeconds: 15,
  // A rider's body this close to a post winds the keeper there (a tower's keeper counts from its foot).
  hitMetres: 2.2, towerFoot: 1,
  // Dot's van gets each keeper up once, this long after he sits down.
  upSeconds: 5,
  names: Object.freeze({finch: 'Finch', rook: 'Rook', wren: 'Wren', slack: 'Slack', 'mr-penny': 'Mr Penny',
    growers: 'Marigold', dace: 'Dace', hetty: 'Hetty', lug: 'Lug'}),
  cannon: Object.freeze({seconds: 8, litres: 20, keep: .25, beside: 2.2}),
  thrower: Object.freeze({seconds: 8, reach: 26, blind: 3, basket: 12, beside: 2.2}),
  mend: Object.freeze({seconds: 3}),
  lug: Object.freeze({after: 12}),
  // The carry after a raid won without the player's hand: round the coop on a ring, then the pond or the coop's door.
  carry: Object.freeze({seconds: 8, ring: 4, lift: 1.7}),
  marks: Object.freeze({graduated: 'home-ground/graduated', van: 'goodwill/dot/van'}),
});
