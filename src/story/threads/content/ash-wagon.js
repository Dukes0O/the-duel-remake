// The written scenes are in docs/story/threads/ash-wagon.md.
const ID = 'ash-wagon';
const marked = name => ({fact: 'mark', id: `${ID}/${name}`});
const mark = (name, text) => ({type: 'mark', id: `${ID}/${name}`, ...(text ? {text} : {})});
const shownCamp = {fact: 'mark', id: 'runaway/drew-the-camp'};
const stopped = mark('wagon-stopped', "You stopped the Ash Men's wagon before it could take the Walkers' tenth.");
const stood = mark('stood-with-them', 'You stood with the Walkers when the Ash Men came to answer you.');
const backRoad = mark('knows-the-back-road', 'You know the back road to the Grey Camp.');
const paid = mark('paid-their-tenth', "Tin Town paid the Walkers' tenth from its own bundles.");
const doubleTenth = mark('double-tenth', 'The Ash Men came back in greater numbers and took twice the usual tenth.');
const left = mark('tenth-left', "The Walkers still pay the Ash Men's wagon.");
const wentHome = mark('went-home-first', "You went home before the Ash Men came back to the Walkers' camp.");
const followed = mark('followed-the-tenth', "The Walkers paid the tenth, and you learned the wagon's back road.");
const holds = ['checkpoints', 'signs'];
const missedAnswer = {all: [marked('wagon-stopped'), {nights: 1, since: 'answer'},
  {not: {chose: 'stand'}}, {not: {chose: 'go-home'}}]};
const answerLostEffects = [doubleTenth, {type: 'word', person: 'walkers', by: -1}, {type: 'feud', of: 'ash-men', by: 1}];
const collection = {all: [{reach: 'ash-wagon-crossing'}, {nights: 1, since: 'count'}, {part: 'dusk'}]};

export default {
  id: ID,
  title: 'The ash wagon',
  kind: 'feud',
  reads: ['night', 'mark'],
  writes: ['mark', 'word', 'feud', 'debt'],
  cast: {}, // Rell speaks for the Walkers, Wim says what she sees, and Clinker sends the wagon for Old Smoke.
  starts: {all: [{fact: 'night', atLeast: 13}, {not: {fact: 'thread', id: ID, at: 'any'}}]},
  // The ruts run 140 m from the camp towards the crossing, and are read from within 40 m of any part of them.
  sign: {kind: 'tracks', at: 'ash-wagon-ruts', seenWithin: 40, along: 140, lastsNights: 3, cue: 'open.wagon.ruts'},
  beats: {
    sign: {
      when: 'sign-seen',
      thoughts: ["Something heavy went out from the Walkers' camp towards the burn. I can see where the wheels sank, even in this hard ground."],
      next: 'count',
    },
    count: {
      when: {reach: 'rell'},
      lines: [
        {speaker: 'wim', words: "There are fewer jars than yesterday. I can see the bare place where the other ones were."},
        {speaker: 'rell', words: "We have twenty bundles of wood and ten jars of lamp fat. I've set two bundles and one jar aside for the wagon."},
        {speaker: 'rell', words: "Every tenth day Clinker sends a wagon for Old Smoke. He takes a tenth of whatever wood and fat we carry in from the burn, and I pay it so they leave our other carts alone."},
        {speaker: 'dace', when: {not: {fact: 'mark', id: 'dace-sent-away'}},
          words: "I hate seeing her count what's left. I wish we could just keep the wood we brought in."},
        {speaker: 'rell', words: "They're due tomorrow at dusk. If you stop that wagon, they'll come to our camp next, because they know we're the ones who have to stay here."},
        {speaker: 'you', when: shownCamp, words: "I know where they unload. The boy drew me the Grey Camp in the ash by our hearth."},
        {speaker: 'rell', when: shownCamp, words: "Then you can start from the unloading yard and find the road the wagon takes back, where nobody watches. Keep your lamps below the ridge."},
      ],
      choices: [
        {id: 'stop', by: 'go', words: "I'll stop the wagon on the road.",
          plain: 'Clinker will send people to the camp if his wagon comes back empty.',
          thought: "I can stop one wagon. I'll have to come back when the Walkers are the ones in its way.",
          hidden: 'The escorts give way if beaten. Clinker sends more men that night.',
          next: 'intercept'},
        {id: 'follow', by: 'go', when: {not: shownCamp}, words: "I'll follow it without letting them see me.",
          plain: 'The Walkers will still pay when the wagon comes tomorrow.',
          thought: "Knowing where it goes might help somebody later. It won't put tomorrow's share back on Rell's cart.",
          hidden: 'The wagon leads to the Grey Camp. The return trip can reveal the back road.',
          next: 'follow'},
        {id: 'take-back-way', by: 'go', when: shownCamp, words: "I'll start from the unloading yard.",
          plain: 'You know the unloading place, and you still have to drive the back road.',
          thought: "The boy saved me one trip behind the wagon. I can start where it unloads.",
          hidden: 'The known yard skips the tail. The player still has to learn the back road by driving it.',
          next: 'back-road'},
        {id: 'pay', words: "I'll ask Tin Town to pay this tenth.",
          plain: 'Tin Town can spare two bundles of wood and one jar of lamp fat. The Walkers will owe Tin Town that share.',
          thought: "Rell can keep her own wood and fat, and we can make do with less for a night.",
          hidden: "The Ash Men collect this tenth without a fight, and Old Smoke considers Tin Town a payer.",
          next: 'store'},
        {id: 'leave', by: 'go', words: "I'll leave the wagon alone.",
          plain: 'The Walkers will pay the usual tenth.',
          thought: "Rell knows what it costs. If I leave it, she won't have anything extra taken for my sake.",
          hidden: 'The wagon keeps its round.', effects: [left], next: 'left'},
      ],
    },
    intercept: {
      when: collection,
      cue: 'open.wagon.approach',
      lines: [{speaker: 'you', words: "That's Clinker's wagon, and those are the Ash Men escorting it. If I make them turn back, Rell gets to keep what her people gathered."}],
      mission: {
        id: `${ID}/stop`, kind: 'rider-fight', by: 'car', minutes: 2, holds, enemy: 'ash-men', cars: 2, outing: true,
        rule: {riderStarts: ['ash-wagon-escort-front', 'ash-wagon-escort-back']},
        outcomes: {
          won: {cue: 'open.wagon.turned',
            lines: [{speaker: 'you', words: "The wagon's going back to Clinker empty. Rell said his men would come to her camp next, so I'll go back there before it gets dark."}],
            effects: [stopped], next: 'answer'},
          lost: {next: 'missed'},
        },
      },
    },
    answer: {
      when: {all: [{reach: 'rell'}, {part: 'dark'}, {not: missedAnswer}]},
      lines: [
        {speaker: 'rell', words: "Clinker's wagon went home empty, and now I can see his lamps coming back. There are more of them this time."},
        {speaker: 'wim', words: "Those lamps are closer now. I can see them through the gaps in our carts."},
        {speaker: 'rell', moment: 'wait', words: "Clinker's men won't come while there's still light. Wait here by the carts with us, and you'll see their lamps long before they reach the camp."},
      ],
      choices: [
        {id: 'stand', by: 'do', words: "I'll stand here with you.",
          plain: 'The Ash Men are coming on foot for the wood and the fat.',
          thought: "I stopped the wagon, so I should be here when the people who sent it come back.",
          hidden: 'A held camp keeps the supplies and gains enough time to move off the wagon route.', next: 'defend'},
        {id: 'go-home', by: 'go', words: "I'll go home before they reach the camp.",
          plain: 'Rell will have to face Clinker with the people already at the camp.',
          thought: "I can still leave this fight. Rell can't take the whole camp with her before they get here.",
          hidden: 'Clinker takes four bundles of wood and two jars of lamp fat. Rell remembers that you left her to face him.',
          effects: [wentHome], next: 'answer-lost'},
      ],
    },
    defend: {
      cue: 'open.wagon.answer',
      mission: {
        id: `${ID}/defend`, kind: 'defend', by: 'foot', enemy: 'ash-men', minutes: 2, holds,
        // OPEN-T-ROAD-SECOND-DRIVE: the man on the road sets out first and the two in the dark beside it after him, one at
        // a time, and Rell says where each one is coming from.
        rule: {at: 'ash-wagon-ruts', count: 3, drivenOutEndsIt: 3, weapons: ['brand', 'hand-flamer'],
          entries: ['ash-wagon-camp-left', 'ash-wagon-camp-road', 'ash-wagon-camp-right'], setOutSeconds: [12, 4, 20],
          moments: ['begin', 'coming-ahead', 'coming-left', 'coming-right', 'coming-behind']},
        lines: [
          {speaker: 'rell', moment: 'begin', words: "The first one is coming down the road. The other two are waiting out in the dark on either side of it."},
          {speaker: 'rell', moment: 'coming-ahead', words: "One of them is coming straight at you."},
          {speaker: 'rell', moment: 'coming-left', words: "One of them is coming at you on your left."},
          {speaker: 'rell', moment: 'coming-right', words: "One of them is coming at you on your right."},
          {speaker: 'rell', moment: 'coming-behind', words: "One of them is coming up behind you."},
        ],
        outcomes: {
          won: {lines: [{speaker: 'rell', words: "We kept the wood and the fat. We'll break camp at first light and use the ford, so they won't find us sitting here when the wagon comes round."}],
            effects: [stood, {type: 'word', person: 'walkers', by: 1}, {type: 'feud', of: 'ash-men', by: 1}], next: 'stood'},
          lost: {next: 'answer-lost'},
        },
      },
    },
    follow: {
      when: collection,
      cue: 'open.wagon.approach',
      thoughts: ["I can stay far enough back to see the wagon's lamps without lighting up its tailboard."],
      mission: {
        id: `${ID}/follow`, kind: 'lookout', by: 'car', minutes: 2, holds,
        rule: {via: 'ash-wagon-crossing', destination: 'grey-camp', lookoutSpots: ['ash-wagon-lookout'],
          riderStarts: [], viaWithin: 25, within: 30, seenAfterSeconds: 8, turnsIn: 12, coneDegrees: 40},
        outcomes: {
          'not-seen': {
            lines: [{speaker: 'you', words: "They took the jars off at the Grey Camp. I can see the other ruts leading out behind the yard."}],
            effects: [mark('knows-the-yard', 'You saw where the Ash Men unload the wagon.')], next: 'back-road',
          },
          seen: {next: 'spotted'},
        },
      },
    },
    'back-road': {
      when: {all: [{reach: 'grey-camp'}, {nights: 1, since: 'count'}]},
      thoughts: ["I'll follow the ruts out of the yard until I know where they join the road."],
      mission: {
        id: `${ID}/back-road`, kind: 'reach', by: 'car', minutes: 2, holds,
        rule: {destination: 'ash-wagon-back-road-exit', via: 'ash-wagon-back-road-bend', within: 35, viaWithin: 25,
          success: 'learned', wrecked: 'lost'},
        outcomes: {
          learned: {cue: 'open.wagon.back-road', lines: [
            {speaker: 'you', words: "The ruts come out below the ridge. I could bring a cart out this way without going past the gate."},
          ], effects: [backRoad, followed], next: 'learned'},
          lost: {next: 'spotted'},
        },
      },
    },
    store: {
      when: {reach: ['tin-town', 'store']},
      cue: 'open.wagon.tenth',
      lines: [
        {speaker: 'auntie-solder', words: "I can spare two bundles and one jar from the store. We'll burn a smaller fire in the cookstove until we bring more wood in."},
        {speaker: 'rell', words: "We owe you a tenth, then. Next time we bring in wood and fat, you'll have first call on our share."},
      ],
      effects: [paid, {type: 'debt', id: `${ID}/walkers-owe-tin-town`, person: 'walkers', text: "The Walkers owe Tin Town two bundles of wood and a jar of lamp fat."},
        {type: 'word', person: 'walkers', by: 1}],
      next: 'paid',
    },
    missed: {
      lines: [{speaker: 'rell', words: "The wagon got through, so I gave them the usual share. We'll wait here with you until the tow comes."}],
      effects: [left], next: 'left',
    },
    'answer-lost': {
      lines: [{speaker: 'wim', words: "There are fewer jars than when we set them out. They even took the one by the stove."}],
      effects: answerLostEffects,
      next: 'doubled',
    },
    spotted: {
      lines: [{speaker: 'rell', words: "The wagon got its tenth. A rider came by afterwards and asked if we'd sent a car after it, so leave that road alone until they stop looking."}],
      effects: [left, {type: 'feud', of: 'ash-men', by: 1}], next: 'left',
    },
  },
  ends: ['stood', 'learned', 'paid', 'left', 'doubled', 'ignored'],
  ignored: [
    {when: missedAnswer, afterChoice: {id: 'stop', times: 1}, effects: answerLostEffects, next: 'doubled'},
    {afterNights: 3, effects: [left], next: 'ignored'},
  ],
  later: [
    {id: 'next-tenth', by: 'rell', at: 'ash-wagon-ruts', when: marked('tenth-left'),
      lines: [{speaker: 'rell', words: "I used to count the days till we could rest. Now I count the days till the wagon comes back."}]},
    {id: 'borrowed-wood', by: 'rell', at: 'ash-wagon-ruts', when: marked('double-tenth'),
      lines: [{speaker: 'rell', words: "We borrowed wood for supper the night they came back. If you stop another wagon, come and tell me first."}]},
    {id: 'left-her', by: 'rell', at: 'ash-wagon-ruts', when: marked('went-home-first'),
      lines: [{speaker: 'rell', words: "You stopped the wagon and then went home before Clinker's men came. I stood in front of the carts with Wim behind me. I'll remember who was here that night."}]},
    {id: 'show-us-the-road', by: 'rell', at: 'ash-wagon-ruts', when: marked('followed-the-tenth'),
      lines: [{speaker: 'rell', words: "You know the wagon's back road now. If we ever have to leave here in a hurry, I'd like you to show it to us."}]},
  ],
  notes: {
    firstCollectionNight: 4,
    firstPlayableCollectionNight: 14,
    collectionEveryNights: 10,
    // Rell says the wagon is due tomorrow, so the storyline begins only on the night before a collection: 13, 23, 33.
    startsTheNightBeforeACollection: true,
    // The main story may read these marks when its own parley opens, in this order. It owns whether Old Smoke comes.
    parley: [
      {when: marked('stood-with-them'), speaker: 'old-smoke',
        words: "You stood by the Walkers after you stopped my wagon. I thought you would go home and leave them to pay for it."},
      {when: marked('double-tenth'), speaker: 'old-smoke',
        words: "You stopped my wagon and the Walkers paid twice. I wonder if they think you did them a kindness."},
      {when: marked('wagon-stopped'), speaker: 'old-smoke',
        words: "My wagon came back empty. I sent it out again because I knew where the Walkers had to sleep."},
      {when: marked('paid-their-tenth'), speaker: 'old-smoke',
        words: "You paid the Walkers' share from your own store. I still got my tenth, and now they owe you instead."},
    ],
  },
};
