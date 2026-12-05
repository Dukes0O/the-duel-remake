// The beacon (docs/story/threads/the-beacon.md). OPEN-T-FRIENDS places and loads it.
const ID = 'the-beacon';
const line = (speaker, words) => ({speaker, words});
const mark = (name, text) => ({type: 'mark', id: ID + '/' + name, text});
const marked = id => ({fact: 'mark', id});
const onTheAir = marked('night-mail/valve-delivered');
const crewHome = marked('lights-on-the-whites/all-hands-home');
const spratLed = marked('lights-on-the-whites/sprat-led');
const mastheadWatch = {fact: 'made', id: 'watch/ships-salt-pan'};
const buoyFound = {fact: 'found', site: 'bell-buoy'};
const wick = words => line('wick', words);
const sprat = words => line('sprat', words);
const fathom = words => line('fathom', words);
const imre = words => line('captain-imre', words);
const shipRadio = words => ({...imre(words), radio: true});
const hetty = words => ({...line('hetty', words), radio: true});
const holds = ['checkpoints', 'signs'];
const ships = 'ships-in-sand';
const buoy = 'bell-buoy';
const bracket = [buoy, 'lamp-housing'];
const guideRule = {moments: ['bell-buoy', 'shelter-from-haze', 'ship-ladder'], maxGapMetres: 100};
const watchRule = {
  at: buoy, entries: [[buoy, 'road-side'], [buoy, 'salt-side'], [buoy, 'bell-side']],
  count: 3, drivenOutEndsIt: 2, weapons: ['brand'],
};
const held = mark('held-the-buoy', "You drove the Road Rats away and kept a light on the Bell Buoy.");
const lostLamps = [
  {...shipRadio("They'll wait below the bell. The lookout can see their cart lamp now, and he'll call them home."), when: mastheadWatch},
  {...shipRadio("They know to wait below the bell until first light. Their cart lamp will stay with them."), when: {not: mastheadWatch}},
];

export default {
  id: ID,
  title: 'The beacon',
  kind: 'build',
  reads: ['night', 'mark', 'made', 'found'],
  writes: ['find', 'made', 'mark', 'word'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 3}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'flare', at: buoy, seenWithin: 3800, part: 'dark', lastsNights: 1, cue: 'open.buoy.flare'},

  beats: {
    flare: {
      when: 'sign-seen',
      lines: [
        {...hetty("The lookout saw a flare by the Bell Buoy. He says one of the boats is late coming home."), when: mastheadWatch},
      ],
      thoughts: ["That flare went up from the salt. Somebody needs a light to steer by."],
      next: 'at-the-buoy',
    },

    'at-the-buoy': {
      when: {reach: buoy},
      cue: 'open.buoy.bell',
      lines: [
        {...fathom("We heard the bell long before we found it. I'll bring the crew up behind your lamps, if you can take it slowly."), when: {not: spratLed}},
        {...sprat("I brought them up to the bell, and the cart is right behind me. Drive slowly, please, so I don't lose your lamps."), when: spratLed},
      ],
      thoughts: [
        {thought: "I know that bell. I've never seen a light on it.", when: buoyFound},
        {thought: "This must be the Bell Buoy. I can put it on my map now that I've stood under it.", when: {not: buoyFound}},
        "There's an empty bracket above the bell's cage. It looks like it could hold a lamp.",
      ],
      effects: [{type: 'find', site: buoy, when: {not: buoyFound}}],
      next: 'guide-in',
    },

    'guide-in': {
      mission: {
        id: ID + '/guide-in', kind: 'drive', by: 'car', minutes: 2, holds, rule: guideRule,
        outcomes: {
          home: {
            lines: [sprat("I could see your lamps all the way in. I only walked into one person, and that was because he stopped.")],
            effects: [{type: 'word', person: 'deck-folk', by: 1}],
            next: 'with-wick',
          },
          lost: {
            lines: lostLamps,
            effects: [mark('walked-in-cold', "The crew lost your lamps and waited in the cold beside the Bell Buoy.")],
            next: 'with-wick',
          },
        },
      },
    },

    'with-wick': {
      when: {reach: [ships, 'patience-ladder']},
      lines: [
        wick("Come up the ladder as far as the galley, and I'll give you the pieces for the lamp. I've found a spare glass that ought to fit."),
        {...wick("I remember who brought us home. I'll trim the wick while you load the glass, and the first night's oil is on me."), when: crewHome},
        {...wick("The tin by the galley door has all the oil for the lamp. You'll have to fetch it and trim the wick yourself."), when: {not: crewHome}},
      ],
      thoughts: [
        "I can find out if the glass fits before I promise anybody a light every night.",
        "If I bounce the car over the salt crust, I'll be coming back here with a bundle of broken glass.",
      ],
      next: 'drive-the-glass',
      notes: {handoff: 'Wick speaks from the ladder. Load the glass and oil in the car before the drive starts. When he supplies the oil for free, he brings the full tin to the ladder.'},
    },

    'drive-the-glass': {
      mission: {
        id: ID + '/drive-the-glass', kind: 'drive', by: 'car', minutes: 2, holds,
        rule: {moments: ['ships', 'firm-salt', 'bell-buoy']},
        outcomes: {
          intact: {next: 'by-hand'},
          broken: {
            effects: [mark('broke-the-glass', "The lamp glass broke on the drive to the Bell Buoy.")],
            next: 'lantern',
          },
        },
      },
    },

    lantern: {
      when: {reach: [ships, 'patience-ladder']},
      lines: [
        wick("Take the lantern from the foot of the ladder. It should fit the bracket until I can find another glass."),
      ],
      next: 'by-hand',
      notes: {delivery: 'Make a quiet return by the same route, carrying the borrowed lantern and the original tin of oil in the car.'},
    },

    'by-hand': {
      when: {reach: buoy},
      thoughts: ["I'll carry the lamp pieces and the tin of oil from the car up to the bracket."],
      mission: {
        id: ID + '/light-the-buoy', kind: 'onfoot', by: 'foot', minutes: 2, holds,
        rule: {pickup: [buoy, 'unload'], destination: bracket, wrenchSeconds: 5},
        outcomes: {
          lit: {
            cue: 'open.buoy.lit',
            lines: [sprat("I can see the bell through the bars now. I wonder how far out you can see that light.")],
            effects: [{type: 'made', id: ID + '/lamp', text: "You put a working lamp in the bracket above the Bell Buoy's cage."}],
            next: 'keep-a-light',
          },
        },
      },
    },

    'keep-a-light': {
      lines: [
        shipRadio("If the lamp burns every night, every boat will have a mark to steer for. The riders can steer by it just as well as we can."),
        {...hetty("The ships can call me when a boat's crew is out. I'll pass the word, and you can shut the lamp when the boat comes in."), when: onTheAir},
        {...shipRadio("We can't get word to the hill when we send a boat out. We can keep a light or send a car when we see a flare."), when: {not: onTheAir}},
      ],
      choices: [
        {id: 'all-night', words: "Let's keep the lamp lit every night.",
          plain: "The light is visible from the salt road.",
          thought: "Nobody will have to wait for me to answer a flare. The riders will have a light to steer by tonight.",
          hidden: "The lamp stays on for the first watch. The player defends it against the riders who follow the light.",
          lines: [{...wick("I'll walk over from the Patience and tend the lamp for the first watch."), radio: true}],
          effects: [mark('lit-every-night', "You chose to keep the Bell Buoy lit every night.")],
          next: 'first-watch'},
        {id: 'on-the-word', when: onTheAir, words: "Let's light it when Hetty says a boat's crew is out.",
          plain: "The Radio Hill set can reach the ships again.",
          thought: "It'll burn less oil and give the riders fewer nights to follow it. We'll be depending on somebody hearing the call.",
          hidden: "The Deck Folk light the buoy when Radio Hill says a boat's crew is out. On the next watch the player lights it for the first crew.",
          lines: [shipRadio("I'll call the hill on its own channel before we send anybody out. If the hill can't answer, we'll wait for daylight.")],
          effects: [mark('lit-on-the-word', "You chose to light the Bell Buoy when Radio Hill says a boat's crew is out.")],
          next: 'on-the-word-watch'},
        {id: 'leave-dark', by: 'do', words: "I'll put it out and guide the next boat's crew in when they send up a flare.",
          plain: "Sprat puts a hand on the shutter.",
          thought: "The riders won't have a light to follow. The crew will be waiting in the cold until a car comes.",
          hidden: "The lamp stays dark. On the next watch a flare brings the driver out to guide a boat's crew home.",
          lines: [sprat("I'll put a second flare in the cart. If the first one goes out before you see it, we'll still have one to show you.")],
          effects: [mark('left-dark', "You chose to leave the Bell Buoy dark and guide its boats home by car.")],
          next: 'dark-flare'},
      ],
    },

    'first-watch': {
      when: {all: [{part: 'dark'}, {reach: buoy}]},
      lines: [sprat("Those are the Road Rats coming from the road. Wick says they saw the light and want the oil. He's still up there beside it. Will you come out with the Brand and turn them back?")],
      thoughts: ["If I keep the riders off the buoy, Wick can leave the light burning until the boat comes in."],
      mission: {
        id: ID + '/first-watch', kind: 'defend', by: 'foot', enemy: 'road-rats', minutes: 2, holds, rule: watchRule,
        outcomes: {
          won: {
            lines: [wick("They've gone back to the road. I'll trim the lamp so the next boat has a mark to steer for.")],
            effects: [held],
            next: 'nightly-light',
          },
          lost: {
            cue: 'open.buoy.shutter',
            lines: [wick("I've shut the lamp for tonight. Come back another night and light it if you want another go, but if they come this close again I'm taking the oil back to the ship.")],
            effects: [mark('put-out', "Wick put the Bell Buoy's lamp out after the Road Rats got through on the first watch.")],
            next: 'relight',
          },
        },
      },
    },

    relight: {
      when: {all: [{nights: 1, since: 'first-watch'}, {part: 'dark'}, {reach: buoy}]},
      lines: [wick("I walked back out from the ship to meet you. The oil's still here, so we can light the wick when you're ready.")],
      mend: {
        id: ID + '/relight', what: "I'll light the wick again.", wrenchSeconds: 2, cue: 'open.buoy.lit',
      },
      next: 'second-watch',
    },

    'second-watch': {
      lines: [wick("The Road Rats have come back for the oil. If they get past you again, I'll save what's left for our masthead lamp.")],
      mission: {
        id: ID + '/second-watch', kind: 'defend', by: 'foot', enemy: 'road-rats', minutes: 2, holds, rule: watchRule,
        outcomes: {
          won: {
            lines: [wick("The riders have gone. We've still got our oil, and the crew can see the buoy from out on the salt.")],
            effects: [held],
            next: 'nightly-light',
          },
          lost: {
            cue: 'open.buoy.shutter',
            lines: [wick("I'm taking the oil back for the masthead. The next boat will need your car and a flare to find the way in.")],
            effects: [mark('oil-withdrawn', "After the second raid Wick took the Bell Buoy's oil back for the masthead lamp.")],
            next: 'watch-suspended',
          },
        },
      },
    },

    'on-the-word-watch': {
      when: {all: [{nights: 1, since: 'keep-a-light'}, {part: 'dark'}]},
      lines: [hetty("Imre says the Patience's boat is late home from the channel. Can you light the lamp at the bell so her crew can see the way in?")],
      next: 'signal-lamp',
    },

    'signal-lamp': {
      when: {all: [{part: 'dark'}, {reach: buoy}]},
      mend: {
        id: ID + '/signal-lamp', what: "I'll open the shutter and light the wick.", wrenchSeconds: 2, cue: 'open.buoy.lit',
      },
      next: 'signal-return',
    },

    'signal-return': {
      when: {seconds: 15},
      lines: [
        {...fathom("I had your light all the way to the bell. I'll bring the cart and the crew in from here."), when: {not: spratLed}},
        {...sprat("I saw your light from the far side of the channel. I can see the ship from here, and the whole crew is right behind me."), when: spratLed},
      ],
      effects: [mark('crew-saw-the-lamp', "You lit the Bell Buoy after Hetty's call, and the boat's crew came home by its light.")],
      next: 'signal-light',
      notes: {shutter: 'The crew walks into view and passes the buoy. Leave the light on until the crew has reached the ships, then close the shutter.'},
    },

    'dark-flare': {
      when: {all: [{nights: 1, since: 'keep-a-light'}, {part: 'dark'}]},
      cue: 'open.buoy.flare',
      thoughts: ["That's a flare over the bell again. I said I'd bring the car when I saw one."],
      next: 'dark-guide',
    },

    'dark-guide': {
      when: {reach: buoy},
      lines: [
        {...fathom("We've got the cart ready. I'll walk at the head and keep where I can see your lamps."), when: {not: spratLed}},
        {...sprat("I'll walk at the head this time. Keep your lamps where I can see them and I'll bring the others behind you."), when: spratLed},
      ],
      mission: {
        id: ID + '/guide-by-flare', kind: 'drive', by: 'car', minutes: 2, holds, rule: guideRule,
        outcomes: {
          home: {
            lines: [imre("The boat came in behind your car. I'll put your name beside the watch in the log.")],
            effects: [mark('guided-by-flare', "You answered a flare at the dark Bell Buoy and guided the boat's crew in by car.")],
            next: 'dark-buoy',
          },
          lost: {
            lines: lostLamps,
            effects: [mark('lost-the-car-lamps', "You answered a flare at the dark Bell Buoy, but the crew lost sight of your car.")],
            next: 'dark-buoy',
          },
        },
      },
    },
  },

  ends: ['nightly-light', 'signal-light', 'dark-buoy', 'watch-suspended', 'watch-expired', 'passed'],
  ignored: [
    {afterNights: 1, next: 'passed',
      effects: [mark('left-the-flare', "You did not follow the boat's flare to the Bell Buoy.")]},
    {afterNights: 3, when: {nights: 3, since: 'first-watch'}, next: 'watch-expired'},
    {afterNights: 3, when: {nights: 3}, next: 'watch-expired'},
  ],
  later: [
    {id: 'waited-out', by: 'captain-imre', at: ships, when: marked(ID + '/left-the-flare'),
      lines: [
        {...imre("The lookout brought the boat in from the buoy when he saw the cart's lamp. He stayed at his post until every hand was aboard."), when: mastheadWatch},
        {...imre("The boat's crew waited by the buoy until the sun rose. Everyone came aboard with salt on their boots and no feeling in their toes."), when: {not: mastheadWatch}},
      ]},
    {id: 'lamp-visible', by: 'wick', at: ships, when: marked(ID + '/held-the-buoy'),
      lines: [wick("Last night the boat came home by our lamp. A buggy came as far as the buoy too, and we heard it turn back.")]},
    {id: 'another-flare', by: 'sprat', at: ships, when: {any: [{ended: 'dark-buoy'}, {ended: 'watch-suspended'}]},
      lines: [sprat("We've packed two flares for the next boat. Will you look for us if you see one go up?")]},
    {id: 'report-walked-in-cold', by: 'captain-imre', at: 'ships-in-sand', when: marked(ID + '/walked-in-cold'),
      lines: [line('captain-imre', "I put a kettle on for the crew you met at the buoy. They were too cold to undo their own boots when they came in.")]},
    {id: 'report-broke-the-glass', by: 'wick', at: 'ships-in-sand', when: marked(ID + '/broke-the-glass'),
      lines: [line('wick', "My old lantern fits up there better than it ever fitted by the ladder. I'll leave it with you until I find more glass.")]},
    {id: 'report-oil-withdrawn', by: 'wick', at: 'ships-in-sand', when: marked(ID + '/oil-withdrawn'),
      lines: [line('wick', "The oil I fetched back is in the masthead tin. I've left the buoy lamp where you fitted it.")]},
    {id: 'report-crew-saw-the-lamp', by: 'hetty', at: 'radio-hill', when: marked(ID + '/crew-saw-the-lamp'),
      lines: [line('hetty', "The Patience called to say the crew had seen your light. I waited up until Imre said every hand was aboard.")]},
    {id: 'report-guided-by-flare', by: 'captain-imre', at: 'ships-in-sand', when: marked(ID + '/guided-by-flare'),
      lines: [line('captain-imre', "The crew tells me the car had room for the cart to follow it. I've asked them to keep that distance from your lamps next time.")]},
    {id: 'report-lost-the-car-lamps', by: 'captain-imre', at: 'ships-in-sand', when: marked(ID + '/lost-the-car-lamps'),
      lines: [line('captain-imre', "When your lamps went out of sight, the crew sat down beside the bell. I've told them to do the same next time.")]},
    {id: 'report-watch-expired', by: 'wick', at: 'ships-in-sand', when: {ended: 'watch-expired'},
      lines: [line('wick', "I went back to the Patience after three nights. I left the lamp as you last had it.")]},
  ],

  notes: {
    trial: 'Fill the lamp from the tin carried from the Patience, then light it for the trial and close the shutter until a policy is chosen.',
    wickAtBuoy: 'Wick walks from the Patience to tend the lamp before the first watch starts. After its loss he returns to the ship and walks back to the buoy before the retry. During the signal watch the player lights the lamp without him.',
    beacon: 'Draw light at the bracket above the existing cage at night and light the big map symbol only when the lamp burns. Finding the buoy and lighting it are separate.',
    watch: 'The nightly choice records intent. After the first defence fails, the put-out mark records the loss and the lamp stays dark until relit on a later night. A win on either watch keeps it lit on later nights. After the second loss, keep the lamp dark and the oil aboard the Patience.',
    signal: 'Use the hill channel for the notice even if the ships keep their channel private. On the next night, play the radio call only once and let the player light the lamp. Future crews travel by day if the hill cannot answer.',
    dark: 'On the next night after the choice, draw a flare above the buoy and have the crew wait there for the car. After the dark or suspended ending, use the same drive for later flares. If no car comes, the crew waits by the bell until the lookout can call them in or first light comes.',
  },
};
