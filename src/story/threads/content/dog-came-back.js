const ID = 'dog-came-back';
const line = (speaker, words, extra) => ({speaker, words, ...extra});
const mark = (id, text) => ({type: 'mark', id: ID + '/' + id, text});
const marked = id => ({fact: 'mark', id: ID + '/' + id});
const hasToll = {fact: 'scrap', atLeast: 36};
const canPayParrot = {fact: 'scrap', atLeast: 12};
const racedLug = {fact: 'mark', id: 'salt-mile/won-clean'};
const droveOut = {fact: 'mark', id: 'radio-hill-voice/drove-out'};
const ready = {fact: 'word', of: 'walkers', atLeast: 'Friendly'};
const holds = ['checkpoints', 'signs'];
const cart = ['spoke-cart', 'roadside'];
const mouth = ['the-pocket', 'mouth'];
const home = ['tin-town', 'gate'];

function rescueParty(opener) {
  return {
    mission: {
      id: ID + '/party-rescue-' + opener, kind: 'party-rescue', by: 'car', minutes: 6, outing: true,
      enemy: 'road-rats', cars: 2, holds,
      rule: {
        entrance: mouth, lookout: ['the-pocket', 'watch-car'], pen: ['the-pocket', 'wheel-gap'],
        drain: ['the-pocket', 'wreck-gap'], chaseTo: ['the-pocket', 'spur'], home,
        via: ['the-pocket', 'road-home'], riders: [['the-pocket', 'first-buggy'], ['the-pocket', 'second-buggy']],
        returnRiders: [['the-pocket', 'first-buggy']], carries: true, opening: opener, people: 2,
        guards: 1, chaseWithin: 140, safeGap: 25, chaseSeconds: 35, opensAfter: 25,
        fallBackBefore: 60, escortSeconds: 85, moments: ['whistle'], wrecked: true,
      },
      lines: [line('moss', "The pen is open. They're both in Bess, and I'm taking the road to Tin Town.", {radio: true, moment: 'whistle'})],
      outcomes: {
        'all-home': {
          lines: [line('moss', "They're both here. The dog came up the bank after we'd parked Bess, and she hasn't left Vera's side.")],
          effects: [{type: 'feud', of: 'road-rats', by: 1}, mark('party-drove', 'You rode with the party that brought the Spokes home.')],
          cue: 'open.dog.home', next: 'homecoming',
        },
        'bess-holed': {
          lines: [line('moss', "They're both here. Bess took a knock on the road, but she got them to the gate.")],
          effects: [{type: 'feud', of: 'road-rats', by: 1}, mark('party-drove', 'You rode with the party that brought the Spokes home.')],
          cue: 'open.dog.home', next: 'homecoming',
        },
        'some-home': {
          lines: [line('moss', "The family turned back for each other when your car stopped. The dog got clear, and we can try again when you're ready.")],
          effects: [mark('first-try-failed', 'The Spokes went back to the wheel stack after a failed rescue.')],
          next: 'party-talk',
        },
        'none-home': {
          lines: [line('moss', "We had to turn back before the pen opened. The dog is clear of the wrecks, and we can try again when you're ready.")],
          effects: [mark('first-try-failed', 'The Spokes went back to the wheel stack after a failed rescue.')],
          next: 'party-talk',
        },
      },
    },
  };
}

export default {
  id: ID,
  title: 'The dog that came back',
  kind: 'stranger',
  reads: ['night', 'draw', 'scrap', 'word', 'mark'],
  writes: ['find', 'mark', 'scrap', 'word', 'feud'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {fact: 'draw', name: 'start', chance: .6}]},
  sign: {kind: 'stranger', at: cart, seenWithin: 25, lastsNights: 3, nightsNeeded: 2, cue: 'open.dog.paws'},
  beats: {
    cart: {
      when: 'sign-seen',
      thoughts: [
        "The dog has been running by my door since the burnt cart. Every time I slow down, she looks back down the road.",
        "If I open my door, she'll come home with me. If I turn round, I might find out why she keeps looking back.",
      ],
      effects: [{type: 'find', site: 'spoke-cart'}],
      choices: [
        {id: 'take-home', by: 'go', when: {reach: ['spoke-cart', 'town-turn'], within: 25},
          words: "I'll give the dog a ride to Tin Town.",
          plain: 'The dog comes right up to the open door.',
          thought: "Moss could use a dog at the gate. If I drive home now, I won't find out what she keeps looking at.",
          hidden: 'The dog rides home and stays at the gate. The family remains unknown.',
          cue: 'open.dog.aboard', next: 'keep'},
        {id: 'take-her-road', by: 'go', when: {reach: ['spoke-cart', 'wreck-turn'], within: 25},
          words: "I'll drive back and see where the dog wants to go.",
          plain: 'The dog walks to the turn and waits there.',
          thought: "She keeps coming back to this turn. If she's looking for somebody, I can't ask her to stay with me.",
          hidden: 'The dog leads to the Pocket and will leave with her family if they come home.',
          effects: [mark('followed-her', 'You followed the dog from the burnt cart instead of taking her home.')], next: 'follow'},
      ],
    },
    keep: {
      when: {reach: home, within: 18},
      lines: [line('moss', "Put a sack by the gate and she can sleep there. She heard you coming before I heard the engine.")],
      thoughts: ['The dog has curled up where she can see the road in both directions.'],
      effects: [mark('kept-the-dog', 'You brought the dog to Tin Town, where she sleeps at the gate and warns Moss about riders.')],
      next: 'gate-dog',
    },
    follow: {
      mission: {
        id: ID + '/follow', kind: 'reach', by: 'car', minutes: 2, outing: false, holds,
        rule: {destination: ['the-pocket', 'rim'], within: 30, success: 'found'},
        thoughts: ["The dog stays on the hard track. She stops every time I lose sight of her."],
        outcomes: {
          found: {
            lines: [line('you', "I'll leave the car here. I can see where the dog goes between the wrecks.")],
            effects: [{type: 'find', site: 'the-pocket'}], next: 'walk-down',
          },
        },
      },
    },
    // The walk from the rim down to the mouth, on foot, ends at Parrot's scene. Nobody searches for anybody here.
    'walk-down': {
      mission: {
        id: ID + '/walk-down', kind: 'onfoot', by: 'foot', minutes: 2, outing: false, holds,
        rule: {destination: mouth, within: 18, success: 'at-the-mouth'},
        outcomes: {'at-the-mouth': {next: 'pocket'}},
      },
    },
    pocket: {
      when: {reach: mouth, within: 42},
      thoughts: [{thought: "Vera's put her wrench down. The dog is watching her hands.", slot: 'after'}],
      lines: [
        line('vera-spoke', "I'm Vera Spoke. That's my Ned behind the stack. Our cart burned on the road, and the scrap we'd put by for the toll went with it."),
        line('vera-spoke', "They put us to work taking wheels off cars for what we owe. The dog got out between two wrecks, and I thought she'd gone for good."),
        line('vera-spoke', "We slept one more night by the wheel stack. Ned gave his blanket to the dog, so I hope you've come to take us out.", {when: marked('left-for-tonight')}),
        line('parrot', "I know that car. Last time you came in here you drove out with all four wheels. I still can't think how you did it.", {when: droveOut}),
        line('parrot', "Lug said you left him room at every drum. I'll leave you room to turn round here, if that's what you want.", {when: racedLug}),
        line('parrot', "Nobody gets hurt in my Pocket over a toll. Sump told me to keep them here until somebody puts thirty-six in his tin."),
        line('parrot', "I've got twenty-four scrap's worth of wheels they've taken off already. Bring me twelve when the watch changes at dusk. I'll count those wheels against the rest of their toll and let them walk out.", {low: true}),
        line('parrot', "If you come back in a car after dark without paying, the watch will come after you. They take their orders from Sump."),
      ],
      choices: [
        {id: 'pay', when: hasToll, words: "I'll pay the thirty-six scrap. Let them walk out with me.",
          plain: 'Parrot holds out the tin.',
          thought: "They can leave in daylight if I pay, but Sump will have my scrap.",
          hidden: 'The family is released and goes to Tin Town with the dog.',
          effects: [{type: 'scrap', by: -36}, mark('paid-toll', "You paid off the Spokes' toll at the Pocket.")],
          cue: 'open.dog.toll', next: 'walk-out'},
        {id: 'parrots-price', by: 'do', when: canPayParrot, words: "I'll meet you at dusk and pay you twelve.",
          plain: 'Parrot rests a boot on the stack of wheels.',
          thought: "I can save twenty-four scrap if I wait. Until dusk they're still here with the Rats.",
          hidden: "Parrot gives Sump the value of the wheels and the player's twelve. The family walks out at dusk.",
          next: 'parrots-release'},
        {id: 'night-car', words: "I'll bring my car round after dark.",
          plain: 'Ned points to the gap beside the last stack.',
          thought: "They can both fit in my car. I'll have to slow right down to pick them up, and the watch will hear the engine.",
          hidden: 'A car rescue at night. A wreck sends the driver home, and the family goes back to the wheel stack.',
          lines: [line('ned-spoke', "I'll have Mum by the gap when it gets dark. If we hear you stop, we'll come straight out.")],
          next: 'night-pickup'},
        {id: 'leave-tonight', when: {not: marked('left-for-tonight')}, words: "I'll come back tomorrow.",
          plain: 'Vera puts her wrench down and waits for your answer.',
          thought: "They'll spend another night taking wheels off if I go home now.",
          hidden: 'The Pocket choices reopen after a banked night.',
          lines: [line('vera-spoke', "We'll be here in the morning. I just hope somebody brings another blanket.")],
          effects: [mark('left-for-tonight', 'You left the Spokes at the Pocket for another night.')], next: 'pocket-wait'},
        {id: 'raise-party', by: 'go', when: {reach: home, within: 25}, words: "I'll go home and ask for people to come with me.",
          plain: 'The road back to Tin Town is open.',
          thought: "We could get both of them out while I draw the buggies away, but I'd be asking other people to take the risk.",
          hidden: 'Tin Town gathers a party. The dog stays hidden by the wrecks until they come.', next: 'party-talk'},
      ],
    },
    'pocket-wait': {when: {nights: 1, since: 'pocket-wait'}, next: 'pocket'},
    'parrots-release': {
      when: {all: [{part: 'dusk'}, {reach: mouth, within: 42}]},
      lines: [line('parrot', "The watch has gone to eat. If you've still got the twelve, I'll go and take the wheels off their tally.")],
      choices: [
        {id: 'pay-parrot', by: 'do', when: canPayParrot, words: "Here's the twelve. Let them come out with me.",
          plain: 'Parrot has the tin and the wheels beside her.',
          thought: "I can take them home now. Parrot still has to explain the wheels to Sump.",
          hidden: 'Parrot lets the family walk out with the dog while the watch changes.',
          effects: [{type: 'scrap', by: -12}, mark('parrots-price-paid', 'Parrot took twelve scrap and credited the Spokes for their work to clear the rest of the toll.')],
          cue: 'open.dog.toll', next: 'walk-out'},
        {id: 'back-from-price', by: 'do', words: "I'll come back when I've decided what to do.",
          plain: 'Parrot sets the tin down.',
          thought: "I haven't paid her yet. I can still ask Moss for help.",
          hidden: 'No scrap changes hands. The original choices stay open.',
          next: 'pocket'},
      ],
    },
    // Paid out, the family waits by the last stack with the dog until the driver stops the car beside them, and rides to
    // Tin Town in it. Nobody chases a car whose toll is paid (DOG-FINDS-POLISH).
    'walk-out': {
      mission: {
        id: ID + '/walk-out', kind: 'rescue', by: 'car', minutes: 3, outing: false, holds,
        rule: {pickup: ['the-pocket', 'wheel-gap'], home, seats: 2, people: 2, foundWithinMetres: 9,
          loadBelowMph: 3, markRoute: true, homeWithin: 18, success: 'all-home', pickupMoment: 'aboard',
          pickupCue: 'open.dog.aboard', moments: ['aboard']},
        thoughts: ["Vera and Ned are waiting by the last stack with the dog. I'll stop the car beside them so they can climb in."],
        lines: [line('vera-spoke', "Ned's got the dog on his knee, so we're ready to go whenever you are.", {moment: 'aboard'})],
        outcomes: {'all-home': {cue: 'open.dog.home', next: 'homecoming'}},
      },
    },
    'night-pickup': {
      when: {all: [{part: 'dark'}, {reach: ['the-pocket', 'car-turn'], within: 25}]},
      mission: {
        id: ID + '/night-rescue', kind: 'rescue', by: 'car', minutes: 3, outing: true, holds,
        rule: {pickup: ['the-pocket', 'wheel-gap'], home, seats: 2, people: 2, foundWithinMetres: 9,
          loadBelowMph: 3, markRoute: true, success: 'all-home', wrecked: 'back-to-stack',
          pickupMoment: 'aboard'},
        thoughts: ["I have to slow down at the last stack long enough for both of them to get in."],
        outcomes: {
          'all-home': {
            lines: [line('ned-spoke', "I heard that dog running alongside us until we got to the hard road.")],
            effects: [mark('drove-them-out', 'You drove the Spokes out of the Pocket after dark.')],
            cue: 'open.dog.home', next: 'homecoming',
          },
          'back-to-stack': {
            lines: [line('moss', "The tow driver saw two people turn back to the stack. The dog slipped away between the wrecks before he came for you.")],
            effects: [mark('first-try-failed', 'The night pickup failed and the Spokes went back to the wheel stack.')],
            next: 'party-talk',
          },
        },
      },
      notes: 'Set the Pocket watch on the return road. The dog follows on a separate safe track and never enters the line of the cars.',
    },
    'party-talk': {
      when: {reach: 'moss', within: 15},
      lines: [
        line('moss', "The Rats will be looking for somebody with a tin of scrap. If you make them follow your car, we can get to the pen while they're looking the other way."),
        line('moss', "I'll bring Bess, and Rell has offered to open the pen if you draw the buggies out.", {when: ready}),
        line('moss', "I'll bring Bess and open the pen when you've drawn the buggies out. When I get them aboard, stay with me all the way to the gate.", {when: {not: ready}}),
      ],
      choices: [
        {id: 'ride-out', by: 'do', words: "I'll draw the watch away while you fetch the family.",
          plain: 'Bess is waiting at the gate with room for two passengers.',
          thought: "If I go too far, the buggies can turn back before the pen is open.",
          hidden: 'A party rescue. The dog waits well away from the pursuit.',
          cue: 'open.dog.party', next: [{when: ready, to: 'party-with-rell'}, {to: 'party'}]},
        {id: 'put-off', words: "I'll leave Bess at the gate for now.",
          plain: 'Moss takes his hand off the starter.',
          thought: "They're still taking wheels off for the Rats. I could come back when I'm ready to help.",
          hidden: 'Moss waits for the driver to come back.', next: 'party-talk'},
      ],
    },
    party: rescueParty('moss'),
    'party-with-rell': rescueParty('rell'),
    homecoming: {
      when: {reach: home, within: 18},
      lines: [
        line('ned-spoke', "Her name's Spoon. When she was little she used to steal the spoon out of Mum's bowl."),
        line('vera-spoke', "We'll sleep by your gate tonight if Moss will have us. Tomorrow we'll walk on, and Spoon will come with us."),
        line('moss', "I've put down three sacks. You can tell me which one she's going to steal."),
      ],
      thoughts: [{thought: "The dog won't have to sleep with one eye on the road tonight.", slot: 'after'}],
      effects: [mark('family-home', 'You brought the Spokes to Tin Town and learned that their dog is called Spoon.'),
        {type: 'word', person: 'cart-family', by: 1}],
      next: 'family-safe',
    },
  },
  ends: ['gate-dog', 'family-safe', 'missed'],
  ignored: {afterNights: 3, effects: [mark('left-cart', 'You drove past the burnt cart without stopping for the dog.')], next: 'missed'},
  later: [
    {id: 'paid-our-toll', by: 'vera-spoke', at: 'tin-town', when: marked('paid-toll'),
      lines: [line('vera-spoke', "You paid Sump what he asked. I'll know where to find you if I ever have a cart worth lending.")]},
    {id: 'heard-you-stop', by: 'vera-spoke', at: 'tin-town', when: marked('drove-them-out'),
      lines: [line('vera-spoke', "I thought the watch would hear you stop. Ned had his hand on the door before I'd let go of the wrench.")]},
    {id: 'gate-warning', by: 'moss', at: 'tin-town', when: marked('kept-the-dog'),
      lines: [line('moss', "The dog started barking before I saw the riders. I had time to get everybody away from the gate.", {cue: 'open.dog.alert'})]},
    {id: 'left-with-family', by: 'moss', at: 'tin-town', when: {all: [marked('family-home'), {nights: 1, since: 'homecoming'}]},
      lines: [line('moss', "The Spokes walked out at daylight, and Spoon went with them. I watched her try to carry two sacks and drop both.")]},
    {id: 'empty-road', by: 'dot', at: 'tin-town', when: marked('left-cart'),
      lines: [line('dot', "A dog was waiting by a burnt cart for three nights. A trader saw her trot into the wreck fields this morning.")]},
  ],
  notes: 'The stranger sign is witnessed from the car. The dog runs, rides or sits as the scene needs, clear of moving cars and any combat.',
};
