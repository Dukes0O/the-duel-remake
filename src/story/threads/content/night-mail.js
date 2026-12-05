// The night mail (docs/story/threads/night-mail.md). OPEN-T-NIGHT-MAIL places and loads it.
const ID = 'night-mail';
const line = (speaker, words) => ({speaker, words});
const radio = (speaker, words) => ({speaker, words, radio: true});
const mark = (name, text) => ({type: 'mark', id: ID + '/' + name, text});
const marked = id => ({fact: 'mark', id});
const buoyFound = {fact: 'found', site: 'bell-buoy'};
const heardTwo = marked('radio-hill-voice/heard-two-voices');
const parrotUnavailable = {any: [marked('radio-hill-voice/took-the-set'), marked('radio-hill-voice/two-voices')]};
const toldTheVoice = marked(ID + '/told-the-voice');
const delivered = marked(ID + '/valve-delivered');
const missed = mark('dawn-missed', "Your spare valve was unavailable at dawn, and Bern spent Radio Hill's spare battery to get one call through.");
const hetty = words => radio('hetty', words);
const bern = words => line('bern', words);
const imre = words => line('captain-imre', words);
const holds = ['checkpoints', 'signs'];
const ships = 'ships-in-sand';

export default {
  id: ID,
  title: 'The night mail',
  kind: 'need',
  reads: ['night', 'found', 'mark', 'feud'],
  writes: ['find', 'word', 'mark'],
  cast: {},
  starts: {all: [{fact: 'night', atLeast: 2}, {not: {fact: 'thread', id: ID, at: 'any'}},
    {fact: 'draw', name: 'start', chance: .5}]},
  sign: {kind: 'call', at: 'radio-hill', part: 'dark', lastsNights: 1, cue: 'open.night-mail.call'},

  beats: {
    call: {
      when: 'sign-seen',
      lines: [
        hetty("This is Hetty on Radio Hill. The ships' radio has lost a valve, and Bern has one spare. Can you carry it for us?"),
        hetty("Their other parties call at dawn. If the ships can't answer, those parties will count them lost."),
        hetty("Come to our red lamp if you can help. Don't tell me which road you'll take, because anybody with a set can hear us."),
      ],
      thoughts: ["Hetty hasn't said which way to go, and she hasn't asked where I am."],
      next: 'the-spare',
    },

    'the-spare': {
      when: {reach: 'radio-hill'},
      lines: [
        bern("I've wrapped it in a sock. It's glass, so don't trust the sock to do more than it can."),
        bern("The road is quickest with your lamps lit. The Rats heard Hetty, and they'll be looking for any car driving from here to the ships."),
        {...bern("You know the Bell Buoy. If you cross the Whites without lamps, you can use the bell when you lose the ships in the haze."), when: buoyFound},
        {...bern("You can cross the Whites in the dark, but the ships are hard to pick out in the haze. If you can't see them, stop before you turn."), when: {not: buoyFound}},
        line('rell', "My people can walk the valve in with you. We'll stop at first light and walk on tomorrow night, so we won't make their call."),
        bern("If you can't get it there by dawn, I'll take my spare battery to the ships. It might get one call out of their old valve."),
      ],
      effects: [{type: 'find', site: 'radio-hill'}],
      choices: [
        {id: 'road', by: 'go', words: "I'll take the road with my lamps on.",
          plain: "The road is easy to see from the ramp.",
          thought: "I'll be early if I get through. The Rats will see me coming.",
          hidden: "An outrun. The Rats cut off the road if they know the route or if their feud is Raiding or worse.",
          next: 'on-the-air'},
        {id: 'whites', by: 'go', words: "I'll turn my lamps off and go across the salt.",
          plain: "The ships' lamps are small and the salt is white.",
          thought: "The Rats won't see my lamps. I might lose the way too.",
          hidden: "A slow drive by bearings. Telling the voice costs the driver time when the Rats show up on the way in.",
          next: 'on-the-air'},
        {id: 'walk', by: 'go', words: "I'll leave the car here and go with the Walkers.",
          plain: "Rell has a blanket and a place for the sock in her bag.",
          thought: "The valve will get there in one piece, but it won't get there for the call.",
          hidden: "Two nights on foot with the Walkers, with a rest between. The car stays at Radio Hill.",
          next: 'walkers'},
      ],
    },

    'on-the-air': {
      cue: 'open.night-mail.second-voice',
      lines: [
        {...radio('parrot', "This is Bern. Which road are you on? The ships need to know where to send a hand to meet you."),
          as: 'A voice on the radio', when: {not: parrotUnavailable}},
        {...radio('sumps-rider', "This is Bern. Which road are you on? The ships need to know where to send a hand to meet you."),
          as: 'A voice on the radio', when: parrotUnavailable},
      ],
      thoughts: [
        {thought: "There's a buggy idling behind that voice. It's the same sound I heard the night there were two voices on the same set.", when: heardTwo},
        "Bern said where she'd go if I was late. She never said she'd send anybody to meet me.",
      ],
      choices: [
        {id: 'answer', words: "I'll tell you where I am.",
          plain: "The radio is open and the voice is waiting.",
          thought: "If it is Bern, I could use the help. If it isn't, I'm telling a stranger where to find me.",
          hidden: "The player reports the chosen route. Sump's riders use it to close the road or cost time at the salt crossing.",
          lines: [
            {...radio('you', "I'm on the road with my lamps lit."), when: {chose: 'road'}},
            {...radio('you', "I'm crossing the Whites with my lamps out."), when: {chose: 'whites'}},
          ],
          effects: [mark('told-the-voice', "You told the voice that sounded like Bern which way you were taking the valve.")],
          next: 'chosen-route',
        },
        {id: 'stay-quiet', by: 'do', words: "I'll leave the microphone alone.",
          plain: "The voice waits, then cuts out.",
          thought: "If there's a hand waiting for me, they'll have to go back without me.",
          hidden: "The caller learns nothing. The ordinary riders on the road are already waiting.",
          next: 'chosen-route'},
      ],
    },

    'chosen-route': {
      next: [
        {when: {chose: 'whites'}, to: 'salt-drive'},
        {when: {any: [toldTheVoice, {fact: 'feud', of: 'road-rats', atLeast: 'Raiding'}]}, to: 'road-blocked'},
        {to: 'road-chase'},
      ],
    },

    'road-chase': {
      lines: [hetty("Those lights behind you are the Road Rats. They've heard there's a valve in a car, and they'll have it if they can catch you.")],
      mission: {
        id: ID + '/stay-ahead', kind: 'outrun', by: 'car', enemy: 'road-rats', cars: 2, minutes: 2, holds,
        rule: {destination: ships, limitSeconds: 120},
        outcomes: {
          away: {next: 'before-dawn'},
          late: {next: 'late-with-valve'},
          caught: {next: 'broken-valve'},
        },
      },
    },

    'road-blocked': {
      lines: [hetty("Those are the Road Rats across the road. They mean to stop you and take what the ships need. Wait until you can get past them.")],
      mission: {
        id: ID + '/clear-the-road', kind: 'rider-fight', by: 'car', enemy: 'road-rats', cars: 3, minutes: 2, holds,
        rule: {destination: ships, limitSeconds: 120},
        outcomes: {
          won: {next: 'before-dawn'},
          late: {next: 'late-with-valve'},
          lost: {next: 'broken-valve'},
        },
      },
    },

    'salt-drive': {
      lines: [
        {...hetty("Once you lose the ships' lights, listen for the Bell Buoy. Find it first, and turn towards the ships from there."), when: buoyFound},
        {...hetty("If you lose the ships' lights, wait for the haze to thin. You need to see them again before you turn the car."), when: {not: buoyFound}},
        {...hetty("There are riders watching the way off the flats. Keep your lamps out and wait for them to pass."), when: toldTheVoice},
      ],
      thoughts: ["I could go twice as fast if I could see. I'd still be going twice as fast in the wrong direction if I guessed."],
      mission: {
        id: ID + '/over-the-whites', kind: 'drive', by: 'car', minutes: 3, holds,
        rule: {moments: ['last-post', 'bearing', 'ships'], limitSeconds: 150, lamps: false},
        outcomes: {
          arrived: {next: 'before-dawn'},
          lost: {next: 'late-with-valve'},
          wrecked: {next: 'broken-valve'},
        },
      },
      notes: {
        momentLocations: ['The last roadside post', 'The Bell Buoy if known, otherwise a gap in the haze', 'The foot of the Patience'],
        delay: 'A wrong bearing or a wait for the watching riders can cost the dawn. Wick guides an intact valve in once it is light.',
      },
    },

    walkers: {
      when: {nights: 1},
      lines: [line('rell', "There's shelter here until evening. We'll sit all day if we have to, because your glass is safer in the bag than in the car.")],
      next: 'walk-in-at-dawn',
      notes: {walk: 'Take the valve to the Walkers’ overnight shelter on foot before banking the night.'},
    },

    'walk-in-at-dawn': {
      when: {all: [{part: 'dark'}, {reach: ships}]},

      lines: [line('rell', "Here's the sock back. We missed their dawn call, but there's nothing broken inside it.")],
      next: 'late-with-valve',
    },

    'before-dawn': {
      when: {reach: ships},
      cue: 'open.night-mail.answer',
      lines: [
        line('wick', "Give me the sock, please. Sprat, you can hold my lamp, but you can't hold the glass."),
        line('sprat', "They've called our name twice. Now I can hear us calling back, and my hands are shaking more than the lamp is."),
        imre("All our parties have our position. We have nothing more to report."),
      ],
      effects: [
        mark('valve-delivered', "You brought a sound valve to the ships, and their radio works again."),
        {type: 'word', person: 'deck-folk', by: 1},
      ],
      next: 'the-channel',
    },

    'late-with-valve': {
      when: {reach: ships},
      lines: [
        imre("The spare missed the dawn call. Bern got one answer out of the old valve while the others were still listening."),
        bern("I used the battery we keep for a night when the generator goes down. It's empty now, so there'll be no news from the hill the next time the generator stops."),
        line('wick', "The glass is sound. I'll put it in now, so nobody has to do that again tomorrow."),
      ],
      effects: [missed, mark('valve-delivered', "You brought a sound valve to the ships, and their radio works again.")],
      next: 'the-channel',
    },

    'broken-valve': {
      when: {reach: ships},
      lines: [
        line('wick', "There's glass dust in the sock. I'll put it aside, so nobody comes to get a good valve out of it tomorrow."),
        bern("I got the old valve to work for one call at dawn. It took all of our spare battery, so there'll be no news from the hill if our generator stops."),
        imre("The others heard us once. I've written that we are afloat on paper only, and that they may have to wait to hear from us again."),
      ],
      effects: [missed, mark('valve-broken', "The spare valve broke on the way to the ships.")],
      next: 'the-channel',
    },

    'the-channel': {
      lines: [
        {...imre("Now that the set works, who should be told where to listen for us?"), when: delivered},
        {...imre("When we find another valve, who should be told where to listen for us?"), when: {not: delivered}},
        imre("If everybody knows where to listen, everybody can hear where our boats are, even people we never told."),
      ],
      choices: [
        {id: 'tin-town', words: "Tell Tin Town alone, so one place can hear you when you need help.",
          plain: "Imre leaves one line free in the log.",
          thought: "Our town will have to listen even on nights when we've troubles of our own.",
          hidden: "Tin Town alone is told. Other friends cannot answer the ships directly.",
          lines: [imre("I'll ask your town to keep a listening watch. The other crews will have to call Tin Town if they want us.")],
          effects: [mark('channel-shared', "You told Captain Imre to share the ships' channel."),
            mark('town-alone', "Captain Imre agreed to tell Tin Town alone where to listen.")],
          next: 'town-listens'},
        {id: 'friends', words: "Tell every friend, so the nearest one can come when you call.",
          plain: "Imre opens a fresh page in the log.",
          thought: "The more people who know, the harder it'll be to tell where the news went.",
          hidden: "Every Friendly or Sworn people is told in person. The ships can share help but cannot keep their movements private.",
          lines: [imre("We'll tell our friends when we see them. I'll ask them to listen, and I'll ask them to think before they speak.")],
          effects: [mark('channel-shared', "You told Captain Imre to share the ships' channel."),
            mark('all-friends-listen', "Captain Imre agreed to tell every friend where to listen.")],
          next: 'friends-listen'},
        {id: 'ships-only', words: "Keep it to your ships, so the people on your boats can speak freely.",
          plain: "Imre puts his hand on the log.",
          thought: "Nobody outside the ships will hear if they need help on that channel.",
          hidden: "The ship channel stays private. The ships can still call Radio Hill on its own channel to leave a message.",
          lines: [imre("It will stay in the ships' book. If I want the hill to hear something, I'll call the hill myself.")],
          effects: [mark('channel-kept', "You told Captain Imre to keep the ships' channel for the Deck Folk.")],
          next: 'ships-listen'},
      ],
    },
  },

  ends: ['town-listens', 'friends-listen', 'ships-listen', 'unanswered'],
  ignored: {afterNights: 1, next: 'unanswered',
    effects: [mark('left-the-mail', "You left Radio Hill's spare valve on the hill."), missed]},
  later: [
    {id: 'one-answer', by: 'hetty', at: 'radio-hill', when: {ended: 'unanswered'},
      lines: [hetty("Bern got one call out of their old valve. She used up our spare battery, and there's still a sock with a good valve in it on the shelf here.")]},
    {id: 'tin-town-watch', by: 'hetty', at: 'tin-town', when: {all: [delivered, marked(ID + '/town-alone')]},
      lines: [hetty("Imre says Tin Town has the listening watch. He wanted me to tell you there's no one to take over if your town forgets.")],
    },
    {id: 'news-travels', by: 'captain-imre', at: ships, when: {all: [delivered, marked(ID + '/all-friends-listen')]},
      lines: [imre("One of our friends heard us and brought out a spare oar. The oar arrived with a trader who knew where the boat was before we told him.")]},
    {id: 'private-watch', by: 'captain-imre', at: ships, when: {all: [delivered, marked(ID + '/channel-kept')]},
      lines: [imre("The shore party called for an oar. We carried it out ourselves, and we did not have to tell the whole coast where to find that boat.")]},
  ],

  notes: {
    routeChoice: 'Choose the lit road or the Whites by driving onto it at the fork. Take the safe option by joining Rell on foot and leaving the car behind.',
    deadline: 'Start at the handoff at Radio Hill on the night of the call. Banking that night or passing the route deadline with a sound valve gives the late outcome.',
    walkers: 'Walk behind Rell on the first night and rest by day. Follow her to the ships on the second night. Give the driver a ride back to the parked car after the meeting.',
    fallback: 'At dawn Bern carries the spare battery to the ships by the safe way she knows. One answer goes out, even if the spare was ignored or broken. No permanent service until a good valve is fitted.',
  },
};
