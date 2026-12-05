const ID = 'salt-mile';
const line = (speaker, words, extra) => ({speaker, words, ...extra});
const mark = (id, text) => ({type: 'mark', id: ID + '/' + id, text});
const marked = id => ({fact: 'mark', id: ID + '/' + id});
const stake = {fact: 'scrap', atLeast: 12};
const owed = {fact: 'promise', id: ID + '/stake'};
const deal = {fact: 'promise', id: ID + '/parrots-deal'};
const settleStake = {type: 'settle', id: ID + '/stake'};
const settleDeal = {type: 'settle', id: ID + '/parrots-deal'};
const duskAtStart = {all: [{part: 'dusk'}, {reach: ['salt-course', 'start'], within: 18}]};

export default {
  id: ID,
  title: 'The Salt Mile',
  kind: 'rival',
  reads: ['night', 'draw', 'scrap', 'promise', 'mark'],
  writes: ['mark', 'find', 'scrap', 'promise', 'settle', 'word', 'feud'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {fact: 'draw', name: 'start', chance: .6}]},
  sign: {kind: 'words', at: 'salt-course', seenWithin: 22, lastsNights: 3, nightsNeeded: 1,
    cue: 'open.salt.board'},
  beats: {
    board: {
      when: 'sign-seen',
      thoughts: [
        'The board says, "SALT MILE AT DUSK. BRING A CAR YOU CAN LOSE."',
        "There are oil drums all the way out across the salt. I could come back at dusk and see who's racing.",
      ],
      effects: [{type: 'find', site: 'salt-course'}],
      next: 'stake',
    },
    stake: {
      when: duskAtStart,
      lines: [
        line('lug', "I'm Lug. I'll race anyone who can get to the first drum."),
        line('lug', "I wrote that board to make people stop. If you lose, I'll take your stake and wave you home in your own car."),
        line('lug', 'We each put up twelve scrap. If you win, you get the pot. If you promise instead, you bring me twelve by the third dusk if I win.'),
        line('lug', 'The salt holds between the drums. Go outside them and it breaks like the top of a pie.'),
      ],
      choices: [
        {id: 'scrap-stake', by: 'do', when: {all: [stake, {not: owed}]}, words: "I'll put my twelve scrap in the tin.",
          plain: 'Lug puts twelve scrap in the tin first.',
          thought: "I can afford one race, but I could use that scrap back at home.",
          hidden: 'Twelve scrap goes into the pot.', effects: [{type: 'scrap', by: -12}],
          cue: 'open.salt.stake', next: 'offer'},
        {id: 'word-stake', by: 'do', when: {not: owed}, words: "I'll put up my word for twelve scrap.",
          plain: 'Lug leaves his twelve scrap in the tin.',
          thought: "I can race now, but I could be paying for it three dusks from now.",
          hidden: 'The promise stands if Lug wins or the driver leaves.',
          effects: [{type: 'promise', id: ID + '/stake', person: 'lug', dueNights: 3,
            text: 'You promised Lug twelve scrap by the third dusk if he won or you left the race.'}],
          next: 'offer'},
        {id: 'pay-lug', by: 'do', when: {all: [owed, stake]}, words: "Here's the twelve scrap I promised you.",
          plain: 'Lug holds out the tin.',
          thought: 'I can pay for the last race before I think about another one.',
          hidden: 'The old promise is settled. No new stake is taken.',
          effects: [{type: 'scrap', by: -12}, settleStake], next: 'stake'},
        {id: 'keep-the-car-home', words: "I'll take my car home tonight.",
          plain: 'The two cars are still on the hard ground.',
          thought: 'I could be back at the gate before it gets dark.',
          hidden: 'No new stake is taken and this storyline ends.', next: 'walked-away'},
      ],
    },
    offer: {
      when: duskAtStart,
      lines: [
        line('parrot', "Keep your voice down. Sump's put scrap on Lug, and I'll pay you twenty-four if you finish one car length behind him.", {low: true}),
        line('parrot', "You still owe Lug his stake if he wins. If you're farther back than a length, you won't get a thing from me.", {low: true}),
      ],
      choices: [
        {id: 'race-for-it', by: 'do', words: "I'll race Lug for the pot.",
          plain: 'Lug is waiting beside his car.',
          thought: "If I beat him, I'll have done it in front of everybody who backed him.",
          hidden: 'Parrot owes nothing. A clean win still costs Sump his bet.', next: 'mile'},
        {id: 'take-the-deal', by: 'do', words: "I'll let him have it by a length.",
          plain: 'Parrot holds the scrap where only you can see it.',
          thought: "I could come home with scrap, but I'd have to look Lug in the eye afterwards.",
          hidden: 'Parrot pays only if the agreed finish is made.',
          effects: [{type: 'promise', id: ID + '/parrots-deal', person: 'parrot', dueNights: 0,
            text: 'You told Parrot you would finish one car length behind Lug.'}],
          next: 'mile'},
      ],
    },
    mile: {
      mission: {
        id: ID + '/race', kind: 'race', by: 'car', minutes: 2, outing: true, holds: ['checkpoints', 'signs'],
        rule: {
          rival: 'lug', start: ['salt-course', 'start'], finish: ['salt-course', 'finish'],
          marks: [
            {at: ['salt-course', 'drum-one']},
            {at: ['salt-course', 'drum-two'], bend: true},
            {at: ['salt-course', 'drum-three']},
          ],
          metres: 1609.344, width: 12, soft: true, softSpeedMph: 30,
        },
        thoughts: ["I can see the next pair of drums. If I miss them, I'll be driving on the soft stuff."],
        outcomes: {
          won: {
            lines: [
              line('lug', "You left me room at every drum and beat me all the same. That was a proper race."),
              line('sump', "That was my scrap you drove off with. I'll remember what it cost me to watch."),
            ],
            effects: [{type: 'scrap', by: 24, when: {not: owed}}, {type: 'scrap', by: 12, when: owed},
              settleStake, settleDeal, {type: 'word', person: 'lug', by: 1, when: {not: marked('won-clean')}},
              {type: 'feud', of: 'road-rats', by: 1, when: {not: marked('won-clean')}},
              mark('won-clean', 'You beat Lug fairly on the Salt Mile, and Sump lost his bet.')],
            cue: 'open.salt.finish', next: 'rematch',
          },
          'threw-it': {
            when: deal,
            lines: [line('parrot', "That was one length. Here's the twenty-four, and I'll thank you to count it at home.", {low: true})],
            effects: [{type: 'scrap', by: 24}, settleDeal,
              mark('threw-it', "You lost to Lug by a length and took Parrot's scrap.")],
            cue: 'open.salt.finish', next: 'rematch',
          },
          'won-by-a-foul': {
            lines: [
              line('lug', "I had to climb out over the door, but I'm all right. You got across first, so you can have the pot."),
              line('sump', "You can keep what you won. If you come to our door after putting my driver in a hole, it'll stay shut."),
            ],
            effects: [{type: 'scrap', by: 24, when: {not: owed}}, {type: 'scrap', by: 12, when: owed},
              settleStake, settleDeal, {type: 'word', person: 'road-rats', set: 'Cold'},
              {type: 'feud', of: 'road-rats', by: 1},
              mark('won-by-a-foul', "You pushed Lug into soft salt and won, and Sump shut the Road Rats' door to you.")],
            cue: 'open.salt.crust', next: 'door-shut',
          },
          lost: {
            lines: [
              line('lug', "I've got the stake this time. Come back another dusk and see if you can take mine."),
              line('parrot', "That wasn't the finish we agreed on, so my scrap stays with me.", {when: deal, low: true}),
            ],
            effects: [settleDeal, mark('lost-fairly', 'Lug beat you on the Salt Mile and kept the stake.')],
            cue: 'open.salt.finish', next: 'rematch',
          },
          left: {
            lines: [line('lug', "You left the mile, so the stake is mine. I'll wait here until you're back on hard ground.")],
            effects: [settleDeal, mark('left-mile', 'You left the Salt Mile before the finish and forfeited the stake.')],
            next: 'rematch',
          },
        },
      },
    },
    rematch: {when: {all: [{nights: 1}, duskAtStart]}, next: 'stake',
      notes: 'Each later dusk can start a fresh race. Reopen the stake and the private offer on each visit.'},
  },
  ends: ['walked-away', 'door-shut', 'missed'],
  ignored: {afterNights: 3, effects: [mark('passed-board', 'You let the Salt Mile go by without racing Lug.')], next: 'missed'},
  later: [
    {id: 'dot-heard', by: 'dot', at: 'tin-town', when: marked('threw-it'),
      lines: [line('dot', "Parrot said you could put a car exactly where you wanted it, even if that meant second place. She thought I'd find that funny.")]},
    {id: 'dot-missed-mile', by: 'dot', at: 'tin-town', when: marked('passed-board'),
      lines: [line('dot', 'Lug put his board away after three dusks. He said he was fed up with racing his own shadow.')]},
  ],
  notes: {
    board: 'SALT MILE AT DUSK. BRING A CAR YOU CAN LOSE.',
    race: "The integration card places the drums on the Whites. Only a finish within the agreed length with Parrot's deal active reports threw-it.",
  },
};
