// The beacon (docs/story/threads/the-beacon.md). OPEN-T-BEACON places and loads it.
const ID = 'the-beacon';
const line = (speaker, words) => ({speaker, words});
const mark = (name, text) => ({type: 'mark', id: ID + '/' + name, text});
const marked = id => ({fact: 'mark', id});
const onTheAir = marked('night-mail/valve-delivered');
const crewHome = marked('lights-on-the-whites/all-hands-home');
const mastheadWatch = {fact: 'made', id: 'watch/ships-salt-pan'};
const buoyFound = {fact: 'found', site: 'bell-buoy'};
const wick = words => line('wick', words);
const sprat = words => line('sprat', words);
const imre = words => line('captain-imre', words);
const hetty = words => ({...line('hetty', words), radio: true});
const holds = ['checkpoints', 'signs'];
const ships = 'ships-in-sand';
const buoy = 'bell-buoy';
const leftDark = mark('left-dark', "You left the Bell Buoy dark and agreed to guide shore parties home by car.");

export default {
  id: ID,
  title: 'The beacon',
  kind: 'build',
  reads: ['night', 'mark', 'made', 'found'],
  writes: ['find', 'made', 'mark', 'word'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'flare', at: buoy, seenWithin: 3800, part: 'dark', lastsNights: 1, cue: 'open.buoy.flare'},

  beats: {
    flare: {
      when: 'sign-seen',
      lines: [
        {...hetty("The masthead lookout saw the flare first. It came from the salt beside the Bell Buoy, and a shore party is due back tonight."), when: mastheadWatch},
      ],
      thoughts: ["That flare went up from the salt. Somebody needs a light to steer by."],
      choices: [
        {id: 'follow-the-flare', by: 'go', words: "I'll drive out to where the flare went up.",
          plain: "The light hangs low over the flat ground.",
          thought: "I'll have to keep my bearing after it goes out.",
          hidden: "The player reaches the Bell Buoy, which joins the map if it was unknown.",
          next: 'at-the-buoy'},
      ],
    },

    'at-the-buoy': {
      when: {reach: buoy},
      cue: 'open.buoy.bell',
      lines: [
        sprat("We can hear the bell, but we couldn't tell which way it was ringing from. The others are behind me."),
        sprat("There's a place for a lamp on that buoy. Look up through the frame. You can see the sky where the glass ought to be."),
      ],
      thoughts: [
        {thought: "I know that bell. I've never seen a light on it.", when: buoyFound},
        {thought: "This must be the Bell Buoy. I can put it on my map now that I've stood under it.", when: {not: buoyFound}},
      ],
      effects: [{type: 'find', site: buoy, when: {not: buoyFound}}],
      choices: [
        {id: 'lead-home', by: 'do', words: "Walk behind my lamps, and I'll drive slowly enough for you to keep close.",
          plain: "Sprat waves the rest of the party over.",
          thought: "If I hurry, they'll be looking for my car in the haze all over again.",
          hidden: "The first return by car. Losing the party means it has to wait in the shelter of the buoy for first light.",
          next: 'guide-in'},
      ],
    },

    'guide-in': {
      mission: {
        id: ID + '/guide-in', kind: 'drive', by: 'car', minutes: 2, holds,
        rule: {moments: ['bell-buoy', 'shelter-from-haze', 'ship-ladder'], maxGapMetres: 100},
        outcomes: {
          home: {
            lines: [sprat("I could see your lamps all the way in. I only walked into one person, and that was because he stopped.")],
            effects: [{type: 'word', person: 'deck-folk', by: 1}],
            next: 'with-wick',
          },
          lost: {
            lines: [imre("They waited by the buoy and came in when they could see the ships. They're aboard now, and they're very cold.")],
            effects: [mark('walked-in-cold', "The shore party lost your lamps and waited until daylight to walk in.")],
            next: 'with-wick',
          },
        },
      },
    },

    'with-wick': {
      when: {reach: ships},
      lines: [
        wick("Come up the ladder and see me. I've got a glass that fits the buoy and a tin of oil you can carry in the car."),
        {...wick("I remember who brought us home. I'll trim the wick while you load the glass, and the first night's oil is on me."), when: crewHome},
        {...wick("I can spare enough oil to try the lamp. You'll have to bring the first night's oil up from our store yourself."), when: {not: crewHome}},
      ],
      thoughts: ["It's a long way for a piece of glass. I can find out if it fits before I promise anybody a light every night."],
      choices: [
        {id: 'carry-the-lamp', by: 'do', words: "I'll load the glass and oil and take them out to the buoy.",
          plain: "Wick has wrapped the glass and set it beside the oil tin.",
          thought: "If I bounce the car over the salt crust, I'll be coming back here with a bundle of broken glass.",
          hidden: "Drive one load from the ships. Without Wick's help the store is an extra stop before leaving.",
          next: 'drive-the-glass'},
      ],
    },

    'drive-the-glass': {
      mission: {
        id: ID + '/drive-the-glass', kind: 'drive', by: 'car', minutes: 2, holds,
        rule: {moments: ['ships', 'firm-salt', 'bell-buoy']},
        outcomes: {
          intact: {next: 'by-hand'},
          broken: {
            lines: [wick("I've only got a ship's lantern left. Bring it with you and we'll see if the frame can hold that instead.")],
            effects: [mark('broke-the-glass', "The lamp glass broke on the drive, so Wick lent you a ship's lantern for the buoy.")],
            next: 'lantern',
          },
        },
      },
    },

    lantern: {
      when: {reach: ships},
      lines: [wick("I'll need it back when we find a proper glass. It was the one we kept at the foot of the ladder.")],
      next: 'by-hand',
      notes: {delivery: 'Make a quiet return by the same route, carrying the borrowed lantern and the original oil.'},
    },

    'by-hand': {
      when: {reach: buoy},
      thoughts: ["The car can't get the oil up there for me. I'll have to get out and carry it the rest of the way."],
      mission: {
        id: ID + '/light-the-buoy', kind: 'onfoot', by: 'foot', minutes: 2, holds,
        rule: {pickup: [buoy, 'unload'], destination: [buoy, 'lamp-housing'], wrenchSeconds: 5},
        outcomes: {
          lit: {
            cue: 'open.buoy.lit',
            lines: [sprat("I can see the bell now. All that time it was hanging right under the place for a lamp.")],
            effects: [{type: 'made', id: ID + '/lamp', text: "You put a working lamp in the Bell Buoy's old housing."}],
            next: 'keep-a-light',
          },
        },
      },
    },

    'keep-a-light': {
      lines: [
        imre("If the lamp burns every night, every party will know how to come home. The riders can steer by it just as well as we can."),
        {...hetty("The ships can call me when a party is out. I'll pass the word on my own set, and the lamp can stay dark when everybody is home."), when: onTheAir},
        {...imre("We can't get word to the hill when we send a party out. We can keep a light every night or send a car when we see a flare."), when: {not: onTheAir}},
      ],
      choices: [
        {id: 'all-night', words: "Let's keep the lamp lit every night.",
          plain: "The light is visible from the salt road.",
          thought: "Nobody will have to wait for me to answer a flare. The riders will have a light to steer by tonight.",
          hidden: "The lamp stays on. Survive one defence to establish the nightly watch.",
          next: 'first-watch'},
        {id: 'on-the-word', when: onTheAir, words: "Let's light it when Hetty says a party is out.",
          plain: "The Radio Hill set can reach the ships again.",
          thought: "It'll burn less oil and give the riders fewer nights to follow it. We'll be depending on somebody hearing the call.",
          hidden: "On declared shore nights only, the Deck Folk light it after Radio Hill relays the ships' call.",
          lines: [imre("I'll call the hill on its own channel before we send anybody out. If the hill can't answer, we'll wait for daylight.")],
          effects: [mark('lit-on-the-word', "You agreed to light the Bell Buoy on nights when Radio Hill reports a shore party out.")],
          next: 'signal-light'},
        {id: 'leave-dark', by: 'do', words: "I'll put it out and guide parties in when they send up a flare.",
          plain: "Sprat puts a hand on the shutter.",
          thought: "The riders won't have a light to follow. The shore party will be waiting in the cold until a car comes.",
          hidden: "Close the shutter. Future flares call for a drive to bring each party in.",
          lines: [sprat("I'll tell the others to keep a second flare. If the first one goes out before you see it, we'll still have one to show you.")],
          effects: [leftDark],
          next: 'dark-buoy'},
      ],
    },

    'first-watch': {
      when: {part: 'dark'},
      lines: [sprat("Those are the Road Rats coming from the road. Wick says they saw the light and want the oil. He's still up there beside it. Will you come out with the Brand and turn them back?")],
      thoughts: ["If I can keep them off the buoy for one watch, Wick can get the lamp shut away from them."],
      mission: {
        id: ID + '/first-watch', kind: 'defend', by: 'foot', enemy: 'road-rats', minutes: 2, holds,
        rule: {
          at: buoy, entries: [[buoy, 'road-side'], [buoy, 'salt-side'], [buoy, 'bell-side']],
          count: 3, drivenOutEndsIt: 2, weapons: ['brand'],
        },
        outcomes: {
          won: {
            lines: [wick("They've gone back to the road. I'll trim the lamp again before I go home, so the next party has a light all the way in.")],
            effects: [mark('lit-every-night', "You and the Deck Folk agreed to keep the Bell Buoy lit every night."),
              mark('held-the-buoy', "You kept the Road Rats away from the Bell Buoy on the first lit night.")],
            next: 'nightly-light',
          },
          lost: {
            cue: 'open.buoy.shutter',
            lines: [wick("I put the lamp out and took the oil back down. They've gone past us now, but we'll have to bring the next party in by car.")],
            effects: [mark('left-dark', "Wick put the Bell Buoy out, and the next shore party will need a car to guide it."),
              mark('buoy-overrun', "The Road Rats came for the light, and Wick put it out until they went past.")],
            next: 'dark-buoy',
          },
        },
      },
    },
  },

  ends: ['nightly-light', 'signal-light', 'dark-buoy', 'passed'],
  ignored: {afterNights: 1, next: 'passed',
    effects: [mark('left-the-flare', "You left the shore party to wait for daylight beside the Bell Buoy.")]},
  later: [
    {id: 'waited-out', by: 'captain-imre', at: ships, when: {ended: 'passed'},
      lines: [imre("The shore party spent the night under the buoy. They came in when the sun rose, and nobody could feel their toes.")]},
    {id: 'lamp-visible', by: 'wick', at: ships, when: {ended: 'nightly-light'},
      lines: [wick("Last night the party came home by our lamp. A buggy came as far as the buoy too, and we heard it turn back.")]},
    {id: 'party-out', by: 'hetty', at: 'radio-hill', when: {all: [{ended: 'signal-light'}, {part: 'dark'}]},
      lines: [hetty("There was a party out on the salt last night. I'd had word from the ships, so when the light came on I knew who it was for.")]},
    {id: 'another-flare', by: 'sprat', at: ships, when: {ended: 'dark-buoy'},
      lines: [sprat("We've packed two flares for the next walk. Will you look for us if you see one go up?")]},
  ],

  notes: {
    trial: 'After fitting the lamp, light it long enough to check it, then shutter it until a policy is chosen.',
    beacon: 'Use the existing Bell Buoy. Draw the light in its housing on the land at night, and light its symbol on the big map only when the lamp is burning. The old bell and the discovered site remain when dark.',
    watch: 'Light it every night on the nightly policy. On the signal policy, light it only after Radio Hill relays that a party is out. A public call to Radio Hill does not share the ships’ own channel.',
    dark: 'For later parties send a flare and offer the same drive to guide them in. If no car comes, they wait by the buoy until daylight.',
  },
};
