// The written scenes are in docs/story/threads/long-haul.md.
// The route, map choice and mission staging come into the land in OPEN-T-LONG-HAUL.
const ID = 'long-haul';
const has = id => ({fact: 'mark', id});
const marked = name => has(`${ID}/${name}`);
const mark = (name, text) => ({type: 'mark', id: `${ID}/${name}`, ...(text ? {text} : {})});
const helped = has('stranded-hauler/helped');
const gateGone = {any: [has('mall-road-toll/gate-broken'), has('mall-road-toll/refused-together')]};
const ringRefused = has('whose-tools/ring-refused-the-rats');
const higherPrice = {all: [marked('second-run'), marked('paid-a-load')]};
const paid = mark('paid-a-load', "You paid the Road Rats one of Tally's loads for a clear road.");
const lost = mark('cart-lost', "The Road Rats got Tally's cart and what was left on it.");
const home = mark('parts-home', "You brought mended parts home from the Bus Ring.");
const holds = ['checkpoints', 'signs'];
const convoy = (leg, minutes, rule, outcomes) => ({
  id: `${ID}/${leg}`, kind: 'escort', by: 'car', minutes, holds, enemy: 'road-rats',
  cars: rule.riderStarts.length, rule, outcomes,
});

export default {
  id: ID,
  title: 'The long haul',
  kind: 'need',
  reads: ['night', 'found', 'mark'],
  writes: ['mark', 'feud', 'word'],
  cast: {}, // Tally is the hauler, Gasket loads, and Sump's rider names the Rats' price.
  starts: {all: [
    {fact: 'night', atLeast: 3},
    {fact: 'found', site: 'bus-ring'},
    {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5},
  ]},
  sign: {kind: 'notice', at: ['tin-town', 'board'], by: 'tally', lastsNights: 4, cue: 'open.haul.notice'},
  beats: {
    sign: {
      when: 'sign-seen',
      lines: [{speaker: 'tally', words: "I'm Tally. I've got three loads of mended parts at the Bus Ring, and I'd like a car beside mine on the way home."}],
      thoughts: ["If I go, I should find her at the Ring and look at the roads before we set off."],
      next: 'loading',
      notes: 'Tally has come to post her notice and introduces herself in person.',
    },
    loading: {
      when: {reach: 'bus-ring'},
      cue: 'open.haul.loading',
      lines: [
        {speaker: 'gasket', words: "I've put one load on Patience and two on the cart. They were all broken when they came in, and every piece will turn now."},
        {speaker: 'tally', words: "Which road do you want to take? I'll have the truck and cart ready when you've picked."},
        {speaker: 'tally', when: helped, words: "The Road Rats were watching the Mall Road last week. I saw them sitting up by the gate while I waited for a man to come and buy a tyre."},
        {speaker: 'tally', when: gateGone, words: "The pole is gone, so we can drive straight through. The Rats are still angry about it, and a slow truck will give them somebody to be angry at."},
        {speaker: 'tally', when: {not: gateGone}, words: "If Sump has his pole across the Mall Road, we'll have to stop at it. I don't like stopping with a cart full of good parts."},
        {speaker: 'gasket', when: ringRefused, words: "I've turned the Rats' work away, and they've got it into their heads that our parts belong to them. I heard two more engines out by the road this morning."},
        {speaker: 'tally', when: higherPrice, words: "We paid at that bend last time. I expect they'll be sitting there waiting for us again."},
        {speaker: 'tally', when: {all: [marked('second-run'), marked('cart-lost')]}, words: "I borrowed this cart because the Rats kept the old one. I still have to bring this one back, even if it comes back empty."},
        {speaker: 'tally', when: {all: [marked('second-run'), marked('parts-home')]}, words: "They used the parts we got home last time. That's why there's room in the store for another load today."},
      ],
      notes: {choiceOn: 'big-map', repeatReads: ['parts-home', 'cart-lost', 'paid-a-load']},
      choices: [
        {id: 'mall', by: 'go', again: {afterNights: 2, times: 1}, words: "We'll take the Mall Road.",
          plain: "It's the shortest road, but we'll pass Sump's Gate if it's still there.",
          thought: "The less time we spend on the road, the sooner these parts are inside our fence.",
          hidden: 'The pole can make the convoy stop. Without it, angrier riders are waiting on the road.', next: 'mall-leg'},
        {id: 'crow', by: 'go', again: {afterNights: 2, times: 1}, words: "We'll go round by the Crow's Step.",
          plain: 'It is a long drive with a slow climb in view of a lookout.',
          thought: 'A lookout up there can see two roads. I wonder which one he will watch when he hears the truck.',
          hidden: 'The climb gives the lookout time to signal down either road.', next: 'crow-leg'},
        {id: 'whites', by: 'go', again: {afterNights: 2, times: 1}, words: "We'll cross the Whites after dark.",
          plain: 'There is no road and nothing out there to steer by until we see lamps.',
          thought: "If we lose each other out there, I'll have to find a truck in the dark without knowing which way it went.",
          hidden: 'Nobody meets the convoy on the salt. The encounter begins at the lamps on the far shore.', next: 'whites-leg'},
      ],
    },
    'mall-leg': {
      mission: convoy('mall-leg', 2, {path: 'haul-mall-first', riderStarts: [], load: {count: 2, lostAtATime: 1, what: 'loads'},
        gateGone, stopAt: 'sumps-gate'},
      {'all-kept': {next: 'offer'}, 'car-wrecked': {next: 'stranded'}}),
    },
    'crow-leg': {
      mission: convoy('crow-leg', 3, {path: 'haul-crow-first', riderStarts: [], load: {count: 2, lostAtATime: 1, what: 'loads'},
        lookoutSpots: ['crows-step']},
      {'all-kept': {next: 'offer'}, 'car-wrecked': {next: 'stranded'}}),
    },
    'whites-leg': {
      when: {part: 'dark'},
      mission: convoy('whites-leg', 3, {path: 'haul-whites-first', riderStarts: [], load: {count: 2, lostAtATime: 1, what: 'loads'},
        lightsAt: 'haul-meet'},
      {'all-kept': {next: 'offer'}, 'car-wrecked': {next: 'stranded'}}),
    },
    offer: {
      cue: 'open.haul.hail',
      lines: [
        {speaker: 'sumps-rider', when: {not: higherPrice}, words: "I ride for Sump. See my lads behind me? Give me one load out of those three and we'll clear the road for you."},
        {speaker: 'tally', when: {not: higherPrice}, words: "One load is a third of what we came for. If we pay him, he'll know it's worth waiting here for me again."},
        {speaker: 'sumps-rider', when: higherPrice, words: "I knew you'd come back. Last time I took one load. Today I want two out of the three, and then you can drive on."},
        {speaker: 'tally', when: higherPrice, words: "He's asking for both loads on the cart. If we pay him, all we'll have left is what's on the truck."},
      ],
      notes: 'Every route meets at haul-meet after the shore lamps on the Whites. The Rats wait at that same bend for the second haul when they were paid on the first.',
      choices: [
        {id: 'pay', by: 'do', when: {not: higherPrice}, words: "I'll hand over one load.",
          plain: 'The rider will let the other two loads through.',
          thought: "Two loads are better than none. I wish I knew how much he'd ask for next time.",
          hidden: 'The rider takes one cart load. The others keep their word on this run, and they ask for two at the same bend on the repeat.',
          effects: [paid], next: 'paid-leg'},
        {id: 'pay-two', by: 'do', when: higherPrice, words: "I'll hand over both cart loads.",
          plain: 'Only the load on the truck will go on to Tin Town.',
          thought: "One load is better than losing the lot, but we're giving away twice what we did last time.",
          hidden: 'The riders take both cart loads and keep off the road while Tally mends.',
          effects: [mark('paid-two-loads', "You paid the Road Rats two of Tally's loads for a clear road.")], next: 'paid-two-leg'},
        {id: 'refuse', again: {afterNights: 2, times: 1}, words: "We're keeping all three loads.",
          plain: 'The riders can follow the convoy and take everything if they stop it.',
          thought: "If I refuse, I'll have to keep them away from the cart as well as the truck.",
          hidden: 'The Rats follow. The Ring refusal adds two riders and the missing gate adds one on the Mall Road.',
          next: 'refused-leg'},
      ],
    },
    'paid-leg': {
      mission: convoy('paid-leg', 1, {path: 'haul-to-break', riderStarts: [], load: {count: 1, lostAtATime: 1, what: 'load'},
        quietPassage: true}, {'all-kept': {next: 'paid-break'}, 'car-wrecked': {next: 'stranded'}}),
    },
    'paid-two-leg': {
      mission: convoy('paid-two-leg', 1, {path: 'haul-to-break', riderStarts: [], load: {count: 1, lostAtATime: 1, what: 'load'},
        loadOn: 'truck', cartLoads: 0, quietPassage: true}, {'all-kept': {next: 'paid-break'}, 'car-wrecked': {next: 'stranded'}}),
    },
    'refused-leg': {
      mission: convoy('refused-leg', 2, {path: 'haul-to-break', riderStarts: ['haul-rider-left', 'haul-rider-right'], load: {count: 2, lostAtATime: 1, what: 'loads'},
        ringRefused, extraIfRingRefused: ['haul-rider-ring-left', 'haul-rider-ring-right'],
        gateGone, extraIfGateGone: 'haul-rider-gate', repeatPaid: higherPrice},
      {'all-kept': {next: 'break'}, 'some-kept': {effects: [mark('lost-a-load')], next: 'break'},
        'none-kept': {effects: [mark('cart-picked-clean')], next: 'break'}, 'car-wrecked': {next: 'lost-haul'}}),
    },
    'paid-break': {
      cue: 'open.haul.axle',
      lines: [
        {speaker: 'tally', words: "The cart axle has gone. I need a minute to mend it."},
        {speaker: 'tally', when: {not: {after: 'paid-two-leg'}}, words: "Those riders have stopped like they said they would, but they can see us from there. I can save the load on the cart if you stay where they can see you."},
        {speaker: 'tally', when: {after: 'paid-two-leg'}, words: "The cart's empty now, but it's still mine. Can you stay while I put the wheel back on?"},
      ],
      next: 'axle',
    },
    break: {
      cue: 'open.haul.axle',
      lines: [
        {speaker: 'tally', words: "The cart axle has gone. I need a minute to mend it, and I can see the Rats coming back."},
        {speaker: 'tally', words: "The truck can still drive. If you stay with me, we might get the cart home. If you cut it loose, we'll have whatever is still on the truck."},
      ],
      next: 'axle',
    },
    axle: {
      choices: [
        {id: 'hold', by: 'do', again: {afterNights: 2, times: 1}, words: "I'll stay while you mend it.",
          plain: 'Tally needs sixty seconds beside the broken axle.',
          thought: "If they get to her before she's done, they can take the truck load too.",
          hidden: 'The paid riders keep their word and watch from a distance. An unpaid stand can fail.',
          next: 'hold-road'},
        {id: 'cut', by: 'do', again: {afterNights: 2, times: 1}, words: "I'll cut the cart loose.",
          plain: "The truck can go now, but the cart and anything left on it will stay here.",
          thought: "I can keep the load on the truck if I stop trying to save everything.",
          hidden: 'The Rats take the cart after the convoy leaves.', effects: [lost], next: 'truck-home'},
      ],
    },
    'hold-road': {
      notes: 'Use the paid or refused leg of the current haul. A completed first haul must not change the other leg on the repeat.',
      mission: {
        id: `${ID}/hold-road`, kind: 'defend', by: 'foot', enemy: 'road-rats', minutes: 1, holds,
        rule: {at: 'haul-axle-bend', holdSeconds: 60, quietAfterPayment: {after: 'paid-break'},
          count: 2, drivenOutEndsIt: 2, weapons: ['brand', 'hand-flamer'], entries: ['haul-axle-left', 'haul-axle-right']},
        outcomes: {
          won: {cue: 'open.haul.repaired', lines: [{speaker: 'tally', words: "The wheel is back on. Get in your car and I'll get this lot home."}], next: 'mended-home'},
          lost: {next: 'lost-haul'},
        },
      },
    },
    'mended-home': {
      mission: convoy('mended-home', 2, {path: 'haul-home', riderStarts: [], load: {count: 2, lostAtATime: 1, what: 'loads'},
        carryManifest: true}, {'all-kept': {next: 'delivery'}, 'car-wrecked': {next: 'stranded'}}),
      notes: 'Carry the current cart manifest forward. With no cart loads left, escort the truck load alone.',
    },
    'truck-home': {
      mission: convoy('truck-home', 2, {path: 'haul-home', riderStarts: [], load: {count: 1, lostAtATime: 1, what: 'load'},
        loadOn: 'truck'}, {'all-kept': {next: 'delivery'}, 'car-wrecked': {next: 'stranded'}}),
    },
    delivery: {
      when: {reach: ['tin-town', 'store']},
      cue: 'open.haul.home',
      lines: [{speaker: 'tally', words: "That's everything we got home. Count it when you put it away, so we know what we need next time."}],
      effects: [home, {type: 'word', person: 'tally', by: 1}],
      next: 'again',
    },
    'lost-haul': {
      lines: [{speaker: 'tally', words: "They took the parts and the cart. Patience is still here, and so are we. Come on, let's get home."}],
      effects: [lost, mark('load-lost', 'The Road Rats took every load of mended parts.'), {type: 'feud', of: 'road-rats', by: 1}],
      next: 'again',
    },
    stranded: {
      lines: [{speaker: 'tally', words: "We'll get your car off the road first. The parts can wait until we know where everybody is."}],
      effects: [mark('haul-interrupted', 'The haul ended when your car needed a tow.')],
      next: 'again',
    },
    again: {
      when: {reach: 'tally'},
      lines: [
        {speaker: 'tally', when: {not: marked('second-run')}, words: "Gasket will have another three loads in two nights. If you want to go again, meet me at the Ring then."},
        {speaker: 'tally', when: marked('second-run'), words: "You've driven beside me twice. I'll see about getting another driver for the next trip."},
      ],
      choices: [
        {id: 'run-again', by: 'go', when: {all: [{nights: 2, since: 'again'}, {not: marked('second-run')}]},
          words: "I'll meet you at the Ring for the next haul.", plain: 'Three more loads are ready after two nights.',
          thought: "What the Rats learned last time will still matter on this road.",
          hidden: 'The repeat reads the first delivery, lost cart and payment before it loads.',
          effects: [mark('second-run')], next: 'loading'},
        {id: 'finish', words: "I'll leave the next trip with you.", plain: 'Tally will find her own escort.',
          thought: 'I can leave the next trip to somebody else.', hidden: 'This closes the haul.', next: 'finished'},
      ],
    },
  },
  ends: ['finished', 'unanswered'],
  ignored: {
    afterNights: 4, effects: [mark('notice-left', "Tally's parts stayed at the Bus Ring when nobody took the haul.")],
    next: 'unanswered',
  },
  later: [{id: 'waiting-parts', by: 'gasket', at: 'bus-ring', when: marked('notice-left'),
    lines: [{speaker: 'gasket', words: "Tally drove off with her cart empty. The parts are still in the corner where I stacked them."}]}],
};
